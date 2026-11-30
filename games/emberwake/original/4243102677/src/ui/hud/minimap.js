// Round minimap (bottom right): the whole battlefield on a parchment disc, north-up and centred
// on the heart fire. It redraws at 15 Hz on a canvas sized to the device pixel ratio; the paper,
// the run's land inked onto it, range rings and compass ticks are painted once per resize or new
// run onto an offscreen canvas.
import { BUILDINGS, ALTAR_FOCI } from '../../config/content.js';
import { WORLD } from '../../config/balance.js';
import { BIOMES, SHALLOW, DEEP, CLIFF, LAVA } from '../../logic/terrain.js';
import { el, textEl } from '../dom.js';
import { textCard } from '../card.js';
import { MAP_RANGE, mapPoint } from '../format.js';
import { MERCHANT_TAG } from '../../game/labels.js';
import { t } from '../../i18n/index.js';

const INTERVAL = 1 / 15;
const MARGIN = 4; // CSS px between pinned markers and the rim
const EDGE_ALPHA = 0.6; // pinned markers lie beyond the map's range and draw faded
const RINGS = [25, 50, 75]; // meters
const TAU = Math.PI * 2;
const FILL = { defense: '#6b4a2b', towers: '#3c3f4a', structures: '#8a6a2a' };
const PHASE_TINT = { day: null, dusk: 'rgba(120,60,40,0.12)', night: 'rgba(20,24,52,0.3)', dawn: 'rgba(200,140,90,0.1)' };
const BLOOD_TINT = 'rgba(120,10,16,0.3)';
// Ink of each land (MEADOW … EMBER) and of the cells that are not plain ground, as r, g, b.
const BIOME_INK = [[196, 190, 140], [112, 140, 84], [150, 140, 124], [124, 142, 100], [236, 240, 240], [104, 76, 64]];
const CLASS_INK = { [SHALLOW]: [120, 170, 186], [DEEP]: [64, 116, 150], [CLIFF]: [70, 60, 52], [LAVA]: [226, 88, 28] };
const LAND_ALPHA = 0.7; // the land multiplies over the paper at this strength
const CELLS = WORLD.size / WORLD.tile;

// RGBA pixels of the land, one per grid cell, row by row from the north (−Z) edge: each cell's ink is
// its biome weights' mix, darker where it lies lower; water, cliffs and lava take their own ink.
export function landPixels(terrain) {
  const pixels = new Uint8ClampedArray(CELLS * CELLS * 4);
  const weights = new Float64Array(BIOMES.length);
  for (let i = 0; i < CELLS; i++) {
    for (let j = 0; j < CELLS; j++) {
      const x = (i + 0.5) * WORLD.tile - WORLD.size / 2, z = (j + 0.5) * WORLD.tile - WORLD.size / 2;
      const k = (j * CELLS + i) * 4;
      pixels[k + 3] = 255;
      const ink = CLASS_INK[terrain.cls[i * CELLS + j]];
      if (ink) {
        pixels.set(ink, k);
        continue;
      }
      terrain.biomeAt(x, z, weights);
      const shade = Math.min(1.15, Math.max(0.75, 1 + terrain.heightAt(x, z) * 0.05));
      for (let c = 0; c < 3; c++) pixels[k + c] = shade * weights.reduce((sum, w, b) => sum + w * BIOME_INK[b][c], 0);
    }
  }
  return pixels;
}

// land: a canvas of landPixels, or null before the first run.
function paintPaper(ctx, size, land) {
  const half = size / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, half, 0, TAU);
  ctx.clip();
  const paper = ctx.createRadialGradient(half * 0.8, half * 0.7, half * 0.1, half, half, half);
  paper.addColorStop(0, '#e6d5aa');
  paper.addColorStop(0.7, '#d4bd8a');
  paper.addColorStop(1, '#a98c5a');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, size, size);
  if (land) {
    const span = (WORLD.size / 2 / MAP_RANGE) * half;
    ctx.globalAlpha = LAND_ALPHA;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(land, half - span, half - span, span * 2, span * 2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // Fibres and foxing: a fixed pseudo-random speckle so every resize paints the same paper.
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let k = 0; k < size * 3; k++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(90,60,30,0.10)' : 'rgba(255,245,215,0.12)';
    ctx.fillRect(rand() * size, rand() * size, 0.6 + rand() * 1.4, 0.6 + rand() * 0.8);
  }

  ctx.strokeStyle = 'rgba(40,26,14,0.28)';
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 3]);
  for (const r of RINGS) {
    ctx.beginPath();
    ctx.arc(half, half, (r / MAP_RANGE) * half, 0, TAU);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(40,26,14,0.18)';
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, size);
  ctx.moveTo(0, half);
  ctx.lineTo(size, half);
  ctx.stroke();

  const rim = ctx.createRadialGradient(half, half, half * 0.72, half, half, half);
  rim.addColorStop(0, 'rgba(60,36,16,0)');
  rim.addColorStop(1, 'rgba(60,36,16,0.55)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();
}

export function createMinimap(parent, tip) {
  const root = el('div', 'ew-minimap', parent);
  const canvas = el('canvas', 'ew-minimap__canvas', root);
  textEl('span', 'ew-minimap__north', t('北'), root);
  tip.set(root, () => textCard(t('地图'), [t('以薪火为中心，上方为北。')], [t('红点 怪物 · 紫环 裂隙'), t('蓝点 英雄 · 金菱 宝箱'), t('金币 行商 · 紫币 黑市行商'), t('蓝 水 · 褐 峭壁 · 橙 熔岩')]));

  const ctx = canvas.getContext('2d');
  const paper = document.createElement('canvas');
  const paperCtx = paper.getContext('2d');
  const land = document.createElement('canvas');
  land.width = land.height = CELLS;
  const landCtx = land.getContext('2d');
  let terrain = null; // the run whose land is on the paper
  const p = { x: 0, y: 0, edge: false };
  let size = 0; // CSS px
  let scale = 1; // map px per meter
  let dpr = 1;
  let acc = INTERVAL;
  let time = 0;

  new ResizeObserver(([entry]) => {
    size = entry.contentBoxSize[0].inlineSize;
    dpr = devicePixelRatio;
    scale = size / 2 / MAP_RANGE;
    for (const c of [canvas, paper]) {
      c.width = Math.round(size * dpr);
      c.height = Math.round(size * dpr);
    }
    paperCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintPaper(paperCtx, size, terrain && land);
    acc = INTERVAL;
  }).observe(canvas);

  // Projects a world point into `p` and fades the marker when it is pinned to the rim.
  function at(x, z) {
    mapPoint(x, z, size, MARGIN, p);
    ctx.globalAlpha = p.edge ? EDGE_ALPHA : 1;
  }

  function dot(x, z, r, fill, stroke) {
    at(x, z);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawFire(radius) {
    const half = size / 2;
    const r = Math.max(4, radius * scale);
    const glow = ctx.createRadialGradient(half, half, 0, half, half, r);
    glow.addColorStop(0, 'rgba(255,214,120,0.95)');
    glow.addColorStop(0.45, 'rgba(255,160,60,0.55)');
    glow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(half, half, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff1c2';
    ctx.beginPath();
    ctx.arc(half, half, 1.8, 0, TAU);
    ctx.fill();
  }

  function drawBuildings(buildings) {
    ctx.strokeStyle = 'rgba(26,20,16,0.7)';
    ctx.lineWidth = 0.75;
    for (const b of buildings) {
      const def = BUILDINGS[b.kind];
      const s = Math.max(2.4, def.footprint * WORLD.tile * scale);
      at(b.x, b.z);
      ctx.fillStyle = FILL[def.category];
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      if (s > 3) ctx.strokeRect(p.x - s / 2, p.y - s / 2, s, s);
    }
  }

  function drawPortals(portals) {
    const r = 3.4 + Math.sin(time * 4) * 0.9;
    ctx.lineWidth = 1.6;
    for (const portal of portals) {
      at(portal.x, portal.z);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 1.5, 0, TAU);
      ctx.fillStyle = 'rgba(150,70,235,0.3)';
      ctx.fill();
      ctx.strokeStyle = '#9b4dff';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.3, 0, TAU);
      ctx.fillStyle = '#2a0b45';
      ctx.fill();
    }
  }

  function drawChests(chests) {
    ctx.strokeStyle = '#3a2408';
    ctx.lineWidth = 0.9;
    ctx.fillStyle = '#e0ad2c';
    for (const c of chests) {
      at(c.x, c.z);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 3);
      ctx.lineTo(p.x + 2.4, p.y);
      ctx.lineTo(p.x, p.y + 3);
      ctx.lineTo(p.x - 2.4, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // ---- Rift trial: an altar is an obelisk mark in its focus's colour, faded once cleared for the day.
  function drawAltars(altars) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#1c1024';
    for (const a of altars) {
      at(a.x, a.z);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 3.6);
      ctx.lineTo(p.x + 1.8, p.y + 2.6);
      ctx.lineTo(p.x - 1.8, p.y + 2.6);
      ctx.closePath();
      ctx.fillStyle = ALTAR_FOCI[a.focus].color;
      ctx.globalAlpha = a.done ? 0.3 : 1;
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // ---- Merchant & gear: the trader is a dark-rimmed coin in his name tag's colour, found from afar.
  function drawMerchant(merchant) {
    dot(merchant.x, merchant.z, 5, '#3a2408');
    dot(merchant.x, merchant.z, 3.4, `#${MERCHANT_TAG[merchant.type].toString(16)}`);
  }

  function drawMonsters(monsters) {
    const beat = 0.5 + 0.5 * Math.sin(time * 6);
    for (const m of monsters) {
      if (m.boss) {
        dot(m.x, m.z, 5, '#8e0f16', '#ffcf9a');
        ctx.globalAlpha *= 1 - beat * 0.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 7 + beat * 3, 0, TAU);
        ctx.strokeStyle = '#ff4a3a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (m.elite) {
        dot(m.x, m.z, 2.8, '#e1402c', '#ffc27a');
      } else {
        dot(m.x, m.z, 1.8, '#c4161e');
      }
    }
  }

  function drawPlayer(x, z, yaw) {
    at(x, z);
    ctx.globalAlpha = 1; // the player's own arrow never fades
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.PI - yaw); // yaw 0 faces +Z, which points down the map
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.2, 4.6);
    ctx.lineTo(0, 2.4);
    ctx.lineTo(-4.2, 4.6);
    ctx.closePath();
    ctx.fillStyle = '#fff6dc';
    ctx.fill();
    ctx.strokeStyle = '#1a1410';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
  }

  function draw(state) {
    const map = state.minimap;
    const half = size / 2;
    if (map.terrain !== terrain) {
      terrain = map.terrain;
      landCtx.putImageData(new ImageData(landPixels(terrain), CELLS, CELLS), 0, 0);
      paintPaper(paperCtx, size, land);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(paper, 0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half, 0, TAU);
    ctx.clip();
    const tint = state.clock.bloodMoon && state.phase === 'night' ? BLOOD_TINT : PHASE_TINT[state.phase];
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, size, size);
    }
    drawFire(map.fireRadius);
    drawBuildings(map.buildings);
    drawChests(map.chests);
    drawAltars(map.altars); // Rift trial
    drawPortals(map.portals);
    if (map.merchant) drawMerchant(map.merchant);
    for (const h of map.heroes) dot(h.x, h.z, 2.7, '#4f8fe6', '#e8f1ff');
    drawMonsters(map.monsters);
    drawPlayer(map.playerX, map.playerZ, map.yaw);
    ctx.restore();
  }

  return {
    update(state, dt) {
      time += dt;
      acc += dt;
      if (acc < INTERVAL || size === 0) return;
      acc %= INTERVAL;
      draw(state);
    },
  };
}
