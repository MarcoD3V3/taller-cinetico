'use strict';
// =====================================================================================
//  Momentos épicos, animales y exploración (todo en píxeles):
//   · Pasos de gigante: los jefes hacen temblar el suelo y saltar piedritas; se les oye antes de verlos.
//   · Esquiva perfecta: si esquivas (dash) un golpe en el último momento, cámara lenta y colores apagados.
//   · Golpe final a un jefe: cámara lenta, destello blanco, silencio y explosión de luz.
//   · Ondas que deforman la imagen en explosiones, golpes fuertes y al subir de nivel.
//   · Miradores: quieto en un punto alto, la cámara se aleja despacio y enseña el paisaje.
//   · El mapa se dibuja con tinta al abrirlo.
//   · Subir de nivel: cámara lenta breve, anillo de luz, la hierba se aplasta en círculo y suena un acorde.
//   · Estampidas: si atacas a una manada, sale corriendo en masa y puede arrollarte.
//   · Avalanchas en montañas nevadas (explosiones o mala suerte).
//   · Pájaros que se posan en los tejados y salen volando al acercarte.
//   · Puentes y tablones que se hunden un poco y crujen al pisarlos.
//   · Senderos en la hierba: las plantas quedan aplastadas por donde pasas y se levantan poco a poco.
//   · Las flores se cierran de noche.
//   · Ruinas antiguas repartidas por el mundo, con estatuas cuyos ojos brillan de noche.
// =====================================================================================
const EPI = { last: 0, lento: 0, lk: 1, lMax: 0, gris: 0, blanco: 0, ondas: [], anillos: [], pasoJ: 0, jx: 0, jy: 0, mir: null, mirVisto: new Set(), mirQuieto: 0, mirChk: 0, az: 1, hecho: false,
  tinta: 0, nuevos: new Map(), estamp: [], estCd: 0, aval: null, avalCd: 300, pajaros: new Map(), crujeT: 0, sendero: [], sPaso: 0, ruinas: new Map(), zumbT: 0, sx: 0, sy: 0 };
const epiOn = () => typeof OPT === 'undefined' || !OPT.reduceMotion;
function epiDt() { const now = performance.now() / 1000, dt = Math.min(0.05, EPI.last ? now - EPI.last : 0.016); EPI.last = now; return dt; }
function epiLento(seg, k, gris) { if (!epiOn()) return; EPI.lk = EPI.lento > 0 ? Math.min(EPI.lk, k) : k; EPI.lento = Math.max(EPI.lento, seg); EPI.gris = EPI.lento > seg ? Math.max(EPI.gris, gris || 0) : (gris || 0); }
function epiOnda(x, y, fuerza) { if (epiOn()) EPI.ondas.push({ x, y, t: 0, f: fuerza || 1 }); if (EPI.ondas.length > 6) EPI.ondas.shift(); }
const epiPolvo = (x, y, n, c) => { if (typeof BURSTS === 'undefined') return; for (let i = 0; i < n; i++) BURSTS.push({ x: x + (Math.random() - 0.5) * 16, y, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 60, t: 0.5 + Math.random() * 0.3, c: c || '#8a7a66' }); };

// ---------- Cámara lenta y zoom del mirador (se quitan al empezar el fotograma y se vuelven a poner) ----------
{ const f0 = frame; frame = now => {
  view.z /= EPI.az; EPI.az = 1; EPI.hecho = false;
  const real = Math.min(0.05, (now - (EPI.tr || now)) / 1000); EPI.tr = now;
  if (EPI.lento > 0) { EPI.lento -= real; lastT = now - (now - lastT) * EPI.lk; if (EPI.lento <= 0) { EPI.lk = 1; EPI.lMax = 0; } }
  return f0(now);
}; }
{ const u0 = updateHover; updateHover = () => {
  try { if (!EPI.hecho && S && S.player) { EPI.hecho = true; const m = EPI.mir; if (m) { const e = m.t < 2 ? (1 - Math.cos(m.t / 2 * Math.PI)) / 2 : m.t > m.d - 2 ? (1 + Math.cos((m.t - (m.d - 2)) / 2 * Math.PI)) / 2 : 1; EPI.az = 1 - 0.3 * e; view.z *= EPI.az; } } } catch (e) { }
  return u0();
}; }

// ---------- Pasos de gigante ----------
function epiJefeTick(dt) {
  const b = typeof BOSS !== 'undefined' ? BOSS : null; if (!b || !b.D || b.D.fly) { EPI.jx = 0; return; }
  if (!EPI.jx) { EPI.jx = b.x; EPI.jy = b.y; return; }
  EPI.pasoJ += Math.hypot(b.x - EPI.jx, b.y - EPI.jy); EPI.jx = b.x; EPI.jy = b.y; const zancada = Math.max(18, b.D.s * 0.9);
  if (EPI.pasoJ < zancada) return; EPI.pasoJ = 0;
  const p = S.player, d = Math.hypot(b.x - p.x, b.y - p.y), f = Math.max(0, 1 - d / (30 * T)); if (f <= 0) return;
  if (typeof tone === 'function') { tone(48 + Math.random() * 8, 0.35, 'sine', 0.12 * f, 0.6); if (typeof noise === 'function') noise(0.18, 0.05 * f, 90); }
  if (d < 14 * T) { shake = Math.max(shake, 0.12 * f); epiPolvo(b.x, b.y + b.D.s * 0.4, 6, '#7a6c58');
    for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, r = Math.random() * 5 * T; BURSTS.push({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r * 0.6, vx: 0, vy: -50 - Math.random() * 40, t: 0.35, c: '#9a9488', g: 1 }); } }
}

// ---------- Esquiva perfecta ----------
{ const h0 = hitPlayer; hitPlayer = (dmg, ...a) => {
  try { if (S && P.iframe > 0 && P.dash > 0 && !EPI.lento) { epiLento(0.9, 0.25, 0.8); if (typeof fxText === 'function') fxText(S.player.x, S.player.y - 26, '¡Esquiva perfecta!', '#bfe8ff', true); if (typeof tone === 'function') { tone(1200, 0.25, 'sine', 0.05, 0.5); tone(600, 0.4, 'triangle', 0.03, 0.5, 0.05); } } } catch (e) { }
  return h0(dmg, ...a);
}; }

// ---------- Golpe final a un jefe ----------
if (typeof bossDefeated === 'function') { const b0 = bossDefeated; bossDefeated = (f, ...a) => {
  try { epiJefeFin(f); } catch (e) { }
  return b0(f, ...a);
}; }

function epiJefeFin(f) { if (epiOn()) { epiLento(1.4, 0.2, 0.6); EPI.blanco = 1; epiOnda(f.x, f.y, 2); EPI.anillos.push({ x: f.x, y: f.y, t: 0, d: 1.4, c: '#fff2c0', r: 200 });
    if (typeof MG !== 'undefined' && MG && AC) { const v = MG.gain.value; MG.gain.setTargetAtTime(v * 0.08, AC.currentTime, 0.03); MG.gain.setTargetAtTime(v, AC.currentTime + 0.7, 0.2); }
    setTimeout(() => { if (typeof tone === 'function') { tone(90, 1.4, 'sawtooth', 0.06, 0.4); tone(520, 1.2, 'triangle', 0.04, 1.5); } if (typeof noise === 'function') noise(1.2, 0.09, 200); }, 750); } }
// ---------- Ondas: explosiones y golpes fuertes ----------
{ const e0 = explode; explode = (x, y, r, ...a) => { const res = e0(x, y, r, ...a); try { epiOnda(x, y, Math.min(2, (r || 40) / 50)); epiAvalanchaPor(x, y); } catch (e) { } return res; }; }
{ const d0 = damageFoe; damageFoe = (f, dmg, ...a) => { const r = d0(f, dmg, ...a); try { if (dmg >= 60 && f) epiOnda(f.x, f.y, 0.8); } catch (e) { } return r; }; }
function epiOndasDibuja(W, H) { const R = window._rcam; if (!R || !EPI.ondas.length) return;
  for (let i = EPI.ondas.length - 1; i >= 0; i--) { const o = EPI.ondas[i]; if (o.t > 0.7) { EPI.ondas.splice(i, 1); continue; }
    const sx = R.ox + o.x * R.k, sy = R.oy + o.y * R.k, rr = (40 + o.t * 380 * o.f) * R.k, an = 16 * R.k * o.f, s = 1 + 0.045 * o.f * (1 - o.t / 0.7);
    ctx.save(); ctx.beginPath(); ctx.arc(sx, sy, rr + an, 0, 7); ctx.arc(sx, sy, Math.max(0, rr - an), 0, 7, true); ctx.clip();
    ctx.setTransform(s, 0, 0, s, sx - sx * s, sy - sy * s); ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, 0, 0); ctx.restore(); }
}

// ---------- Miradores ----------
function epiMirTick(dt) {
  const m = EPI.mir; if (m) { m.t += dt; if (m.t > m.d || pmove.moving) { if (pmove.moving && m.t < m.d - 2) m.t = Math.max(m.t, m.d - 2); if (m.t > m.d) EPI.mir = null; } return; }
  EPI.mirQuieto = pmove.moving || ui.open ? 0 : EPI.mirQuieto + dt; if (EPI.mirQuieto < 1.5 || (typeof muTecho === 'function' && muTecho()) || (typeof muCueva === 'function' && muCueva())) return;
  if ((EPI.mirChk -= dt) > 0) return; EPI.mirChk = 1;
  const p = S.player, tx = Math.floor(p.x / T), ty = Math.floor(p.y / T), lv = (x, y) => { try { return lvAt(x, y); } catch (e) { return 0; } }, h = lv(tx, ty); let mn = h;
  for (let a = 0; a < 16; a++) for (const r of [5, 9]) mn = Math.min(mn, lv(tx + Math.round(Math.cos(a / 16 * 6.28) * r), ty + Math.round(Math.sin(a / 16 * 6.28) * r)));
  const key = (tx >> 4) + ',' + (ty >> 4); if (h - mn < 2 || EPI.mirVisto.has(key)) return;
  EPI.mirVisto.add(key); EPI.mir = { t: 0, d: 7 }; if (typeof noise === 'function') noise(2.5, 0.025, 300);
}

// ---------- Mapa con tinta ----------
if (typeof openMap === 'function') { const o0 = openMap; openMap = (...a) => { EPI.tinta = performance.now(); return o0(...a); }; }
if (typeof buildMapTile === 'function') { const b0 = buildMapTile; buildMapTile = c => { const r = b0(c); try { if (c && !EPI.nuevos.has(c.cx + ',' + c.cy)) EPI.nuevos.set(c.cx + ',' + c.cy, { cx: c.cx, cy: c.cy, t: 0 }); if (EPI.nuevos.size > 400) EPI.nuevos.delete(EPI.nuevos.keys().next().value); } catch (e) { } return r; }; }
if (typeof drawBig === 'function') { const d0 = drawBig; drawBig = (...a) => { const r = d0(...a);
  try { if (ui.open === 'map' && epiOn()) { const t = (performance.now() - EPI.tinta) / 1000; const w = big.width, h = big.height, s = mv.z * dpr;
    if (t < 1.4) { // la tinta se extiende desde donde estás
      const px = w / 2 + (S.player.x / T - mv.x) * s, py = h / 2 + (S.player.y / T - mv.y) * s, R = Math.hypot(w, h) * Math.pow(t / 1.4, 0.8), c = 6 * dpr;
      for (let y = 0; y < h; y += c) for (let x = 0; x < w; x += c) { const d = Math.hypot(x - px, y - py), n = (hash2(x / c | 0, y / c | 0, 5151) - 0.5) * 60 * dpr;
        if (d + n > R) { bigX.fillStyle = '#d9c39a'; bigX.fillRect(x, y, c, c); } else if (d + n > R - 14 * dpr) { bigX.fillStyle = '#2a1c10'; bigX.fillRect(x, y, c, c); } } }
    else for (const [kk, nu] of EPI.nuevos) { if (!nu.t) nu.t = t; const u = (t - nu.t) / 1.5; if (u > 1) { EPI.nuevos.delete(kk); continue; } // trozos recién explorados: trazos de tinta que se secan
      const x = w / 2 + (nu.cx * CS - mv.x) * s, y = h / 2 + (nu.cy * CS - mv.y) * s, L = CS * s; if (x > w || y > h || x + L < 0 || y + L < 0) continue;
      bigX.globalAlpha = 0.5 * (1 - u); bigX.strokeStyle = '#2a1c10'; bigX.lineWidth = Math.max(1, dpr);
      for (let i = 0; i < 6; i++) { const yy = y + L * (i + 0.5) / 6; bigX.beginPath(); bigX.moveTo(x, yy); bigX.lineTo(x + L * Math.min(1, u * 2 + i * 0.1), yy + Math.sin(i) * 2); bigX.stroke(); } bigX.globalAlpha = 1; } } } catch (e) { }
  return r;
}; }

// ---------- Subir de nivel ----------
if (typeof gainXP === 'function') { const g0 = gainXP; gainXP = (k, n) => { const pc = S && S.pc, antes = pc && pc.lv ? pc.lv[k] || 0 : 0, r = g0(k, n);
  try { if (pc && pc.lv && (pc.lv[k] || 0) > antes) epiNivelFx(); } catch (e) { }
  return r; }; }
function epiNivelFx() { if (!epiOn()) return; const p = S.player; epiLento(0.6, 0.35, 0); epiOnda(p.x, p.y, 0.9); EPI.anillos.push({ x: p.x, y: p.y + 10, t: 0, d: 1.2, c: '#ffd34a', r: 90 });
    if (typeof HV_ONDAS !== 'undefined') HV_ONDAS.push({ x: p.x, y: p.y + 10, t: 0, r: 80 });
    if (typeof tone === 'function') { tone(523, 0.6, 'triangle', 0.05); tone(659, 0.6, 'triangle', 0.045, 0, 0.08); tone(784, 0.8, 'triangle', 0.045, 0, 0.16); tone(1047, 0.9, 'sine', 0.03, 0, 0.26); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28; BURSTS.push({ x: p.x + Math.cos(a) * 10, y: p.y + 6 + Math.sin(a) * 5, vx: Math.cos(a) * 30, vy: -60 - Math.random() * 40, t: 0.9, c: i & 1 ? '#ffd34a' : '#fff4c0' }); } }
function epiAnillos(c, dt) { for (let i = EPI.anillos.length - 1; i >= 0; i--) { const a = EPI.anillos[i]; a.t += dt; if (a.t > a.d) { EPI.anillos.splice(i, 1); continue; }
  const u = a.t / a.d, r = a.r * Math.pow(u, 0.6); c.fillStyle = a.c; c.globalAlpha = 0.7 * (1 - u);
  for (let q = 0; q < 48; q++) { const an = q / 48 * 6.28; c.fillRect(Math.round(a.x + Math.cos(an) * r), Math.round(a.y + Math.sin(an) * r * 0.5), 2, 2); } } c.globalAlpha = 1; }

// ---------- Estampidas ----------
if (typeof hitAnimal === 'function') { const h0 = hitAnimal; hitAnimal = (an, ...a) => { const r = h0(an, ...a); try { epiEstampida(an.x, an.y, an.sp); } catch (e) { } return r; }; }
function epiEstampida(x, y, sp) {
  if (EPI.estCd > 0 || (sp && HOSTILE[sp])) return; const p = S.player, grupo = ANIMALS.filter(o => (!sp || o.sp === sp) && !HOSTILE[o.sp] && SPECIES[o.sp] && !SPECIES[o.sp].fly && !SPECIES[o.sp].aq && Math.hypot(o.x - x, o.y - y) < 7 * T);
  if (grupo.length < 4) return; EPI.estCd = 40; let ang = Math.atan2(y - p.y, x - p.x); if (Math.random() < 0.35) ang += Math.PI; // a veces, ¡hacia ti!
  for (const o of grupo) { const a = ang + (Math.random() - 0.5) * 0.4; o.est = { vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, t: 5 + Math.random() * 1.5 }; o.rest = false; o.tx = o.x + Math.cos(a) * 30 * T; o.ty = o.y + Math.sin(a) * 30 * T; o.t = 6; EPI.estamp.push(o); }
  if (typeof toast === 'function') toast('🐾 ¡Estampida!'); if (typeof noise === 'function') noise(2.5, 0.06, 120);
}
function epiEstTick(dt) { EPI.estCd -= dt; const p = S.player;
  for (let i = EPI.estamp.length - 1; i >= 0; i--) { const o = EPI.estamp[i]; if (!o.est || !ANIMALS.includes(o)) { EPI.estamp.splice(i, 1); continue; } const e = o.est; e.t -= dt; if (e.t <= 0) { o.est = null; EPI.estamp.splice(i, 1); continue; }
    const sp = SPECIES[o.sp], tx = Math.floor((o.x + e.vx * dt) / T), ty = Math.floor((o.y + e.vy * dt) / T);
    if (typeof canStand !== 'function' || canStand(sp, tx, ty)) { o.x += e.vx * dt; o.y += e.vy * dt; o.face = e.vx < 0 ? -1 : 1; } else { e.vx *= -0.6; e.vy = e.vy * 0.6 + (Math.random() - 0.5) * 60; }
    o.ph += dt * 10; if (Math.random() < dt * 8) epiPolvo(o.x, o.y + sp.s * 0.4, 1, '#a08c6c');
    if (Math.hypot(o.x - p.x, o.y - p.y) < sp.s * 0.6 + 8 && !EPI.arrollo) { EPI.arrollo = 0.8; const l = Math.hypot(e.vx, e.vy) || 1; if (typeof movePlayer === 'function') movePlayer(e.vx / l * 22, e.vy / l * 22); if (typeof hitPlayer === 'function') hitPlayer(4, 'bruise', 'Arrollado por una estampida'); } }
  if (EPI.arrollo) { EPI.arrollo -= dt; if (EPI.arrollo <= 0) EPI.arrollo = 0; }
  if (EPI.estamp.length && Math.random() < dt * 3) shake = Math.max(shake, 0.05); }

// ---------- Avalanchas ----------
const epiNieve = () => { const p = S.player, B = BIOMES[biomeOf(Math.floor(p.x / T), Math.floor(p.y / T))] || {}; return /snow|tundra|ice|frozen|glacier|alp|peak|mountain/i.test(B.key || ''); };
function epiAvalanchaPor(x, y) { if (!EPI.aval && EPI.avalCd <= 0 && epiNieve() && Math.hypot(x - S.player.x, y - S.player.y) < 16 * T && Math.random() < 0.6) epiAvalancha(); }
function epiAvalancha() { const p = S.player; EPI.aval = { y: p.y - 14 * T, x: p.x, t: 0, w: 22 * T, golpe: false, bolas: [] }; EPI.avalCd = 360;
  if (typeof wvBanner === 'function') wvBanner('🏔 ¡Avalancha!', 'La nieve baja de la montaña. ¡Corre hacia un lado!', '#dff2ff', 3); if (typeof noise === 'function') { noise(4, 0.07, 80); noise(3, 0.04, 400, 0.5); } }
function epiAvalTick(dt) { EPI.avalCd -= dt; const a = EPI.aval; if (!a) { if (EPI.avalCd <= 0 && epiNieve() && !(typeof muCueva === 'function' && muCueva()) && Math.random() < dt / 900) epiAvalancha(); return; }
  a.t += dt; a.y += 150 * dt; shake = Math.max(shake, 0.1); const p = S.player;
  for (let i = 0; i < 6; i++) a.bolas.push({ x: a.x + (Math.random() - 0.5) * a.w, y: a.y + Math.random() * 20, z: Math.random() * 30, vz: 30 + Math.random() * 60, t: 0, d: 0.8 + Math.random() * 0.8, s: 2 + ((Math.random() * 3) | 0) });
  for (let i = a.bolas.length - 1; i >= 0; i--) { const b = a.bolas[i]; b.t += dt; b.z += b.vz * dt; b.vz -= 160 * dt; if (b.z < 0) { b.z = 0; b.vz *= -0.3; } b.y += 60 * dt; if (b.t > b.d) a.bolas.splice(i, 1); }
  if (!a.golpe && Math.abs(p.y - a.y) < 18 && Math.abs(p.x - a.x) < a.w / 2) { a.golpe = true; if (typeof movePlayer === 'function') movePlayer(0, 40); if (typeof hitPlayer === 'function') hitPlayer(6, 'bruise', 'Avalancha'); if (typeof P !== 'undefined') P.chill = 3; }
  if (a.t > 6) EPI.aval = null; }
function epiAvalDibuja(c) { const a = EPI.aval; if (!a) return;
  c.fillStyle = '#f4faff'; for (let x = -a.w / 2; x < a.w / 2; x += 4) { const h = 10 + Math.sin(x * 0.07 + a.t * 9) * 5 + hash2(x | 0, 1, 3) * 8; c.globalAlpha = 0.9; c.fillRect(Math.round(a.x + x), Math.round(a.y - h), 4, h + 6); c.globalAlpha = 0.35; c.fillRect(Math.round(a.x + x), Math.round(a.y - h - 60), 4, 60); }
  c.globalAlpha = 0.8; for (const b of a.bolas) { c.fillStyle = '#ffffff'; c.fillRect(Math.round(b.x), Math.round(b.y - b.z), b.s, b.s); c.fillStyle = '#b8cde0'; c.fillRect(Math.round(b.x), Math.round(b.y - b.z) + b.s - 1, b.s, 1); } c.globalAlpha = 1; }

// ---------- Pájaros en los tejados ----------
function epiPajaros(items, x0, y0, x1, y1) {
  if (typeof roofHouses !== 'function' || daylight() < 0.3 || (typeof muTecho === 'function' && muTecho())) return; const p = S.player, t = performance.now() / 1000, L2 = ROOF_LIFT * T;
  for (const H of roofHouses()) { if (H.x1 < x0 - 1 || H.x0 > x1 + 1 || H.y1 < y0 - 1 || H.y0 > y1 + 3) continue;
    for (let i = 0; i < 3; i++) { const id = H.x0 + ',' + H.y0 + ',' + i; if (hash2(H.x0 + i, H.y0, 4400) > 0.55) continue;
      let b = EPI.pajaros.get(id); if (!b) { b = { x: (H.x0 + 0.5 + hash2(H.x0, i, 4401) * (H.x1 - H.x0)) * T, y: H.y0 * T - L2 + 4, vuela: 0, fx: 0, fy: 0, vuelta: 0, ph: Math.random() * 6 }; EPI.pajaros.set(id, b); }
      if (!b.vuela && b.vuelta <= t && Math.hypot(p.x - b.x, p.y - (b.y + L2)) < 3 * T) { b.vuela = t; b.fx = b.x; b.fy = b.y; b.dx = (b.x < p.x ? -1 : 1) * (0.6 + Math.random() * 0.4); if (typeof noise === 'function') noise(0.25, 0.025, 2500); }
      if (b.vuela && t - b.vuela > 3) { b.vuela = 0; b.vuelta = t + 18 + Math.random() * 20; }
      const sy = b.y + L2; items.push([sy - 1, () => { const c = _pjC; if (!c) return; const tv = b.vuela ? t - b.vuela : 0; if (!b.vuela && b.vuelta > t) return;
        const X = Math.round(b.vuela ? b.fx + b.dx * tv * 90 : b.x), Y = Math.round(b.vuela ? b.fy - tv * 60 - tv * tv * 20 : b.y), pic = !b.vuela && Math.sin(t * 2 + b.ph) > 0.9, ala = b.vuela && Math.sin(t * 30) > 0;
        c.fillStyle = '#3a2e26'; c.fillRect(X - 2, Y - 3 + (pic ? 1 : 0), 4, 3); c.fillRect(X + (b.dx < 0 ? -3 : 2), Y - 4 + (pic ? 2 : 0), 2, 2); c.fillStyle = '#e0a040'; c.fillRect(X + (b.dx < 0 ? -4 : 4), Y - 3 + (pic ? 2 : 0), 1, 1);
        if (b.vuela) { c.fillStyle = '#3a2e26'; c.fillRect(X - 5, Y - (ala ? 5 : 2), 3, 1); c.fillRect(X + 2, Y - (ala ? 5 : 2), 3, 1); } }]); } }
}
let _pjC = null;

// ---------- Puentes que se hunden ----------
function epiPuente(items) {
  const p = S.player, tx = Math.floor(p.x / T), ty = Math.floor((p.y + 10) / T), b = typeof at === 'function' ? at(tx, ty) : null, g = GI[gnd(tx, ty)] || {};
  const nom = (b && (b.type || b.t || b.id)) || g.key || ''; if (!/bridge|puente|plank|tabl|dock|muelle/i.test(String(nom)) || P.z > 4) return;
  const mov = pmove.moving; if (mov && (EPI.crujeT -= 1 / 60) <= 0) { EPI.crujeT = 0.45 + Math.random() * 0.3; if (typeof tone === 'function') tone(140 + Math.random() * 60, 0.12, 'sawtooth', 0.012, 0.7); }
  items.push([p.y - 2, () => { const c = _pjC; if (!c) return; for (let i = -3; i <= 3; i++) { const f = 1 - Math.abs(i) / 4; c.globalAlpha = 0.22 * f; c.fillStyle = '#1a1008'; c.fillRect(Math.round(p.x + i * 8 - 4), Math.round(p.y + 9 + f * 2), 8, 3); } c.globalAlpha = 1; }]);
}

// ---------- Senderos en la hierba ----------
function epiSenderoTick(dt) { const p = S.player; EPI.sPaso += Math.hypot(p.x - EPI.sx, p.y - EPI.sy); EPI.sx = p.x; EPI.sy = p.y;
  for (let i = EPI.sendero.length - 1; i >= 0; i--) if ((EPI.sendero[i].t += dt) > 14) EPI.sendero.splice(i, 1);
  if (EPI.sPaso > 9 && !(P.z > 4) && !P.swim) { EPI.sPaso = 0; EPI.sendero.push({ x: p.x, y: p.y + 12, t: 0 }); if (EPI.sendero.length > 120) EPI.sendero.shift(); } }
if (typeof hvEntidades === 'function') { const h0 = hvEntidades; hvEntidades = () => { const L = h0(); try { if (L._sen !== frameNo) { L._sen = frameNo; for (const s of EPI.sendero) if (s.t > 0.4) L.push({ x: s.x, y: s.y, r: 6 * (1 - s.t / 14), vx: 0, vy: 0 }); } } catch (e) { } return L; }; }

// ---------- Flores que se cierran de noche ----------
if (typeof gdPut === 'function') { const g0 = gdPut; gdPut = (ctx, o, sinSombra) => {
  if (!o || !/^flor/.test(o.cat || '') || !epiOn()) return g0(ctx, o, sinSombra);
  const n = 1 - daylight(), cierre = Math.max(0, Math.min(1, (n - 0.45) * 2.5)) * (0.75 + hash2(o.seed || 1, 3, 9) * 0.25); if (cierre < 0.02) return g0(ctx, o, sinSombra);
  const h = o.h, w = o.w, px = o.px; o.h = h * (1 - 0.35 * cierre); o.w = w * (1 - 0.3 * cierre); o.px = px + (w - o.w) / 2;
  try { return g0(ctx, o, sinSombra); } finally { o.h = h; o.w = w; o.px = px; }
}; }

// ---------- Ruinas antiguas ----------
function epiRuina(rx, ry) { const k = rx + ',' + ry; if (EPI.ruinas.has(k)) return EPI.ruinas.get(k); let r = null;
  if (hash2(rx, ry, 7070) < 0.16) { const cx = rx * 48 + 10 + Math.floor(hash2(rx, ry, 7071) * 28), cy = ry * 48 + 10 + Math.floor(hash2(rx, ry, 7072) * 28);
    let ok = !!peekChunk(cx >> CSH, cy >> CSH); for (let y = -1; ok && y <= 1; y++) for (let x = -2; ok && x <= 2; x++) { const g = GI[gnd(cx + x, cy + y)] || {}; if (g.solid || g.liquid || g.tree || (typeof at === 'function' && at(cx + x, cy + y))) ok = false; }
    if (!peekChunk(cx >> CSH, cy >> CSH)) return null; // aún sin cargar: se decide luego
    if (ok) { const pil = []; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + hash2(rx, i, 7073), d = 2.2 * T; pil.push({ x: cx * T + 16 + Math.cos(a) * d * 1.3, y: cy * T + 16 + Math.sin(a) * d * 0.8, h: 14 + Math.floor(hash2(rx + i, ry, 7074) * 26), roto: hash2(i, ry, 7075) < 0.5 }); }
      r = { x: cx * T + 16, y: cy * T + 20, pil, tipo: Math.floor(hash2(rx, ry, 7076) * 3), visto: false }; } }
  EPI.ruinas.set(k, r); return r; }
function epiRuinasVis(x0, y0, x1, y1, fn) { for (let ry = Math.floor((y0 - 4) / 48); ry <= Math.floor((y1 + 4) / 48); ry++) for (let rx = Math.floor((x0 - 4) / 48); rx <= Math.floor((x1 + 4) / 48); rx++) { const r = epiRuina(rx, ry); if (r) fn(r); } }
function epiEstatua(c, r) { const X = Math.round(r.x), Y = Math.round(r.y), st = '#9a978c', os = '#6f6c63', mu = '#5f7a44';
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 10, Y - 1, 20, 3);
  c.fillStyle = os; c.fillRect(X - 9, Y - 8, 18, 8); c.fillStyle = st; c.fillRect(X - 8, Y - 8, 16, 2); // pedestal
  c.fillStyle = st; c.fillRect(X - 5, Y - 30, 10, 22); c.fillStyle = os; c.fillRect(X + 2, Y - 30, 3, 22); // cuerpo
  c.fillStyle = st; c.fillRect(X - 4, Y - 38, 8, 8); c.fillStyle = os; c.fillRect(X + 1, Y - 38, 3, 8); // cabeza
  if (r.tipo === 0) { c.fillStyle = st; c.fillRect(X - 8, Y - 28, 3, 12); c.fillRect(X + 5, Y - 28, 3, 12); } // brazos
  else if (r.tipo === 1) { c.fillStyle = st; c.fillRect(X - 11, Y - 34, 6, 3); c.fillRect(X - 12, Y - 40, 2, 20); } // con lanza
  else { c.fillStyle = os; c.fillRect(X - 9, Y - 24, 18, 3); c.fillRect(X - 3, Y - 44, 6, 6); } // con corona
  c.fillStyle = mu; c.fillRect(X - 5, Y - 12, 4, 3); c.fillRect(X + 2, Y - 22, 3, 2); c.fillRect(X - 8, Y - 3, 5, 2);
  c.fillStyle = '#2a2824'; c.fillRect(X - 3, Y - 35, 2, 1); c.fillRect(X + 1, Y - 35, 2, 1); }
function epiPilar(c, q) { const X = Math.round(q.x), Y = Math.round(q.y); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(X - 6, Y - 1, 12, 3); c.fillStyle = '#8c8a80'; c.fillRect(X - 5, Y - q.h, 10, q.h); c.fillStyle = '#6a685f'; c.fillRect(X + 2, Y - q.h, 3, q.h);
  c.fillStyle = '#a8a59a'; if (!q.roto) c.fillRect(X - 6, Y - q.h - 3, 12, 3); else { c.fillRect(X - 5, Y - q.h, 4, 2); c.fillRect(X - 9, Y - 3, 5, 3); } c.fillStyle = '#5f7a44'; c.fillRect(X - 5, Y - 4, 3, 4); }
function epiRuinasTick(dt) { const p = S.player; EPI.zumbT -= dt;
  epiRuinasVis(Math.floor(p.x / T) - 6, Math.floor(p.y / T) - 6, Math.floor(p.x / T) + 6, Math.floor(p.y / T) + 6, r => { const d = Math.hypot(r.x - p.x, r.y - p.y);
    if (!r.visto && d < 6 * T) { r.visto = true; if (typeof toast === 'function') toast('🗿 Unas ruinas antiguas…'); if (typeof tone === 'function') { tone(220, 1.6, 'sine', 0.03, 1); tone(330, 1.6, 'sine', 0.02, 1, 0.3); } }
    if (d < 5 * T && daylight() < 0.4 && EPI.zumbT <= 0 && typeof tone === 'function') { EPI.zumbT = 4; tone(110, 2.5, 'sine', 0.025 * (1 - d / (5 * T)), 1.02); } }); }
function epiRuinasBrillo(c, x0, y0, x1, y1) { const n = 1 - daylight(); if (n < 0.4) return; const t = performance.now() / 1000; c.globalCompositeOperation = 'lighter';
  epiRuinasVis(x0, y0, x1, y1, r => { const pul = 0.6 + 0.4 * Math.sin(t * 1.3 + r.x); c.globalAlpha = (n - 0.4) * 1.6 * pul; c.fillStyle = '#7fe8ff'; c.fillRect(Math.round(r.x) - 3, Math.round(r.y) - 35, 2, 1); c.fillRect(Math.round(r.x) + 1, Math.round(r.y) - 35, 2, 1);
    c.globalAlpha *= 0.3; c.fillRect(Math.round(r.x) - 6, Math.round(r.y) - 37, 12, 5); c.globalAlpha = 0.08 * (n - 0.4) * pul; c.beginPath(); c.ellipse(r.x, r.y - 2, 40, 16, 0, 0, 7); c.fill(); });
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }

// ---------- Enganches ----------
if (typeof drawGroundDecor === 'function') { const d0 = drawGroundDecor; drawGroundDecor = (ctx2, k, ox, oy, x0, y0, x1, y1) => {
  if (S && S.player && epiOn()) try { const dt = epiDt(); epiJefeTick(dt); epiMirTick(dt); epiEstTick(dt); epiAvalTick(dt); epiSenderoTick(dt); epiRuinasTick(dt);
    ctx2.setTransform(k, 0, 0, k, ox, oy); epiAnillos(ctx2, dt); } catch (e) { if (!EPI.err) { EPI.err = e; console.warn('epico', e); } }
  return d0(ctx2, k, ox, oy, x0, y0, x1, y1);
}; }
if (typeof treeExtras === 'function') { const t0 = treeExtras; treeExtras = (items, dc, x0, y0, x1, y1, front, pty) => { t0(items, dc, x0, y0, x1, y1, front, pty);
  if (!front || !epiOn() || !S || !S.player) return; _pjC = dc;
  try { epiRuinasVis(x0, y0, x1, y1, r => { for (const q of r.pil) items.push([q.y, () => epiPilar(dc, q)]); items.push([r.y, () => epiEstatua(dc, r)]); });
    epiPajaros(items, x0, y0, x1, y1); epiPuente(items); if (EPI.aval) items.push([9e8 + 3, () => epiAvalDibuja(dc)]); } catch (e) { if (!EPI.err2) { EPI.err2 = e; console.warn('epico2', e); } }
}; }
if (typeof drawWeatherScreen === 'function') { const w0 = drawWeatherScreen; drawWeatherScreen = (c, dt) => {
  if (S && S.player && epiOn() && window._rcam) try { const { k, ox, oy, x0, y0, x1, y1 } = window._rcam; c.setTransform(k, 0, 0, k, ox, oy); epiRuinasBrillo(c, x0, y0, x1, y1); c.setTransform(1, 0, 0, 1, 0, 0); } catch (e) { console.warn(e); }
  return w0(c, dt);
}; }
{ const r0 = render; render = fdt => { const res = r0(fdt);
  try { if (S && S.player && epiOn() && cw > 2) { const W = cv.width, H = cv.height; ctx.setTransform(1, 0, 0, 1, 0, 0); epiOndasDibuja(W, H); const rd = Math.min(0.05, Math.max(0, (performance.now() / 1000) - (EPI.tR || 0))); EPI.tR = performance.now() / 1000;
    for (const o of EPI.ondas) o.t += rd;
    const g = EPI.lento > 0 ? EPI.gris * Math.min(1, EPI.lento / 0.3) : 0; if (g > 0.01) { ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = g; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    if (EPI.blanco > 0) { ctx.globalAlpha = Math.min(1, EPI.blanco) * 0.85; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; EPI.blanco -= rd * 1.6; } } } catch (e) { if (!EPI.err3) { EPI.err3 = e; console.warn('epico3', e); } }
  return res;
}; }
if (typeof worldReset === 'function') { const w0 = worldReset; worldReset = (...a) => { EPI.ondas = []; EPI.anillos = []; EPI.mir = null; EPI.estamp = []; EPI.aval = null; EPI.pajaros.clear(); EPI.sendero = []; EPI.ruinas.clear(); EPI.lento = 0; EPI.lk = 1; return w0(...a); }; }
window.epiProbar = { avalancha: epiAvalancha, estampida: () => { const a = ANIMALS.find(o => !HOSTILE[o.sp]); if (a) { EPI.estCd = 0; epiEstampida(a.x, a.y, a.sp); } }, lento: () => epiLento(1, 0.25, 0.8), onda: () => epiOnda(S.player.x, S.player.y, 1.5),
  nivel: () => epiNivelFx(), mirador: () => { EPI.mir = { t: 0, d: 7 }; }, jefeFin: () => epiJefeFin({ x: S.player.x + 60, y: S.player.y }) };
