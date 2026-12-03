> 0.1.0 历史证据归档。原始源码与相对路径见 [PR #215](https://github.com/ecojust/PlayLink/pull/215)，这些截图不代表当前烹饪版本。

# 基础场景验证 · 2026-12-03

版本 0.1.0；资源版本以 [assets.json](../assets.json) 的 SHA-256 为准。

## 验证结果

- `npm run check`：game / model / art 语法检查通过。
- `npm test`：20 项规则回归通过，覆盖工位碰撞、双人推挤、堵墙、斜向速度、长帧、交互范围 / 朝向、物品唯一归属、占用拒绝、垃圾桶及重置。
- `node tests/browser.cjs`：Chromium 真正键盘输入完成 1P 取番茄→放到中央台面→拿回、2P 取洋葱、双人推挤、Esc 暂停 / 恢复、失焦清键、重置、全屏进入 / 退出。读取的诊断接口只返回状态副本，没有修改游戏状态。
- 英文系统语言与旧 `?lang=en` 入口仍显示中文。
- 所有运行资源本地加载，没有外部请求、页面异常或资源 HTTP 错误。原始报告：[browser-report.json](browser-report.json)。
- 1440×1000、1280×720、960×540、390×844 均无横向溢出，截图 `layout-*.png`；桌面低窗口采用紧凑页眉与画布适配，其他内容可纵向滚动。手机窄屏为纵向查看布局，未提供触控操作。

## 重试记录

1. 初次自动化尝试未指定系统 Chromium 路径，环境无 Playwright 默认下载浏览器，未进入游戏；改用 `/usr/bin/chromium`。
2. 初版 Phaser AUTO 使用无硬件加速的 WebGL，连续两次移动首段 6 秒超时（角色只移动约46px，无输入丢失或碰撞阻挡）。失败画面：[attempts/webgl-software-timeout.png](attempts/webgl-software-timeout.png)。改用 Phaser Canvas 后全部浏览器行为通过。
3. Canvas 首次完整通过的原始报告保存在 [attempts/canvas-before-facing.json](attempts/canvas-before-facing.json)。增加厨师朝向显示和矮窗口布局后重新执行全部浏览器流程，最后修正 Canvas 在受限高度容器中的居中，重跑所有浏览器流程；调整前报告保存在 `attempts/before-canvas-centering.json`。当前截图与报告来自最终代码。

## 范围与限制

本阶段不含订单、倒计时、切煮、洗盘、火灾或动态障碍；不把摆放工位等同于这些机制已完成。规则单测中的直接造状态只用于模型边界验证，浏览器用正常输入推进。

`physicalTvTested:false`，`physicalPhoneTested:false`；没有实体手柄测试、APK、原生签名包，也未登记正式游戏目录。

## 线上核验

- [基础试玩](https://ecojust.github.io/PlayLink/games/cozy-kitchen/tv.html) 已部署至 gh-pages 的独立路径，未加入正式目录或首页。
- Pages 提交 `ed54a036bd212ca96eda76ebc038f0e1ee4d63bc`；[部署工作流](https://github.com/ecojust/PlayLink/actions/runs/47001498027) 通过。
- `node tests/published.cjs` 核验 10 个运行文件 SHA-256，和本地 assets.json 完全一致；正常键盘驱动线上角色移动，Esc 暂停成功，无页面错误。原始报告 [publication.json](publication.json)，画面 [published-1280.png](published-1280.png)。
- 线上验证首尝试使用 Node fetch 时因环境代理连接 ECONNREFUSED 未完成网络请求；改为环境支持的 curl 下载并为 Chromium 配置环境代理后通过。该环境问题未改动运行资产。
