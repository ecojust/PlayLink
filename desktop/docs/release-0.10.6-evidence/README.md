# pureTV Manager 0.10.6 发布验收

标签 `desktop-v0.10.6` 指向提交 `92c9c5d3887a3a56095347cce1a6760ab91f3dc2`。本版新增游戏页手柄测试窗口，56 款 Web 游戏使用原作名称，客户端游戏卡片显示原作者。[手柄测试](https://github.com/ecojust/PlayLink/pull/165) · [游戏原名与署名](https://github.com/ecojust/PlayLink/pull/166) · [发布准备](https://github.com/ecojust/PlayLink/pull/169)

使用正式构建的 Linux DEB 安装并启动管理器后，在只有回环网络的环境中连接 Android 16 TV 模拟器。发送 START 后，Tetris 启动和暂停时画面的像素变化分别为 38.87% 和 11.80%。两个本地游戏均打包、签名并在模拟器上运行。Button Race 接收输入后前进，贪吃蛇吃到第一颗苹果后向上转弯。[离线回归](https://github.com/ecojust/PlayLink/actions/runs/46467877139) · [测试记录和截图](https://github.com/ecojust/PlayLink/actions/runs/46467877139/artifacts/15403060050)

Windows x64、macOS Apple Silicon、macOS Intel 和 Linux x64 全部通过构建与各自的安装包检查。发布流程使用同批构建的 Linux 安装包通过离线电视测试，于 2026-11-30 17:09 UTC 将 0.10.6 设为 GitHub Latest。[正式发行工作流](https://github.com/ecojust/PlayLink/actions/runs/46465909559) · [离线验证记录](https://github.com/ecojust/PlayLink/actions/runs/46465909559/job/142025821890)

从 GitHub 公开地址下载五个发行文件，共 56,926,183 字节。每个文件的大小与 GitHub 记录相符，SHA-256 同时匹配发布清单和 GitHub 资产摘要。发布后复查时，客户端内置更新目录列出的最新版本是 0.10.5，可从 GitHub 直接升级到 0.10.6。[正式版下载](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.10.6) · [逐包校验与更新目录快照](public-downloads.json)
