#!/usr/bin/env python3
"""Headless homepage regression. Synthetic gamepads and inert game frames only.

Requires Python playwright and Chromium. Run: python web/tests/browser.py
Use --base-url URL to test an existing server. No physical controller is implied.
"""
import argparse
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import time
import urllib.request

from playwright.sync_api import sync_playwright, expect


ROOT = Path(__file__).resolve().parents[2]
GAMEPAD_SCRIPT = """
window.__testPads = [];
try {
  if (window.parent !== window) window.__testPads = structuredClone(parent.__testPads || []);
} catch { /* Cross-origin guard fixture. */ }
window.__frameMessages = [];
window.addEventListener('message', event => {
  if (event.data && typeof event.data.type === 'string') {
    window.__frameMessages.push({type: event.data.type, session: event.data.session,
      reason: event.data.reason, origin: event.origin});
  }
});
Object.defineProperty(navigator, 'getGamepads', {
  configurable: true, value: () => window.__testPads,
});
"""
FIXTURE = """<!doctype html><html lang="zh-CN"><title>测试游戏</title>
<body><h1>测试游戏入口</h1><button id="fixture-button">游戏内按钮</button></body></html>"""
IMAGE = """<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320">
<rect width="320" height="320" fill="#466f5d"/><circle cx="160" cy="160" r="64" fill="#b6d5bf"/>
</svg>"""


def set_pad(page, held=(), axes=(0, 0), connected=True, identity="Synthetic standard gamepad", mapping="standard", scope="all"):
    """Synthetic physical state; isolate parent/child to prove input ownership."""
    pad = {"index": 0, "id": identity, "mapping": mapping, "connected": True,
           "axes": list(axes), "buttons": [{"pressed": i in held, "value": int(i in held)} for i in range(17)]}
    pads = [pad] if connected else []
    if scope in ("all", "parent"):
        page.evaluate("pads => window.__testPads = pads", pads)
    if scope in ("all", "child"):
        for frame in page.frames:
            if frame == page.main_frame or frame.is_detached():
                continue
            try:
                frame.evaluate("pads => window.__testPads = pads", pads)
            except Exception:
                if not frame.is_detached():
                    raise
    page.wait_for_timeout(85)


def press_pad(page, *buttons, scope="all"):
    set_pad(page, held=buttons, scope=scope)
    set_pad(page, scope=scope)


def game_frame(page):
    expect(page.locator("#game-frame")).to_have_count(1)
    return page.locator("#game-frame").element_handle().content_frame()


def ready_game(page):
    expect(page.locator("#player")).to_be_visible()
    expect(page.frame_locator("#game-frame").locator("#fixture-button")).to_be_visible()
    frame = game_frame(page)
    frame.wait_for_function("window.__frameMessages.some(message => message.type === 'playlink:frame-init')")
    page.frame_locator("#game-frame").locator("#fixture-button").click()
    return frame


def frame_session(frame):
    return frame.evaluate("window.__frameMessages.find(message => message.type === 'playlink:frame-init').session")


def assert_closed(page):
    expect(page.locator("#player")).to_be_hidden()
    expect(page.locator("#game-frame")).to_have_count(0)
    assert not page.locator(".shell").evaluate("node => node.inert")


def full_viewport_frame(page):
    box = page.locator("#game-frame").bounding_box()
    viewport = page.evaluate("({width: innerWidth, height: innerHeight})")
    assert box is not None
    assert abs(box["x"]) < 1 and abs(box["y"]) < 1, box
    assert abs(box["width"] - viewport["width"]) < 1, (box, viewport)
    assert abs(box["height"] - viewport["height"]) < 1, (box, viewport)
    return {"frame": box, "viewport": viewport}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url")
    parser.add_argument("--chromium", default="/usr/bin/chromium")
    parser.add_argument("--output", default=str(Path(tempfile.gettempdir()) / "playlink-web-browser"))
    args = parser.parse_args()
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    server = None
    results = []
    try:
        url = args.base_url
        if not url:
            with socket.socket() as sock:
                sock.bind(("127.0.0.1", 0))
                port = sock.getsockname()[1]
            url = f"http://127.0.0.1:{port}/"
            server = subprocess.Popen(["node", "dev-server.mjs"], cwd=ROOT / "web",
                                      env={**os.environ, "PORT": str(port)}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
            deadline = time.monotonic() + 30
            while time.monotonic() < deadline:
                try:
                    with urllib.request.urlopen(url, timeout=1) as response:
                        if response.status == 200:
                            break
                except OSError:
                    if server.poll() is not None:
                        raise RuntimeError(server.stdout.read().decode())
                    time.sleep(.1)
            else:
                raise RuntimeError("Test server did not start")
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=args.chromium, headless=True, args=["--no-sandbox"])

            def run(name, callback, viewport=None):
                context = browser.new_context(viewport=viewport or {"width": 1280, "height": 720})
                context.add_init_script(GAMEPAD_SCRIPT)
                context.route("**/games/*/tv.html*", lambda route: route.fulfill(content_type="text/html", body=FIXTURE))
                context.route("**/games/*/thumb.png*", lambda route: route.fulfill(content_type="image/svg+xml", body=IMAGE))
                # All frame tests exercise the production same-origin topology.
                def local_catalog(route):
                    response = route.fetch()
                    catalog = response.json()
                    for game in catalog["games"]:
                        game["url"] = f"/games/{game['id']}/tv.html"
                        game["cover"] = f"/games/{game['id']}/thumb.png"
                    route.fulfill(response=response, json=catalog)
                context.route("**/catalog.json", local_catalog)
                page = context.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                try:
                    page.goto(url, wait_until="networkidle")
                    expect(page.locator(".game-card").first).to_be_visible()
                    page.bring_to_front()
                    details = callback(page)
                    assert not errors, f"Browser exceptions: {errors}"
                    results.append({"name": name, "status": "passed", **({"details": details} if details else {})})
                    print(f"PASS {name}")
                except Exception as error:
                    page.screenshot(path=str(output / f"{name}-failed.png"), full_page=True)
                    results.append({"name": name, "status": "failed", "error": str(error), "browserErrors": errors})
                    print(f"FAIL {name}: {error}")
                finally:
                    context.close()

            run("keyboard-and-mouse", keyboard_and_mouse)
            run("keyboard-player-return", keyboard_player_return)
            run("same-origin-game-exit", same_origin_game_exit, {"width": 960, "height": 540})
            run("frame-input-ownership", frame_input_ownership)
            run("gamepad-return-parent-control-focus", gamepad_return_parent_control_focus)
            run("gamepad-ignore-outside-app", gamepad_ignore_outside_app)
            run("held-input-resume", held_input_resume)
            run("stale-frame-messages", stale_frame_messages)
            run("bridge-load-recovery", bridge_load_recovery)
            run("bridge-timeout-recovery", bridge_timeout_recovery)
            run("game-load-recovery", game_load_recovery)
            run("frame-reload", frame_reload)
            run("gamepad-launch-and-return", gamepad_launch_and_return)
            run("gamepad-reconnect", gamepad_reconnect)
            run("nonstandard-gamepad", nonstandard_gamepad)
            run("search-and-empty-state", search_and_empty_state)
            run("favorites-and-recent", favorites_and_recent)
            run("controller-settings", controller_settings)
            run("mobile-layout", mobile_layout, {"width": 390, "height": 844})
            browser.close()
    finally:
        if server:
            server.terminate()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()
        (output / "results.json").write_text(json.dumps({
            "syntheticGamepad": True, "fixtureGameFrames": True,
            "physicalGamepadTested": False, "physicalTvTested": False, "physicalPhoneTested": False,
            "tests": results,
        }, ensure_ascii=False, indent=2) + "\n")
    if any(result["status"] != "passed" for result in results):
        raise SystemExit(1)


def keyboard_and_mouse(page):
    cards = page.locator(".game-card")
    cards.first.focus()
    initial = page.locator("#detail-title").inner_text()
    page.keyboard.press("ArrowRight")
    expect(page.locator("#detail-title")).not_to_have_text(initial)
    page.keyboard.press("Enter")
    expect(page.locator("#player")).to_be_visible()
    expect(page.frame_locator("#game-frame").locator("#fixture-button")).to_be_visible()
    page.locator("#exit-game").click()
    expect(page.locator("#player")).to_be_hidden()
    page.locator("#play").click()
    expect(page.locator("#player")).to_be_visible()
    page.locator("#exit-game").click()


def desktop_fit(page):
    dimensions = page.evaluate("""({
      scrollHeight: document.documentElement.scrollHeight, height: innerHeight,
      scrollWidth: document.documentElement.scrollWidth, width: innerWidth
    })""")
    assert dimensions["scrollHeight"] <= dimensions["height"], f"Desktop vertical overflow: {dimensions}"
    assert dimensions["scrollWidth"] <= dimensions["width"], f"Desktop horizontal overflow: {dimensions}"
    return dimensions


def keyboard_player_return(page):
    layout = desktop_fit(page)
    page.locator(".game-card").first.focus()
    page.keyboard.press("Enter")
    expect(page.locator("#player")).to_be_visible()
    expect(page.frame_locator("#game-frame").locator("#fixture-button")).to_be_visible()
    # The floating return button retains native keyboard activation while menu input is off.
    page.locator("#exit-game").focus()
    expect(page.locator("#exit-game")).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.locator("#player")).to_be_hidden()
    expect(page.locator(".game-card").first).to_be_focused()
    return {"layout": layout}


def same_origin_game_exit(page):
    layout = desktop_fit(page)
    page.locator("#play").click()
    frame = ready_game(page)
    bounds = full_viewport_frame(page)
    session = frame_session(frame)
    assert isinstance(session, str) and session
    # Genuine child ready/init messages prove the actual bridge is running.
    assert page.evaluate("session => window.__frameMessages.some(m => m.type === 'playlink:frame-ready' && m.session === session)", session)
    page.keyboard.press("Shift+Escape")
    assert_closed(page)
    assert page.evaluate("session => window.__frameMessages.some(m => m.type === 'puretv:game-exit' && m.session === session)", session)

    page.locator("#play").click()
    frame = ready_game(page)
    session = frame_session(frame)
    # A correct type, origin and session are insufficient if source is not game.
    page.evaluate("session => window.postMessage({type: 'puretv:game-exit', session}, location.origin)", session)
    page.wait_for_timeout(100)
    expect(page.locator("#player")).to_be_visible()
    frame.evaluate("parent.postMessage({type: 'puretv:game-exit', session: 'incorrect-session'}, location.origin)")
    page.wait_for_timeout(100)
    expect(page.locator("#player")).to_be_visible()
    # Synthetic protocol guard test: genuine WindowProxy, incorrect origin.
    page.evaluate("""session => window.dispatchEvent(new MessageEvent('message', {
      source: document.querySelector('#game-frame').contentWindow,
      origin: 'https://untrusted.invalid', data: {type: 'puretv:game-exit', session}
    }))""", session)
    expect(page.locator("#player")).to_be_visible()
    frame.evaluate("window.PlayLinkFrame.requestExit()")
    assert_closed(page)
    return {"layout": layout, **bounds, "readyInitHandshake": True,
            "validatedExitMessageSource": True, "validatedExitMessageOrigin": True,
            "validatedExitMessageSession": True}


def frame_input_ownership(page):
    page.locator(".game-card").nth(1).focus()
    title = page.locator("#detail-title").inner_text()
    set_pad(page)
    press_pad(page, 0)
    frame = ready_game(page)
    session = frame_session(frame)
    # Only the parent sees these inputs. It must not close or navigate underneath.
    set_pad(page, held=(0, 5, 16), axes=(1, 0), scope="parent")
    page.wait_for_timeout(450)
    expect(page.locator("#player")).to_be_visible()
    expect(page.locator("#detail-title")).to_have_text(title)
    expect(page.locator('[data-category="all"]')).to_have_attribute("aria-pressed", "true")
    assert page.locator(".shell").evaluate("node => node.inert")
    set_pad(page, scope="parent")
    set_pad(page, scope="child")
    press_pad(page, 8, 9, scope="child")
    assert_closed(page)
    assert page.evaluate("session => window.__frameMessages.some(m => m.type === 'puretv:game-exit' && m.session === session)", session)
    expect(page.locator(".game-card").nth(1)).to_be_focused()
    press_pad(page, 15, scope="parent")
    expect(page.locator("#detail-title")).not_to_have_text(title)
    return {"parentGameInputSuppressed": True, "exitProducedByChild": True, "menuInputRestored": True}



def gamepad_return_parent_control_focus(page):
    for home_buttons in [(16,), (8, 9)]:
        page.locator("#play").click()
        ready_game(page)
        set_pad(page, scope="child")
        # Change DOM focus and press Home in one task. Clearing the child's input
        # baseline on an in-app blur would swallow this legitimate new press.
        focus_state = page.evaluate("""buttons => {
          document.querySelector('#exit-game').focus();
          const game = document.querySelector('#game-frame').contentWindow;
          for (const index of buttons) game.__testPads[0].buttons[index] = {pressed: true, value: 1};
          return {parent: document.hasFocus(), child: game.document.hasFocus(),
            active: document.activeElement.id};
        }""", list(home_buttons))
        assert focus_state == {"parent": True, "child": False, "active": "exit-game"}
        assert_closed(page)
    return {"childHomeWithParentFocused": True, "childSelectStartWithParentFocused": True,
            "focusAndHomeInSameTask": True}


def gamepad_ignore_outside_app(page):
    page.locator("#play").click()
    frame = ready_game(page)
    set_pad(page, scope="child")
    # Headless Chromium keeps hasFocus true for several tabs. Model losing OS
    # focus in both documents explicitly; do not claim a physical focus test.
    lose_focus = """() => {
      Object.defineProperty(document, 'hasFocus', {configurable: true, value: () => false});
      window.dispatchEvent(new Event('blur'));
    }"""
    page.evaluate(lose_focus)
    frame.evaluate(lose_focus)
    set_pad(page, held=(16,), scope="child")
    page.wait_for_timeout(200)
    expect(page.locator("#player")).to_be_visible()
    restore_focus = """() => {
      delete document.hasFocus;
      window.dispatchEvent(new Event('focus'));
    }"""
    page.evaluate(restore_focus)
    frame.evaluate(restore_focus)
    page.wait_for_timeout(200)
    # Restored focus cannot turn an already held Home into a new press.
    expect(page.locator("#player")).to_be_visible()
    set_pad(page, scope="child")
    press_pad(page, 16, scope="child")
    assert_closed(page)
    return {"simulatedAppFocus": True, "backgroundHomeIgnored": True,
            "heldHomeAfterFocusRestoreIgnored": True}


def held_input_resume(page):
    page.locator(".game-card").nth(1).focus()
    title = page.locator("#detail-title").inner_text()
    set_pad(page)
    press_pad(page, 0)
    ready_game(page)
    set_pad(page, held=(0,), axes=(1, 0), scope="parent")
    set_pad(page, scope="child")
    set_pad(page, held=(0, 8, 9), axes=(1, 0), scope="child")
    assert_closed(page)
    page.wait_for_timeout(500)
    expect(page.locator("#player")).to_be_hidden()
    expect(page.locator("#detail-title")).to_have_text(title)
    expect(page.locator(".game-card").nth(1)).to_be_focused()
    set_pad(page)
    press_pad(page, 15)
    expect(page.locator("#detail-title")).not_to_have_text(title)
    press_pad(page, 0)
    ready_game(page)
    press_pad(page, 16, scope="child")
    assert_closed(page)


def stale_frame_messages(page):
    page.locator("#play").click()
    old_frame = ready_game(page)
    old_session = frame_session(old_frame)
    page.evaluate("window.__oldGameWindow = document.querySelector('#game-frame').contentWindow")
    old_frame.evaluate("window.PlayLinkFrame.requestExit()")
    assert_closed(page)
    page.locator("#play").click()
    current = ready_game(page)
    current_session = frame_session(current)
    assert old_session != current_session
    assert page.evaluate("window.__oldGameWindow !== document.querySelector('#game-frame').contentWindow")
    page.evaluate("""session => window.dispatchEvent(new MessageEvent('message', {
      source: window.__oldGameWindow, origin: location.origin,
      data: {type: 'puretv:game-exit', session}
    }))""", current_session)
    expect(page.locator("#player")).to_be_visible()
    current.evaluate("session => parent.postMessage({type: 'puretv:game-exit', session}, location.origin)", old_session)
    page.wait_for_timeout(100)
    expect(page.locator("#player")).to_be_visible()
    # Existing game SDK exit messages without a session remain compatible.
    current.evaluate("parent.postMessage({type: 'puretv:game-exit'}, location.origin)")
    assert_closed(page)


def bridge_load_recovery(page):
    route_pattern = "**/frame-bridge.js*"
    page.route(route_pattern, lambda route: route.abort())
    page.locator("#play").click()
    assert_closed(page)
    expect(page.locator("#toast")).to_contain_text("已回到游戏库")
    page.unroute(route_pattern)
    initial = page.locator("#detail-title").inner_text()
    set_pad(page)
    press_pad(page, 15)
    expect(page.locator("#detail-title")).not_to_have_text(initial)
    press_pad(page, 0)
    ready_game(page)
    press_pad(page, 16, scope="child")
    assert_closed(page)



def bridge_timeout_recovery(page):
    route_pattern = "**/frame-bridge.js*"
    page.route(route_pattern, lambda route: route.fulfill(content_type="text/javascript", body="/* No ready handshake. */"))
    page.locator("#play").click()
    expect(page.locator("#player")).to_be_visible()
    expect(page.locator("#player")).to_be_hidden(timeout=8000)
    assert_closed(page)
    expect(page.locator("#toast")).to_contain_text("已回到游戏库")
    page.unroute(route_pattern)
    page.keyboard.press("ArrowRight")
    expect(page.locator(".game-card").nth(1)).to_be_focused()


def game_load_recovery(page):
    route_pattern = "**/games/*/tv.html*"
    page.route(route_pattern, lambda route: route.abort())
    page.locator("#play").click()
    assert_closed(page)
    expect(page.locator("#toast")).to_contain_text("已回到游戏库")
    page.unroute(route_pattern)
    page.keyboard.press("Enter")
    ready_game(page)
    page.keyboard.press("Shift+Escape")
    assert_closed(page)


def frame_reload(page):
    page.locator("#play").click()
    frame = ready_game(page)
    session = frame_session(frame)
    frame.evaluate("location.reload()")
    page.wait_for_timeout(150)
    frame = ready_game(page)
    assert frame_session(frame) == session
    set_pad(page, scope="child")
    press_pad(page, 8, 9, scope="child")
    assert_closed(page)


def gamepad_launch_and_return(page):
    page.locator(".game-card").first.focus()
    initial = page.locator("#detail-title").inner_text()
    set_pad(page)
    set_pad(page, axes=(1, 0))
    set_pad(page)
    expect(page.locator("#detail-title")).not_to_have_text(initial)
    press_pad(page, 0)
    ready_game(page)
    press_pad(page, 16)
    assert_closed(page)
    press_pad(page, 0)
    ready_game(page)
    press_pad(page, 8, 9)
    assert_closed(page)


def gamepad_reconnect(page):
    page.locator(".game-card").first.focus()
    set_pad(page, held=(0,))
    expect(page.locator("#player")).to_be_hidden()
    set_pad(page)
    press_pad(page, 0)
    ready_game(page)
    press_pad(page, 16)
    assert_closed(page)
    set_pad(page, connected=False)
    expect(page.locator("#connection-text")).to_contain_text("连接手柄")
    set_pad(page, held=(0,), identity="Reconnected controller")
    expect(page.locator("#player")).to_be_hidden()
    set_pad(page, identity="Reconnected controller")
    set_pad(page, held=(0,), identity="Reconnected controller")
    expect(page.locator("#player")).to_be_visible()


def nonstandard_gamepad(page):
    page.locator(".game-card").first.focus()
    title = page.locator("#detail-title").inner_text()
    set_pad(page, mapping="")
    expect(page.locator("#connection-text")).to_contain_text("1 个手柄")
    set_pad(page, held=(0,), axes=(1, 0), mapping="")
    expect(page.locator("#player")).to_be_hidden()
    expect(page.locator("#detail-title")).to_have_text(title)
    page.locator("#controller-button").click()
    expect(page.locator("#modal-body")).to_contain_text("非标准映射")
    page.locator("#modal-close").click()


def search_and_empty_state(page):
    page.locator("#search-button").click()
    expect(page.locator("#modal")).to_be_visible()
    search = page.locator("#modal input[type=search]")
    search.fill("不存在的游戏-000000")
    page.keyboard.press("ArrowLeft")
    expect(search).to_have_value("不存在的游戏-000000")
    page.keyboard.press("Enter")
    expect(page.locator("#modal")).to_be_hidden()
    expect(page.locator("#empty-state")).to_be_visible()
    expect(page.locator(".game-card")).to_have_count(0)
    page.keyboard.press("Escape")
    expect(page.locator(".game-card").first).to_be_visible()
    page.keyboard.press("/")
    expect(search).to_be_focused()
    search.fill("霓虹飞车")
    page.keyboard.press("Enter")
    expect(page.locator(".game-card")).to_have_count(1)
    expect(page.locator("#detail-title")).to_have_text("霓虹飞车")


def favorites_and_recent(page):
    title = page.locator("#detail-title").inner_text()
    page.locator("#favorite").click()
    page.locator('[data-view="favorites"]').click()
    expect(page.locator(".game-card")).to_have_count(1)
    expect(page.locator("#detail-title")).to_have_text(title)
    page.locator("#play").click()
    page.locator("#exit-game").click()
    page.locator('[data-view="recent"]').click()
    expect(page.locator(".game-card")).to_have_count(1)
    page.reload(wait_until="networkidle")
    page.locator('[data-view="favorites"]').click()
    expect(page.locator(".game-card")).to_have_count(1)
    page.locator("#favorite").click()
    expect(page.locator("#empty-state")).to_be_visible()


def controller_settings(page):
    set_pad(page)
    page.locator("#controller-button").focus()
    press_pad(page, 0)
    expect(page.locator("#modal")).to_be_visible()
    press_pad(page, 1)
    expect(page.locator("#modal")).to_be_hidden()
    page.locator("#settings-button").focus()
    press_pad(page, 0)
    expect(page.locator("#sensitivity-move")).to_have_text("100%")
    # Settings opens on the minus button; D-pad right selects plus.
    press_pad(page, 15)
    press_pad(page, 0)
    expect(page.locator("#sensitivity-move")).to_have_text("105%")
    press_pad(page, 13)
    press_pad(page, 0)
    expect(page.locator("#sensitivity-aim")).to_have_text("105%")
    press_pad(page, 13)
    expect(page.get_by_role("button", name="保存设置")).to_be_focused()
    press_pad(page, 0)
    expect(page.locator("#modal")).to_be_hidden()
    settings = page.evaluate("JSON.parse(localStorage.getItem('playlink.stick-sensitivity.v1'))")
    assert settings == {"move": 1.05, "aim": 1.05}
    page.locator("#settings-button").click()
    expect(page.locator("#sensitivity-move")).to_have_text("105%")
    page.get_by_role("button", name="恢复默认").click()
    expect(page.locator("#sensitivity-move")).to_have_text("100%")
    page.get_by_role("button", name="取消", exact=True).click()
    page.locator("#settings-button").click()
    expect(page.locator("#sensitivity-move")).to_have_text("105%")


def mobile_layout(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Page overflows horizontally"
    page.locator("#settings-button").click()
    expect(page.locator("#modal")).to_be_visible()
    page.locator("#modal-close").click()
    page.locator("#play").click()
    ready_game(page)
    bounds = full_viewport_frame(page)
    expect(page.locator("#exit-game")).to_be_in_viewport()
    page.locator("#exit-game").click()
    assert_closed(page)
    return bounds


if __name__ == "__main__":
    main()
