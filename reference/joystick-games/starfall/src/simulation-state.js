// Native simulation modules keep these persistent side buffers outside World.
// The versioned session includes them; transient spatial/research caches rebuild.
export function createSimulationState(buffers, invalidate, readNotices, writeNotices) {
  const validate = snapshot => {
    if (!snapshot || !Array.isArray(snapshot.notices) || snapshot.notices.length !== 3 || snapshot.notices.some(n => !Number.isFinite(n))) throw Error('Invalid Starfall save: notice clocks');
    for (const [name, buffer] of Object.entries(buffers)) {
      const values = snapshot[name];
      if (!Array.isArray(values) || values.length !== buffer.length || values.some(n => !Number.isFinite(n))) throw Error('Invalid Starfall save: simulation buffer ' + name);
      const typed = new buffer.constructor(values);
      if (typed.some((n, index) => n !== values[index])) throw Error('Invalid Starfall save: simulation buffer value ' + name);
    }
  };
  return {
    capture: () => ({ ...Object.fromEntries(Object.entries(buffers).map(([name, buffer]) => [name, Array.from(buffer)])), notices: readNotices() }),
    validate,
    restore(snapshot) { validate(snapshot); for (const [name, buffer] of Object.entries(buffers)) buffer.set(snapshot[name]); writeNotices(snapshot.notices); invalidate(); },
  };
}
