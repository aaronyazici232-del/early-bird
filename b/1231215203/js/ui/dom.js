// Tiny DOM helpers shared by the menus and the in-match controls.
import { ART, WORM_ART, robinPortrait, eggIcon, nestIcon } from '../art/index.js';
// el('button.btn.go', { onclick, title, style: {..}, data: {..} }, 'text' | node | [..])  Text is always text, never markup.
export function el(sel, props, kids) {
  const [tag, ...cls] = sel.split('.'), n = document.createElement(tag || 'div'); if (cls.length) n.className = cls.join(' ');
  if (props && (typeof props === 'string' || Array.isArray(props) || props instanceof Node)) { kids = props; props = null; }
  if (props) for (const k in props) { const v = props[k]; if (v === undefined || v === null) continue; if (k === 'style') { for (const s in v) s.startsWith('--') ? n.style.setProperty(s, v[s]) : (n.style[s] = v[s]); } else if (k === 'data') Object.assign(n.dataset, v); else if (k.startsWith('on')) n[k] = v; else if (k in n && k !== 'list' && k !== 'role') n[k] = v; else n.setAttribute(k, v); }
  add(n, kids); return n;
}
export function add(n, kids) { if (kids === undefined || kids === null || kids === false) return n; if (Array.isArray(kids)) kids.forEach((k) => add(n, k)); else n.append(kids instanceof Node ? kids : String(kids)); return n; }
export const clear = (n) => { while (n.firstChild) n.firstChild.remove(); return n; };
export const money = (v) => { v = Math.floor(v); return '$' + (v >= 10000 ? (v / 1000).toFixed(v >= 100000 ? 0 : 1).replace('.0', '') + 'k' : v.toLocaleString('en-US')); };
export const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// face('bird', 'hen', 44, { tier, spec, mega }) -> <canvas> with the portrait, crisp on every screen.
// kinds: bird, worm, robin (id = mood), egg, nest, hybrid (id = 'hen+owl'). Drawings are cached.
const cache = new Map();
export function face(kind, id, size, o = {}) {
  const dpr = Math.min(3, window.devicePixelRatio || 1), px = Math.round(size * dpr), key = [kind, id, px, o.tier || 0, o.spec ?? -1, o.mega ? 1 : 0].join('|');
  let src = cache.get(key);
  if (!src) {
    src = document.createElement('canvas'); src.width = src.height = px; const g = src.getContext('2d'); g.scale(px / 100, px / 100); g.translate(50, 50);
    const q = { tier: o.tier || 0, spec: o.spec ?? -1, mega: !!o.mega, t: 0, atk: 0 };
    try {
      if (kind === 'bird') ART[id].portrait(g, q); else if (kind === 'worm') WORM_ART[id].portrait(g, { t: 0 }); else if (kind === 'robin') robinPortrait(g, { mood: id || 'happy' }); else if (kind === 'egg') eggIcon(g); else if (kind === 'nest') nestIcon(g);
      else if (kind === 'hybrid') { const [a, b] = id.split('+'); g.save(); g.beginPath(); g.rect(-50, -50, 50, 100); g.clip(); ART[a].portrait(g, { ...q, tier: 3, spec: o.spec ?? 0 }); g.restore(); g.save(); g.beginPath(); g.rect(0, -50, 50, 100); g.clip(); ART[b].portrait(g, { ...q, tier: 3, spec: o.spec2 ?? 0 }); g.restore(); g.strokeStyle = '#2a1820'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(0, -50); g.lineTo(0, 50); g.stroke(); }
    } catch (e) { console.warn('portrait', key, e); }
    cache.set(key, src);
  }
  const c = document.createElement('canvas'); c.width = c.height = px; c.style.width = c.style.height = size + 'px'; c.className = 'face'; c.setAttribute('aria-hidden', 'true'); c.getContext('2d').drawImage(src, 0, 0); return c;
}
// press(node, fn, { hold }) : reacts on pointer up inside the node, with a pressed look; hold = ms repeat interval while held
export function press(n, fn, o = {}) {
  let id = null, timer = 0, reps = 0; const stop = () => { clearTimeout(timer); clearInterval(timer); timer = 0; };
  n.addEventListener('pointerdown', (e) => { if (n.disabled || e.button > 0) return; id = e.pointerId; reps = 0; n.classList.add('down'); if (o.hold) timer = setTimeout(() => { timer = setInterval(() => { reps++; fn(e, reps); }, o.hold); }, 320); });
  const end = (e, ok) => { if (e.pointerId !== id) return; id = null; stop(); n.classList.remove('down'); if (ok && !reps && !n.disabled) { const r = n.getBoundingClientRect(), m = 14; if (e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m) fn(e, 0); } };
  n.addEventListener('pointerup', (e) => end(e, true)); n.addEventListener('pointercancel', (e) => end(e, false)); n.addEventListener('pointerleave', (e) => { if (o.hold && e.pointerId === id) { stop(); } });
  n.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !n.disabled) { e.preventDefault(); fn(e, 0); } }); n.addEventListener('contextmenu', (e) => e.preventDefault()); return n;
}
