# 长夜薪火 · Emberwake

PlayLink 将手柄按键映射到《长夜薪火》原有的键盘、鼠标和菜单操作。画面、角色、规则和设置由原作提供。[进入原作](https://dylanslife.com/games/emberwake/)

## 浏览器入口

从 PlayLink 游戏库进入即可使用手柄和存档。连接标准手柄并按任意键唤醒，标题画面按 A 选英雄，再按 A 开始。[直接游玩](https://ecojust.github.io/PlayLink/games/emberwake/tv.html)

如果选择在作者网站游玩，可通过用户脚本管理器安装同一份适配脚本。以前在作者网站保存的进度仍可在那里读取。GitHub Pages 的进度保存在当前浏览器的 PlayLink 网址下。[原作网站](https://dylanslife.com/games/emberwake/) · [作者站适配脚本](https://ecojust.github.io/PlayLink/games/emberwake/adapter.user.js)

从 PlayLink 打开游戏或用它准备电视 APK，均可使用手柄。管理器第一次准备游戏时从原站下载版本 `4243102677`，按[文件清单](../../../../tools/pc-games/emberwake-original.json)中的大小和 SHA-256 校验。电视上的手机手柄使用菜单里的房间二维码连接。

在线英雄对话需要在作者网站的对话面板填入自己的 DeepSeek API 密钥，并能连通该服务。管理器和电视的离线游戏环境限制外部 API 访问。

## 自动与手动存档

有效对局开始后每 **30 秒**自动保存一次，顶部在实际写入期间显示保存进度；失败会显示错误，不把内存中的临时检查点当作已写入磁盘。标题画面与未初始化、已结束的对局不会自动覆盖存档。

游玩时按 **Esc**（手柄 **START**）打开暂停面板，选择 **存档**。看到「是否存档」后选「是」会覆盖上一次存档，选「否」或按 Esc 会回到暂停面板。选择「继续」返回游戏。键盘 S 和 ↓ 都能向下移动。

角色倒下或营火熄灭时，游戏会自动回到本局最近一次自动或手动检查点。重新打开游戏后，也可以从标题画面继续已保存的进度。直接开始新游戏会按原作规则开局。存档保存在当前浏览器或客户端的本地数据中。

## 按键

| 操作 | 标准手柄、PlayLink 九键手柄和扫码手机 |
| --- | --- |
| 选择菜单项、确认 | 方向键或左摇杆移动选择，A 确认；滑块用左右方向键调节 |
| 行走 | 方向键或左摇杆 |
| 采集、攻击、营火互动 | 按住 A，对应原作的空格键 |
| 建造、制作、行囊 | B 打开建造，X 打开制作，轻按 Y 打开行囊 |
| 放置建筑 | 移动方向键或摇杆定位，A 放置，B 取消 |
| 点选场景或 HUD | 长按 Y 切换指针，方向键或左摇杆定位，A 左键，X 右键，B 退出指针模式 |
| 暂停或返回 | START 对应 Esc；菜单中也可用 B 返回 |

标准手柄另有快捷键。LB / RB 转动镜头，RT / LT / R3 依次对应技能一、二、三，L3 格挡，Select 提前入夜。九键手柄可用指针操作原作提供的屏幕按钮。

实际测试路径与设备范围见[输入验证](QA.md)。

## 自动存档验证

先按 `tools/pc-games/emberwake-original.json` 校验并准备原作的 `4243102677/` 目录（沿用 `web_projects.original_assets(..., include_entry=False)`，不需要未固定版本的首页）。浏览器验证使用 `desktop/` 的 Playwright 依赖和 Chromium，可通过 `CHROMIUM_PATH` 指定浏览器，然后执行：

```sh
node reference/docs/guide/emberwake/verify-checkpoint.mjs /absolute/original
node reference/docs/guide/emberwake/verify-autosave.mjs /absolute/original /absolute/qa-output
```

后一项从实际 `tv.html` 启动原作，通过键盘移动后检查 30 秒保存周期、IndexedDB 中的完整实体图、存储失败、重新打开后继续及手动存档。测试时钟只加速定时器，报告不作为设备帧率或实体手柄验收。
