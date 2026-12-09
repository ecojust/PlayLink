# 猫窝 Meow（Meow TV）

猫窝 Meow 是一个**跨端影视客户端宿主**：手机、电脑、电视、NAS 同源同进度，支持弹幕、直播、片库与本地播放。它本身不提供影片，也不附带站点配置，解决的是「同一份内容源，怎么在各端都能跑」这件事。

TV 端基于 Android WebView + 端内 JVM 宿主，可直接导入 FongMi / TVBox / CatVod 生态的源包（站点清单 + 爬虫包），也支持 JS / PY 扩展源；站点配置由用户自行导入。

- 项目主页：https://github.com/upchr/meow
- 文档站：https://upchr.github.io/meow/
- 开源协议：GPL-3.0-only
- 作者：upchr

## 下载地址

> 最新版本请到 Releases 页面下载 **MeowTV_02_tv_*.apk**（Android TV，需 Android 6.0+；同一 APK 也支持安卓手机 / 平板）：
> **https://github.com/upchr/meow/releases/latest**

- 当前版本：v1.5.6
- 当前 APK：`MeowTV_02_tv_1.5.6.apk`（26.9 MB）
- SHA256：`2ffa6d2f9132a53ca747039821f229965c4df1ceb8f35b8a993adfef95a15ed0`

## 来源与安全性说明

- 项目完全开源，源码见 https://github.com/upchr/meow ，任何人均可审计；Release 包由 GitHub Actions 从上述公开源码构建。
- 应用不内置任何影视内容或站点数据；影视内容、站点配置与弹幕数据均来自第三方，由用户自行导入；本项目只提供播放与加载能力，用户自行承担合规责任。
- 运行时只申请本地片库所需的存储权限与 AndroidX 自动生成的 `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`，不含通讯录、短信、电话、定位、悬浮窗等敏感权限。
- **外链推荐说明**：本条目 APK 由原作者在 GitHub Releases 托管，**不在本仓库归档**，也不含 PlayLink 自有 `resource.json` / 签名校验数据。

## 功能概览

| 模块 | 能力 |
| --- | --- |
| 浏览与搜索 | 首页推荐、分类分页、详情、聚合搜索、搜索历史、收藏与追剧更新 |
| 播放 | HLS/DASH、解析播放、手动/自动换线、续播、倍速、片头尾跳过、选集连播、字幕、画中画、DLNA 投屏 |
| 弹幕 | 多源降级、密度/字号/速度可调、本地缓存、canvas 渲染 |
| 直播 | 站点聚合 + IPTV m3u/txt、换台、坏台自动跳 |
| 片库 | WebDAV / 本地 / SMB 片库，海报刮削，离线缓存 |
| 源与配置 | 多仓配置导入、站点健康管理、drpy JS / PY 扩展源 |

## 测试截图

| 首页 | 搜索（含结果） | 详情（选集） |
| --- | --- | --- |
| ![首页](screenshots/01-home.jpg) | ![搜索](screenshots/02-search.jpg) | ![详情](screenshots/03-detail.jpg) |

| 点播（含弹幕） | 我的收藏 | AI 助手 |
| --- | --- | --- |
| ![点播](screenshots/04-play.jpg) | ![收藏](screenshots/06-favorites.jpg) | ![AI](screenshots/07-ai.jpg) |

| 设置 |
| --- |
| ![设置](screenshots/05-settings.jpg) |

## 测试信息

- 测试时间：2026-11-27（截图更新 2026-12-01）
- 截图说明：均为 Android TV 端实装运行截图（横屏，本机网关模式，55 个可用源）；AI 助手页为 Web 端同源界面。
- 测试内容：首页浏览、带结果的搜索、影片详情与选集、点播播放（弹幕渲染）、收藏列表、AI 助手对话、设置页；各页面正常渲染与交互。
