// A run: seven days, a world full of remembered things, a few lenses, and leftover daylight to spend.
import { BASICS, SPECIALS, COLORS, KINDS, GEAR, GEAR_SLOTS, PRICE, CAMERAS, WEATHER, WEATHER_BY_DAY } from './kinds.js';
import { Lake } from './lake.js';
import { makeRequest } from './requests.js';
import { Rng } from './rng.js';

export const DAYS = 7;
export const TARGETS = [0, 800, 1800, 3600, 6500, 11000, 18000, 32000];
export const INCOME = { base: 10, film: 5, every: 2 };    // light for finishing, per unused frame, seconds per light

export function target(day) {
  if (day <= DAYS) return TARGETS[day];
  let t = TARGETS[DAYS];
  for (let d = DAYS + 1; d <= day; d++) t = t * (1.55 + (d - DAYS) * 0.06);
  return Math.round(t / 500) * 500;
}
const tidyNumber = (n) => { const u = n < 1000 ? 50 : n < 10000 ? 100 : 500; return Math.round(n / u) * u; };

export class Week {
  constructor({ seed = Date.now(), camera = 'simple' } = {}) {
    this.seed = seed;
    this.rng = new Rng(seed);
    this.shopRng = this.rng.fork('shop');
    this.postRng = this.rng.fork('post');
    this.camera = camera;
    const cam = CAMERAS[camera];
    this.baseFilms = cam.films || 0;
    this.roll = cam.roll || 0;                                       // frames left on a film that has to last all week
    this.camX = cam.x || 0;
    this.baseSecs = cam.secs;
    this.grow0 = cam.grow || 3;
    this.day = 0;
    this.light = 0;
    this.photos = 0;
    this.nextId = 1;
    this.gear = new Set();
    this.deck = [];
    for (const k of BASICS) for (const c of COLORS) this.add(k, c);
    this.add('whale', 'blue');
    this.add('cat', this.rng.pick(COLORS));
    if (cam.gear === 'filter') this.gear.add(this.rng.pick(COLORS) + 'f');
    this.forgetPrice = 6;
    this.plan = {};
    for (const d in WEATHER_BY_DAY) this.plan[d] = this.rng.pick(WEATHER_BY_DAY[d]);
    this.stats = { score: 0, best: 0, turned: 0, forgotten: 0, seen: 0 };
    this.shop = null;
  }

  add(kind, color, memo = 0) { const c = { id: 'd' + this.nextId++, kind, color, memo, shots: 0 }; this.deck.push(c); return c; }

  get grow() { return this.grow0 + (this.gear.has('heart') ? GEAR.heart.grow : 0); }

  weather(day = this.day) {
    if (this.plan[day]) return this.plan[day];
    if (day > DAYS && day % 2) {
      const list = [...WEATHER_BY_DAY[3], ...WEATHER_BY_DAY[5], ...WEATHER_BY_DAY[7]];
      return (this.plan[day] = list[(day * 7 + (typeof this.seed === 'number' ? this.seed : 3)) % list.length]);
    }
    return 'clear';
  }

  targetFor(day) { return tidyNumber(target(day) * WEATHER[this.weather(day)].ease); }

  startDay(opts = {}) {
    this.day++;
    this.target = this.targetFor(this.day);
    const secs = this.baseSecs + (this.gear.has('watch') ? GEAR.watch.secs : 0), films = (this.roll || this.baseFilms) + (this.gear.has('roll') ? GEAR.roll.films : 0);
    this.request = this.day > 1 && !this.noPost ? makeRequest(this, this.postRng) : null;
    this.lake = new Lake(this, { weather: this.weather(), secs, films, guests: this.day > 1 ? 1 : 0, ...opts });
    return this.lake;
  }

  /** how many frames today can still spare: all of them, or a fair share of the week's film */
  get share() { const L = this.lake, n = Math.max(1, L.films - L.shot); return this.roll ? Math.max(1, Math.min(n, Math.ceil(n / Math.max(1, DAYS + 1 - this.day)))) : n; }

  /** a letter was answered */
  answer() { this.request.done = true; this.thanks = (this.thanks || 0) + this.request.pay; this.stats.letters = (this.stats.letters || 0) + 1; }

  get done() { return this.lake && this.lake.total >= this.target; }
  get lost() { return this.lake && !this.done && this.lake.over; }

  /** the day's light, counted when the target is met */
  endDay() {
    const L = this.lake, spare = Math.max(0, L.films - L.shot), frames = this.roll ? 0 : spare;
    if (this.roll) this.roll = spare + (this.day >= DAYS ? 3 : 0);     // after Sunday somebody leaves three more on the doorstep each night
    const pay = { base: INCOME.base, secs: Math.floor(L.left / INCOME.every), frames: frames * INCOME.film, extra: this.bonusLight || 0, thanks: this.thanks || 0 };
    this.bonusLight = 0; this.thanks = 0;
    pay.total = pay.base + pay.secs + pay.frames + pay.extra + pay.thanks;
    this.light += pay.total;
    this.stats.turned += L.turned;
    this.stats.forgotten += L.forgotten;
    this.openShop();
    return pay;
  }

  openShop() {
    this.shop = { rerolls: 0, forgot: false, printed: false, offers: [] };
    this.stock();
  }

  stock() {
    const r = this.shopRng, day = this.day, w = [0, 60, 26 + day * 4, 4 + day * 4];
    const kinds = [], seen = new Set();
    while (kinds.length < 3) {
      const tier = r.weighted([[1, w[1]], [2, w[2]], [3, w[3]]]), pool = SPECIALS.filter((k) => KINDS[k].tier === tier && !seen.has(k));
      if (!pool.length) continue;
      const kind = r.pick(pool);
      seen.add(kind);
      kinds.push({ type: 'thing', kind, color: r.pick(COLORS), price: PRICE[tier] });
    }
    const gear = [], have = new Set(this.gear);
    let guard = 0;
    while (gear.length < 2 && guard++ < 60) {
      const tier = r.weighted([[1, w[1]], [2, w[2] * 1.2], [3, w[3]]]), pool = Object.keys(GEAR).filter((g) => GEAR[g].tier === tier && !have.has(g));
      if (!pool.length) continue;
      const id = r.pick(pool);
      have.add(id);
      gear.push({ type: 'gear', id, price: GEAR[id].price });
    }
    this.shop.offers = [...kinds, ...gear];
  }

  get rerollPrice() { return 3 + this.shop.rerolls * 2; }
  reroll() { if (this.light < this.rerollPrice) return false; this.light -= this.rerollPrice; this.shop.rerolls++; this.stock(); return true; }

  canBuy(o) { return o && !o.sold && this.light >= o.price && (o.type !== 'gear' || this.gear.size < GEAR_SLOTS); }
  buy(o) {
    if (!this.canBuy(o)) return false;
    this.light -= o.price;
    o.sold = true;
    if (o.type === 'gear') this.gear.add(o.id); else o.card = this.add(o.kind, o.color);
    return true;
  }
  sellPrice(id) { return Math.floor(GEAR[id].price / 2); }
  sell(id) { if (!this.gear.delete(id)) return false; this.light += this.sellPrice(id); return true; }

  /** let the world forget a thing for good */
  forget(card) {
    if (this.light < this.forgetPrice || this.deck.length <= 8) return false;
    const i = this.deck.indexOf(card);
    if (i < 0) return false;
    this.light -= this.forgetPrice;
    this.forgetPrice += 2;
    this.deck.splice(i, 1);
    return true;
  }
  get printPrice() { return 12 + this.day; }
  /** print a second copy of a thing you already know */
  print(card) {
    if (this.light < this.printPrice || this.shop.printed) return false;
    this.light -= this.printPrice;
    this.shop.printed = true;
    return this.add(card.kind, card.color);
  }

  /** between two days a week fits in a short note, so a closed tab doesn't lose it */
  toJSON() {
    return {
      v: 1, seed: this.seed, camera: this.camera, day: this.day, light: this.light, photos: this.photos, nextId: this.nextId, forgetPrice: this.forgetPrice, gear: [...this.gear],
      deck: this.deck.map((c) => [c.id, c.kind, c.color, c.memo, c.shots]), plan: this.plan, stats: this.stats, lastRequest: this.lastRequest, roll: this.roll, dice: [this.rng.s, this.shopRng.s, this.postRng.s],
      shop: { rerolls: this.shop.rerolls, printed: this.shop.printed, offers: this.shop.offers.map(({ card, ...o }) => o) },
    };
  }
  static fromJSON(d) {
    if (!d || d.v !== 1 || !CAMERAS[d.camera] || !d.deck?.every((c) => KINDS[c[1]]) || !d.gear?.every((g) => GEAR[g])) return null;
    const w = new Week({ seed: d.seed, camera: d.camera });
    for (const k of ['day', 'light', 'photos', 'nextId', 'forgetPrice', 'plan', 'stats', 'lastRequest', 'roll']) if (d[k] !== undefined) w[k] = d[k];
    w.gear = new Set(d.gear);
    w.deck = d.deck.map(([id, kind, color, memo, shots]) => ({ id, kind, color, memo, shots }));
    [w.rng.s, w.shopRng.s, w.postRng.s] = d.dice;
    w.shop = { forgot: false, ...d.shop };
    return w;
  }
}
