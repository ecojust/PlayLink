"""Chromium gameplay comparison. Requires Python Playwright and an installed Chromium."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

GUIDE = Path(__file__).resolve().parent
REPO = GUIDE.parents[3]
WEB = Path(os.environ.get("QA_WEB_ROOT", REPO / "game-library" / "web"))
WIDTH, HEIGHT = 960, 540
WARMUP, FRAMES = 12, 35
os.environ.setdefault("EGL_PLATFORM", "surfaceless")
os.environ.setdefault("LIBGL_ALWAYS_SOFTWARE", "1")
FLAGS = [
    "--use-gl=angle",
    "--use-angle=gl-egl",
    "--ignore-gpu-blocklist",
    "--disable-software-rasterizer",
    "--ozone-platform=headless",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
]


class Files(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


SAMPLE = """({warmup, count}) => new Promise((resolve,reject) => {
    const app = window.__app, canvas = document.querySelector('#view');
    const startD = app.physics.state.d;
    let previous = -1, total = 0, firstSample;
    const gaps = [], draws = [], tris = [], sizes = new Set();
    const timeout=setTimeout(()=>reject(Error('Frame sampling stalled: '+JSON.stringify({
        paused:app.ctx.state.paused,hidden:document.hidden,focused:document.hasFocus(),
        frame:app.frame.count, measured:gaps.length}))),420000);
    function frame(timestamp) {
        const n = app.frame.count;
        if(n%10===0 && n!==previous)console.info("qa-frame",n);
        if (n >= warmup && n !== previous) {
            if (previous === -1) firstSample=n;
            if (previous !== -1) {
                gaps.push(timestamp - total);
                draws.push(app.ctx.renderer.info.render.calls);
                tris.push(app.ctx.renderer.info.render.triangles);
                sizes.add(canvas.width+'x'+canvas.height);
            }
            previous = n;
            total = timestamp;
        }
        if (gaps.length < count) return requestAnimationFrame(frame);
        const mean = a => a.reduce((v,x) => v + x, 0) / a.length;
        const quantile = (a,p) => a.toSorted((x,y) => x-y)[Math.ceil(a.length*p)-1];
        clearTimeout(timeout);
        resolve({frames:gaps.length, first_frame:firstSample, last_frame:n,
            elapsed_s:gaps.reduce((v,x) => v+x,0)/1000,
            fps:1000/mean(gaps), median_ms:quantile(gaps,.5), p95_ms:quantile(gaps,.95),
            mean_draw_calls:mean(draws), mean_triangles:mean(tris), canvas_pixels:[...sizes],
            quality:app.ctx.config.name, start_distance_m:startD, end_distance_m:app.physics.state.d,
            autopilot:app.ctx.state.autopilot, camera:app.ctx.state.cameraMode,
            gpu:(()=>{const gl=app.ctx.renderer.getContext();return gl.getParameter(
               gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})(),
            shader_programs:app.ctx.renderer.info.programs.length});
    }
    requestAnimationFrame(frame);
})"""


STATE = """() => {
    const a = window.__app, s = a.physics.state;
    return {m:s.d, speed_kmh:s.speed*3.6, camera:a.ctx.state.cameraMode,
            paused:a.ctx.state.paused, autopilot:a.ctx.state.autopilot};
}"""


def wait_for(page, test, arg=None):
    page.wait_for_function(test, arg=arg, polling="raf", timeout=90000)


def controls(page):
    result = {}
    # All state changes are made through the game's own keyboard or Gamepad API.
    page.keyboard.down("w")
    try:
        wait_for(page, "!__app.ctx.state.autopilot && __app.physics.state.speed > 2")
        start = page.evaluate(STATE)
        wait_for(page, "(d) => __app.physics.state.d > d+1", start["m"])
        result["keyboard_driving"] = [start, page.evaluate(STATE)]
    finally:
        page.keyboard.up("w")
    initial_camera = page.evaluate("__app.ctx.state.cameraMode")
    page.keyboard.press("c")
    wait_for(page, "(old) => __app.ctx.state.cameraMode !== old", initial_camera)
    result["keyboard_camera"] = [initial_camera, page.evaluate("__app.ctx.state.cameraMode")]
    page.keyboard.press("4")
    wait_for(page, '__app.ctx.state.cameraMode === "cockpit"')
    result["keyboard_cockpit"] = page.evaluate(STATE)
    page.keyboard.press("r")
    wait_for(page, "Math.abs(__app.physics.state.speed)<1")
    result["keyboard_reset"] = page.evaluate(STATE)
    page.keyboard.press("p")
    wait_for(page, "__app.ctx.state.autopilot")
    page.keyboard.press("Escape")
    wait_for(page, "__app.ctx.state.paused")
    stopped = page.evaluate(STATE)
    if page.locator(".city-route").count():
        wait_for(page, 'document.querySelector(".city-route span").textContent.includes("km")')
        result["pause_map"] = page.evaluate(
            """() => {
            const map = window.horizonCity.map, car = __app.physics.body;
            const card = document.querySelector('.city-route'), canvas = card.querySelector('canvas');
            const course = Array.from({length:Math.ceil(map.routeLength/10)},(_,i)=>map.sampleRoute(i*10));
            const xs=course.map(p=>p.x), zs=course.map(p=>p.z);
            const loX=Math.min(...xs),hiX=Math.max(...xs),loZ=Math.min(...zs),hiZ=Math.max(...zs);
            const w=canvas.width,h=canvas.height, k=Math.min((w-30)/(hiX-loX),(h-26)/(hiZ-loZ));
            const x=Math.round(w/2+(car.x-(hiX+loX)/2)*k);
            const y=Math.round(h/2+(car.z-(hiZ+loZ)/2)*k);
            const px=canvas.getContext('2d').getImageData(x-4,y-4,9,9).data;
            let light=0;for(let i=0;i<px.length;i+=4) if(px[i]>239 && px[i+1]>233 && px[i+2]>216)light++;
            return {caption:card.querySelector('span').textContent,
                car_xz:[car.x,car.z],marker_xy:[x,y],marker_light_pixels:light,
                road:map.nearestRoute(car.x,car.z).roadName,canvas:[w,h]};
        }"""
        )
        overlay = result["pause_map"]
        assert overlay["road"] in overlay["caption"] and overlay["marker_light_pixels"] > 5, overlay
    page.wait_for_timeout(1000)
    assert abs(page.evaluate(STATE)["m"] - stopped["m"]) < 0.001
    page.keyboard.press("Escape")
    wait_for(page, "!__app.ctx.state.paused")
    result["autopilot_pause_resume"] = [stopped, page.evaluate(STATE)]
    page.evaluate(
        """() => {
        window.testPad = {id:'Standard QA gamepad',index:0,mapping:'standard',connected:true,
            axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
        Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[testPad]});
    }"""
    )
    wait_for(page, 'document.querySelector(".horizon-pad-status")?.hidden === false')
    page.evaluate(
        """() => {
        testPad.axes[0]=.68;
        testPad.buttons[7]={pressed:true,value:.8};
    }"""
    )
    wait_for(page, "(__app.controls._readGamepad()?.steer||0)>.1 && !__app.ctx.state.autopilot")
    result["simulated_gamepad_drive"] = page.evaluate("__app.controls._readGamepad()")
    assert abs(result["simulated_gamepad_drive"]["throttle"] - 0.8) < 0.001
    page.evaluate("testPad.axes[0]=0; testPad.buttons[7]={pressed:false,value:0}")
    wait_for(page, "__app.controls._readGamepad().throttle === 0")
    old = page.evaluate("__app.ctx.state.cameraMode")
    page.evaluate("testPad.buttons[3]={pressed:true,value:1}")
    wait_for(page, "(old)=>__app.ctx.state.cameraMode!==old", old)
    result["simulated_gamepad_camera"] = [old, page.evaluate("__app.ctx.state.cameraMode")]
    page.evaluate("testPad.buttons[3]={pressed:false,value:0};testPad.connected=false")
    wait_for(page, "__app.ctx.state.paused")
    result["simulated_gamepad_disconnect_pauses"] = True
    return result


def run(slug, output, executable, check_inputs=False, screenshots=None, after_inputs=None):
    with ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(Files, directory=WEB)
    ) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        with pw.chromium.launch(executable_path=executable, args=FLAGS) as browser:
            page = browser.new_page(
                viewport={"width": WIDTH, "height": HEIGHT}, device_scale_factor=1, locale="zh-CN"
            )
            errors = []
            gl_warnings = set()
            scripts = {}
            bad_responses = []
            page.on("pageerror", lambda exc: errors.append(str(exc)))

            def console_message(msg):
                if msg.type == "error":
                    errors.append(msg.text)
                    print("console.error", msg.text, flush=True)
                elif msg.type == "warning" and ("GL_INVALID_" in msg.text or "Shader Error" in msg.text):
                    text = msg.text.split("] ", 1)[-1]
                    if text not in gl_warnings:
                        print("WebGL warning", text, flush=True)
                        gl_warnings.add(text)
                elif msg.text.startswith("qa-frame"):
                    print(msg.text, flush=True)

            page.on("console", console_message)

            def response_received(response):
                path = urlsplit(response.url).path
                if path.endswith(".js") and path.startswith("/" + slug + "/"):
                    scripts[Path(path).name] = response
                if response.status >= 400:
                    bad_responses.append([path, response.status])

            page.on("response", response_received)
            t0 = time.perf_counter()
            url = f"http://127.0.0.1:{server.server_port}/{slug}/tv.html?q=low&t=15&weather=clear&d=120"
            page.goto(url, wait_until="domcontentloaded", timeout=180000)
            page.bring_to_front()
            failure = ".horizon-startup-error,.city-load-error"
            page.wait_for_function(
                "(failure)=>window.__app?.frame?.count>1 || document.querySelector(failure)",
                arg=failure,
                timeout=300000,
            )
            assert not page.locator(failure).count(), page.locator(failure).first.text_content()
            first = time.perf_counter() - t0
            activity = page.evaluate(
                "({hidden:document.hidden,focused:document.hasFocus(), paused:__app.ctx.state.paused})"
            )
            assert activity == {"hidden": False, "focused": True, "paused": False}, activity
            print(slug, "rendering", round(first, 1), "s", activity, flush=True)
            metrics = page.evaluate(SAMPLE, {"warmup": WARMUP, "count": FRAMES})
            assert metrics["autopilot"] and metrics["end_distance_m"] > metrics["start_distance_m"] + 2
            assert len(metrics["canvas_pixels"]) == 1 and metrics["quality"] == "low"
            assert not errors, errors
            result = {
                "game": slug,
                "entry": slug + "/tv.html",
                "browser": browser.version,
                "viewport_css_px": [WIDTH, HEIGHT],
                "device_scale_factor": 1,
                "renderer_flags": FLAGS,
                "warmup_frames": WARMUP,
                "sample_frames": FRAMES,
                "time_hours": 15,
                "weather": "clear",
                "first_live_observed_s": first,
                "initial_activity": activity,
                "renderer": metrics,
                "page_errors": errors,
                "webgl_warnings": sorted(gl_warnings),
            }
            if screenshots:
                screenshots.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=screenshots / "driving.jpg", type="jpeg", quality=89)
            if check_inputs:
                result["inputs"] = controls(page)
                assert not errors, errors
            if after_inputs:
                after_inputs(page)
            assert not gl_warnings, sorted(gl_warnings)
            assert not bad_responses, bad_responses
            result["source_sha256"] = {
                name: hashlib.sha256(response.body()).hexdigest()
                for name, response in sorted(scripts.items())
            }
            output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
            print(json.dumps(metrics, ensure_ascii=False), flush=True)
        server.shutdown()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slug", choices=["horizon-drive", "lujiazui-drive"])
    parser.add_argument("output", type=Path)
    parser.add_argument("--chromium", default=os.environ.get("CHROMIUM") or shutil.which("chromium"))
    parser.add_argument("--controls", action="store_true")
    parser.add_argument(
        "--screenshots", type=Path, help="save the live gameplay screenshot driving.jpg to this directory"
    )
    args = parser.parse_args()
    run(args.slug, args.output, args.chromium, args.controls, args.screenshots)
