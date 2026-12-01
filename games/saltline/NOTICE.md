# Saltline · 盐线

单人第一人称游戏。玩家在黎明的港口切断三处通信中继，再到码头乘船撤离。场景、角色和音效均由原作在浏览器中生成。

## 来源

取自公开的 **Saltline (one-shotted version)**，发布版本 `1794338335-9e18`。发布清单中 `index.html` 为 1,423,413 字节，SHA-256 为 `f7081ef7b2fde5880e3c58184c720b2aa3b9115efe58ff71b48f6820d4f16f90`。[Claude Artifact](https://claude.ai/artifact/2UXyB49DrVHFfhTMdNDFTA)

GitHub 社区镜像将原作署名为 Claude Fable 5.2，由 Felix Rieseberg 发起。镜像提交中的游戏脚本与上述 Artifact 的原脚本相同。公开发布页展示了复制功能，游戏自身未附独立的开源许可证。[镜像与署名资料](https://github.com/realcodebear/saltline-fable-5.2/tree/09c51774cd77aad750bd2d6c42af2b1020cb668d)

本目录将游戏脚本、样式和字体拆分为本地资源，保留原作脚本，并通过随包的 `zh-cn.js` 显示中文菜单、任务提示和结算信息。独立的手柄适配脚本通过游戏已有的 Gamepad 接口传入 PlayLink 操作，并通过原菜单按钮处理手柄导航。游戏使用 Three.js r180，许可证见 [THREE-LICENSE.txt](THREE-LICENSE.txt)。Barlow Condensed、Big Shoulders Display、IBM Plex Mono 使用 SIL Open Font License 1.1，许可证随[字体文件](fonts/)提供。手机手柄页面和房间适配代码来自 PlayLink 项目。

## 手柄

| 动作 | PlayLink Wi-Fi / 手机九键手柄 | 标准双摇杆手柄 |
| --- | --- | --- |
| 菜单选择 / 确认 / 返回 | 方向 / A / B | 方向键或左摇杆 / A / B |
| 开始、暂停或继续 | START | Start |
| 移动 / 转动视角 | 方向 / 按住 B 加方向 | 左摇杆 / 右摇杆 |
| 射击 / 瞄准 | A / 按住 B | RT / LT |
| 跳跃 / 蹲下 | X / B + X | A / B |
| 操作中继 / 装填 | 按住 Y / B + Y | 按住 Y / X |

键鼠沿用原作设置。WASD 移动，鼠标或方向键转向，左键或 Enter 射击，E 互动，P 暂停。断开当前手柄时会暂停，重新连接后按 START 继续。
