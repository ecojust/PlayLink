/** Host-side USB/Bluetooth input. Unknown devices require a saved mapping. */
export const GAMEPAD_KEYS = ['UP', 'DOWN', 'LEFT', 'RIGHT', 'START', 'A', 'B', 'X', 'Y'] as const;
export type GamepadKey = typeof GAMEPAD_KEYS[number];
const buttonSlots:Record<GamepadKey, number> = {UP:12, DOWN:13, LEFT:14, RIGHT:15, START:9, A:0, B:1, X:2, Y:3};
export type GamepadLike = Pick<Gamepad, 'id' | 'index' | 'mapping' | 'connected' | 'buttons' | 'axes'>;
export type PhysicalGamepad = {id:string; index:number; buttons:number[]; axes:number[]};
export type GamepadBinding = {kind:'button'; index:number} |
  {kind:'axis' | 'hat'; index:number; neutral:number; target:number};
export type GamepadProfile = {
  version:1;
  buttonCount:number;
  axisCount:number;
  bindings:Record<GamepadKey, GamepadBinding>;
};
type ProfileStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const finite = (value:number, fallback = 0):number => Number.isFinite(value) ? value : fallback;
const clamp = (value:number, min:number, max:number):number => Math.min(max, Math.max(min, finite(value)));
const buttonValue = (button:GamepadButton):number => clamp(finite(button.value, button.pressed ? 1 : 0), 0, 1);
const profileKey = (pad:GamepadLike):string => `playlink.gamepad.v1:${JSON.stringify([pad.id, pad.buttons.length, pad.axes.length])}`;
function profileStore():ProfileStore | undefined {
  try { return globalThis.localStorage; } catch { return undefined; }
}

export function captureGamepad(pad:GamepadLike):GamepadLike {
  return {...pad, id:pad.id, index:pad.index, mapping:pad.mapping, connected:pad.connected,
    buttons:Array.from(pad.buttons, button => ({value:button.value, pressed:button.pressed, touched:button.touched})),
    axes:Array.from(pad.axes)};
}

function sameDevice(a:GamepadLike, b:GamepadLike):boolean {
  return a.id === b.id && a.index === b.index && a.buttons.length === b.buttons.length && a.axes.length === b.axes.length;
}

/** Compare against the explicitly captured released position; HID hats may rest outside [-1,1]. */
export function isGamepadNeutral(pad:GamepadLike, neutral:GamepadLike):boolean {
  return sameDevice(pad, neutral) && pad.connected &&
    pad.buttons.every((button, i) => buttonValue(button) < .5 && buttonValue(neutral.buttons[i]) < .5) &&
    pad.axes.every((axis, i) => Number.isFinite(axis) && Math.abs(axis - neutral.axes[i]) < .2);
}

export function detectGamepadBinding(neutral:GamepadLike, current:GamepadLike):GamepadBinding | null {
  if (!sameDevice(neutral, current) || !current.connected) return null;
  const button = current.buttons.findIndex((value, i) => buttonValue(value) >= .5 && buttonValue(neutral.buttons[i]) < .5);
  if (button >= 0) return {kind:'button', index:button};
  let index = -1, distance = .55;
  current.axes.forEach((value, i) => {
    const change = Math.abs(value - neutral.axes[i]);
    if (Number.isFinite(value) && Number.isFinite(neutral.axes[i]) && change > distance) {
      distance = change;
      index = i;
    }
  });
  if (index < 0) return null;
  return {kind:Math.abs(neutral.axes[index]) > 1.05 ? 'hat' : 'axis',
    index, neutral:neutral.axes[index], target:current.axes[index]};
}

function validBinding(binding:unknown, pad:GamepadLike):binding is GamepadBinding {
  if (!binding || typeof binding !== 'object') return false;
  const b = binding as GamepadBinding;
  if (!Number.isInteger(b.index) || b.index < 0) return false;
  if (b.kind === 'button') return b.index < pad.buttons.length;
  return (b.kind === 'axis' || b.kind === 'hat') && b.index < pad.axes.length &&
    Number.isFinite(b.neutral) && Number.isFinite(b.target) && Math.abs(b.target - b.neutral) > .5 &&
    Math.abs(b.neutral) < 5 && Math.abs(b.target) <= 1.05;
}

export function makeGamepadProfile(pad:GamepadLike, bindings:Partial<Record<GamepadKey, GamepadBinding>>):GamepadProfile | null {
  if (!GAMEPAD_KEYS.every(key => validBinding(bindings[key], pad))) return null;
  const copy = Object.fromEntries(GAMEPAD_KEYS.map(key => [key, {...bindings[key]!}])) as Record<GamepadKey, GamepadBinding>;
  if (!distinctBindings(copy)) return null;
  return {version:1, buttonCount:pad.buttons.length, axisCount:pad.axes.length, bindings:copy};
}

function distinctBindings(bindings:Record<GamepadKey, GamepadBinding>):boolean {
  const sources = GAMEPAD_KEYS.map(key => {
    const binding = bindings[key];
    const direction = binding.kind === 'button' ? null : binding.kind === 'hat' ?
      Math.round((binding.target + 1) * 3.5) : Math.sign(binding.target - binding.neutral);
    return JSON.stringify([binding.kind, binding.index, direction]);
  });
  return new Set(sources).size === GAMEPAD_KEYS.length;
}

function validProfile(pad:GamepadLike, value:unknown):value is GamepadProfile {
  if (!value || typeof value !== 'object') return false;
  const profile = value as GamepadProfile;
  return profile.version === 1 && profile.buttonCount === pad.buttons.length && profile.axisCount === pad.axes.length &&
    !!profile.bindings && GAMEPAD_KEYS.every(key => validBinding(profile.bindings[key], pad)) && distinctBindings(profile.bindings);
}

export function loadGamepadProfile(pad:GamepadLike, storage:ProfileStore | undefined = profileStore()):GamepadProfile | null {
  try {
    const value:unknown = JSON.parse(storage?.getItem(profileKey(pad)) ?? 'null');
    return validProfile(pad, value) ? value : null;
  } catch { return null; }
}

export function saveGamepadProfile(pad:GamepadLike, profile:GamepadProfile, storage:ProfileStore | undefined = profileStore()):boolean {
  if (!storage || !validProfile(pad, profile)) return false;
  try { storage.setItem(profileKey(pad), JSON.stringify(profile)); return true; } catch { return false; }
}

export function deleteGamepadProfile(pad:GamepadLike, storage:ProfileStore | undefined = profileStore()):boolean {
  if (!storage) return false;
  try { storage.removeItem(profileKey(pad)); return true; } catch { return false; }
}

function bindingValue(pad:GamepadLike, binding:GamepadBinding):number {
  if (binding.kind === 'button') return buttonValue(pad.buttons[binding.index]);
  const value = pad.axes[binding.index];
  if (!Number.isFinite(value)) return 0;
  if (binding.kind === 'hat') {
    // Conventional 8-way HID hat values are -1, -5/7, …, 1; adjacent diagonals count for both directions.
    if (Math.abs(value - binding.neutral) < .15 || Math.abs(value) > 1.05) return 0;
    const current = Math.round((value + 1) * 3.5), target = Math.round((binding.target + 1) * 3.5);
    const distance = Math.abs(current - target);
    return Math.min(distance, 8 - distance) <= 1 ? 1 : 0;
  }
  const amount = clamp((value - binding.neutral) / (binding.target - binding.neutral), 0, 1);
  return amount < .15 ? 0 : amount;
}

export function normalizeGamepad(pad:GamepadLike, profile?:GamepadProfile | null):PhysicalGamepad | null {
  if (!pad.connected || !Number.isInteger(pad.index) || pad.index < 0 || pad.index > 31) return null;
  const id = pad.id.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').slice(0, 128).trim() || `Gamepad ${pad.index + 1}`;
  if (profile && validProfile(pad, profile)) {
    const buttons = Array<number>(17).fill(0);
    const values = Object.fromEntries(GAMEPAD_KEYS.map(key => [key, bindingValue(pad, profile.bindings[key])])) as Record<GamepadKey, number>;
    for (const key of GAMEPAD_KEYS) buttons[buttonSlots[key]] = values[key];
    // Learned stick directions keep their analog travel; button/hat directions remain d-pad input.
    const analog = (key:GamepadKey) => profile.bindings[key].kind === 'axis' ? values[key] : 0;
    return {id, index:pad.index, buttons, axes:[analog('RIGHT') - analog('LEFT'), analog('DOWN') - analog('UP'), 0, 0]};
  }
  if (pad.mapping !== 'standard') return null;
  return {id, index:pad.index, buttons:Array.from(pad.buttons).slice(0, 64).map(buttonValue),
    axes:Array.from(pad.axes).slice(0, 8).map(value => clamp(value, -1, 1))};
}

type ReaderOptions = {
  send:(pads:PhysicalGamepad[]) => Promise<unknown>;
  getGamepads?:() => readonly (GamepadLike | null)[];
  getProfile?:(pad:GamepadLike) => GamepadProfile | null;
  onError?:(error:unknown) => void;
  now?:() => number;
};
type Gate = {profile:string; buttons:Set<number>; axes:Set<number>};
const digitalSignature = (pads:PhysicalGamepad[]) => JSON.stringify(pads.map(pad => [pad.id, pad.index,
  pad.buttons.map(value => value >= .5), pad.axes.map(value => value > .5 ? 1 : value < -.5 ? -1 : 0)]));

/** The caller schedules sample() and uses native window focus, so focusing an iframe is not mistaken for app blur. */
export function createPhysicalGamepadReader(options:ReaderOptions) {
  const read = options.getGamepads ?? (() => Array.from(navigator.getGamepads()));
  const getProfile = options.getProfile ?? loadGamepadProfile;
  const now = options.now ?? Date.now;
  const gates = new Map<string, Gate>();
  let closed = false, suspended = false, sending = false;
  let faulted = false, retryAt = 0;
  let last = '', lastSent = -Infinity;
  let pending:PhysicalGamepad[][] = [];
  const waiters:(() => void)[] = [];

  function fault(error:unknown):void {
    // A transient API/host failure must not become an explicit focus suspension.
    // Wait for any in-flight release before retrying, then gate held controls again.
    faulted = true;
    retryAt = now() + 500;
    gates.clear();
    last = '';
    options.onError?.(error);
  }

  async function flush():Promise<void> {
    if (sending) return;
    sending = true;
    try {
      while (pending.length) {
        const pads = pending.shift()!;
        try { await options.send(pads); }
        catch (error) {
          pending = [];
          fault(error);
          // A failed write may have left a previously held control at the host.
          try { await options.send([]); } catch { /* The host also expires stale input. */ }
          break;
        }
      }
    } finally {
      sending = false;
      if (pending.length) void flush();
      else for (const done of waiters.splice(0)) done();
    }
  }

  function queue(pads:PhysicalGamepad[], release = false):void {
    const signature = JSON.stringify(pads);
    if (!release && signature === last && now() - lastSent < 500) return;
    last = signature;
    lastSent = now();
    if (release) pending = [];
    const tail = pending.at(-1);
    if (tail && digitalSignature(tail) === digitalSignature(pads)) pending[pending.length - 1] = pads;
    else pending.push(pads);
    if (pending.length > 64) {
      pending = [[]];
      fault(new Error('Physical controller input queue is full'));
    }
    void flush();
  }

  function sample(raw?:readonly (GamepadLike | null)[]):void {
    if (closed || suspended) return;
    if (faulted) {
      if (now() < retryAt || sending) return;
      faulted = false;
    }
    const pads:PhysicalGamepad[] = [], connected = new Set<string>();
    try {
      for (const device of raw ?? read()) {
        if (!device?.connected) continue;
        if (pads.length >= 8 || pads.some(pad => pad.index === device.index)) continue;
        const profile = getProfile(device);
        const pad = normalizeGamepad(device, profile);
        if (!pad) continue;
        const id = JSON.stringify([device.id, device.index]);
        connected.add(id);
        const fingerprint = JSON.stringify(profile);
        let gate = gates.get(id);
        if (!gate || gate.profile !== fingerprint) {
          gate = {profile:fingerprint,
            buttons:new Set(pad.buttons.flatMap((value, i) => value > .1 ? [i] : [])),
            axes:new Set(pad.axes.flatMap((value, i) => Math.abs(value) > .2 ? [i] : []))};
          gates.set(id, gate);
        }
        pad.buttons = pad.buttons.map((value, index) => {
          if (value < .1) gate.buttons.delete(index);
          return gate.buttons.has(index) ? 0 : value;
        });
        pad.axes = pad.axes.map((value, index) => {
          if (Math.abs(value) < .2) gate.axes.delete(index);
          return gate.axes.has(index) ? 0 : value;
        });
        pads.push(pad);
      }
      for (const key of gates.keys()) if (!connected.has(key)) gates.delete(key);
      queue(pads);
    } catch (error) {
      fault(error);
      queue([], true);
    }
  }

  return {
    sample,
    suspend():void {
      if (closed) return;
      suspended = true;
      gates.clear();
      queue([], true);
    },
    resume():void {
      if (closed) return;
      suspended = false;
      gates.clear();
      last = '';
    },
    close():Promise<void> {
      if (!closed) {
        closed = true;
        gates.clear();
        queue([], true);
      }
      return sending ? new Promise(resolve => waiters.push(resolve)) : Promise.resolve();
    }
  };
}
