// Original vector artwork. All shapes are drawn locally with Phaser 3.
const C = {
  ink: 0x324b40, cabinet: 0x527564, cabinetLight: 0x6f9180,
  cabinetDark: 0x3c5c4e, wood: 0xd4ac78, woodLight: 0xf0d0a0,
  cream: 0xfff9e9, floor: 0xeae4cc, grout: 0xd7d3bc,
  metal: 0xc6d3cb, metalDark: 0x829b90, red: 0xdc6650,
};

function rounded(g, x, y, w, h, r, color, alpha = 1) {
  g.fillStyle(color, alpha).fillRoundedRect(x, y, w, h, r);
}

function ellipse(g, x, y, w, h, color, alpha = 1) {
  g.fillStyle(color, alpha).fillEllipse(x, y, w, h);
}

function line(g, points, color, width = 2, alpha = 1) {
  g.lineStyle(width, color, alpha).beginPath().moveTo(points[0][0], points[0][1]);
  points.slice(1).forEach(p => g.lineTo(p[0], p[1]));
  g.strokePath();
}

function label(scene, parent, text, x, y, color = '#385448', size = 12) {
  const t = scene.add.text(x, y, text, {
    fontFamily: '"Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontSize: `${size}px`, color, fontStyle: 'bold',
  }).setOrigin(.5);
  parent.add(t);
  return t;
}

function tomato(g, x, y, scale = 1) {
  ellipse(g, x, y + 3 * scale, 25 * scale, 21 * scale, 0xb74938);
  ellipse(g, x, y, 25 * scale, 21 * scale, 0xe97858);
  ellipse(g, x - 5 * scale, y - 4 * scale, 7 * scale, 5 * scale, 0xffb58d);
  line(g, [[x - 7 * scale, y - 7 * scale], [x, y - 5 * scale], [x + 6 * scale, y - 8 * scale]], 0x4d7041, 3 * scale);
  line(g, [[x - 4 * scale, y - 10 * scale], [x, y - 5 * scale], [x + 2 * scale, y - 12 * scale]], 0x4d7041, 3 * scale);
}

function onion(g, x, y, scale = 1) {
  ellipse(g, x, y + 2 * scale, 23 * scale, 23 * scale, 0xba947d);
  ellipse(g, x, y, 23 * scale, 23 * scale, 0xe9c6a3);
  g.fillStyle(0xe9c6a3).fillTriangle(x - 6 * scale, y - 7 * scale, x + 6 * scale, y - 7 * scale, x, y - 17 * scale);
  line(g, [[x - 2 * scale, y - 8 * scale], [x - 5 * scale, y], [x - 3 * scale, y + 7 * scale]], 0xc99e83, 1.4 * scale);
  line(g, [[x + 3 * scale, y - 8 * scale], [x + 6 * scale, y], [x + 3 * scale, y + 7 * scale]], 0xc99e83, 1.4 * scale);
  line(g, [[x, y - 15 * scale], [x + 3 * scale, y - 21 * scale]], 0x69865c, 2.2 * scale);
  ellipse(g, x - 5 * scale, y - 4 * scale, 4 * scale, 8 * scale, 0xffe3bb);
}

function plate(g, x, y, scale = 1) {
  ellipse(g, x, y + 3 * scale, 33 * scale, 24 * scale, 0xbac6b8);
  ellipse(g, x, y, 33 * scale, 24 * scale, 0xfffdf0);
  g.lineStyle(1.4 * scale, 0xc3d6c5).strokeEllipse(x, y, 25 * scale, 17 * scale);
  ellipse(g, x, y, 18 * scale, 11 * scale, 0xe8efe0);
}

function chopped(g, recipe) {
  const isTomato = recipe === 'tomato';
  const base = isTomato ? 0xd96547 : 0xc7a4b0;
  const flesh = isTomato ? 0xf69264 : 0xffedce;
  // Separate little cubes remain recognizable when held at reduced scale.
  [[-10, -6], [0, -10], [10, -4], [-7, 5], [4, 4]].forEach(([x, y], i) => {
    rounded(g, x - 5, y - 4, 10, 9, 2, base);
    rounded(g, x - 4, y - 5, 8, 7, 2, flesh);
    if (isTomato) ellipse(g, x + 1, y - 2, 2, 3, 0xffdc96);
    else line(g, [[x - 2, y - 4], [x - 2, y]], 0xe0c7bd, 1.2);
    if (i === 1) line(g, [[x - 3, y - 4], [x + 2, y - 4]], 0xffefc8, 1);
  });
}

function soupDish(g, recipe) {
  const isTomato = recipe === 'tomato';
  plate(g, 0, 7, 1.12);
  rounded(g, -14, -7, 28, 18, 8, 0xc9d2ba);
  rounded(g, -13, -9, 26, 18, 8, 0xfff6dd);
  ellipse(g, 0, -7, 32, 20, 0xfffdf1);
  ellipse(g, 0, -7, 26, 15, isTomato ? 0xb84e36 : 0xb28a43);
  ellipse(g, 0, -8, 23, 12, isTomato ? 0xe67e4f : 0xe4bd69);
  ellipse(g, -6, -10, 6, 2, isTomato ? 0xffb079 : 0xffe4a1);
  ellipse(g, 5, -7, 6, 3, 0x638b51);
  ellipse(g, 1, -9, 3, 5, 0x7f9b5a);
  line(g, [[-8, 2], [-6, 5]], 0xffffff, 2, .8);
}

function dirtyPlate(g) {
  plate(g, 0, 0, 1);
  ellipse(g, -1, 0, 18, 12, 0xb6976b, .7);
  ellipse(g, 2, -1, 12, 7, 0x9d794e, .55);
  ellipse(g, -6, -2, 5, 4, 0xc7774f);
  ellipse(g, 6, 3, 4, 3, 0x9d794e);
  ellipse(g, -10, 5, 3, 2, 0xc3a16e);
  line(g, [[-1, -3], [3, -1]], 0x7d8c56, 2);
  line(g, [[8, -4], [10, -3]], 0xcba06d, 2);
}

function extinguisher(g) {
  rounded(g, -9, -17, 18, 34, 6, 0xb74f3c);
  rounded(g, -8, -18, 16, 29, 6, 0xe57b54);
  rounded(g, -8, -5, 16, 11, 1, 0xffe9ba);
  rounded(g, -5, -23, 10, 7, 2, 0x506256);
  line(g, [[-3, -25], [9, -25]], 0x506256, 4);
  line(g, [[7, -20], [16, -14], [16, 1]], 0x506256, 3);
  line(g, [[-4, -13], [-4, -8]], 0xffb58a, 2);
}

function pot(g, x, y, scale = 1) {
  rounded(g, x - 26 * scale, y - 4 * scale, 52 * scale, 7 * scale, 2, C.ink);
  rounded(g, x - 18 * scale, y - 9 * scale, 36 * scale, 27 * scale, 8, C.metalDark);
  rounded(g, x - 16 * scale, y - 10 * scale, 32 * scale, 24 * scale, 7, C.metal);
  ellipse(g, x, y - 8 * scale, 37 * scale, 23 * scale, 0xe8ebe0);
  ellipse(g, x, y - 8 * scale, 29 * scale, 17 * scale, 0x6e8375);
  ellipse(g, x, y - 7 * scale, 24 * scale, 12 * scale, 0x526957);
  line(g, [[x - 11 * scale, y + 3 * scale], [x - 11 * scale, y + 10 * scale]], 0xf1f3e4, 3 * scale);
}

function plant(scene, x, y, scale = 1) {
  const p = scene.add.container(x, y).setDepth(y);
  const g = scene.add.graphics(); p.add(g);
  ellipse(g, 0, 6 * scale, 50 * scale, 18 * scale, C.ink, .12);
  rounded(g, -17 * scale, -15 * scale, 34 * scale, 28 * scale, 8, 0xb97e58);
  ellipse(g, 0, -13 * scale, 38 * scale, 17 * scale, 0xe0ae80);
  ellipse(g, 0, -14 * scale, 29 * scale, 11 * scale, 0x6a6142);
  line(g, [[0, -10 * scale], [0, -48 * scale]], 0x66835a, 3 * scale);
  [[-12, -26, -35], [12, -34, 36], [-10, -46, -29], [10, -53, 27]].forEach(([lx, ly, angle], i) => {
    const leaf = scene.add.ellipse(lx * scale, ly * scale, 25 * scale, 12 * scale, i % 2 ? 0x8ca46a : 0x62875e).setAngle(angle);
    p.add(leaf);
  });
  return p;
}

function windowFrame(g, x, y, w, h) {
  rounded(g, x + 3, y + 6, w, h, 10, C.ink, .1);
  rounded(g, x, y, w, h, 8, 0x7c9a87);
  rounded(g, x + 5, y + 5, w - 10, h - 10, 5, 0xd7e5ce);
  rounded(g, x + 9, y + 9, w - 18, h * .48, 2, 0xe7efd8);
  g.fillStyle(0xa7bc88, .48).fillTriangle(x + 12, y + h - 8, x + w * .45, y + 19, x + w * .75, y + h - 8);
  g.fillStyle(0x89a779, .4).fillTriangle(x + w * .3, y + h - 8, x + w * .77, y + 22, x + w - 8, y + h - 8);
  g.fillStyle(0x7c9a87).fillRect(x + w / 2 - 2, y + 5, 4, h - 10);
  rounded(g, x - 4, y + h - 3, w + 8, 8, 3, 0xe1c49c);
  line(g, [[x + 14, y + 14], [x + 27, y + 14], [x + 14, y + 27]], 0xffffff, 3, .6);
}

function workstation(scene, station) {
  const { x, y, w, h, type } = station;
  const group = scene.add.container(x, y).setDepth(y + h / 2);
  const g = scene.add.graphics(); group.add(g);
  const left = -w / 2, top = -h / 2;
  rounded(g, left + 4, top + 9, w, h + 4, 8, C.ink, .12);

  if (type === 'trash') {
    rounded(g, -23, -26, 46, 59, 9, 0x889d8e);
    rounded(g, -20, -25, 40, 52, 7, 0xa0b2a1);
    rounded(g, -27, -31, 54, 12, 5, 0x536e60);
    rounded(g, -10, -35, 20, 6, 3, 0x536e60);
    [-11, 0, 11].forEach(px => line(g, [[px, -11], [px, 18]], 0x829987, 3));
    label(scene, group, '回收', 0, 48, '#526c5b', 11);
    return group;
  }

  if (type === 'extinguisher') {
    rounded(g, -30, -34, 60, 72, 10, 0xe7d2ba);
    rounded(g, -25, -29, 50, 59, 7, 0xf6e8d5);
    g.lineStyle(2, 0xcd9f88, .7).strokeRoundedRect(-18, -23, 36, 45, 5);
    line(g, [[-20, 26], [20, 26]], 0xc09578, 4);
    extinguisher(g);
    label(scene, group, '灭火器', 0, 48, '#986952', 11);
    return group;
  }

  rounded(g, left, top + 9, w, h, 6, C.cabinetDark);
  rounded(g, left + 3, top + 14, w - 6, h - 6, 4, C.cabinet);
  line(g, [[left + 10, top + h - 5], [left + w - 10, top + h - 5]], C.cabinetLight, 2);
  rounded(g, -13, top + h - 1, 26, 4, 2, 0xd4c492);
  rounded(g, left - 2, top - 2, w + 4, h - 8, 7, 0xab865e);
  rounded(g, left - 2, top - 5, w + 4, h - 8, 7, C.woodLight);
  line(g, [[left + 7, top + 4], [left + w - 8, top + 4]], 0xffe7c4, 2);
  line(g, [[left + 8, top + h - 24], [left + w - 10, top + h - 24]], C.wood, 1, .5);

  if (type === 'tomato' || type === 'onion') {
    rounded(g, -29, -30, 58, 47, 4, 0xad875d);
    rounded(g, -26, -27, 52, 40, 3, 0x886b4a);
    if (type === 'tomato') {
      tomato(g, -13, -15, .77); tomato(g, 13, -13, .85); tomato(g, -2, 3, .85);
    } else {
      onion(g, -12, -11, .75); onion(g, 13, -12, .77); onion(g, 1, 5, .76);
    }
    rounded(g, -30, 10, 60, 8, 2, 0xc99b66);
    line(g, [[-25, -27], [-25, 16]], 0xdfba85, 3);
    line(g, [[25, -27], [25, 16]], 0xdfba85, 3);
  } else if (type === 'plates') {
    // The rack stays empty in the static artwork. Actual clean plates are
    // rendered from inventory by the scene so an empty supply is unambiguous.
    rounded(g, -29, -26, 58, 43, 5, 0x8ba08b);
    rounded(g, -26, -23, 52, 36, 4, 0xd5dec8);
    [-18, -6, 6, 18].forEach(dx => line(g, [[dx, -18], [dx, 8]], 0xaabca2, 2));
    line(g, [[-28, -24], [-28, 13], [28, 13], [28, -24]], 0x708b74, 3);
    line(g, [[-28, -24], [28, -24]], 0xe0e7ce, 2);
  } else if (type === 'board') {
    rounded(g, -29, -26, 58, 42, 5, 0xa97c4b);
    rounded(g, -28, -29, 56, 42, 5, 0xdbb47e);
    line(g, [[-21, -23], [19, -23]], 0xedca92, 2);
    line(g, [[-22, 6], [20, 6]], 0xbe955f, 1);
    g.lineStyle(1, 0xbe955f, .6).strokeCircle(-19, -10, 3);
    rounded(g, 10, -22, 6, 25, 2, 0x394f43);
    g.fillStyle(0xe0e6d7).fillTriangle(9, -22, -5, -22, 9, -5);
    line(g, [[-5, -22], [9, -22]], 0xfffcdf, 2);
  } else if (type === 'stove') {
    rounded(g, -32, -32, 64, 54, 5, 0x7f9186);
    rounded(g, -29, -30, 58, 44, 4, 0xd4dbca);
    g.lineStyle(3, 0x526757).strokeEllipse(0, -9, 39, 30);
    line(g, [[-24, -9], [24, -9]], 0x526757, 3);
    line(g, [[0, -28], [0, 9]], 0x526757, 3);
    pot(g, 0, -9, .8);
    ellipse(g, -15, 18, 6, 6, 0x364c40); ellipse(g, 15, 18, 6, 6, 0x364c40);
  } else if (type === 'sink') {
    rounded(g, -31, -31, 62, 52, 6, 0xc3d0c4);
    rounded(g, -25, -26, 50, 40, 7, 0x6e938a);
    rounded(g, -21, -21, 42, 29, 7, 0x93b4a6);
    ellipse(g, 0, -2, 8, 6, 0x537d72);
    line(g, [[15, -25], [15, -35], [5, -40], [0, -35], [0, -26]], 0x6e8b7c, 7);
    line(g, [[15, -32], [5, -36], [1, -33]], 0xe1e8d9, 3);
    rounded(g, -30, 13, 14, 7, 2, 0xe6c777);
  } else if (type === 'serve') {
    rounded(g, left + 7, -29, w - 14, 47, 6, 0xc1cdb6);
    rounded(g, left + 10, -27, w - 20, 41, 5, 0xdce3cd);
    for (let dx = left + 20; dx < w / 2 - 14; dx += 11) line(g, [[dx, -22], [dx, 10]], 0xb9c5ad, 1);
    const bellX = w * .23, arrowX = -w * .25;
    ellipse(g, bellX, -8, 29, 11, 0xa1ab8d);
    g.fillStyle(0xf3cf81).fillCircle(bellX, -12, 10);
    rounded(g, bellX - 13, -10, 26, 5, 2, 0xb18c49);
    ellipse(g, bellX, -23, 5, 5, 0x886e39);
    line(g, [[arrowX - 4, -21], [arrowX + 8, -11], [arrowX - 4, 0]], 0x648570, 3);
  } else if (type === 'returns') {
    // A distinct return tray, with no baked-in dishes or invented plate count.
    rounded(g, -32, -30, 64, 49, 6, 0xa58d72);
    rounded(g, -29, -28, 58, 43, 5, 0xd3bea0);
    rounded(g, -24, -23, 48, 32, 5, 0xbea789);
    line(g, [[-27, -25], [27, -25]], 0xead8b6, 2);
    line(g, [[-27, 14], [27, 14]], 0x987e61, 3);
    // Return symbol rather than a plate silhouette: the tray can really be empty.
    line(g, [[11, -15], [16, -9], [16, 0], [-9, 0], [-9, -13]], 0x7b8061, 3);
    line(g, [[-16, -6], [-9, -14], [-2, -6]], 0x7b8061, 3);
  } else {
    line(g, [[-22, -17], [17, -17]], 0xdcb789, 1, .7);
    line(g, [[-12, -4], [24, -4]], 0xdcb789, 1, .5);
  }

  const names = { tomato: '番茄', onion: '洋葱', plates: '净盘架', board: '切菜台', stove: '炉灶', sink: '水槽', serve: '出餐口', returns: '脏盘回收', counter: '空台面' };
  label(scene, group, names[type] || station.label, 0, h / 2 + 22, '#5f6c53', 11);
  return group;
}

export function drawKitchen(scene, stations) {
  const floor = scene.add.graphics().setDepth(-100);
  rounded(floor, 0, 0, 1000, 640, 0, 0xf1eddf);
  // The raised shell is decorative; the inner floor matches model bounds.
  rounded(floor, 38, 84, 924, 523, 24, 0xa8aa8c, .18);
  rounded(floor, 40, 73, 920, 526, 22, 0xb5baa0);
  rounded(floor, 47, 66, 906, 526, 19, 0x7c917b);
  rounded(floor, 57, 92, 886, 490, 10, C.grout);
  for (let iy = 0; iy < 10; iy++) {
    for (let ix = 0; ix < 18; ix++) {
      const x = 64 + ix * 48.4, y = 100 + iy * 48;
      const color = (ix + iy) % 2 ? 0xeee8d4 : 0xe4dfc9;
      rounded(floor, x, y, 47.4, 47, 2, color);
      line(floor, [[x + 3, y + 3], [x + 44, y + 3]], 0xfff9e5, 1, .4);
    }
  }
  rounded(floor, 55, 77, 890, 24, 5, 0xb7c4a6);
  line(floor, [[63, 96], [936, 96]], 0x647d65, 5);
  rounded(floor, 50, 580, 900, 12, 5, 0x58745c);
  // Soft green walls, framed garden windows, utensils and a wall clock.
  const wall = scene.add.graphics().setDepth(-90);
  windowFrame(wall, 160, 17, 145, 63);
  windowFrame(wall, 695, 17, 145, 63);
  rounded(wall, 380, 47, 240, 6, 3, 0x91a184);
  [400, 428, 456, 544, 572, 600].forEach((x, i) => {
    line(wall, [[x, 52], [x, 70]], 0x6b7c64, 3);
    if (i % 3 === 0) ellipse(wall, x, 74, 10, 14, 0x85937b);
    else if (i % 3 === 1) {
      line(wall, [[x - 5, 70], [x - 5, 80], [x, 82], [x + 5, 80], [x + 5, 70]], 0x85937b, 2);
    } else rounded(wall, x - 5, 69, 10, 14, 2, 0xb2976e);
  });
  ellipse(wall, 500, 40, 41, 41, 0xb3bea2);
  ellipse(wall, 500, 37, 36, 36, 0xfffae7);
  line(wall, [[500, 25], [500, 37], [508, 41]], 0x6b7c64, 2);
  ellipse(wall, 500, 37, 4, 4, 0x6b7c64);
  // A folded striped floor mat marks the entrance without blocking movement.
  rounded(floor, 401, 536, 198, 37, 7, 0xc0c4a5);
  rounded(floor, 404, 538, 192, 32, 5, 0xd2d4b6);
  for (let x = 410; x < 594; x += 10) line(floor, [[x, 542], [x, 567]], 0xb7bea0, 2);
  stations.forEach(station => workstation(scene, station));
  plant(scene, 98, 176, .8);
  plant(scene, 903, 176, .85);
  // Tea towel and herb jar add scale without introducing fake interactions.
  const details = scene.add.graphics().setDepth(90);
  rounded(details, 63, 234, 23, 42, 3, 0xf4ddaa);
  line(details, [[68, 239], [68, 271]], 0xc79571, 2);
  line(details, [[76, 239], [76, 271]], 0xc79571, 2);
  rounded(details, 914, 237, 22, 38, 4, 0xdfcfaf);
  line(details, [[919, 242], [931, 242]], 0xa89f7c, 2);
}

export function createChef(scene, index) {
  const group = scene.add.container(0, 0);
  const g = scene.add.graphics(); group.add(g);
  const tint = index === 0 ? 0x438c79 : 0xd77a54;
  const dark = index === 0 ? 0x2d6459 : 0xac553c;
  const light = index === 0 ? 0x78b39a : 0xf2a27b;
  ellipse(g, 0, 2, 45, 17, 0x385340, .18);
  g.lineStyle(2, tint, .5).strokeEllipse(0, 2, 48, 21);
  rounded(g, -17, -9, 13, 13, 5, 0x3c5146);
  rounded(g, 4, -9, 13, 13, 5, 0x3c5146);
  rounded(g, -22, -34, 44, 29, 13, dark);
  rounded(g, -21, -37, 42, 27, 12, tint);
  ellipse(g, -23, -22, 12, 15, 0xe7ad7c);
  ellipse(g, 23, -22, 12, 15, 0xe7ad7c);
  rounded(g, -14, -31, 28, 24, 8, 0xfff2d6);
  rounded(g, -12, -33, 24, 6, 3, light);
  line(g, [[-11, -34], [-11, -28]], 0xfff2d6, 3);
  line(g, [[11, -34], [11, -28]], 0xfff2d6, 3);
  // Neck scarf and a tiny apron pocket.
  g.fillStyle(tint).fillTriangle(-8, -32, 8, -32, 0, -25);
  rounded(g, -6, -17, 12, 7, 2, 0xeadfc5);
  ellipse(g, -18, -40, 10, 13, 0xd99a70);
  ellipse(g, 18, -40, 10, 13, 0xd99a70);
  rounded(g, -18, -57, 36, 31, 14, 0x624732);
  rounded(g, -17, -53, 34, 29, 13, 0xf3c38f);
  ellipse(g, -10, -34, 8, 5, 0xe8a17a, .65);
  ellipse(g, 10, -34, 8, 5, 0xe8a17a, .65);
  ellipse(g, -7, -40, 3.5, 5, 0x4b4536);
  ellipse(g, 7, -40, 3.5, 5, 0x4b4536);
  line(g, [[-3, -32], [0, -30], [3, -32]], 0x986445, 1.5);
  rounded(g, -21, -62, 42, 15, 5, 0xd4d9c8);
  ellipse(g, -14, -65, 25, 23, 0xfffced);
  ellipse(g, 0, -70, 29, 26, 0xfffced);
  ellipse(g, 15, -65, 25, 23, 0xfffced);
  rounded(g, -19, -62, 38, 14, 4, 0xfffced);
  line(g, [[-16, -52], [16, -52]], 0xe2e6d5, 2);
  ellipse(g, 11, -56, 7, 7, tint);
  const apronNumber = label(scene, group, `${index + 1}`, 0, -16, index === 0 ? '#438c79' : '#bb6546', 10);
  const facingOverlay = scene.add.graphics(); group.add(facingOverlay);
  let direction = 'down';
  // Only redraw on a direction change. Keep the hat and body stationary so
  // callers can animate the whole container without managing extra sprites.
  group.setFacing = (x, y) => {
    if (typeof x === 'object') ({ x, y } = x);
    const next = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down');
    if (next === direction) return group;
    direction = next; facingOverlay.clear(); apronNumber.setVisible(next !== 'up');
    group.setData('facing', next);
    if (next === 'up') {
      rounded(facingOverlay, -17, -48, 34, 24, { tl: 0, tr: 0, bl: 13, br: 13 }, 0x72513b);
      line(facingOverlay, [[-10, -44], [-10, -38]], 0x8c6848, 3);
      rounded(facingOverlay, -14, -31, 28, 24, 8, tint);
      line(facingOverlay, [[-10, -31], [0, -21], [10, -31]], 0xfff2d6, 3);
      line(facingOverlay, [[-13, -17], [13, -17]], 0xfff2d6, 3);
      line(facingOverlay, [[0, -17], [-4, -10]], 0xfff2d6, 2);
      line(facingOverlay, [[0, -17], [5, -10]], 0xfff2d6, 2);
    } else if (next === 'left' || next === 'right') {
      const side = next === 'left' ? -1 : 1;
      rounded(facingOverlay, -17, -48, 34, 24, { tl: 0, tr: 0, bl: 13, br: 13 }, 0xf3c38f);
      rounded(facingOverlay, side > 0 ? -17 : 11, -48, 6, 13, 2, 0x72513b);
      ellipse(facingOverlay, -13 * side, -38, 9, 12, 0xdca273);
      ellipse(facingOverlay, 18 * side, -37, 8, 9, 0xf3c38f);
      ellipse(facingOverlay, 9 * side, -40, 3.5, 5, 0x4b4536);
      ellipse(facingOverlay, 9 * side, -33, 8, 5, 0xe8a17a, .65);
      line(facingOverlay, [[11 * side, -30], [15 * side, -31]], 0x986445, 1.5);
    }
    return group;
  };
  group.setData('facing', direction);
  return group;
}

export function drawItem(scene, kind) {
  const group = scene.add.container(0, 0);
  const g = scene.add.graphics(); group.add(g);
  ellipse(g, 0, 8, 29, 11, C.ink, .15);
  if (kind === 'tomato') tomato(g, 0, 0, 1);
  else if (kind === 'onion') onion(g, 0, 0, 1);
  else if (kind === 'chopped-tomato') chopped(g, 'tomato');
  else if (kind === 'chopped-onion') chopped(g, 'onion');
  else if (kind === 'dish-tomato') soupDish(g, 'tomato');
  else if (kind === 'dish-onion') soupDish(g, 'onion');
  else if (kind === 'dirty-plate') dirtyPlate(g);
  else if (kind === 'plate' || kind === 'plates') plate(g, 0, 0, 1);
  else if (kind === 'extinguisher') extinguisher(g);
  return group;
}

// Position the returned container at the pot's liquid surface (station.y - 16).
// Count zero intentionally draws nothing; the static pot underneath is empty.
export function drawPotContents(scene, recipe, count, ready) {
  const group = scene.add.container(0, 0);
  if (!(count > 0)) return group;
  const g = scene.add.graphics(); group.add(g);
  const isTomato = recipe === 'tomato';
  ellipse(g, 0, 0, 21, 11, isTomato ? 0xbf6845 : 0xc6a159);
  ellipse(g, 0, -.8, 19, 8.5, isTomato ? 0xe58c56 : 0xe1c47f);
  const pieces = [[-5, -1], [3, -3], [6, 1], [-1, 2], [-7, 1], [0, -2]];
  pieces.slice(0, Math.min(6, Math.max(1, Math.ceil(count) * 2))).forEach(([x, y]) => {
    rounded(g, x - 1.7, y - 1.2, 3.5, 2.5, 1, isTomato ? 0xffbb7c : 0xffeaca);
  });
  if (ready) {
    ellipse(g, -4, -2, 2, 1.5, 0xfff5c9, .9);
    ellipse(g, 6, 1, 2, 1.5, 0xfff5c9, .9);
    [[-7, -7], [1, -10], [8, -5]].forEach(([x, y]) => {
      line(g, [[x, y], [x + 2, y - 5], [x - 1, y - 10], [x + 1, y - 15]], 0xfffcee, 1.8, .85);
    });
  }
  return group;
}
