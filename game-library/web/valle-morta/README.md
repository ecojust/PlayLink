# 死亡山谷 · Valle Morta

在高山村庄抵御感染者。Survival 逐波生存，Operation 可撤离并将资源带回基地购买升级。游戏支持单人，本地素材随网页分发，需要 WebGL2。电脑打开 `tv.html`，电视宿主使用 `android-entry.html`。

## 手柄

| 操作 | pureTV 九键手柄和扫码手机 |
| --- | --- |
| 选择菜单 / 确认 / 返回 | 方向 / A 或 START / B |
| 前进后退 / 左右转身 | ↑↓ / ←→ |
| 瞄准 / 上下看 / 横移 | 按住 Y / Y + ↑↓ / Y + ←→ |
| 射击 / 跳跃 | A / B |
| 换武器 / 装填或互动 | 轻按 Y / X |
| 使用绷带 | Y + B |
| 行动模式能力槽 1、2、3 | 按住 Y，点 X、↑ + X 或 ↓ + X |
| 趴下 / 翻滚 | 按住 Y，点 ← + X / → + X |
| 暂停 / 继续 | START / 在暂停页选择 Resume |

浏览器标准映射手柄额外支持左摇杆移动、右摇杆环视、LT 瞄准、RT 射击、L3 冲刺和 R3 蹲下。键盘方向键和 Enter 可选菜单，WASD 和鼠标操作角色，P 暂停。失焦或活动手柄断开时暂停，重新连接后选择 Resume。

## 来源

网页基于 Valle Morta contributors 的 MIT 版本，固定到提交 [80da19a](https://github.com/Leonxlnx/valle-morta/tree/80da19aa250ad51e692153cdc2d88b59228a7490)。[游戏原站](https://valle-morta.vercel.app/) · [MIT 许可](LICENSE.txt)

游戏包从该提交运行 `git apply /path/to/upstream-changes.txt`、`npm ci`、`npm run build` 生成。补丁在输入采样处接入本目录的手柄映射，按手柄确认时跳过鼠标锁定，并默认选择上游低负载画质。上游的 `assets/m/manifest.json` 将大纹理和模型映射到轻量资源，分发时省去映射表中有替代文件的全尺寸原件。Operation 的升级和设置保存在本地浏览器。

输入桥和扫码手机控制页沿用 pureTV 的九键协议。第三方组件的许可见 [three.js](THREE-LICENSE.txt)、[three-mesh-bvh](THREE-MESH-BVH-LICENSE.txt) 和 [Inter](INTER-LICENSE.txt)。音频包含 CC0、CC BY 3.0 和 CC BY 4.0 作品，原作者、来源、许可及剪辑记录随素材提供。[音频署名](assets/audio/CREDITS.md)
