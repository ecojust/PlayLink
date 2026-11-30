# 陆家嘴驾驶 · Lujiazui Drive

[开始驾驶](https://ecojust.github.io/pureTV/games/lujiazui-drive/tv.html) · [低画质](https://ecojust.github.io/pureTV/games/lujiazui-drive/tv.html?q=low) · [English](https://ecojust.github.io/pureTV/games/lujiazui-drive/tv.html?lang=en)

![陆家嘴实玩画面](../../../../game-library/web/lujiazui-drive/thumb.png)

出生点位于世纪大道，车头朝向东方明珠。3.63 km 环线经过陆家嘴环岛、丰和路、滨江大道，再沿富城路回到塔群。沿途可以看到东方明珠、上海中心、金茂大厦和上海环球金融中心。暂停时的路线图以北为上，箭头标出车辆的实际位置和车头朝向。

## 驾驶

| 操作 | 键盘 | 标准手柄 | pureTV / 手机手柄 |
| --- | --- | --- | --- |
| 油门 | W / ↑ | RT / ↑ | ↑ |
| 刹车、停车后倒车 | S / ↓ | LT / ↓ | ↓ |
| 转向 | A、D / ←、→ | 左摇杆 / ←、→ | ←、→ |
| 手刹 | 空格 | A | A |
| 复位 | R | B | B |
| 自动驾驶 | P | X | X |
| 切换镜头 | C，或 1–6 | Y | Y |
| 暂停 / 继续 | Esc | Start | START |

按 4 可直接切换到驾驶席，V 打开拍照模式。通过原有设置可调整画质、天气与时间，体验同一路段的日照、雨天和夜景。车辆、驾驶物理、交通、镜头、发动机音效及控制器映射沿用仓库里的《地平线驾驶》。[原版与操作指南](../horizon-drive/README.md)

![从黄浦江回望东方明珠、金茂、环球金融中心与上海中心](skyline.jpg)

这张图在游戏拍照模式中从江面上方约 34 m 朝浦东拍摄。页首封面则在陆家嘴东路的车后拍摄，车头朝向世纪大道。

## 地图与离线包

地图包含 436 段地面道路、735 栋街区建筑、13 片绿地和 7 个专门建模的地标。路网、岸线和建筑位置采用 OpenStreetMap 数据。场景按米建模，车道宽度、路口转弯及地标外观为游戏化近似。地标模型与幕墙纹理由程序生成。下载后的游戏从本地读取地图、模型和音频。[地图来源与许可](../../../../game-library/web/lujiazui-drive/map-attribution.txt)

网页入口为 `game-library/web/lujiazui-drive/tv.html`，电视入口为 `android-entry.html`。从仓库根目录运行 `python3 tools/pc-games/sync-lujiazui-runtime.py --check` 可核对两个游戏共用的文件。原版驾驶运行时更新后，运行同一脚本并去掉 `--check` 即可重新生成城市离线包内的对应文件。

从仓库根目录运行 `node reference/docs/guide/lujiazui-drive/check-map.mjs` 可复核地图标定。按每 0.5 m 取样，包括车道中心和两侧车身，共 29,028 个位置均位于游戏路面上。

## 验证与性能

用游戏自带的车辆、悬架、轮胎、交通车和自动驾驶逻辑分别跑了晴天和暴雨。晴天有 6 辆交通车，暴雨有 10 辆。两次都完整绕行一圈再行驶 50 m，全程留在沥青路面，均无碰撞或复位。另测了持续给油撞向东方明珠基座，以及落入黄浦江后自动回到滨江大道。运行 `node tools/pc-games/qa/lujiazui-circuit.mjs` 可复核。[行车记录](driving-qa.json)

低画质按观看距离减少街灯、树冠和屋顶构件的绘制。沿环线 49 个驾驶视角里，平均每帧提交的静态街景从 132,809 个三角形降到 50,339 个。七个地标仍在各档画质下显示。城市几何构建期间的进程常驻内存增量中位数从 262.4 MiB 降到 107.5 MiB。[分档负载、构建基准与复测命令](mesh-profile.md)

在双核配额的 Linux 环境中，用 Chromium 156 和 Mesa llvmpipe 软件渲染分别打开改动前的《地平线驾驶》（`aff2c00`）和本次陆家嘴版本的网页入口。两次测量都采用低画质、晴天下午、追尾镜头、自动驾驶和 720 × 405 的实际渲染分辨率。预热 12 帧后取 35 个帧间隔。

| 软件渲染观测 | 原版地平线驾驶 | 陆家嘴驾驶 |
| --- | ---: | ---: |
| 平均每帧绘制调用 | 207 | 167 |
| 平均每帧三角形 | 1,905,173 | 790,991 |
| 帧耗时中位数 | 967 ms | 600 ms |
| 帧耗时 P95 | 1,983 ms | 2,433 ms |
| 平均帧率 | 0.99 fps | 1.17 fps |

这次短测中，城市版的典型帧用时较短，最慢一组帧用时较长。两款游戏在该软件渲染环境中都未达到流畅驾驶帧率。实体电视和独立显卡的帧率、实体手机和无线手柄的操作手感仍待实测。[浏览器输入与逐项测量记录](browser-qa.json) · [手机手柄协议测试](phone-qa.json)

浏览器验证中使用键盘实际完成了给油、复位、暂停及切换驾驶席，用模拟标准手柄验证了模拟量输入和断线暂停。手机测试用独立触屏浏览器接入项目的 Java WebSocket 房间，验证 START、斜向给油转向、松手回中、切换镜头与断线暂停。[低画质驾驶画面](driving.jpg)

从仓库根目录运行以下命令可复测。需安装 Chromium、Python Playwright 和带编译器的 JDK，并将最后一个参数换成本地的 org.json 20240303 JAR 路径。原版对照可将环境变量 `QA_WEB_ROOT` 指向 `aff2c00` 的 `game-library/web`。

```sh
python3 reference/docs/guide/lujiazui-drive/browser-check.py lujiazui-drive /tmp/lujiazui-browser.json --controls
python3 reference/docs/guide/lujiazui-drive/phone-check.py lujiazui-drive /tmp/lujiazui-phone.json --json-jar /path/to/json-20240303.jar
```
