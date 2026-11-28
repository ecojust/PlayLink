# 地平线驾驶 · Horizon Drive

沿着山谷公路驾驶，途中会遇到车流、天气和昼夜变化。电脑端开场时车辆由自动驾驶控制，踩油门或转向即可接手。电视端从暂停菜单开始，按 START 继续，也可以先扫描手机手柄二维码。

![山谷公路上的红色轿车，追车视角](../../../../game-library/web/horizon-drive/thumb.png)

## 单人操作

| 操作 | pureTV 手柄 / 手机 | 标准游戏手柄 | 键盘 |
| --- | --- | --- | --- |
| 加速 | ↑ | RT 或方向键 ↑ | W 或 ↑ |
| 刹车、停车后倒车 | ↓ | LT 或方向键 ↓ | S 或 ↓ |
| 转向 | ← / → | 左摇杆或方向键 | A / D 或 ← / → |
| 手刹 | A | A | 空格 |
| 车辆复位 | B | B | R |
| 切换自动驾驶 | X | X | P |
| 切换镜头 | Y | Y | C |
| 暂停 / 继续 | START | Start / Menu | Esc |

菜单中用方向键选择，A 确认，B 返回。标准手柄的按键名称按 Xbox 布局标注。手机和 pureTV Wi-Fi 手柄需与游戏设备处于同一局域网。[手柄连接指南](../game-controls.md)

## 在电视上运行

在 pureTV Manager 的「游戏 → 线上游戏」找到《地平线驾驶》，连接目标电视后点击「部署到电视」。管理器使用网页清单中的资源生成独立 APK。安装后从电视的应用列表打开游戏，车辆、道路、天气和音效均由包内代码生成。[电视连接与部署](../README.md#从网页游戏准备电视-apk)

游戏需要支持 WebGL 2 的 Android System WebView。电视默认使用低画质。首次进入会显示生成地形和编译着色器的进度，完成后即可驾驶。可以在游戏设置中调整画质。

网页来自 vuyp 的 Horizon Drive，移植基于提交 `e5268c2`。上游的第三方声明列出了 three.js 和 Vite 等依赖的许可；该版本没有另附游戏整体许可证。[上游版本](https://github.com/vuyp/horizon-drive/tree/e5268c2f6b5ba4d916cccf08026a398b77bc1c85) · [随包声明](../../../../game-library/web/horizon-drive/THIRD-PARTY-NOTICES.txt)
