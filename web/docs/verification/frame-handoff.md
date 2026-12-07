# 全页面 iframe 与输入交接验证 · 2026-12-07

游戏 iframe 覆盖整个网页视口；父页面暂停导航输入，子页面通过 ready/init 握手接管 Home、Select + Start 与 Shift + Esc。父页面校验退出消息的来源窗口、origin 和提供的 session，移除 iframe，恢复原卡片焦点。恢复时仍按住的确认键和方向不会误触。

- Node：27 项检查通过，覆盖原有输入／构建、新桥接协议和同源预览代理。
- 浏览器：17 项 Chromium 回归通过，原始报告 `frame-browser.json`；脚本 `web/tests/browser.py`。其中父页面独自按 Home 不退出、仅子页面按 Home／Select+Start 可退出，确认真实走消息路径。
- 布局：1280×720、960×540、390×844 的 iframe 坐标为 (0,0)，宽高等于视口，无固定工具栏占位。
- 故障：桥接脚本加载失败、缺失握手、游戏请求失败均回到可操作主页；重新加载、重开及旧窗口／旧 session 消息不影响新游戏。
- 实际《霓虹飞车》：同源预览代理加载真实游戏 canvas、键盘开始与 Shift+Esc 返回通过；只在子页面模拟手柄 Select+Start，父页面保持原生 Gamepad API，退出及主页焦点恢复通过。报告 `frame-local-live.json`。
- 初次代理联网失败来自 Node 未启用环境网络代理，已在支持的 Node 中调用 `http.setGlobalProxyFromEnv?.()`；首次实际游戏的桥接重新注入测试按键早于握手完成，改为等待 init 与空闲输入帧后通过，未据此改动生产输入逻辑。

手柄为模拟 Gamepad API，未进行实体手柄、实体电视、手机或全部游戏逐款验收。此次没有修改游戏包、APK 或游戏玩法。

## 应用内部焦点交接补修

追加检查发现焦点停在父页面返回控件时，子页面不再读取 Home。桥接改为使用同源父文档的应用焦点，内部焦点移动保留输入基准；真实应用失焦仍重置。`frame-focus-before.json` 和 `frame-focus-same-task-before.json` 保留失败重现；`frame-focus-final.json` 验证同一任务内转移焦点并按 Home／Select+Start 能退出。

补修通过 32 项 Node 检查、19 项浏览器普通流程和强化的同任务焦点测试。浏览器的整页失焦条件为模拟 document.hasFocus，实体设备未测；最终专项 CI 已运行并通过全部 19 项浏览器检查。

## 最终正式版本

功能 [PR #251](https://github.com/ecojust/PlayLink/pull/251) 与焦点修复 [PR #252](https://github.com/ecojust/PlayLink/pull/252) 已合并；最终 [Web CI 47791060271](https://github.com/ecojust/PlayLink/actions/runs/47791060271) 通过 **32 项 Node 检查、19 项浏览器流程**。`frame-ci.json` 是成功 CI 日志的测试行摘要，原始工件下载在本环境被拒绝，并未将摘要冒称原始工件。

Pages 提交 `54d6bdb`，发布流程 [47791367373](https://github.com/ecojust/PlayLink/actions/runs/47791367373) 成功。`frame-online-assets.json` 核对 6 个公开文件与构建产物的 SHA256；`frame-online-live.json` 核对正式入口下的真实霓虹飞车全视口、键盘进入／退出与恢复，以及父页面返回控件有焦点时仅子页面模拟 Select+Start 发消息关闭 iframe。页面 JS 异常为 0，未做实体手柄验收。
