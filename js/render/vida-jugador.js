'use strict';
// =====================================================================================
//  Vida del personaje (todo en píxeles, solo dibujo: no cambia la partida):
//   · Inercia: el cuerpo se inclina al arrancar y se balancea hacia delante al frenar; se aplasta al caer de un salto.
//   · Quieto respira y, al rato, se estira. Si no tocas el ratón, mira lo que se mueve cerca (animales, enemigos, gente).
//   · Polvo del color del suelo al arrancar, frenar, girar corriendo y al caer.
//   · Mojado al salir del agua (gotea y deja pisadas mojadas), barro en las piernas, nieve encima y manchas de
//     sangre al recibir golpes. Se limpia nadando o con la lluvia; la nieve se derrite y el agua se seca.
//   · Vaho por la boca con frío. Se hunde un poco en el barro y hace ondas al vadear.
//   · De noche, cada antorcha y fogata cercana proyecta su sombra alargada en el suelo.
// =====================================================================================
const VJ = { t: 0, last: 0, px: null, py: null, vx: 0, vy: 0, lean: 0, lw: 0, sq: 0, zPrev: 0, idle: 0, estira: -1,
  mx: 0, my: 0, mouseT: 0, moveP: false, angP: 0, spdP: 0, dustT: 0, wet: 0, mud: 0, snow: 0, blood: 0, dripT: 0, stepP: null, hurtP: 0,
  vaho: [], vahoT: 0, ripT: 0, cv: null, sil: null, luces: [] };
const vjOn = () => typeof OPT === 'undefined' || !OPT.reduceMotion;
const vjSuelo = () => { const p = S.player; return gnd(Math.floor(p.x / T), Math.floor((p.y + 8) / T)); };
const vjRGB = t => { const g = GI[t]; const c = g && g.c; return Array.isArray(c) ? c : [150, 130, 100]; };
function vjFrio() {
  if (typeof WX !== 'undefined' && (WX.type === 'snow' || WX.type === 'blizzard')) return true;
  const k = (GI[vjSuelo()] || {}).key || ''; if (/SNOW|ICE|PERMA/.test(k)) return true;
  const b = typeof biomeOf === 'function' && BIOMES[biomeOf(Math.floor(S.player.x / T), Math.floor(S.player.y / T))];
  return !!(b && /frozen|snow|tundra|ice|glacier|taiga|peak|polar/i.test(b.key));
}
function vjPolvo(x, y, n, dir, fuerza) {
  const t = vjSuelo(), g = GI[t]; if (!g || g.liquid || (P.swim > 0)) return; const c = vjRGB(t);
  for (let i = 0; i < n; i++) { const f = 0.75 + Math.random() * 0.4;
    BURSTS.push({ x: x + (Math.random() - 0.5) * 10, y: y + Math.random() * 2, vx: (dir == null ? (Math.random() - 0.5) * 2 : -Math.cos(dir) + (Math.random() - 0.5) * 0.8) * (14 + Math.random() * 26) * fuerza, vy: -10 - Math.random() * 18 * fuerza,
      t: 0.4 + Math.random() * 0.25, c: `rgba(${Math.min(255, c[0] * f + 25) | 0},${Math.min(255, c[1] * f + 22) | 0},${Math.min(255, c[2] * f + 18) | 0},.75)`, s: 2, g: 0.12 }); }
  if (BURSTS.length > 200) BURSTS.splice(0, BURSTS.length - 200);
}
// Cada fotograma (desde el dibujo del jugador)
function vjTick() {
  const now = performance.now() / 1000, dt = Math.min(0.05, VJ.last ? now - VJ.last : 0.016); VJ.last = now; if (dt <= 0) return; VJ.t += dt;
  const p = S.player, z = P.z || 0, swm = P.swim || 0;
  if (VJ.px === null) { VJ.px = p.x; VJ.py = p.y; }
  let vx = (p.x - VJ.px) / dt, vy = (p.y - VJ.py) / dt; if (Math.hypot(vx, vy) > 600) vx = vy = 0; // teletransporte
  VJ.px = p.x; VJ.py = p.y; VJ.vx += (vx - VJ.vx) * Math.min(1, dt * 14); VJ.vy += (vy - VJ.vy) * Math.min(1, dt * 14);
  const spd = Math.hypot(VJ.vx, VJ.vy), mov = spd > 12;
  // inercia: muelle con un poco de rebote (al frenar el cuerpo sigue hacia delante y vuelve)
  const tgt = clamp(VJ.vx * 0.022, -3.4, 3.4), n = Math.ceil(dt / 0.01), h = dt / n;
  for (let i = 0; i < n; i++) { VJ.lw += (70 * (tgt - VJ.lean) - 7.5 * VJ.lw) * h; VJ.lean += VJ.lw * h; }
  if (VJ.zPrev > 3 && z < 0.5) { VJ.sq = 0.2; vjPolvo(p.x, p.y + 9, 8, null, 1.2); } VJ.zPrev = z; VJ.sq *= Math.exp(-dt * 9);
  // quieto: respira, y a los 12 s se estira (y luego cada 16 s)
  if (mov || z > 0.5 || P.swing > 0) { VJ.idle = 0; VJ.estira = -1; } else VJ.idle += dt;
  if (VJ.estira < 0 && VJ.idle > 12 && ((VJ.idle - 12) % 16) < dt * 1.5) VJ.estira = 0; if (VJ.estira >= 0) { VJ.estira += dt; if (VJ.estira > 1.3) VJ.estira = -1; }
  // polvo al arrancar, frenar, girar corriendo y al correr
  const ang = Math.atan2(VJ.vy, VJ.vx);
  if (!swm && z < 0.5) {
    if (mov && !VJ.moveP) vjPolvo(p.x, p.y + 9, 4, ang, 0.8);
    else if (!mov && VJ.moveP && VJ.spdP > 70) vjPolvo(p.x + Math.cos(VJ.angP) * 4, p.y + 9, 6, VJ.angP + Math.PI, 1);
    else if (mov && spd > 80 && Math.abs(Math.atan2(Math.sin(ang - VJ.angP), Math.cos(ang - VJ.angP))) > 1.3) vjPolvo(p.x, p.y + 9, 6, ang, 1.1);
    if (pmove.sprint && mov && (VJ.dustT -= dt) <= 0) { VJ.dustT = 0.26; vjPolvo(p.x, p.y + 9, 2, ang, 0.7); }
  }
  VJ.moveP = mov; if (mov) { VJ.angP = ang; VJ.spdP = spd; }
  // mojado, barro, nieve y sangre
  const tipo = typeof ambSueloHuella === 'function' ? ambSueloHuella(vjSuelo()) : null;
  const techo = typeof indoorRegion === 'function' && indoorRegion(), cueva = typeof WX !== 'undefined' && WX.cave > 0.5;
  const lluvia = typeof WX !== 'undefined' && !techo && !cueva && (WX.type === 'rain' || WX.type === 'storm') ? WX.int : 0;
  if (swm) { VJ.wet = 1; VJ.mud = Math.max(0, VJ.mud - dt * 0.9); VJ.blood = Math.max(0, VJ.blood - dt * 0.9); VJ.snow = Math.max(0, VJ.snow - dt * 1.5); }
  else { const calor = typeof WX !== 'undefined' && WX.type === 'heat' ? 3 : 1; VJ.wet = Math.max(lluvia * 0.85, VJ.wet - dt / 45 * calor); }
  if (lluvia) { VJ.mud = Math.max(0, VJ.mud - dt * 0.04 * lluvia); VJ.blood = Math.max(0, VJ.blood - dt * 0.05 * lluvia); }
  if (tipo === 'barro' && mov && z < 0.5) VJ.mud = Math.min(1, VJ.mud + dt * 0.22);
  const nevando = typeof WX !== 'undefined' && !techo && !cueva && (WX.type === 'snow' || WX.type === 'blizzard') ? WX.int : 0;
  if ((tipo === 'nieve' && mov) || nevando) VJ.snow = Math.min(1, VJ.snow + dt * (0.06 * (tipo === 'nieve' && mov ? 1 : 0) + 0.035 * nevando));
  else VJ.snow = Math.max(0, VJ.snow - dt / (techo ? 15 : 50));
  VJ.mud = Math.max(0, VJ.mud - dt / 400); VJ.blood = Math.max(0, VJ.blood - dt / 300);
  if ((P.hurtT || 0) > VJ.hurtP + 0.05) VJ.blood = Math.min(1, VJ.blood + 0.22); VJ.hurtP = P.hurtT || 0;
  if (VJ.wet > 0.3 && !swm && (VJ.dripT -= dt) <= 0) { VJ.dripT = 0.12 + (1 - VJ.wet) * 0.4; BURSTS.push({ x: p.x + (Math.random() - 0.5) * 9, y: p.y - 6 + Math.random() * 12, vx: 0, vy: 15, t: 0.3, c: 'rgba(160,210,255,.85)', s: 1.5, g: 0.8 }); }
  if (VJ.wet > 0.2 && !swm && z < 0.5 && !tipo && typeof AMB !== 'undefined') { const u = VJ.stepP; if (!u || Math.hypot(p.x - u.x, p.y - u.y) > 7) { const a2 = u ? Math.atan2(p.y - u.y, p.x - u.x) : 0, lado = u ? -u.lado : 1;
    AMB.huellas.push({ x: p.x - Math.sin(a2) * 2.5 * lado, y: p.y + 9 + Math.cos(a2) * 1.5 * lado, ang: a2, tipo: 'mojada', t: 0, vida: 4 + VJ.wet * 8 }); VJ.stepP = { x: p.x, y: p.y, lado }; if (AMB.huellas.length > 140) AMB.huellas.shift(); } }
  // ondas al vadear
  if (swm === 1 && mov && (VJ.ripT -= dt) <= 0 && typeof ripple === 'function') { VJ.ripT = 0.35; ripple(p.x, p.y + 6, 9, 0.7); }
  // vaho con frío
  if (vjFrio() && !swm && (VJ.vahoT -= dt) <= 0) { VJ.vahoT = (pmove.sprint ? 1.1 : 2.6) * (0.8 + Math.random() * 0.4);
    const fa = P.faceA || 0, mx = p.x + Math.cos(fa) * 4, my = p.y - 17 - z + Math.sin(fa) * 2;
    for (let i = 0; i < 6; i++) VJ.vaho.push({ x: mx, y: my, vx: Math.cos(fa) * (6 + Math.random() * 8) + (Math.random() - 0.5) * 4, vy: -3 - Math.random() * 4, t: 0, vida: 0.9 + Math.random() * 0.6 }); }
  for (let i = VJ.vaho.length - 1; i >= 0; i--) { const v = VJ.vaho[i]; v.t += dt; if (v.t > v.vida) { VJ.vaho.splice(i, 1); continue; } v.x += v.vx * dt; v.y += v.vy * dt; v.vx *= 1 - dt * 2; }
  // mirar lo que se mueve si no tocas el ratón
  if (Math.abs(mouse.x - VJ.mx) + Math.abs(mouse.y - VJ.my) > 2) { VJ.mx = mouse.x; VJ.my = mouse.y; VJ.mouseT = 0; } else VJ.mouseT += dt;
  if (VJ.mouseT > 3 && !mov && !(P.swing > 0) && (typeof FSH === 'undefined' || !FSH.st)) {
    let best = null, bd = 6 * T;
    const ver = (o, x, y) => { const d = Math.hypot(x - p.x, y - p.y); if (d < bd && d > 10) { bd = d; best = [x, y]; } };
    if (typeof ANIMALS !== 'undefined') for (const a of ANIMALS) if (a._mt > 0) ver(a, a.x, a.y);
    if (typeof FOES !== 'undefined') for (const f of FOES) ver(f, f.x, f.y);
    if (best) { P.faceA = Math.atan2(best[1] - p.y, best[0] - p.x); P.faceMx = mouse.x; P.faceMy = mouse.y; }
  }
  // luces que proyectan sombra (de noche o en cuevas)
  VJ.luces.length = 0;
  const dark = Math.max((1 - daylight()) * 0.62, typeof envDark === 'function' ? envDark() : 0);
  if (dark > 0.22 && typeof L !== 'undefined' && L.light) for (const b of L.light) { if (typeof litOf === 'function' && !litOf(b)) continue;
    const lx = b.x * T + 16, ly = b.y * T + 16, d = Math.hypot(p.x - lx, p.y + 8 - ly), R = ((typeof lightOf === 'function' ? lightOf(b) : BD[b.type].light) || 3) * T * 0.9;
    if (d < R && d > 6) VJ.luces.push({ a: Math.atan2(p.y + 8 - ly, p.x - lx), f: (1 - d / R) * Math.min(1, (dark - 0.22) * 3), l: 0.5 + d / R * 1.3 }); }
  VJ.luces.sort((a, b) => b.f - a.f); VJ.luces.length = Math.min(3, VJ.luces.length);
}
// Puntitos fijos (mismas posiciones cada vez, sin parpadeo)
const vjSem = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
{ const a0 = drawAvatar; drawAvatar = (ctx, look, equip, x, y, ang, walk, moving, sc, held, swing) => {
  if (!S || equip !== S.equip || Math.abs(x - S.player.x) > 0.5 || !vjOn()) return a0(ctx, look, equip, x, y, ang, walk, moving, sc, held, swing);
  const st = VJ.estira >= 0 ? Math.sin(Math.min(1, VJ.estira / 1.3) * Math.PI) : 0, br = VJ.idle > 1 ? Math.sin(VJ.t * 2.3) * 0.012 : 0;
  const sy = 1 - VJ.sq + st * 0.07 + br, sx = 1 + VJ.sq * 0.6 - st * 0.035, kx = -VJ.lean / 30;
  const barro = (P.swim || 0) === 0 && (P.z || 0) < 0.5 && typeof ambSueloHuella === 'function' && ambSueloHuella(vjSuelo()) === 'barro';
  const tinte = VJ.mud > 0.03 || VJ.snow > 0.03 || VJ.wet > 0.03 || VJ.blood > 0.03, luz = VJ.luces.length > 0;
  ctx.save();
  if (barro) { ctx.beginPath(); ctx.rect(x - 80, y - 160, 160, 160 - 2.5); ctx.clip(); } // se hunde un poco
  if (!tinte && !luz) { ctx.translate(x, y); ctx.transform(sx, 0, kx, sy, 0, 0); ctx.translate(-x, -y); a0(ctx, look, equip, x, y, ang, walk, moving, sc, held, swing); ctx.restore(); return; }
  // se dibuja aparte (a la misma escala) para poder teñirlo solo donde hay cuerpo y sacar su silueta
  const m = ctx.getTransform(), k = Math.max(0.5, Math.hypot(m.a, m.b)), R = 64, W = Math.ceil(R * 2 * k), cy = y - 24;
  if (!VJ.cv || VJ.cv.width !== W) { VJ.cv = mkCanvas(W, W); VJ.sil = mkCanvas(W, W); }
  const o = VJ.cv.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, W, W); o.imageSmoothingEnabled = false; o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
  o.setTransform(k, 0, 0, k, W / 2 - x * k, W / 2 - cy * k); a0(o, look, equip, x, y, ang, walk, moving, sc, held, swing);
  if (luz) { const s = VJ.sil.getContext('2d'); s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, W, W); s.globalCompositeOperation = 'source-over'; s.drawImage(VJ.cv, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#05040a'; s.fillRect(0, 0, W, W); s.globalCompositeOperation = 'source-over';
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    for (const l of VJ.luces) { ctx.save(); ctx.translate(x, y); ctx.rotate(l.a + Math.PI / 2); ctx.scale(0.95, l.l); ctx.globalAlpha = 0.42 * l.f; ctx.drawImage(VJ.sil, -R, -(R + (y - cy)), R * 2, R * 2); ctx.restore(); }
    ctx.imageSmoothingEnabled = sm; }
  if (tinte) { o.globalCompositeOperation = 'source-atop';
    if (VJ.wet > 0.03) { o.fillStyle = `rgba(25,45,85,${(0.22 * VJ.wet).toFixed(3)})`; o.fillRect(x - R, cy - R, R * 2, R * 2); o.fillStyle = `rgba(220,240,255,${(0.5 * VJ.wet).toFixed(3)})`; for (let i = 0; i < 6; i++) o.fillRect(x - 8 + vjSem(i, 1) * 16, y - 34 + vjSem(i, 2) * 26, 1, 1.6); }
    if (VJ.mud > 0.03) { const hM = 3 + VJ.mud * 13; o.fillStyle = `rgba(78,52,26,${(0.62 * VJ.mud).toFixed(3)})`; o.fillRect(x - R, y - hM, R * 2, hM + 4); o.fillStyle = `rgba(60,38,18,${Math.min(0.85, VJ.mud).toFixed(3)})`; for (let i = 0; i < 16 * VJ.mud; i++) o.fillRect(Math.round(x - 9 + vjSem(i, 3) * 18), Math.round(y - hM - 8 + vjSem(i, 4) * (hM + 6)), 1.6, 1.6); }
    if (VJ.snow > 0.03) { o.fillStyle = `rgba(240,248,255,${(0.16 * VJ.snow).toFixed(3)})`; o.fillRect(x - R, cy - R, R * 2, R * 2); o.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 26 * VJ.snow; i++) o.fillRect(Math.round(x - 10 + vjSem(i, 5) * 20), Math.round(y - 40 + vjSem(i, 6) * 24), 1.6, 1.6); }
    if (VJ.blood > 0.03) { o.fillStyle = 'rgba(120,14,14,.85)'; for (let i = 0; i < 14 * VJ.blood; i++) o.fillRect(Math.round(x - 8 + vjSem(i, 7) * 16), Math.round(y - 30 + vjSem(i, 8) * 20), 1.6, vjSem(i, 9) < 0.4 ? 3.2 : 1.6); }
    o.globalCompositeOperation = 'source-over'; }
  ctx.translate(x, y); ctx.transform(sx, 0, kx, sy, 0, 0); ctx.translate(-x, -y);
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(VJ.cv, x - R, cy - R, R * 2, R * 2); ctx.imageSmoothingEnabled = sm;
  ctx.restore();
}; }
{ const d0 = drawPlayer; drawPlayer = ctx => {
  if (S && S.player && vjOn()) try { vjTick(); } catch (e) { console.warn(e); }
  d0(ctx);
  if (VJ.vaho.length) { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    for (const v of VJ.vaho) { const f = v.t / v.vida, r = 1 + f * 3; ctx.fillStyle = `rgba(235,245,255,${(0.42 * (1 - f)).toFixed(3)})`; ctx.fillRect(Math.round(v.x - r / 2), Math.round(v.y - r / 2), Math.ceil(r), Math.ceil(r)); }
    ctx.imageSmoothingEnabled = sm; }
  if ((P.swim || 0) === 0 && (P.z || 0) < 0.5 && typeof ambSueloHuella === 'function' && ambSueloHuella(vjSuelo()) === 'barro') { const p = S.player; ctx.fillStyle = 'rgba(40,26,12,.35)'; ctx.fillRect(Math.round(p.x - 6), Math.round(p.y + 7), 12, 2); }
}; }
