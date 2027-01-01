// Online play without a server of ours (the plan is in NET.md). Phones meet on free public MQTT
// brokers, on all of them at once, so one broker dying changes nothing. Every message is sealed
// with a key made from the room code and signed by its sender. The game itself is lockstep: the
// host puts everybody's commands into numbered turns of 100 ms and every phone plays those turns.
// When the host disappears the next player in the list carries on from the same turn.
// Nothing here needs a page to be imported: test/net.test.mjs runs it in Node.
import { MAPS } from './maps.js';
import { BOT_NAMES } from './ai.js';

export const MAX_PLAYERS = 8;                            // people and bots together. Raise it here.
export const TURN = 100;                                 // ms of game time per turn, two simulation ticks
export const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];

const BEAT = 2000, AWAY = 6000, GONE = 20000;            // sign of life, "lost connection", dropped from the lobby
const DEAD = 5000, GATHER = 600, DOUBT = 1200;           // host silent, collecting turns, waiting before hosting on after a gap
const AGAIN = 300, JOIN = 8000;                          // resending commands, limit for create and join
const LAP = 6, MORE = 16, BATCH = 200, CMDS = 12, CMD_BYTES = 200;  // turns per broadcast (up to MORE while they are nearly empty), turns per batch, commands per player and turn
const TURN_BYTES = 6000, BATCH_BYTES = 12000, CHUNK = 8000, MAX_BYTES = 24000, MAX_TURNS = 100000, MAX_CHUNKS = 250;

// ------------------------------------------------------------------ small helpers
const utf = new TextEncoder(), txt = new TextDecoder(), NIL = new Uint8Array(0);
const cat = (...p) => { let n = 0; for (const a of p) n += a.length; const o = new Uint8Array(n); n = 0; for (const a of p) { o.set(a, n); n += a.length; } return o; };
const hex = (u) => Array.from(u, (b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (s) => Uint8Array.from(s.match(/../g), (h) => parseInt(h, 16));
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE = /^[A-HJKMNP-Z2-9]{5}$/;
function newCode() { let s = ''; while (s.length < 5) { const b = rnd(1)[0]; if (b < 248) s += ABC[b % 31]; } return s; }

// ------------------------------------------------------------------ nothing received is trusted
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const isStr = (v, re) => typeof v === 'string' && re.test(v);
const isNum = (v) => typeof v === 'number' && Math.abs(v) < 1e6;
const isId = (v) => isStr(v, /^[0-9a-f]{10}$/);
const sideOf = (v) => (v === 'birds' || v === 'worms' ? v : null);
const sameSeg = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

export function cleanName(v, or = 'Player') {            // plain text, at most 14 characters, no invisible or markup signs
  const s = (typeof v === 'string' ? v.slice(0, 200) : '').replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Co}<>]/gu, ' ').replace(/\s+/g, ' ').trim();
  let o = ''; for (const c of s) { if (o.length + c.length > 14) break; o += c; }
  return o.trim() || or;
}
export function cleanCmd(c) {                            // a flat little object, the same on every phone
  if (!isObj(c)) return null;
  let s; try { s = JSON.stringify(c); } catch { return null; }
  if (!s || s.length > CMD_BYTES) return null;
  const o = JSON.parse(s), out = {}; let n = 0; if (!isObj(o) || !isStr(o.k, /^[a-zA-Z]\w{0,11}$/)) return null;
  for (const k of Object.keys(o)) {
    const v = o[k]; if (v === null) continue;
    if (++n > 10 || !/^[a-zA-Z][a-zA-Z0-9]{0,7}$/.test(k)) return null;
    if (!(isNum(v) || typeof v === 'boolean' || isStr(v, /^[\w-]{0,20}$/) || (Array.isArray(v) && v.length <= 16 && v.every(isNum)))) return null;
    out[k] = v;
  }
  return out;
}
function cleanTurn(t, players) {                         // 0 or [[playerIndex, command, its number], ...]; null when broken
  if (t === 0) return 0; if (!Array.isArray(t) || !t.length || t.length > MAX_PLAYERS * CMDS) return null;
  const out = [];
  for (const e of t) {
    if (!Array.isArray(e) || e.length < 2 || e.length > 3 || !isInt(e[0], 0, players - 1)) return null;
    const c = cleanCmd(e[1]); if (!c) return null;
    if (e.length === 3) { if (!isInt(e[2], 1, 2 ** 50)) return null; out.push([e[0], c, e[2]]); } else out.push([e[0], c]);
  }
  return out;
}
function cleanCfg(c, old) {
  const o = { ...old }; if (!isObj(c)) return null;
  if (typeof c.map === 'string' && Object.hasOwn(MAPS, c.map)) o.map = c.map; if (typeof c.len === 'number' && c.len >= 2 && c.len <= 30) o.len = c.len; if (isInt(c.level, 0, 3)) o.level = c.level;
  return 'map' in o && 'len' in o && 'level' in o ? o : null;
}
function cleanPlayer(p) {
  if (!isObj(p)) return null; const bot = p.bot === true; if (bot ? !isStr(p.id, /^bot\d{1,3}$/) : !isId(p.id)) return null;
  const o = { id: p.id, name: cleanName(p.name), side: sideOf(p.side), color: isInt(p.color, 0, 7) ? p.color : 0, ready: p.ready === true, bot, level: isInt(p.level, 0, 3) ? p.level : 1, on: p.on !== false };
  if (p.left === true) { o.left = true; o.on = false; } if (isInt(p.v, 1, 2 ** 50)) o.v = p.v; return o;
}
function cleanLobby(l, code) {
  if (!isObj(l) || l.code !== code || !isId(l.host) || !isInt(l.epoch, 1, 1e6) || (l.phase !== 'lobby' && l.phase !== 'match') || !Array.isArray(l.players) || l.players.length > MAX_PLAYERS) return null;
  const cfg = cleanCfg(l.cfg), players = l.players.map(cleanPlayer), ids = new Set(); if (!cfg) return null;
  for (const p of players) { if (!p || ids.has(p.id)) return null; ids.add(p.id); }
  return players.some((p) => p.id === l.host && !p.bot) ? { v: 1, code, host: l.host, epoch: l.epoch, phase: l.phase, cfg, players } : null;
}
function cleanSegs(g, max) {                             // who was host from which turn on: [[epoch, first turn, host id], ...]
  if (!Array.isArray(g) || !g.length || g.length > max) return null; const out = [];
  for (const s of g) { const b = out.at(-1); if (!Array.isArray(s) || !isInt(s[0], b ? b[0] + 1 : 1, 1e6) || !isInt(s[1], b ? b[1] : 0, MAX_TURNS) || !isId(s[2])) return null; out.push([s[0], s[1], s[2]]); }
  return out;
}
const cleanPause = (p) => (Array.isArray(p) && isInt(p[0], 0, 1e6) ? [p[0], p[1] ? 1 : 0, cleanName(p[2], 'Someone')] : null);
function cleanInfo(d) {                                  // everything a phone needs to begin the running match
  if (!isObj(d) || !isStr(d.id, /^[0-9a-f]{8}$/) || !isInt(d.seed, -(2 ** 31), 2 ** 32) || !Array.isArray(d.players) || d.players.length < 2 || d.players.length > MAX_PLAYERS || !isInt(d.n, -1, MAX_TURNS)) return null;
  const cfg = cleanCfg(d.cfg), segs = cleanSegs(d.g, 999), pz = cleanPause(d.p), players = d.players.map(cleanPlayer); if (!cfg || !segs || !pz || players.some((p) => !p || !p.side)) return null;
  return { id: d.id, seed: d.seed, cfg, segs, pz, newest: d.n, players: players.map(({ id, name, side, color, bot, level, on }) => ({ id, name, side, color, bot, level, on })) };
}

// ------------------------------------------------------------------ MQTT 3.1.1, only what we need
const mstr = (s) => { const b = utf.encode(s); return cat([b.length >> 8, b.length & 255], b); };
function packet(type, ...parts) {
  const body = cat(...parts), head = [type]; let r = body.length;
  do { head.push((r & 127) | (r > 127 ? 128 : 0)); r >>= 7; } while (r); return cat(head, body);
}
export class MqttReader {                                // finds the packets in the byte stream, however it was cut into frames
  constructor(got, bad) { this.got = got; this.bad = bad; this.buf = NIL; this.skip = 0; }
  push(u) {
    if (this.skip) { const n = Math.min(this.skip, u.length); this.skip -= n; u = u.subarray(n); }
    if (this.buf.length) u = cat(this.buf, u);
    let at = 0;
    while (u.length - at >= 2) {
      let len = 0, i = 1, mul = 1, more = true;
      while (more && i <= 4 && at + i < u.length) { const b = u[at + i++]; len += (b & 127) * mul; mul *= 128; more = b > 127; }
      if (more) { if (i > 4) { this.buf = NIL; return this.bad(); } break; }
      const end = at + i + len;
      if (len > MAX_BYTES + 300) { if (end > u.length) { this.skip = end - u.length; at = u.length; } else at = end; continue; }   // far too big for us: step over it, keep nothing
      if (end > u.length) break;
      this.got(u[at], u.subarray(at + i, end)); at = end;
    }
    this.buf = at < u.length ? u.slice(at) : NIL;
  }
}

// One connection to one broker. Anything else that offers the same few things can stand next to it
// in Net.links (a WebRTC channel, say): open(), publish(bytes), close(), onmessage(bytes), onchange(),
// tick(now), wake(now) and the fields up (usable now), tried (first attempt is over), heard (last sign of life).
export class MqttLink {
  constructor(url, topic, now) {
    this.url = url; this.topic = topic; this.t = mstr(topic); this.now = now; this.ws = null; this.up = false; this.tried = false; this.shut = false;
    this.heard = 0; this.since = 0; this.upAt = 0; this.pinged = 0; this.fails = 0; this.retryAt = 0; this.onmessage = null; this.onchange = null;
  }
  open() {
    this.drop(); if (this.shut) return; this.since = this.heard = this.now(); let ws;
    try { ws = new WebSocket(this.url, 'mqtt'); ws.binaryType = 'arraybuffer'; } catch { return this.fail(); }
    this.ws = ws; const live = (f) => (e) => { if (this.ws === ws) f(e); };
    const rd = new MqttReader((t, b) => { if (this.ws === ws) this.packet(t, b); }, live(() => this.fail()));
    ws.onopen = live(() => this.put(packet(0x10, [0, 4, 77, 81, 84, 84, 4, 2, 0, 60], mstr('eb' + hex(rnd(9))))));      // CONNECT, clean session, keep alive 60 s
    ws.onmessage = live((e) => { this.heard = this.now(); if (e.data instanceof ArrayBuffer) rd.push(new Uint8Array(e.data)); });
    ws.onclose = ws.onerror = live(() => this.fail());
  }
  packet(type, b) {
    const kind = type >> 4;
    if (kind === 2) { if (b[1] !== 0) return this.fail(); this.put(packet(0x82, [0, 1], this.t, [0])); }              // CONNACK, so SUBSCRIBE
    else if (kind === 9) { if (!(b[2] <= 2)) return this.fail(); this.up = this.tried = true; this.upAt = this.now(); this.onchange?.(); }   // SUBACK
    else if (kind === 3) { const o = 2 + ((b[0] << 8) | b[1]) + (type & 6 ? 2 : 0); if (o < b.length) this.onmessage?.(b.subarray(o)); }   // PUBLISH
  }
  put(b) { try { this.ws.send(b); return true; } catch { return false; } }
  publish(b) { return this.up && this.ws.readyState === 1 && this.ws.bufferedAmount < 300000 && this.put(packet(0x30, this.t, b)); }
  drop() { const w = this.ws; this.ws = null; this.up = false; if (w) { w.onopen = w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch { /* was not open yet */ } } }
  fail() { this.drop(); this.tried = true; this.fails++; this.retryAt = this.now() + Math.min(15000, 400 * 2 ** Math.min(this.fails, 6)) * (0.7 + Math.random() * 0.6); this.onchange?.(); }
  tick(now) {
    if (this.shut) return;
    if (!this.ws) { if (now >= this.retryAt) this.open(); return; }
    if (!this.up) { if (now - this.since > 7000) this.fail(); return; }
    if (now - this.upAt > 10000) this.fails = 0;
    if (now - this.heard > 5000) return this.fail();                                                                    // phones lose sockets without being told
    if (now - this.heard > 1500 && now - this.pinged > 1500) { this.pinged = now; this.put(new Uint8Array([0xc0, 0])); }   // PINGREQ
  }
  wake(now, long) {                                      // the screen is on again, or the network is back: do not wait for any timeout
    if (this.shut || (this.ws && !this.up && now - this.since < 1500)) return; this.fails = 0;
    if (!this.up || long || now - this.heard > 2500) this.open(); else { this.pinged = now; this.put(new Uint8Array([0xc0, 0])); }
  }
  close() { this.shut = true; if (this.up) this.put(new Uint8Array([0xe0, 0])); this.drop(); }
}

// ------------------------------------------------------------------ identity and sealed messages
const AES = 'AES-GCM', SIG = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }, SLOT = 'earlybird-me';
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const sha = async (b) => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
function tabStore() { try { const s = globalThis.sessionStorage; s.getItem(SLOT); return s; } catch { return null; } }

// The id is the fingerprint of a signing key that lives as long as the browser tab. A reloaded page
// is the same player, and knowing the room code is not enough to speak in somebody else's name.
export async function whoAmI(store) {
  let m = null, key = null; try { m = JSON.parse(store.getItem(SLOT)); } catch { /* no memory, new player */ }
  const raw = (k) => cat([4], b64(k.x), b64(k.y)); let pub;
  if (isObj(m) && isObj(m.k)) { try { key = await crypto.subtle.importKey('jwk', m.k, SIG, false, ['sign']); pub = raw(m.k); } catch { key = null; } }
  if (!key) { const p = await crypto.subtle.generateKey(SIG, true, ['sign', 'verify']); key = p.privateKey; m = { k: await crypto.subtle.exportKey('jwk', key) }; pub = raw(m.k); }
  m.b = Math.max(Date.now(), (isInt(m.b, 0, 2 ** 51) ? m.b : 0) + 1); try { store.setItem(SLOT, JSON.stringify(m)); } catch { /* fine without */ }
  return { key, pub, boot: m.b, id: hex(await sha(pub)).slice(0, 10) };
}
// On the wire: iv(12) + AES-GCM( flag(1) + public key(65) or id(5) + signature(64) + JSON )
export class Vault {
  static async make(code, me) {
    const v = new Vault(), base = await crypto.subtle.importKey('raw', utf.encode(code), 'PBKDF2', false, ['deriveKey']);
    v.key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: utf.encode('early-bird'), iterations: 20000 }, base, { name: AES, length: 256 }, false, ['encrypt', 'decrypt']);
    v.topic = 'eb1/' + hex(await sha(utf.encode('topic:' + code + (globalThis.EB_BUILD && globalThis.EB_BUILD !== 'dev' ? '@' + globalThis.EB_BUILD : '')))).slice(0, 24); v.ctx = utf.encode(v.topic); v.me = me; v.ids = new Map(); v.keys = new Map(); return v;
  }
  async seal(text, full) {
    const body = utf.encode(text), sig = new Uint8Array(await crypto.subtle.sign(SIG, this.me.key, cat(this.ctx, body))), iv = rnd(12);
    const plain = cat([full ? 1 : 0], full ? this.me.pub : unhex(this.me.id), sig, body);
    return cat(iv, new Uint8Array(await crypto.subtle.encrypt({ name: AES, iv }, this.key, plain)));
  }
  async open(b) {                                        // -> { id, text }, or null when it is not from somebody we can name
    let plain; try { plain = new Uint8Array(await crypto.subtle.decrypt({ name: AES, iv: b.subarray(0, 12) }, this.key, b.subarray(12))); } catch { return null; }
    const at = plain[0] === 1 ? 66 : 6; if (plain.length < at + 66) return null; let id, key;
    if (plain[0] === 1) {
      const pub = plain.slice(1, 66), name = hex(pub); id = this.ids.get(name); key = id && this.keys.get(id);
      if (!key) { id = hex(await sha(pub)).slice(0, 10); try { key = await crypto.subtle.importKey('raw', pub, SIG, false, ['verify']); } catch { return null; } }
      this.ids.delete(name); this.ids.set(name, id); this.keys.set(id, key);
      if (this.ids.size > 80) { const [old, oid] = this.ids.entries().next().value; this.ids.delete(old); this.keys.delete(oid); }
    } else { id = hex(plain.subarray(1, 6)); key = this.keys.get(id); if (!key) return null; }
    const body = plain.subarray(at + 64); if (!(await crypto.subtle.verify(SIG, key, plain.subarray(at, at + 64), cat(this.ctx, body)))) return null;
    return { id, text: txt.decode(body) };
  }
}

// ------------------------------------------------------------------ the room
const WITH_KEY = new Set(['hi', 'b', 'L', 'no']);        // messages that introduce their sender
const ON = { hi: 'onHello', no: 'onRefused', L: 'onLobby', b: 'onBeat', m: 'onMe', T: 'onTurns', n: 'onNeed', B: 'onBatch', c: 'onCmds', p: 'onPause', h: 'onHash', r: 'onRepair', S: 'onChunk', x: 'onKick', bye: 'onBye', y: 'onYield', q: 'onAsk' };

export class Net {
  // o: { getSnapshot, log } and for tests { now, store, link, hidden }
  constructor(o = {}) { this.o = o; this.log = o.log || (() => {}); this.now = o.now || (() => performance.now()); this.ears = {}; this.state = 'new'; this.reset(); }
  reset() {
    this.me = null; this.code = ''; this.lobby = null; this.match = null; this.x = null; this.vault = null; this.links = []; this.wait = null; this.timer = 0; this.undo = [];
    this.boot = 0; this.seq = 0; this.rev = 0; this.peers = new Map(); this.sent = new Map(); this.seen = new Set(); this.opening = 0; this.rtt = 0; this.told = ''; this.stat = ''; this.statAt = -1e9;
    this.lobbyAt = 0; this.lobbySaid = -1e9; this.burst = 0; this.asked = new Map(); this.kicked = new Set(); this.beatAt = 0; this.askAt = 0; this.helloAt = -1e9; this.want = null; this.jobs = new Map(); this.serveAt = 0;
    this.pumpAt = 0; this.wallAt = Date.now(); this.hidAt = 0; this.okAt = 0; this.okSince = 0; this.resumed = 0; this.doubt = 0; this.hostAt = 0; this.quiet = 0; this.gone = null; this.rival = null; this.claim = 0; this.stood = [];
  }
  on(name, fn) { (this.ears[name] ||= []).push(fn); return () => { this.ears[name] = this.ears[name].filter((f) => f !== fn); }; }
  emit(name, arg) { for (const f of (this.ears[name] || []).slice()) try { f(arg); } catch (e) { (this.o.log || console.error)('net: a listener for ' + name + ' failed', e); } }
  get isHost() { return this.state === 'in' && this.lobby?.host === this.me; }
  get hidden() { return this.o.hidden ? !!this.o.hidden() : globalThis.document?.hidden === true; }
  get playing() { return !!this.match && this.lobby?.phase === 'match'; }
  player(id) { return this.lobby?.players.find((p) => p.id === id && !p.bot) || null; }

  // ---------------------------------------------------------------- entering and leaving
  async create({ name, color, cfg } = {}) { await this.enter(newCode()); return this.until({ make: { name: cleanName(name, 'Host'), color, cfg } }); }
  async join(code, { name, color } = {}) {
    code = String(code ?? '').trim().toUpperCase(); if (!CODE.test(code)) throw { reason: 'notfound' };
    await this.enter(code); return this.until({ x: hex(rnd(6)), hi: { n: cleanName(name, 'Guest'), c: isInt(color, 0, 7) ? color : -1 } });
  }
  async enter(code) {
    if (this.state !== 'new' && this.state !== 'closed') throw { reason: 'offline' };
    this.reset(); this.state = 'opening'; this.code = code; this.hostAt = this.now(); const store = 'store' in this.o ? this.o.store : tabStore(); let me, v;
    try {
      if (!globalThis.crypto?.subtle || typeof WebSocket === 'undefined') throw new Error('no crypto.subtle or no WebSocket (the page must come over https)');
      me = await whoAmI(store); v = await Vault.make(code, me);
    } catch (e) { console.warn('Early Bird: no online play on this browser or address.', e?.message || e); this.state = 'closed'; throw { reason: 'offline' }; }
    if (this.state !== 'opening' || this.code !== code) return new Promise(() => {});                                   // left again while we were busy
    this.me = me.id; this.boot = me.boot; this.vault = v; const urls = globalThis.EB_BROKERS || BROKERS, make = this.o.link || ((u, t, now) => new MqttLink(u, t, now));
    this.links = urls.map((u) => { const l = make(u, v.topic, this.now); l.onmessage = (b) => this.receive(l, b); l.onchange = () => { const now = this.now(); if (this.wait) this.wait.hiAt = 0; this.beatAt = Math.min(this.beatAt, now); this.lobbyAt = Math.min(this.lobbyAt, now); }; return l; });
    const hear = (t, n, f) => { if (t?.addEventListener) { t.addEventListener(n, f); this.undo.push(() => t.removeEventListener(n, f)); } }, wake = () => this.wake();
    hear(globalThis.document, 'visibilitychange', () => (this.hidden ? this.doze() : this.wake())); hear(globalThis, 'online', wake); hear(globalThis, 'pageshow', wake);
    for (const l of this.links) l.open(); this.timer = setInterval(() => this.pump(), 50);
  }
  until(w) { return new Promise((ok, no) => { this.wait = { ...w, ok, no, end: this.hostAt + JOIN - 100, up: 0, hiAt: 0, word: false }; }); }   // settled by waiting(), joined or refused; never after leave()
  waiting(now) {
    const w = this.wait, up = this.links.some((l) => l.up); if (up && !w.up) w.up = now;
    if (up && w.make) {
      const me = { id: this.me, name: w.make.name, side: 'birds', color: isInt(w.make.color, 0, 7) ? w.make.color : 0, ready: false, bot: false, level: 1, on: true };
      this.lobby = { v: 1, code: this.code, host: this.me, epoch: 1, phase: 'lobby', cfg: cleanCfg(w.make.cfg || {}, { map: 'backyard', len: 8, level: 1 }), players: [me] };
      this.arrive(now); this.commit(now); return w.ok(this.code);
    }
    if (up && now >= w.hiAt) { w.hiAt = now + 700; this.send('hi', { ...w.hi, x: w.x }); }
    const settled = this.links.every((l) => l.up || l.tried);                                                           // a room is never silent for 4 s, so a wrong code is known early
    if (now >= w.end || (settled && !w.word && (w.up ? now - w.up > 4500 : w.end - now < 3000))) { const reason = w.up ? 'notfound' : 'offline'; this.stop(); w.no({ reason }); }
  }
  arrive(now) { this.wait = null; this.state = 'in'; this.wallAt = Date.now(); this.pumpAt = this.okAt = this.okSince = this.resumed = this.hostAt = now; }
  stop() { this.state = 'closed'; clearInterval(this.timer); for (const f of this.undo) f(); this.undo = []; for (const l of this.links) l.close(); this.links = []; this.wait = null; }
  end() { if (this.state === 'closed') return; this.stop(); this.emit('end'); }
  leave() {
    if (this.state === 'new' || this.state === 'closed') return;
    if (this.state === 'in') {                                                                                          // say goodbye twice, then hang up
      const links = this.links, v = this.vault, boot = this.boot; let n = this.seq;
      const bye = () => v.seal(JSON.stringify([boot, ++n, 'bye', {}])).then((b) => { for (const l of links) l.publish(b); }).catch(() => {});
      this.links = []; bye(); setTimeout(bye, 120); setTimeout(() => { for (const l of links) l.close(); }, 300);
    }
    this.stop();
  }

  // ---------------------------------------------------------------- messages
  send(k, d) {
    if (!this.vault || !this.links.some((l) => l.up)) return;
    this.vault.seal(JSON.stringify([this.boot, ++this.seq, k, d]), WITH_KEY.has(k)).then((b) => {
      if (b.length > MAX_BYTES) return this.log('net: message too long', k, b.length);
      this.sent.set(String.fromCharCode(...b.subarray(0, 12)), this.now()); if (this.sent.size > 800) this.sent.delete(this.sent.keys().next().value);
      for (const l of this.links) if (l.up) l.publish(b);
    }).catch((e) => this.log('net: could not send', k, e));
  }
  async receive(link, b) {
    if (this.state === 'closed' || b.length < 100 || b.length > MAX_BYTES) return;
    const now = this.now(), iv = String.fromCharCode(...b.subarray(0, 12));
    if (this.sent.has(iv)) { const t = this.sent.get(iv); if (t) { this.rtt = this.rtt ? this.rtt * 0.8 + (now - t) * 0.2 : now - t; this.sent.set(iv, 0); } return; }   // my own words coming back
    if (this.seen.has(iv)) return;                                                                                      // the same from another broker
    if (now - (link.floodAt ?? -1e9) > 1000) { link.floodAt = now; link.flood = 0; } if (++link.flood > 500 || this.opening > 400) return;   // somebody is flooding this broker
    this.opening++; let m = null; try { m = await this.vault.open(b); } catch { /* broken */ } this.opening--;
    if (!m || this.state === 'closed') return; this.seen.add(iv); if (this.seen.size > 3000) this.seen.delete(this.seen.values().next().value);
    this.handle(m.id, m.text, now);
  }
  handle(from, text, now) {
    let a; try { a = JSON.parse(text); } catch { return; } if (!Array.isArray(a) || a.length !== 4) return; const [boot, n, k, d] = a;
    if (!isInt(boot, 1, 2 ** 52) || !isInt(n, 1, 2 ** 50) || typeof k !== 'string' || !Object.hasOwn(ON, k) || !isObj(d)) return;
    if (from === this.me) { if (boot > this.boot) this.end(); return; }                                                 // this tab was duplicated and the copy is playing
    if (!this.fresh(from, boot, n, now)) return; if (this.wait) this.wait.word = true;
    if (this.state !== 'in' && k !== 'L' && k !== 'no') return;
    try { this[ON[k]](from, d, now, n); } catch (e) { this.log('net: trouble with ' + k, e); }
  }
  fresh(id, boot, n, now) {                                                                                             // each message once, and nothing from an earlier life of that page
    let p = this.peers.get(id);
    if (!p) {
      if (this.peers.size > 60) { let old = null; for (const [i, q] of this.peers) if (!this.player(i) && (!old || q.t < old[1].t)) old = [i, q]; if (old) this.peers.delete(old[0]); }
      this.peers.set(id, (p = { t: 0, boot: 0, hi: 0, had: new Set(), e: 0, h: '', n: -1, heard: -1e9, told: -1e9, z: false }));
    }
    if (boot < p.boot) return false; if (boot > p.boot) { p.boot = boot; p.hi = 0; p.had.clear(); p.e = 0; p.z = false; }
    if (n <= p.hi - 400 || p.had.has(n)) return false; p.had.add(n); if (n > p.hi) p.hi = n;
    if (p.had.size > 900) for (const s of p.had) if (s <= p.hi - 400) p.had.delete(s);
    p.t = now; return true;
  }

  // ---------------------------------------------------------------- the clock: called from the frame loop and from our own timer
  pump() { if (this.state === 'new' || this.state === 'closed') return; try { this.step(this.now()); } catch (e) { this.log('net: pump failed', e); } }
  step(now) {
    for (const l of this.links) l.tick(now); this.status(now);
    if (this.wait) return this.waiting(now); if (this.state !== 'in') return;
    const wall = Date.now(), nap = wall - this.wallAt > 4000, slept = nap || now - this.pumpAt > 2500, near = this.isHost && this.playing ? 1500 : 3000; this.pumpAt = now; this.wallAt = wall; if (nap) this.okAt = Math.min(this.okAt, now - 4000);   // performance.now() may stand still while a phone sleeps
    if (slept || !this.links.some((l) => l.up && now - l.heard < near)) this.okSince = 0;
    else { if (!this.okSince) { this.okSince = now; if (now - this.okAt > 3500) this.resume(now); } this.okAt = now; }
    if (this.isHost) this.hostStep(now); else this.guestStep(now);
    if (this.state === 'in') this.serve(now);
  }
  resume(now) {                                                                                                         // in touch again after a while: others may have moved on
    this.resumed = now; this.beatAt = 0; this.send('q', {}); if (this.isHost && this.doubt !== Infinity && this.lobby.players.some((p) => !p.bot && p.id !== this.me)) this.doubt = now + DOUBT;
  }
  wake() { const now = this.now(), long = this.hidAt && Date.now() - this.hidAt > 3000; this.hidAt = 0; for (const l of this.links) l.wake(now, long); if (this.state !== 'in') return; this.beatAt = 0; if (this.doubt === Infinity) this.doubt = now + DOUBT; this.send('q', {}); this.pump(); }
  doze() {                                                                                                              // screen off or another app: a phone may freeze any moment now
    this.hidAt = Date.now(); if (this.state !== 'in' || !this.playing) return;
    if (this.isHost) { if (this.others().length) { this.doubt = Infinity; this.send('y', {}); this.send('y', {}); } } else this.beat(this.now(), true);
  }
  others() { return this.lobby.players.filter((p) => !p.bot && p.on && p.id !== this.me); }
  status(now) {
    const brokers = this.links.filter((l) => l.up).length, k = String(brokers);
    if (k !== this.stat || now - this.statAt > 2000) { this.stat = k; this.statAt = now; this.emit('status', { online: brokers > 0, brokers, ping: Math.round(this.rtt) }); }
  }

  // ---------------------------------------------------------------- the lobby, as its owner
  commit(now = this.now(), burst = 1) { this.rev++; this.lobbyAt = Math.max(now, this.lobbySaid + 100); this.burst = Math.max(this.burst, burst); this.settle(); }
  lobbySoon(now) { this.lobbyAt = Math.min(this.lobbyAt, Math.max(now, this.lobbySaid + 150)); }
  sayLobby(now) {
    this.lobbySaid = now; this.lobbyAt = now + (this.burst > 0 ? 150 : BEAT); if (this.burst > 0) this.burst--;
    const d = { l: this.lobby, r: this.rev, f: this.followers(now) }, m = this.match, x = this.x;
    if (this.asked.size) { d.x = [...this.asked.keys()].slice(0, 16); for (const k of d.x) { const c = this.asked.get(k) - 1; if (c > 0) this.asked.set(k, c); else this.asked.delete(k); } }
    if (m) { if (this.playing) { d.m = { id: m.id, seed: m.seed, cfg: m.cfg, players: m.players, g: x.segs, p: x.pz, n: m.newest }; if (x.gather) d.g = m.have; } else d.o = [m.id, m.newest]; }
    this.send('L', d);
  }
  settle() {                                                                                                            // after any change, on every phone: tell the page what is different
    const l = this.lobby, s = JSON.stringify(l); if (s === this.told) return; const old = this.told ? JSON.parse(this.told) : null; this.told = s;
    if (this.match) for (const p of this.match.players) if (!p.bot) p.on = !!l.players.find((q) => q.id === p.id)?.on;
    if (old) {
      const toast = (kind, p) => { if (!p.bot && p.id !== this.me) this.emit('toast', { kind, name: p.name }); };
      for (const p of l.players) { const q = old.players.find((o) => o.id === p.id); if (!q) toast('join', p); else if (q.on && !p.on) toast(p.left ? 'leave' : 'away', p); else if (!q.on && p.on) toast(q.left ? 'join' : 'back', p); }
      for (const q of old.players) if (!q.left && !l.players.some((p) => p.id === q.id)) toast('leave', q);
      if (old.host !== l.host) this.emit('toast', { kind: 'host', name: l.players.find((p) => p.id === l.host).name });
    }
    this.emit('lobby', l);
  }
  freeColor(want) { const used = this.lobby.players.map((p) => p.color); if (isInt(want, 0, 7) && !used.includes(want)) return want; let best = 0, n = 99; for (let c = 0; c < 8; c++) { const k = used.filter((u) => u === c).length; if (k < n) { n = k; best = c; } } return best; }
  smallSide() { const n = (s) => this.lobby.players.filter((p) => p.side === s).length; return n('worms') < n('birds') ? 'worms' : 'birds'; }
  apply(p, d) {                                                                                                         // a wish about one player; colours stay unique
    if ('name' in d) p.name = cleanName(d.name, p.name); if ('side' in d && (d.side === null || sideOf(d.side))) p.side = d.side; if (typeof d.ready === 'boolean' && !p.bot) p.ready = d.ready; if (isInt(d.level, 0, 3)) p.level = d.level;
    if (isInt(d.color, 0, 7) && d.color !== p.color) { const q = this.lobby.players.find((o) => o !== p && o.color === d.color); if (!q || q.bot) { if (q) q.color = p.color; p.color = d.color; } }
  }
  setMe(d = {}) {
    if (this.state !== 'in') return; const p = this.player(this.me);
    if (this.isHost) { this.apply(p, d); return this.commit(); }
    this.want = { ...this.want, v: Math.max(this.want?.v || 0, p?.v || 0) + 1, at: 0 }; for (const k of ['name', 'side', 'color', 'ready']) if (k in d) this.want[k] = d[k]; this.wish(this.now());
  }
  setCfg(d) { if (!this.isHost) return; const c = cleanCfg(d, this.lobby.cfg); if (c) { this.lobby.cfg = c; this.commit(); } }
  botName(side) { const used = this.lobby.players.map((p) => p.name), l = (BOT_NAMES?.[side] || []).map((n) => cleanName(n)).filter((n) => !used.includes(n)); return l.length ? l[(Math.random() * l.length) | 0] : 'Bot ' + this.lobby.players.length; }
  addBot(side, level, name) {
    const l = this.lobby; if (!this.isHost || l.players.length >= MAX_PLAYERS) return null; let i = 1; while (l.players.some((p) => p.id === 'bot' + i)) i++;
    const s = sideOf(side) || this.smallSide(), p = { id: 'bot' + i, name: name ? cleanName(name) : this.botName(s), side: s, color: this.freeColor(-1), ready: true, bot: true, level: isInt(level, 0, 3) ? level : l.cfg.level, on: true };
    l.players.push(p); this.commit(); return p.id;
  }
  setBot(id, d = {}) { const p = this.isHost && this.lobby.players.find((q) => q.id === id && q.bot); if (!p) return; const s = p.side; this.apply(p, d); if (!p.side) p.side = s; if (p.side !== s && !('name' in d)) p.name = this.botName(p.side); this.commit(); }
  remove(id) {
    const l = this.lobby; if (!this.isHost || id === this.me || !l.players.some((p) => p.id === id)) return; const bot = !this.player(id);
    l.players = l.players.filter((p) => p.id !== id); if (!bot) { this.kicked.add(id); for (const t of [0, 300, 900]) setTimeout(() => this.isHost && this.kicked.has(id) && this.send('x', { to: id }), t); } this.commit();
  }
  presence(now) {
    const l = this.lobby; let dirty = false;
    for (const p of l.players.slice()) {
      if (p.bot || p.id === this.me) continue; const t = this.peers.get(p.id)?.t ?? -1e9, quiet = now - Math.max(t, this.resumed), on = !p.left && (p.on ? quiet < AWAY : now - t < AWAY);
      if (on !== p.on) { p.on = on; dirty = true; } if (l.phase === 'lobby' && (p.left || quiet > GONE)) { l.players = l.players.filter((q) => q !== p); dirty = true; }
    }
    if (dirty) this.commit(now);
  }
  onHello(from, d, now) {
    if (!isStr(d.x, /^[0-9a-f]{4,16}$/)) return;
    if (!this.isHost) { if (from === this.lobby.host) this.gone = { id: from, n: Infinity }; return; }                  // our host reloaded his page and has forgotten the room
    if (now < this.doubt) return; const l = this.lobby; let p = this.player(from);
    if (this.kicked.has(from)) { if (d.a) return this.send('no', { to: from, x: d.x, w: 'kicked' }); this.kicked.delete(from); }
    if (!p) { if (l.players.length >= MAX_PLAYERS) return this.send('no', { to: from, x: d.x, w: 'full' }); l.players.push((p = { id: from, name: cleanName(d.n, 'Guest'), side: this.smallSide(), color: this.freeColor(d.c), ready: false, bot: false, level: 1, on: true })); }
    else { delete p.left; p.on = true; p.name = cleanName(d.n, p.name); }
    this.asked.set(d.x, 3); if (this.asked.size > 40) this.asked.delete(this.asked.keys().next().value); this.commit(now, 2);
  }
  onMe(from, d, now) { const p = this.isHost && this.player(from); if (!p || !isInt(d.v, 1, 2 ** 50) || d.v <= (p.v || 0)) return; p.v = d.v; const w = {}; for (const k of ['name', 'side', 'color', 'ready']) if (k in d) w[k] = d[k]; this.apply(p, w); this.commit(now); }
  onAsk(from, d, now) { if (this.isHost && now >= this.doubt) this.lobbySoon(now); }
  onBye(from, d, now) {
    if (from === this.lobby.host) { this.gone = { id: from, n: Infinity, bye: true }; return; } const p = this.isHost && this.player(from); if (!p) return;
    if (this.lobby.phase === 'lobby') this.lobby.players = this.lobby.players.filter((q) => q !== p); else { p.on = false; p.left = true; } this.commit(now);
  }

  // ---------------------------------------------------------------- the lobby, as a guest
  onRefused(from, d) {
    if (d.to !== this.me) return; const w = this.wait;
    if (w) { if (w.x && d.x === w.x && d.w === 'full') { this.stop(); w.no({ reason: 'full' }); } } else if (from === this.lobby.host) this.end();
  }
  onKick(from, d) { if (d.to === this.me && from === this.lobby.host) this.end(); }
  onLobby(from, d, now, n) {
    const l = cleanLobby(d.l, this.code), info = d.m === undefined ? null : cleanInfo(d.m); if (!l || l.host !== from || !isInt(d.r, 0, 2 ** 50) || (l.phase === 'match') !== !!info) return;
    const w = this.wait, cur = this.lobby;
    if (w) { if (w.x && Array.isArray(d.x) && d.x.includes(w.x) && l.players.some((p) => p.id === this.me)) { this.arrive(now); this.adopt(l, d, info, now); w.ok(this.code); } return; }
    if (this.state !== 'in') return; if (l.epoch < cur.epoch) { if (this.isHost) this.lobbySoon(now); return; }         // an old host is back and does not know it yet
    if (l.epoch === cur.epoch) {
      if (from === cur.host) { if (d.r < this.rev) return; }
      else { const at = (id) => { const i = cur.players.findIndex((p) => p.id === id); return i < 0 ? 99 : i; }; if (at(from) >= at(cur.host)) { if (this.isHost) this.lobbySoon(now); return; } }   // two took over at once: first in the list wins
    } else if (!this.accept(from, l, now, isInt(d.f, 0, MAX_PLAYERS) ? d.f : 0)) return;
    if (this.gone?.id === from && n > this.gone.n) this.gone = null; this.adopt(l, d, info, now);
  }
  followers(now) { return this.lobby.players.filter((p) => { const q = this.peers.get(p.id); return !p.bot && p.id !== this.me && q && q.h === this.me && now - q.told < AWAY; }).length; }   // by their last heartbeat, which says whom they follow
  accept(from, l, now, theirs) {                                                                                                // a higher epoch wins, but a phone that was cut off must not steal a running game
    if (this.isHost) {
      if (now < this.doubt || !this.okSince) return true; if (!this.player(from)) return false;                         // never somebody who is not even in the room
      const at = (id) => this.lobby.players.findIndex((p) => p.id === id), mine = this.followers(now); this.stood = this.stood.filter((t) => now - t < 10000);   // the room fell apart and is whole again: the bigger half goes on
      if (!mine || mine < theirs || (mine === theirs && at(from) < at(this.me)) || this.stood.length > 1) return true;
      this.stood.push(now); this.lobby.epoch = l.epoch + 1; if (this.playing && !this.x.gather) this.x.segs.push([this.lobby.epoch, this.match.have + 1, this.me]); this.commit(now, 3); return false;
    }
    const h = this.peers.get(this.lobby.host); if (this.gone || from === this.lobby.host || !h || now - h.t > 2500 || h.e >= l.epoch) return true;
    if (!this.player(from)) return false; if (this.rival?.id !== from) this.rival = { id: from, t: now }; return now - this.rival.t > 1500;                    // our host is alive: let the two of them sort it out first
  }
  adopt(l, d, info, now) {
    let m = this.match, x = this.x, fresh = false;
    if (this.isHost && m) { if (m.me >= 0) for (const e of x.queue[m.me]) if (e[2]) x.mine.push({ n: e[2], c: e[1], t: -1 }); for (const q of x.queue) q.length = 0; x.gather = x.cmdAt = 0; x.want.clear(); x.out.clear(); x.reports = []; }   // I was host until now
    if (!this.lobby || this.lobby.host !== l.host) { this.hostAt = now; this.doubt = 0; } if (this.gone?.id !== l.host) this.gone = null; this.rival = null; this.claim = 0;
    this.lobby = l; this.rev = d.r; if (!this.player(this.me)) this.hello(now);
    if (info) {
      if (!m || m.id !== info.id) { this.begin(info, now); m = this.match; fresh = true; } else this.follow(info.segs);
      if (isInt(d.g, -1, MAX_TURNS)) { if (m.have > d.g) { this.jobs.set(l.host, [[d.g + 1, m.have]]); this.serveAt = 0; } this.beat(now); }   // the new host is collecting turns
      else m.newest = Math.max(m.newest, info.newest); this.setPause(info.pz);
    } else if (m && Array.isArray(d.o) && d.o[0] === m.id && isInt(d.o[1], -1, MAX_TURNS)) m.newest = Math.max(m.newest, d.o[1]);   // match is over, but this phone may still be watching the end
    this.settle(); if (fresh) this.emit('start', m);
  }
  hello(now) { if (now - this.helloAt < 1000) return; this.helloAt = now; const p = this.told && JSON.parse(this.told).players.find((q) => q.id === this.me); this.send('hi', { n: p?.name || 'Guest', c: p?.color ?? -1, x: hex(rnd(6)), a: 1 }); }   // dropped while asleep: come back by ourselves
  askLobby(now) { if (now >= this.askAt) { this.askAt = now + 500; this.send('q', {}); } }
  wish(now) { const w = this.want; if (!w) return; if ((this.player(this.me)?.v || 0) >= w.v) { this.want = null; return; } if (now >= w.at) { w.at = now + AGAIN; const { at, ...d } = w; this.send('m', d); } }
  beat(now, asleep) { const h = this.peers.get(this.lobby.host); this.beatAt = now + (this.quiet > 1800 ? 500 : BEAT); this.send('b', { e: this.lobby.epoch, h: this.lobby.host, m: this.match?.id || '', n: this.match ? this.match.have : -1, a: Math.round(clamp(now - (h ? h.t : -1e9), 0, 99999)), z: asleep ? 1 : 0 }); }
  onBeat(from, d, now) {
    const p = this.peers.get(from), l = this.lobby; if (!isInt(d.e, 1, 1e6) || !isId(d.h) || !isInt(d.n, -1, MAX_TURNS) || !isInt(d.a, 0, 99999)) return;
    p.told = now; p.e = d.e; p.h = d.h; p.n = d.m === this.match?.id ? d.n : -1; p.heard = now - d.a; p.z = !!d.z;
    if (d.e > l.epoch) this.askLobby(now); else if (this.isHost && (d.e < l.epoch || d.h !== this.me || d.a > 1500 || !this.player(from))) this.lobbySoon(now);
  }

  // ---------------------------------------------------------------- the host is gone: who takes over?
  watchHost(now) {
    const l = this.lobby, h = this.peers.get(l.host), gone = this.gone?.id === l.host; this.quiet = now - Math.max(h ? h.t : 0, this.okSince || now, this.hostAt);
    if (!this.okSince || this.hidden || (!gone && this.quiet < DEAD)) { this.claim = 0; return; }
    const peer = (p) => this.peers.get(p.id) || { t: -1e9, heard: -1e9, h: '' }, rest = l.players.filter((p) => !p.bot && !p.left && p.id !== l.host);
    if (!gone && rest.some((p) => p.id !== this.me && now - peer(p).t < 2000 && peer(p).h === l.host && now - peer(p).heard < 2500)) return;   // somebody still hears him, so the trouble is on our side
    const r = rest.filter((p) => p.id === this.me || (now - peer(p).t < 3500 && !peer(p).z)).findIndex((p) => p.id === this.me); if (r < 0) return;
    this.claim ||= now; if (now >= this.claim + r * 1300) this.takeOver(now);                                           // the first in the list; the second only if the first does nothing
  }
  takeOver(now) {
    const l = this.lobby, old = this.player(l.host), me = this.player(this.me), bye = this.gone?.bye; l.epoch++; l.host = this.me; me.on = true; delete me.left; this.gone = null; this.claim = this.doubt = 0; this.hostAt = this.resumed = now; this.want = null;
    if (old) { old.on = false; if (bye) { if (l.phase === 'lobby') l.players = l.players.filter((p) => p !== old); else old.left = true; } }
    if (this.playing) { this.x.gather = now + GATHER; this.x.snap = null; } this.commit(now, 4);
  }
  onYield(from, d, now, n) { if (from === this.lobby.host) this.gone = { id: from, n }; }
  gathered(now) {                                                                                                       // first the turns that others have and we do not, then our own
    const l = this.lobby, m = this.match, x = this.x; if (now < x.gather && !this.others().every((p) => { const q = this.peers.get(p.id); return q && q.e === l.epoch && q.n <= m.have; })) return;
    x.gather = 0; m.turns.length = m.have + 1; m.newest = m.have; x.segs.push([l.epoch, m.have + 1, this.me]); x.turnAt = now + TURN; x.queue = m.players.map(() => []); x.last = m.players.map(() => 0);
    for (const t of m.turns) if (t) for (const e of t) if (e[2] > x.last[e[0]]) x.last[e[0]] = e[2];
    for (const q of x.mine) if (q.t < 0) this.take(m.me, q.n, q.c, 120); x.mine = []; this.commit(now, 3);
  }

  // ---------------------------------------------------------------- the match
  start({ seed } = {}) {
    const l = this.lobby; if (!this.isHost || l.phase !== 'lobby') return false; const who = l.players.filter((p) => p.side); if (!who.some((p) => p.side === 'birds') || !who.some((p) => p.side === 'worms')) return false;
    const now = this.now(), players = who.map(({ id, name, side, color, bot, level, on }) => ({ id, name, side, color, bot, level, on })); l.phase = 'match';
    this.begin({ id: hex(rnd(4)), seed: Number.isFinite(seed) ? seed | 0 : new Int32Array(rnd(4).buffer)[0], cfg: { ...l.cfg }, segs: [[l.epoch, 0, this.me]], pz: [0, 0, ''], newest: -1, players }, now);
    this.x.turnAt = now + 400; this.commit(now, 3); this.emit('start', this.match); return true;
  }
  backToLobby() {
    const l = this.lobby; if (!this.isHost || l.phase !== 'match') return false; l.phase = 'lobby'; l.players = l.players.filter((p) => !p.left); for (const p of l.players) p.ready = p.bot;
    this.resumed = Math.max(this.resumed, this.now() - AWAY); this.commit(undefined, 3); return true;                  // net.match stays until the next start, so a slow phone can still watch the end
  }
  begin(i, now) {
    this.match = { id: i.id, seed: i.seed, cfg: i.cfg, players: i.players, me: i.players.findIndex((p) => p.id === this.me), turns: [], have: -1, newest: i.newest, paused: i.pz[1] ? i.pz[2] : null };
    const each = (f) => i.players.map(f); this.jobs.clear();                                                            // x: the part of the match that is nobody else's business
    this.x = { segs: i.segs, pz: i.pz, queue: each(() => []), last: each(() => 0), mine: [], num: 0, cmdAt: 0, sentAt: -1e9, ask: null, turnAt: now, sayAt: 0, gather: 0, old: new Map(), gapAt: 0, askedAt: 0, batchAt: 0, tries: 0, trust: new Set(), hashes: new Map(), reports: [], rep: null, want: new Map(), out: new Map(), snap: null, snapAt: 0, snapTries: 0, polls: 0, pollAt: 0 };
  }
  setPause(p) {
    const x = this.x, m = this.match; if (!p || p[0] <= x.pz[0]) return; x.pz = p; x.ask = null; m.paused = p[1] ? p[2] : null; if (!p[1]) x.turnAt = this.now() + TURN;
    this.statAt = -1e9; this.emit('toast', { kind: p[1] ? 'pause' : 'resume', name: p[2] });
  }
  put(n, t) {                                                                                                           // one turn into the log; what is there stays there
    const m = this.match, x = this.x; if (n <= m.have || m.turns[n] !== undefined) return; m.turns[n] = t;
    if (x.old.size && x.old.has(n)) { const same = x.old.get(n) === JSON.stringify(t); x.old.delete(n); if (!same) this.astray(); }
    if (t && m.me >= 0) for (const e of t) if (e[0] === m.me && e[2]) for (const q of x.mine) if (q.t < 0 && q.n <= e[2]) q.t = n;
  }
  grow() { const m = this.match, h = m.have; while (m.turns[m.have + 1] !== undefined) m.have++; if (m.have > m.newest) m.newest = m.have; if (m.have !== h) { if (this.x.mine.length > 50) this.x.mine = this.x.mine.filter((q) => q.t < 0 || q.t > m.have - 100); this.emit('turns'); } }
  follow(segs) {                                                                                                        // the host's history counts: drop turns of ours that belong to another one
    const m = this.match, x = this.x, a = x.segs; let cut = Infinity;
    for (let i = 0; i < Math.max(a.length, segs.length); i++) if (!sameSeg(a[i], segs[i])) { cut = Math.min(a[i] ? a[i][1] : Infinity, segs[i] ? segs[i][1] : Infinity); break; }
    x.segs = segs; if (cut > m.newest) return; const played = m.at === undefined ? m.have + 1 : Math.ceil(m.at / 2);
    for (let n = cut; n < played; n++) if (m.turns[n] !== undefined && !x.old.has(n)) x.old.set(n, JSON.stringify(m.turns[n]));   // already played: compare when the right ones arrive
    if (m.turns.length > cut) m.turns.length = cut; m.have = Math.min(m.have, cut - 1); m.newest = Math.min(m.newest, cut - 1); for (const q of x.mine) if (q.t >= cut) q.t = -1;
  }

  // ---- host side
  hostStep(now) {
    const m = this.match, x = this.x, company = this.others().length > 0; if (now < this.doubt || (!this.okSince && company)) return;   // nobody can hear us: do not run ahead alone
    if (this.okSince) this.presence(now);
    if (this.playing) {
      if (x.gather) this.gathered(now); if (m.wait) this.redo();
      if (!x.gather) {
        if (m.polls && m.polls !== x.polls) { x.polls = m.polls; x.pollAt = now; } let say = false; const left = x.polls && now - x.pollAt > 5000 && !this.hidden;   // our own page has left the match: it is over
        if (!x.pz[1] && !left && (company || !this.hidden) && m.have < MAX_TURNS - 1) { if (now - x.turnAt > 400) x.turnAt = now; while (now >= x.turnAt) { x.turnAt += TURN; this.sequence(); say = true; } }
        if (say || (!left && now >= x.sayAt)) { x.sayAt = now + 500; this.sayTurns(); } if (x.want.size) this.snapshots(now);
      }
    }
    if (now >= this.lobbyAt) this.sayLobby(now);
  }
  take(i, n, c, most = 2 * CMDS) { const x = this.x; if (n <= x.last[i]) return true; if (x.queue[i].length >= most) return false; x.last[i] = n; x.queue[i].push([i, c, n]); return true; }
  sequence() {
    const m = this.match, x = this.x, list = []; let size = 0;
    for (const q of x.queue) for (let k = 0; k < CMDS && q.length; k++) { const s = JSON.stringify(q[0]).length + 1; if (size + s > TURN_BYTES) break; size += s; list.push(q.shift()); }
    this.put(m.have + 1, list.length ? list : 0); this.grow();
  }
  sayTurns() {
    const m = this.match, x = this.x, t = []; let size = 0;
    for (let n = m.have; n >= 0 && t.length < MORE; n--) { size += m.turns[n] ? JSON.stringify(m.turns[n]).length : 2; if (t.length && size > (t.length < LAP ? BATCH_BYTES : 300)) break; t.push(m.turns[n]); }
    const d = { m: m.id, e: this.lobby.epoch, n: m.have, t }; if (x.segs.length > 1) d.g = x.segs.slice(-2); if (x.pz[0]) d.p = x.pz; this.send('T', d);
  }
  botCmd(i, cmd) { const m = this.match, p = this.isHost && this.playing && m.players[i], c = p && (p.bot || !p.on) && !this.x.gather && cleanCmd(cmd); if (!c || this.x.queue[i].length >= 2 * CMDS) return false; this.x.queue[i].push([i, c]); return true; }
  onCmds(from, d) {
    const m = this.match, x = this.x; if (!this.isHost || !this.playing || x.gather || d.m !== m.id || !Array.isArray(d.l) || d.l.length > CMDS) return;
    const i = m.players.findIndex((p) => p.id === from && !p.bot); if (i < 0) return;                                   // the sender decides whose command it is, never the message
    for (const e of d.l) { if (!Array.isArray(e) || !isInt(e[0], 1, 2 ** 50)) return; if (e[0] <= x.last[i]) continue; const c = cleanCmd(e[1]); if (!c || !this.take(i, e[0], c)) return; }
  }
  onPause(from, d) { const m = this.match, x = this.x; if (!this.isHost || !this.playing || d.m !== m.id || d.v !== x.pz[0]) return; const p = m.players.find((q) => q.id === from && !q.bot); if (p) this.freeze(!!d.o, p.name); }
  freeze(on, name) { const x = this.x; if (!!x.pz[1] === on) return; this.setPause([x.pz[0] + 1, on ? 1 : 0, name]); x.sayAt = 0; this.lobbySoon(this.now()); }

  // ---- everybody
  cmd(cmd) {
    const m = this.match, x = this.x, now = this.now(), c = this.state === 'in' && this.playing && m.me >= 0 && cleanCmd(cmd); if (!c) return false;
    x.num = Math.max(x.num + 1, Math.floor((Date.now() - 1767225600000) / 100), 1);                                     // keeps growing over a page reload
    for (let n = m.have; n > m.have - 50 && n >= 0; n--) if (m.turns[n]) for (const e of m.turns[n]) if (e[0] === m.me && e[2] >= x.num) x.num = e[2] + 1;
    if (this.isHost && !x.gather) return this.take(m.me, x.num, c, 120); if (x.mine.filter((q) => q.t < 0).length >= 120) return false;
    x.mine.push({ n: x.num, c, t: -1 }); if (now - x.sentAt < 40) x.cmdAt = Math.min(x.cmdAt, x.sentAt + 40); else { x.sentAt = now; queueMicrotask(() => this.flush(now)); } return true;   // at once, but a finger that drags does not send 60 messages a second
  }
  flush(now) { const x = this.x, l = x.mine.filter((q) => q.t < 0).slice(0, CMDS); x.sentAt = now; x.cmdAt = now + AGAIN; if (l.length && this.state === 'in' && !this.isHost) this.send('c', { m: this.match.id, l: l.map((q) => [q.n, q.c]) }); }
  pause(on) { const m = this.match, x = this.x; if (this.state !== 'in' || !this.playing || m.me < 0) return; on = !!on; if (this.isHost) return this.freeze(on, m.players[m.me].name); if (!!x.pz[1] !== on) x.ask = { o: on ? 1 : 0, v: x.pz[0], at: 0, end: this.now() + 4000 }; }
  guestStep(now) {
    const m = this.match, x = this.x; this.watchHost(now); if (this.isHost) return; const asleep = this.hidden && this.playing;
    if (now >= this.beatAt && !asleep) this.beat(now); if (asleep) return; this.wish(now); if (!m) return;
    if (this.playing) {
      if (now >= x.cmdAt && x.mine.length) this.flush(now);
      if (x.ask) { if (x.ask.v !== x.pz[0] || now > x.ask.end) x.ask = null; else if (now >= x.ask.at) { x.ask.at = now + AGAIN; this.send('p', { m: m.id, o: x.ask.o, v: x.ask.v }); } }
      if (x.rep) { this.send('h', { m: m.id, e: this.lobby.epoch, n: x.rep[0], h: x.rep[1] }); x.rep = null; }
      if ((m.wait || x.snap) && now >= x.snapAt) this.repair(now);
    }
    this.fill(now);
  }
  onTurns(from, d, now, n) {
    const l = this.lobby, m = this.match, x = this.x; if (!isInt(d.e, 1, 1e6)) return;
    if (from !== l.host || d.e !== l.epoch) { if (d.e > l.epoch) this.askLobby(now); else if (this.isHost) this.lobbySoon(now); return; }
    if (!this.playing || d.m !== m.id) return this.askLobby(now); if (this.gone && n > this.gone.n) this.gone = null;
    const g = d.g === undefined ? null : cleanSegs(d.g, 2), last = x.segs.at(-1); if (d.g !== undefined && g?.length !== 2) return;
    if (!(g ? sameSeg(g[1], last) : x.segs.length === 1 && last[0] === d.e)) { if (g && sameSeg(g[0], last)) this.follow([...x.segs, g[1]]); else return this.askLobby(now); }
    if (!isInt(d.n, -1, MAX_TURNS) || !Array.isArray(d.t) || d.t.length > MORE || d.t.length > d.n + 1) return; const t = d.t.map((v) => cleanTurn(v, m.players.length)); if (t.includes(null)) return;
    t.forEach((v, i) => this.put(d.n - i, v)); m.newest = Math.max(m.newest, d.n); if (d.p) this.setPause(cleanPause(d.p)); this.grow();
  }

  // ---- missing turns: the host is asked first, then anybody
  fill(now) {
    const m = this.match, x = this.x; let top = m.newest, who = null;
    if (this.quiet > 700) for (const p of this.lobby.players) { const q = this.peers.get(p.id); if (q && p.id !== this.lobby.host && now - q.t < 3000 && q.e === this.lobby.epoch && q.n > top) { top = q.n; who = p.id; } }   // the host is silent but others know more
    if (m.have >= top) { x.gapAt = 0; x.tries = 0; return; }
    const few = top - m.have <= 40; if (!x.gapAt) { x.gapAt = now; x.askedAt = top - m.have <= LAP ? now - 50 : -1e9; }   // small holes are usually mended by the next broadcast
    if (now - Math.max(x.askedAt, few ? -1e9 : x.batchAt) < (few ? 200 : 400)) return; x.askedAt = now;
    const r = []; for (let n = m.have + 1, end = Math.min(top, n + 5000); n <= end && r.length < 6; n++) if (m.turns[n] === undefined) { let u = n; while (u < end && m.turns[u + 1] === undefined) u++; r.push([n, u]); n = u; }
    const rest = this.others().map((p) => p.id).filter((i) => i !== this.lobby.host), to = who || (x.tries % 4 < 2 || !rest.length ? this.lobby.host : rest[(x.tries >> 1) % rest.length]); x.tries++; x.trust.add(to); this.send('n', { m: m.id, to, r });
  }
  onNeed(from, d) {
    const m = this.match; if (d.to !== this.me || !m || d.m !== m.id || !Array.isArray(d.r) || d.r.length > 6 || !this.player(from)) return; const r = [];
    for (const e of d.r) if (Array.isArray(e) && isInt(e[0], 0, m.have) && isInt(e[1], e[0], MAX_TURNS)) r.push([e[0], Math.min(e[1], m.have)]); if (r.length) { this.jobs.set(from, r); this.serveAt = Math.min(this.serveAt, this.now() + 40); }
  }
  serve(now) {                                                                                                          // one bigger message at a time, so nothing else has to wait
    if (now < this.serveAt) return; const m = this.match, x = this.x; if (!m) return;
    for (const [to, r] of this.jobs) {
      const [f, u] = r[0], t = []; let size = 0; for (let n = f; n <= Math.min(u, m.have) && t.length < BATCH; n++) { size += m.turns[n] ? JSON.stringify(m.turns[n]).length + 1 : 2; if (t.length && size > BATCH_BYTES) break; t.push(m.turns[n]); }
      this.jobs.delete(to); if (f + t.length > u || !t.length) r.shift(); else r[0] = [f + t.length, u]; if (r.length) this.jobs.set(to, r);
      if (t.length) { this.serveAt = now + 40; return this.send('B', { m: m.id, g: x.segs.at(-1), f, t }); }
    }
    if (this.isHost) for (const [to, s] of x.out) { if (!s.left.length) { if (now - s.t > 15000) x.out.delete(to); continue; } const i = s.left.shift(); s.t = now; this.serveAt = now + 40; return this.send('S', { m: m.id, e: this.lobby.epoch, to, n: s.n, i, c: s.parts.length, d: s.parts[i] }); }
  }
  onBatch(from, d, now) {
    const m = this.match, x = this.x; if (!m || d.m !== m.id || (this.isHost && !x.gather) || !(from === this.lobby.host || x.trust.has(from) || (x.gather && this.player(from)))) return;
    if (!isInt(d.f, 0, MAX_TURNS) || !Array.isArray(d.t) || d.t.length > BATCH || d.f + d.t.length > MAX_TURNS || !Array.isArray(d.g) || !sameSeg(d.g, x.segs.at(-1))) return;
    const t = d.t.map((v) => cleanTurn(v, m.players.length)); if (t.includes(null)) return; t.forEach((v, i) => this.put(d.f + i, v)); x.batchAt = now; this.grow();
  }

  // ---- are we all seeing the same game? If not, the host's picture counts
  reportHash(turn, hash) {
    const x = this.x; if (this.state !== 'in' || !this.playing || !isInt(turn, 0, MAX_TURNS) || !isInt(hash, 0, 2 ** 32)) return; x.hashes.set(turn, hash); if (x.hashes.size > 60) x.hashes.delete(x.hashes.keys().next().value);
    if (!this.isHost) { x.rep = [turn, hash]; return; } const r = x.reports; x.reports = []; for (const q of r) if (q.n <= turn) this.compare(q); else x.reports.push(q);
  }
  onHash(from, d) { const x = this.x; if (!this.isHost || !this.playing || d.m !== this.match.id || d.e !== this.lobby.epoch || !this.player(from) || !isInt(d.n, 0, MAX_TURNS) || !isInt(d.h, 0, 2 ** 32)) return; const q = { id: from, n: d.n, h: d.h }; if (x.hashes.has(d.n)) this.compare(q); else if (x.reports.length < 40) x.reports.push(q); }
  compare(q) { const x = this.x, h = x.hashes.get(q.n), s = x.out.get(q.id); if (h === undefined || h === q.h || (s && q.n <= s.n)) return; this.log('net: out of step', q.id, 'turn', q.n); x.want.set(q.id, this.now()); }
  astray() { const m = this.match, x = this.x; x.old.clear(); if (m.wait) return; m.wait = true; x.snapAt = 0; x.snapTries = 0; x.snap = null; this.log('net: this phone played turns that do not count'); }
  onRepair(from, d, now) {
    const x = this.x; if (!this.isHost || !this.playing || d.m !== this.match.id || !this.player(from)) return; const s = x.out.get(from);
    if (s && d.n === s.n && Array.isArray(d.x)) { const l = d.x.slice(0, MAX_CHUNKS).filter((i) => isInt(i, 0, s.parts.length - 1)); if (!s.left.length) s.left = l; } else if (!s || !s.left.length) x.want.set(from, now);
  }
  snapshots(now) {
    const x = this.x; for (const [id, t] of x.want) if (now - t > 3000) x.want.delete(id); if (!x.want.size) return;
    let s; try { s = this.o.getSnapshot?.(); } catch (e) { this.log('net: no snapshot', e); } if (!s || !isInt(s.turn, 0, MAX_TURNS) || typeof s.json !== 'string' || s.json.length > CHUNK * MAX_CHUNKS) return;   // between two ticks of a turn: next time
    const parts = []; for (let i = 0; i < s.json.length; i += CHUNK) parts.push(s.json.slice(i, i + CHUNK)); for (const id of x.want.keys()) x.out.set(id, { n: s.turn, parts, left: parts.map((_, i) => i), t: now }); x.want.clear();
  }
  onChunk(from, d, now) {
    const m = this.match, x = this.x; if (d.to !== this.me || from !== this.lobby.host || !this.playing || d.m !== m.id || d.e !== this.lobby.epoch || !isInt(d.n, 0, MAX_TURNS) || !isInt(d.c, 1, MAX_CHUNKS) || !isInt(d.i, 0, d.c - 1) || typeof d.d !== 'string' || d.d.length > CHUNK) return;
    let s = x.snap; if (!s || s.n !== d.n || s.c !== d.c) { if (s && d.n < s.n) return; s = x.snap = { n: d.n, c: d.c, parts: [], got: 0 }; } if (s.parts[d.i] === undefined) { s.parts[d.i] = d.d; s.got++; x.snapTries = 0; } x.snapAt = now + 600; if (s.got < s.c) return;
    const json = s.parts.join(''); x.snap = null; let st = null; try { st = JSON.parse(json); } catch { /* not a snapshot */ }
    if (!isObj(st) || st.map !== m.cfg.map || !Array.isArray(st.P) || st.P.length !== m.players.length || st.tick !== d.n * 2) return; m.wait = false; m.at = d.n * 2; m.moved = (m.moved || 0) + 1; x.old.clear(); this.emit('snapshot', { turn: d.n, json });
  }
  repair(now) {                                                                                                         // ask for the picture, or for the pieces that got lost
    const m = this.match, x = this.x, s = x.snap; x.snapAt = now + 800; if (++x.snapTries > 6) { x.snap = null; x.snapTries = 0; if (m.wait) this.redo(); return; }
    const miss = []; if (s) for (let i = 0; i < s.c; i++) if (s.parts[i] === undefined) miss.push(i); this.send('r', s ? { m: m.id, n: s.n, x: miss } : { m: m.id });
  }
  redo() { const m = this.match; m.wait = false; m.at = 0; m.moved = (m.moved || 0) + 1; this.x.old.clear(); this.emit('start', m); }   // nobody has a picture for us: play the whole log again from the start
}

// ------------------------------------------------------------------ how fast to play what has arrived
// The match loop asks once per frame how many ticks to run. Turns are played a little after they
// usually arrive: that little is as small as the measured jitter allows (1 to 3 turns).
export class Playback {
  constructor(net) { this.net = net; this.alpha = 1; this.behind = 0; this.m = null; this.fresh(); }
  fresh() { this.tick = 0; this.pos = 0; this.last = NaN; this.seen = -1; this.late = []; this.base = 0; this.buf = 120; this.moved = 0; this.big = 0; this.cap = 1200; }
  ticksDue(now, tick) {                                  // tick: where the simulation really is (Match passes it, so nothing is ever lost count of)
    const m = this.net.match; if (!m) { this.alpha = 1; this.behind = 0; return 0; } if (m !== this.m) { this.m = m; this.fresh(); }
    if (Number.isInteger(tick)) this.tick = tick; else if ((m.moved || 0) !== this.moved) this.tick = m.at; this.moved = m.moved || 0;
    const dt = Math.max(0, now - this.last) || 0, ready = 2 * (m.have + 1); this.last = now; this.listen(now, m); let n = 0;
    if (this.big) { this.cap = clamp(100 / Math.max(0.01, dt / this.big), 60, 4000) | 0; this.big = 0; }                 // a long catch-up is cut into pieces the phone can run without freezing
    if (!m.wait && this.late.length) {
      const want = (now - this.base - this.buf) / (TURN / 2) + 1, d = want - this.pos;
      if (d > 24 || this.pos < this.tick) this.pos = Math.max(want, this.tick); else this.pos += (Math.min(dt, 250) / (TURN / 2)) * (1 + clamp(d * 0.08, -0.15, 0.35));
      this.pos = Math.min(this.pos, ready + 0.999); n = Math.max(0, Math.floor(this.pos) - this.tick); if (n > this.cap) { n = this.cap; this.pos = this.tick + n; } if (n > 40) this.big = n;
    }
    this.alpha = clamp(this.pos - (this.tick + n), 0, 1); this.tick += n; this.behind = Math.max(0, Math.floor(m.newest + 1 - this.tick / 2)); m.at = this.tick; m.polls = (m.polls || 0) + 1; return n;
  }
  listen(now, m) {                                       // lateness of a turn = when it became playable, minus its place in the match
    if (m.have <= this.seen) return; const at = now - m.have * TURN;
    if (!this.late.length || Math.abs(at - this.base) > 700) { this.late = []; this.seen = m.have - 1; }                 // first turns, or the match was held for a while: new rhythm
    for (let n = m.have - this.seen > LAP ? m.have : this.seen + 1; n <= m.have; n++) this.late.push(now - n * TURN);
    this.seen = m.have; if (this.late.length > 80) this.late.splice(0, this.late.length - 80);
    const moved = this.late.length > 10 && Math.min(...this.late.slice(-10)) - Math.min(...this.late) > 150; if (moved) this.late = this.late.slice(-10);   // ten in a row are late: the rhythm itself has shifted (new host, other route)
    const s = this.late.slice().sort((a, b) => a - b); this.base = s[0]; const need = clamp(s[Math.floor((s.length - 1) * 0.95)] - s[0] + 20, this.net.isHost ? 35 : 70, 3 * TURN);
    this.buf = moved ? need : this.buf + (need - this.buf) * (need > this.buf ? 0.35 : 0.03);
  }
}
