# 维护 APK 资源

电脑管理器与公共资源入口位于根目录，第三方小体积 APK 独立收录于 [reference/fork/](../fork/README.md)，维护方式见其 [MAINTENANCE.md](../fork/MAINTENANCE.md)。下列 resource 约定用于原有启动器与应用目录；fork 不计入自研资源目录或自动上架商城。

Android 启动器位于 `tv-apps/launcher/<ID>/`，影音和其他电视应用位于 `tv-apps/apps/<ID>/`。发布的软件目录存放实际 APK、`resource.json`、README、LICENSE、`SHA256SUMS.txt` 和封面 `thumb.png`。源码可直接放在目录中，也可附对应版本的源码归档。

游戏工程和已有的发行包按游戏保存在 `reference/joystick-games/<ID>/`。电脑管理器从独立的「游戏」栏目加载网页游戏。用户选择「部署到电视」时，管理器在本机准备对应的电视 APK，再通过 ADB 安装。支持离线部署的游戏首次需要取得网页资源，后续可在没有互联网的局域网中部署。《Kart Rush》和《CF 运输船》在部署电视时单独下载已有的正式 APK。[从网页游戏准备电视 APK](guide/README.md#从网页游戏准备电视-apk)

新应用还必须随 APK 提供同目录的 `logo.svg`：`width="64"`、`height="64"`、`viewBox="0 0 64 64"`，UTF-8 文件不超过 8192 字节，遵循 layout.json 的静态 SVG 子集。README 链接图标，SHA256SUMS.txt 记录其校验值；第三方图标保留来源及许可说明。完整要求、市场多版本目录示例及缓存到布局 `icon` 的流程见 [应用资源与 logo.svg 约定](../README-development.md#应用资源与-logosvg-约定)。历史商店资源没有图标时仍可下载安装。

市场按 APK 同目录的固定名称 `logo.svg` 发现图标，不读取 resource.json 中的图标 URL。同目录的多个 APK 共用图标；需要区分版本时，在市场仓库中将各版本 APK 与图标放入独立版本目录。管理器会保存下载时的图标，在新增应用块或明确切换 action 时填入 SVG，已有布局的自定义图标不会因刷新列表而改变。

线上应用目录使用 `apps.b14f.com/launcher/` 和 `apps.b14f.com/media/`。前者收录启动器，后者收录影音和其他电视应用。电脑管理器 0.10.0 的「电视应用」和电视商城的当前源码按这两类显示。网页游戏使用管理器里的游戏库和本地游戏入口。[电视商城目录和下载说明](../../tv-apps/apps/putrtv-store/README.md#目录下载与检查)

线上应用可在 APK 同目录提供 `manifest.json`，管理器在卡片上展示 `provider`。同目录多个 APK 共用该作者。示例文件如下。

```json
{"provider": "桔子桑"}
```

管理器刷新目录时读取作者信息。缺少 manifest 或 provider 为空时，卡片显示「未提供」。

第三方 APK 保留上游原始二进制、证书与许可证。自研应用使用固定的 PlayLink 发布证书，旧证书安装包不能直接覆盖安装，更新前按各目录说明处理。密钥与密码不能进入 Git、源码归档或 Release。

```bash
python tools/resource_catalog.py --build-tools "$ANDROID_HOME/build-tools/34.0.0"
python tools/update-resource-index.py
python tools/update-tv-store-catalog.py --build-tools "$ANDROID_HOME/build-tools/34.0.0"
```

[完整资源目录](../../tv-apps/README.md)中的启动器、影音应用和工具各组按制作顺序倒序展示。`tools/resource-order.json` 按**从早到晚**记录每组资源目录；新增资源时追加到所属数组末尾，版本更新、重新截图或目录文件修改不调整位置。索引生成器逆序展示，并检查重复、缺失和分类错误，不使用文件修改时间或最近发布版本排序。

现有顺序依据首次新增资源的 Git 历史（目录搬迁前的条目继续追溯原路径）。`game` 组供首页独立游戏专栏使用，记录相对于仓库根目录的 `reference/joystick-games/<ID>` 路径。同一提交批量新增、无法证明独立制作先后的条目按目录名固定登记，不把这些条目之间的位置视为精确的时间先后。新资源尚未提交时也须先登记，因此浅克隆或源码归档中重新生成索引会得到相同顺序。

中英文首页将管理工具和应用工具合并展示，接着列出启动器和影音应用。所有卡片每行四格。分隔线后的游戏专栏按玩法分组，每款游戏只占一张卡，Android TV、macOS 和 Windows x64 的可用下载放在同一张卡上。[首页游戏专栏](../../README.md#games)

新增游戏、调整分类或更新下载入口时，修改两种语言共用的游戏清单，再运行 `python tools/update-resource-index.py`。核对两份首页的分类、游戏数量和平台链接是否一致。引用游戏专栏时使用固定锚点 `#games`。[首页游戏清单](../../tools/readme-app-games.json)

## 更新 Android APK

1. 提交源码后手动运行 Android build，设置 `stage_resources=true`。CI 构建、测试后把 APK、元数据和 TV 渲染图暂存到 `build-assets/resources-运行编号`。这不会创建 Release。
2. 在本机设置 `PLAYLINK_KEYSTORE_PATH` 和 `PLAYLINK_KEYSTORE_PASSWORD`，使用既有 PlayLink 发布密钥。
3. 更新启动器：

```bash
python tools/prepare-launcher-resource.py \
  --stage-branch build-assets/resources-运行编号 \
  --source-sha 构建对应的40位提交SHA \
  --build-tools "$ANDROID_HOME/build-tools/34.0.0"
```

更新自研应用使用相同参数运行 `tools/prepare-app-resources.py`。两者核验构建来源、包名、版本和签名后，直接更新对应软件文件夹的 APK、校验值和索引。应用直接保留源码；启动器同时附精确版本的源码归档。

`prepare-app-resources.py` 会保留应用目录中已有的 `logo.svg`，把它加入更新后的校验清单，并保留中英文 README 的图标下载链接。修改图标时先提交新的 SVG，再准备对应 APK 资源；脚本不会从 APK 或封面自动生成图标。

只更新单个应用时加 `--app 应用目录名`，可重复指定。例如独立的 HIFINi TV 使用 `--app hifini`，不会更新 Music TV。为了保留原批量行为，不传 `--app` 时仍只更新 `music`、`shortvideo`、`webtv`。

4. 提交资源并重新运行严格校验。Android CI（包括手动准备任务）不允许缺少 APK 或元数据。校验完成后删除临时 build-assets 分支。

启动器源码指纹仅覆盖 Gradle、源码、字体许可和安装脚本等构建输入，资源目录中的 APK、封面和元数据不参与计算，避免循环依赖。目录搬迁不改变现有 APK 的源码指纹。

## 发布管理器

以后只使用 `desktop-v版本号` 标签发布电脑管理器，四平台构建和校验全部成功后发布。Android 工作流只构建、测试和校验资源，不创建电视端 Release；历史版本保持可用。管理器 Release 说明链接到资源目录下载电视 APK。

## 电视商城目录

电视商城刷新线上启动器与影音应用目录，离线时可使用上次成功获取的目录或随应用提供的快照。仓库中的 `tv-apps/tv-store-catalog.json` 与 `tv-apps/tv-store-catalog-v2.json` 记录已发布电视应用的包名、versionCode、最低系统、证书及 APK 路径。新增或更新 APK 时，在严格资源校验通过后重新生成两份清单，确保目录和安装包可从同一提交读取。[电视商城构建与快照](../../tv-apps/apps/putrtv-store/docs/BUILD.md)

商城 0.1.0–0.1.2 内置了原仓库目录地址。需要升级时，可下载同一证书签名的 0.1.3 安装包，在管理器中覆盖安装。[商城 APK 和安装说明](../../tv-apps/apps/putrtv-store/README.md)

工具应用在 `tools/resource-order.json` 的 `tools` 数组登记，按创建顺序倒序展示。游戏的首页清单、网页资源与电视部署入口由独立游戏库维护。[游戏使用指南](guide/README.md#安装游戏与连接手柄)