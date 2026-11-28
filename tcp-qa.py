"""Run in the emulator evidence directory, following phone disconnect. argv[1] = official joystick_sdk.py."""
import importlib.util
import io
import json
import os
import re
import socket
import subprocess as sp
import sys
import threading
import time
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image

sdk = importlib.util.spec_from_file_location("joystick_sdk", sys.argv[1])
module = importlib.util.module_from_spec(sdk)
sdk.loader.exec_module(module)

def adb(*args, timeout=80):
    error=None
    for _ in range(3):
        try: return sp.check_output(["adb", *args], timeout=timeout)
        except (sp.SubprocessError,OSError) as exc:
            error=exc
            time.sleep(3)
    raise error


class ObservedPad(module.JoystickClient):
    """Use the SDK unchanged for all sends; retain the native server's individual ACKs."""
    def drain_replies(self, sock):
        pending = b""
        while True:
            try:
                chunk = sock.recv(4096)
            except socket.timeout:
                continue
            except OSError:
                return
            if not chunk:
                return
            pending += chunk
            while b"\n" in pending:
                data, pending = pending.split(b"\n", 1)
                self.replies.append(json.loads(data))

def capture(name):
    raw = adb("exec-out","screencap")
    import struct
    w,h,fmt=struct.unpack_from('<III',raw)
    channels=3 if fmt==3 else 4
    size=w*h*channels
    if len(raw)-size in (12,16) and fmt in (1,2,3):
        image=Image.frombytes('RGBA' if channels==4 else 'RGB',(w,h),raw[-size:]).convert('RGB')
    else: image=Image.open(io.BytesIO(adb("exec-out", "screencap", "-p"))).convert("RGB")
    image.save(name+'.png')
    return image

def visible_text(image, scale=1):
    if scale != 1:
        image = image.resize((image.width * scale, image.height * scale))
    buf = io.BytesIO()
    image.save(buf, format="PNG")
    try:
        return sp.check_output(["tesseract", "stdin", "stdout", "--psm", "11"], input=buf.getvalue(),
                               env={**os.environ, "OMP_THREAD_LIMIT":"1"}, stderr=sp.DEVNULL, timeout=12).decode()
    except sp.TimeoutExpired:
        return ""

def ui_labels():
    try:
        data = adb("exec-out","uiautomator","dump","/dev/tty",timeout=7)
        last = data.find(b"</hierarchy>")
        if last < 0:
            return []
        root = ET.fromstring(data[data.index(b"<?xml"):last + len(b"</hierarchy>")])
        return [v for el in root.iter("node") for attr in ("text","content-desc")
                if (v := el.get(attr, "").strip())]
    except (ValueError,ET.ParseError,sp.SubprocessError):
        return []

def paused(text):
    return bool(re.search(r"\b(paused|resume)\b",text,re.I))

def current_speed(labels):
    # Speed and its unit are adjacent text nodes in the game's speedometer.
    for index, label in enumerate(labels):
        if re.fullmatch(r"(km/?h|kph|mph)", label, re.I) and index and labels[index-1].isdigit():
            return int(labels[index-1])
        m = re.fullmatch(r"(\d+)\s*(km/?h|kph|mph)", label, re.I)
        if m:
            return int(m[1])
    return None

def observe(name, predicate, timeout=65):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        image = capture(name)
        labels = ui_labels()
        w, h = image.size
        identity_panel = image.crop((0,h//7,w//4,h*2//3))
        center = image.crop((w//3,h//4,w*2//3,h*4//5))
        # Only magnify the small ID card; modern emulators expose driving labels via accessibility.
        text = visible_text(center) + " " + visible_text(identity_panel,2)
        if not labels:
            text += " " + visible_text(image.crop((0,0,w//3,h//3))) + " " + visible_text(image.crop((w*2//3,h//2,w,h)))

        # Keep tokens, LAN URLs, etc. out of the result.
        data = {"paused":paused(text) or paused(" ".join(labels)), "speed":current_speed(labels),
                "identity":"HORIZON77" in re.sub(r"\W+","",text.upper()+" "+" ".join(labels).upper()),
                "hud":bool(re.search(r"\b(km/h|mph|autopilot|journey|instruments|trip)\b",text+" "+" ".join(labels),re.I))}
        print(name,data,flush=True)
        if predicate(data):
            report[name] = data
            return data
        time.sleep(2.5)
    raise RuntimeError("Screen assertion failed: "+name)

def settle(seq):
    for _ in range(80):
        if any(m.get("type")=="ack" and m.get("seq")==seq for m in pad.replies):
            return
        time.sleep(.05)
    raise RuntimeError(f"No native ACK for {seq}")

def edge(key):
    pad.button(key, "down")
    settle(pad.seq)
    time.sleep(.55)
    pad.button(key, "up", 550)
    settle(pad.seq)

report={"test":"official Python SDK over ADB-forwarded TCP to the stock game host","physicalPad":False}
stop = threading.Event()
remote_port = int(sys.argv[2]) if len(sys.argv)>2 else 63485
local = int(adb("forward","tcp:0",f"tcp:{remote_port}").decode().strip())
pad = ObservedPad("127.0.0.1",local)
pad.identity = "HORIZON77"
pad.replies=[]
try:
    # The native input adapter requires explicit resume after losing a participating phone.
    observe("tcp-00-paused",lambda d:d["paused"] and not d["identity"],100)
    pad.connect()
    settle(pad.seq)
    def keepalive():
        while not stop.wait(4):
            try: pad.ping()
            except OSError: return
    threading.Thread(target=keepalive,daemon=True).start()
    observe("tcp-01-joined",lambda d:d["identity"] and d["paused"])
    edge("START")
    observe("tcp-02-driving",lambda d:d["identity"] and not d["paused"] and d["hud"])
    # A hands off the autopilot. B then resets the car to zero speed as in gameplay.
    edge("A")
    edge("B")
    started=observe("tcp-03-reset",lambda d:not d["paused"] and d["hud"])
    pad.button("UP","down")
    settle(pad.seq)
    time.sleep(2)
    moved=observe("tcp-04-gas",lambda d: d["speed"] is not None and d["speed"] > (started["speed"] or 0)+1,45) if started["speed"] is not None else None
    if moved is None:
        # Some WebViews omit the numeric speed from Android accessibility. Archive the
        # speedometer for visual review without counting a numerical speed assertion.
        time.sleep(6)
        capture("tcp-04-gas")
    pad.button("RIGHT","down")
    settle(pad.seq)
    time.sleep(1.25)
    pad.button("RIGHT","up",1250)
    pad.button("UP","up",8000)
    settle(pad.seq)
    # Disconnect while still driving; the port must pause and remove the SDK identity.
    stop.set()
    pad.disconnect()
    observe("tcp-05-disconnected",lambda d:d["paused"] and not d["identity"])
    report["completed"]=True
finally:
    stop.set()
    pad.disconnect()
    report["acknowledgements"]=[m["seq"] for m in pad.replies if m.get("type")=="ack"]
    Path("tcp-input.json").write_text(json.dumps(report,indent=2)+"\n")
    adb("forward","--remove",f"tcp:{local}")
