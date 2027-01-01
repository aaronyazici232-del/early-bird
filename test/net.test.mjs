// Proves js/net.js: several phones in one process, the real simulation, the real Match class out of
// js/main.js and real MQTT brokers (aedes) on localhost.
//   npm i --no-save --prefix test aedes ws       once; --prefix test leaves the project's own node_modules alone
//   node test/net.test.mjs
// Time is virtual: it moves on in small steps and waits for this process, so a busy machine cannot
// break a check. Loss, doubles, delay and reordering happen between each phone and each broker.
import http from 'node:http'; import fs from 'node:fs'; import { createRequire } from 'node:module';
import { Net, Playback, MqttLink, MqttReader, Vault, whoAmI, cleanName, cleanCmd, MAX_PLAYERS } from '../js/net.js';
import { Sim, TPS } from '../js/sim.js'; import { Bot } from '../js/ai.js';
let Aedes, WebSocketServer, createWebSocketStream;
try { const need = createRequire(new URL('./node_modules/', import.meta.url)); ({ Aedes } = need('aedes')); ({ WebSocketServer, createWebSocketStream } = need('ws')); } catch (e) { console.log('FAIL  no broker to test with. Run: npm i --no-save --prefix test aedes ws   (' + e.message.split('\n')[0] + ')'); process.exit(2); }
const Match = new Function('Sim', 'TPS', 'Bot', 'Playback', /^class Match \{[\s\S]*?^\}/m.exec(fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8'))[0] + '\nreturn Match;')(Sim, TPS, Bot, Playback);

// ------------------------------------------------------------------ results
let failed = 0, count = 0; const bugs = [], notes = [], t00 = performance.now();
function check(name, ok, note = '') { count++; if (!ok) failed++; console.log((ok ? 'ok    ' : 'FAIL  ') + name + (note ? '  (' + note + ')' : '')); if (!ok && bugs.length) console.log('      first internal error: ' + bugs[0].slice(0, 500)); return ok; }
const sec = (ms) => (ms / 1000).toFixed(1) + ' s';
process.on('unhandledRejection', (e) => { bugs.push('unhandled rejection: ' + (e?.stack || JSON.stringify(e))); });

// ------------------------------------------------------------------ virtual time, brokers, a bad mobile network
let vt = 1000; const now = () => vt, STEP = 10, mail = [], phones = new Set(), air = { loss: 0, dup: 0, min: 20, max: 45 };
async function pass(ms, until) {
  const end = vt + ms;
  while (vt < end) {
    if (until?.()) return true;
    const t = performance.now(); let k = 0; do { await new Promise((r) => setImmediate(r)); k++; } while (k < 4 || performance.now() - t < 0.8);
    vt += STEP; for (let i = 0; i < mail.length;) if (mail[i].at <= vt) { const f = mail[i].f; mail[i] = mail.at(-1); mail.pop(); f(); } else i++;
    for (const p of phones) p.frame();
  }
  return !!until?.();
}
async function drive(p, ms = 12000) { let done = null; const t = vt; p.then((v) => { done = { v }; }, (e) => { done = { e }; }); await pass(ms, () => done); return { ...(done || { e: { reason: 'never settled' } }), ms: vt - t }; }
async function broker(port = 0) {
  const a = await Aedes.createBroker(), web = http.createServer(), wss = new WebSocketServer({ server: web });
  wss.on('connection', (ws, q) => { const s = createWebSocketStream(ws); s.on('error', () => {}); a.handle(s, q); }); await new Promise((r) => web.listen(port, '127.0.0.1', r)); port = web.address().port;
  return { port, url: `ws://127.0.0.1:${port}/mqtt`, kill: () => new Promise((r) => { for (const c of wss.clients) c.terminate(); wss.close(); web.close(() => a.close(r)); web.closeAllConnections?.(); }) };
}
class Air {                                              // what lies between one phone and one broker; same interface as MqttLink
  constructor(phone, url, topic) { this.p = phone; this.url = url; const l = (this.l = new MqttLink(url, topic, now)); l.onmessage = (b) => this.carry(b); l.onchange = () => this.onchange?.(); }
  get off() { return !!this.p.only && this.p.only !== this.url; } get up() { return this.l.up && !this.off; } get tried() { return this.l.tried; } get heard() { return this.p.cut ? Math.min(this.p.cut, this.l.heard) : this.l.heard; }
  open() { this.l.open(); } close() { this.l.close(); } tick(t) { this.l.tick(t); } wake(t, long) { this.l.wake(t, long); } publish(b) { return !this.p.cut && !this.p.frozen && !this.off && this.l.publish(b); }
  carry(b) { if (Math.random() < air.loss) return; for (let k = Math.random() < air.dup ? 2 : 1; k > 0; k--) mail.push({ at: vt + air.min + Math.random() * (air.max - air.min), f: () => { if (!this.p.cut && !this.p.frozen && !this.off) this.onmessage?.(b); } }); }
}

// ------------------------------------------------------------------ a phone: the part of js/main.js that matters here
const sentAt = new Map(), delays = { host: [], guest: [] }; let stamp = 1000; const command = Sim.prototype.command; let acting = null;
Sim.prototype.command = function (pi, c) { if (acting && c.k === 'emote' && sentAt.has(c.n) && sentAt.get(c.n).p === acting) { delays[sentAt.get(c.n).host ? 'host' : 'guest'].push(vt - sentAt.get(c.n).t); sentAt.delete(c.n); } return command.call(this, pi, c); };
class Phone {
  constructor(name, mem = new Map()) {
    this.name = name; this.mem = mem; this.cut = 0; this.frozen = this.dark = this.plays = false; this.toasts = []; this.starts = this.ends = this.snaps = this.over = 0; this.hashes = new Map(); this.board = { w: new Map(), b: new Map() }; this.match = null; this.next = 0; this.moved = 0; this.stall = 0; this.most = 0;
    const n = (this.net = new Net({ now, store: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }, link: (u, t) => new Air(this, u, t), hidden: () => this.dark, getSnapshot: () => (this.mute ? null : this.match?.snapshot()), log: (...a) => { const s = name + ': ' + a.map((x) => x?.stack || String(x)).join(' '); (/failed|trouble|could not|too long/.test(s) ? bugs : notes).push(s); } }));
    const pump = n.pump.bind(n), rep = n.reportHash.bind(n); n.pump = () => { if (!this.frozen) pump(); }; n.reportHash = (t, h) => { this.hashes.set(t, h); rep(t, h); };
    n.on('start', (m) => { this.starts++; this.hashes.clear(); this.match = new Match(this, { online: true, map: m.cfg.map, len: m.cfg.len, seed: m.seed, players: m.players.map((p) => ({ name: p.name, side: p.side, color: p.color, bot: !!p.bot, level: p.level })), me: m.me }); this.brain = m.me >= 0 ? new Bot(m.me, 2, 1000 + m.me) : null; this.moved = vt; });
    n.on('snapshot', (s) => { this.snaps++; this.match?.restore(s); }); n.on('toast', (t) => this.toasts.push(t.kind + ':' + t.name)); n.on('end', () => this.ends++); phones.add(this);
  }
  onEvent(e) { if (e.e === 'end') this.over++; }
  frame() {
    if (this.frozen || vt < this.next) return; this.next = vt + 16; this.net.pump(); const m = this.match; if (!m || this.net.state !== 'in') return; const t = m.tick; acting = this; m.advance(vt, 0.016); acting = null;
    if (m.tick === t && vt - this.moved > 700 && !this.noted && !this.net.match.paused) { const q = this.net.match, x = this.net.x; this.noted = `${this.name} stands still at ${(vt / 1000).toFixed(1)}: turn ${t >> 1} have ${q.have} newest ${q.newest} tries ${x.tries} asked ${vt - x.askedAt | 0} ago, host quiet ${this.net.quiet | 0}, pos ${m.pb.pos.toFixed(1)} buf ${m.pb.buf | 0}${q.wait ? ' waiting for a picture' : ''}${this.net.isHost ? ' HOST ok ' + !!this.net.okSince + ' doubt ' + (this.net.doubt - vt) : ''}`; }
    if (m.tick !== t) { if (this.noted) { notes.push(this.noted + `, for ${vt - this.moved} ms`); this.noted = ''; } this.stall = Math.max(this.stall, vt - this.moved); this.moved = vt; this.most = Math.max(this.most, m.tick - t); }
    if (!this.plays || m.me < 0 || this.net.match.paused) return; for (const c of this.brain.think(m.sim) || []) this.net.cmd(c);
    if (Math.random() < 0.012) { const n = ++stamp % 90000; sentAt.set(n, { t: vt, p: this, host: this.net.isHost }); this.net.cmd({ k: 'emote', n }); }
  }
  gone() { this.frozen = true; phones.delete(this); this.net.stop(); }      // crashed or reloaded: not a word to anybody
  get at() { return this.match ? this.match.tick : -1; }
}
const hostOf = (l) => l.find((p) => p.net.isHost), calm = (l) => { for (const p of l) { p.stall = 0; p.most = 0; p.moved = vt; } };
// Hold the match, let everybody play what there is, then the complete worlds must be equal, letter for letter.
async function agree(name, list, more = '') {
  const h = hostOf(list); if (!h) return check(name, false, 'no host'); h.net.pause(true); const end = () => 2 * (h.net.match.have + 1);
  const ok = await pass(20000, () => list.every((p) => p.net.match?.paused && p.net.match.have === h.net.match.have && p.at === end())), js = list.map((p) => p.match.sim.json()), same = js.every((j) => j === js[0]), st = h.match.sim.st;
  let common = 0, off = 0; for (const [t, x] of h.hashes) for (const p of list) if (p !== h && p.hashes.has(t)) { common++; if (p.hashes.get(t) !== x) off++; }
  const r = check(name, ok && same, `${list.length} phones, ${sec(h.at * 50)} of match, hash ${h.match.sim.hash().toString(16)}, ${common - off}/${common} earlier hashes equal, ${st.B.length} birds ${st.Wm.length} worms${st.over ? ', won by ' + st.over : ''}${more ? ', ' + more : ''}${ok ? '' : ', NOT CAUGHT UP: ' + list.map((p) => p.name + ' ' + p.at + '/' + end() + (p.net.match?.wait ? ' waiting' : '')).join(' ')}${ok && !same ? ', DIFFERENT WORLDS' : ''}`);
  h.net.pause(false); await pass(600); return r && !off;
}

// ------------------------------------------------------------------ small parts first
{
  const pk = []; for (const n of [0, 1, 5, 127, 128, 300, 16384]) { const b = new Uint8Array(n).fill(n & 255), h = [0x30]; let r = n; do { h.push((r & 127) | (r > 127 ? 128 : 0)); r >>= 7; } while (r); pk.push(Uint8Array.from([...h, ...b])); }
  const big = Uint8Array.from([0x30, 0x80, 0x80, 0x04, ...new Uint8Array(65536)]), all = Uint8Array.from([...pk[0], ...pk[2], ...big, ...pk[4], ...pk[6], ...pk[1], ...pk[5], ...pk[3]]); let good = 0;
  for (let k = 0; k < 60; k++) { const got = []; const rd = new MqttReader((t, b) => got.push(b.length), () => got.push('bad')); for (let i = 0; i < all.length;) { const n = 1 + Math.floor(Math.random() ** 3 * (k < 5 ? 40 : 9000)); rd.push(all.slice(i, i + n)); i += n; } if (got.join() === '0,5,128,16384,1,300,127' && rd.buf.length === 0) good++; }
  let bad = 0; new MqttReader(() => {}, () => bad++).push(Uint8Array.from([0x30, 255, 255, 255, 255, 255, 1])); check('MQTT stream is read however it is cut, giant packets are stepped over', good === 60 && bad === 1, good + '/60');
  const nm = ['<img src=x onerror=alert(1)>', '\u202e\u0000\n  Zoe\u200b  ', '\ud83d\ude00'.repeat(12), '\ud800', null, {}, 'x'.repeat(5000)].map((n) => cleanName(n)); check('names are plain text of at most 14 characters', nm.every((n) => n.length > 0 && n.length <= 14 && !/[<>\p{Cc}\p{Cs}]/u.test(n)) && nm[1] === 'Zoe', nm.join(' | '));
  const no = [null, 5, 'x', [], {}, { k: 5 }, { k: 'up', b: { a: 1 } }, { k: 'up', b: 'x'.repeat(30) }, { k: 'emote', n: 1e9 }, { k: 'a', ...Object.fromEntries([...'bcdefghijkl'].map((c) => [c, 1])) }, { k: 'a', 'x y': 1 }, { k: 'a', t: 'z'.repeat(300) }, JSON.parse('{"k":"a","__proto__":{"x":1}}')];
  check('broken commands are refused', no.every((c) => cleanCmd(c) === null) && JSON.stringify(cleanCmd({ k: 'place', t: 'hen', x: 100.5, y: -0, z: null, u: undefined })) === '{"k":"place","t":"hen","x":100.5,"y":0}');
}
{                                                        // Playback against a made-up network, without and with the tick from Match
  for (const told of [false, true]) {
    const net = { match: { turns: [], have: -1, newest: -1, paused: null } }, m = net.match, pb = new Playback(net); let t = 5000, ran = 0, most = 0, bad = 0, arr = [], n = 0, lag = 0;
    const add = (k) => { for (; k > 0; k--) { m.turns.push(0); m.have++; } m.newest = m.have; }, frame = (stop) => { const d = pb.ticksDue(t, told ? ran : undefined); if (!Number.isInteger(d) || d < 0 || ran + d > 2 * (m.have + 1) || !(pb.alpha >= 0 && pb.alpha <= 1)) bad++; ran += stop ? Math.min(stop, d) : d; most = Math.max(most, d); return d; };
    for (let k = 0; k < 300; k++) arr.push(5000 + k * 100 + Math.random() * 50); for (; t < 35000; t += 16.7) { while (n < 300 && arr[n] <= t) { add(1); n++; } frame(); if (t > 10000) lag = Math.max(lag, pb.behind); }
    const even = most; t += 60000; add(600); const jump = frame(), left = 2 * (m.have + 1) - ran; let end = 0; for (; end < 40 && ran < 2 * (m.have + 1); end++, t += 16.7) frame(); let extra = true;
    if (told) { t += 3000; add(30); frame(7); t += 17; frame(); for (let i = 0; i < 30; i++, t += 17) frame(); extra = ran === 2 * (m.have + 1); ran -= 400; t += 17; const back = frame(); extra &&= back >= 400 && ran === 2 * (m.have + 1); }
    check('Playback ' + (told ? 'keeps count after an early stop and a restore' : 'is smooth, jumps after a minute asleep, never runs ahead'), !bad && even <= 4 && lag <= 3 && jump > 1000 && left < 12 && extra, `at most ${even} ticks a frame, lag ${lag} turns, jump of ${jump} ticks, ${left} left for later`);
  }
}

{                                                        // the whole rhythm moves by 450 ms, as with a new host: smooth and quick again within two seconds
  const net = { match: { turns: [], have: -1, newest: -1, paused: null } }, m = net.match, pb = new Playback(net); let ran = 0, n = 0, tickAt = 0, idle = 0, most = 0, t = 5000; const arr = Array.from({ length: 300 }, (_, k) => 5000 + k * 100 + (k > 100 ? 450 : 0) + Math.random() * 30);
  for (; t < 34000; t += 16.7) { while (n < 300 && arr[n] <= t) { m.turns.push(0); m.newest = ++m.have; n++; } const d = pb.ticksDue(t, ran); ran += d; if (d) { if (t > 17600) { idle = Math.max(idle, t - tickAt); most = Math.max(most, d); } tickAt = t; } } check('Playback finds a shifted rhythm again', idle < 90 && most <= 2 && pb.buf < 110, `longest wait for a tick ${idle | 0} ms, buffer ${pb.buf | 0} ms`);
}

{ const got = [], g = new Match({ net: null, onEvent: (e) => got.push(e.e) }, { online: false, map: 'backyard', len: 5, seed: 1, players: [{ side: 'birds' }, { side: 'worms' }], me: 0 }); g.sim.st.nest.hp = 0; g.one(null, true); check('a phone that sleeps through the end still hears who won', got.join() === 'end' && g.sim.st.over === 'worms'); }

// ------------------------------------------------------------------ the lobby
let A = await broker(), B = await broker(); globalThis.EB_BROKERS = [A.url, B.url];
const ann = new Phone('Ann'); let bob = new Phone('Bob'); const cid = new Phone('Cid'), dan = new Phone('Dan'), L = () => ann.net.lobby; let r = await drive(ann.net.create({ name: 'Ann', color: 2 })); const code = r.v;
check('create a room', /^[A-HJKMNP-Z2-9]{5}$/.test(code) && ann.net.isHost && L().players.length === 1, `${code} in ${sec(r.ms)}`);
r = await drive(bob.net.join(code.toLowerCase(), { name: '<b>Bob</b>\u202e the Great and Terrible', color: 2 })); await pass(300);
check('join it', r.v === code && !bob.net.isHost && JSON.stringify(L()) === JSON.stringify(bob.net.lobby) && L().players[1].side === 'worms' && L().players[1].color !== 2 && L().players[1].name.length <= 14, `in ${sec(r.ms)} as "${L().players[1].name}", ${L().players[1].side}`);
bob.net.setMe({ name: 'Bob', ready: true, color: 5, side: 'birds' }); await pass(800); const p1 = L().players[1]; check('a guest changes name, side, colour and ready', p1.name === 'Bob' && p1.ready && p1.color === 5 && p1.side === 'birds' && bob.net.lobby.players[1].color === 5); check('no start without both sides', ann.net.start({ seed: 1 }) === false);
bob.net.setMe({ side: 'worms' }); await drive(cid.net.join(code, { name: 'Cid' })); await drive(dan.net.join(code, { name: 'Dan' })); const bots = []; while (L().players.length < MAX_PLAYERS) bots.push(ann.net.addBot(bots.length & 1 ? 'worms' : 'birds', 2)); await pass(500);
const eve = new Phone('Eve'); r = await drive(eve.net.join(code, { name: 'Eve' })); check('the room is full at ' + MAX_PLAYERS, r.e?.reason === 'full' && ann.net.addBot('birds', 1) === null, JSON.stringify(r.e) + ' after ' + sec(r.ms));
r = await drive(eve.net.join(code === 'ABCDE' ? 'ABCDF' : 'ABCDE', { name: 'Eve' })); check('wrong code', r.e?.reason === 'notfound' && r.ms <= 8100, JSON.stringify(r.e) + ' after ' + sec(r.ms));
globalThis.EB_BROKERS = ['ws://127.0.0.1:9/mqtt']; r = await drive(eve.net.join(code, { name: 'Eve' })); check('no network', r.e?.reason === 'offline' && r.ms <= 8100, JSON.stringify(r.e) + ' after ' + sec(r.ms)); globalThis.EB_BROKERS = [A.url, B.url];
for (const b of bots.slice(2)) ann.net.remove(b); ann.net.setCfg({ map: 'backyard', len: 12, level: 1 }); ann.net.setCfg({ map: '__proto__', len: 999 }); for (const p of [cid, dan]) p.net.setMe({ ready: true }); await pass(800);
check('lobby is the same on every phone', [bob, cid, dan].every((p) => JSON.stringify(p.net.lobby) === JSON.stringify(L())) && L().cfg.len === 12 && L().cfg.map === 'backyard' && L().players.length === 6, L().players.map((p) => p.name + '/' + p.side).join(' '));

// ------------------------------------------------------------------ one long match: 4 people and 2 bots
const four = [ann, bob, cid, dan]; r = ann.net.start({ seed: 42 }); await pass(900); check('start', r === true && four.every((p) => p.starts === 1 && p.match && p.net.match.id === ann.net.match.id) && four.map((p) => p.match.me).join() === '0,1,2,3' && bob.at > 0);
for (const p of four) p.plays = true; await pass(5000); calm(four); await pass(50000); const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1] | 0, g = delays.guest, h = delays.host; check('own commands come back quickly', mid(g) <= 300 && g.length > 20, `half of them within ${mid(g)} ms for guests and ${mid(h)} ms for the host, 9 of 10 within ${g[(g.length * 0.9) | 0]} ms, one way through the broker ${air.min} to ${air.max} ms`);
await agree('good network: all in step', four, `longest standstill ${Math.max(...four.map((p) => p.stall))} ms`);
calm(four); await A.kill(); await pass(15000); const hold = Math.max(...four.map((p) => p.stall)); check('one of two brokers dies and nobody notices', hold < 400 && four.every((p) => p.net.lobby.epoch === 1 && p.net.lobby.players.every((q) => q.on)), `longest standstill ${hold} ms, brokers left ${four.map((p) => p.net.links.filter((l) => l.up).length).join()}`);
Object.assign(air, { loss: 0.2, dup: 0.15, min: 50, max: 300 }); calm(four); await pass(60000); await agree('only one broker, 20% lost, doubles, 50 to 300 ms, out of order', four, `longest standstill ${Math.max(...four.map((p) => p.stall))} ms`);
A = await broker(A.port); await pass(25000); check('the broker that comes back is used again', four.every((p) => p.net.links.filter((l) => l.up).length === 2)); await pass(Math.max(0, 300000 - ann.at * 50)); const clean = four.every((p) => p.snaps === 0);
await agree('5 minutes with that network: the same hash for 4 people and 2 bots', four, clean ? 'no repair was needed' : 'REPAIRS ' + four.map((p) => p.snaps).join()); Object.assign(air, { loss: 0.03, dup: 0.02, min: 20, max: 80 });

// ------------------------------------------------------------------ coming late, coming back
const gus = new Phone('Gus'); let t = vt; r = await drive(gus.net.join(code, { name: 'Gus' })); await pass(20000, () => gus.match && gus.at >= ann.at - 8); const late = vt - t; check('a late guest watches', r.v === code && gus.starts === 1 && gus.match.me === -1 && gus.net.cmd({ k: 'emote', n: 1 }) === false && gus.at >= ann.at - 8, `caught up ${ann.at >> 1} turns in ${sec(late)}`); await agree('the spectator sees the same game', [...four, gus]);
bob.gone(); const mem = bob.mem; await pass(1500); bob = new Phone('Bob', mem); t = vt; r = await drive(bob.net.join(code, { name: 'Bob' })); await pass(20000, () => bob.match && bob.at >= ann.at - 8); const again = vt - t; bob.plays = true; four[1] = bob; await pass(8000);
check('a guest reloads his page and is the same player', r.v === code && bob.match.me === 1 && ann.net.lobby.players.length === 7, `back after ${sec(again)}`); await agree('and plays on', [...four, gus]);

// ------------------------------------------------------------------ rematch
ann.net.backToLobby(); await pass(1000); const five = [...four, gus]; check('back to the lobby together', five.every((p) => p.net.lobby.phase === 'lobby' && p.net.lobby.players.length === 7 && p.net.lobby.players.every((q) => q.ready === q.bot))); const starts = five.map((p) => p.starts), oldId = ann.net.match.id;
ann.net.setCfg({ map: 'dunes', len: 12 }); ann.net.start({ seed: 7 }); await pass(1200); gus.plays = true; check('rematch, and the spectator is in it', five.every((p, i) => p.starts === starts[i] + 1 && p.net.match.id === ann.net.match.id && p.net.match.id !== oldId && p.match.map === 'dunes') && gus.match.me >= 0); await pass(20000); await agree('rematch in step', five);

// ------------------------------------------------------------------ pause
dan.net.pause(true); await pass(1500); const held = ann.net.match.have; await pass(4000); check('a guest pauses', five.every((p) => p.net.match.paused === 'Dan') && ann.net.match.have === held && five.every((p) => p.at === 2 * (held + 1)) && five.every((p) => p.toasts.includes('pause:Dan')));
cid.net.pause(false); await pass(2000); check('another one resumes', five.every((p) => p.net.match.paused === null && p.toasts.includes('resume:Cid')) && ann.net.match.have > held + 5);

// ------------------------------------------------------------------ the host disappears, twice
ann.frozen = true; calm([bob, cid, dan, gus]); t = vt; await pass(12000, () => bob.net.isHost && bob.net.match.have > held + 80 && !bob.net.x.gather && vt - t > 9000); const rest = [bob, cid, dan, gus];
check('the host vanishes and the next in the list takes over', bob.net.isHost && rest.every((p) => p.net.lobby.host === bob.net.me && p.net.lobby.epoch === 2 && p.toasts.includes('host:Bob') && p.net.match.players[0].on === false), `standstill ${sec(Math.max(...rest.map((p) => p.stall)))}`); await pass(8000); await agree('in step under the new host', rest);
ann.frozen = false; ann.net.wake(); await pass(8000); check('the old host is back as a guest', !ann.net.isHost && ann.net.lobby.host === bob.net.me && bob.net.lobby.players[0].on && [ann, ...rest].filter((p) => p.net.isHost).length === 1, `repairs ${ann.snaps}`); await agree('with the same game', five);
bob.cut = vt; calm([ann, cid, dan, gus]); await pass(14000); check('the second host loses his network, the first one hosts again', ann.net.isHost && [cid, dan, gus].every((p) => p.net.lobby.host === ann.net.me && p.net.lobby.epoch === 3), `standstill ${sec(Math.max(...[ann, cid, dan, gus].map((p) => p.stall)))}`);
bob.cut = 0; await pass(9000); check('and he comes back as a guest too', !bob.net.isHost && bob.net.lobby.host === ann.net.me && five.filter((p) => p.net.isHost).length === 1 && ann.net.lobby.players[1].on, `repairs ${bob.snaps}`); await agree('all in step after two changes of host', five);
const split = async (name, one, two, winner) => { for (const p of one) p.only = A.url; for (const p of two) p.only = B.url; await pass(13000); const both = hostOf(one) && hostOf(two); for (const p of five) p.only = ''; await pass(9000); check(name, both && five.filter((p) => p.net.isHost).length === 1 && winner.net.isHost && five.every((p) => p.net.lobby.host === winner.net.me), five.map((p) => p.name + ' epoch ' + p.net.lobby.epoch + (p.net.isHost ? ' host' : '')).join(', ')); await agree('one game again', five); };
await split('the room falls apart, the smaller half made its own host: he gives way', [ann, cid, dan], [bob, gus], ann); await split('the same with the old host in the smaller half: the bigger half wins', [ann, cid], [bob, dan, gus], bob);
const lock = async (h, next) => { const rest = five.filter((p) => p !== h); h.dark = true; calm(rest); t = vt; h.net.doze(); await pass(6000, () => next.net.isHost && !next.net.x.gather); const quick = vt - t; await pass(3000); h.dark = false; h.net.wake(); await pass(4000); check('a host who locks his phone hands over at once', next.net.isHost && quick < 2000 && !h.net.isHost, `${h.name} to ${next.name} after ${sec(quick)}, standstill ${sec(Math.max(...rest.map((p) => p.stall)))}`); }; await lock(bob, ann); await lock(ann, bob); await agree('still in step', five);
Object.assign(air, { loss: 0.2, dup: 0.15, min: 50, max: 300 }); const from = bob.net.match.have; let taken = 0; five.forEach((p, i) => { for (let k = 0; k < 60; k++) if (p.net.cmd({ k: 'emote', n: 50000 + i * 1000 + k })) taken++; }); await pass(12000); const lists = five.map((p, i) => dan.net.match.turns.slice(from).flatMap((u) => u || []).filter((e) => e[1].n >= 50000 + i * 1000 && e[1].n < 50060 + i * 1000).map((e) => e[1].n - 50000 - i * 1000));
check('60 commands at once from everybody on a bad network: each arrives once, in order', taken === 300 && lists.every((l) => l.length === 60 && l.every((n, k) => n === k)), taken + ' accepted, arrived ' + lists.map((l) => l.length).join());

// ------------------------------------------------------------------ a phone that computes something else
const fixes = cid.snaps; cid.match.sim.st.P[0].cash += 777; await pass(16000, () => cid.snaps > fixes); check('a phone that drifted gets the host\'s picture, even on a bad network', cid.snaps > fixes); await agree('and is in step again', five);
bob.mute = true; const again2 = dan.starts; dan.match.sim.st.P[1].cash += 5; dan.net.astray(); await pass(12000, () => dan.starts > again2); await pass(3000); bob.mute = false; check('no picture to be had: the phone plays the whole match again by itself', dan.starts === again2 + 1); await agree('and is in step too', five); Object.assign(air, { loss: 0.03, dup: 0.02, min: 20, max: 80 });

// ------------------------------------------------------------------ strangers and cheats
const topic = bob.net.vault.topic, tape = [], spy = new MqttLink(B.url, topic, now), clock = setInterval(() => spy.tick(vt), 20); spy.onmessage = (b) => { if (tape.length < 400) tape.push(b.slice()); }; spy.open(); await pass(6000); const before = JSON.stringify(five.map((p) => [p.net.lobby.epoch, p.net.lobby.host, p.net.lobby.players.length, p.ends])); calm(five);
const noise = (n) => crypto.getRandomValues(new Uint8Array(Math.min(n, 65536))); for (let k = 0; k < 400; k++) spy.publish(noise(1 + Math.floor(Math.random() * 3000))); for (let k = 0; k < 20; k++) { const b = new Uint8Array(200000); b.set(noise(5000)); spy.publish(b); } spy.publish(new Uint8Array(0)); for (const b of tape) spy.publish(b); for (const b of tape.slice(0, 200)) { const c = b.slice(); c[20] ^= 1; spy.publish(c); } await pass(6000);
const quietly = JSON.stringify(five.map((p) => [p.net.lobby.epoch, p.net.lobby.host, p.net.lobby.players.length, p.ends])); check('a stranger floods the topic with garbage, giants and replays', quietly === before && Math.max(...five.map((p) => p.stall)) < 1500, `${tape.length} replays, longest standstill ${Math.max(...five.map((p) => p.stall))} ms`); await agree('nothing happened', five);
// Mallory knows the room code but is not in the room; she signs with her own key and tries to be somebody else
const mal = await whoAmI(null), mv = await Vault.make(code, mal), hid = bob.net.me; let ms = 0; const M = bob.net.match, say = async (k, d, as) => { mv.me = as ? { ...mal, id: as } : mal; spy.publish(await mv.seal(JSON.stringify([mal.boot + (as ? 1e9 : 0), ++ms, k, d]), !as)); };
const fake = { ...structuredClone(bob.net.lobby), host: mal.id, epoch: 9 }; fake.players[fake.players.length - 1] = { id: mal.id, name: 'Mallory', side: 'birds', color: 1, ready: true, bot: false, level: 1, on: true }; const info = { id: M.id, seed: 1, cfg: M.cfg, players: M.players, g: [[9, 0, mal.id]], p: [5, 1, 'Mallory'], n: 99 }, poison = [[1, { k: 'emote', n: 99999 }, 2 ** 45]];
for (let k = 0; k < 12; k++) { for (const as of [undefined, hid, cid.net.me]) { await say('c', { m: M.id, l: [[2 ** 45 + k, { k: 'emote', n: 99999 }]] }, as); await say('T', { m: M.id, e: bob.net.lobby.epoch, n: M.have + 3, t: [poison, poison, poison], g: bob.net.x.segs.slice(-2) }, as); await say('L', { l: fake, r: 1e6 + k, m: info }, as); await say('x', { to: cid.net.me }, as); await say('bye', {}, as); await say('y', {}, as); await say('p', { m: M.id, o: 1, v: bob.net.x.pz[0] }, as); await say('B', { m: M.id, g: bob.net.x.segs.at(-1), f: M.have + 1, t: [poison] }, as); } await pass(500); }
await pass(1500); const spoiled = five.some((p) => p.net.match.turns.some((u) => u && u.some((e) => e[1].n === 99999))); check('somebody with the code cannot speak for a player, kick, pause or steal the room', !spoiled && JSON.stringify(five.map((p) => [p.net.lobby.epoch, p.net.lobby.host, p.net.lobby.players.length, p.ends])) === before && five.every((p) => p.net.match.paused === null)); await agree('nothing happened either', five);
// fuzz: real messages with one value replaced, handed over as if the host himself had sent them
{
  const real = [], tap = cid.net.handle.bind(cid.net); cid.net.handle = (f, x, n) => { if (real.length < 300) real.push([f, x]); return tap(f, x, n); }; await pass(6000); cid.net.handle = tap; const junk = [null, -1, 1e99, '', 'x', [], {}, [[]], [null], true, 2 ** 53, '<script>', { length: 5 }, [[0, { k: 'emote' }, 'z']]], n0 = bugs.length; let fed = 0, seq = 2 ** 40;
  const victim = gus.net, twist = (o) => { const k = Object.keys(o); if (!k.length) return; const q = k[(Math.random() * k.length) | 0]; if (o[q] && typeof o[q] === 'object' && Math.random() < 0.7) return twist(o[q]); o[q] = junk[(Math.random() * junk.length) | 0]; }; gus.plays = false; const t1 = performance.now();
  for (let k = 0; k < 4000; k++) { const [, x] = real[(Math.random() * real.length) | 0], a = JSON.parse(x); a[1] = ++seq; if (k % 3 === 0) a[2] = ['hi', 'no', 'm', 'n', 'B', 'c', 'p', 'h', 'r', 'S', 'y', 'q'][(Math.random() * 12) | 0]; if (a[2] === 'L' && Math.random() < 0.9) a[3].l.players.length && twist(a[3]); else twist(a[3] || a); if (a[2] === 'x' || a[2] === 'no') a[3] = { to: 5 }; victim.handle(victim.lobby.host, JSON.stringify(a), vt); fed++; if (k % 200 === 0) await pass(30); }
  victim.handle(victim.lobby.host, '['.repeat(20000), vt); check('4000 twisted messages in the host\'s name never throw', bugs.length === n0, `${fed} in ${Math.round(performance.now() - t1)} ms${bugs.length > n0 ? ', first: ' + bugs[n0].slice(0, 300) : ''}`); gus.gone();
}

// ------------------------------------------------------------------ what families do in the lobby: switch apps, reload, come back
{
  const hal = new Phone('Hal'), ida = new Phone('Ida'), jon = new Phone('Jon'), c2 = (await drive(hal.net.create({ name: 'Hal' }))).v; await drive(ida.net.join(c2, { name: 'Ida' })); await drive(jon.net.join(c2, { name: 'Jon' })); const ids = [hal, ida, jon].map((p) => p.net.me); await pass(500);
  const was = { ...air }; Object.assign(air, { loss: 0.2, dup: 0.1, min: 50, max: 300 }); await pass(25000); check('a lobby on a bad network stays as it is', hal.net.lobby.epoch === 1 && hal.net.lobby.players.length === 3 && [hal, ida, jon].every((p) => !p.toasts.some((x) => /^(host|leave)/.test(x))), jon.toasts.join(' ')); Object.assign(air, was);
  jon.frozen = true; await pass(24000); const dropped = hal.net.lobby.players.length; jon.frozen = false; jon.net.wake(); await pass(4000); check('a guest asleep for 24 s is dropped from the lobby and returns by himself', dropped === 2 && hal.net.lobby.players.length === 3 && hal.net.lobby.players[2].name === 'Jon' && jon.ends === 0);
  hal.frozen = true; await pass(9000); const taken = ida.net.isHost && jon.net.lobby.host === ids[1] && ida.net.lobby.epoch === 2; hal.frozen = false; hal.net.wake(); await pass(4000); check('the host switches to another app, the lobby goes on without him and with him again', taken && !hal.net.isHost && hal.net.lobby.host === ids[1] && ida.net.lobby.players.length === 3);
  ida.gone(); const ida2 = new Phone('Ida', ida.mem), q = await drive(ida2.net.join(c2, { name: 'Ida' })); await pass(1000); check('the host reloads his page and is back as a guest', q.v === c2 && ida2.net.me === ids[1] && !ida2.net.isHost && hal.net.isHost && hal.net.lobby.players.length === 3, 'after ' + sec(q.ms)); ida2.net.setMe({ side: 'worms' }); await pass(500);
  const more = hal.net.start({ seed: 3 }); await pass(4000); hal.gone(); const hal2 = new Phone('Hal', hal.mem), q2 = await drive(hal2.net.join(c2, { name: 'Hal' })); await pass(5000); check('the same in the middle of a match', more && q2.v === c2 && hal2.match?.me === 0 && !hal2.net.isHost, 'after ' + sec(q2.ms)); await agree('and everybody is in step', [ida2, jon, hal2]);
  const twin = new Phone('Jon2', new Map(jon.mem)); const q3 = await drive(twin.net.join(c2, { name: 'Jon' })); await pass(1000); check('a duplicated tab: the newer one plays, the older one ends', q3.v === c2 && twin.match?.me === 2 && jon.ends === 1 && twin.ends === 0); for (const p of [ida2, jon, hal2, twin]) p.gone();
  const odd = new Net({ now, store: { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } } }), q4 = await drive(Promise.race([odd.create({ name: 'Odd' }), new Promise((ok) => { const i = setInterval(() => odd.pump(), 5); setTimeout(() => { clearInterval(i); ok('late'); }, 1500); })])); odd.leave();
  const keep = Object.getOwnPropertyDescriptor(globalThis, 'crypto'), warn = console.warn; let warned = 0; console.warn = () => warned++; Object.defineProperty(globalThis, 'crypto', { value: { getRandomValues: (b) => keep.get ? b : b }, configurable: true }); let why = null; try { await new Net({ now }).join('ABCDE', {}); } catch (e) { why = e; } Object.defineProperty(globalThis, 'crypto', keep); console.warn = warn;
  check('works without sessionStorage, says offline without crypto.subtle', /^[A-Z2-9]{5}$/.test(q4.v) && q4.v !== 'late' && why?.reason === 'offline' && warned === 1, q4.v);
}

// ------------------------------------------------------------------ leaving
await pass(9000); const left = [ann, bob, cid, dan]; check('a phone that died is marked as away', bob.net.lobby.players.find((p) => p.id === gus.net.me)?.on === false); await agree('the others play on', left);
dan.net.leave(); phones.delete(dan); await pass(1500); check('a player leaves and the computer covers for him', bob.net.match.players[3].on === false && ann.toasts.includes('leave:Dan')); bob.net.remove(cid.net.me); await pass(1500); check('kicked', cid.ends === 1 && !bob.net.lobby.players.some((p) => p.name === 'Cid'));
bob.net.leave(); phones.delete(bob); await pass(3500); check('the host leaves and the last one hosts', ann.net.isHost && ann.net.match.have > 0); const n9 = ann.net.match.have; await pass(3000); check('the last one can play on alone', ann.net.match.have > n9 + 20); ann.net.leave(); await pass(300);
check('no exception anywhere', bugs.length === 0, bugs.length ? bugs.length + ', first: ' + bugs[0].slice(0, 400) : notes.length + ' remarks in the log');
clearInterval(clock); spy.close(); for (const p of phones) p.net.stop(); await new Promise((r) => setTimeout(r, 400)); await A.kill(); await B.kill();
console.log(`\n${count - failed} of ${count} checks passed in ${Math.round((performance.now() - t00) / 1000)} s, ${sec(vt)} of virtual time`); if (process.env.NOTES) console.log(notes.slice(0, 60).join('\n')); process.exit(failed ? 1 : 0);
