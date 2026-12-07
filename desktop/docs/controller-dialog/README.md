# 手柄弹窗与灵敏度

游戏库右上角保留一个手柄入口。左侧显示实时输入、连接状态与必要的按键映射，右侧直接调节左右摇杆灵敏度；保存后保持窗口打开，下次进入游戏生效。主页按 START 打开同一窗口并聚焦左摇杆设置。鼠标打开时焦点留在关闭按钮，测试 A/B/方向输入不会误改设置；选中设置区域后可用手柄完成调整、恢复默认、保存和取消。

窄窗口纵向排列并允许内容滚动，低高度窗口缩小间距与模型，保持保存操作可达。Android 沿用原设置弹窗与入口，共用卡片、百分比和滑杆样式。

## 画面

以下来自浏览器模拟客户端，未连接实体手柄或电视。

![1280×720 手柄弹窗](desktop-1280.png)

![960×540 手柄弹窗](desktop-960.png)

## 验证

- `npm --prefix desktop run build`：TypeScript、841 条界面文案和 Vite 构建通过。
- `CHROMIUM_PATH=/usr/bin/chromium PLAYLINK_TEST_MATCH='gamepad tester|stick sensitivity' npm --prefix desktop run test:ui`：7 项通过，覆盖合并入口、保存/取消、实时输入、校准、重连、Wi-Fi 会话释放和窗口尺寸。
- `PLAYLINK_TEST_MATCH='game player exits with a held controller chord'`：1 项通过，返回库后不误开设置。
- `node android/tests/browser-controls.mjs`：20 项浏览器模拟输入检查通过，包含手柄与触屏设置、多触点和返回游戏库。
- `node android/tests/browser-tv.mjs`：8 项浏览器模拟电视检查通过，包含遥控器/手柄设置、取消与焦点恢复。
- 中英文 1280×720、960×540 和 600×720 截图目视检查；Android 横竖屏沿用内容滚动与焦点自动滚入视野。

未做实体手机、电视或手柄实测；本次没有发布新安装包。
