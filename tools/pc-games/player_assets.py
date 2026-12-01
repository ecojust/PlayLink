"""Package maintained Chinese game code alongside its original signed APK."""
import hashlib
import io
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

PLAYER_FILE = 'player.zh.zip'
TEXT_ASSETS = {'.html', '.js', '.mjs', '.css', '.json', '.svg', '.webmanifest'}
# Published web pages use a simulated browser host. Standalone players supply
# their own local physical-controller bridge when serving this same game page.
WEB_HOST = re.compile(r'<script src="\.\./playlink-gamepad\.js"></script>'
                      r'<script>const playLinkPCConfig=\{[^<]*?\};</script>'
                      r'<script src="\.\./web-host\.js"></script>'
                      r'<script src="\.\./pc-bridge\.js"></script>')


def file_sha256(path):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(256 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


def write_player_assets(destination, source, game, original=None):
    receipt = (source / 'playlink-licenses/source.json').read_bytes()
    identity = json.loads(receipt)
    if (identity['game'], identity['apk_sha256']) != (game['id'], game['sha256']):
        raise ValueError(f"Chinese assets do not match the signed APK for {game['id']}")
    html, count = WEB_HOST.subn('', (source / 'tv.html').read_text(encoding='utf-8'), count=1)
    if not count:
        raise ValueError(f"Missing web controller scripts for {game['id']}")

    def write(bundle, name, data):
        item = ZipInfo(name)  # Fixed timestamps and Unix permissions keep rebuilds reproducible.
        item.create_system = 3
        item.external_attr = 0o100644 << 16
        bundle.writestr(item, data, compress_type=ZIP_DEFLATED)

    with ZipFile(destination, 'w') as bundle:
        write(bundle, 'source.json', receipt)
        write(bundle, 'assets/tv.html', html.encode('utf-8'))
        for path in sorted(source.rglob('*')):
            relative = path.relative_to(source)
            if (not path.is_file() or relative.parts[0] == 'playlink-licenses'
                    or relative.as_posix() in {'tv.html', 'android-entry.html', 'assets-index.json'}
                    or path.suffix.lower() not in TEXT_ASSETS):
                continue
            member = 'assets/' + relative.as_posix()
            data = path.read_bytes()
            if original and member in original.NameToInfo and original.read(member) == data:
                continue
            write(bundle, member, data)


def open_player_assets(stack, original, slug, expected=None):
    apk = Path(original.filename)
    directory = Path(__file__).resolve().parent
    installed = apk.with_name(PLAYER_FILE) if apk.name == 'game.apk' else None
    bundled = directory / 'players' / (slug + '.zip')
    path = installed if installed and installed.is_file() else bundled
    if expected and (not path.is_file() or file_sha256(path) != expected):
        raise ValueError(f'Missing or incorrect Chinese game assets for {slug}')
    source = directory.parent.parent / 'game-library/web' / slug
    if not path.is_file() and not (source / 'playlink-licenses/source.json').is_file():
        return None  # Historical packages have no maintained presentation.
    digest = file_sha256(apk)
    if path.is_file():
        player = stack.enter_context(ZipFile(path))
    else:
        if json.loads((source / 'playlink-licenses/source.json').read_bytes())['apk_sha256'] != digest:
            return None  # A different signed revision may still be launched directly.
        prepared = stack.enter_context(io.BytesIO())
        write_player_assets(prepared, source, {'id': slug, 'sha256': digest}, original)
        player = stack.enter_context(ZipFile(prepared))
    receipt = json.loads(player.read('source.json'))
    if (receipt['game'], receipt['apk_sha256']) != (slug, digest):
        raise ValueError(f'Chinese assets do not match the signed APK for {slug}')
    return player
