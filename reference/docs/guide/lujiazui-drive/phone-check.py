"""Exercise the packaged Android page using the production Java WebSocket room and a touch browser."""

import argparse
import hashlib
import json
from pathlib import Path
import runpy
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

bench = runpy.run_path(str(Path(__file__).with_name("browser-check.py")))
REPO, WEB = bench["REPO"], bench["WEB"]
FLAGS, wait_for, STATE = bench["FLAGS"], bench["wait_for"], bench["STATE"]
SOURCES = [
    "reference/game-kit/android/src/main/java/com/ecojust/gamekit/LanGameServer.java",
    "reference/game-kit/qa/controller-browser-2026-11-20/ActualPhoneRoom.java",
]


def run(options):
    assets = WEB / options.slug
    with TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        files = []
        for name in SOURCES:
            path = tmp / Path(name).name
            checkout = REPO / name
            path.write_bytes(
                checkout.read_bytes()
                if checkout.is_file()
                else subprocess.check_output(["git", "show", "HEAD:" + name], cwd=REPO)
            )
            files.append(str(path))
        subprocess.run(
            [
                "java",
                "-m",
                "jdk.compiler/com.sun.tools.javac.Main",
                "-cp",
                str(options.json_jar),
                "-d",
                str(tmp),
                *files,
            ],
            check=True,
        )
        room = subprocess.Popen(
            [
                "java",
                "-XX:ActiveProcessorCount=2",
                "-cp",
                str(tmp) + ":" + str(options.json_jar),
                "ActualPhoneRoom",
                "com.ecojust.gamekit",
                assets,
                assets,
            ],
            text=True,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
        )
        try:
            url, game_url = room.stdout.readline().split()
            test(options, url, game_url)
        finally:
            room.communicate(input="\n", timeout=15)


def test(options, url, game_url):
    with sync_playwright() as pw, pw.chromium.launch(executable_path=options.chromium, args=FLAGS) as browser:
        game = browser.new_page(viewport={"width": 960, "height": 540}, device_scale_factor=1)
        errors = []
        scripts = {}

        def source(response):
            name = Path(urlsplit(response.url).path).name
            if name.endswith(".js"):
                scripts[name] = response

        game.on("response", source)
        game.on("pageerror", lambda exc: errors.append(str(exc)))

        def console(msg):
            if (
                msg.type == "error" and not msg.location.get("url", "").endswith("/favicon.ico")
            ) or "GL_INVALID_" in msg.text:
                errors.append(msg.text)

        game.on("console", console)
        # The browser replaces Android's JavascriptInterface only. Snapshots come
        # from the original LanGameServer handling the touch client's WebSocket.
        game.add_init_script(
            """window.PureGameHost={
            getInfo:()=>JSON.stringify({url:ROOM, language:'zh'}),
            snapshot:()=>{const r=new XMLHttpRequest(); r.open('GET','/__snapshot',false);r.send();return r.responseText;},
            publish:(s)=>{fetch('/__publish',{method:'POST',body:s})}, setLanguage(){}, exit(){}};""".replace(
                "ROOM", json.dumps(url)
            )
        )
        game.goto(
            game_url.replace("tv.html", "android-entry.html") + "?t=15&weather=clear",
            wait_until="domcontentloaded",
            timeout=180000,
        )
        failure = ".horizon-startup-error,.city-load-error"
        game.wait_for_function(
            "(failure)=>window.__app?.ctx.state.paused || document.querySelector(failure)",
            arg=failure,
            timeout=300000,
        )
        assert not game.locator(failure).count(), game.locator(failure).first.text_content()
        phone = browser.new_page(viewport={"width": 780, "height": 390}, is_mobile=True, has_touch=True)
        phone.on("pageerror", lambda exc: errors.append(str(exc)))
        phone.on("console", console)
        phone.on("response", source)
        phone.goto(url, wait_until="domcontentloaded")
        wait_for(game, "JSON.parse(PureGameHost.snapshot()).players[0]?.connected")
        cdp = phone.context.new_cdp_session(phone)

        def touch(event, xy=None):
            cdp.send(
                "Input.dispatchTouchEvent",
                {
                    "type": event,
                    "touchPoints": (
                        [] if xy is None else [{"x": xy[0], "y": xy[1], "id": 1, "radiusX": 4, "radiusY": 4}]
                    ),
                },
            )

        def center(name):
            rect = phone.locator("#" + name).bounding_box()
            assert rect and rect["width"] > 0, name
            return (rect["x"] + 0.5 * rect["width"], rect["y"] + 0.5 * rect["height"])

        def press(name, observed, arg=None):
            touch("touchStart", center(name))
            try:
                wait_for(game, observed, arg)
            finally:
                touch("touchEnd")

        press("start", "!__app.ctx.state.paused")
        x, y = center("stick-zone")
        touch("touchStart", (x, y))
        touch("touchMove", (x + 55, y - 60))
        try:
            wait_for(
                game,
                "__app.controls._readGamepad().throttle > .8 && __app.controls._readGamepad().steer > .5",
            )
            drive = game.evaluate("__app.controls._readGamepad()")
            wait_for(game, "!__app.ctx.state.autopilot && __app.physics.state.speed > .5")
        finally:
            touch("touchEnd")
        wait_for(game, "__app.controls._readGamepad().throttle === 0")
        old = game.evaluate(STATE)
        press("buttonY", "(old)=>__app.ctx.state.cameraMode!==old", old["camera"])
        changed = game.evaluate(STATE)
        digests = {name: hashlib.sha256(r.body()).hexdigest() for name, r in sorted(scripts.items())}
        phone.close()
        wait_for(game, "__app.ctx.state.paused && !JSON.parse(PureGameHost.snapshot()).players[0]?.connected")
        assert not errors, errors
        options.output.write_text(
            json.dumps(
                {
                    "game": options.slug,
                    "browser": browser.version,
                    "host": "production Java LanGameServer, browser Android bridge adapter",
                    "controller": "independent Chromium touch viewport 780x390; CDP routed touch events",
                    "start_resumed": True,
                    "stick_drive": drive,
                    "state_after_drive": old,
                    "state_after_camera": changed,
                    "release_neutral": True,
                    "disconnect_pauses": True,
                    "page_errors": errors,
                    "source_sha256": digests,
                },
                ensure_ascii=False,
                indent=2,
            )
            + "\n"
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slug", choices=["horizon-drive", "lujiazui-drive"])
    parser.add_argument("output", type=Path)
    parser.add_argument("--json-jar", type=Path, required=True, help="org.json:json:20240303 JAR")
    parser.add_argument("--chromium", default=bench["shutil"].which("chromium"))
    run(parser.parse_args())
