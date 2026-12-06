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

## 0.1.1 · 完整下载与离线运行

本版将远程 iframe 游玩改为原生下载完整资源清单、逐文件大小与 SHA-256 校验、原子安装与本地隔离源运行。游戏包包含每款 `files` 和全部 `shared`，下载失败或取消不暴露半成品；已校验的临时文件可用于重试。原生服务只接受内置界面来源的命令。

新增回归覆盖目录完整性、安全本地路径、下载实际字节进度、校验失败和来源回退、取消/重试、离线复用、旧安装保护，以及手柄连接提示。浏览器模拟通信测试通过 17 组检查；完整目录生成的 5 项 Python 测试通过。浏览器测试模拟原生命令边界，不替代 APK 中 WebView 的运行验证。

离线实际游戏验收方法：使用生产 Java 下载器准备俄罗斯方块与霓虹飞车，重新创建一个网络访问必定失败的下载器验证缓存可直接启动，再由浏览器从同一下载目录映射本地 HTTPS 游戏源；游玩时阻止全部外部请求。测试入口 `android/tests/browser-smoke.mjs` 的 `PLAYLINK_OFFLINE_RECEIPT` 接收此次原生准备目录记录。临时目录不会跨环境保留。

`physicalPhoneTested:false`。尚未完成实体安卓手机、实体蓝牙／USB 手柄以及全部 61 款游戏的逐款验收。不同厂商 WebView、复杂游戏性能及用户所处网络的首次下载可达性仍需实测。首次下载和修复损坏文件仍需要网络。

本次结果：30 项 Java 单元测试通过，覆盖本地导航/文件解析、下载器与来源、原生错误分类；真实下载并禁网复验俄罗斯方块 203,469 字节/21 个文件、霓虹飞车 845,961 字节/29 个文件。浏览器读取这些原生校验目录并阻止远程请求，11 项实际游戏检查通过（含霓虹飞车 START 开赛），未发现缺失文件、远程游戏请求或 JavaScript 异常。`offlineDownloadSmoke` 提供可复跑的原生下载探针，浏览器离线测试也已纳入 Android CI。
