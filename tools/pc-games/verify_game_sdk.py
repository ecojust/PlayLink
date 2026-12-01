"""Check the shipped SDK and its loading order against the game download catalog."""
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path


class Scripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sources = []

    def handle_starttag(self, tag, attrs):
        if tag == 'script':
            self.sources.append(dict(attrs).get('src'))


def verify(root):
    library = root / 'game-library'
    catalog = json.loads((library / 'web/catalog.json').read_bytes())
    sdk = 'web/playlink-gamepad.js'
    receipt = next(asset for asset in catalog['shared'] if asset['path'] == sdk)

    def checked_bytes(asset):
        data = (library / asset['path']).read_bytes()
        if len(data) != asset['bytes'] or hashlib.sha256(data).hexdigest() != asset['sha256']:
            raise ValueError('Stale catalog receipt for ' + asset['path'])
        return data

    if checked_bytes(receipt) != (root / 'playlink-joystick/playlink-gamepad.js').read_bytes():
        raise ValueError('The web library SDK differs from playlink-joystick/playlink-gamepad.js')

    for game in catalog['games']:
        assets = {item['path']: item for item in game['files']}
        for name in ('tv.html', 'android-entry.html'):
            path = f"web/{game['id']}/{name}"
            if game['kind'] == 'online' and name == 'android-entry.html' and path not in assets:
                continue
            parser = Scripts()
            parser.feed(checked_bytes(assets[path]).decode('utf-8-sig'))
            src = '../playlink-gamepad.js'
            if parser.sources[:1] != [src] or parser.sources.count(src) != 1:
                raise ValueError(f'{path} must load the shared SDK once before the game scripts')
    print(f"Verified the shared gamepad SDK for {len(catalog['games'])} games.")


if __name__ == '__main__':
    verify(Path(__file__).resolve().parents[2])
