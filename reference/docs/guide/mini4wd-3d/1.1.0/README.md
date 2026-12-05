# 激斗四驱车 · 1.1.0 车辆模型

[游戏工程](../../../../../game-library/web/mini4wd-3d/README.md) · [1.0.0 规则与输入验收](../README.md)

## 模型更新

按用户指定的 [Turbo Kart Rush](https://ecojust.github.io/PlayLink/games/turbo-kart-rush/tv.html) 参考，移植 BridgeMind 在 `6c0456c7642447eae29e0832e7e542fec07ec07d` 的程序化卡丁车建模。新增 `vehicle-models.js` 保留原 MIT 版权与许可；[来源收据](../../../../../game-library/web/mini4wd-3d/source.json)记录原文件 SHA256 和大小。

车辆具有收窄倒角车壳、分层侧舱、圆胎肩与胎面、五辐轮毂、开放座舱、桶椅/方向盘/头盔车手、尾翼端板、发动机与双排气。适配三种车型与蓝/黄玩家颜色，沿用四驱车导轮；轮胎转动、前轮转向、方向盘和车手倾身随实际行驶变化。静态零件按材质合并，使用现有本地 Three.js 0.160.1，没有新增网络资产或运行时依赖。

更新限于车辆呈现、版本、封面、来源和目录。`simulation.js`、`game.js`、输入 SDK、场景和镜头保持原实现，八关合作与十击破对战规则不变。1.0.0 的既有报告全部保留；本版渲染截图及资源收据使用独立目录。

## 验收与发布

独立美术场景的 [车头近景](reports/art-review/front-detail.png)、[车尾近景](reports/art-review/rear-detail.png) 与 [三车型](reports/art-review/three-models.png) 已检查：圆润车壳、橡胶胎面、金属轮毂、座舱和排气管可区分。它们是模型检视图，不能作为实际游玩或手柄测试证据。每车 6,434 三角形、23 个网格；重复销毁三车后，几何体/纹理计数恢复到场景基线，详见 [原始报告](reports/art-review/art-review.json)。

| 检查 | 结果与证据 |
| --- | --- |
| 规则 | [12 项通过](reports/model.tap)；[模拟、会话、SDK、页面与样式的字节比对](reports/unchanged.json)确认旧行为代码未改 |
| 桌面入口 | [13 项通过](reports/browser.json)，包括正常键盘驾驶、暂停、双软件标准手柄独立驾驶、断线恢复及 1280/960/720 尺寸 |
| 宿主与 GPU | [8 项通过](reports/host-browser.json)：原生 Wi-Fi/手机快照、系统暂停、网络变化、GPU 丢失/恢复、USB 双路 START 去重 |
| 三车型 | [首轮记录](reports/vehicles-browser.json)中三款均完成正常菜单选择、行驶与刹车；双人部分首轮因测试路线撞树未通过；[仅重跑双人部分后通过](reports/split-retry/vehicles-browser.json)，1280/960 两尺寸均无溢出 |
| 目录与打包 | [仅本款记录更新](reports/catalog.json)，其余 60 款及共享资源不变；15 个游戏文件与 SDK 的 staging 字节匹配 [收据](reports/assets.json)，SDK 与安卓目录检查通过，发布工具 8 项回归通过 |

人工查看了 [实际游玩封面](reports/cover-1280.png)、三车型、[1280 双手柄合作](reports/split-1280.png)和 [960 双手柄合作](reports/split-960.png)等截图。画面保持简体中文，蓝/黄识别色、轮廓、车头尾与座舱可见。`thumb.png` 与正常游玩的 `boomerang-1280.png` / `cover-1280.png` 完全相同；没有用美术检视图替代封面。

首轮三车型检查的双人部分让 2P 从起点一直向下，正常撞上树体，未达到预期位移而超时。保留 [原脚本](../../../../../tools/mini4wd-3d/archive/vehicle-browser-attempt1.mjs)、原报告和 [失败画面](reports/vehicles-failure.png)；仅把 2P 路线改成向右驶过空旷地带，未改游戏或内部状态。首轮 `battle-dragon-1280.png` 在截图时车辆正常损坏，不能作为可见模型证据；`battle-dragon-960.png` 中车辆已正常复位，外观结合独立美术图及双人重测核对。详见 [独立审查](review.md)。

双人路线重测未复跑已通过的三款单人流程，生产资产 SHA256 与首轮一致。独立车模近景用于检查车尾排气等细节；实际游戏中树冠会按正常遮挡关系覆盖车辆，例如双人重测的 2P 停车位置。宿主/GPU 检查全部通过。[PR #223](https://github.com/ecojust/PlayLink/pull/223) 已合并；冻结实现 `fa9fbdc4f5873a74c02ff6a24acde18e381fa6b9`，已核对 master `9e11b613f7915e6d59c19b43073d931085a13d67` 中的游戏、工具及证据一致。

浏览器运行于 Linux Chromium 软件 WebGL。`physicalTvTested: false`、`physicalPhoneTested: false`、`physicalControllerTested: false`；软件结果不代表真实设备帧率或实体扫码。此次没有构建或发布正式签名 APK。

## 重现

从仓库根目录启动 `python3 -m http.server 8765 --directory game-library/web`。在新输出目录运行，避免覆盖已归档报告：

```sh
MINI4WD_QA_OUTPUT=/absolute/new/report-dir node tools/mini4wd-3d/vehicle-browser.mjs
MINI4WD_QA_OUTPUT=/absolute/new/report-dir node tools/mini4wd-3d/browser.mjs
MINI4WD_QA_OUTPUT=/absolute/new/report-dir node tools/mini4wd-3d/host-browser.mjs
MINI4WD_VEHICLE_SCOPE=split MINI4WD_QA_OUTPUT=/absolute/new/split-dir node tools/mini4wd-3d/vehicle-browser.mjs
```

浏览器检查通过正常菜单、键盘、标准 Gamepad API 模拟器或原生输入快照操作，不写入战斗状态。近景美术检视若单独构建车模，会明确标注，不能代替正常游玩证据。

受管目录生成沿用 [1.0.0 已记录的临时库步骤](../README.md#失败记录与复验边界)，仅排除基线中没有游戏配置且未登记的 `cozy-kitchen`，不改该目录或全库工具；复制目录前比较其余游戏与共享资源完全不变。

## 公开发布

- [1.1.0 试玩](https://ecojust.github.io/PlayLink/games/mini4wd-3d/tv.html?v=1.1.0)。
- Pages 发布提交：`8970c7cd073e4cb45d2348de346e110947ff9c23`，仅更新本款的六个新增/变更文件，共享 SDK 与其他游戏保持原样。
- [部署任务 47545642941](https://github.com/ecojust/PlayLink/actions/runs/47545642941) 成功；[任务收据](reports/deployment.json)。
- [16 个公开资源核验](reports/publication.json)全部通过：15 个游戏文件及共享 SDK 的大小/SHA256 与冻结收据完全一致，公开游戏卡片存在。
- 从 [公开入口](https://ecojust.github.io/PlayLink/games/mini4wd-3d/tv.html?v=1.1.0)正常键盘开局、加速和驾驶通过，无 JavaScript/HTTP 错误；[线上报告](reports/published-browser.json)、[线上实玩画面](reports/published-1280.png)。
- 复核公开文件：`MINI4WD_QA_OUTPUT=reference/docs/guide/mini4wd-3d/1.1.0/reports python3 tools/mini4wd-3d/verify-public.py`；复测浏览器时用新输出目录，并设置 `MINI4WD_PUBLIC_URL=https://ecojust.github.io/PlayLink/games/mini4wd-3d/tv.html?v=1.1.0`。
