# 激斗四驱车 3D · 1.0.0 验证

[游戏工程](../../../../game-library/web/mini4wd-3d/README.md) · [实际游玩截图](reports/cover-1280.png) · [双人分屏](reports/split-1280.png)

## 本次交付

基于桔子桑 MIT 许可的 GameLink《激斗四驱车》，保留冲撞、八关战役、三种车型、地形、道具和十击破对战规则。改为倾斜透视、标准光照材质、阴影、实体车轮/导轮及立体地形。本地单/双人独立运行，双人分屏，接入 PlayLink 共享手柄 SDK。无需原站 P2P 房间；本版本没有保留跨互联网 P2P 联机。

游戏入口、目录封面和 14 个本地文件的收据见 [assets.json](reports/assets.json)。`thumb.png` 与正常操作捕获的 `cover-1280.png` 是同一张图，未摆放角色、修改模型状态或强制胜利。

## 已执行的验证

| 检查 | 结果与范围 |
| --- | --- |
| 规则测试 | 12 项通过：侧撞、车头护甲、墙体伤害、草地/油污、拾取、八关与失败、加入玩家、输入校验、终局冻结、对战胜负及确定性 |
| 桌面浏览器 | [13 项通过](reports/browser.json)：正常键盘开局和驾驶、刹车、暂停、镜头、失焦、存档、双标准手柄菜单与分屏、断线保留另一席、尺寸与错误检查 |
| 原生接口模拟 | [8 项通过](reports/host-browser.json)：安卓入口、Wi-Fi/手机快照输入、非默认端口、系统暂停、网络变化、GPU 丢失/恢复、原生与 Gamepad API 双路 START 去重 |
| 最终布局 | [1280×720、960×540、720×480](reports/layout.json) 均无页面水平溢出；面板在屏内，保存提示没有覆盖连接信息 |
| 目录与 SDK | 61 款的中文入口、SDK 与哈希检查通过；安卓精简目录生成/检查通过；原有 60 款记录及共享资源完整不变 |
| 发布工具回归 | `test_web_projects.py` 7 项、`test_web_index.py` 1 项通过 |

在英文系统及旧 `?lang=en` 参数下确认游戏界面为简体中文。人工查看了菜单、真实游玩、双人分屏、小屏暂停与最终布局截图。小屏菜单内容较多时面板内部可滚动：960×540 的 scrollHeight/clientHeight 为 455/438，720×480 为 455/378；关键按钮可通过键盘/手柄聚焦并滚动进入可见区域。连接前后画布边界保持不变。

测试浏览器为 Linux Chromium，使用软件 WebGL。结果不代表真实设备帧率。`physicalTvTested: false`、`physicalPhoneTested: false`、`physicalControllerTested: false`；手机二维码仅验证宿主信息的显示与收起，使用不可扫描的占位图，没有声称完成真机扫码。Wi-Fi 与手机验证通过真实共享 SDK 消费模拟原生快照，不等同于实体验证 TCP 发现、握手或手机网络连接。

没有构建或发布该游戏的正式签名 APK；电视按现有网页工程路径由管理器准备。

## 失败记录与复验边界

- 最初移植原测试时 6/7 通过。原草地测试坐标 `(18,15)` 紧邻树体，触发碰撞，使速度比较失败。改用明确的无障碍草地 `(20,17)` 并断言地形后通过；未修改游戏规则。初始夹具保留于 `tools/mini4wd-3d/archive/model-initial.test.mjs`。
- 首轮宿主检查前 5 项通过，但车辆在合作局中正常损坏，导致 GPU 检查等待 `pause` 超时。[失败报告](reports/host-browser-attempt1.json)、[实际结束画面](reports/host-failure-attempt1.png)与 `tools/mini4wd-3d/archive/host-browser-attempt1.mjs` 保留。第二轮通过正常菜单选择具有复活规则的单人对战，再执行相同宿主与 GPU 检查，8 项全部通过。没有改变游戏内部状态。
- 桌面检查后补充了原生 START 去重，专门由宿主检查覆盖；暂停提示改为正常布局流，最终三个尺寸重新检查并截图。未将旧截图当作该布局修复的证据。
- 全库 `update-library-catalog.py` 在基线 `36c315c` 已存在问题：`cozy-kitchen/` 的 73 个文件没有 `game-config.json`，未进入原 60 款目录，却被全库资源扫描要求登记。本次不改动该游戏。在临时库保留全部既有受管游戏和新增游戏，排除这一未登记目录，用原生成器生成并 `--check`；复制结果前断言旧 60 条与 `groups/shared/version/gameLanguage` 完全相同。验证的是受管目录，不声称全库扫描已修复。

## 重现

仓库根目录运行：

```sh
node --test tools/mini4wd-3d/model.test.mjs
python3 -m http.server 8765 --directory game-library/web
# 另开终端；需要 Node.js、Playwright 和 Chromium
node tools/mini4wd-3d/browser.mjs
node tools/mini4wd-3d/host-browser.mjs
node tools/mini4wd-3d/layout.mjs
python3 tools/pc-games/verify_game_sdk.py
python3 android/tools/sync-catalog.py --check
```

浏览器脚本支持 `CHROMIUM_PATH`、`PLAYLINK_BASE_URL`、`MINI4WD_QA_OUTPUT`。复跑时输出到新的目录，避免覆盖已归档证据。所有游戏状态观察使用只读深拷贝 `window.__mini4wd`；输入由键盘、标准 Gamepad API 模拟器或原生输入快照送入。

若全库生成仍受上述未登记目录影响，可在仓库外临时复制 `game-library/`（游戏文件可用硬链接，`web/catalog.json` 与 `web/playlink-gamepad.js` 必须单独复制），仅从临时副本排除 `web/cozy-kitchen/`，再运行：

```sh
python3 tools/pc-games/update-library-catalog.py --library /absolute/path/to/temporary-library
python3 tools/pc-games/update-library-catalog.py --library /absolute/path/to/temporary-library --check
```

复制回仓库前必须核对其他游戏清单不变；不能删除真实源目录或静默省略已经登记的游戏。

## 公开发布

- [在线试玩](https://ecojust.github.io/PlayLink/games/mini4wd-3d/tv.html?v=1.0.0)
- 实现 [PR #221](https://github.com/ecojust/PlayLink/pull/221) 已合入 master；冻结游戏实现 `6c5b345c3d5ab6b35b3ea83689f430d1c574e7bc`。
- Pages 发布提交 `9803c77bd02a63ec47e160e2367148cd7bd5a08a`；[部署任务 47543935568](https://github.com/ecojust/PlayLink/actions/runs/47543935568) 成功。
- 重新下载游戏的 14 个文件及共享手柄 SDK，15 个文件的大小和 SHA256 全部符合冻结收据，公开首页已包含游戏卡片：[资源核验](reports/publication.json)。
- 从公开入口以正常键盘开局和驾驶，无 JavaScript/HTTP 错误：[线上检查](reports/published-browser.json)、[线上画面](reports/published-1280.png)。
- 复查命令：`python3 tools/mini4wd-3d/verify-public.py`、`node tools/mini4wd-3d/published.mjs`。线上哈希检查成功不替代实体设备验收。
