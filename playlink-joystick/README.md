# PlayLink 手柄接入与测试

PlayLink 中的网页游戏可以通过 JavaScript SDK 接收手柄输入。开发自己的 TCP 宿主时，可参考下面的协议，并用虚拟手柄验证九键输入。测试工具使用 Python 3.8+ 标准库。

## 网页游戏 SDK

将单文件 `playlink-gamepad.js` 放入游戏目录，在入口 HTML 中用 `<script src="./playlink-gamepad.js"></script>` 加载即可。SDK 无需安装依赖，游戏可以随本地资源一起打包到电视上。管理器负责向网页转发 Wi-Fi 手柄输入，SDK 将不同来源的输入映射到相同的九个按键。[下载 SDK](playlink-gamepad.js)

```js
const controls = PlayLinkGamepad.connect({
  onInput({id, key, pressed, count}) {
    if (key === "LEFT") setMovingLeft(id, pressed);
    if (key === "A" && pressed) addPoints(id, count);
  },
  onPlayers(players) {
    showPlayers(players.map(({id, controllerId}) => `P${id} · ${controllerId}`));
  }
});
```

管理器的游戏卡片通过父窗口转发输入，导入的本地游戏通过 `puretvSocket` 接收输入。使用 Android Game Kit 宿主的游戏从原生房间接收 Wi-Fi 和扫码手机手柄输入；已有游戏也可以通过 `PureGameHost.snapshot()` 获取 SDK 保留的移动、瞄准双摇杆值和短按。电脑上的标准 USB／蓝牙手柄也由 SDK 读取，十字键和左摇杆都能控制方向。需要双摇杆、模拟扳机或扩展按钮的游戏可在每帧调用 `PlayLinkGamepad.getGamepads()` 获取原始设备数组，沿用自己的键位映射。使用 `puretvSocket` 的电视 APK 通过原生宿主转发 USB／蓝牙手柄。

新版桌面源码由客户端统一采集 USB／蓝牙输入并送入同一个手柄房间，游戏继续使用上述接口。宿主状态中的 `systemGamepads:true` 表示客户端负责实体手柄；SDK 不再重复读取同一设备。`getGamepads()` 返回宿主标准化的按钮和模拟轴，断开或失焦时清空输入。未使用新版客户端的独立网页仍保留原生 Gamepad API 读取。非标准映射设备需先在客户端「手柄测试」完成九键设置；只有操作系统／WebView 能识别的设备才能配置。

示例中的 `setMovingLeft`、`addPoints` 和 `showPlayers` 由游戏实现。仓库附带两个可以从管理器直接打开的游戏示例。[果园贪吃蛇](../desktop/docs/examples/snake/) · [五步冲线](../desktop/docs/examples/button-race/)

| 接口 | 用法 |
| --- | --- |
| `onInput(event)` | `id` 是玩家席位，`controllerId` 是设备标识。`key` 为 `UP`、`DOWN`、`LEFT`、`RIGHT`、`START`、`A`、`B`、`X` 或 `Y`。移动等持续动作使用 `pressed` 更新每个玩家的按住状态。按下时 `count` 表示本次新增的按键次数，可以包含两次采样之间的多次短按。松开时 `pressed` 为 `false`，`count` 为 0。 |
| `onPlayers(players)` | 已连接玩家的列表，每项含 `id`、`controllerId` 和 `transport`。列表为空表示当前没有手柄。 |
| `onStatus(status)` | 接收 `connecting`、`ready`、`error` 和 `closed`，显示输入服务状态。已连接的设备见 `onPlayers`。 |
| `controls.close()` | 在同一网页切换或退出游戏时调用，会清理本次订阅。 |

#### 客户端摇杆灵敏度

桌面/Android主页保存左右摇杆响应设置，打开游戏时传入 `playlinkMoveSensitivity` 和 `playlinkAimSensitivity` 查询参数（0.25–2，缺省1）。SDK 的 `getGamepads()` 与原生兼容入口只调整模拟轴响应，不改鼠标、键盘、按钮或扳机；满幅仍保持最大速度。`getSensitivity()` 返回只读 `{move, aim}`。SDK菜单/数字方向读取保留原始阈值。不要在消费者里再次套用曲线。

快照游戏的桥接 `aimX`/`aimY` 保留标准手柄右摇杆，受前后台与重新连接的释放门控约束；共享 `createInputReducer()` 将其带到游戏输入帧，并在取消/无效状态归零。纯数字方向游戏无需假装具备模拟移动。完整验收范围见[设置与输入检查](../reference/docs/guide/gamepad-sensitivity/README.md)。

## 原生摇杆驾驶与手柄菜单

已经直接读取摇杆／扳机的游戏，可以保留原来的驾驶或瞄准输入，用 `createMenuReader()` 补齐菜单操作。每帧把已有宿主输入帧及菜单是否可见传给 `sample(frame, menuVisible)`；菜单中会合并实体手柄的九键边沿，正常游戏时返回原宿主帧。帧中的 `buttons` 和 `pressed` 使用上表的九个按键名，取消输入时设置 `cancelled:true`。

```js
const menuReader = PlayLinkGamepad.createMenuReader();
function update() {
  const hostFrame = controller.poll(); // 游戏已有的宿主输入适配器
  const menuFrame = menuReader.sample(hostFrame, isMenuVisible());
  updateMenu(menuFrame.pressed);
  const pads = PlayLinkGamepad.getGamepads().map(pad => menuReader.filterGamepad(pad));
  updateDriving(hostFrame, pads); // 沿用原始模拟摇杆／扳机规则
}
```

`sample` 在菜单关闭时仍需每帧调用，以观察按键释放。`filterGamepad` 保留模拟轴，并屏蔽已经用于菜单的按住按钮，直到用户松开，避免确认键进入游戏后又触发漂移、开火或暂停。游戏应只用合并帧处理菜单，驾驶仍使用原宿主帧与经过过滤的原始手柄，避免重复执行同一输入。

### 游戏存档

游戏可以直接调用 SDK 读写本机存档。第一个参数使用游戏清单中的固定 ID，第二个参数是游戏自定的槽位名。两者均为非空字符串。使用相同的 ID 和槽位再次写入，即可更新进度。

```js
const gameId = "orchard-snake";
const progress = PlayLinkGamepad.readSave(gameId, "checkpoint");
if (progress !== null) resumeGame(progress);

// 在游戏自己的存档点调用
const saved = PlayLinkGamepad.writeSave(gameId, "checkpoint", {level: 3, score: 240});
if (!saved) showSaveError();
```

`writeSave(gameId, slot, value)` 接受 JSON 数据。写入成功返回 `true`，参数无效、数据无法序列化或本地存储不可写时返回 `false`。`readSave(gameId, slot)` 返回解析后的数据；槽位为空、参数无效、存档损坏或本地存储不可读时返回 `null`。游戏自行选择存档时机，并负责识别和升级自己的数据格式。

存档按游戏 ID 与槽位保存于当前浏览器或 WebView 的 `localStorage`，在同一来源重新打开游戏后可以继续读取。独立桌面播放器默认按游戏 ID 使用固定端口。端口被占用或手动改用其他端口时，浏览器将使用该端口对应的存储。恢复原端口即可继续读取原存档。清理站点或应用数据会删除存档。读写接口在加载 SDK 后即可使用，无需先连接手柄。

#### 每 30 秒自动保存

有完整存档格式的游戏可以选择接入 `createAutosave`。SDK 负责定时与状态通知，游戏负责生成能够恢复的快照、校验格式和执行恢复；它不会自动保存任意 JavaScript 对象或自动覆盖当前游戏。

```js
const autosave = PlayLinkGamepad.createAutosave({
  gameId: 'my-game',
  slot: 'auto',
  intervalMs: 30000, // 默认值；最短 1000 ms
  ready: () => game.started && !game.dead && !game.loading,
  capture: () => ({version: 1, level: game.level, inventory: [...game.inventory]}),
  restore: saved => {
    if (saved.version !== 1) return false;
    restoreGame(saved);
  }
});

// 用户选择“继续游戏”时才读取并恢复。游戏自己决定是否允许此时读档。
const loaded = await autosave.load();
// 手动保存与定时保存共享同一条队列。
const saved = await autosave.saveNow('manual');
// 离开此局／销毁游戏实例时停止定时器与页面监听。
autosave.stop();
```

`ready()` 必须返回布尔值，返回 `false` 时不会显示保存提示或调用 `capture()`。`capture()` 可以异步返回快照；`null`／`undefined` 表示当前没有可保存进度，会跳过且保留原档。默认使用与 `readSave`／`writeSave` 相同的 JSON 槽位，无法序列化、存储不可用或配额不足都会返回失败，不显示成功。游戏暂停时，只要 `ready()` 仍为 `true`，定时保存仍可继续；`pause()` 停止定时保存但允许 `saveNow()`，`resume()` 重新等待完整的 30 秒周期。

已有 IndexedDB 或自定义存档格式的游戏可提供 `persist(snapshot)` 与可选的 `read()`。此时 SDK 不会对快照做 JSON 转换，因此 Map、类型化数组和带引用的结构可沿用原来的序列化方案。**`persist` 必须在实际持久化完成后返回或 resolve `true`**；返回 `false`／`undefined` 或抛出异常都视为失败。IndexedDB 应等待事务的 `oncomplete`，不能仅凭单次请求的 `onsuccess` 报告成功。旧保存函数如果吞掉异常，需要先改为可靠的布尔返回值。

```js
const autosave = PlayLinkGamepad.createAutosave({
  gameId: 'existing-game',
  ready: () => currentRun !== null,
  capture: () => serializeRun(currentRun),
  persist: async snapshot => {
    await commitExistingSaveTransaction(snapshot);
    return true;
  },
  read: () => readExistingSaveTransaction(),
  restore: snapshot => restoreExistingRun(snapshot)
});
```

`saveNow()` 返回 Promise：`true` 为已提交，`false` 为失败，`null` 为尚未就绪、跳过或取消。`load()` 仅在显式调用且提供 `restore` 时读档；读取／解析错误、恢复抛错或返回 `false` 均为失败，空槽返回 `null`。同一实例的保存／读取不会并发；重复保存共用正在执行的 Promise，相反类型的操作在忙碌时返回 `null`。`stop()` 会阻止尚未完成的快照在稍后写入；已经交给自定义持久化函数的事务不能被 SDK 回滚。页面离开时清除定时器并取消未提交工作，恢复页面后重新计时，不依赖不可靠的异步卸载保存。

保存状态通过 `onStatus(detail)` 和当前窗口的 `playlink:save-status` CustomEvent 通知。`detail` 包含 `type:'playlink:save-status'`、`gameId`、`slot`、`operation`（`save`／`load`）、`operationId`、`status` 与 `reason`。`status` 为 `saving`、`saved`、`loading`、`loaded`、`skipped`、`empty`、`error` 或 `cancelled`；出错时还含 `error` 简短说明。SDK 默认在顶部显示可访问的保存／读取提示，适用于没有网页外壳的 Android 或本地入口。只有实际提交／恢复成功后显示成功，跳过、空槽和取消会收起对应提示。多个槽位按 `operationId` 区分，旧操作取消不会清除另一个正在执行的保存。拥有自己提示栏的游戏宿主应在这个可取消事件中调用 `event.preventDefault()` 接管显示，避免重复提示。跨 iframe 转发时，宿主必须核对来源窗口、origin 和游戏 ID。SDK 不等待提示动画，也不会因为 UI 回调异常影响存档结果。

在仓库根目录运行 `node --test playlink-joystick/test-gamepad.cjs`，可检查 SDK 输入、存档读写及示例中脚本的一致性。

## 用虚拟手柄测试游戏

在电视或开发机启动游戏的 TCP 输入服务。在电脑进入本目录，把下例地址换成游戏主机的实际 IP，然后启动桥接程序。

```sh
python3 bridge.py 192.168.1.100 --port 63485
```

打开 [虚拟手柄](http://127.0.0.1:8767/)，点「连接游戏」。可使用鼠标、触控或键盘方向键、Enter 和 A/B/X/Y。按住约 500 ms 触发长按。虚拟手柄使用指定地址直连，用于验证游戏的 TCP 输入协议。mDNS 发现可另用实体手柄的 GPIO 23 搜索键验证。

## 用监测页检查手柄输出

也可以用参考服务接收实体或虚拟手柄的输入，观察每只手柄的连接和按键状态。

```sh
python3 server.py --host 0.0.0.0 --port 63485
```

打开 [手柄监测页](http://127.0.0.1:8766/)。实体手柄填写电脑的局域网 IP。虚拟手柄在同一台电脑上测试时使用 `python3 bridge.py 127.0.0.1 --port 63485`。

## 游戏 App 接入 PlayLink Wi-Fi 手柄

- 支持手柄自动发现的游戏 App，必须在局域网提供 TCP 手柄输入服务，并通过 mDNS/DNS-SD 发布 `_puretv._tcp`。可由游戏 App 自行实现，也可复用 PlayLink 原生宿主统一发布的服务，由宿主将输入转发给当前游戏。
- Android TV 端先启动 TCP 监听，再用 `NsdManager` 注册服务。发布可辨认的实例名及实际监听端口，默认端口为 `63485`，TXT 属性使用 `version=1`。停止服务时撤销注册。
- TCP 服务按换行读取 UTF-8 JSON，使用 `controller_id` 区分手柄，按 `key`、`action`、`pressed` 处理输入，并用相同的 `seq` 回复逐行 JSON ACK。重连时用 `sync` 更新按键状态。
- 验收时让电视与手柄加入同一局域网，确认手柄能发现广播的地址和端口。当前固件只在发现单个服务时自动连接。连接后验证按下、松开和断线重连。

### 游戏侧边的连接标识

游戏端在手柄连接后显示手柄图标、玩家席位（1P／2P）和实际 `controller_id`，双手柄分别显示。连接 ID 用来辨认设备，不能用临时会话号或服务地址代替；断线后及时更新，游戏收起扫码面板时仍保留连接标识。

当前发布的 ESP32 固件和 Python SDK 没有在 `hello`、`ping` 或 `button` 中上报 RSSI，因此游戏不显示信号强度。电视自身的 Wi-Fi 信号和 TCP 心跳间隔不能代替手柄的无线信号强度。

### Android TV 的 NsdServiceInfo 字段

| 字段 | 注册要求 |
| --- | --- |
| `serviceType` | 必须为 `_puretv._tcp`，与手柄搜索的服务类型一致 |
| `serviceName` | 使用可辨认的实例名，例如 `客厅电视` |
| `port` | 必须是 TCP 服务实际监听的端口，默认使用 `63485` |
| TXT `version` | 使用 `setAttribute("version", "1")` 声明协议版本。当前 ESP32 固件尚未按此字段筛选 |

### 按键消息字段

| 实体按键 | 上 | 下 | 左 | 右 | 确认 / START | A | B | X | Y |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `key` | `UP` | `DOWN` | `LEFT` | `RIGHT` | `START` | `A` | `B` | `X` | `Y` |

| 字段 | 类型 | 约定 |
| --- | --- | --- |
| `type` | 字符串 | 按键消息固定为 `button` |
| `seq` | 整数 | 手柄逐条递增的消息序号，重启后重新计数 |
| `controller_id` | 字符串 | 基于 ESP32 出厂 MAC 生成的手柄 ID |
| `key` | 字符串 | 使用上表中的值，区分大小写 |
| `pressed` | 布尔值 | 当前是否按住该键 |
| `action` | 字符串 | `down`、`tap`、`long_press`、`long_release` 或 `sync` |
| `duration_ms` | 整数 | 已按住的毫秒数，`down` 和 `sync` 为 0 |

`down` 和 `long_press` 的 `pressed` 为 `true`。短按松开时发送 `tap`，长按松开时发送 `long_release`，两者的 `pressed` 为 `false`。`sync` 携带各键当前状态。搜索键只触发手柄本机的服务发现。

```json
{"type":"button","seq":12,"controller_id":"esp32-001122334455","key":"A","pressed":true,"action":"down","duration_ms":0}
```


服务端示例见 [server.py](server.py)。建立连接后手柄发送 `hello` 和九条 `sync`，随后约每五秒发送 `ping`。`hello` 和 `ping` 携带 `type`、`seq` 和 `controller_id`。每条消息的 ACK 形如 `{"type":"ack","seq":12}`，以换行结束。游戏端在连接断开时应清除该连接的按键状态，避免按键卡住。

## Python SDK

将 [joystick_sdk.py](joystick_sdk.py) 放到自己的项目中。虚拟手柄网页的 TCP 桥接也使用这个 SDK。

```python
import time
from joystick_sdk import JoystickClient

controller = JoystickClient("192.168.1.100", 63485)
controller.connect()
try:
    controller.button("A", "down")
    time.sleep(0.1)
    controller.button("A", "tap", duration=100)
finally:
    controller.disconnect()
```

每个实例拥有独立手柄 ID。连接后自动发送 `hello` 和九键初始同步。调用方负责将输入映射为 `down`、`tap`、`long_press` 和 `long_release`，并约每五秒调用一次 `ping()`。断线后可再次调用 `connect()`。

## ESP32 固件

[playlink-esp32dev.bin](firmware/playlink-esp32dev.bin) 是经典 ESP32 Dev Module（PlatformIO `esp32dev`）的合并烧录镜像，包含九键输入和 GPIO 23 搜索键。镜像不含本机 Wi-Fi 凭据。

使用 esptool 4.x，将下列串口改成开发板实际串口。

```sh
python3 -m esptool --chip esp32 --port /dev/cu.usbserial-0001 write_flash 0x0 firmware/playlink-esp32dev.bin
```

SHA-256 为 `6f0e3e2d552ae718f749b3f62da877616f4406263c8b8beed17bbe5433dcb277`。
