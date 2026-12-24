// What the browser remembers between visits. Everything still works if it remembers nothing.
import { dayNumber } from './core/daily.js';

const KEY = 'lake-believe.v1';
const fresh = () => ({ runs: 0, wins: 0, best: 0, bestPhoto: 0, bestDay: 0, letters: 0, tutored: false, seenKinds: {}, seenGear: {}, camera: 'simple', unlocked: { simple: true }, daily: {}, walk: { at: 0, done: {} }, village: { told: false, done: {}, pos: null, tips: {}, heard: {}, crossed: false }, story: { told: false, at: 0, done: {}, kept: null, packed: [], ending: null, endings: {}, answer: null, both: false, through: false }, same: {}, stay: { best: 0, rolls: 0, all: 0, seen: {}, tips: 0 }, where: { days: {}, n: 0, seen: [], tips: {} }, say: {}, sayTold: false, walkTold: false, zoomTold: false, framed: false, set: { music: true, sfx: true, chatter: true, guide: true, sens: 1, inertia: 0.3, grid: false, lang: null, calm: false, gyro: false } });
export const save = fresh();
try {
  const d = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (d) for (const k in save) if (d[k] !== undefined) save[k] = typeof save[k] === 'object' && save[k] ? Object.assign(save[k], d[k]) : d[k];
} catch { /* private window */ }
// Older albums ended on the shore. A finished camera handoff, even with blank
// prints, means the player could deliberately have skipped the shore decision.
if (save.story.through && !save.story.ending && save.story.done.shore && !save.story.done.herturn) {
  save.story.ending = save.story.both ? 'together' : 'goodbye';
  save.story.endings[save.story.ending] = true;
}
export let storageFull = false;
function write(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
}
/** somebody is in the village who isn't walking through their own story: `save.village` is theirs for as long as that takes, and what gets written down is still the real one */
export const guest = { own: null };
export function visit(v) { guest.own ||= save.village; save.village = v; }
export function home() { if (guest.own) save.village = guest.own; guest.own = null; }
export function keep() { storageFull = !write(guest.own ? { ...save, village: guest.own } : save); return !storageFull; }

// Import is atomic. If there's no space the player can still open the previous album.
export function installAlbum(story) {
  if (!write({ ...save, ...(guest.own ? { village: guest.own } : {}), story })) return false;
  save.story = story;
  storageFull = false;
  return true;
}

// a week in progress, kept in the darkroom between two days
const WEEK = 'lake-believe.week';
export function keepWeek(d) {
  for (const photos of [d.photos, d.photos.slice(-8), []]) { try { localStorage.setItem(WEEK, JSON.stringify({ ...d, photos })); return; } catch { /* full: keep fewer pictures */ } }
}
export function loadWeek() { try { return JSON.parse(localStorage.getItem(WEEK) || 'null'); } catch { return null; } }
export function dropWeek() { try { localStorage.removeItem(WEEK); } catch { /* fine */ } }

export function wipe() { guest.own = null; const lang = save.set.lang; for (const k in save) delete save[k]; Object.assign(save, fresh()); save.set.lang = lang; keep(); dropWeek(); }
export function see(kind) { if (save.seenKinds[kind]) return false; save.seenKinds[kind] = 1; return true; }

/** the number of today's lake */
export const today = () => dayNumber();
