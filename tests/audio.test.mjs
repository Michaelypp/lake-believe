import test from 'node:test';
import assert from 'node:assert/strict';
import { Sound } from '../src/audio/audio.js';
import { meow, ferry } from '../src/audio/sounds.js';

test('the cat and the night ferry have gentle edges and room in the mix at each sample rate', () => {
  for (const sr of [16000, 44100, 48000, 96000]) for (const [render, seconds] of [[meow, 0.64], [ferry, 1.16]]) {
    const a = render(sr), edge = Math.round(0.004 * sr), label = render.name + ' at ' + sr;
    assert.equal(a.length, Math.ceil(sr * seconds), label);
    let peak = 0, energy = 0, ends = 0;
    for (let i = 0; i < a.length; i++) {
      const v = Math.abs(a[i]);
      peak = Math.max(peak, v);
      energy += v * v;
      if (i < edge || i >= a.length - edge) ends = Math.max(ends, v);
    }
    assert.ok(peak <= 0.5 && Math.sqrt(energy / a.length) > 0.04, label);
    assert.ok(a[0] === 0 && a.at(-1) === 0 && ends < 0.003, label);
  }
});

test('story sounds preload without a device and respect the effects switch', async () => {
  const s = new Sound();
  s.play('meow');
  await s.prepare();
  assert.ok(s.raw.meow instanceof Float32Array && s.raw.ferry instanceof Float32Array);
  s.play('ferry');
  s.buf = s.raw;
  s.sfxOn = false;
  for (const name of ['meow', 'ferry']) assert.equal(s.play(name), undefined);
});

test('the hall impulse follows the device rate without changing note pitch', () => {
  for (const sampleRate of [44100, 48000]) {
    const s = new Sound();
    s.raw = { note: new Float32Array(441) };
    s.bed = () => {};
    s.verb = {};
    s.ctx = {
      sampleRate, currentTime: 0,
      createBuffer(channels, length, rate) {
        return { channels, length, rate, copyToChannel(data, i) {
          assert.equal(data.length, length);
          assert.ok(i < channels);
        } };
      },
    };
    s.fill();
    assert.equal(s.buf.note.rate, 44100);
    assert.equal(s.verb.buffer.channels, 2);
    assert.equal(s.verb.buffer.rate, sampleRate);
    assert.equal(s.verb.buffer.length, Math.ceil(sampleRate * 3.4));
  }
});
