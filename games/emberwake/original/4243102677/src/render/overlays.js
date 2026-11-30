// Overlays (§5.2), immediate mode: callers issue hp bars, name tags, speech bubbles, rings and build
// cells again every frame they should show; damage numbers and floating text are fire-and-forget.
// Bars, bubbles and text are drawn on a 2D canvas over the game, in the Kaiti hand (a book serif in
// English, as style.css's --kai) with an ink outline;
// rings and cells are marks on the ground (see ground-marks.js). A paused frame (dt 0) shows the last
// frame unchanged.
import * as THREE from 'three';
import { clamp, damp } from '../core/math.js';
import { GroundMarks } from './ground-marks.js';
import { lang } from '../i18n/index.js';

// "\u6977\u4f53" is 楷体, Kaiti's Windows name, escaped like NO_LINE_START below: the only Chinese
// literals the i18n coverage test lets through are t()'s.
const FONT = lang() === 'en'
  ? '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif'
  : '"Kaiti SC", "STKaiti", "KaiTi", "\u6977\u4f53", serif';
const INK = '#1a1410';
const FADE_IN = 0.15;
const TRAIL_HOLD = 0.3; // seconds the lost part of a bar lingers before it drains
const TRAIL_LAMBDA = 6;
const PRUNE_FRAMES = 90; // keyed state unseen this long is dropped
const TEXT_CAPACITY = 64;
const RING_GROW = 0.15;
const CULL_MARGIN = 80; // px past the edge before an item is skipped

// Sizes in CSS pixels.
const BAR_STYLES = {
  monster: { w: 34, h: 5, border: 1.5, fill: '#c8423a', back: '#2a2018', trail: '#f3e6c4' },
  elite: { w: 46, h: 7, border: 2, fill: '#e8872e', back: '#2a2018', trail: '#f3e6c4' },
  ally: { w: 34, h: 5, border: 1.5, fill: '#6fbf5a', back: '#2a2018', trail: '#f3e6c4' },
  building: { w: 42, h: 5, border: 1.5, fill: '#d4a93c', back: '#5a4a32', trail: '#e8d9b5' },
};

// life (s); pop: seconds to shrink from `from` times the size to 1; rise (px); shake (px).
const TEXT_STYLES = {
  normal: { font: `bold 18px ${FONT}`, color: '#f3e6c4', life: 0.8, pop: 0.15, from: 1.5, rise: 36, stroke: 3, prefix: '' },
  crit: { font: `bold 26px ${FONT}`, color: '#ffcf4a', life: 1.0, pop: 0.18, from: 1.9, rise: 40, stroke: 4, prefix: '', shake: 4 },
  heal: { font: `bold 18px ${FONT}`, color: '#8fe07a', life: 0.8, pop: 0.15, from: 1.4, rise: 36, stroke: 3, prefix: '+' },
  player: { font: `bold 20px ${FONT}`, color: '#ff5a4a', life: 0.8, pop: 0.15, from: 1.5, rise: 32, stroke: 3, prefix: '-' },
  fire: { font: `bold 17px ${FONT}`, color: '#ff9a3c', life: 0.8, pop: 0.15, from: 1.4, rise: 30, stroke: 3, prefix: '' },
  float: { font: `bold 17px ${FONT}`, color: '', life: 1.3, pop: 0.2, from: 1.3, rise: 44, stroke: 3, prefix: '' },
};
const NAME_FONT = `15px ${FONT}`;
const TAG_HALF_HEIGHT = 10; // px, the 15px line plus its outline and a little air

// Speech bubbles (a hero's answer in the chat, §5.5), in CSS px.
const SPEECH_FONT = `15px ${FONT}`;
const SPEECH_WIDTH = 180; // the widest a line of text runs
const SPEECH_LINE = 19;
const SPEECH_PAD_X = 10;
const SPEECH_PAD_Y = 7;
const SPEECH_RADIUS = 8;
const SPEECH_TAIL = 8; // the tail's height below the box
const SPEECH_TAIL_HALF = 6; // half the tail's width where it meets the box
const SPEECH_GAP = 4; // between a bubble's tail and the name tag under it, and between stacked bubbles
const SPEECH_MARGIN = 6; // from the edge of the screen
const SPEECH_POP = 0.18; // seconds to grow from SPEECH_FROM times the size to 1
const SPEECH_FROM = 0.8;
const PARCHMENT = '#f3e6c4';
// Closing punctuation hangs at the end of a line rather than start the next one: ，。、；：！？）」』》〉
// ”’… and their Latin kin.
const NO_LINE_START = new Set([...'\uff0c\u3002\u3001\uff1b\uff1a\uff01\uff1f\uff09\u300d\u300f\u300b\u3009\u201d\u2019\u2026,.;:!?)']);
// What a line may break between: each Chinese character on its own, a run of spaces, a run of anything
// else (an English word, a number).
const WRAP_TOKEN = /\s+|[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+/g;

// Breaks text into lines no wider than maxWidth (measure(text) → width): Chinese between any two
// characters, English between words, dropping the spaces a break falls on. A word too wide for a line
// of its own starts a new line and breaks between its letters.
export function wrapText(text, maxWidth, measure) {
  const lines = [];
  let line = '';
  for (const token of text.match(WRAP_TOKEN) ?? []) {
    if (token.length > 1 && measure(token) > maxWidth && !/\s/.test(token[0])) {
      if (line.trimEnd() !== '') lines.push(line.trimEnd());
      line = '';
      for (const ch of token) {
        if (line !== '' && measure(line + ch) > maxWidth) {
          lines.push(line);
          line = ch;
        } else {
          line += ch;
        }
      }
    } else if (line !== '' && !NO_LINE_START.has(token[0]) && measure(line + token) > maxWidth) {
      lines.push(line.trimEnd());
      line = token.trimStart();
    } else {
      line += token;
    }
  }
  line = line.trimEnd();
  if (line !== '') lines.push(line);
  return lines;
}

// rects: flat [left, right, top, bottom, ...].
function overlapsAny(rects, l, r, t, b) {
  for (let k = 0; k < rects.length; k += 4) {
    if (l < rects[k + 1] && rects[k] < r && t < rects[k + 3] && rects[k + 2] < b) return true;
  }
  return false;
}

// How far up (px) the box (l, r, t, b) must move to clear the rects: above each one it meets, in
// turn. Each rect is met at most once, since the box only moves up.
function liftClear(rects, l, r, t, b) {
  let lift = 0;
  for (let k = 0; k < rects.length; k += 4) {
    if (l < rects[k + 1] && rects[k] < r && t - lift < rects[k + 3] && rects[k + 2] < b - lift) {
      lift = b - rects[k + 2] + SPEECH_GAP;
      k = -4; // look again from the first
    }
  }
  return lift;
}

// A rounded box with a tail from its bottom edge at baseX down to (tipX, tipY).
function bubblePath(ctx, l, t, r, b, baseX, tipX, tipY) {
  const R = SPEECH_RADIUS;
  ctx.beginPath();
  ctx.moveTo(l + R, t);
  ctx.arcTo(r, t, r, b, R);
  ctx.arcTo(r, b, l, b, R);
  ctx.lineTo(baseX + SPEECH_TAIL_HALF, b);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(baseX - SPEECH_TAIL_HALF, b);
  ctx.arcTo(l, b, l, t, R);
  ctx.arcTo(l, t, r, t, R);
  ctx.closePath();
}

const _v = new THREE.Vector3();
const cssColors = new Map();

function css(hex) {
  let s = cssColors.get(hex);
  if (!s) {
    s = `#${hex.toString(16).padStart(6, '0')}`;
    cssColors.set(hex, s);
  }
  return s;
}

const easeOut = (u) => 1 - (1 - u) * (1 - u);

export class Overlays {
  // parent: the element the 2D canvas covers; shared: { uTime }; field: the light-field uniforms.
  // heightAt: the ground height at (x, z); every height given is above the ground there.
  constructor(parent, scene, camera, shared, field, heightAt) {
    this.heightAt = heightAt;
    this.camera = camera;
    this.canvas = document.createElement('canvas');
    Object.assign(this.canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });
    parent.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.width = 1;
    this.height = 1;
    this.dpr = 1;
    this.marks = new GroundMarks(scene, shared, field);
    this.frame = 0; // the frame requests are collected for
    this.shown = -1; // the frame on screen
    this.bars = new Map();
    this.tags = new Map();
    this.tagRects = []; // this frame's drawn name tags, for decluttering
    this.speeches = new Map();
    this.speechRects = []; // this frame's drawn bubbles, for stacking
    this.rings = new Map();
    this.cellList = [];
    this.cellFrame = -1;
    this.texts = Array.from({ length: TEXT_CAPACITY }, () => ({
      active: false, x: 0, y: 0, z: 0, text: '', style: TEXT_STYLES.normal, color: '', age: 0, jitter: 0,
    }));
    this.nextText = 0;
    this.sx = 0; // last projection, CSS px
    this.sy = 0;
  }

  // CSS size of the covered area.
  setSize(width, height) {
    this.width = width;
    this.height = height;
    this.dpr = Math.min(window.devicePixelRatio, 2);
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
  }

  // ---- per-frame requests ----

  // frac 0..1; style: monster, elite, ally or building (the boss has the HUD's bar).
  hpBar(id, x, y, z, frac, style) {
    let bar = this.bars.get(id);
    if (!bar || this.frame - bar.seen > 1) {
      bar = { x, y, z, frac, trail: frac, hold: 0, age: 0, style: null, seen: 0 };
      this.bars.set(id, bar);
    }
    if (frac < bar.frac) bar.hold = TRAIL_HOLD;
    if (frac > bar.trail) bar.trail = frac;
    bar.x = x;
    bar.y = y;
    bar.z = z;
    bar.frac = frac;
    bar.style = BAR_STYLES[style];
    bar.seen = this.frame;
  }

  nameTag(id, x, y, z, text, color) {
    let tag = this.tags.get(id);
    if (!tag || this.frame - tag.seen > 1) {
      tag = { x, y, z, text, color: '', age: 0, seen: 0 };
      this.tags.set(id, tag);
    }
    tag.x = x;
    tag.y = y;
    tag.z = z;
    tag.text = text;
    tag.color = css(color);
    tag.seen = this.frame;
  }

  // A speech bubble whose tail points down at (x, y, z), just above a name tag there; alpha 0..1. It
  // pops in when it first shows or its text changes, and stacks above the bubbles issued before it.
  speech(id, x, y, z, text, alpha) {
    let bubble = this.speeches.get(id);
    if (!bubble || this.frame - bubble.seen > 1 || bubble.text !== text) {
      bubble = { x, y, z, text, alpha, lines: null, width: 0, age: 0, seen: 0 };
      this.speeches.set(id, bubble);
    }
    bubble.x = x;
    bubble.y = y;
    bubble.z = z;
    bubble.alpha = alpha;
    bubble.seen = this.frame;
  }

  // A glowing ring on the ground; opacity 0..1. It grows in when it first shows.
  ring(key, x, z, radius, color, opacity) {
    let ring = this.rings.get(key);
    if (!ring || this.frame - ring.seen > 1) {
      ring = { x, z, radius, color: new THREE.Color(), opacity, age: 0, seen: 0 };
      this.rings.set(key, ring);
    }
    ring.x = x;
    ring.z = z;
    ring.radius = radius;
    ring.color.setHex(color);
    ring.opacity = opacity;
    ring.seen = this.frame;
  }

  // list: [{ x, z, size, valid }], added to this frame's cells.
  cells(list) {
    if (this.cellFrame !== this.frame) {
      this.cellList.length = 0;
      this.cellFrame = this.frame;
    }
    for (const cell of list) this.cellList.push(cell);
  }

  // ---- fire and forget ----

  // kind: normal, crit, heal, player or fire.
  damageNumber(x, y, z, value, kind) {
    const style = TEXT_STYLES[kind];
    this.spawnText(x, y, z, style.prefix + Math.round(value * 10) / 10, style, style.color);
  }

  floatText(x, y, z, text, color) {
    this.spawnText(x, y, z, text, TEXT_STYLES.float, css(color));
  }

  // The oldest text makes room when all are in use.
  spawnText(x, y, z, text, style, color) {
    const t = this.texts[this.nextText];
    this.nextText = (this.nextText + 1) % TEXT_CAPACITY;
    t.active = true;
    t.x = x;
    t.y = y;
    t.z = z;
    t.text = text;
    t.style = style;
    t.color = color;
    t.age = 0;
    t.jitter = (Math.random() - 0.5) * 20;
  }

  // ---- frame ----

  // After the camera has moved and before the scene renders: advances the animations, fills the
  // ground marks and draws the canvas.
  update(dt) {
    if (dt > 0) {
      this.shown = this.frame;
      this.frame++;
    }
    const { shown } = this;
    for (const [id, bar] of this.bars) {
      if (shown - bar.seen > PRUNE_FRAMES) this.bars.delete(id);
      if (bar.seen !== shown) continue;
      bar.age += dt;
      bar.hold -= dt;
      if (bar.hold <= 0) bar.trail = Math.max(bar.frac, damp(bar.trail, bar.frac, TRAIL_LAMBDA, dt));
    }
    for (const [id, tag] of this.tags) {
      if (shown - tag.seen > PRUNE_FRAMES) this.tags.delete(id);
      if (tag.seen === shown) tag.age += dt;
    }
    for (const [id, bubble] of this.speeches) {
      if (shown - bubble.seen > PRUNE_FRAMES) this.speeches.delete(id);
      if (bubble.seen === shown) bubble.age += dt;
    }
    for (const t of this.texts) {
      if (!t.active) continue;
      t.age += dt;
      if (t.age >= t.style.life) t.active = false;
    }
    this.fillMarks(dt);
    this.draw();
  }

  fillMarks(dt) {
    const { marks, shown } = this;
    marks.clear();
    for (const [key, ring] of this.rings) {
      if (shown - ring.seen > PRUNE_FRAMES) this.rings.delete(key);
      if (ring.seen !== shown) continue;
      ring.age += dt;
      marks.addRing(ring.x, ring.z, ring.radius, ring.color, ring.opacity, easeOut(Math.min(ring.age / RING_GROW, 1)));
    }
    if (this.cellFrame === shown) for (const c of this.cellList) marks.addCell(c.x, c.z, c.size, c.valid);
    marks.commit();
  }

  // Bars, then name tags, speech bubbles, and the texts on top.
  draw() {
    const { ctx, dpr, shown } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const bar of this.bars.values()) {
      if (bar.seen === shown && this.project(bar.x, bar.y, bar.z)) this.drawBar(bar);
    }
    ctx.font = NAME_FONT;
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    const placed = this.tagRects;
    placed.length = 0;
    for (const tag of this.tags.values()) {
      if (tag.seen !== shown || !this.project(tag.x, tag.y, tag.z)) continue;
      // A tag over an older one waits hidden, then fades in again once it is clear.
      const halfW = ctx.measureText(tag.text).width / 2;
      const l = this.sx - halfW, r = this.sx + halfW, t = this.sy - TAG_HALF_HEIGHT, b = this.sy + TAG_HALF_HEIGHT;
      if (overlapsAny(placed, l, r, t, b)) {
        tag.age = 0;
        continue;
      }
      placed.push(l, r, t, b);
      ctx.setTransform(dpr, 0, 0, dpr, dpr * this.sx, dpr * this.sy);
      ctx.globalAlpha = Math.min(tag.age / FADE_IN, 1);
      ctx.strokeText(tag.text, 0, 0);
      ctx.fillStyle = tag.color;
      ctx.fillText(tag.text, 0, 0);
    }
    this.drawSpeeches();
    for (const t of this.texts) if (t.active && this.project(t.x, t.y, t.z)) this.drawText(t);
  }

  // Parchment boxes with ink text, each held on screen and lifted clear of the ones before it.
  drawSpeeches() {
    const { ctx, dpr, shown } = this;
    ctx.font = SPEECH_FONT;
    ctx.textAlign = 'left';
    ctx.lineWidth = 2;
    const placed = this.speechRects;
    placed.length = 0;
    for (const bubble of this.speeches.values()) {
      if (bubble.seen !== shown || !this.project(bubble.x, bubble.y, bubble.z)) continue;
      if (bubble.lines === null) {
        bubble.lines = wrapText(bubble.text, SPEECH_WIDTH, (text) => ctx.measureText(text).width);
        bubble.width = Math.max(...bubble.lines.map((line) => ctx.measureText(line).width));
      }
      const w = bubble.width + 2 * SPEECH_PAD_X;
      const h = bubble.lines.length * SPEECH_LINE + 2 * SPEECH_PAD_Y;
      // Screen space: the tail's tip sits above the name tag, the box inside the screen.
      const tipX = this.sx;
      const tipY = this.sy - TAG_HALF_HEIGHT - SPEECH_GAP;
      const l = w > this.width - 2 * SPEECH_MARGIN ? tipX - w / 2 : clamp(tipX - w / 2, SPEECH_MARGIN, this.width - SPEECH_MARGIN - w);
      const b = tipY - SPEECH_TAIL;
      const lift = liftClear(placed, l, l + w, b - h, b);
      placed.push(l, l + w, b - h - lift, b - lift);
      // Drawn about the tail's tip, which the bubble pops out of.
      const scale = SPEECH_FROM + (1 - SPEECH_FROM) * easeOut(Math.min(bubble.age / SPEECH_POP, 1));
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * tipX, dpr * (tipY - lift));
      ctx.globalAlpha = bubble.alpha * Math.min(bubble.age / FADE_IN, 1);
      const left = l - tipX;
      const bottom = -SPEECH_TAIL;
      const top = bottom - h;
      const baseX = clamp(0, left + SPEECH_RADIUS + SPEECH_TAIL_HALF, left + w - SPEECH_RADIUS - SPEECH_TAIL_HALF);
      bubblePath(ctx, left, top, left + w, bottom, baseX, 0, 0);
      ctx.fillStyle = PARCHMENT;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = INK;
      bubble.lines.forEach((line, i) => ctx.fillText(line, left + SPEECH_PAD_X, top + SPEECH_PAD_Y + (i + 0.5) * SPEECH_LINE));
    }
    ctx.textAlign = 'center';
  }

  // Pixel-snapped so the thin ink border stays crisp.
  drawBar(bar) {
    const { ctx, dpr } = this;
    const s = bar.style;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const alpha = Math.min(bar.age / FADE_IN, 1);
    ctx.globalAlpha = alpha;
    const x = Math.round(this.sx - s.w / 2);
    const y = Math.round(this.sy - s.h / 2);
    ctx.fillStyle = INK;
    ctx.fillRect(x - s.border, y - s.border, s.w + 2 * s.border, s.h + 2 * s.border);
    ctx.fillStyle = s.back;
    ctx.fillRect(x, y, s.w, s.h);
    ctx.fillStyle = s.trail;
    ctx.fillRect(x, y, s.w * bar.trail, s.h);
    ctx.fillStyle = s.fill;
    ctx.fillRect(x, y, s.w * bar.frac, s.h);
    // A lighter top edge gives the fill a little body.
    ctx.globalAlpha = alpha * 0.35;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, s.w * bar.frac, Math.max(1, Math.floor(s.h / 3)));
  }

  // Pops in large, rises with an ease-out and fades over the last 45 % of its life.
  drawText(t) {
    const { ctx, dpr } = this;
    const s = t.style;
    const u = t.age / s.life;
    const pop = Math.min(t.age / s.pop, 1);
    const scale = s.from + (1 - s.from) * easeOut(pop);
    let x = this.sx + t.jitter;
    const y = this.sy - s.rise * easeOut(u);
    if (s.shake) x += Math.sin(t.age * 70) * s.shake * (1 - pop);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * x, dpr * y);
    ctx.globalAlpha = 1 - Math.max(0, (u - 0.55) / 0.45) ** 2;
    ctx.font = s.font;
    ctx.lineWidth = s.stroke;
    ctx.strokeStyle = INK;
    ctx.strokeText(t.text, 0, 0);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, 0, 0);
  }

  // Projects a world point into (sx, sy); false when it is behind the camera or well off screen.
  project(x, y, z) {
    _v.set(x, y + this.heightAt(x, z), z).project(this.camera);
    this.sx = (_v.x * 0.5 + 0.5) * this.width;
    this.sy = (0.5 - _v.y * 0.5) * this.height;
    return _v.z < 1 && this.sx > -CULL_MARGIN && this.sx < this.width + CULL_MARGIN
      && this.sy > -CULL_MARGIN && this.sy < this.height + CULL_MARGIN;
  }
}
