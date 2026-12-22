import { el, fill } from './dom.js';
import { tale } from './tale.js';
import { T } from './i18n.js';
import { albumName, save as saveFile } from '../album.js';
import { save, installAlbum, storageFull } from '../save.js';
import { albumStats, backup, readAlbum, mergeAlbum, maxAlbumBytes } from '../core/keepsakes.js';

const count = (a) => {
  const { pages, prints, endings } = albumStats(a);
  return tale().totals(pages, prints, endings);
};

// Read a local file, show its contents as counts, then wait for a separate merge click.
export function albumTools(g, onMerged) {
  const t = tale(), u = T().ui;
  const status = el('p.sub', { role: 'status', text: storageFull ? t.noSpace : t.portable });
  const confirm = el('div.confirm');
  const download = el('button.btn', { disabled: !Object.keys(save.story.done).length, onclick: async () => {
    try {
      const data = new Blob([backup(save.story)], { type: 'application/json' });
      const result = await saveFile(data, albumName + '-album.json');
      if (result !== 'cancel') status.textContent = result === 'no' ? u.cantSave : u.saved;
    } catch { status.textContent = u.cantSave; }
  } }, t.export);
  const input = el('input', { type: 'file', hidden: true, accept: '.json,application/json', onchange: async () => {
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    fill(confirm);
    try {
      if (file.size > maxAlbumBytes) throw new Error('Too large');
      const incoming = readAlbum(await file.text());
      // A damaged print must not take up an empty slot on this device.
      for (const page of Object.values(incoming.done)) for (const src of page.pics) {
        if (!src) continue;
        const im = new Image();
        im.src = src;
        await im.decode();
        if (!input.isConnected) return;
      }
      if (!input.isConnected) return;
      status.textContent = count(incoming) + '　' + t.combine;
      fill(confirm, el('button.btn', { onclick: () => {
        const merged = mergeAlbum(save.story, incoming);
        if (!installAlbum(merged)) { status.textContent = t.noSpace; fill(confirm); return; }
        onMerged();
        g.hud.toast(t.merged);
      } }, t.merge), el('button.btn', { onclick: () => { status.textContent = t.portable; fill(confirm); } }, t.cancel));
    } catch { status.textContent = t.invalid; }
  } });
  return el('section.backups', el('h3', { text: t.store }), status, input, confirm,
    el('div.options', download, el('button.btn', { onclick: () => input.click() }, t.import)));
}
