# pureTV Manager 0.10.0

## 简体中文

- **游戏和设备使用独立的 MCP 服务。** 在「游戏 → 本地游戏」复制 `puretv-games` 配置。六个工具可以登记、列出和打开网页游戏，读取手柄协议与状态，并发送测试按键。从 0.9.0 升级后，原来的 `puretv` 配置继续用于电视管理。在 Agent 的 `mcpServers` 中加入游戏配置即可同时使用两者。[配置示例](https://github.com/ecojust/pureTV/blob/desktop-v0.10.0/desktop/docs/mcp.md#配置)
- **冷启动时的打开请求会等到窗口就绪。** 用 MCP 登记贪吃蛇示例目录并打开游戏，按 A 或 START 开局，用方向键转弯，撞墙后按 A 重开。[贪吃蛇示例](https://github.com/ecojust/pureTV/tree/desktop-v0.10.0/desktop/docs/examples/snake)
- **线上游戏先下载、校验，再从本机启动。** 游玩或部署到电视时可查看下载百分比和字节数。中断后重试会复用已校验的完整文件，下载完成的游戏可以离线重玩。
- **「电视应用」显示启动器和影音应用。** 网页游戏集中在「游戏」栏目。在游戏卡片选择「部署到电视」即可准备安装包并通过 ADB 安装。《Kart Rush》和《CF 运输船》首次部署时会单独下载正式电视 APK。

## 繁體中文

- **遊戲和裝置使用獨立的 MCP 服務。** 在「遊戲 → 本機遊戲」複製 `puretv-games` 設定。六個工具可登錄、列出及開啟網頁遊戲，讀取手把通訊協定與狀態，並傳送測試按鍵。從 0.9.0 升級後，原有的 `puretv` 設定可繼續用於管理電視。在 Agent 的 `mcpServers` 加入遊戲設定，即可同時使用兩項服務。[設定範例](https://github.com/ecojust/pureTV/blob/desktop-v0.10.0/desktop/docs/mcp.md#配置)
- **冷啟動時送出的開啟請求會等到視窗就緒。** 用 MCP 登錄貪吃蛇範例資料夾並開啟遊戲，按 A 或 START 開始，用方向鍵轉彎，撞牆後按 A 重新開始。[貪吃蛇範例](https://github.com/ecojust/pureTV/tree/desktop-v0.10.0/desktop/docs/examples/snake)
- **線上遊戲下載並驗證後會在本機啟動。** 遊玩或部署到電視時，可查看下載百分比和位元組數。中斷後重試會沿用已驗證的完整檔案，下載完成的遊戲可離線重玩。
- **「電視應用」顯示啟動器和影音應用。** 網頁遊戲集中在「遊戲」頁面。在遊戲卡片選擇「部署到電視」，即可準備安裝套件並透過 ADB 安裝。《Kart Rush》和《CF 運輸船》首次部署時會另外下載正式電視 APK。

## English

- **Games and TV management have separate MCP services.** Copy the `puretv-games` configuration from **Games → Local games**. Its six tools register, list and open web games, describe the controller protocol, read controller state and send a test button press. After upgrading from 0.9.0, keep your existing `puretv` configuration for TV management. Add the game service alongside it in your agent’s `mcpServers` to use both. [Configuration example](https://github.com/ecojust/pureTV/blob/desktop-v0.10.0/desktop/docs/mcp.md#配置)
- **Game launch requests now wait for the window during startup.** Register the Snake example folder through MCP and open it. Press A or START to play, steer with the directional buttons and press A to restart after hitting a wall. [Snake example](https://github.com/ecojust/pureTV/tree/desktop-v0.10.0/desktop/docs/examples/snake)
- **Online games download and verify their files before launching locally.** When starting a game or deploying it to a TV, you can see the download percentage and byte count. Retrying an interrupted download reuses verified files. Downloaded games can be replayed offline.
- **TV Apps lists launchers and media apps.** Web games have their own **Games** section. Select **Deploy to TV** on a game card to prepare the package and install it over ADB. Kart Rush and CF Transport Ship download a separate official TV APK on first deployment.
