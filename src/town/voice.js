// Grandma's voice. Every line of hers is a small recording, fetched when it is about to be needed. She is on the phone,
// so she sounds like one. Only when you stand next to her you hear her the way she is.
import { SPOKEN } from './spoken.js';
import { lang } from '../ui/i18n.js';
import { save } from '../save.js';

const DIR = new URL('../../assets/voice/', import.meta.url), MANY = 48;
/** the name of a recording is made from what is said in it. A line that has been rewritten has none until it is spoken again */
export const keyOf = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };

export class Voice {
  constructor(sound) { this.s = sound; this.kept = new Map(); this.now = null; this.turn = 0; }
  get on() { return save.set.voice !== false && this.s.sfxOn && !!this.s.ctx; }
  /** how long she takes to say it, in seconds. 0: nobody has recorded it, or she isn't to speak */
  secs(text) { return (text && this.on && SPOKEN[lang.id]?.[keyOf(text)]) || 0; }
  /** have it ready */
  load(...texts) { for (const t of texts.flat()) if (this.secs(t)) this.get(t); }
  get(text) {
    const id = `${lang.id}/${keyOf(text)}`; let p = this.kept.get(id); if (p) return p;
    p = fetch(new URL(`${id}.mp3`, DIR)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))).then((b) => new Promise((ok, no) => { this.s.ctx.decodeAudioData(b, ok, no); })).catch(() => { this.kept.delete(id); return null; });
    this.kept.set(id, p); if (this.kept.size > MANY) this.kept.delete(this.kept.keys().next().value); return p;
  }
  /** what a telephone does to somebody */
  line() {
    if (this.wire) return this.wire; const c = this.s.ctx, f = (type, hz, q = 0.7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = q; return n; }, bend = c.createWaveShaper(), out = c.createGain(), l = [c.createGain(), f('highpass', 330), f('highpass', 330), f('peaking', 1700, 0.8), bend, f('lowpass', 3300), f('lowpass', 3300), out];
    l[3].gain.value = 4; l[0].gain.value = 2.2; out.gain.value = 0.42; bend.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 1.5) / Math.tanh(1.5)); for (let i = 1; i < l.length; i++) l[i - 1].connect(l[i]); out.connect(this.s.sfx); return (this.wire = l[0]);
  }
  /** says it. near: how close she stands, 0 (on the phone) to 1; pan: on which side. False if there is nothing to be heard */
  say(text, { near = 0, pan = 0 } = {}) {
    if (!this.secs(text)) return false; this.hush(); const turn = this.turn, asked = performance.now();
    this.get(text).then((b) => {
      if (!b || turn !== this.turn || performance.now() - asked > 2500 || !this.s.ctx) return; const c = this.s.ctx, n = c.createBufferSource(), g = c.createGain(); n.buffer = b; n.connect(g);
      if (near > 0) { g.gain.value = 0.5 + 1.1 * near; let to = this.s.sfx; if (c.createStereoPanner) { to = c.createStereoPanner(); to.pan.value = pan * 0.6; to.connect(this.s.sfx); } g.connect(to); const w = c.createGain(); w.gain.value = 0.10; g.connect(w); w.connect(this.s.sfxWet); } else g.connect(this.line());
      n.start(); this.now = { n, g }; this.duck(0.5); n.onended = () => { if (this.now?.n === n) { this.now = null; this.duck(1); } };
    });
    return true;
  }
  /** everything else steps back a little while she speaks */
  duck(k) { this.s.talk = k; this.s.applyMix(); }
  hush() { this.turn++; const o = this.now; if (!o) return; this.now = null; const t = this.s.ctx.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0.0001, t, 0.05); try { o.n.stop(t + 0.3); } catch { /* it is over already */ } this.duck(1); }
}
