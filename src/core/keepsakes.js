// A portable copy of Grandma's album. It never carries local settings or other game modes.
import { STORY, PAGES, LETTER, pageIndex } from './story.js';
import { COLORS } from './kinds.js';

const FORMAT = 'what-the-lake-remembers/album/1';
const endings = ['goodbye', 'together', 'remember', 'tomorrow'];
const things = new Set(STORY[pageIndex('water')].pool.map((p) => Array.isArray(p) ? p[0] : p));
export const maxAlbumBytes = 8 * 1024 * 1024;

export function albumStats(story, levels = PAGES) {
  const pages = levels.map(({ id }) => story.done[id]).filter(Boolean);
  return { pages: pages.length, prints: pages.reduce((n, d) => n + d.pics.filter(Boolean).length, 0),
    endings: endings.filter((key) => story.endings[key]).length };
}

// The current page may be new. Don't count it or locked pages as missed prints.
export function albumGaps(story) {
  return STORY.flatMap(({ id, asks }, page) => {
    const d = story.done[id];
    if (!d && !story.through && page >= story.at) return [];
    const count = asks.filter((_, i) => !d?.pics[i]).length;
    return count ? [{ page, count }] : [];
  });
}

export const backup = (story) => JSON.stringify({ format: FORMAT, story });

function check(ok) { if (!ok) throw new Error('Invalid album'); }
function note(line) { check(typeof line === 'string' && line.length <= 600); return line; }
function objects(bag) {
  check(Array.isArray(bag) && bag.length <= 3);
  return bag.map((item) => {
    check(Array.isArray(item) && item.length === 2 && things.has(item[0]) && COLORS.includes(item[1]));
    return [item[0], item[1]];
  });
}

// Accept only the game's own fields, bundled objects and embedded JPEG prints.
export function readAlbum(text) {
  check(typeof text === 'string' && text.length <= maxAlbumBytes);
  const { format, story: a } = JSON.parse(text);
  check(format === FORMAT && a && Number.isInteger(a.at) && STORY[a.at] && a.done && typeof a.done === 'object');
  check(!Array.isArray(a.done) && Object.keys(a.done).every((id) => pageIndex(id) >= 0));
  check(['through', 'both', 'told'].every((key) => typeof a[key] === 'boolean'));
  check(a.answer === null || (typeof a.answer === 'string' && Object.hasOwn(LETTER, a.answer)));
  check(a.ending === null || endings.includes(a.ending));
  const done = {}, found = {};
  for (const key of endings) if (a.endings?.[key] === true || a.ending === key) found[key] = true;
  for (const { id, asks } of PAGES) {
    if (!Object.hasOwn(a.done, id)) continue;
    const d = a.done[id];
    check(d && Array.isArray(d.pics) && d.pics.length === asks.length && Array.isArray(d.lines) && d.lines.length === asks.length);
    check(d.after == null || (Array.isArray(d.after) && d.after.length === asks.length));
    for (const src of d.pics) {
      if (src === null) continue;
      check(typeof src === 'string' && src.length <= 512000 && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(src));
    }
    done[id] = { pics: d.pics, lines: d.lines.map(note), after: asks.map((_, i) => note(d.after?.[i] ?? '')) };
  }
  check(Object.keys(done).length);
  return { done, at: a.at, through: a.through, both: a.both, told: a.told, answer: a.answer, ending: a.ending,
    kept: a.kept == null ? null : objects(a.kept), packed: objects(a.packed || []), endings: found };
}

// Empty spaces on a retake or a merge don't punch holes in a finished page.
export function fillBlanks(page, spare) {
  if (!spare) return page;
  if (!page) return spare;
  const from = (i) => !page.pics[i] && spare.pics[i] ? spare : page;
  return {
    pics: page.pics.map((_, i) => from(i).pics[i]),
    lines: page.lines.map((_, i) => from(i).lines[i]),
    after: page.pics.map((_, i) => from(i).after?.[i] || ''),
  };
}

export function mergeAlbum(local, incoming) {
  const done = { ...local.done };
  for (const [id, page] of Object.entries(incoming.done)) done[id] = fillBlanks(done[id], page);
  return { ...local, told: local.told || incoming.told, through: local.through || incoming.through, at: Math.max(local.at, incoming.at), done,
    endings: { ...incoming.endings, ...local.endings }, ending: local.ending || incoming.ending,
    both: local.ending ? local.both : incoming.both, kept: local.kept || incoming.kept, answer: local.answer || incoming.answer,
    packed: local.packed.length ? local.packed : incoming.packed };
}
