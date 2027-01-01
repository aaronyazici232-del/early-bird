// Every screen outside a match: title, solo, online, join, lobby, how to play, who's who, settings, results.
import { el, add, clear, face, press, money, mmss } from './dom.js';
import { icon } from './icons.js';
import { qr } from './qr.js';
import { hero } from '../art/title.js';
import { SCENERY, nest as drawNest } from '../art/index.js';
import { BIRDS, WORMS, BIRD_IDS, WORM_IDS, POWERS, REACTIONS, BARRAGE, LENGTHS, LEVELS, COLORS, duoName, hybridName } from '../data.js';
import { MAPS, W, H } from '../maps.js';
import { geo } from '../sim.js';

const MAP_IDS = Object.keys(MAPS), EL_NAMES = { poop: 'Poop', fire: 'Fire', water: 'Water', ice: 'Ice', zap: 'Zap', yolk: 'Yolk' };
const TIPS = ['Worms are not the bad guys. They were here first.', 'A goose does not negotiate.', 'The pigeon knows what it did.', 'Nobody has ever won an argument with a goose.', 'Early worm gets eaten. Think about it.', 'Mama Robin has been up since four.', 'The sandworm is just a very confident worm.', 'Do not feed the seagull. It remembers.'];
const PARTY = ['Happy New Year! The worms promised to eat less. They lied.', 'New year, same goose.', 'Mama Robin stayed up for the fireworks. She is not okay.', 'Happy New Year! The early bird is still asleep.'], party = () => { const d = new Date(), k = d.getMonth() * 100 + d.getDate(); return k === 1131 || k <= 2; };
const thumbs = new Map();
function mapThumb(id, w) {                                     // painted once, a moment later, so that screens open at once
  const dpr = Math.min(2, window.devicePixelRatio || 1), c = el('canvas.thumb'); c.width = w * dpr; c.height = w * 1.25 * dpr; c.style.width = w + 'px'; c.style.height = w * 1.25 + 'px'; const key = id + w, put = () => c.getContext('2d').drawImage(thumbs.get(key), 0, 0);
  if (thumbs.has(key)) { put(); return c; } setTimeout(() => { if (!thumbs.has(key)) { const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const g = s.getContext('2d'), k = s.width / W; g.scale(k, k); try { SCENERY[id].ground(g, geo(id), W, H); for (const L of MAPS[id].lanes) { g.save(); g.translate(L.pts[0][0], L.pts[0][1]); SCENERY[id].hole(g, { color: L.color, t: 0 }); g.restore(); } g.translate(MAPS[id].nest.x, MAPS[id].nest.y); drawNest(g, { hp: 1, lvl: 0, t: 0, atk: 0, look: -1.57 }); } catch (e) { console.warn(e); } thumbs.set(key, s); } put(); }, 60 + thumbs.size * 20); return c;
}
const B = (cls, ic, text, fn, o = {}) => press(el('button.btn' + cls, o, [ic ? icon(ic, 28) : '', text]), fn);
const dot = (c) => el('i.dot', { style: { background: COLORS[c % 8] } });

export class Menus {
  constructor(app, root) { this.app = app; this.root = root; this.name = ''; addEventListener('resize', () => { if (this.name === 'title') this.paint(); }); }
  say(s) { this.app.audio.ui(s); }
  hide() { this.name = ''; this.root.classList.add('hide'); clear(this.root); }
  show(name, p = {}) { this.name = name; this.par = p; this.root.classList.remove('hide'); clear(this.root); this.root.className = 'scr-' + name; this.status_ = null; (this[name] || this.title).call(this, p); }
  back() { const v = this.root.querySelector('.sheet'); if (v) return v.remove(); if (this.name === 'lobby') return this.app.toast('To leave the room, tap the arrow'); if (this.name && this.name !== 'title' && this.goBack) { this.say('close'); this.goBack(); } }
  page(title, back, kids, foot) { this.goBack = back; const body = el('div.body.scroll', el('div.in', kids)); add(this.root, [el('header', [back ? press(el('button.ic', { 'aria-label': 'Back' }, icon('back', 28)), () => { this.say('close'); back(); }) : el('span.ic0'), el('h1', title), el('span.ic0')]), body, foot ? el('footer', foot) : '']); return body; }

  // ------------------------------------------------------------- title
  title() {
    const S = this.app.settings; const k = this.app.kept(); this.cv = el('canvas.hero'); add(this.root, [this.cv, el('div.home', [k ? B('.worm.huge', 'play', ['Continue', el('small', MAPS[k.o.map].name + ', ' + mmss(k.o.len * 60 - k.tick / 20) + ' left')], () => { this.say('start'); this.app.resume(); }, { id: 'm-continue' }) : null, el('p.tip', (party() ? PARTY : TIPS)[(Math.random() * (party() ? PARTY : TIPS).length) | 0]), B('.bird.huge', 'team', 'Play with family', () => { this.say('open'); this.app.go('online'); }, { id: 'm-online' }), B('.go.huge', 'robot', 'Play the computer', () => { this.say('open'); this.app.go('solo'); }, { id: 'm-solo' }),
      el('div.trio', [B('.small', 'help', 'How', () => { this.say('open'); this.app.go('how'); }), B('.small', 'book', "Who's who", () => { this.say('open'); this.app.go('almanac'); }), B('.small', 'gear', 'Settings', () => { this.say('open'); this.app.go('settings'); })])])]); this.paint(); if (!S.hello) { S.hello = 1; this.app.saveSettings({ hello: 1 }); }
  }
  paint() { const c = this.cv; if (!c?.isConnected) return; const r = c.getBoundingClientRect(), d = Math.min(2.5, window.devicePixelRatio || 1); if (!r.width) return; c.width = r.width * d; c.height = r.height * d; const g = c.getContext('2d'); g.scale(d, d); try { hero(g, r.width, r.height); } catch (e) { console.warn(e); } }

  // ------------------------------------------------------------- small building blocks
  pick(list, get, put, cls = '') { const n = el('div.pick' + cls), draw = () => { clear(n); for (const [v, label, sub] of list) n.append(press(el('button' + (get() === v ? '.on' : ''), [el('b', label), sub ? el('small', sub) : '']), () => { put(v); this.say('tap'); draw(); })); }; draw(); return n; }
  mapPick(get, put, can = true) { const n = el('div.maps.scroll'), draw = () => { for (const b of n.children) b.classList.toggle('on', b.dataset.m === get()); }; for (const id of MAP_IDS) n.append(press(el('button', { data: { m: id }, disabled: !can }, [mapThumb(id, 84), el('b', MAPS[id].name)]), () => { put(id); this.say('tap'); draw(); })); draw(); n.draw = draw; return n; }
  who() {                                                     // name and colour
    const S = this.app.settings, inp = el('input', { type: 'text', maxLength: 14, placeholder: 'Your nickname', value: S.name, autocomplete: 'off', id: 'm-name', spellcheck: false, 'aria-label': 'Your nickname' }); inp.addEventListener('input', () => this.app.saveSettings({ name: inp.value.replace(/\s+/g, ' ').trim().slice(0, 14) })); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
    const cs = el('div.cols'), draw = () => { clear(cs); COLORS.forEach((c, i) => cs.append(press(el('button' + (i === S.color ? '.on' : ''), { style: { background: c }, 'aria-label': 'Colour ' + (i + 1) }), () => { this.app.saveSettings({ color: i }); this.say('tap'); draw(); }))); }; draw(); return el('div.card.me', [el('label', { htmlFor: 'm-name' }, 'Who are you?'), inp, cs]);
  }
  needName() { const S = this.app.settings; if (S.name) return true; const i = this.root.querySelector('#m-name'); this.app.toast('Pick a nickname first'); this.say('error'); i?.focus(); return false; }
  side(get, put) { const n = el('div.sides'), draw = () => { clear(n); for (const [s, t, d, f] of [['birds', 'Birds', 'Build and defend', face('bird', 'hen', 74)], ['worms', 'Worms', 'Send and bite', face('worm', 'wiggler', 74)]]) n.append(press(el('button.' + s + (get() === s ? '.on' : ''), [f, el('b', t), el('small', d)]), () => { put(s); this.say('select'); draw(); })); }; draw(); return n; }

  // ------------------------------------------------------------- alone
  solo() {
    const S = this.app.settings, beat = S.beat || [], next = [0, 1, 2, 3].find((l) => !beat[l]) ?? 3, q = (this.soloQ ||= { side: 'birds', map: 'backyard', len: 5, level: next, mates: 0, foes: 1, ...S.solo }), set = (k) => (v) => (q[k] = v), get = (k) => () => q[k];
    this.page('Play the computer', () => this.app.go('title'), [this.side(get('side'), set('side')), el('h3', 'Map'), this.mapPick(get('map'), set('map')), el('h3', 'How tough?'), this.pick(LEVELS.map((l, i) => [i, l, beat[i] ? 'beaten!' : ['first game', 'fair fight', 'spicy', 'good luck'][i]]), get('level'), set('level')), el('h3', 'How long?'), this.pick(LENGTHS.map((l) => [l.min, l.name, l.min + ' min']), get('len'), set('len')), el('div.half', [el('div', [el('h3', 'Helpers'), this.pick([0, 1, 2].map((n) => [n, String(n)]), get('mates'), set('mates'))]), el('div', [el('h3', 'Opponents'), this.pick([1, 2, 3].map((n) => [n, String(n)]), get('foes'), set('foes'))])])],
      B('.go.huge', 'play', 'Start', () => { this.say('go'); this.app.saveSettings({ solo: { side: q.side, map: q.map, len: q.len, mates: q.mates, foes: q.foes } }); this.app.startLocal({ ...q }); }, { id: 'm-start' }));
  }

  // ------------------------------------------------------------- with the family
  online() {
    const code = el('input.code', { type: 'text', maxLength: 5, placeholder: 'ABCDE', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, id: 'm-code', 'aria-label': 'Room code', inputMode: 'text' }); code.addEventListener('input', () => { code.value = code.value.toUpperCase().replace(/[^A-Z2-9]/g, ''); if (code.value.length === 5) code.blur(); });
    this.msg = el('p.msg'); this.page('Play with family', () => this.app.go('title'), [this.who(), el('div.card', [el('h2', 'Start a room'), el('p', 'One phone does this. The others scan its code.'), B('.bird.wide', 'plus', 'Make a room', () => this.host(), { id: 'm-host' })]), el('div.card', [el('h2', 'Join a room'), el('p', 'Type the five letters from the other phone.'), el('div.join', [code, B('.go', 'next', 'Join', () => { if (code.value.length !== 5) { this.say('error'); return this.app.toast('The code has five letters'); } this.enter(code.value); }, { id: 'm-join' })])]), this.msg]);
  }
  join(p) { this.msg = el('p.msg'); this.page('Join the game', () => { history.replaceState(null, '', location.pathname); this.app.go('title'); }, [el('div.card.mid', [el('p', 'You are invited to room'), el('div.bigcode', p.code)]), this.who(), this.msg], B('.go.huge', 'next', 'Join the game', () => this.enter(p.code), { id: 'm-join' })); }
  busy(t) { if (this.msg?.isConnected) { clear(this.msg); if (t) add(this.msg, [el('i.spin'), t]); } for (const b of this.root.querySelectorAll('.btn')) b.disabled = !!t; }
  async host() { if (!this.needName()) return; this.say('open'); this.busy('Calling the birds...'); try { if (await Promise.race([window.EB_CHECK?.(), new Promise((r) => setTimeout(r, 2500))])) return; await this.app.host(); } catch (e) { this.fail(e); } }
  async enter(code) {                                          // the first phone may be busy sending the link, so keep knocking for a while
    if (!this.needName()) return; this.say('open'); const scr = this.name, t0 = Date.now(); this.busy('Looking for room ' + code + '...');
    for (;;) { try { await this.app.join(code); history.replaceState(null, '', location.pathname); return; } catch (e) { if (this.name !== scr) return; if (e?.reason !== 'notfound' || Date.now() - t0 > 45000) { this.fail(e); return; } history.replaceState(null, '', location.pathname + location.search + '#' + code); if (await window.EB_CHECK?.()) return; this.busy('Nobody answers yet. The first phone needs the game open...'); await new Promise((r) => setTimeout(r, 400)); if (this.name !== scr) return; } }
  }
  fail(e) { if (!this.msg?.isConnected) return; this.busy(''); this.say('error'); this.msg.textContent = { offline: 'No connection. Check your internet and try again.', notfound: 'Nobody answered. Check the five letters, and keep the game open on the first phone. Still nothing? Reload the page on both phones.', full: 'That room is full.' }[e?.reason] || 'That did not work. Try once more.'; if (!e?.reason) console.warn(e); }

  link(code) { return location.origin + location.pathname.replace(/index\.html$/, '') + '#' + code; }
  lobby(l) {
    if (l.code && !l.players) { this.L = null; this.lob = null; if (this.app.net?.lobby) l = this.app.net.lobby; else return this.page('Room ' + l.code, () => this.app.leave(), el('p.msg', [el('i.spin'), 'Opening the room...'])); }
    if (this.name === 'results') { if (l.phase === 'lobby') { this.again?.(); } return; } if (this.name !== 'lobby') return; const net = this.app.net; if (!net) return; const host = net.isHost, key = l.code + host; if (this.lob?.key !== key || !this.lob.n.isConnected) this.buildLobby(l, host, key); this.lob.upd(l);
  }
  buildLobby(l, host, key) {
    clear(this.root); const net = this.app.net, teams = { birds: el('div.list'), worms: el('div.list') }, cfg = el('p.cfg'), go = host ? B('.go.huge', 'play', 'Start the match', () => this.start(), { id: 'm-go' }) : el('button.btn.huge.wait', { id: 'm-ready' }), maps = host ? this.mapPick(() => net.lobby.cfg.map, (m) => net.setCfg({ map: m })) : null, lens = host ? this.pick(LENGTHS.map((q) => [q.min, q.name, q.min + ' min']), () => net.lobby.cfg.len, (v) => net.setCfg({ len: v })) : null; if (!host) press(go, () => { const me = net.lobby.players.find((p) => p.id === net.me); net.setMe({ ready: !me?.ready }); this.say('tap'); });
    const url = this.link(l.code), box = el('div.card.invite', [el('div.q', qr(url, 118)), el('div', [el('small', 'Point a camera at this, or type'), el('div.bigcode', l.code), B('.small', 'share', 'Send link', () => this.share(url), { id: 'm-share' })])]);
    const col = (s, t) => el('div.tcol.' + s, [press(el('button.thead', [face(s === 'birds' ? 'bird' : 'worm', s === 'birds' ? 'hen' : 'wiggler', 44), el('b', t), el('small', 'tap to join')]), () => { net.setMe({ side: s }); this.say('select'); }), teams[s], host ? press(el('button.addbot', [icon('robot', 24), 'Add computer']), () => { net.addBot(s, 1); this.say('tap'); }) : '']);
    const b = this.page('Your room', () => this.app.leave(), [box, el('div.teams', [col('birds', 'Birds'), col('worms', 'Worms')]), host ? el('div', [el('h3', 'Map'), maps, el('h3', 'How long?'), lens]) : cfg], go); let last = '';
    const upd = (q) => {
      for (const s of ['birds', 'worms']) { const list = q.players.filter((p) => p.side === s), k = JSON.stringify(list.map((p) => [p.id, p.name, p.color, p.ready, p.on, p.level, p.id === q.host])); if (teams[s].k === k) continue; teams[s].k = k; clear(teams[s]); for (const p of list) { const mine = p.id === net.me, row = el('div.pl' + (mine ? '.mine' : '') + (p.on === false ? '.off' : '') + (p.bot ? '.bot' : p.ready ? '.ready' : ''), [dot(p.color), el('span', p.name || 'Somebody'), p.bot ? (host ? press(el('button.lv', LEVELS[p.level ?? 1]), () => { net.setBot(p.id, { level: ((p.level ?? 1) + 1) % 4 }); this.say('tap'); }) : el('small', LEVELS[p.level ?? 1])) : p.id === q.host ? el('small', 'host') : '', host && !mine ? press(el('button.kick', { 'aria-label': 'Remove ' + p.name }, icon('close', 18)), () => { net.remove(p.id); this.say('close'); }) : '']); teams[s].append(row); } if (!list.length) teams[s].append(el('p.none', 'Nobody yet')); }
      const k = q.cfg.map + q.cfg.len; if (k !== last) { last = k; maps?.draw(); if (!host) { clear(cfg); add(cfg, [mapThumb(q.cfg.map, 74), el('span', [el('b', MAPS[q.cfg.map]?.name || ''), el('br'), (LENGTHS.find((x) => x.min === q.cfg.len)?.name || '') + ', ' + q.cfg.len + ' minutes'])]); } }
      if (!host) { const me = q.players.find((p) => p.id === net.me), h = q.players.find((p) => p.id === q.host); go.classList.toggle('go', !me?.ready); txt(go, q.phase === 'match' ? 'They are playing. You are in the next one!' : me?.ready ? 'Waiting for ' + (h?.name || 'the host') + '...' : "I'm ready!"); }
    };
    this.lob = { key, n: b, upd };
  }
  start() { const net = this.app.net, l = net.lobby, n = (s) => l.players.filter((p) => p.side === s).length; for (const s of ['birds', 'worms']) if (!n(s)) { net.addBot(s, 1); this.app.toast('A computer joins the ' + s); } this.say('go'); setTimeout(() => net.start({ seed: (Math.random() * 2 ** 31) | 0 }), 60); }
  async share(url) { const d = { title: 'Early Bird', text: 'Birds against worms. Come play!', url }; try { if (navigator.share) { await navigator.share(d); return; } } catch (e) { if (e?.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url); this.app.toast('Link copied. Paste it in your family chat!'); } catch { this.app.toast(url); } }
  status(s) { if (this.name === 'lobby' && s && s.online === false) { if (!this.status_) { this.status_ = 1; this.app.toast('Connection lost. Trying again...'); } } else this.status_ = null; }

  // ------------------------------------------------------------- how to play
  how() {
    const row = (f, h, t) => el('div.card.rule', [el('div.fs', f), el('div', [el('h3', h), el('p', t)])]), F = (k, i, o) => face(k, i, 54, o);
    this.page('How to play', () => this.app.go('title'), [row([F('bird', 'hen')], 'Birds defend', 'Drag birds next to the path. They fight by themselves. Every worm you pop pays you.'), row([F('worm', 'wiggler')], 'Worms attack', 'Tap worms to send them, hold to send a crowd. Every bite pays you, and rain pays you for the worms you sent.'), row([F('robin', 'happy')], 'Who wins?', 'Birds win when the time runs out. Worms win when the nest breaks, or when they took back all the land.'), row([F('bird', 'goose', { tier: 4, spec: 0 }), F('bird', 'goose', { tier: 5, spec: 0 })], 'Birds become dinosaurs', 'Tap a bird to upgrade it. Level five is a dinosaur. Both dinosaurs of one kind together become something nobody should see.'), row([F('bird', 'pigeon', { tier: 1 }), F('bird', 'firehawk')], 'Combos', 'Poop plus fire goes boom. Mix birds with different powers and stand them close together.'), row([F('hybrid', 'hen+owl')], 'Fusion', 'Two strong birds that stand close can fuse into one very confused, very strong bird.'), row([F('worm', 'giga'), F('worm', 'sandworm')], 'The big ones', 'Save up for the Giga Worm. The sandworm sleeps until late in the match. Then you can buy her and drive her with your finger.'), row([icon('home', 50)], 'Make it an app', 'Open the share menu of your browser and choose "Add to Home Screen". Then it fills the whole screen.')]);
  }

  // ------------------------------------------------------------- who's who
  almanac() {
    let tab = 'birds'; const grid = el('div.grid'), tabs = this.pick([['birds', 'Birds'], ['worms', 'Worms'], ['combos', 'Combos']], () => tab, (t) => { tab = t; draw(); });
    const draw = () => { clear(grid); grid.className = 'grid ' + tab; if (tab === 'combos') { for (const k in REACTIONS) { const [a, b] = k.split('+'), R = REACTIONS[k]; grid.append(el('div.card.rx', [el('h3', R.n), el('small', EL_NAMES[a] + ' + ' + EL_NAMES[b]), el('p', R.d)])); } for (const b of BARRAGE) grid.append(el('div.card.rx.w', [el('h3', b.n), el('small', "Can o' worms"), el('p', b.d)])); return; } const D = tab === 'birds' ? BIRDS : WORMS; for (const t of tab === 'birds' ? BIRD_IDS : WORM_IDS.filter((x) => !WORMS[x].hidden)) grid.append(press(el('button.who1', [face(tab === 'birds' ? 'bird' : 'worm', t, 68), el('b', D[t].name)]), () => { this.say('open'); this.detail(tab, t); })); };
    this.page("Who's who", () => this.app.go('title'), [tabs, grid]); draw();
  }
  detail(tab, t) {
    const kids = []; if (tab === 'birds') { const Q = BIRDS[t], line = (spec) => el('div.path', [0, 1, 2].map((i) => el('div', [face('bird', t, 62, { tier: i + 3, spec }), el('b', (spec ? Q.B : Q.A)[i].n), el('small', (spec ? Q.B : Q.A)[i].d)]))); kids.push(el('div.top1', [face('bird', t, 96), el('div', [el('h2', Q.name), el('p', Q.role + '. ' + money(Q.cost)), el('p', Q.blurb)])]), el('h3', 'Grows up to be'), line(0), el('h3', 'Or'), line(1), el('div.card.mega1', [face('bird', t, 84, { tier: 5, spec: 0, mega: true }), el('div', [el('h3', Q.mega.n), el('p', Q.mega.d)])]), el('h3', 'Best friends'), el('div.duos', BIRD_IDS.filter((x) => x !== t).map((x) => el('span', [face('bird', x, 34), el('b', duoName(t, x))])))); }
    else { const Q = WORMS[t]; kids.push(el('div.top1', [face('worm', t, 110), el('div', [el('h2', Q.name), el('p', Q.role + '. ' + money(Q.cost)), el('p', Q.blurb)])])); }
    const v = el('div.sheet', el('div.card.scroll', [press(el('button.ic.x', { 'aria-label': 'Close' }, icon('close', 24)), () => { this.say('close'); v.remove(); }), ...kids])); v.addEventListener('pointerup', (e) => { if (e.target === v) v.remove(); }); this.root.append(v);
  }

  // ------------------------------------------------------------- settings
  settings() {
    const S = this.app.settings, slide = (k, ic, label) => { const i = el('input', { type: 'range', min: 0, max: 1, step: 0.05, id: 'm-' + k, 'aria-label': label }); i.value = S[k]; i.addEventListener('input', () => this.app.saveSettings({ [k]: +i.value })); i.addEventListener('change', () => this.say('cash')); return el('label.slide', { htmlFor: 'm-' + k }, [icon(ic, 32), el('span', label), i]); };
    this.page('Settings', () => this.app.go('title'), [this.who(), el('div.card.set', [slide('music', 'music', 'Music'), slide('sfx', 'sound', 'Sounds'), /iPhone/.test(navigator.userAgent) ? el('p', 'No sound? Flip the silent switch of your iPhone.') : null]), el('div.card.set', [el('h3', 'Picture quality'), this.pick([['auto', 'Auto'], [0, 'Fast'], [1, 'Nice'], [2, 'Best']], () => S.quality, (v) => this.app.saveSettings({ quality: v })), el('p', 'If the game feels slow, pick Fast.')]), B('.wide', 'help', 'Show the first tips again', () => { this.app.saveSettings({ seen: {} }); this.app.toast('The tips are back'); this.say('tap'); }), el('p.mini1', 'Early Bird, version ' + window.EB_BUILD)]);
  }

  // ------------------------------------------------------------- results
  results(r) {
    const won = r.me < 0 ? null : r.players[r.me].side === r.winner, b = r.winner === 'birds', top = (k, side) => { let m = 0, i = -1; r.players.forEach((p, j) => { if ((!side || p.side === side) && (p.stats[k] || 0) > m) { m = p.stats[k]; i = j; } }); return [i, m]; }, aw = r.players.map(() => []);
    for (const [k, side, name, unit] of [['kills', 'birds', 'Worm Terminator', 'popped'], ['combo', 'birds', 'Combo Chef', 'combos'], ['stolen', 'birds', 'Master Thief', '$'], ['heal', 'birds', 'Nurse of the Year', 'healed'], ['eaten', 'worms', 'Bottomless Belly', 'birds eaten'], ['big', 'worms', 'Traffic Jam', 'worms in one can'], ['sent', 'worms', 'Worm Factory', 'sent'], ['dmg', null, 'Heavy Hitter', 'damage'], ['earned', null, 'Money Bags', '$']]) { const [i, v] = top(k, side); if (i >= 0 && aw[i].length < 2) aw[i].push([name, unit === '$' ? money(v) : Math.round(v).toLocaleString('en-US') + ' ' + unit]); }
    const why = { nest: 'The nest is gone. Mama Robin moves to Florida.', land: 'All the land belongs to the worms again.', broke: 'The worms ran out of money.', clock: 'The nest made it through the morning.' }[r.why] || (b ? 'The nest made it through the morning.' : 'The worms are home again.'), kids = [];
    kids.push(el('div.win.' + r.winner, [el('div.wf', b ? [face('bird', 'hen', 78), face('bird', 'goose', 104, { tier: 5, spec: 0 }), face('bird', 'penguin', 78, { tier: 1 })] : [face('worm', 'hookworm', 78), face('worm', 'sandworm', 104), face('worm', 'inchworm', 78)]), el('h2', b ? 'Birds win!' : 'Worms win!'), el('p', why), el('p.mini1', MAPS[r.map].name + ', ' + mmss(r.time))]));
    if (r.beat !== undefined) { kids.push(el('div.card.beat', [icon('trophy', 34), el('p', r.beat < 3 ? 'You beat ' + LEVELS[r.beat] + '! Next up: ' + LEVELS[r.beat + 1] + '.' : 'You beat Dino. Nobody in this family is safe from you.')])); if (this.soloQ && r.beat < 3) this.soloQ.level = r.beat + 1; }
    kids.push(...r.players.map((p, i) => [p, i]).sort((x, y) => (x[0].side === r.winner ? 0 : 1) - (y[0].side === r.winner ? 0 : 1)).map(([p, i]) => el('div.card.res.' + p.side + (i === r.me ? '.mine' : ''), [dot(p.color), el('div', [el('h3', p.name + (i === r.me && p.name !== 'You' ? ' (you)' : '')), ...aw[i].map(([n, v]) => el('p.aw', [icon('trophy', 20), el('b', n), el('span', v)]))]), face(p.side === 'birds' ? 'bird' : 'worm', p.side === 'birds' ? 'hen' : 'wiggler', 40)])));
    const net = this.app.net; let foot; if (r.online && net) { const room = () => { this.app.go('lobby', net.lobby || { code: '' }); if (net.lobby) this.lobby(net.lobby); }; this.again = null; const go = B('.go.huge', 'team', 'Back to the room', () => { this.say('open'); if (net.isHost) net.backToLobby(); room(); }, { id: 'm-room' }); foot = [go, B('', 'home', 'Leave', () => this.app.leave())]; } else foot = [B('.go.huge', 'play', 'Again!', () => { this.say('go'); this.app.rematch(false); }, { id: 'm-again' }), el('div.trio', [B('.small', 'swap', 'Swap sides', () => { this.say('go'); this.app.rematch(true); }), B('.small', 'gear', 'Change', () => this.app.go('solo')), B('.small', 'home', 'Home', () => this.app.leave())])];
    this.page(won === null ? 'Game over' : won ? 'You won!' : 'Good fight!', null, kids, foot);
  }
}
const txt = (n, v) => { if (n.textContent !== v) n.textContent = v; };
