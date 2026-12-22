// Every screen that isn't the lake itself: title, day card, darkroom, sheets, endings.
import { el, $, fill, restart } from './dom.js';
import { GEAR_ICON, WEATHER_ICON, UI_ICON } from './icons.js';
import { T, lang, num, thingName, kindName, kindRule, gearName, gearRule } from './i18n.js';
import { KINDS, GEAR, GEAR_SLOTS, CAMERAS, WEATHER } from '../core/kinds.js';
import { DAYS } from '../core/week.js';
import { save, keep, wipe, today, loadWeek } from '../save.js';
import { holiday } from '../core/daily.js';
import { drawAlbum, saveCanvas, save as saveFile, copy, squares, encode } from '../album.js';
import { shoot, filmType } from '../film.js';
import { noteArt } from './hud.js';

const icon = (html) => el('span', { html });

export class Screens {
  constructor(game) { this.g = game; this.hud = game.hud; }

  /* title ------------------------------------------------------------------- */
  title() {
    const t = T(), g = this.g, u = t.ui;
    const cams = Object.keys(CAMERAS), open = cams.filter((c) => save.unlocked[c]), old = loadWeek();
    const s = el('div.screen.title', { 'aria-label': t.title },
      el('h1', { text: t.title }),
      el('div.corner-r',
        window.host?.button?.() ?? null,
        el('button.round.tongue', { text: lang.id === 'zh' ? 'EN' : '中', 'aria-label': u.language, title: u.language, onclick: () => { lang.id = lang.id === 'zh' ? 'en' : 'zh'; save.set.lang = lang.id; keep(); g.applySettings(); g.refreshTitle(); } }),
        el('button.round', { html: UI_ICON.book, 'aria-label': u.book, title: u.book, onclick: () => this.guide() }),
        el('button.round', { html: UI_ICON.gear, 'aria-label': u.settings, title: u.settings, onclick: () => this.settings() })),
      el('p.line', { text: t.tagline }),
      open.length > 1 && el('div.cams', { role: 'group', 'aria-label': u.camera }, cams.map((c) => el('button.cam', { 'aria-pressed': String(save.camera === c), disabled: !save.unlocked[c], title: save.unlocked[c] ? t.cameras[c][1] : t.cameras[c][2], onclick: (e) => { save.camera = c; keep(); for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); this.hud.toast(t.cameras[c][1]); g.sound.play('wood', { gain: 0.4 }); } }, t.cameras[c][0]))),
      el('div.row',
        old ? el('button.btn.main', { onclick: () => g.resumeWeek() }, u.resumeWeek(old.week.day + 1 <= DAYS ? t.days[old.week.day + 1] : t.dayN(old.week.day + 1))) : el('button.btn.main', { onclick: () => g.startWeek() }, u.start),
        old && el('button.btn', { onclick: () => g.startWeek() }, u.week),
        el('button.btn', { onclick: () => this.daily() }, `${u.daily} ${today()}`, holiday(today()) && el('span.fest', { text: t.holidays[holiday(today())][0] })),
        el('button.btn', { onclick: () => g.startStroll() }, u.stroll)),
      g.look.touch && 'DeviceOrientationEvent' in window && window.isSecureContext && el('button.cam.stand', { 'aria-pressed': String(!!g.look.gyro), onclick: async (e) => { const b = e.currentTarget, on = !g.look.gyro; const ok = await g.setGyro(on); b.setAttribute('aria-pressed', String(!!g.look.gyro)); this.hud.toast(on ? (ok ? u.standOn : u.standNo) : u.lookTouch); } }, icon(UI_ICON.turn), u.stand),
      el('p.credit', { text: u.credit }));
    if (save.best) $('.row', s).append(el('span.line', { text: u.bestEver(num(save.best)), style: { fontSize: '17px' } }));
    return this.hud.screen(s);
  }

  /* the card before a day ------------------------------------------------------ */
  dawn(week, onGo, mail) {
    const t = T(), d = week.day, w = week.weather(), W = t.weather[w];
    const line = d <= DAYS ? [t.diary, t.diary2, t.diary3][(Math.max(1, save.runs) - 1) % 3][d] : t.diaryMore[(d - DAYS - 1) % t.diaryMore.length];
    const s = el('div.screen.dawn', { onclick: () => onGo() },
      el('h2', { text: d <= DAYS ? t.days[d] : t.dayN(d) }),
      el('p.hand', { text: line }),
      el('div.facts', el('div', t.ui.target, el('b', { text: num(week.target) }), t.ui.pts), el('div', icon(UI_ICON.film), `${week.lake.films}`), el('div', icon(WEATHER_ICON[w]), W[0])),
      W[1] && el('p.alarm', { text: W[1] }),
      mail && el('div.letter', el('p.hand', { text: mail.say }), el('div.art', noteArt(mail), el('b', `+${week.request.pay}`, icon(UI_ICON.light)))),
      el('p.go', { text: this.g.look.touch ? t.ui.wakeTouch : t.ui.wake }));
    return this.hud.screen(s);
  }

  /* wages ------------------------------------------------------------------------ */
  pay(pay, done) {
    const u = T().ui, rows = [[u.wage, pay.base], [u.leftover, pay.secs], [u.frames, pay.frames], [u.vending, pay.extra], [u.letterPay, pay.thanks]].filter((r) => r[1]);
    const s = el('div.pay', el('h2', { text: u.enough }), rows.map(([a, b], i) => el('div', { style: { animationDelay: `${0.25 + i * 0.16}s` } }, a, el('b', { text: `+${b}` }))),
      el('div.tot', { style: { animationDelay: `${0.35 + rows.length * 0.16}s` } }, u.light, el('b', { text: `+${pay.total}` })));
    this.hud.over.append(s);
    done(rows.length);
    return () => s.remove();
  }

  /* darkroom ---------------------------------------------------------------------- */
  darkroom() {
    const g = this.g, week = g.week, t = T(), u = t.ui, tomorrow = week.day + 1;
    const purse = el('div.purse'), cards = el('div.cards'), foot = el('div.cards-foot'), pockets = el('div.pockets'), tools = el('div.tools'), deckHead = el('h3');
    const paint = (bump) => {
      fill(purse, icon(UI_ICON.light), num(week.light), el('small', { text: u.light }));
      if (bump) restart(purse, 'bump');
      fill(cards, week.shop.offers.map((o) => this.offer(o, () => {
        if (o.sold) return;
        if (o.type === 'gear' && week.gear.size >= GEAR_SLOTS) { this.hud.toast(u.full); g.sound.play('no', { gain: 0.5 }); return; }
        if (!week.buy(o)) { this.hud.toast(u.poor); g.sound.play('no', { gain: 0.5 }); restart(purse, 'bump'); return; }
        g.keepWeek();
        if (o.type === 'gear') { save.seenGear[o.id] = 1; g.sound.play('wind', { gain: 0.6 }); g.sound.bonus(1); } else { save.seenKinds[o.kind] = 1; g.sound.play('plop', { gain: 0.5 }); g.sound.enter(o.kind, o.color, 0); }
        keep();
        paint(true);
      })));
      fill(foot, el('p.sub', { text: u.offerHint }), el('button.btn.ghost', { disabled: week.light < week.rerollPrice, onclick: () => { if (week.reroll()) { g.sound.play('swish', { gain: 0.5 }); paint(true); g.keepWeek(); } } }, u.reroll, el('span.price', { text: week.rerollPrice })));
      const gear = [...week.gear];
      fill(pockets, gear.map((id) => { const p = el('button.pocket', { 'aria-label': gearName(id), onclick: () => { for (const q of pockets.children) if (q !== p) q.classList.remove('show'); p.classList.toggle('show'); } }, icon(GEAR_ICON[id]), el('span.tip', { style: { pointerEvents: 'auto' } }, el('b', { text: gearName(id) }), gearRule(id), el('span', { role: 'button', style: { display: 'inline-block', marginTop: '8px', padding: '6px 14px', borderRadius: '16px', background: 'var(--ink)', color: '#fff' }, onclick: (e) => { e.stopPropagation(); week.sell(id); g.sound.play('drip', { gain: 0.6 }); paint(true); g.keepWeek(); }, text: `${u.sell} +${week.sellPrice(id)}` }))); return p; }),
        Array.from({ length: GEAR_SLOTS - gear.length }, () => el('div.pocket.empty', { title: u.free })));
      deckHead.textContent = `${u.deck} ${week.deck.length}`;
      fill(tools, el('button.btn.ghost', { onclick: () => this.deck(paint) }, u.look),
        el('button.btn.ghost', { disabled: week.light < week.forgetPrice || week.deck.length <= 8, onclick: () => this.deck(paint, 'forget') }, u.forget, el('span.price', { text: week.forgetPrice })),
        el('button.btn.ghost', { disabled: week.light < week.printPrice || week.shop.printed, onclick: () => this.deck(paint, 'print') }, u.print, el('span.price', { text: week.printPrice })));
    };
    paint();
    const cal = el('div.week', Array.from({ length: DAYS }, (_, i) => { const d = i + 1, w = week.weather(d); return el(`div${d <= week.day ? '.past' : d === tomorrow ? '.now' : ''}`, { title: `${t.days[d]} ${t.weather[w][0]}` }, (lang.id === 'zh' ? t.days[d].slice(1) : t.days[d].slice(0, 2)), icon(WEATHER_ICON[w])); }));
    const specials = Array.from({ length: DAYS }, (_, i) => i + 1).filter((d) => d > week.day && week.weather(d) !== 'clear').slice(0, 1), w2 = week.weather(tomorrow);
    const warnDay = tomorrow > DAYS ? (w2 !== 'clear' ? tomorrow : 0) : specials[0];
    const s = el('div.screen.dark', el('div.wrap',
      el('header', el('button.home', { onclick: () => g.toTitle(), 'aria-label': u.quit, title: u.quit, html: UI_ICON.left }), el('h2', { text: u.darkroom }), purse),
      el('div.line-up', g.dayPhotos.map((p) => el('div.print.hung', el('img', { src: p.url, alt: p.caption }), el('div.cap.hand', el('span', { text: p.caption }), el('b', { text: num(p.total) }))))),
      el('div.offers', el('h3', { text: u.offers }), cards, foot),
      el('div.side', el('div.need', el('h3', { text: u.nextTarget }), el('b', { text: num(week.targetFor(tomorrow)) })), el('div', tomorrow <= DAYS && el('h3', { text: u.forecast }), tomorrow <= DAYS && cal, warnDay ? el('p.warn', el('b', `${warnDay <= DAYS ? t.days[warnDay] : t.dayN(warnDay)} ${t.weather[week.weather(warnDay)][0]}`), el('br'), t.weather[week.weather(warnDay)][1]) : null)),
      el('div.bench', el('div', el('h3', { text: u.pockets }), pockets), el('div', deckHead, tools), el('button.btn.main', { onclick: () => g.nextDay() }, u.next))));
    return this.hud.screen(s);
  }

  offer(o, onclick) {
    const g = this.g, gear = o.type === 'gear', poor = g.week.light < o.price;
    return el(`button.offer${gear ? '.lens' : ''}${poor ? '.poor' : ''}${o.sold ? '.sold' : ''}`, { onclick },
      el('div.pic', gear ? icon(GEAR_ICON[o.id]) : el('img', { src: g.icon(o.kind, o.color), alt: '' })),
      el('b', { text: gear ? gearName(o.id) : thingName(o.kind, o.color) }), el('p', { text: gear ? gearRule(o.id) : kindRule(o.kind) }), el('span.price', { text: o.price }));
  }

  sheet(...kids) {
    const last = typeof kids[kids.length - 1] === 'function' ? kids.pop() : null;
    const close = () => { last?.(); s.remove(); removeEventListener('keydown', esc, true); this.g.sound.play('wood', { gain: 0.3 }); };
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const s = el('div.screen.sheet', { onclick: (e) => { if (e.target === s) close(); } }, ...kids);
    addEventListener('keydown', esc, true);
    this.hud.screens.append(s);
    return close;
  }

  /** everything the world remembers; also where things are forgotten or printed */
  deck(after, action) {
    const g = this.g, week = g.week, u = T().ui;
    let close = () => {};
    const order = Object.keys(KINDS), list = [...week.deck].sort((a, b) => (KINDS[b.kind].tier - KINDS[a.kind].tier) || order.indexOf(a.kind) - order.indexOf(b.kind) || a.color.localeCompare(b.color));
    const item = (c) => el(action ? 'button.item' : 'div.item', {
      title: kindRule(c.kind), onclick: action && (() => {
        const ok = action === 'forget' ? week.forget(c) : week.print(c);
        if (!ok) { g.sound.play('no', { gain: 0.5 }); return; }
        g.sound.play(action === 'forget' ? 'splash' : 'wind', { gain: 0.45 });
        close(); after?.(true); g.keepWeek();
      }),
    }, el('img', { src: g.icon(c.kind, c.color), alt: '', loading: 'lazy' }), thingName(c.kind, c.color), el('small', { text: u.shots(c.shots) }));
    close = this.sheet(el('div.panel', el('header', el('div', el('h2', { text: action === 'forget' ? u.forget : action === 'print' ? u.print : `${u.deck} ${list.length}` }), action && el('p', { text: action === 'forget' ? u.forgetHint : u.printHint })), el('button.x', { html: UI_ICON.close, 'aria-label': u.close, onclick: () => close() })), el('div.scroll', el('div.grid', list.map(item)))));
  }

  async guide() {
    await this.g.whole();
    const g = this.g, t = T(), u = t.ui;
    let close = () => {};
    const kinds = Object.keys(KINDS).map((k) => { const seen = save.seenKinds[k]; return el(`div.item${seen ? '' : '.un'}`, el('img', { src: g.icon(k, k === 'eye' || k === 'shadow' ? 'black' : k === 'photographer' ? 'yellow' : 'blue'), alt: '', loading: 'lazy' }), el('b', { text: seen ? kindName(k) : u.unseen }), seen && el('small', { text: kindRule(k) })); });
    const gears = Object.keys(GEAR).map((k) => { const seen = save.seenGear[k]; return el(`div.item${seen ? '' : '.un'}`, el('div.lensy', { html: GEAR_ICON[k] }), el('b', { text: seen ? gearName(k) : u.unseen }), seen && el('small', { text: gearRule(k) })); });
    close = this.sheet(el('div.panel.guide', el('header', el('div', el('h2', { text: u.book }), el('p', { text: u.linkRule })), el('button.x', { html: UI_ICON.close, 'aria-label': u.close, onclick: () => close() })), el('div.scroll', el('h3', { text: `${u.things} ${Object.keys(KINDS).filter((k) => save.seenKinds[k]).length}/${Object.keys(KINDS).length}` }), el('div.grid', kinds), el('h3', { text: `${u.lenses} ${Object.keys(GEAR).filter((k) => save.seenGear[k]).length}/${Object.keys(GEAR).length}` }), el('div.grid', gears))));
  }

  settings(inGame, news) {
    const g = this.g, u = T().ui, S = save.set;
    let close = () => {}, sure = false, leaving = false;                 // however the sheet is closed, the game goes on
    const pair = (label, key, opts, on) => { const box = el('div.opts'); const paint = () => fill(box, opts.map(([v, name]) => el('button', { 'aria-pressed': String((key === 'lang' ? lang.id : S[key]) === v), onclick: () => { S[key] = v; keep(); on?.(v); paint(); g.sound.play('wood', { gain: 0.35 }); } }, name))); paint(); return el('div.set', label, box); };
    const onoff = [[true, u.on], [false, u.off]];
    const fullscreen = () => { const box = el('div.opts'), paint = () => fill(box, onoff.map(([v, name]) => el('button', { 'aria-pressed': String(!!document.fullscreenElement === v), onclick: async () => { try { await (v ? document.documentElement.requestFullscreen({ navigationUI: 'hide' }) : document.exitFullscreen()); } catch { /* not here */ } paint(); } }, name))); paint(); return el('div.set', u.full, box); };
    close = this.sheet(el('div.panel.small', el('header', el('h2', { text: inGame ? u.pause : u.settings }), el('button.x', { html: UI_ICON.close, 'aria-label': u.close, onclick: () => close() })), el('div.scroll',
      news && el('p.news', { text: news }),
      inGame && el('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', margin: '4px 0 14px' } }, el('button.btn.main', { onclick: () => close() }, u.resumeGame), el('button.btn.light', { style: { background: '#e8e5ec' }, onclick: () => { leaving = true; close(); g.toTitle(); } }, u.quit)),
      pair(u.music, 'music', onoff, () => g.applySettings()), pair(u.sound, 'sfx', onoff, () => g.applySettings()),
      el('div.set', u.sens, el('input', { type: 'range', min: 0.4, max: 2.2, step: 0.1, value: S.sens, 'aria-label': u.sens, oninput: (e) => { S.sens = +e.target.value; keep(); } })),
      'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches && pair(u.gyro, 'gyro', onoff, (v) => g.setGyro(v)),
      document.fullscreenEnabled && fullscreen(u),
      pair(u.motion, 'calm', onoff),
      pair(u.language, 'lang', [['zh', '中文'], ['en', 'English']], (v) => { lang.id = v; g.applySettings(); close(); if (!inGame) g.refreshTitle(); }),
      !inGame && el('div.set', el('button', { style: { color: '#b3261e', minHeight: '44px' }, onclick: (e) => { if (!sure) { sure = true; e.currentTarget.textContent = u.resetSure; return; } wipe(); close(); g.refreshTitle(); } }, u.reset)))), () => { if (!leaving) inGame?.(); });
  }

  /* endings ------------------------------------------------------------------------ */
  end({ win, week, photos, record, short, gifts = [] }) {
    const g = this.g, t = T(), u = t.ui, S = week.stats, turns = Math.max(1, Math.round(S.turned / (Math.PI * 2)));
    const stat = u.stats(num(turns), num(S.forgotten), num(photos.length)) + (S.letters ? u.answered(S.letters) : ''), img = el('img.album', { alt: '' }), where = week.day <= DAYS ? t.days[week.day] : t.dayN(week.day);
    const s = el('div.screen.end', el('div.wrap', img, el('div',
      el('h2', { text: win ? u.win : u.lose }), !win && el('p', { text: u.loseSub(num(short)), style: { fontSize: '19px', marginTop: '8px' } }), el('p.hand', { text: win ? u.winNote : u.loseNote }),
      el('div.points', num(S.score), el('small', { text: `${u.score}, ${u.reached(where)}` }), record && el('span.newrec', { text: u.record })), el('p.stat', { text: stat }), gifts.map((id) => el('p.unlock', el('b', { text: u.newCamera(t.cameras[id][0]) }), t.cameras[id][1])),
      el('div.row', el('button.btn.main', { onclick: () => g.startWeek() }, u.again), win && el('button.btn.light', { onclick: () => g.keepGoing() }, u.endless)),
      el('div.row', photos.length && filmType() ? el('button.btn.light', { onclick: (e) => this.film(photos, e.currentTarget) }, icon(UI_ICON.play), u.film) : null, el('button.btn.ghost', { onclick: () => this.saveAlbum() }, u.saveAlbum), el('button.btn.ghost', { onclick: () => this.shareText(week, photos, where) }, u.copyText), photos.length ? el('button.btn.ghost', { onclick: () => this.shareLink([...photos].sort((a, b) => b.total - a.total)[0]) }, u.copyLink) : null, el('button.btn.ghost', { onclick: () => g.toTitle() }, u.quit)))));
    this.hud.screen(s);
    drawAlbum({ photos, score: S.score, head: win ? u.win : `${where}, ${u.lose}`, stats: stat, foot: g.address() }).then((c) => { this.album = c; img.src = c.toDataURL('image/jpeg', 0.9); });
  }

  async saveAlbum() { const u = T().ui; if (!this.album) return; const r = await saveCanvas(this.album, 'lake-believe.jpg'); this.hud.toast(r === 'no' ? u.cantSave : u.saved); }
  async shareLink(p) { const u = T().ui; const ok = await copy(this.g.address(encode(p), true)); this.hud.toast(ok ? u.linkCopied : u.cantSave); }
  async shareText(week, photos, where) {
    const t = T(), top = [...photos].sort((a, b) => b.total - a.total).slice(0, 4);
    const ok = await copy(`${t.title}\n${where}  ${num(week.stats.score)}\n${top.map((p) => `${squares(p)} ${num(p.total)}`).join('\n')}\n${this.g.address('', true)}`);
    this.hud.toast(ok ? t.ui.copied : t.ui.cantSave);
  }

  /** the week as a film: watch it while it is being recorded, then keep it */
  async film(photos, button) {
    const g = this.g, u = T().ui;
    if (!filmType() || !photos.length || !this.album) { this.hud.toast(u.filmNo); return; }
    if (button.disabled) return;
    button.disabled = true;
    const film = await g.makeFilm(photos, this.album), bar = el('i'), row = el('div.row', el('p', { text: u.filmMaking })), stage = el('div.reel', film.canvas);
    let job = null, url = '';
    button.disabled = false;
    g.filming = true;
    const hide = () => document.hidden && close();
    const close = this.sheet(el('div.film', el('button.round', { html: UI_ICON.close, 'aria-label': u.close, onclick: () => close() }), stage, el('div.bar', bar), row), () => { g.filming = false; document.removeEventListener('visibilitychange', hide); job?.stop(); if (url) setTimeout(() => URL.revokeObjectURL(url), 5000); });
    document.addEventListener('visibilitychange', hide);
    job = shoot(film, g.sound, (k) => { bar.style.width = `${k * 100}%`; });
    const out = await job.done;
    document.removeEventListener('visibilitychange', hide);
    g.filming = false;
    if (!out) return;
    url = URL.createObjectURL(out.blob);
    this.lastFilm = out;
    film.draw(film.albumAt + 2.2);
    fill(row, el('button.btn.main', { onclick: async () => { const r = await saveFile(out.blob, `lake-believe.${out.ext}`); if (r !== 'cancel') this.hud.toast(r === 'no' ? u.cantSaveFilm : u.saved); } }, u.filmSave),
      el('button.btn', { onclick: () => { const v = $('video', stage) || el('video', { src: url, controls: true, playsinline: true, loop: true }); fill(stage, v); v.currentTime = 0; v.play().catch(() => {}); } }, u.filmAgain));
  }

  /* the daily lake ------------------------------------------------------------------- */
  async daily() {
    await this.g.whole();
    const g = this.g, t = T(), u = t.ui, n = today(), had = save.daily[n], cfg = g.dailyConfig(n);
    let close = () => {};
    const w = t.weather[cfg.weather];
    close = this.sheet(el('div.panel', { style: { width: 'min(620px, 100%)' } }, el('header', el('div', el('h2', { text: u.dailyTitle(n) }), cfg.id && el('p.festline', el('b', t.holidays[cfg.id][0]), t.holidays[cfg.id][1]), el('p', { text: u.dailySub(Math.round(60 * (WEATHER[cfg.weather].secs || 1))) })), el('button.x', { html: UI_ICON.close, 'aria-label': u.close, onclick: () => close() })), el('div.scroll',
      el('div.grid', { style: { gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))' } }, cfg.kinds.map(([k, c]) => el('div.item', { title: kindRule(k) }, el('img', { src: g.icon(k, c), alt: '' }), thingName(k, c)))),
      el('div', { style: { display: 'flex', gap: '12px', flexWrap: 'wrap', margin: '16px 0 4px', alignItems: 'center' } }, cfg.gear.map((id) => el('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', flex: '1 1 240px' } }, el('span', { html: GEAR_ICON[id], style: { fontSize: '27px', width: '46px', height: '46px', borderRadius: '50%', background: 'var(--ink)', color: '#fff', display: 'grid', placeItems: 'center', flex: 'none' } }), el('div', el('b', { text: gearName(id), style: { display: 'block' } }), el('small', { text: gearRule(id) })))), cfg.weather !== 'clear' && el('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', flex: '1 1 240px' } }, el('span', { html: WEATHER_ICON[cfg.weather], style: { fontSize: '27px', width: '46px', height: '46px', borderRadius: '50%', background: 'var(--yellow)', display: 'grid', placeItems: 'center', flex: 'none' } }), el('div', el('b', { text: w[0], style: { display: 'block' } }), el('small', { text: w[1] })))),
      had && el('p', { style: { margin: '12px 0 0', fontWeight: 800 } }, `${u.dailyDone}. ${u.yourBest} ${num(had.score)}`),
      el('div', { style: { display: 'flex', gap: '10px', marginTop: '18px', flexWrap: 'wrap' } }, el('button.btn.main', { onclick: () => { close(); g.startDaily(!!had); } }, had ? u.dailyAgain : u.dailyGo), had?.text && el('button.btn.light', { style: { background: '#e8e5ec' }, onclick: async () => this.hud.toast((await copy(had.text)) ? u.copied : u.cantSave) }, u.copyText)))));
  }

  dailyEnd({ n, score, photos, practice }) {
    const g = this.g, t = T(), u = t.ui, rows = photos.map((p) => `${squares(p)} ${num(p.total)}`).join('\n'), text = `${t.title}\n${u.dailyTitle(n)}  ${num(score)}\n${rows}\n${g.address('', true)}`, img = el('img.album', { alt: '' });
    if (!practice) { save.daily = { [n]: { score, text } }; keep(); }
    const s = el('div.screen.end', el('div.wrap', img, el('div', el('h2', { text: u.dailyTitle(n) }), el('div.points', { style: { marginTop: '14px' } }, num(score)), el('div.grid-emoji', { text: photos.map(squares).join('\n') }),
      el('div.row', el('button.btn.main', { onclick: async () => this.hud.toast((await copy(text)) ? u.copied : u.cantSave) }, u.copyText), el('button.btn.light', { onclick: () => this.saveAlbum() }, u.saveAlbum)),
      el('div.row', photos.length && filmType() ? el('button.btn.ghost', { onclick: (e) => this.film(photos, e.currentTarget) }, icon(UI_ICON.play), u.film) : null, el('button.btn.ghost', { onclick: () => g.startDaily(true) }, u.dailyAgain), photos.length ? el('button.btn.ghost', { onclick: () => this.shareLink([...photos].sort((a, b) => b.total - a.total)[0]) }, u.copyLink) : null, el('button.btn.ghost', { onclick: () => g.toTitle() }, u.quit)))));
    this.hud.screen(s);
    drawAlbum({ photos, score, head: u.dailyTitle(n) + (holiday(n) ? `  ${t.holidays[holiday(n)][0]}` : ''), stats: t.tagline, foot: g.address() }).then((c) => { this.album = c; img.src = c.toDataURL('image/jpeg', 0.9); });
  }

  /* just wandering ---------------------------------------------------------------------- */
  stroll(state, snap) {
    const g = this.g, u = T().ui;
    const s = el('div.screen.stroll-ui', { style: { pointerEvents: 'none' } },
      el('button.round', { html: UI_ICON.close, 'aria-label': u.quit, style: { left: 'calc(20px + var(--sal))', top: 'calc(20px + var(--sat))' }, onclick: () => g.toTitle() }),
      el('div.dock', el('label', u.time, el('input', { type: 'range', min: 0, max: 1.25, step: 0.005, value: state.t, oninput: (e) => { state.t = +e.target.value; } })), el('button.snap', { 'aria-label': u.photo, onclick: snap })));
    return this.hud.screen(s);
  }
  keepsake(p) {
    const u = T().ui;
    let close = () => {};
    close = this.sheet(el('div', { style: { display: 'grid', gap: '16px', justifyItems: 'center', width: 'min(760px, 100%)' } }, el('div.print', { style: { maxWidth: '100%' } }, el('img', { src: p.url, alt: p.caption, style: { pointerEvents: 'auto', maxHeight: 'calc(64vh / var(--u))', width: 'auto', maxWidth: '100%', margin: '0 auto' } }), el('div.cap.hand', el('span', { text: p.caption }))),
      el('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' } }, el('button.btn.light', { onclick: async () => { const im = new Image(); im.src = p.url; await im.decode(); const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; c.getContext('2d').drawImage(im, 0, 0); const r = await saveCanvas(c, 'lake.jpg'); this.hud.toast(r === 'no' ? u.cantSave : u.saved); } }, u.savePhoto), el('button.btn.light', { onclick: () => this.shareLink(p) }, u.copyLink), el('button.btn', { onclick: () => close() }, u.back))));
  }

  viewer(p) {
    const g = this.g, u = T().ui;
    return this.hud.screen(el('div.screen.viewer', el('div.box', el('h2', { text: u.viewTitle }), el('p', { text: u.viewSub(num(p.total)) }), el('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' } }, el('button.btn.main', { onclick: () => { g.clearHash(); g.startWeek(); } }, u.viewGo), el('button.btn.light', { onclick: () => { g.clearHash(); g.toTitle(); } }, T().title)))));
  }
}
