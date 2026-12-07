# Web 主页验证 · 2026-12-07

- `npm test`：12 项输入采样及构建检查通过。
- `python3 tools/pc-games/test_web_index.py`：原游戏链接和新增主页入口检查通过。
- `browser.json`：最终 10 项 Chromium 回归，使用模拟 Gamepad API 与占位游戏 iframe。执行脚本为 `web/tests/browser.py`。
- `browser-initial.json`：首次浏览器检查原始记录。iframe 获得焦点后 Home 被吞；修复父窗口 blur 时误清空采样状态后重跑通过。
- `targeted-review.json`：工具条键盘返回、同源游戏 Shift+Esc 返回、模拟缓存页面恢复的补充检查。
- 实际联网检查：从本地新主页打开公开《霓虹飞车》入口，页面出现两个 canvas，返回主页成功，页面没有 JavaScript 异常。未宣称完成游戏玩法或全部 61 款游戏验收。
- 已目视检查 1280×720、960×540、390×844 页面；1280×720 和 960×540 的 scrollHeight 等于窗口高度，完整显示导航，手机页面可纵向滚动。
- `physicalTvTested:false`、`physicalPhoneTested:false`、`physicalGamepadTested:false`。模拟输入结果不能替代真机手柄验收。

源码回归可按 `web/README.md` 重建。截图位于本次临时环境 `/workspace/scratch/playlink-web/`，不作为跨环境唯一证据。
