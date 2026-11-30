// Seeded PRNG (mulberry32) so world generation, loot rolls and tests are reproducible.
export function createRng(seed = 1) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (a, b) => a + (b - a) * next(),
    // Inclusive integer range.
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    // entries: [{ weight, value }]
    weighted(entries) {
      let total = 0;
      for (const e of entries) total += e.weight;
      let r = next() * total;
      for (const e of entries) {
        r -= e.weight;
        if (r < 0) return e.value;
      }
      return entries[entries.length - 1].value;
    },
    fork: () => createRng(Math.floor(next() * 4294967296)),
  };
}
