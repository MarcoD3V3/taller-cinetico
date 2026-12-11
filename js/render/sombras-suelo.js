// Sombras de terrazas, rocas y árboles DIBUJADAS EN EL SUELO (debajo de la flora, los bloques y los personajes).
// Antes las pintaba la capa WebGL (render/gfx.js), que va encima de todo y oscurecía también las plantas.
// Misma regla que aquel shader: celdas de 2×2 unidades, tramado Bayer, en píxeles.
const SSU = { c: null, t: null, key: '', age: 0, ax: 0, ay: 0, w: 0, h: 0 };
const SSU_POST = []; // dibujos que van justo encima de estas sombras y debajo de la flora (luz entre las hojas, etc.)
const SSU_B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function ssuFuerza() {
  if (typeof GFX === 'undefined' || !GFX.level || typeof solSombra !== 'function') return null;
  const s = solSombra(); if (!s || s.str < 0.02) return null;
  return s;
}
function ssuConstruir(ax, ay, w, h, sd) {
  const T2 = T, CW = w * 16, CHh = h * 16;
  const lv = new Int16Array(w * h), vis = new Uint8Array(w * h), tr = new Float32Array(w * h);
  const fh = typeof fogHidden === 'function';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const tx = ax + x, ty = ay + y, i = y * w + x;
    if (!peekChunk(tx >> CSH, ty >> CSH)) continue;
    let l = 0; try { l = lvAt(tx, ty); } catch (e) { }
    lv[i] = Math.max(0, Math.min(15, l + 4));
    vis[i] = fh && fogHidden(tx, ty) ? 0 : 1;
    const g = GI[gnd(tx, ty)] || {};
    if (g.tree) tr[i] = (150 + Math.min(105, ((g.tree.h || g.tree.size || 1) * 30) | 0)) / 255;
  }
  const L = (wx, wy) => { const x = Math.floor(wx / T2) - ax, y = Math.floor(wy / T2) - ay; return x < 0 || y < 0 || x >= w || y >= h ? 0 : lv[y * w + x]; };
  const len = sd.len, A = new Uint8ClampedArray(CW * CHh), B = new Uint8ClampedArray(CW * CHh);
  // 1) terrazas / roca: sólo en baldosas con suelo más alto cerca
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!vis[i]) continue; const h0 = lv[i]; let mx = 0;
    for (let yy = Math.max(0, y - 3); yy <= Math.min(h - 1, y + 3); yy++) for (let xx = Math.max(0, x - 3); xx <= Math.min(w - 1, x + 3); xx++) mx = Math.max(mx, lv[yy * w + xx]);
    if (mx - h0 < 1) continue;
    for (let cy = 0; cy < 16; cy++) for (let cx = 0; cx < 16; cx++) {
      const px = (ax + x) * T2 + cx * 2 + 1, py = (ay + y) * T2 + cy * 2 + 1; let s = 0;
      for (let k = 1; k <= 8; k++) { const d = k * 8; if (L(px - sd.dx * d, py - sd.dy * d) - h0 >= Math.max(1, Math.ceil(d / (32 * len)))) { s = 1 - (k - 1) * 0.04; break; } }
      if (s > 0) A[(y * 16 + cy) * CW + x * 16 + cx] = s * 255;
    }
  }
  // 2) árboles: óvalo tramado al pie, hacia donde no da el sol
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = tr[y * w + x]; if (q < 0.02) continue;
    const sz = 0.8 + q * 0.7, tx = ax + x, ty = ay + y;
    const ccx = tx * T2 + 16 + sd.dx * 12 * len * sz, ccy = ty * T2 + 26 + sd.dy * 12 * len * sz, rx = 24 * sz, ry = 11 * sz;
    const c0 = Math.floor((ccx - rx - ax * T2) / 2), c1 = Math.ceil((ccx + rx - ax * T2) / 2), r0 = Math.floor((ccy - ry - ay * T2) / 2), r1 = Math.ceil((ccy + ry - ay * T2) / 2);
    for (let r = Math.max(0, r0); r <= Math.min(CHh - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(CW - 1, c1); c++) {
      const wx = ax * T2 + c * 2 + 1, wy = ay * T2 + r * 2 + 1;
      const ti = Math.floor(wy / T2 - ay) * w + Math.floor(wx / T2 - ax); if (!vis[ti]) continue;
      const dx = (wx - ccx) / rx, dy = (wy - ccy) / ry, rr = dx * dx + dy * dy; if (rr >= 1) continue;
      const gcx = ((Math.floor(wx / 2) % 4) + 4) % 4, gcy = ((Math.floor(wy / 2) % 4) + 4) % 4, dith = (SSU_B4[gcx + gcy * 4] + 0.5) / 16;
      const ts = rr < 0.55 ? 1 : (dith < (1 - rr) / 0.45 ? 1 : 0); if (!ts) continue;
      const o = r * CW + c, v = (1 - A[o] / 255) * 255; if (v > B[o]) B[o] = v;
    }
  }
  const tib = sd.tib || 0, sr = Math.round(5 + 38 * tib), sg = Math.round(8 + 6 * tib), sb = Math.round(23 + 22 * tib);
  const mk = (src, col) => {
    const cv = (SSU[col] && SSU[col].width === CW && SSU[col].height === CHh) ? SSU[col] : mkCanvas(CW, CHh), x = cv.getContext('2d'), im = x.createImageData(CW, CHh), d = im.data;
    for (let i = 0, j = 0; i < src.length; i++, j += 4) { const a = src[i]; if (!a) continue; d[j] = sr; d[j + 1] = sg; d[j + 2] = sb; d[j + 3] = a; }
    x.putImageData(im, 0, 0); SSU[col] = cv;
  };
  mk(A, 'c'); mk(B, 't');
  SSU.ax = ax; SSU.ay = ay; SSU.w = w; SSU.h = h;
}
function ssuDibujar(ctx, k, ox, oy, x0, y0, x1, y1) {
  const sd = ssuFuerza(); if (!sd) return;
  const str = 0.36 * sd.str, tree = str * 0.85;
  const M = 6, q = v => Math.round(v * 40) / 40;
  const inside = SSU.c && x0 >= SSU.ax + 1 && y0 >= SSU.ay + 1 && x1 < SSU.ax + SSU.w - 1 && y1 < SSU.ay + SSU.h - 1;
  const tib = Math.round(Math.max(0, Math.min(1, (0.45 - (sd.elev || 0)) / 0.35)) * 4) / 4; // sol bajo: sombra larga y morada-anaranjada
  const key = q(sd.dx) + ',' + q(sd.dy) + ',' + q(sd.len) + ',' + tib + ',' + (typeof topoVer !== 'undefined' ? topoVer : 0);
  if (!inside || key !== SSU.key || ++SSU.age > 600) {
    SSU.key = key; SSU.age = 0;
    ssuConstruir(Math.floor(x0) - M, Math.floor(y0) - M, Math.ceil(x1 - x0) + 1 + M * 2, Math.ceil(y1 - y0) + 1 + M * 2, { dx: q(sd.dx), dy: q(sd.dy), len: q(sd.len), tib });
  }
  ctx.save(); ctx.setTransform(k, 0, 0, k, ox, oy); ctx.imageSmoothingEnabled = false;
  const X = SSU.ax * T, Y = SSU.ay * T, W = SSU.w * T, H = SSU.h * T;
  ctx.globalAlpha = Math.min(0.78, str); ctx.drawImage(SSU.c, X, Y, W, H);
  ctx.globalAlpha = Math.min(0.78, tree); ctx.drawImage(SSU.t, X, Y, W, H);
  ctx.restore();
}
if (typeof drawGroundDecor === 'function') {
  const f0 = drawGroundDecor;
  drawGroundDecor = (ctx, k, ox, oy, x0, y0, x1, y1) => {
    try { ssuDibujar(ctx, k, ox, oy, x0, y0, x1, y1); for (const f of SSU_POST) f(ctx, k, ox, oy, x0, y0, x1, y1); ctx.setTransform(k, 0, 0, k, ox, oy); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } catch (e) { if (!SSU.err) { SSU.err = e; console.warn('sombras-suelo', e); } }
    return f0(ctx, k, ox, oy, x0, y0, x1, y1);
  };
}
