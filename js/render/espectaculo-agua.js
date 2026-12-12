'use strict';
// =====================================================================================
//  Agua viva (todo en píxeles):
//   · El cielo se refleja en lagos, mar y charcos: nubes que pasan de día; luna y estrellas de noche.
//   · Bioluminiscencia: de noche la orilla brilla en azul donde pisas, y las setas laten con luz propia.
//   · Gigantes bajo el agua: en el mar profundo pasa una sombra enorme que deja olas y a veces suelta un chorro.
//   · Ríos con corriente: hojas y ramitas bajan por el agua, y al nadar te empuja un poco.
//   · Hielo que cruje: al pisar un lago helado se abren grietas; si corres, más.
//   · Inundación: con lluvia larga el agua se sale por las orillas; al secarse deja barro.
// =====================================================================================
const AG = { last: 0, tiles: [], tT: 0, orilla: [], bio: [], bioPaso: 0, gig: null, gigCd: 90, gigChk: 20, palos: [], grietas: [], grPaso: 0, lx: 0, ly: 0, barro: 0 };
const agOn = () => typeof OPT === 'undefined' || !OPT.reduceMotion;
const agG = (x, y) => GI[gnd(x, y)] || {};
const agAgua = g => g.liquid === 'water';
function agDt() { const now = performance.now() / 1000, dt = Math.min(0.05, AG.last ? now - AG.last : 0.016); AG.last = now; return dt; }
// Casillas de agua visibles (cada medio segundo): x, y, honda, dirección de la corriente
function agCasillas(x0, y0, x1, y1, dt) {
  if ((AG.tT -= dt) > 0 && AG.tiles._k === x0 + ',' + y0) return; AG.tT = 0.5; AG.tiles = []; AG.tiles._k = x0 + ',' + y0; AG.orilla = [];
  const run = (x, y, dx, dy) => { let n = 0; for (let i = 1; i <= 8; i++) { if (!agAgua(agG(x + dx * i, y + dy * i))) break; n++; } return n; };
  for (let ty = y0 - 1; ty <= y1 + 1; ty++) for (let tx = x0 - 1; tx <= x1 + 1; tx++) {
    const g = agG(tx, ty);
    if (agAgua(g)) { const deep = /DEEP/.test(g.key || ''); let fx = 0, fy = 0;
      if (!deep) { const h = run(tx, ty, 1, 0) + run(tx, ty, -1, 0) + 1, v = run(tx, ty, 0, 1) + run(tx, ty, 0, -1) + 1;
        if (h >= 7 && v <= 4) fx = hash2(0, ty >> 4, 61) < 0.5 ? 1 : -1; else if (v >= 7 && h <= 4) fy = hash2(tx >> 4, 0, 62) < 0.5 ? 1 : -1; }
      AG.tiles.push({ x: tx, y: ty, deep, fx, fy, ice: false }); }
    else if (!g.solid && !g.liquid) { let d = 9; for (let yy = -2; yy <= 2; yy++) for (let xx = -2; xx <= 2; xx++) if (agAgua(agG(tx + xx, ty + yy))) d = Math.min(d, Math.max(Math.abs(xx), Math.abs(yy)));
      if (d <= 2) AG.orilla.push({ x: tx, y: ty, d, arena: /SAND|BEACH/.test(g.key || '') }); }
  }
}
// ---------- Reflejo del cielo ----------
function agReflejo(ctx, k) {
  if (!AG.tiles.length || (typeof muCueva === 'function' && muCueva())) return;
  const t = performance.now() / 1000, day = daylight(), cov = { clear: 0.35, cloudy: 0.8, rain: 0.9, storm: 1, snow: 0.8, fog: 0.6 }[WX.type] ?? 0.4;
  ctx.save(); ctx.beginPath(); for (const w of AG.tiles) ctx.rect(w.x * T, w.y * T, T, T); for (const o of AG.orilla) if (o.d === 1 && WX.wet > 70) ctx.rect(o.x * T, o.y * T, T, T); ctx.clip();
  const vx = view.x, vy = view.y, W = cw / view.z, H = ch / view.z;
  if (day > 0.2) { // nubes: se mueven con el viento; el reflejo va al revés (de abajo arriba)
    // Se mueven despacio y el desplazamiento se va sumando: antes era «tiempo total × viento» y cada cambio del viento
    // las hacía cruzar el agua de golpe (más rápido cuanto más rato llevabas jugando)
    const wd = (typeof WIND !== 'undefined' ? WIND.dir * (WIND.str || 0.3) : 0.3) * 2.5 + 1.5, G2 = 150, dtN = Math.min(0.1, Math.max(0, t - (AG.nubT || t))); AG.nubT = t; AG.nubX = ((AG.nubX || 0) + wd * dtN) % (G2 * 1000);
    const ox = AG.nubX;
    ctx.fillStyle = WX.type === 'storm' || WX.type === 'rain' ? '#b8c2d0' : '#ffffff';
    for (let gy = Math.floor((vy - H) / G2) - 1; gy <= Math.floor((vy + H) / G2) + 1; gy++) for (let gx = Math.floor((vx - W - ox) / G2) - 1; gx <= Math.floor((vx + W - ox) / G2) + 1; gx++) {
      const h = hash2(gx, gy, 808); if (h > cov) continue; const cx = gx * G2 + ox + hash2(gx, gy, 809) * 90, cy = gy * G2 + hash2(gx, gy, 810) * 90, s = 0.6 + hash2(gx, gy, 811) * 0.8;
      ctx.globalAlpha = 0.07 * day; const R = (x, y, w, h2) => ctx.fillRect(Math.round((cx + x * s) / 2) * 2, Math.round((cy + y * s) / 2) * 2, Math.round(w * s / 2) * 2, Math.round(h2 * s / 2) * 2);
      R(-30, -6, 60, 12); R(-18, -14, 36, 10); R(-40, 0, 24, 8); R(14, -2, 28, 8); }
  }
  const n = 1 - day; if (n > 0.45) { // luna y estrellas (quietas respecto a la cámara, como un reflejo de verdad)
    const a = (n - 0.45) * 1.8; ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) { const sx = vx - W / 2 + hash2(i, 3, 901) * W, sy = vy - H / 2 + hash2(i, 4, 902) * H, tw = 0.5 + 0.5 * Math.sin(t * (1 + hash2(i, 5, 903) * 3) + i); ctx.globalAlpha = a * 0.5 * tw; ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1); }
    const mx = Math.round(vx + W * 0.18), my = Math.round(vy + H * 0.12) + Math.round(Math.sin(t * 1.4) * 1.5); ctx.globalAlpha = a * 0.22; ctx.fillStyle = '#e8eeff';
    const LK = AG.lunaK || 1, RR = Math.round(7 * LK); for (let r = 0; r < RR * 2; r++) { const w2 = Math.round(Math.sqrt(Math.max(0, RR * RR - (r - RR) * (r - RR))) * 2), ond = Math.round(Math.sin(t * 3 + r) * 1.5); ctx.fillRect(mx - w2 / 2 + ond, my + r - RR, w2, 1); }
    ctx.globalAlpha = a * 0.08; ctx.fillRect(mx - 3, my + 9, 6, 30); }
  ctx.restore(); ctx.globalAlpha = 1;
}
// ---------- Inundación y barro ----------
function agInunda(ctx, dt) {
  const llueve = (WX.type === 'rain' || WX.type === 'storm') && !(typeof muCueva === 'function' && muCueva()), wet = WX.wet || 0;
  const f1 = llueve ? Math.max(0, (wet - 60) / 40) : 0, f2 = llueve ? Math.max(0, (wet - 82) / 18) : 0;
  AG.barro = llueve ? Math.max(AG.barro, f1) : Math.max(0, AG.barro - dt / 240);
  if (!f1 && !AG.barro) return; const t = performance.now() / 1000;
  for (const o of AG.orilla) { const f = o.d === 1 ? f1 : f2;
    if (f > 0) { ctx.globalAlpha = 0.45 * f; ctx.fillStyle = '#4f7fa8'; ctx.fillRect(o.x * T, o.y * T, T, T);
      ctx.globalAlpha = 0.25 * f; ctx.fillStyle = '#cfe6ff'; const s = Math.floor((t * 4 + o.x * 3 + o.y) % 4); ctx.fillRect(o.x * T + 4 + s * 5, o.y * T + 10 + (s & 1) * 9, 6, 1); }
    else if (AG.barro > 0 && o.d === 1) { ctx.globalAlpha = 0.3 * AG.barro; ctx.fillStyle = '#5a4128'; ctx.fillRect(o.x * T, o.y * T, T, T);
      ctx.globalAlpha = 0.25 * AG.barro; ctx.fillStyle = '#3c2a18'; for (let i = 0; i < 3; i++) ctx.fillRect(o.x * T + hash2(o.x, o.y, 70 + i) * 26, o.y * T + hash2(o.x, o.y, 80 + i) * 28, 4, 2); } }
  ctx.globalAlpha = 1;
}
// ---------- Bioluminiscencia ----------
function agBioTick(dt) {
  for (let i = AG.bio.length - 1; i >= 0; i--) if ((AG.bio[i].t += dt) > AG.bio[i].d) AG.bio.splice(i, 1);
  if (daylight() > 0.3) return; const p = S.player, tx = Math.floor(p.x / T), ty = Math.floor((p.y + 10) / T), g = agG(tx, ty);
  const orilla = agAgua(g) && !/DEEP/.test(g.key || '') || (/SAND|BEACH/.test(g.key || '') && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => agAgua(agG(tx + a, ty + b))));
  AG.bioPaso += Math.hypot(p.x - AG.lx, p.y - AG.ly);
  if (orilla && AG.bioPaso > 6) { AG.bioPaso = 0; for (let i = 0; i < 5; i++) AG.bio.push({ x: p.x + (Math.random() - 0.5) * 14, y: p.y + 10 + (Math.random() - 0.5) * 8, t: 0, d: 1.2 + Math.random() * 1.5, s: Math.random() < 0.3 ? 2 : 1 }); }
  if (AG.bio.length > 220) AG.bio.splice(0, AG.bio.length - 220);
}
function agBioDibuja(ctx, x0, y0, x1, y1) {
  const t = performance.now() / 1000; ctx.globalCompositeOperation = 'lighter';
  for (const b of AG.bio) { const f = Math.sin(Math.min(1, b.t / b.d) * Math.PI); ctx.globalAlpha = 0.8 * f; ctx.fillStyle = '#5ff2ff'; ctx.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); ctx.globalAlpha = 0.18 * f; ctx.fillStyle = '#2aa8ff'; ctx.fillRect(Math.round(b.x) - 2, Math.round(b.y) - 1, b.s + 4, b.s + 2); }
  const n = 1 - daylight(), cueva = typeof muCueva === 'function' && muCueva();
  if ((n > 0.5 || cueva) && typeof gdVisibles === 'function') { const V = gdVisibles(x0, y0, x1, y1); // setas que laten
    for (const o of V.bajo.concat(V.alto || [])) { const ob = Array.isArray(o) ? o[1] : o; if (!ob || !/^seta/.test(ob.cat || '')) continue;
      const cx = ob.px + ob.w / 2, cy = ob.py - ob.h * 0.6, pul = 0.5 + 0.5 * Math.sin(t * 1.6 + (ob.seed || cx) * 0.37), a = (cueva ? 0.5 : 0.35) * pul * (cueva ? 1 : (n - 0.5) * 2);
      ctx.globalAlpha = a * 0.35; ctx.fillStyle = ob.cat === 'setacueva' ? '#6fffd2' : '#b48cff'; ctx.fillRect(Math.round(cx) - 6, Math.round(cy) - 4, 12, 8); ctx.globalAlpha = a; ctx.fillRect(Math.round(cx) - 2, Math.round(cy) - 2, 4, 3); } }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// ---------- Gigante bajo el agua (y su chorro) ----------
function agGigTick(dt) {
  const g = AG.gig; AG.gigCd -= dt;
  if (!g) { if ((AG.gigChk -= dt) > 0 || AG.gigCd > 0) return; AG.gigChk = 20; const hondas = AG.tiles.filter(w => w.deep); if (hondas.length < 25 || Math.random() > 0.25) return; agGigante(hondas); return; }
  g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt;
  if ((g.rip -= dt) <= 0 && typeof ripple === 'function') { g.rip = 0.35; ripple(g.x + (Math.random() - 0.5) * 30, g.y + (Math.random() - 0.5) * 10, 14 + Math.random() * 10, 1.2); }
  if (!g.chorro && g.t > g.d * 0.45) { g.chorro = 1; if (typeof splash === 'function') for (let i = 0; i < 4; i++) setTimeout(() => { if (AG.gig) splash(AG.gig.x + AG.gig.vx * 0.3, AG.gig.y - 8, 14); }, i * 120);
    const p = S.player, d = Math.hypot(g.x - p.x, g.y - p.y); if (typeof noise === 'function' && d < 20 * T) { noise(1.1, 0.06 * (1 - d / (20 * T)), 400); } if (typeof tone === 'function' && d < 22 * T) tone(70, 1.8, 'sine', 0.05 * (1 - d / (22 * T)), 0.6); }
  if (g.t > g.d) AG.gig = null;
}
function agGigante(hondas) { const w = hondas[(Math.random() * hondas.length) | 0], a = Math.random() * 6.28, sp = 32;
  AG.gig = { x: w.x * T + 16 - Math.cos(a) * 160, y: w.y * T + 16 - Math.sin(a) * 160, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, d: 320 / sp, rip: 0, chorro: 0, big: Math.random() < 0.25 }; AG.gigCd = 240 + Math.random() * 240; }
function agGigDibuja(ctx) { const g = AG.gig; if (!g) return; const f = Math.min(1, g.t / 1.5, (g.d - g.t) / 1.5), ang = Math.atan2(g.vy, g.vx), L = g.big ? 150 : 110, t = performance.now() / 1000;
  ctx.save(); ctx.translate(Math.round(g.x), Math.round(g.y)); ctx.rotate(ang); ctx.fillStyle = '#071a2c';
  for (let i = 0; i < L; i += 3) { const u = i / L, w = Math.sin(Math.min(1, u * 1.25) * Math.PI) * (g.big ? 26 : 18) * (u > 0.8 ? 0.6 : 1) + 2, ond = Math.sin(t * 2 - u * 5) * u * 4;
    ctx.globalAlpha = 0.32 * f; ctx.fillRect(Math.round(L / 2 - i), Math.round(-w / 2 + ond), 3, Math.round(w)); }
  ctx.globalAlpha = 0.32 * f; const cola = Math.sin(t * 2) * 8; ctx.fillRect(-L / 2 - 14, -14 + cola, 10, 28); // cola
  ctx.fillRect(10, -24, 18, 6); ctx.fillRect(10, 18, 18, 6); // aletas
  ctx.restore(); ctx.globalAlpha = 1; }
// ---------- Corriente de los ríos ----------
function agRioTick(dt) {
  const corr = AG.tiles.filter(w => w.fx || w.fy);
  if (corr.length && AG.palos.length < 26 && Math.random() < dt * 4) { const w = corr[(Math.random() * corr.length) | 0]; AG.palos.push({ x: w.x * T + Math.random() * 32, y: w.y * T + Math.random() * 32, t: 0, a: Math.random() * 6, c: Math.random() < 0.5 ? '#5f8a3a' : Math.random() < 0.5 ? '#c09040' : '#6a4a2a', l: Math.random() < 0.4 ? 3 : 2 }); }
  const at = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); for (const w of corr) if (w.x === tx && w.y === ty) return w; return null; };
  for (let i = AG.palos.length - 1; i >= 0; i--) { const b = AG.palos[i], w = at(b.x, b.y); b.t += dt; if (!w || b.t > 30) { AG.palos.splice(i, 1); continue; }
    b.x += (w.fx * 22 + Math.sin(b.t * 1.3 + b.a) * 3) * dt; b.y += (w.fy * 22 + Math.cos(b.t * 1.1 + b.a) * 2) * dt; b.a += dt * 0.6; }
  const p = S.player; if (P.swim && typeof movePlayer === 'function') { const w = at(p.x, p.y + 8); if (w) movePlayer(w.fx * 16 * dt, w.fy * 16 * dt); }
}
function agRioDibuja(ctx) { const t = performance.now() / 1000;
  for (const b of AG.palos) { ctx.globalAlpha = Math.min(1, b.t, (30 - b.t)); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(Math.round(b.x), Math.round(b.y) + 1, b.l + 1, 1); ctx.fillStyle = b.c; ctx.fillRect(Math.round(b.x), Math.round(b.y), b.l + (Math.sin(b.a) > 0 ? 1 : 0), 1 + (b.l > 2 ? 1 : 0)); }
  ctx.globalAlpha = 0.18; ctx.fillStyle = '#e0f0ff'; // líneas de corriente
  for (const w of AG.tiles) { if (!w.fx && !w.fy) continue; const s = (t * 22 + hash2(w.x, w.y, 33) * 32) % 32;
    if (w.fx) ctx.fillRect(w.x * T + (w.fx > 0 ? s : 32 - s), w.y * T + 8 + hash2(w.x, w.y, 34) * 16, 5, 1); else ctx.fillRect(w.x * T + 8 + hash2(w.x, w.y, 34) * 16, w.y * T + (w.fy > 0 ? s : 32 - s), 1, 5); }
  ctx.globalAlpha = 1; }
// ---------- Hielo que cruje ----------
function agHieloTick(dt) {
  for (let i = AG.grietas.length - 1; i >= 0; i--) if ((AG.grietas[i].t += dt) > 30) AG.grietas.splice(i, 1);
  const p = S.player, g = agG(Math.floor(p.x / T), Math.floor((p.y + 10) / T)); if (g.key !== 'ICE') return;
  AG.grPaso += Math.hypot(p.x - AG.lx, p.y - AG.ly); const corre = typeof pmove !== 'undefined' && pmove.sprint;
  if (AG.grPaso < (corre ? 10 : 18)) return; AG.grPaso = 0;
  const segs = [], ramas = corre ? 3 : 2, x = p.x + (Math.random() - 0.5) * 6, y = p.y + 11;
  for (let r = 0; r < ramas; r++) { let cx = x, cy = y, a = Math.random() * 6.28; for (let s = 0; s < (corre ? 5 : 3); s++) { const l = 4 + Math.random() * (corre ? 9 : 6); a += (Math.random() - 0.5) * 1.4; const nx = cx + Math.cos(a) * l, ny = cy + Math.sin(a) * l * 0.6; segs.push([cx, cy, nx, ny]); cx = nx; cy = ny; } }
  AG.grietas.push({ segs, t: 0 }); if (AG.grietas.length > 60) AG.grietas.shift();
  if (typeof tone === 'function') { tone(1500 + Math.random() * 900, 0.04, 'square', 0.012, 0.5); tone(300 + Math.random() * 100, 0.12, 'triangle', 0.02, 0.6); }
}
function agHieloDibuja(ctx) {
  for (const gr of AG.grietas) { const a = Math.min(1, (30 - gr.t) / 6), crece = Math.min(1, gr.t * 4);
    for (const [ax, ay, bx, by] of gr.segs) { const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) * crece));
      for (let i = 0; i <= n; i++) { const u = i / Math.max(1, Math.hypot(bx - ax, by - ay)), x = Math.round(ax + (bx - ax) * u), y = Math.round(ay + (by - ay) * u);
        ctx.globalAlpha = 0.55 * a; ctx.fillStyle = '#2b4a66'; ctx.fillRect(x, y, 1, 1); ctx.globalAlpha = 0.5 * a; ctx.fillStyle = '#f2fbff'; ctx.fillRect(x, y + 1, 1, 1); } } }
  ctx.globalAlpha = 1;
}
// ---------- Enganches ----------
if (typeof drawGroundDecor === 'function') { const d0 = drawGroundDecor; drawGroundDecor = (ctx, k, ox, oy, x0, y0, x1, y1) => {
  if (S && S.player && agOn()) try { const dt = agDt(); agCasillas(x0, y0, x1, y1, dt); agBioTick(dt); agGigTick(dt); agRioTick(dt); agHieloTick(dt); AG.lx = S.player.x; AG.ly = S.player.y;
    ctx.setTransform(k, 0, 0, k, ox, oy); agGigDibuja(ctx); agReflejo(ctx, k); agInunda(ctx, dt); agRioDibuja(ctx); agHieloDibuja(ctx); } catch (e) { if (!AG.err) { AG.err = e; console.warn('agua', e); } }
  return d0(ctx, k, ox, oy, x0, y0, x1, y1);
}; }
if (typeof drawWeatherScreen === 'function') { const w0 = drawWeatherScreen; drawWeatherScreen = (ctx, dt) => {
  if (S && S.player && agOn() && window._rcam) try { const { k, ox, oy, x0, y0, x1, y1 } = window._rcam; ctx.setTransform(k, 0, 0, k, ox, oy); agBioDibuja(ctx, x0, y0, x1, y1); ctx.setTransform(1, 0, 0, 1, 0, 0); } catch (e) { console.warn(e); }
  return w0(ctx, dt);
}; }
if (typeof worldReset === 'function') { const w0 = worldReset; worldReset = (...a) => { AG.tiles = []; AG.orilla = []; AG.bio = []; AG.gig = null; AG.palos = []; AG.grietas = []; AG.barro = 0; return w0(...a); }; }
window.agProbar = { gigante: () => { const h = AG.tiles.filter(w => w.deep); agGigante(h.length ? h : AG.tiles.length ? AG.tiles : [{ x: Math.floor(S.player.x / T), y: Math.floor(S.player.y / T) }]); } };
