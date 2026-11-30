"""Exercise a manager-built Emberwake APK with two browsers and the repository's TCP controller SDK.

Requires Java 17+, Python Playwright, Chromium, org.json:json:20240303 and ZXing core 3.5.3.
Pass --apk, --json-jar and --zxing-jar. The Android bridge uses the real room servers on loopback.
"""
import argparse
import base64
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[4]
QA = Path("reference/game-kit/qa/controller-browser-2026-11-20")
SERVER = Path("reference/game-kit/android/src/main/java/com/ecojust/gamekit")


def source(work, path):
    """Write a tracked test dependency to scratch, including in a sparse checkout."""
    dest = work / path.name
    if (ROOT / path).is_file():
        shutil.copyfile(ROOT / path, dest)
    else:
        dest.write_bytes(subprocess.check_output(["git", "-C", ROOT, "show", f"HEAD:{path}"]))
    return dest


def compile_room(work, args):
    classes = work / "classes"
    classes.mkdir()
    inputs = [source(work, path) for path in (QA / "Qr.java", QA / "ActualPhoneRoom.java",
              SERVER / "LanGameServer.java", SERVER / "WifiControllerServer.java")]
    # ActualPhoneRoom instantiates <package>.LanGameServer via its public API.
    # This fixture uses the Android HostBridge rule that an active Wi-Fi seat has priority.
    probe = work / "probe" / "LanGameServer.java"
    probe.parent.mkdir()
    probe.write_text("""
package probe;
import java.io.*;
import org.json.JSONObject;
import com.ecojust.gamekit.WifiControllerServer;

public class LanGameServer {
    public interface AssetSource { InputStream open(String name) throws IOException; }
    private final com.ecojust.gamekit.LanGameServer phone;
    private final WifiControllerServer wifi = new WifiControllerServer();
    public LanGameServer(AssetSource assets) {
        phone = new com.ecojust.gamekit.LanGameServer(assets::open);
    }
    public int start() throws IOException {
        System.out.print(wifi.start(0) + " ");
        return phone.start();
    }
    public String snapshot() {
        String state = wifi.snapshot();
        return new JSONObject(state).optInt("connections") > 0 ? state : phone.snapshot();
    }
    public String roomToken() { return phone.roomToken(); }
    public void publish(String state) { phone.publish(state); }
    public void stop() { phone.stop(); wifi.stop(); }
}
""")
    jars = os.pathsep.join(map(str, (classes, args.json_jar, args.zxing_jar)))
    subprocess.run(["java", "-m", "jdk.compiler/com.sun.tools.javac.Main", "-cp", jars,
                    "-d", classes, *inputs, probe], check=True)
    return jars


def check_browser(args, sdk, phone_url, tv_url, port, jars):
    qr_command = ["java", "-cp", jars, "Qr"]
    info = {"url": phone_url, "qr": subprocess.check_output([*qr_command, phone_url]).decode(),
            "wifiController": {"addresses": ["127.0.0.1"], "port": port}}
    script = """
    window.PureGameHost = {
      snapshot() {
        const req = new XMLHttpRequest();
        req.open("GET", "/__snapshot", false);
        req.send();
        window.roomSample = JSON.parse(req.responseText);
        return req.responseText;
      },
      getInfo() { return %s; }
    };""" % json.dumps(json.dumps(info))
    errors = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium,
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        tv = browser.new_page(viewport={"width": 960, "height": 540})
        tv.on("pageerror", lambda error: errors.append(str(error)))
        tv.add_init_script(script)
        tv.goto(tv_url)
        qr = tv.locator('img[alt*="二维码"]')
        expect(qr).to_be_visible(timeout=15000)
        decoded = subprocess.check_output(qr_command, input=base64.b64encode(qr.screenshot())).decode()
        assert decoded == phone_url

        phone = browser.new_page(viewport={"width": 854, "height": 393}, has_touch=True, is_mobile=True)
        phone.on("pageerror", lambda error: errors.append(str(error)))
        phone.goto(decoded)
        expect(phone.locator("#status")).to_have_text("已连接 · 看着电视玩")
        expect(phone.locator("#game-name")).to_have_text("长夜薪火")
        expect(phone.locator("#buttonX")).to_be_visible()

        expect(qr).to_be_hidden()

        def observed(key, level):
            tv.wait_for_function("([key, level]) => (window.roomSample?.players[0]?.buttons?.[key] ?? window.roomSample?.players[0]?.[key]) === level",
                                 arg=[key, level], timeout=15000)

        def press_phone(name):
            box = phone.locator("#" + name).bounding_box()
            phone.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
            phone.mouse.down()
            observed(name, True)
            phone.mouse.up()
            observed(name, False)

        press_phone("start")
        expect(tv.locator("#menu h2")).to_have_text("选择英雄")
        press_phone("a")
        expect(tv.locator("#phase")).to_contain_text("第 1 日")
        press_phone("b")
        expect(tv.locator("#panel-title")).to_have_text("营地建造")
        press_phone("b")
        expect(tv.locator("#overlay")).to_be_hidden()
        phone.close()
        expect(tv.locator("#panel-title")).to_have_text("暂停守夜")

        joystick = sdk.JoystickClient("127.0.0.1", port)
        try:
            joystick.connect()
            tv.wait_for_function("() => window.roomSample?.players.some(p => p.connected && p.transport === 'wifi')")
            for key in ("START", "Y"):
                joystick.button(key, "down")
                observed(key, True)
                joystick.button(key, "up")
                observed(key, False)
                if key == "START":
                    expect(tv.locator("#overlay")).to_be_hidden()
                else:
                    expect(tv.locator("#panel-title")).to_have_text("荒野行囊")
        finally:
            joystick.disconnect()
        assert not errors, errors
    print("Verified room QR, phone join/start/build/disconnect, and TCP controller resume/inventory.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("apk", "json-jar", "zxing-jar"):
        parser.add_argument("--" + name, type=Path, required=True)
    parser.add_argument("--chromium", default=shutil.which("chromium"))
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as temp:
        work = Path(temp)
        assets, overlay = work / "assets", work / "overlay"
        assets.mkdir()
        overlay.mkdir()
        with ZipFile(args.apk) as archive:
            for name in json.loads(archive.read("assets/assets-index.json")):
                dest = (assets / name).resolve()
                assert dest.is_relative_to(assets)
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(archive.read("assets/" + name))
        jars = compile_room(work, args)
        sdk_file = source(work, Path("puretv-joystick/joystick_sdk.py"))
        spec = importlib.util.spec_from_file_location("joystick_sdk", sdk_file)
        sdk = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(sdk)
        room = subprocess.Popen(["java", "-cp", jars, "ActualPhoneRoom", "probe", assets, overlay],
                                text=True, stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        try:
            port, phone_url, tv_url = room.stdout.readline().split()
            check_browser(args, sdk, phone_url, tv_url, int(port), jars)
        finally:
            room.stdin.close()
            room.wait(timeout=10)


if __name__ == "__main__":
    main()
