'use strict';
// =====================================================================================
//  Sprites propios (PixelLab u otros programas). Si en la carpeta «sprites/» hay una imagen para
//  algo, el juego la usa en lugar de su dibujo; si no, se dibuja como siempre. Guía: sprites/LEEME.md
//   · sprites/jugador/…          tu personaje (abajo/arriba/izquierda/derecha o south/north/west/east)
//   · sprites/animales/<id>.png  animales, mascotas y monturas (mirando a la derecha)
//   · sprites/enemigos/<id>.png  enemigos y jefes (mirando a la derecha)
//   · sprites/bloques/<id>.png   bloques colocados (ocupa la casilla entera)
//   · sprites/objetos/<id>.png   iconos de objetos (inventario, barra, suelo)
//  <id> vale el código (wolf) o el nombre que sale en el juego (Lobo → lobo.png). Una imagen ancha
//  hecha de cuadros iguales (tira) se toma como animación. La lista de archivos (sprites/lista.json)
//  la escribe el servidor al arrancar (sprites-lista.js).
// =====================================================================================
const CSPR = { ready: false, sets: new Map(), n: 0, err: [] };
const _cslug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const CS_DIRS = { abajo: ['abajo', 'south', 'sur', 'down', 'frente', 's'], arriba: ['arriba', 'north', 'norte', 'up', 'espalda', 'n'], izquierda: ['izquierda', 'west', 'oeste', 'left', 'w', 'o'], derecha: ['derecha', 'east', 'este', 'right', 'e'] };
const CS_WALK = /^(caminar|andar|walk|walking|run|running|correr)/, CS_ATK = /^(atacar|ataque|attack|golpe|golpear)/;
const CS_AV_H = 38; // alto (en el mundo) del personaje dibujado a escala 1.6, como el de serie
// ---------- Lienzos ----------
function csCanvas(w, h) { const c = mkCanvas(w, h); c.getContext('2d').imageSmoothingEnabled = false; return c; }
// Igual, pero en memoria normal: para los dibujos que se preparan una vez y se leen píxel a píxel (leerlos de la tarjeta gráfica costaba 15-35 ms cada vez)
function csCanvasR(w, h) { const c = mkCanvas(w, h); c.getContext('2d', { willReadFrequently: true }).imageSmoothingEnabled = false; return c; }
// Una imagen → sus cuadros (tira horizontal de cuadros cuadrados, o uno solo)
function csFrames(img) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, n = w > h && w % h === 0 ? w / h : 1, fw = w / n, out = [];
  for (let i = 0; i < n; i++) { const c = csCanvas(fw, h); c.getContext('2d').drawImage(img, i * fw, 0, fw, h, 0, 0, fw, h); out.push(c); }
  return out;
}
function csMirror(fr) { return fr.map(f => { const c = csCanvas(f.width, f.height), g = c.getContext('2d'); g.translate(f.width, 0); g.scale(-1, 1); g.drawImage(f, 0, 0); return c; }); }
// Caja de lo que se ve (sin el fondo transparente ni sombras suaves)
function csBox(cv, minA = 100) {
  const ck = '__box' + minA; if (cv[ck]) return cv[ck]; // se guarda: leer los píxeles de la tarjeta gráfica es lento (parones al ver árboles nuevos)
  return (cv[ck] = csBox0(cv, minA));
}
function csBox0(cv, minA) {
  const w = cv.width, h = cv.height; let d; try { d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data; } catch (e) { return { x: 0, y: 0, w, h }; }
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] >= minA) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? { x: 0, y: 0, w, h } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
function csUnion(frames) { let b = null; for (const f of frames) { const q = csBox(f, 24); if (!b) { b = { ...q }; continue; } const x1 = Math.max(b.x + b.w, q.x + q.w), y1 = Math.max(b.y + b.h, q.y + q.h); b.x = Math.min(b.x, q.x); b.y = Math.min(b.y, q.y); b.w = x1 - b.x; b.h = y1 - b.y; } return b; }
// ---------- Un «set»: cuadros por dirección (quieto + caminar) ----------
function csBuild(entries) {
  const dirs = {}, single = entries.find(e => !e.rest.length);
  for (const d in CS_DIRS) {
    const al = CS_DIRS[d]; let idle = null, strip = null, atk = null; const seq = [];
    for (const e of entries) {
      const r = e.rest, L = r.length; if (!L) continue;
      const last = r[L - 1], walk = r.some(s => CS_WALK.test(s));
      if (al.includes(last) && r.some(s => CS_ATK.test(s))) { atk = atk || e.fr; continue; } // atacar/derecha.png: tira del golpe
      if (al.includes(last)) { if (walk) strip = strip || e.fr; else idle = idle || e.fr; } // derecha.png · rotations/east.png · caminar/derecha.png
      else if (L >= 2 && al.includes(r[L - 2]) && walk) seq.push({ k: last, f: e.fr[0] }); // animations/walking/east/frame_000.png
    }
    seq.sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : 0);
    const walkFr = seq.length ? seq.map(s => s.f) : strip || (idle && idle.length > 1 ? idle : null);
    if (idle || walkFr) dirs[d] = { idle: (idle || walkFr)[0], walk: walkFr || [idle[0]], quieto: idle && idle.length > 1 && walkFr ? idle : null, ataque: atk }; // quieto: tira de cuadros respirando (animales)
  }
  if (single) for (const d in CS_DIRS) if (!dirs[d]) dirs[d] = { idle: single.fr[0], walk: single.fr };
  // Lo que falte: izquierda ↔ derecha en espejo; de frente y de espaldas, lo que haya
  const mir = s => s && { idle: csMirror([s.idle])[0], walk: csMirror(s.walk), quieto: s.quieto && csMirror(s.quieto), ataque: s.ataque && csMirror(s.ataque) };
  if (!dirs.izquierda && dirs.derecha) dirs.izquierda = mir(dirs.derecha);
  if (!dirs.derecha && dirs.izquierda) dirs.derecha = mir(dirs.izquierda);
  const any = dirs.abajo || dirs.derecha || dirs.arriba || dirs.izquierda; if (!any) return null;
  for (const d in CS_DIRS) if (!dirs[d]) dirs[d] = d === 'arriba' ? (dirs.abajo || any) : d === 'abajo' ? (dirs.arriba || any) : any;
  const all = []; for (const d in dirs) all.push(dirs[d].idle, ...dirs[d].walk, ...(dirs[d].ataque || []));
  return { dirs, box: csUnion(all), raw: (single || entries[0]).fr[0] };
}
// ---------- Hojas: muchos iconos en una sola imagen (sprites/hojas/<nombre>.png + .json) ----------
// El .json dice el tamaño de cada celda, cuántas columnas hay y qué objeto va en cada celda (en orden, por filas).
// Cada icono recortado cuenta como si fuera sprites/objetos/<id>.png. Un PNG suelto en objetos/ tiene prioridad.
const CS_HOJAS = ['menas'];
async function csHojas(groups) {
  for (const nom of CS_HOJAS) { try {
    const r = await fetch('sprites/hojas/' + nom + '.json', { cache: 'no-cache' }); if (!r.ok) continue; const m = await r.json();
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = 'sprites/hojas/' + nom + '.png?v=' + Date.now(); });
    const C = m.celda, COLS = m.columnas;
    m.objetos.forEach((id, k) => { const cv = document.createElement('canvas'); cv.width = C; cv.height = C; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
      c.drawImage(img, (k % COLS) * C, Math.floor(k / COLS) * C, C, C, 0, 0, C, C);
      const base = 'objetos/' + _cslug(id); if (!groups.has(base)) groups.set(base, [{ rest: [], fr: csFrames(cv), hoja: 1 }]); });
  } catch (e) { console.warn('Hoja de sprites', nom, e); } }
}
// ---------- Carga ----------
// Modo prueba de Forja Sprite (la app de escritorio lo abre con «--forja-prueba»): las imágenes de
// «forja_pruebas/» se cargan encima de las de «sprites/» y mandan sobre ellas. No se copian a sprites/.
const CS_FORJA = /[?&]forja=1(&|$)/.test(location.search);
async function csLoad() {
  let list; try { const r = await fetch('sprites/lista.json', { cache: 'no-cache' }); if (r.ok) list = await r.json(); } catch (e) { }
  const files = ((list && list.files) || []).filter(([path]) => !/^hojas\//i.test(path)).map(([p, v]) => [p, v, 'sprites/']); // las hojas se recortan aparte (abajo)
  if (CS_FORJA) { try { const r = await fetch('forja_pruebas/lista.json', { cache: 'no-cache' }); if (r.ok) { const t = await r.json(); for (const [p, v] of t.files || []) files.push([p, v, 'forja_pruebas/']); csForjaBanner((t.files || []).length); } } catch (e) { console.warn('Forja: sin forja_pruebas/lista.json', e); } }
  const groups = new Map(), forjaBases = new Set();
  await csHojas(groups); if (!files.length && !groups.size) return;
  await Promise.all(files.map(([path, v, root]) => new Promise(res => {
    const img = new Image(); img.onload = () => {
      const segs = path.replace(/\.[a-z0-9]+$/i, '').split('/').map(_cslug), folder = segs[0];
      const base = folder === 'jugador' ? 'jugador' : folder + '/' + segs[1], rest = segs.slice(folder === 'jugador' ? 1 : 2);
      if (root === 'forja_pruebas/') { if (!forjaBases.has(base)) { forjaBases.add(base); groups.set(base, []); } } // la prueba sustituye al sprite oficial entero
      else if (forjaBases.has(base)) return res();
      if (!groups.has(base) || (groups.get(base)[0] && groups.get(base)[0].hoja)) groups.set(base, []); groups.get(base).push({ rest, fr: csFrames(img) }); res(); // un PNG suelto manda sobre la hoja
    };
    img.onerror = () => { CSPR.err.push(path); res(); };
    img.src = root + path.split('/').map(encodeURIComponent).join('/') + '?v=' + (v || 0);
  })));
  for (const [base, ent] of groups) { try { const s = csBuild(ent); if (s) CSPR.sets.set(base, s); } catch (e) { console.warn('Sprite', base, e); } }
  CSPR.n = CSPR.sets.size; CSPR.ready = CSPR.n > 0; if (!CSPR.ready) return;
  // Bloques con dibujo propio: sin la capa animada de serie (engranajes, luces…), que iría encima de tu imagen
  if (typeof DRAW !== 'undefined') for (const t in DRAW) if (csBlock(t)) DRAW[t].a = () => { }; csAnimBlocks();
  csRefresh();
  if (CSPR.err.length) console.warn('Sprites que no se pudieron abrir:', CSPR.err);
}
function csForjaBanner(n) {
  const b = document.createElement('div');
  b.textContent = 'PRUEBA DE FORJA SPRITE · ' + n + ' imágenes de prueba · no es el juego oficial';
  b.style.cssText = 'position:fixed;bottom:8px;left:8px;z-index:2147483647;pointer-events:none;padding:3px 10px;background:#1b1320cc;color:#ffd88a;border:2px solid #ff8a5c;font:12px monospace;';
  (document.body ? Promise.resolve() : new Promise(r => addEventListener('DOMContentLoaded', r))).then(() => document.documentElement.appendChild(b));
}
// Se rehacen los dibujos guardados en caché para que salgan las imágenes nuevas
function csRefresh() {
  try { _base.clear(); _items.clear(); _icons.clear(); bchunks.clear(); _csFit.clear(); chunks.clear(); chunksH.clear(); chunksQ.clear(); } catch (e) { } // el suelo se repinta con las flores propias
  try { if (typeof blocks !== 'undefined') for (const b of blocks) if (b) b._spr = null; if (typeof markAll === 'function' && typeof S !== 'undefined' && S) markAll(); } catch (e) { }
  try { if (typeof buildAtlas === 'function') buildAtlas(); if (typeof invVersion !== 'undefined') invVersion++; } catch (e) { }
}
// ---------- Buscar el sprite de algo (por código o por nombre) ----------
const csGet = (folder, ...names) => { if (!CSPR.ready) return null; for (const n of names) { if (!n) continue; const s = CSPR.sets.get(folder + '/' + _cslug(n)); if (s) return s; } return null; };
const csBlock = t => csGet('bloques', t, BD[t] && BD[t].n);
const csItem = id => csGet('objetos', id, ITEMS[id] && ITEMS[id].n) || (BD[id] ? csBlock(id) : null);
let _csFoeIds = null;
function csFoeId(D) {
  if (!_csFoeIds) { _csFoeIds = new Map(); for (const T2 of [typeof ENEMIES !== 'undefined' && ENEMIES, typeof BOSSES !== 'undefined' && BOSSES]) if (T2) for (const k in T2) _csFoeIds.set(T2[k], k); }
  return _csFoeIds.get(D);
}
// Mete los cuadros del sprite dentro de la caja de lo que se veía antes (mismo tamaño de lienzo):
// así todo lo demás del juego (sombras, choques, barras de vida) sigue igual.
const _csFit = new Map();
function csFit(key, orig, set, frames) {
  let out = _csFit.get(key); if (out) return out;
  const ob = csBox(orig), bb = set.box, s = Math.min(ob.w / bb.w, ob.h / bb.h), dw = bb.w * s, dh = bb.h * s;
  out = frames.map(f => { const c = csCanvasR(orig.width, orig.height); c.getContext('2d').drawImage(f, bb.x, bb.y, bb.w, bb.h, ob.x + (ob.w - dw) / 2, ob.y + ob.h - dh, dw, dh); return c; });
  _csFit.set(key, out); return out;
}
// Icono: lo que se ve de la imagen, centrado en una caja de lado «r»
function csIcon(c, set, r) { const b = csBox(set.raw, 24), s0 = r / Math.max(b.w, b.h), s = s0 >= 1 ? Math.floor(s0) : s0, // escala entera: píxeles iguales y nítidos
  sm =c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(set.raw, b.x, b.y, b.w, b.h, -b.w * s / 2, -b.h * s / 2, b.w * s, b.h * s); c.imageSmoothingEnabled = sm; }
// ---------- Enganches ----------
{ const b0 = blockSprite; blockSprite = b => {
  const set = b && csBlock(b.type); if (!set) return b0(b);
  const k = 'B|' + b.type; let c = _csFit.get(k);
  if (!c) { c = csCanvas(40 * SPR_S, 40 * SPR_S); const q = SPR_S; c.getContext('2d').drawImage(set.raw, 4 * q, 4 * q, 32 * q, 32 * q); _csFit.set(k, c); }
  return c;
}; }
{ const d0 = drawBlockIcon; drawBlockIcon = (c, id) => { const set = csItem(id); if (set) return csIcon(c, set, 34); return d0(c, id); }; }
// Motor píxel: los objetos con sprite propio se dibujan en el mundo sin suavizado, desde la imagen original
// (no desde una copia reescalada), así sus píxeles salen nítidos y del mismo tamaño que los del personaje.
{ const d0 = drawItem; drawItem = (c, id, x, y, s) => {
  const set = !BD[id] && csItem(id); if (!set) return d0(c, id, x, y, s);
  const im = set.raw, sm = c.imageSmoothingEnabled, sz = s * 1.25; c.imageSmoothingEnabled = false;
  c.drawImage(im, x - sz / 2, y - sz / 2, sz, sz * im.height / im.width); c.imageSmoothingEnabled = sm;
}; }
{ const d0 = drawItemPath; drawItemPath = (c, id, s) => { const set = csItem(id); if (set) return csIcon(c, set, s * 1.15); return d0(c, id, s); }; }
{ const a0 = animalSprite; animalSprite = id => {
  const s = a0(id), sp = SPECIES[id], set = csGet('animales', id, sp && sp.n); if (!set) return csCodigoAnimal(id, s);
  const d = set.dirs.derecha, key = 'A|' + id; let o = _csFit.get(key + '|o');
  if (!o) {
    // Tiras largas (p. ej. 8 cuadros de SpriteCook): se usan todas, no solo 2; y si hay tira «quieto», respira
    const largo = d.walk.length > 2, fr = largo ? d.walk : d.walk.length > 1 ? [d.walk[0], d.walk[1]] : [d.idle, d.idle];
    if (largo) o = csAnimLargo(s, set, d); // animado: ancho del de serie, pies en el mismo sitio, lienzo propio
    else o = { ...s, f: csFit(key, s.f[0], set, fr).map(csNitido) };
    _csFit.set(key + '|o', o);
  }
  return o;
}; }
// Animales con tira larga (SpriteCook, PixelLab…): se escalan por el ANCHO del dibujo de serie (un dibujo redondito
// como la oveja, encajado por alto, quedaba diminuto) y con los pies donde los tenía; si sale más alto, el lienzo crece
// hacia arriba. Densidad de píxel: la de los animales de serie (ANIM_RES píxeles por unidad), sin suavizado al dibujar.
function csAnimLargo(s, set, d) {
  const orig = s.f[0], ob = csBox(orig), bb = set.box, q = ANIM_RES, sc = ob.w * 1.08 / bb.w, dw = Math.round(bb.w * sc), dh = Math.round(bb.h * sc);
  const bottom = ob.y + ob.h, extra = Math.max(0, dh - bottom + 2), Wn = Math.max(orig.width, dw + 4), Hn = orig.height + extra;
  const fit = list => list.map(f => { const c = csCanvasR(Wn, Hn), g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(f, bb.x, bb.y, bb.w, bb.h, Math.round((Wn - dw) / 2), bottom + extra - dh, dw, dh); return c; });
  const F = fit(d.walk), Q = d.quieto ? fit(d.quieto) : null; csAcabar([...F, ...(Q || [])]);
  return { ...s, f: F, q: Q, size: Wn / q, h: Hn / q, gy: s.gy + extra / q, largo: true };
}
// Al encajar la imagen en el tamaño del juego queda con bordes medio transparentes (parecía pegada encima):
// se endurece el borde (alfa todo o nada) y se le pone el mismo contorno oscuro de 1 píxel que a los de serie.
function csNitido(cv) { csAcabar([cv]); return cv; }
// Acabado de una tira entera (todos sus cuadros juntos, para que los colores no bailen entre cuadros):
// borde duro, paleta «de árboles» y contorno oscuro de 1 píxel.
// Rejilla del mundo: el suelo, la hierba y las rocas van a 1 píxel = 1 unidad (y los árboles a 1,6). Los lienzos de
// animales y enemigos son de 2 píxeles por unidad, así que lo generado se pinta en un lienzo de la MITAD (1 píxel = 1
// unidad: mismo grosor de píxel y de contorno que el mundo) y luego se amplía ×2 sin suavizado.
const CS_REJ = 2;
// op.sombra: dibujos por código que llevan su sombra semitransparente dentro: se conserva (no se borra ni se repinta)
// op.borde === false: no se añade contorno (ya lo traen y al reducirlo queda de 1 píxel)
function csAcabar(list, rej = CS_REJ, op = {}) {
  list = list.filter(Boolean); if (!list.length) return list;
  if (rej > 1) {
    const chicos = list.map(cv => { const c = csCanvasR(Math.ceil(cv.width / rej), Math.ceil(cv.height / rej)), g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, c.width, c.height); return c; });
    csAcabar(chicos, 1, op);
    list.forEach((cv, i) => { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false; g.drawImage(chicos[i], 0, 0, chicos[i].width * rej, chicos[i].height * rej); });
    return list;
  }
  for (const cv of list) {
    const g = cv.getContext('2d', { willReadFrequently: true }), img = g.getImageData(0, 0, cv.width, cv.height), d = img.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 110 ? 255 : op.sombra && d[i] >= 20 && d[i - 3] + d[i - 2] + d[i - 1] < 150 ? d[i] : 0;
    g.putImageData(img, 0, 0);
  }
  if (CS_PALETA && !op.sinPaleta) csPaleta(list);
  if (op.borde !== false && typeof animOutline === 'function') for (const cv of list) animOutline(cv.getContext('2d'), cv.width, cv.height);
  return list;
}
// Paleta como la de los árboles (render/trees.js): cada material (grupo de tono, saturación y claridad) se reduce a
// 5 tonos: sombra profunda azulada, sombra azulada, base, luz y brillo amarillento. Además la luz viene de arriba a
// la izquierda: el borde que mira a la luz sube un tono y el contrario baja uno. Así lo generado (SpriteCook…) no
// se ve «pintado» al lado del bosque. Se puede apagar con CS_PALETA = false para comparar.
let CS_PALETA = true;
function csPaleta(list) {
  const N = 13 * 6, sr = new Float64Array(N), sg = new Float64Array(N), sb = new Float64Array(N), sl = new Float64Array(N), cnt = new Float64Array(N);
  const clas = (r, g, b) => {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510, c = (mx - mn) / 255, s = c / ((1 - Math.abs(2 * l - 1)) || 1);
    let hb = 12; if (s > 0.14 && mx > mn) { const hh = mx === r ? (g - b) / (mx - mn) : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; hb = Math.floor(((hh + 6) % 6) * 2) % 12; }
    return [hb * 6 + (s > 0.45 ? 3 : 0) + Math.min(2, Math.floor(l * 3)), l];
  };
  const datos = list.map(cv => { const g = cv.getContext('2d', { willReadFrequently: true }), img = g.getImageData(0, 0, cv.width, cv.height); return { g, img, w: cv.width, h: cv.height }; });
  for (const { img } of datos) { const d = img.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] === 255) { const [k, l] = clas(d[i], d[i + 1], d[i + 2]); sr[k] += d[i]; sg[k] += d[i + 1]; sb[k] += d[i + 2]; sl[k] += l; cnt[k]++; } }
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), osc = (a, f) => a.map(v => v * (1 - f)), cla = (a, f) => a.map(v => v + (255 - v) * f);
  const ramp = [], lm = new Float64Array(N);
  for (let k = 0; k < N; k++) if (cnt[k]) {
    const base = [sr[k] / cnt[k], sg[k] / cnt[k], sb[k] / cnt[k]]; lm[k] = sl[k] / cnt[k];
    ramp[k] = [mix(osc(base, 0.62), [12, 26, 48], 0.35), mix(osc(base, 0.3), [22, 48, 74], 0.22), base, cla(base, 0.18), mix(cla(base, 0.38), [244, 240, 160], 0.35)].map(c => c.map(v => Math.max(0, Math.min(255, Math.round(v)))));
  }
  for (const { g, img, w, h } of datos) {
    const d = img.data, a = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] === 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (d[i + 3] !== 255) continue;
      const [k, l] = clas(d[i], d[i + 1], d[i + 2]), dl = l - lm[k];
      let b = dl < -0.2 ? 0 : dl < -0.07 ? 1 : dl < 0.07 ? 2 : dl < 0.18 ? 3 : 4;
      if (!a(x - 1, y - 1) || !a(x, y - 1)) b = Math.min(4, b + 1); else if (!a(x + 1, y + 1) || !a(x, y + 1)) b = Math.max(0, b - 1);
      const c = ramp[k][b]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
    }
    g.putImageData(img, 0, 0);
  }
}
// Enemigos animados (tiras de quieto, caminar y atacar, p. ej. de SpriteCook). Se escalan por la ALTURA del dibujo de
// serie (más grandes: los humanoides casi como tu personaje, que se lean bien), con los pies donde los tenía y a la misma densidad de píxel (SPR_S), borde duro y
// contorno. El lienzo deja sitio para el brazo del golpe. Devuelve null si ese enemigo no tiene tiras.
let _foeBase = null;
function foeAnim(D) {
  if (!CSPR.ready || !_foeBase) return null;
  const id = csFoeId(D), key = 'FA|' + (id || D.n); let o = _csFit.get(key); if (o !== undefined) return o;
  const set = csGet('enemigos', id, D && D.n), d = set && set.dirs.derecha;
  if (!d || !(d.walk.length > 2 || d.quieto || d.ataque)) { _csFit.set(key, null); return null; }
  const orig = _foeBase(D), ob = csBox(orig), q = SPR_S, ib = csUnion(d.quieto || [d.idle]), bb = set.box;
  const sc = ob.h * (D.shape === 'hum' || D.shape === 'skel' ? 1.65 : 1.2) / ib.h, /* humanoides: casi tan altos como tu personaje */ icx = ib.x + ib.w / 2, ibot = ib.y + ib.h;
  const half = Math.ceil(Math.max(icx - bb.x, bb.x + bb.w - icx) * sc) + 2, Wn = half * 2, up = Math.ceil((ibot - bb.y) * sc) + 2, down = Math.ceil(Math.max(0, bb.y + bb.h - ibot) * sc) + 2, Hn = up + down;
  const fit = list => list && list.map(f => { const c = csCanvasR(Wn, Hn), g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.filter = 'brightness(1.14) saturate(1.3) contrast(1.05)'; // al reducir se apagan los colores: se recuperan
    g.drawImage(f, 0, 0, f.width, f.height, half - icx * sc, up - ibot * sc, f.width * sc, f.height * sc); g.filter = 'none'; return c; });
  const s = orig.width / q; // los pies del de serie, respecto al centro del enemigo (en unidades del mundo)
  o = { w: Wn / q, h: Hn / q, fy: up / q, feet: (ob.y + ob.h) / q - s / 2, top: (ob.y + ob.h) / q - s / 2 - ib.h * sc / q, walk: fit(d.walk), q: fit(d.quieto || [d.idle]), atk: fit(d.ataque) };
  csAcabar([...o.walk, ...o.q, ...(o.atk || [])]);
  _csFit.set(key, o); return o;
}
// Qué cuadro toca: golpe (cuando acaba de atacar), andar (según lo andado: los pies no patinan) o quieto (respira)
function foeAnimFrame(f, A) {
  const now = performance.now(), mv = Math.hypot(f.x - (f._ax ?? f.x), f.y - (f._ay ?? f.y)); f._ax = f.x; f._ay = f.y;
  if (mv > 0.05 && mv < 40) { f._dist = (f._dist || 0) + mv; f._mvT = now; }
  if ((f.cd || 0) > (f._lcd ?? 0) + 0.3 && A.atk) f._atT = now; f._lcd = f.cd || 0; // el enfriamiento acaba de saltar: ha golpeado
  if (A.atk && f._atT && now - f._atT < 560) return A.atk[Math.min(A.atk.length - 1, Math.floor((now - f._atT) / 560 * A.atk.length))];
  if (A.walk.length > 1 && f._mvT && now - f._mvT < 160) return A.walk[Math.floor((f._dist || 0) / 30 * A.walk.length) % A.walk.length];
  return A.q[Math.floor(now / 1000 * 6 + (f.id || 0)) % A.q.length];
}
{ const f0 = foeSprite; _foeBase = f0; foeSprite = D => {
  const s = f0(D), set = csGet('enemigos', csFoeId(D), D && D.n); if (!set) return csCodigo('FC|' + D.n + D.c + D.s, s);
  return csFit('F|' + (csFoeId(D) || D.n), s, set, [set.dirs.derecha.idle])[0];
}; }
// Cuadros de tu personaje con el acabado común (rejilla del mundo, paleta de los árboles, contorno), todos a la vez
// para que los colores no bailen entre cuadros. Se preparan a la altura del juego (2 píxeles por unidad) con margen.
const _csJug = new WeakMap();
function csJugAcabado(f, bb) {
  let o = _csJug.get(f); if (o) return o;
  const set = CSPR.sets.get('jugador'), todos = new Set([f]);
  if (set) for (const d in set.dirs) { const D = set.dirs[d]; [D.idle, ...(D.walk || []), ...(D.ataque || [])].forEach(c => c && !_csJug.has(c) && todos.add(c)); }
  const H = Math.round(CS_AV_H * 2), sc = H / bb.h, W = Math.round(bb.w * sc), m = 4, lista = [...todos];
  const cvs = lista.map(c => { const cv = csCanvas(W + m * 2, H + m * 2), g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, bb.x, bb.y, bb.w, bb.h, m, m, W, H); return cv; });
  csAcabar(cvs, 2); lista.forEach((c, i) => _csJug.set(c, { cv: cvs[i], w: W, h: H, m }));
  return _csJug.get(f);
}
// Tu personaje (también en el inventario, la ficha y las estelas). Los demás jugadores y aldeanos, como siempre.
{ const v0 = drawAvatar; drawAvatar = (ctx, look, equip, x, y, ang, walk, moving, sc = 2, held, swing) => {
  const set = CSPR.ready && CSPR.sets.get('jugador');
  let me = false; try { me = !!set && typeof S !== 'undefined' && S && S.char && look === S.char.look; } catch (e) { }
  if (!me) return v0(ctx, look, equip, x, y, ang, walk, moving, sc, held, swing);
  const ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
  const d = set.dirs[Math.abs(ca) > 0.7 ? (ca > 0 ? 'derecha' : 'izquierda') : (sa > 0 ? 'abajo' : 'arriba')];
  const n = d.walk.length, ph = ((walk || 0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  const f = moving && n > 1 ? d.walk[Math.floor(ph / (Math.PI * 2) * n) % n] : d.idle;
  const bb = set.box, k = CS_AV_H * sc / 1.6 / bb.h, w = bb.w * k, h = bb.h * k;
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  if (held && AV_PASS !== 1 && sa < -0.3) drawItem(ctx, held, x + ca * w * 0.35, y - h * 0.45, 12 * sc / 1.6); // mirando hacia arriba: el objeto queda detrás
  // Con un solo dibujo (sin tira de caminar): paso por código (sube y baja con cada pisada y se balancea un poco)
  // y respiración quieto. Con tiras de verdad (SpriteCook, PixelLab…) se usan sus cuadros.
  const uno = n < 2, t = performance.now() / 1000, paso = moving && uno ? Math.abs(Math.sin(ph)) : 0;
  const by = uno ? (moving ? -paso * 1.6 * sc / 1.6 : 0) : 0, rot = uno && moving ? Math.sin(ph) * 0.045 : 0, ry = uno && !moving ? 1 + Math.sin(t * 2.2) * 0.012 : 1;
  if (AV_PASS !== 2) { const g = csJugAcabado(f, bb); ctx.save(); ctx.translate(x, y + 3 + by); ctx.rotate(rot); ctx.scale(1, ry);
    ctx.drawImage(g.cv, 0, 0, g.cv.width, g.cv.height, -w / 2 - g.m * w / g.w, -h - g.m * h / g.h, w * g.cv.width / g.w, h * g.cv.height / g.h); ctx.restore(); } // los pies, donde los del dibujo de serie
  if (held && AV_PASS !== 1 && sa >= -0.3) { ctx.save(); ctx.translate(x + ca * w * 0.38, y - h * 0.42); ctx.rotate((swing || 0) * (ca >= 0 ? 1 : -1)); drawItem(ctx, held, 0, 0, 12 * sc / 1.6); ctx.restore(); }
  ctx.imageSmoothingEnabled = sm;
}; }
// Árboles propios: sprites/arboles/<nombre>.png, o <nombre>_1.png, <nombre>_2.png… (variantes; Roble → roble_1.png).
// Escala: 1 píxel de la imagen = 1,6 unidades del mundo, el mismo píxel grande del personaje (un árbol de
// 2×3 casillas mide unos 40×60 píxeles), sin suavizado. La parte de abajo de la imagen (sombra incluida)
// va donde nace el árbol de serie.
const CS_TREE_PX = 1.6, _csTreeImgs = new Map(), _csTreeSpr = new Map();
// La sombra que traen pintada los árboles (un color liso abajo) se vuelve transparente: deja ver la hierba.
// Se detecta el color que más se repite en las filas de abajo y se cambia, con su borde, por negro translúcido.
function csShadowFix(img) {
  const W = img.width, H = img.height, c = mkCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0); // en memoria normal: se lee píxel a píxel
  let d; try { d = g.getImageData(0, 0, W, H); } catch (e) { return img; } const p = d.data, cnt = new Map();
  for (let y = Math.floor(H * 0.85); y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (p[i + 3] < 128) continue; const k = (p[i] >> 2) << 12 | (p[i + 1] >> 2) << 6 | (p[i + 2] >> 2); cnt.set(k, (cnt.get(k) || 0) + 1); }
  let best = -1, bn = 0; for (const [k, n] of cnt) if (n > bn) { bn = n; best = k; } if (best < 0 || bn < 6) { const al = new Uint8Array(W * H); for (let j = 0; j < W * H; j++) al[j] = p[j * 4 + 3]; img.__a = al; return img; }
  const sr = ((best >> 12) & 63) * 4 + 2, sg = ((best >> 6) & 63) * 4 + 2, sb = (best & 63) * 4 + 2, y0 = Math.floor(H * 0.6), sh = new Uint8Array(W * H);
  const near = i => Math.abs(p[i] - sr) + Math.abs(p[i + 1] - sg) + Math.abs(p[i + 2] - sb) <= 26;
  for (let y = y0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (p[i + 3] >= 128 && near(i)) sh[y * W + x] = 1; }
  // el borde oscuro de la sombra (pegado a la sombra y al vacío)
  const lum = i => p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11, sl = sr * 0.3 + sg * 0.59 + sb * 0.11;
  for (let y = y0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = y * W + x, i = j * 4; if (sh[j] || p[i + 3] < 128 || lum(i) > sl) continue;
    let s2 = 0, e = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) { e++; continue; } const q = Y * W + X; if (sh[q] === 1) s2++; else if (p[q * 4 + 3] < 128) e++; }
    if (s2 && e) sh[j] = 2;
  }
  let n = 0; for (let j = 0; j < W * H; j++) if (sh[j]) { const i = j * 4; p[i] = 8; p[i + 1] = 12; p[i + 2] = 10; p[i + 3] = sh[j] === 2 ? 70 : 84; n++; }
  const al = new Uint8Array(W * H); for (let j = 0; j < W * H; j++) al[j] = p[j * 4 + 3];
  if (!n) { img.__a = al; return img; } g.putImageData(d, 0, 0); c.__a = al; return c;
}
function csTreeImgs(t) {
  if (!CSPR.ready) return null; if (_csTreeImgs.has(t)) return _csTreeImgs.get(t);
  const g = GI[t], n = g && _cslug(g.n), L = [];
  // cada imagen recuerda su archivo (para los ajustes del motor); las ocultas en el motor no salen
  const add = (s, k) => { if (!s) return; const a = ajSpr(k); if (a && a.oculto) return; if (window.MOTOR_SOLO && window.MOTOR_SOLO.startsWith('arboles/' + n) && window.MOTOR_SOLO !== k) return; s.raw.__key = k; L.push(s.raw); };
  if (n) { add(csGet('arboles', n), 'arboles/' + n); for (let i = 1; i <= 64; i++) add(csGet('arboles', n + '_' + i), 'arboles/' + n + '_' + i); }
  const r = L.length ? L : null; _csTreeImgs.set(t, r); return r; // la sombra de cada imagen se arregla al usarla por primera vez (antes, todas de golpe: medio segundo parado)
}
// Ajustes del motor (sprites/ajustes.js, herramienta «motor.bat»): por imagen
const AJ = () => window.AJUSTES || {}, ajSpr = k => (k && AJ().sprites && AJ().sprites[k]) || null;
// Un árbol listo para dibujar: su lienzo, tamaño, punto de anclaje y choque. a = ajustes de esa imagen
// (escala, mover dibujo, choque propio o sin choque, línea de orden, viento). Lo usa también el motor para la vista previa.
function csTreeMake(im, flip, k, a) {
  a = a || {}; const b = csBox(im, 40), esc = a.esc || 1;
  // El lienzo va a la escala de la imagen (1 píxel = 1,6 unidades): se amplía al dibujar, sin suavizado y sin deformar
  // Lienzo del tamaño del árbol (+1 px de margen): nunca se corta, por ancho que sea
  const S2 = CS_TREE_PX * k * esc, cw = b.w + 2, ch = b.h + 2, cv = mkCanvas(cw, ch), c = cv.getContext('2d', { willReadFrequently: true }); c.imageSmoothingEnabled = false;
  if (flip) { c.translate(cw, 0); c.scale(-1, 1); } c.drawImage(im, b.x, b.y, b.w, b.h, 1, 1, b.w, b.h);
  const mx = flip ? -1 : 1, dx = (a.dx || 0) * k * mx, dy = (a.dy || 0) * k;
  const s = { cv, k, dw: cw * S2, dh: ch * S2, ax: (1 + b.w / 2) * S2 - dx, ay: (1 + b.h) * S2 - 6 - dy, sortDy: (a.orden || 0) * k, wind: a.viento ?? 1, key: im.__key };
  if (Array.isArray(a.cols)) { s.cols = a.cols.map(c => colEscala(c, k, mx)); s.col = null; s.noCol = !s.cols.length; }
  else if (a.col === false) { s.col = null; s.noCol = true; }
  else if (a.col) s.col = { cx: a.col.cx * k * mx, cy: a.col.cy * k, rx: a.col.rx * k, ry: a.col.ry * k };
  else s.col = csTrunkBase(c, cw, ch, S2, s.ax, s.ay, im.getContext ? { im, b, flip } : null);
  return s;
}
{ const t0 = treeSprite; treeSprite = (t, v, size) => {
  const imgs = csTreeImgs(t); if (!imgs) return t0(t, v, size);
  // variante: qué dibujo y si va en espejo (así cada árbol del bosque es distinto al de al lado)
  const ii = (v >> 1) % imgs.length, flip = v & 1, k = 1; let im = imgs[ii]; // mantiene su tamaño hasta caer
  if (!im.__fx) { const c = csShadowFix(im); c.__key = im.__key; c.__fx = 1; imgs[ii] = im = c; }
  // Se guarda por dibujo y espejo (no por variante y tamaño, que daban el mismo resultado): antes se rehacía hasta 256 veces por tipo de árbol y al andar por el bosque daba tirones
  const key = t * 4096 + ii * 2 + flip; let s = _csTreeSpr.get(key); if (s) return s;
  s = csTreeMake(im, flip, k, ajSpr(im.__key)); _csTreeSpr.set(key, s); return s;
}; }
// Choque del árbol: la base del tronco (y raíces) tal como está dibujada, no un punto en el centro de la casilla.
// Se mira la fila opaca más baja del dibujo (la sombra es translúcida y no cuenta) y el ancho del tronco ahí.
// Devuelve una elipse relativa al punto de anclaje del árbol (centro de la casilla, y = base).
// Transparencia de una imagen, leída UNA vez y guardada (leer píxeles de un lienzo es lento: 15-35 ms cada vez)
function csAlpha(im) { if (im.__a) return im.__a; const w = im.width, h = im.height, a = new Uint8Array(w * h);
  try { const d = im.getContext('2d').getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3]; } catch (e) { a.fill(255); }
  return (im.__a = a); }
function csTrunkBase(c, w, h, S2, ax, ay, src) {
  let op;
  if (src) { const A = csAlpha(src.im), iw = src.im.width, b = src.b; // el árbol es la imagen recortada (caja b), con 1 px de margen y quizá en espejo
    op = (x, y) => { const i = src.flip ? b.w + 1 - x : x - 1, j = y - 1; if (i < 0 || j < 0 || i >= b.w || j >= b.h) return false; return A[(b.y + j) * iw + b.x + i] >= 200; }; }
  else { const d = c.getImageData(0, 0, w, h).data; op = (x, y) => d[(y * w + x) * 4 + 3] >= 200; }
  let yb = -1; for (let y = h - 1; y >= 0 && yb < 0; y--) for (let x = 0; x < w; x++) if (op(x, y)) { yb = y; break; }
  if (yb < 0) return null;
  // el ancho de la base: unas filas por encima del suelo (raíces incluidas), sin contar hojas sueltas a los lados
  let xl = w, xr = -1; const cxs = [];
  for (let y = Math.max(0, yb - 3); y <= yb; y++) for (let x = 0; x < w; x++) if (op(x, y)) cxs.push(x);
  cxs.sort((a, b) => a - b); const mid = cxs[cxs.length >> 1];
  for (const x of cxs) if (Math.abs(x - mid) <= 9) { xl = Math.min(xl, x); xr = Math.max(xr, x); }
  const cx = (xl + xr + 1) / 2 * S2 - ax, cy = (yb - 0.5) * S2 - ay;
  return { cx, cy, rx: Math.max(4, (xr - xl + 1) / 2 * S2 + 1), ry: Math.max(3, 2.4 * S2) };
}
// ---------- Colisores (como los 2D de Unity) ----------
// Cada uno: forma (caja, circulo, capsula, elipse, poligono), x/y (desplazamiento desde la base), w/h (tamaño), r (radio),
// dir (cápsula: 'v' o 'h'), rot (grados), pts (polígono: puntos [x, y] desde la base), activo, trigger (no bloquea; puede
// ejecutar un comando al entrar), capas { j: jugador, c: criaturas, p: proyectiles } con las que choca.
function colEscala(c, k, m) { return { ...c, x: (c.x || 0) * k * m, y: (c.y || 0) * k, w: (c.w || 0) * k, h: (c.h || 0) * k, r: (c.r || 0) * k, rot: (c.rot || 0) * m, pts: c.pts ? c.pts.map(([x, y]) => [x * k * m, y * k]) : null }; }
function colEspejo(c) { return { ...c, x: -(c.x || 0), rot: -(c.rot || 0), pts: c.pts ? c.pts.map(([x, y]) => [-x, y]) : null }; }
// ¿El punto (lx, ly), relativo a la base del sprite, está dentro del colisor?
function colDentro(c, lx, ly) {
  if (c.forma === 'poligono') { const P = c.pts || []; if (P.length < 3) return false; const px = lx - (c.x || 0), py = ly - (c.y || 0); let d = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) d = !d; } return d; }
  let dx = lx - (c.x || 0), dy = ly - (c.y || 0);
  if (c.rot) { const a = -c.rot * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a); [dx, dy] = [dx * cs - dy * sn, dx * sn + dy * cs]; }
  if (c.forma === 'caja') return Math.abs(dx) <= c.w / 2 && Math.abs(dy) <= c.h / 2;
  if (c.forma === 'circulo') return dx * dx + dy * dy <= c.r * c.r;
  if (c.forma === 'capsula') { const v = c.dir !== 'h', rr = v ? c.w / 2 : c.h / 2, L = Math.max(0, (v ? c.h : c.w) / 2 - rr), t = Math.max(-L, Math.min(L, v ? dy : dx)), qx = v ? dx : dx - t, qy = v ? dy - t : dy; return qx * qx + qy * qy <= rr * rr; }
  const ex = dx / (c.w / 2 || 1), ey = dy / (c.h / 2 || 1); return ex * ex + ey * ey <= 1; // elipse
}
// el contorno de un colisor como trazado (para verlo): bx, by = base del sprite en el lienzo; e = escala del lienzo
function colTrazar(g, c, bx, by, e = 1) {
  g.beginPath(); const X = bx + (c.x || 0) * e, Y = by + (c.y || 0) * e;
  if (c.forma === 'poligono') { (c.pts || []).forEach(([x, y], i) => i ? g.lineTo(X + x * e, Y + y * e) : g.moveTo(X + x * e, Y + y * e)); g.closePath(); return; }
  g.save(); g.translate(X, Y); if (c.rot) g.rotate(c.rot * Math.PI / 180);
  if (c.forma === 'caja') g.rect(-c.w / 2 * e, -c.h / 2 * e, c.w * e, c.h * e);
  else if (c.forma === 'circulo') g.arc(0, 0, c.r * e, 0, 7);
  else if (c.forma === 'capsula') { const v = c.dir !== 'h', rr = (v ? c.w : c.h) / 2 * e, L = Math.max(0, (v ? c.h : c.w) / 2 * e - rr);
    if (v) { g.arc(0, -L, rr, Math.PI, 0); g.lineTo(rr, L); g.arc(0, L, rr, 0, Math.PI); g.closePath(); } else { g.arc(L, 0, rr, -Math.PI / 2, Math.PI / 2); g.lineTo(-L, rr); g.arc(-L, 0, rr, Math.PI / 2, Math.PI * 1.5); g.closePath(); } }
  else g.ellipse(0, 0, Math.max(0.1, c.w / 2 * e), Math.max(0.1, c.h / 2 * e), 0, 0, 7);
  g.restore();
}
const colCapa = who => who === 'player' ? 'j' : who && typeof who === 'object' && who.proj ? 'p' : 'c';
const colBloquea = (c, who) => c.activo !== false && !c.trigger && (!c.capas || c.capas[colCapa(who)] !== false);
// los colisores de un árbol (los del motor, o la elipse automática de la base)
function colsArbol(sp) { if (sp.cols) return sp.cols; if (sp.col) return [{ forma: 'elipse', x: sp.col.cx, y: sp.col.cy, w: sp.col.rx * 2, h: sp.col.ry * 2 }]; return []; }
function colsSuelo(o) { if (o.cols) return o.flip ? o.cols.map(colEspejo) : o.cols; if (o.col) return [{ forma: 'elipse', x: o.col.cx * (o.flip ? -1 : 1), y: o.col.cy, w: o.col.rx * 2, h: o.col.ry * 2 }]; return []; }
// ¿Choca (x, y) con algún árbol u objeto del suelo cercano? who: quién se mueve (jugador, criatura, proyectil)
function treeBlocks(x, y, who) {
  const tx0 = Math.floor(x / T), ty0 = Math.floor(y / T);
  for (let ty = ty0 - 2; ty <= ty0 + 2; ty++) for (let tx = tx0 - 2; tx <= tx0 + 2; tx++) {
    const ch = peekChunk(tx >> CSH, ty >> CSH); if (!ch) continue;
    const i = ((ty & CMASK) << CSH) | (tx & CMASK), t = ch.g[i], g = GI[t]; if (!g.tree) continue;
    if (csTreeImgs(t)) { const sz = g.hp ? clamp(Math.round((ch.t[i] || g.hp) / g.hp * 3), 0, 3) : 3, sp = treeSprite(t, (hash2(tx, ty, 61) * 64) | 0, sz);
      if (sp.noCol) continue; const lx = x - (tx * T + 16), ly = y - (ty * T + 26);
      for (const c of colsArbol(sp)) if (colBloquea(c, who) && colDentro(c, lx, ly)) return true; }
    else if (tx === tx0 && ty === ty0) { const dx = x - (tx * T + 16), dy = (y - (ty * T + 25)) * 1.6, r = g.tree.big || g.tree.s === 'jungle' || g.tree.s === 'baobab' ? 9 : 6.5; if (dx * dx + dy * dy < r * r) return true; }
  }
  // matas y objetos del suelo con colisores puestos en el motor
  if (typeof gdAt === 'function') for (let ty = ty0 - 2; ty <= ty0 + 2; ty++) for (let tx = tx0 - 2; tx <= tx0 + 2; tx++) {
    const o0 = gdAt(tx, ty); if (!o0) continue;
    for (const o of o0.group || [o0]) { if (!o.cols && !o.col) continue; const lx = x - (o.px + o.w / 2), ly = y - o.py; for (const c of colsSuelo(o)) if (colBloquea(c, who) && colDentro(c, lx, ly)) return true; }
  }
  return false;
}
// ---------- Proyectiles, cultivos y máquinas animadas (tipos de Forja Sprite) ----------
//   · sprites/proyectiles/<id>.png  mirando a la DERECHA (el juego lo gira según vuela); tira = parpadeo.
//     <id>: el de la flecha (arrowIron…), o «flecha» para todas las flechas, «enemigo» para los disparos enemigos
//     y «magia» para el resto de proyectiles del jugador. 1 píxel = 1 unidad del mundo.
//   · sprites/cultivos/<id>.png     tira de 4 cuadros: semilla, brote, creciendo, maduro (wheat, carrot… o su nombre)
//   · sprites/bloques/<id>.png      si es una tira (varios cuadros), la máquina se anima mientras funciona
const csFr = set => (set && set.dirs && set.dirs.derecha && set.dirs.derecha.walk) || (set ? [set.raw] : []);
const csNow = () => performance.now();
function csProjSet(pj) {
  if (pj.arw) { const id = String(pj.arw).split('~')[0]; return csGet('proyectiles', id) || csGet('proyectiles', 'flecha'); }
  if (pj.arrow) return csGet('proyectiles', 'flecha');
  return csGet('proyectiles', pj.team === 'e' ? 'enemigo' : 'magia');
}
if (typeof drawCombat === 'function') { const d0 = drawCombat; drawCombat = (ctx, ...a) => {
  if (!CSPR.ready || typeof PROJ === 'undefined' || !PROJ.length) return d0(ctx, ...a);
  const mine = []; for (const pj of PROJ) { const set = csProjSet(pj); if (set) { mine.push([pj, set, pj.x]); pj.x = 1e9; } } // fuera de la vista: el dibujo de serie no lo pinta
  let r; try { r = d0(ctx, ...a); } finally { for (const [pj, , x] of mine) pj.x = x; }
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  for (const [pj, set] of mine) { const fr = csFr(set), im = fr[Math.floor(csNow() / 70) % fr.length]; ctx.save(); ctx.translate(pj.x, pj.y); ctx.rotate(Math.atan2(pj.vy, pj.vx)); ctx.drawImage(im, -im.width / 2, -im.height / 2); ctx.restore(); }
  ctx.imageSmoothingEnabled = sm; return r;
}; }
if (typeof DRAW !== 'undefined' && DRAW.crop && typeof CROP !== 'undefined') { const b0 = DRAW.crop.b; DRAW.crop.b = (c, b) => {
  const set = CSPR.ready && b && csGet('cultivos', b.crop, CROP[b.crop] && CROP[b.crop].n); if (!set) return b0(c, b);
  const fr = csFr(set), st = typeof cropStage === 'function' ? cropStage(b) : 3, im = fr[Math.min(fr.length - 1, Math.round(st * (fr.length - 1) / 3))];
  const s = 32 / Math.max(im.width, im.height), sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
  c.drawImage(im, -im.width * s / 2, 16 - im.height * s, im.width * s, im.height * s); c.imageSmoothingEnabled = sm;
}; }
// Bloques con tira: se dibuja encima el cuadro que toca (quieto si está apagado)
function csAnimBlocks() {
  if (typeof DRAW === 'undefined') return;
  for (const t in DRAW) { const set = csBlock(t), fr = csFr(set); if (!set || fr.length < 2) continue;
    DRAW[t].a = (ctx, b) => { if (b && b.off) return; const im = fr[Math.floor(csNow() / 120) % fr.length], sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, -16, -16, 32, 32); ctx.imageSmoothingEnabled = sm; }; }
}
csLoad();

// =====================================================================================
//  Mismo estilo para lo dibujado por código y lo que viene de imagen (tus sprites, SpriteCook…):
//  rejilla del mundo (1 píxel = 1 unidad), paleta «de árboles» y contorno de 1 píxel. Nada se quita: es el
//  mismo dibujo con el acabado común. Se puede apagar con CS_MISMO_ESTILO = false para comparar.
// =====================================================================================
let CS_MISMO_ESTILO = true;
const _csCod = new Map();
// Copia acabada de un lienzo hecho por código (enemigos): se guarda; el original no se toca
function csCodigo(key, cv) {
  if (!CS_MISMO_ESTILO || !cv || !cv.width) return cv; let o = _csCod.get(key); if (o) return o;
  o = csCanvasR(cv.width, cv.height); o.getContext('2d').drawImage(cv, 0, 0);
  csAcabar([o], CS_REJ, { sombra: true, borde: false }); _csCod.set(key, o); return o;
}
// Animales por código: todos sus cuadros juntos (los colores no bailan entre cuadros)
function csCodigoAnimal(id, s) {
  if (!CS_MISMO_ESTILO || !s || !s.f) return s; const key = 'AC|' + id; let o = _csCod.get(key); if (o) return o;
  const f = s.f.map(cv => { const c = csCanvasR(cv.width, cv.height); c.getContext('2d').drawImage(cv, 0, 0); return c; });
  csAcabar(f, ANIM_RES, { sombra: true, borde: false }); o = { ...s, f }; _csCod.set(key, o); return o;
}
// Personas (tu personaje, otros jugadores, aldeanos) en el mundo: se pintan en un lienzo aparte a 2 píxeles por unidad,
// se reducen a la rejilla del mundo con el acabado común y se ponen en su sitio. En las ventanas (inventario, ficha,
// creación del personaje) se ven grandes como siempre.
{ const v0 = drawAvatar, M = 48, AW = M * 2, AH = M * 2 + 24; let big = null, chico = null;
  drawAvatar = (ctx, look, equip, x, y, ang, walk, moving, sc = 2, held, swing) => {
    if (!CS_MISMO_ESTILO || !ctx || ctx.canvas !== cv) return v0(ctx, look, equip, x, y, ang, walk, moving, sc, held, swing);
    if (!big) { big = csCanvas(AW * 2, AH * 2); chico = csCanvas(AW, AH); }
    const X = Math.round(x), Y = Math.round(y), gb = big.getContext('2d'), gc = chico.getContext('2d');
    gb.setTransform(1, 0, 0, 1, 0, 0); gb.clearRect(0, 0, big.width, big.height); gb.setTransform(2, 0, 0, 2, 0, 0);
    v0(gb, look, equip, M, AH - 24, ang, walk, moving, sc, held, swing);
    gc.clearRect(0, 0, AW, AH); gc.imageSmoothingEnabled = true; gc.imageSmoothingQuality = 'high'; gc.drawImage(big, 0, 0, AW, AH);
    csAcabar([chico], 1, { borde: false, sinPaleta: true });
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(chico, X - M, Y - (AH - 24)); ctx.imageSmoothingEnabled = sm;
  };
}
// Animales: su dibujo se prepara en los ratos libres del navegador (antes, la primera vez que aparecía cada uno, 30-60 ms parado)
{ const ric = window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 12 }), 300)); let cola = null;
  const prep = dl => { try { if (!cola) cola = Object.keys(SPECIES);
      while (cola.length && dl.timeRemaining() > 14) { const k = cola.shift(); if (!_animSpr.has(k)) animalSprite(k); } } catch (e) { cola = []; }
    if (cola.length) ric(prep, { timeout: 5000 }); };
  setTimeout(() => ric(prep, { timeout: 5000 }), 6000); }
