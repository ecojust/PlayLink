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
Object.defineProperty(navigator, 'getGamepads', {
  configurable: true, value: () => window.__testPads,
});
"""
FIXTURE = """<!doctype html><html lang="zh-CN"><title>测试游戏</title>
<body><h1>测试游戏入口</h1><button id="fixture-button">游戏内按钮</button></body></html>"""
IMAGE = """<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320">
<rect width="320" height="320" fill="#466f5d"/><circle cx="160" cy="160" r="64" fill="#b6d5bf"/>
</svg>"""


def set_pad(page, held=(), axes=(0, 0), connected=True, identity="Synthetic standard gamepad", mapping="standard"):
    pad = {"index": 0, "id": identity, "mapping": mapping, "connected": True,
           "axes": list(axes), "buttons": [{"pressed": i in held, "value": int(i in held)} for i in range(17)]}
    page.evaluate("pads => window.__testPads = pads", [pad] if connected else [])
    page.wait_for_timeout(65)


def press_pad(page, *buttons):
    set_pad(page, held=buttons)
    set_pad(page)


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

            def run(name, callback, viewport=None, same_origin=False):
                context = browser.new_context(viewport=viewport or {"width": 1280, "height": 720})
                context.add_init_script(GAMEPAD_SCRIPT)
                context.route("**/games/*/tv.html*", lambda route: route.fulfill(content_type="text/html", body=FIXTURE))
                context.route("**/games/*/thumb.png*", lambda route: route.fulfill(content_type="image/svg+xml", body=IMAGE))
                if same_origin:
                    def local_catalog(route):
                        response = route.fetch()
                        catalog = response.json()
                        for game in catalog["games"]:
                            game["url"] = f"/games/{game['id']}/tv.html"
                            game["cover"] = f"/games/{game['id']}/thumb.png"
                        route.fulfill(response=response, json=catalog)
                    context.route("**/catalog.json", local_catalog)
                    context.route("https://untrusted.invalid/fixture.html", lambda route: route.fulfill(content_type="text/html", body=FIXTURE))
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
            run("keyboard-player-toolbar", keyboard_player_toolbar)
            run("same-origin-game-exit", same_origin_game_exit, {"width": 960, "height": 540}, same_origin=True)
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
            "physicalGamepadTested": False, "physicalTvTested": False,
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


def keyboard_player_toolbar(page):
    layout = desktop_fit(page)
    page.locator(".game-card").first.focus()
    page.keyboard.press("Enter")
    expect(page.locator("#player")).to_be_visible()
    expect(page.frame_locator("#game-frame").locator("#fixture-button")).to_be_visible()
    # The toolbar remains ordinary keyboard-accessible UI while the game runs.
    page.locator("#exit-game").focus()
    expect(page.locator("#exit-game")).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.locator("#player")).to_be_hidden()
    expect(page.locator(".game-card").first).to_be_focused()
    return {"layout": layout}


def same_origin_game_exit(page):
    layout = desktop_fit(page)
    page.locator("#play").click()
    fixture = page.frame_locator("#game-frame").locator("#fixture-button")
    fixture.click()
    page.keyboard.press("Shift+Escape")
    expect(page.locator("#player")).to_be_hidden()

    page.locator("#play").click()
    expect(fixture).to_be_visible()
    # A valid type and origin are insufficient when the sender is not the game.
    page.evaluate("window.postMessage({type: 'puretv:game-exit'}, location.origin)")
    page.wait_for_timeout(100)
    expect(page.locator("#player")).to_be_visible()

    frame = page.locator("#game-frame").element_handle().content_frame()
    game_url = frame.url
    # A game frame navigating itself keeps its WindowProxy and its src attribute.
    # Its new origin must not be accepted as the configured game's origin.
    frame.goto("https://untrusted.invalid/fixture.html")
    frame.evaluate("parent.postMessage({type: 'puretv:game-exit'}, '*')")
    page.wait_for_timeout(100)
    expect(page.locator("#player")).to_be_visible()

    # Restore via the iframe element: Chromium may replace the automation Frame
    # object when crossing an out-of-process iframe boundary.
    page.locator("#game-frame").evaluate("(element, url) => element.src = url", game_url)
    page.wait_for_function("document.querySelector('#game-frame').contentDocument?.URL.includes('/games/')")
    frame = page.locator("#game-frame").element_handle().content_frame()
    frame.evaluate("parent.postMessage({type: 'puretv:game-exit'}, location.origin)")
    expect(page.locator("#player")).to_be_hidden()
    return {"layout": layout, "validatedExitMessageSource": True, "validatedExitMessageOrigin": True}


def gamepad_launch_and_return(page):
    page.locator(".game-card").first.focus()
    initial = page.locator("#detail-title").inner_text()
    set_pad(page)
    set_pad(page, axes=(1, 0))
    set_pad(page)
    expect(page.locator("#detail-title")).not_to_have_text(initial)
    press_pad(page, 0)
    expect(page.locator("#player")).to_be_visible()
    page.frame_locator("#game-frame").locator("#fixture-button").click()
    press_pad(page, 16)
    expect(page.locator("#player")).to_be_hidden()
    press_pad(page, 0)
    expect(page.locator("#player")).to_be_visible()
    press_pad(page, 8, 9)
    expect(page.locator("#player")).to_be_hidden()


def gamepad_reconnect(page):
    page.locator(".game-card").first.focus()
    set_pad(page, held=(0,))
    expect(page.locator("#player")).to_be_hidden()
    set_pad(page)
    press_pad(page, 0)
    expect(page.locator("#player")).to_be_visible()
    press_pad(page, 16)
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
    expect(page.locator("#exit-game")).to_be_in_viewport()
    page.locator("#exit-game").click()


if __name__ == "__main__":
    main()
