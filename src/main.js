import { Game } from './game.js';
import { T, lang, pick } from './ui/i18n.js';
import { save } from './save.js';

lang.id = save.set.lang || pick();
const boot = document.getElementById('boot'), say = boot.querySelector('p');
let gone;
const show = (on) => { clearTimeout(gone); say.textContent = T().ui.loading; if (on) boot.hidden = false; else gone = setTimeout(() => { boot.hidden = true; }, 700); boot.style.opacity = on ? '' : '0'; };
try {
  const game = window.game = new Game(document.getElementById('app'));
  game.onWait = show;
  game.boot(() => show(false));
} catch (e) {
  console.error(e);
  if (e.message === 'webgl2' || !window.fresh?.()) { boot.querySelector('svg').remove(); say.textContent = T().ui.nogl; }
}
