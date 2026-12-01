"""Exercise the installed, original Emberwake project in Chromium. See QA.md."""
import argparse
from playwright.sync_api import sync_playwright

PAD_BUTTONS = {"A": 0, "B": 1, "X": 2, "Y": 3, "START": 9, "RIGHT": 15}
INSTALL_PAD = """
window.testPad = {connected:false, index:0, id:'test', mapping:'standard',
  axes:[0,0,0,0], buttons:Array.from({length:17}, () => ({pressed:false}))};
Object.defineProperty(navigator, 'getGamepads', {value:() => [testPad.connected ? testPad : null]});
"""
INSTALL_ROOM = """
window.testSeat = {id:1, transport:'phone', connected:false, x:0, y:0,
  start:false, a:false, b:false, buttonX:false, buttonY:false};
window.PureGameHost = {
  snapshot: () => JSON.stringify({players:[testSeat]}),
  getInfo: () => JSON.stringify({wifiController:{},qr:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII=',url:'http://192.0.2.1/'})
};
"""
MANAGER = """
<iframe title="game" allow="gamepad" style="position:fixed;inset:0;border:0;width:100%;height:100%"></iframe>
<script>
let revision = 0;
const seat = {id:1, transport:'wifi', session:'qa', controllerId:'qa', connected:false, buttons:{}};
const game = document.querySelector('iframe');
// Follow the real manager's ready/focus handshake before forwarding input.
addEventListener('message', event => {
  if (event.source === game.contentWindow && event.origin === location.origin &&
      event.data?.type === 'puretv:game-ready') {
    game.focus({preventScroll:true});
    publish();
  }
});
window.publish = () => document.querySelector('iframe').contentWindow.postMessage(
  {type:'puretv:controller-state',state:{revision:++revision, players:[seat]}}, location.origin);
</script>
"""


def frames(frame, count=2):
    frame.evaluate("""n => new Promise(resolve => {
      const tick=()=> --n ? requestAnimationFrame(tick) : resolve();
      requestAnimationFrame(tick);
    })""", count)


def button(frame, device, name, down):
    if device == "pad":
        frame.evaluate("([i,v])=>testPad.buttons[i].pressed=v", [PAD_BUTTONS[name], down])
    elif device == "desktop":
        frame.parent_frame.evaluate("([k,v])=>{seat.buttons[k]=v;publish()}", [name, down])
    elif device == "wifi":
        frame.evaluate("([k,v])=>testSeat.buttons[k]=v", [name, down])
    else:
        field = {"A":"a", "B":"b", "X":"buttonX", "Y":"buttonY", "START":"start", "RIGHT":"x"}[name]
        frame.evaluate("([k,v])=>testSeat[k]=v", [field, int(down) if name == "RIGHT" else down])
    frames(frame)


def tap(frame, device, name):
    button(frame, device, name, True)
    button(frame, device, name, False)


def ready(frame, selector):
    frame.wait_for_selector(selector, state="visible", timeout=120000)


def move(frame, device):
    # The original site's ?debug exposes live positions. Normal input drives every action.
    start = frame.evaluate("() => {const p=emberwake.game.sim.world.player; return [p.x,p.z]}")
    if device == "keyboard":
        frame.page.keyboard.down("d")
    else:
        button(frame, device, "RIGHT", True)
    try:
        frame.wait_for_function("""start => {
          const p=emberwake.game.sim.world.player;
          return Math.hypot(p.x-start[0],p.z-start[1]) > 0.15;
        }""", arg=start, timeout=120000)
    finally:
        if device == "keyboard":
            frame.page.keyboard.up("d")
        else:
            button(frame, device, "RIGHT", False)


def exercise(browser, base, kind, pixel_ratio):
    size = {"width": 1280, "height": 720} if kind == "pad" else {"width": 960, "height": 540}
    page = browser.new_page(viewport=size, locale="zh-CN", device_scale_factor=pixel_ratio)
    page.set_default_timeout(240000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    page.on("requestfailed", lambda r: errors.append(f"{r.failure} {r.url}"))
    try:
        if kind == "pad":
            page.add_init_script(INSTALL_PAD)
        if kind in ("wifi", "phone"):
            page.add_init_script(INSTALL_ROOM)
        if kind == "desktop":
            page.route("**/test-manager", lambda route: route.fulfill(content_type="text/html", body=MANAGER))
            page.goto(base + "/test-manager")
            page.locator("iframe").evaluate("(el,url)=>el.src=url", base + "/emberwake/tv.html?debug")
            # Start at the manager's normal game URL and send its normal postMessage snapshots.
            frame = page.frames[-1]
        else:
            entry = "android-entry.html" if kind in ("wifi", "phone") else "tv.html"
            page.goto(f"{base}/emberwake/{entry}?debug", wait_until="domcontentloaded")
            frame = page.main_frame
        ready(frame, "#ui[data-screen=title]")
        if kind == "pad":
            frame.evaluate("testPad.connected=true")
        elif kind == "desktop":
            page.evaluate("seat.connected=true;publish()")
        elif kind in ("phone", "wifi"):
            ready(frame, "#playlink-controller-panel img")
            if kind == "wifi":
                frame.evaluate("Object.assign(testSeat,{transport:'wifi',controllerId:'qa',session:'qa',buttons:{}})")
            frame.evaluate("testSeat.connected=true")
            frame.wait_for_selector("#playlink-controller-panel",state="hidden")
        frames(frame)
        if kind == "keyboard":
            frame.locator(".ew-title__menu .ew-btn--primary").click()
            frame.locator(".ew-title__heroes .ew-btn--primary").click()
        else:
            tap(frame, kind, "A")
            ready(frame, ".ew-title__heroes:not([hidden])")
            tap(frame, kind, "A")
        ready(frame, "#ui[data-screen=none] .ew-resources")
        assert not frame.locator("#playlink-controller-panel").is_visible()
        print(f"{kind} started", flush=True)
        move(frame, kind)
        print(f"{kind} moved", flush=True)
        # Open/close original crafting controls and pause menu without changing any rules.
        if kind == "keyboard":
            page.keyboard.press("c")
        else:
            tap(frame, kind, "X")
        ready(frame, ".ew-panel--craft:not([hidden])")
        if kind == "keyboard":
            frame.locator(".ew-panel--craft .ew-panel__close").click()
            page.keyboard.press("Escape")
        else:
            tap(frame, kind, "B")
            tap(frame, kind, "START")
        ready(frame, "#ui[data-screen=pause] .ew-pause")
        assert frame.locator(".ew-pause__settings [role=radio]").count() == 3
        assert frame.locator(".ew-slider__input").count() == 4
        if kind == "keyboard":
            quality = frame.locator(".ew-pause__settings [role=radio]").first
            quality.click()
            assert quality.get_attribute("aria-checked") == "true"
            frame.locator(".ew-pause .ew-btn--primary").click()
        else:
            tap(frame, kind, "START")
        ready(frame, "#ui[data-screen=none] .ew-resources")
        if kind != "keyboard":
            # Check that switching away from a held input releases it in the original document.
            frame.evaluate("""() => {window.testUp=[];addEventListener('keyup',e=>testUp.push(e.code))}""")
            button(frame, kind, "RIGHT", True)
            if kind == "pad":
                frame.evaluate("testPad.connected=false")
            elif kind == "desktop":
                page.evaluate("seat.connected=false;publish()")
            else:
                frame.evaluate("testSeat.connected=false")
            frame.wait_for_function("testUp.includes('ArrowRight')", timeout=30000)
        if kind == "desktop":
            # Reacquire mouse focus after wireless input then start a fresh English session.
            frame.locator(".ew-rail__group--build .ew-rail__head").click()
            ready(frame, ".ew-panel--build:not([hidden])")
            frame.goto(base + "/emberwake/tv.html?lang=en")
            ready(frame, "#ui[data-screen=title] .ew-title__menu")
            assert frame.locator("html").get_attribute("lang") == "en"
        assert not errors, errors
        print(f"{kind} {size['width']}×{size['height']} passed", flush=True)
    finally:
        if errors:
            print(errors, flush=True)
        page.close()


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--base", required=True, help="HTTP URL of the assembled web directory")
    args.add_argument("--chromium", default="/usr/bin/chromium")
    args.add_argument("--kind", action="append", choices=["keyboard", "pad", "desktop", "phone", "wifi"])
    args.add_argument("--pixel-ratio", type=float, default=1, help="Emulated device pixel ratio for software rendering")
    args.add_argument("--angle", default="swiftshader", choices=["swiftshader", "gl-egl"])
    opts = args.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=opts.chromium,
            args=["--use-angle=" + opts.angle, "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for kind in opts.kind or ["keyboard", "pad", "desktop", "phone", "wifi"]:
            exercise(browser, opts.base.rstrip("/"), kind, opts.pixel_ratio)
        browser.close()
