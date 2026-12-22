import test from 'node:test';
import assert from 'node:assert/strict';
import { Sound } from '../src/audio/audio.js';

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
