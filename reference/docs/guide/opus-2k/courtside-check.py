"""Take actual gameplay frames on a fixed 30 Hz clock, using ordinary keyboard input."""

import argparse
import json
import math
import runpy
from datetime import UTC, datetime
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

qa = runpy.run_path(str(Path(__file__).resolve().with_name("browser-check.py")))
p = argparse.ArgumentParser()
p.add_argument(
    "--web",
    type=Path,
    default=qa["WEB"],
    help="game-library/web from the revision under test",
)
p.add_argument("--output", type=Path, required=True)
p.add_argument("--forward", default="w")
p.add_argument("--width", type=int, default=960)
p.add_argument(
    "--motion",
    action="store_true",
    help="Record a real rendered frame every four 30 Hz ticks",
)
p.add_argument("--baseline", type=Path, help="1.1 capture with --forward d")
a = p.parse_args()
a.output.mkdir(parents=True, exist_ok=True)
with qa["browser_page"](a.web, width=a.width, height=a.width * 9 // 16) as (
    page,
    network,
):
    page.clock.set_fixed_time(datetime(2026, 1, 1, tzinfo=UTC))
    page.add_init_script(
        """let f=new Map(),id=0,now=performance.now();window.requestAnimationFrame=cb=>{f.set(++id,cb);return id};window.cancelAnimationFrame=i=>f.delete(i);window.qaTick=n=>{for(let i=0;i<n;i++){const next=[...f.values()];f.clear();now+=1000/30;for(const cb of next)cb(now)}}"""
    )
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function(
        "typeof fullCourt!=='undefined'&&document.body.dataset.screen==='home'",
        polling=100,
        timeout=120000,
    )
    page.evaluate("""async () => {
      const T=await import('./vendor/three.module.min.js');
      const original=T.Scene.prototype.onBeforeRender;
      T.Scene.prototype.onBeforeRender=function(renderer,scene,camera,...rest) {
        original.call(this,renderer,scene,camera,...rest);
        if (renderer.getRenderTarget() || !camera.isPerspectiveCamera) return;
        window.qaRenderedBall=()=>{
          const ball=scene.children.find(mesh=>mesh.geometry?.parameters?.radius===.132);
          if (!ball) throw Error('Cannot locate the match ball');
          return new T.Vector3().setFromMatrixPosition(ball.matrixWorld).toArray();
        };
        window.qaProject=(x,y,z)=>{
          const point = new T.Vector3(x,y,z).project(camera);
          return [Math.round((point.x+1)*innerWidth/2),Math.round((1-point.y)*innerHeight/2)];
        };
      };
    }""")
    motion = []
    recording = False

    def step(n):
        if not a.motion or not recording:
            page.evaluate("n=>qaTick(n)", n)
            return
        while n:
            delta = min(n, 4)
            page.evaluate("n=>qaTick(n)", delta)
            n -= delta
            with Image.open(
                BytesIO(page.screenshot(type="jpeg", quality=88, timeout=90000))
            ) as frame:
                motion.append(
                    (
                        frame.convert("RGB").resize(
                            (720, 405), Image.Resampling.LANCZOS
                        ),
                        round(delta * 1000 / 30),
                    )
                )

    def snap():
        return qa["snap"](page)

    def click(name):
        page.locator(f'button[data-action="{name}"]:visible').first.evaluate(
            "el=>el.click()"
        )

    records = {}

    def capture(name):
        state = snap()
        controlled = state["players"][state["controlled"][0]]
        records[name] = {
            "phase": state["phase"],
            "possession": state["possession"],
            "clock": round(state["clock"], 3),
            "selected": {
                k: controlled.get(k)
                for k in ("name", "action", "x", "y", "z", "vx", "vz")
            },
            "ball": {k: state["ball"].get(k) for k in ("mode", "owner", "x", "y", "z")},
        }
        record = records[name]
        rendered = page.evaluate("qaRenderedBall()")
        record["ball"]["rendered"] = [round(c, 3) for c in rendered]
        if state["ball"]["owner"] >= 0:
            holder = state["players"][state["ball"]["owner"]]
            relative = math.hypot(rendered[0] - holder["x"], rendered[2] - holder["z"])
            record["ball"]["metresFromHolderXZ"] = round(relative, 3)
            assert relative < 1.1, (name, holder["name"], rendered, relative)
        record["projection"] = page.evaluate(
            """([p,teamDirection])=>{
          const feet=qaProject(p.x,p.y,p.z),top=qaProject(p.x,p.y+1.88,p.z),basket=qaProject(teamDirection*12.425,3.05,0);
          return {feet,headHeightReference:top,basket,heightFraction:Math.abs(feet[1]-top[1])/innerHeight};
        }""",
            [controlled, state["attack"][controlled["team"]]],
        )
        page.screenshot(path=a.output / (name + ".jpg"), quality=91, timeout=90000)
        print(name, records[name], flush=True)

    click("play")
    step(42)
    assert snap()["phase"] == "live"
    capture("start")
    recording = True
    page.keyboard.down(a.forward)
    step(18)
    capture("dribble")
    page.keyboard.down("Shift")
    step(18)
    capture("sprint")
    step(48)
    capture("frontcourt")
    page.keyboard.up("Shift")
    page.keyboard.up(a.forward)
    page.keyboard.down("k")
    step(14)
    capture("gather")
    page.keyboard.up("k")
    step(1)
    capture("release-origin")
    step(4)
    capture("release")
    step(9)
    capture("follow-through")
    assert snap()["stats"][0]["fga"] >= 1
    step(8)
    capture("landing")
    assert snap()["players"][0]["y"] < 0.05
    recording = False
    for _ in range(28):
        step(10)
        if snap()["possession"] == 1 and snap()["phase"] == "live":
            break
    assert snap()["possession"] == 1
    page.keyboard.down("u")
    step(3)
    capture("defense")
    page.keyboard.up("u")
    step(3)
    page.keyboard.press("Escape")
    step(2)
    assert page.locator("body").get_attribute("data-screen") == "paused"
    assert not (
        network["failures"] or network["consoleErrors"] or network["external"]
    ), network
    (a.output / "capture.json").write_text(
        json.dumps(
            {
                "browser": network["browser"],
                "viewport": [a.width, a.width * 9 // 16],
                "forwardKey": a.forward,
                "frames": records,
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n"
    )

if motion:
    motion[0][0].save(
        a.output / "motion.webp",
        save_all=True,
        append_images=[im for im, _ in motion[1:]],
        duration=[ms for _, ms in motion],
        loop=0,
        method=4,
        quality=78,
    )
if a.baseline:
    width = 840
    height = round(width * 9 / 16)
    cap = 52
    sheet = Image.new("RGB", (2 * width + 4, 2 * (height + cap) + 4), "#101922")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype(
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", 25, index=2
    )
    for row, (key, action) in enumerate(
        [("dribble", "库里持球推进"), ("release", "库里起跳出手")]
    ):
        for col, (root, label) in enumerate(
            [(a.baseline, "1.1 · 全场转播"), (a.output, "1.2 · 球员跟拍")]
        ):
            left = col * (width + 4)
            top = row * (height + cap + 4)
            draw.text(
                (left + 18, top + 11),
                label + "　" + action,
                font=font,
                fill="#efece2",
                anchor="lt",
            )
            with Image.open(root / (key + ".jpg")) as photo:
                sheet.paste(
                    photo.resize((width, height), Image.Resampling.LANCZOS),
                    (left, top + cap),
                )
    sheet.save(a.output / "comparison.jpg", quality=89, optimize=True)
