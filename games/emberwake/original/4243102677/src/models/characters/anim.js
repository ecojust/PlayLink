// Tiny easing/keyframe helpers for procedural bone animation.

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
export const easeOut = (t) => 1 - (1 - clamp01(t)) ** 3;
export const easeIn = (t) => clamp01(t) ** 3;

// 0 → 1 over [a, b], held, then 1 → 0 over [c, d] (smoothstepped).
export function window01(t, a, b, c = 2, d = 3) {
  return smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)));
}

// Piecewise-smooth keyframes: keys = [[t, value], ...] with ascending t in 0..1.
export function keys(t, list) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [t1, v1] = list[i];
    if (t <= t1) {
      const [t0, v0] = list[i - 1];
      return v0 + (v1 - v0) * smooth((t - t0) / (t1 - t0));
    }
  }
  return list[list.length - 1][1];
}

// Fast attack, slow release: the shape of a hit recoil or an impact.
export function pulse(t, attack = 0.15) {
  return t < attack ? smooth(t / attack) : 1 - smooth((t - attack) / (1 - attack));
}
