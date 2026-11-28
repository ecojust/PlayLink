"""Run on a booted Android TV with Horizon Drive in its initial pause menu."""
import io
import json
import re
import shutil
import subprocess
import time
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit
import zxingcpp
from PIL import Image
from playwright.sync_api import sync_playwright

def adb(*args):
    return subprocess.check_output(['adb', *args], timeout=15)

def screen():
    return Image.open(io.BytesIO(adb('exec-out', 'screencap', '-p'))).convert('RGB')

def scan(img):
    crops = [img, img.crop((0, 0, img.width // 2, img.height))]
    for crop in crops:
        for scale in (1, 3):
            picture = crop.resize((crop.width*scale, crop.height*scale), Image.Resampling.NEAREST)
            for code in zxingcpp.read_barcodes(picture, formats=zxingcpp.BarcodeFormat.QRCode):
                u = urlsplit(code.text)
                room = parse_qs(u.query).get('room', [''])[0]
                if u.scheme == 'http' and u.hostname and u.port and re.fullmatch('[a-zA-Z0-9_-]{16,128}', room):
                    return u.port, room

def paused(image):
    # Read the high-contrast pause panel at the center of the TV screenshot.
    w, h = image.size
    crop = image.crop((w//5, h//10, w*4//5, h*9//10)).resize((w, h))
    buf=io.BytesIO()
    crop.save(buf, format='PNG')
    text=subprocess.check_output(['tesseract','stdin','stdout','--psm','11','-l','eng'],input=buf.getvalue(),stderr=subprocess.DEVNULL).decode()
    return bool(re.search(r'\b(paused|resume|settings)\b',text,re.I))

def wait_pause(expected, name):
    deadline=time.monotonic()+45
    matches=0
    while time.monotonic()<deadline:
        image=screen()
        if paused(image)==expected:
            matches+=1
            if matches>=2:
                image.save(name)
                return
        else:
            matches=0
        time.sleep(1)
    image.save('phone-unexpected.png')
    raise RuntimeError('Expected visible pause menu: '+str(expected))

def press(cdp, phone, selector, dx=0, dy=0, hold=.5, capture=None):
    rect=phone.locator(selector).bounding_box()
    x=rect['x']+rect['width']/2; y=rect['y']+rect['height']/2
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    try:
        if dx or dy:
            cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+dx,'y':y+dy}]})
        time.sleep(hold)
        if capture:
            screen().save(capture)
    finally:
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})

def main():
    deadline=time.monotonic()+840
    next_report = 0
    while time.monotonic()<deadline:
        image=screen()
        now = time.monotonic()
        if now >= next_report:
            elapsed = round(840 - (deadline - now))
            image.save(f'init-{elapsed:03d}s.png')
            print(f'Waiting for the pause screen, {elapsed}s', flush=True)
            print(adb('shell','dumpsys','meminfo','com.puretv.g546dcb567a').decode(errors='replace')[-750:], flush=True)
            next_report=now+40
        if not adb('shell','pidof','com.puretv.g546dcb567a').strip():
            raise RuntimeError('Android app exited during startup')
        join=scan(image)
        if join and paused(image):
            break
        time.sleep(8)
    else:
        screen().save('phone-no-QR.png')
        raise RuntimeError('No scannable phone room QR on the visible TV pause menu')
    remote, room = join
    # Same port at each end also satisfies the TV HTTP + WS Host/Origin check.
    adb('forward', 'tcp:'+str(remote), 'tcp:'+str(remote))
    events=[]
    try:
        with sync_playwright() as pw:
            executable=shutil.which('google-chrome') or shutil.which('chromium')
            browser=pw.chromium.launch(executable_path=executable, args=['--no-sandbox'])
            phone=browser.new_page(viewport={'width':800,'height':450},has_touch=True,is_mobile=True)
            def listen(ws):
                def sample(frame):
                    if isinstance(frame,str):
                        data=json.loads(frame)
                        if data.get('type')=='input':
                            value=[data.get('start'),data.get('x'),data.get('y'),data.get('buttonY')]
                            if not events or events[-1]!=value:
                                events.append(value)
                ws.on('framesent',sample)
            phone.on('websocket',listen)
            # Avoid printing a private room token in exception logs.
            try:
                phone.goto('http://127.0.0.1:'+str(remote)+'/?'+urlencode({'room':room,'lang':'en'}),wait_until='domcontentloaded',timeout=30000)
            except Exception:
                raise RuntimeError('Could not open phone controller via ADB forwarding') from None
            phone.get_by_text('Connected · watch the TV',exact=True).wait_for(timeout=35000)
            assert phone.locator('#game-name').inner_text()=='Horizon Drive'
            phone.screenshot(path='phone-connected.png')
            cdp=phone.context.new_cdp_session(phone)
            press(cdp,phone,'#start',hold=.8)
            wait_pause(False,'phone-tv-resumed.png')
            press(cdp,phone,'#stick-zone',dy=-64,hold=7,capture='phone-tv-throttle.png')
            press(cdp,phone,'#buttonY',hold=.5)
            time.sleep(3)
            screen().save('phone-tv-camera.png')
            press(cdp,phone,'#start',hold=.8)
            wait_pause(True,'phone-tv-paused.png')
            phone.wait_for_timeout(400)
            assert any(x[0] for x in events) and any(x[2]<-.65 for x in events) and any(x[3] for x in events)
            phone.close()
            browser.close()
        Path('phone-room-result.json').write_text(json.dumps({'qrDecodedFromTv':True,'phoneClient':'Chromium mobile touch emulation','game':'Horizon Drive','protocol':'HTTP/WebSocket via adb forward','touchStatesStartXYButtonY':events,'resumeAndPauseObserved':True,'physicalTvTested':False,'physicalPhoneTested':False},indent=2)+'\n')
    finally:
        adb('forward','--remove','tcp:'+str(remote))
if __name__=='__main__':
    main()
