# Harbor Kitchen QA

Linux Chromium + Node.js + Playwright. These scripts default to `/usr/bin/chromium` and use SwiftShader for reproducible headless WebGL availability; their timings are **not hardware GPU benchmarks**. Install Playwright in an external scratch directory and provide its `node_modules` through `NODE_PATH` if it is not already available. Run from the repository root.

```sh
python3 -m http.server 8765 --directory game-library/web
# In another shell; run these serially to avoid CPU-renderer contention:
BASE=http://127.0.0.1:8765/harbor-kitchen/ OUTPUT=/tmp/harbor-smoke node tools/harbor-kitchen/qa/smoke.cjs
BASE=http://127.0.0.1:8765/harbor-kitchen/ OUTPUT=/tmp/harbor-keyboard node tools/harbor-kitchen/qa/gameplay.cjs
BASE=http://127.0.0.1:8765/harbor-kitchen/ OUTPUT=/tmp/harbor-pads node tools/harbor-kitchen/qa/pads.cjs
BASE=http://127.0.0.1:8765/harbor-kitchen/ OUTPUT=/tmp/harbor-recovery node tools/harbor-kitchen/qa/recovery.cjs
node tools/harbor-kitchen/qa/models.mjs /tmp/harbor-models.json
```

`smoke.cjs` and `recovery.cjs` serve unmodified production sources. Recovery simulates unavailable/lost WebGL at the browser API. The keyboard and pads scripts append read-only state/renderer observers to served modules; gameplay uses normal keyboard events and simulated standard gamepads through the existing SDK, with no model writes. `models.mjs` uses a stub Canvas context to inspect geometry and interfaces, not to validate pixels.

`gameplay-executed.cjs` is the exact archived composite script used for the 1.2.0 evidence: its keyboard segment passed, but its short-pulse pad segment failed on slow software rendering. Do not use it as the recommended combined regression command. The maintained `gameplay.cjs` is keyboard-only; `pads.cjs` covers controllers with frame-aware holds. Evidence and retry boundaries are in `reference/docs/guide/harbor-kitchen/1.2.0/`.

After deploying the existing Pages site, verify its exact published bytes with:

```sh
python3 tools/harbor-kitchen/qa/verify-public.py --output /tmp/harbor-publication.json
```
