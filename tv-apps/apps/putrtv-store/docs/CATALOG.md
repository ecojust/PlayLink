# 电视商城的应用来源

从 0.1.3 起，电视商城和桌面客户端的 APK 市场都读取 `https://apps.b14f.com`。服务器在各分类顶层或其下一级目录发布 APK 后，两端刷新即可发现。每个分类列出同一目录、同一文件名主体的最近五个版本，以数字版本从新到旧排列。没有数字版本后缀的文件也会显示。[影音](https://apps.b14f.com/media/) · [启动器](https://apps.b14f.com/launcher/)

文件大小和变更标识来自服务器。目录中的 `manifest.json` 可提供发布者和 SHA-256。安装和更新要核对实际 APK 的包身份、签名与系统兼容性。文件名中的版本用于浏览，系统包的版本号用于判断能否更新。商城自身在服务器的 `media/putrtv-store/` 目录出现，和客户端遵循相同的分组规则。

## 离线目录

正常刷新通过后，商城保存一份私有缓存。网络不可用时优先使用上次成功刷新的目录，首次离线可浏览安装包内的市场快照。构建新版本前，运行以下命令从同一市场读取目录并核验签名 APK，再把生成的 `src/main/assets/catalog-snapshot.json` 随源码提交。

```bash
python3 tools/freeze-tv-market.py --build-tools /path/to/android-sdk/build-tools/34.0.0
```

快照记录生成时各 APK 的服务器路径、大小、摘要和 Android 包身份，可以在仓库的[商城验证记录](VALIDATION.md)核对发布时的目录规模。网络恢复后，用户可手动刷新以取得新增、替换或已下架的条目。

## 旧版商城升级

已发布的 0.1.0 和 0.1.1 从 GitHub 的 `master` 解析当前提交，并在该提交下读取 `resource/tv-store-catalog.json`。0.1.2 读取同一提交的 `resource/tv-store-catalog-v2.json`。这些地址已写入对应版本的 APK。仓库目录改名后，在线刷新失败时会先使用上次成功缓存的目录；没有缓存时使用 APK 内置的快照。旧目录中的 APK 和封面使用该目录记录的历史提交。

如果旧目录已经列出 0.1.3，可直接在旧商城更新。否则可通过电脑管理器或 U 盘安装[已签名的商城 0.1.3](../putrtv-store-0.1.3.apk?raw=1)覆盖旧版。0.1.3 和当前源码从 `apps.b14f.com` 刷新。

仓库中的两份目录现位于 `tv-apps/`。生成和检查这两份文件可运行：

```bash
python3 tools/update-tv-store-catalog.py --build-tools /path/to/android-sdk/build-tools/34.0.0
python3 -m unittest discover -s tools -p test_tv_store_catalog.py
```

[第一版目录格式](../../../tv-store-catalog.json) · [第二版目录格式](../../../tv-store-catalog-v2.json)
