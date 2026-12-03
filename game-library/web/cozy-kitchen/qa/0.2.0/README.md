# 0.2.0 烹饪逻辑验证 · 2026-12-03

运行文件版本以 [assets.json](../../assets.json) 为准。本版本使用 Phaser 3.90.0 Canvas，资源均本地加载。

## 实际结果

- `npm run check`：生产 JS 语法通过。
- `npm test`：**37 项**模型规则通过，原始输出 [model-tests.txt](model-tests.txt)。包括两种汤完整流程、2只盘子耗尽后洗盘恢复、盘子总量守恒、错误食材 / 配方 / 订单、双人抢物与同站工作不重复加速、碰撞推挤、进度取消、订单超时与小费、180秒终局冻结和重置。
- `node tests/browser.cjs`：**12 项**实际键盘回归通过，无页面错误、无外部资源请求。两次做番茄浓汤共251分；盘架清零后不能再取净盘，从回收口拿脏盘→水槽放下→长按洗盘→拿回并归还，净盘恢复1；2P方向键/空格/右Shift独立切洋葱通过。[原始报告](browser-report.json)。
- 切菜 / 煮汤中的主动暂停同时冻结订单、回合时间和进度；失焦清键、恢复、重置、全屏订单保留通过。
- `node tests/input-review.cjs`：额外3项正常键盘边界通过，见 [input-review.json](input-review.json)。ready状态聚焦全屏/重置按钮按Enter正确执行按钮；暂停或失焦清键后系统重复keydown不恢复旧移动，必须松开重新按。
- `node tests/round-end.cjs`：使用 **Playwright 虚拟时钟**推进完整营业时间，按正常开局按钮启动；未改写模型。验证自动打烊、全状态冻结、重开按钮获得焦点和Enter重新营业。[报告](round-end.json)及[结算画面](round-ended-960.png)。虚拟时钟用于终局功能验证，不作为实体帧率或真实游玩耗时证据。

## 画面与输入

- 1440×1000、1280×720、960×540、390×844 无横向溢出，英文系统和旧 `?lang=en` 入口仍显示中文。
- 1280×720 / 960×540 可见完整主要厨房区域；右侧信息栏为独立滚动区，报告记录 scroll/client 尺寸。全屏保留厨房与订单 / 盘子栏，不隐藏当前需求。
- 已目视当前版的开局、装盘、净盘耗尽、完整循环后画面和终局；2P长物品名称未越界。
- 图片：`ready-1280.png`、`plated-soup-1280.png`、`empty-plates-1280.png`、`gameplay-1280.png`、`layout-*.png`、`fullscreen-1280.png`。

## 证据版本与预验收

- 第一轮行为测试在样式完成前加载页面，虽12项行为通过，截图仅作预验收，保存在 `attempts/2026-12-03T00-22-20-872Z/`。
- 最终冻结版本重新跑完整流程，保存在 `attempts/2026-12-03T00-23-56-309Z/`；每轮保留当次执行测试脚本、原始报告和截图。
- 最终报告记录 game/model/art/HTML/CSS/test 源文件 SHA-256，开始与结束完全一致。当前目录根的浏览器图和报告来自最终轮。
- 独立审查发现的非游玩阶段Enter吞按钮行为、结算按钮focus时机已修复并复验；附加失焦重复按键保护。
- 0.1.0历史截图和脚本已归档到 `../0.1.0/`，不冒充本版证据。

## 范围

当前为烹饪逻辑阶段，不含烧糊/着火/灭火/丢弃惩罚链和传送带/移动平台；这些仍在后续路线中。没有正式游戏目录登记或 APK。

`physicalTvTested:false`、`physicalPhoneTested:false`；未验证实体手柄。

## 线上核验

- [0.2.0 试玩](https://ecojust.github.io/PlayLink/games/cozy-kitchen/tv.html?v=0.2.0) 已更新；gh-pages提交 `dd6ce85b44ceb3cfac01fd05b3cf0d47a9e33dfa`，仅更新独立游戏路径。
- [Pages部署](https://github.com/ecojust/PlayLink/actions/runs/47003344722) 成功。
- `node tests/published.cjs` 验证10个运行文件SHA-256与冻结清单一致；正常点击开局、真实键盘移动、Esc暂停及暂停时回合时间不变，无页面错误。
- 线上原始记录：[publication.json](publication.json)，画面 [published-1280.png](published-1280.png)。
- 代码与完整证据：[PR #216](https://github.com/ecojust/PlayLink/pull/216)。
