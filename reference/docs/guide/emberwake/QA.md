# 《长夜薪火》原版输入验证

测试针对原站版本 `4243102677`。游戏库封面取自原站默认画质的实际开局画面，尺寸为 960×540。[封面](../../../../game-library/web/emberwake/thumb.png)

## 实际入口

| 路径 | 输入与观察结果 |
| --- | --- |
| 管理器桌面入口，纯键鼠 | 用鼠标选英雄、开局，按 D 后角色实际坐标改变。C 打开制作，鼠标关闭面板，Esc 暂停。原版三档画质及四个音量滑块均可见，鼠标选择低画质并继续游戏。游戏中无手柄遮挡。 |
| 管理器游戏 iframe，无线手柄快照 | 父页面按管理器的就绪、聚焦和消息协议转发输入。A 完成英雄选择与开局，方向键使角色移动，X 打开制作，B 返回，START 暂停并恢复。按住方向断开时原版收到松键事件；随后鼠标可打开建造菜单，英语入口可重新加载。 |
| 作者原站，标准手柄 | 标题初始化后注入适配脚本。模拟标准手柄按 A 选英雄、开局，方向键使角色移动，X 打开原版制作面板。全程未提供 pureTV 宿主接口。Chromium 逻辑视口为 640×360，设备像素比为 0.4。 |
| 电视入口，模拟标准手柄 | A 进入原版英雄选择并开局，START 暂停和恢复。轻按 Y 打开行囊，B 关闭；长按 Y 启用指针，A 在原版游戏画布触发点击。 |
| 打包后的电视入口，手机和 Wi-Fi 手柄 | 从 APK 读取电视资源，以 ZXing 解码屏幕配对码的数据进入真实 Java 房间。手机经 WebSocket 选英雄、开局、打开及关闭建造面板。断开手机后，Python 手柄 SDK 经回环 TCP 接入同一房间并用 B 打开原版建造面板。 |

管理器打包函数生成的 APK 通过 v2 签名验证。包内 362 个索引资产及其中 353 个作者文件逐项匹配。[联测报告](room-report.json) · [复验脚本](verify-room.py)

浏览器运行在 Linux 和 Chromium 156 上，桌面键鼠与管理器 iframe 回归使用 960×540 逻辑视口、设备像素比 0.4 及 Mesa 软件 WebGL。实体电视、手机、USB 和蓝牙手柄尚待实机验证。

## 浏览器复验

管理器首次准备本游戏时下载校验原作文件。也可在临时 HTTP 服务中保留相同的目录结构，放入入库的两个入口、手柄和宿主脚本，以及按清单获取的版本化游戏文件。运行时读取 `web/emberwake/original/4243102677/` 下的 353 个文件。清单另记录原站根入口 `index.html` 的校验值以备核对。[原作文件清单](../../../../tools/pc-games/emberwake-original.json)

从仓库根目录运行以下命令。URL 指向该服务的 `web` 根路径。需要 Python Playwright 和 Chromium。

```sh
EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 \
python3 reference/docs/guide/emberwake/verify-browser.py \
  --base http://127.0.0.1:8662/web --angle gl-egl --pixel-ratio 0.4 \
  --kind keyboard --kind desktop
```

脚本用原作自带的 `?debug` 只读观察坐标，所有输入经过游戏菜单、键盘、鼠标或适配层。另可选择 `--kind pad`、`--kind phone` 或 `--kind wifi`，独立复验浏览器标准手柄接口和 Android 宿主快照。

## 手动存档

GitHub Pages 部署 `3c858d1e` 后，在全新的 Chromium 配置中从游戏库卡片的网址直接进入。两个公开入口都在本站加载游戏，已逐项复核发布的 353 个原版运行文件。下列存档回归在公开页面通过。[公开入口](https://ecojust.github.io/pureTV/games/emberwake/tv.html) · [Pages 部署记录](https://github.com/ecojust/pureTV/actions/runs/46451205934)

在普通 `tv.html` 入口按住 S，角色按原版操作移动。Esc 打开暂停面板，其中的「存档」按钮在视口内且可点击。点击后出现「是否存档」，Esc 和「否」都能取消并返回暂停面板。回车确认后面板显示「已存档」。首回合取消后仍走原作的倒地、重生和薪火熄灭结算流程。次回合离开出生点存档，再移动并消耗火把。取消覆盖前后的 IndexedDB 记录摘要相同。角色饿死、薪火熄灭和刷新后点击「继续存档」三次都恢复到同一记录的位置、生命、背包火把、角色、地图节点和死亡计数。恢复后可继续移动。

为可重复地触发死亡，测试把饥饿伤害倒计时或营火余量设置在原作死亡判定前一刻。复验在全新浏览器上下文中进行，页面自行加载游戏和适配脚本。先用实际键鼠事件操作，刷新续玩之后才模拟标准手柄，检查 START 暂停、方向键选中存档、A 打开确认框及 B 取消。验证环境为 Linux Chromium 156，未接入实体设备。[浏览器回归脚本](verify-save.py)

```sh
EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 \
python3 reference/docs/guide/emberwake/verify-save.py https://ecojust.github.io/pureTV/games/emberwake/tv.html
```

两个不同种子的首夜战斗分别在六个敌人在场时存档。每份存档重复恢复两次，继续运行四秒后的模拟状态与从未中断的对照组相同，包括随机数进度和实体间引用。[状态回归脚本](verify-checkpoint.mjs)

```sh
node reference/docs/guide/emberwake/verify-checkpoint.mjs /path/to/emberwake/original
```

管理器生成的本地测试 APK 共 4,951,556 字节，已校验 v2 签名、包内存档脚本及其余 361 项索引资产。353 个原版运行文件的校验值保持一致。
