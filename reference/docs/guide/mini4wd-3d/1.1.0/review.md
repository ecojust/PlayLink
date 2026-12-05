# 1.1.0 车辆模型独立审查

本次审查未发现车辆模型移植与渲染集成的阻断问题。结论来自源码阅读和不创建 WebGL 上下文的 Node 几何检查；不替代本版本的实际游玩截图、输入回归或实体设备测试。

## 来源与审查对象

审查时工作区基线为 `0d7fa0153531b0cced45c65a4c2b3abeaa04bfc3`。参考源码通过 `git show HEAD:reference/joystick-games/turbo-kart-rush/src/upstream/src/kart/KartModel.ts` 及同目录 `roster.ts` 读取，未更改 sparse checkout。所归档上游为 [BridgeMind/Turbo Kart Rush](https://github.com/bridge-mind/turbo-kart-rush)，固定提交 `6c0456c7642447eae29e0832e7e542fec07ec07d`。新模型文件保留了该来源的完整 MIT 声明。

本次检查的文件 SHA256：

| 文件 | SHA256 |
| --- | --- |
| `game-library/web/mini4wd-3d/vehicle-models.js` | `e8e8d7ae622f2fbeea5192dd423e04cfecf5d9f3080f00bc534ec6a29cb4664d` |
| `game-library/web/mini4wd-3d/renderer.js` | `d5ab7522325b52e14703316894710878ae57a785dc79d7883d113b5d0cece0a0` |
| `tools/mini4wd-3d/vehicle-browser.mjs`（双人路线修正后） | `2fade183c9ce82bdaaf656dac181adc4b29a1dfdbbd9d619aa6f80093a6f6d5d` |
| `tools/mini4wd-3d/archive/vehicle-browser-attempt1.mjs`（首轮原样归档） | `b17c6c46317120a192df967398efd32899d2868b490f0ade71ba3e1b4dfa2c07` |

后续若这两个生产文件改变，应重新评估受影响结论；历史截图不得代替新资产的画面证据。

## 集成结论

- **朝向与动画轴正确。** 上游车辆朝局部 `-Z`，模型根绕 Y 旋转 `-π/2` 后朝物理模型的 `+X`。车轮局部 X 轴自转、前轮父节点局部 Y 轴转向均保留正确轴向。滚动半径同时乘以整体缩放 `1.28`，没有使用未缩放半径造成轮胎滚动明显过快。外层 `-car.angle` 与既有物理坐标一致。
- **玩家颜色不互相污染。** 模型各自持有材质及号码纹理；渲染缓存包含 `paint`、`model` 和当前视口玩家身份。设计改变时先释放旧车，再创建新车。蓝色 1P、黄色 2P 仍由现有游戏逻辑在复位后恢复。
- **资源释放完整且幂等。** 临时合并几何会释放，最终几何、材质和纹理由模型自己的集合管理。两个轮子共享同一前轮/后轮几何但只释放一次；车辆模型先脱离父节点，随后渲染器只处理其独立选择环等剩余对象。重复调用模型释放未重复发出释放事件。
- **上下文恢复路径保持有效。** 正常运行中的模型仍持有 CPU 几何数据与 CanvasTexture 图像，可由 Three.js 的既有上下文恢复重新上传。游戏层已在上下文丢失时暂停并清输入，恢复后要求明确继续。此次静态检查没有替代 `host-browser.mjs` 的真实浏览器上下文丢失/恢复回归。
- **分屏资源独立。** 每个视口有自己的 renderer 和模型实例，不存在跨上下文错误共用资源或一个视口释放另一个视口材质的问题；代价是双份几何、材质、纹理和阴影图。

## 几何与释放检查

在仓库根运行下列 Node 检查。它使用本地 Three.js 实现，仅为号码纹理提供无绘图上下文的 canvas 占位对象，没有启动浏览器、修改游戏状态或新增公共诊断接口。

```bash
node --input-type=module <<'NODE'
import * as THREE from './game-library/web/mini4wd-3d/vendor/three.module.js';
import { buildCombatKart } from './game-library/web/mini4wd-3d/vehicle-models.js';
globalThis.document = { createElement: () => ({ getContext: () => null }) };
for (let model = 0; model < 3; model++) {
  const group = buildCombatKart({ id: 'player-1', model, paint: '#42b9ef', bot: false, angle: 0 });
  const gs = new Set(), ms = new Set(), ts = new Set();
  let meshes = 0, triangles = 0, shadowMeshes = 0;
  group.updateMatrixWorld(true);
  group.traverse(o => {
    if (!o.isMesh) return;
    meshes++; shadowMeshes += Number(o.castShadow);
    gs.add(o.geometry); ms.add(o.material);
    if (o.material.map) ts.add(o.material.map);
    triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  let geometryBytes = 0;
  for (const g of gs) {
    for (const a of Object.values(g.attributes)) geometryBytes += a.array.byteLength;
    if (g.index) geometryBytes += g.index.array.byteLength;
  }
  const bounds = new THREE.Box3().setFromObject(group);
  console.log({ model, meshes, shadowMeshes, triangles, geometries: gs.size,
    materials: ms.size, textures: ts.size, geometryBytes,
    bounds: { min: bounds.min.toArray(), max: bounds.max.toArray() } });
  const events = { geometry: 0, material: 0, texture: 0 };
  for (const g of gs) g.addEventListener('dispose', () => events.geometry++);
  for (const m of ms) m.addEventListener('dispose', () => events.material++);
  for (const t of ts) t.addEventListener('dispose', () => events.texture++);
  group.userData.disposeVehicle(); group.userData.disposeVehicle();
  console.log({ model, disposeEvents: events, childrenAfterDispose: group.children.length });
}
NODE
```

三种车型均得到以下结果：

| 每辆车项目 | 结果 |
| --- | ---: |
| Mesh 数量 | 23 |
| 投射阴影的 Mesh | 18 |
| 三角形（按各 Mesh 实例累计） | 6,434 |
| 独立几何 / 材质 / 纹理 | 17 / 13 / 1 |
| 独立几何属性与索引字节 | 479,448 |
| 连续释放两次后的释放事件 | 17 / 13 / 1 |
| 释放后 wrapper 的子节点 | 0 |

三种车型的外包围盒约为 `[-1.185, 0, -0.9152]` 至 `[1.1602, 1.42592, 0.9152]`。轮胎接地最低点只有约 `-3.8e-9` 的浮点误差，没有显著悬空或穿地。外包围盒相同由共用导轮、轮胎和头盔边界决定，不代表主体造型完全相同。

双人合作最多同时有 2 辆玩家车和 4 辆活跃 AI 车，两个视口合计至多约 77,208 个车辆可见三角形、276 次车辆 Mesh 绘制和另行最多 216 次车辆阴影 Mesh 绘制（未计地形、选择环；视锥裁剪会降低实际数量）。几何属性合计约 5.75 MB，另有 CPU/GPU 副本、纹理、程序和阴影图等开销。这是静态预算，不是实测 GPU 调用数或设备性能结论。双人对战只有两辆玩家车，不能代表合作场景的最高常态负载。

## 画面验收标准

实际截图应检查下列内容，不应仅凭自动测试通过判定外观合格：

1. 侧面车壳是连续收窄的弧面/倒角轮廓，鼻部、侧舱、座椅、发动机和尾翼关系清楚。
2. 轮胎肩部呈圆弧，胎面和五辐轮毂可辨；车漆、橡胶和金属的明暗与粗糙度有区别。
3. 回旋镖、飞狐、战龙在相同颜色与相近视角下能靠主体宽度、侧舱和尾翼辨认；不能只靠标签识别。
4. 1280×720 和 960×540 的实际全场、双人分屏中，车辆不被场景遮住，1P 蓝车、2P 黄车清楚，车轮接地，运动朝向与车头一致。
5. 正常转弯时前轮朝转向方向偏转，轮胎绕轮轴滚动；受伤闪烁不应导致验收截图恰好看不到本地车。

新增 `vehicle-browser.mjs` 通过普通菜单和键盘输入截取三车型及双人分屏，等待本地车 `hp > 0 && hurt === 0` 后截图；输出独立的新版本目录并记录生产资产 SHA256。脚本默认不覆盖已有 `vehicles-browser.json`。帧间隔仅记录当前 Linux 软件浏览器观察值，不代表电视或手机 FPS。

现有 `browser.mjs` 可复用其 13 项键盘/标准手柄、暂停、存档、相机及双人合作布局回归；`host-browser.mjs` 可复用原生宿主协议、输入去重和 WebGL 恢复回归；`layout.mjs` 可复用中文菜单尺寸与实际游戏封面截图。运行时均须把 `MINI4WD_QA_OUTPUT` 指向本版本新目录，避免覆盖 1.0.0 历史证据。

## 首轮车辆截图与局部重试

首轮 `reports/vehicles-browser.json` 保留 `passed: false`：三种车型的菜单选择及移动检查通过，双人测试的 2P 位移等待超时。原脚本统一向南行驶，2P 出生点南面有树，失败属于测试路线撞到正常碰撞物；没有据此修改生产玩法。原脚本已逐字节归档至 `tools/mini4wd-3d/archive/vehicle-browser-attempt1.mjs`，其 SHA256 与首轮报告记录一致，首轮报告和所有截图保持原样。

修正版只把 2P 路线改为 `ArrowRight` 向东行驶，并检查 `x` 增加超过 4；1P 仍向南检查 `z` 增加超过 5。这与已有 `browser.mjs` 的清晰驶出路线一致。`MINI4WD_VEHICLE_SCOPE=split` 仅执行双人部分，报告明确记录 `scope: split` 及跳过的三项单人测试。修正后已通过 Node 语法检查，实际重试结果由独立输出报告记录，不能用尚未执行的脚本宣称通过。

局部重试命令（由主验收协调执行，避免抢占软件 GPU）：

```bash
MINI4WD_VEHICLE_SCOPE=split \
MINI4WD_QA_OUTPUT=reference/docs/guide/mini4wd-3d/1.1.0/reports/split-retry \
node tools/mini4wd-3d/vehicle-browser.mjs
```

另核对已有截图：`reports/battle-dragon-1280.png` 的 HUD 显示「等待复位 3 秒」，玩家车已在正常战斗中损坏并隐藏，因此这张图**不能证明战龙玩家车模型可见**。`reports/battle-dragon-960.png` 显示玩家复位后的蓝色战龙，耐久为 100。截图前的健康/闪烁状态检查与截图完成之间仍有正常战斗推进，自动步骤通过不代表该画面可直接作为车型外观证据。两张原图均保留，不通过编辑截图或生产规则隐藏这一限制。

## 已有瑕疵与限制

暂停时游戏循环仍向 renderer 传递非零 `elapsed`；若暂停瞬间车速非零，轮胎动画仍会转动。世界位置与计时保持冻结。这一行为在基线 `0d7fa015` 的旧 renderer 已存在，本次移植保持原行为，已独立告知主 agent，未扩展本轮修改范围。

本审查未操作浏览器，未进行实体电视、手机或手柄测试；仅在首轮执行后补充核对了上文注明的两张已有战龙截图。软件渲染性能、实际 WebGL 恢复、颜色缓存切换后的真实画面及两种分屏尺寸以本版本独立验收报告为准。
