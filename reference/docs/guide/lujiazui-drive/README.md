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

## 地图与离线包

地图包含 436 段地面道路、735 栋街区建筑、13 片绿地和 7 个专门建模的地标。路网、岸线和建筑位置采用 OpenStreetMap 数据。场景按米建模，车道宽度、路口转弯及地标外观为游戏化近似。地标模型与幕墙纹理由程序生成。下载后的游戏从本地读取地图、模型和音频。[地图来源与许可](../../../../game-library/web/lujiazui-drive/map-attribution.txt)

网页入口为 `game-library/web/lujiazui-drive/tv.html`，电视入口为 `android-entry.html`。从仓库根目录运行 `python3 tools/pc-games/sync-lujiazui-runtime.py --check` 可核对两个游戏共用的文件。原版驾驶运行时更新后，运行同一脚本并去掉 `--check` 即可重新生成城市离线包内的对应文件。

从仓库根目录运行 `node reference/docs/guide/lujiazui-drive/check-map.mjs` 可复核地图标定。按每 0.5 m 取样，包括车道中心和两侧车身，共 29,028 个位置均位于游戏路面上。
