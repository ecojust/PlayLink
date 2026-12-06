# PlayLink 0.12.0 发布验收

[正式Release](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.12.0)于2026-12-06T18:39:22Z公开并标记为Latest，非草稿、非预发行。[实现PR #245](https://github.com/ecojust/PlayLink/pull/245)已合并；固定标签`desktop-v0.12.0`指向`28bf05f7e59ddc8f32d688a9f5a9417026015b97`，发布后未移动。

[统一发布流程](https://github.com/ecojust/PlayLink/actions/runs/47684037263) attempt2全部通过。第一次8项构建/规则/签名作业成功，离线门禁失败、发布跳过；第二次复用同一源码与8项成功产物，实际完整重跑离线门禁和发布，不改变断言或安装包。原始步骤见[attempt1](ci-attempt-1.json)、[attempt2](ci-attempt-2.json)。

## 公开文件与签名

2026-12-06T18:40:20.597244+00:00完成[独立公开下载核验](public-downloads.json)。10份文件均匿名完整GET，9条统一SHA256条目全部一致；前后核对tag、Release ID、资产ID/大小/摘要未变。7个安装包合计58,229,146字节，其余为两份安卓来源收据及SHA256SUMS.txt。

| 安装包 | 字节 |
| --- | ---: |
| [PlayLink-0.12.0-android-tv.apk](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android-tv.apk) | 390,408 |
| [PlayLink-0.12.0-android.apk](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android.apk) | 390,352 |
| [PlayLink-0.12.0-linux-x64.deb](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-linux-x64.deb) | 8,806,556 |
| [PlayLink-0.12.0-macos-arm64.dmg](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-macos-arm64.dmg) | 13,936,262 |
| [PlayLink-0.12.0-macos-x64.dmg](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-macos-x64.dmg) | 13,948,193 |
| [PlayLink-0.12.0-windows-x64-portable.exe](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-windows-x64-portable.exe) | 14,755,328 |
| [PlayLink-0.12.0-windows-x64-setup.exe](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-windows-x64-setup.exe) | 6,002,047 |

手机包`com.ecojust.playlink.mobile`、电视包`com.ecojust.playlink.tv`均为0.12.0/versionCode12000；来源收据的sourceSha与固定标签一致。以实际下载的APK运行官方Build Tools的aapt与apksigner，验证身份、单签名者及有效v2/v3签名，两版均沿用固定证书：

`eb31978a5bd768fe3cedf483530c51df1e901cf00da5c822d3a7e98fc492cf23`

TV实际清单包含MAIN/LEANBACK入口与banner，触屏不是必需特性，且没有HOME类别；它是独立电视客户端，不替换系统默认启动器。两包下载与存档独立。工具来源见[官方工具收据](tooling-receipt.json)，可复验脚本见[verify-public.py](verify-public.py)。

## 运行验证及边界

- Windows、macOS ARM64/Intel、Linux原生构建、相关单元测试和安装/更新验证通过；Linux完整238项UI见[正式流程原始输出](ci-desktop-ui-success.txt)。修复前失败和测试时序诊断见[构建时间测试记录](desktop-ui-fullscreen-wait.md)。
- Android手机/TV编译、单元测试、lint、触屏与手柄浏览器回归通过。电视API36模拟器执行`connectedDebugAndroidTest`，以原生按键验证Leanback启动、遥控设置、实际IME可见、输入查询、提交/取消与分层返回、灵敏度保存/重启恢复。正式release APK另做公开下载、身份/清单/签名核验；没有声称将公开签名APK装到实体电视。[TV界面和原生证据](../../../android/docs/tv-0.12.0/README.md)。
- [离线部署原始记录](ci-offline-tv-success.txt)确认宿主仅有loopback且公网不可达：已安装Linux客户端离线游玩俄罗斯方块、准备并部署电视游戏APK；API36电视模拟器安装启动并执行两个本地项目样本的按键操作。这里的本地生成游戏APK不是本次公开的PlayLink TV客户端APK，也不是逐款游戏正式签名再发行。
- `physicalTvTested:false`、`physicalPhoneTested:false`、`physicalControllerTested:false`。浏览器手柄与下载通道样本、原生模拟器、公开文件验签分别记录，不等同于61款游戏完整游玩或实体设备测试。

首次正式离线检查在桌面俄罗斯方块标题像素识别等待25秒时失败，见[原始日志](ci-offline-tv-first-failure.txt)。[源文件比对](offline-source-comparison.md)确认相关游戏、公共输入、桌面运行代码和验收脚本与此前已通过版本一致；相同源码、安装包和断言的完整复验成功。没有确定第一次失败的具体运行时原因，不能称为已定位并修复。其他预检状态见[预检流程](preflight-runs.json)。

GitHub Release与`apps.b14f.com/client/`更新目录分别同步；本次只发布GitHub安装包，未替用户更新服务器。先前游戏手柄规范已写入根AGENTS.md（PR #244），本次客户端发布包含前序输入/灵敏度源码改动；61款静态复核及动态覆盖范围仍按[原验收记录](../../../reference/docs/guide/gamepad-sensitivity/README.md)理解。
