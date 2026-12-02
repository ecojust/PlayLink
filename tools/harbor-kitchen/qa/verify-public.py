"""Verify all Harbor Kitchen publication bytes against the committed catalog."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import urllib.request

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--base', default='https://ecojust.github.io/PlayLink/games/harbor-kitchen/')
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[3]
catalog = json.loads((root / 'game-library/web/catalog.json').read_text())
game = next(game for game in catalog['games'] if game['id'] == 'harbor-kitchen')

def check(receipt):
    path = receipt['path'].removeprefix('web/harbor-kitchen/')
    url = args.base + path + '?sha=' + receipt['sha256'][:16]
    try:
        with urllib.request.urlopen(url, timeout=30) as response:
            data = response.read()
        digest = hashlib.sha256(data).hexdigest()
        return {'path': path, 'bytes': len(data), 'sha256': digest,
                'match': len(data) == receipt['bytes'] and digest == receipt['sha256']}
    except Exception as error:
        return {'path': path, 'match': False, 'error': str(error)}

with ThreadPoolExecutor(max_workers=4) as pool:
    checks = list(pool.map(check, game['files']))
report = {'base': args.base, 'versionCode': game['versionCode'], 'files': checks,
          'passed': all(check['match'] for check in checks)}
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(f"{sum(check['match'] for check in checks)}/{len(checks)} public assets match")
raise SystemExit(0 if report['passed'] else 1)
