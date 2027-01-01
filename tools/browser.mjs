// Shared test browser. Serves the project folder and opens it in headless Chrome as a phone.
//   import { phone, serve } from '../tools/browser.mjs';
//   const p = await phone({ w: 393, h: 660, dpr: 2 });  await p.goto('/');  await p.shot('/tmp/a.png');  await p.close();
// Always run scripts through  tools/pw.sh yourscript.mjs  (one browser at a time on this small machine).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright-core');
const ROOT = new URL('..', import.meta.url).pathname, MIME = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
export function serve(port = 0) { return new Promise((r) => { const s = http.createServer((q, a) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { a.writeHead(404); return a.end('404'); } a.writeHead(200, { 'content-type': MIME[path.extname(f).slice(1)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(d); }); }); s.listen(port, '127.0.0.1', () => r({ url: `http://127.0.0.1:${s.address().port}`, close: () => s.close() })); }); }
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1', SAM = 'Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36';
let shared = null;
export async function phone({ w = 393, h = 660, dpr = 2, ua = 'ios', init, url } = {}) {
  const srv = url ? { url, close() {} } : await serve(); shared ||= await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader'] });
  const ctx = await shared.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true, userAgent: ua === 'samsung' ? SAM : IOS }); if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message).slice(0, 500))); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300)); });
  return { page, errors, base: srv.url, goto: (p = '/') => page.goto(srv.url + p, { waitUntil: 'load' }), shot: (f) => page.screenshot({ path: f }), tap: (s) => page.locator(s).first().tap(), eval: (f, a) => page.evaluate(f, a), wait: (ms) => page.waitForTimeout(ms), close: async () => { await ctx.close(); srv.close(); } };
}
export async function done() { await shared?.close(); shared = null; }
