# 长风 · Long Wind

这是一款单人 WebGL 2 武侠动作游戏。草原、竹林、古镇三章共用原版战斗、画质设置和本地进度。网页版从作者的游戏站点加载角色模型和动捕。管理器下载版与 Android TV 包使用上游内置的程序化人物和动作，场景、字体和游戏代码均来自本地资源。[进入游戏](https://ecojust.github.io/pureTV/games/long-wind/tv.html) · [作者与原版](https://github.com/jbang2004/long-wind)

| 输入 | 操作 |
| --- | --- |
| 键鼠 | Enter 开局，WASD 移动，鼠标转视角，左键斩击，右键格挡，空格闪避，Q 锁定，E 剑气，Esc 暂停。 |
| 标准手柄 | 双摇杆移动和转视角，X 轻击，Y 重击，A 闪避，B 拔剑或收剑，LB 锁定，RB 格挡，LT 剑气，START 开局或暂停。 |
| pureTV 手机和 Wi-Fi 手柄 | 方向键移动，A 斩击（长按重击），B 闪避，X 格挡，轻按 Y 锁定。按住 Y 配合方向转视角，配合 A 释放剑气，配合 B 拔剑或收剑，配合 X 和方向疾跑。START 开局、暂停或继续。 |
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

将 `dist/assets` 的脚本和 `ph/` 复制到游戏目录的 `assets/`。两个 HTML 入口基于 `dist/index.html`，并在游戏模块之前载入 `fonts/fonts.css` 和 `long-wind-controls.js`。桌面入口另外载入 pureTV 公共宿主和管理器手柄桥。Tripo 角色和 Mixamo 动捕由作者站点提供。[源代码差异](upstream.patch)
