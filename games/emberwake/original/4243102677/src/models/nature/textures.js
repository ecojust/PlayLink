// Canvas textures for the nature field. One atlas holds bark, needles, leaves and cut wood, so a
// whole tree (trunk + canopy) is a single material and a single draw; rocks use their own tiling
// stone texture. Everything is painted in near-neutral tones: hue comes from vertex and instance
// colors, the textures only add hand-painted strokes and grain.
import { canvasTexture, fbm } from '../kit.js';
import { createRng } from '../../core/rng.js';

const SIZE = 1024;
const Q = SIZE / 2; // quadrant size
const WRAP = 480; // horizontal period of the bark and needle quadrants: cylinders wrap u around
const GUTTER = (Q - WRAP) / 2; // wrapped copies of the pattern either side, so filtering never bleeds

const px = (x) => x / SIZE;

// UV rectangles [u0, v0, u1, v1] that geometry maps its [0,1] uvs into (v up, as three.js samples).
export const ATLAS = {
  bark: [px(GUTTER), 0.5 + px(8), px(GUTTER + WRAP), 1 - px(8)],
  needles: [px(Q + GUTTER), 0.5 + px(8), px(Q + GUTTER + WRAP), 1 - px(8)],
  leaves: [px(16), px(16), px(Q - 16), px(Q - 16)],
  wood: [px(Q + 16), px(16), px(SIZE - 16), px(Q - 16)],
};

export function natureAtlas() {
  return canvasTexture('nature:atlas', SIZE, (ctx) => {
    ctx.fillStyle = '#d8d2c4';
    ctx.fillRect(0, 0, SIZE, SIZE);
    drawWrapped(ctx, paintBark(), 0, 0);
    drawWrapped(ctx, paintNeedles(), Q, 0);
    ctx.drawImage(paintLeaves(), 0, Q);
    ctx.drawImage(paintWood(), Q, Q);
  });
}

export function stoneTexture() {
  return canvasTexture('nature:stone', 512, (ctx, size) => {
    const rng = createRng(71);
    mottle(ctx, size, size, { cells: 8, seed: 5, low: [150, 150, 152], high: [236, 234, 228] });
    // Pits and lichen specks.
    for (let i = 0; i < 420; i++) {
      const x = rng.range(0, size), y = rng.range(0, size), r = rng.range(0.8, 2.6), ry = r * rng.range(0.6, 1);
      const light = rng.chance(0.3);
      ctx.fillStyle = light ? 'rgba(255, 252, 235, 0.35)' : 'rgba(40, 40, 46, 0.35)';
      wrapBoth(size, x, y, (ox, oy) => {
        ctx.beginPath();
        ctx.ellipse(ox, oy, r, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    // Jagged cracks with a light lip on one side, so they read as carved.
    for (let i = 0; i < 26; i++) {
      const points = [[rng.range(0, size), rng.range(0, size)]];
      let angle = rng.range(0, Math.PI * 2);
      const steps = rng.int(4, 9);
      for (let s = 0; s < steps; s++) {
        angle += rng.range(-0.9, 0.9);
        const [lx, ly] = points[points.length - 1];
        const len = rng.range(8, 26);
        points.push([lx + Math.cos(angle) * len, ly + Math.sin(angle) * len]);
      }
      const width = rng.range(1.2, 3.2);
      wrapBoth(size, 0, 0, (ox, oy) => {
        brush(ctx, shift(points, ox + 1.4, oy + 1.4), width * 0.8, 'rgba(255, 250, 240, 0.28)');
        brush(ctx, shift(points, ox, oy), width, 'rgba(28, 27, 32, 0.8)');
      });
    }
  });
}

// Long vertical fissures with light ridges; stretched along trunks they become deep bark.
function paintBark() {
  const rng = createRng(13);
  return tile(WRAP, Q, (ctx, w, h) => {
    mottle(ctx, w, h, { cells: 6, seed: 3, low: [150, 138, 124], high: [236, 226, 210] });
    for (let i = 0; i < 90; i++) {
      const x = rng.range(0, w), y = rng.range(-80, h), len = rng.range(50, 240);
      const points = wavyLine(rng, x, y, 0, len, 5);
      const width = rng.range(2.5, 7);
      wrapX(w, (ox) => {
        brush(ctx, shift(points, ox + width * 0.9, 0), width * 0.7, 'rgba(255, 246, 228, 0.3)');
        brush(ctx, shift(points, ox, 0), width, 'rgba(34, 24, 18, 0.62)');
      });
    }
    // Short cross cracks and knots.
    for (let i = 0; i < 26; i++) {
      const x = rng.range(0, w), y = rng.range(0, h);
      const points = wavyLine(rng, x, y, rng.range(10, 22), rng.range(-4, 4), 3);
      const width = rng.range(1.5, 3);
      wrapX(w, (ox) => brush(ctx, shift(points, ox, 0), width, 'rgba(30, 20, 14, 0.5)'));
    }
    for (let i = 0; i < 7; i++) {
      const x = rng.range(0, w), y = rng.range(20, h - 20), rx = rng.range(5, 10), ry = rng.range(8, 16);
      wrapX(w, (ox) => {
        ctx.strokeStyle = 'rgba(30, 20, 14, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(x + ox, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(40, 28, 20, 0.4)';
        ctx.fill();
      });
    }
  });
}

// Needle clumps radiating toward the rim (canvas top = tier rim, bottom = tier centre).
function paintNeedles() {
  const rng = createRng(29);
  return tile(WRAP, Q, (ctx, w, h) => {
    mottle(ctx, w, h, { cells: 6, seed: 9, low: [150, 160, 150], high: [225, 236, 222] });
    for (let i = 0; i < 520; i++) {
      const cx = rng.range(0, w), cy = rng.range(0, h + 30);
      const count = rng.int(3, 6);
      const lean = rng.range(-0.35, 0.35);
      const dark = rng.chance(0.55);
      const color = dark ? 'rgba(12, 26, 18, 0.42)' : 'rgba(236, 255, 226, 0.34)';
      for (let n = 0; n < count; n++) {
        const a = lean + rng.range(-0.28, 0.28);
        const len = rng.range(18, 44);
        const x0 = cx + rng.range(-5, 5), y0 = cy + rng.range(-4, 4);
        const points = [[x0, y0], [x0 + Math.sin(a) * len * 0.5, y0 - len * 0.5], [x0 + Math.sin(a) * len, y0 - len]];
        const width = rng.range(1.6, 3.6);
        wrapX(w, (ox) => brush(ctx, shift(points, ox, 0), width, color));
      }
    }
  });
}

// Overlapping leaf dabs, each with a dark underside offset, for scalloped painted clumps.
function paintLeaves() {
  const rng = createRng(47);
  return tile(Q, Q, (ctx, w, h) => {
    mottle(ctx, w, h, { cells: 5, seed: 17, low: [140, 150, 128], high: [226, 234, 210] });
    for (let i = 0; i < 2300; i++) {
      const x = rng.range(-10, w + 10), y = rng.range(-10, h + 10);
      const len = rng.range(9, 17), wid = rng.range(5, 9), rot = rng.range(0, Math.PI);
      ctx.fillStyle = 'rgba(14, 24, 10, 0.34)';
      ctx.beginPath();
      ctx.ellipse(x + 2, y + 3, len, wid, rot, 0, Math.PI * 2);
      ctx.fill();
      const v = Math.round(rng.range(170, 255));
      ctx.fillStyle = `rgba(${v}, ${v}, ${Math.round(v * 0.9)}, 0.5)`;
      ctx.beginPath();
      ctx.ellipse(x, y, len, wid, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 30, 12, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(rot) * len * 0.8, y - Math.sin(rot) * len * 0.8);
      ctx.lineTo(x + Math.cos(rot) * len * 0.8, y + Math.sin(rot) * len * 0.8);
      ctx.stroke();
    }
  });
}

// A sawn trunk end: pale wood with wobbly growth rings, radial checks and a dark bark rim.
function paintWood() {
  const rng = createRng(83);
  return tile(Q, Q, (ctx, w, h) => {
    mottle(ctx, w, h, { cells: 4, seed: 23, low: [200, 180, 150], high: [250, 236, 206] });
    const cx = w / 2, cy = h / 2, rim = w / 2 - 16;
    for (let r = 10; r < rim - 14; r += rng.range(9, 16)) {
      ctx.strokeStyle = `rgba(118, 76, 44, ${rng.range(0.3, 0.55)})`;
      ctx.lineWidth = rng.range(1.5, 3.5);
      ctx.beginPath();
      for (let s = 0; s <= 48; s++) {
        const a = (s / 48) * Math.PI * 2;
        const rr = r * (1 + 0.035 * Math.sin(a * 3 + r * 0.1) + 0.02 * Math.sin(a * 7 + r));
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const a = rng.range(0, Math.PI * 2);
      const points = [[cx + Math.cos(a) * 6, cy + Math.sin(a) * 6]];
      for (let s = 1; s <= 4; s++) {
        const r = (s / 4) * rim * rng.range(0.55, 0.9);
        const aa = a + rng.range(-0.08, 0.08);
        points.push([cx + Math.cos(aa) * r, cy + Math.sin(aa) * r]);
      }
      brush(ctx, points, rng.range(2, 4), 'rgba(70, 44, 26, 0.6)');
    }
    ctx.fillStyle = 'rgba(90, 58, 34, 0.7)';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgb(62, 44, 30)';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(cx, cy, rim + 6, 0, Math.PI * 2);
    ctx.stroke();
  });
}

function tile(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  return canvas;
}

// Draws a horizontally tiling image into a quadrant with wrapped gutters on both sides.
function drawWrapped(ctx, image, x, y) {
  ctx.drawImage(image, x + GUTTER, y);
  ctx.drawImage(image, WRAP - GUTTER, 0, GUTTER, Q, x, y, GUTTER, Q);
  ctx.drawImage(image, 0, 0, GUTTER, Q, x + GUTTER + WRAP, y, GUTTER, Q);
}

// Soft periodic blotches painted at quarter resolution and scaled up.
function mottle(ctx, w, h, { cells, seed, low, high }) {
  const sw = Math.ceil(w / 4), sh = Math.ceil(h / 4);
  const small = tile(sw, sh, (sctx) => {
    const img = sctx.createImageData(sw, sh);
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const n = fbm((x / sw) * cells, (y / sh) * cells, { octaves: 4, seed, period: cells });
        const t = Math.min(1, Math.max(0, (n - 0.25) * 2));
        const i = (y * sw + x) * 4;
        for (let c = 0; c < 3; c++) img.data[i + c] = low[c] + (high[c] - low[c]) * t;
        img.data[i + 3] = 255;
      }
    }
    sctx.putImageData(img, 0, 0);
  });
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, 0, 0, w, h);
}

// A tapered painterly stroke along a polyline, filled as a polygon.
function brush(ctx, points, width, color) {
  const left = [], right = [];
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    const [ax, ay] = points[Math.max(i - 1, 0)];
    const [bx, by] = points[Math.min(i + 1, points.length - 1)];
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const taper = Math.sin((Math.PI * (i + 0.5)) / points.length) ** 0.6;
    const hw = (width / 2) * taper;
    left.push([x - (dy / len) * hw, y + (dx / len) * hw]);
    right.push([x + (dy / len) * hw, y - (dx / len) * hw]);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...left[0]);
  for (const p of left.slice(1)) ctx.lineTo(...p);
  for (const p of right.reverse()) ctx.lineTo(...p);
  ctx.closePath();
  ctx.fill();
}

function wavyLine(rng, x, y, dx, dy, steps) {
  const points = [];
  const wobble = Math.hypot(dx, dy) * 0.04 + 1.5;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    points.push([x + dx * t + rng.range(-wobble, wobble), y + dy * t + rng.range(-wobble, wobble)]);
  }
  return points;
}

const shift = (points, ox, oy) => points.map(([x, y]) => [x + ox, y + oy]);

function wrapX(w, draw) {
  for (const ox of [-w, 0, w]) draw(ox);
}

function wrapBoth(size, x, y, draw) {
  for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) draw(x + ox, y + oy);
}
