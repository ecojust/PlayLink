"""Drive the installed desktop app with AT-SPI. ADB observes and boots Android TV."""
import errno
import hashlib
import json
import os
from pathlib import Path
import re
import socket
import subprocess
import sys
import time

import pyatspi as at
from gi.repository import GLib
from PIL import Image, ImageChops, ImageOps, ImageStat
import local_games


out, manager_pid, metadata = sys.argv[1:]
out = Path(out)
game = json.loads(Path(metadata).read_text())
title, package = game["name"], game["packageName"]
shared_host = os.environ.get("PLAYLINK_QA_SHARED_HOST") == "1"
tetris_title = "Tetris"
if shared_host:
    package = "com.puretv.g" + hashlib.sha256(b"neon-rush").hexdigest()[:10]
    # The same catalog is seeded into this installation before network isolation.
    # open_games() selects Chinese, so card labels must use its current zh names.
    catalog = json.loads((Path(__file__).resolve().parents[2] / "game-library/web/catalog.json").read_text())
    titles = {entry["id"]: entry["zh"] for entry in catalog["games"]}
    title, tetris_title = titles["neon-rush"], titles["tetris"]
    assert all(isinstance(value, str) and value.strip() for value in (title, tetris_title))
endpoint = "127.0.0.1:15555"
install_message = "游戏已安装。可前往启动器，将游戏添加到电视主屏幕。"
report = {"game": title}


def record(key, value):
    report[key] = value
    (out / "native.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    # One JSON entry per step also preserves partial results in the CI log.
    print("PLAYLINK_OFFLINE_TV " + json.dumps({key: value}, ensure_ascii=False), flush=True)


def command(*args, timeout=25):
    return subprocess.check_output(args, stderr=subprocess.DEVNULL, text=True, timeout=timeout).strip()


def adb(serial, *args, timeout=30):
    return command("adb", "-s", serial, *args, timeout=timeout)


def wait(label, check, timeout):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        result = check()
        if result:
            return result
        time.sleep(0.25)
    raise RuntimeError("Timed out waiting for " + label)


def entries():
    # Accessible text on WebKit is often exposed by a text interface with an empty name.
    pending = [at.Registry.getDesktop(0)]
    while pending:
        node = pending.pop()
        try:
            role = node.getRoleName()
            name = node.name or ""
            value = ""
            if role in ("paragraph", "heading", "label", "static", "text", "status bar"):
                try:
                    value = node.queryText().getText(0, -1)
                except (NotImplementedError, GLib.Error):
                    pass
            yield role, name, value, node
            pending.extend(reversed([child for child in node if child is not None]))
        except (RuntimeError, LookupError, ValueError, GLib.Error):
            continue


def button(label, timeout=25):
    def find():
        return next((n for role, name, _, n in entries()
                     if role in ("push button", "toggle button", "button") and name == label), None)
    return wait("button " + label, find, timeout)


def click(node):
    component = node.queryComponent()
    box = component.getExtents(at.DESKTOP_COORDS)
    x, y = box.x + box.width // 2, box.y + box.height // 2
    if box.width > 0 and box.height > 0 and 0 <= x < 1500 and 0 <= y < 980:
        command("xdotool", "mousemove", str(x), str(y), "click", "1")
    else:
        component.grabFocus()
        key("space")


def has_text(needle):
    return any(needle in name or needle in value for _, name, value, _ in entries())


def see(needle, timeout=25):
    return wait(needle, lambda: has_text(needle), timeout)


def key(*names):
    command("xdotool", "key", "--clearmodifiers", *names)


def enter(label, value):
    field = wait(label, lambda: next((n for r, name, _, n in entries()
                                     if r in ("entry", "text", "spin button") and
                                     (name == label or name.startswith(label + " "))), None), 20)
    field.queryComponent().grabFocus()
    key("ctrl+a")
    command("xdotool", "type", "--clearmodifiers", value)


def photo(filename):
    command("import", "-window", "root", str(out / (filename + ".png")))


def deployment_photo():
    # Capture real X11 pixels after the success dialog has been painted. In addition
    # to AT-SPI semantics, OCR verifies its contents in the actual submitted frame.
    target = out / "deployed.png"
    heading = wait("success heading", lambda: next((node for role, name, _, node in entries()
                   if role == "heading" and name.strip() == "操作成功"), None), 10)
    action = button("前往启动器")
    xid = command("xdotool", "getactivewindow")
    command("xdotool", "windowactivate", "--sync", xid)
    window_class = command("xprop", "-id", xid, "WM_CLASS")
    print("Active window", window_class, command("xprop", "-id", xid, "_NET_WM_PID"), flush=True)
    lookup = subprocess.run(["xdotool", "search", "--onlyvisible", "--pid", manager_pid],
                            capture_output=True, text=True, timeout=8)
    windows = lookup.stdout.splitlines()
    initial_active = xid in windows
    print("Desktop window count", len(windows), "active belongs to the app", initial_active, flush=True)
    if not initial_active and windows:
        xid = windows[-1]
        command("xdotool", "windowactivate", "--sync", xid)
    words = []
    for attempt in range(4):
        if attempt == 1:
            command("xdotool", "windowsize", "--sync", xid, "1380", "910")
        if attempt == 2:
            action.queryComponent().grabFocus()
            from shutil import which
            if which("xrefresh"):
                subprocess.run(["xrefresh"], timeout=4, check=False)
        if attempt == 3:
            key("alt+F10")
        time.sleep(1)
        left = top_offset = 0
        if attempt < 2:
            photo("deployed")
            surface = "X11 root"
        else:
            surface = "X11 application window"
            command("import", "-window", xid, str(target))
            geometry = command("xwininfo", "-id", xid)
            left = int(re.search(r"Absolute upper-left X:\s*(-?\d+)", geometry)[1])
            top_offset = int(re.search(r"Absolute upper-left Y:\s*(-?\d+)", geometry)[1])
        with Image.open(target) as captured:
            read = []
            for node in (heading, action):
                box = node.queryComponent().getExtents(at.DESKTOP_COORDS)
                top = max(0, box.y - top_offset - 4)
                crop = captured.crop((max(0, box.x - left - 4), top, min(captured.width, box.x - left + box.width + 4),
                                      min(captured.height, box.y - top_offset + box.height + 4)))
                if crop.width == 0 or crop.height == 0:
                    read.append("")
                    continue
                from io import BytesIO
                stream = BytesIO()
                crop = crop.resize((crop.width * 3, crop.height * 3))
                crop.save(stream, "PNG")
                ocr = subprocess.run(["tesseract","stdin","stdout","-l","chi_sim","--psm","7"],
                                     input=stream.getvalue(), capture_output=True, timeout=12, check=True)
                read.append(re.sub(r"\s+", "", ocr.stdout.decode(errors="replace")))
            # Read the full central panel at text-recognition resolution. The saved
            # PNG remains the original frame; the crop is only used for verification.
            w, h = captured.size
            panel = captured.crop((int(w*.30),int(h*.20),int(w*.70),int(h*.80)))
            panel = ImageOps.autocontrast(panel.convert("L"))
            from io import BytesIO
            stream = BytesIO()
            panel.resize((panel.width*2,panel.height*2), Image.Resampling.LANCZOS).save(stream, "PNG")
            full = subprocess.run(["tesseract","stdin","stdout","-l","chi_sim","--psm","6"],
                                  input=stream.getvalue(), capture_output=True, timeout=25, check=True)
            text = re.sub(r"\s+", "", full.stdout.decode(errors="replace"))
        words = read
        print("Screenshot attempt", attempt, surface, "heading/action OCR", read,
              "full OCR success markers", [mark for mark in ("操作成功", "游戏已安装", "前往启动器", "设备连接") if mark in text], flush=True)
        if ("成功" in read[0] and "启动器" in read[1]) or (
                ("操作成功" in text or "游戏已安装" in text) and "前往启动器" in text):
            record("visibleResult", {"ocrConfirmed": True, "window": surface,
                                     "initialActiveWasManager": initial_active, "initialWindowClass": window_class,
                                     "captureAfter": ["activation", "resize", "focus and refresh", "maximize"][attempt],
                                     "recognizedPanelMarkers": [m for m in ("操作成功","打包APK","安装到电视","完成","游戏已安装","前往启动器") if m in text.upper()],
                                     "expected": ["操作成功", "前往启动器"]})
            return
    raise RuntimeError("Could not verify success dialog in screenshot: " + repr(words[:2]))


def host_isolation():
    names = [name for _, name in socket.if_nameindex()]
    assert names == ["lo"], names
    with socket.socket() as probe:
        probe.settimeout(2)
        error = probe.connect_ex(("1.1.1.1", 443))
    assert error == errno.ENETUNREACH, error
    assert not command("ip", "route", "show", "default")
    assert not command("ip", "-6", "route", "show", "default")
    assert os.readlink("/proc/self/ns/net") == os.readlink("/proc/" + manager_pid + "/ns/net")
    return {"interfaces": names, "publicTcp": "ENETUNREACH", "managerInSameNamespace": True}


def open_games():
    nav = wait("desktop sidebar", lambda: next((n for r, name, _, n in entries()
               if r in ("button", "push button") and name in ("Games", "游戏")), None), 65)
    if nav.name == "Games":
        language = next(n for r, name, _, n in entries() if r == "combo box" and name == "Interface language")
        language.queryComponent().grabFocus()
        key("Home", "Return")
    click(button("游戏"))


def download_selected_games():
    open_games()
    for name in (tetris_title, title):
        click(button(name + " · 下载到本地"))
        button(name + " · 已下载", timeout=120)
    (out / "downloaded-games.json").write_text(json.dumps(["tetris", "neon-rush"]))


def choose_game_source(label):
    node = wait(label, lambda: next((n for role, name, _, n in entries()
                if role in ("page tab", "tab") and name == label), None), 15)
    click(node)


def check_local_cards(samples):
    choose_game_source("本地游戏")
    covers = {}
    for example, sample in samples.items():
        button(sample["title"] + " · 部署到电视")
        box = button(sample["title"]).queryComponent().getExtents(at.DESKTOP_COORDS)
        assert box.width > 60 and box.height >= box.width * .55, tuple(box)
        rect = (box.x, box.y, box.x + box.width, box.y + round(box.width * 9/16))
        path = Path(sample["directory"]) / sample["cover"]
        with Image.open(path) as source:
            covers[example] = (rect, ImageOps.fit(source.convert("RGB"), (48, 27)))

    def rendered():
        photo("local-game-cards")
        with Image.open(out / "local-game-cards.png") as screen:
            for rect, expected in covers.values():
                actual = screen.crop(rect).convert("RGB").resize(expected.size, Image.Resampling.LANCZOS)
                diff = ImageChops.difference(actual, expected)
                if max(ImageStat.Stat(diff).mean) > 30:
                    return False
        return True
    wait("both project covers rendered in the local game cards", rendered, 15)


def disconnected_and_play(samples):
    open_games()
    assert command("adb", "devices").splitlines() == ["List of devices attached"]
    click(button(title + " · 部署到电视"))
    message = "请先连接电视并完成 ADB 授权，再部署游戏。"
    see(message)
    assert not has_text(install_message) and not has_text("前往启动器")
    photo("no-device")
    record("noDevice", {"adbDevices": [], "guidance": message, "installSuccessVisible": False})
    click(button("关闭"))
    # The original Tetris implementation draws all menus and pieces inside one canvas.
    # Capture only its actual visible pixels, with the pointer kept off the board.
    click(button(tetris_title))
    canvas = wait("Tetris game canvas", lambda: next((n for r, name, _, n in entries()
                  if r == "canvas" and name in ("俄罗斯方块", "Tetris", "TETRIS TV")), None), 75)
    def board(filename):
        # Fullscreen and the iframe's first layout can complete after AT-SPI exposes the canvas.
        box = canvas.queryComponent().getExtents(at.DESKTOP_COORDS)
        if box.width <= 128 or box.height <= 120 or box.x < 0 or box.y < 0:
            return None
        path = out / (filename + ".png")
        command("import", "-window", "root", "-crop", f"{box.width}x{box.height}+{box.x}+{box.y}", str(path))
        with Image.open(path) as opened:
            image = opened.convert("RGB").resize((128, 120))
        return image, box

    def title_screen():
        frame = board("game-title")
        if frame:
            image, _ = frame
            # This area contains the taller Chinese title and the earlier bitmap logo.
            # On the normalized canvas they cover about 19% and 11% respectively.
            logo = image.crop((18, 15, 110, 35)).convert("L")
            bright = sum(logo.histogram()[220:]) / (logo.width * logo.height)
            if .07 < bright < .38:
                return frame

    def changed_fraction(before, after):
        gray = ImageChops.difference(before, after).convert("L")
        return sum(gray.histogram()[20:]) / (gray.width * gray.height)

    def press_start_until(before, filename, threshold, transition):
        # A short key pulse can fall entirely between two software-rendered frames.
        def observed():
            frame = board(filename)
            if not frame:
                return None
            after, _ = frame
            changed = changed_fraction(before, after)
            return (after, changed) if changed > threshold else None

        command("xdotool", "keydown", "--clearmodifiers", "p")
        try:
            return wait(transition, observed, 10)
        finally:
            command("xdotool", "keyup", "p")

    try:
        menu, box = wait("visible Tetris title", title_screen, 25)
        command("xdotool", "mousemove", str(box.x + box.width // 2), str(box.y + box.height // 2), "click", "1")
        command("xdotool", "mousemove", str(box.x + box.width - 8), str(box.y + box.height - 8))
        playing, changed = press_start_until(menu, "game-playing", 0.08, "START to replace the title with a board")
        key("Right")
        time.sleep(0.25)
        _, changed_again = press_start_until(playing, "game-paused", 0.025, "the pause overlay to appear")
    except (RuntimeError, AssertionError):
        photo("tetris-desktop-error")
        visible = [name or value for _, name, value, _ in entries() if name or value]
        record("tetrisError", {"activeWindow": command("xdotool", "getactivewindow", "getwindowname"),
                               "canvas": list(canvas.queryComponent().getExtents(at.DESKTOP_COORDS)),
                               "visibleText": visible[-55:]})
        raise
    record("offlineDesktop", {"game": "Tetris", "input": ["START", "Right", "Pause"],
                              "menuToBoardChangedFraction": round(changed, 4),
                              "boardToPauseChangedFraction": round(changed_again, 4)})
    # Hover the left-center handle using its actual desktop bounds. The canvas
    # can be letterboxed, so its left edge is not the fullscreen player's edge.
    handle = button("显示游戏工具栏").queryComponent().getExtents(at.DESKTOP_COORDS)
    assert handle.width > 0 and handle.height > 0 and handle.x >= 0 and handle.y >= 0, tuple(handle)
    command("xdotool", "mousemove", str(handle.x + handle.width // 2), str(handle.y + handle.height // 2))

    def revealed_back():
        back = next((n for r, name, _, n in entries()
                     if r in ("button", "push button") and "返回游戏列表" in name), None)
        if back is not None:
            bounds = back.queryComponent().getExtents(at.DESKTOP_COORDS)
            # AT-SPI can expose the offscreen button before the drawer opens.
            if (bounds.width > 0 and bounds.height > 0 and bounds.x >= 0 and bounds.y >= 0
                    and bounds.x + bounds.width <= 1500 and bounds.y + bounds.height <= 980):
                return back

    back = wait("visible left-side player toolbar", revealed_back, 15)
    click(back)
    if samples:
        check_local_cards(samples)
        click(button(samples["snake"]["title"] + " · 部署到电视"))
        see(message)
        assert not has_text(install_message)
        photo("local-game-no-device")
        record("localCards", {"titles": [sample["title"] for sample in samples.values()],
                              "projectCoverPixelsMatched": True, "noDeviceGuidance": message})
    else:
        click(button(title + " · 部署到电视"))
    click(button("前往设备连接"))


def boot_tv():
    scratch = Path(os.environ["XDG_RUNTIME_DIR"])
    avds = command("emulator", "-list-avds").splitlines()
    assert "offlineTV" in avds, f"Prepared AVD unavailable: {avds}"
    free = os.statvfs(os.environ["ANDROID_AVD_HOME"])
    emulator_version = command("emulator", "-version").splitlines()
    version = next((line.strip() for line in emulator_version if "emulator version" in line.lower()), "unknown")
    record("emulatorEnvironment", {"availableAvds": avds, "version": version,
                                   "avdFreeMiB": free.f_bavail * free.f_frsize // 1048576})
    print(command("df", "-h", os.environ["ANDROID_AVD_HOME"]), flush=True)
    emulator_log = scratch / "emulator.log"

    def emulator_failure():
        text = emulator_log.read_text(errors="replace").splitlines()
        diagnostics = [line[:400] for line in text if re.search(
            r"error|failed|fatal|panic|missing|unknown|not found|not enough|does not exist|not supported", line, re.I)
            and not re.search(r"token|credential|password|adbkey|api.key|jwt|grpc", line, re.I)]
        return " | ".join(diagnostics[-8:]) or f"emulator exited with code {emulator.poll()}"

    emulator = subprocess.Popen(["emulator", "-avd", "offlineTV", "-port", "5554", "-no-window",
                                 "-gpu", "lavapipe", "-memory", "2048", "-cores", "2", "-noaudio",
                                 "-no-boot-anim", "-no-snapshot"], stdout=emulator_log.open("w"),
                                stderr=subprocess.STDOUT)
    def booted():
        if emulator.poll() is not None:
            failure = emulator_failure()
            record("emulatorExit", {"code": emulator.returncode, "reason": failure})
            raise RuntimeError("Android TV emulator exited during boot: " + failure)
        try:
            return (adb("emulator-5554", "shell", "getprop", "sys.boot_completed", timeout=5) == "1"
                    and "android.software.leanback" in adb("emulator-5554", "shell", "pm", "list", "features", timeout=8))
        except (subprocess.SubprocessError, OSError):
            return False
    wait("Android TV boot", booted, 420)
    assert os.readlink("/proc/self/ns/net") == os.readlink(f"/proc/{emulator.pid}/ns/net")
    for args in (["input", "keyevent", "KEYCODE_WAKEUP"], ["wm", "dismiss-keyguard"]):
        try:
            subprocess.run(["adb", "-s", "emulator-5554", "shell", *args], capture_output=True, timeout=10)
        except subprocess.TimeoutExpired:
            pass
    # A QEMU port redirection survives the desktop app restarting ADB during connection.
    # Expose real guest adbd over guest Ethernet as on a network-enabled television.
    adb("emulator-5554", "emu", "redir", "add", "tcp:15555:5555")
    adb("emulator-5554", "tcpip", "5555")

    def ready():
        try:
            command("adb", "connect", endpoint, timeout=8)
            return adb(endpoint, "get-state", timeout=5) == "device"
        except subprocess.SubprocessError:
            return False
    wait("real Android network ADB", ready, 50)
    assert package not in adb(endpoint, "shell", "pm", "list", "packages", package)
    # Shell ping is secondary evidence. QEMU has no egress route even if guest DNS is cached.
    probe = subprocess.run(["adb", "-s", endpoint, "shell", "ping", "-c", "1", "-W", "2", "1.1.1.1"],
                           capture_output=True, text=True, timeout=10)
    assert probe.returncode and ("100% packet loss" in probe.stdout or
           "unreachable" in (probe.stdout + probe.stderr).lower() or "Network is down" in probe.stderr), probe.stdout
    record("androidTV", {"android": adb(endpoint, "shell", "getprop", "ro.build.version.release"),
                         "hasLeanback": True, "qemuInSameNamespace": True, "guestPublicPing": "unreachable",
                         "authorizedEndpoint": endpoint, "gameInstalledBeforeDeploy": False})
    return emulator


def deploy(samples):
    enter("电视 IP", "127.0.0.1")
    enter("端口", "15555")
    click(button("连接电视"))
    def connect_outcome():
        for r, name, _, n in entries():
            if r in ("button", "push button") and name in ("继续连接", "确定"):
                return name, n
    name, node = wait("connection confirmation or result", connect_outcome, 150)
    if name == "继续连接":
        click(node)
        node = button("确定", 150)
    see("操作成功")
    click(node)
    button("断开")
    click(button("游戏"))
    if samples:
        choose_game_source("线上游戏")
    click(button(title + " · 部署到电视"))
    see(install_message, 150)
    see("操作成功")
    button("前往启动器")
    steps = ["打包 APK", "安装到电视", "完成"]
    for step in steps:
        see(step)
    deployment_photo()
    installed = installed_apk(package)
    digest = hashlib.sha256(installed).hexdigest()
    if shared_host:
        verify_signature(installed)
    else:
        assert digest == game["sha256"] and len(installed) == game["apkBytes"]
    component = launch_tv_game(package)
    click(button("前往启动器"))
    see("电视启动器")
    record("installed", {"package": package, "user": 0, "size": len(installed), "sha256": digest,
                         "matchesPublishedApk": not shared_host, "verifiedLocalSignature": shared_host, "launcherGuidance": install_message,
                         "displayedSteps": steps, "launcherPageOpened": True, "leanbackComponent": component, "foregroundAfter5s": True})


def installed_apk(package):
    path = adb(endpoint, "shell", "pm", "path", "--user", "0", package)
    assert re.fullmatch(r"package:/data/app/[^\n]+/base\.apk", path), path
    return subprocess.check_output(["adb", "-s", endpoint, "exec-out", "cat", path[8:]], timeout=45)


def verify_signature(installed):
    path = out / "installed-tail.apk"
    try:
        path.write_bytes(installed)
        verifier = Path(os.environ["ANDROID_HOME"]) / "build-tools/34.0.0/apksigner"
        assert "APK Signature Scheme v2): true" in command(verifier, "verify", "--verbose", path)
    finally:
        path.unlink(missing_ok=True)


def launch_tv_game(package):
    component = adb(endpoint, "shell", "cmd", "package", "resolve-activity", "--brief", "-a",
                    "android.intent.action.MAIN", "-c", "android.intent.category.LEANBACK_LAUNCHER", package).splitlines()[-1]
    assert component.startswith(package + "/"), component
    launch = adb(endpoint, "shell", "am", "start", "-W", "-n", component)
    assert "Status: ok" in launch, launch
    def foreground():
        return any(package + "/" in line and re.search(r"(?:topResumedActivity|mResumedActivity|ResumedActivity)", line)
                   for line in adb(endpoint, "shell", "dumpsys", "activity", "activities").splitlines())
    wait("game resumed on the TV", foreground, 20)
    time.sleep(5)
    assert foreground(), "Game left foreground after launch"
    return component


def deploy_local(sample, example):
    click(button("游戏"))
    choose_game_source("本地游戏")
    def packages():
        return set(adb(endpoint, "shell", "pm", "list", "packages", "-3", "--user", "0").splitlines())
    before = packages()
    label = sample["title"] + " · 部署到电视"
    target = button(label)
    target.queryComponent().grabFocus()
    action = target.queryAction()
    assert action.nActions > 0, label
    box = target.queryComponent().getExtents(at.DESKTOP_COORDS)
    print("Activating local card", label, "bounds", tuple(box), "action", action.getName(0), flush=True)
    assert target.getState().contains(at.STATE_SHOWING) and box.width > 0 and box.height > 0, label
    assert 0 <= box.x + box.width // 2 < 1500 and 0 <= box.y + box.height // 2 < 980, tuple(box)
    assert action.doAction(0), "AT-SPI could not activate " + label

    def outcome():
        text = [value or name for role, name, value, _ in entries()
                if role in ("dialog", "alert", "status bar", "heading", "paragraph", "label", "static", "text")]
        if any(install_message in line for line in text):
            return "installed"
        if any(line.startswith(("部署未完成", "操作未完成", "请先连接电视")) for line in text):
            return "error"

    try:
        assert wait("local TV install for " + sample["title"], outcome, 150) == "installed"
    except (RuntimeError, AssertionError):
        photo("local-" + example + "-manager-error")
        screen = subprocess.check_output(["adb", "-s", endpoint, "exec-out", "screencap", "-p"], timeout=15)
        (out / ("local-" + example + "-tv-error.png")).write_bytes(screen)
        visible = [(role, (value or name)[:350]) for role, name, value, node in entries()
                   if (value or name) and node.getState().contains(at.STATE_SHOWING)
                   and role in ("button", "push button", "dialog", "heading", "paragraph", "label", "alert", "status bar", "static")]
        data = Path(os.environ["XDG_DATA_HOME"]) / "com.ecojust.puretv.manager/game-apks"
        record("localInstallError", {"title": sample["title"], "managerText": visible[-100:],
               "addedPackages": sorted(packages() - before), "cachedApks": [apk.name for apk in data.rglob("*.apk")]})
        raise
    added = packages() - before
    assert len(added) == 1, added
    package = added.pop().removeprefix("package:")
    installed = installed_apk(package)
    verify_signature(installed)
    assets = local_games.verify_assets(sample, installed)
    component = launch_tv_game(package)
    play = {"button-race": local_games.button_race, "snake": local_games.snake}[example]
    result = play(endpoint, out)
    record("local-" + example, {"registeredId": sample["id"], "title": sample["title"], "package": package,
                               "sha256": hashlib.sha256(installed).hexdigest(), "bytes": len(installed),
                               "matchingProjectFiles": assets, "v2SignatureVerified": True,
                               "leanbackComponent": component, "gameplay": result})
    click(button("确定"))
    wait("completed local installation dialog to close", lambda: not has_text(install_message), 10)


if __name__ == "__main__":
    if os.environ.get("PLAYLINK_QA_DOWNLOAD_GAMES") == "1":
        download_selected_games()
        sys.exit(0)
    record("offlineHost", host_isolation())
    samples = {}
    if os.environ.get("PLAYLINK_QA_LOCAL_GAMES") == "true":
        session = Path(os.environ["XDG_DATA_HOME"]) / "com.ecojust.puretv.manager/game-mcp-session.json"
        wait("game MCP session", session.is_file, 45)
        example_dir = Path(__file__).resolve().parents[2] / "desktop/docs/examples"
        samples = local_games.register_samples(os.readlink(f"/proc/{manager_pid}/exe"), session,
                                               [example_dir / "button-race", example_dir / "snake"])
    disconnected_and_play(samples)
    tv = boot_tv()
    try:
        deploy(samples)
        # Return directly from the launcher to a local card while its automated
        # layout read may still be running. Local deployments must work here too.
        for example, sample in samples.items():
            deploy_local(sample, example)
        record("status", "passed")
    finally:
        tv.terminate()
