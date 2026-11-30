# 电视手柄房间回归

从仓库根目录运行 `python -m http.server 8765 --directory game-library`，再运行 `python reference/docs/guide/web-game-qa/verify-controller-rooms.py`。脚本需要 Playwright 和 Chromium，可用 `--chromium` 指定系统浏览器。当前验证《荒野之笔》（Wildbrush）的 Android 网页入口。

该测试在真实入口通过注入宿主快照验证手机房间输入和界面状态。二维码图片、设备和端口为测试数据。实体扫码、局域网无线发现及电视端性能需单独验证。
