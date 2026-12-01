"""Exercise pause-menu checkpoints on the public or installed page in a fresh browser."""
import argparse

from playwright.sync_api import expect, sync_playwright


SLOT = "playlink.emberwake.checkpoint.v1"
DIALOG = "#emberwake-checkpoint-dialog"
OBSERVE = """async () => {
  const map = JSON.parse(document.querySelector('script[type=importmap]').textContent);
  const lib = new URL(map.imports.three, document.baseURI);
  const {Game} = await import(new URL('../src/game/game.js', lib).href);
  const original = Game.prototype.uiState;
  Game.prototype.uiState = function (...args) {
    window.testGame = this;
    return original.apply(this, args);
  };
  window.testPosition = () => [testGame.sim.world.player.x, testGame.sim.world.player.z];
}"""


def wait(page, condition, value=None):
    page.wait_for_function(condition, arg=value, timeout=180000)


def slot_digest(page):
    return page.evaluate("""async name => {
      if (!(await indexedDB.databases()).some(db => db.name===name)) return null;
      const database = await new Promise((resolve, reject) => {
        const r = indexedDB.open(name);
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
      try {
        const slot = await new Promise((resolve, reject) => {
          const r = database.transaction('slots').objectStore('slots').get('latest');
          r.onsuccess = () => resolve(r.result);
          r.onerror = () => reject(r.error);
        });
        if (!slot) return null;
        const raw = JSON.stringify(slot, (key, value) =>
          value instanceof Map || value instanceof Set || ArrayBuffer.isView(value) ? [...value] : value);
        const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
        return Array.from(new Uint8Array(hash)).join(',');
      } finally { database.close(); }
    }""", SLOT)


def move(page, key):
    start = page.evaluate("testPosition()")
    page.keyboard.down(key)
    try:
        wait(page, "p => Math.hypot(testPosition()[0]-p[0], testPosition()[1]-p[1]) > .25", start)
    finally:
        page.keyboard.up(key)


def starve(page):
    # Put the player one upstream starvation tick away from death.
    page.evaluate("Object.assign(testGame.sim.world.player, {hp:0.01, hunger:0, starveTick:10})")


def extinguish(page):
    page.evaluate("testGame.sim.world.fire.fuel = 0.000001")


def spend_torch(page):
    page.keyboard.press("t")
    wait(page, "() => testGame.sim.world.player.torchLit")


def open_save(page):
    page.keyboard.press("Escape")
    pause = page.locator("#ui[data-screen=pause] .ew-pause")
    save = pause.get_by_role("button", name="存档", exact=True)
    expect(save).to_be_in_viewport()
    save.click()
    expect(page.locator(DIALOG).get_by_text("是否存档", exact=True)).to_be_visible()


def resume(page):
    pause = page.locator("#ui[data-screen=pause] .ew-pause")
    expect(pause).to_be_visible()
    pause.locator(".ew-btn--primary").click()
    wait(page, "() => !testGame.paused")


def verify_pad_menu(page):
    # Only the standard controller input is simulated. The page supplies its own adapter.
    page.evaluate("""() => {
      const pad = {connected:true, index:0, id:'test pad', mapping:'standard',
        axes:[0,0,0,0], buttons:Array.from({length:17}, () => ({pressed:false}))};
      Object.defineProperty(navigator, 'getGamepads', {value:() => [pad]});
      const frame = () => new Promise(requestAnimationFrame);
      window.testPadTap = async i => {
        await frame();
        pad.buttons[i].pressed=true;
        await frame();
        pad.buttons[i].pressed=false;
        await frame();
      };
    }""")
    page.evaluate("testPadTap(9)")  # START
    pause = page.locator("#ui[data-screen=pause] .ew-pause")
    save = pause.get_by_role("button", name="存档", exact=True)
    expect(save).to_be_in_viewport()
    page.evaluate("testPadTap(12)")  # D-pad up, from Continue to Save
    expect(save).to_be_focused()
    page.evaluate("testPadTap(0)")  # A
    expect(page.locator(DIALOG).get_by_text("是否存档", exact=True)).to_be_visible()
    page.evaluate("testPadTap(1)")  # B
    expect(page.locator(DIALOG)).to_be_hidden()
    expect(pause).to_be_visible()


def exercise(page, url):
    page.set_default_timeout(180000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url, wait_until="domcontentloaded")
    expect(page.locator("#ui")).to_have_attribute("data-screen", "title", timeout=180000)
    assert page.url == url, f"Unexpected redirect to {page.url}"
    assert not page.evaluate("Boolean(window.emberwake)")
    page.evaluate(OBSERVE)
    page.keyboard.press("s")
    expect(page.locator(DIALOG)).to_be_hidden()
    page.locator(".ew-title__menu .ew-btn--primary").click()
    page.locator(".ew-title__heroes .ew-btn--primary").click()
    wait(page, "() => !!window.testGame")
    # Select the original Low preset for this software-rendered simulation.
    page.keyboard.press("Escape")
    page.locator(".ew-pause__settings [role=radio]").first.click()
    resume(page)

    dialog = page.locator(DIALOG)
    move(page, "s")
    expect(dialog).to_be_hidden()
    before = page.evaluate("testPosition()")
    open_save(page)
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    assert before == page.evaluate("testPosition()")
    assert slot_digest(page) is None
    resume(page)

    # The upstream death counter, respawn and game-over menu still work with no slot.
    starve(page)
    wait(page, "() => !testGame.sim.world.player.alive && testGame.sim.stats.deaths === 1")
    page.evaluate("testGame.sim.world.player.respawnIn = .001")
    wait(page, "() => testGame.sim.world.player.alive && testGame.sim.stats.deaths === 1")
    extinguish(page)
    page.locator(".ew-screen--gameover .ew-btn--primary").click()
    wait(page, "() => testGame.sim.stats.deaths === 0 && !testGame.over")
    print("Original respawn and game-over restart passed without a checkpoint.", flush=True)

    move(page, "ArrowDown")
    open_save(page)
    expected = page.evaluate("""() => {
      const sim=testGame.sim;
      const node=sim.world.nodes.values().next().value;
      return {pos:testPosition(), torches:sim.inv.count('torch'), hero:sim.progress.hero,
        node:[node.id,node.x,node.z], hp:sim.world.player.hp, deaths:sim.stats.deaths};
    }""")
    page.keyboard.press("Enter")
    expect(dialog).to_be_hidden()
    expect(page.locator(".ew-pause").get_by_text("已存档", exact=True)).to_be_visible(timeout=30000)
    resume(page)
    slot = slot_digest(page)
    assert slot
    move(page, "ArrowRight")
    spend_torch(page)
    open_save(page)
    dialog.get_by_role("button", name="否", exact=True).click()
    assert slot == slot_digest(page)
    resume(page)

    restored = """e => {
      const g=testGame, sim=g.sim, p=sim.world.player;
      const n=sim.world.nodes.values().next().value;
      return document.querySelector('#ui').dataset.screen==='none' && !g.over &&
        p.alive && !p.torchLit && p.hp===e.hp && sim.stats.deaths===e.deaths &&
        Math.hypot(p.x-e.pos[0],p.z-e.pos[1])<.02 && sim.inv.count('torch')===e.torches &&
        sim.progress.hero===e.hero && n.id===e.node[0] && n.x===e.node[1] && n.z===e.node[2];
    }"""
    starve(page)
    wait(page, restored, expected)
    print("Hero death restored position, inventory, health, map and run counters.", flush=True)
    spend_torch(page)
    extinguish(page)
    wait(page, restored, expected)
    move(page, "ArrowLeft")
    assert slot == slot_digest(page)
    print("Fire loss restored the same slot a second time. Player input resumed.", flush=True)
    page.reload(wait_until="domcontentloaded")
    expect(page.locator("#ui")).to_have_attribute("data-screen", "title", timeout=180000)
    page.evaluate(OBSERVE)
    page.locator("#emberwake-resume-checkpoint").click()
    wait(page, "() => !!window.testGame")
    wait(page, restored, expected)
    print("Reloaded the stored checkpoint from the title screen.", flush=True)
    verify_pad_menu(page)
    assert not errors, errors
    print("Standard controller reached the save button and canceled back to pause.", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="Direct Emberwake tv.html or android-entry.html URL")
    parser.add_argument("--chromium", default="/usr/bin/chromium")
    options = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=options.chromium,
            args=["--use-angle=gl-egl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width": 800, "height": 450}, device_scale_factor=.4, locale="zh-CN")
        exercise(page, options.url)
        browser.close()
