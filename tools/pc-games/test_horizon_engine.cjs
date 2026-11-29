const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const file = join(__dirname, '../../game-library/web/horizon-drive/engine-worklet.js');
const worklet = readFileSync(file, 'utf8');

function engine(sampleRate, onMessage = () => {}) {
  let Processor;
  vm.runInNewContext(worklet, {
    sampleRate,
    AudioWorkletProcessor: class {
      constructor() { this.port = { postMessage: onMessage }; }
    },
    registerProcessor(name, constructor) {
      assert.equal(name, 'horizon-engine');
      Processor = constructor;
    },
  });
  return new Processor();
}

const idle = { rpm: 850, load: 0, overrun: 0, cut: 0 };
function parametersFor(controls) {
  const parameters = {};
  for (const [name, values] of Object.entries(controls)) {
    parameters[name] = Float32Array.from(Array.isArray(values) ? values : [values]);
  }
  return parameters;
}

function render(processor, controls) {
  const stereo = [new Float32Array(128), new Float32Array(128)];
  assert.equal(processor.process([], [stereo], parametersFor(controls)), true);
  for (const channel of stereo) {
    assert.ok(channel.every(Number.isFinite), 'non-finite sample in engine output');
    assert.ok(channel.some(sample => Math.abs(sample) > 1e-6), 'silent engine output');
  }
  return stereo;
}

test('an invalid parameter quantum cannot poison this or later engine samples', () => {
  for (const [name, raw, expected] of [
    ['load', -1e-6, 0], ['load', 3, 1], ['load', NaN, 0], ['rpm', [], 850],
    ['rpm', Infinity, 850], ['overrun', [], 0], ['overrun', NaN, 0], ['cut', NaN, 0],
  ]) {
    const processor = engine(48000);
    const reference = engine(48000);
    const observed = render(processor, { ...idle, [name]: raw });
    const clamped = render(reference, { ...idle, [name]: expected });
    assert.deepEqual(observed, clamped, name);
    // Hold a valid cut long enough for another firing to expose a poisoned envelope.
    for (let i = 0; i < 100; i++) {
      const throttle = { ...idle, rpm: 2500, load: 1, cut: 1 };
      assert.deepEqual(render(processor, throttle), render(reference, throttle), name);
    }
  }
});

test('abrupt steps between the declared parameter limits keep both channels audible', () => {
  for (const sampleRate of [44100, 48000, 96000]) {
    const processor = engine(sampleRate);
    for (let i = 0; i < 300; i++) {
      render(processor, { rpm: i % 2 ? 0 : 12000, load: i % 2, cut: (i >> 5) % 2, overrun: (i >> 2) % 2 });
    }
  }
});

test('a poisoned feedback state stops the worklet without sending NaN to the master mix', () => {
  const messages = [];
  const processor = engine(48000, message => messages.push(message));
  render(processor, idle);
  // Once a feedback delay contains NaN, finite incoming controls cannot repair it.
  processor.dcOut = NaN;
  const stereo = [new Float32Array(128), new Float32Array(128)];
  assert.equal(processor.process([], [stereo], parametersFor(idle)), false);
  assert.deepEqual(messages, ['fallback']);
  for (const channel of stereo) assert.ok(channel.every(Number.isFinite));
});
