# 0.12.0 离线电视首次失败的只读源码比对

## 比对范围

- `7cf8776f` → `7cf8776ff168290e1fafdfe0f953c4c076add1a5`
- `0304375a` → `0304375a30bb6d6d741e593e4a0206c031a0fdd9`
- `28bf05f7` → `28bf05f7e59ddc8f32d688a9f5a9417026015b97`

基线是已通过离线电视检查的 PR #242 最终CI提交及其合并提交；目标为正式0.12.0冻结标签源码。未修改目标标签、产品、验收脚本或阈值。

## 结果

- `tools/desktop-offline-qa/`、`.github/workflows/desktop-offline-tv.yml`、整个`game-library/`、Tetris源码、共享游戏源码/SDK/pc-bridge、`desktop/src/`及`desktop/src-tauri/src/`在基线与标签间均零差异。
- 桌面package/Cargo manifest与lock、Tauri配置仅自身版本0.11.0→0.12.0，无相关依赖升级。桌面构建时间UI测试的等待修正不属于离线电视运行脚本。
- `seed-game-cache.py`在断网前依目录逐文件验证大小与SHA-256并复制游戏缓存；Tetris的18个专属文件加4个公共文件共22个，其Git blob标识在两个提交间逐一相同，目录收据亦完全相同。
- Tetris目录构建时间仍为`2026-12-06T16:38:59Z`，与失败日志可访问性树显示的一致。

| 路径 | 两端相同SHA-256 |
| --- | --- |
| `tools/desktop-offline-qa/native.py` | `dc64be40f6847a4aca59552e51dad0fbb01eac66ec3f724e2d8c81a7398afc57` |
| `tools/desktop-offline-qa/seed-game-cache.py` | `9881a0d1376728a7a4c72d292fe9ed96513c636f33dc6b775cfdafb815a4391c` |
| `.github/workflows/desktop-offline-tv.yml` | `f8fd8c498922d8ffe729ca5a10384cb5ff2d88cc5975a9d1adecde9625af983f` |
| `game-library/web/catalog.json` | `9a29fb0340e5cd783aa02cadeca86ef6d2f226b56e86e3d109d29b016c29cc2e` |
| `game-library/web/tetris/tv.html` | `0f3db06da5c17b3aaf84b8c546d2c1d571663213b62c5797b1ca6c3e2d29ca18` |
| `tools/pc-games/pc-bridge.js` | `c62e7cf3f939f3704a1f3b7ee9923842a7b06c0a8de8194987e8f939664ed057` |
| `playlink-joystick/playlink-gamepad.js` | `b86b8fadf26f61120bdcb652a67e760792b0c5e06e910e51a37b4bf637ebb155` |
| `desktop/src/games.ts` | `526b92ce8f46a59c89e3b2656bb0ed0c380e83569f85fc6674b5a1aea2f443f0` |
| `desktop/src/game-player.css` | `58add867a1dd39687825baafcb50fa7cb5f193859a37b4c5df721a635fa02385` |
| `desktop/src-tauri/src/local_game_player.rs` | `33f27f452c85182de629f05179e34b7edffb530fe609528ec4f57dbef4152bc9` |

## 失败证据与限制

正式tag工作流47684037263首次离线电视任务，`native.py:328`等待Tetris标题像素判定25秒超时。日志`/tmp/playlink-tv-release-0.12.0-failure.log`记录canvas `[490,366,256,240]`、主窗口`PlayLink`及中文标题/构建时间等可访问性文本。相同的`title_screen()`会将canvas归一到128×120，在(18,15,110,35)区域统计亮度≥220像素占比，要求`.07 < bright < .38`；本次没有调整该规则。

目前证据只能确定源码/缓存来源没有变更，以及脚本未在限定时间识别到标题。失败日志未输出每次采样的亮度占比，也不能仅凭可访问性文字确定实际绘制像素、画布定位或运行性能。不能据此断言是渲染失败、标题识别误判或环境波动。原样重跑结果应单独保留，不替代首次失败；未用浏览器模拟结果冒充原生离线场景验收。
