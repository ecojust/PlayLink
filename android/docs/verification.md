# 安卓手机端 0.1.0 验证记录

本次实现使用共享游戏目录和现有 PlayLink 输入 SDK，没有复制或改写游戏源码。

已执行：

- `python3 android/tools/sync-catalog.py --check`：内置目录与共享目录一致，60 款。
- `node --test android/tests/controls.test.cjs`：4 项通过，覆盖同时按键、快速点击计数、取消／后台／手柄切换及状态隔离。
- `python -m unittest discover -s tools/tests -p test_release_certificates.py`：23 项通过，包括手机包名的精确证书映射。
- JDK 17、Gradle 8.9、SDK 35、Build Tools 34.0.0 下运行 `testDebugUnitTest lintDebug assembleDebug assembleRelease`：构建通过，4 项原生导航策略测试通过；lint 零问题。
- `node android/tests/browser-smoke.mjs`：10 项浏览器检查通过。使用实际线上俄罗斯方块和霓虹飞车入口，确认触屏宿主握手、A 键按下／松开、START 开始、暂停恢复清空输入、隐藏触屏释放玩家席位、退出销毁游戏，以及系统返回回调行为。控制台未出现 JavaScript 异常。

浏览器测试使用 Chromium 的手机视口（412×915、915×412），不是实体 Android 手机。测试脚本可复跑；需先在 `desktop/` 执行 `npm ci`，设置 `CHROMIUM_PATH`（默认 `/usr/bin/chromium`），可用 `MOBILE_QA_OUTPUT` 指定报告目录。本次临时报告在 `/workspace/scratch/mobile-qa/`，不保证跨环境保留。

限制：`physicalPhoneTested:false`，`physicalTvTested:false`。尚未逐一验证全部 60 款游戏的手机性能、布局、音频和存档；蓝牙／USB 实体手柄、长时间后台恢复及不同厂商 WebView 仍需真机验收。浏览器截图和帧率不能作为真机性能结论。

签名与发布状态以 GitHub Actions 的 `playlink-android-signed` 中 `build-info.json`、`SHA256SUMS.txt` 和 Release 为准；本地 `app-release-unsigned.apk` 不是正式安装包。

- `node android/tests/browser-controls.mjs`：8 项模拟通信浏览器检查通过，覆盖真实 Chromium 多点触摸、部分松开、系统取消、暂停恢复、伪造来源拒绝、超时与重试；已纳入 CI。这些是模拟游戏通信，不替代实际游戏验证。
- 实际游戏页面截图：[俄罗斯方块](previews/tetris-phone.png)、[霓虹飞车](previews/neon-rush-phone.png)，均为浏览器手机视口，不是真机截图。
- 首次 GitHub CI 因 setup-android 默认安装已移除的 `tools` 包失败，已改为显式安装 `platform-tools`；本地构建和应用代码测试未受影响。
