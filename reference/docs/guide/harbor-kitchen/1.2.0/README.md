# 码头晚班 1.2.0 · 实时三维建模

## 改动

1.1.0 的默认画面由烘焙贴图与二维角色组成。1.2.0 改为实时 Three.js 三维场景：米制钢制甲板、船舷、管线与栏杆；独立不锈钢柜体、水槽、汤炉和商用餐车；约 1.7 米高、正常头身比例的工作服厨师。人物、工位与船体共享光照和实时阴影。原有合作厨房规则、键盘及手柄映射保持不变。

参考对象是同仓库的《死亡山谷》`valle-morta`，具体参考其 `assets/tex/materials.json` 中物理尺度的材质、PBR 材质分层和实体道具结构。这里使用原创程序化模型和纹理，并未复制其第三方美术资产。材质分别设置裸金属、油漆、木材、陶瓷及布料，磨损沿甲板接缝、通道与船舷分布。

`models.js` 中静态结构按材质合并；二维文字 HUD 独立于三维画面分辨率。设备持续慢帧时降低 GPU 渲染分辨率。WebGL 不可用或上下文丢失时使用 1.1.0 兼容画面；恢复时重新生成环境反射。

## 可复查源码

- 实现冻结提交：`e6f6bc0`。
- 模型：[`models.js`](../../../../../game-library/web/harbor-kitchen/models.js)
- 场景与显示：[`art.js`](../../../../../game-library/web/harbor-kitchen/art.js)
- 原有规则：[`model.js`](../../../../../game-library/web/harbor-kitchen/model.js)
- 引擎：本地 Three.js 0.160.1，MIT 许可证随包提供；运行时无 CDN 请求。

## 验证状态

| 验证 | 结果与证据 |
| --- | --- |
| 原创模型几何 | 24 个模型通过有限顶点/法线、索引、地板边界、人体比例、动画与工位接口检查：[原始报告](reports/models.json) |
| 正常键盘出餐 | 取料→切料→煮汤→取碗→盛汤→出餐，出餐 1 份、68 分，并验证暂停计时：[分段记录](reports/keyboard.json)、[实际出餐画面](served.png) |
| 两个模拟标准手柄 | 经原 SDK 开局，两厨师分别独立移动 0.4125m，暂停与恢复通过：[原始报告](reports/pads.json) |
| 未修改源码的浏览器显示 | Chromium 156、英文系统及旧 `?lang=en` 链接，1280×720 / 960×540 均为实时三维，页面无滚动溢出、无脚本/HTTP 错误：[原始报告](reports/smoke.json)、[720p](play-1280.png)、[540p](play-960.png) |
| WebGL 兼容与恢复 | 无 GPU 可开局/暂停；丢失上下文时切换旧兼容画面，恢复后重建环境反射：[原始报告](reports/recovery.json)、[恢复画面](context-restored.png)、[无 WebGL](no-webgl.png) |
| 资源完整性 | 18 项本地文件登记字节数与 SHA256，目录版本号 5；规则与输入文件未改动：[资源收据](reports/assets.json)、[受测核心源码哈希](reports/source-hashes.json) |

键盘/手柄用只读状态观察辅助断言，全程通过正常输入推进，不写入模型。未修改源码的尺寸与恢复测试独立进行。封面为双手柄实际游玩时的 `#stage` 截图。

执行脚本保留在 [`tools/harbor-kitchen/qa/`](../../../../../tools/harbor-kitchen/qa/)。早期软件渲染争用和过短按键采样失败均未计作通过；实际复合脚本的键盘段通过、后续短脉冲手柄段失败，再由独立脚本复验通过。见[失败与重试边界](reports/retries.md)和[原始执行日志](reports/gameplay-executed.log)。后续整理的键盘专用维护脚本没有冒充本次执行脚本。

性能观测：本环境软件渲染约 155 次 draw call、79,220 三角形；GPU 自适应至 550×340，HUD 仍为 1100×680。SwiftShader 稳定帧间隔约 850–917ms，云端软件渲染不流畅；本次只验证功能与显示，未证明目标硬件达到实时帧率。

实体电视、实体手机和实体无线手柄未测试。云端 Chromium 使用 SwiftShader 软件渲染，其耗时不能代表实体设备 GPU 帧率。

## 公开版本

[1.2.0 网页试玩](https://ecojust.github.io/PlayLink/games/harbor-kitchen/tv.html?v=1.2.0) · [实现 PR #213](https://github.com/ecojust/PlayLink/pull/213) · [Pages 部署成功记录](https://github.com/ecojust/PlayLink/actions/runs/46925654237)

发布提交 `bb9f3da685430295aa31b763694755fbdc7ee13e`。部署后重新下载 18 个公开游戏文件，全部字节数和 SHA256 与目录一致：[原始公开校验报告](reports/publication.json)。本次没有重新签发原生 APK。
