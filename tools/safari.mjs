// Safari's engine (WebKitGTK) for tests: catches what only breaks on iPhones.
//   import { safari } from '../tools/safari.mjs';
//   const s = await safari({ w: 393, h: 740 }); await s.goto(url); await s.eval('return document.title'); await s.shot('/tmp/a.png'); await s.close();
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import net from 'node:net';
const free = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
export async function safari({ w = 393, h = 740 } = {}) {
  const port = await free(), env = { ...process.env, WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', LIBGL_ALWAYS_SOFTWARE: '1', NO_AT_BRIDGE: '1', GDK_BACKEND: 'x11', no_proxy: '127.0.0.1,localhost', NO_PROXY: '127.0.0.1,localhost' };
  const pr = spawn('xvfb-run', ['-a', '-s', '-screen 0 1400x1400x24', 'WebKitWebDriver', '--port=' + port], { env, stdio: 'ignore', detached: true }), B = 'http://127.0.0.1:' + port;
  const call = async (m, p, b) => { const r = await fetch(B + p, { method: m, body: b ? JSON.stringify(b) : undefined, headers: { 'content-type': 'application/json' } }), j = await r.json(); if (j.value?.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value; };
  for (let i = 0; ; i++) { try { await call('GET', '/status'); break; } catch (e) { if (i > 60) { try { process.kill(-pr.pid); } catch {} throw new Error('WebKitWebDriver did not start'); } await new Promise((r) => setTimeout(r, 250)); } }
  const ses = await call('POST', '/session', { capabilities: { alwaysMatch: { acceptInsecureCerts: true, 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } }), S = '/session/' + ses.sessionId;
  const ev = (script, ...args) => call('POST', S + '/execute/sync', { script, args });
  const fit = async () => { let d = [0, 0]; for (let i = 0; i < 3; i++) { await call('POST', S + '/window/rect', { width: w + d[0], height: h + d[1] }); await new Promise((r) => setTimeout(r, 250)); const [iw, ih] = await ev('return [innerWidth, innerHeight]'); if (iw === w && ih === h) break; d = [d[0] + w - iw, d[1] + h - ih]; } };
  return { ver: ses.capabilities.browserVersion, goto: async (u) => { await call('POST', S + '/url', { url: u }); await fit(); }, eval: ev, shot: async (f) => fs.writeFileSync(f, Buffer.from(await call('GET', S + '/screenshot'), 'base64')), wait: (ms) => new Promise((r) => setTimeout(r, ms)), click: async (x, y) => call('POST', S + '/actions', { actions: [{ type: 'pointer', id: 'f', parameters: { pointerType: 'mouse' }, actions: [{ type: 'pointerMove', duration: 0, x: Math.round(x), y: Math.round(y) }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 60 }, { type: 'pointerUp', button: 0 }] }] }), close: async () => { try { await call('DELETE', S); } catch {} try { process.kill(-pr.pid); } catch {} } };
}
