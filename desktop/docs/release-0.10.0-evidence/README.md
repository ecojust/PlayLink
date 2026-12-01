# pureTV Manager 0.10.0 发布验收

版本标签 `desktop-v0.10.0` 指向提交 `3d1f5ff4451bd0d1d2eada963c6c1c92614619a0`。正式构建使用该提交同时生成 Windows x64 安装版和便携版、两种处理器架构的 macOS DMG 以及 Linux x64 DEB。[发布准备](https://github.com/ecojust/PlayLink/pull/120) · [发行构建](https://github.com/ecojust/PlayLink/actions/runs/46158828369)

## 本地游戏与设备 MCP

游戏开发者可以在「游戏 → 本地游戏」复制 `puretv-games` 配置。它的六个工具可以登记、列出和打开游戏，读取手柄协议与状态，发送测试按键。「设备连接」的 `puretv` 提供 34 个电视管理工具。两个服务可同时使用。[配置示例](../mcp.md#配置) · [本次使用的贪吃蛇](../examples/snake/index.html)

Chromium 读取生产前端两处「复制」按钮写入的剪贴板。设备配置的参数是 `--mcp`，会话文件是 `mcp-session.json`。游戏配置的参数是 `--game-mcp`，会话文件是 `game-mcp-session.json`。另使用模拟 Tauri 接口检查了导入目录、启动游戏时向网页传入 `puretvSocket`、关闭时释放挂载，以及切换到线上目录后隐藏本地条目。

从公开 Linux DEB 提取管理器，在仅有回环网络、未连接电视的环境里启动原生窗口。通过游戏 MCP 登记并打开贪吃蛇，网页成功订阅手柄 WebSocket。通过软件模拟按键开局、吃苹果得 1 分、向上转弯、暂停和继续，撞墙后按 A 重开，得分归零。两项 MCP 的初始化结果均为 0.10.0。[实测数据与文件校验值](snake-native.json)

![正式版客户端中的贪吃蛇吃到苹果后向上转弯，得分为 1，手柄已连接](snake-playing.png)

## 正式发布和离线电视部署

GitHub 于 2026-11-28 15:33:06 UTC 将 0.10.0 公开并设为 Latest。Windows x64 与两种 macOS 架构均通过实际升级和重启测试。四平台打包后，发布工作流把同批生成的 Linux DEB 安装到测试机。测试机在仅有回环网络的环境里离线打开俄罗斯方块，通过已安装的管理器向 Android TV 模拟器部署游戏，并核对电视上实际安装的 APK。[正式安装包及校验清单](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.10.0) · [运行记录](https://github.com/ecojust/PlayLink/actions/runs/46158828369)

从公开链接分别下载五个安装包，共 54,882,370 字节。每个文件的大小与 GitHub 记录相符，SHA-256 与发布清单及 GitHub 的资产摘要一致。拆包核对了 Windows、macOS、Linux 的处理器架构和嵌入版本号。[逐包记录](public-downloads.json)

客户端内置更新源是独立的镜像。2026-11-28 15:33 UTC 复查时，该目录可见的最新版本仍为 0.8.3。需要直接升级至 0.10.0 的用户可从 GitHub 发布页下载安装包。[客户端更新目录](https://apps.b14f.com/client/)
