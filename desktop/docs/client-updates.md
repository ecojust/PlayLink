# PlayLink 客户端更新

**从 pureTV Manager 0.10.7 或更早版本升级，请先退出旧客户端，手动安装一次 PlayLink 0.12.0。** 旧版更新器只查找原品牌的文件，Windows 和 macOS 还会核验包内的产品身份。PlayLink 会继续使用原有配置、下载的游戏和 MCP 会话目录。如果 MCP 配置指向旧的可执行文件，请在 PlayLink 中重新复制配置。[下载 PlayLink 0.12.0](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.12.0)

| 平台 | 首次升级 |
| --- | --- |
| Windows x64 | 安装版运行 `PlayLink-0.12.0-windows-x64-setup.exe`，安装程序会沿用原安装目录。使用便携版可直接改用 `PlayLink-0.12.0-windows-x64-portable.exe`。 |
| macOS 11 及以上 | 按芯片选择 Apple Silicon 或 Intel DMG，将 `PlayLink.app` 拖入「应用程序」并启动。确认配置正常后可移除旧的 `pureTV Manager.app`。 |
| Linux x64 | 使用系统包管理器安装 `PlayLink-0.12.0-linux-x64.deb`，继续沿用 `pure-tv-manager` 软件包。 |

从 [0.10.9](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.10.9) 起，安卓手机版与 Windows、macOS、Linux 安装包在同一次 GitHub Release 发布，使用同一版本号。安卓用户请在手机上下载 [PlayLink-0.12.0-android.apk](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android.apk) 并覆盖安装，沿用原包名和发布证书，可从独立 0.1.1 预览版升级。

0.12.0 起，同次发行还包含 [Android TV 电视版 APK](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android-tv.apk)。电视版包名为 `com.ecojust.playlink.tv`，与手机版 `com.ecojust.playlink.mobile` 独立，可同时安装；它不会覆盖手机版，游戏下载和存档也不会自动互相迁移。安装后从电视桌面的 PlayLink TV 入口启动。[电视版说明](../../android/README.md#android-tv-电视版)

桌面端 PlayLink 启动后会检查一次更新，也可点击侧栏版本旁的「检查更新」。检查和下载使用固定的 [client 目录](https://apps.b14f.com/client/)。

## 使用流程

1. 查看新版本、当前系统和包大小。
2. 点击「下载并安装」，等待下载、校验与安装准备。下载和准备阶段可以取消；正在执行其他设备操作时不能开始客户端安装。
3. 管理器尝试关闭 ADB 服务后退出，由独立助手完成安装并重新打开。系统可能要求管理员授权；安装交接开始后不能取消。0.4.16 起，ADB 服务未启动会按正常情况处理，ADB 清理失败只记录日志，不再阻止客户端更新。

Windows 通过 NSIS 安装版更新，安装前会核对安装程序的产品名 `PlayLink` 和目标版本。从便携版启动时会安装为标准安装版，不把安装程序当作便携文件覆盖。macOS 从 DMG 读取 `PlayLink.app`，在替换前验证签名、架构、应用标识 `com.ecojust.puretv.manager`、版本及可执行文件 `puretv-desktop`，并保留失败回退路径。如果当前直接运行在 DMG 或 App Translocation 中，需要先把应用移入 Applications。Linux 在服务器提供对应 DEB 时调用系统授权与包管理器安装，需要可用的 `pkexec` 和 `dpkg`。

检查失败会显示无法查询，缺少当前平台的包会显示尚未发布该平台，不会误报可更新。[2026-11-15 发布后核验](release-0.5.9-evidence/client-directory-after.json)记录了 0.5.9 发布时服务器实际提供的旧包。GitHub Release 和该目录单独发布，应用内可更新版本取决于该目录当前提供的文件。

### 旧版提示无法结束 ADB

0.4.11–0.4.15 可能在下载和校验完成后提示「无法安全结束 ADB，客户端更新未启动」。例如 ADB 服务本来没有启动，官方 `adb kill-server` 仍会输出 `cannot connect to daemon`，旧版把这条正常结果误判成错误。

遇到此错误时，退出旧客户端，按上表手动安装当前版本即可。

## 服务器文件约定

把构建通过的正式发布附件原样放进服务器的 `client/` 目录，保持以下文件名即可被发现：

- `PlayLink-X.Y.Z-windows-x64-setup.exe`
- `PlayLink-X.Y.Z-macos-arm64.dmg`
- `PlayLink-X.Y.Z-macos-x64.dmg`
- `PlayLink-X.Y.Z-linux-x64.deb`

`X.Y.Z` 使用稳定的数字版本，例如 `0.10.9`。PlayLink 同时识别原有 `pureTV-Manager-` 文件名前缀，分别为每个平台选择高于当前版本的最高版本。版本相同时优先选择 `PlayLink-` 包。Windows portable EXE 不作为安装器候选。目录须公开支持 HTTPS 浏览、HEAD 和文件下载，不需要 Token 或额外更新服务。发布者仍须把对应平台的正式安装包上传到该目录；GitHub Release 发布成功不会自动同步此服务器。

目录采用 Nginx HTML 自动索引，页面显示的 `9M` 等大小是近似值，不能作为校验依据。管理器选择当前平台的最高版本后，通过 HEAD 获取精确字节数和 ETag／Last-Modified，将文件路径与这些元数据形成快照。下载绑定用户看到的版本及快照，使用条件请求并复核响应元数据、实际字节数；若检测到服务器文件变化，需要重新检查更新。校验失败、取消和下载错误不会进入安装，失败或取消会清理临时文件。

管理器目前未读取 `client/` 已提供的 `SHA256SUMS.txt`，仍使用 HTTP 元数据检查及本地 SHA256 回执。管理器在完整下载时计算 SHA256，复用缓存和交接安装前重新计算并核对该值，用于发现下载后或缓存中的内容变化；这不等于与发布者提供的哈希比对。市场中个别 APK 目录提供的清单不适用于客户端安装包，旧 Gitee 更新缓存也不用于新源。

## Update behavior (English)

**To upgrade from pureTV Manager 0.10.7 or earlier, quit the old app and install PlayLink manually once.** The older updater looks for the previous product name. Its Windows and macOS installers also check the identity inside the package. PlayLink uses your existing settings and downloaded games. If your MCP configuration points to the old executable, copy the command path from PlayLink. [Download PlayLink 0.12.0](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.12.0)

On Windows, run the setup EXE to upgrade in the existing install directory, or switch to the new portable EXE. On macOS, choose the DMG for your chip, drag `PlayLink.app` to Applications and launch it. Once you have confirmed your settings, you can remove the old `pureTV Manager.app`. On Linux, install the DEB with your package manager. Its package name is still `pure-tv-manager`.

Starting with [0.10.9](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.10.9), the Android phone APK and all desktop packages share one GitHub Release and version number. On your Android phone, download [PlayLink-0.12.0-android.apk](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android.apk) and install it over the existing app. The package ID and signing certificate are unchanged, allowing upgrades from the standalone 0.1.1 preview.

Starting with 0.12.0, the same release also includes the [Android TV APK](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android-tv.apk). Its package ID is `com.ecojust.playlink.tv`, separate from the phone app `com.ecojust.playlink.mobile`; both can be installed together. Installing the TV app does not replace the phone app or automatically transfer downloads and saves. Launch PlayLink TV from the TV launcher. [TV client guide](../../android/README.md#android-tv-电视版)

On desktop, PlayLink checks the update directory at startup and when you choose **Check for updates** in the sidebar. Select **Download and install** to fetch a matching update. PlayLink chooses the highest stable version for your platform and prefers packages named `PlayLink-` over legacy `pureTV-Manager-` names at the same version. GitHub Releases and the update directory are published separately. [Update directory](https://apps.b14f.com/client/)

The HTML listing has rounded sizes, so the selected file is checked with HEAD. Conditional downloads and response metadata checks reject detected changes. The client does not currently read the `SHA256SUMS.txt` published in the `client/` directory. SHA256 calculated during the complete download is saved in a local receipt and checked again before cache reuse and installation; this is local integrity verification. Checksums published for individual APKs do not cover client installers. Old Gitee download caches are isolated from the new source. Uploading a GitHub Release does not automatically upload packages to this server.

After verification and preparation, the manager attempts to stop ADB, exits and hands installation to a separate helper. Starting with 0.4.16, an absent ADB daemon is a normal result and cleanup failures are logged without blocking the update. Package verification and installer errors still stop the update. Windows verifies the NSIS installer’s `PlayLink` product name and version before use. Updating a portable copy this way switches to the installed edition. On macOS, PlayLink reads `PlayLink.app` from the DMG and verifies the signature, architecture, bundle identifier, version and `puretv-desktop` executable before replacing the installed app. The updater can restore the previous bundle if replacement fails. Move the app to Applications first if running inside a DMG or under App Translocation. Linux requires the platform’s DEB, `pkexec` and `dpkg`. Your system may request authorization.

Clients at 0.4.11–0.4.15 can reject a successful `adb kill-server` command when its output says `cannot connect to daemon`. If an update stops with an ADB shutdown error, close the old client and follow the manual installation steps above.
