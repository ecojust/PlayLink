# PlayLink 0.11.0

## 简体中文

- 桌面客户端统一处理 USB、蓝牙和 PlayLink 手柄输入。标准手柄保留模拟摇杆与扳机；需要映射的设备可在手柄测试中设置九键及方向摇杆，断开或失焦时清除按住状态。
- 完成当前 61 款游戏的菜单与玩法输入源码审计，补齐 7 款游戏的具体操作缺口。游戏详情显示当前检测到的手柄，移除 Wi-Fi 专属引导；返回游戏列表面板移至左侧，避免触发全屏窗口顶部区域。
- 《长夜薪火》等 30 款适用游戏接入公共 SDK 的 30 秒自动保存，提供保存／载入中的反馈及失败提示，仅在各游戏允许保存的有效状态触发。各游戏分别保存完整场景、安全地点、永久进度或关卡／波次／生涯检查点；企鹅雪道另对失败的记录写入定时重试。
- 61 款游戏新增构建时间，桌面与独立网页的左侧返回面板按本地时区显示实际挂载的 PlayLink 游戏包组包时间。现有游戏包的这项元数据从本次发行开始记录；未提供元数据的本地项目显示“未提供”。
- Windows、macOS、Linux 和 Android 手机继续统一发布。Android 需要 8.0 或以上，沿用原包名和固定证书；桌面配置与已下载游戏保留。从 pureTV Manager 0.10.7 或更早版本升级时，请退出旧程序后手动安装 PlayLink。GitHub Release 与应用内更新服务器同步是独立步骤。

验证范围：61 款均完成输入源码审计，自动化和浏览器检查覆盖其中的部分场景；具体手柄型号、实体设备及完整通关尚未逐一验证。详见[逐款覆盖与存档范围](https://github.com/ecojust/PlayLink/blob/desktop-v0.11.0/reference/docs/guide/game-support.md)。

## 繁體中文

- 桌面客戶端統一處理 USB、藍牙與 PlayLink 手把輸入。標準手把保留類比搖桿與扳機；需要映射的裝置可在手把測試中設定九鍵及方向搖桿，斷線或失去焦點時清除按住狀態。
- 完成目前 61 款遊戲的選單與遊戲操作原始碼審查，補齊 7 款遊戲的具體操作缺口。遊戲詳情顯示目前偵測到的手把，移除 Wi-Fi 專屬引導；返回遊戲庫面板移至左側，避免觸發全螢幕視窗頂端區域。
- 《長夜薪火》等 30 款適用遊戲接入共用 SDK 的 30 秒自動儲存，提供儲存／載入中的回饋及失敗提示，僅在各遊戲允許儲存的有效狀態觸發。各遊戲分別儲存完整場景、安全地點、永久進度或關卡／波次／生涯檢查點；企鵝雪道另會定時重試失敗的紀錄寫入。
- 61 款遊戲新增建置時間，桌面與獨立網頁的左側返回面板依本地時區顯示實際掛載的 PlayLink 遊戲套件組包時間。現有遊戲套件的這項中繼資料從本次發行開始記錄；未提供中繼資料的本地專案顯示「未提供」。
- Windows、macOS、Linux 與 Android 手機繼續統一發行。Android 需要 8.0 或以上，沿用原套件名稱與固定憑證；桌面設定與已下載遊戲會保留。從 pureTV Manager 0.10.7 或更早版本升級，請先結束舊程式再手動安裝 PlayLink。GitHub 發行與應用程式內更新伺服器同步是獨立步驟。

驗證範圍：61 款均完成輸入原始碼審查，自動化與瀏覽器檢查涵蓋其中的部分場景；特定手把型號、實體裝置及完整通關尚未逐一驗證。詳見[逐款覆蓋與存檔範圍](https://github.com/ecojust/PlayLink/blob/desktop-v0.11.0/reference/docs/guide/game-support.md)。

## English

- Desktop now unifies USB, Bluetooth and PlayLink controller input. Standard controllers retain analog sticks and triggers. Devices requiring a mapping can learn nine buttons and directional axes in the controller tester; disconnecting or losing focus clears held inputs.
- Audited menu and gameplay input consumers across all 61 listed games and fixed specific control gaps in seven games. Game details show currently detected controllers instead of Wi-Fi-only instructions. The return-to-library panel moves to the left, away from the top edge of fullscreen windows.
- Thirty suitable games, including Emberwake, use the shared SDK's 30-second autosave with saving/loading feedback and error reporting. Each game saves only when its state permits. Depending on the game, saves restore a full scene, a safe location, permanent progress, or a level, wave or career checkpoint. Penguintrack separately retries failed record writes.
- All 61 games now include build-time metadata. Desktop and standalone web return panels display the mounted PlayLink game package's assembly time in the local timezone. This release records that metadata for existing game packages for the first time. Local projects without metadata show that the time is unavailable.
- Windows, macOS, Linux and Android phones continue to ship together. Android requires 8.0 or later and retains the existing package identity and signing certificate. Desktop settings and downloaded games are retained. To upgrade from pureTV Manager 0.10.7 or earlier, quit the old app and manually install PlayLink. GitHub releases and the in-app update server are published separately.

Validation scope: all 61 games received source-level input audits, with automated and browser checks covering selected scenarios. Individual controller models, physical devices and full playthroughs have not all been tested; see the [per-game coverage and restore scope](https://github.com/ecojust/PlayLink/blob/desktop-v0.11.0/reference/docs/guide/game-support.md).
