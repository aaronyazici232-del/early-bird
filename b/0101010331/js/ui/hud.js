// The controls on screen while a match runs.
// Birds: drag (or tap, then tap) a bird onto the board, tap it to upgrade, fuse or sell. Worms: tap to send, hold to send many,
// fill the can o' worms and release everything at once, steer the sandworm with a finger. Everything goes through app.cmd().
import { el, add, clear, face, press, money, mmss } from './dom.js';
import { icon } from './icons.js';
import { RULES, BIRDS, WORMS, BIRD_IDS, WORM_IDS, POWERS, MUTATIONS, BARRAGE, NEST_UP, FUSE_COST, HYBRID_UP, COLORS, QUEUE_MAX, upgradesOf, nextUpgrade, fullName, hybridName } from '../data.js';
import { MAPS, W, H } from '../maps.js';
import { geo, TPS, FREE, barrageFlags } from '../sim.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), TAU = Math.PI * 2, now = () => performance.now();
export const SHOUTS = ['HAHA!', 'NICE!', 'EWW!', 'HELP!', 'YUM!', 'UH OH!', 'HONK!', 'GG!'];
const AIMS = ['First', 'Strong', 'Close'], SEND = WORM_IDS.filter((t) => !WORMS[t].hidden), BACK = { backyard: '#79b455', dunes: '#d59f66', plaza: '#8d7f97', valley: '#71893f' };
const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
const set = (n, k, v) => { if (n[k] !== v) n[k] = v; }, txt = (n, v) => { v = String(v); if (n.firstChild?.nodeValue !== v || n.childNodes.length !== 1) n.textContent = v; };

export class Hud {
  constructor(app, o) {
    Object.assign(this, o); this.app = app; this.match = null; this.mode = null; this.sheet = null; this.fl = []; this.costs = [];
    const re = () => { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(() => this.layout()); };
    addEventListener('resize', re); window.visualViewport?.addEventListener('resize', re); addEventListener('orientationchange', () => { re(); setTimeout(re, 350); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.match) this.sheet || this.mode ? this.cancel() : this.pauseSheet(); });
    app.board.drawEmote = (g, k, p) => this.bubble(g, k, p); this.board();
  }
  get sim() { return this.match?.sim; } get me() { return this.match ? this.match.me : -1; } get P() { return this.sim?.st.P[this.me]; } get v() { return this.app.view; }
  get cash() { const p = this.P; if (!p) return 0; let c = p.cash; for (const f of this.fl) c -= f.c; return c; }
  say(s) { this.app.audio.ui(s); }
  cmd(c, cost) { if (cost) this.fl.push({ c: cost, t: now() + (this.match.online ? 420 : 70) }); this.app.cmd(c); }
  pay(c, node) { if (this.cash >= c) return true; this.say('error'); this.poor(node); return false; }
  poor(node) { for (const n of [this.cashN, node]) if (n) { n.classList.remove('no'); void n.offsetWidth; n.classList.add('no'); } }

  // ------------------------------------------------------------- start and stop
  start(match) {
    this.match = match; this.side = match.me >= 0 ? match.side() : 'watch'; this.mode = null; this.sheet = null; this.fl = []; this.costs = []; this.t = 0; this.shown = -1; this.loading = false; this.tipQ = null; this.bans = []; this.banT = 0; this.sentAt = {}; this.did = {}; this.startT = now(); this.pend = 0;
    clear(this.top); clear(this.bottom); clear(this.over); for (const n of [...this.stage.children]) if (n !== this.canvas) n.remove();
    this.root.className = 'side-' + this.side; this.stage.style.background = BACK[match.map] || '#79b455'; this.stage.style.transform = '';
    this.buildTop(); this.hintN = el('div.hint.hide'); this.banN = el('div.ban'); this.stage.append(this.banN, this.hintN); this.netN = el('div.net.hide', 'Reconnecting...'); this.stage.append(this.netN);
    if (this.side === 'birds') this.buildBirds(); else if (this.side === 'worms') this.buildWorms(); else this.bottom.append(el('div.watch', [icon('help', 26), 'You are watching this one. You play in the next match!']));
    this.turnN = el('div.turn.hide', [icon('turn', 74), el('h2', 'Turn me upright'), el('p', 'Birds fly better when the phone stands up.')]); this.over.append(this.turnN);
    this.layout(); this.refresh(); this.banner(this.side === 'birds' ? 'Defend the nest!' : this.side === 'worms' ? 'Take back the land!' : 'Birds against worms!', this.side === 'worms' ? 'pink' : 'gold', 2);
  }
  stop() { this.cancel(true); this.match = null; clear(this.top); clear(this.bottom); clear(this.over); for (const n of [...this.stage.children]) if (n !== this.canvas) n.remove(); }

  buildTop() {
    const M = (cls, ic, name) => { const i = el('i'), b = el('b'); this[cls + 'Bar'] = i; this[cls + 'Txt'] = b; return el('div.meter.' + cls, { title: name }, [ic, el('span', [i, b])]); };
    this.clockN = el('b', '0:00'); this.clock = el('div.clock', [this.clockN]);
    this.top.append(el('div.tb', [press(el('button.ic', { 'aria-label': 'Pause', id: 'b-pause' }, icon('pause', 26)), () => this.pauseSheet()), this.clock, el('div.meters', [M('hp', face('egg', '', 24), 'Nest health'), M('land', (this.belly = face('worm', 'wiggler', 24)), 'Land the worms took back')]), this.me >= 0 ? press(el('button.ic', { 'aria-label': 'Shout', id: 'b-shout' }, icon('shout', 30)), () => this.shoutSheet()) : el('span')]));
  }
  cashPill() { this.cashT = el('b', '$0'); return (this.cashN = el('div.cash', [icon('coin', 21), this.cashT])); }
  powBtn(k) {
    const Q = POWERS[this.side][k], s = el('b'), n = el('button.pow', { 'aria-label': Q.name, data: { pow: k } }, [icon(k, 33), el('i'), s]); (this.pows ||= {})[k] = { n, s, Q };
    return press(n, () => this.power(k));
  }
  buildBirds() {
    this.pows = {}; const row = el('div.row1', [this.cashPill(), ...Object.keys(POWERS.birds).map((k) => this.powBtn(k))]);
    this.nestLv = el('b', ''); this.nestB = press(el('button.nestb', { id: 'b-nest', 'aria-label': 'Nest upgrades' }, [icon('nest', 34), this.nestLv]), () => this.nestSheet()); row.append(this.nestB);
    const shop = el('div.shop.scroll'); this.cards = {}; this.fsz = 0; for (const t of BIRD_IDS) { const c = el('button.sc', { data: { t }, 'aria-label': BIRDS[t].name + ' ' + money(BIRDS[t].cost) }, [el('span.pic'), el('b', money(BIRDS[t].cost))]); this.cards[t] = c; this.costs.push({ n: c, c: BIRDS[t].cost }); this.birdCard(c, t); shop.append(c); }
    this.bottom.append(el('div.dock', [row, el('div.row2', [shop])]));
  }
  buildWorms() {
    this.pows = {}; this.rushB = press(el('button.pow.rush', { 'aria-label': 'Rush: skip the birds, run for the nest' }, [icon('rush', 33)]), () => this.rush());
    const row = el('div.row1', [this.cashPill(), ...Object.keys(POWERS.worms).map((k) => this.powBtn(k)), this.rushB]), shop = el('div.shop.scroll'); this.cards = {}; this.fsz = 0;
    for (const t of SEND) { const c = el('button.sc', { data: { t }, 'aria-label': WORMS[t].name + ' ' + money(WORMS[t].cost) }, [el('span.pic'), el('b', money(WORMS[t].cost))]); this.cards[t] = c; this.costs.push({ n: c, c: WORMS[t].cost }); press(c, (e, rep) => this.send(t, c, rep), { hold: 95 }); shop.append(c); }
    const dna = press(el('button.sc.dna', { id: 'b-dna', 'aria-label': 'Mutations' }, [el('span.pic', icon('dna', 40)), el('b', 'DNA')]), () => this.dnaSheet()); shop.prepend(dna);
    this.canT = el('b', 'LOAD'); this.canB = press(el('button.can', { id: 'b-can', 'aria-label': 'Can of worms' }, [icon('can', 38), this.canT]), () => this.can());
    this.bottom.append(el('div.dock', [row, el('div.row2', [shop, this.canB])]));
  }

  // ------------------------------------------------------------- fitting every phone
  layout() {
    const m = this.match; if (!m) return; const W0 = this.root.clientWidth, H0 = this.root.clientHeight; if (!W0 || !H0) return;
    const sideways = W0 > H0 * 1.05 && H0 < 500; this.turnN.classList.toggle('hide', !sideways);
    const pad = parseFloat(getComputedStyle(this.bottom).paddingBottom) || 0, avail = H0 - this.top.offsetHeight, base = this.side === 'watch' ? 0 : 68 + pad; let w = Math.min(W0, 760), h = w * 1.25;
    if (this.side === 'watch') h = Math.min(h, avail - this.bottom.offsetHeight);
    else { const card = clamp(Math.floor(avail - h - base), 62, W0 > 600 ? 120 : 104); this.root.style.setProperty('--card', card + 'px'); h = Math.min(h, avail - base - card); const s = Math.round(card * 0.72); if (s !== this.fsz) { this.fsz = s; for (const t in this.cards) { const p = this.cards[t].firstChild; clear(p).append(face(this.side === 'birds' ? 'bird' : 'worm', t, s)); } } }
    h = Math.max(160, h); w = h * 0.8; const q = this.app.board.quality, dpr = Math.min(window.devicePixelRatio || 1, q === 0 ? 1.5 : q === 1 ? 2 : 3);
    this.canvas.style.width = Math.floor(w) + 'px'; this.canvas.style.height = Math.floor(h) + 'px'; this.app.board.resize(Math.floor(w), Math.floor(h), dpr); this.bw = w; this.shift();
  }
  shift() {                                                   // keep the chosen bird in sight above its panel
    const b = this.sheet?.k === 'bird' && this.sim?.birds.get(this.v.sel); let d = 0;
    if (b) { const over = this.sheet.n.offsetHeight - this.bottom.offsetHeight, hb = this.stage.clientHeight, y = (hb - this.canvas.clientHeight) / 2 + (b.y / H) * this.canvas.clientHeight; if (over > 0) d = clamp(y + 46 - (hb - over), 0, over); }
    this.stage.style.transform = d ? `translateY(${-Math.round(d)}px)` : '';
  }

  // ------------------------------------------------------------- every frame, and ten times a second
  frame(dt) {
    const m = this.match; if (!m) return; const t = now(); if (this.fl.length) this.fl = this.fl.filter((f) => f.t > t);
    if (!this.mode && this.v.ghost && t > this.pend) this.v.ghost = null;
    if (this.banT > 0 && (this.banT -= dt) <= 0) { this.banN.className = 'ban'; this.nextBan(); }
    this.t += dt; if (this.t > 0.1) { this.t = 0; this.refresh(); }
  }
  refresh() {
    const s = this.sim; if (!s) return; const st = s.st, p = this.P, N = st.nest, hp = clamp(N.hp / N.mx, 0, 1);
    txt(this.clockN, st.over ? 'END' : st.ot ? 'LAST CALL' : mmss(s.left)); this.clock.classList.toggle('hot', !st.over && (st.ot || s.left < 31)); this.clock.classList.toggle('wet', st.rain > 0 && !st.ot);
    this.hpBar.style.transform = `scaleX(${hp})`; set(this.hpBar, 'className', hp < 0.3 ? 'low' : ''); txt(this.hpTxt, Math.ceil(Math.max(0, N.hp)).toLocaleString('en-US')); this.landBar.style.transform = `scaleX(${clamp(st.land / 100, 0, 1)})`; txt(this.landTxt, Math.floor(st.land) + '% land'); { const f = Math.round(clamp(st.full / 45, 0, 1) * 10) / 10; if (f !== this.fat) { this.fat = f; this.belly.style.transform = `scale(${1 + f * 0.7}, ${1 + f * 0.45})`; } }
    if (!p) return; const c = this.cash; this.shown += (c - this.shown) * 0.55; if (Math.abs(c - this.shown) < 2 || this.shown < 0) this.shown = c; txt(this.cashT, money(Math.max(0, this.shown)));
    for (const k of this.costs) { const f = clamp(c / k.c, 0, 1); k.n.classList.toggle('poor', f < 1); if (f < 1 || k.f < 1) k.n.style.setProperty('--f', f.toFixed(2)); k.f = f; }
    for (const k in this.pows) { const q = this.pows[k], left = Math.max(0, (p.cd[k] || 0) - st.tick) / TPS; if (left > 0 || q.on !== 0) { q.n.style.setProperty('--p', (left / q.Q.cd).toFixed(3)); txt(q.s, left > 0 ? Math.ceil(left) : ''); q.n.classList.toggle('cool', left > 0); if (q.on > 0 && left === 0) this.say('ready'); q.on = left; } q.n.classList.toggle('sel', this.mode?.p === k || (k === 'sic' && this.mode?.k === 'sic')); }
    if (this.side === 'birds') { const u = NEST_UP[N.lvl]; txt(this.nestLv, u ? money(u.c * st.F) : 'MAX'); this.nestB.classList.toggle('poor', !u || c < u.c * st.F); this.v.pairs = this.mode?.k === 'fuse' ? this.mates(this.mode.b) : null; }
    else {
      this.rushB.classList.toggle('sel', !!p.rush); const big = s.st.Wm.some((w) => w.o === this.me && WORMS[w.t].free) || p.out.some((o) => WORMS[o.t].free); this.nap(s, st, big); for (const t of SEND) this.cards[t].classList.toggle('shut', !!st.ot);
      const n = p.q.length; txt(this.canT, this.loading ? (n ? 'GO! ' + n : 'DONE') : n ? 'GO! ' + n : 'LOAD'); this.canB.classList.toggle('go', n > 0); this.canB.classList.toggle('on', this.loading); this.queue(p.q);
      this.v.lane = clamp(this.v.lane, 0, MAPS[this.match.map].lanes.length - 1); this.sand = s.st.Wm.find((w) => w.o === this.me && w.m === FREE && !w.dead) || null; if (!this.sand) this.v.steer = null; else if (!this.did.steer) { this.did.steer = 1; this.tip('Your sandworm is here! Drag your finger on the map to steer it.', 7); }
    }
    if (this.sheet?.upd) this.sheet.upd(); this.coach();
  }

  // ------------------------------------------------------------- hints, banners, first steps
  // the sandworm's card: how long she still sleeps, then her price, then how long she keeps eating
  nap(s, st, big) {
    const c = this.cards.sandworm; if (!c) return; const sleep = Math.max(0, Math.ceil(s.st.len / TPS * RULES.wake - st.tick / TPS)), w = this.sand; c.classList.toggle('asleep', sleep > 0); c.classList.toggle('used', big || this.loading || sleep > 0);
    txt(c.lastChild, sleep ? 'Zz ' + mmss(sleep) : w ? Math.max(0, Math.ceil((w.end - st.tick) / TPS)) + ' s' : money(WORMS.sandworm.cost));
  }
  hint(title, text, x) { const n = this.hintN; clear(n); n.className = 'hint' + (x ? ' act' : ''); n.append(el('p', [title ? el('b', title + ' ') : '', text])); if (x) n.append(press(el('button.hx', { 'aria-label': 'Cancel' }, icon('close', 20)), () => { this.say('close'); this.cancel(); })); this.hintT = 0; }
  tip(text, secs = 5) { if (this.mode) return; this.hint('', text); this.hintT = now() + secs * 1000; }
  about(Q) { if (this.mode) return; this.hint(Q.name, Q.blurb || Q.d || ''); this.hintT = now() + 2600; }
  banner(text, c = 'gold', secs = 1.7) { if (this.bans.length > 2) this.bans.shift(); this.bans.push([text, c, secs]); if (this.banT <= 0) this.nextBan(); }
  nextBan() { const b = this.bans.shift(); if (!b) return; this.banN.textContent = b[0]; this.banN.className = 'ban'; void this.banN.offsetWidth; this.banN.className = 'ban show ' + b[1]; this.banT = b[2]; }
  coach() {
    if (!this.mode && this.hintT && now() > this.hintT) { this.hintN.className = 'hint hide'; this.hintT = 0; } if (this.mode || this.hintT || this.sim.st.over) return;
    const seen = (this.app.settings.seen ||= {}), D = this.did, st = this.sim.st, age = (now() - this.startT) / 1000, once = (k, on, text, secs) => { if (!on || seen[k] > 1 || D['t' + k]) return false; D['t' + k] = 1; seen[k] = (seen[k] || 0) + 1; this.app.saveSettings({ seen }); this.tip(text, secs); return true; };
    if (this.side === 'birds') { const mine = st.B.filter((b) => b.o === this.me); this.cards.hen.classList.toggle('nudge', !mine.length && age > 1.5 && age < 40);
      once('b1', !mine.length && age > 1.2, 'Drag a bird next to the path. Birds fight all by themselves.', 9) || once('b2', mine.length > 0 && age > 9, 'Every worm you pop pays you. Tap a bird to make it stronger.', 7) || once('b3', mine.length > 2 && age > 34, 'Put two different birds close together and they team up for combos.', 7) || once('b4', age > 60 && st.Wm.length > 12, 'The round buttons are free powers. Try the rooster when it gets wild!', 7); }
    else if (this.side === 'worms') { this.cards.wiggler.classList.toggle('nudge', !D.sent && age > 1.5 && age < 40);
      once('w1', !D.sent && age > 1.2, 'Tap a worm to send it. Hold your finger down to send lots.', 9) || once('w2', !!D.sent && age > 10, 'Your worms bite birds, and every bite pays you.', 7) || once('w3', age > 24, 'Tap another hole on the map to send worms from there.', 7) || once('w4', age > 48 && !D.load, 'Fill the can with worms, then release them all at once!', 7) || once('w5', st.full > 26, 'Your worms are stuffed! Land and bites count less until they digest.', 6); }
  }

  // ------------------------------------------------------------- modes
  enter(m) { this.closeSheet(); this.mode = m; this.v.sel = 0; }
  cancel(quiet) { this.mode = null; Object.assign(this.v, { ghost: null, aim: null, tips: null, pairs: null, sic: 0 }); for (const t in this.cards) this.cards[t].classList.remove('sel'); if (this.hintN) { this.hintN.className = 'hint hide'; this.hintT = 0; } this.closeSheet(); if (!quiet) this.refresh(); }
  canPlay() { return this.match && this.me >= 0 && !this.sim.st.over && !this.match.paused; }

  // ---- placing birds
  birdCard(n, t) {
    let id = null, x0 = 0, y0 = 0, drag = false; const done = () => { id = null; n.classList.remove('down'); };
    n.addEventListener('pointerdown', (e) => { if (e.button > 0 || id !== null) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; drag = false; n.classList.add('down'); this.about(BIRDS[t]); });
    n.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (!drag && dy < -12 && -dy > Math.abs(dx) * 0.7) { if (!this.canPlay() || !this.pay(BIRDS[t].cost, n)) return done(); drag = true; try { n.setPointerCapture(id); } catch {} this.beginPlace(t); } if (drag) this.ghostAt(e.clientX, e.clientY - 58); });
    n.addEventListener('pointerup', (e) => { if (e.pointerId !== id) return; done(); if (drag) { this.ghostAt(e.clientX, e.clientY - 58); if (this.v.ghost) this.drop(); else this.cancel(); return; } if (Math.hypot(e.clientX - x0, e.clientY - y0) > 14 || !this.canPlay()) return; if (this.mode?.t === t) { this.say('close'); return this.cancel(); } if (this.pay(BIRDS[t].cost, n)) { this.say('select'); this.beginPlace(t); } });
    n.addEventListener('pointercancel', (e) => { if (e.pointerId === id) { done(); if (drag) this.cancel(); } }); n.addEventListener('contextmenu', (e) => e.preventDefault());
    n.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.beginPlace(t); });
  }
  beginPlace(t) { this.enter({ k: 'place', t }); for (const k in this.cards) this.cards[k].classList.toggle('sel', k === t); this.v.ghost = null; this.hint(BIRDS[t].name + '.', 'Put it next to the path. ' + BIRDS[t].blurb, true); }
  spot(x, y) { const s = this.sim; x = clamp(x, 24, W - 24); y = clamp(y, 24, H - 24); if (s.canPlace(Math.round(x), Math.round(y))) return { x: Math.round(x), y: Math.round(y), ok: true }; for (let r = 6; r <= 42; r += 6) for (let i = 0; i < 16; i++) { const X = Math.round(x + Math.cos((i / 16) * TAU) * r), Y = Math.round(y + Math.sin((i / 16) * TAU) * r); if (s.canPlace(X, Y)) return { x: X, y: Y, ok: true }; } return { x, y, ok: false }; }
  ghostAt(cx, cy) { const [x, y] = this.app.board.toWorld(cx, cy); if (!this.mode || y > H + 30 || y < -60 || x < -70 || x > W + 70) { this.v.ghost = null; return; } this.v.ghost = { t: this.mode.t, ...this.spot(x, y) }; }
  drop() {
    const G = this.v.ghost, t = this.mode?.t; if (!G || !t) return; if (!G.ok) { this.say('error'); buzz(30); this.hint('Not there!', 'Find a free spot next to the path.', true); setTimeout(() => { if (this.mode?.k === 'place') this.v.ghost = null; }, 350); return; }
    if (!this.pay(BIRDS[t].cost)) return this.cancel(); this.cmd({ k: 'place', t, x: G.x, y: G.y }, BIRDS[t].cost); buzz(12); this.did.placed = 1; this.cancel(); this.v.ghost = G; this.pend = now() + 1200;
  }

  // ---- sending worms
  send(t, n, rep) {
    if (!this.canPlay()) return; const Q = WORMS[t], st = this.sim.st; if (st.ot) { if (!rep) { this.say('error'); this.tip('Last call! No new worms. Win with what is out there.', 3); } return; } if (!rep) this.about(Q);
    if (Q.free && this.sim.prog < RULES.wake) { if (!rep) { this.say('error'); this.tip('Shhh! She sleeps until ' + mmss((st.len * (1 - RULES.wake)) / TPS) + ' is left on the clock. Save up!', 4); } return; }
    if (Q.free && (this.loading || n.classList.contains('used'))) { if (!rep) { this.say('error'); this.tip(this.loading ? 'The sandworm does not fit in the can.' : 'One sandworm at a time. It gets jealous.', 3); } return; }
    if (this.cash < Q.cost) { if (!rep || rep % 6 === 1) this.poor(n), rep || this.say('error'); return; }
    if (this.loading) { if (this.P.q.length >= QUEUE_MAX) return this.tip('The can is full. Let them out!', 3); this.cmd({ k: 'load', t, n: 1 }, Q.cost); this.did.load = 1; } else { this.cmd({ k: 'send', t, l: this.v.lane, n: 1 }, Q.cost); this.did.sent = 1; }
    this.say('tap'); n.classList.remove('hop'); void n.offsetWidth; n.classList.add('hop');
  }
  rush() { if (!this.canPlay()) return; const on = !this.P.rush; this.cmd({ k: 'rush', v: on ? 1 : 0 }); this.say(on ? 'select' : 'close'); this.tip(on ? 'Rush! Your worms ignore birds and run for the nest.' : 'Your worms stop to bite birds again.', 3); }
  can() {
    if (!this.canPlay()) return; const n = this.P.q.length; if (n) { this.cmd({ k: 'release', l: this.v.lane }); this.loading = false; this.say('go'); buzz(40); this.load(false); return; }
    this.load(!this.loading);
  }
  load(on) { this.loading = on; this.root.classList.toggle('loading', on); this.say(on ? 'open' : 'close'); if (on) this.tip('Tap worms to fill the can. 8 of the same make a Conga Line!', 5); else { this.qKey = ''; this.qN?.remove(); this.qN = null; } this.refresh(); }
  queue(q) {
    const key = q.join(); if (key === this.qKey) return; this.qKey = key; this.qN?.remove(); this.qN = null; if (!q.length) return; const c = {}; for (const t of q) c[t] = (c[t] || 0) + 1;
    this.qN = el('div.canq', [el('div.cq', Object.keys(c).sort((a, b) => WORMS[b].cost - WORMS[a].cost).map((t) => el('span', [face('worm', t, 30), el('b', 'x' + c[t])]))), el('div.cb', barrageFlags(q).map((id) => el('em', BARRAGE.find((b) => b.id === id).n + '!'))), press(el('button.hx', { 'aria-label': 'Empty the can' }, icon('close', 20)), () => { this.cmd({ k: 'unload', all: 1 }); this.load(false); })]); this.stage.append(this.qN);
  }

  // ---- powers
  power(k) {
    if (!this.canPlay()) return; const Q = POWERS[this.side][k], left = ((this.P.cd[k] || 0) - this.sim.st.tick) / TPS; if (this.mode?.p === k) { this.say('close'); return this.cancel(); }
    if (left > 0) { this.say('error'); this.about({ name: Q.name + '.', blurb: 'Ready in ' + Math.ceil(left) + ' seconds.' }); return; } this.did.pow = 1;
    if (!Q.need) { this.cancel(true); this.cmd({ k: 'pow', p: k }); this.about(Q); buzz(20); return; }
    this.say('select'); this.cancel(true); this.enter({ k: Q.need === 'bird' ? 'sic' : 'aim', p: k }); this.hint(Q.name + '.', Q.d, true); if (Q.need === 'bird') { this.v.tips = 'birds'; if (!this.sim.st.B.length) { this.cancel(); this.tip('No birds to bite yet.', 3); } }
  }
  aimAt(cx, cy) {
    const p = this.mode.p; let [x, y] = this.app.board.toWorld(cx, cy); x = clamp(x, 4, W - 4); y = clamp(y, 4, H - 4); if (p !== 'tunnel') { this.v.aim = { x, y, r: POWERS[this.side][p].r, color: p === 'mud' ? '#c98a4b' : '#b6f02e', ok: true }; return; }
    let m = 1e9, s = null; for (const L of geo(this.match.map).lanes) { const a = Math.ceil((L.len * 0.12) / 4), z = Math.floor((L.len * 0.6) / 4); for (let i = 0; i < L.n; i += 2) { const d = (L.X[i] - x) ** 2 + (L.Y[i] - y) ** 2; if (d < m) { m = d; const j = clamp(i, Math.min(a, L.n - 1), Math.min(z, L.n - 1)); s = [L.X[j], L.Y[j]]; } } }
    this.v.aim = { x: s[0], y: s[1], r: 30, color: '#ff6f91', ok: m < 4900, at: [x, y] };
  }
  fire() { const a = this.v.aim, p = this.mode.p; if (!a) return; if (!a.ok) { this.say('error'); this.v.aim = null; return; } const q = a.at || [a.x, a.y]; this.cmd({ k: 'pow', p, x: Math.round(q[0]), y: Math.round(q[1]) }); buzz(25); this.cancel(); }

  // ------------------------------------------------------------- touching the board
  board() {
    const c = this.canvas; let id = null, x0 = 0, y0 = 0, t0 = 0, moved = 0, last = 0;
    const birdAt = (x, y, r = 34) => { let k = null, m = r * r; for (const b of this.sim.st.B) { const d = (b.x - x) ** 2 + (b.y - y) ** 2; if (d < m) { m = d; k = b; } } return k; };
    const holeAt = (x, y) => { let k = -1, m = 56 * 56; MAPS[this.match.map].lanes.forEach((L, i) => { const d = (L.pts[0][0] - x) ** 2 + (L.pts[0][1] - y) ** 2; if (d < m) { m = d; k = i; } }); return k; };
    const lift = () => clamp((moved - 10) * 1.3, 0, 56), steer = (e, end) => { const w = this.sand; if (!w) return; const [x, y] = this.app.board.toWorld(e.clientX, e.clientY); this.v.steer = end ? null : { w: w.id, x, y }; if (end || now() - last > 130) { last = now(); this.cmd({ k: 'steer', w: w.id, x: Math.round(clamp(x, 10, W - 10)), y: Math.round(clamp(y, 10, H - 10)) }); } };
    c.addEventListener('pointerdown', (e) => { if (!this.match || id !== null || e.button > 0) return; e.preventDefault(); id = e.pointerId; try { c.setPointerCapture(id); } catch {} x0 = e.clientX; y0 = e.clientY; t0 = now(); moved = 0; if (!this.canPlay()) return; const k = this.mode?.k; if (k === 'place') this.ghostAt(x0, y0); else if (k === 'aim') this.aimAt(x0, y0); else if (!k && this.sand) steer(e); });
    c.addEventListener('pointermove', (e) => { if (e.pointerId !== id || !this.match) return; moved = Math.max(moved, Math.hypot(e.clientX - x0, e.clientY - y0)); if (!this.canPlay()) return; const k = this.mode?.k; if (k === 'place') this.ghostAt(e.clientX, e.clientY - lift()); else if (k === 'aim') this.aimAt(e.clientX, e.clientY - lift()); else if (!k && this.sand) steer(e); });
    const up = (e, ok) => {
      if (e.pointerId !== id) return; id = null; if (!this.match) return; const k = this.mode?.k; if (!ok) { if (k === 'place' || k === 'aim') { this.v.ghost = null; this.v.aim = null; } this.v.steer = null; return; } if (!this.sim) return;
      const [x, y] = this.app.board.toWorld(e.clientX, e.clientY), tap = moved < 14 && now() - t0 < 700;
      if (this.me < 0) { if (tap) { const b = birdAt(x, y); this.v.sel = b ? b.id : 0; } return; } if (!this.canPlay()) return;
      if (k === 'place') { this.ghostAt(e.clientX, e.clientY - lift()); return this.v.ghost ? this.drop() : undefined; } if (k === 'aim') return this.fire();
      if (k === 'sic') { const b = birdAt(x, y, 60); if (b) { this.cmd({ k: 'pow', p: 'sic', b: b.id }); this.v.sic = b.id; buzz(25); this.cancel(); } return; }
      if (k === 'fly') { const s = this.mode.b; this.cmd({ k: 'fly', b: s, x: Math.round(clamp(x, 20, W - 20)), y: Math.round(clamp(y, 20, H - 20)) }); this.say('place'); this.cancel(); this.select(s); return; }
      if (k === 'fuse') { const b = birdAt(x, y, 46), a = this.mode.b; if (b && this.mates(a).includes(b.id)) this.fuseSheet(a, b.id); else if (!b) { this.cancel(); } return; }
      if (!tap) { if (this.sand) steer(e, true); return; } const h = this.side === 'worms' ? holeAt(x, y) : -1; if (h >= 0) { this.v.lane = h; this.say('select'); this.tip('Worms now come out of the ' + (MAPS[this.match.map].lanes[h].name || 'other hole') + '.', 2.2); return; }
      if (this.sand) return steer(e, true); const b = birdAt(x, y); if (b) { this.say('select'); return this.select(b.id); } const N = MAPS[this.match.map].nest; if (this.side === 'birds' && Math.hypot(x - N.x, y - N.y) < N.r + 14) return this.nestSheet(); if (this.sheet || this.v.sel) { this.say('close'); this.cancel(); }
    };
    c.addEventListener('pointerup', (e) => up(e, true)); c.addEventListener('pointercancel', (e) => up(e, false)); c.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ------------------------------------------------------------- panels
  open(k, n, upd) { this.closeSheet(); this.sheet = { k, n, upd }; this.over.append(n); this.root.classList.add('has-sheet'); return n; }
  closeSheet() { const s = this.sheet; this.sheet = null; if (s) { s.n.remove(); if (s.k === 'bird') this.v.sel = 0; } this.root.classList.remove('has-sheet'); this.stage.style.transform = ''; }
  xBtn() { return press(el('button.ic.x', { 'aria-label': 'Close' }, icon('close', 22)), () => { this.say('close'); this.cancel(); }); }
  mates(id) { const s = this.sim, a = s.birds.get(id); return a ? s.st.B.filter((b) => s.canFuse(a, b)).map((b) => b.id) : []; }
  twin(b) { const s = this.sim; return s.st.B.find((q) => s.canMega(b, q)); }
  pic(b, size, over = {}) { return b.t2 ? face('hybrid', b.t + '+' + b.t2, size, { spec: b.spec, spec2: b.spec2 }) : face('bird', b.t, size, { tier: b.tier, spec: b.spec, mega: b.mega, ...over }); }

  select(id) {
    const b = this.sim.birds.get(id); if (!b) return; if (this.mode) this.cancel(true); const mine = b.o === this.me, who = this.match.players[b.o], n = el('div.panel.bird'); let key = '', hp, kills, costs = [], sellT;
    const build = () => {
      clear(n); costs = []; hp = el('i'); kills = el('small'); const acts = []; const buyB = (cls, c, kids, fn) => { const x = press(el('button.up' + cls, [...kids, c === null ? '' : el('b.pr', money(c))]), () => { if (!this.canPlay()) return; if (c !== null && !this.pay(c, x)) return; fn(); }); if (c !== null) costs.push([x, c]); return x; };
      const head = el('div.who', [el('span.pf', { style: { '--c': COLORS[who.color % 8] } }, this.pic(b, 56)), el('div.nm', [el('h3', fullName(b)), el('div.hpb', hp), kills])]);
      if (mine) { sellT = el('b'); const fly = this.sim.stats.get(b.id)?.fly; const aim = press(el('button.mini', { 'aria-label': 'Who to attack first' }, [icon('target', 24), el('b', AIMS[b.tg])]), () => { this.cmd({ k: 'tg', b: b.id, v: (b.tg + 1) % 3 }); this.say('tap'); }); let sure = 0; const sell = press(el('button.mini', { 'aria-label': 'Sell' }, [icon('sell', 24), sellT]), () => { if (now() - sure > 2500) { sure = now(); sell.classList.add('sure'); this.say('tap'); return; } this.cmd({ k: 'sell', b: b.id }); this.say('cash'); this.cancel(); }); head.append(fly ? press(el('button.mini', { 'aria-label': 'Move patrol' }, [icon('move', 24), el('b', 'Move')]), () => { this.say('select'); this.enter({ k: 'fly', b: b.id }); this.v.sel = b.id; this.hint('Where to?', 'Tap where it should patrol.', true); }) : aim, sell); }
      head.append(this.xBtn()); n.append(head);
      if (mine && !b.mega) {
        const ups = el('div.ups'), up = (spec) => { const u = nextUpgrade(b, spec); if (!u) return null; const taken = !b.t2 && b.tier === 4 && this.sim.st.B.some((o) => o !== b && o.o === this.me && o.t === b.t && !o.t2 && !o.mega && o.tier === 5 && o.spec === b.spec), sp = b.tier === 2 && !b.t2 ? spec : b.spec; const x = buyB(!b.t2 && b.tier === 4 ? '.dino' : b.tier === 2 && !b.t2 ? '.pick' : '', u.c, [b.t2 ? face('hybrid', b.t + '+' + b.t2, 50, { spec: b.spec, spec2: b.spec2 }) : face('bird', b.t, 50, { tier: b.tier + 1, spec: b.tier + 1 > 2 ? sp : -1 }), el('span', [el('h4', u.n), el('small', taken ? 'You already have one of these.' : u.d)])], () => { this.cmd({ k: 'up', b: b.id, s: spec }, u.c); this.say('upgrade'); buzz(15); }); if (taken) x.disabled = true; return x; };
        if (!b.t2 && b.tier === 2) add(ups, [up(0), up(1)]); else { const u = up(0); if (u) add(ups, u); else if (b.t2 || b.tier < 5) add(ups, el('p.max', 'As strong as it gets. Science is scared.')); }
        const tw = this.twin(b), mt = this.mates(b.id); if (tw) { const M = BIRDS[b.t].mega; add(ups, buyB('.mega', M.c, [face('bird', b.t, 50, { tier: 5, spec: 0, mega: 1 }), el('span', [el('h4', M.n), el('small', M.d)])], () => { this.cmd({ k: 'mega', b: b.id, c: tw.id }, M.c); this.say('upgrade'); buzz(60); })); } else if (!b.t2 && b.tier === 5) add(ups, el('p.max', [icon('mega', 24), 'Raise the other ' + BIRDS[b.t].name + ' dinosaur too and they become ' + BIRDS[b.t].mega.n + '.']));
        if (mt.length) acts.push(press(el('button.fuse', [icon('fuse', 26), 'Fuse with a friend', el('b', money(FUSE_COST))]), () => { this.say('open'); if (mt.length === 1) return this.fuseSheet(b.id, mt[0]); this.enter({ k: 'fuse', b: b.id }); this.hint('Fuse with whom?', 'Tap a glowing bird.', true); }));
        n.append(ups); if (acts.length) n.append(el('div.acts', acts));
      } else if (this.side === 'worms') n.append(press(el('button.btn.worm.wide', [icon('sic', 28), "Sic 'em!"]), () => { const left = ((this.P.cd.sic || 0) - this.sim.st.tick) / TPS; if (left > 0) { this.say('error'); return this.app.toast('Ready in ' + Math.ceil(left) + ' seconds'); } this.cmd({ k: 'pow', p: 'sic', b: b.id }); this.cancel(); })); else if (b.mega) n.append(el('p.max', BIRDS[b.t].mega.d)); else n.append(el('p.max', who.name + "'s bird"));
    };
    const upd = () => { const q = this.sim.birds.get(id); if (!q) return this.cancel(); const k = [b.tier, b.spec, b.t2, b.mega, b.hy, b.tg, mine && this.mates(id).join(), mine && this.twin(b)?.id].join('|'); if (k !== key) { key = k; build(); this.shift(); } hp.style.transform = `scaleX(${clamp(b.hp / b.mx, 0, 1)})`; txt(kills, b.kills + ' popped'); if (sellT) txt(sellT, money(b.inv * 0.65)); const c = this.cash; for (const [x, v] of costs) { x.classList.toggle('poor', c < v); x.style.setProperty('--f', clamp(c / v, 0, 1).toFixed(2)); } };
    this.open('bird', n, upd); this.v.sel = id; upd(); this.shift();
  }
  fuseSheet(a, c) {
    const s = this.sim, A = s.birds.get(a), B = s.birds.get(c); if (!A || !B) return this.cancel(); const go = press(el('button.btn.bird.wide', [icon('fuse', 28), 'Fuse them!', el('b', money(FUSE_COST))]), () => { if (!this.canPlay() || !this.pay(FUSE_COST, go)) return; this.cmd({ k: 'fuse', b: a, c }, FUSE_COST); this.say('upgrade'); buzz(40); this.cancel(); });
    this.cancel(true); this.open('fuse', el('div.panel', [el('div.who', [el('div.nm', [el('h3', hybridName(A.t, B.t)), el('small', fullName(A) + ' plus ' + fullName(B) + '. One bird, both attacks. It stands where the ' + BIRDS[A.t].name + ' stands.')]), this.xBtn()]), el('div.mix', [this.pic(A, 62), el('b', '+'), this.pic(B, 62), el('b', '='), face('hybrid', A.t + '+' + B.t, 84, { spec: A.spec, spec2: B.spec })]), go]), () => { if (!s.birds.get(a) || !s.birds.get(c)) this.cancel(); });
  }
  nestSheet() {
    if (!this.canPlay()) return; if (this.sheet?.k === 'nest') { this.say('close'); return this.cancel(); } this.cancel(true); this.say('open'); const n = el('div.panel'); let lv = -1, go, c = 0;
    const upd = () => { const N = this.sim.st.nest; if (N.lvl !== lv) { lv = N.lvl; const u = NEST_UP[lv]; clear(n); n.append(el('div.who', [el('span.pf', face('robin', lv > 1 ? 'angry' : 'happy', 56)), el('div.nm', [el('h3', lv ? NEST_UP[lv - 1].n : 'Mama Robin'), el('small', 'Nest level ' + lv + ' of ' + NEST_UP.length + '. Any bird player can pay.')]), this.xBtn()])); if (u) { c = Math.round(u.c * this.sim.st.F); go = press(el('button.up', [icon('nest', 50), el('span', [el('h4', u.n), el('small', u.d)]), el('b.pr', money(c))]), () => { if (this.canPlay() && this.pay(c, go)) { this.cmd({ k: 'nest' }, c); this.say('upgrade'); } }); n.append(el('div.ups', go)); } else { go = null; n.append(el('p.max', 'Mama has everything she ever wanted.')); } } if (go) { go.classList.toggle('poor', this.cash < c); go.style.setProperty('--f', clamp(this.cash / c, 0, 1).toFixed(2)); } };
    this.open('nest', n, upd); upd();
  }
  dnaSheet() {
    if (!this.canPlay()) return; if (this.sheet?.k === 'dna') { this.say('close'); return this.cancel(); } this.cancel(true); this.say('open'); const n = el('div.panel.dnap'); let key = '', costs = [];
    const upd = () => { const p = this.P, k = Object.values(p.mut).join(); if (k !== key) { key = k; costs = []; clear(n); n.append(el('div.who', [el('div.nm', [el('h3', 'Mutations'), el('small', 'They stay on all your worms, forever.')]), this.xBtn()])); for (const t of Object.keys(MUTATIONS)) { const M = MUTATIONS[t], l = p.mut[t], c = l < 5 ? Math.round(M.c[l] * p.sh) : 0; const x = press(el('button.up.mut', [face('worm', { skin: 'giga', teeth: 'hookworm', slime: 'inchworm' }[t], 44), el('span', [el('h4', M.name), el('small', l >= 4 ? M.perk : M.d), el('span.pips', [0, 1, 2, 3, 4].map((i) => el('i' + (i < l ? '.on' : ''))))]), el('b.pr', c ? money(c) : 'MAX')]), () => { if (!c || !this.canPlay() || !this.pay(c, x)) return; this.cmd({ k: 'mut', t }, c); this.say('upgrade'); buzz(20); }); if (c) costs.push([x, c]); n.append(x); } } const c = this.cash; for (const [x, v] of costs) { x.classList.toggle('poor', c < v); x.style.setProperty('--f', clamp(c / v, 0, 1).toFixed(2)); } };
    this.open('dna', n, upd); upd();
  }
  shoutSheet() {
    if (this.sheet?.k === 'shout') { this.say('close'); return this.cancel(); } this.cancel(true); this.say('open'); const team = this.match.players.map((p, i) => [p, i]).filter(([p, i]) => i !== this.me && p.side === this.side);
    this.open('shout', el('div.panel', [el('div.who', [el('div.nm', el('h3', 'Shout something')), this.xBtn()]), el('div.shouts', SHOUTS.map((s, i) => press(el('button.btn.small', s), () => { if (now() - (this.lastShout || 0) < 1500) return; this.lastShout = now(); this.cmd({ k: 'emote', n: i }); this.say('emote'); this.cancel(); }))), team.length ? el('div.gifts', team.map(([p, i]) => press(el('button.gift', { style: { '--c': COLORS[p.color % 8] } }, [icon('gift', 26), el('span', 'Give ' + p.name), el('b', '$100')]), () => { if (!this.canPlay() || !this.pay(100)) return; this.cmd({ k: 'gift', to: i, n: 100 }, 100); this.say('gift'); }))) : '']));
  }
  back() { if (this.sheet?.k === 'pause') return; if (this.sheet || this.mode) { this.say('close'); this.cancel(); } else this.app.toast('To leave, tap the pause button'); }
  pauseSheet() {
    if (!this.match || this.sheet?.k === 'pause' || this.sim.st.over) return; this.cancel(true); if (this.me >= 0) this.app.pause(true); this.say('open'); this.paused();
  }
  paused(by) {                                                // also called when somebody else paused, or the phone was locked
    const m = this.match; if (!m || this.sheet?.k === 'pause') return; const S = this.app.settings, st = m.sim.st; let was = false;
    const tog = (k, a, b, full) => { const n = press(el('button.ic.big', { 'aria-label': k }), () => { this.app.saveSettings({ [k]: S[k] > 0 ? 0 : full }); this.say('tap'); draw(); }), draw = () => { clear(n).append(icon(S[k] > 0 ? a : b, 30)); n.classList.toggle('off', !(S[k] > 0)); }; draw(); return n; };
    const rows = ['birds', 'worms'].map((side) => el('div.team.' + side, [el('h4', side === 'birds' ? 'Birds' : 'Worms'), ...m.players.map((p, i) => [p, i]).filter(([p]) => p.side === side).map(([p, i]) => el('p', [el('i', { style: { background: COLORS[p.color % 8] } }), el('span', p.name), el('b', String(side === 'birds' ? st.P[i].st.kills : st.P[i].st.sent))]))]));
    const back = () => { this.app.pause(false); this.closeSheet(); this.say('close'); }; let sure = 0; const quit = press(el('button.btn.bad', [icon('home', 26), 'Leave']), () => { if (!sure) { sure = 1; clear(quit).append('Really leave?'); return; } quit.disabled = true; const held = m.online && this.app.net?.match?.paused; if (held && held === (S.name || m.players[this.me]?.name)) { this.app.pause(false); setTimeout(() => this.app.leave(), 200); } else this.app.leave(); });
    const net = m.online && this.app.net, info = net ? el('small.neti') : null, tell = () => { if (info) info.textContent = `Connection ${net.links.filter((l) => l.up).length}/${net.links.length}, ${Math.round(net.rtt) || '?'} ms, version ${window.EB_BUILD}`; }; tell();
    this.open('pause', el('div.veil', el('div.card.pause', [el('h2', by ? by + ' paused' : 'Paused'), press(el('button.btn.go.wide', { id: 'b-resume' }, [icon('play', 26), 'Keep playing']), back), el('div.two', rows), el('div.setr', [tog('music', 'music', 'music', 0.6), tog('sfx', 'sound', 'mute', 0.9), quit]), info])), () => { tell(); if (m.paused) was = true; else if (was) this.closeSheet(); });
  }

  // ------------------------------------------------------------- news from the match
  event(e) {
    const m = this.match; if (!m) return; const st = m.sim.st, name = (i) => m.players[i]?.name || 'Somebody', mine = e.by === this.me, B = e.b && m.sim.birds.get(e.b), birds = this.side === 'birds';
    switch (e.e) {
      case 'place': if (B?.o === this.me && !this.mode) this.v.ghost = null; break;
      case 'rain': if (e.on && this.me < 0) this.banner('Rain!', 'blue'); break;
      case 'up': if (e.dino && B) this.banner((B.o === this.me ? '' : name(B.o) + ': ') + fullName(B) + '!', 'dino', 2.4); break;
      case 'fuse': if (B) this.banner('It is a ' + hybridName(B.t, B.t2) + '!', 'dino', 2.2); else { const q = st.B.find((b) => b.x === e.x && b.y === e.y); if (q) this.banner('It is a ' + hybridName(q.t, q.t2) + '!', 'dino', 2.2); } break;
      case 'mega': this.banner(BIRDS[e.type].mega.n.toUpperCase() + '!', 'dino', 3); buzz(80); break;
      case 'quake': this.banner('SANDWORM!', 'pink', 2.2); buzz(60); break;
      case 'wake': this.banner('The sandworm is awake!', 'pink', 2.4); buzz(40); this.cards.sandworm?.classList.add('fresh'); setTimeout(() => this.cards.sandworm?.classList.remove('fresh'), 9000); this.tip(birds ? 'The sandworm woke up. Keep your strongest birds near the nest!' : this.side === 'worms' ? 'She woke up! Buy the sandworm and drive her with your finger.' : 'Now it gets serious.', 6); break;
      case 'home': if (mine) this.tip('She is full and digs herself home. Burp!', 4); break;
      case 'paid': if (mine) { const few = e.k < 0.5; this.banner((birds ? 'Rain! Seeds! +' : 'Rain! +') + money(e.c), 'blue'); if (few && (this.did.few = (this.did.few || 0) + 1) < 3) this.tip('Rain pays for the worms you sent. You sent few, so you get only ' + money(e.c) + '.', 5); } break;
      case 'barrage': if (e.n >= 10 && (birds || mine)) this.banner(mine ? e.n + ' worms, go go go!' : 'Look out! ' + e.n + ' worms!', 'pink'); break;
      case 'tunnel': if (birds) this.banner('The ground is shaking...', 'pink'); break;
      case 'overtime': this.cancel(true); if (this.loading) this.load(false); this.banner('LAST CALL!', 'pink', 2.4); this.tip(birds ? 'No more worms are coming. Hold on!' : 'No more sending. Win with what is out there!', 5); break;
      case 'loan': if (mine) { this.banner('The bank lends you worms!', 'gold'); this.tip('You ran out. Here is some money, spend it well.', 4); } break;
      case 'gift': if (e.to === this.me) { this.app.toast(name(e.from) + ' gave you ' + money(e.amt)); this.say('gift'); } break;
      case 'eaten': if (e.own === this.me) { buzz(45); if (now() - (this.eatT || 0) > 2500) { this.eatT = now(); this.app.toast('Your ' + BIRDS[e.type].name + ' got eaten!' + (e.back ? ' Insurance pays ' + money(e.back) : ''), 'bad'); } } break;
      case 'nestUp': this.banner(NEST_UP[e.lvl - 1]?.n + '!', 'gold'); break;
      case 'mutate': if (mine) this.banner(MUTATIONS[e.k].name + ' ' + e.lvl, 'pink', 1.3); break;
      case 'end': this.cancel(true); this.root.classList.add('ended'); this.bans = []; this.banT = 0; this.banner(e.winner === 'birds' ? 'BIRDS WIN!' : 'WORMS WIN!', e.winner === 'birds' ? 'gold' : 'pink', 9); buzz(120); break;
    }
  }
  status(s) { const on = !s || s === 'ok' || s.online !== false; this.netN?.classList.toggle('hide', on); const by = this.app.net?.match?.paused; if (by && this.match?.online) this.paused(typeof by === 'string' ? by : ''); }
  bubble(g, k, p) {                                           // a shout, drawn on the board in world units
    const t = SHOUTS[k % SHOUTS.length], i = this.sim ? this.sim.st.P.indexOf(p) : -1, who = this.match?.players[i]; g.save(); g.font = '30px "Lilita One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = Math.max(70, g.measureText(t).width + 30);
    g.beginPath(); const r = 16, x = -w / 2, y = -24, h = 46; g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.lineTo(8, y + h); g.lineTo(-4, y + h + 13); g.lineTo(-9, y + h); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#2a1820'; g.stroke(); g.fillStyle = p?.side === 'worms' ? '#c43f63' : '#1c6fa8'; g.fillText(t, 0, 0);
    if (who) { g.font = '19px "Lilita One", sans-serif'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeText(who.name, 0, -38); g.fillStyle = COLORS[who.color % 8]; g.fillText(who.name, 0, -38); } g.restore();
  }
}
