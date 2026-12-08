'use strict';
// =====================================================================================
//  Portada viva: detrás del menú se ve un mundo del juego de verdad (árboles, agua, hierba, clima, sombras),
//  con una cámara que planea despacio y gira con suavidad, como un dron. Encima, un velo rojizo para que
//  se adivine sin robar protagonismo al menú (la paleta del juego manda).
//   · Si tienes un mundo abierto se ve ese mundo; si no, uno de paso con semilla al azar que NUNCA se guarda
//     (solo existe mientras estás en la portada; al entrar en un mundo se borra).
//   · Partículas de la portada: brasas de píxeles que esquivan el ratón, chispas al moverlo, y cada botón
//     suelta las suyas al pasar por encima (lo que hace ese botón: hojas, señales, engranajes, teclas…).
//     Mantén pulsado en un hueco vacío para reunir chispas y suéltalas de golpe.
//   Opciones → Efectos → «Mundo de fondo en el menú» lo apaga.
// =====================================================================================
const PANO = { on: false, S: null, t: 0, ang: Math.random() * 6.28, last: 0, saved: null, fail: 0, real: false };
function panoMundo() {
  if (S) { PANO.S = null; return S; } // mundo abierto: ese (y la portada de paso se descarta: su terreno ya no está en memoria)
  if (!PANO.S) {
    try { newGame({ seed: ((Math.random() * 2e9) | 0) || 7 }, { name: 'Portada', sandbox: true }); PANO.S = S; const dl = (S.gen && S.gen.dayLen) || DAY_LEN; S.time = dl * 0.32; }
    catch (e) { console.warn('portada', e); PANO.fail = 99; }
    finally { S = null; }
    if (typeof WX !== 'undefined') { WX.type = 'clear'; WX.int = 0; WX.cave = 0; }
  }
  return PANO.S;
}
function panoOn(W) {
  PANO.on = true; PANO.real = W !== PANO.S; PANO.saved = { x: view.x, y: view.y, z: view.z };
  view.x = W.player.x; view.y = W.player.y; PANO.t = 0;
  document.documentElement.classList.add('pano');
}
function panoOff() {
  PANO.on = false; document.documentElement.classList.remove('pano');
  if (PANO.saved) { view.z = PANO.saved.z; if (S && S.player) { view.x = S.player.x; view.y = S.player.y; } }
}
// Cámara de dron: el rumbo cambia con ondas lentas (nunca de golpe) y se aparta del agua con un giro suave
function panoCamara(dt) {
  PANO.t += dt; const t = PANO.t;
  let giro = Math.sin(t * 0.11) * 0.22 + Math.sin(t * 0.037 + 1.3) * 0.14;
  const ax = view.x + Math.cos(PANO.ang) * 7 * T, ay = view.y + Math.sin(PANO.ang) * 7 * T, g = GI[gnd(Math.floor(ax / T), Math.floor(ay / T))];
  if (g && g.liquid) giro += 0.55; // agua delante: vira poco a poco
  PANO.ang += giro * dt;
  const v = 26 * Math.min(1, t / 2.5); // arranca suave
  view.x += Math.cos(PANO.ang) * v * dt; view.y += Math.sin(PANO.ang) * v * dt;
  view.z = 1.12 + Math.sin(t * 0.045) * 0.1;
}
function panoTick(now) {
  requestAnimationFrame(panoTick);
  const dt = Math.max(0, Math.min(0.1, (now - (PANO.last || now)) / 1000)); PANO.last = now;
  const tt = $('mTitle'), want = ui.open === 'title' && tt && !tt.hidden && OPT.pano !== false && !document.hidden && PANO.fail < 5;
  if (!want) { if (PANO.on) panoOff(); if (S && PANO.S) PANO.S = null; return; }
  const W = panoMundo(); if (!W) return;
  if (!PANO.on || (W !== PANO.S) !== PANO.real) panoOn(W);
  const keep = S; S = W;
  try { panoCamara(dt); chunkMaintenance(view.x, view.y, Math.ceil(Math.max(cw, ch) / view.z / T / CS / 2) + 1, dt); render(dt); PANO.fail = 0; }
  catch (e) { PANO.fail++; console.warn('portada', e); if (PANO.fail >= 5) panoOff(); }
  finally { S = keep; }
}
requestAnimationFrame(panoTick);
// En la portada no se dibuja al personaje ni el cursor del mundo
{ const d0 = drawPlayer; drawPlayer = (...a) => { if (PANO.on) return; return d0(...a); }; }
OPT.pano = OPT.pano ?? true;

// ---------- Partículas de la portada ----------
// Todo en cuadrados de píxeles (sin difuminados): brasas, chispas del ratón, ráfagas temáticas de cada botón.
const HBP = { P: [], hov: null, hovT: 0, hold: 0, down: false, mx: -999, my: -999, pmx: -999, pmy: -999, hint: !localStorage.getItem('tc-hb-hint') };
const HBP_THEMES = {
  cont: { c: ['#ffb04a', '#ff7a2a', '#ffe08a'], k: 'fuego' },          // continuar: fuego del núcleo
  single: { c: ['#6abf4a', '#3a8a32', '#a8d878', '#8a5a32'], k: 'hoja' }, // un jugador: hojas y madera del mundo
  multi: { c: ['#7cc4ff', '#4a8ae8', '#c8e8ff'], k: 'senal' },          // multijugador: señales que viajan
  opts: { c: ['#e8c890', '#b8945a', '#fff2d0'], k: 'engranaje' },       // opciones: dientes de engranaje
  guide: { c: ['#fff2d0', '#e8c890'], k: 'tecla' },                    // cómo se juega: las teclas, flotando
  acc: { c: ['#ffd34a', '#e8c890', '#fff'], k: 'brillo' },             // cuenta: destellos dorados
  chars: { c: ['#ff8aa8', '#ffd34a'], k: 'brillo' },
};
const HBP_KEYS = ['W', 'A', 'S', 'D', 'E', 'F', 'B', 'M', 'Q', '␣', '1', '2', '3'];
function hbTheme(el) {
  const mm = el.dataset.mm, hm = el.dataset.hm || '', pf = el.dataset.pf || '';
  if (hm.startsWith('cont')) return 'cont'; if (mm === 'single') return 'single'; if (mm === 'multi') return 'multi'; if (mm === 'opts') return 'opts';
  if (hm === 'guide') return 'guide'; if (mm === 'acc') return 'acc'; if (hm === 'chars' || pf) return 'chars'; return 'cont';
}
function hbAdd(o) { if (HBP.P.length > 700) HBP.P.splice(0, HBP.P.length - 700); HBP.P.push(o); return o; }
function hbBurst(x, y, n, cols, sp = 160) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = sp * (0.3 + Math.random() * 0.7); hbAdd({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, g: 160, life: 0.6 + Math.random() * 0.6, t: 0, s: 2 + (Math.random() * 2 | 0) * 2, c: cols[(Math.random() * cols.length) | 0], k: 'chispa' }); } }
function hbEmitHover(dt) {
  const h = HBP.hov; if (!h || !h.el.isConnected) { HBP.hov = null; return; }
  const r = h.el.getBoundingClientRect(), th = HBP_THEMES[h.th], c = () => th.c[(Math.random() * th.c.length) | 0];
  HBP.hovT += dt; const rate = h.th === 'guide' ? 3 : h.th === 'multi' ? 6 : 14;
  while (HBP.hovT > 1 / rate) { HBP.hovT -= 1 / rate;
    // desde un borde al azar del botón
    const side = Math.random(), px = side < 0.5 ? r.left + Math.random() * r.width : (side < 0.75 ? r.left - 2 : r.right + 2), py = side < 0.25 ? r.top - 2 : side < 0.5 ? r.bottom + 2 : r.top + Math.random() * r.height;
    if (th.k === 'fuego') hbAdd({ x: px, y: py, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 50, g: -20, life: 1 + Math.random(), t: 0, s: 2 + (Math.random() * 2 | 0) * 2, c: c(), k: 'brasa' });
    else if (th.k === 'hoja') hbAdd({ x: px, y: r.top - 4, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 20, g: 30, life: 1.8, t: 0, s: 4, c: c(), k: 'hoja', ph: Math.random() * 6 });
    else if (th.k === 'senal') { const tx = r.left + Math.random() * r.width, ty = r.top + Math.random() * r.height; hbAdd({ x: px, y: py, x0: px, y0: py, x1: tx + (Math.random() - 0.5) * 220, y1: ty + (Math.random() - 0.5) * 120, life: 1.2, t: 0, s: 2, c: c(), k: 'senal' }); }
    else if (th.k === 'engranaje') { const cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = Math.max(r.width, r.height) * 0.6, a = Math.random() * 6.28; hbAdd({ cx, cy, R, a, va: 1.6, life: 1.4, t: 0, s: 2 + (Math.random() * 2 | 0) * 2, c: c(), k: 'orbita' }); }
    else if (th.k === 'tecla') hbAdd({ x: r.left + Math.random() * r.width, y: r.top - 6, vx: (Math.random() - 0.5) * 16, vy: -26 - Math.random() * 12, g: 0, life: 2.2, t: 0, s: 2, c: c(), k: 'tecla', ch: HBP_KEYS[(Math.random() * HBP_KEYS.length) | 0] });
    else hbAdd({ x: px, y: py, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, g: 0, life: 0.8, t: 0, s: 2, c: c(), k: 'estrella' });
  }
}
function homeBgPx() {
  cancelAnimationFrame(_hbRaf); let cv = $('homeBg'); if (!cv) { cv = document.createElement('canvas'); cv.id = 'homeBg'; $('mTitle').prepend(cv); }
  const g = cv.getContext('2d'); let last = performance.now();
  if (!HBP.P.length) for (let i = 0; i < 70; i++) hbAdd({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: 0, vy: -10 - Math.random() * 18, g: 0, life: 6 + Math.random() * 8, t: Math.random() * 5, s: 2 + (Math.random() < 0.3 ? 2 : 0), c: Math.random() < 0.3 ? '#ffd27a' : '#ff8a3a', k: 'brasa', amb: 1 });
  const step = now => {
    if (!cv.isConnected) { _hbRaf = 0; return; } if (ui.open !== 'title') { _hbRaf = 0; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (cv.width !== cv.clientWidth || cv.height !== cv.clientHeight) { cv.width = cv.clientWidth; cv.height = cv.clientHeight; }
    const W = cv.width, H = cv.height; g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;
    // resplandor de fragua abajo (sin el mundo de fondo se ve más; con él, apenas)
    const glow = g.createRadialGradient(W / 2, H * 1.05, 10, W / 2, H * 1.05, H * 0.9); glow.addColorStop(0, `rgba(255,120,40,${PANO.on ? 0.12 : 0.22})`); glow.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    // brasas de ambiente que nunca se acaban
    let amb = 0; for (const p of HBP.P) if (p.amb) amb++;
    for (; amb < 70; amb++) hbAdd({ x: Math.random() * W, y: H + 6, vx: 0, vy: -10 - Math.random() * 18, g: 0, life: 8 + Math.random() * 8, t: 0, s: 2 + (Math.random() < 0.3 ? 2 : 0), c: Math.random() < 0.3 ? '#ffd27a' : '#ff8a3a', k: 'brasa', amb: 1 });
    // estela del ratón: al moverlo rápido suelta chispas
    const mv = Math.hypot(HBP.mx - HBP.pmx, HBP.my - HBP.pmy); if (HBP.pmx > -900 && mv > 6 && !HBP.hov) for (let i = 0; i < Math.min(3, mv / 12); i++) hbAdd({ x: HBP.mx, y: HBP.my, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 50, g: 60, life: 0.45, t: 0, s: 2, c: Math.random() < 0.5 ? '#ffd27a' : '#ff9a3a', k: 'chispa' });
    HBP.pmx = HBP.mx; HBP.pmy = HBP.my;
    hbEmitHover(dt);
    // mantener pulsado: remolino que reúne las chispas
    if (HBP.down) HBP.hold = Math.min(3, HBP.hold + dt);
    for (let i = HBP.P.length - 1; i >= 0; i--) { const p = HBP.P[i]; p.t += dt;
      if (p.t >= p.life || (p.amb && p.y < -10)) { HBP.P.splice(i, 1); continue; }
      if (p.k === 'senal') { const k = p.t / p.life, e = k * k * (3 - 2 * k); p.x = p.x0 + (p.x1 - p.x0) * e; p.y = p.y0 + (p.y1 - p.y0) * e - Math.sin(k * Math.PI) * 30; }
      else if (p.k === 'orbita') { p.a += p.va * dt; const R = p.R * (1 + p.t * 0.2); p.x = p.cx + Math.cos(p.a) * R; p.y = p.cy + Math.sin(p.a) * R * 0.45; }
      else {
        if (p.k === 'hoja') p.vx = Math.sin(p.t * 4 + p.ph) * 26;
        if (p.amb) p.vx = Math.sin(p.t * 0.7 + p.y * 0.01) * 8;
        const dx = p.x - HBP.mx, dy = p.y - HBP.my, d = Math.hypot(dx, dy) || 1;
        if (HBP.down && d < 380) { const f = (380 - d) / 380 * 520 * dt; p.vx -= dx / d * f; p.vy -= dy / d * f; p.vx += -dy / d * f * 0.6; p.vy += dx / d * f * 0.6; p.vx *= 0.96; p.vy *= 0.96; if (p.amb) p.life += dt; }
        else if (d < 110 && p.amb) { p.x += dx / d * (110 - d) * 2.5 * dt; p.y += dy / d * (110 - d) * 2.5 * dt; } // las brasas se apartan del ratón
        p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      }
      const k = p.t / p.life, a = p.amb ? Math.min(1, (H - p.y) / (H * 0.3)) * (0.35 + 0.35 * Math.sin(now / 500 + p.x) ** 2) : Math.min(1, (1 - k) * 2.2);
      const X = Math.round(p.x / 2) * 2, Y = Math.round(p.y / 2) * 2, s = p.s;
      if (p.k === 'tecla') { // tecla de píxeles: marco y letra (lo que se pulsa en el juego)
        g.globalAlpha = a * 0.9; g.fillStyle = '#1a120c'; g.fillRect(X - 7, Y - 7, 14, 14); g.fillStyle = p.c; g.fillRect(X - 7, Y - 7, 14, 2); g.fillRect(X - 7, Y + 5, 14, 2); g.fillRect(X - 7, Y - 7, 2, 14); g.fillRect(X + 5, Y - 7, 2, 14);
        g.font = 'bold 9px "Taller Pixel","Chakra Petch",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.ch, X, Y + 1); continue; }
      g.globalAlpha = a * 0.25; g.fillStyle = p.c; g.fillRect(X - s, Y - s, s * 3, s * 3);    // halo cuadrado
      g.globalAlpha = a; g.fillRect(X, Y, s, s);                                                 // núcleo
      if (p.k === 'estrella' || p.k === 'orbita') { g.fillRect(X - s, Y + s / 2 - 1, s * 3, 2); g.fillRect(X + s / 2 - 1, Y - s, 2, s * 3); }
    }
    g.globalAlpha = 1;
    // carga del remolino
    if (HBP.down && HBP.hold > 0.15) { const r = 10 + HBP.hold * 14; g.fillStyle = '#ffd27a'; g.globalAlpha = 0.5; for (let i = 0; i < 16; i++) { const an = i / 16 * 6.28 + now / 300; g.fillRect(Math.round(HBP.mx + Math.cos(an) * r) - 1, Math.round(HBP.my + Math.sin(an) * r) - 1, 3, 3); } g.globalAlpha = 1; }
    // pista (una vez): qué se puede hacer con las chispas
    if (HBP.hint && document.querySelector('.home2')) { g.font = '12px "Taller Pixel","Chakra Petch",monospace'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.globalAlpha = 0.55 + 0.25 * Math.sin(now / 600); g.fillStyle = '#e8c890'; g.fillText('Mantén pulsado en un hueco vacío para reunir chispas · suelta para lanzarlas', W / 2, H - 14); g.globalAlpha = 1; }
    _hbRaf = requestAnimationFrame(step);
  };
  _hbRaf = requestAnimationFrame(step);
}
homeBg = homeBgPx; if (_hbRaf || ui.open === 'title') homeBg(); // sustituye al fondo antiguo si ya estaba en marcha
{ const T0 = $('mTitle');
  T0.addEventListener('mousemove', e => { HBP.mx = e.clientX; HBP.my = e.clientY; });
  T0.addEventListener('mouseleave', () => { HBP.mx = HBP.my = -999; HBP.pmx = -999; HBP.down = false; });
  T0.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest('[data-mm],[data-hm],[data-pf]'); if (!el) { HBP.hov = null; return; } if (!HBP.hov || HBP.hov.el !== el) { HBP.hov = { el, th: hbTheme(el) }; HBP.hovT = 0; } });
  T0.addEventListener('mousedown', e => { const el = e.target.closest && e.target.closest('button,a,input,select,textarea,[role=button],.hpn,.hplq,canvas.chav');
    if (el) { const th = el.closest('[data-mm],[data-hm],[data-pf]'); hbBurst(e.clientX, e.clientY, 16, th ? HBP_THEMES[hbTheme(th)].c : ['#ffd27a', '#ff8a3a']); return; }
    HBP.down = true; HBP.hold = 0; });
  addEventListener('mouseup', e => { if (!HBP.down) return; HBP.down = false;
    if (HBP.hold > 0.3) { // ¡suelta! las chispas reunidas salen disparadas
      for (const p of HBP.P) { const dx = p.x - HBP.mx, dy = p.y - HBP.my, d = Math.hypot(dx, dy) || 1; if (d < 260) { const f = (260 - d) * 4 * (0.6 + HBP.hold * 0.4); p.vx = dx / d * f; p.vy = dy / d * f; } }
      hbBurst(HBP.mx, HBP.my, 20 + (HBP.hold * 20 | 0), ['#fff2d0', '#ffd27a', '#ff8a3a'], 260 + HBP.hold * 80);
      if (HBP.hint) { HBP.hint = false; try { localStorage.setItem('tc-hb-hint', '1'); } catch (er) { } }
    } HBP.hold = 0; });
}
