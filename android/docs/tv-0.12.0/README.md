# Android TV 0.12.0 界面验证

电视版与手机版共用下载器和网页资产，电视入口为 `index.html?tv=1`。本页记录电视库页/设置的浏览器验证；正式 APK 签名、CI、模拟器安装启动和发布证据由发布记录另行补充。网页资源与执行脚本哈希见[浏览器源文件收据](browser-source-hashes.json)。

## 已执行检查

```sh
node android/tests/browser-tv.mjs
node android/tests/browser-controls.mjs
```

- [电视结果](browser-results.json)：8组通过，包括遥控方向/确认/返回、标准手柄START及灵敏度调整保存、取消不保存、遥控原生搜索提交/清空/无匹配结果与取消保留查询、分类筛选及重绘焦点、下载取消、下载错误重试、游戏iframe键盘输入与灵敏度传递、手柄断开后不显示触屏控件、全目录末行滚动可达。
- 既有手机版完整`browser-controls.mjs`通过，覆盖触屏多点、设置、下载、错误处理、输入取消、游戏桥接和BACK+START返回；未将电视模式逻辑应用到手机版入口。
- 目视检查960×540和1280×720游戏库及设置。焦点清晰；540高布局压缩介绍区以显示首行游戏名称；分类横向滚动、游戏列表纵向滚动，导航会将目标和焦点边框滚入可见区域。设置弹窗完整可见。

截图：[游戏库960](library-960.png)、[游戏库1280](library-1280.png)、[设置960](settings-960.png)、[设置1280](settings-1280.png)。

## 证据边界

`physicalTvTested:false`、`physicalControllerTested:false`。浏览器使用真实客户端网页和本地游戏封面，但原生下载消息通道由`native-fixture.mjs`模拟；游戏内容为明确标注的输入传输测试场景，手柄由标准Gamepad API测试样本提供。这些结果验证界面和输入路由，不等同于Android原生桥、实体电视性能或61款游戏完整游玩验收。

首次脚本在调用`dialog.close()`后立即断言DOM已移除，未等待浏览器异步`close`事件，失败记录见[首次输出](browser-first-attempt.log)，[当时脚本](browser-first-attempt.mjs)保留；脚本修为等待弹窗移除后通过，未据此改产品。归档脚本的相对导入按原`android/tests/`目录解析。

随后末行滚动断言发现卡片底部超出视口0.39px且焦点外框贴边，[失败输出](browser-scroll-first-attempt.log)保留；为电视焦点目标增加12px滚动留白，最终全部通过。

原生模拟器检查发现WebView合成点击未可靠显示系统输入法后，电视搜索改由原生EditText对话框输入，提交通过受信任的`search`事件更新查询与卡片焦点。浏览器8组回归及既有手机版完整回归再次通过；浏览器只模拟该提交事件，不声称验证原生输入法可见性。修改前的[浏览器结果](browser-before-native-search.json)、[脚本](browser-before-native-search.mjs)和[源文件哈希](browser-before-native-search-hashes.json)保留，原生失败及复验由APK记录说明。

## 原生CI首次结果

首次构建的TV单元测试漏引入共享测试辅助类，见[日志](ci-test-source-first-failure.log)，已补齐测试sourceSets。随后独立构建遇到Maven依赖HTTP429，见[限流日志](ci-maven-rate-limit.log)，同一提交原样重试后编译、单元测试和lint通过。

`9f36c4b` 的Android TV模拟器可启动应用，但搜索的Activity IME可见性断言失败，见[原始日志](ci-ime-first-failure.log)。这不能单独区分WebView输入连接问题与浮动IME的观测差异；现改用原生EditText搜索对话框，检查真实IME窗口、输入提交和分层返回，最终结果待新的原生CI验证。

原生搜索取消后DOM焦点恢复复验：新增`search-cancel`事件仅在TV库页明确聚焦搜索框，保持原查询不变；游戏中忽略该事件。提交/取消都由原生对话框关闭、恢复WebView焦点后再通知网页。浏览器模拟对话框期间DOM失焦再关闭，验证恢复搜索焦点及原查询、提交首个结果焦点、游戏iframe不被取消事件抢焦点；TV8组及手机版完整浏览器回归均通过。修改前的[结果](browser-before-cancel-focus.json)、[脚本](browser-before-cancel-focus.mjs)和[收据](browser-before-cancel-focus-hashes.json)保留；原生IME及返回行为仍以真实模拟器结果为准。

## 原生搜索最终复验

`e0887da4815ea7e6a08f672e7580e7ad5df41313`两路Android TV仪器测试均通过：[独立流程47681859284](https://github.com/ecojust/PlayLink/actions/runs/47681859284) job146185207095、[统一流程47681859323](https://github.com/ecojust/PlayLink/actions/runs/47681859323) job146185129823。手机/电视编译、单元测试、lint及浏览器回归也通过。

真实API36 Android TV模拟器完成Leanback安装启动、方向键设置、可见系统IME、输入discard后两层返回取消、输入neon提交并聚焦结果、灵敏度保存/重启恢复/取消和库页返回退出。此处“真实”指运行Android系统的模拟器及实际原生按键、输入法和APK；没有实体电视/手柄测试。保留[该TV作业原始日志](ci-e088-tv-success.log)。最终正式签名包与发布验证见桌面发布证据。

前一提交的[取消焦点失败注释](ci-search-cancel-annotations.json)及[独立流程完整失败日志](ci-search-cancel-full.log)、模拟器准备阶段[ADB断连日志](ci-emulator-adb-failure.log)保留。Launcher的[首次](ci-launcher-maven-rate-limit.log)和[e088重验](ci-launcher-e088-maven-rate-limit.log)均因Maven HTTP429失败，分别原样重跑失败作业，未据此更换依赖或改产品。

## 正式交付

[0.12.0已公开发布](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.12.0)，手机/电视两APK固定证书签名、公开匿名下载、9条统一校验清单与TV实际manifest核验全部通过。[完整发布证据](../../../desktop/docs/release-0.12.0-evidence/README.md)。原生仪器运行的是同一固定源码的debug构建，公开release APK验证身份与签名；未做实体电视或实体手柄安装测试。
