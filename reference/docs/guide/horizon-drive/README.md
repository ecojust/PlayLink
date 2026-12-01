# 地平线驾驶 · Horizon Drive

沿着山谷公路驾驶，途中会遇到车流、天气和昼夜变化。电脑端开场时车辆由自动驾驶控制，踩油门或转向即可接手。电视端从暂停菜单开始，按 START 继续，也可以先扫描手机手柄二维码。

![山谷公路上的红色轿车，追车视角](../../../../game-library/web/horizon-drive/thumb.png)

## 单人操作

| 操作 | PlayLink 手柄 / 手机 | 标准游戏手柄 | 键盘 |
| --- | --- | --- | --- |
| 加速 | ↑ | RT 或方向键 ↑ | W 或 ↑ |
| 刹车、停车后倒车 | ↓ | LT 或方向键 ↓ | S 或 ↓ |
| 转向 | ← / → | 左摇杆或方向键 | A / D 或 ← / → |
| 手刹 | A | A | 空格 |
| 车辆复位 | B | B | R |
| 切换自动驾驶 | X | X | P |
| 切换镜头 | Y | Y | C |
| 暂停 / 继续 | START | Start / Menu | Esc |

按键盘 4 可直接进入车内视角，手柄按 Y 可循环切换镜头。在车内驾驶时会循环播放 Joel Hanson 的《Traveling Light》。切到其他镜头、暂停、进入拍照模式或静音会暂停歌曲，回到车内驾驶后从上次位置续播。音量随游戏设置调整。[曲目来源](https://www.gequbao.com/music/157719)

在 macOS 上使用 PlayLink（旧版 PlayLink Manager 需 0.10.5 或以上），可获得重复进入游戏时的手柄和声音修复。升级后，首次在「游戏 → 线上游戏」打开《地平线驾驶》时保持联网，管理器会下载并校验游戏 0.1.3，以后即可离线游玩。如果游戏画面出现「点击启用游戏声音」，点一下即可开启声音。

菜单中用方向键选择，A 确认，B 返回。标准手柄的按键名称按 Xbox 布局标注。手机和 PlayLink Wi-Fi 手柄需与游戏设备处于同一局域网。[手柄连接指南](../game-controls.md)

## 在电视上运行

在 PlayLink 的「游戏 → 线上游戏」找到《地平线驾驶》，连接目标电视并点击「部署到电视」。管理器会校验游戏和配乐文件，再生成可离线游玩的独立 APK。首次下载需要联网。[电视连接与部署](../README.md#从网页游戏准备电视-apk)

管理器当前的电视宿主面向 Android 10。部分 Android 16 TV 系统首次安装时会显示应用面向旧版 Android 的提示。

游戏需要支持 WebGL 2 的 Android System WebView。电视默认使用低画质，减少云层采样、远景模型和草地细节，首次进入需要生成场景。暂停时屏幕保留最后一帧，手柄和配对菜单继续工作。可以在游戏设置中调整画质。

网页来自 vuyp 的 Horizon Drive，移植基于提交 `e5268c2`。上游的第三方声明列出了 three.js 和 Vite 等依赖的许可；该版本没有另附游戏整体许可证。[上游版本](https://github.com/vuyp/horizon-drive/tree/e5268c2f6b5ba4d916cccf08026a398b77bc1c85) · [随包声明](../../../../game-library/web/horizon-drive/THIRD-PARTY-NOTICES.txt)

## 验证记录

### macOS 手柄、声音与开场画面 · Manager 0.10.5

在 Apple Silicon Mac 的同一 Manager 0.10.5 进程中，连续三局通过实际 TCP 服务重连同一个模拟 PlayLink Wi-Fi 手柄。每局都能用油门驾驶，按 Y 切换到车内后，CoreAudio 系统录音与随包的《Traveling Light》匹配。第二局进入全屏后继续播放，连续快速按两次 Y 会切换两个镜头。每次返回游戏库，系统录音均恢复静音。该轮使用协议模拟手柄，未连接实体手机或手柄。[0.10.4 同一流程的故障记录](https://github.com/ecojust/PlayLink/tree/50f148e3d91c3609543cebda0b0b3d4bb3c71178/qa-results) · [0.10.5 正式安装包的录音与输入记录](https://github.com/ecojust/PlayLink/tree/d781f2e216197605d4770c3bd8730cc62faf5aea/qa-results)

另用同一正式安装包和 macOS 原生鼠标连续进入并返回四次，覆盖已有全屏、游戏内主动全屏和系统全屏操作。465 张窗口采样中，每次都从深色加载画面切换到赛道。手动进入和退出全屏后，子页面恢复可见并继续出帧。Mac 测试机的无截图录音轮次从点击到赛道首帧约为 24 至 43 秒。候选版另有一轮高频截图测试在第三次进入时加载超时，未确定原因；正式 DMG 的上述两组均完成。[四次进入的窗口与帧记录](https://github.com/ecojust/PlayLink/blob/5361774cfa9b8d5b4d015c893a72a1bf86c7ae8d/qa-results/result.json) · [第四次启动的画面序列](https://github.com/ecojust/PlayLink/blob/5361774cfa9b8d5b4d015c893a72a1bf86c7ae8d/qa-results/windowed-return-milestones.jpg) · [候选压力测试记录](https://github.com/ecojust/PlayLink/blob/e03fcff42cc2273874576549c0ff1cd21144007e/qa-results/result.json)

### macOS 驾驶音效和车内配乐 · Manager 0.10.3

在 macOS 15（Apple Silicon）上分别用键盘和 Wi-Fi 手柄协议操作 Manager。键盘按 4、手柄按 Y 进入车内后加速。两条路径的 CoreAudio 系统输出录音各有七个连续的一秒片段与原曲匹配，同时测到独立的引擎输出。手柄场景全程没有点击游戏或按键盘。两次独立运行均通过，并核对了游戏窗口实际加载的引擎脚本和曲目哈希。测试使用虚拟音频输出设备。[系统录音和比对结果](https://github.com/ecojust/PlayLink/actions/runs/46231661029/job/141249158017) · [重复测试](https://github.com/ecojust/PlayLink/actions/runs/46231640586/job/141249099363)

对公开发行构建生成的 Apple Silicon DMG 再次测试时，键盘和纯手柄的录音均连续七秒与原曲匹配，两组引擎采样均无非有限值。[发行安装包的系统录音](https://github.com/ecojust/PlayLink/actions/runs/46233013896/job/141253315827)

### 车内配乐 · Manager 0.10.2

在 Chromium 中用公开网页入口和本地电视入口分别完成 12 个状态检查。按 4 切入驾驶舱后，浏览器解码曲长约 3 分 29 秒的 MP3；切换到车外、拍照、暂停或静音时播放时钟停止，返回后续播。管理器的下载代码在实际镜像仍是旧版时，从 0.10.2 标签取得 14 个游戏文件、从镜像取得 3 个公共文件；再次离线读取时全部通过校验。使用管理器生成的测试 APK 已核对录音、签名和入口。本次配乐测试使用软件浏览器，未在实体电视试听。[在线游戏](https://ecojust.github.io/PlayLink/games/horizon-drive/tv.html) · [发布构建](https://github.com/ecojust/PlayLink/actions/runs/46228836748)

### 游戏操作与手机手柄

- 浏览器冷启动后，通过键盘 W 接管车辆，用 PlayLink 手柄协议同时踩油门、右转和拉手刹。松开按键后油门和手刹回到零。Y 切换镜头，START 暂停和恢复，断开已连接的手柄会暂停游戏。标准手柄使用模拟 Gamepad API 检查了左摇杆和 RT 的连续输入。
- 在 960×540 和 1280×720 两种窗口下实测，车辆画面铺满窗口，暂停菜单与键位说明均在可见区域。游戏、样式和输入模块从本地 HTTP 加载。按钮和菜单测试使用 Chromium 软件渲染；这些测试不测量实体电视帧率。
- 手机控制测试在独立 Chromium 触控页面打开游戏房间二维码指向的地址，经 Java 房间服务连接实际运行的游戏。实测 START 恢复、手刹和方向操作、切换镜头，以及断线后重新显示二维码。

### Android TV 安装与驾驶

测试使用 Android 16 TV 模拟器、系统 WebView 143 和 768×432 逻辑分辨率。通过管理器的 Android 宿主打包器生成 APK，核对 12 份包内游戏文件和启动器封面，通过 APK v2 验签及 zipalign。ADB 安装后从 Leanback 入口冷启动，Activity 启动耗时 830 毫秒；场景生成和着色器编译另需时间。

从电视屏幕解码二维码，在 Chromium 手机触屏模拟中通过房间的 HTTP/WebSocket 连接车辆。按 START 恢复后仪表显示 3 km/h，持续给油达到 32 km/h，同时向右转向时达到 55 km/h。随后切换镜头并重新暂停。Android 原生按键另测了恢复、持续加速和暂停，仪表显示 49 km/h，应用保持前台，系统退出记录没有新增 ANR。测试使用模拟器、虚拟手柄和手机浏览器模拟，未使用实体电视、手机或手柄。[电视截图和原始输入记录](https://github.com/ecojust/PlayLink/tree/0e40d3f678af540802ff424076791d3e3d430420/qa-evidence/46169722857)

![Android TV 模拟器中，手机手柄控制车辆以 55 km/h 转向](android-tv-driving.png)

独立 Wi-Fi 手柄使用仓库的 Python SDK，经 TCP 连接同一 APK。电视显示手柄 ID `HORIZON77`，按 START 恢复，给油时仪表显示 12 km/h，同时向右转向时显示 30 km/h。松开两个按键并断开连接后，游戏自动暂停，手柄 ID 从画面消失。36 条协议消息均收到确认。[电视 Wi-Fi 手柄截图和原始记录](https://github.com/ecojust/PlayLink/tree/b18e2de87c6241bd8e246f5b59eb7e71706dac2b/qa-evidence/46172858946)

以下为加入车内配乐前的历史测试包。测试包为 1,646,856 字节，包名 `com.puretv.g546dcb567a`，SHA-256 为 `f03f42fcb72436b245760f33e7d98f68b21d47cb614a861c36ce62a2b9a1ee54`。APK 由本次管理器实例签名。[下载已验证的测试 APK](https://raw.githubusercontent.com/ecojust/PlayLink/1c419d2f61321120c669c7a8f8cc658a4533b5a9/horizon-drive-compact.apk)
