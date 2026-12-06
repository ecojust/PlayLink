# PlayLink 安卓手机版

独立的安卓手机游戏客户端，支持 Android 8.0（API 26）及以上，不需要电脑或电视。请保持 Android System WebView 更新。

## 下载与离线游玩

1. 从仓库 Releases 安装 `playlink-android-*.apk`。0.1.1 开始使用完整离线游戏包；0.1.0 的在线页面缓存不等同于已下载游戏。
2. 游戏卡片显示下载大小。首次点击会按桌面端同一份资源清单下载整款游戏及公共组件，显示实际字节、百分比和文件数量。可以取消、重试或返回。
3. 下载文件逐个核对大小与 SHA-256，只有完整包校验成功才启动。下载失败不会把半成品标为已安装。已下载游戏置顶并标记「已下载 · 离线游玩」。
4. 再次打开已下载游戏会检查本机文件并从本机启动，不需要联网；资源损坏需要联网重新补齐。更新游戏目录需联网，目录刷新失败不影响已有目录。
5. 左侧摇杆控制方向，右侧 A/B/X/Y 执行动作，START 开始或暂停。加载时手柄可见但不可操作，游戏就绪后启用。点击「游戏库」或系统返回键退出。

首页和游戏界面显示屏幕手柄状态，以及检测到的蓝牙／USB 手柄数量与名称。实体手柄的操作支持仍由各游戏决定；未实现手机端的桌面 Wi-Fi 手柄 TCP 服务。切到后台会取消触屏输入并暂停 WebView。

游戏包保存在应用私有目录，占用空间以卡片为准（部分游戏超过 300 MB）。存档能力取决于各游戏；清除应用数据或卸载会删除游戏包和存档。0.1.0 使用远程源的旧网页存档不会自动迁移到本地游戏源。尚未逐款完成手机兼容性验收，复杂 3D 游戏性能因机型而异。

## 本地构建

安装 JDK 17、Android SDK Platform 35、Build Tools 34.0.0，设置 `JAVA_HOME` 和 `ANDROID_HOME`。

```sh
python3 android/tools/sync-catalog.py --check
python3 -m unittest discover -s android/tests -p 'test_*.py'
node --test android/tests/*.test.cjs
cd android
./gradlew --no-daemon assembleDebug assembleRelease testDebugUnitTest lintDebug
```

包名 `com.ecojust.playlink.mobile`，使用现有固定发布证书签名，不生成新密钥。Debug 和 unsigned release 不能替代正式包升级。

## 资源与运行方式

- 内置目录保留 `game-library/web/catalog.json` 的完整 `shared` 和 `files` 清单，剔除已撤下游戏。目录修改后运行 `android/tools/sync-catalog.py`；CI 使用 `--check` 检查。
- 下载器复用桌面端镜像、仓库后备源与特殊原作资源来源，流式处理资源和压缩内容，逐文件校验。版本目录和原子提交隔离不完整下载与已安装包。
- 界面来自 `https://localhost/` 内置资产，已下载游戏由独立 `https://games.playlink.local/` 源拦截读取本机文件。缺失文件返回本地错误，不回退在线游戏页面。
- 原生下载命令通过检查调用页面来源的消息通道发送；游戏没有 `addJavascriptInterface` 权限。输入沿用 `puretv:controller-state` 协议。

测试与限制见 [验证记录](docs/verification.md)。
