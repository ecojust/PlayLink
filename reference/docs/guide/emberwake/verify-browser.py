"""Browser tests for Emberwake. Supply the repository game-library/web URL as --base."""

import argparse
from pathlib import Path
import sys
from threading import Event, Thread

# Resolve repository helpers from the working directory.
sys.path[:0] = [str(Path.cwd() / folder) for folder in ("puretv-joystick", "tools/pc-games")]
from host import Pads, PadHandler, Room
from joystick_sdk import JoystickClient
from playwright.sync_api import sync_playwright, expect


ANDROID_HOST = """
window.seat = {id:1, transport:'phone', connected:false, session:'test-session', cancelSeq:0,
  x:0, y:0, a:false, b:false, start:false, select:false};
window.PureGameHost = {
  snapshot: () => JSON.stringify({players: [window.seat]}),
  getInfo: () => JSON.stringify({url:'http://192.0.2.1:8000/room',
    qr:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII=',
    wifiController:{port:63486, addresses:['192.0.2.1']}})
};
"""
GAMEPAD = """
window.pad = { index:0, id:'QA standard', connected:true, mapping:'standard', axes:[0,0,0,0],
  buttons:Array.from({length:17}, () => ({pressed:false, touched:false, value:0}))};
Object.defineProperty(navigator, 'getGamepads', {value:() => [pad.connected ? pad : null]});
"""
PC_PARENT = """
window.publish = state => document.querySelector('iframe').contentWindow.postMessage(
  {type:'puretv:controller-state',state},location.origin);
"""


def frames(frame, count=3):
    frame.evaluate("""count => new Promise(resolve => {
      function step() { if (--count === 0) resolve(); else requestAnimationFrame(step); }
      requestAnimationFrame(step);
    })""", count)


class WifiLink:
    def __init__(self, page):
        self.page = page
        self.server = Pads(("127.0.0.1", 0), PadHandler)
        self.room = self.server.room = Room(1)
        Thread(target=self.server.serve_forever, daemon=True).start()
        self.client = JoystickClient(*self.server.server_address)
        self.client.connect()
        # Hardware sends periodic pings while a player reads a menu.
        self.stopping = Event()
        self.heartbeat = Thread(target=self.keep_alive, daemon=True)
        self.heartbeat.start()
        self.publish_after(lambda: self.room.seats[0].sequence >= self.client.seq)

    def keep_alive(self):
        while not self.stopping.wait(3):
            try:
                self.client.ping()
            except (ConnectionError, OSError):
                return

    def publish_after(self, ready):
        with self.room.condition:
            assert self.room.condition.wait_for(ready, timeout=5), "No Wi-Fi controller snapshot"
            state = self.room.sample()
        self.page.evaluate("state => publish(state)", state)

    def change(self, key, down):
        self.client.button(key, "down" if down else "up")
        self.publish_after(lambda: self.room.seats[0].sequence >= self.client.seq)

    def disconnect(self):
        self.stopping.set()
        self.heartbeat.join()
        self.client.disconnect()
        self.publish_after(lambda: self.room.seats[0].owner is None)

    def close(self):
        self.stopping.set()
        self.heartbeat.join()
        self.client.disconnect()
        self.server.shutdown()
        self.server.server_close()


class Device:
    def __init__(self, page, frame, kind):
        self.page = page
        self.frame = frame
        self.kind = kind
        self.link = WifiLink(page) if kind == "desktop" else None

    def change(self, key, down):
        if self.kind == 'keyboard':
            code = {'A':'Enter', 'B':'Escape', 'UP':'ArrowUp', 'DOWN':'ArrowDown',
                    'LEFT':'ArrowLeft', 'RIGHT':'ArrowRight', 'START':'Escape'}[key]
            getattr(self.page.keyboard, 'down' if down else 'up')(code)
        elif self.kind == 'pad':
            button = {'A':0,'B':1,'X':2,'Y':3,'START':9,'UP':12,'DOWN':13,'LEFT':14,'RIGHT':15}[key]
            self.frame.evaluate("""([i,down]) => Object.assign(pad.buttons[i],
                {pressed:down,touched:down,value:Number(down)})""", [button, down])
        elif self.kind == 'desktop':
            self.link.change(key, down)
        else:
            self.frame.evaluate("""([key,down]) => {
              if(key==='UP'||key==='DOWN') seat.y=down ? (key==='UP'?-1:1) : 0;
              else if(key==='LEFT'||key==='RIGHT') seat.x=down ? (key==='LEFT'?-1:1) : 0;
              else if(key==='X'||key==='Y') seat['button'+key]=down;
              else seat[key.toLowerCase()]=down;
              (seat.buttons ||= {})[key]=down;
            }""", [key, down])

    def tap(self, key):
        self.change(key, True)
        frames(self.frame)
        self.change(key, False)
        frames(self.frame)


def new_game(browser, base, kind, size):
    page = browser.new_page(viewport=dict(zip(('width','height'), size)))
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda response: errors.append(str(response.status)+' '+response.url)
            if response.status >= 400 else None)
    if kind == 'pad':
        page.add_init_script(GAMEPAD)
    if kind in ('wifi','phone'):
        page.add_init_script(ANDROID_HOST)
        page.goto(f'{base}/emberwake/android-entry.html')
        frame = page.main_frame
    elif kind == 'desktop':
        fixture = f'{base}/_qa.html'
        page.route(fixture, lambda route: route.fulfill(content_type='text/html',
            body=f'<script>{PC_PARENT}</script><iframe style="position:fixed;inset:0;border:0;width:100%;height:100%" src="./emberwake/tv.html"></iframe>'))
        page.goto(fixture)
        frame = next(f for f in page.frames if f.url.endswith('/tv.html'))
        frame.locator('body').focus()
    else:
        page.goto(f'{base}/emberwake/tv.html')
        frame = page.main_frame
    return page, frame, Device(page, frame, kind), errors

def canvas_box(frame):
    return frame.locator('canvas').first.bounding_box()


def keyboard_action(page, frame, code, *, hold=3):
    page.keyboard.down(code)
    frames(frame, hold)
    page.keyboard.up(code)
    frames(frame)


def verify(browser, base, kind, size, capture):
    page, frame, device, errors = new_game(browser, base, kind, size)
    page.set_default_timeout(25000)
    try:
        hero = frame.locator('button[data-action="heroes"]')
        expect(hero).to_be_visible(timeout=45000)
        area = canvas_box(frame)
        if kind in ('wifi', 'phone'):
            panel = frame.locator('#puretv-controller-panel')
            qr = panel.locator('.ptv-phone img')
            expect(qr).to_be_visible()
            expect(panel.locator('.ptv-host-info')).to_contain_text('63486')
            frame.evaluate("""transport => Object.assign(seat, {transport, connected:true, controllerId:'Ember-QA'})""", kind)
            frames(frame)
            expect(qr).to_be_hidden()
            if kind == 'wifi':
                expect(panel).to_contain_text('Ember-QA')
            assert canvas_box(frame) == area
        device.tap('A')
        begin = frame.locator('button[data-action="begin"]')
        expect(begin).to_be_visible()
        device.tap('A')
        hud = frame.locator('#hud')
        expect(hud).to_be_visible()
        expect(frame.locator('#menu')).to_be_hidden()
        if kind in ('wifi','phone'):
            expect(frame.locator('body')).to_have_attribute('data-puretv-playing','true')
            for selector in ('.resources', '.clock', '.vitals', '#objective', '#map', 'footer.actions'):
                element = frame.locator(selector).bounding_box()
                assert element is not None and 0 <= element['x'] <= size[0] - element['width'] + 1
                assert 0 <= element['y'] <= size[1] - element['height'] + 1
            status = panel.bounding_box()
            minimap = frame.locator('#map').bounding_box()
            assert status['y'] >= minimap['y'] + minimap['height'] or minimap['y'] >= status['y'] + status['height']
        wood = frame.locator('#resource-wood')
        before = int(wood.inner_text())
        assert before == 2, 'Menu confirmation must not automatically harvest wood'
        if kind == 'keyboard':
            page.keyboard.down('Space')
        else:
            device.change('A', True)
        frame.wait_for_function("before => Number(document.querySelector('#resource-wood').textContent) > before", arg=before)
        if kind == 'keyboard':
            page.keyboard.up('Space')
        else:
            device.change('A', False)
        frames(frame)
        berries = frame.locator('#resource-berries')
        berries_before = int(berries.inner_text())
        wood_before_craft = int(wood.inner_text())
        if capture and kind == 'keyboard':
            # Wait for the standalone keyboard notice to finish before taking the game cover.
            expect(frame.locator('#puretv-web-notice')).to_be_hidden()
            page.screenshot(path=capture)
        if kind == 'keyboard':
            frame.locator('#hud [data-action=craft]').click()
        else:
            device.tap('X')
        expect(frame.locator('#panel')).to_be_visible()
        if kind == 'keyboard':
            frame.locator('#panel [data-action=torch]').click()
        else:
            device.tap('DOWN')
            expect(frame.locator('#panel [data-action=torch]')).to_be_focused()
            device.tap('A')
        expect(frame.locator('#panel')).to_be_hidden()
        expect(berries).to_have_text(str(berries_before - 1))
        expect(wood).to_have_text(str(wood_before_craft - 2))
        player_dot = """() => {
          const canvas = document.querySelector('#map'), data = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
          for(let i=0; i<data.length; i+=4) if(data[i]===255 && data[i+1]===251 && data[i+2]===219) return i/4;
          return -1;
        }"""
        before_dot = frame.evaluate(player_dot)
        assert before_dot >= 0
        if kind == 'keyboard':
            box = canvas_box(frame)
            page.mouse.click(box['x'] + box['width']*.63, box['y'] + box['height']*.51)
        else:
            device.change('RIGHT', True)
        frame.wait_for_function(f"() => ({player_dot})() !== {before_dot} && ({player_dot})() >= 0")
        if kind != 'keyboard':
            device.change('RIGHT', False)
        else:
            keyboard_action(page, frame, 'n')
            expect(frame.locator('#phase')).to_contain_text('夜')

        device.tap('START')
        expect(frame.locator('#panel-title')).to_have_text('暂停守夜')
        paused_clock = frame.locator('#clock').inner_text()
        page.wait_for_timeout(1200)
        expect(frame.locator('#clock')).to_have_text(paused_clock)
        device.tap('START')
        expect(frame.locator('#panel')).to_be_hidden()
        if kind in ('pad','wifi','phone','desktop'):
            if kind == 'pad': frame.evaluate('pad.connected=false')
            elif kind == 'desktop': device.link.disconnect()
            else: frame.evaluate('seat.connected=false')
            expect(frame.locator('#panel-title')).to_have_text('暂停守夜')
            if kind in ('wifi','phone'):
                expect(qr).to_be_visible()
                assert canvas_box(frame) == area
        assert not errors, errors
        print(kind, size, 'ok', flush=True)
    except BaseException:
        print(kind, size, 'error', errors, frame.locator('body').inner_text(), flush=True)
        raise
    finally:
        if device.link:
            device.link.close()
        page.close()


def verify_first_night(browser, base):
    page, frame, _, errors = new_game(browser, base, 'keyboard', (960, 540))
    try:
        for choice in ('easy', 'heroes', 'ranger', 'begin'):
            frame.locator(f'#menu [data-action="{choice}"]').click()
        expect(frame.locator('#hud')).to_be_visible()
        keyboard_action(page, frame, 'n')
        expect(frame.locator('#phase')).to_contain_text('第 1 夜')
        page.keyboard.down('Space')
        expect(frame.locator('#phase')).to_contain_text('第 2 日', timeout=180000)
        page.keyboard.up('Space')
        print('First night survived with normal ranger input;', frame.locator('#fire-value').inner_text(),
              frame.locator('#ranger-status').inner_text(), flush=True)
        assert not errors, errors
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', default='http://127.0.0.1:8662/web')
    parser.add_argument('--chromium', default='/usr/bin/chromium')
    parser.add_argument('--kind', choices=('keyboard','pad','desktop','phone','wifi'), action='append')
    parser.add_argument('--first-night', action='store_true', help='Play the first night through dawn')
    parser.add_argument('--capture', help='Capture a 960×540 gameplay image from the keyboard run')
    args = parser.parse_args()
    cases = [('keyboard',(960,540)), ('pad',(1280,720)), ('desktop',(960,540)),
             ('phone',(720,480)), ('wifi',(960,540))]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium,
            args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        if args.first_night:
            verify_first_night(browser, args.base.rstrip('/'))
            if not args.kind:
                return
        for kind, size in cases:
            if not args.kind or kind in args.kind:
                verify(browser, args.base.rstrip('/'), kind, size, args.capture)
        browser.close()


if __name__ == '__main__':
    main()
