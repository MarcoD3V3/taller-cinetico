'use strict';
// =====================================================================================
//  Trollcito: tu personaje bajito y rechoncho, con cabeza grande (se le ve bien la cara), orejas puntiagudas,
//  nariz gorda, colmillitos y brazos grandes con manos enormes. Pintado píxel a píxel (1 píxel = 1 unidad
//  del mundo, la misma rejilla que el suelo y las rocas) con la paleta de los árboles: 5 tonos por color,
//  sombras azuladas, luces amarillentas y luz desde arriba a la izquierda, y contorno oscuro.
//  Mira de verdad hacia donde va: de frente, de espaldas y de lado (la izquierda es la derecha en espejo).
//  Animaciones por dirección: quieto respirando (4 cuadros), caminar (8 cuadros: piernas, brazos y cuerpo)
//  y golpe (6 cuadros). Los colores salen de tu personalización: piel, pelo y peinado, barba, ojos, camisa,
//  pantalón, zapatos, armadura, guantes, capa y complexión. Se regenera solo al cambiar algo de eso.
//  TROLL_ON = false vuelve al personaje de antes.
// =====================================================================================
let TROLL_ON = true;
const TR_W = 44, TR_H = 48, TR_CX = 22, TR_SUELO = 45, TR_FR = { q: 4, w: 8, a: 6 };
const _trHojas = new Map();
// Rampa de 5 tonos con la regla de los árboles
function trRampa(col) {
  const b = typeof col === 'string' ? hexRGB(toHex(col)) : col, mix = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t), osc = (a, f) => a.map(v => v * (1 - f)), cla = (a, f) => a.map(v => v + (255 - v) * f);
  return [mix(osc(b, 0.62), [12, 26, 48], 0.35), mix(osc(b, 0.3), [22, 48, 74], 0.22), b, cla(b, 0.18), mix(cla(b, 0.38), [244, 240, 160], 0.35)]
    .map(c => (255 << 24 | Math.round(Math.max(0, Math.min(255, c[2]))) << 16 | Math.round(Math.max(0, Math.min(255, c[1]))) << 8 | Math.round(Math.max(0, Math.min(255, c[0])))) >>> 0);
}
const TR_L = (() => { const v = [-0.55, -0.75, 0.62], n = Math.hypot(...v); return v.map(x => x / n); })();
// Lienzo de un cuadro con utilidades de dibujo con volumen
function trLienzo() {
  const cv = mkCanvas(TR_W, TR_H), g = cv.getContext('2d', { willReadFrequently: true }), img = g.createImageData(TR_W, TR_H), u = new Uint32Array(img.data.buffer);
  const put = (x, y, p) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < TR_W && y < TR_H) u[y * TR_W + x] = p; };
  // Forma con luz: dentro(x, y) y normal(x, y) → [nx, ny] (largo ≤ 1). Borde de la propia pieza: tono oscuro abajo/derecha
  const forma = (x0, y0, x1, y1, dentro, normal, R, dim = 0, sinBorde = false) => {
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(TR_W - 1, Math.ceil(x1)); y1 = Math.min(TR_H - 1, Math.ceil(y1));
    const w = x1 - x0 + 1, h = y1 - y0 + 1; if (w <= 0 || h <= 0) return; const m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (dentro(x0 + x + 0.5, y0 + y + 0.5)) m[y * w + x] = 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!m[y * w + x]) continue;
      const X = x0 + x + 0.5, Y = y0 + y + 0.5, [nx, ny] = normal(X, Y), nn = Math.min(1, nx * nx + ny * ny), nz = Math.sqrt(1 - nn);
      let l = nx * TR_L[0] + ny * TR_L[1] + nz * TR_L[2] - dim, t = l > 0.8 ? 4 : l > 0.52 ? 3 : l > 0.18 ? 2 : l > -0.2 ? 1 : 0;
      if (!sinBorde) { const fuera = (a, b) => a < 0 || b < 0 || a >= w || b >= h || !m[b * w + a]; if ((fuera(x + 1, y) || fuera(x, y + 1)) && t > 0) t = Math.min(t, nx + ny > 0.2 ? 0 : 1); }
      put(x0 + x, y0 + y, R[t]); }
  };
  const bola = (cx, cy, rx, ry, R, dim, sb) => forma(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, (x, y) => [(x - cx) / rx, (y - cy) / ry], R, dim, sb);
  // Cápsula (brazos, piernas): de (ax, ay) a (bx, by) con grosor r; col(t) elige la rampa a lo largo (manga → piel)
  const capsula = (ax, ay, bx, by, r, R, dim, col) => {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, tt = (x, y) => Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2));
    const dentro = (x, y) => { const t = tt(x, y); return (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2 <= r * r; };
    const normal = (x, y) => { const t = tt(x, y); return [(x - ax - dx * t) / r, (y - ay - dy * t) / r]; };
    if (!col) return forma(Math.min(ax, bx) - r - 1, Math.min(ay, by) - r - 1, Math.max(ax, bx) + r + 1, Math.max(ay, by) + r + 1, dentro, normal, R, dim);
    for (const [a, b, RR] of col) forma(Math.min(ax, bx) - r - 1, Math.min(ay, by) - r - 1, Math.max(ax, bx) + r + 1, Math.max(ay, by) + r + 1, (x, y) => { const t = tt(x, y); return t >= a && t <= b && dentro(x, y); }, normal, RR, dim);
  };
  const tri = (pts, R, dim) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), cx = (xs[0] + xs[1] + xs[2]) / 3, cy = (ys[0] + ys[1] + ys[2]) / 3, sz = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + 0.5;
    const s = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    forma(Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1, (x, y) => { const a = s(pts[0], pts[1], x, y), b = s(pts[1], pts[2], x, y), c = s(pts[2], pts[0], x, y); return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0); }, (x, y) => [(x - cx) / sz * 0.8, (y - cy) / sz * 0.8], R, dim); };
  const acabar = () => { g.putImageData(img, 0, 0); if (typeof animOutline === 'function') animOutline(g, TR_W, TR_H); return cv; };
  return { put, forma, bola, capsula, tri, acabar };
}
// Colores del trollcito a partir de la personalización (y el equipo: armadura, guantes, capa, disfraz)
function trColores(look, equip) {
  const sp0 = avatarSpec(look, equip), cs = sp0.costume, sp = cs ? { ...sp0, shirt: cs.shirt, pants: cs.pants, shoes: cs.shoes, chest: null, helm: null, legs: null, feet: null } : sp0;
  const c = v => (v && v.c) || v;
  return { piel: sp.skin, pelo: sp.hair, ojos: sp.eyes, camisa: sp.chest ? c(sp.chest) : sp.shirt, pantalon: sp.legs ? c(sp.legs) : sp.pants, zapatos: sp.feet ? c(sp.feet) : sp.shoes,
    casco: sp.helm ? c(sp.helm) : null, guantes: sp.gloves || null, capa: sp.cape || null, peinado: sp.hs | 0, barba: sp.beard | 0, cuerpo: sp.body ?? 1, armadura: !!sp.chest, abrigo: sp.coat };
}
// Pinta un cuadro. dir: 0 de frente · 1 de lado (mirando a la derecha) · 2 de espaldas. an: 'q' | 'w' | 'a'. f: cuadro
function trCuadro(C, R, dir, an, f) {
  const Lz = trLienzo(), { put, bola, capsula, tri } = Lz, cx = TR_CX, lado = dir === 1, esp = dir === 2;
  const T = C.cuerpo === 0 ? 15 : C.cuerpo === 2 ? 21 : 18, ar = C.cuerpo === 0 ? 3.0 : C.cuerpo === 2 ? 4.0 : 3.5; // ancho del cuerpo y grosor del brazo
  // Movimiento de este cuadro
  const p = an === 'w' ? f / 8 * Math.PI * 2 : 0, s = Math.sin(p), co = Math.cos(p);
  let bob = 0, lean = 0, hy = 0;
  if (an === 'w') bob = -Math.round(Math.abs(s));
  if (an === 'q') { bob = 0; hy = f >= 2 ? 1 : 0; }
  if (an === 'a') lean = [0, -1, -1, 1, 2, 1][f];
  const U = bob; // la parte de arriba (cuerpo, brazos, cabeza) sube y baja
  // ---- Piernas y pies ----
  const pierna = (hx, fx, lift, dim) => { capsula(hx, 37 + U * 0.5, fx, 42 - lift, 2.7, R.pantalon, dim); bola(fx + (lado ? 1 : 0), 43.4 - lift, lado ? 3.6 : 3.2, 2.1, R.zapatos, dim); };
  if (lado) {
    const A = 4 * s, la = Math.max(0, co) * 2.4, lb = Math.max(0, -co) * 2.4;
    pierna(cx - 1 + lean, cx - 1 - A + lean, lb, 0.28); // la de atrás, más oscura
    pierna(cx + lean, cx + A + lean, la, 0);
  } else {
    const ll = an === 'w' ? Math.max(0, s) * 2.2 : 0, lr = an === 'w' ? Math.max(0, -s) * 2.2 : 0;
    pierna(cx - 4, cx - 4.6, ll, 0); pierna(cx + 4, cx + 4.6, lr, 0);
  }
  // ---- Brazos: hombro → mano. Manga del color de la camisa, antebrazo de piel, manaza ----
  const sh = 26 + U, manoR = C.cuerpo === 2 ? 4.6 : 4.1, RP = R.guantes || R.piel;
  const brazo = (sx, sy, hx2, hy2, dim) => { capsula(sx, sy, hx2, hy2, ar, null, dim, [[0, 0.42, R.camisa], [0.42, 1, R.piel]]); bola(hx2, hy2 + 0.5, manoR, manoR * 0.92, RP, dim); };
  let mano = null, mano2 = null; const atq = an === 'a';
  // posiciones de las manos según el cuadro
  if (lado) {
    const sxF = cx + 1 + lean, sxB = cx - 2 + lean;
    let fx = sxF - 5 * s * (an === 'w' ? 1 : 0) + 2, fy = sh + 12.5 + hy;
    if (atq) { const ang = [-120, -150, -100, -10, 30, 10][f] * Math.PI / 180, len = 12.5; fx = sxF + Math.cos(ang) * len; fy = sh + Math.sin(ang) * len; }
    const bx2 = sxB + 5 * s * (an === 'w' ? 1 : 0) - 2, by2 = sh + 12.5 + hy;
    mano = [fx, fy]; mano2 = [bx2, by2];
    brazo(sxB, sh + 0.5, bx2, by2, 0.3); // brazo de atrás (detrás del cuerpo)
  } else {
    const ax = T / 2 + 3.4, sw = an === 'w' ? s * 2 : 0;
    // de frente, tu mano derecha queda a la izquierda de la pantalla; de espaldas, a la derecha
    const ld = esp ? 1 : -1;
    let rx = cx + ld * ax, ry = sh + 12.5 + hy + sw;
    if (atq) { const P = [[-3, -4], [-2, -12], [-1, -13], [2, -3], [4, 6], [1, 4]][f]; rx = cx + ld * (T / 2 - P[0]); ry = sh + P[1]; }
    const lx = cx - ld * ax, ly = sh + 12.5 + hy - sw;
    mano = [rx, ry]; mano2 = [lx, ly];
  }
  // ---- Capa (detrás) ----
  if (R.capa) { if (esp) bola(cx, 32 + U, T / 2 + 1, 9, R.capa, 0.05); else if (lado) bola(cx - 5 + lean, 32 + U, 4, 8.5, R.capa, 0.25); else { bola(cx - T / 2, 31 + U, 2.5, 7, R.capa, 0.3); bola(cx + T / 2, 31 + U, 2.5, 7, R.capa, 0.3); } }
  // ---- Cuerpo: barriga redonda; abajo el pantalón, cinturón ----
  const tcx = cx + (lado ? -1 + lean : 0), trx = lado ? T / 2 - 2 : T / 2, tcy = 31 + U, belt = 34 + U;
  Lz.forma(tcx - trx - 1, tcy - 8.5, tcx + trx + 1, tcy + 8.5, (x, y) => ((x - tcx) / trx) ** 2 + ((y - tcy) / 7.6) ** 2 <= 1 && y < belt, (x, y) => [(x - tcx) / trx, (y - tcy) / 7.6], R.camisa, 0, true);
  Lz.forma(tcx - trx - 1, belt - 1, tcx + trx + 1, tcy + 8.5, (x, y) => ((x - tcx) / trx) ** 2 + ((y - tcy) / 7.6) ** 2 <= 1 && y >= belt, (x, y) => [(x - tcx) / trx, (y - tcy) / 7.6], R.pantalon, 0, true);
  for (let x = Math.ceil(tcx - trx + 1); x < tcx + trx - 1; x++) put(x, belt, R.pantalon[0]);
  if (!esp) { const bx3 = lado ? Math.round(tcx + trx - 3) : cx - 1; put(bx3, belt, R.hebilla[3]); put(bx3 + 1, belt, R.hebilla[2]); }
  if (C.armadura) { for (let x = Math.ceil(tcx - trx + 2); x < tcx + trx - 2; x += 3) put(x, tcy - 3, R.camisa[4]); } // remaches de la armadura
  // ---- Brazo de delante / los dos de frente ----
  if (lado) brazo(cx + 2 + lean, sh + 0.5, mano[0], mano[1], -0.1); // el de delante, un poco más claro: se lee encima del cuerpo
  if (!lado) { const izq = mano[0] < cx ? mano : mano2, der = mano[0] < cx ? mano2 : mano; brazo(cx - T / 2 + 0.2, sh + 0.5, izq[0], izq[1], esp ? 0.05 : 0); brazo(cx + T / 2 - 0.2, sh + 0.5, der[0], der[1], esp ? 0.05 : 0.08); }
  // ---- Cabeza grande ----
  const hcx = cx + (lado ? 1 + lean : 0), hcy = 15 + U + hy, hrx = lado ? 10 : 11, hry = 9.6;
  // orejas puntiagudas
  if (lado) tri([[hcx - 5, hcy - 1], [hcx - 3, hcy + 3], [hcx - 10, hcy - 6]], R.piel, 0.05);
  else { tri([[cx - 9.5, hcy - 1], [cx - 9.5, hcy + 3], [cx - 16, hcy - 5]], R.piel, 0.05); tri([[cx + 9.5, hcy - 1], [cx + 9.5, hcy + 3], [cx + 16, hcy - 5]], R.piel, 0.1); }
  bola(hcx, hcy, hrx, hry, R.piel, 0);
  // pelo / casco
  trPelo(Lz, C, R, dir, hcx, hcy, hrx, hry);
  // cara
  if (!esp) trCara(Lz, C, R, dir, hcx, hcy);
  // brazo de atrás en el golpe de espaldas: la mano asoma por encima de la cabeza
  if (esp && atq && mano[1] < hcy) bola(mano[0], mano[1] + 0.5, manoR, manoR * 0.92, RP, 0);
  if (!esp && !lado && atq && mano[1] < hcy + 4) bola(mano[0], mano[1] + 0.5, manoR, manoR * 0.92, RP, 0);
  return { cv: Lz.acabar(), mano, mano2 };
}
function trCara(Lz, C, R, dir, hcx, hcy) {
  const { put, bola } = Lz, B = 0xfff4f0e8 >>> 0, oj = R.ojos, osc = R.piel[0], col = 0xffe8f0f4 >>> 0;
  // ojo: blanco de 3×3 con la pupila de 2×2 mirando hacia el centro de la cara
  const ojo = (ex, ey, w, dentroDer) => { for (let y = 0; y < 3; y++) for (let x = 0; x < w; x++) put(ex + x, ey + y, B); const px = dentroDer ? ex + w - 2 : ex; put(px, ey + 1, oj[2]); put(px + 1, ey + 1, oj[1]); put(px, ey + 2, oj[1]); put(px + 1, ey + 2, oj[0]); };
  if (dir === 0) {
    const ey = Math.round(hcy - 1);
    ojo(hcx - 6, ey, 3, true); ojo(hcx + 3, ey, 3, false);
    for (let x = 0; x < 4; x++) { put(hcx - 7 + x, ey - 1 - (x === 0 ? 0 : 1) + (x === 3 ? 1 : 0), osc); put(hcx + 6 - x, ey - 1 - (x === 0 ? 0 : 1) + (x === 3 ? 1 : 0), osc); } // cejas pobladas
    bola(hcx, hcy + 3, 2.4, 1.9, R.piel, -0.05); // narizota
    const my = Math.round(hcy + 6); for (let x = -3; x <= 3; x++) put(hcx + x, my + (Math.abs(x) === 3 ? -1 : 0), osc); // boca con sonrisa
    put(hcx - 2, my - 1, col); put(hcx + 2, my - 1, col); // colmillitos
    put(Math.round(hcx - 7.5), Math.round(hcy + 3), R.piel[3]); put(Math.round(hcx + 6.5), Math.round(hcy + 3), R.piel[3]); // mejillas
  } else {
    const ey = Math.round(hcy - 1);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) put(hcx + 4 + x, ey + y, B); put(hcx + 5, ey + 1, oj[1]); put(hcx + 5, ey + 2, oj[0]);
    for (let x = 0; x < 4; x++) put(hcx + 3 + x, ey - 1 - (x > 0 ? 1 : 0), osc);
    bola(hcx + 9.6, hcy + 2.6, 2.6, 2.0, R.piel, -0.05); // la nariz sobresale
    const my = Math.round(hcy + 6); for (let x = 4; x <= 8; x++) put(hcx + x, my + (x === 4 ? -1 : 0), osc); put(hcx + 7, my - 1, col);
  }
  // barba
  const b = C.barba; if (!b) return; const P = R.pelo;
  if (dir === 0) {
    if (b === 1) { for (let x = -3; x <= 3; x++) put(hcx + x, Math.round(hcy + 5), P[x < 0 ? 2 : 1]); }
    if (b === 2) bola(hcx, hcy + 8.4, 2, 1.6, P, 0);
    if (b >= 3) { Lz.forma(hcx - 8, hcy + 4, hcx + 8, hcy + (b === 4 ? 16 : 11), (x, y) => ((x - hcx) / 7.5) ** 2 + ((y - hcy - 6) / (b === 4 ? 9 : 4.5)) ** 2 <= 1 && !(y < hcy + 7.2 && Math.abs(x - hcx) < 4), (x, y) => [(x - hcx) / 8, (y - hcy - 6) / 8], P, 0); }
  } else {
    if (b === 1) for (let x = 5; x <= 9; x++) put(hcx + x, Math.round(hcy + 5), P[2]);
    if (b === 2) bola(hcx + 6, hcy + 8.4, 1.8, 1.6, P, 0);
    if (b >= 3) bola(hcx + 4, hcy + 7, 5, b === 4 ? 7 : 3.6, P, 0);
  }
}
// Peinados: 0 Corto · 1 Largo · 2 Coleta · 3 Puntas · 4 Rapado · 5 Cresta · 6 Moño · 7 Rizado · 8 Flequillo · 9 Calvo
function trPelo(Lz, C, R, dir, hcx, hcy, hrx, hry) {
  const { bola, tri, forma } = Lz, P = C.casco ? R.casco : R.pelo, esp = dir === 2, lado = dir === 1;
  // casquete: la parte de arriba de la cabeza (de espaldas, casi toda)
  const casq = (corte, ext = 0.6) => forma(hcx - hrx - 2, hcy - hry - 2, hcx + hrx + 2, hcy + hry, (x, y) => ((x - hcx) / (hrx + ext)) ** 2 + ((y - hcy) / (hry + ext)) ** 2 <= 1 && y < corte(x), (x, y) => [(x - hcx) / (hrx + 1), (y - hcy) / (hry + 1)], P, 0);
  if (C.casco) { casq(x => hcy - 1 + (lado && x < hcx ? 3 : 0), 1); for (let x = Math.ceil(hcx - hrx); x < hcx + hrx; x++) Lz.put(x, Math.round(hcy - 1), P[0]); return; }
  const hs = C.peinado, frente = lado ? (x => (x > hcx + 3 ? hcy - 5 : hcy + (x < hcx - 2 ? 4 : 0))) : esp ? (x => hcy + 5) : (x => hcy - 4 - (Math.abs(x - hcx) > 7 ? -2 : 0));
  if (hs === 9) return;
  if (hs === 4) { casq(x => (esp ? hcy - 1 : hcy - 6), -0.4); return; }
  if (hs === 3) { casq(frente); for (let i = -2; i <= 2; i++) tri([[hcx + i * 4 - 2.5, hcy - hry + 3], [hcx + i * 4 + 2.5, hcy - hry + 3], [hcx + i * 4 + (lado ? -1 : 0), hcy - hry - 4 + Math.abs(i)]], P, 0); return; }
  if (hs === 5) { if (lado) bola(hcx - 1, hcy - hry, 6, 3.2, P, 0); else bola(hcx, hcy - hry + 0.5, 2.6, 4.6, P, 0); casq(x => hcy - 6, -0.6); return; }
  if (hs === 7) { casq(frente); const n = 7; for (let i = 0; i < n; i++) { const a = Math.PI * (1.05 + i / (n - 1) * 0.9), r = hrx - 1; bola(hcx + Math.cos(a) * r, hcy + Math.sin(a) * (hry - 1), 2.6, 2.4, P, 0); } return; }
  casq(frente);
  if (hs === 8 && !esp) { if (lado) bola(hcx + 5, hcy - 4, 4, 2.2, P, 0); else bola(hcx - 2, hcy - 4, 6.5, 2.4, P, 0); } // flequillo
  if (hs === 1) { if (esp) bola(hcx, hcy + 6, hrx - 1, 6, P, 0); else if (lado) bola(hcx - 6, hcy + 4, 4, 7, P, 0); else { bola(hcx - hrx + 1, hcy + 4, 2.6, 6.5, P, 0); bola(hcx + hrx - 1, hcy + 4, 2.6, 6.5, P, 0.05); } }
  if (hs === 2) { if (esp) bola(hcx, hcy + 7, 2.6, 4, P, 0); else if (lado) bola(hcx - hrx, hcy + 2, 2.6, 4.5, P, 0); }
  if (hs === 6) bola(hcx + (lado ? -3 : 0), hcy - hry - 1, 3.8, 3.2, P, 0);
}
// Hoja del trollcito para esa personalización: 3 direcciones × (quieto, caminar, golpe)
function trollHoja(look, equip) {
  const C = trColores(look, equip), key = JSON.stringify(C); let H = _trHojas.get(key); if (H) return H;
  if (_trHojas.size > 60) _trHojas.clear();
  const R = { piel: trRampa(C.piel), pelo: trRampa(C.pelo), ojos: trRampa(C.ojos), camisa: trRampa(C.camisa), pantalon: trRampa(C.pantalon), zapatos: trRampa(C.zapatos), hebilla: trRampa('#d8b040'),
    casco: C.casco ? trRampa(C.casco) : null, guantes: C.guantes ? trRampa(C.guantes) : null, capa: C.capa ? trRampa(C.capa) : null };
  H = [0, 1, 2].map(dir => { const o = {}; for (const an in TR_FR) { o[an] = []; for (let f = 0; f < TR_FR[an]; f++) o[an].push(trCuadro(C, R, dir, an, f)); } return o; });
  _trHojas.set(key, H); return H;
}
// Dibujar: reemplaza al personaje de serie para TU personaje (en el mundo y en las ventanas: inventario, ficha,
// creación del personaje…). Los aldeanos y los demás jugadores se ven como siempre.
{ const v0 = drawAvatar;
  drawAvatar = (ctx, look, equip, x, y, ang, walk, moving, sc = 2, held, swing) => {
    let mio = false; try { mio = TROLL_ON && (ctx.canvas !== cv || (typeof S !== 'undefined' && S && S.char && look === S.char.look)); } catch (e) { }
    if (!mio || !look) return v0(ctx, look, equip, x, y, ang, walk, moving, sc, held, swing);
    const H = trollHoja(look, equip), a = ((ang || 0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), q = Math.round(a / (Math.PI / 2)) % 4; // 0 derecha · 1 abajo · 2 izquierda · 3 arriba
    const dir = q === 1 ? 0 : q === 3 ? 2 : 1, flip = q === 2, D = H[dir];
    let fr;
    if (swing) fr = D.a[Math.max(0, Math.min(5, Math.floor((swing + 1.1) / 2.2 * 6)))];
    else if (moving) { const ph = ((walk || 0) % 4 + 4) % 4; fr = D.w[Math.floor(ph / 4 * 8) % 8]; } // P.walk avanza con lo andado: 4 = un ciclo de pasos
    else fr = D.q[Math.floor(performance.now() / 380) % 4];
    const k = sc / 1.6, X = ctx.canvas === cv ? Math.round(x) : x, Y = ctx.canvas === cv ? Math.round(y) : y, pie = 5 * k;
    ctx.save(); ctx.translate(X, Y); if (flip) ctx.scale(-1, 1);
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    const conObj = () => { if (!held || AV_PASS === 1) return; const hx = (fr.mano[0] - TR_CX) * k, hy = (fr.mano[1] - TR_SUELO) * k + pie, dOld = dir === 0 ? 0 : dir === 2 ? 4 : 2;
      if (typeof avHeld === 'function') { ctx.imageSmoothingEnabled = sm; avHeld(ctx, held, dOld, flip, ang, swing, hx, hy, sc, moving ? 1 + (Math.floor(walk || 0) & 3) : 0); ctx.imageSmoothingEnabled = false; return; }
      ctx.save(); ctx.translate(hx, hy); ctx.rotate((dir === 0 ? 2.4 : dir === 2 ? -0.8 : 0.6) + (swing || 0)); const s2 = (ITEMS[held] && (ITEMS[held].weapon || ITEMS[held].tool) ? 20 : 12) * k; ctx.imageSmoothingEnabled = sm; drawItem(ctx, held, s2 * 0.3, -s2 * 0.3, s2); ctx.restore(); };
    if (dir === 2) conObj();
    if (AV_PASS !== 2) ctx.drawImage(fr.cv, -TR_CX * k, -TR_SUELO * k + pie, TR_W * k, TR_H * k);
    if (dir !== 2) conObj();
    ctx.imageSmoothingEnabled = sm; ctx.restore();
  };
}
