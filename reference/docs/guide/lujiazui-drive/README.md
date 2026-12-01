# 陆家嘴驾驶 · Lujiazui Drive

[开始驾驶](https://ecojust.github.io/PlayLink/games/lujiazui-drive/tv.html) · [低画质](https://ecojust.github.io/PlayLink/games/lujiazui-drive/tv.html?q=low) · [English](https://ecojust.github.io/PlayLink/games/lujiazui-drive/tv.html?lang=en)

![从世纪大道驶向明珠环的游戏画面](driving.jpg)

出生点位于世纪大道，车头朝向东方明珠。3.63 km 环线经过陆家嘴环岛、丰和路、滨江大道，再沿富城路回到塔群。沿途可以看到东方明珠、上海中心、金茂大厦和上海环球金融中心。暂停时的路线图以北为上，箭头标出车辆的实际位置和车头朝向。

## 驾驶

| 操作 | 键盘 | 标准手柄 | PlayLink / 手机手柄 |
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

这张图在游戏拍照模式中从江面上方约 46 m 朝浦东拍摄。页首画面来自世纪大道驶近明珠环时的追尾镜头。

## 地图与离线包

地图包含 436 段地面道路、735 栋街区建筑（其中 21 组另有 34 个独立塔身、连桥等体块）、13 片绿地和 7 个专门建模的地标。路网、岸线和建筑位置采用 OpenStreetMap 数据。场景按米建模，车道宽度、路口转弯及地标外观为游戏化近似。地标模型与幕墙纹理由程序生成。下载后的游戏从本地读取地图、模型和音频。[地图来源与许可](../../../../game-library/web/lujiazui-drive/map-attribution.txt)

从滨江大道回望浦东，能看到东方明珠的三条斜撑和两层玫瑰色观景球。上海中心的圆角三角形幕墙向上旋转 120°，金茂大厦沿十字形平面逐层退台，环球金融中心顶部 432 至 476 米之间留有梯形开口。国金中心双塔采用各自的底面轮廓，国际会议中心沿江岸展开，两端的玻璃球大小不同。[地标比例参考 · IsanaNao/3d_city](https://github.com/IsanaNao/3d_city/blob/5713aaa4a7e39ff41b531e6b17be37fdc25e21b4/src/world/landmarks.js)

中银大厦的 226 米塔身由独立轮廓从裙房上升起。上交所两翼之间的连桥下方可以看穿。另有 241 栋街区建筑按 OSM 编号匹配用途，住宅窗洞、商业窗带和办公幕墙采用不同的开窗比例。缺少资料的楼高按楼层或体量估算，立面细节由程序近似。[街区用途参考 · contione/shanghai-3d-city](https://github.com/contione/shanghai-3d-city/blob/4b7afde05da122e0400545240e2b0233cc9b6a9d/public/data/lujiazui.json)

### 明珠环与震旦国际大楼

从世纪大道驶入陆家嘴环岛，车辆先从明珠环东侧桥面下方通过，再从另一侧驶向丰和路。桥模型根据 OSM 的内外边界和相连的步行路径生成，保留中央开口、伸向国金中心的连廊和通往街边的楼梯、扶梯。中央绿岛沿 OSM 草地边界修建，低矮的弧形花床按现场照片近似。建成报道给出的中心线直径为 117.5 米，桥宽 9.7 米，桥下净高至少 5.7 米。模型的桥面标高取 7.8 米，引桥坡度及桥墩位置为近似。[桥体测绘](https://www.openstreetmap.org/relation/7531745) · [建成报道](https://www.chinanews.com.cn/df/2013/01-14/4485607.shtml) · [现场照片](https://www.amusingplanet.com/2012/12/circular-pedestrian-bridge-in-lujiazui.html?m=1)

![明珠环桥面、中央开口和通往街边的出入口](skywalk.jpg)

沿江的震旦国际大楼采用独立的弧面金色幕墙。塔冠下方的深色设备窗带横贯江侧立面，上方可见红色「震旦」题字。弧面与塔冠按两个 OSM 轮廓建模，立面纹理在游戏本地生成。[游戏近景](aurora.jpg) · [建筑照片](https://commons.wikimedia.org/wiki/File:Aurora_Plaza.jpg)

网页入口为 `game-library/web/lujiazui-drive/tv.html`，电视入口为 `android-entry.html`。从仓库根目录运行 `python3 tools/pc-games/sync-lujiazui-runtime.py --check` 可核对两个游戏共用的文件。原版驾驶运行时更新后，运行同一脚本并去掉 `--check` 即可重新生成城市离线包内的对应文件。

从仓库根目录运行 `node reference/docs/guide/lujiazui-drive/check-map.mjs` 可复核地图标定。按每 0.5 m 取样，包括车道中心和两侧车身，共 29,028 个位置均位于游戏路面上。

## 验证与性能

用游戏自带的车辆、悬架、轮胎、交通车和自动驾驶逻辑分别跑了晴天和暴雨。晴天有 6 辆交通车，暴雨有 10 辆。两次都完整绕行一圈再行驶 50 m，全程留在沥青路面，均无碰撞或复位。另测了持续给油撞向东方明珠基座，以及落入黄浦江后自动回到滨江大道。运行 `node tools/pc-games/qa/lujiazui-circuit.mjs` 可复核。[行车记录](driving-qa.json)

低画质按观看距离减少桥栏细件、街灯、树冠、入口和屋顶构件的绘制。同一组 49 个驾驶视角中，0.1.2 平均每帧提交 59,832 个静态街景三角形、52 个绘制批次；0.1.1 为 55,472 个三角形、47 个批次。七个地标在各档画质下均显示。[分档负载、构建基准与复测命令](mesh-profile.md)

以下是首次发布时的浏览器对照记录。在双核配额的 Linux 环境中，用 Chromium 156 和 Mesa llvmpipe 软件渲染分别打开改动前的《地平线驾驶》（`aff2c00`）和本次陆家嘴版本的网页入口。两次测量都采用低画质、晴天下午、追尾镜头、自动驾驶和 720 × 405 的实际渲染分辨率。预热 12 帧后取 35 个帧间隔。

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
