# 达拉斯飞行模拟 · 素材与授权

## JSBSim 飞行动力学（`?fdm=jsbsim`）

- **JSBSim** (https://github.com/JSBSim-Team/jsbsim)，© JSBSim 团队，采用 **GNU 宽通用公共许可证 2.1** (https://www.gnu.org/licenses/old-licenses/lgpl-2.1.html)。启用 `?fdm=jsbsim` 时，游戏会单独加载 WebAssembly 文件 `assets/jsbsim_wasm-*.wasm`。你可以用自行构建的 JSBSim 替换它。上方链接提供 JSBSim 源码，下列软件包提供对应版本的构建脚本。
- **@0x62/jsbsim-wasm** 1.2.4-beta.4 (https://github.com/0x62/jsbsim-wasm)，© Benedict Lewis，采用 MIT 许可证。这个软件包包含使用 Emscripten 构建的 JSBSim 及其 TypeScript SDK。
- `jsbsim/` 中的飞机、发动机和螺旋桨文件由 OpenAero DFW 项目编写，参考了塞斯纳 172S 飞行员操作手册、Roskam 所著 *Airplane Flight Dynamics* 第一部分附录 B、莱康明型号合格证数据以及 NACA TR-640。文件与本仓库同样采用 MIT 许可证，独立于 JSBSim 随附的 GPL 飞机模型。

## Rapier 地面车辆物理模拟

- **Rapier**（`@dimforge/rapier3d` 0.21.0， https://rapier.rs 和 https://github.com/dimforge/rapier ），© Sébastien Crozet（Dimforge）与 Rapier 项目贡献者，采用 **Apache License 2.0** (https://www.apache.org/licenses/LICENSE-2.0)。达拉斯／沃思堡机场的牵引车使用该刚体引擎。开始飞行后，游戏才加载独立的 WebAssembly 文件 `assets/rapier_wasm3d_bg-*.wasm` 和配套 JavaScript 绑定，二者均为原版。

## 飞机模型

- **双发客机**（`models/twinjet-v1.glb`，用于 737-800）使用 **weirdybeardyman** 的作品 “jet airplane” (https://opengameart.org/content/jet-airplane)，以 **CC0 1.0** 献给公有领域。移植时选用了放下起落架的版本，将源文件未附带的外部涂装贴图改为纯色，重命名了对象，并按 737-800 的 39.5 米机长缩放。缩放后模型翼展为 30.8 米，真机为 35.8 米。模型对齐了飞行模拟中的起落架，并使用 meshopt 压缩（`scripts/models/blend-to-glb.py` 和 `scripts/build-models.mjs`）。这是通用客机外形，未复刻波音机型，也未使用航空公司涂装。
- 模型通过 three.js 的 `GLTFLoader` 和随游戏提供的 **meshoptimizer** 解码器（© Arseny Kapoulkine，MIT）加载。

## 影像与高程

- 卫星影像 © Esri、Maxar、Earthstar Geographics。
- 高程来自 USGS 3DEP，由 AWS Terrain Tiles 提供。
- 实景三维瓦片 © Google，显示时同步标注来源。

## 空域

- 动态地图上的达拉斯／沃思堡 B 类分层空域使用 **FAA Aeronautical Information Services, Class Airspace** (https://services6.arcgis.com/ssFJjBXIUyZDrSYZ/arcgis/rest/services/Class_Airspace/FeatureServer/0)。该数据为美国政府的公有领域作品。地图由 `scripts/bake-airspace.mjs` 生成数据文件 `airspace/dfw-classb-v1.json`，按 25 米精度简化，仅供参考，请勿用于导航。

## 星空

- 恒星位置来自公有领域的 **耶鲁亮星星表第五次修订版**（Hoffleit 与 Warren，1991）。`scripts/bake-stars.mjs` 读取该星表的 JSON 版本，生成 `sky/stars-v1.bin`。星表转换项目见 https://github.com/brettonw/YaleBrightStarCatalog 。
- `src/sky.js` 根据美国海军天文台与英国皇家航海历书局合编的 *The Astronomical Almanac*，用低精度月球级数计算月球位置。

## PlayLink 中文移植

- 游戏源码 © 2026 Mutaaf Aziz，MIT。OpenAero DFW：https://github.com/mutaaf/openaero-dfw 。
- 地形使用随包的 USGS 高程数据。联网卫星影像需主动开启，地图显示来源署名。
- three.js、3D Tiles Renderer、meshoptimizer、Draco、Rapier、JSBSim 以及中文移植使用的许可文本随包置于 licenses/。
