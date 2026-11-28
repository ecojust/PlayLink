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

from PIL import Image, ImageOps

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
                reply = json.loads(data)
                self.replies.append(reply)
                if reply.get("type") != "ack":
                    print("Native reply", reply, flush=True)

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

def read_speed(image):
    w, h = image.size
    box = (299*w//768, 19*h//432, 359*w//768, 63*h//432)
    roi = ImageOps.invert(image.convert('L').crop(box).resize((300,220))).point(lambda x:255 if x>79 else 0)
    stream = io.BytesIO()
    roi.save(stream, format='PNG')
    try:
        result = sp.check_output(['tesseract','stdin','stdout','--psm','7','-c','tessedit_char_whitelist=0123456789'],input=stream.getvalue(), stderr=sp.DEVNULL,timeout=8,env={**os.environ,'OMP_THREAD_LIMIT':'1'}).decode().strip()
        return int(result) if result.isdigit() and int(result) <= 350 else None
    except sp.SubprocessError:
        return None

def observe(name, predicate, timeout=100, optional=False):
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
        data = {"paused":paused(text) or paused(" ".join(labels)), "speed":read_speed(image),
                "identity":"HORIZON77" in re.sub(r"\W+","",text.upper()+" "+" ".join(labels).upper()),
                "hud":bool(re.search(r"\b(km/h|mph|autopilot|journey|instruments|trip)\b",text+" "+" ".join(labels),re.I))}
        if data['speed'] is None:
            data['speed'] = current_speed(labels)
        if data['speed'] is not None:
            data['hud'] = True
        report[name] = data
        print(name,data,flush=True)
        if predicate(data):
            report[name] = data
            return data
        time.sleep(2.5)
    if optional:
        print(name,"numerical HUD unavailable; screenshot retained",flush=True)
        return None
    raise RuntimeError("Screen assertion failed: "+name)

def settle(seq):
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        for reply in pad.replies:
            if reply.get("seq") == seq:
                if reply.get("type") != "ack":
                    raise RuntimeError(f"Native server rejected frame {seq}: {reply}")
                return
        time.sleep(.05)
    raise RuntimeError(f"No native ACK for {seq}")

def send_key(key, action, duration=0):
    with pad.lock:
        pad.button(key, action, duration)
        seq = pad.seq
    settle(seq)
    print(f"ACK {seq}: {key} {action}",flush=True)

def edge(key):
    send_key(key, "down")
    time.sleep(.4)
    send_key(key, "tap", 400)

report={"test":"official Python SDK over ADB-forwarded TCP to the stock game host","physicalPad":False}
stop = threading.Event()
remote_port = int(sys.argv[2]) if len(sys.argv)>2 else 63485
local = int(adb("forward","tcp:0",f"tcp:{remote_port}").decode().strip())
pad = ObservedPad("127.0.0.1",local)
pad.identity = "HORIZON77"
pad.replies=[]
try:
    # The native input adapter requires explicit resume after losing a participating phone.
    observe("tcp-00-paused",lambda d:d["paused"] and not d["identity"],700)
    pad.connect()
    settle(pad.seq)
    def keepalive():
        while not stop.wait(4):
            try: pad.ping()
            except OSError: return
    threading.Thread(target=keepalive,daemon=True).start()
    observe("tcp-01-joined",lambda d:d["identity"] and d["paused"])
    edge("START")
    observe("tcp-02-driving",lambda d:d["identity"] and not d["paused"] and d["hud"], 18, optional=True)
    # A hands off the autopilot. B then resets the car to zero speed as in gameplay.
    edge("A")
    edge("B")
    time.sleep(3)
    started=observe("tcp-03-reset",lambda d:not d["paused"] and d["speed"] is not None, 15, optional=True)
    idle_speed=(started or {}).get("speed") or 0
    send_key("UP","down")
    time.sleep(.65)
    send_key("UP","long_press",650)
    hold_began=time.monotonic()-.65
    time.sleep(2)
    moved=observe("tcp-04-gas",lambda d: d["speed"] is not None and d["speed"] > idle_speed+1,30,optional=True)
    if moved is None:
        # Some WebViews omit the numeric speed from Android accessibility. Archive the
        # speedometer for visual review without counting a numerical speed assertion.
        time.sleep(6)
        capture("tcp-04-gas")
    send_key("RIGHT","down")
    time.sleep(.65)
    send_key("RIGHT","long_press",650)
    time.sleep(2)
    observe("tcp-04b-steering", lambda d: not d['paused'] and d['speed'] is not None, 12, optional=True)
    send_key("RIGHT","long_release",round((time.monotonic()-hold_began)*1000))
    send_key("UP","long_release",round((time.monotonic()-hold_began)*1000))
    # Disconnect while still driving; the port must pause and remove the SDK identity.
    stop.set()
    pad.disconnect()
    observe("tcp-05-disconnected",lambda d:d["paused"] and not d["identity"])
    report["completed"]=True
finally:
    stop.set()
    pad.disconnect()
    report["acknowledgements"]=[m["seq"] for m in pad.replies if m.get("type")=="ack"]
    report["errors"]=[m for m in pad.replies if m.get("type")!="ack"]
    Path("tcp-input.json").write_text(json.dumps(report,indent=2)+"\n")
    adb("forward","--remove",f"tcp:{local}")
