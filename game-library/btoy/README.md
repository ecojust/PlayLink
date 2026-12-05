# 哔哩哔哩小玩具（btoy）游戏来源库

用于发现、审核并逐步接入哔哩哔哩小玩具中适合 PlayLink 手柄的游戏。

**当前是来源审核目录，不是已适配的可玩游戏库。** 广场的 `GAME` 分类没有手柄或键盘支持字段，不能凭游戏名称、分类或播放量判断兼容性。当前官方协议存在独家运营限制，尚未取得覆盖 PlayLink 的书面授权，因此可发布清单 `catalog.json` 为空；没有新增客户端卡片、外链、嵌入页或游戏资源副本。依据与解除条件见 [RIGHTS.md](RIGHTS.md)。

## 文件

| 文件 | 用途 |
| --- | --- |
| `inventory.json` | 广场 GAME 分类的全量分页发现快照，只保留作品 ID、原名、发布者、版本等审核元数据；所有条目的手柄状态都是 `unreviewed` |
| `catalog.json` | 已通过授权、适配与游玩验收的发布清单，当前 0 款；未接入客户端加载路径 |
| `sync.py` | 使用公开 API 更新发现快照，不下载游戏代码、不生成游戏入口，也不自动改变审核结论 |
| `test_sync.py` | 分页、错误处理、元数据校验与旧快照保护的离线回归 |
| [VERIFICATION.md](VERIFICATION.md) | 本轮真实来源快照、离线测试及线上总数漂移拒绝写入的结果 |

快照中的发布者是平台 `user_info` 的署名，不代表已经核实其拥有游戏全部素材的权利。数字 ID 保存为字符串，避免 JavaScript 大整数精度丢失。快照不保存具体游戏的游玩链接或封面，不用于向玩家展示候选游戏。

## 同步与验证

在仓库根目录运行（Python 3.10+，仅标准库）：

```sh
python3 game-library/btoy/sync.py
python3 -m unittest discover -s game-library/btoy -p 'test_*.py'
```

可用 `--output /absolute/path/inventory.json` 输出到临时目录，审核差异后再更新仓库快照。请求失败或分页不完整时不能把旧快照覆盖成一个看似完整的列表。具体参数见 `python3 game-library/btoy/sync.py --help`。

公开分页接口不是事务快照；`complete` 只描述本轮采集是否与响应数量相符，不表示收录了平台历史上、私有或未来新增的所有作品，更不表示这些游戏适合手柄。首次调查的单次总数为 5,838；随后完整分页采集为 117 页、5,839 个唯一作品。以提交的 `inventory.json` 时间和计数为准。

## 一款游戏进入发布清单的条件

1. 记录具体作品 ID、版本、原作者和来源；取得适用于该版本及 PlayLink 分发/运营方式的平台书面同意，核对游戏代码、音乐、美术等第三方内容的条件。无法确认、明确禁止或仅限原平台使用的作品保持阻塞。
2. 检查真实游戏入口和输入逻辑。记录原生 Gamepad 支持或逐键映射方案；仅发现 `keydown` / `getGamepads` 字样不能视为通过。鼠标瞄准、拖拽、触屏、登录或联网依赖须逐款核实。
3. 在独立适配层对接现有 `playlink-joystick/playlink-gamepad.js`，保留原版画面、玩法与键鼠输入；验证开始、移动、主要动作、暂停、重开、输入取消及手柄断开。需要鼠标完成核心流程且没有已验证替代方式的游戏不能标为手柄可玩。
4. 从实际发布入口分别验证键鼠、USB/蓝牙手柄、Wi-Fi 手柄和电视扫码手机，保留可复查的输入与画面证据。模拟测试和实机测试分开记录；未测设备须标注 `physicalTvTested: false` / `physicalPhoneTested: false`。
5. 保存资源大小和 SHA256、原作署名、授权依据、适配映射及验证记录后，才登记为可发布。上游版本更新后重新审核资源与输入，不自动继承旧版本结论。

## 与现有客户端对接

当前桌面、电视打包和安卓客户端读取的是 `game-library/web/catalog.json`，并要求 `web/<id>/` 下的资源路径。**仅新增本目录不会让客户端获得新游戏。**

解除授权阻塞后，每款通过验收的作品使用稳定 ID `btoy-<作品数字ID>`，准备兼容现有加载格式的 `game-library/web/<id>/`：原作资源、`game-config.json`、`tv.html`、`android-entry.html`、实际游玩截图 `thumb.png` 与独立适配层。将原名、作者及可核对来源登记到 `tools/pc-games/game-credits.json`，然后按现有工具更新发布目录：

```sh
python3 tools/pc-games/update-library-catalog.py
python3 tools/pc-games/update-library-catalog.py --check
python3 android/tools/sync-catalog.py
python3 android/tools/sync-catalog.py --check
```

审核资料留在 `btoy/`；可运行资产沿用 `web/` 协议，以免给现有客户端登记无法加载或无法接收手柄输入的外站地址。游戏发布后同步本目录的已验证清单；来源快照不直接参与网站、客户端或 APK 发布。
