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
      throw Error(name + ' 完整性校验失败');
    }
    return new TextDecoder().decode(bytes);
  }

  const labels = new Map([
    ['Tachyon Sprint', '快子冲刺'],
    ['Built for a keyboard and a big screen. Play it on a computer.', '建议在电脑上使用键盘和大屏幕游玩。'],
    ['Send the link to my computer', '将链接发送到电脑'],
    ['Copy link', '复制链接'],
    ['Try it here anyway ', '仍在此设备上游玩 '],
    ['· a large download', '· 下载量较大'],
    ['Place', '名次'],
    ['Time trial', '计时赛'],
    ['Lap', '圈数'],
    ['Ahead', '领先'],
    ['Behind', '落后'],
    ['WRONG WAY', '逆向行驶'],
    ['Time', '用时'],
    ['Last', '上一圈'],
    ['Best', '最快圈'],
    ['Penalty ', '罚时 '],
    ['Gear', '挡位'],
    ['Revs × 1000', '转速 × 1000'],
    ['hold ', '按住 '],
    ['Damage', '车损'],
    ['PAUSE ', '暂停 '],
    ['Downloading the game', '正在下载游戏'],
    ['Warm up while it loads: the race starts under these lights. Press Space when they go out.',
      '加载期间可以练习起步。信号灯熄灭时按空格键出发。'],
  ]);

  const launchMessages = [
    ['W or ↑ drives, S or ↓ brakes and reverses, A and D or ← and → steer.', 'W 或 ↑ 加速，S 或 ↓ 刹车和倒车，A／D 或 ←／→ 转向。'],
    ['Space is the handbrake. Escape pauses.', '空格键拉手刹，Esc 暂停。'],
    ['R puts you back on the road.', '按 R 返回赛道。'],
    ['C changes the view: four of them, from far behind to the bumper.', '按 C 切换视角，共四种，从远距跟车到保险杠视角。'],
    ['Qualify for a grid place by your time, or race now from fifth.', '参加排位赛争取发车位，或直接从第五位发车。'],
    ['After the Sweep, 520 m of straight into the Hairpin: the tightest corner of the lap.', '过高速弯后，经过 520 米直道进入全圈最急的发卡弯。'],
    ['Turn 1, the Esses, the Sweep, the Hairpin, the Chicane, then Turns 6, 7 and 8.', '依次经过 1 号弯、连续 S 弯、高速弯、发卡弯、减速弯和 6 至 8 号弯。'],
    ['Seven rivals in the same car: places are won on the brakes and the line.', '七名对手驾驶同款赛车。把握刹车时机和走线，才能赢得名次。'],
    ['Time trial: flying laps against the ghost of your best, for gold, silver or bronze.', '计时赛：与个人最快圈的幽灵车竞速，争取金、银或铜牌。'],
    ['A gamepad works too: press any button on it.', '也支持手柄，按下手柄的任意按钮即可使用。'],
    ['M turns the sound off and on; F fills the screen.', '按 M 开关声音，按 F 切换全屏。'],
    ['This visit ${', '本次最佳 ${'],
    ['Best ever ${', '历史最佳 ${'],
    ['Press Space, or click, to light them again.', '按空格键或点击，让信号灯重新亮起。'],
    ['Jump start: you went before the lights went out. Again.', '抢跑了。请等信号灯熄灭后再出发。'],
    ['The page was busy: again.', '页面繁忙，请重试。'],
    ['The track is warming up, so the lights wait for the race: you will see them again on the grid.', '赛道正在加载。比赛开始时，发车区会再次亮起信号灯。'],
    ['This browser cannot draw the game. Open it in Chrome or Edge on a computer.', '此浏览器无法渲染游戏。请在电脑上使用 Chrome 或 Edge 打开。'],
    ['· it will most likely stop the same way', '· 可能仍会在此处停止加载'],
    ['Tachyon Sprint: a racing game for a computer with a keyboard. Open this there:', '《快子冲刺》是一款使用键盘游玩的赛车游戏，请在电脑上打开：'],
  ];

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
    page = page.replace('<html lang="en">', '<html lang="zh-CN">')
      .replace(/>([^<>]+)(?=<)/g, (original, label) =>
        labels.has(label) ? '>' + labels.get(label) : original);
    for (const [original, translated] of launchMessages) {
      page = page.replaceAll(original, translated);
    }
    page = page.replace('<script src="config.js"></script>', () =>
      '<script id="release-config">' + config + '</script><script src="./controls.js"></script>');
    document.open();
    document.write(page);
    document.close();
  } catch (error) {
    document.querySelector('main').textContent = '快子冲刺加载失败。' + error.message;
  }
})();
