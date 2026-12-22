import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HEAD } from '../assets/things.js';
import { TitleLake } from '../src/title.js';
import { fovFor } from '../src/core/walk.js';
import { EN_TITLE, T, lang, englishTitleRows } from '../src/ui/i18n.js';
import { paintTitle, albumName } from '../src/album.js';

test('the title on the water spells every word with models in the first download', () => {
  const ready = (name) => HEAD.some((h) => h.name === name);
  lang.id = 'en';
  const lake = new TitleLake(ready);
  for (const aspect of [1.78, 0.46, 1.1, 2.16]) {
    const fov = fovFor(aspect);
    lake.build(aspect, fov, 3.6);
    const rows = new Map();
    for (const l of lake.letters) {
      assert.ok(ready(l.name), l.name);
      assert.ok(l.color && Math.abs(l.a) < fov / 2);
      rows.set(l.y, (rows.get(l.y) || '') + l.name.slice(2));
    }
    assert.deepEqual([...rows.values()].reverse(), englishTitleRows(lake.tall).map((row) => row.join('').toUpperCase()));
    assert.equal([...rows.values()].reverse().join(''), T().title.replaceAll(' ', '').toUpperCase());
  }
  lang.id = 'zh';
  lake.build(1.7);
  assert.deepEqual(lake.letters.map((l) => l.name), ['zh0', 'zh1', 'zh0', 'zh2']);
});

test('the album and the film keep the full title within their margins', () => {
  for (const width of [1080, 720]) {
    const x = { canvas: { width }, measureText: () => ({ width: 80 }), save() {}, translate() {}, scale() {}, restore() {} };
    const rows = width === 720 ? englishTitleRows(true) : [EN_TITLE.split(' ')];
    for (const row of rows) {
      const w = paintTitle(x, row, width / 2, 150, 118, { face: 'Round', show: () => 0 });
      assert.ok(w > 0 && w <= width * 0.91);
    }
  }
});

test('the share card, install name and download names match the game', () => {
  const read = (name) => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.name, '湖里湖涂 / ' + EN_TITLE);
  assert.ok(read('index.html').includes(`property="og:title" content="${manifest.name}"`));
  assert.equal(read('README.md').split(/\r?\n/, 1)[0], '# ' + EN_TITLE);
  assert.equal(albumName, 'what-the-lake-remembers');
});
