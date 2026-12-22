import test from 'node:test';
import assert from 'node:assert/strict';
import { albumStats, backup, fillBlanks, mergeAlbum, readAlbum } from '../src/core/keepsakes.js';
import { save, installAlbum, keep, storageFull } from '../src/save.js';
import { STORY } from '../src/core/story.js';

const photo = 'data:image/jpeg;base64,/9j/AA==';
const page = (pics) => ({ pics, lines: pics.map((p, i) => p ? 'Q' + i : ''), after: pics.map((p, i) => p ? 'A' + i : '') });
const fresh = () => ({ ...structuredClone(save.story), told: true, at: 1, done: { chair: page([photo, null, photo]) } });

test('a whole album can move to another device with choices and handwritten notes', () => {
  const story = { ...fresh(), at: 13, through: true, kept: [['hen', 'white']], packed: [['clock', 'red'], ['radio', 'blue'], ['cat', 'yellow']],
    answer: 'moon', ending: 'remember', endings: { together: true, remember: true } };
  for (const l of STORY) story.done[l.id] = page(l.asks.map(() => photo));
  const incoming = readAlbum(backup(story));
  assert.deepEqual(mergeAlbum(save.story, incoming), story);
  assert.deepEqual(albumStats(incoming), { pages: 14, prints: 40, endings: 2 });
});

test('imports keep local choices, fill gaps and combine endings without modifying either source', () => {
  const local = { ...fresh(), answer: 'boat', ending: 'tomorrow', endings: { tomorrow: true } };
  const incoming = { ...fresh(), answer: 'home', ending: 'together', endings: { together: true }, at: 7 };
  incoming.done.chair = page([null, photo, photo]);
  incoming.done.chair.after[2] = 'A retake';
  const next = mergeAlbum(local, incoming);
  assert.deepEqual(next.done.chair, page([photo, photo, photo]));
  assert.deepEqual(next.endings, { tomorrow: true, together: true });
  assert.equal(next.answer, 'boat'); assert.equal(next.at, 7);
  assert.deepEqual(local.done.chair.pics, [photo, null, photo]);
  assert.equal(incoming.done.chair.after[2], 'A retake');
  assert.deepEqual(mergeAlbum(next, incoming), next);
});

test('retakes preserve the previous print and note when a request is skipped', () => {
  const first = page([photo, photo, null]), second = page([photo, null, photo]);
  second.after[0] = 'New one';
  const saved = fillBlanks(second, first);
  assert.deepEqual(saved.pics, [photo, photo, photo]);
  assert.deepEqual(saved.after, ['New one', 'A1', 'A2']);
});

test('damaged, foreign or unsupported album files cannot add pages or remote images', () => {
  for (const source of ['', '{}', 'null', '[]', JSON.stringify(fresh())]) assert.throws(() => readAlbum(source));
  for (const change of [
    { at: 93 }, { answer: 'toString' }, { through: 'true' }, { packed: [['shoe', 'blue']] },
    { ending: 'unknown' }, { done: { surprise: page([photo]) } }, { done: { chair: page(['https://example.org/img', null, null]) } },
    { done: { chair: page([null]) } }, { done: { chair: { pics: [null, null, null], lines: ['a', 1, 'b'] } } },
  ]) assert.throws(() => readAlbum(backup({ ...fresh(), ...change })));
});

test('a full browser keeps the old album and signals failed saves until a write succeeds', (t) => {
  const before = globalThis.localStorage, current = save.story;
  t.after(() => { save.story = current; if (before === undefined) delete globalThis.localStorage; else globalThis.localStorage = before; });
  globalThis.localStorage = { setItem: () => { throw Error('quota'); } };
  assert.equal(keep(), false); assert.equal(storageFull, true);
  assert.equal(installAlbum(fresh()), false); assert.equal(save.story, current);
  let saved;
  globalThis.localStorage = { setItem: (key, value) => { saved = JSON.parse(value); } };
  const next = fresh();
  assert.equal(installAlbum(next), true); assert.equal(storageFull, false);
  assert.deepEqual(saved.story, next);
  assert.deepEqual(saved.set, save.set);
});
