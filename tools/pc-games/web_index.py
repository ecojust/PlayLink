"""Write the browser game library at the root of the static site."""
from html import escape
import json
from pathlib import Path
import sys

from web_projects import WEB


def write_index(output):
    catalog = json.loads((WEB / "catalog.json").read_text(encoding="utf-8"))["games"]
    links = []
    adapter = ""
    for game in catalog:
        slug, title, english = (escape(game[key]) for key in ("id", "zh", "en"))
        second_title = f'<span lang="en">{english}</span>' if title != english else ""
        links.append(
            f'<a lang="zh-CN" href="games/{slug}/tv.html"><img loading="lazy" '
            f'src="games/{slug}/thumb.png" alt=""><strong>{title}</strong>'
            f'{second_title}</a>'
        )
        if slug == "emberwake":
            adapter = (f'<p class="originals"><a href="games/{slug}/adapter.user.js">用脚本管理器安装《{title}》手柄支持 '
                       f'<small lang="en">· Install with a userscript manager for {english} gamepad support</small></a></p>\n')
    output.mkdir(parents=True, exist_ok=True)
    (output / "index.html").write_text("""<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>pureTV 游戏 · Games</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:78rem;padding:2rem clamp(1rem,4vw,4rem);
background:#101820;color:#edf4f5;font:1rem/1.5 system-ui,sans-serif}h1{margin:0 0 1.25rem}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,13rem),1fr));gap:1rem}
a{display:flex;flex-direction:column;text-decoration:none;color:inherit;border:1px solid #384752;
border-radius:.6rem;overflow:hidden;background:#202e38;padding-bottom:.65rem}
a:hover,a:focus-visible{outline:3px solid #7ddcc5}img{width:100%;aspect-ratio:16/9;object-fit:cover}
strong,span{padding:0 .8rem}strong{margin-top:.5rem}span{color:#c3d0d5;font-size:.85rem}
.originals{display:flex;align-items:baseline;flex-wrap:wrap;gap:.3rem 1.25rem;margin-bottom:1.25rem}
.originals h2{font-size:1rem;margin:0}.originals a{display:inline;color:#7ddcc5;background:transparent;border:0;padding:0;text-decoration:underline}
</style><h1>pureTV 游戏 <small lang="en">Games</small></h1>
<nav class="originals" aria-labelledby="originals-title">
<h2 id="originals-title">原作官网 <small lang="en">Original games</small></h2>
<a href="https://claude.ai/artifact/R2HPqmhaqwHrZHXGkCkXLA">Claude 原作（需登录）<small lang="en"> · Sign-in required</small></a>
<a lang="en" href="https://opus-2k.genex.technology/">Opus 5.5 NBA 2K</a>
<a lang="en" href="https://soccar-one.vercel.app/">Soccar</a>
</nav>
""" + adapter + "<main>" + "\n".join(links) + "</main></html>\n", encoding="utf-8")
    (output / ".nojekyll").touch()


if __name__ == "__main__":
    write_index(Path(sys.argv[1]))
