// el('div.card', { onclick, text }, child, ...) and friends
export function el(spec, props, ...kids) {
  const [tag, ...cls] = spec.split('.'), n = document.createElement(tag || 'div');
  if (cls.length) n.className = cls.join(' ');
  if (props && (props.nodeType || typeof props === 'string' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const k in props || {}) {
    const v = props[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === 'text') n.textContent = v;
    else if (k === 'html') n.innerHTML = v;                       // only ever our own icon markup
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const p in v) p.startsWith('--') ? n.style.setProperty(p, v[p]) : (n.style[p] = v[p]);
    else if (k === 'data') Object.assign(n.dataset, v);
    else if (v === true) n.setAttribute(k, '');
    else n.setAttribute(k, v);
  }
  for (const c of kids.flat(3)) if (c !== null && c !== undefined && c !== false) n.append(c.nodeType ? c : document.createTextNode(c));
  return n;
}
export const $ = (s, r = document) => r.querySelector(s);
export const fill = (n, ...kids) => { n.replaceChildren(...kids.flat(3).filter((x) => x !== null && x !== undefined && x !== false)); return n; };
/** Chinese breaks after its commas and full stops first, and inside a phrase only if it has to */
export const phrases = (text) => (/[\u3400-\u9fff]/.test(text) ? (text.match(/…*[^，。？！：；、…]+[，。？！：；、]*(?:…+$)?/g) || [text]).map((t) => el('span.ph', { text: t })) : [text]);
/** the words come one letter at a time: at says when, in seconds. The lines are broken before the first one appears */
export function letters(p, text, at) {
  if (!at || !text || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return; const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), l = []; while (walk.nextNode()) l.push(walk.currentNode); let i = 0; const first = Math.min(...at.filter((n) => n !== undefined && n !== null), 0.4); p.setAttribute('aria-label', text);
  for (const n of l) n.replaceWith(...(n.data.match(/[A-Za-z0-9’'\u00c0-\u024f]+|./gsu) || []).map((c) => { const k = text.indexOf(c, i); if (k >= 0) i = k; const s = el('s.bleep', { text: c, style: { animationDelay: `${Math.max(0, (at[i] ?? first) - first).toFixed(2)}s` } }); if (k >= 0) i += c.length; return s; }));
}
export const restart = (n, cls) => { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); };
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
