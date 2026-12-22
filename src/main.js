import { Game } from './game.js';
import { T, lang, pick } from './ui/i18n.js';
import { save } from './save.js';
import { el } from './ui/dom.js';

lang.id = save.set.lang || pick();
const root = document.getElementById('app'), boot = document.getElementById('boot');
boot.textContent = T().ui.loading;
try {
  const game = new Game(root);
  window.game = game;
  root.append(boot);
  game.boot(() => { boot.style.opacity = '0'; setTimeout(() => boot.remove(), 700); });
} catch (e) {
  console.error(e);
  boot.textContent = '';
  boot.append(el('p', { text: T().ui.nogl, style: { maxWidth: '28em' } }));
}
