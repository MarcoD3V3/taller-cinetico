'use strict';
// =====================================================================================
//  Mundo vivo (todo en píxeles; solo dibujo, salvo el suelo quemado, que se recuerda en la partida):
//   · Ventanas encendidas de noche que echan su luz al suelo de fuera (cada casa a su hora).
//   · Destellos en las vetas de mena de las rocas (a la luz del día o de tu antorcha).
//   · Explosiones: una onda que dobla la hierba en círculo y levanta polvo.
//   · Al romper algo, trozos que rebotan, ruedan y se quedan un rato en el suelo.
//   · Patear al pasar corriendo piedritas, piñas, ramas, hojas y conchas del suelo.
//   · Nombre del lugar en grande al entrar en una zona nueva.
//   · La tormenta se ve llegar: una cortina oscura con lluvia avanza desde un borde de la pantalla.
//   · Después de llover: rocas y caminos brillan mojados y de los árboles caen gotas un buen rato. Arcoíris al salir el sol.
//   · Calima: con calor, el aire tiembla a lo lejos.
//   · Cuevas: telarañas en los rincones (se rompen al pasar), gotas del techo que hacen «plic» y murciélagos.
//   · Incendios: el suelo queda negro y humeante, y con los días rebrota hierba y luego flores.
// =====================================================================================
const MU = { last: 0, ondas: [], escombros: [], kick: new WeakMap(), zona: null, zonaT: 0, zonaVista: new Map(), titulo: null, arco: null, wxP: '', gotas: [], goteras: [], tGot: 0, tCueva: 0, murci: [], tMurci: 12,
  rotas: new Set(), fuegosP: new Set(), humo: [], destellos: [], lowArc: null, calC: null };
const muOn = () => typeof OPT === 'undefined' || !OPT.reduceMotion;
const muCueva = () => (typeof WX !== 'undefined' && WX.cave > 0.5) || (typeof layerHere === 'function' && !!layerHere());
const muTecho = () => typeof indoorRegion === 'function' && !!indoorRegion();
const muNoche = () => Math.max((1 - daylight()) * 0.62, typeof envDark === 'function' ? envDark() : 0);
const muH = (x, y, s) => hash2(x, y, s);
let HV_ONDAS = []; // ondas de explosión que lee la hierba viva (render/hierbaviva.js)
// ---------- Ondas de explosión ----------
{ const e0 = explode; explode = (x, y, r, ...a) => { const res = e0(x, y, r, ...a);
  try { if (muOn()) { HV_ONDAS.push({ x, y, r: Math.max(r, 40), t: 0 }); if (HV_ONDAS.length > 6) HV_ONDAS.shift();
    for (let i = 0; i < 26; i++) { const an = i / 26 * 6.283, v = 70 + Math.random() * 40; BURSTS.push({ x: x + Math.cos(an) * 6, y: y + Math.sin(an) * 4, vx: Math.cos(an) * v, vy: Math.sin(an) * v * 0.6 - 10, t: 0.5, c: 'rgba(190,170,140,.7)', s: 2.4, g: 0.05 }); } } } catch (e) { }
  return res; }; }
// ---------- Trozos al romper ----------
{ const b0 = burst; burst = (tx, ty, rgb, rgb2, ...a) => { const r = b0(tx, ty, rgb, rgb2, ...a);
  try { if (muOn()) { const cc = v => Array.isArray(v) ? `rgb(${v[0] | 0},${v[1] | 0},${v[2] | 0})` : v || '#8a8070', c1 = cc(rgb), c2 = rgb2 ? cc(rgb2) : c1, n = 4 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) { const an = Math.random() * 6.28, v = 30 + Math.random() * 45; MU.escombros.push({ x: (tx + 0.5) * T, y: (ty + 0.7) * T, z: 6, vx: Math.cos(an) * v, vy: Math.sin(an) * v * 0.6, vz: 50 + Math.random() * 50, c: i % 3 === 0 ? c2 : c1, s: Math.random() < 0.4 ? 3.2 : 1.6, t: 0, vida: 6 + Math.random() * 5 }); }
    if (MU.escombros.length > 90) MU.escombros.splice(0, MU.escombros.length - 90); } } catch (e) { }
  return r; }; }
function muEscombrosTick(dt) {
  for (let i = MU.escombros.length - 1; i >= 0; i--) { const e = MU.escombros[i]; e.t += dt; if (e.t > e.vida) { MU.escombros.splice(i, 1); continue; }
    if (e.z > 0 || e.vz > 0) { e.vz -= 320 * dt; e.z += e.vz * dt; e.x += e.vx * dt; e.y += e.vy * dt; if (e.z <= 0) { e.z = 0; if (e.vz < -40) { e.vz = -e.vz * 0.35; e.vx *= 0.6; e.vy *= 0.6; } else { e.vz = 0; } } }
    else { e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= Math.exp(-dt * 5); e.vy *= Math.exp(-dt * 5); } } // rueda y se para
}
// ---------- Patear cosas del suelo ----------
const MU_KICK = /^(rama|pina|piedra|hoja|hojaseca|concha|cascajo|pluma|hueso)$/;
{ const g0 = gdPut; gdPut = (ctx, o, sinSombra) => {
  if (!MU_KICK.test(o.cat || '') || !muOn()) return g0(ctx, o, sinSombra);
  let s = MU.kick.get(o); const p = S.player, cx = o.px + o.w / 2, cy = o.py - 2, now = performance.now() / 1000;
  const d = Math.hypot(cx - p.x, cy - (p.y + 9)), v = typeof VJ !== 'undefined' ? Math.hypot(VJ.vx, VJ.vy) : 0;
  if (d < 7 && v > 55 && (P.z || 0) < 1 && o.w < 24) { if (!s) { s = { dx: 0, dy: 0, vx: 0, vy: 0, t: now }; MU.kick.set(o, s); }
    if (Math.hypot(s.vx, s.vy) < 20) { const f = 1.1 + Math.random() * 0.5; s.vx = VJ.vx * f * 0.9 + (Math.random() - 0.5) * 30; s.vy = VJ.vy * f * 0.6 + (Math.random() - 0.5) * 20; s.z = 0; s.vz = 30 + Math.random() * 20;
      if (typeof noise === 'function') noise(0.05, 0.03, 900); } }
  if (s) { const dt = Math.min(0.05, now - s.t); s.t = now; s.dx += s.vx * dt; s.dy += s.vy * dt; s.vx *= Math.exp(-dt * 4.5); s.vy *= Math.exp(-dt * 4.5);
    if (s.vz) { s.z = (s.z || 0) + s.vz * dt; s.vz -= 260 * dt; if (s.z <= 0) { s.z = 0; s.vz = Math.abs(s.vz) > 30 ? -s.vz * 0.3 : 0; } }
    const lim = 22, m = Math.hypot(s.dx, s.dy); if (m > lim) { s.dx *= lim / m; s.dy *= lim / m; s.vx *= 0.3; s.vy *= 0.3; }
    ctx.save(); ctx.translate(Math.round(s.dx), Math.round(s.dy - (s.z || 0))); g0(ctx, o, sinSombra); ctx.restore(); return; }
  return g0(ctx, o, sinSombra);
}; }
// ---------- Nombre del lugar ----------
const MU_LUG = ['de los Susurros', 'del Ciervo Blanco', 'de las Brumas', 'del Viejo Roble', 'de la Luna Rota', 'de los Ecos', 'del Cuervo', 'de las Ánimas', 'del Alba', 'Olvidado', 'de los Reyes', 'del Viento Norte',
  'de la Ceniza', 'Dorado', 'de las Mil Piedras', 'del Lobo Gris', 'de la Calma', 'Sombrío', 'de los Gigantes', 'del Río Lento', 'de la Última Luz', 'Escondido', 'de las Raíces', 'del Silencio'];
function muNombreZona(bi, tx, ty) { const b = BIOMES[bi]; if (!b) return null; const cx = Math.floor(tx / 96), cy = Math.floor(ty / 96); return (b.n || b.key) + ' ' + MU_LUG[(muH(cx, cy, 777 + bi) * MU_LUG.length) | 0]; }
function muZonaTick(dt) {
  if (muCueva() || muTecho() || ui.open) return; const p = S.player, tx = Math.floor(p.x / T), ty = Math.floor(p.y / T), bi = biomeOf(tx, ty);
  const key = bi + '|' + Math.floor(tx / 96) + ',' + Math.floor(ty / 96);
  if (key !== MU.zona) { MU.zona = key; MU.zonaT = 0; } else MU.zonaT += dt;
  if (MU.zonaT > 1.5 && MU.zonaT - dt <= 1.5) { const n = muNombreZona(bi, tx, ty), last = MU.zonaVista.get(n), now = performance.now() / 1000;
    if (n && (!last || now - last > 240)) { MU.zonaVista.set(n, now); if (MU.zonaVista.size > 60) MU.zonaVista.delete(MU.zonaVista.keys().next().value); MU.titulo = { n, t: 0 }; } }
}
// ---------- Después de la lluvia: gotas de los árboles ----------
function muGotasTick(dt, x0, y0, x1, y1) {
  const wet = typeof WX !== 'undefined' ? WX.wet / 100 : 0, lluvia = typeof WX !== 'undefined' && /rain|storm/.test(WX.type) && WX.int > 0.4;
  if (wet > 0.15 && !lluvia && !muCueva() && MU.gotas.length < 40 && typeof tileTrees !== 'undefined' && Math.random() < dt * 14 * wet) {
    const cx = Math.floor((x0 + Math.random() * (x1 - x0)) / CH), cy = Math.floor((y0 + Math.random() * (y1 - y0)) / CH), list = tileTrees.get(chunkKey(cx, cy));
    if (list && list.length) { const i = ((Math.random() * list.length / 4) | 0) * 4, tx = list[i], ty = list[i + 1];
      if (tx >= x0 && tx <= x1 && ty >= y0 && ty <= y1 + 3 && GI[gnd(tx, ty)].tree) { const by = ty * T + 26 + Math.random() * 10; MU.gotas.push({ x: tx * T + 16 + (Math.random() - 0.5) * 34, y: by, z: 34 + Math.random() * 30, vz: 0 }); } } }
  for (let i = MU.gotas.length - 1; i >= 0; i--) { const g = MU.gotas[i]; g.vz -= 300 * dt; g.z += g.vz * dt; if (g.z <= 0) { if (typeof ripple === 'function') ripple(g.x, g.y, 3, 0.35); MU.gotas.splice(i, 1); } }
}
// ---------- Cuevas: goteras y murciélagos ----------
function muCuevaTick(dt) {
  const p = S.player;
  if ((MU.tGot -= dt) <= 0) { MU.tGot = 0.8 + Math.random() * 2.2; for (let i = 0; i < 8; i++) { const x = p.x + (Math.random() - 0.5) * 14 * T, y = p.y + (Math.random() - 0.5) * 9 * T, g = GI[gnd(Math.floor(x / T), Math.floor(y / T))];
    if (g && !g.solid) { MU.goteras.push({ x, y, z: 60, vz: 0 }); break; } } }
  for (let i = MU.goteras.length - 1; i >= 0; i--) { const g = MU.goteras[i]; g.vz -= 320 * dt; g.z += g.vz * dt;
    if (g.z <= 0) { if (typeof ripple === 'function') ripple(g.x, g.y, 4, 0.5); const d = Math.hypot(g.x - p.x, g.y - p.y);
      if (d < 8 * T && typeof AC !== 'undefined' && AC && typeof tone === 'function') { const v = 0.022 * (1 - d / (8 * T)); tone(1900 + Math.random() * 500, 0.06, 'sine', v, 0.55); tone(950, 0.12, 'sine', v * 0.4, 0.8, 0.05); }
      MU.goteras.splice(i, 1); } }
  if (pmove.moving && (MU.tMurci -= dt) <= 0) { MU.tMurci = 20 + Math.random() * 25; const a = Math.random() * 6.28, n = 3 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) MU.murci.push({ x: p.x - Math.cos(a) * 9 * T + (Math.random() - 0.5) * 30, y: p.y - Math.sin(a) * 6 * T + (Math.random() - 0.5) * 30, vx: Math.cos(a) * (150 + Math.random() * 40), vy: Math.sin(a) * (110 + Math.random() * 30), ph: Math.random() * 6, t: 0 });
    if (typeof tone === 'function') for (let i = 0; i < 3; i++) tone(5200 + Math.random() * 1500, 0.03, 'sine', 0.012, 0.8, i * 0.09); }
  for (let i = MU.murci.length - 1; i >= 0; i--) { const m = MU.murci[i]; m.t += dt; m.ph += dt * 26; m.x += m.vx * dt; m.y += m.vy * dt + Math.sin(m.t * 9 + m.ph) * 40 * dt; if (m.t > 3) MU.murci.splice(i, 1); }
}
function muTelaranas(c, x0, y0, x1, y1) { // en rincones de pared (pared arriba y a un lado)
  const p = S.player;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (muH(tx, ty, 901) > 0.3) continue; const g = GI[gnd(tx, ty)]; if (!g || g.solid || g.liquid) continue;
    const up = GI[gnd(tx, ty - 1)].solid, iz = GI[gnd(tx - 1, ty)].solid, de = GI[gnd(tx + 1, ty)].solid; if (!up || (!iz && !de)) continue;
    const k = tx + ',' + ty; if (MU.rotas.has(k) || (typeof fogHidden === 'function' && fogHidden(tx, ty))) continue;
    const lado = iz ? 0 : 1, X = tx * T + (lado ? T : 0), Y = ty * T, sg = lado ? -1 : 1;
    if (Math.hypot(p.x - (X + sg * 7), p.y - (Y + 7)) < 11) { MU.rotas.add(k); for (let i = 0; i < 6; i++) BURSTS.push({ x: X + sg * Math.random() * 12, y: Y + Math.random() * 12, vx: (Math.random() - 0.5) * 30, vy: 10, t: 0.6, c: 'rgba(225,225,235,.7)', s: 1.2, g: 0.15 }); continue; }
    c.fillStyle = 'rgba(220,222,232,.42)'; const L2 = 10 + muH(tx, ty, 902) * 6;
    for (let i = 0; i < L2; i += 1.6) { c.fillRect(X + sg * i - (lado ? 1 : 0), Y + 0.4, 1, 0.8); c.fillRect(X + (lado ? -1 : 0), Y + i, 0.8, 1); c.fillRect(X + sg * i * 0.7 - (lado ? 1 : 0), Y + i * 0.7, 1, 1); } // hilos: borde de arriba, del lado y diagonal
    for (const r of [5, 9, 13]) if (r < L2) for (let a = 0; a <= 1; a += 0.12) c.fillRect(X + sg * Math.cos(a * 1.5708) * r - (lado ? 1 : 0), Y + Math.sin(a * 1.5708) * r, 1, 1); // anillos
  }
}
// ---------- Suelo quemado que rebrota ----------
function muQuemadoTick(dt) {
  if (typeof EV === 'undefined' || !EV.fuegos) return; const now = new Set(EV.fuegos.keys());
  for (const k of MU.fuegosP) if (!now.has(k)) { (S.quemado || (S.quemado = {}))[k] = S.time; const ks = Object.keys(S.quemado); if (ks.length > 300) delete S.quemado[ks[0]]; }
  MU.fuegosP = now;
}
function muQuemado(c, x0, y0, x1, y1) {
  if (!S.quemado) return; const dl = (S.gen && S.gen.dayLen) || (typeof DAY_LEN !== 'undefined' ? DAY_LEN : 600), tt = performance.now() / 1000;
  for (const k in S.quemado) { const [tx, ty] = k.split(',').map(Number); if (tx < x0 - 1 || tx > x1 + 1 || ty < y0 - 1 || ty > y1 + 1) continue;
    const dias = (S.time - S.quemado[k]) / dl; if (dias > 4 || dias < 0) { delete S.quemado[k]; continue; }
    const cx = tx * T + 16, cy = ty * T + 22, neg = Math.max(0, 1 - dias / 2.5);
    if (neg > 0) for (let i = 0; i < 22; i++) { const a = muH(tx, ty, 910 + i) * 6.28, r = Math.sqrt(muH(tx, ty, 940 + i)) * 22, s = 3.2 + muH(tx, ty, 970 + i) * 4;
      c.fillStyle = `rgba(${18 + (i % 3) * 8},${14 + (i % 3) * 6},12,${(0.5 * neg).toFixed(3)})`; c.fillRect(Math.round(cx + Math.cos(a) * r - s / 2), Math.round(cy + Math.sin(a) * r * 0.6 - s / 2), s, s * 0.7); }
    if (dias < 0.08) { // humo y ascuas los primeros momentos
      for (let i = 0; i < 3; i++) { const u = ((tt * 0.35 + muH(tx, ty, 990 + i)) % 1), x = cx + (muH(tx, ty, 995 + i) - 0.5) * 24 + Math.sin(tt + i) * 3 * u, y = cy - u * 34; c.fillStyle = `rgba(90,85,80,${(0.35 * (1 - u) * (1 - dias / 0.08)).toFixed(3)})`; c.fillRect(Math.round(x), Math.round(y), 3 + u * 4, 3 + u * 4); }
      if (Math.sin(tt * 6 + tx) > 0.3) { c.fillStyle = 'rgba(255,120,40,.8)'; c.fillRect(Math.round(cx + (muH(tx, ty, 999) - 0.5) * 20), Math.round(cy + (muH(tx, ty, 998) - 0.5) * 10), 1.6, 1.6); } }
    if (dias > 0.4) { const n = Math.min(14, Math.floor((dias - 0.4) * 7)); // brotes
      for (let i = 0; i < n; i++) { const x = Math.round(cx + (muH(tx, ty, 1010 + i) - 0.5) * 36), y = Math.round(cy + (muH(tx, ty, 1030 + i) - 0.5) * 20), h = 1.6 + Math.min(3, dias - 0.4) * 1.6;
        c.fillStyle = '#4e8a32'; c.fillRect(x, y - h, 1, h); c.fillStyle = '#7ab84a'; c.fillRect(x + (i & 1 ? 1 : -1), y - h * 0.7, 1, 1);
        if (dias > 2 && muH(tx, ty, 1050 + i) < 0.35) { c.fillStyle = ['#f4e04a', '#e84a6a', '#f4f4f4', '#9a7ae8'][i % 4]; c.fillRect(x - 0.6, y - h - 1.6, 1.6, 1.6); } } }
  }
}
// ---------- Brillo mojado ----------
function muMojado(c, x0, y0, x1, y1) {
  const wet = typeof WX !== 'undefined' ? WX.wet / 100 : 0; if (wet < 0.12 || muCueva()) return; const tt = performance.now() / 1000;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { if (muH(tx, ty, 1100) > 0.5) continue; const g = GI[gnd(tx, ty)]; if (!g || g.liquid || g.tree || g.flora) continue;
    const roca = g.solid, camino = /STONE|COBBLE|ROCK|GRAVEL|BRICK|PATH|ROAD/.test(g.key || ''); if (!roca && !camino) continue;
    for (let i = 0; i < 3; i++) { const ph = muH(tx, ty, 1110 + i) * 6.28, a = wet * (0.25 + 0.35 * Math.max(0, Math.sin(tt * 1.3 + ph))); c.fillStyle = `rgba(220,235,255,${a.toFixed(3)})`;
      c.fillRect(Math.round(tx * T + 3 + muH(tx, ty, 1120 + i) * 26), Math.round(ty * T + (roca ? 2 + muH(tx, ty, 1130 + i) * 8 : 4 + muH(tx, ty, 1130 + i) * 24)), roca ? 3 : 2, 1); } }
}
// ---------- Destellos de mena y ventanas encendidas (por encima de la oscuridad) ----------
function muDestellosTick(dt, x0, y0, x1, y1) {
  const p = S.player, oscuro = muNoche() > 0.3;
  if (MU.destellos.length < 8 && Math.random() < dt * 6) for (let i = 0; i < 6; i++) { const tx = x0 + ((Math.random() * (x1 - x0 + 1)) | 0), ty = y0 + ((Math.random() * (y1 - y0 + 1)) | 0), g = GI[gnd(tx, ty)];
    if (!g || !g.dot || g.liquid || (typeof fogHidden === 'function' && fogHidden(tx, ty))) continue; if (oscuro && Math.hypot((tx + 0.5) * T - p.x, (ty + 0.5) * T - p.y) > 5 * T) continue;
    MU.destellos.push({ x: tx * T + 5 + Math.random() * 22, y: ty * T + 5 + Math.random() * 22, c: g.dot, t: 0, vida: 0.5 + Math.random() * 0.3 }); break; }
  for (let i = MU.destellos.length - 1; i >= 0; i--) { const d = MU.destellos[i]; d.t += dt; if (d.t > d.vida) MU.destellos.splice(i, 1); }
}
function muDestellos(c) {
  c.globalCompositeOperation = 'lighter';
  for (const d of MU.destellos) { const u = d.t / d.vida, s = Math.sin(u * Math.PI), L = 1 + s * 3.2, X = Math.round(d.x), Y = Math.round(d.y);
    c.globalAlpha = s; c.fillStyle = d.c; c.fillRect(X - L, Y, L * 2 + 1, 1); c.fillRect(X, Y - L, 1, L * 2 + 1); c.fillStyle = '#ffffff'; c.fillRect(X, Y, 1, 1); }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
function muVentanas(c, x0, y0, x1, y1) {
  const n = muNoche(); if (n < 0.18 || typeof roofHouses !== 'function' || muTecho()) return; const L2 = ROOF_LIFT * T, tt = performance.now() / 1000, dia = Math.floor(S.time / ((S.gen && S.gen.dayLen) || 600));
  c.globalCompositeOperation = 'lighter';
  for (const H of roofHouses()) { if (H.x1 < x0 - 1 || H.x0 > x1 + 1 || H.y1 < y0 - 1 || H.y0 > y1 + 3) continue;
    const pueblo = typeof stlNear === 'function' && stlNear(H.x0, H.y0, H.x1, H.y1).length > 0; if (!H.light && !pueblo) continue;
    for (const [x, , b] of H.cols) { const t = H.front.get(x); if (!t || !/glass|window/i.test(t)) continue;
      const enc = n > 0.18 + muH(x, b, 1200 + dia) * 0.25 && !(n > 0.5 && muH(x, b, 1210 + dia) < 0.2); if (!enc) continue; // cada ventana se enciende a su hora; alguna se apaga tarde
      const fy = (b + 1) * T - L2, wx = x * T + 5, wy = fy + 8, ww = T - 10, wh = Math.min(20, L2 - 18), f = Math.min(1, (n - 0.18) * 3) * (0.92 + Math.sin(tt * 3.1 + x) * 0.04 + Math.sin(tt * 7.3 + b) * 0.03);
      c.globalAlpha = 0.55 * f; c.fillStyle = '#ffb860'; c.fillRect(wx, wy, ww, wh);
      c.globalAlpha = 0.22 * f; c.beginPath(); const gy = (b + 1) * T; c.moveTo(wx, gy); c.lineTo(wx + ww, gy); c.lineTo(wx + ww + 8, gy + 22); c.lineTo(wx - 8, gy + 22); c.closePath(); c.fill(); // luz en el suelo de fuera
      if (typeof warmGlow !== 'undefined') { c.globalAlpha = 0.35 * f; c.drawImage(warmGlow, wx + ww / 2 - 30, wy + wh / 2 - 26, 60, 52); } } }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
// ---------- Pantalla: tormenta que llega, arcoíris, calima y nombre del lugar ----------
function muTormenta(ctx, W, H) {
  if (typeof WX === 'undefined' || muCueva() || muTecho()) return; const viene = /rain|storm/.test(WX.next || '') && !/rain|storm/.test(WX.type) && WX.t < 35, llega = /rain|storm/.test(WX.type) && WX.int < 1;
  let q = viene ? (1 - WX.t / 35) * 0.55 : llega ? 0.55 + WX.int * 0.6 : 0; if (q <= 0.01) return; q = Math.min(1.15, q);
  const dir = typeof WIND !== 'undefined' && WIND.dir < 0 ? -1 : 1, edge = dir > 0 ? q * W : W - q * W, fade = llega ? Math.max(0, 1 - WX.int) : 1;
  const g = ctx.createLinearGradient(edge, 0, edge - dir * W * 0.25, 0); g.addColorStop(0, 'rgba(20,24,34,0)'); g.addColorStop(1, `rgba(20,24,34,${(0.32 * fade).toFixed(3)})`);
  ctx.fillStyle = g; if (dir > 0) ctx.fillRect(0, 0, edge, H); else ctx.fillRect(edge, 0, W - edge, H);
  const tt = performance.now() / 1000; ctx.fillStyle = `rgba(190,205,225,${(0.35 * fade).toFixed(3)})`;
  for (let i = 0; i < 70; i++) { const x = (muH(i, 1, 1300) * W * q * 1.1), X = dir > 0 ? x : W - x; if ((dir > 0 && X > edge) || (dir < 0 && X < edge)) continue; const y = ((muH(i, 2, 1301) * H + tt * 900) % (H + 40)) - 20; ctx.fillRect(Math.round(X), Math.round(y), 2 * dpr, 12 * dpr); }
}
function muArco(ctx, W, H, dt) {
  if (typeof WX === 'undefined') return; const ll = /rain|storm/.test(WX.type);
  if (MU.wxP && /rain|storm/.test(MU.wxP) && !ll && daylight() > 0.5) MU.arco = { t: 0, dur: 80, lado: Math.random() < 0.5 ? -1 : 1 }; MU.wxP = WX.type;
  const a = MU.arco; if (!a) return; a.t += dt; if (a.t > a.dur || muCueva() || ll) { MU.arco = null; return; } if (muTecho()) return;
  const al = Math.min(1, a.t / 6, (a.dur - a.t) / 12) * 0.2 * Math.min(1, daylight() * 1.5), w = Math.ceil(W / 6), h = Math.ceil(H / 6);
  if (!MU.lowArc || MU.lowArc.width !== w || MU.lowArc.height !== h) MU.lowArc = mkCanvas(w, h); const c = MU.lowArc.getContext('2d'); c.clearRect(0, 0, w, h);
  const cx = w / 2 + a.lado * w * 0.22, cy = h * 1.25, R = h * 1.05, cols = ['#ff4a4a', '#ff9a3a', '#ffe04a', '#5ad85a', '#4aa8ff', '#5a5ae8', '#b05ae8'];
  c.lineWidth = Math.max(1, h * 0.018); for (let i = 0; i < cols.length; i++) { c.strokeStyle = cols[i]; c.beginPath(); c.arc(cx, cy, R - i * c.lineWidth, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
  ctx.save(); ctx.globalAlpha = al; ctx.globalCompositeOperation = 'screen'; ctx.imageSmoothingEnabled = false; ctx.drawImage(MU.lowArc, 0, 0, W, H); ctx.restore();
}
function muCalima(ctx, W, H) {
  if (typeof WX === 'undefined' || muCueva() || muTecho()) return; const p = S.player, b = BIOMES[biomeOf(Math.floor(p.x / T), Math.floor(p.y / T))] || {};
  const calor = WX.type === 'heat' ? 1 : /desert|dune|mesa|badland|savanna/i.test(b.key || '') && daylight() > 0.65 ? 0.7 : 0; if (!calor) return;
  const hh = Math.floor(H * 0.42), tt = performance.now() / 1000; if (!MU.calC || MU.calC.width !== W || MU.calC.height !== hh) MU.calC = mkCanvas(W, hh);
  const c = MU.calC.getContext('2d'); c.clearRect(0, 0, W, hh); c.drawImage(ctx.canvas, 0, 0, W, hh, 0, 0, W, hh);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.85; const st = Math.max(2, Math.round(3 * dpr));
  for (let y = 0; y < hh; y += st) { const f = 1 - y / hh, off = Math.round(Math.sin(y * 0.09 + tt * 3.2) * 1.6 * dpr * f * calor); if (!off) continue; ctx.drawImage(MU.calC, 0, y, W, st, off, y, W, st); }
  ctx.restore();
}
let _muFont = null;
function muTitulo(ctx, W, H, dt) {
  const z = MU.titulo; if (!z) return; z.t += dt; if (z.t > 4.6) { MU.titulo = null; return; }
  const a = Math.min(1, z.t / 0.7, (4.6 - z.t) / 1.1); _muFont = _muFont || getComputedStyle(document.body).fontFamily || 'monospace';
  const fs = Math.round(Math.min(W / 22, 40 * dpr)); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${fs}px ${_muFont}`;
  const y = H * 0.2; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(z.n, W / 2 + 3 * dpr, y + 3 * dpr); ctx.fillStyle = '#f4ead2'; ctx.fillText(z.n, W / 2, y);
  const lw = Math.min(W * 0.4, ctx.measureText(z.n).width * 0.8) * Math.min(1, z.t / 1); ctx.fillStyle = '#d8b86a'; ctx.fillRect(W / 2 - lw / 2, y + fs * 0.7, lw, Math.max(2, 2 * dpr)); ctx.restore();
}
// ---------- Enganches ----------
if (typeof drawGroundDecor === 'function') { const d0 = drawGroundDecor; drawGroundDecor = (ctx, k, ox, oy, x0, y0, x1, y1) => {
  if (S && S.player && muOn()) try {
    const now = performance.now() / 1000, dt = Math.min(0.05, MU.last ? now - MU.last : 0.016); MU.last = now;
    for (let i = HV_ONDAS.length - 1; i >= 0; i--) { HV_ONDAS[i].t += dt; if (HV_ONDAS[i].t > 1.2) HV_ONDAS.splice(i, 1); }
    muEscombrosTick(dt); muZonaTick(dt); muGotasTick(dt, x0, y0, x1, y1); muQuemadoTick(dt); muDestellosTick(dt, x0, y0, x1, y1);
    if (muCueva()) muCuevaTick(dt); else { MU.goteras.length = 0; }
    ctx.setTransform(k, 0, 0, k, ox, oy); muQuemado(ctx, x0, y0, x1, y1); muMojado(ctx, x0, y0, x1, y1); if (muCueva()) muTelaranas(ctx, x0, y0, x1, y1);
    for (const e of MU.escombros) { const f = Math.min(1, (e.vida - e.t) / 1.5); ctx.globalAlpha = f; if (e.z > 0) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(Math.round(e.x - 1), Math.round(e.y + 1), e.s, 1); }
      ctx.fillStyle = e.c; ctx.fillRect(Math.round(e.x - e.s / 2), Math.round(e.y - e.z - e.s / 2), e.s, e.s); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(Math.round(e.x - e.s / 2), Math.round(e.y - e.z + e.s / 2 - 0.8), e.s, 0.8); }
    ctx.globalAlpha = 1;
  } catch (e) { console.warn(e); }
  return d0(ctx, k, ox, oy, x0, y0, x1, y1);
}; }
if (typeof treeExtras === 'function') { const t0 = treeExtras; treeExtras = (items, dc, x0, y0, x1, y1, front, pty) => { t0(items, dc, x0, y0, x1, y1, front, pty);
  if (!front || !muOn()) return;
  items.push([9e8 + 1, () => {
    dc.fillStyle = 'rgba(170,200,235,.75)'; for (const g of MU.gotas) dc.fillRect(Math.round(g.x), Math.round(g.y - g.z), 1, 2.4);
    dc.fillStyle = 'rgba(150,180,215,.8)'; for (const g of MU.goteras) dc.fillRect(Math.round(g.x), Math.round(g.y - g.z), 1, 2.4);
    for (const m of MU.murci) { const up = Math.sin(m.ph) > 0, X = Math.round(m.x), Y = Math.round(m.y - 30); dc.fillStyle = '#1a1420'; dc.fillRect(X - 1, Y - 1, 3, 2.4); if (up) { dc.fillRect(X - 4, Y - 2.4, 3, 1.4); dc.fillRect(X + 2, Y - 2.4, 3, 1.4); } else { dc.fillRect(X - 4, Y + 0.6, 3, 1.4); dc.fillRect(X + 2, Y + 0.6, 3, 1.4); } }
  }]);
}; }
if (typeof drawWeatherScreen === 'function') { const w0 = drawWeatherScreen; drawWeatherScreen = (ctx, dt) => {
  if (S && S.player && muOn() && window._rcam) try { const { k, ox, oy, x0, y0, x1, y1 } = window._rcam; ctx.setTransform(k, 0, 0, k, ox, oy); muVentanas(ctx, x0, y0, x1, y1); muDestellos(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0);
    muCalima(ctx, ctx.canvas.width, ctx.canvas.height); } catch (e) { console.warn(e); }
  const r = w0(ctx, dt);
  if (S && S.player && muOn()) try { const W = ctx.canvas.width, H = ctx.canvas.height, d = Math.min(0.05, dt || 0.016); ctx.setTransform(1, 0, 0, 1, 0, 0); muTormenta(ctx, W, H); muArco(ctx, W, H, d); muTitulo(ctx, W, H, d); } catch (e) { console.warn(e); }
  return r;
}; }
if (typeof worldReset === 'function') { const w0 = worldReset; worldReset = (...a) => { MU.escombros = []; MU.gotas = []; MU.goteras = []; MU.murci = []; MU.rotas.clear(); MU.fuegosP = new Set(); MU.destellos = []; MU.titulo = null; MU.arco = null; HV_ONDAS.length = 0; return w0(...a); }; }
