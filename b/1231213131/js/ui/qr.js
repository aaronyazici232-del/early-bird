// A small QR code maker (byte mode, level L, versions 4 and 5), enough for the room link.  qr(text, px) -> <canvas>
export function matrix(text) {
  const data = [...new TextEncoder().encode(text)], ver = data.length <= 78 ? 4 : 5; if (data.length > 106) throw new Error('too long for this little QR code');
  const size = 17 + ver * 4, cap = ver === 4 ? 80 : 108, ecN = ver === 4 ? 20 : 26, m = Array.from({ length: size }, () => new Array(size).fill(false)), fn = m.map((r) => r.slice());
  // ---- data and error correction
  const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); }; put(4, 4); put(data.length, 8); for (const b of data) put(b, 8); put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0)); for (let p = 0xec; cw.length < cap; p ^= 0xec ^ 0x11) cw.push(p);
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  const div = new Array(ecN).fill(0); div[ecN - 1] = 1; let root = 1; for (let i = 0; i < ecN; i++) { for (let j = 0; j < ecN; j++) { div[j] = mul(div[j], root); if (j + 1 < ecN) div[j] ^= div[j + 1]; } root = mul(root, 2); }
  const rem = new Array(ecN).fill(0); for (const b of cw) { const f = b ^ rem.shift(); rem.push(0); div.forEach((c, i) => (rem[i] ^= mul(c, f))); } const all = cw.concat(rem);
  // ---- fixed patterns
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < size && y < size) { m[y][x] = !!v; fn[y][x] = true; } };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); } const a = size - 7; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(a + x, a + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0, (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
  const format = (k) => { const d = (1 << 3) | k; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412, g = (i) => (b >>> i) & 1; for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i)); for (let i = 0; i < 8; i++) set(size - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, g(i)); set(8, size - 8, 1); };
  format(0); let i = 0; for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - v : v; if (!fn[y][x] && i < all.length * 8) { m[y][x] = ((all[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; } } }
  // ---- the mask with the fewest ugly runs
  let best = 0, low = Infinity; const flip = (k) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASK[k](x, y)) m[y][x] = !m[y][x]; };
  for (let k = 0; k < 8; k++) { flip(k); format(k); let s = 0, dark = 0; for (let y = 0; y < size; y++) { let r = 1, c = 1; for (let x = 0; x < size; x++) { dark += m[y][x] ? 1 : 0; if (x) { r = m[y][x] === m[y][x - 1] ? r + 1 : 1; if (r === 5) s += 3; else if (r > 5) s++; c = m[x][y] === m[x - 1][y] ? c + 1 : 1; if (c === 5) s += 3; else if (c > 5) s++; if (y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3; } } } s += Math.abs(dark / (size * size) - 0.5) * 200; if (s < low) { low = s; best = k; } flip(k); }
  flip(best); format(best); return m;
}
export function qr(text, px = 200) {
  const m = matrix(text), n = m.length + 8, k = Math.max(3, Math.floor((px * Math.min(3, window.devicePixelRatio || 1)) / n)), c = document.createElement('canvas'); c.width = c.height = n * k; c.style.width = c.style.height = px + 'px';
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#1b0f14'; m.forEach((r, y) => r.forEach((v, x) => { if (v) g.fillRect((x + 4) * k, (y + 4) * k, k, k); })); return c;
}
