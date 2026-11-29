"""Check native keyboard/mouse input and simulated Manager Wi-Fi input in Chromium.

python tools/pc-games/qa/shooter-input.py --browser /usr/bin/chromium
Use --software-gl on a software renderer to run input checks with fewer GPU draws.
Requires Python Playwright and the two game directories under game-library/web.
"""
import argparse
from contextlib import contextmanager
from functools import partial
from html import escape
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


GAMES = {
    'saltline': ('window.__G', 'window.__G.game', '[data-act=deploy]'),
    'valle-morta': ('window.__vm.game', 'window.__vm.game', '.screen.show [data-act=play]'),
}
WEB = Path(__file__).resolve().parents[3] / 'game-library' / 'web'


class QuietHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        request = urlsplit(self.path)
        if not request.path.startswith('/manager/'):
            return super().do_GET()
        slug = request.path.removeprefix('/manager/')
        if slug not in GAMES:
            self.send_error(404)
            return
        # Match the sandbox and permissions of the cross-origin Manager iframe.
        url = f'http://localhost:{self.server.server_port}/{slug}/tv.html'
        if request.query:
            url += '?' + request.query
        shell = f"""<body style="margin:0"><iframe name="game" src="{escape(url)}"
            style="border:0;width:100vw;height:100vh" allow="gamepad; fullscreen; autoplay"
            sandbox="allow-scripts allow-same-origin allow-pointer-lock"></iframe></body>"""
        self.send_response(200)
        self.send_header('Content-Type', 'text/html')
        self.end_headers()
        self.wfile.write(shell.encode())

    def log_message(self, fmt, *args):
        pass


@contextmanager
def web_server():
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=WEB)) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}'
        finally:
            server.shutdown()
            thread.join()


def frames(frame, count=2):
    frame.evaluate("""count => new Promise(done => {
        function tick() { if (--count <= 0) done(); else requestAnimationFrame(tick); }
        requestAnimationFrame(tick);
    })""", count)


def check(game, browser, origin, software_gl):
    page = browser.new_page(viewport={'width': 960, 'height': 540})
    page.set_default_timeout(180_000)
    print(f'Starting {game}', flush=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    if software_gl:
        # Leave the actual game loop, DOM and input handlers in place. This mode tests
        # simulation outcomes only and must not be used to assess game graphics.
        page.add_init_script("""{
            let calls = 0;
            const gl = WebGL2RenderingContext.prototype;
            for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced',
                                'drawArraysInstanced', 'blitFramebuffer', 'clear']) {
                const original = gl[name];
                gl[name] = function(...args) {
                    if (++calls % 5000 === 1) return original.apply(this, args);
                };
            }
        }""")
    suffix = ('?q=low' if game == 'saltline' else '?q=mobile&lite=1') if software_gl else ''
    page.goto(f'{origin}/manager/{game}{suffix}', wait_until='load')
    frame = page.frame(name='game')
    root, simulation, start_button = GAMES[game]
    button = frame.locator(start_button)
    button.wait_for(state='visible')
    print(f'{game} reached the menu', flush=True)

    def state(expected):
        frame.wait_for_function(f'{simulation}.state === "{expected}"')

    def move(press, release):
        pos = f'{root}.player.pos'
        x, z = frame.evaluate(f'[{pos}.x, {pos}.z]')
        press()
        try:
            frame.wait_for_function(f'Math.hypot({pos}.x - ({x}), {pos}.z - ({z})) > 0.1')
        finally:
            release()

    def changed(field, press, release=None, *, decreasing=False):
        old = frame.evaluate(field)
        press()
        try:
            condition = f'{field} < {old}' if decreasing else f'Math.abs({field} - ({old})) > 0.0001'
            frame.wait_for_function(condition)
        finally:
            if release:
                release()

    revision = 0

    def remote(*keys):
        nonlocal revision
        revision += 1
        player = {'id': 1, 'connected': True, 'transport': 'wifi', 'controllerId': 'input-test',
                  'session': 'test', 'cancelSeq': 0, 'buttons': dict.fromkeys(keys, True)}
        page.evaluate("""state => document.querySelector('iframe').contentWindow
            .postMessage({type:'puretv:controller-state', state}, '*')""",
                      {'revision': revision, 'players': [player]})

    key = page.keyboard
    ammo = f'{root}.weapon.ammo'
    yaw = f'{root}.player.yaw'
    try:
        if game == 'saltline':
            button.click()
        else:
            # The browser activates the focused button. A controller adapter intercepting
            # Enter and calling .click() instead produces an untrusted click.
            button.evaluate("b => b.addEventListener('click', e => b.dataset.testTrusted = e.isTrusted, {once:true})")
            button.focus()
            key.press('Enter')
            assert frame.locator('.screen.menu [data-act=play]').get_attribute('data-test-trusted') == 'true'
        state('playing')
        move(lambda: key.down('w'), lambda: key.up('w'))
        if game == 'saltline':
            changed(yaw, lambda: key.down('ArrowRight'), lambda: key.up('ArrowRight'))
            changed(ammo, lambda: key.down('Enter'), lambda: key.up('Enter'), decreasing=True)
        elif not frame.evaluate('document.pointerLockElement?.id === "view"'):
            # The upstream HUD asks the player to click the view when capture is pending.
            frame.locator('#view').click()
            frame.wait_for_function('document.pointerLockElement?.id === "view"')
        changed(yaw, lambda: page.mouse.move(500, 240, steps=8))
        changed(ammo, page.mouse.down, page.mouse.up, decreasing=True)
        print(f'{game} passed native keyboard movement, look and fire', flush=True)

        # Connecting an idle controller must leave the native keyboard path usable.
        remote()
        frames(frame, 3)
        move(lambda: key.down('d'), lambda: key.up('d'))
        key.press('p')
        state('paused')
        remote('START')
        state('playing')
        remote()
        frames(frame)
        move(lambda: remote('UP'), remote)
        changed(ammo, lambda: remote('A'), remote, decreasing=True)
        frames(frame)
        remote('START')
        state('paused')
        if errors:
            raise AssertionError(errors)
        print(f'{game} passed mixed input, controller movement, fire and pause/resume', flush=True)
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--browser', help='Chromium executable (default: Playwright Chromium)')
    parser.add_argument('--software-gl', action='store_true', help='Limit WebGL draws for input-only QA')
    parser.add_argument('--game', choices=GAMES, help='Check one game')
    args = parser.parse_args()
    flags = ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-accelerated-2d-canvas'] if args.software_gl else []
    with web_server() as origin, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.browser, args=flags)
        try:
            for game in [args.game] if args.game else GAMES:
                check(game, browser, origin, args.software_gl)
        finally:
            browser.close()


if __name__ == '__main__':
    main()
