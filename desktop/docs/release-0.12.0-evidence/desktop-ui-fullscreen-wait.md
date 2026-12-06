# 桌面 UI 构建时间测试的全屏就绪等待

首次完整本地UI在第60项 `browser game build time preserves older mirror metadata and leaves absent metadata unknown` 失败：读取目录构建时间后，关闭按钮持续在视口外。[首次日志](desktop-ui-first-failure.txt)与[原测试脚本](game-build-time-before-ready-wait.mjs)保留。

只等待 `dialog[data-game-ready]` 后的[复验日志](desktop-ui-ready-wait-first.txt)仍失败，[当时脚本](game-build-time-ready-wait-attempt.mjs)保留。随后以[只读DOM诊断脚本](game-build-time-fullscreen-diagnostic.mjs)运行该用例，[输出](desktop-ui-fullscreen-diagnostic.txt)确认：

- `game-ready` 已出现时，`document.fullscreenElement` 仍为空，显示工具栏手柄为 `display:none`，工具栏位于视口内。
- `close()` 因一次性的 `isVisible()` 判断跳过手柄聚焦。
- 点击关闭的重试期间，浏览器全屏完成，工具栏移至 `x=-360`，焦点仍在游戏 iframe，因此关闭按钮无法点击。

修正仅在测试 helper 中等待游戏就绪以及全屏后的工具栏手柄可见，再按原流程聚焦手柄并真实点击关闭；不强制点击、不固定延时，也未修改产品代码。该 helper 的调用场景均以全屏方式打开游戏；主动切换窗口的用例不调用该 helper。归档脚本的相对导入按原 `desktop/tests/` 路径解析。

最终完整回归结果由 [最终日志](desktop-ui-fullscreen-wait-result.txt)记录。

修复后的首次完整复跑通过前133项，因本地稀疏检出未提供测试读取的启动器layout JSON而停止；[环境失败日志](desktop-ui-sparse-checkout-first.txt)保留。按当前HEAD补齐20个未检出的原始layout JSON后，再次完整执行`npm --prefix desktop run test:ui`成功，238项UI场景全部通过；fixture内容没有修改。
