import test from 'node:test';
import assert from 'node:assert/strict';
import { STORY, ROLL, PAGES, pageIndex, pageFor, rollView } from '../src/core/story.js';
import { decorate } from '../src/atmosphere.js';
import { Walk, fovFor } from '../src/core/walk.js';
import { MESH_INFO } from '../src/gfx/meshes.js';
import { Rng } from '../src/core/rng.js';
import { sunOf } from '../tools/sim/solve.mjs';
import { albumGaps, albumStats, backup, mergeAlbum, readAlbum } from '../src/core/keepsakes.js';
import { save } from '../src/save.js';

function lake(id, aspect) {
  const level = pageFor(pageIndex(id));
  return new Walk(level, { rng: new Rng(7), info: MESH_INFO, aspect, hfov: fovFor(aspect), sun: sunOf(level) });
}

function look(S, x, z, yaw, pitch = 0) {
  Object.assign(S, { x, z });
  for (let i = 0; i < 30; i++) S.step(1 / 60, { yaw, pitch });
}

function take(S, n) {
  const shot = S.shoot();
  assert.deepEqual(shot.hit.map((h) => h.i), [n], S.level.id + ' shot ' + n);
}

test('the extra film keeps the handoff and original page numbers intact', () => {
  assert.equal(STORY.at(-1).id, 'herturn');
  assert.equal(pageIndex('herturn'), 13);
  assert.equal(new Set(PAGES.map((l) => l.id)).size, PAGES.length);
  for (const [i, l] of PAGES.entries()) {
    assert.equal(pageFor(i).rollPage, ROLL.includes(l));
    assert.equal(pageIndex(l.id), i);
  }
});

test('suggested viewpoints work from an upright phone to an ultrawide monitor', () => {
  for (const aspect of [0.42, 0.47, 0.68, 0.75, 0.9, 1, 1.1, 1.18, 1.2, 1.25, 1.4, 1.56, 1.78, 2.16, 2.4]) {
    for (const level of ROLL) {
      const S = lake(level.id, aspect);
      for (const a of S.asks) {
        if (level.id === 'broadcast' && a.i === 2) look(S, 0, 6, Math.PI);
        const before = [S.x, S.z, S.yaw, S.pitch];
        const target = rollView(level.id, a.i, S.aspect);
        assert.deepEqual([S.x, S.z, S.yaw, S.pitch], before);
        assert.ok(Math.hypot(target[0], target[1]) < level.radius);
        assert.ok(target[3] >= -1.2 && target[3] <= 1);
        look(S, ...target);
        take(S, a.i);
      }
    }
  }
});

test('the loose negatives respect reduced motion and never edit the live particle list', () => {
  for (const level of ROLL) {
    const S = lake(level.id, 1.78), original = [];
    const scene = { dots: original }, later = { dots: original };
    decorate(scene, S, true);
    S.time += 3;
    decorate(later, S, true);
    assert.deepEqual(scene.dots, later.dots);
    assert.equal(original.length, 0);
    decorate(scene, S, false);
    assert.ok(scene.dots.length > 0);
    assert.equal(original.length, 0);
  }
});

for (const aspect of [0.45, 1, 1.78]) test('all nine photos in order, aspect ratio ' + aspect, () => {
  const tall = aspect < 1.2;
  const radio = lake('broadcast', aspect);
  look(radio, -1.85, 3.2, 0, -0.18); take(radio, 0);
  look(radio, 1.85, tall ? 0.6 : 1.88, 0, -0.26); take(radio, 1);
  look(radio, 0, 6, 0);
  assert.ok(!radio.guest, 'the cat never appears in plain sight');
  assert.equal(radio.ready().length, 0);
  const before = [radio.x, radio.z];
  look(radio, 0, 6, Math.PI);
  assert.equal(radio.guest.kind, 'cat');
  assert.deepEqual([radio.x, radio.z], before);
  assert.equal(Math.abs(radio.yaw), Math.PI);
  look(radio, 0, tall ? 7.2 : 4.2, 0, -0.1); take(radio, 2);
  assert.equal(radio.spots.filter((s) => s.t.kind === 'cat').length, 1);

  const ferry = lake('ferry', aspect);
  look(ferry, 0, 5.2, 0, -0.12); take(ferry, 0);
  look(ferry, 1.9, tall ? 0.55 : 1.05, 0);
  assert.equal(ferry.ready().length, 0, 'the moon itself must be out of frame');
  look(ferry, ferry.x, ferry.z, 0, tall ? -1.04 : -0.74); take(ferry, 1);
  look(ferry, -4.6, 7.4, 0.553, -0.09); take(ferry, 2);

  const win = lake('window', aspect);
  look(win, 0, 2.95, 0, -0.02); take(win, 0);
  assert.equal(win.ready().length, 0, 'one side of the window cannot answer both prompts');
  look(win, 0, -2.95, Math.PI, -0.02); take(win, 1);
  look(win, -10, 9, Math.atan2(10, 9));
  assert.equal(win.ready().length, 0, 'the window still faces the viewer');
  look(win, tall ? -13 : -8, 0, Math.PI / 2, -0.06); take(win, 2);
});

const photo = 'data:image/jpeg;base64,/9j/AA==';
const page = (pics) => ({ pics, lines: pics.map(() => 'Who?'), after: pics.map(() => 'The cat.') });

test('loose film transfers separately without skipping the introduction or changing a local ending', () => {
  const st = structuredClone(save.story);
  for (const l of ROLL) st.done[l.id] = page([photo, null, photo]);
  const incoming = readAlbum(backup(st));
  assert.deepEqual(mergeAlbum(save.story, incoming), st);
  assert.equal(albumStats(st, STORY).prints, 0);
  assert.equal(albumStats(st).prints, 6);
  assert.deepEqual(albumGaps(st), []);
  const local = { ...structuredClone(save.story), told: true, at: 13, through: true, ending: 'remember', endings: { remember: true } };
  local.done.ferry = page([null, photo, null]);
  const merged = mergeAlbum(local, incoming);
  assert.equal(merged.ending, 'remember');
  assert.deepEqual(merged.done.ferry.pics, [photo, photo, photo]);
  assert.throws(() => readAlbum(backup({ ...st, at: STORY.length })), /Invalid album/);
});

test('gaps include skipped early photos and whole missed pages but no locked pages', () => {
  const st = { ...structuredClone(save.story), at: 2, done: { chair: page([photo, null, photo]) } };
  assert.deepEqual(albumGaps(st), [{ page: 0, count: 1 }, { page: 1, count: 3 }]);
  st.through = true;
  assert.equal(albumGaps(st).length, STORY.length);
  assert.equal(albumGaps(st).at(-1).count, 2);
});
