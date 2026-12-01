# 长风 · Long Wind

这是一款单人 WebGL 2 武侠动作游戏。草原、竹林、古镇三章共用原版战斗、画质设置和本地进度。网页版从作者的游戏站点加载角色模型和动捕。管理器下载版与 Android TV 包使用上游内置的程序化人物和动作，场景、字体和游戏代码均来自本地资源。[进入游戏](https://ecojust.github.io/PlayLink/games/long-wind/tv.html) · [作者与原版](https://github.com/jbang2004/long-wind)

| 输入 | 操作 |
| --- | --- |
| 键鼠 | Enter 开局，WASD 移动，鼠标转视角，左键斩击，右键格挡，空格闪避，Q 锁定，E 剑气，Esc 暂停。 |
| 标准手柄 | 双摇杆移动和转视角，X 轻击，Y 重击，A 闪避，B 拔剑或收剑，LB 锁定，RB 格挡，LT 剑气，START 开局或暂停。 |
| PlayLink 手机和 Wi-Fi 手柄 | 方向键移动，A 斩击（长按重击），B 闪避，X 格挡，轻按 Y 锁定。按住 Y 配合方向转视角，配合 A 释放剑气，配合 B 拔剑或收剑，配合 X 和方向疾跑。START 开局、暂停或继续。 |
| 触屏 | 横屏时左侧虚拟摇杆移动，右侧滑动转视角，点按原版动作键。 |

## 来源和构建

游戏封面使用作者发布的第一章草原截图。[原始画面](https://github.com/jbang2004/long-wind/blob/2f0755c275ecfc43472fdcab95c6f30922493926/docs/media/steppe.jpg)

运行资源基于上游提交 `2f0755c275ecfc43472fdcab95c6f30922493926`。保留上游 MIT、three.js MIT、Poly Haven CC0 和三种字体的 SIL OFL 声明。[游戏文件](../../../../game-library/web/long-wind/) · [素材说明](../../../../game-library/web/long-wind/CREDITS.md)

在该上游版本执行以下命令可重新生成 JavaScript 和场景资源。`upstream.patch` 位于本说明旁。

```sh
git apply --unidiff-zero /path/to/upstream.patch
npm ci
npm test
npm run build
```

将 `dist/assets` 的脚本和 `ph/` 复制到游戏目录的 `assets/`。两个 HTML 入口基于 `dist/index.html`，并在游戏模块之前载入 `fonts/fonts.css` 和 `long-wind-controls.js`。桌面入口另外载入 PlayLink 公共宿主和管理器手柄桥。Tripo 角色和 Mixamo 动捕由作者站点提供。[源代码差异](upstream.patch)


## 验证

- 上游玩法测试通过 30 项。官方目录生成器重建 57 款游戏后，逐项检查《长风》的 273 个文件，共 88,259,172 字节。
- 桌面 Chromium 使用软件 WebGL 2 完成第一章初始化。Enter 开始游戏后，按 W 时位置从 `[0, 40]` 变为 `[-0.44, 39.43]`；鼠标右键触发格挡。适配层的 22 项输入检查覆盖了短按、持续按住、组合键、断开与重连。
- 在管理器的消息桥测试中，START 开局后方向键可移动，X 可格挡；断开后游戏暂停。切回键鼠和标准手柄摇杆均可移动。实际桌面入口加载了 200 个本地 URL，网络和脚本错误为零。
- 电视入口显示的二维码经 ZXing 解码后，触控浏览器连接了实际 Java 房间。START 开局，摇杆使角色从 `[0, 40]` 移至 `[0.54, 39.66]`，松开后回中。Wi-Fi 手柄 SDK 经 TCP 连接后可继续、移动和格挡，17 个按键应答均收到。两种手柄在按住格挡时断开均触发松键和暂停。本轮输入测试限制了软件 3D 重绘，保留了游戏逻辑与真实协议。
- 管理器的 Rust 构建函数实际组装出 `com.puretv.gac2181e8f1`，大小 84,922,380 字节。包内索引含 272 项，电视入口、两个 Worker 及 9 个 glTF 模型的全部 36 个引用通过核对。`apksigner` 验证了管理器本地 v2 签名。该次测试 APK 的 SHA-256 为 `e3e840b2986bad7172691316d6948138f39c559423022f4334c50d970e751c71`。
- 测试环境为软件浏览器和本地构建工具。实体电视、手机和手柄的性能与手感尚待实机验证。
