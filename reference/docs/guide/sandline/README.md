# 沙线行动

此页记录已下架的 PlayLink 版本及其验证结果。[归档源码与资源](https://github.com/ecojust/PlayLink/tree/e0c995d6732eb7074ce0dd6bf3d311c9d192a62d/game-library/web/sandline)

PlayLink 版以沙漠旧城为默认战场，入口可直接出击。大厅配色使用地图的沙色和军绿。保留自由交火、刀战、手枪战、军备竞赛及据点守卫。采用上游 MIT 源码中的程序化模型和地图，音效在本地合成。线上版的其他地图和第三方模型不随此版分发。

| 操作 | 键鼠 | 标准手柄 | PlayLink 九键手柄 |
| --- | --- | --- | --- |
| 出击、继续 | Enter／按钮 | START／A | START／A |
| 移动 | WASD | 左摇杆／方向键 | 方向键 |
| 瞄准 | 鼠标 | 右摇杆 | Y + 方向键 |
| 开火 | 鼠标左键 | RT／A | A |
| 换弹、跳跃 | R、空格 | X、B | X、B |
| 暂停 | Esc | START | START |

## 构建

在 [上游仓库](https://github.com/xilinnihao-afk/sandline-threejs-fps) 的 `cab1248956b0b8557f62b1f770ffffa7b0098e01` 使用 `git apply --unidiff-zero` 应用 [PlayLink 补丁](playlink.patch)，使用 Node 22.12+ 运行 `npm ci`、`npm run build`。发布使用 Vite 输出的 HTML、JS 和 CSS，并加入 PlayLink 宿主脚本及实际游戏截图。游戏库目录内保留上游、Three.js 和 Rapier 许可证。

## 验证

上游 215 项核心测试通过。适配版通过 TypeScript 构建。Chromium 使用软件 WebGL，在 960×540 验证键盘出击、移动、射击耗弹及暂停，在 1280×720 验证模拟标准手柄的 START、摇杆瞄准、射击及断开暂停。在实际游戏库入口复验一键出击和资源请求，在 720×480 的 Android 网页入口使用注入的宿主接口验证 START 开局。尚未进行实体电视、Wi-Fi 手柄协议或手机扫码验证。

Android 网页入口使用 Long Wind 的 PlayLink 手柄房间组件。Chromium 用符合手机房间格式的快照验证了二维码面板、非默认手柄端口、加入、START 开局、断开暂停及重新显示二维码。
