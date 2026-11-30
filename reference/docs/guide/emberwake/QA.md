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
