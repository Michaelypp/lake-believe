import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// In windows larger than a laptop's everything on top of the picture is enlarged (zoom: var(--u)). A plain vh or vw in there
// is enlarged as well, and what should fill two thirds of the window runs over its edge. var(--vh) and var(--vw) don't.
test('the pages of the village measure the window the way they are enlarged', () => {
  for (const f of ['stay', 'village', 'where']) {
    const css = fs.readFileSync(new URL(`../src/town/${f}.css`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{/g, '');
    assert.deepEqual(css.match(/[^;{]*\d(?:vh|vw)\b[^;}]*/g) || [], [], `${f}.css`);
  }
  assert.match(fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8'), /--vh: calc\(1vh \/ var\(--u\)\); --vw: calc\(1vw \/ var\(--u\)\);/);
});
