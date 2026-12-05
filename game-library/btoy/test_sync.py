"""Offline regression checks for inventory integrity, pagination and publication."""

import copy
from datetime import datetime, timezone
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError


spec = importlib.util.spec_from_file_location("btoy_sync", Path(__file__).with_name("sync.py"))
sync = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sync)


def game(number):
    return {"id": number, "title": f"测试 {number}", "url": f"https://www.bilibili.com/toy/app-{number}/index.html",
            "user_info": {"mid": 9007199254740993, "name": "原作者", "face": "https://example.org/face"},
            "version": 0, "mtime": 1790252183, "visibility": "PUBLIC", "category": "GAME",
            "poster_url": "https://example.org/poster", "icon_url": "https://example.org/icon"}


def page(number, total, ids, size=50):
    return {"code": 0, "data": {"pn": number, "ps": size, "total": total, "list": [game(i) for i in ids]}}


class InventoryTests(unittest.TestCase):
    def collect(self, *pages, **options):
        calls = []

        def fetch(number, size):
            calls.append((number, size))
            self.assertLessEqual(number, len(pages), "Unexpected extra page")
            return copy.deepcopy(pages[number - 1])

        report = sync.collect_inventory(fetch, now=datetime(2026, 12, 5, tzinfo=timezone.utc), **options)
        self.assertEqual(len(calls), report["pageCount"])
        return report

    def test_server_page_length_not_requested_or_echoed_size_controls_completion(self):
        report = self.collect(page(1, 5, [1, 2], 100), page(2, 5, [3, 4], 100), page(3, 5, [5], 100), page_size=100)
        self.assertTrue(report["complete"])
        self.assertEqual(report["pageCount"], 3)
        self.assertEqual(report["totalStart"], 5)
        self.assertEqual(report["totalEnd"], 5)
        self.assertEqual(report["fetchedAt"], "2026-12-05T00:00:00Z")

    def test_metadata_allowlist_retains_original_author_and_no_playable_links(self):
        report = self.collect(page(1, 1, [9007199254740993]))
        row = report["games"][0]
        self.assertEqual(set(row), {"id", "appId", "title", "author", "version", "mtime", "controllerStatus"})
        self.assertEqual(row["id"], "9007199254740993")
        self.assertEqual(row["author"], {"name": "原作者", "mid": "9007199254740993"})
        self.assertEqual(row["controllerStatus"], "unreviewed")
        self.assertEqual(report["platformReview"], "blocked-exclusive-operation")
        self.assertNotIn("https://", json.dumps(row))

    def test_empty_category_is_complete(self):
        report = self.collect(page(1, 0, []))
        self.assertTrue(report["complete"])
        self.assertEqual(report["uniqueCount"], 0)

    def test_overlapping_pages_deduplicate_but_do_not_claim_completeness(self):
        report = self.collect(page(1, 4, [1, 2]), page(2, 4, [2, 3]))
        self.assertFalse(report["complete"])
        self.assertEqual([row["id"] for row in report["games"]], ["1", "2", "3"])
        self.assertTrue(any("deduplicated" in warning for warning in report["warnings"]))

    def test_changed_duplicate_metadata_is_reported(self):
        last = page(2, 4, [2, 3])
        last["data"]["list"][0]["version"] = 1
        report = self.collect(page(1, 4, [1, 2]), last)
        self.assertFalse(report["complete"])
        self.assertEqual(report["games"][1]["version"], 1)
        self.assertIn("metadata changed for 1 repeated game IDs", report["warnings"])

    def test_reordered_repeated_page_fails(self):
        with self.assertRaisesRegex(sync.SyncError, "repeated page"):
            self.collect(page(1, 4, [1, 2]), page(2, 4, [2, 1]))

    def test_early_empty_page_fails(self):
        with self.assertRaisesRegex(sync.SyncError, "empty page"):
            self.collect(page(1, 3, [1, 2]), page(2, 3, []))

    def test_increasing_or_decreasing_total_never_claims_complete(self):
        for start, end, last in ((3, 4, [3, 4]), (4, 3, [3])):
            with self.subTest(start=start):
                report = self.collect(page(1, start, [1, 2]), page(2, end, last))
                self.assertFalse(report["complete"])
                self.assertEqual((report["totalStart"], report["totalEnd"]), (start, end))
                self.assertIn("total changed during traversal", report["warnings"])

    def test_temporary_total_change_detected_even_when_end_matches_start(self):
        report = self.collect(page(1, 6, [1, 2]), page(2, 7, [3, 4]), page(3, 6, [5, 6]))
        self.assertFalse(report["complete"])

    def test_page_bound_stops_a_nonterminating_source(self):
        with self.assertRaisesRegex(sync.SyncError, "maximum of 2"):
            self.collect(page(1, 100, [1]), page(2, 100, [2]), max_pages=2)

    def test_error_and_invalid_envelopes_fail(self):
        bad = [{"code": -412}, {"code": False}, {"code": 0, "data": None}, page(2, 1, [1]),
               page(1, -1, [1]), page(1, True, [1])]
        for payload in bad:
            with self.subTest(payload=payload), self.assertRaises(sync.SyncError):
                self.collect(payload)

    def test_unsafe_or_noncanonical_urls_are_rejected_without_following_them(self):
        urls = ["http://www.bilibili.com/toy/a/index.html", "https://evil.example/toy/a/index.html",
                "https://www.bilibili.com.evil.example/toy/a/index.html",
                "https://www.bilibili.com@evil.example/toy/a/index.html",
                "https://www.bilibili.com:443/toy/a/index.html",
                "https://www.bilibili.com/toy/../index.html", "https://www.bilibili.com/toy/%2e%2e/index.html",
                "https://www.bilibili.com/toy/a/index.html?next=evil", "https://www.bilibili.com/toy/a/index.html#x",
                "https://www.bilibili.com/toy/a/other.html", "\nhttps://www.bilibili.com/toy/a/index.html"]
        for url in urls:
            with self.subTest(url=url), self.assertRaisesRegex(sync.SyncError, "official toy URL"):
                sync.normalize_game({**game(1), "url": url})

    def test_malformed_or_nonpublic_game_records_are_rejected(self):
        changes = [{"id": True}, {"id": 0}, {"id": "1e6"}, {"title": " "}, {"user_info": None},
                   {"version": -1}, {"mtime": "123"}, {"visibility": "PRIVATE"}, {"category": "TOOL"}]
        for change in changes:
            with self.subTest(change=change), self.assertRaises(sync.SyncError):
                sync.normalize_game({**game(1), **change})

    def test_atomic_output_and_incomplete_snapshot_preserve_previous_file(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder) / "inventory.json"
            complete = self.collect(page(1, 1, [1]))
            sync.write_inventory(complete, output)
            saved = output.read_bytes()
            self.assertEqual(json.loads(saved), complete)
            incomplete = self.collect(page(1, 4, [1, 2]), page(2, 4, [2, 3]))
            with self.assertRaisesRegex(sync.SyncError, "Incomplete snapshot"):
                sync.write_inventory(incomplete, output)
            self.assertEqual(output.read_bytes(), saved)
            with patch.object(sync.os, "replace", side_effect=OSError("disk error")), self.assertRaises(OSError):
                sync.write_inventory(complete, output)
            self.assertEqual(output.read_bytes(), saved)
            self.assertEqual([p.name for p in Path(folder).iterdir()], ["inventory.json"])

    def test_cli_does_not_touch_output_on_collection_failure(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder) / "inventory.json"
            output.write_text("previous snapshot")
            with patch.object(sync, "collect_inventory", side_effect=sync.SyncError("bad response")), \
                    patch("sys.stderr", new_callable=io.StringIO), self.assertRaises(SystemExit) as error:
                sync.main(["--output", str(output)])
            self.assertEqual(error.exception.code, 1)
            self.assertEqual(output.read_text(), "previous snapshot")

    def test_cli_rejects_incomplete_report_without_overwriting(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder) / "inventory.json"
            output.write_text("previous complete snapshot")
            report = self.collect(page(1, 4, [1, 2]), page(2, 4, [2, 3]))
            with patch.object(sync, "collect_inventory", return_value=report), \
                    patch("sys.stderr", new_callable=io.StringIO), self.assertRaises(SystemExit) as error:
                sync.main(["--output", str(output)])
            self.assertEqual(error.exception.code, 1)
            self.assertEqual(output.read_text(), "previous complete snapshot")


class RequestTests(unittest.TestCase):
    def test_transient_errors_retry_with_bounded_timeout_and_backoff(self):
        calls, sleeps = [], []

        def opener(request, timeout):
            calls.append((request.full_url, timeout))
            if len(calls) < 3:
                raise URLError("temporary")
            return io.BytesIO(json.dumps(page(1, 1, [1])).encode())

        result = sync.fetch_page(1, 50, timeout=4, opener=opener, sleep=sleeps.append)
        self.assertEqual(result["code"], 0)
        self.assertEqual(len(calls), 3)
        self.assertEqual(sleeps, [1, 2])
        self.assertTrue(all(timeout == 4 for _, timeout in calls))
        self.assertTrue(all(url.startswith(sync.SOURCE_API + "?category=GAME&pn=1&ps=50") for url, _ in calls))

    def test_retry_exhaustion_and_permanent_http_failure(self):
        for code, expected_calls in ((503, 3), (429, 3), (403, 1)):
            calls = []

            def opener(request, timeout):
                calls.append(request)
                raise HTTPError(request.full_url, code, "error", {}, None)

            with self.subTest(code=code), self.assertRaises(sync.SyncError):
                sync.fetch_page(1, 50, opener=opener, sleep=lambda _: None)
            self.assertEqual(len(calls), expected_calls)

    def test_invalid_json_and_oversized_response_fail(self):
        for payload, reason in ((b"<html>", "invalid JSON"), (b"x" * 11, "size limit")):
            with self.subTest(payload=payload), patch.object(sync, "MAX_RESPONSE_BYTES", 10), \
                    self.assertRaisesRegex(sync.SyncError, reason):
                sync.fetch_page(1, 50, opener=lambda *args, **kwargs: io.BytesIO(payload))


if __name__ == "__main__":
    unittest.main()
