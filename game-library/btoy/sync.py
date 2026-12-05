#!/usr/bin/env python3
"""Inventory public btoy GAME metadata; this does not publish playable games."""

import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen


SOURCE_API = "https://api.bilibili.com/x/toy/plaza/category"
SOURCE_PAGE = "https://www.bilibili.com/btoy/square/recommend?tab=game"
MAX_RESPONSE_BYTES = 8 * 1024 * 1024
DEFAULT_OUTPUT = Path(__file__).with_name("inventory.json")


class SyncError(ValueError):
    """A source response cannot safely replace the existing inventory."""


def integer(value, label, minimum=0):
    if type(value) is not int or value < minimum:
        raise SyncError(f"Invalid {label}")
    return value


def identifier(value, label):
    if type(value) is int and value > 0:
        return str(value)
    if isinstance(value, str) and re.fullmatch(r"[1-9][0-9]*", value):
        return value
    raise SyncError(f"Invalid {label}")


def label(value, name):
    if not isinstance(value, str) or not value.strip() or len(value) > 4096:
        raise SyncError(f"Invalid {name}")
    return value


def normalize_game(row):
    if not isinstance(row, dict):
        raise SyncError("Invalid game record")
    if row.get("category") != "GAME" or row.get("visibility") != "PUBLIC":
        raise SyncError("Expected a public GAME record")
    url = row.get("url")
    if not isinstance(url, str) or any(ord(char) < 33 for char in url):
        raise SyncError("Invalid official toy URL")
    try:
        parsed = urlsplit(url)
    except ValueError as error:
        raise SyncError("Invalid official toy URL") from error
    app = re.fullmatch(r"/toy/([A-Za-z0-9_-]{1,128})/index\.html", parsed.path)
    if (parsed.scheme != "https" or parsed.netloc != "www.bilibili.com"
            or parsed.query or parsed.fragment or not app):
        raise SyncError("Invalid official toy URL")
    author = row.get("user_info")
    if not isinstance(author, dict):
        raise SyncError("Missing author")
    # Keep identifiers as strings. Never retain playable URLs, posters or icons.
    return {
        "id": identifier(row.get("id"), "game id"),
        "appId": app.group(1),
        "title": label(row.get("title"), "title"),
        "author": {
            "name": label(author.get("name"), "author name"),
            "mid": identifier(author.get("mid"), "author mid"),
        },
        "version": integer(row.get("version"), "version"),
        "mtime": integer(row.get("mtime"), "mtime"),
        "controllerStatus": "unreviewed",
    }


def fetch_page(page, page_size, *, timeout=15, retries=2, opener=urlopen, sleep=time.sleep):
    """Bound each request, response size and retry count; no login is required."""
    query = urlencode({"category": "GAME", "pn": page, "ps": page_size})
    request = Request(SOURCE_API + "?" + query, headers={
        "User-Agent": "PlayLink-btoy-inventory/1.0",
        "Accept": "application/json",
    })
    for attempt in range(retries + 1):
        try:
            with opener(request, timeout=timeout) as response:
                payload = response.read(MAX_RESPONSE_BYTES + 1)
            if len(payload) > MAX_RESPONSE_BYTES:
                raise SyncError(f"Page {page}: response exceeds size limit")
            try:
                return json.loads(payload)
            except (UnicodeDecodeError, json.JSONDecodeError) as error:
                raise SyncError(f"Page {page}: invalid JSON") from error
        except HTTPError as error:
            if error.code != 429 and not 500 <= error.code <= 599:
                raise SyncError(f"Page {page}: HTTP {error.code}") from error
            failure = f"HTTP {error.code}"
        except (URLError, TimeoutError, OSError) as error:
            failure = type(error).__name__
        if attempt == retries:
            raise SyncError(f"Page {page}: request failed ({failure})")
        sleep(min(2 ** attempt, 4))
    raise AssertionError("unreachable")


def collect_inventory(fetch=fetch_page, *, page_size=50, max_pages=1000, now=None):
    """Return a snapshot report, including incomplete reports for inspection.

    Completion only means this pass returned the reported count without drift
    or duplicate IDs. The live service does not expose snapshot pagination.
    """
    integer(page_size, "page size", 1)
    integer(max_pages, "maximum pages", 1)
    games = {}
    page_signatures = set()
    warnings = []
    raw_count = 0
    total_start = None
    observed_totals = set()
    duplicate_count = 0
    changed_ids = set()
    for page in range(1, max_pages + 1):
        payload = fetch(page, page_size)
        if not isinstance(payload, dict) or type(payload.get("code")) is not int:
            raise SyncError(f"Page {page}: invalid API envelope")
        if payload["code"] != 0:
            raise SyncError(f"Page {page}: API error {payload['code']}")
        data = payload.get("data")
        if not isinstance(data, dict) or not isinstance(data.get("list"), list):
            raise SyncError(f"Page {page}: invalid list")
        if integer(data.get("pn"), "response page", 1) != page:
            raise SyncError(f"Page {page}: response page mismatch")
        integer(data.get("ps"), "response page size", 1)
        total = integer(data.get("total"), "total")
        if total_start is None:
            total_start = total
        observed_totals.add(total)
        rows = data["list"]
        if not rows and not (page == 1 and total == 0):
            raise SyncError(f"Page {page}: empty page before traversal completed")
        normalized = [normalize_game(row) for row in rows]
        signature = tuple(sorted(game["id"] for game in normalized))
        if signature in page_signatures:
            raise SyncError(f"Page {page}: repeated page")
        page_signatures.add(signature)
        for game in normalized:
            previous = games.get(game["id"])
            if previous is not None:
                duplicate_count += 1
                if previous != game:
                    changed_ids.add(game["id"])
            games[game["id"]] = game
        raw_count += len(rows)
        # The API may report ps=100 while actually returning 20 records. Do not
        # infer the last page from requested ps, echoed ps, or a short page.
        if raw_count >= total:
            break
    else:
        raise SyncError(f"Exceeded maximum of {max_pages} pages")

    if len(observed_totals) > 1:
        warnings.append("total changed during traversal")
    if duplicate_count:
        warnings.append(f"deduplicated {duplicate_count} repeated game IDs")
    if changed_ids:
        warnings.append(f"metadata changed for {len(changed_ids)} repeated game IDs")
    if len(games) != total:
        warnings.append(f"unique count {len(games)} differs from final total {total}")
    fetched = now or datetime.now(timezone.utc)
    return {
        "schemaVersion": 1,
        "sourceApi": SOURCE_API,
        "sourcePage": SOURCE_PAGE,
        "fetchedAt": fetched.astimezone(timezone.utc).isoformat().replace("+00:00", "Z"),
        "totalStart": total_start,
        "totalEnd": total,
        "pageCount": page,
        "uniqueCount": len(games),
        "complete": not warnings,
        "platformReview": "blocked-exclusive-operation",
        "warnings": warnings,
        "games": sorted(games.values(), key=lambda game: int(game["id"])),
    }


def write_inventory(report, output):
    """Publish a complete traversal atomically; leave existing output on failure."""
    if report.get("complete") is not True:
        raise SyncError("Incomplete snapshot; output unchanged: " + "; ".join(report.get("warnings", [])))
    encoded = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=output.parent,
                                         prefix=".btoy-inventory-", delete=False) as stream:
            temporary = Path(stream.name)
            stream.write(encoded)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, output)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args(argv)
    try:
        report = collect_inventory()
        write_inventory(report, args.output)
    except SyncError as error:
        parser.exit(1, f"btoy sync: {error}\n")
    print(f"Saved {report['uniqueCount']} unreviewed records from {report['pageCount']} pages to {args.output}")


if __name__ == "__main__":
    main()
