"""Capture and verify the in-game lineup, including standard controller and keyboard navigation."""

import argparse
import json
import runpy
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from urllib.parse import urljoin

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat

HERE = Path(__file__).resolve().parent
qa = runpy.run_path(str(HERE / "browser-check.py"))
WEB = qa["WEB"]
frames = qa["frames"]
action = qa["action"]
screen = qa["screen"]


def press_pad(page, button):
    page.evaluate(
        "i=>Object.assign(qaPads[0].buttons[i],{pressed:true,value:1})", button
    )
    frames(page)
    page.evaluate(
        "i=>Object.assign(qaPads[0].buttons[i],{pressed:false,value:0})", button
    )
    frames(page)


def read_card(page, player):
    name = page.locator(".roster-name").inner_text()
    full = page.locator(".roster-full").inner_text()
    assert player["name"] in name and player["fullName"] in full, (player, name, full)
    number = page.locator(".roster-number").inner_text()
    bio = page.locator(".roster-bio").inner_text()
    assert number.strip() == str(player["number"]), (player, number)
    assert (
        player["position"] in bio and f"{round(player['height'] * 100)} 厘米" in bio
    ), (player, bio)


def source_hashes():
    game = WEB / "opus-2k"
    scripts = [
        p
        for p in game.glob("*.js")
        if p.name not in ("controller.js", "room.js", "sound.js")
    ]
    scripts.extend((game / "faces").glob("*.js"))
    images = [
        p
        for p in game.rglob("*")
        if p.suffix in (".webp", ".jpg", ".png") and p.name != "thumb.png"
    ]
    sources = sorted(
        str(p.relative_to(game)) for p in [*scripts, *images, game / "arena.css"]
    )
    return {name: sha256((game / name).read_bytes()).hexdigest() for name in sources}


def watch_studio_geometry(page):
    # The studio poses a single rig in front of the lens. Read the positions submitted
    # to Three.js, including instanced limbs, hair and shoes, in world-space metres.
    page.evaluate("""async () => {
      const T = await import('./vendor/three.module.min.js');
      const original = T.Scene.prototype.onBeforeRender;
      T.Scene.prototype.onBeforeRender = function(renderer, scene, camera, ...rest) {
        original.call(this, renderer, scene, camera, ...rest);
        window.qaStudioBounds = () => {
          const bounds = new T.Box3(), matrix = new T.Matrix4(), vertex = new T.Vector3();
          function include(mesh, world) {
            if (Math.abs(world.elements[12] - camera.position.x) > 1.1) return;
            const points = mesh.geometry.attributes.position;
            for (let i = 0; i < points.count; i++) {
              if (mesh.isSkinnedMesh) mesh.getVertexPosition(i, vertex);
              else vertex.fromBufferAttribute(points, i);
              bounds.expandByPoint(vertex.applyMatrix4(world));
            }
          }
          scene.traverseVisible(mesh => {
            if (!mesh.isMesh || mesh.material.transparent) return;
            if (mesh.isInstancedMesh) {
              for (let i = 0; i < mesh.count; i++) {
                mesh.getMatrixAt(i, matrix);
                include(mesh, matrix.premultiply(mesh.matrixWorld));
              }
            } else include(mesh, mesh.matrixWorld);
          });
          const size = bounds.getSize(vertex);
          return {height: size.y, width: size.x, depth: size.z};
        };
      };
    }""")


def portrait_difference(first, second):
    region = (705, 50, 1100, 600)
    delta = ImageChops.difference(
        first.convert("RGB").crop(region), second.convert("RGB").crop(region)
    )
    return sum(ImageStat.Stat(delta).mean) / 3


def capture(output):
    record = {"sources": source_hashes()}
    with qa["browser_page"](WEB) as (page, network):
        screen(page, "home")
        watch_studio_geometry(page)
        players = page.evaluate("async()=> (await import('./roster.js')).roster")
        assert len(players) == 10
        record["layouts"] = []
        for width, height in ((960, 540), (1280, 720)):
            page.set_viewport_size({"width": width, "height": height})
            frames(page)
            for state in ("home", "settings", "roster"):
                if state != "home":
                    action(page, state)
                    screen(page, state)
                info = qa["measure"](page)
                del info["text"]
                assert info["overflow"] == [0, 0] and all(
                    b["fullyInside"] for b in info["buttons"]
                ), info
                record["layouts"].append({"screen": state, **info})
                if state != "home":
                    page.keyboard.press("Escape")
                    screen(page, "home")

        page.locator('[data-action="roster"]').focus()
        page.keyboard.press("Enter")
        screen(page, "roster")
        frames(page, 2)
        # This is captured before connecting a mock Gamepad, with the standard page composition.
        first = page.screenshot()
        with Image.open(BytesIO(first)) as initial:
            initial.convert("RGB").save(output / "roster.jpg", quality=93)
        read_card(page, players[0])
        page.keyboard.press("ArrowLeft")
        frames(page, 2)
        read_card(page, players[-1])
        page.keyboard.press("ArrowRight")
        frames(page, 2)
        read_card(page, players[0])
        with (
            Image.open(BytesIO(first)) as initial,
            Image.open(BytesIO(page.screenshot())) as cycled,
        ):
            error = portrait_difference(initial, cycled)
        assert error < 2, ("Initial portrait and cycled portrait differ", error)
        record["initialMenuPortraitMeanPixelDifference"] = round(error, 3)
        page.evaluate("qaPads[0].connected=true")
        frames(page)
        record["players"] = []
        for index, player in enumerate(players):
            read_card(page, player)
            size = {
                axis: round(length, 3)
                for axis, length in page.evaluate("qaStudioBounds()").items()
            }
            assert abs(size["height"] - player["height"]) < 0.08, (player["key"], size)
            # Each portrait links its own photographer, original and reuse terms.
            action(page, "credits")
            screen(page, "credits")
            assert player["fullName"] in page.locator(".credit-notes h3").inner_text()
            assert page.locator(".credit-by").inner_text().removeprefix("摄影").strip()
            for link in (".credit-title", ".credit-license"):
                assert page.locator(link).get_attribute("href").startswith("https://")
            page.keyboard.press("Escape")
            screen(page, "roster")
            read_card(page, player)
            assert page.evaluate("document.activeElement.dataset.action") == "credits"
            # Capture the court canvas as it is drawn by the playable page.
            assert "半身" in page.locator('[data-action="roster-view"]').inner_text()
            image = page.screenshot()
            (output / (player["key"] + ".png")).write_bytes(image)
            for pose, label in (("body", "全身"), ("back", "背面")):
                action(page, "roster-view")
                frames(page, 2)
                read_card(page, player)
                assert label in page.locator('[data-action="roster-view"]').inner_text()
                if pose == "back" or index in (0, 4, 5, 8, 9):
                    page.screenshot(
                        path=output / f"{player['key']}-{pose}.jpg", quality=90
                    )
            action(page, "roster-view")
            frames(page, 2)
            record["players"].append(
                {
                    key: player[key]
                    for key in ("key", "fullName", "number", "position", "height")
                }
            )
            record["players"][-1]["modelMetresIncludingHairAndShoes"] = size
            # Right on a standard D-pad traverses all players and wraps back to the first.
            press_pad(page, 15)
        read_card(page, players[0])
        page.keyboard.press("Escape")
        screen(page, "home")
        assert page.evaluate("document.activeElement.dataset.action") == "roster"
        record["focusAfterExit"] = "roster"
        record["creditsReturnChecks"] = len(players)
        # Opening a player from a paused game must preserve the existing possession and clock.
        action(page, "play")
        screen(page, "playing")
        page.wait_for_function("fullCourt.snapshot()?.phase==='live'", timeout=60000)
        press_pad(page, 9)
        screen(page, "paused")
        paused = qa["snap"](page)
        assert [(p["name"], p["number"]) for p in paused["players"]] == [
            (p["name"], p["number"]) for p in players
        ]
        action(page, "roster")
        screen(page, "roster")
        read_card(page, players[paused["controlled"][0]])
        action(page, "roster-view")
        press_pad(page, 15)
        assert "全身" in page.locator('[data-action="roster-view"]').inner_text()
        press_pad(page, 1)
        screen(page, "paused")
        assert qa["snap"](page) == paused
        assert page.evaluate("document.activeElement.dataset.action") == "roster"
        press_pad(page, 9)
        screen(page, "playing")
        page.wait_for_function(
            "clock=>fullCourt.snapshot().clock<clock", arg=paused["clock"]
        )
        record["pausedGallery"] = {
            "returnedTo": "paused",
            "clockPreserved": True,
            "resumeAdvancedClock": True,
        }
        record["directLinks"] = {}
        for entry, key in (("tv.html", "harden"), ("android-entry.html", "curry")):
            target = entry + "?player=" + key
            page.goto(urljoin(page.url, target), wait_until="domcontentloaded")
            screen(page, "roster")
            frames(page, 3)
            assert qa["snap"](page) is None
            read_card(page, next(player for player in players if player["key"] == key))
            # Verify the first direct studio render against the same selected player reached through the menu.
            with (
                Image.open(output / (key + ".png")) as from_menu,
                Image.open(BytesIO(page.screenshot())) as direct,
            ):
                error = portrait_difference(from_menu, direct)
            assert error < 2.0, (target, error)
            page.keyboard.press("Escape")
            screen(page, "home")
            assert page.evaluate("document.activeElement.dataset.action") == "roster"
            record["directLinks"][target] = {
                "backTo": "home",
                "meanPixelDifference": round(error, 3),
            }
        assert record["sources"] == source_hashes(), (
            "Game resources changed during the capture"
        )
        record["browser"] = network["browser"]
        record["requests"] = len(network["loaded"])
        record["externalRequests"] = network["external"]
        record["errors"] = network["failures"] + network["consoleErrors"]
        assert not record["externalRequests"] and not record["errors"], record
        (output / "lineup-report.json").write_text(
            json.dumps(record, indent=2, ensure_ascii=False) + "\n"
        )
    return players


def contact_sheet(players, output, crop):
    font_dir = Path("/usr/share/fonts/opentype/noto")
    heading = ImageFont.truetype(str(font_dir / "NotoSansCJK-Bold.ttc"), 29, index=2)
    caption = ImageFont.truetype(str(font_dir / "NotoSansCJK-Regular.ttc"), 20, index=2)
    width = 410
    photo_height = round(width * (crop[3] - crop[1]) / (crop[2] - crop[0]))
    gap = 6
    card_height = photo_height + 83
    sheet = Image.new("RGB", (5 * width + 4 * gap, 2 * card_height + gap), "#0b131c")
    draw = ImageDraw.Draw(sheet)
    for index, player in enumerate(players):
        x = (index % 5) * (width + gap)
        y = (index // 5) * (card_height + gap)
        with Image.open(output / (player["key"] + ".png")) as image:
            photo = (
                image.crop(crop)
                .convert("RGB")
                .resize((width, photo_height), Image.Resampling.LANCZOS)
            )
        sheet.paste(photo, (x, y))
        bar = "#45ccda" if index < 5 else "#ff884d"
        draw.rectangle(
            (x, y + photo_height, x + width - 1, y + photo_height + 2), fill=bar
        )
        draw.text(
            (x + 12, y + photo_height + 12),
            player["fullName"],
            font=heading,
            fill="#f1ede2",
            anchor="lt",
        )
        detail = f"{player['number']} 号   ·   {player['position']}   ·   {round(player['height'] * 100)} 厘米"
        draw.text(
            (x + 12, y + photo_height + 52),
            detail,
            font=caption,
            fill="#bfccd3",
            anchor="lt",
        )
    sheet.save(output / "lineup.jpg", quality=92, subsampling=0, optimize=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--crop", type=int, nargs=4, default=(660, 9, 1158, 652))
    options = parser.parse_args()
    options.output.mkdir(parents=True, exist_ok=True)
    contact_sheet(capture(options.output), options.output, options.crop)
