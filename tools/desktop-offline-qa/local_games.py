"""Verify the repository's local games using the installed desktop app and Android TV."""
from io import BytesIO
import hashlib
import json
from pathlib import Path
import select
import subprocess
import time
from xml.etree import ElementTree
import zipfile

from PIL import Image, ImageChops


def register_samples(manager, session, samples):
    """Use the game-only stdio API. Read each response before sending the next."""
    def request(method, params, serial):
        relay.stdin.write(json.dumps({"jsonrpc": "2.0", "id": serial, "method": method, "params": params}) + "\n")
        relay.stdin.flush()
        if not select.select([relay.stdout], [], [], 15)[0]:
            raise RuntimeError("No MCP response to " + method)
        response = json.loads(relay.stdout.readline())
        assert response["id"] == serial and "error" not in response, response
        return response["result"]

    relay = subprocess.Popen([manager, "--game-mcp", str(session)], stdin=subprocess.PIPE,
                             stdout=subprocess.PIPE, text=True)
    games = {}
    try:
        init = request("initialize", {"protocolVersion": "2025-06-18", "capabilities": {},
                       "clientInfo": {"name": "offline-tv", "version": "1"}}, 1)
        server = init["serverInfo"]
        version = tuple(map(int, server["version"].split(".")))
        assert server["name"] == ("PlayLink Games" if version >= (0, 10, 8) else "pureTV Games"), server
        relay.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n')
        for serial, folder in enumerate(samples, 2):
            manifest = json.loads((folder / "game.json").read_text())
            result = request("tools/call", {"name": "register_local_game",
                             "arguments": {"directory": str(folder)}}, serial)
            assert not result["isError"], result
            game = result["structuredContent"]["result"]
            assert game["id"] and game["title"] == manifest["title"] and game["cover"] == manifest["cover"], game
            assert Path(game["directory"]) == folder and not game.get("metadataError"), game
            games[folder.name] = game
    finally:
        relay.stdin.close()
        try:
            relay.wait(timeout=10)
        except subprocess.TimeoutExpired:
            relay.kill()
            relay.wait()
    assert relay.returncode == 0
    return games


def verify_assets(game, installed):
    folder = Path(game["directory"])
    with zipfile.ZipFile(BytesIO(installed)) as archive:
        checked = {}
        for relative in ["index.html", "game.json", game["cover"]]:
            original = (folder / relative).read_bytes()
            assert archive.read("assets/game/" + relative) == original, relative
            checked[relative] = hashlib.sha256(original).hexdigest()
    return checked


def capture(serial, output, name, inspect, timeout=30):
    """Inspect actual guest display pixels and retain the original frame."""
    end = time.monotonic() + timeout
    while True:
        raw = subprocess.check_output(["adb", "-s", serial, "exec-out", "screencap", "-p"], timeout=15)
        with Image.open(BytesIO(raw)) as frame:
            image = frame.convert("RGB")
            image.thumbnail((640, 400))
        result = inspect(image)
        if result:
            (output / (name + ".png")).write_bytes(raw)
            return result
        if time.monotonic() >= end:
            (output / (name + "-timeout.png")).write_bytes(raw)
            raise RuntimeError("TV did not display " + name)
        time.sleep(.15)


def pixels(image, rgb, tolerance=6):
    """Allow small Android/WebView color and resizing differences."""
    # Three native PIL LUT passes avoid scanning the full screenshot in Python.
    selected = []
    for band, target in zip(image.split(), rgb):
        selected.append(band.point([255 if abs(i - target) <= tolerance else 0 for i in range(256)]))
    return ImageChops.darker(ImageChops.darker(selected[0], selected[1]), selected[2])


def key(serial, code):
    subprocess.run(["adb", "-s", serial, "shell", "input", "keyevent", code], timeout=12, check=True)


def accessibility_text(serial):
    path = "/data/local/tmp/playlink-game-window.xml"
    try:
        subprocess.run(["adb", "-s", serial, "shell", "uiautomator", "dump", path], check=True,
                       capture_output=True, timeout=12)
        tree = ElementTree.fromstring(subprocess.check_output(["adb", "-s", serial, "exec-out", "cat", path], timeout=8))
        return [value for node in tree.iter("node") for attr in ("text", "content-desc")
                if (value := node.get(attr))]
    except (subprocess.SubprocessError, ElementTree.ParseError):
        return []


def button_race(serial, out):
    # The sample has no keyboard listener: only WebSocket A-counter messages
    # advance the actual HTML progress element. Its CSS supplies these colors.
    def amount(image):
        return pixels(image, (112, 220, 175), 18).histogram()[255]

    def ready(image):
        if pixels(image, (20, 34, 54)).histogram()[255] > image.width * image.height / 3:
            return {"green": amount(image)}

    def read_at_least(minimum):
        def read(image):
            green = amount(image)
            return green if green >= minimum else None
        return read

    initial = capture(serial, out, "tv-button-race-ready", ready)["green"]
    key(serial, "KEYCODE_BUTTON_A")
    first = capture(serial, out, "tv-button-race-one", read_at_least(initial + 20))
    for _ in range(4):
        key(serial, "KEYCODE_DPAD_CENTER")
        time.sleep(.15)
    full = capture(serial, out, "tv-button-race-finished", read_at_least(initial + 4.5 * (first - initial)))
    words = accessibility_text(serial)
    return {"inputs": ["BUTTON_A", "DPAD_CENTER × 4"], "progressFillPixels": [initial, first, full],
            "finishTextExposed": any("到达终点" in word for word in words)}


def snake(serial, out):
    # Locate the snake head on the real 16 x 12 canvas, independent of screen size.
    def observation(image):
        board = pixels(image, (33, 55, 45), 2).getbbox()
        head = pixels(image, (193, 230, 149), 3).getbbox()
        if not board or not head:
            return None
        l, t, r, b = board
        if r - l < 80 or b - t < 60:
            return None
        x = int(((head[0] + head[2]) / 2 - l) * 16 / (r - l))
        y = int(((head[1] + head[3]) / 2 - t) * 12 / (b - t))
        apple_cell = (round(l + 6 * (r-l)/16), round(t + 6 * (b-t)/12),
                      round(l + 7 * (r-l)/16), round(t + 7 * (b-t)/12))
        return {"head": [x, y], "startingApple": bool(pixels(image.crop(apple_cell), (250, 128, 84), 8).getbbox())}

    def frame(name, matches):
        def inspect(image):
            row = observation(image)
            return row if row and matches(row) else None
        return capture(serial, out, name, inspect)

    start = frame("tv-snake-ready", lambda row: row["head"] == [4, 6] and row["startingApple"])
    key(serial, "KEYCODE_BUTTON_A")
    eaten = frame("tv-snake-apple", lambda row: row["head"][0] >= 6 and row["head"][1] == 6 and not row["startingApple"])
    key(serial, "KEYCODE_DPAD_UP")
    turned = frame("tv-snake-turn", lambda row: row["head"][1] < 6)
    key(serial, "KEYCODE_DPAD_CENTER")
    words = accessibility_text(serial)
    return {"inputs": ["BUTTON_A", "DPAD_UP", "DPAD_CENTER"], "startingBoard": start,
            "firstAppleEaten": eaten, "upwardTurn": turned, "scoreOneExposed": "1" in words}
