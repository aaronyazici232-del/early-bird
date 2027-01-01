// Boots the page and runs matches. Menus and the in-match HUD talk to the game through `app`.
import { Sim, TPS } from './sim.js';
import { Renderer } from './render.js';
import { audio } from './audio.js';
import { Bot, BOT_NAMES } from './ai.js';
import { Net, Playback } from './net.js';
import { Menus } from './ui/menus.js';
import { Hud } from './ui/hud.js';
import { el, clear } from './ui/dom.js';
import { MAPS } from './maps.js';

const $ = (id) => document.getElementById(id);
const store = { get() { try { return JSON.parse(localStorage.getItem('earlybird') || '{}'); } catch { return {}; } }, set(v) { try { localStorage.setItem('earlybird', JSON.stringify(v)); } catch {} } };
export const ONLINE = document.querySelector('meta[name=eb-online]')?.content !== 'off';

// ------------------------------------------------------------------ one running match
class Match {
  constructor(app, o) {                                   // o = { online, map, len, seed, players:[{name, side, color, bot, level}], me }
    Object.assign(this, o); this.app = app; this.q = []; this.acc = 0; this.tick = 0; this.paused = false; this.ended = 0; this.alpha = 0; this.speed = 1;
    this.sim = new Sim({ map: o.map, len: o.len, seed: o.seed, players: o.players }); this.bots = {};
    if (o.online) this.pb = new Playback(app.net);
  }
  side() { return this.me >= 0 ? this.players[this.me].side : 'birds'; }
  brain(i) { return (this.bots[i] ||= new Bot(i, this.players[i].bot ? this.players[i].level ?? 1 : 1, this.seed + i * 77)); }
  think() {                                               // computer players, on the phone that hosts; they also cover for people who dropped out
    const host = !this.online || this.app.net.isHost; if (!host || this.sim.st.over) return;
    this.players.forEach((p, i) => { const away = this.online && !p.bot && this.app.net.match?.players[i]?.on === false; if (!p.bot && !away) return; const cmds = this.brain(i).think(this.sim); if (cmds) for (const c of cmds) this.online ? this.app.net.botCmd(i, c) : this.q.push([i, c]); });
  }
  one(cmds, quiet) { const ev = this.sim.step(cmds); this.tick++; for (const e of ev) if (!quiet || e.e === 'end') this.app.onEvent(e); this.think(); }
  advance(now, dt) {
    if (this.online) {
      const m = this.app.net.match; this.paused = !!m?.paused; let n = this.pb.ticksDue(now, this.tick); const quiet = n > 12;
      while (n-- > 0) { const t = this.tick >> 1; if (!(this.tick & 1)) { const c = m && m.turns[t]; if (c === undefined || t > m.have) break; this.one(c || null, quiet); } else this.one(null, quiet); if (this.tick % 100 === 0) this.app.net.reportHash(this.tick >> 1, this.sim.hash()); }
      this.alpha = this.pb.alpha; this.behind = this.pb.behind;
    } else if (!this.paused) {
      this.acc += Math.min(250, dt * 1000) * this.speed; while (this.acc >= 1000 / TPS) { this.acc -= 1000 / TPS; const c = this.q; this.q = []; this.one(c); } this.alpha = this.acc / (1000 / TPS);
    }
  }
  snapshot() { return this.tick & 1 ? null : { turn: this.tick >> 1, json: this.sim.json() }; }
  restore(s) { this.sim = new Sim(null, s.json); this.tick = s.turn * 2; this.app.board.w.clear(); this.app.board.b.clear(); }
}

// ------------------------------------------------------------------ app
class App {
  constructor() {
    this.settings = { name: '', color: 0, music: 0.6, sfx: 0.9, quality: 'auto', seen: {}, ...store.get() };
    this.view = { me: 0, side: 'birds', sel: 0, ghost: null, lane: 0, showLanes: false, aim: null, steer: null, tips: null, pairs: null, sic: 0 };
    this.board = new Renderer($('board')); this.match = null; this.net = null; this.last = 0; this.slow = 0; this.screen = '';
    this.audio = audio; audio.settings.set?.({ music: this.settings.music, sfx: this.settings.sfx });
    this.menus = new Menus(this, $('menus')); this.hud = new Hud(this, { root: $('match'), top: $('hudtop'), stage: $('stage'), bottom: $('hudbottom'), over: $('hudover'), canvas: $('board') });
  }
  get sim() { return this.match?.sim || null; } get me() { return this.match ? this.match.me : -1; } get online() { return !!this.match?.online; }
  saveSettings(p) { Object.assign(this.settings, p); store.set(this.settings); audio.settings.set?.({ music: this.settings.music, sfx: this.settings.sfx }); if (p && 'quality' in p) this.applyQuality(); }
  applyQuality() { const q = this.settings.quality; const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent); this.board.setQuality(q === 'auto' ? (!apple && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4 ? 1 : 2) : +q); }
  toast(text, kind = '') { const n = el('div.toast' + (kind ? '.' + kind : ''), text); $('toasts').append(n); setTimeout(() => n.classList.add('out'), 2600); setTimeout(() => n.remove(), 3000); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); }
  go(screen, params) { this.screen = screen; if (screen === 'match') this.menus.hide(); else this.menus.show(screen, params || {}); }

  // ---- playing
  cmd(c) { const m = this.match; if (!m || m.me < 0 || m.sim.st.over) return; if (m.online) this.net.cmd(c); else m.q.push([m.me, c]); }
  startLocal({ map = 'backyard', len = 8, side = 'birds', level = 1, mates = 0, foes = 1, seed }) {
    seed = seed ?? (Date.now() ^ (Math.random() * 1e9)) | 0; const players = [{ name: this.settings.name || 'You', side, color: this.settings.color, bot: false }]; const other = side === 'birds' ? 'worms' : 'birds', pool = { birds: BOT_NAMES.birds.slice(), worms: BOT_NAMES.worms.slice() }; let col = 0;
    const bot = (s, l) => { const n = pool[s].splice(Math.abs((seed >> 3) + players.length * 7) % pool[s].length, 1)[0]; do col = (col + 1) % 8; while (col === this.settings.color); players.push({ name: n, side: s, color: col, bot: true, level: l }); };
    for (let i = 0; i < mates; i++) bot(side, Math.max(1, level)); for (let i = 0; i < foes; i++) bot(other, level);
    this.lastLocal = { map, len, side, level, mates, foes }; this.begin(new Match(this, { online: false, map, len, seed, players, me: 0 }));
  }
  startOnline(m) { this.begin(new Match(this, { online: true, map: m.cfg.map, len: m.cfg.len, seed: m.seed, players: m.players.map((p) => ({ name: p.name, side: p.side, color: p.color, bot: !!p.bot, level: p.level })), me: m.me })); }
  begin(match) {
    this.match = match; const v = this.view; Object.assign(v, { me: match.me, side: match.side(), sel: 0, ghost: null, lane: 0, showLanes: match.side() === 'worms', aim: null, steer: null, tips: null, pairs: null, sic: 0 });
    this.board.setMap(match.map); $('match').classList.remove('hide'); this.go('match'); this.hud.start(match); audio.music('calm'); this.lock();
  }
  // a solo game survives a locked phone, a closed tab or a full memory
  keep() { const m = this.match; if (!m || m.online || m.sim.st.over || m.tick < 200) return; try { localStorage.setItem('earlybird.game', JSON.stringify({ build: window.EB_BUILD, at: Date.now(), last: this.lastLocal, o: { map: m.map, len: m.len, seed: m.seed, players: m.players, me: m.me }, tick: m.tick, json: m.sim.json() })); } catch {} }
  kept() { try { const k = JSON.parse(localStorage.getItem('earlybird.game')); return k && k.build === window.EB_BUILD && Date.now() - k.at < 864e5 && MAPS[k.o.map] ? k : null; } catch { return null; } }
  forget() { try { localStorage.removeItem('earlybird.game'); } catch {} }
  resume() { const k = this.kept(); if (!k) return this.go('title'); this.lastLocal = k.last; const m = new Match(this, { online: false, ...k.o }); this.begin(m); m.restore({ turn: k.tick / 2, json: k.json }); this.pause(true); this.hud.paused(); }
  endMatch() { if (!this.match?.online) this.forget(); this.hud.stop(); $('match').classList.add('hide'); this.match = null; this.unlock(); }
  leave() { const on = this.online; this.endMatch(); if (on || this.net) { this.net?.leave(); this.net = null; } audio.music('menu'); this.go('title'); }
  results() { const m = this.match; if (!m) return; const st = m.sim.st, r = { online: m.online, me: m.me, winner: st.over, why: st.why, map: m.map, len: m.len, time: st.tick / TPS, nest: st.nest.hp / st.nest.mx, land: st.land, players: m.players.map((p, i) => ({ name: p.name, side: p.side, color: p.color, bot: p.bot, stats: st.P[i].st })) };
    if (!m.online && m.me >= 0 && st.over === m.side()) { const l = this.lastLocal?.level ?? 1, b = (this.settings.beat || []).slice(); if (!b[l]) { b[l] = 1; r.beat = l; this.saveSettings({ beat: b }); } }
    this.endMatch(); this.go('results', r); }
  rematch(swap) { const l = this.lastLocal; if (l) this.startLocal({ ...l, side: swap ? (l.side === 'birds' ? 'worms' : 'birds') : l.side, seed: undefined }); }
  pause(on) { const m = this.match; if (!m) return; if (m.online) this.net.pause(on); else m.paused = on; }

  // ---- online
  async host() { const n = this.wire(); const code = await n.create({ name: this.settings.name || 'Host', color: this.settings.color }); this.net = n; this.go('lobby', { code }); return code; }
  async join(code) { const n = this.wire(); await n.join(code.toUpperCase(), { name: this.settings.name || 'Guest', color: this.settings.color }); this.net = n; if (!this.match) this.go('lobby', { code }); }
  wire() {
    this.net?.leave(); const n = new Net({ getSnapshot: () => this.match?.snapshot() }); this.net = n;
    n.on('lobby', (l) => { if (this.net === n) { if (l.phase === 'lobby' && this.match?.online && this.match.sim.st.over) this.results(); this.menus.lobby?.(l); } }); n.on('start', (m) => { if (this.net === n) { if (this.match) this.endMatch(); this.startOnline(m); } });
    n.on('snapshot', (s) => this.match?.restore(s)); n.on('status', (s) => { this.menus.status?.(s); this.hud.status?.(s); }); n.on('toast', (t) => this.netToast(t)); n.on('end', () => { if (this.net !== n) return; if (this.match) this.endMatch(); this.net = null; audio.music('menu'); this.go('title'); this.toast('The room was closed.'); }); return n;
  }
  netToast(t) { const s = { join: `${t.name} joined`, leave: `${t.name} left`, away: `${t.name} lost connection. A computer takes over.`, back: `${t.name} is back`, host: `${t.name} is hosting now`, pause: `${t.name} paused the game`, resume: `${t.name} resumed the game` }[t.kind]; if (s) { this.toast(s); audio.ui(t.kind === 'join' || t.kind === 'back' ? 'join' : 'leave'); } }

  // ---- events and frames
  onEvent(e) {
    const m = this.match; if (!m) return; const v = this.view; this.board.event(e, m.sim, v); audio.event(e, { side: v.side, mine: e.by === m.me || e.own === m.me, x: e.x ?? 320 }); this.hud.event(e);
    if (e.e === 'overtime') audio.music('final'); if (e.e === 'end') { m.ended = performance.now(); const won = m.me < 0 || m.side() === e.winner; audio.music(won ? 'win' : 'lose'); }
  }
  frame(now) {
    requestAnimationFrame((t) => this.frame(t)); const dt = Math.min(0.25, (now - this.last) / 1000 || 0.016); this.last = now; this.net?.pump(now); const m = this.match; if (!m) return;
    m.advance(now, dt); if (this.match !== m) return; this.hud.frame(dt); this.board.frame(m.sim, m.paused ? 1 : Math.max(0, Math.min(1, m.alpha)), m.paused ? 0 : Math.min(0.05, dt), this.view);
    const p = m.sim.prog, st = m.sim.st; if (!st.over && !st.ot && m.tick % 40 === 0) { audio.music(p > 0.86 ? 'final' : st.Wm.length > 24 || p > 0.4 ? 'battle' : 'calm'); audio.intensity?.(Math.min(1, st.Wm.length / 60)); }
    if (m.ended && now - m.ended > 3600) { m.ended = 0; if (!m.online || !this.net || this.net.isHost || true) this.results(); return; }
    if (this.settings.quality === 'auto' && !document.hidden) { this.slow = this.slow * 0.97 + (dt > 0.034 ? 0.03 : 0); if (this.slow > 0.5 && this.board.quality > 0) { this.board.setQuality(this.board.quality - 1); this.slow = 0; this.hud.layout?.(); } }
  }
  async lock() { try { this.wl = await navigator.wakeLock?.request('screen'); } catch {} } unlock() { try { this.wl?.release(); } catch {} this.wl = null; }
  boot() {
    this.applyQuality(); const un = () => audio.unlock(); for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, un, { passive: true });
    for (const e of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(e, (x) => x.preventDefault(), { passive: false }); document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || !e.target.closest?.('.scroll, input')) e.preventDefault(); }, { passive: false });
    // a phone held sideways leaves no room for the yard (never while typing: some keyboards make the page look sideways)
    const turn = () => { const o = screen.orientation?.type, land = o ? o.startsWith('landscape') : innerWidth > innerHeight; document.getElementById('turn').classList.toggle('hide', !(land && innerWidth > innerHeight && Math.min(screen.width, screen.height) < 500 && !/INPUT/.test(document.activeElement?.tagName))); };
    turn(); addEventListener('resize', turn); addEventListener('orientationchange', () => { turn(); setTimeout(turn, 400); });
    // the back swipe (Samsung) and the edge swipe (iPhone) must never throw anybody out of a match
    addEventListener('pointerup', () => { if (!history.state?.eb) try { history.pushState({ eb: 1 }, ''); } catch {} }); addEventListener('popstate', () => { try { history.pushState({ eb: 1 }, ''); } catch {} if (this.match) this.hud.back(); else this.menus.back(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.match) this.lock(); if (!document.hidden && !this.match && !this.net) window.EB_CHECK?.(); if (document.hidden && this.match && !this.match.online) { this.pause(true); this.hud.paused(); this.keep(); } });
    addEventListener('pagehide', () => this.keep()); addEventListener('beforeunload', (e) => { if (this.match && !this.match.sim.st.over) { this.keep(); e.preventDefault(); e.returnValue = ''; } });
    const code = /^#([A-HJ-NP-Z2-9]{5})$/i.exec(location.hash)?.[1]; (document.fonts?.load ? Promise.race([document.fonts.load('20px "Lilita One"'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve()).finally(() => { if (code && ONLINE) this.go('join', { code: code.toUpperCase() }); else this.go('title'); document.getElementById('boot')?.remove(); audio.music('menu'); requestAnimationFrame((t) => this.frame(t)); });
  }
}
export const app = (window.EB = new App()); app.boot();
