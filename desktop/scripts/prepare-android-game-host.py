"""Extract the common compiled Game Kit host from its verified Neon Rush APK."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("apk", type=Path)
parser.add_argument("--aapt2", default="aapt2", help="Android SDK Build Tools aapt2 executable")
args = parser.parse_args()
catalog = json.loads((root / 'tools/pc-games/catalog.json').read_bytes())
game = next(game for game in catalog if game['id'] == 'neon-rush')
with args.apk.open('rb') as stream:
    if hashlib.file_digest(stream, 'sha256').hexdigest() != game['sha256']:
        parser.error('Expected the verified Neon Rush APK from the game catalog')
path = root / 'desktop/web-game-templates/android-host.zip'
with tempfile.TemporaryDirectory() as tmp:
    optimized = Path(tmp) / 'chinese.apk'
    # Keep the original resource IDs used by the DEX and remove translated
    # configurations so all devices resolve the default Chinese host messages.
    subprocess.run([args.aapt2, 'optimize', '-c', 'zh-rCN', '-o', str(optimized), str(args.apk)], check=True)
    with ZipFile(args.apk) as source, ZipFile(optimized) as chinese, ZipFile(path, 'w') as output:
        for name in ('AndroidManifest.xml', 'resources.arsc', 'classes.dex', 'res/raw/license.txt',
                     'res/drawable-nodpi-v4/banner.png', 'res/drawable-nodpi-v4/ic_game.png'):
            if name == 'resources.arsc':
                data = chinese.read(name).replace('霓虹飞车'.encode(), '电视游戏'.encode())
            else:
                # The desktop packager fills both image slots using the game's thumbnail.
                data = b'' if name.endswith('.png') else source.read(name)
            output.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)
