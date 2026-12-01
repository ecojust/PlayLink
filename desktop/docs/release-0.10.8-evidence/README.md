# PlayLink 0.10.8 发布验收

桌面客户端从 pureTV Manager 更名为 PlayLink，沿用原图标、应用标识和本地数据目录。标签 `desktop-v0.10.8` 对应提交 `ec620911ab77a8b5720f9c2856e212c4b29a517c`。[更名与升级兼容改动](https://github.com/ecojust/PlayLink/pull/181)

**从 0.10.7 或更早版本首次升级时，请先退出旧程序，再手动安装对应平台的 PlayLink。** Windows 安装版会沿用原安装目录。macOS 用户请将 `PlayLink.app` 拖入「应用程序」。Linux 继续使用原 Debian 包名，应用菜单显示 PlayLink。[各平台升级说明](../client-updates.md)

四个平台均已生成正式安装包。Windows 和两种 macOS 构建使用 0.10.7 公开包验证安装迁移，更新助手在旧应用退出后安装 PlayLink，重新启动并读回保留的数据。两份 Mac DMG 还验证了包内架构、签名和安装后的应用启动。Linux 检查 Debian 包名、版本、架构及运行中应用的 MCP 接口。[Windows](https://github.com/ecojust/PlayLink/actions/runs/46662105063/job/142694163075) · [macOS Apple Silicon](https://github.com/ecojust/PlayLink/actions/runs/46662105063/job/142694162634) · [macOS Intel](https://github.com/ecojust/PlayLink/actions/runs/46662105063/job/142694163197) · [Linux](https://github.com/ecojust/PlayLink/actions/runs/46662105063/job/142694163331)

离线回归安装了上述 Linux 正式包，将桌面应用与 Android TV 16 模拟器置于仅有回环网络的环境。Tetris 标题、开局和暂停通过画面比对。三款游戏完成电视部署，两款本地示例还验证了实际按键输入。前两次任务因 Ubuntu 依赖下载失败而中断，第三次复用同一批制品完成验证。[离线验证](https://github.com/ecojust/PlayLink/actions/runs/46662105063/job/142721513884) · [报告与截图](https://github.com/ecojust/PlayLink/actions/runs/46662105063/artifacts/15500116862)

GitHub 于 2026-12-01 14:43 UTC 将 PlayLink 0.10.8 发布为 Latest。已匿名下载全部五个发行文件，合计 57,096,269 字节。逐包检查确认文件大小与 GitHub 记录一致，SHA-256 同时匹配 GitHub 资产摘要与发布清单。`SHA256SUMS.txt` 本身也匹配公开摘要。同一时间核对，独立应用内更新目录在所有平台列出的最新版本仍为 0.10.7。[正式下载](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.10.8) · [逐包下载校验与更新目录快照](public-downloads.json)
