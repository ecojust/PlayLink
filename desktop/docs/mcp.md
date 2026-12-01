# 用 MCP 接入本地游戏与管理电视

pureTV Manager 从 0.10.0 起提供两个标准输入输出（stdio）服务。在制作网页游戏时，选用游戏页提供的 `puretv-games`。两个服务都需要保持管理器窗口打开。在电脑上游玩和测试手柄无需连接电视或配置 ADB。

| 任务 | 在哪里复制配置 | 服务名 | 启动参数与会话文件 |
| --- | --- | --- | --- |
| 载入自制网页游戏、测试手柄 | 游戏 → 本地游戏 → 游戏 MCP | `puretv-games` | `--game-mcp`、`game-mcp-session.json` |
| 管理电视、应用和启动器 | 设备连接 → 设备 MCP | `puretv` | `--mcp`、`mcp-session.json` |

## 配置

在本地游戏页展开「游戏 MCP」，点击「复制游戏 MCP 配置」，或在设备连接页点击「复制设备 MCP 配置」。将复制的 JSON 中对应的服务加入 Agent 客户端的 `mcpServers`，然后在客户端连接该服务。若需要同时使用游戏和设备工具，把两项合并到同一个 `mcpServers` 对象。下面是 macOS 上的例子，请使用自己窗口显示的可执行文件和会话文件路径。

```json
{
  "mcpServers": {
    "puretv-games": {
      "command": "/Applications/pureTV Manager.app/Contents/MacOS/puretv-desktop",
      "args": ["--game-mcp", "/Users/you/Library/Application Support/com.ecojust.puretv.manager/game-mcp-session.json"]
    },
    "puretv": {
      "command": "/Applications/pureTV Manager.app/Contents/MacOS/puretv-desktop",
      "args": ["--mcp", "/Users/you/Library/Application Support/com.ecojust.puretv.manager/mcp-session.json"]
    }
  }
}
```

Windows 的 `command` 使用已安装的管理器 EXE 或便携 EXE，Linux 使用管理器的实际可执行文件。两种代理分别读取自己的本机会话文件。管理器在 `127.0.0.1` 监听，每次启动生成随机凭据，验证请求凭据并拒绝携带浏览器 Origin 的请求。Agent 配置只需包含可执行文件和会话文件的路径。管理器重启后，在 Agent 客户端重新连接服务。若移动了可执行文件，请从相应页面重新复制配置。

**0.9.0 版本** 在游戏页和设备页给出同一个 `puretv` 配置，使用 `--mcp` 和 `mcp-session.json`，其中同时包含游戏和设备工具。使用该版时，等主界面显示后再调用 `open_local_game`。若已收到 `requested: true` 却没有打开游戏，可用同一 ID 再请求一次。升级到 0.10.0 后，保留 `puretv` 用于设备管理，再从「游戏 → 本地游戏」复制游戏配置。

## 接入自制网页游戏

已发布的 0.10.0 可以在电脑上打开含 `index.html` 的游戏目录，并使用游戏 MCP 测试手柄。以下名称与封面校验、封面卡片及本地游戏电视部署适用于本仓库当前源码。

准备一个可以直接运行的静态目录。使用 Vite 等构建工具时，选择构建后的 `dist/`，将脚本、图片和音频一并放入其中，网页用相对 URL 加载它们（例如 `./assets/game.js`，Vite 可设 `base: "./"`）。在 `index.html` 旁创建 `game.json`，并将真实的游戏封面放在清单指定的位置。

```json
{
  "title": "果园贪吃蛇",
  "cover": "cover.png"
}
```

在「游戏 → 本地游戏」选择这个目录。名称须为 1 至 120 个字符，`name` 也可作为 `title` 的别名。`cover` 是相对于游戏根目录的文件路径，须指向目录内可解码的 PNG 或 JPEG，大小最多 4 MiB，宽和高各最多 4096 像素。校验通过后会显示与线上游戏相同样式的封面卡片。点击封面即可游玩，重新打开可读取目录中更新的网页。旧版登记的项目只要网页入口仍在，就能继续在电脑上玩。若卡片提示补充资料，请补好名称和封面，再添加原目录，已有游戏 ID 会保留，也可启用电视部署。

可直接选择以下任一示例目录，里面都有入口、清单和封面。

- **果园贪吃蛇**。按 A 或 START 开始，按方向键转弯。吃到食物会得分，撞墙后按 A 重开。[示例目录](examples/snake/) · [客户端实测截图](examples/snake-playing.png)
- **五步冲线**。让一号玩家连按五次 A 到达终点，也可以从 Agent 发送测试按键。[示例目录](examples/button-race/)

`puretv-games` 的 `tools/list` 包含以下六个工具。

| 工具 | 参数 | 结果 |
| --- | --- | --- |
| `register_local_game` | `directory` 本机绝对路径，可选 `title`、`cover` | 当前源码会先校验名称和封面，再登记目录并刷新列表。同一目录再次登记会沿用 ID |
| `list_local_games` | 无 | 返回本机已登记的游戏 |
| `open_local_game` | `id` | 请求管理器打开已登记的游戏。返回 `requested: true` 表示已接受请求，界面就绪后会自动打开。同一游戏的待处理请求会合并；游戏已打开时返回 `alreadyOpen: true`。切换游戏前请先退出当前游戏 |
| `get_gamepad_protocol` | 无 | 返回 WebSocket 接入方式、按钮名及 JS 示例 |
| `get_gamepad_state` | 无 | 返回 `active`；手柄服务就绪后还包含 `localGameId`、`session`、`players`、`revision`、TCP 手柄数 `connections` 与网页订阅数 `webSocketClients` |
| `test_gamepad_button` | 当前 `session` 和 `key` | 占用一个空闲玩家位，通过 TCP 测试一次按下与释放，然后断开。返回服务实际观察到的 `afterPress`、`afterRelease` |

在当前源码中，MCP 显式传入的 `title` 和 `cover` 分别覆盖清单的对应字段。目录中若没有 `game.json`，可同时传这两项来登记。若已有清单但 JSON 损坏，请先修复文件。0.10.0 的登记参数只有 `directory` 和可选的 `title`。

### 用 JavaScript SDK 接收手柄输入

将 `puretv-gamepad.js` 复制到游戏的发布目录，与 `index.html` 一起打包。游戏订阅按键和席位变化即可。SDK 会读取管理器或本地游戏电视 APK 提供的 `puretvSocket`，处理连接、按键计数和松开事件。[下载 SDK](../../puretv-joystick/puretv-gamepad.js) · [完整接入说明](../../puretv-joystick/README.md#网页游戏-sdk)

游戏可用固定的游戏 ID 和槽位保存 JSON 数据，例如 `PureTVGamepad.writeSave('button-race', 'progress', { steps: 3 })`。以后打开游戏时，调用 `PureTVGamepad.readSave('button-race', 'progress')` 即可读取。存档保存在当前设备和网页源，手柄未连接时也可使用。

下面的页面显示已连接玩家，累计一号手柄按下 A 的次数。上面的两个游戏示例已包含同一份 SDK，可直接从管理器打开。

```html
<!doctype html>
<meta charset="utf-8">
<p id="players">等待手柄连接</p>
<p>一号玩家按 A 的次数 <output id="score">0</output></p>
<script src="./puretv-gamepad.js"></script>
<script>
  const score = document.getElementById("score");
  const players = document.getElementById("players");
  let presses = 0;
  PureTVGamepad.connect({
    onPlayers(seats) {
      players.textContent = seats.map(p => `P${p.id} · ${p.controllerId}`).join("，") || "等待手柄连接";
    },
    onInput({id, key, pressed, count}) {
      if (id === 1 && key === "A" && pressed) {
        presses += count;
        score.textContent = String(presses);
      }
    }
  });
</script>
```

用以下 MCP 调用在管理器中打开并验证游戏。

```text
register_local_game {"directory":"/absolute/path/to/dist"}
open_local_game {"id":"<上一步返回的 id>"}
get_gamepad_state {}
test_gamepad_button {"session":"<本次游戏的 session>","key":"A"}
```

确认 `localGameId` 对应刚打开的游戏，并等到 `webSocketClients` 大于零，再运行按键测试。`afterPress` 和 `afterRelease` 显示电脑端手柄服务收到的输入。再用游戏画面的计分、移动或进度确认游戏也响应了按键。接入 pureTV Wi-Fi 手柄后，也可以通过 `get_gamepad_state` 查看实际按键和计数。

### 在电视上运行自己的游戏

使用当前源码构建的管理器，在「设备连接」连接电视并完成 ADB 授权，确认目标设备和 Android 用户。从「本地游戏」卡片点击「部署到电视」。管理器用登记名称和封面生成电视应用，把本地网页资源按原目录结构打入 APK 并安装。在电视的应用列表中按该名称打开游戏。游戏内容或封面更新后，重新部署即可把修改带到电视。

本地游戏 APK 需要 Android 8.0（API 26）或更高版本。电视从安装包中加载网页资源，请把通过 CDN 等外部地址引用的脚本、图像、字体等依赖放进发布目录，并在网页中改用相对 URL。打包时会跳过点文件、`node_modules` 和签名密钥等开发文件。若提示资源是符号链接，请将该资源的实际文件放入发布目录。

电视端运行自己的手柄服务。SDK 会读取本次游戏的 `puretvSocket`，电视遥控器的方向键和确认键（A）、USB／蓝牙游戏手柄，以及同一局域网内的 pureTV Wi-Fi 手柄都能向它发送输入。运行上面的五步冲线示例时，可在电视上连续按五次确认键检验。MCP 的状态和模拟按键针对电脑中当前打开的游戏。

## 设备管理工具

`puretv` 使用窗口当前的电视、Android 用户、ADB 配置、操作锁和操作记录。用 `get_state` 可确认当前设备和用户。

| 工具 | 参数 | 行为 |
| --- | --- | --- |
| `get_local_network` | 无 | 刷新当前电脑的局域网 IPv4、网卡与子网前缀；无需 ADB 或电视连接，返回共享状态 |
| `get_interface_preferences` | 无 | 读取当前窗口的语言和主题偏好 |
| `set_interface_preferences` | 可选 `locale`、`theme` | 保存偏好并立即同步窗口；语言 zh-CN / zh-TW / en，主题 emerald / ocean / graphite |
| `get_state` | 无 | 当前设备、ADB 状态、应用、启动器、原桌面、最近 200 项记录和消息；忙碌时返回最近快照 |
| `get_status` | 无 | 是否正在操作、是否请求取消、ADB 下载 `progress`、市场 `marketProgress` 和最近快照 |
| `set_adb_path` | `path` | 设置本机 ADB 可执行文件；空字符串自动寻找，需先断开电视 |
| `connect` | `host`, `port` | 连接电视，已授权时自动扫描；电视首次授权仍在电视上完成 |
| `disconnect` | 无 | 断开当前电视 |
| `close_manager` | `confirmShutdown: true` | 关闭管理器；先取消可取消任务、等待正在修改的一项结束，再停止当前 ADB 服务并退出。会中断其他工具共用的 ADB 连接，stdio 随窗口退出断开 |
| `scan` | 无 | 刷新当前 Android 用户的应用、恢复候选和启动器 |
| `set_enabled` | `packages`, `enabled` | 对明确列出的包启用／停用，最多 100 项 |
| `uninstall` | `packages` | 为当前用户卸载并保留数据，不删除系统分区 APK |
| `restore` | `packages` | 恢复设备上仍存在安装包的系统应用 |
| `install` | `paths` | 按顺序安装 1–10 个本机 APK 完整路径，不支持 APKS/XAPK |
| `set_home` | `component` | 切换已安装且声明 HOME 的组件，并记录原桌面；无需重启电视，按遥控器 Home 键进入新桌面 |
| `restore_home` | 无 | 恢复此设备／用户记录的原桌面 |
| `clear_history` | 无 | 清空保存的操作记录 |
| `cancel` | 无 | 取消扫描／下载，或跳过后续批量项；正在修改的一项会完成并复查 |
| `platform_tools_info` | 无 | 查询固定版本、大小、缓存及系统支持情况，不下载 |
| `install_platform_tools` | `acceptedLicense: true`，可选 `forceDownload: true` | 下载、校验并配置 ADB；默认复用已校验缓存，强制模式重新下载；失败或取消保留当前配置，需先断开电视 |
| `choose_apks` | 无 | 在管理器打开原生多选 APK 对话框，只返回路径，不安装 |
| `choose_adb` | 无 | 在管理器打开原生可执行文件对话框，只返回路径，不配置 |
| `open_resource` | `resource` | 打开 `catalog`、`market`、`client`、`repository`、`releases`、`platformTools` 或 `platformToolsLicense` 对应的固定网页。`catalog` 指向仓库的[电视应用和启动器](../../tv-apps/)，`market` 指向可浏览的[启动器目录](https://apps.b14f.com/launcher/)，`client` 指向[电脑端安装包目录](https://apps.b14f.com/client/)，`repository` 指向 [pureTV GitHub 仓库](https://github.com/ecojust/pureTV)，用于提交软件上架 PR |

已安装应用及启动器的 `apkSizeBytes` 返回主 APK 和分包合计字节数，不含私有数据与缓存；无法读取时为 `null`，重新扫描会刷新。

新增的当前启动器工具：

| 工具 | 参数 | 行为 |
| --- | --- | --- |
| `get_launcher_backgrounds` | 无 | 读取已安装且接入布局协议的启动器 Home 背景；无需激活，用作列表背景；返回设备序列号、用户、`backgrounds` 图片映射及 `backgroundColors` 颜色映射，纯色背景也会返回；`failedComponents` 列出 ADB 读取失败的组件，客户端保留其已确认背景，收到无效协议响应的组件不在此列 |
| `get_launcher_layout` | 无 | 检测当前默认启动器，返回支持状态、布局及应用列表／图标 |
| `apply_launcher_layout` | `layoutJson` | 应用 JSON 文本并读回核对；只允许已成功握手的当前启动器 |
| `reset_launcher_layout` | 无 | 恢复默认布局并复查 |
| `get_launcher_covers` | 无 | 读取用户提供的本地启动器背景图 |
| `set_launcher_cover` | `key`, 可选 `path` | 旧客户端兼容：保存电脑端 PNG/JPEG/WebP 封面（≤4 MiB）；省略 path 移除本地封面，不修改电视布局 |
| `choose_launcher_json` | 无 | 原生 JSON 文件选择器，只返回文本，不应用 |

配置格式和支持条件见[启动器布局](launcher-layout.md)。管理器动态检测已安装启动器的标准 `<包名>.layout` 接口，符合协议的当前默认桌面才可编辑，未适配启动器不会被写入。

系统信息工具：

| 工具 | 参数 | 行为 |
| --- | --- | --- |
| `refresh_system_info` | 无 | 刷新内存、磁盘、CPU、SDK／补丁、分辨率和运行时间 |

市场工具：

| 工具 | 参数 | 行为 |
| --- | --- | --- |
| `get_market_catalog` | 可选 `refresh: true` | 读取应用／启动器目录；强制刷新时重新检查 [apps.b14f.com 应用目录](https://apps.b14f.com/launcher/)，无需连接电视 |
| `download_market_item` | `id`，可选 `revision` | 下载目录中的 APK 到本机缓存，并同步加入应用或启动器待安装列表；不安装、不切换电视桌面 |
| `install_market_item` | `id`，可选 `revision` | 在同一次共享操作中下载 APK 并安装到当前电视；安装启动器后仍需单独调用 `set_home` 才会切换桌面 |

目录返回 `sourceUrl`、`revision`（64 位小写十六进制目录快照标识）、`fetchedAt`（毫秒时间戳）、`stale`、可选 `warning` 和 `items`。每个项目包含 `id`（服务器上的 APK 相对路径，如 `media/hifini/hifini-0.1.3.apk`）、`kind`（`app` 或 `launcher`）、`name`、可选 `provider`／`version`、`fileName`、精确 `bytes`、`blobSha`、`downloadMetadata`、`folderUrl` 和可选 `coverUrl`。`blobSha` 为兼容现有接口保留的字段名，其值是路径与 HTTP 文件信息的 SHA256 指纹，不是 Git blob 或 APK 内容哈希；`revision` 是这些标识组合的目录快照，Agent 应原样传回。`downloadMetadata` 包含精确字节数、ETag 与 Last-Modified；下载使用条件请求并检查响应，缓存另用本地 SHA256 记录复查。可选 `contentSha256` 来自应用 manifest 中匹配文件名及大小的校验信息，缺少时不声称有发布者哈希。封面为服务器资源 URL，不内嵌图片，也不保证 URL 永久不变。刷新失败后若使用旧缓存，`stale` 和 `warning` 会明确说明。

下载／安装时应把选中目录的 `revision` 一并传入；若目录已更新，管理器会拒绝旧选择，Agent 应重新读取目录后再选择需要的项目。`id` 必须来自目录，工具不接受任意下载地址、目标文件路径或安装命令。

下载返回 `{ operation: "download", download: { item, path, ... }, installed: false }`。安装返回同样的 `download`，加上 `operation: "install"`、`snapshot` 和 `installed`。如果下载成功但安装失败，MCP 返回 `isError: true`，同时保留 `structuredContent.result` 中的下载结果、错误和设备快照；窗口保留待安装 APK，可修复连接后用现有 `install { paths: [...] }` 重试。`installed: false` 对单纯下载是正常结果。为限制响应大小，MCP 下载结果不内嵌 `homeBackground` 图片；窗口仍会显示下载 APK 提供的 Home 背景。

应用筛选、搜索、查看记录可基于 `get_state` 的 `packages`、`launchers`、`history` 完成；Agent 可直接提交选定的包名或 APK 路径，不需要模拟勾选界面。文件选择器需要用户在窗口操作，自动化时直接提供本机完整路径更方便。

## 设备调试示例

对 Agent 说：

> 连接 192.168.1.50:5555，列出已安装的第三方应用和当前启动器。

典型调用顺序：

```text
get_state {}
connect {"host":"192.168.1.50","port":5555}
get_state {}
set_enabled {"packages":["com.vendor.recommendations"],"enabled":false}
get_state {}
```

浏览市场并下载的调用顺序（`id`、`revision` 使用实际目录中的值）：

```text
get_market_catalog {"refresh":true}
download_market_item {"id":"media/hifini/hifini-0.1.3.apk","revision":"<catalog.revision>"}
```

已有电视连接且需要直接安装时，将第二步换成 `install_market_item`。Agent 的操作、完成状态、ADB／市场下载进度和待安装列表会同步显示在窗口中。界面与 MCP 同时修改时，后到的操作收到「已有操作正在执行」；`get_state`、`get_status`、`cancel` 在任务执行时仍可调用。市场进度通过独立的 `mcp-market-progress` 事件同步；完成事件的 `marketResult` 提供目录或下载／安装结果。

成功结果同时提供文本 JSON 和 `structuredContent.result`。操作失败时 `isError: true`；批量部分失败时返回 `{ snapshot, failedTargets }` 并同样标记为错误，不能把部分失败说成全部成功。取消不会回滚已完成的批量项，实际结果以快照和记录为准。

MCP 沿用后端的核心组件、当前 HOME 保护、目标设备／用户复查、路径与参数校验。没有任意 shell 或绕过保护的接口。Agent 安装 Platform Tools 前，用户仍需阅读并同意 [Android SDK 许可协议](https://developer.android.com/studio/terms)。

## 开发验证

`cargo test --locked --manifest-path src-tauri/Cargo.toml` 验证协议、完整工具参数映射、市场选择参数和安装失败保留下载结果、令牌／Origin 校验和并发取消。`npm run test:ui` 检查配置展示、Agent 状态、下载进度和错误同步。

Linux 原生构建后，在 Xvfb 中运行：

```bash
xvfb-run -a python scripts/verify-mcp.py --binary src-tauri/target/x86_64-unknown-linux-gnu/release/puretv-desktop
```

此检查启动真实管理器和两种 stdio 代理，使用隔离的应用数据目录与模拟 ADB。它分别核对两套工具清单和会话文件，验证游戏登记、打开和测试按键，以及设备操作、部分失败、保护、取消和关闭窗口后的行为。

布局 v5 的 screen/users/system/background/navigation、静态 SVG 和只读系统保护见[完整协议](../../reference/README-development.md#layoutjson-协议规范与画面对照)。批量排布可通过修改选定 users 的 frame 后 apply_launcher_layout 完成。get_launcher_covers / set_launcher_cover 保留对旧客户端的本地封面兼容，仅操作电脑端文件，不修改电视 layout；支持协议的卡片始终以 Home 背景为准，列表不再提供手动封面操作。get_launcher_backgrounds 只读取背景颜色与图片，不切换桌面或写入布局。JSON 最大 90 KiB。

组件的 textColor 控制文字，iconColor 控制 SVG currentColor，backgroundColor 支持 transparent。系统组件全字段只读。管理器的屏幕基准只显示；可用 get_launcher_layout 取得实际基准再调整 frame。
