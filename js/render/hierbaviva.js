'use strict';
// =====================================================================================
//  Hierba viva: los pastos, arbustos, flores y matas del suelo (sprites/suelo/) reaccionan a quien pasa.
//  Como en los juegos con hierba interactiva: cada planta es un «muelle» con amortiguación
//  (se dobla, se pasa un poco al volver y tiembla hasta quedarse quieta).
//   · Se doblan en curva, alejándose del que pasa: la base queda clavada y la punta se mueve más.
//   · Si pasas por el medio, se abren hacia los dos lados y se aplastan un poco bajo los pies.
//   · Al cruzar corriendo, un empujón en el sentido de la marcha y un temblor al salir.
//   · Lo aplastado vuelve despacio a su sitio; los arbustos son más duros que el pasto.
//   · De los arbustos saltan a veces hojitas del color del propio sprite.
//  No usa sprites nuevos: corta la imagen en filas de píxeles y mueve cada fila (sigue siendo pixel art nítido).
//  Reaccionan el jugador, los animales, los enemigos, las mascotas y los aldeanos. Se suma al viento de render/wind.js.
// =====================================================================================
const HV_PLANTA = /^(pasto|arbi|arbusto|matojo|planta|hierba|flor|flora)/;
const HV_DURO = /^(arbusto|arbi)/; // arbustos: se doblan menos y tiemblan más
const _hvEst = new WeakMap(); // planta → { th, w, sp, sw, sq, t }
const _hvEnt = { n: -1, L: [] }, _hvPrev = new WeakMap();
let _hvHojas = [];
// Quién está en el suelo cerca de la cámara (una vez por fotograma): { x, y: pies, r: medio ancho, vx, vy }
function hvEntidades() {
  const fn = typeof frameNo !== 'undefined' ? frameNo : 0; if (_hvEnt.n === fn) return _hvEnt.L;
  _hvEnt.n = fn; const L = _hvEnt.L = [], now = performance.now() / 1000;
  const vx0 = view.x, vy0 = view.y, W = cw / view.z / 2 + 80, H = ch / view.z / 2 + 80;
  const add = (o, x, y, r) => {
    if (Math.abs(x - vx0) > W || Math.abs(y - vy0) > H) return;
    let pv = _hvPrev.get(o), vx = 0, vy = 0;
    if (pv) { const d = now - pv.t; if (d > 0.0005 && d < 0.25) { vx = (x - pv.x) / d; vy = (y - pv.y) / d; pv.vx += (vx - pv.vx) * 0.5; pv.vy += (vy - pv.vy) * 0.5; } vx = pv.vx; vy = pv.vy; pv.x = x; pv.y = y; pv.t = now; }
    else _hvPrev.set(o, { x, y, t: now, vx: 0, vy: 0 });
    L.push({ x, y, r, vx, vy });
  };
  if (S && S.player && !((typeof P !== 'undefined' && P.z) > 4)) add(S.player, S.player.x, S.player.y + 12, 7);
  if (typeof ANIMALS !== 'undefined') for (const a of ANIMALS) { const sp = SPECIES[a.sp]; if (!sp || sp.fly || sp.aq) continue; const vs = typeof animVS === 'function' ? animVS(sp) : 1; add(a, a.x, a.y + sp.s * 0.3 * vs, Math.max(4, sp.s * vs * 0.4)); }
  if (typeof FOES !== 'undefined') for (const f of FOES) { const D = f.D; if (!D || D.fly) continue; add(f, f.x, f.y + D.s * 0.3, Math.max(4, D.s * 0.4)); }
  for (const pt of (S && S.pets) || []) if (!pt.ride) add(pt, pt.x, pt.y + 6, 6);
  for (const n of (S && S.npcs) || []) add(n, n.x, n.y + 8, 6);
  if (typeof _folkVis !== 'undefined') for (const n of _folkVis) add(n, n.x, n.y + 10, 6);
  return L;
}
// Un color del propio sprite (para las hojitas que saltan)
function hvColor(im) {
  if (im.__hvc) return im.__hvc; const L = [];
  try { const c = mkCanvas(im.width, im.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height).data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const l = d[i] + d[i + 1] + d[i + 2]; if (l > 120 && l < 620) L.push(`rgb(${d[i]},${d[i + 1]},${d[i + 2]})`); } } catch (e) { }
  return (im.__hvc = L.length ? L : ['#5a8a3a', '#7aaa4a']);
}
// Avanza el muelle de una planta y dice cómo dibujarla (o null si está quieta)
function hvPaso(o) {
  if (OPT.reduceMotion || OPT.decor === false || !HV_PLANTA.test(o.cat || '')) return null;
  let s = _hvEst.get(o); const now = performance.now() / 1000;
  const bx = o.px + o.w / 2, by = o.py + (o.oy || 0), duro = HV_DURO.test(o.cat), L = duro ? Math.min(o.h * 0.2, 4.5) : Math.min(o.h * 0.55, 11);
  let tTh = 0, tSp = 0, tSq = 0, imp = 0, toca = false;
  for (const e of hvEntidades()) {
    const dx = bx - e.x, hw = o.w / 2 + e.r; if (Math.abs(dx) >= hw) continue;
    const dy = e.y - (by - 2), fv = 1 - Math.abs(dy) / (9 + Math.min(o.h, 20) * 0.25); if (fv <= 0) continue;
    const fh = 1 - Math.abs(dx) / hw, f = fh * fv, cen = Math.max(0, 1 - Math.abs(dx) / (o.w * 0.3 + 2)) * fv; toca = true;
    const dir = Math.abs(dx) > 1.5 ? Math.sign(dx) : (Math.abs(e.vx) > 5 ? Math.sign(e.vx) : (o.seed < 0.5 ? -1 : 1));
    tTh += dir * f * L * (1 - cen * 0.55) + clamp(e.vx * 0.025, -L * 0.5, L * 0.5) * f; // se aparta y lo arrastra un poco la marcha
    tSp = Math.max(tSp, cen * L * 0.75); // se abre por el medio
    tSq = Math.max(tSq, Math.pow(f, 1.4) * (duro ? 0.07 : 0.28)); // se aplasta bajo los pies
    imp += (e.vx * (duro ? 2.6 : 2) + Math.abs(e.vy) * dir * (duro ? 1.6 : 1.1)) * f; // empujón al cruzar
  }
  if (typeof HV_ONDAS !== 'undefined') for (const w of HV_ONDAS) { // onda de una explosión: la hierba se tumba en círculo al pasar el frente
    const d = Math.hypot(bx - w.x, by - w.y), fr = w.t * 240, alc = w.r * 3; if (d > alc || Math.abs(d - fr) > 16) continue;
    const f = (1 - d / alc) * (1 - Math.abs(d - fr) / 16); toca = true; imp += Math.sign(bx - w.x || 1) * 900 * f; tSq = Math.max(tSq, f * 0.3); }
  if (!s) { if (!toca) return null; s = { th: 0, w: 0, sp: 0, sw: 0, sq: 0, t: now }; _hvEst.set(o, s); }
  let dt = Math.min(0.05, now - s.t); s.t = now; if (dt <= 0) dt = 0.016;
  tTh = clamp(tTh, -L * 1.2, L * 1.2);
  const K = duro ? 190 : 120, C = duro ? 8 : 6.5, n = Math.ceil(dt / 0.012), h = dt / n;
  for (let i = 0; i < n; i++) { // muelle con amortiguación (pasa un poco de largo y tiembla al soltarse)
    s.w += (K * (tTh - s.th) - C * s.w + imp) * h; s.th += s.w * h;
    s.sw += (K * (tSp - s.sp) - C * 1.3 * s.sw) * h; s.sp += s.sw * h;
  }
  const lim = o.h * 0.65; if (Math.abs(s.th) > lim) { s.th = Math.sign(s.th) * lim; s.w *= 0.5; }
  if (s.sp < 0) { s.sp *= 0.5; }
  s.sq += (tSq - s.sq) * Math.min(1, dt * (tSq > s.sq ? 16 : 3.5)); // se aplasta rápido, se levanta despacio
  // hojitas de los arbustos (y alguna brizna del pasto) al pasar con fuerza
  if (toca && Math.abs(imp) > 90 && _hvHojas.length < 70 && Math.random() < dt * (duro ? 5 : 1.6) * Math.min(3, Math.abs(imp) / 160)) {
    const cs = hvColor(o.im), m = 1 + (Math.random() * 2 | 0);
    for (let i = 0; i < m; i++) _hvHojas.push({ x: bx + (Math.random() - 0.5) * o.w * 0.8, y: by, z: o.h * (0.45 + Math.random() * 0.5), vx: (Math.random() - 0.5) * 30 + Math.sign(imp) * 18, vz: 20 + Math.random() * 25, vy: (Math.random() - 0.5) * 8, t: 0, vida: 0.9 + Math.random() * 0.8, c: cs[(Math.random() * cs.length) | 0], f: Math.random() * 6 });
  }
  if (!toca && Math.abs(s.th) < 0.04 && Math.abs(s.w) < 0.08 && s.sp < 0.04 && Math.abs(s.sw) < 0.08 && s.sq < 0.006) { _hvEst.delete(o); return null; }
  return s;
}
// Dibujo doblado: la imagen en filas de píxeles; cada fila se corre según su altura (la punta más, la base nada)
{ const g0 = gdPut; gdPut = (ctx, o, sinSombra) => {
  const s = hvPaso(o); if (!s) return g0(ctx, o, sinSombra);
  if (!sinSombra) gdSombras(ctx, [o]);
  const im = o.flip ? gdEspejo(o.im) : o.im, H = im.height, W = im.width, rh = o.h / H, pxw = o.w / W;
  const x = Math.round(o.px), y = Math.round(o.py - o.h + (o.oy || 0)), bx = x + o.w / 2, by = y + o.h;
  const viento = o.sw && typeof windSway === 'function' ? windSway(o.seed, o.sw) : 0, D = viento + s.th;
  const baja = 1 - Math.min(0.3, 0.45 * (D / o.h) * (D / o.h)) - s.sq, ancho = 1 + s.sq * 0.45, sp = Math.max(0, s.sp); // doblada queda más baja; aplastada, más ancha
  const half = Math.floor(W / 2), wl = half * pxw * ancho, wr = (W - half) * pxw * ancho, rr = rh * baja;
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.save(); ctx.translate(bx, by);
  for (let r = 0; r < H; r++) {
    const t = (H - r - 0.5) / H, cu = Math.pow(t, 1.7), off = D * cu, ab = sp * cu * 0.9 + sp * 0.15 * t; // curva: la base no se mueve
    const q = v => Math.round(v / pxw) * pxw, Y = -(H - r) * rr, hh = rr + 0.05;
    if (ab < 0.4) ctx.drawImage(im, 0, r, W, 1, q(off) - wl, Y, wl + wr, hh);
    else { ctx.drawImage(im, 0, r, half, 1, q(off - ab) - wl, Y, wl, hh); ctx.drawImage(im, half, r, W - half, 1, q(off + ab), Y, wr, hh); } // se abre hacia los dos lados
  }
  ctx.restore(); ctx.imageSmoothingEnabled = sm;
}; }
// Hojitas: suben un poco, caen girando y se posan en el suelo, por encima de todo lo demás del suelo
function hvHojasDibujar(dc) {
  if (!_hvHojas.length) return; const now = performance.now() / 1000, dt = Math.min(0.05, now - (hvHojasDibujar.t || now)); hvHojasDibujar.t = now;
  const out = [];
  for (const h of _hvHojas) {
    h.t += dt; if (h.t > h.vida + 0.6) continue; out.push(h);
    if (h.z > 0) { h.vz -= 60 * dt; h.vz = Math.max(h.vz, -14); h.z = Math.max(0, h.z + h.vz * dt); h.x += (h.vx + Math.sin(h.t * 7 + h.f) * 12) * dt; h.y += h.vy * dt; h.vx *= 1 - dt * 1.5; }
    const a = h.t > h.vida ? 1 - (h.t - h.vida) / 0.6 : 1; dc.globalAlpha = a; dc.fillStyle = h.c;
    const big = Math.sin(h.t * 9 + h.f) > 0 ? 2 : 1.6; dc.fillRect(Math.round(h.x), Math.round(h.y - h.z), big, big === 2 ? 1.6 : 2);
  }
  dc.globalAlpha = 1; _hvHojas = out;
}
if (typeof treeExtras === 'function') { const t0 = treeExtras; treeExtras = (items, dc, x0, y0, x1, y1, front, pty) => { t0(items, dc, x0, y0, x1, y1, front, pty); if (front && _hvHojas.length) items.push([1e9, () => hvHojasDibujar(dc)]); }; }
// Al cambiar de mundo no queda nada a medio mover
if (typeof worldReset === 'function') { const w0 = worldReset; worldReset = (...a) => { _hvHojas = []; return w0(...a); }; }
