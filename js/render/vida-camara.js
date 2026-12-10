'use strict';
// =====================================================================================
//  Cámara viva y golpes con peso:
//   · La cámara se adelanta un poco hacia donde caminas (más si corres) y se acerca en interiores y en combate.
//   · Golpes: el mundo se congela un instante (2-5 fotogramas) y la cámara da un tirón hacia el golpe.
//   · Los ojos se adaptan: al entrar en una cueva todo se ve más oscuro y se aclara poco a poco; al salir al sol, deslumbra.
//   · Al aparecer un jefe: barras de cine, la cámara viaja hasta él, enseña su nombre y vuelve.
//  El desplazamiento se suma a la vista antes de calcular el ratón, así apuntar sigue siendo exacto.
// =====================================================================================
const CAM = { lx: 0, ly: 0, zf: 1, kx: 0, ky: 0, hs: 0, ax: 0, ay: 0, az: 1, adapt: 1, cine: null, bossP: null, last: 0 };
const camOn = () => typeof OPT === 'undefined' || !OPT.reduceMotion;
function camFoeCerca() { if (typeof FOES === 'undefined') return false; const p = S.player; for (const f of FOES) if (!f.pet && !f.ally && f.hp > 0 && Math.hypot(f.x - p.x, f.y - p.y) < 7 * T) return true; return false; }
function camLuz() { // cuánta luz ven los ojos (0 oscuro … 1 pleno sol)
  const cueva = typeof WX !== 'undefined' ? WX.cave || 0 : 0, capa = typeof layerHere === 'function' && layerHere() ? 1 : 0, techo = typeof indoorRegion === 'function' && indoorRegion() ? 0.35 : 0;
  return clamp(daylight() * (1 - Math.max(cueva, capa, techo) * 0.85), 0, 1);
}
// Al empezar cada fotograma se quita lo sumado en el anterior; tras mover la cámara (antes de leer el ratón) se vuelve a sumar
{ const f0 = frame; frame = now => {
  view.x -= CAM.ax; view.y -= CAM.ay; view.z /= CAM.az; CAM.ax = CAM.ay = 0; CAM.az = 1; CAM.hecho = false;
  if (CAM.hs > 0) { const d = Math.min(0.05, (now - (CAM.last || now)) / 1000); CAM.hs -= d; lastT = now; } // congelado: el mundo no avanza este fotograma
  CAM.last = now; return f0(now);
}; }
{ const u0 = updateHover; updateHover = () => {
  try { if (!CAM.hecho && S && S.player && camOn() && (!ui.open || ui.open === 'inv')) { CAM.hecho = true; // una vez por fotograma (también se llama al mover el ratón)
    const now = performance.now() / 1000, dt = Math.min(0.05, CAM.t0 ? now - CAM.t0 : 0.016); CAM.t0 = now;
    // adelanto
    const mv = pmove.moving && !(P.swim === 2), sp = pmove.sprint ? 40 : 26, tx = mv ? Math.cos(pmove.ang) * sp : 0, ty = mv ? Math.sin(pmove.ang) * sp * 0.75 : 0;
    CAM.lx += (tx - CAM.lx) * Math.min(1, dt * 1.8); CAM.ly += (ty - CAM.ly) * Math.min(1, dt * 1.8);
    // acercamiento
    const techo = typeof indoorRegion === 'function' && indoorRegion(), zt = techo ? 1.12 : camFoeCerca() ? 1.07 : 1; CAM.zf += (zt - CAM.zf) * Math.min(1, dt * 1.3);
    // tirón de los golpes (vuelve solo)
    CAM.kx *= Math.exp(-dt * 12); CAM.ky *= Math.exp(-dt * 12);
    // jefe: escena de cine
    if (typeof BOSS !== 'undefined' && BOSS && BOSS !== CAM.bossP && BOSS.D) CAM.cine = { f: BOSS, t: 0, n: BOSS.D.n || 'Jefe' };
    CAM.bossP = typeof BOSS !== 'undefined' ? BOSS : null;
    let cx = 0, cy = 0, cz = 1;
    if (CAM.cine) { const c = CAM.cine; c.t += dt; if (c.t > 4.2 || !c.f) CAM.cine = null; else {
      const e = c.t < 1.2 ? sstep(c.t / 1.2) : c.t < 2.8 ? 1 : 1 - sstep((c.t - 2.8) / 1.2), p = S.player; cx = (c.f.x - p.x) * e; cy = (c.f.y - p.y) * e; cz = 1 + 0.12 * e; } }
    CAM.ax = CAM.lx + CAM.kx + cx; CAM.ay = CAM.ly + CAM.ky + cy; CAM.az = CAM.zf * cz;
    view.x += CAM.ax; view.y += CAM.ay; view.z *= CAM.az;
  } } catch (e) { console.warn(e); }
  return u0();
}; }
const sstep = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
// Golpes: congelar un instante y tirón hacia el golpe
{ const d0 = damageFoe; damageFoe = (f, dmg, el, src) => {
  const hp0 = f.hp; const r = d0(f, dmg, el, src);
  try { if (camOn() && S && f.hp < hp0) { const p = S.player, d = Math.hypot(f.x - p.x, f.y - p.y), mele = P.swing > 0 && d < 3 * T, muere = f.hp <= 0;
    if (mele || (muere && d < 10 * T)) { CAM.hs = Math.max(CAM.hs, muere ? 0.085 : Math.min(0.07, 0.035 + dmg / 500)); const a = Math.atan2(f.y - p.y, f.x - p.x), fu = muere ? 5 : 3; CAM.kx += Math.cos(a) * fu; CAM.ky += Math.sin(a) * fu; } } } catch (e) { }
  return r;
}; }
{ const h0 = hitPlayer; hitPlayer = (dmg, ...a) => { const hp0 = S && S.pc ? S.pc.hp : 0, r = h0(dmg, ...a);
  try { if (camOn() && S && S.pc && S.pc.hp < hp0) { CAM.hs = Math.max(CAM.hs, 0.06); const an = Math.random() * 6.28; CAM.kx += Math.cos(an) * 4; CAM.ky += Math.sin(an) * 4; } } catch (e) { }
  return r; }; }
// Explosiones: tirón (la onda que dobla la hierba está en render/vida-mundo.js)
{ const e0 = explode; explode = (x, y, r, ...a) => { const res = e0(x, y, r, ...a); try { if (camOn() && S) { const p = S.player, d = Math.hypot(x - p.x, y - p.y); if (d < 14 * T) { const an = Math.atan2(p.y - y, p.x - x), fu = 7 * (1 - d / (14 * T)); CAM.kx += Math.cos(an) * fu; CAM.ky += Math.sin(an) * fu; } } } catch (e) { } return res; }; }
// Ojos que se adaptan, barras de cine y nombre del jefe (encima de todo el mundo)
let _camFont = null;
{ const r0 = render; render = fdt => { const res = r0(fdt);
  try { if (S && S.player && camOn() && cw > 2) {
    const now = performance.now() / 1000, dt = Math.min(0.05, CAM.t1 ? now - CAM.t1 : 0.016); CAM.t1 = now;
    const luz = camLuz(); CAM.adapt += (luz - CAM.adapt) * Math.min(1, dt * (luz < CAM.adapt ? 0.45 : 0.9)); // a la oscuridad cuesta más acostumbrarse
    ctx.setTransform(1, 0, 0, 1, 0, 0); const W = cv.width, H = cv.height;
    if (CAM.adapt - luz > 0.03) { ctx.fillStyle = `rgba(0,0,6,${Math.min(0.6, (CAM.adapt - luz) * 0.9).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
    else if (luz - CAM.adapt > 0.03) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,248,230,${Math.min(0.55, (luz - CAM.adapt) * 0.9).toFixed(3)})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
    if (CAM.cine) { const c = CAM.cine, e = c.t < 0.5 ? sstep(c.t / 0.5) : c.t > 3.7 ? 1 - sstep((c.t - 3.7) / 0.5) : 1, bh = Math.round(H * 0.11 * e);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
      if (c.t > 1.1 && c.t < 3.9) { const a = Math.min(1, (c.t - 1.1) / 0.4, (3.9 - c.t) / 0.4); _camFont = _camFont || getComputedStyle(document.body).fontFamily || 'monospace';
        const fs = Math.round(Math.min(W / 18, 46 * dpr)); ctx.font = `bold ${fs}px ${_camFont}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.globalAlpha = a; ctx.fillStyle = '#000'; ctx.fillText(c.n.toUpperCase(), W / 2 + 3 * dpr, H - bh / 2 - H * 0.16 + 3 * dpr); ctx.fillStyle = '#ffcf6a'; ctx.fillText(c.n.toUpperCase(), W / 2, H - bh / 2 - H * 0.16);
        ctx.font = `${Math.round(fs * 0.4)}px ${_camFont}`; ctx.fillStyle = '#e8d8c0'; ctx.fillText('— JEFE —', W / 2, H - bh / 2 - H * 0.16 - fs * 0.85); ctx.globalAlpha = 1; } }
  } } catch (e) { console.warn(e); }
  return res; }; }
