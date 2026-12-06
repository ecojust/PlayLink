# PlayLink 0.12.0

## 简体中文

- 新增独立 Android TV 客户端，提供电视桌面入口、横屏游戏库、大屏焦点和遥控器方向/确认/返回操作。电视版直接下载完整游戏包并离线游玩，不需要电脑；游戏操作能力取决于各游戏，复杂游戏建议使用蓝牙或 USB 手柄。
- 手机版与电视版使用不同包名，可同时安装，游戏下载和存档分别保存在各自应用中。手机版继续保留触屏手柄；电视版游戏画面不叠加手机触屏控件。
- 桌面与 Android 游戏库主页新增左右摇杆灵敏度设置，分别调节移动和瞄准（25%–200%，默认100%）。设置支持手柄；手机版还支持触屏。保持键盘、鼠标和数字菜单输入不受灵敏度影响。
- 补齐运输船、爆裂实验室、铁垒行动、梵高突击的右摇杆模拟瞄准，新增长按 BACK＋START 返回游戏库；修复部分手柄读取异常后的恢复问题。
- Windows、macOS、Linux、Android 手机和 Android TV 使用同一版本统一发行。Android 两版均需8.0或以上并保持 WebView 更新；沿用固定发布证书，手机版可以覆盖升级。GitHub Release 与应用内更新服务器同步是独立步骤。

验证范围与限制：61款游戏完成输入源码复核，动态回归覆盖重点游戏与客户端流程，并不代表61款完整通关或所有手柄型号兼容。浏览器、CI模拟器及实体设备实测分别记录；实体手机、电视及具体手柄型号尚未逐一验收。详见[手柄输入验收](https://github.com/ecojust/PlayLink/blob/desktop-v0.12.0/reference/docs/guide/gamepad-sensitivity/README.md)与[Android说明](https://github.com/ecojust/PlayLink/blob/desktop-v0.12.0/android/README.md)。

## 繁體中文

- 新增獨立 Android TV 客戶端，提供電視桌面入口、橫向遊戲庫、大螢幕焦點及遙控器方向／確認／返回操作。可直接下載完整遊戲並離線遊玩，不需要電腦；複雜遊戲建議使用藍牙或 USB 手把。
- 手機版與電視版可同時安裝，遊戲與存檔分開儲存。手機版保留觸控手把；電視版遊戲畫面不疊加手機觸控按鈕。
- 桌面與 Android 首頁新增左右搖桿靈敏度（25%–200%，預設100%），分別調整移動與瞄準；支援手把操作，手機版亦支援觸控，保留鍵鼠與數位選單輸入。
- 補齊運輸船、爆裂實驗室、鐵壘行動、梵高突擊的右搖桿類比瞄準，支援長按 BACK＋START 返回遊戲庫，修復部分手把讀取異常後的恢復問題。
- Windows、macOS、Linux、Android 手機與 Android TV 同版發行。Android 需要8.0以上及更新的 WebView，沿用固定簽章；GitHub 發行與更新伺服器同步為獨立步驟。

驗證限制：61款為輸入原始碼複核，動態回歸只涵蓋部分遊戲與客戶端流程，不代表全部通關或實體裝置驗收。

## English

- Adds a standalone Android TV client with a TV launcher entry, landscape library, visible focus and remote D-pad/confirm/back navigation. Download complete game packages and play offline without a computer. Game controls vary by title; use a Bluetooth or USB controller for complex games.
- Phone and TV clients have separate package identities and may coexist. Downloads and saves remain separate. Phone touch controls are retained; the TV player does not overlay phone controls.
- Adds separate movement and aiming stick sensitivity settings to the desktop and Android libraries (25%–200%, default 100%). Settings support controllers and phone touch input without changing keyboard, mouse or digital menu controls.
- Restores analog right-stick aiming in CF Transport Ship, Clawd Pop, Operation Ironhold and Gogh Strike. Hold BACK + START to return to the library. Includes recovery after certain controller polling failures.
- Windows, macOS, Linux, Android phones and Android TV ship together. Both Android clients require Android 8.0+ and an updated WebView. The pinned signing certificate is retained; the phone APK supports upgrading the previous phone release. GitHub releases and the update server are published separately.

Validation limits: all 61 games received source-level input review, with dynamic regression covering selected games and client flows. This is not evidence of full playthroughs or compatibility with every physical device/controller. See the Android guide and input verification records for precise coverage.
