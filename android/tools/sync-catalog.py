#!/usr/bin/env python3
"""Generate the phone's small, offline-browsable catalog from the shared library."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def phone_catalog(catalog, retired):
    if catalog.get('version') != 1:
        raise ValueError('Unsupported game catalog version')
    games = []
    for game in catalog['games']:
        if game['id'] in retired:
            continue
        entry = f"web/{game['id']}/tv.html"
        files = [asset for asset in game['files'] if asset['path'] == entry and asset['bytes'] > 0]
        if not files:
            continue
        games.append({**{key: game[key] for key in
                        ('id', 'zh', 'en', 'author', 'category', 'kind', 'controls') if key in game},
                      'files': files})
    return {'version': 1, 'gameLanguage': catalog.get('gameLanguage', 'zh-CN'),
            'groups': catalog['groups'], 'retiredIds': retired, 'games': games}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    catalog = json.loads((ROOT / 'game-library/web/catalog.json').read_text())
    retired = json.loads((ROOT / 'desktop/src/retired-web-games.json').read_text())
    output = ROOT / 'android/app/src/main/assets/catalog.json'
    expected = json.dumps(phone_catalog(catalog, retired), ensure_ascii=False, indent=2) + '\n'
    if args.check:
        if not output.exists() or output.read_text() != expected:
            raise SystemExit('Phone catalog is stale; run python3 android/tools/sync-catalog.py')
    else:
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(expected)
    print(f'Phone catalog: {len(json.loads(expected)["games"])} games')


if __name__ == '__main__':
    main()
