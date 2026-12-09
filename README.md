[![GitHub Release 总下载量](https://img.shields.io/github/downloads/ecojust/PlayLink/total?style=flat-square&label=downloads&color=16a34a)](https://github.com/ecojust/PlayLink/releases)
[![Windows](https://img.shields.io/badge/Windows-supported-0078D4?style=flat-square)](https://github.com/ecojust/PlayLink/releases/latest)
[![macOS](https://img.shields.io/badge/macOS-supported-555555?style=flat-square&logo=apple)](https://github.com/ecojust/PlayLink/releases/latest)
[![Linux](https://img.shields.io/badge/Linux-supported-FCC624?style=flat-square&logo=linux)](https://github.com/ecojust/PlayLink/releases/latest)
[![Controller](reference/docs/branding/controller-badge.svg)](reference/docs/guide/README.md)
[![Android TV](https://img.shields.io/badge/Android%20TV-supported-3DDC84?style=flat-square&logo=android)](reference/docs/guide/README.md)

<div align="center">
  <img src="reference/docs/branding/playlink-logo.png" width="112" alt="PlayLink 生肖龙 Logo">
</div>

**简体中文** · [English](README.en.md) · [使用说明](reference/docs/guide/README.md) · [开发与 MCP 文档](reference/docs/guide/development.md)

[管理工具与应用工具](#管理工具与应用工具) · [启动器与电视应用](#启动器与电视应用资源) · [游戏专栏](#games) · [第三方电视应用](reference/fork/README.md) · [游戏参考清单](reference/docs/claude-games/catalog.md)

**PlayLink 连接网页应用、手柄、电脑与电视。** 让网页应用接入手柄控制，在电脑客户端游玩，并将支持的应用部署到 Android TV / Google TV；同时提供 ADB 应用管理、启动器切换和桌面布局定制。


**[打开 Web 游戏主页](https://ecojust.github.io/PlayLink/web/)**：主机风格游戏库，支持鼠标、键盘与标准手柄导航，提供分类、收藏、最近游玩及摇杆灵敏度设置。[本地运行与操作说明](web/README.md)

**安卓手机端**：[下载 0.12.0 APK](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android.apk)（Android 8.0+）。独立的 [PlayLink 安卓客户端](android/README.md)，提供完整游戏下载、真实下载进度和屏幕／蓝牙／USB 手柄连接提示，下载后可以离线游玩，不需要电脑或电视。安装与构建方式、兼容性范围见客户端说明。

**Android TV 电视端**：[下载 0.12.0 电视 APK](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android-tv.apk)（Android 8.0+）。安装后从电视桌面的 PlayLink TV 入口打开，可用遥控器操作游戏库和设置，下载完整游戏后离线游玩，无需电脑。复杂游戏建议连接蓝牙或 USB 手柄。电视版与手机版独立安装，下载和存档分别保存。[电视版说明](android/README.md#android-tv-电视版)

从 [0.10.9](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.10.9) 起，安卓手机 APK 与 Windows、macOS、Linux 安装包已统一在同一次 Release 发布，使用同一版本号；0.12.0 起同时包含 Android TV APK。[0.1.1 独立预览版](https://github.com/ecojust/PlayLink/releases/tag/android-phone-v0.1.1) 保留供历史查阅。

<a id="管理工具"></a>
<a id="应用-工具1"></a>

## 管理工具与应用工具

<!-- management-index:start -->

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="reference/docs/guide/README.md#安装与升级电脑管理器"><img src="reference/docs/previews/manager-zh.png" width="180" alt=""><br>PlayLink</a><br>网页应用接入手柄，电脑游玩与电视部署<br>Windows、macOS、Linux<br><a href="https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.12.0">下载 0.12.0</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/putrtv-store/"><img src="tv-apps/apps/putrtv-store/thumb.png" width="180" alt=""><br>PlayLink 商城</a><br>直接在电视上浏览、安装应用和检查更新<br>Android TV<br><a href="tv-apps/apps/putrtv-store/putrtv-store-0.1.3.apk?raw=1">下载 0.1.3 APK</a></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
  </tr>
</table>

<!-- management-index:end -->

## 启动器与电视应用资源

[查看全部启动器和电视应用](tv-apps/README.md)

<!-- resource-index:start -->

### 启动器（10）

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/sol/"><img src="tv-apps/launcher/sol/thumb.png" width="180" alt=""><br>Sol TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/pixel/"><img src="tv-apps/launcher/pixel/thumb.png" width="180" alt=""><br>Pixel TV 像素</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/moss/"><img src="tv-apps/launcher/moss/thumb.png" width="180" alt=""><br>Moss TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/mono/"><img src="tv-apps/launcher/mono/thumb.png" width="180" alt=""><br>Mono TV 墨白</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/forma/"><img src="tv-apps/launcher/forma/thumb.png" width="180" alt=""><br>Forma TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/drift/"><img src="tv-apps/launcher/drift/thumb.png" width="180" alt=""><br>Drift TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/circuit/"><img src="tv-apps/launcher/circuit/thumb.png" width="180" alt=""><br>Circuit TV · 回路</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/aster/"><img src="tv-apps/launcher/aster/thumb.png" width="180" alt=""><br>Aster TV · 星轨</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/nova/"><img src="tv-apps/launcher/nova/thumb.png" width="180" alt=""><br>Nova TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/puretv/"><img src="tv-apps/launcher/puretv/thumb.png" width="180" alt=""><br>PlayLink Launcher</a></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
  </tr>
</table>

### 应用-影音（7）

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/opera/"><img src="tv-apps/apps/opera/thumb.png" width="180" alt=""><br>梨园 TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/bilibili/"><img src="tv-apps/apps/bilibili/thumb.png" width="180" alt=""><br>BiliTV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/cctv/"><img src="tv-apps/apps/cctv/thumb.png" width="180" alt=""><br>CCTV Live</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/hifini/"><img src="tv-apps/apps/hifini/thumb.png" width="180" alt=""><br>HIFINi TV</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/webtv/"><img src="tv-apps/apps/webtv/thumb.png" width="180" alt=""><br>WebTV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/shortvideo/"><img src="tv-apps/apps/shortvideo/thumb.png" width="180" alt=""><br>ShortVideo TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/meow/"><img src="tv-apps/apps/meow/thumb.png" width="180" alt="猫窝 Meow"><br>猫窝 Meow</a></td>
    <td align="center" valign="top" width="207"></td>
  </tr>
</table>

<!-- resource-index:end -->

<p align="center"><img src="reference/docs/branding/game-divider.png" width="100%" alt=""></p>

<a id="games"></a>
<a id="featured-tv-games"></a>
<a id="手柄游戏专用目录"></a>

## 游戏专栏

在 PlayLink 的「游戏 → 线上游戏」中点击封面即可游玩，支持离线的游戏会在首次打开时下载。用「部署到电视」可将目录中的游戏安装到已连接的电视。在 0.10.3 的「本地游戏」可登记自制网页游戏的名称和封面，通过游戏 MCP 测试手柄，再从卡片将游戏打包安装到电视。[开发者接入说明](desktop/docs/mcp.md) · [电脑游玩与电视部署](reference/docs/guide/README.md#从网页游戏准备电视-apk) · [游戏工程与独立安装包](reference/joystick-games/README.md)

支持存档的游戏可将进度保存在本机，下次用同一浏览器或应用打开时即可读档。

游戏手柄统一通过 PlayLink Wi-Fi 手柄协议接入。自制手柄或软件客户端也可以按该协议通过 TCP Socket 发送按键。[手柄协议说明](playlink-joystick/README.md#游戏-app-接入-playlink-wi-fi-手柄)

<!-- game-index:start -->

**61 款游戏**

[竞速与体育（20）](#controller-racing) · [动作、角色扮演与探索（15）](#controller-action) · [飞行模拟（1）](#controller-flight) · [平台、弹幕与街机（8）](#controller-arcade) · [策略、塔防与卡牌（4）](#controller-strategy) · [解谜与益智（13）](#controller-puzzle)

<a id="controller-racing"></a>

### 竞速与体育（20）

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/neon-rush/tv.html"><img src="game-library/web/neon-rush/thumb.png" width="180" alt=""><br>霓虹飞车</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/used-car-racing/tv.html"><img src="game-library/web/used-car-racing/thumb.png" width="180" alt=""><br>极品二手车</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/backroad-rally/tv.html"><img src="game-library/web/backroad-rally/thumb.png" width="180" alt=""><br>乡野拉力</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/ponpoko-kart/tv.html"><img src="game-library/web/ponpoko-kart/thumb.png" width="180" alt=""><br>狸猫卡丁车</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/night-racer/tv.html"><img src="game-library/web/night-racer/thumb.png" width="180" alt=""><br>夜行赛车 Night Racer</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/penguintrack/tv.html"><img src="game-library/web/penguintrack/thumb.png" width="180" alt=""><br>企鹅雪道</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/last-track/tv.html"><img src="game-library/web/last-track/thumb.png" width="180" alt=""><br>末路战车</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/dirt-crown/tv.html"><img src="game-library/web/dirt-crown/thumb.png" width="180" alt=""><br>尘土王冠</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/turbo-kart-rush/tv.html"><img src="game-library/web/turbo-kart-rush/thumb.png" width="180" alt=""><br>涡轮卡丁车冲刺</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/kart-rush/tv.html"><img src="game-library/web/kart-rush/thumb.png" width="180" alt=""><br>卡丁狂飙</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/kart-royale/tv.html"><img src="game-library/web/kart-royale/thumb.png" width="180" alt=""><br>海湾卡丁车</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/qq-speed/tv.html"><img src="game-library/web/qq-speed/thumb.png" width="180" alt=""><br>QQ 飞车</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/turbo-kart-rally/tv.html"><img src="game-library/web/turbo-kart-rally/thumb.png" width="180" alt=""><br>涡轮卡丁拉力赛</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/dolmus/tv.html"><img src="game-library/web/dolmus/thumb.png" width="180" alt=""><br>伊斯坦布尔小巴</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/horizon-drive/tv.html"><img src="game-library/web/horizon-drive/thumb.png" width="180" alt=""><br>地平线驾驶</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/lujiazui-drive/tv.html"><img src="game-library/web/lujiazui-drive/thumb.png" width="180" alt=""><br>陆家嘴驾驶</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/maad-maxxing/tv.html"><img src="game-library/web/maad-maxxing/thumb.png" width="180" alt=""><br>狂野追逐</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/mini4wd-3d/tv.html"><img src="game-library/web/mini4wd-3d/thumb.png" width="180" alt=""><br>激斗四驱车</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/starry-nightrider/tv.html"><img src="game-library/web/starry-nightrider/thumb.png" width="180" alt=""><br>星夜骑行</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/tachyon-sprint/tv.html"><img src="game-library/web/tachyon-sprint/thumb.png" width="180" alt=""><br>超光速冲刺</a></td>
  </tr>
</table>

<a id="controller-action"></a>

### 动作、角色扮演与探索（15）

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/alien-shooter/tv.html"><img src="game-library/web/alien-shooter/thumb.png" width="180" alt=""><br>孤胆枪手 TV</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/cf-transport-ship/tv.html"><img src="game-library/web/cf-transport-ship/thumb.png" width="180" alt=""><br>运输船 · 穿越火线 3D</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/clawd-pop/tv.html"><img src="game-library/web/clawd-pop/thumb.png" width="180" alt=""><br>爆裂实验室 3D</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/operation-ironhold/tv.html"><img src="game-library/web/operation-ironhold/thumb.png" width="180" alt=""><br>铁垒行动</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/kindle/tv.html"><img src="game-library/web/kindle/thumb.png" width="180" alt=""><br>星球点灯人</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/nerd-of-duty/tv.html"><img src="game-library/web/nerd-of-duty/thumb.png" width="180" alt=""><br>账本保卫战</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/gogh-strike/tv.html"><img src="game-library/web/gogh-strike/thumb.png" width="180" alt=""><br>梵高突击</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/claude-of-tanks/tv.html"><img src="game-library/web/claude-of-tanks/thumb.png" width="180" alt=""><br>克劳德坦克</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/harbor-kitchen/tv.html"><img src="game-library/web/harbor-kitchen/thumb.png" width="180" alt=""><br>码头晚班</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/long-wind/tv.html"><img src="game-library/web/long-wind/thumb.png" width="180" alt=""><br>长风 · Long Wind</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/micro-wilds/tv.html"><img src="game-library/web/micro-wilds/thumb.png" width="180" alt=""><br>露境</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/saltline/tv.html"><img src="game-library/web/saltline/thumb.png" width="180" alt=""><br>盐线</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/thread-and-thimble/tv.html"><img src="game-library/web/thread-and-thimble/thumb.png" width="180" alt=""><br>针脚小径</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/valle-morta/tv.html"><img src="game-library/web/valle-morta/thumb.png" width="180" alt=""><br>死亡山谷</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/wildbrush/tv.html"><img src="game-library/web/wildbrush/thumb.png" width="180" alt=""><br>荒野之笔</a></td>
    <td align="center" valign="top" width="207"></td>
  </tr>
</table>

<a id="controller-flight"></a>

### 飞行模拟（1）

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/openaero-dfw/tv.html"><img src="game-library/web/openaero-dfw/thumb.png" width="180" alt=""><br>达拉斯飞行模拟</a></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
  </tr>
</table>

<a id="controller-arcade"></a>

### 平台、弹幕与街机（8）

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/nova-lancer/tv.html"><img src="game-library/web/nova-lancer/thumb.png" width="180" alt=""><br>新星枪骑兵</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/super-mario/tv.html"><img src="game-library/web/super-mario/thumb.png" width="180" alt=""><br>超级马里奥兄弟</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/jackal/tv.html"><img src="game-library/web/jackal/thumb.png" width="180" alt=""><br>赤色要塞</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/tank/tv.html"><img src="game-library/web/tank/thumb.png" width="180" alt=""><br>坦克大战</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/glup/tv.html"><img src="game-library/web/glup/thumb.png" width="180" alt=""><br>沼泽猫鱼</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/kaboom-arena/tv.html"><img src="game-library/web/kaboom-arena/thumb.png" width="180" alt=""><br>爆破竞技场</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/mechapede/tv.html"><img src="game-library/web/mechapede/thumb.png" width="180" alt=""><br>机甲蜈蚣</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/marti/tv.html"><img src="game-library/web/marti/thumb.png" width="180" alt=""><br>博斯普鲁斯海鸥</a></td>
  </tr>
</table>

<a id="controller-strategy"></a>

### 策略、塔防与卡牌（4）

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/emberbrood/tv.html"><img src="game-library/web/emberbrood/thumb.png" width="180" alt=""><br>余烬龙裔</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/lumenrift/tv.html"><img src="game-library/web/lumenrift/thumb.png" width="180" alt=""><br>光隙守望</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/starfall/tv.html"><img src="game-library/web/starfall/thumb.png" width="180" alt=""><br>星落舰队</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/emberwake/tv.html"><img src="game-library/web/emberwake/thumb.png" width="180" alt=""><br>长夜薪火</a></td>
  </tr>
</table>

<a id="controller-puzzle"></a>

### 解谜与益智（13）

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/tetris/tv.html"><img src="game-library/web/tetris/thumb.png" width="180" alt=""><br>俄罗斯方块</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/jewel/tv.html"><img src="game-library/web/jewel/thumb.png" width="180" alt=""><br>钻石方块</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/alchemists-lattice/tv.html"><img src="game-library/web/alchemists-lattice/thumb.png" width="180" alt=""><br>炼金方阵</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/story-thief/tv.html"><img src="game-library/web/story-thief/thumb.png" width="180" alt=""><br>灰斗篷山的故事大盗</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/bumble-basket/tv.html"><img src="game-library/web/bumble-basket/thumb.png" width="180" alt=""><br>蜜蜂果篮</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/starsling/tv.html"><img src="game-library/web/starsling/thumb.png" width="180" alt=""><br>星际弹弓</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/solder-and-rain/tv.html"><img src="game-library/web/solder-and-rain/thumb.png" width="180" alt=""><br>雨夜维修铺</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/oathstones/tv.html"><img src="game-library/web/oathstones/thumb.png" width="180" alt=""><br>誓约宝石</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/neon-arcana/tv.html"><img src="game-library/web/neon-arcana/thumb.png" width="180" alt=""><br>霓虹秘仪</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/atlas-of-ink/tv.html"><img src="game-library/web/atlas-of-ink/thumb.png" width="180" alt=""><br>墨绘地图集</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/starbase-spooky/tv.html"><img src="game-library/web/starbase-spooky/thumb.png" width="180" alt=""><br>幽灵空间站</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/sugarplum-drop/tv.html"><img src="game-library/web/sugarplum-drop/thumb.png" width="180" alt=""><br>糖梅落落</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/bloom-hop/tv.html"><img src="game-library/web/bloom-hop/thumb.png" width="180" alt=""><br>莲池跃蛙</a></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
  </tr>
</table>

<!-- game-index:end -->

### 游戏来源、作者与许可证

许可证按 PlayLink 收录的源码版本列出。对于由 ecojust / 桔子桑独立实现的已有作品，作者栏列出原作开发者，代码许可证适用于对应的 PlayLink 实现。游戏所用音乐、美术、字体和第三方库的授权见各游戏随附声明。

| 游戏 | 原仓库或发布页 | 作者 | 游戏代码许可证 |
| --- | --- | --- | --- |
| 霓虹飞车 | [ecojust/PlayLink / neon-rush](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/neon-rush) | ecojust / 桔子桑 | [MIT](game-library/web/neon-rush/playlink-licenses/game-LICENSE) |
| 极品二手车 | [ecojust/PlayLink / used-car-racing](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/used-car-racing) | ecojust / 桔子桑 | [MIT](game-library/web/used-car-racing/playlink-licenses/game-LICENSE) |
| backroad rally | [jason-c-dev/backroad-rally](https://github.com/jason-c-dev/backroad-rally) | jason-c-dev | [MIT](game-library/web/backroad-rally/playlink-licenses/game-LICENSE) |
| ぽんぽこカート | [tanuu5/ponpoko-kart](https://github.com/tanuu5/ponpoko-kart) | たぬ | [MIT](game-library/web/ponpoko-kart/playlink-licenses/game-LICENSE) |
| 夜行赛车 Night Racer | [zhuqipaopao-maker/night-racer-public](https://github.com/zhuqipaopao-maker/night-racer-public) | zhuqipaopao | [MIT](game-library/web/night-racer/playlink-licenses/game-LICENSE) |
| Penguintrack | [SilverNinja71/Penguin-Track](https://github.com/SilverNinja71/Penguin-Track) | SilverNinja71、Spear-Mace PVP Contributors | [MIT](game-library/web/penguintrack/playlink-licenses/game-LICENSE) |
| Last Track | [alexander-uspenskiy/LastTrack](https://github.com/alexander-uspenskiy/LastTrack) | Alexander Uspenskiy | [MIT](game-library/web/last-track/playlink-licenses/game-LICENSE) |
| Dirt Crown | [triptych/web-games-andrew / game-069](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-069) | Andrew Wooldridge | [MIT](game-library/web/dirt-crown/playlink-licenses/game-LICENSE) |
| Turbo Kart Rush | [bridge-mind/turbo-kart-rush](https://github.com/bridge-mind/turbo-kart-rush) | BridgeMind | [MIT](game-library/web/turbo-kart-rush/playlink-licenses/game-LICENSE) |
| Kart Rush | [stevkazt/kart-rush](https://github.com/stevkazt/kart-rush) | stevkazt | [未声明](game-library/web/kart-rush/playlink-licenses/game-NOTICE.md) |
| Kart Royale | [ryancampbell/kart-royale](https://github.com/ryancampbell/kart-royale) | Ryan Campbell | [MIT（根许可证），ISC（package.json）](game-library/web/kart-royale/playlink-licenses/game-NOTICE.md) |
| QQ 飞车 | [riba2534/claude-opus-5-5-demo / qq-speed](https://github.com/riba2534/claude-opus-5-5-demo/tree/54adc1fb64155f9dd7c1c90ecae7b8185ac540b8/qq-speed) | riba2534 | [ISC（package.json）](game-library/web/qq-speed/playlink-licenses/game-NOTICE.md) |
| Turbo Kart Rally | [bridge-mind/turbo-kart-rally](https://github.com/bridge-mind/turbo-kart-rally) | BridgeMind | [MIT](game-library/web/turbo-kart-rally/playlink-licenses/game-LICENSE) |
| Dolmuş | [Furkiozknn/dolmus](https://github.com/Furkiozknn/dolmus) | Furkiozknn | [MIT](game-library/web/dolmus/playlink-licenses/game-LICENSE) |
| Horizon Drive | [vuyp/horizon-drive](https://github.com/vuyp/horizon-drive) | vuyp | [未声明](reference/docs/guide/horizon-drive/README.md) |
| 陆家嘴驾驶 | [vuyp/horizon-drive](https://github.com/vuyp/horizon-drive) · [陆家嘴地图与场景](game-library/web/lujiazui-drive/) | vuyp（引擎）、PlayLink（场景）、OpenStreetMap 贡献者（地图） | [地图数据 ODbL 1.0](game-library/web/lujiazui-drive/map-attribution.txt) · [原游戏未声明](reference/docs/guide/horizon-drive/README.md) |
| MAAD MAXXING | [原作发布页](https://maad-maxxing.vercel.app/) | Andrew Blumson | [未声明](game-library/web/maad-maxxing/NOTICE.md) |
| Starry Nightrider | [原作发布页](https://starrynightrider.com/) | @ebbyamir | [未声明](game-library/web/starry-nightrider/NOTICE.txt) |
| Tachyon Sprint | [satyam-fp/race](https://github.com/satyam-fp/race) | satyam-fp | [未查到覆盖完整游戏的公开再分发许可证](game-library/web/tachyon-sprint/NOTICE.md) |
| 孤胆枪手 TV | [ecojust/PlayLink / alien-shooter](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/alien-shooter) | ecojust / 桔子桑 | [MIT](game-library/web/alien-shooter/playlink-licenses/game-LICENSE) |
| 运输船 · 穿越火线 3D | [riba2534/claude-opus-5-5-demo / cf-transport-ship](https://github.com/riba2534/claude-opus-5-5-demo/tree/54adc1fb64155f9dd7c1c90ecae7b8185ac540b8/cf-transport-ship) | riba2534 | [未声明](game-library/web/cf-transport-ship/playlink-licenses/game-NOTICE.md) |
| Clawd Pop 3D | [VibezZzCoder/clawd-pop](https://github.com/VibezZzCoder/clawd-pop) | VibezZzCoder / Clawd Pop 3D contributors | [MIT](game-library/web/clawd-pop/playlink-licenses/game-LICENSE) |
| Operation Ironhold | [StarKnightt/operation-ironhold](https://github.com/StarKnightt/operation-ironhold) | StarKnightt | [MIT](game-library/web/operation-ironhold/playlink-licenses/game-LICENSE) |
| KINDLE | [TonyDowney/kindle](https://github.com/TonyDowney/kindle) | Tony Downey | [MIT](game-library/web/kindle/playlink-licenses/game-LICENSE) |
| NERD OF DUTY | [sytaylor/nerd-of-duty](https://github.com/sytaylor/nerd-of-duty) | Fintech NerdCon / Matt Shumer | [MIT](game-library/web/nerd-of-duty/playlink-licenses/game-LICENSE) |
| Gogh Strike | [petergpt/gogh-strike](https://github.com/petergpt/gogh-strike) | Peter and Gogh Strike contributors | [MIT](game-library/web/gogh-strike/playlink-licenses/game-LICENSE) |
| Claude of Tanks | [Kevin-Liu-01/Claude-of-Tanks](https://github.com/Kevin-Liu-01/Claude-of-Tanks) | Kevin B. Liu | [MIT](game-library/web/claude-of-tanks/playlink-licenses/game-LICENSE) |
| 长风 · Long Wind | [jbang2004/long-wind](https://github.com/jbang2004/long-wind) | jbang2004 | [代码（MIT）](game-library/web/long-wind/LICENSE) · [Poly Haven 素材（CC0）、字体（OFL）及在线角色与动捕授权](game-library/web/long-wind/CREDITS.md) |
| Saltline | [Claude Artifact](https://claude.ai/artifact/2UXyB49DrVHFfhTMdNDFTA) | Claude Fable 5.2 / Felix Rieseberg | [未声明](game-library/web/saltline/NOTICE.md) |
| Valle Morta | [Leonxlnx/valle-morta](https://github.com/Leonxlnx/valle-morta) | Leonxlnx / Valle Morta contributors | [MIT](game-library/web/valle-morta/LICENSE.txt) · [音频逐项授权（CC0、CC BY 3.0 或 4.0）](game-library/web/valle-morta/assets/audio/CREDITS.md) |
| Wildbrush | [orbworlds/wildbrush](https://github.com/orbworlds/wildbrush) | Orb | [MIT](game-library/web/wildbrush/LICENSE.txt) |
| OpenAero DFW | [mutaaf/openaero-dfw](https://github.com/mutaaf/openaero-dfw) | Mutaaf Aziz | [MIT](game-library/web/openaero-dfw/playlink-licenses/game-LICENSE) |
| NOVA LANCER | [tanuu5/nova-lancer](https://github.com/tanuu5/nova-lancer) | たぬ | [MIT](game-library/web/nova-lancer/playlink-licenses/game-LICENSE) |
| Super Mario Bros. | [ecojust/PlayLink / super-mario](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/super-mario) | Nintendo | [MIT](game-library/web/super-mario/playlink-licenses/game-LICENSE) |
| Jackal | [ecojust/PlayLink / jackal](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/jackal) | Konami | [MIT](reference/joystick-games/jackal/README.md)（第三方素材保留原权利） |
| Battle City | [ecojust/PlayLink / tank](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/tank) | Namco | [MIT](reference/joystick-games/tank/README.md)（第三方素材保留原权利） |
| GLUP — Nila y el pez gato | [gavilanbe/glup](https://github.com/gavilanbe/glup) | gavilanbe | [MIT](game-library/web/glup/playlink-licenses/game-LICENSE) |
| Kaboom Arena | [janroudaut/kaboom-arena](https://github.com/janroudaut/kaboom-arena) | Jan Roudaut | [WTFPL v2](game-library/web/kaboom-arena/playlink-licenses/game-LICENSE) |
| Mechapede | [davbachman/Mechapede](https://github.com/davbachman/Mechapede) | David Bachman | [MIT](game-library/web/mechapede/playlink-licenses/game-LICENSE) |
| Martı · Seagull Run | [Furkiozknn/marti](https://github.com/Furkiozknn/marti) | Furkiozknn | [MIT](game-library/web/marti/playlink-licenses/game-LICENSE) |
| Emberbrood | [triptych/web-games-andrew / game-038](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-038) | Andrew Wooldridge | [MIT](game-library/web/emberbrood/playlink-licenses/game-LICENSE) |
| LUMENRIFT | [WhiteBlackGoose/Lumenrift](https://github.com/WhiteBlackGoose/Lumenrift) | WhiteBlackGoose / Claude | [CC0-1.0](game-library/web/lumenrift/playlink-licenses/game-LICENSE) |
| Starfall | [e01-ai/starfall](https://github.com/e01-ai/starfall) | Mike Luan | [MIT](game-library/web/starfall/playlink-licenses/game-LICENSE) |
| 长夜薪火 | [dylanslife.com](https://dylanslife.com/games/emberwake/) | Dylan | [原作未声明开源许可证](https://dylanslife.com/games/emberwake/) |
| Tetris | [ecojust/PlayLink / tetris](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/tetris) | Alexey Pajitnov | [MIT](game-library/web/tetris/playlink-licenses/game-LICENSE) |
| Magic Jewelry | [ecojust/PlayLink / jewel](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/jewel) | Hwang Shinwei | [MIT](game-library/web/jewel/playlink-licenses/game-LICENSE) |
| Alchemist's Lattice | [triptych/web-games-andrew / game-027](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-027) | Andrew Wooldridge | [MIT](game-library/web/alchemists-lattice/playlink-licenses/game-LICENSE) |
| The Story Thief of Greymantle | [triptych/web-games-andrew / game-044](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-044) | Andrew Wooldridge | [MIT](game-library/web/story-thief/playlink-licenses/game-LICENSE) |
| Bumble Basket | [triptych/web-games-andrew / game-058](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-058) | Andrew Wooldridge | [MIT](game-library/web/bumble-basket/playlink-licenses/game-LICENSE) |
| STARSLING | [triptych/web-games-andrew / game-102](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-102) | Andrew Wooldridge | [MIT](game-library/web/starsling/playlink-licenses/game-LICENSE) |
| Solder & Rain | [triptych/web-games-andrew / game-105](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-105) | Andrew Wooldridge | [MIT](game-library/web/solder-and-rain/playlink-licenses/game-LICENSE) |
| Oathstones | [triptych/web-games-andrew / game-108](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-108) | Andrew Wooldridge | [MIT](game-library/web/oathstones/playlink-licenses/game-LICENSE) |
| NEON ARCANA | [triptych/web-games-andrew / game-111](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-111) | Andrew Wooldridge | [MIT](game-library/web/neon-arcana/playlink-licenses/game-LICENSE) |
| Atlas of Ink | [triptych/web-games-andrew / game-123](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-123) | Andrew Wooldridge | [MIT](game-library/web/atlas-of-ink/playlink-licenses/game-LICENSE) |
| Starbase Spooky | [triptych/web-games-andrew / game-130](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-130) | Andrew Wooldridge | [MIT](game-library/web/starbase-spooky/playlink-licenses/game-LICENSE) |
| Sugarplum Drop | [triptych/web-games-andrew / game-078](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-078) | Andrew Wooldridge | [MIT](game-library/web/sugarplum-drop/playlink-licenses/game-LICENSE) |
| Bloom Hop | [zeveck/bloom-hop](https://github.com/zeveck/bloom-hop) | zeveck | [MIT](game-library/web/bloom-hop/playlink-licenses/game-LICENSE) |

## 交流与反馈

微信扫码加入 **PlayLink** 交流群，交流使用体验、反馈问题和分享应用。

<img src="reference/docs/community/playlink-wechat-qr.png" width="300" alt="PlayLink 微信交流群二维码">

二维码有效期至 **2026 年 12 月 8 日前**。如已过期，请通过 Issue 联系维护者更新。
