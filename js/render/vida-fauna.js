'use strict';
// =====================================================================================
//  Fauna de ambiente (todo en píxeles, solo dibujo):
//   · Bandadas de pájaros que bajan a picotear y salen volando al acercarte (gorriones, cuervos, gaviotas en la arena).
//   · Mariposas y abejas de día junto a las flores; polillas de noche alrededor de antorchas y lámparas.
//   · Peces que saltan fuera del agua con salpicadura.
//   · Los animales duermen de noche (con «zZ») y dejan rastro en arena, nieve y barro (pezuñas, patas o patitas de ave).
//   · Los animales se reflejan en el agua tranquila, como el personaje.
// =====================================================================================
const FA = { aves: [], bichos: [], polillas: [], peces: [], rastros: [], tAve: 3, tPez: 2, last: 0, t: 0, ult: new WeakMap() };
const FA_PX = 1.6;
const faOn = () => typeof OPT === 'undefined' || (OPT.ambiente !== false && !OPT.reduceMotion);
const faNatural = t => { const g = GI[t]; if (!g || g.solid || g.liquid || g.flora) return false; return /GRASS|DIRT|SAND|MOSS|SNOW|MUD|CLAY|GRAVEL/.test(g.key || ''); };
const faDentro = (x, y, m) => Math.abs(x - view.x) < cw / view.z / 2 + m && Math.abs(y - view.y) < ch / view.z / 2 + m;
function faPx(c, x, y, dx, dy, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x + dx * FA_PX), Math.round(y + dy * FA_PX), Math.ceil(w * FA_PX), Math.ceil(h * FA_PX)); }
const faDia = () => { const d = daylight(); return d; }, faCueva = () => typeof WX !== 'undefined' && WX.cave > 0.5;
// ---------- Pájaros ----------
function faNuevaBandada(x0, y0, x1, y1) {
  const p = S.player;
  for (let i = 0; i < 12; i++) {
    const tx = x0 + ((Math.random() * (x1 - x0 + 1)) | 0), ty = y0 + ((Math.random() * (y1 - y0 + 1)) | 0), t = gnd(tx, ty);
    if (!faNatural(t) || at(tx, ty) || Math.hypot((tx + 0.5) * T - p.x, (ty + 0.5) * T - p.y) < 6 * T || (typeof fogHidden === 'function' && fogHidden(tx, ty))) continue;
    const k = GI[t].key || '', gav = /SAND/.test(k), cuervo = !gav && Math.random() < 0.25, n = 3 + ((Math.random() * 4) | 0), cx = (tx + 0.5) * T, cy = (ty + 0.5) * T;
    const col = gav ? ['#e8ecef', '#9aa4ac', '#f0c040'] : cuervo ? ['#26242c', '#3c3a46', '#4a4a4a'] : ['#8a6440', '#5a4028', '#e0a040'];
    const a = Math.random() * 6.28, grupo = { n: 0 };
    for (let j = 0; j < n; j++) { const bx = cx + (Math.random() - 0.5) * 26, by = cy + (Math.random() - 0.5) * 18, d = 260 + Math.random() * 60;
      FA.aves.push({ x: bx + Math.cos(a) * d, y: by + Math.sin(a) * d * 0.6, z: 110, hx: bx, hy: by, st: 'llega', t: 0, face: Math.cos(a) > 0 ? -1 : 1, col, ph: Math.random() * 6, peck: 0, g: grupo, vx: 0, vy: 0, vz: 0 }); grupo.n++; }
    return;
  }
}
function faAvesTick(dt) {
  const p = S.player, corre = pmove.sprint && pmove.moving;
  for (let i = FA.aves.length - 1; i >= 0; i--) { const b = FA.aves[i]; b.t += dt; b.ph += dt * 22;
    if (b.st === 'llega') { const dx = b.hx - b.x, dy = b.hy - b.y, d = Math.hypot(dx, dy); if (d < 3) { b.st = 'suelo'; b.z = 0; b.x = b.hx; b.y = b.hy; }
      else { const s = Math.min(d, 110 * dt); b.x += dx / d * s; b.y += dy / d * s; b.z = Math.max(0, 110 * Math.min(1, d / 280)); b.face = dx > 0 ? 1 : -1; } }
    else if (b.st === 'suelo') {
      b.peck = Math.max(0, b.peck - dt); if (Math.random() < dt * 0.9) b.peck = 0.25;
      if (Math.random() < dt * 0.35) { b.vx = (Math.random() - 0.5) * 30; b.vy = (Math.random() - 0.5) * 16; b.vz = 30; b.face = b.vx > 0 ? 1 : -1; } // saltito
      if (b.vz || b.z > 0) { b.z += b.vz * dt; b.vz -= 220 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.z <= 0) { b.z = 0; b.vz = 0; } }
      const d = Math.hypot(b.x - p.x, b.y - p.y); let susto = d < 3.2 * T || (corre && d < 5.5 * T);
      if (!susto && typeof ANIMALS !== 'undefined') for (const a of ANIMALS) if (a._mt > 0 && Math.hypot(a.x - b.x, a.y - b.y) < 1.5 * T) { susto = true; break; }
      if (susto) { for (const o of FA.aves) if (o.g === b.g && o.st !== 'vuela') { const a = Math.atan2(o.y - p.y, o.x - p.x) + (Math.random() - 0.5) * 0.9, v = 80 + Math.random() * 50; o.st = 'vuela'; o.vx = Math.cos(a) * v; o.vy = Math.sin(a) * v * 0.7; o.vz = 55 + Math.random() * 35; o.face = o.vx > 0 ? 1 : -1; }
        if (typeof noise === 'function' && d < 10 * T) { noise(0.18, 0.035, 1800); noise(0.14, 0.025, 2400, 0.06); } }
      if (b.t > 70 && !faDentro(b.x, b.y, 40)) b.st = 'fin';
    } else if (b.st === 'vuela') { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz = Math.max(25, b.vz - 20 * dt); b.vx *= 1 + dt * 0.3; b.vy *= 1 + dt * 0.3; if (!faDentro(b.x, b.y - b.z, 60) || b.z > 260) b.st = 'fin'; }
    if (b.st === 'fin') FA.aves.splice(i, 1);
  }
}
function faAveDibujar(c, b, sombra) {
  const x = b.x, y = b.y - b.z, [c1, c2, pico] = b.col, f = b.face;
  if (sombra) { const s = Math.max(0.2, 1 - b.z / 140); c.fillStyle = `rgba(0,0,0,${(0.25 * s).toFixed(3)})`; c.fillRect(Math.round(b.x - 2.4), Math.round(b.y + 1), 5, 1.6); return; }
  if (b.st === 'suelo' && b.z < 1) { // en el suelo: cuerpo, cabeza (pica), cola y pico
    faPx(c, x, y, -1, -2, 3, 2, c1); faPx(c, x, y, -1, -1, 3, 1, c2); faPx(c, x, y, -2 * f - (f < 0 ? 0 : 0), -2, 1, 1, c2);
    const hy = b.peck > 0 ? -1 : -3; faPx(c, x, y, f > 0 ? 1 : -2, hy, 1.5, 1, c1); faPx(c, x, y, f > 0 ? 2.5 : -2.5, hy + 0.4, 0.8, 0.6, pico);
  } else { const up = Math.sin(b.ph) > 0; // volando: alas arriba / abajo
    faPx(c, x, y, -1, -1, 3, 1, c1); faPx(c, x, y, f > 0 ? 2 : -2, -1.3, 1, 0.8, c1);
    if (up) { faPx(c, x, y, -2.5, -2.4, 2, 1, c2); faPx(c, x, y, 0.5, -2.4, 2, 1, c2); } else { faPx(c, x, y, -2.5, 0, 2, 1, c2); faPx(c, x, y, 0.5, 0, 2, 1, c2); } }
}
// ---------- Mariposas, abejas y polillas ----------
const FA_MARI = [['#f4c430', '#a86a10'], ['#f0f0f0', '#9a9aa8'], ['#6aa8f0', '#2a5aa8'], ['#f07a3a', '#7a2a10'], ['#e87ad0', '#8a3a8a']];
function faBichosTick(dt, x0, y0, x1, y1) {
  const dia = faDia() > 0.45 && !faCueva() && !(typeof WX !== 'undefined' && /rain|storm|snow|blizzard/.test(WX.type) && WX.int > 0.3), p = S.player;
  if (dia && FA.bichos.length < 7 && Math.random() < dt * 1.2 && typeof gdVisibles === 'function') {
    const V = gdVisibles(x0, y0, x1, y1).alto.filter(o => /^(flor|matojo|planta)/.test(o.cat || '')); if (V.length) { const o = V[(Math.random() * V.length) | 0], hx = o.px + o.w / 2, hy = o.py - 2;
      if (!FA.bichos.some(b => Math.abs(b.hx - hx) < 4 && Math.abs(b.hy - hy) < 4)) { const abeja = Math.random() < 0.35;
        FA.bichos.push({ abeja, hx, hy, x: hx, y: hy, z: abeja ? 6 : 4, tx: hx, ty: hy, t: 0, vida: 25 + Math.random() * 25, ph: Math.random() * 6, col: FA_MARI[(Math.random() * FA_MARI.length) | 0] }); } } }
  for (let i = FA.bichos.length - 1; i >= 0; i--) { const b = FA.bichos[i]; b.t += dt; b.ph += dt * (b.abeja ? 40 : 14);
    const d = Math.hypot(b.x - p.x, b.y - p.y), huye = d < 22;
    if (b.abeja) { const r = 7 + Math.sin(b.t * 0.7) * 3; b.x = b.hx + Math.cos(b.t * 4.3) * r + (huye ? (b.x - p.x) * 0.5 : 0); b.y = b.hy + Math.sin(b.t * 6.1) * r * 0.5; b.z = 7 + Math.sin(b.t * 9) * 1.5; }
    else { if (huye) { b.tx = b.x + (b.x - p.x) / (d || 1) * 40; b.ty = b.y + (b.y - p.y) / (d || 1) * 30; }
      else if (Math.random() < dt * 0.8) { b.tx = b.hx + (Math.random() - 0.5) * 60; b.ty = b.hy + (Math.random() - 0.5) * 40; }
      const dx = b.tx - b.x, dy = b.ty - b.y, l = Math.hypot(dx, dy) || 1, v = huye ? 60 : 22; b.x += (dx / l * v + Math.sin(b.t * 5) * 14) * dt; b.y += (dy / l * v * 0.7 + Math.cos(b.t * 4) * 8) * dt; b.z = 8 + Math.sin(b.t * 2.3) * 4 + (huye ? 6 : 0); b.face = dx > 0 ? 1 : -1; }
    if (b.t > b.vida || !dia || !faDentro(b.x, b.y, 80)) { b.vida = Math.min(b.vida, b.t + 0.01); b.z += 30 * dt; if (b.z > 40 || !faDentro(b.x, b.y, 80)) FA.bichos.splice(i, 1); }
  }
  // polillas: de noche alrededor de las luces encendidas que se ven
  const noche = faDia() < 0.35 || faCueva();
  if (noche && typeof L !== 'undefined' && L.light && FA.polillas.length < 14 && Math.random() < dt * 2) {
    const ls = L.light.filter(b => (typeof litOf !== 'function' || litOf(b)) && faDentro(b.x * T + 16, b.y * T + 16, 0)); if (ls.length) { const b = ls[(Math.random() * ls.length) | 0];
      if (FA.polillas.filter(m => m.b === b).length < 3) FA.polillas.push({ b, a: Math.random() * 6.28, r: 6 + Math.random() * 9, w: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 3), t: 0, ph: Math.random() * 6 }); } }
  for (let i = FA.polillas.length - 1; i >= 0; i--) { const m = FA.polillas[i]; m.t += dt; m.a += m.w * dt + Math.sin(m.t * 7 + m.ph) * dt * 4; m.r += Math.sin(m.t * 3 + m.ph) * dt * 6; m.r = clamp(m.r, 4, 16);
    if (!noche || (typeof litOf === 'function' && !litOf(m.b)) || !faDentro(m.b.x * T, m.b.y * T, 60) || m.t > 60) FA.polillas.splice(i, 1); }
}
function faBichoDibujar(c, b) {
  const x = b.x, y = b.y - b.z;
  if (b.abeja) { faPx(c, x, y, -0.5, -0.5, 1.2, 1, '#f0c020'); faPx(c, x, y, 0, -0.5, 0.5, 1, '#1a1408'); if (Math.sin(b.ph) > 0) faPx(c, x, y, -0.3, -1.4, 0.8, 0.6, 'rgba(255,255,255,.8)'); return; }
  const ab = Math.sin(b.ph) > -0.2, [c1, c2] = b.col;
  faPx(c, x, y, -0.25, -1, 0.5, 1.6, '#2a1e14');
  if (ab) { faPx(c, x, y, -1.6, -1.6, 1.3, 1.3, c1); faPx(c, x, y, 0.35, -1.6, 1.3, 1.3, c1); faPx(c, x, y, -1.2, -0.3, 0.9, 0.8, c2); faPx(c, x, y, 0.35, -0.3, 0.9, 0.8, c2); }
  else { faPx(c, x, y, -0.8, -1.9, 0.6, 1.4, c1); faPx(c, x, y, 0.25, -1.9, 0.6, 1.4, c1); }
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(Math.round(b.x - 1.5), Math.round(b.y), 3, 1.2);
}
// ---------- Peces que saltan ----------
function faPecesTick(dt, x0, y0, x1, y1) {
  if ((FA.tPez -= dt) <= 0) { FA.tPez = 2.5 + Math.random() * 5;
    for (let i = 0; i < 25; i++) { const tx = x0 + ((Math.random() * (x1 - x0 + 1)) | 0), ty = y0 + ((Math.random() * (y1 - y0 + 1)) | 0), g = GI[gnd(tx, ty)];
      if (!g || g.liquid !== 'water' || g.walk) continue; let ok = true; for (let d = 0; d < 4 && ok; d++) { const n = GI[gnd(tx + DX[d], ty + DY[d])]; if (!n || n.liquid !== 'water') ok = false; } if (!ok) continue;
      const x = (tx + 0.2 + Math.random() * 0.6) * T, y = (ty + 0.3 + Math.random() * 0.5) * T; if (typeof aguaVisible === 'function' && !aguaVisible(x, y)) continue;
      const dir = Math.random() < 0.5 ? -1 : 1; FA.peces.push({ x, y, dir, t: 0, dur: 0.6 + Math.random() * 0.25, L: 14 + Math.random() * 10, H: 12 + Math.random() * 8, col: Math.random() < 0.5 ? '#b8c8d8' : '#8aa8c8', sp: false });
      if (typeof splash === 'function') splash(x, y, 5); break; } }
  for (let i = FA.peces.length - 1; i >= 0; i--) { const f = FA.peces[i]; f.t += dt; if (f.t >= f.dur) { const ex = f.x + f.dir * f.L; if (typeof splash === 'function') splash(ex, f.y, 7);
      if (Math.hypot(ex - S.player.x, f.y - S.player.y) < 10 * T && typeof tone === 'function') { tone(420, 0.07, 'sine', 0.025, 0.55); noise(0.08, 0.02, 1400); } FA.peces.splice(i, 1); } }
}
function faPezDibujar(c, f) {
  const u = f.t / f.dur, x = f.x + f.dir * f.L * u, y = f.y - Math.sin(u * Math.PI) * f.H, a = Math.atan2(-Math.cos(u * Math.PI) * f.H * Math.PI, f.dir * f.L) ;
  c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(f.dir > 0 ? a : a + Math.PI); c.fillStyle = f.col; c.fillRect(-3.2, -1.2, 6.4, 2.4); c.fillStyle = '#e8f0f8'; c.fillRect(-1.6, -1.2, 3.2, 0.8); c.fillStyle = f.col; c.fillRect(f.dir > 0 ? -5 : 3.2, -1.6, 1.8, 3.2); c.fillStyle = '#10161c'; c.fillRect(f.dir > 0 ? 1.8 : -2.4, -0.6, 0.8, 0.8); c.restore();
}
// ---------- Animales: sueño, rastros y reflejo ----------
const FA_PEZUNA = /cow|horse|deer|sheep|goat|pig|boar|camel|elk|moose|yak|llama|bison|antelope|zebra|rhino|donkey|reindeer|cabra|oveja|vaca|caballo|ciervo|cerdo/i, FA_AVE = /chicken|duck|penguin|ostrich|turkey|goose|bird|gallina|pato|pavo/i;
function faAnimalesTick(dt) {
  const noche = faDia() < 0.22;
  for (const a of ANIMALS) { const sp = SPECIES[a.sp]; if (!sp || sp.fly || sp.aq || !faDentro(a.x, a.y, 200)) continue;
    if (noche && !(typeof HOSTILE !== 'undefined' && HOSTILE[a.sp])) { a.rest = true; a.t = Math.max(a.t, 1); a._duerme = true; } else a._duerme = false;
    // rastro en arena, nieve, barro o ceniza
    if (a._mt > 0 && typeof ambSueloHuella === 'function') { const tipo = ambSueloHuella(gnd(Math.floor(a.x / T), Math.floor((a.y + sp.s * 0.3) / T)));
      if (tipo) { const u = FA.ult.get(a); if (!u || Math.hypot(a.x - u.x, a.y - u.y) > Math.max(5, sp.s * 0.5)) { const ang = u ? Math.atan2(a.y - u.y, a.x - u.x) : 0, lado = u ? -u.lado : 1;
          FA.rastros.push({ x: a.x - Math.sin(ang) * sp.s * 0.12 * lado, y: a.y + sp.s * 0.3 + Math.cos(ang) * 1.5 * lado, ang, forma: FA_PEZUNA.test(a.sp) ? 0 : FA_AVE.test(a.sp) ? 2 : 1, nieve: tipo === 'nieve', t: 0, vida: 40 });
          FA.ult.set(a, { x: a.x, y: a.y, lado }); if (FA.rastros.length > 260) FA.rastros.shift(); } } }
  }
  for (let i = FA.rastros.length - 1; i >= 0; i--) { const r = FA.rastros[i]; r.t += dt; if (r.t > r.vida) FA.rastros.splice(i, 1); }
}
function faRastros(c) {
  for (const r of FA.rastros) { const f = 1 - r.t / r.vida, a = 0.32 * Math.min(1, f * 1.5), X = Math.round(r.x), Y = Math.round(r.y);
    c.fillStyle = r.nieve ? `rgba(80,110,160,${a.toFixed(3)})` : `rgba(40,24,10,${a.toFixed(3)})`;
    if (r.forma === 0) { c.fillRect(X - 1.6, Y, 1.2, 2.2); c.fillRect(X + 0.4, Y, 1.2, 2.2); } // pezuña partida
    else if (r.forma === 2) { c.fillRect(X, Y - 1, 0.8, 2.4); c.fillRect(X - 1.4, Y - 1.4, 1, 1); c.fillRect(X + 1.2, Y - 1.4, 1, 1); } // pata de ave
    else { c.fillRect(X - 0.8, Y, 2, 1.6); c.fillRect(X - 1.6, Y - 1.4, 0.9, 0.9); c.fillRect(X, Y - 1.8, 0.9, 0.9); c.fillRect(X + 1.4, Y - 1.4, 0.9, 0.9); } } // almohadilla y dedos
}
function faReflejos(c) {
  if (typeof aguaVisible !== 'function' || typeof wfxCuerpo !== 'function' || OPT.reflejos === false) return;
  const tt = performance.now() / 1000;
  for (const a of ANIMALS) { const sp = SPECIES[a.sp]; if (!sp || sp.fly || sp.aq || !faDentro(a.x, a.y, 40)) continue;
    const vs = animVS(sp), feet = sp.s * 0.6 * vs, fy = Math.round(a.y + feet); let hay = false;
    for (let dy = 3; dy <= 18 && !hay; dy += 3) { const v = aguaVisible(a.x, fy + dy); if (v) hay = wfxCuerpo(Math.floor(a.x / T), Math.floor((fy + dy) / T)) === 2; }
    if (!hay) continue; const spr = animalSprite(a.sp), w = spr.size * vs, h = spr.h * vs, img = spr.f[0];
    c.save(); c.beginPath(); for (let by = Math.floor(fy / 4) * 4; by < fy + h + 4; by += 4) for (let bx = Math.floor((a.x - w / 2) / 4) * 4; bx < a.x + w / 2; bx += 4) if (aguaVisible(bx + 2, by + 2)) c.rect(bx, by, 4, 4);
    c.clip(); c.translate(a.x + Math.round(Math.sin(tt * 2.1 + a.ph) * 0.8), 2 * fy + 1); c.scale(a.face || 1, -1); c.globalAlpha = 0.24;
    c.drawImage(img, -w / 2, feet - spr.gy * vs - (a.y - a.y), w, h); c.restore(); }
}
function faZz(c, a) { const sp = SPECIES[a.sp], t = performance.now() / 1000 + a.ph, u = (t % 2.4) / 2.4, x = a.x + sp.s * 0.3 + u * 5, y = a.y - sp.s * 0.4 - u * 10, al = Math.sin(u * Math.PI);
  c.fillStyle = `rgba(230,235,255,${(0.8 * al).toFixed(3)})`; const s = u < 0.5 ? 1 : 1.4; c.fillRect(Math.round(x), Math.round(y), 3 * s, s); c.fillRect(Math.round(x + s), Math.round(y + s), s, s); c.fillRect(Math.round(x), Math.round(y + 2 * s), 3 * s, s); }
// ---------- Enganches ----------
if (typeof drawGroundDecor === 'function') { const d0 = drawGroundDecor; drawGroundDecor = (ctx, k, ox, oy, x0, y0, x1, y1) => {
  if (S && S.player && faOn()) try {
    const now = performance.now() / 1000, dt = Math.min(0.05, FA.last ? now - FA.last : 0.016); FA.last = now;
    const cielo = !faCueva() && !(typeof indoorRegion === 'function' && indoorRegion());
    if (cielo && faDia() > 0.35 && (FA.tAve -= dt) <= 0) { FA.tAve = 7 + Math.random() * 10; if (FA.aves.filter(b => b.st !== 'vuela').length < 8) faNuevaBandada(x0, y0, x1, y1); }
    faAvesTick(dt); faBichosTick(dt, x0, y0, x1, y1); faPecesTick(dt, x0, y0, x1, y1); faAnimalesTick(dt);
    ctx.setTransform(k, 0, 0, k, ox, oy); faRastros(ctx); faReflejos(ctx);
    for (const b of FA.aves) faAveDibujar(ctx, b, true);
    for (const b of FA.aves) if (b.st === 'suelo' && b.z < 4) faAveDibujar(ctx, b, false);
  } catch (e) { console.warn(e); }
  return d0(ctx, k, ox, oy, x0, y0, x1, y1);
}; }
// Lo que está en el aire (pájaros volando, mariposas, peces saltando, «zZ») va por encima, ordenado con los árboles
if (typeof treeExtras === 'function') { const t0 = treeExtras; treeExtras = (items, dc, x0, y0, x1, y1, front, pty) => { t0(items, dc, x0, y0, x1, y1, front, pty);
  if (!faOn()) return;
  if (front) { items.push([9e8, () => { for (const b of FA.aves) if (!(b.st === 'suelo' && b.z < 4)) faAveDibujar(dc, b, false); }]); for (const f of FA.peces) items.push([f.y + 40, () => faPezDibujar(dc, f)]); }
  for (const b of FA.bichos) if ((b.y > pty) === front) items.push([b.y, () => faBichoDibujar(dc, b)]);
  if (front) for (const a of ANIMALS) if (a._duerme && faDentro(a.x, a.y, 20)) items.push([a.y + 30, () => faZz(dc, a)]);
}; }
// Polillas: por encima de la oscuridad de la noche (se ven a la luz)
if (typeof drawWeatherScreen === 'function') { const w0 = drawWeatherScreen; drawWeatherScreen = (ctx, dt) => {
  if (FA.polillas.length && window._rcam && faOn()) { const { k, ox, oy } = window._rcam; ctx.setTransform(k, 0, 0, k, ox, oy); const t = performance.now() / 1000;
    for (const m of FA.polillas) { const x = m.b.x * T + 16 + Math.cos(m.a) * m.r, y = m.b.y * T + 10 + Math.sin(m.a) * m.r * 0.6 - 6; ctx.fillStyle = Math.sin(t * 30 + m.ph) > 0 ? 'rgba(255,245,215,.95)' : 'rgba(210,195,160,.85)'; ctx.fillRect(Math.round(x), Math.round(y), 1.6, 1.6); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); }
  return w0(ctx, dt);
}; }
if (typeof worldReset === 'function') { const w0 = worldReset; worldReset = (...a) => { FA.aves = []; FA.bichos = []; FA.polillas = []; FA.peces = []; FA.rastros = []; return w0(...a); }; }
