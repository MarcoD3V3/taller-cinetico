'use strict';
// =====================================================================================
//  Cielo y luz (todo en píxeles, sin sprites nuevos):
//   · Eclipse solar: muy de vez en cuando, de día, la luz se apaga y se enfría; los animales se quedan quietos.
//   · Rayos: cada relámpago proyecta un instante las sombras largas de árboles, personajes y animales.
//   · Haces de luz con polvo: por las ventanas cuando estás bajo techo y por grietas del techo de las cuevas.
//   · Luz que se cuela entre las hojas: manchas de sol que bailan con el viento bajo los árboles.
//   · Aurora boreal en las noches de nieve y taiga.
//   · Niebla de la mañana en las zonas bajas, que se va al subir el sol.
//   · La sombra de algo enorme que vuela cruza el suelo y la ráfaga dobla la hierba.
//   · Tornados en tormentas fuertes y remolinos de polvo en desiertos y llanuras.
// =====================================================================================
const CIE = { last: 0, ecl: null, eclCd: 900, chk: 25, vuelo: null, vueloCd: 300, torn: null, tornCd: 120, motas: [], niebla: [], nT: 0, auT: 0 };
const cieOn = () => typeof OPT === 'undefined' || !OPT.reduceMotion;
const cieFuera = () => !(typeof muCueva === 'function' && muCueva()) && !(typeof muTecho === 'function' && muTecho()) && !(typeof inDungeon === 'function' && inDungeon());
const ciePh = () => { const dl = (S.gen && S.gen.dayLen) || DAY_LEN; return S.alwaysDay ? 0.5 : (S.time % dl) / dl; };
const cieBioma = () => { const p = S.player, B = BIOMES[biomeOf(Math.floor(p.x / T), Math.floor(p.y / T))] || {}; return B.key || ''; };
const cieDir = k => typeof dirPuede !== 'function' || dirPuede(k), cieMarca = k => { if (typeof dirMarca === 'function') dirMarca(k); };
const cieAviso = (t, sub, c) => { if (typeof wvBanner === 'function') wvBanner(t, sub, c, 4); else if (typeof toast === 'function') toast(t); };
function cieDt() { const now = performance.now() / 1000, dt = Math.min(0.05, CIE.last ? now - CIE.last : 0.016); CIE.last = now; return dt; }
function cieArboles(x0, y0, x1, y1, fn) { // árboles visibles: fn(tx, ty, tamaño)
  if (typeof tileTrees === 'undefined') return;
  for (let cy = Math.floor(y0 / CH); cy <= Math.floor(y1 / CH); cy++) for (let cx = Math.floor(x0 / CH); cx <= Math.floor(x1 / CH); cx++) {
    const L = tileTrees.get(chunkKey(cx, cy)); if (!L) continue;
    for (let i = 0; i < L.length; i += 4) { const tx = L[i], ty = L[i + 1]; if (tx < x0 - 1 || tx > x1 + 1 || ty < y0 - 1 || ty > y1 + 2) continue; const g = GI[gnd(tx, ty)] || {}; fn(tx, ty, g.tree ? 0.8 + Math.min(1, ((g.tree.h || g.tree.size || 1) * 30 + 150) / 255) * 0.7 : 1); }
  }
}

// ---------- Eclipse ----------
function cieEclipse() { CIE.ecl = { t: 0, d: 75 }; CIE.eclCd = 2400; cieAviso('🌑 Eclipse solar', 'La luna tapa el sol. Todo se queda en silencio unos instantes…', '#8aa0ff'); if (typeof tone === 'function') { tone(110, 2.5, 'sine', 0.05, 0.7); tone(165, 2.5, 'sine', 0.03, 0.7, 0.4); } }
function cieEclF() { const e = CIE.ecl; if (!e) return 0; const u = e.t / e.d; return u < 0.2 ? u / 0.2 : u > 0.8 ? (1 - u) / 0.2 : 1; }
{ const d0 = daylight; daylight = () => { const d = d0(); return CIE.ecl ? d * (1 - 0.82 * cieEclF()) : d; }; }

// ---------- Programador de eventos del cielo ----------
function cieTick(dt) {
  if (CIE.ecl) { CIE.ecl.t += dt; if (CIE.ecl.t >= CIE.ecl.d) CIE.ecl = null;
    else if (cieEclF() > 0.5) for (const a of ANIMALS) { const sp = SPECIES[a.sp]; if (sp && !HOSTILE[a.sp] && !sp.fly) { a.rest = true; a.t = Math.max(a.t || 0, 1); } } }
  CIE.eclCd -= dt; CIE.vueloCd -= dt; CIE.tornCd -= dt; CIE.chk -= dt;
  if (CIE.chk <= 0 && !S.alwaysDay) { CIE.chk = 25 + Math.random() * 10; const ph = ciePh(), dia = daylight(), key = cieBioma();
    if (!CIE.ecl && CIE.eclCd <= 0 && ph > 0.32 && ph < 0.6 && cieFuera() && cieDir('grande') && Math.random() < 0.05) { cieEclipse(); cieMarca('grande'); }
    else if (!CIE.vuelo && CIE.vueloCd <= 0 && dia > 0.5 && cieFuera() && cieDir('medio') && Math.random() < 0.1) { cieVuelo(); cieMarca('medio'); }
    else if (!CIE.torn && CIE.tornCd <= 0 && cieFuera()) {
      const grande = WX.type === 'storm' && WX.int > 0.55, polvo = !grande && dia > 0.5 && (WX.type === 'heat' || WX.type === 'clear') && /desert|dune|savanna|plains|mesa|badland|steppe/i.test(key);
      if ((grande && Math.random() < 0.3) || (polvo && Math.random() < 0.15)) cieTornado(grande); } }
  cieVueloTick(dt); cieTornTick(dt);
}

// ---------- Sombras del rayo ----------
function cieRayo(ctx, x0, y0, x1, y1) {
  if (!(WX.flash > 0) || !WX.boltAt) return; const f = Math.min(1, WX.flash / 0.35), bx = WX.boltAt.x, by = WX.boltAt.y;
  ctx.fillStyle = '#050816';
  const sombra = (x, y, w, alto) => { let dx = x - bx, dy = y - by; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const L = alto * 2.4, nx = -dy * w, ny = dx * w;
    ctx.globalAlpha = 0.42 * f; ctx.beginPath(); ctx.moveTo(x + nx, y + ny); ctx.lineTo(x - nx, y - ny); ctx.lineTo(x - nx * 0.5 + dx * L, y - ny * 0.5 + dy * L); ctx.lineTo(x + nx * 0.5 + dx * L, y + ny * 0.5 + dy * L); ctx.closePath(); ctx.fill(); };
  cieArboles(x0, y0, x1, y1, (tx, ty, sz) => sombra(tx * T + 16, ty * T + 28, 9 * sz, 46 * sz));
  const p = S.player; sombra(p.x, p.y + 12, 5, 24);
  for (const a of ANIMALS) { const sp = SPECIES[a.sp]; if (!sp || sp.fly || sp.aq || a.x < x0 * T || a.x > x1 * T || a.y < y0 * T || a.y > y1 * T) continue; sombra(a.x, a.y + sp.s * 0.3, sp.s * 0.35, sp.s * 0.9); }
  for (const e of FOES) { if (!e.D || e.x < x0 * T || e.x > x1 * T || e.y < y0 * T || e.y > y1 * T) continue; sombra(e.x, e.y + e.D.s * 0.3, e.D.s * 0.35, e.D.s); }
  ctx.globalAlpha = 1;
}

// ---------- Luz que se cuela entre las hojas (encima de la sombra del árbol, debajo de la flora) ----------
SSU_POST.push((ctx, k, ox, oy, x0, y0, x1, y1) => {
  if (!cieOn() || !cieFuera() || typeof solSombra !== 'function') return; const sol = solSombra(); if (sol.str < 0.25) return;
  const t = performance.now() / 1000, w = typeof WIND !== 'undefined' ? WIND.str || 0.3 : 0.3;
  ctx.setTransform(k, 0, 0, k, ox, oy); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffe9a8';
  cieArboles(x0, y0, x1, y1, (tx, ty, sz) => {
    const cx = tx * T + 16 + sol.dx * 12 * sol.len * sz, cy = ty * T + 26 + sol.dy * 12 * sol.len * sz;
    for (let i = 0; i < 6; i++) { const h = hash2(tx * 7 + i, ty * 13 - i, 931), h2 = hash2(tx - i * 3, ty + i * 5, 932);
      const px = cx + (h - 0.5) * 38 * sz + Math.sin(t * (1.3 + h2) + i) * (1.5 + w * 3), py = cy + (h2 - 0.5) * 16 * sz + Math.cos(t * (1.1 + h) + i * 2) * (0.8 + w);
      const tw = 0.5 + 0.5 * Math.sin(t * (2 + h * 3) + i * 1.7); if (tw < 0.25) continue;
      ctx.globalAlpha = sol.str * 0.16 * tw; const s = h2 < 0.5 ? 2 : 3; ctx.fillRect(Math.round(px / 2) * 2, Math.round(py / 2) * 2, s + 1, s - 1); }
  });
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
});

// ---------- Haces de luz (después de la capa de oscuridad: brillan) ----------
function cieHaces(ctx, x0, y0, x1, y1) {
  const t = performance.now() / 1000, cueva = typeof muCueva === 'function' && muCueva(), techo = typeof muTecho === 'function' && muTecho();
  const haz = (x, y, w, dx, dy, L, a, col) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w + dx * L, y + dy * L); ctx.lineTo(x + dx * L, y + dy * L); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 7; i++) { const u = (t * 0.05 + i / 7) % 1, h = hash2(Math.round(x), i, 77); ctx.globalAlpha = a * 2.2 * Math.sin(u * Math.PI); ctx.fillRect(Math.round(x + w * h + dx * L * u + Math.sin(t + i) * 2), Math.round(y + dy * L * u), 1, 1); } };
  ctx.globalCompositeOperation = 'lighter';
  if (techo && typeof roofHouses === 'function') { const d = daylight(); if (d > 0.3) { const sol = typeof solSombra === 'function' ? solSombra() : { dx: 0.4 }, L2 = ROOF_LIFT * T;
    for (const H of roofHouses()) { if (H.x1 < x0 - 1 || H.x0 > x1 + 1 || H.y1 < y0 - 1 || H.y0 > y1 + 3) continue;
      for (const [x, , b] of H.cols) { const tf = H.front.get(x); if (!tf || !/glass|window/i.test(tf)) continue;
        haz(x * T + 6, (b + 1) * T - L2 + 10, T - 12, -sol.dx * 0.5, -1, Math.min(90, (b - H.y0 + 1) * T), 0.07 * d, '#fff2c0'); } } } }
  else if (cueva && daylight() > 0.25) {
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { if (hash2(tx, ty, 4242) > 0.012) continue; const g = GI[gnd(tx, ty)]; if (!g || g.solid || g.liquid) continue;
      const pul = 0.75 + 0.25 * Math.sin(t * 0.7 + tx); haz(tx * T + 4, ty * T - 70, 18, 0.25, 1, 96, 0.06 * pul * daylight(), '#e8f2ff');
      ctx.globalAlpha = 0.08 * pul; ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.ellipse(tx * T + 13 + 24 * 0.25 * 1, ty * T + 26, 16, 6, 0, 0, 7); ctx.fill(); } }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// ---------- Aurora boreal (pantalla, de noche) ----------
function cieAurora(ctx, W, H, dt) {
  const n = 1 - daylight(); if (n < 0.7 || !cieFuera() || !/snow|tundra|ice|frozen|taiga|glacier|boreal|pine/i.test(cieBioma())) { CIE.auT = Math.max(0, CIE.auT - dt * 0.3); if (!CIE.auT) return; } else CIE.auT = Math.min(1, CIE.auT + dt * 0.15);
  const t = performance.now() / 1000, px = Math.max(4, Math.round(W / 220)), a0 = CIE.auT * Math.min(1, (n - 0.6) * 3);
  ctx.globalCompositeOperation = 'lighter';
  for (let x = 0; x < W; x += px) {
    const u = x / W, ola = Math.sin(u * 7 + t * 0.35) * 0.5 + Math.sin(u * 17 - t * 0.6) * 0.3 + Math.sin(u * 3.1 + t * 0.15) * 0.2;
    const base = H * (0.16 + ola * 0.06), alto = H * (0.1 + 0.08 * (0.5 + 0.5 * Math.sin(u * 11 + t * 0.9))), br = 0.5 + 0.5 * Math.sin(u * 23 + t * 1.3);
    const mix = 0.5 + 0.5 * Math.sin(u * 4 + t * 0.2), r = Math.round(60 + 140 * (1 - mix)), g = Math.round(220 * mix + 60), b = Math.round(150 + 80 * (1 - mix));
    for (let s = 0; s < 6; s++) { const y = base - alto * (s / 6); ctx.globalAlpha = a0 * 0.09 * br * (1 - s / 6); ctx.fillStyle = `rgb(${r},${g},${b})`; ctx.fillRect(x, Math.round(y / px) * px, px, Math.ceil(alto / 6 / px) * px + px); }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// ---------- Niebla de la mañana en las zonas bajas ----------
function cieNiebla(ctx, x0, y0, x1, y1, dt) {
  const ph = ciePh(), f = ph > 0.17 && ph < 0.36 ? Math.sin((ph - 0.17) / 0.19 * Math.PI) : 0;
  if (f <= 0.02 || !cieFuera() || WX.type === 'sandstorm' || WX.type === 'heat') { CIE.niebla.length = 0; return; }
  if ((CIE.nT -= dt) <= 0) { CIE.nT = 0.5; CIE.niebla.length = 0; let mn = 99; const lv = (x, y) => { try { return lvAt(x, y); } catch (e) { return 0; } };
    for (let ty = y0; ty <= y1; ty += 2) for (let tx = x0; tx <= x1; tx += 2) mn = Math.min(mn, lv(tx, ty));
    for (let ty = y0 - 1; ty <= y1 + 1; ty++) for (let tx = x0 - 1; tx <= x1 + 1; tx++) { const g = GI[gnd(tx, ty)] || {}; if (g.solid) continue; if (lv(tx, ty) <= mn || g.liquid === 'water') CIE.niebla.push(tx, ty); } }
  const t = performance.now() / 1000, w = typeof WIND !== 'undefined' ? WIND.dir * (WIND.str || 0.3) : 0.3; ctx.fillStyle = '#eef2f6';
  for (let i = 0; i < CIE.niebla.length; i += 2) { const tx = CIE.niebla[i], ty = CIE.niebla[i + 1];
    for (let j = 0; j < 2; j++) { const h = hash2(tx + j * 31, ty, 515), x = tx * T + ((h * 32 + t * (6 + w * 8)) % 40) - 4, y = ty * T + 6 + j * 14 + Math.sin(t * 0.4 + h * 6) * 3;
      ctx.globalAlpha = f * 0.14 * (0.6 + 0.4 * Math.sin(t * 0.3 + h * 9)); ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, 26, 8); ctx.fillRect(Math.round(x / 2) * 2 + 4, Math.round(y / 2) * 2 - 2, 16, 12); } }
  ctx.globalAlpha = 1;
}

// ---------- Sombra de algo enorme que vuela ----------
const CIE_ALAS = [ // silueta 21×9 (1 = sombra); dos posiciones de alas
  ['.........1.........', '..........1........', '1.......111.......1', '11.....11111.....11', '.11111111111111111.', '...1111111111111...', '.......11111.......', '........111........', '.......1...1.......'],
  ['.........1.........', '..........1........', '........111........', '.......11111.......', '.111111111111111111', '1111111111111111111', '11.....11111.....11', '1.......111.......1', '.......1...1.......']];
function cieVuelo() { const p = S.player, a = Math.random() * Math.PI * 2, sp = 230 + Math.random() * 60, d = 28 * T;
  CIE.vuelo = { x: p.x - Math.cos(a) * d, y: p.y - Math.sin(a) * d, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, d: (2 * d) / sp, ond: 0, aleteo: Math.random() * 6 }; CIE.vueloCd = 600 + Math.random() * 600;
  if (typeof noise === 'function') { noise(1.6, 0.05, 220); noise(1.2, 0.03, 500, 0.4); } }
function cieVueloTick(dt) { const v = CIE.vuelo; if (!v) return; v.t += dt; v.x += v.vx * dt; v.y += v.vy * dt; v.aleteo += dt * 3.2;
  if ((v.ond -= dt) <= 0 && typeof HV_ONDAS !== 'undefined') { v.ond = 0.12; HV_ONDAS.push({ x: v.x, y: v.y, t: 0, r: 60 }); }
  const p = S.player; if (!v.sonó && Math.hypot(v.x - p.x, v.y - p.y) < 6 * T) { v.sonó = 1; if (typeof noise === 'function') noise(0.9, 0.08, 150); if (typeof CAM !== 'undefined') { CAM.kx += v.vx / 80; CAM.ky += v.vy / 80; } }
  if (v.t > v.d) CIE.vuelo = null; }
function cieVueloDibuja(ctx) { const v = CIE.vuelo; if (!v) return; const fr = CIE_ALAS[Math.sin(v.aleteo) > 0 ? 0 : 1], ang = Math.atan2(v.vy, v.vx) + Math.PI / 2, px = 7;
  ctx.save(); ctx.translate(Math.round(v.x), Math.round(v.y)); ctx.rotate(ang); ctx.globalAlpha = 0.3 * Math.max(0.2, daylight()); ctx.fillStyle = '#060a18';
  for (let r = 0; r < fr.length; r++) for (let c = 0; c < fr[r].length; c++) if (fr[r][c] === '1') ctx.fillRect((c - 9.5) * px, (r - 4.5) * px, px, px);
  ctx.restore(); ctx.globalAlpha = 1; }

// ---------- Tornados y remolinos de polvo ----------
function cieTornado(grande) { const p = S.player, a = Math.random() * 6.28, d = (grande ? 16 : 10) * T;
  CIE.torn = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, vx: 0, vy: 0, t: 0, d: grande ? 50 : 22, big: grande, ph: 0, deb: [], snd: 0 };
  CIE.tornCd = grande ? 400 : 160; if (grande) cieAviso('🌪 ¡Tornado!', 'Un remolino arranca la hierba y lo arrastra todo. ¡Apártate!', '#b0b8c8'); }
function cieTornTick(dt) { const o = CIE.torn; if (!o) return; o.t += dt; o.ph += dt * (o.big ? 7 : 9);
  const p = S.player, ax = p.x - o.x, ay = p.y - o.y, d = Math.hypot(ax, ay) || 1, want = o.big ? 40 : 55;
  o.vx += ((ax / d) * want * 0.6 + Math.sin(o.t * 0.7) * want - o.vx) * dt * 0.6; o.vy += ((ay / d) * want * 0.6 + Math.cos(o.t * 0.5) * want - o.vy) * dt * 0.6; o.x += o.vx * dt; o.y += o.vy * dt;
  const R = o.big ? 46 : 22, gc = GI[gnd(Math.floor(o.x / T), Math.floor(o.y / T))] || {}, col = gc.c ? `rgb(${gc.c[0]},${gc.c[1]},${gc.c[2]})` : '#9a8a6a';
  if (o.deb.length < (o.big ? 90 : 40) && Math.random() < dt * (o.big ? 40 : 18)) o.deb.push({ a: Math.random() * 6.28, r: R * (0.3 + Math.random() * 0.7), z: 0, vz: 20 + Math.random() * 40, c: Math.random() < 0.4 ? '#6f9a4a' : col, s: Math.random() < 0.3 ? 2 : 1, t: 0, d: 1.5 + Math.random() * 2 });
  for (let i = o.deb.length - 1; i >= 0; i--) { const b = o.deb[i]; b.t += dt; b.a += dt * (o.big ? 6 : 8) * (1.2 - b.z / 200); b.z += b.vz * dt; b.r += dt * 6; if (b.t > b.d) o.deb.splice(i, 1); }
  if (typeof HV_ONDAS !== 'undefined' && Math.random() < dt * 6) HV_ONDAS.push({ x: o.x, y: o.y, t: 0, r: R });
  const f = Math.min(1, o.t / 2, (o.d - o.t) / 2);
  if (d < R * 2.2 && f > 0.3 && typeof movePlayer === 'function' && !(P.swim)) { const k = (1 - d / (R * 2.2)) * (o.big ? 90 : 35) * dt; movePlayer((-ay / d) * k - (ax / d) * k * 0.4, (ax / d) * k - (ay / d) * k * 0.4); }
  if ((o.snd -= dt) <= 0 && typeof noise === 'function') { o.snd = 0.5; const v = Math.max(0, 1 - d / (18 * T)) * (o.big ? 0.06 : 0.025) * f; if (v > 0.003) noise(0.7, v, o.big ? 120 : 300); }
  if (o.t > o.d) CIE.torn = null; }
function cieTornDibuja(ctx) { const o = CIE.torn; if (!o) return; const f = Math.max(0, Math.min(1, o.t / 2, (o.d - o.t) / 2)), Hh = o.big ? 170 : 70, R = o.big ? 46 : 22;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.globalAlpha = f; ctx.beginPath(); ctx.ellipse(o.x, o.y + 4, R, R * 0.35, 0, 0, 7); ctx.fill();
  for (let s = 0; s < 34; s++) { const u = s / 34, y = o.y - u * Hh, rr = R * (0.35 + u * (o.big ? 1.6 : 1.1)), wob = Math.sin(o.ph * 0.4 + u * 5) * (6 + u * 12);
    for (let q = 0; q < 18; q++) { const a = o.ph + q / 18 * 6.28 + u * 3, x = o.x + wob + Math.cos(a) * rr, yy = y + Math.sin(a) * rr * 0.28, fr = Math.sin(a) > 0;
      ctx.globalAlpha = f * (fr ? 0.62 : 0.32) * (1 - u * 0.35); ctx.fillStyle = o.big ? (fr ? '#8e95a3' : '#5b616d') : (fr ? '#c9b48a' : '#a08a62'); ctx.fillRect(Math.round(x / 2) * 2, Math.round(yy / 2) * 2, 6, 3); } }
  for (const b of o.deb) { ctx.globalAlpha = f * Math.min(1, (b.d - b.t) * 2); ctx.fillStyle = b.c; ctx.fillRect(Math.round(o.x + Math.cos(b.a) * b.r), Math.round(o.y + Math.sin(b.a) * b.r * 0.3 - b.z), b.s, b.s); }
  ctx.globalAlpha = 1; }

// ---------- Enganches ----------
if (typeof drawGroundDecor === 'function') { const d0 = drawGroundDecor; drawGroundDecor = (ctx, k, ox, oy, x0, y0, x1, y1) => {
  if (S && S.player && cieOn()) try { const dt = cieDt(); cieTick(dt); ctx.setTransform(k, 0, 0, k, ox, oy); cieRayo(ctx, x0, y0, x1, y1); cieVueloDibuja(ctx); } catch (e) { if (!CIE.err) { CIE.err = e; console.warn('cielo', e); } }
  return d0(ctx, k, ox, oy, x0, y0, x1, y1);
}; }
if (typeof treeExtras === 'function') { const t0 = treeExtras; treeExtras = (items, dc, x0, y0, x1, y1, front, pty) => { t0(items, dc, x0, y0, x1, y1, front, pty);
  if (!front || !cieOn() || !S) return;
  if (CIE.torn) items.push([CIE.torn.y + 2, () => { try { cieTornDibuja(dc); } catch (e) { } }]);
  items.push([9e8 + 2, () => { try { cieNiebla(dc, x0, y0, x1, y1, Math.min(0.05, 1 / 60)); } catch (e) { } }]);
}; }
if (typeof drawWeatherScreen === 'function') { const w0 = drawWeatherScreen; drawWeatherScreen = (ctx, dt) => {
  if (S && S.player && cieOn() && window._rcam) try { const { k, ox, oy, x0, y0, x1, y1 } = window._rcam; ctx.setTransform(k, 0, 0, k, ox, oy); cieHaces(ctx, x0, y0, x1, y1); ctx.setTransform(1, 0, 0, 1, 0, 0); } catch (e) { console.warn(e); }
  const r = w0(ctx, dt);
  if (S && S.player && cieOn()) try { const W = ctx.canvas.width, H = ctx.canvas.height; ctx.setTransform(1, 0, 0, 1, 0, 0); cieAurora(ctx, W, H, Math.min(0.05, dt || 0.016));
    const e = cieEclF(); if (e > 0) { ctx.globalAlpha = 0.18 * e; ctx.fillStyle = '#2a3a78'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; } } catch (e) { console.warn(e); }
  return r;
}; }
if (typeof worldReset === 'function') { const w0 = worldReset; worldReset = (...a) => { CIE.ecl = null; CIE.vuelo = null; CIE.torn = null; CIE.niebla.length = 0; return w0(...a); }; }
// Para probar desde la consola
window.cieProbar = { eclipse: cieEclipse, vuelo: cieVuelo, tornado: () => cieTornado(true), remolino: () => cieTornado(false) };
