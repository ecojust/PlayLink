# PlayLink Android 手机与电视客户端

提供独立的安卓手机版和 Android TV 电视版，均支持 Android 8.0（API 26）及以上，可直接下载游戏并离线游玩，不需要电脑。请保持 Android System WebView 更新。

## 下载与离线游玩

1. 从与桌面端相同的 [0.12.0 发布页](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.12.0) 选择对应安装包：手机安装 [PlayLink-0.12.0-android.apk](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android.apk)，电视安装 [PlayLink-0.12.0-android-tv.apk](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android-tv.apk)。两版均需要 Android 8.0+，使用独立包名，可同时安装；游戏下载和存档分别保存，不会自动互相迁移。此前独立发行的 [0.1.1 预览版](https://github.com/ecojust/PlayLink/releases/tag/android-phone-v0.1.1) 仍可下载。0.1.1 开始使用完整离线游戏包；0.1.0 的在线页面缓存不等同于已下载游戏。
2. 游戏卡片显示下载大小。首次点击会按桌面端同一份资源清单下载整款游戏及公共组件，显示实际字节、百分比和文件数量。可以取消、重试或返回。
3. 下载文件逐个核对大小与 SHA-256，只有完整包校验成功才启动。下载失败不会把半成品标为已安装。已下载游戏置顶并标记「已下载 · 离线游玩」。
4. 再次打开已下载游戏会检查本机文件并从本机启动，不需要联网；资源损坏需要联网重新补齐。更新游戏目录需联网，目录刷新失败不影响已有目录。
5. 左侧摇杆控制方向，右侧 A/B/X/Y 执行动作，START 开始或暂停。加载时手柄可见但不可操作，游戏就绪后启用。点击「游戏库」或系统返回键退出。

首页和游戏界面显示屏幕手柄状态，以及检测到的蓝牙／USB 手柄数量与名称。实体手柄的操作支持仍由各游戏决定；未实现手机端的桌面 Wi-Fi 手柄 TCP 服务。切到后台会取消触屏输入并暂停 WebView。

游戏包保存在应用私有目录，占用空间以卡片为准（部分游戏超过 300 MB）。存档能力取决于各游戏；清除应用数据或卸载会删除游戏包和存档。0.1.0 使用远程源的旧网页存档不会自动迁移到本地游戏源。尚未逐款完成手机兼容性验收，复杂 3D 游戏性能因机型而异。

## Android TV 电视版

电视版是可独立安装的游戏客户端，包名 `com.ecojust.playlink.tv`；手机版继续使用 `com.ecojust.playlink.mobile`。两者可并存，游戏下载和存档保存在各自应用私有目录，不自动互相迁移。电视版提供 Leanback 电视桌面入口和横屏布局，不需要触摸屏，也不会替换系统默认启动器。

- 游戏库支持遥控器方向键移动焦点、确认键选择、返回键关闭设置或退出游戏。焦点清晰可见，滚动时跟随选中卡片。
- 游戏库「手柄设置」可分别调整移动和瞄准灵敏度；遥控器、标准手柄均可完成调整、保存、恢复默认及取消。设置在下次打开游戏时生效。
- 电视版游戏画面隐藏手机触屏手柄，使用蓝牙／USB手柄或各游戏支持的按键操作。遥控器能操作游戏库和设置，不代表其有限按键足以操作所有游戏；射击等复杂游戏需要完整手柄。
- 下载、取消、校验和离线启动沿用手机版同一实现。系统返回键可退出游戏或取消下载，手柄长按 BACK＋START 可返回游戏库。
- 电视版与手机版、桌面版同版本发布。当前电视安装包为 [PlayLink-0.12.0-android-tv.apk](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android-tv.apk)，安装后从电视桌面的 PlayLink TV 入口启动。

自动化与CI电视模拟器验证不等于实体电视实测。不同电视WebView版本、手柄映射和性能可能不同；不将部分游戏回归写成全部游戏通关。

## 与桌面端一起发布

从 0.10.9 起，安卓手机版与 Windows、macOS、Linux 已使用同一 `desktop-v<版本>` 标签和源码提交统一发布。版本名称读取 `desktop/package.json`，无需单独修改安卓版本；`versionCode = major × 1,000,000 + minor × 1,000 + patch`，超过安卓范围或非规范版本会被拒绝。沿用原有包名和证书，可从旧 0.1.1（versionCode 2）覆盖升级。

推送与桌面版本一致的标签后，`.github/workflows/desktop.yml` 自动调用安卓构建/回归/签名，等所有平台就绪再统一发布。APK 文件名为 `PlayLink-<版本>-android.apk`，来源记录为 `android-build-info.json`，统一 `SHA256SUMS.txt` 同时覆盖桌面、安卓和来源记录。缺包、签名、版本、源码或哈希校验失败会阻止公开发布。上传后还会重新下载比对。

从0.12.0起，同一流程同时构建并签名电视版，独立生成 `android-tv-build-info.json`。统一清单覆盖两版APK及来源记录，只有电视模拟器安装/遥控操作验收及所有平台检查通过才公开Release。两版沿用同一固定证书。

独立 `publish-android-phone.yml` 已移除；普通安卓 push/PR 流程继续构建和测试，不再独立发行安卓 Release。历史 `android-phone-v0.1.x` Releases 保留。

## 本地构建

安装 JDK 17、Android SDK Platform 35、Build Tools 34.0.0，设置 `JAVA_HOME` 和 `ANDROID_HOME`。

```sh
python3 android/tools/sync-catalog.py --check
python3 -m unittest discover -s android/tests -p 'test_*.py'
node --test android/tests/*.test.cjs
cd android
./gradlew --no-daemon :app:assembleDebug :app:assembleRelease :app:testDebugUnitTest :app:lintDebug
./gradlew --no-daemon :tv:assembleDebug :tv:assembleRelease :tv:testDebugUnitTest :tv:lintDebug
# 连接Android TV模拟器后，验证实际安装、启动与遥控操作：
./gradlew --no-daemon :tv:connectedDebugAndroidTest
```

手机包名 `com.ecojust.playlink.mobile`，电视包名 `com.ecojust.playlink.tv`，使用现有固定发布证书签名，不生成新密钥。Debug 和 unsigned release 不能替代正式包升级。

## 资源与运行方式

- 内置目录保留 `game-library/web/catalog.json` 的完整 `shared` 和 `files` 清单，剔除已撤下游戏。目录修改后运行 `android/tools/sync-catalog.py`；CI 使用 `--check` 检查。
- 下载器复用桌面端镜像、仓库后备源与特殊原作资源来源，流式处理资源和压缩内容，逐文件校验。版本目录和原子提交隔离不完整下载与已安装包。
- 界面来自 `https://localhost/` 内置资产，已下载游戏由独立 `https://games.playlink.local/` 源拦截读取本机文件。缺失文件返回本地错误，不回退在线游戏页面。
- 原生下载命令通过检查调用页面来源的消息通道发送；游戏没有 `addJavascriptInterface` 权限。输入沿用 `puretv:controller-state` 协议。

测试与限制见 [验证记录](docs/verification.md)。

## 复跑实际下载与离线检查

以下检查会实际联网下载俄罗斯方块和霓虹飞车，使用正式客户端同一个下载器；普通单元测试不会执行这些网络请求。需要上述 Android 构建工具链。默认文件保存在 `android/app/build/offline-smoke/`，可以反复运行以检查缓存复用；验证首次下载时使用新的存储目录。

```sh
cd android
./gradlew --no-daemon :app:offlineDownloadSmoke
cd ..
PLAYLINK_OFFLINE_RECEIPT="$PWD/android/app/build/offline-smoke/receipt.json" \
  node android/tests/browser-smoke.mjs
```

Java 探针对未指定 `sourceCommit` 的目录使用当前构建的 Git 提交作为下载回退来源，与正式客户端一致；显式指定来源提交的自定义目录保持原值。它先按目录的大小和 SHA-256 下载完整包，再重新创建下载器并禁止所有网络请求，检查两个游戏仍能从缓存打开。它输出的 `receipt.json` 把游戏标识映射到已验证的版本目录，浏览器脚本据此读取真实下载文件，并拦截远程游戏请求。浏览器脚本需要先在 `desktop/` 执行 `npm ci`，并安装 Chromium（可用 `CHROMIUM_PATH` 指定路径）。这些 JVM 和 Chromium 检查均不代表 Android 真机验收。

可用 `-PofflineSmokeCatalog=/absolute/catalog.json`、`-PofflineSmokeStore=/absolute/store`、`-PofflineSmokeReceipt=/absolute/receipt.json` 指定独立输入和输出。需要代理时可向 Gradle 传入仅主机和端口的 `-Dhttps.proxyHost=… -Dhttps.proxyPort=…`；不在命令或记录中放代理凭据。探针源码为 `tests/OfflineDownloadSmoke.java`，只加入测试源码集，不打入 APK。
