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

test('everybody goes zzt: one sound for a character, every letter gets its moment, and a question goes up', async () => {
  const { plan, bleep, WHO, KINDS, TONES, STYLES } = await import('../src/audio/babble.js');
  for (const text of ['你把它带回来干什么？它一天要吃一百斤草。', '……你也站过去。难得人齐。', '家！人！们！！！', '哥。', 'What did you bring him back for? He eats a hundredweight of grass a day.', '… Don’t.']) for (const who in WHO) for (const style in STYLES) {
    const p = plan(text, WHO[who], style), said = [...text].map((c, i) => [c, p.at[i]]).filter(([c]) => /[\p{L}]/u.test(c)); assert.equal(p.at.length, text.length); assert.ok(p.notes.length); assert.ok(p.end < 0.6 + text.length * 0.24, `${text} ${p.end}`);
    said.reduce((a, [, t]) => { assert.ok(t >= a); return t; }, 0); for (const q of p.notes) { assert.ok(KINDS.includes(q.kind)); assert.equal(q.kind[0], STYLES[style]); }
  }
  assert.equal(plan('你好吗').notes.length, 3); const last = (t) => plan(t).notes.at(-1).step; assert.ok(last('这是什么？') > last('这是什么。'));
  for (const k of KINDS) for (const hz of TONES) { const y = bleep(k, hz); assert.ok(y.every((v) => Number.isFinite(v) && Math.abs(v) < 1.2), k + hz); assert.ok(Math.abs(y[0]) < 0.02 && Math.abs(y.at(-1)) < 0.02, 'no click'); }
});

/** how much of a sound lies below so many hertz, by a filter of the second order run twice */
const below = (y, f, sr = 44100) => { const w = 2 * Math.PI * f / sr, c = Math.cos(w), al = Math.sin(w) / 1.414, b = (1 - c) / 2, run = (x) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x.map((v) => { const o = (b * v + 2 * b * x1 + b * x2 + 2 * c * y1 - (1 - al) * y2) / (1 + al); x2 = x1; x1 = v; y2 = y1; y1 = o; return o; }); }, e = (x) => x.reduce((s, v) => s + v * v, 0); return e(run(run(Float64Array.from(y)))) / e(y); };
test('nothing with a mouth growls, wails or drags on: high, short, and quiet at both ends', async () => {
  const { VOICES } = await import('../src/town/noise.js'), { bleep, KINDS, TONES } = await import('../src/audio/babble.js');
  for (const [k, secs] of [['woof', 0.2], ['quack', 0.4], ['cluck', 0.5], ['honk', 0.5], ['moo', 0.6], ['trumpet', 0.7]]) { const y = VOICES[k](); assert.ok(y.length / 44100 <= secs, `${k} takes ${y.length / 44100} s`); assert.ok(below(y, 220) < 0.03, `${k} growls: ${below(y, 220)}`); assert.ok(Math.abs(y[0]) < 0.02 && Math.abs(y.at(-1)) < 0.02, k); assert.ok(y.every((v) => Math.abs(v) <= 0.6), k); }
  for (const k of KINDS) for (const hz of TONES) assert.ok(below(bleep(k, hz), 220) < 0.05, k + hz); assert.ok(below(VOICES.crowd(), 220) < 0.03);
});

test('the band plays her song in time, stops for her, and keeps quiet without music', () => {
  const s = new Sound(), l = []; s.buf = {}; s.ctx = { state: 'running', currentTime: 0, createOscillator: () => ({ frequency: {}, detune: {}, connect() {}, start() {}, stop() {} }), createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} }) }; s.padF = { frequency: { setTargetAtTime() {} } }; s.music = {}; s.applyMix = () => {}; s.setMood('thu'); s.play = (name, o) => { l.push([name, o.at, o.gain]); };
  for (let t = 0; t < 60; t += 0.05) { s.ctx.currentTime = t; s.update({ tune: 1, full: 1 }); } const beats = l.filter(([n]) => n === 'tick').map(([, t]) => t).sort((a, b) => a - b); assert.ok(beats.length > 90, String(beats.length));
  for (let i = 1; i < beats.length; i++) assert.ok(Math.abs(beats[i] - beats[i - 1] - 0.6) < 0.03, 'a beat every six tenths of a second'); assert.ok(l.every(([, t, g]) => t > 0 && g > 0 && g < 0.4)); assert.ok(l.some(([n]) => n.startsWith('mallet')) && l.some(([n]) => n.startsWith('bell')));
  l.length = 0; for (let t = 60; t < 75; t += 0.05) { s.ctx.currentTime = t; s.update({ tune: 0 }); } assert.ok(!l.some(([n]) => n.startsWith('mallet') || n.startsWith('pluck')), 'no band in the last chapter');
  l.length = 0; s.musicOn = false; for (let t = 75; t < 90; t += 0.05) { s.ctx.currentTime = t; s.update({ tune: 1, full: 1 }); } assert.equal(l.length, 0);
});
