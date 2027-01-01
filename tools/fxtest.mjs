// Tests and pictures of the effects (js/art/fx.js).
//   node tools/fxtest.mjs sheet out/fx.png [moments|small|all] [file.js]   frames of many events, no browser
//   node tools/fxtest.mjs fuzz [file.js]                                    nonsense events, 500 at once: must not throw
//   tools/pw.sh tools/fxtest.mjs phone [out.png]                            cost on the headless phone, and a real battle
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const [mode, a1, a2, a3] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname;
const S = (e, o = {}) => [e, o];
const LIST = ['hit', 'spawn', 'jump', 'shot', 'zap', 'heal', 'shield', 'pop', 'splash', 'react', 'duo', 'bite', 'nestHit', 'eaten', 'gulp', 'steal', 'income', 'place', 'sell', 'up', 'fuse', 'mega', 'roar', 'nestUp', 'mutate', 'honk', 'pulse', 'power', 'rain', 'barrage', 'quake', 'tunnel', 'tunnelOpen', 'loan', 'overtime', 'end', 'nobodyKnowsThis', '__proto__', 'constructor'];
if (mode === 'sheet' || mode === 'fuzz') {
  GlobalFonts.registerFromPath(root + 'fonts/lilita.woff2', 'Lilita One'); globalThis.__mk = (w, h) => createCanvas(w, h);
  const M = await import(pathToFileURL(path.resolve((mode === 'sheet' ? a3 : a1) || root + 'js/art/fx.js'))), me = { mine: true, side: 'birds' }, worm = { mine: true, side: 'worms' };
  if (mode === 'fuzz') {
    const junk = [undefined, null, NaN, Infinity, -1, 0, 1e12, '12', 'hen', 'constructor', [], {}, [[1, 2], null, [NaN, 3]], true], names = ['x', 'y', 'k', 'r', 'd', 'w', 'b', 'cash', 'type', 'tier', 'spec', 'dino', 'a', 'x2', 'y2', 'tx', 'ty', 'pts', 'n', 'f', 'lane', 'on', 'winner', 'amt', 'side', 'big', 'fx', 'fy', 'mega', 'crit', 'boom', 'back', 'tape', 'lvl', 'by'], pick = (l) => l[(Math.random() * l.length) | 0];
    const c = createCanvas(320, 400), g = c.getContext('2d'); let bad = 0, sent = 0; console.warn = (...a) => { bad++; console.log('caught', ...a.map((x) => x?.stack?.split('\n').slice(0, 3).join(' ') || x)); };
    for (const q of [0, 1, 2]) for (let run = 0; run < 14; run++) {
      const f = new M.FX({ W: 640, H: 800, quality: q }); g.setTransform(0.5, 0, 0, 0.5, 0, 0); f.event(); f.event(null, null); f.event(7); f.event({ e: {} }); f.update(NaN); f.update(-1); f.update(undefined); f.spark(NaN, 3); f.spark();
      for (let i = 0; i < 160; i++) { const n = i % 40 === 9 ? 500 : 3; for (let j = 0; j < n; j++) { const ev = { e: pick(LIST), x: Math.random() * 640, y: Math.random() * 800, type: pick(['hen', 'giga', 'dove', 'wiggler']), k: pick(['fire', 'methane', 'rage', 'flyby', 'zap']), pts: [[9, 9], [99, 99]] }; if (run % 2) for (let z = 0; z < 4; z++) ev[pick(names)] = pick(junk); f.event(ev, pick([me, worm, undefined, null, {}])); sent++; } if (i === 80) f.quality = (q + 1) % 3; f.update(1 / 60); g.setTransform(0.5, 0, 0, 0.5, 0, 0); f.under(g); f.over(g); const t = g.getTransform(); if (t.a !== 0.5 || t.e !== 0 || g.globalAlpha !== 1) { bad++; console.log('canvas state not restored'); } let live = 0; for (let z = 0; z < 420; z++) if (f.LI[z] > 0) live++; if (live !== f.n || f.n > 420 || !Number.isFinite(f.shake.x)) { bad++; console.log('pool broken', live, f.n); break; } }
      f.update(0); if (f.flash) { bad++; console.log('flash while paused'); } f.clear(); if (f.n) bad++;
    }
    for (const z of [{}, { open: NaN, left: null, c: 5 }, { open: 0.5, c: 'red' }, { left: 0.3, c: '#3aa0ff' }]) M.drawZone(g, { k: 'tunnel', r: 26, ...z }, 1);
    console.log(bad ? bad + ' PROBLEMS' : 'fuzz ok', sent, 'events'); process.exit(bad ? 1 : 0);
  }
  const P = { x: 150, y: 175 }, far = { x: 320, y: 400 };
  const MOMENTS = [
    ['dinosaur', [S({ e: 'up', dino: true, tier: 5, spec: 0, type: 'pigeon', ...P }), S({ e: 'roar', r: 150, ...P })], [0.07, 0.3, 0.42, 0.62, 1.3], 1], ['mega (whole board)', [S({ e: 'mega', type: 'pigeon', x2: 90, y2: 650, ...far }), S({ e: 'roar', r: 2000, mega: 1, ...far })], [0.3, 0.68, 0.85, 1.3, 2.3], 0.375],
    ['duo', [S({ e: 'duo', x: 40, y: 250, x2: 255, y2: 268, tx: 150, ty: 150, a: 'hen', b: 'pigeon', r: 70 })], [0.09, 0.2, 0.3, 0.5, 0.9], 1], ['methane', [S({ e: 'react', k: 'methane', r: 72, ...P })], [0.05, 0.14, 0.3, 0.55, 0.85], 1],
    ['tunnel', 'tunnel', [0.15, 0.6, 1, 0.5, 0.18], 1], ['tunnelOpen', [S({ e: 'tunnelOpen', ...P })], [0.06, 0.16, 0.3, 0.55, 1], 1],
  ], SMALL = [
    ['pops', [S({ e: 'pop', type: 'wiggler', cash: 12, r: 9, x: 60, y: 90 }), S({ e: 'pop', type: 'gummy', cash: 35, r: 10, x: 150, y: 90 }), S({ e: 'pop', type: 'earworm', cash: 55, r: 10, x: 240, y: 90 }), S({ e: 'pop', type: 'giga', cash: 450, r: 26, x: 150, y: 210 })], [0.04, 0.12, 0.25, 0.45, 0.7], 1],
    ['splashes, boom', [S({ e: 'splash', k: 'yolk', r: 30, x: 50, y: 60 }), S({ e: 'splash', k: 'poop', r: 32, x: 150, y: 60 }), S({ e: 'splash', k: 'water', r: 34, x: 245, y: 60 }), S({ e: 'splash', k: 'fire', r: 78, boom: 1, x: 100, y: 205 }), S({ e: 'splash', k: 'ice', r: 32, x: 245, y: 200 })], [0.04, 0.12, 0.25, 0.5, 0.9], 1],
    ['eaten, bite, nest', [S({ e: 'eaten', type: 'hen', tier: 3, back: 240, x: 90, y: 190 }), S({ e: 'bite', b: 4, d: 40, cash: 17, x: 220, y: 90 }), S({ e: 'nestHit', d: 90, cash: 50, x: 225, y: 210 })], [0.06, 0.2, 0.5, 1, 1.6], 1],
    ['place, up, sell, honk', [S({ e: 'place', b: 1, type: 'parrot', x: 60, y: 80 }), S({ e: 'up', b: 1, type: 'parrot', tier: 4, x: 200, y: 90 }), S({ e: 'sell', cash: 310, x: 70, y: 220 }), S({ e: 'honk', r: 70, x: 215, y: 215 })], [0.05, 0.14, 0.28, 0.5, 0.75], 1],
    ['flyby', [S({ e: 'power', k: 'flyby', ...P })], [0.35, 0.6, 0.8, 1, 1.3], 1], ['quake (whole board)', [S({ e: 'quake', x: 300, y: 320 }), S({ e: 'rain', on: true })], [0.08, 0.3, 0.6, 1, 1.4], 0.375],
  ], rows = a2 === 'small' ? SMALL : a2 === 'all' ? [...MOMENTS, ...SMALL] : MOMENTS, C = 300, c = createCanvas(C * 5, C * rows.length), g = c.getContext('2d');
  rows.forEach(([name, evs, ts, k], r) => ts.forEach((at, i) => {
    g.save(); g.translate(i * C, r * C); g.beginPath(); g.rect(0, 0, C, C); g.clip(); g.fillStyle = '#7cc24a'; g.fillRect(0, 0, C, C); g.scale(k, k); g.fillStyle = '#c99c63'; g.fillRect(0, (C / k) * 0.62, C / k, 42); g.fillStyle = '#8f8fa3'; g.beginPath(); g.arc(name[0] === 'm' && k < 1 ? 320 : 150, k < 1 ? 400 : 175, 18, 0, 7); g.fill();
    if (evs === 'tunnel') { const z = i < 3 ? { open: at, left: 1 } : { open: 1, left: at }; g.save(); g.translate(90, 150); g.scale(1.84, 1.84); M.drawZone(g, { k: 'tunnel', r: 26, c: '#ff5d7a', ...z }, 3.3 + i); g.restore(); g.save(); g.translate(230, 207); M.drawZone(g, { k: 'tunnel', r: 26, c: '#3aa0ff', ...z }, 2.5 + i); g.restore(); }
    else { const f = new M.FX({ W: k < 1 ? 640 : 300, H: k < 1 ? 800 : 300, quality: 2 }); for (const [e] of evs) f.event(e, me); let t = 0; while (t < at) { f.update(1 / 60); t += 1 / 60; } f.under(g); f.over(g); if (f.flash) { g.globalAlpha = f.flash.a; g.fillStyle = f.flash.color; g.fillRect(0, 0, C / k, C / k); } }
    g.restore(); g.font = '14px "Lilita One"'; g.fillStyle = '#16301a'; g.fillText(`${name} ${at}`, i * C + 6, r * C + 16);
  })); fs.writeFileSync(a1, c.toBuffer('image/png')); console.log('wrote', a1, c.width + 'x' + c.height);
}
if (mode === 'phone') {
  const { phone, done } = await import('./browser.mjs'); const p = await phone({ w: 393, h: 660, dpr: 2, ua: 'samsung' }); await p.page.route('**/fxcost', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas id=c width=786 height=982></canvas>' })); await p.goto('/fxcost');
  const cost = await p.eval(async () => {
    const { FX } = await import('/js/art/fx.js'), g = document.getElementById('c').getContext('2d', { alpha: false }), out = {}, T = ['wiggler', 'gummy', 'inchworm', 'doc', 'boomworm'], E = ['yolk', 'poop', 'fire', 'water', 'ice'], X = ['methane', 'frozen', 'plasma', 'steam', 'fried'], r = Math.random;
    for (const q of [0, 1, 2]) {
      const f = new FX({ W: 640, H: 800, quality: q }), k = 786 / 640, js = [], all = []; for (let i = 0; i < 400; i++) { f.update(1 / 60); } let top = 0, sum = 0;
      for (let i = 0; i < 420; i++) {
        for (let j = 0; j < 9; j++) f.event({ e: 'hit', x: r() * 640, y: r() * 800, d: 20, k: E[(r() * 5) | 0], w: (r() * 99) | 0 }, { side: 'birds' }); for (let j = 0; j < 2; j++) { f.event({ e: 'pop', x: r() * 640, y: r() * 800, type: T[(r() * 5) | 0], r: 10, cash: 30 }, { mine: true, side: 'birds' }); f.event({ e: 'splash', x: r() * 640, y: r() * 800, r: 34, k: E[(r() * 5) | 0], boom: r() < 0.3 }, {}); f.event({ e: 'bite', b: (r() * 30) | 0, x: r() * 640, y: r() * 800, d: 9, cash: 3 }, { mine: true }); }
        if (i % 9 === 0) f.event({ e: 'react', k: X[(r() * 5) | 0], x: r() * 640, y: r() * 800, r: 60 }, {}); if (i % 40 === 0) f.event({ e: 'duo', x: 90, y: 90, x2: 160, y2: 90, tx: 300, ty: 300, a: 'hen', b: 'dove', r: 70 }, { side: 'birds' });
        g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#7cc24a'; g.fillRect(0, 0, 640, 800); g.getImageData(0, 0, 1, 1); const t0 = performance.now(); f.update(1 / 60); f.over(g); const t1 = performance.now(); f.under(g); g.getImageData(0, 0, 1, 1); js.push(t1 - t0); all.push(performance.now() - t0); top = Math.max(top, f.n); sum += f.n;
      }
      js.sort((a, b) => a - b); all.sort((a, b) => a - b); const at = (l, u) => +l[(l.length * u) | 0].toFixed(2); out['q' + q] = { particles: Math.round(sum / 420), most: top, 'update+over ms median': at(js, 0.5), p95: at(js, 0.95), 'with under and software drawing ms median': at(all, 0.5) };
    } return out;
  }); console.log(JSON.stringify(cost, null, 1)); console.log('errors', p.errors); await p.close();
  if (a1) { const q = await phone({ w: 393, h: 660, dpr: 3, ua: 'samsung' }); await q.goto('/'); await q.wait(1200); await q.eval(() => { const E = window.EB; E.startLocal({ map: 'backyard', len: 5, side: 'birds', level: 3, mates: 2, foes: 3, seed: 11 }); E.match.players[0].bot = true; E.match.speed = 9; }); await q.wait(27000); await q.eval(() => { EB.match.speed = 1; }); await q.wait(2500); await q.shot(a1); await q.wait(3500); await q.shot(a1.replace('.png', '2.png')); console.log('battle', await q.eval(() => ({ tick: EB.match?.tick, worms: EB.sim?.st.Wm.length, birds: EB.sim?.st.B.length, particles: EB.board.fx.n, quality: EB.board.quality })), q.errors.slice(0, 5)); await q.close(); } await done();
}
