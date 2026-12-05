# PlayLink 安卓手机版

独立的安卓手机游戏客户端，使用仓库现有网页游戏库，不需要电脑或电视运行。支持 Android 8.0（API 26）及以上；请保持 Android System WebView 更新。

手机端提供分类、名称／作者搜索、联网更新游戏目录、横屏游玩、屏幕方向摇杆与 A/B/X/Y/START 按键。支持游戏本身的蓝牙／USB 手柄输入，也可手动隐藏屏幕手柄。退出游戏返回列表；切到后台会取消触屏输入并暂停 WebView。

首版是**联网游戏客户端**：APK 内置游戏目录，游戏页面和素材按需在线加载，暂不提供完整离线游戏下载。游戏存档能力取决于各游戏，WebView 数据保留在本机，卸载或清除应用数据会删除存档。并非所有游戏都已逐款通过手机兼容性验收；复杂 3D 游戏的性能、画面和操作适配仍需按机型验证。

## 安装与游玩

1. 从仓库 Releases 中下载 `playlink-android-*.apk`，在手机上打开并允许该下载来源安装应用。
2. 打开 PlayLink，点击游戏封面。首次加载需要联网。
3. 左侧摇杆控制方向，右侧 A/B/X/Y 执行动作，START 开始或暂停。游戏内说明决定具体键位。
4. 点击「游戏库」或系统返回键退出游戏。加载失败可以重试或返回列表。

`playlink-android-debug` 工作流产物仅供开发测试；`playlink-android-signed` 产物经仓库固定发布证书签名。不可用 debug 包替代正式包升级。

## 本地构建

安装 JDK 17、Android SDK Platform 35、Build Tools 34.0.0，设置 `JAVA_HOME` 和 `ANDROID_HOME`。

```sh
python3 android/tools/sync-catalog.py
node --test android/tests/*.test.cjs
cd android
./gradlew --no-daemon assembleDebug assembleRelease testDebugUnitTest lintDebug
```

输出：`app/build/outputs/apk/debug/app-debug.apk` 和 `app/build/outputs/apk/release/app-release-unsigned.apk`。Release 构建不含本地签名密钥；使用 GitHub Actions 的 `android-phone.yml` 和现有 PlayLink 证书签名，不生成新的发布密钥。包名 `com.ecojust.playlink.mobile`，与桌面端、电视商城和单款电视游戏独立。

## 游戏库与输入

- `tools/sync-catalog.py` 从 `game-library/web/catalog.json` 生成精简内置目录，保留原名、作者、分类和入口信息，并剔除已撤下的游戏。更改共享游戏目录后运行该脚本；CI 使用 `--check` 检查一致性。
- 本地界面通过 WebView 的 `https://localhost/` 资产拦截加载；游戏在远程 iframe 中运行。界面只允许固定 GitHub Pages 游戏源，通过现有 `puretv:controller-state` 协议发送按键状态、快速按键计数和取消序号。
- 游戏仍使用已有共享 SDK，不修改每款游戏的源码或桌面运行方式。外部页面没有 Android JavaScript 特权接口。
- 新游戏可以随远程目录更新出现，但仍需有已发布的 `tv.html` 入口并遵循现有游戏收录约定。

验证结果和未覆盖范围见 [验证记录](docs/verification.md)。
