# 死亡山谷 · Valle Morta

在高山村庄抵御感染者。生存模式需要逐波坚守，行动模式可撤离并将资源带回基地购买升级。游戏支持单人，本地素材随网页分发，需要 WebGL2。电脑打开 `tv.html`，电视宿主使用 `android-entry.html`。

## 手柄

| 操作 | PlayLink 九键手柄和扫码手机 |
| --- | --- |
| 选择菜单 / 确认 / 返回 | 方向 / A 或 START / B |
| 前进后退 / 左右转身 | ↑↓ / ←→ |
| 瞄准 / 上下看 / 横移 | 按住 Y / Y + ↑↓ / Y + ←→ |
| 射击 / 跳跃 | A / B |
| 换武器 / 装填或互动 | 轻按 Y / X |
| 使用绷带 | Y + B |
| 行动模式能力槽 1、2、3 | 按住 Y，点 X、↑ + X 或 ↓ + X |
| 趴下 / 翻滚 | 按住 Y，点 ← + X / → + X |
| 暂停 / 继续 | START / 在暂停页选择「继续游戏」 |

浏览器标准映射手柄额外支持左摇杆移动、右摇杆环视、LT 瞄准、RT 射击、L3 冲刺和 R3 蹲下。键鼠沿用原版操作，Tab 和 Enter 选择菜单，WASD 或方向键移动，鼠标瞄准和射击，P 暂停。手柄断开后可在暂停菜单选择「继续游戏」。

## 来源

网页基于 Valle Morta contributors 的 MIT 版本，固定到提交 [80da19a](https://github.com/Leonxlnx/valle-morta/tree/80da19aa250ad51e692153cdc2d88b59228a7490)。[游戏原站](https://valle-morta.vercel.app/) · [MIT 许可](LICENSE.txt)

游戏包从该提交运行 `git apply /path/to/upstream-changes.txt`、`npm ci`、`npm run build` 生成。补丁在原版键鼠和触屏采样后叠加手柄输入，通过手柄选择菜单时跳过鼠标锁定。包内同时提供上游桌面和移动资源，原版按设备选择画质。电视和网页入口均加载随包的 `zh-cn.js`，以中文显示菜单、操作和任务提示。行动模式的升级和设置保存在本地浏览器。

输入桥和扫码手机控制页沿用 PlayLink 的九键协议。第三方组件的许可见 [three.js](THREE-LICENSE.txt)、[three-mesh-bvh](THREE-MESH-BVH-LICENSE.txt) 和 [Inter](INTER-LICENSE.txt)。音频包含 CC0、CC BY 3.0 和 CC BY 4.0 作品，原作者、来源、许可及剪辑记录随素材提供。[音频署名](assets/audio/CREDITS.md)
