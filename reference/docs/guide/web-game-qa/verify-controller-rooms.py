"""Exercise the Android HTML entries through a simulated pureTV host in Chromium."""

import argparse

from playwright.sync_api import sync_playwright


GAMES = {
    'stadium-football': ("mode === 'play'", 'active.y < 250'),
    'desert-bike-rally': ("mode === 'race'", 'player.distance > 10'),
    'sandline': ("!document.querySelector('#game-ui').classList.contains('is-menu')", None),
    'wildbrush': ("Boolean(document.querySelector('.wb-title.out'))", None),
}
MOCK_HOST = """
window.phone = {id: 1, transport: 'phone', connected: false, x: 0, y: 0, start: false};
window.PureGameHost = {
    snapshot: () => JSON.stringify({players: [window.phone]}),
    getInfo: () => JSON.stringify({
        url: 'http://192.168.0.2:8000/room',
        qr: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII=',
        wifiController: {port: 63486},
    }),
};
"""


def verify(browser, base, slug):
    page = browser.new_page(viewport={'width': 720, 'height': 480}, device_scale_factor=.6)
    page.set_default_timeout(90000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.add_init_script(MOCK_HOST)
    url = f'{base.rstrip("/")}/{slug}/android-entry.html'
    page.goto(url + ('?quality=low&post=0' if slug == 'wildbrush' else ''))
    if slug == 'wildbrush':
        page.wait_for_function('window.__wb?.ready && document.querySelector(".wb-title.ready")', polling=600)
    panel = page.locator('#puretv-controller-panel')
    qr = panel.locator('.ptv-phone img')
    qr.wait_for()
    assert '63486' in panel.locator('.ptv-host-info').inner_text(), slug

    page.evaluate('phone.connected = true')
    qr.wait_for(state='hidden')
    page.evaluate('phone.start = true')
    started, moved = GAMES[slug]
    page.wait_for_function(started, polling=400)
    page.wait_for_function("document.body.dataset.puretvPlaying === 'true'", polling=400)
    page.evaluate('phone.start = false; phone.y = -1')
    if slug == 'wildbrush':
        before = page.evaluate('__wb.ctx.player.state.position.z')
        moved = f'__wb.ctx.player.state.position.z < ({before}) - .2'
    if moved:
        page.wait_for_function(moved, polling=400)

    page.evaluate('phone.connected = false')
    page.wait_for_function("document.body.dataset.puretvPlaying === 'false'", polling=400)
    qr.wait_for()
    assert not errors, (slug, errors)
    page.close()
    print(f'{slug}: QR panel, custom port, phone input, disconnect pause and QR restoration')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', default='http://localhost:8765/web/')
    parser.add_argument('--chromium', help='Executable path for system Chromium')
    parser.add_argument('--game', action='append', choices=GAMES)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=args.chromium, args=['--enable-unsafe-swiftshader'],
        )
        for slug in args.game or GAMES:
            verify(browser, args.base, slug)


if __name__ == '__main__':
    main()
