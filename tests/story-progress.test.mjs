import test from 'node:test';
import assert from 'node:assert/strict';
import { Story } from '../src/story.js';
import { pageFor, pageIndex } from '../src/core/story.js';
import { lastLetter, pageText } from '../src/ui/tale.js';
import { save, keep } from '../src/save.js';

function storage(t) {
  const before = globalThis.localStorage, original = save.story;
  let value;
  globalThis.localStorage = { getItem: () => value, setItem: (_, data) => { value = data; } };
  save.story = structuredClone(original);
  t.after(() => {
    save.story = original;
    if (before === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = before;
  });
  return () => JSON.parse(value).story;
}

test('an empty ending in an old album still migrates, but a skipped decision stays blank after reload', async (t) => {
  storage(t);
  const story = save.story;
  story.through = true;
  story.at = pageIndex('shore');
  story.done.shore = { pics: ['granny', 'door'] };
  keep();
  const old = await import('../src/save.js?old-defaults');
  assert.equal(old.save.story.ending, 'goodbye');
  assert.deepEqual(old.save.story.endings, { goodbye: true });

  story.at = pageIndex('herturn');
  story.done.shore.pics[1] = null;
  story.done.herturn = { pics: [null, null] };
  keep();
  const current = await import('../src/save.js?skipped-shore');
  assert.equal(current.save.story.ending, null);
  assert.deepEqual(current.save.story.endings, {});
  assert.equal(lastLetter(current.save.story), null);
});

// Exercise the real shutter response and page transition without a renderer.
function retake(id) {
  const noop = () => {};
  const game = {
    token: 0, clock: 0, go() { return ++this.token; }, shut: noop, body: noop,
    look: { stop: noop, unlock: noop, feet: noop }, lens: {}, stage: { clear: noop },
    sound: { play: noop, bed: noop, enough: noop }, screens: { pageEnd: noop }, hud: { say: noop },
  };
  const w = new Story(game, { done: noop, speak: noop, hide: noop });
  w.i = pageIndex(id);
  w.level = pageFor(w.i, save.story);
  w.sim = { time: 0, asks: w.level.asks.map((_, i) => ({ i, done: true })) };
  w.photos = w.level.asks.map(() => null);
  w.lines = pageText(w.level).asks.map(([line]) => line);
  return w;
}

test('an unfinished retake cannot leak new choices into a settings save or change the previous letter', async (t) => {
  const stored = storage(t);
  Object.assign(save.story, { through: true, ending: 'together', answer: 'boat', kept: [['lamp', 'red']] });
  const before = structuredClone(save.story);
  const water = retake('water'), cargo = [['cat', 'yellow'], ['radio', 'blue'], ['clock', 'red']];
  water.sim.kept = cargo;
  water.got(water.sim.asks[0], { keep: 'boat print' });
  keep();
  assert.deepEqual(stored(), before);
  assert.equal(water.lines[1], pageText(water.level).cat);
  await water.finish();
  assert.deepEqual(stored().kept, cargo);
  assert.equal(stored().done.water.pics[0], 'boat print');

  const names = retake('names');
  names.sim.asks[2].who = Object.assign([], { answer: 'moon' });
  names.got(names.sim.asks[2], { keep: 'moon print' });
  keep();
  assert.equal(stored().answer, 'boat');
  assert.deepEqual(lastLetter(save.story), lastLetter(before));
  assert.equal(names.photos[2].after, pageText(names.level).answers.moon);
  await names.finish();
  assert.equal(stored().answer, 'moon');
  assert.equal(stored().done.names.pics[2], 'moon print');
  assert.notDeepEqual(lastLetter(stored()), lastLetter(before));

  const completed = stored();
  for (const [id, i] of [['water', 0], ['names', 2]]) {
    const retry = retake(id);
    retry.sim.asks[i].skipped = true;
    await retry.finish();
  }
  assert.deepEqual(stored().kept, completed.kept);
  assert.equal(stored().answer, completed.answer);
  assert.equal(stored().done.water.pics[0], 'boat print');
  assert.equal(stored().done.names.pics[2], 'moon print');
});
