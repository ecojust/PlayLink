# PlayLink 0.11.0 发布验收

[0.11.0 正式版](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.11.0) 于 2026-12-06 15:14:12 UTC 公开并设为 Latest。Windows、macOS、Linux 和安卓使用同一版本，包含统一实体手柄输入、适用游戏的周期保存、左侧返回工具栏及实际游戏包构建时间。标签固定在 `533b18f909a1fabaf369f502ede49695503a61e7`，发布后未移动。[发布准备 PR #238](https://github.com/ecojust/PlayLink/pull/238)

## 构建与验收

[统一工作流 47662912049](https://github.com/ecojust/PlayLink/actions/runs/47662912049) 最终九项任务全部成功：发布规则、四种桌面目标、安卓构建与签名、离线电视验收、完整发布。桌面包含完整界面与原生回归、实际安装升级、macOS 签名与启动、Linux 运行中 MCP；安卓包含游戏下载、禁网复用与浏览器离线游玩。精确任务和步骤记录见 [CI 验收摘要](ci-validation.json)。

第一次执行的离线任务失败，发布任务按门禁跳过。详细日志及 artifact 存储域名被本次验证环境的代理拒绝，未确定首次失败原因。固定标签资源的独立复核确认 48 个文件的大小、哈希和缓存初始化正确；该静态复核不代替原生运行验收。

在不修改源码、标签、安装包、断言或发布条件的情况下，使用 `gh run rerun 47662912049 --failed --debug` 执行第二次尝试。[离线任务](https://github.com/ecojust/PlayLink/actions/runs/47662912049/job/146131327792) 完整通过，随后 [发布任务](https://github.com/ecojust/PlayLink/actions/runs/47662912049/job/146132727274) 成功。其余七项任务复用第一次执行的成功结果，并非重新构建；摘要同时保留原任务链接、执行时间及首次失败记录。

离线验收使用本次 Linux 安装包与 Android TV 模拟器，在仅有回环网络的环境中执行真实界面操作、Tetris 画布与按键检查、本地游戏及电视部署。返回操作使用左侧工具栏。测试通过不代表已完成 Hello Kitty 手柄、实体手机或实体电视测试。

## 公开下载与签名

2026-12-06 15:16:08 UTC 已完成全部八个公开资产的匿名完整下载。六个安装文件合计 57,813,426 字节，每个文件大小和 SHA-256 均匹配 GitHub 公开记录；统一清单恰好包含七个载荷，哈希全部一致。下载前后标签、Release 身份及资产保持不变。见 [逐文件下载验证](public-downloads.json)。

实际下载的安卓 APK 经官方 `aapt` 和 `apksigner` 验证：

- 包名 `com.ecojust.playlink.mobile`，版本 `0.11.0`，versionCode `11000`。
- 文件 381,941 字节，SHA-256 为 `cda18dedaf93a9bf56236e17bd82e2401bfdc6c7910de5bfdc60bf9d38d7a25e`。
- 单一发布证书 SHA-256 为 `eb31978a5bd768fe3cedf483530c51df1e901cf00da5c822d3a7e98fc492cf23`，与此前版本一致，v2/v3 签名有效；来源记录与标签提交一致。

实际使用的 [公开验证脚本](verify-public.py) SHA-256 为 `5385653adc3f12789485b092a278d14c07b653b1bab85454107bd931ca0aec56`。[工具校验记录](tooling-receipt.json) 对应官方 Android Build Tools 34.0.0。可从仓库根目录复跑：

```sh
python3 desktop/docs/release-0.11.0-evidence/verify-public.py \
  --tag desktop-v0.11.0 \
  --expected-tag-commit 533b18f909a1fabaf369f502ede49695503a61e7 \
  --workflow https://github.com/ecojust/PlayLink/actions/runs/47662912049 \
  --build-tools /absolute/android-sdk/build-tools/34.0.0 \
  --certificate-file tools/playlink-release-certificate-v2.sha256 \
  --download-dir /absolute/scratch/playlink-0.11.0-assets \
  --output /absolute/scratch/playlink-0.11.0-public-downloads.json
```

本次未逐款真机验收全部游戏。GitHub 发布已完成；按用户安排，独立的 `apps.b14f.com/client/` 更新服务器由用户同步，本次未上传该服务器。
