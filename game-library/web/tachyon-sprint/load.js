// Use the same pinned v2 launch page with either its publisher's CDN or a downloaded copy.
(async () => {
  'use strict';
  // The catalog mirror serves the web entry, while its native clients mount downloaded originals.
  const upstream = document.documentElement.dataset.release === 'upstream' || location.hostname === 'apps.b14f.com';
  const base = upstream
    ? 'https://raw.githubusercontent.com/satyam-fp/race/48623f4acf86ca3a7e1747c94b9cb25733b4ca13/v2/'
    : new URL('./original/', location.href).href;
  async function load(name, digest) {
    const response = await fetch(base + name);
    if (!response.ok) throw Error(name + ' (HTTP ' + response.status + ')');
    const bytes = await response.arrayBuffer();
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    if (Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('') !== digest) {
      throw Error(name + ' integrity check failed');
    }
    return new TextDecoder().decode(bytes);
  }

  try {
    let [page, config] = await Promise.all([
      load('index.html', 'a7647cc07d249d1f9a95c632fccf67f0df35203d9079d34e1cf176a6d85051d1'),
      load('config.js', 'f4c2fac24c4eef4db357c768cc0078ded6e38ae084d24192910b65c59d5ddfec')
    ]);
    if (!upstream) {
      const cdn = 'https://dwotvqq4zvox.cloudfront.net/v2/';
      page = page.replaceAll(cdn, base).replace('"href":"https://dwotvqq4zvox.cloudfront.net"', '"href":"' + location.origin + '"');
      // Game Kit reserves .txt files for notices. The download receipt retains the list's original bytes.
      const list = 'assets/bc/list.1bdbd89fe6.txt';
      page = page.replaceAll(list, list.replace('.txt', '.bin'));
      config = config.replace(cdn, base).replaceAll(list, list.replace('.txt', '.bin'));
    }
    // The pinned page uses its own local single-player game, menus and renderer.
    // Leave leaderboards and deployment-specific analytics out of this edition.
    config += "\nwindow.TACHYON_DEPLOY.api = ''; window.TACHYON_DEPLOY.count.key = '';\n";
    page = page.replace('<script src="config.js"></script>', () =>
      '<script id="release-config">' + config + '</script><script src="./controls.js"></script>');
    page = page.replace('<head>', '<head><script src="./zh-cn.js"></script>');
    document.open();
    document.write(page);
    document.close();
  } catch (error) {
    console.error(error);
    document.querySelector('main').textContent = '超光速冲刺加载失败，请检查网络或已下载的游戏文件后重试。';
  }
})();
