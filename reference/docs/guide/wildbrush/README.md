# 荒野之笔

基于 [Orb 发布的 Wildbrush](https://orbworlds.com/orb/wildbrush)，保留岛屿、画笔玩法、棱镜试炼和绘画风格。标题、日志、设置、画笔术、主要教程及探索提示使用简体中文，部分地点和外观的补充文本仍沿用上游名称。作为独立网页运行时，游玩使用本地素材和音效，Orb 平台负责其账号外观及联机功能。

| 操作 | 键鼠 | 标准手柄 | PlayLink 九键手柄 |
| --- | --- | --- | --- |
| 开始 | 点击／Enter | A／START | A／START |
| 移动和视角 | WASD、鼠标 | 左、右摇杆 | 方向键、Y + 方向键 |
| 跳跃和挥击 | 空格、鼠标左键 | A、X | A、X |
| 涂色、切色 | 右键瞄准后左键、E | LB 瞄准后 RT、RB | B + X、Y + X |
| 暂停和继续 | Esc | START | START |

## 构建

在 [上游源码](https://github.com/orbworlds/wildbrush) 的 `37b03811bedab2b34a2925120d4d863a3444fc3b` 使用 `git apply --unidiff-zero` 应用 [PlayLink 补丁](playlink.patch)。使用 Node 22.12+ 运行 `npm ci` 和 `npx --no-install vite build`。将 Vite 输出接到 PlayLink 网页和 Android 宿主入口，保留游戏库目录中的署名与字体许可证。

## 验证

Chromium 720×480 通过键盘从中文标题进入、取得鼠标锁定并前进。960×540 通过模拟标准手柄 A 开局、移动、START 暂停／恢复和断开暂停。720×480 Android 网页入口通过模拟手机格式的宿主快照验证二维码面板、START、方向输入和断开后恢复二维码。输入测试用低画质、关闭后处理和软件 WebGL；保持后处理的低画质启动也已单独验证。封面取自正常键盘操作的探索画面。实体电视、无线手柄和扫码连接未实测。
