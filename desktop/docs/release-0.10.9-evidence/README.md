# PlayLink 0.10.9 发布验收

[0.10.9 正式版](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.10.9) 于 2026-12-06 05:39:11 UTC 公开并设为 Latest。安卓 APK 首次与 Windows、macOS、Linux 在同一次 Release 发布。标签固定在 `20cb3d518494f6b38c280158d0d70146c6b69c01`。[发布准备 PR #229](https://github.com/ecojust/PlayLink/pull/229)

## 构建与验收

[统一工作流 47612488157](https://github.com/ecojust/PlayLink/actions/runs/47612488157) 的九个任务全部成功：发布规则检查、四种桌面目标、安卓构建与签名、离线电视验收、完整发布。桌面包含核心与界面回归、实际安装升级、macOS 签名与启动、Linux 运行中 MCP；安卓包含实际游戏下载、禁网复用与浏览器离线游玩。结果见 [CI 验收摘要](ci-validation.json)。

离线电视验收将本次 Linux 安装包与 Android TV 模拟器置于只有回环网络的环境，执行真实界面点击、游戏画布/按键检查及电视部署。发布前修正了验收脚本在中文界面仍固定查找英文 Tetris 卡片的问题，当前脚本从同份游戏目录读取名称，原有离线断言保持启用。[离线验收任务](https://github.com/ecojust/PlayLink/actions/runs/47612488157/job/145969028517)

## 公开下载与签名

已匿名完整下载全部八个公开资产，六个安装文件合计 57,576,107 字节。每个文件的大小和 SHA-256 均匹配 GitHub 公开记录；统一清单恰好包含七个载荷，全部哈希一致。再次核对标签、Release 身份和资产，未发生变化。详见 [逐文件下载验证](public-downloads.json)。

实际下载的安卓 APK 使用官方 `aapt` 和 `apksigner` 读取并验证：

- 包名 `com.ecojust.playlink.mobile`，版本 `0.10.9`，versionCode `10009`。
- 文件 377,845 字节，SHA-256 为 `190a54ac181997e1cca57c8e2659bc9b4f094b74e926e32c389749b0aa53f913`。
- 单一发布证书 SHA-256 为 `eb31978a5bd768fe3cedf483530c51df1e901cf00da5c822d3a7e98fc492cf23`，与此前安卓 0.1.1 相同；来源记录与发布标签提交一致。

保留了实际执行的 [公开验证脚本](verify-public.py)，SHA-256 为 `7ed80bd67b4f31cbd12f81fc5c419c05e81203eaca51040288adc618e304ee71`。[工具来源与校验记录](tooling-receipt.json) 对应官方 Android Build Tools 34.0.0。可在仓库根目录使用独立输出目录复跑：

```sh
python3 desktop/docs/release-0.10.9-evidence/verify-public.py \
  --expected-tag-commit 20cb3d518494f6b38c280158d0d70146c6b69c01 \
  --workflow https://github.com/ecojust/PlayLink/actions/runs/47612488157 \
  --build-tools /absolute/android-sdk/build-tools/34.0.0 \
  --certificate-file tools/playlink-release-certificate-v2.sha256 \
  --download-dir /absolute/scratch/playlink-0.10.9-assets \
  --output /absolute/scratch/playlink-0.10.9-public-downloads.json
```

本次未进行实体手机/电视测试，未逐款验收全部游戏，也未同步独立的 `apps.b14f.com/client/` 更新服务器。GitHub 正式下载与应用内更新渠道分别记录，不将浏览器或模拟器结果视为真机结果。
