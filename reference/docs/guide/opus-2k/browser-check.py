"""Shared tools for the browser acceptance run. Reuse a local Chromium installation."""

import argparse
import contextlib
import functools
import json
import os
import re
import threading
from collections import Counter
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


@contextlib.contextmanager
def local_origin(web):
    handler = functools.partial(QuietHandler, directory=web)
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}"
    finally:
        server.shutdown()
        server.server_close()


GL_FLAGS = [
    "--no-sandbox",
    "--use-gl=angle",
    "--use-angle=gl-egl",
    "--ignore-gpu-blocklist",
    "--disable-software-rasterizer",
    "--ozone-platform=headless",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
    "--disable-dev-shm-usage",
]
API_GAMEPADS = """window.qaPads = [0,1].map(index=>({
    id:'Browser QA '+index,index,mapping:'standard',connected:false,
    axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0}))
})); Object.defineProperty(navigator,'getGamepads',{value:()=>qaPads.map(pad=>pad.connected?pad:null)});"""


@contextlib.contextmanager
def browser_page(web, width=1280, height=720, entry="tv.html", inputs=True):
    with local_origin(web) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"),
            args=GL_FLAGS,
            env={
                **os.environ,
                "EGL_PLATFORM": "surfaceless",
                "LIBGL_ALWAYS_SOFTWARE": "1",
                "LP_NUM_THREADS": "2",
            },
        )
        context = browser.new_context(
            viewport={"width": width, "height": height},
            device_scale_factor=1,
            locale="zh-CN",
        )
        if inputs:
            context.add_init_script(API_GAMEPADS)
        failures = []
        loaded = set()
        messages = []
        external = []
        page = context.new_page()
        page.set_default_timeout(20000)
        page.on("pageerror", lambda e: failures.append(str(e)))
        page.on("requestfailed", lambda r: failures.append(f"{r.failure} {r.url}"))
        page.on(
            "response",
            lambda r: (
                loaded.add(urlsplit(r.url).path)
                if r.status < 400
                else failures.append(f"HTTP {r.status} {r.url}")
            ),
        )
        page.on(
            "console", lambda m: messages.append(m.text) if m.type == "error" else None
        )
        page.on(
            "request",
            lambda r: (
                external.append(r.url)
                if urlsplit(r.url).scheme in ("https", "http")
                and not r.url.startswith(origin + "/")
                else None
            ),
        )
        try:
            page.goto(
                f"{origin}/opus-2k/{entry}",
                wait_until="domcontentloaded",
                timeout=60000,
            )
            yield (
                page,
                {
                    "failures": failures,
                    "external": external,
                    "loaded": loaded,
                    "consoleErrors": messages,
                    "browser": browser.version,
                },
            )
        finally:
            browser.close()


def screenshot(page, target):
    page.screenshot(path=target, timeout=60000)


def visible_text(page):
    return page.locator("body").inner_text()


def frames(page, n=2):
    page.evaluate(
        """n=>new Promise(resolve=>{const next=()=>--n?requestAnimationFrame(next):resolve();requestAnimationFrame(next)})""",
        n,
    )


WEB = Path(__file__).resolve().parents[4] / "game-library/web"


def screen(page, name):
    page.wait_for_function(
        "name=>document.body.dataset.screen===name",
        arg=name,
        timeout=90000 if name == "home" else 30000,
    )


def snap(page):
    return page.evaluate("()=>window.fullCourt.snapshot()")


def action(page, key):
    page.locator(f'[data-action="{key}"]:visible').first.click()


def condensed(state):
    return {
        k: state.get(k)
        for k in (
            "quarter",
            "phase",
            "clock",
            "shotClock",
            "score",
            "possession",
            "controlled",
            "attack",
            "stats",
        )
    }


def measure(page):
    return page.evaluate("""()=>({
      viewport:[innerWidth,innerHeight],
      overflow:[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight],
      text:document.body.innerText,
      buttons:[...document.querySelectorAll('button')].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden').map(el=>{
        const r=el.getBoundingClientRect();return {label:el.innerText,fullyInside:r.x>=-.5&&r.y>=-.5&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5};
      })
    })""")


def qa_visual():
    report = {}
    with browser_page(WEB) as (page, network):
        screen(page, "home")
        title = visible_text(page)
        report["home"] = measure(page)
        page.set_viewport_size({"width": 960, "height": 540})
        frames(page, 3)
        report["home960"] = measure(page)
        assert all(row["fullyInside"] for row in report["home960"]["buttons"])
        page.set_viewport_size({"width": 1280, "height": 720})
        frames(page, 3)
        assert "开始比赛" in title
        screenshot(page, OUT / "menu.jpg")
        action(page, "help")
        screen(page, "help")
        report["help"] = measure(page)
        assert re.search("投篮|投射", visible_text(page))
        action(page, "back")
        screen(page, "home")
        action(page, "settings")
        screen(page, "settings")
        report["settings"] = measure(page)
        action(page, "back")
        screen(page, "home")
        action(page, "play")
        screen(page, "playing")
        page.wait_for_function(
            "window.fullCourt.snapshot()?.phase==='live'", timeout=60000
        )
        first = snap(page)
        print("match", condensed(first), flush=True)
        assert len(first["players"]) == 10
        assert sorted(Counter(p["team"] for p in first["players"]).values()) == [5, 5]
        p1 = first["controlled"][0]
        old = first["players"][p1]
        page.keyboard.down("d")
        page.wait_for_function(
            "q=>{const p=fullCourt.snapshot().players[q.id];return Math.hypot(p.x-q.x,p.z-q.z)>.5}",
            arg=old,
            timeout=20000,
        )
        page.keyboard.up("d")
        moved = snap(page)
        page.keyboard.press("j")
        page.wait_for_function("fullCourt.snapshot().stats[0].passes>0")
        frames(page, 2)
        passed = snap(page)
        page.keyboard.down("k")
        page.wait_for_function("fullCourt.snapshot().charging>=0")
        page.keyboard.press("Escape")
        screen(page, "paused")
        cancelled = snap(page)
        assert cancelled["charging"] == -1 and cancelled["charge"] == 0
        page.keyboard.up("k")
        action(page, "resume")
        screen(page, "playing")
        frames(page, 3)
        assert snap(page)["stats"][0]["fga"] == passed["stats"][0]["fga"]
        page.keyboard.down("k")
        page.wait_for_function("fullCourt.snapshot().charge>.45")
        page.keyboard.up("k")
        page.wait_for_function("fullCourt.snapshot().stats[0].fga>0")
        frames(page, 2)
        shot = snap(page)
        screenshot(page, OUT / "gameplay.jpg")
        page.keyboard.press("Escape")
        screen(page, "paused")
        paused = snap(page)
        frames(page, 5)
        assert snap(page)["clock"] == paused["clock"]

        action(page, "resume")
        screen(page, "playing")
        report["single"] = {
            "start": condensed(first),
            "moved": [old, moved["players"][p1]],
            "passed": condensed(passed),
            "shot": condensed(shot),
            "cancelledShotOnPause": True,
        }
        page.keyboard.press("Escape")
        screen(page, "paused")
        action(page, "quit")
        screen(page, "quit")
        action(page, "home")
        screen(page, "home")
        action(page, "settings")
        screen(page, "settings")
        action(page, "mode")
        print("2P", visible_text(page), flush=True)
        action(page, "back")
        screen(page, "home")
        page.evaluate("qaPads.forEach(pad=>pad.connected=true)")
        frames(page, 3)
        seats = page.locator("#seat-list").inner_text()
        assert "主队：键盘＋手柄 1" in seats and "客队：手柄 2" in seats, seats
        action(page, "play")
        screen(page, "playing")
        page.wait_for_function("window.fullCourt.snapshot()?.phase==='live'")
        two = snap(page)
        assert len(set(two["controlled"])) == 2 and min(two["controlled"]) >= 0, two[
            "controlled"
        ]
        movement = []
        for index, ident in enumerate(two["controlled"]):
            initial = snap(page)["players"][ident]
            page.evaluate("i=>qaPads[i].axes[0]=i ? -1 : 1", index)
            page.wait_for_function(
                "q=>{const p=fullCourt.snapshot().players[q.id];return Math.hypot(p.x-q.x,p.z-q.z)>.45}",
                arg=initial,
            )
            page.evaluate("i=>qaPads[i].axes[0]=0", index)
            end = snap(page)["players"][ident]
            movement.append(
                {
                    "id": ident,
                    "from": [initial["x"], initial["z"]],
                    "to": [end["x"], end["z"]],
                }
            )
        report["twoPlayer"] = {
            "controlled": two["controlled"],
            "seatLabels": seats,
            "movement": movement,
        }
        report["network"] = {**network, "loaded": sorted(network["loaded"])}
        assert not (
            network["failures"] or network["external"] or network["consoleErrors"]
        ), report["network"]
    (OUT / "visual-report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    )


def full_match(two_player=False):
    checkpoint = []
    with browser_page(WEB, width=960, height=540) as (page, network):
        # The solo presentation clock runs at 30 Hz, the two-controller clock at
        # 10 Hz. The normal match loop subdivides elapsed time into 60 Hz steps.
        # Full-render screenshots are captured separately from these clock runs.
        page.clock.install()
        page.add_init_script("""window.qaFrameQueue=new Map();let next=1;
          window.requestAnimationFrame=cb=>{const id=next++;qaFrameQueue.set(id,cb);return id};
          window.cancelAnimationFrame=id=>qaFrameQueue.delete(id);
          let now=performance.now();window.qaTime=now;
          window.qaStep=(n)=>{for(let i=0;i<n;i++){
            const pending=Array.from(qaFrameQueue.values());qaFrameQueue.clear();now+=window.qaFrameMS || 1000/30;window.qaTime=now;
            for(const callback of pending)callback(now);
          }};
          // The normal visual test exercises the unmodified software renderer.
          for(const f of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
            WebGL2RenderingContext.prototype[f]=function(){};
          }
        """)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_function(
            "window.fullCourt && document.body.dataset.screen==='home'",
            polling=100,
            timeout=120000,
        )

        def advance(n=2):
            page.evaluate("n=>qaStep(n)", n)

        def choose(key):
            page.locator(f'[data-action="{key}"]:visible').first.evaluate(
                "el=>el.click()"
            )
            advance()

        choose("settings")
        if two_player:
            page.evaluate(
                "qaPads.forEach(pad=>pad.connected=true);window.qaFrameMS=100"
            )
            choose("mode")
        for _ in range(8):
            if (
                "1 分钟" in page.locator('[data-action="length"]').inner_text()
                or "1分钟" in page.locator('[data-action="length"]').inner_text()
            ):
                break
            choose("length")
        print("settings", visible_text(page), flush=True)
        choose("back")
        choose("play")
        assert snap(page)["quarterSeconds"] == 60, snap(page)["quarterSeconds"]
        assert snap(page)["twoPlayer"] is two_player
        previous = 0
        for batch in range(240):
            state = snap(page)
            if state["quarter"] != previous:
                checkpoint.append(condensed(state))
                previous = state["quarter"]
                print("period", previous, state["score"], flush=True)
            if state["phase"] == "final":
                break
            if two_player:
                # Keep both controllers neutral in regulation. The real shot clock produces
                # turnovers until the scoreless tie triggers overtime.
                if state["quarter"] < 5 or state["phase"] != "live":
                    advance(50)
                    continue
                side = state["possession"]
                direction = state["attack"][side]
                holder = state["ball"]["owner"]
                if holder < 0:
                    advance(5)
                    continue
                distance = 10.5 - direction * state["players"][holder]["x"]
                page.evaluate("([id,dir])=>{qaPads[id].axes[0]=dir}", [side, direction])
                advance(max(1, min(55, round(distance * 10 / 4.25))))
                page.evaluate(
                    "id=>{const p=qaPads[id];p.axes[0]=0;Object.assign(p.buttons[2],{pressed:true,value:1})}",
                    side,
                )
                advance(4)
                page.evaluate(
                    "id=>Object.assign(qaPads[id].buttons[2],{pressed:false,value:0})",
                    side,
                )
                advance(12)
                continue
            # During human possessions: advance toward the attacking rim, then
            # shoot with the normal keyboard hold/release. AI runs the other side.
            if state["possession"] == 0 and state["phase"] == "live":
                key = "w"
                page.keyboard.down(key)
                advance(73)
                page.keyboard.up(key)
                page.keyboard.down("k")
                advance(19)
                page.keyboard.up("k")
                advance(36)
            else:
                advance(180)
        end = snap(page)
        assert (
            end["phase"] == "final"
            and end["quarter"] >= 4
            and end["score"][0] != end["score"][1]
        ), condensed(end)
        assert [q["quarter"] for q in checkpoint[:4]] == [1, 2, 3, 4], checkpoint
        assert checkpoint[1]["attack"] == checkpoint[0]["attack"] and checkpoint[2][
            "attack"
        ] == list(reversed(checkpoint[0]["attack"])), checkpoint
        assert page.locator("body").get_attribute("data-screen") == "final"
        if two_player:
            assert end["quarter"] >= 5 and checkpoint[4]["score"] == [0, 0]
        result = condensed(end)
        print("finished", result, visible_text(page), flush=True)
        choose("replay")
        restarted = snap(page)
        assert restarted["quarter"] == 1 and restarted["score"] == [0, 0]
        data = {
            "browser": network["browser"],
            "quarterStarts": checkpoint,
            "result": result,
            "replay": condensed(restarted),
            "errors": network["failures"] + network["consoleErrors"],
            "externalRequests": network["external"],
        }
        report_name = "overtime-report.json" if two_player else "clock-report.json"
        (OUT / report_name).write_text(
            json.dumps(data, indent=2, ensure_ascii=False) + "\n"
        )
        assert not data["errors"] and not data["externalRequests"], data


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Chromium checks for full-court basketball."
    )
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument(
        "--mode", choices=("visual", "clock", "overtime", "all"), default="all"
    )
    options = parser.parse_args()
    OUT = options.output
    OUT.mkdir(parents=True, exist_ok=True)
    if options.mode in ("visual", "all"):
        qa_visual()
    if options.mode in ("clock", "all"):
        full_match()

    if options.mode in ("overtime", "all"):
        full_match(two_player=True)
