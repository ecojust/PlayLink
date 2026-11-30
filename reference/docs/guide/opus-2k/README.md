# 全场争锋

此页记录已下架的 pureTV 版本及其验证结果。[归档源码与资源](https://github.com/ecojust/pureTV/tree/e0c995d6732eb7074ce0dd6bf3d311c9d192a62d/game-library/web/opus-2k)

海港蓝鲸与山城赤狐进行五对五全场比赛。单人模式控制蓝鲸，传球后切换到接球队员，队友自动拉开空间、切入或补防。双人模式让两名本地玩家各执一队，其余八名球员由电脑控制。

![库里在左翼三分线外起跳出手](gameplay.jpg)

[查看 1.1 与 1.2 同场景实拍](comparison.jpg) · [查看 1.2 运球与跳投动图](motion.webp)

## 球员阵容

在主菜单或暂停菜单打开「球员阵容」，用左右方向键或手柄十字键换人。「视角」可切换半身、全身和背面。阵容页与比赛共用球员骨架、球衣和外观。比赛中的控球提示、换防提示及得分播报也使用对应球员的中文名。

![主队和客队的十位球员](lineup.jpg)

| 场上位置 | 海港蓝鲸 | 山城赤狐 |
| --- | --- | --- |
| 控球后卫 | 30 号 斯蒂芬·库里 | 3 号 阿伦·艾弗森 |
| 得分后卫 | 24 号 科比·布莱恩特 | 13 号 詹姆斯·哈登 |
| 小前锋 | 23 号 勒布朗·詹姆斯 | 35 号 凯文·杜兰特 |
| 大前锋 | 41 号 德克·诺维茨基 | 34 号 扬尼斯·阿德托昆博 |
| 中锋 | 34 号 沙奎尔·奥尼尔 | 15 号 尼古拉·约基奇 |

球场和近景共用同一位球员的面部贴图和三维头型。1.2 从有许可的摄影作品测量眼鼻、嘴角和下颌轮廓，将面部投射到曲面上。阵容页首次打开球员时才生成近景几何。在「素材署名」里可以查看当前球员的原图、摄影者、许可和改动说明。

两支球队为本作的跨时代自选阵容。身高参考 NBA 公开球员资料，球衣选用各自职业生涯的代表号码。模型分别调整肩腰比例、臂展、腿长、头脸轮廓、发型和护具。杜兰特的细长四肢、奥尼尔的宽肩和艾弗森的贴头辫与护臂，在比赛镜头和球员近景中均可见。[库里资料](https://www.nba.com/stats/player/201939/traditional) · [艾弗森资料](https://www.nba.com/stats/player/947/traditional) · [奥尼尔资料](https://www.nba.com/stats/player/406/traditional) · [游戏名单](https://github.com/ecojust/pureTV/blob/e0c995d6732eb7074ce0dd6bf3d311c9d192a62d/game-library/web/opus-2k/roster.js)

## 比赛规则

- 开始前可选择每节 1、2、5 或 12 分钟，默认 2 分钟。打满四节，半场交换进攻方向，平分时继续进行一分钟加时，直到分出胜负。
- 每次换球权有 24 秒进攻时间，进攻篮板刷新至 14 秒。篮下进攻和弧内投篮计两分，三分线外命中计三分。节末出手的球飞完再结算。
- 面朝队友传球，在篮下冲刺起跳可扣篮，外线可变向或后撤步拉开空间。按住投篮键蓄力，在绿色区间松开。投篮结果同时受距离、干扰和体力影响。
- 防守时可切换球员、贴防、抢断，或把握时机起跳盖帽和抢篮板。终场统计列出双方的投篮、三分、助攻、篮板、抢断和盖帽。

## 比赛镜头

默认情况下，单人比赛从受控球员后方看向进攻篮筐，移动时按画面方向操作。球权变化时镜头平滑转向。双人比赛默认使用共享的边线转播镜头，两名玩家均可见。也可在「比赛设置 → 比赛镜头」里选择跟拍或全场转播。顶部篮架显示本节剩余时间和进攻时限。

## 操作

| 动作 | 键盘 | 标准手柄 | pureTV 手机或 Wi-Fi 手柄 |
| --- | --- | --- | --- |
| 移动 | WASD 或方向键 | 左摇杆或十字键 | 摇杆或方向键 |
| 传球／换防 | J | A | A |
| 按住投篮、松开出手／起跳 | K | X | X |
| 变向／抢断 | L | B | B |
| 后撤步／贴防 | U | Y | 轻按 Y |
| 冲刺 | Shift | 右扳机 | 按住 Y |
| 暂停／继续 | P 或 Esc | START | 开始／暂停 |

浏览器需要 WebGL 2。标准手柄连接后按一下按钮即可被浏览器识别。双人模式可使用键盘加一支手柄，或两支独立手柄。赛前和暂停菜单中会显示主客队对应的设备。电视玩家可扫描电视菜单上的二维码加入本地房间。

## 来源

本作根据 Opus 2K 单人篮球试玩的题材，为 pureTV 独立制作。比赛规则、两队阵容、球馆布置、音效与中文界面由 pureTV 实现。场景使用本地 three.js，字体使用 Noto Sans SC 与 Barlow Condensed，各自的许可随游戏分发。[参考作品](https://genex.games/opus-2k) · [游戏代码许可](https://github.com/ecojust/pureTV/blob/e0c995d6732eb7074ce0dd6bf3d311c9d192a62d/game-library/web/opus-2k/LICENSE.txt) · [three.js 许可](https://github.com/ecojust/pureTV/blob/e0c995d6732eb7074ce0dd6bf3d311c9d192a62d/game-library/web/opus-2k/vendor/THREE_LICENSE)

1.2 的十张面部参考图取自公有领域、CC BY 或 CC BY-SA 摄影作品。每位球员的曲面纹理和相应深度数据沿用来源图的许可。[逐人来源及许可](https://github.com/ecojust/pureTV/blob/e0c995d6732eb7074ce0dd6bf3d311c9d192a62d/game-library/web/opus-2k/faces/credits.js) · [面部资源生成记录](face-sources/)

球员四肢和手掌采用 MakeHuman Community 的 CC0 hm08 人体，按体型比例及骨骼权重重建。运球、换手、侧步和投篮使用卡内基梅隆大学第 006 组篮球动作捕捉，BVH 转换者为 Bruce Hahne。木地板摄影材质为 Dimitrios Savva 在 Poly Haven 发布的 CC0 作品。[人体网格](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482) · [动作数据与条款](https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/READMEFIRST.txt) · [木地板](https://polyhaven.com/a/wood_floor)

## 验证

1.2 版在 Chromium 中完成了两场加速计时的比赛。单人赛四节结束时比分为 7 比 42。双人赛以两支模拟标准手柄分别控制主客队，四节战平后打到加时，终场为 6 比 2。两场再赛时比分均归零。同一段后场运球中，持球人身高在 1.1 约占画面高度的 8.7%，跟拍视角下约占 25.7%。摄像机测试同时检查了半场交换进攻方向、摇杆方向和双人转播时的篮筐位置。[比赛和镜头实测](courtside-report.json) · [摄像机回归](camera.test.mjs) · [1.2 阵容实测](lineup-1.2-report.json)

1.1 版用真实 WebGL 渲染检查了十位球员的半身、全身和背面视角。键盘和模拟标准手柄都能换人，从暂停页浏览后返回会保留比赛时钟和球权。十位球员的完整模型高度（含鞋和发型）与资料卡相差小于 5 厘米。[1.1 实拍与对应程序](https://github.com/ecojust/pureTV/tree/aad5b44ea7074bc7783beb5e0360cbfc92133330/reference/docs/guide/opus-2k) · [1.1 实测记录](https://github.com/ecojust/pureTV/blob/aad5b44ea7074bc7783beb5e0360cbfc92133330/reference/docs/guide/opus-2k/lineup-report.json)

`node --test reference/docs/guide/opus-2k/match.test.mjs` 覆盖计时与球权、出手、篮板、断球后的反击、加时及终场冻结。另以 12 个种子各模拟一场两分钟四节赛，主队七胜、客队五胜，两队合计完成 1,522 次传球和 633 次助攻。[规则测试](match.test.mjs)

在 1.0 版的比赛回归中，桌面 Chromium 从菜单进入一场每节 1 分钟的单人赛，四节结束时蓝鲸 20 比 31 负于赤狐，结算后选择再赛，比分和计时均复位。比赛时钟通过浏览器测试加速，实拍采用正常渲染。两支模拟标准手柄分别移动了主客队控卫，蓄力时暂停并松键不会误投。[浏览器记录](browser-report.json) · [当时的实拍和测试源码](https://github.com/ecojust/pureTV/tree/14bb9dc3a45ae3d4269d3bf590252b76c6577860/reference/docs/guide/opus-2k) · [浏览器回归程序](browser-check.py)

电视入口的二维码在 Chromium 截图上经 ZXing 解码。触控浏览器连接实际 Java 房间后，可开局、移动、投篮，关闭手机页触发暂停。Wi-Fi 手柄 SDK 随后继续比赛并移动，16 个 TCP 消息均收到应答。输入层另通过 33 项浏览器测试。[房间记录](room-verification.json) · [输入回归页](input-check.html)

1.2 版电视测试 APK 使用 pureTV 管理器生成，包名为 `com.puretv.g8864d1878f`，versionCode 为 3。安装包通过 Android v2 验签，大小为 3,005,250 字节，SHA-256 为 `552ae4e0ef6dc69a59e213ab04a69ad0efbe03cf4c581739e4bff9e4e75e0914`。包内 49 项索引全部通过逐项比对，十张球员面部纹理可以离线解码。

1.1 版另用加速时钟从开球打完四节，终场为 23 比 48，再赛后比分归零。电视测试 APK 通过管理器本地 v2 验签，包内 28 项设备索引资源均已核对，文件为 1,524,223 字节，SHA-256 为 `75f7cb538b373f5c37d9ef9de184d7d044c317f3ef7110dc6750a9ea7237fc12`。[四节回归记录](match-1.1-report.json)

1.0 版管理器测试 APK 为 1,497,606 字节，包内含 25 项索引资源，SHA-256 为 `3c5a17bff894c2d660d7bfccfca9f3ca83e66abc4379b80a00e75bc423ef9ce9`。游戏包名为 `com.puretv.g8864d1878f`。实体电视、手机与手柄尚待实机验证。
