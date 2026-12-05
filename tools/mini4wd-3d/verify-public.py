"""Verify the deployed game against the tested local asset receipts."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
REPORTS = Path(os.environ.get('MINI4WD_QA_OUTPUT', ROOT / 'reference/docs/guide/mini4wd-3d/reports')).resolve()
manifest = json.loads((REPORTS / 'assets.json').read_text())
assets = manifest['files'] + [f for f in manifest['shared'] if f['path'] == 'web/playlink-gamepad.js']

def verify(asset):
    url = 'https://ecojust.github.io/PlayLink/games/' + asset['path'].removeprefix('web/')
    with urlopen(Request(url, headers={'User-Agent': 'PlayLink-release-verification'}), timeout=45) as response:
        data = response.read(asset['bytes'] + 1)
    digest = hashlib.sha256(data).hexdigest()
    if len(data) != asset['bytes'] or digest != asset['sha256']:
        raise ValueError('Published bytes or SHA256 differ: ' + url)
    return {'url': url, 'bytes': len(data), 'sha256': digest, 'verified': True}

with ThreadPoolExecutor(max_workers=4) as pool:
    results = list(pool.map(verify, assets))
with urlopen('https://ecojust.github.io/PlayLink/', timeout=45) as response:
    index = response.read().decode('utf-8')
assert 'href="games/mini4wd-3d/tv.html"' in index
report = {'verifiedAt': datetime.now(timezone.utc).isoformat(), 'version': manifest['version'], 'indexContainsGame': True, 'files': results}
(REPORTS / 'publication.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(f'Verified {len(results)} published files and the public game card.')
