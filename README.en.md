[![GitHub Release downloads](https://img.shields.io/github/downloads/ecojust/PlayLink/total?style=flat-square&label=downloads&color=16a34a)](https://github.com/ecojust/PlayLink/releases)
[![Windows](https://img.shields.io/badge/Windows-supported-0078D4?style=flat-square)](https://github.com/ecojust/PlayLink/releases/latest)
[![macOS](https://img.shields.io/badge/macOS-supported-555555?style=flat-square&logo=apple)](https://github.com/ecojust/PlayLink/releases/latest)
[![Linux](https://img.shields.io/badge/Linux-supported-FCC624?style=flat-square&logo=linux)](https://github.com/ecojust/PlayLink/releases/latest)
[![Controller](reference/docs/branding/controller-badge.svg)](reference/docs/guide/README.en.md)
[![Android TV](https://img.shields.io/badge/Android%20TV-supported-3DDC84?style=flat-square&logo=android)](reference/docs/guide/README.en.md)

<div align="center">
  <img src="reference/docs/branding/playlink-logo.png" width="112" alt="PlayLink Chinese zodiac dragon logo">
</div>

[简体中文](README.md) · **English** · [User guide](reference/docs/guide/README.en.md) · [Development and MCP](reference/docs/guide/development.en.md)

[Management apps and TV tools](#management-apps-and-tv-tools) · [Launchers and TV apps](#launcher-and-tv-app-resources) · [Game catalog](#games) · [Third-party TV apps](reference/fork/README.md) · [Game reference catalog](reference/docs/claude-games/catalog.en.md)

**PlayLink connects web apps, controllers, computers and TVs.** Play web apps on your computer with controller support and deploy supported apps to Android TV / Google TV. It also provides ADB tools for managing TV apps, launchers and desktop layouts.


**[Open the Web game home](https://ecojust.github.io/PlayLink/web/)**: a console-style library with mouse, keyboard and standard gamepad navigation, categories, favorites, recent games and stick sensitivity settings. [Run locally and controls](web/README.md).

**Android phones**: [download the 0.12.0 APK](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android.apk) (Android 8.0+). The standalone [PlayLink Android client](android/README.md) downloads complete game packages for offline play, with download progress and on-screen/Bluetooth/USB controller status. Play directly on your phone without a computer or TV. See the client guide for installation, builds, and compatibility limits.

**Android TV**: [download the 0.12.0 TV APK](https://github.com/ecojust/PlayLink/releases/download/desktop-v0.12.0/PlayLink-0.12.0-android-tv.apk) (Android 8.0+). Open PlayLink TV from the TV launcher, navigate the library and settings with your remote, and download complete games for offline play without a computer. Use a Bluetooth or USB controller for complex games. The phone and TV apps install independently and keep separate downloads and saves. [TV client guide](android/README.md#android-tv-电视版)

Starting with [0.10.9](https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.10.9), Android phones, Windows, macOS and Linux ship together in one release with the same version. Android TV joins the same release starting with 0.12.0. The [standalone 0.1.1 preview](https://github.com/ecojust/PlayLink/releases/tag/android-phone-v0.1.1) remains available in the release history.

<a id="management-apps"></a>
<a id="apps---tools-1"></a>

## Management apps and TV tools

<!-- management-index:start -->

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="reference/docs/guide/README.en.md#install-or-upgrade-the-desktop-manager"><img src="reference/docs/previews/manager-en.png" width="180" alt=""><br>PlayLink</a><br>Play web apps with controllers and deploy to TV<br>Windows, macOS, Linux<br><a href="https://github.com/ecojust/PlayLink/releases/tag/desktop-v0.12.0">Download 0.12.0</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/putrtv-store/"><img src="reference/docs/previews/en/app-putrtv-store.png" width="180" alt=""><br>PlayLink Store</a><br>Browse, install and check TV app updates directly on your television<br>Android TV<br><a href="tv-apps/apps/putrtv-store/putrtv-store-0.1.3.apk?raw=1">Download 0.1.3 APK</a></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
  </tr>
</table>

<!-- management-index:end -->

## Launcher and TV app resources

[Browse all launchers and TV apps](tv-apps/README.md)

<!-- resource-index:start -->

### Launchers (10)

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/sol/"><img src="reference/docs/previews/en/launcher-sol.png" width="180" alt=""><br>Sol TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/pixel/"><img src="reference/docs/previews/en/launcher-pixel.png" width="180" alt=""><br>Pixel TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/moss/"><img src="reference/docs/previews/en/launcher-moss.png" width="180" alt=""><br>Moss TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/mono/"><img src="reference/docs/previews/en/launcher-mono.png" width="180" alt=""><br>Mono TV</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/forma/"><img src="reference/docs/previews/en/launcher-forma.png" width="180" alt=""><br>Forma TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/drift/"><img src="reference/docs/previews/en/launcher-drift.png" width="180" alt=""><br>Drift TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/circuit/"><img src="reference/docs/previews/en/launcher-circuit.png" width="180" alt=""><br>Circuit TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/aster/"><img src="reference/docs/previews/en/launcher-aster.png" width="180" alt=""><br>Aster TV</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/nova/"><img src="reference/docs/previews/en/launcher-nova.png" width="180" alt=""><br>Nova TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/launcher/puretv/"><img src="reference/docs/previews/en/launcher-playlink.png" width="180" alt=""><br>PlayLink Launcher</a></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
  </tr>
</table>

### Apps - Media (6)

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/opera/"><img src="reference/docs/previews/en/app-opera.png" width="180" alt=""><br>Opera TV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/bilibili/"><img src="reference/docs/previews/en/app-bilibili.png" width="180" alt=""><br>BiliTV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/cctv/"><img src="reference/docs/previews/en/app-cctv.png" width="180" alt=""><br>CCTV Live</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/hifini/"><img src="reference/docs/previews/en/app-hifini.png" width="180" alt=""><br>HIFINi TV</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/webtv/"><img src="reference/docs/previews/en/app-webtv.png" width="180" alt=""><br>WebTV</a></td>
    <td align="center" valign="top" width="207"><a href="tv-apps/apps/shortvideo/"><img src="reference/docs/previews/en/app-shortvideo.png" width="180" alt=""><br>ShortVideo TV</a></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
  </tr>
</table>

<!-- resource-index:end -->

<p align="center"><img src="reference/docs/branding/game-divider.png" width="100%" alt=""></p>

<a id="games"></a>
<a id="featured-tv-games"></a>
<a id="controller-games-by-genre"></a>

## Game catalog

Open **Games → Online games** in PlayLink and select a cover to play. Offline-capable titles download on first use. Select **Deploy to TV** to install a catalog game on your connected TV. In 0.10.3, **Local games** lets you register a title and cover for your web game, test controller input through the game MCP server, and install the game on a TV from its card. [Developer guide](desktop/docs/mcp.md) · [Desktop play and TV deployment](reference/docs/guide/README.en.md#prepare-a-tv-apk-from-a-web-game) · [Game projects and standalone downloads](reference/joystick-games/README.md)

Games that support saves store progress on your device. Open the game in the same browser or app to load your save.

Game controllers connect through the PlayLink Wi-Fi controller protocol. Custom controllers and software clients can use the same protocol to send button events over a TCP socket. [Controller protocol (Chinese)](playlink-joystick/README.md#游戏-app-接入-playlink-wi-fi-手柄)

<!-- game-index:start -->

**61 games**

[Racing and sports (20)](#controller-racing) · [Action, RPGs and exploration (15)](#controller-action) · [Flight simulation (1)](#controller-flight) · [Platformers, bullet hell and arcade (8)](#controller-arcade) · [Strategy, tower defense and card games (4)](#controller-strategy) · [Puzzles and brainteasers (13)](#controller-puzzle)

<a id="controller-racing"></a>

### Racing and sports (20)

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/neon-rush/tv.html"><img src="game-library/web/neon-rush/thumb.png" width="180" alt=""><br>Neon Rush TV</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/used-car-racing/tv.html"><img src="game-library/web/used-car-racing/thumb.png" width="180" alt=""><br>Used Car Racing TV</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/backroad-rally/tv.html"><img src="game-library/web/backroad-rally/thumb.png" width="180" alt=""><br>backroad rally</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/ponpoko-kart/tv.html"><img src="game-library/web/ponpoko-kart/thumb.png" width="180" alt=""><br>ぽんぽこカート</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/night-racer/tv.html"><img src="game-library/web/night-racer/thumb.png" width="180" alt=""><br>夜行赛车 Night Racer</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/penguintrack/tv.html"><img src="game-library/web/penguintrack/thumb.png" width="180" alt=""><br>Penguintrack</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/last-track/tv.html"><img src="game-library/web/last-track/thumb.png" width="180" alt=""><br>Last Track</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/dirt-crown/tv.html"><img src="game-library/web/dirt-crown/thumb.png" width="180" alt=""><br>Dirt Crown</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/turbo-kart-rush/tv.html"><img src="game-library/web/turbo-kart-rush/thumb.png" width="180" alt=""><br>Turbo Kart Rush</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/kart-rush/tv.html"><img src="game-library/web/kart-rush/thumb.png" width="180" alt=""><br>Kart Rush</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/kart-royale/tv.html"><img src="game-library/web/kart-royale/thumb.png" width="180" alt=""><br>Kart Royale</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/qq-speed/tv.html"><img src="game-library/web/qq-speed/thumb.png" width="180" alt=""><br>QQ 飞车</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/turbo-kart-rally/tv.html"><img src="game-library/web/turbo-kart-rally/thumb.png" width="180" alt=""><br>Turbo Kart Rally</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/dolmus/tv.html"><img src="game-library/web/dolmus/thumb.png" width="180" alt=""><br>Dolmuş</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/horizon-drive/tv.html"><img src="game-library/web/horizon-drive/thumb.png" width="180" alt=""><br>Horizon Drive</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/lujiazui-drive/tv.html"><img src="game-library/web/lujiazui-drive/thumb.png" width="180" alt=""><br>Lujiazui Drive</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/maad-maxxing/tv.html"><img src="game-library/web/maad-maxxing/thumb.png" width="180" alt=""><br>MAAD MAXXING</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/mini4wd-3d/tv.html"><img src="game-library/web/mini4wd-3d/thumb.png" width="180" alt=""><br>Mini 4WD Battle 3D</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/starry-nightrider/tv.html"><img src="game-library/web/starry-nightrider/thumb.png" width="180" alt=""><br>Starry Nightrider</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/tachyon-sprint/tv.html"><img src="game-library/web/tachyon-sprint/thumb.png" width="180" alt=""><br>Tachyon Sprint</a></td>
  </tr>
</table>

<a id="controller-action"></a>

### Action, RPGs and exploration (15)

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/alien-shooter/tv.html"><img src="game-library/web/alien-shooter/thumb.png" width="180" alt=""><br>Alien Shooter TV</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/cf-transport-ship/tv.html"><img src="game-library/web/cf-transport-ship/thumb.png" width="180" alt=""><br>运输船 · 穿越火线 3D</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/clawd-pop/tv.html"><img src="game-library/web/clawd-pop/thumb.png" width="180" alt=""><br>Clawd Pop 3D</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/operation-ironhold/tv.html"><img src="game-library/web/operation-ironhold/thumb.png" width="180" alt=""><br>Operation Ironhold</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/kindle/tv.html"><img src="game-library/web/kindle/thumb.png" width="180" alt=""><br>KINDLE</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/nerd-of-duty/tv.html"><img src="game-library/web/nerd-of-duty/thumb.png" width="180" alt=""><br>NERD OF DUTY</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/gogh-strike/tv.html"><img src="game-library/web/gogh-strike/thumb.png" width="180" alt=""><br>Gogh Strike</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/claude-of-tanks/tv.html"><img src="game-library/web/claude-of-tanks/thumb.png" width="180" alt=""><br>Claude of Tanks</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/harbor-kitchen/tv.html"><img src="game-library/web/harbor-kitchen/thumb.png" width="180" alt=""><br>Harbor Kitchen</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/long-wind/tv.html"><img src="game-library/web/long-wind/thumb.png" width="180" alt=""><br>长风 · Long Wind</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/micro-wilds/tv.html"><img src="game-library/web/micro-wilds/thumb.png" width="180" alt=""><br>Underleaf</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/saltline/tv.html"><img src="game-library/web/saltline/thumb.png" width="180" alt=""><br>Saltline</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/thread-and-thimble/tv.html"><img src="game-library/web/thread-and-thimble/thumb.png" width="180" alt=""><br>Thread &amp; Thimble</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/valle-morta/tv.html"><img src="game-library/web/valle-morta/thumb.png" width="180" alt=""><br>Valle Morta</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/wildbrush/tv.html"><img src="game-library/web/wildbrush/thumb.png" width="180" alt=""><br>Wildbrush</a></td>
    <td align="center" valign="top" width="207"></td>
  </tr>
</table>

<a id="controller-flight"></a>

### Flight simulation (1)

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/openaero-dfw/tv.html"><img src="game-library/web/openaero-dfw/thumb.png" width="180" alt=""><br>OpenAero DFW</a></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
  </tr>
</table>

<a id="controller-arcade"></a>

### Platformers, bullet hell and arcade (8)

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/nova-lancer/tv.html"><img src="game-library/web/nova-lancer/thumb.png" width="180" alt=""><br>NOVA LANCER</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/super-mario/tv.html"><img src="game-library/web/super-mario/thumb.png" width="180" alt=""><br>Super Mario Bros.</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/jackal/tv.html"><img src="game-library/web/jackal/thumb.png" width="180" alt=""><br>Jackal</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/tank/tv.html"><img src="game-library/web/tank/thumb.png" width="180" alt=""><br>Battle City</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/glup/tv.html"><img src="game-library/web/glup/thumb.png" width="180" alt=""><br>GLUP — Nila y el pez gato</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/kaboom-arena/tv.html"><img src="game-library/web/kaboom-arena/thumb.png" width="180" alt=""><br>Kaboom Arena</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/mechapede/tv.html"><img src="game-library/web/mechapede/thumb.png" width="180" alt=""><br>Mechapede</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/marti/tv.html"><img src="game-library/web/marti/thumb.png" width="180" alt=""><br>Martı · Seagull Run</a></td>
  </tr>
</table>

<a id="controller-strategy"></a>

### Strategy, tower defense and card games (4)

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/emberbrood/tv.html"><img src="game-library/web/emberbrood/thumb.png" width="180" alt=""><br>Emberbrood</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/lumenrift/tv.html"><img src="game-library/web/lumenrift/thumb.png" width="180" alt=""><br>LUMENRIFT</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/starfall/tv.html"><img src="game-library/web/starfall/thumb.png" width="180" alt=""><br>Starfall</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/emberwake/tv.html"><img src="game-library/web/emberwake/thumb.png" width="180" alt=""><br>Emberwake</a></td>
  </tr>
</table>

<a id="controller-puzzle"></a>

### Puzzles and brainteasers (13)

<table>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/tetris/tv.html"><img src="game-library/web/tetris/thumb.png" width="180" alt=""><br>Tetris</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/jewel/tv.html"><img src="game-library/web/jewel/thumb.png" width="180" alt=""><br>Magic Jewelry</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/alchemists-lattice/tv.html"><img src="game-library/web/alchemists-lattice/thumb.png" width="180" alt=""><br>Alchemist&#x27;s Lattice</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/story-thief/tv.html"><img src="game-library/web/story-thief/thumb.png" width="180" alt=""><br>The Story Thief of Greymantle</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/bumble-basket/tv.html"><img src="game-library/web/bumble-basket/thumb.png" width="180" alt=""><br>Bumble Basket</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/starsling/tv.html"><img src="game-library/web/starsling/thumb.png" width="180" alt=""><br>STARSLING</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/solder-and-rain/tv.html"><img src="game-library/web/solder-and-rain/thumb.png" width="180" alt=""><br>Solder &amp; Rain</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/oathstones/tv.html"><img src="game-library/web/oathstones/thumb.png" width="180" alt=""><br>Oathstones</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/neon-arcana/tv.html"><img src="game-library/web/neon-arcana/thumb.png" width="180" alt=""><br>NEON ARCANA</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/atlas-of-ink/tv.html"><img src="game-library/web/atlas-of-ink/thumb.png" width="180" alt=""><br>Atlas of Ink</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/starbase-spooky/tv.html"><img src="game-library/web/starbase-spooky/thumb.png" width="180" alt=""><br>Starbase Spooky</a></td>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/sugarplum-drop/tv.html"><img src="game-library/web/sugarplum-drop/thumb.png" width="180" alt=""><br>Sugarplum Drop</a></td>
  </tr>
  <tr>
    <td align="center" valign="top" width="207"><a href="https://ecojust.github.io/PlayLink/games/bloom-hop/tv.html"><img src="game-library/web/bloom-hop/thumb.png" width="180" alt=""><br>Bloom Hop</a></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
    <td align="center" valign="top" width="207"></td>
  </tr>
</table>

<!-- game-index:end -->

### Game sources, authors and licenses

Licenses apply to the source revision used by PlayLink. For games independently implemented by ecojust / 桔子桑, the author column credits the original creators and the code license covers the PlayLink implementation. Each game’s bundled notices cover its music, artwork, fonts and third-party libraries.

| Game | Original repository or release page | Author | Game code license |
| --- | --- | --- | --- |
| Neon Rush TV | [ecojust/PlayLink / neon-rush](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/neon-rush) | ecojust / 桔子桑 | [MIT](game-library/web/neon-rush/playlink-licenses/game-LICENSE) |
| Used Car Racing TV | [ecojust/PlayLink / used-car-racing](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/used-car-racing) | ecojust / 桔子桑 | [MIT](game-library/web/used-car-racing/playlink-licenses/game-LICENSE) |
| backroad rally | [jason-c-dev/backroad-rally](https://github.com/jason-c-dev/backroad-rally) | jason-c-dev | [MIT](game-library/web/backroad-rally/playlink-licenses/game-LICENSE) |
| ぽんぽこカート | [tanuu5/ponpoko-kart](https://github.com/tanuu5/ponpoko-kart) | たぬ | [MIT](game-library/web/ponpoko-kart/playlink-licenses/game-LICENSE) |
| 夜行赛车 Night Racer | [zhuqipaopao-maker/night-racer-public](https://github.com/zhuqipaopao-maker/night-racer-public) | zhuqipaopao | [MIT](game-library/web/night-racer/playlink-licenses/game-LICENSE) |
| Penguintrack | [SilverNinja71/Penguin-Track](https://github.com/SilverNinja71/Penguin-Track) | SilverNinja71 / Spear-Mace PVP Contributors | [MIT](game-library/web/penguintrack/playlink-licenses/game-LICENSE) |
| Last Track | [alexander-uspenskiy/LastTrack](https://github.com/alexander-uspenskiy/LastTrack) | Alexander Uspenskiy | [MIT](game-library/web/last-track/playlink-licenses/game-LICENSE) |
| Dirt Crown | [triptych/web-games-andrew / game-069](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-069) | Andrew Wooldridge | [MIT](game-library/web/dirt-crown/playlink-licenses/game-LICENSE) |
| Turbo Kart Rush | [bridge-mind/turbo-kart-rush](https://github.com/bridge-mind/turbo-kart-rush) | BridgeMind | [MIT](game-library/web/turbo-kart-rush/playlink-licenses/game-LICENSE) |
| Kart Rush | [stevkazt/kart-rush](https://github.com/stevkazt/kart-rush) | stevkazt | [Undeclared](game-library/web/kart-rush/playlink-licenses/game-NOTICE.md) |
| Kart Royale | [ryancampbell/kart-royale](https://github.com/ryancampbell/kart-royale) | Ryan Campbell | [MIT (LICENSE), ISC (package.json)](game-library/web/kart-royale/playlink-licenses/game-NOTICE.md) |
| QQ 飞车 | [riba2534/claude-opus-5-5-demo / qq-speed](https://github.com/riba2534/claude-opus-5-5-demo/tree/54adc1fb64155f9dd7c1c90ecae7b8185ac540b8/qq-speed) | riba2534 | [ISC (package.json)](game-library/web/qq-speed/playlink-licenses/game-NOTICE.md) |
| Turbo Kart Rally | [bridge-mind/turbo-kart-rally](https://github.com/bridge-mind/turbo-kart-rally) | BridgeMind | [MIT](game-library/web/turbo-kart-rally/playlink-licenses/game-LICENSE) |
| Dolmuş | [Furkiozknn/dolmus](https://github.com/Furkiozknn/dolmus) | Furkiozknn | [MIT](game-library/web/dolmus/playlink-licenses/game-LICENSE) |
| Horizon Drive | [vuyp/horizon-drive](https://github.com/vuyp/horizon-drive) | vuyp | [Undeclared](reference/docs/guide/horizon-drive/README.md) |
| Lujiazui Drive | [vuyp/horizon-drive](https://github.com/vuyp/horizon-drive) · [Lujiazui map and scene](game-library/web/lujiazui-drive/) | vuyp (engine), PlayLink (scene), OpenStreetMap contributors (map) | [Map data ODbL 1.0](game-library/web/lujiazui-drive/map-attribution.txt) · [Original game undeclared](reference/docs/guide/horizon-drive/README.md) |
| MAAD MAXXING | [Original release](https://maad-maxxing.vercel.app/) | Andrew Blumson | [Undeclared](game-library/web/maad-maxxing/NOTICE.md) |
| Starry Nightrider | [Original release](https://starrynightrider.com/) | @ebbyamir | [Undeclared](game-library/web/starry-nightrider/NOTICE.txt) |
| Tachyon Sprint | [satyam-fp/race](https://github.com/satyam-fp/race) | satyam-fp | [No public redistribution license identified for the complete game](game-library/web/tachyon-sprint/NOTICE.md) |
| Alien Shooter TV | [ecojust/PlayLink / alien-shooter](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/alien-shooter) | ecojust / 桔子桑 | [MIT](game-library/web/alien-shooter/playlink-licenses/game-LICENSE) |
| 运输船 · 穿越火线 3D | [riba2534/claude-opus-5-5-demo / cf-transport-ship](https://github.com/riba2534/claude-opus-5-5-demo/tree/54adc1fb64155f9dd7c1c90ecae7b8185ac540b8/cf-transport-ship) | riba2534 | [Undeclared](game-library/web/cf-transport-ship/playlink-licenses/game-NOTICE.md) |
| Clawd Pop 3D | [VibezZzCoder/clawd-pop](https://github.com/VibezZzCoder/clawd-pop) | VibezZzCoder / Clawd Pop 3D contributors | [MIT](game-library/web/clawd-pop/playlink-licenses/game-LICENSE) |
| Operation Ironhold | [StarKnightt/operation-ironhold](https://github.com/StarKnightt/operation-ironhold) | StarKnightt | [MIT](game-library/web/operation-ironhold/playlink-licenses/game-LICENSE) |
| KINDLE | [TonyDowney/kindle](https://github.com/TonyDowney/kindle) | Tony Downey | [MIT](game-library/web/kindle/playlink-licenses/game-LICENSE) |
| NERD OF DUTY | [sytaylor/nerd-of-duty](https://github.com/sytaylor/nerd-of-duty) | Fintech NerdCon / Matt Shumer | [MIT](game-library/web/nerd-of-duty/playlink-licenses/game-LICENSE) |
| Gogh Strike | [petergpt/gogh-strike](https://github.com/petergpt/gogh-strike) | Peter and Gogh Strike contributors | [MIT](game-library/web/gogh-strike/playlink-licenses/game-LICENSE) |
| Claude of Tanks | [Kevin-Liu-01/Claude-of-Tanks](https://github.com/Kevin-Liu-01/Claude-of-Tanks) | Kevin B. Liu | [MIT](game-library/web/claude-of-tanks/playlink-licenses/game-LICENSE) |
| 长风 · Long Wind | [jbang2004/long-wind](https://github.com/jbang2004/long-wind) | jbang2004 | [Code (MIT)](game-library/web/long-wind/LICENSE) · [Poly Haven assets (CC0), fonts (OFL), and terms for online character models and motion capture](game-library/web/long-wind/CREDITS.md) |
| Saltline | [Claude Artifact](https://claude.ai/artifact/2UXyB49DrVHFfhTMdNDFTA) | Claude Fable 5.2 / Felix Rieseberg | [Undeclared](game-library/web/saltline/NOTICE.md) |
| Valle Morta | [Leonxlnx/valle-morta](https://github.com/Leonxlnx/valle-morta) | Leonxlnx / Valle Morta contributors | [MIT](game-library/web/valle-morta/LICENSE.txt) · [Audio credits (CC0, CC BY 3.0 or 4.0)](game-library/web/valle-morta/assets/audio/CREDITS.md) |
| Wildbrush | [orbworlds/wildbrush](https://github.com/orbworlds/wildbrush) | Orb | [MIT](game-library/web/wildbrush/LICENSE.txt) |
| OpenAero DFW | [mutaaf/openaero-dfw](https://github.com/mutaaf/openaero-dfw) | Mutaaf Aziz | [MIT](game-library/web/openaero-dfw/playlink-licenses/game-LICENSE) |
| NOVA LANCER | [tanuu5/nova-lancer](https://github.com/tanuu5/nova-lancer) | たぬ | [MIT](game-library/web/nova-lancer/playlink-licenses/game-LICENSE) |
| Super Mario Bros. | [ecojust/PlayLink / super-mario](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/super-mario) | Nintendo | [MIT](game-library/web/super-mario/playlink-licenses/game-LICENSE) |
| Jackal | [ecojust/PlayLink / jackal](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/jackal) | Konami | [MIT](reference/joystick-games/jackal/README.md) (third-party assets retain their original rights) |
| Battle City | [ecojust/PlayLink / tank](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/tank) | Namco | [MIT](reference/joystick-games/tank/README.md) (third-party assets retain their original rights) |
| GLUP — Nila y el pez gato | [gavilanbe/glup](https://github.com/gavilanbe/glup) | gavilanbe | [MIT](game-library/web/glup/playlink-licenses/game-LICENSE) |
| Kaboom Arena | [janroudaut/kaboom-arena](https://github.com/janroudaut/kaboom-arena) | Jan Roudaut | [WTFPL v2](game-library/web/kaboom-arena/playlink-licenses/game-LICENSE) |
| Mechapede | [davbachman/Mechapede](https://github.com/davbachman/Mechapede) | David Bachman | [MIT](game-library/web/mechapede/playlink-licenses/game-LICENSE) |
| Martı · Seagull Run | [Furkiozknn/marti](https://github.com/Furkiozknn/marti) | Furkiozknn | [MIT](game-library/web/marti/playlink-licenses/game-LICENSE) |
| Emberbrood | [triptych/web-games-andrew / game-038](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-038) | Andrew Wooldridge | [MIT](game-library/web/emberbrood/playlink-licenses/game-LICENSE) |
| LUMENRIFT | [WhiteBlackGoose/Lumenrift](https://github.com/WhiteBlackGoose/Lumenrift) | WhiteBlackGoose / Claude | [CC0-1.0](game-library/web/lumenrift/playlink-licenses/game-LICENSE) |
| Starfall | [e01-ai/starfall](https://github.com/e01-ai/starfall) | Mike Luan | [MIT](game-library/web/starfall/playlink-licenses/game-LICENSE) |
| Emberwake | [dylanslife.com](https://dylanslife.com/games/emberwake/) | Dylan | [No open-source license declared](https://dylanslife.com/games/emberwake/) |
| Tetris | [ecojust/PlayLink / tetris](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/tetris) | Alexey Pajitnov | [MIT](game-library/web/tetris/playlink-licenses/game-LICENSE) |
| Magic Jewelry | [ecojust/PlayLink / jewel](https://github.com/ecojust/PlayLink/tree/master/reference/joystick-games/jewel) | Hwang Shinwei | [MIT](game-library/web/jewel/playlink-licenses/game-LICENSE) |
| Alchemist's Lattice | [triptych/web-games-andrew / game-027](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-027) | Andrew Wooldridge | [MIT](game-library/web/alchemists-lattice/playlink-licenses/game-LICENSE) |
| The Story Thief of Greymantle | [triptych/web-games-andrew / game-044](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-044) | Andrew Wooldridge | [MIT](game-library/web/story-thief/playlink-licenses/game-LICENSE) |
| Bumble Basket | [triptych/web-games-andrew / game-058](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-058) | Andrew Wooldridge | [MIT](game-library/web/bumble-basket/playlink-licenses/game-LICENSE) |
| STARSLING | [triptych/web-games-andrew / game-102](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-102) | Andrew Wooldridge | [MIT](game-library/web/starsling/playlink-licenses/game-LICENSE) |
| Solder & Rain | [triptych/web-games-andrew / game-105](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-105) | Andrew Wooldridge | [MIT](game-library/web/solder-and-rain/playlink-licenses/game-LICENSE) |
| Oathstones | [triptych/web-games-andrew / game-108](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-108) | Andrew Wooldridge | [MIT](game-library/web/oathstones/playlink-licenses/game-LICENSE) |
| NEON ARCANA | [triptych/web-games-andrew / game-111](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-111) | Andrew Wooldridge | [MIT](game-library/web/neon-arcana/playlink-licenses/game-LICENSE) |
| Atlas of Ink | [triptych/web-games-andrew / game-123](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-123) | Andrew Wooldridge | [MIT](game-library/web/atlas-of-ink/playlink-licenses/game-LICENSE) |
| Starbase Spooky | [triptych/web-games-andrew / game-130](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-130) | Andrew Wooldridge | [MIT](game-library/web/starbase-spooky/playlink-licenses/game-LICENSE) |
| Sugarplum Drop | [triptych/web-games-andrew / game-078](https://github.com/triptych/web-games-andrew/tree/a7051c34fe2e7550fd206e6272f758df171855b0/game-078) | Andrew Wooldridge | [MIT](game-library/web/sugarplum-drop/playlink-licenses/game-LICENSE) |
| Bloom Hop | [zeveck/bloom-hop](https://github.com/zeveck/bloom-hop) | zeveck | [MIT](game-library/web/bloom-hop/playlink-licenses/game-LICENSE) |

## Community

Scan with WeChat to join the **PlayLink** group for feedback and discussion.

<img src="reference/docs/community/playlink-wechat-qr.png" width="300" alt="PlayLink WeChat group QR code">

This QR code is valid before **December 8, 2026**. If it has expired, please open an Issue to request a new code.
