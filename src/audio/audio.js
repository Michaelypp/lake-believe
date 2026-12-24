// Runtime: a small orchestra of pre-rendered notes, a slow pad, and one rule:
// whatever comes into view plays its own note. Same kind, same step of the scale; same colour, same octave.
import * as S from './sounds.js';
import { KINDS } from '../core/kinds.js';
import { plan, bleep, WHO, TONES, KINDS as BLEEPS } from './babble.js';

const MAJOR = { scale: [0, 2, 4, 7, 9], chords: [[-24, -17, -8, -5, -1, 2], [-27, -20, -12, -5, -1, 2], [-31, -24, -15, -8, -5, -1], [-29, -22, -15, -10, -5, -1]] };
const MINOR = { scale: [0, 3, 5, 7, 10], chords: [[-24, -17, -9, -5, -2, 2], [-28, -21, -12, -9, -5, -2], [-31, -24, -16, -9, -5, -2], [-29, -22, -14, -10, -7, -2]] };
const MOODS = { mon: [62, MAJOR], tue: [60, MAJOR], wed: [65, MAJOR], thu: [57, MAJOR], fri: [64, MAJOR], sat: [67, MAJOR], sun: [59, MINOR], rain: [57, MINOR] };
const OCT = { blue: -12, red: 0, yellow: 12, white: 24, black: -24 };
const KIND_INDEX = Object.fromEntries(Object.keys(KINDS).map((k, i) => [k, i]));
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// The song she still knows: a rowing song in eight short lines, [step of the scale, eighths]. Every photograph brings back a line
const SONG = [[[2, 3], [3, 3], [2, 6]], [[2, 2], [3, 1], [4, 2], [3, 1], [2, 3], [1, 3]], [[0, 2], [1, 1], [2, 2], [3, 1], [2, 6]], [[1, 3], [2, 2], [1, 1], [0, 6]], [[3, 3], [4, 3], [5, 6]], [[4, 2], [3, 1], [4, 2], [5, 1], [4, 3], [3, 3]], [[2, 2], [3, 1], [4, 2], [3, 1], [2, 3], [1, 3]], [[0, 2], [1, 1], [2, 2], [1, 1], [0, 6]]];
const BASS = [0, 3, 0, 1, 0, 4, 3, 0];
// The same song with a small band under it, for walking about: [bass, three strings] in semitones above the root, and four of them to a line
const CHORD = { I: [0, 7, 12, 16], IV: [5, 9, 12, 17], V: [7, 7, 11, 14], vi: [9, 9, 12, 16], ii: [2, 9, 14, 17] };
const ROWS = ['I I vi vi', 'I IV I V', 'IV I vi vi', 'V V I I', 'I IV I I', 'IV IV ii V', 'I IV I V', 'IV V I I'].map((q) => q.split(' '));
/** who has the tune, one verse after the other. Today they also stop to breathe */
const VERSES = ['mallet', '', 'bell', 'rest'], EIGHTH = 0.2;

export class Sound {
  constructor() {
    this.raw = null;
    this.ctx = null;
    this.musicOn = true;
    this.sfxOn = true;
    this.mood = MOODS.mon;
    this.light = 1;
    this.indoors = false;
    this.lastEnter = 0;
    this.step = 0;
    this.nextNote = 0;
    this.nextChord = 0;
    this.chord = 0;
    this.beds = {};
    this.style = 'zi';               // which of the three languages everybody speaks: zi, bi, ji
    this.bar = 0;
  }

  /** render the samples ahead of time, a few at a time so nothing stutters */
  async prepare() {
    const sr = 44100, out = {}, idle = () => new Promise((r) => setTimeout(r, 0));
    const jobs = {
      bell0: () => S.bell(sr, 261.63), bell1: () => S.bell(sr, 523.25), bell2: () => S.bell(sr, 1046.5, 1.8), mallet0: () => S.mallet(sr, 261.63), mallet1: () => S.mallet(sr, 523.25), pluck0: () => S.pluck(sr, 220, 1.8), pluck1: () => S.pluck(sr, 440), pluck2: () => S.pluck(sr, 880, 1.2),
      felt0: () => S.felt(sr, 130.81), felt1: () => S.felt(sr, 261.63), felt2: () => S.felt(sr, 523.25, 2.6),
      shutter: () => S.shutter(sr), wind: () => S.wind(sr), splash: () => S.splash(sr, 1), plop: () => S.splash(sr, 0.18), drip: () => S.drip(sr), whoosh: () => S.whoosh(sr), swish: () => S.whoosh(sr, false), thunder: () => S.thunder(sr), thump: () => S.thump(sr), shimmer: () => S.shimmer(sr),
      tick: () => S.tick(sr), tock: () => S.tick(sr, false), wood: () => S.wood(sr), no: () => S.no(sr), ring: () => S.ring(sr), whale: () => S.whale(sr), crack: () => S.crack(sr),
      meow: () => S.meow(sr), ferry: () => S.ferry(sr),
      water: () => S.bed(sr, 'water'), rain: () => S.bed(sr, 'rain'), gale: () => S.bed(sr, 'wind'),
    };
    for (const k in jobs) { out[k] = jobs[k](); await idle(); }
    this.raw = { ...this.raw, ...out };                    // the village may have brought its own sounds in the meantime
    this.ready = true;
    if (this.ctx) this.fill();
  }

  /** must be called from a tap or key press */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    const g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const comp = this.comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.22;
    this.master = g(0.85, comp);
    comp.connect(c.destination);
    this.sfx = g(1, this.master);
    this.music = g(0.0001, this.master);
    this.verb = c.createConvolver();
    this.verbOut = g(0.5, this.master);
    this.verb.connect(this.verbOut);
    this.sfxWet = g(0.35, this.verb);
    this.padF = c.createBiquadFilter();
    this.padF.type = 'lowpass'; this.padF.frequency.value = 900; this.padF.Q.value = 0.4;
    this.pad = g(0.5, this.padF);
    this.padF.connect(this.music);
    const pw = g(0.55, this.verb);
    this.padF.connect(pw);
    this.musicWet = pw;
    this.applyMix();
    if (this.raw) this.fill();
    c.resume();
  }

  fill() {
    const c = this.ctx, sr = 44100;
    this.buf = {};
    for (const k in this.raw) {
      const d = this.raw[k], two = Array.isArray(d), b = c.createBuffer(two ? 2 : 1, (two ? d[0] : d).length, sr);
      if (two) { b.copyToChannel(d[0], 0); b.copyToChannel(d[1], 1); } else b.copyToChannel(d, 0);
      this.buf[k] = b;
    }
    // Unlike playback buffers, the impulse must match the output device.
    const [left, right] = S.hall(c.sampleRate);
    const impulse = c.createBuffer(2, left.length, c.sampleRate);
    impulse.copyToChannel(left, 0);
    impulse.copyToChannel(right, 1);
    this.verb.normalize = false;
    this.verb.buffer = impulse;
    this.bed('water', 0.05);
    this.nextChord = this.nextNote = c.currentTime + 0.1;
  }

  /** one more sound, rendered somewhere else */
  add(name, d) {
    (this.raw ||= {})[name] = d;
    if (!this.buf) return;
    const b = this.ctx.createBuffer(1, d.length, 44100); b.copyToChannel(d, 0); this.buf[name] = b;
  }

  applyMix() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.music.gain.setTargetAtTime(this.musicOn ? Math.max(0.0001, 0.75 * (this.hushed ?? 1) * (this.talk ?? 1)) : 0.0001, t, this.hushed === 0 ? 1.4 : 0.3);
    this.musicWet.gain.setTargetAtTime(this.musicOn ? Math.max(0.0001, 0.5 * (this.hushed ?? 1) * (this.talk ?? 1)) : 0.0001, t, this.hushed === 0 ? 1.4 : 0.3);
    this.sfx.gain.setTargetAtTime(this.sfxOn ? 1 : 0.0001, t, 0.05);
    this.sfxWet.gain.setTargetAtTime(this.sfxOn ? 0.35 : 0.0001, t, 0.05);
  }

  /** a copy of everything that is heard, for a film; it has sound even when the game is muted */
  tap() {
    if (!this.ctx) return null;
    const c = this.ctx, d = c.createMediaStreamDestination(), was = [this.musicOn, this.sfxOn], quiet = !was[0] && !was[1];
    this.comp.connect(d);
    if (quiet) this.comp.disconnect(c.destination);
    this.musicOn = this.sfxOn = true; this.applyMix();
    return { stream: d.stream, end: () => { this.comp.disconnect(d); if (quiet) this.comp.connect(c.destination); [this.musicOn, this.sfxOn] = was; this.applyMix(); } };
  }

  bed(name, vol) {
    if (!this.buf) return;
    const c = this.ctx;
    let b = this.beds[name];
    if (!b) {
      if (!vol || !this.buf[name]) return;
      const src = c.createBufferSource(), g = c.createGain();
      src.buffer = this.buf[name]; src.loop = true; g.gain.value = 0.0001;
      src.connect(g); g.connect(this.sfx); src.start(c.currentTime, Math.random() * 4);
      b = this.beds[name] = { g };
    }
    b.g.gain.setTargetAtTime(Math.max(0.0001, vol), c.currentTime, 0.8);
  }

  play(name, { gain = 0.5, rate = 1, pan = 0, at = 0, wet = 0, bus = null } = {}) {
    if (!this.buf || !this.buf[name] || (!bus && !this.sfxOn)) return;
    const c = this.ctx, t = Math.max(c.currentTime, at || 0), s = c.createBufferSource(), g = c.createGain();
    s.buffer = this.buf[name];
    s.playbackRate.value = rate;
    g.gain.value = gain;
    s.connect(g);
    let last = g;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); last = p; }
    last.connect(bus || this.sfx);
    if (wet) { const w = c.createGain(); w.gain.value = wet; last.connect(w); w.connect(bus ? this.verb : this.sfxWet); }
    s.start(t);
    return s;
  }

  note(type, midi, opt = {}) {
    const base = { bell: [60, 72, 84], mallet: [60, 72], pluck: [57, 69, 81], felt: [48, 60, 72] }[type];
    let k = 0;
    for (let i = 1; i < base.length; i++) if (Math.abs(midi - base[i]) < Math.abs(midi - base[k])) k = i;
    return this.play(type + k, { ...opt, rate: 2 ** ((midi - base[k]) / 12) });
  }

  /** n-th step up the scale of the day */
  degree(n, from = 0) { const [root, m] = this.mood, L = m.scale.length; return root + from + m.scale[((n % L) + L) % L] + 12 * Math.floor(n / L); }

  setMood(name) { const m = MOODS[name] || MOODS.mon; if (m !== this.mood) { this.mood = m; this.nextChord = 0; } }

  /** a thing comes into view: its own note, from its side of the picture */
  enter(kind, color, pan, speed = 0) {
    if (!this.buf) return;
    const now = this.ctx.currentTime;
    if (now - this.lastEnter < 0.045) return;
    this.lastEnter = now;
    const [root, m] = this.mood, midi = root + m.scale[(KIND_INDEX[kind] ?? kind.length + kind.charCodeAt(0)) % 5] + (OCT[color] ?? 0);
    const soft = 1 / (1 + speed / 160);
    if (midi < 56) this.note('mallet', midi + 12, { gain: 0.20 * soft + 0.05, pan, wet: 0.7 }); else this.note('bell', midi, { gain: (0.13 * soft + 0.03) * (midi > 88 ? 0.6 : 1), pan, wet: 0.9 });
  }

  count(i, pan = 0) { this.note('mallet', this.degree(i, 0), { gain: 0.42, pan, wet: 0.4 }); }
  link(i, pan = 0) { this.note('pluck', this.degree(Math.min(i, 19), -5), { gain: 0.42, pan, wet: 0.6 }); }
  bonus(i) { this.note('bell', this.degree(5 + i * 2, 12), { gain: 0.3, wet: 0.8 }); }
  times(i) { this.play('thump', { gain: 0.45, rate: 1.25 + i * 0.12 }); for (const d of [0, 2, 4]) this.note('pluck', this.degree(d + i * 2, 0), { gain: 0.32, wet: 0.6 }); }
  total(size) {
    this.play('thump', { gain: 0.5 + 0.4 * size });
    if (size > 0.45) this.play('shimmer', { gain: 0.14 + 0.25 * size, rate: 2 ** ((this.mood[0] - 62) / 12), wet: 0.6 });
    const n = 3 + Math.round(size * 3), t = this.ctx ? this.ctx.currentTime : 0;
    for (let i = 0; i < n; i++) this.note('felt', this.degree(i * 2, 0), { gain: 0.30, at: t + i * 0.018, wet: 0.6, pan: (i / n - 0.4) * 0.8 });
  }
  /** the background music comes and goes: 1 is as usual, 0 is silence */
  quiet(k) { if (k === (this.hushed ?? 1)) return; this.hushed = k; this.applyMix(); }
  /** one line of her song, on the music box */
  phrase(n, { at = 0, tempo = 0.27, gain = 0.26, box = true } = {}) {
    if (!this.ctx || !this.buf) return 0;
    let t = (at || this.ctx.currentTime + 0.12), k = ((n % SONG.length) + SONG.length) % SONG.length;
    const t0 = t; if (this.nextBar) { let n8 = 0; for (const [, len] of SONG[k]) n8 += len; this.nextBar = Math.max(this.nextBar, t0 + n8 * tempo + 0.3); this.bar = Math.ceil(this.bar / 2) * 2; }      // the band waits until she has finished
    this.note('felt', this.degree(BASS[k], -24), { gain: gain * 0.9, at: t0, wet: 0.6 }); this.note('felt', this.degree(BASS[k] + 2, -12), { gain: gain * 0.45, at: t0 + tempo * 3, wet: 0.6 });
    for (const [d, len] of SONG[k]) { this.note(box ? 'bell' : 'felt', this.degree(d, box ? 12 : 0), { gain: gain * (len > 2 ? 1 : 0.8), at: t, wet: 0.8, pan: box ? 0.12 : -0.08 }); t += len * tempo; }
    return t;
  }
  /** all of it, twice: once alone, once with the music box above */
  lullaby() {
    if (!this.ctx || !this.buf) return;
    let t = this.ctx.currentTime + 0.3;
    for (let i = 0; i < SONG.length; i++) t = this.phrase(i, { at: t, tempo: 0.3, gain: 0.30, box: false });
    for (let i = 0; i < SONG.length; i++) { const t0 = t; t = this.phrase(i, { at: t0, tempo: 0.31, gain: 0.26, box: false }); this.phrase(i, { at: t0, tempo: 0.31, gain: 0.16 }); }
  }
  /** somebody says something. Gives back when each letter is said, so that it can appear just then */
  murmur(text, { who = 'granny', id = who, pan = 0, gain = 1 } = {}) {
    if (this.talkOn === false || !text) return null; const w = WHO[who] || WHO.granny, p = plan(text, w, this.style), c = this.ctx; if (!c || !this.buf) return p;
    if (!this.bleeps) { this.bleeps = {}; for (const hz_ of TONES) for (const k of BLEEPS) { const d = bleep(k, hz_), b = c.createBuffer(1, d.length, 44100); b.copyToChannel(d, 0); this.bleeps[k + hz_] = b; } }
    this.mum(id); const out = c.createGain(), t0 = c.currentTime + 0.03, live = []; out.gain.value = 0.40 * gain; let to = this.sfx; if (pan && c.createStereoPanner) { to = c.createStereoPanner(); to.pan.value = pan; to.connect(this.sfx); } out.connect(to);
    if (!this.talking || this.talk === undefined || this.talk === 1) { this.talk = 0.6; this.applyMix(); } this.talkEnd = Math.max(this.talkEnd || 0, t0 + p.end + 0.2);
    for (const q of p.notes) { const f = hz(this.degree(q.step, 12)), base = TONES.reduce((a, b) => (Math.abs(Math.log2(f / b)) < Math.abs(Math.log2(f / a)) ? b : a)), n = c.createBufferSource(), g = c.createGain(); n.buffer = this.bleeps[q.kind + base]; n.playbackRate.value = f / base; g.gain.value = q.g; n.connect(g); g.connect(out); n.start(t0 + q.at); live.push(n); }
    (this.talking ||= {})[id] = { out, live }; return p;
  }
  /** stops talking: one of them, or everybody */
  mum(who) { const t = this.talking; if (!t) return; for (const k of who ? [who] : Object.keys(t)) { const o = t[k]; if (!o) continue; delete t[k]; o.out.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.02); for (const n of o.live) try { n.stop(this.ctx.currentTime + 0.12); } catch { /* it has been */ } } }
  enough() { const t = this.ctx ? this.ctx.currentTime : 0; [0, 2, 4, 5, 7, 9].forEach((d, i) => this.note('bell', this.degree(d, 12), { gain: 0.30, at: t + i * 0.085, wet: 1 })); }
  dusk() { const t = this.ctx ? this.ctx.currentTime : 0; [5, 4, 2, 0].forEach((d, i) => this.note('felt', this.degree(d, -12), { gain: 0.30, at: t + i * 0.28, wet: 0.7 })); }

  /** half a line of her song at a time. tune: how loud the band is; full: 0 today, a bass and a few strings; 1 on that day, everybody */
  band(tune, full) {
    const now = this.ctx.currentTime, E = EIGHTH, root = this.mood[0]; if (!this.nextBar || this.nextBar < now - 0.6) { this.nextBar = now + 0.3; this.bar = Math.ceil(this.bar / 2) * 2; } if (now < this.nextBar - 0.3) return;
    const n = this.bar++, t = this.nextBar, half = n % 2, line = (n >> 1) % 8, verse = Math.floor(n / 16) % VERSES.length, lots = full > 0.5, who = lots ? (verse % 2 ? 'bell' : 'mallet') : VERSES[verse], bus = this.music, near = (q) => t + q * E + (Math.random() - 0.5) * 0.010;
    this.nextBar = t + 6 * E; if (who === 'rest' && line < 6) return; const play = (type, midi, gain, q, o = {}) => this.note(type, midi, { gain: gain * tune * (0.9 + Math.random() * 0.2), at: near(q), bus, wet: 0.10, ...o });
    for (let k = 0; k < 2; k++) {
      const row = ROWS[line], j = half * 2 + k, ch = CHORD[row[j]], same = k && row[j] === row[j - 1], low = ch[0] + (same ? (ch[0] > 4 ? -5 : 7) : 0);
      play('mallet', root - 12 + low, lots ? 0.16 : 0.12, k * 3); for (let i = 1; i < 4; i++) play('pluck', root + ch[i], lots ? 0.105 : 0.080, k * 3 + 2 + i * 0.07, { pan: -0.25 });
      if (lots) { this.play('tick', { gain: 0.030 * tune, rate: 1.2, at: near(k * 3), bus, pan: 0.3 }); this.play('tock', { gain: 0.040 * tune, rate: 1.5, at: near(k * 3 + 2), bus, pan: 0.3 }); }
    }
    if (!who || who === 'rest') return; let q = 0; for (const [step, len] of SONG[line]) { if (Math.floor(q / 6) === half) play(who, this.degree(step, who === 'bell' ? 24 : 12), (who === 'bell' ? 0.085 : lots ? 0.24 : 0.17) * (q % 3 ? 0.85 : 1), q - half * 6, { pan: 0.18, wet: 0.16 }); q += len; }
  }

  /** call every frame; schedules the music a little ahead */
  update({ light = 1, indoors = false, tune = 0, full = 0 } = {}) {
    if (!this.buf || this.ctx.state !== 'running') return;
    const c = this.ctx, now = c.currentTime, [root, m] = this.mood; if (this.talkEnd && now > this.talkEnd) { this.talkEnd = 0; this.talk = 1; this.applyMix(); }
    if (tune > 0.03) { if (this.musicOn) this.band(tune, full); this.nextChord = Math.max(this.nextChord, now + 0.5); this.nextNote = now + 1; return; }
    const f = indoors ? 520 : 640 + 1300 * light;
    if (Math.abs(f - (this.lastF || 0)) > 20) { this.padF.frequency.setTargetAtTime(f, now, 0.8); this.lastF = f; }
    if (now > this.nextChord - 0.1) {
      const ch = m.chords[this.chord++ % m.chords.length], len = indoors ? 10 : 8.5, t0 = Math.max(now, this.nextChord);
      this.current = ch;
      ch.forEach((n, i) => {
        if (i === 1 && !indoors) return;
        for (const dt of i < 2 ? [0] : [-5, 6]) {                  // the bass stays single: two detuned sines would throb
          const o = c.createOscillator(), g = c.createGain();
          o.type = 'triangle';
          o.frequency.value = hz(root + n);
          o.detune.value = dt + (i - 3) * 0.7;
          const v = (i < 2 ? 0.105 : 0.072) * (i === 5 ? 0.7 : 1);
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(v, t0 + 2.8);
          g.gain.setValueAtTime(v, t0 + len);
          g.gain.linearRampToValueAtTime(0.0001, t0 + len + 3.4);
          o.connect(g); g.connect(this.pad);
          o.start(t0); o.stop(t0 + len + 3.6);
        }
      });
      this.nextChord = t0 + len;
    }
    if (now > this.nextNote) {
      this.nextNote = now + (indoors ? 0.9 : 0.55) + Math.random() * (indoors ? 2.6 : 1.7);
      if (this.musicOn && this.current && Math.random() < 0.72) {
        const tones = this.current.slice(2), n = root + 12 + tones[Math.floor(Math.random() * tones.length)] + (Math.random() < 0.25 ? 12 : 0);
        const v = 0.10 + Math.random() * 0.12;
        this.note('felt', n - (indoors ? 12 : 0), { gain: v, pan: Math.random() * 1.2 - 0.6, wet: 0.35, bus: this.music, at: now + 0.02 });
        if (!indoors && Math.random() < 0.22) this.note('bell', n + 12 + (Math.random() < 0.5 ? 12 : 0), { gain: 0.035, pan: Math.random() * 1.6 - 0.8, wet: 0.5, bus: this.music, at: now + 0.35 });   // chimes, far off
        if (Math.random() < 0.3) this.note('felt', n + m.scale[1 + Math.floor(Math.random() * 3)], { gain: v * 0.7, pan: Math.random() * 1.2 - 0.6, wet: 0.35, bus: this.music, at: now + 0.2 + Math.random() * 0.2 });
      }
    }
  }
}
