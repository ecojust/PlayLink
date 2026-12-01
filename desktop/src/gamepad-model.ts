type Reading = {label:string; value:number};
export type TestedGamepad = {
  key:string;
  name:string;
  buttons:(Reading & {pressed:boolean})[];
  axes:Reading[];
};

// Positions on the 400 × 220 controller face, in Gamepad API standard button order.
const controls = [
  ['A', 'face', 313, 106], ['B', 'face', 338, 81], ['X', 'face', 288, 81], ['Y', 'face', 313, 56],
  ['LB', 'shoulder', 89, 28], ['RB', 'shoulder', 311, 28],
  ['LT', 'trigger', 90, 8], ['RT', 'trigger', 310, 8],
  ['Back', 'menu', 169, 82], ['Start', 'menu', 231, 82],
  ['L3', 'stick', 146, 125], ['R3', 'stick', 254, 125],
  ['↑', 'direction', 86, 56], ['↓', 'direction', 86, 96],
  ['←', 'direction', 66, 76], ['→', 'direction', 106, 76],
  ['Home', 'home', 200, 64],
] as const;

export const standardButtons:string[] = controls.map(([name]) => name);

const aliases:Record<string, string> = {UP:'↑', DOWN:'↓', LEFT:'←', RIGHT:'→', START:'Start', SELECT:'Back'};

function shell() {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 440;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.scale(2, 2);

  const outline = new Path2D(
    'M 94,26 C 125,25 146,38 166,38 L 234,38 C 254,38 275,25 306,26 ' +
    'C 338,26 352,41 361,71 C 372,107 385,164 378,186 ' +
    'C 374,202 359,206 345,196 C 325,182 315,155 298,151 ' +
    'C 284,147 277,160 251,161 L 149,161 C 123,160 116,147 102,151 ' +
    'C 85,155 75,182 55,196 C 41,206 26,202 22,186 C 15,164 28,107 39,71 C 48,41 62,26 94,26 Z'
  );
  const rim = ctx.createLinearGradient(0, 65, 0, 212);
  rim.addColorStop(0, '#394951');
  rim.addColorStop(1, '#17232a');
  ctx.fillStyle = rim;
  for (let depth = 10; depth >= 0; depth--) {
    ctx.save();
    ctx.translate(0, depth);
    ctx.fill(outline);
    ctx.restore();
  }
  const face = ctx.createLinearGradient(90, 24, 250, 207);
  face.addColorStop(0, '#697b85');
  face.addColorStop(0.29, '#53636d');
  face.addColorStop(0.75, '#394950');
  face.addColorStop(1, '#2d3b43');
  ctx.fillStyle = face;
  ctx.fill(outline);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#8b9aa3';
  ctx.stroke(outline);

  // The stick wells stay fixed to the shell while the caps follow each axis.
  for (const x of [146, 254]) {
    const well = ctx.createRadialGradient(x, 125, 12, x, 125, 25);
    well.addColorStop(0, '#121c22');
    well.addColorStop(0.8, '#24323a');
    well.addColorStop(0.94, '#233038');
    well.addColorStop(1, '#73828a');
    ctx.fillStyle = well;
    ctx.beginPath();
    ctx.arc(x, 125, 25, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

export function createGamepadModel(name:string) {
  const scene = document.createElement('div');
  scene.className = 'gamepad-scene';
  scene.setAttribute('role', 'img');
  scene.setAttribute('aria-label', name);
  const body = document.createElement('div');
  body.className = 'gamepad-model';
  body.append(shell());
  scene.append(body);

  const caps = new Map<string, HTMLElement>();
  for (const [name, kind, x, y] of controls) {
    const cap = document.createElement('span');
    cap.className = 'gamepad-cap ' + kind;
    cap.dataset.control = name;
    cap.style.left = (x / 4) + '%';
    cap.style.top = (y / 2.2) + '%';
    cap.textContent = name === 'Home' ? '⌂' : name;
    caps.set(name, cap);
    body.append(cap);
  }

  return {
    scene,
    update(pads:TestedGamepad[]) {
      const pressed = new Set<string>();
      const rawLabels = new Map<string, string>();
      const axes = new Map<string, number>();
      for (const pad of pads) {
        for (const {label, pressed:isDown} of pad.buttons) {
          const raw = /^B(\d+)$/.exec(label);
          const slot = raw ? standardButtons[Number(raw[1])] : aliases[label] || label;
          if (raw && slot) rawLabels.set(slot, label);
          if (isDown && slot) pressed.add(slot);
        }
        for (const {label, value} of pad.axes) {
          if (Math.abs(value) > Math.abs(axes.get(label) ?? 0)) axes.set(label, value);
        }
      }

      for (const [slot, cap] of caps) {
        const active = String(pressed.has(slot));
        if (cap.dataset.pressed !== active) cap.dataset.pressed = active;
        const label = rawLabels.get(slot) ?? (slot === 'Home' ? '⌂' : slot);
        if (cap.textContent !== label) cap.textContent = label;
      }
      for (const axis of ['LX', 'LY', 'RX', 'RY']) {
        const stick = caps.get(axis[0] === 'L' ? 'L3' : 'R3')!;
        const property = axis[1] === 'X' ? '--stick-x' : '--stick-y';
        const offset = Math.round((axes.get(axis) ?? 0) * 20) + '%';
        if (stick.style.getPropertyValue(property) !== offset) stick.style.setProperty(property, offset);
      }
      const reading = [name, ...Array.from(pressed, slot => rawLabels.get(slot) ?? slot),
        ...Array.from(axes, ([label, value]) => label + ' ' + value.toFixed(2))].join(' · ');
      if (scene.getAttribute('aria-label') !== reading) scene.setAttribute('aria-label', reading);
    }
  };
}
