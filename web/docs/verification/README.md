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

## 公开部署核验

主页：https://ecojust.github.io/PlayLink/web/ 。功能 PR #249，源提交 `e123864`；Pages 提交 `e5c7acc`，工作流 [47787105474](https://github.com/ecojust/PlayLink/actions/runs/47787105474) 成功。

`online-assets.json` 记录 5 个静态文件与生产构建的 SHA256 比对；`live-smoke.json` 记录线上 61 款卡片、实际霓虹飞车 canvas、键盘启动输入、同源 Shift+Esc 返回和旧首页 61 个链接检查。无页面 JavaScript 异常。此项仍不等同于实体手柄或全部游戏玩法验收。

Web CI [47786867690](https://github.com/ecojust/PlayLink/actions/runs/47786867690) 与游戏目录 CI [47786867339](https://github.com/ecojust/PlayLink/actions/runs/47786867339) 通过；首次 Web CI [47786679957](https://github.com/ecojust/PlayLink/actions/runs/47786679957) 的失败来自测试使用失效的跨进程 Frame 对象，改为重新导航 iframe 后通过。

后续全页面 iframe、子页面 Home 消息与输入恢复见 [交接验证](frame-handoff.md)，含最终 32 项自动化检查、19 项浏览器流程及公开入口核验。
