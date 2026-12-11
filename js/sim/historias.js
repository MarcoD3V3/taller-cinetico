'use strict';
// =====================================================================================
//  Historias del mundo: lugares y personajes con pasado, repartidos por el mundo (deterministas por
//  semilla, como las máquinas antiguas). Te acercas y pulsas F.
//   1 El último relojero (torre)            2 Autómatas dormidos            3 Las cartas que nunca llegaron
//   4 El corazón que late bajo tierra       5 La guardiana del faro         6 El cazador y su perro
//   7 El bardo sin voz                      8 La niña que dibuja el futuro  9 El árbol de los nombres
//  10 La ciudad bajo el lago               11 La montaña del dragón        12 Las campanas del valle
//  13 El diario que se escribe solo        14 Tu estatua                   15 Herencia (modo difícil)
//  16 El rival                             17 La casa que cambia           18 El niño de la linterna
//  19 El mercado de medianoche             20 El mapa que alguien más dibuja
//  Se guarda en S.hist. No cambia el terreno: todo se dibuja encima, en píxeles.
// =====================================================================================
const HIS = { tipos: [], cache: new Map(), last: 0, ui: null, nino: null, rivalNpc: null, latT: 20, cartoT: 600 };
const hisD = () => S.hist || (S.hist = { done: {}, rel: 0, cartas: 0, lleva: null, notas: 0, cogido: {}, faro: {}, caz: {}, arbol: {}, lago: {}, campanas: 0, casa: {}, diario: [], estatuas: [], rival: 0, rivalFin: 0, carto: 0, autom: {} });
const hisDia = () => Math.floor(S.time / ((S.gen && S.gen.dayLen) || DAY_LEN));
const hisHora = () => { const dl = (S.gen && S.gen.dayLen) || DAY_LEN; return ((S.time % dl) / dl) * 24; };
const hisNoche = () => daylight() < 0.3;
const hisCuento = (t, x, c, life) => { if (typeof wvBanner === 'function') wvBanner(t, x, c || '#e8d8b0', life || 8); else toast(t + ': ' + x, true); };
const hisDar = (id, n) => { if (!ITEMS[id]) return; if (typeof invGive === 'function') invGive(id, n || 1, S.player.x, S.player.y); else invAdd(id, n || 1); invVersion++; };
const hisSuelta = (L, x, y) => { for (const [id, a, b] of L) if (ITEMS[id]) giSpawn(id, a + ((Math.random() * ((b || a) - a + 1)) | 0), x + (Math.random() - 0.5) * 20, y + 8, 0, 0, false); };
const hisMarca = (x, y, n) => { if (!S.marks) S.marks = []; if (!S.marks.some(m => m.x === x && m.y === y)) S.marks.push({ x, y, n }); };
const hisSon = (L) => { if (typeof tone !== 'function') return; L.forEach(([f, d, w, v, s, when]) => tone(f, d, w || 'sine', v || 0.04, s || 0, when || 0)); };
function hisDiario(txt) { const H = hisD(); H.diario.push({ d: hisDia() + 1, t: txt }); if (H.diario.length > 300) H.diario.shift(); }

// ---------- Colocación determinista ----------
function hisTipo(def) { def.cell = def.cell || 200; def.p = def.p ?? 0.5; def.w = def.w || 2; def.h = def.h || 2; def.r = def.r || 2; HIS.tipos.push(def); return def; }
function hisEn(def, ix, iy) {
  const k = def.id + '|' + ix + ',' + iy; if (HIS.cache.has(k)) return HIS.cache.get(k);
  let r = null; const sd = ((S.gen.seed | 0) ^ 0x4157) + def.id.length * 977 + def.id.charCodeAt(0) * 31;
  if (hash2(ix, iy, sd) < def.p) for (let i = 0; i < 10 && !r; i++) {
    const tx = ix * def.cell + 8 + Math.floor(hash2(ix * 7 + i, iy, sd + 1) * (def.cell - 16)), ty = iy * def.cell + 8 + Math.floor(hash2(ix, iy * 7 + i, sd + 2) * (def.cell - 16));
    if (Math.abs(ty) > 40000) continue;
    const c = peekChunk(tx >> CSH, ty >> CSH), c2 = peekChunk((tx + def.w) >> CSH, (ty + def.h) >> CSH); if (!c || !c2) return null; // aún sin generar
    if (def.agua) { let ok = true; for (let y = -2; y < def.h + 2 && ok; y++) for (let x = -2; x < def.w + 2 && ok; x++) { const g = GI[gnd(tx + x, ty + y)]; if (!g || g.liquid !== 'water' || /DEEP/.test(g.key || '')) ok = false; } if (ok) r = { x: tx, y: ty }; continue; }
    let ok = true; const l0 = lvAt(tx, ty);
    for (let y = 0; y < def.h && ok; y++) for (let x = 0; x < def.w && ok; x++) { const g = GI[gnd(tx + x, ty + y)]; if (!g || g.liquid || g.solid || g.tree || at(tx + x, ty + y) || lvAt(tx + x, ty + y) !== l0) ok = false; }
    if (ok && def.ok && !def.ok(tx, ty)) ok = false;
    if (ok) r = { x: tx, y: ty };
  }
  if (r) { r.k = def.id + ':' + r.x + ',' + r.y; r.def = def; r.cx = (r.x + def.w / 2) * T; r.cy = (r.y + def.h) * T; r.n = Math.floor(hash2(r.x, r.y, 99) * 1000); }
  HIS.cache.set(k, r); return r;
}
function hisCerca(def, px, py, R) { const out = [], tx = Math.floor(px / T), ty = Math.floor(py / T);
  for (let iy = Math.floor((ty - R) / def.cell); iy <= Math.floor((ty + R) / def.cell); iy++) for (let ix = Math.floor((tx - R) / def.cell); ix <= Math.floor((tx + R) / def.cell); ix++) { const s = hisEn(def, ix, iy); if (s && Math.abs(s.x - tx) < R && Math.abs(s.y - ty) < R) out.push(s); }
  return out; }
function hisTodosCerca(px, py, R) { const L = []; for (const d of HIS.tipos) if (!d.oculto || !d.oculto()) L.push(...hisCerca(d, px, py, R)); return L; }
const hisBioma = (tx, ty) => (BIOMES[biomeOf(tx, ty)] || {}).key || '';

// ---------- Dibujo en píxeles ----------
function hisPersona(c, x, y, o, t) {
  const X = Math.round(x), Y = Math.round(y), b = Math.round(Math.sin(t * 2 + (o.ph || 0)) * 0.6), s = o.esc || 1, R = (a, bb, w, h, col) => { c.fillStyle = col; c.fillRect(X + a * s, Y + bb * s - (a > -9 ? b : 0), w * s, h * s); };
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 6 * s, Y - 1, 12 * s, 3);
  R(-4, -8, 3, 8, o.pant || '#3a3a4a'); R(1, -8, 3, 8, o.pant || '#3a3a4a');
  R(-5, -18, 10, 11, o.ropa || '#6a5a8a'); R(-5, -18, 2, 11, 'rgba(255,255,255,.12)');
  R(-6, -17, 2, 8, o.ropa || '#6a5a8a'); R(4, -17, 2, 8, o.ropa || '#6a5a8a');
  R(-4, -26, 8, 8, o.piel || '#e0b090'); R(-4, -27, 8, 3, o.pelo || '#4a3020'); if (o.pelo2) R(-5, -26, 2, 6, o.pelo);
  c.fillStyle = '#1a1010'; c.fillRect(X - 2 * s, Y - 23 * s - b, s, s); c.fillRect(X + 1 * s, Y - 23 * s - b, s, s);
  if (o.capucha) { R(-5, -29, 10, 4, o.capucha); R(-5, -26, 2, 7, o.capucha); R(3, -26, 2, 7, o.capucha); }
  if (o.sombrero) { R(-6, -28, 12, 2, o.sombrero); R(-4, -32, 8, 4, o.sombrero); }
  if (o.baston) R(6, -20, 1, 20, '#7a5a3a');
  if (o.linterna) { R(6, -12, 3, 4, '#f0c060'); R(7, -14, 1, 2, '#3a3a3a'); }
  if (o.saluda) { const a = Math.sin(t * 6) > 0 ? -2 : 0; R(5, -24 + a, 2, 6, o.piel || '#e0b090'); }
}
function hisEtiqueta(c, s, txt) { const p = S.player; if (Math.hypot(p.x - s.cx, p.y - s.cy) > s.def.r * T + 10) return;
  c.font = '6px monospace'; c.textAlign = 'center'; const w = c.measureText(txt).width + 6, X = Math.round(s.cx), Y = Math.round(s.cy - (s.def.alto || 40) - 6);
  c.fillStyle = 'rgba(16,12,8,.75)'; c.fillRect(X - w / 2, Y - 6, w, 9); c.fillStyle = '#ffe9a8'; c.fillText(txt, X, Y + 1); }
const hisCasa = (c, x, y, w, h, pared, techo, roto) => { const X = Math.round(x), Y = Math.round(y);
  c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(X - 2, Y - 2, w + 4, 5); c.fillStyle = pared; c.fillRect(X, Y - h, w, h); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(X + w - 5, Y - h, 5, h);
  c.fillStyle = techo; for (let i = 0; i < 10; i++) c.fillRect(X - 3 + i * 1.5, Y - h - 2 - i * 1.6, w + 6 - i * 3, 2); if (roto) { c.fillStyle = '#2a2420'; c.fillRect(X + w * 0.55, Y - h - 9, 6, 5); }
  c.fillStyle = '#3a2618'; c.fillRect(X + w / 2 - 4, Y - 13, 8, 13); };

// ===================== 1. El último relojero =====================
const REL_TXT = ['«Fabricaba engranajes para la Ciudadela. Diminutos, como el que me traes. Cada uno movía una ciudad entera.»',
  '«Cuando llegó la Herrumbre, los grandes señores huyeron. Los relojeros nos quedamos: alguien tenía que seguir dando cuerda.»',
  '«Mi aprendiz se marchó a buscar piezas al norte. Nunca volvió. Desde entonces el reloj de esta torre está parado.»',
  '«Con esta ya casi está… ¿Oyes eso? El tic-tac. Hace cien años que no lo oía.»',
  '«¡Funciona! Mira la aguja grande: no marca la hora, señala un lugar. Ahí dejé lo último que hice. Ve. Y gracias, de verdad.»'];
hisTipo({ id: 'relojero', cell: 260, p: 0.55, w: 3, h: 2, r: 2.5, alto: 92,
  draw(c, s, t) { const X = s.x * T, Y = s.cy, H = hisD();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X + 4, Y - 3, 88, 6); c.fillStyle = '#7a7268'; c.fillRect(X + 18, Y - 86, 54, 86); c.fillStyle = '#5e574f'; c.fillRect(X + 58, Y - 86, 14, 86);
    for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(X + 18, Y - 80 + i * 9, 54, 1); }
    c.fillStyle = '#4a4440'; c.fillRect(X + 22, Y - 92, 10, 8); c.fillRect(X + 40, Y - 94, 10, 10); c.fillRect(X + 58, Y - 90, 12, 6); // almenas rotas
    const cx = X + 45, cy = Y - 62; c.fillStyle = '#e8dcc0'; c.fillRect(cx - 11, cy - 11, 22, 22); c.fillStyle = '#3a2a1a'; c.fillRect(cx - 12, cy - 12, 24, 1); c.fillRect(cx - 12, cy + 11, 24, 1);
    const ang = H.rel >= 5 ? t * 0.6 : 2.2, ang2 = H.rel >= 5 ? t * 0.05 : 0.9; for (let i = 0; i < 9; i++) { c.fillRect(Math.round(cx + Math.cos(ang) * i), Math.round(cy + Math.sin(ang) * i), 1, 1); if (i < 6) c.fillRect(Math.round(cx + Math.cos(ang2) * i), Math.round(cy + Math.sin(ang2) * i), 1, 1); }
    c.fillStyle = '#2a1e14'; c.fillRect(X + 38, Y - 16, 14, 16); c.fillStyle = '#5f7a44'; c.fillRect(X + 18, Y - 8, 10, 8); c.fillRect(X + 64, Y - 30, 8, 6);
    hisPersona(c, X + 82, Y, { ropa: '#5a4a3a', pelo: '#d8d8d8', piel: '#d8a888', baston: 1, pant: '#2a2a2a' }, t); hisEtiqueta(c, s, H.rel >= 5 ? 'Relojero' : 'F: hablar'); },
  f(s) { const H = hisD(); if (H.rel >= 5) { hisCuento('⌛ El relojero', '«El reloj sigue en marcha gracias a ti. Ve a donde señala la aguja, si no has ido ya.»'); return; }
    const n = invCount('piezaAntigua'); if (!n) { hisCuento('⌛ El último relojero', H.rel ? `«Todavía me faltan ${5 - H.rel} piezas. Búscalas en los montones de chatarra antigua y en los autómatas dormidos.»` : '«¿Un visitante? Hace años que nadie sube… Si encuentras piezas antiguas de reloj, tráemelas. Las hay entre la chatarra de los Artífices.»'); return; }
    invTake('piezaAntigua', 1); invVersion++; const txt = REL_TXT[H.rel]; H.rel++; hisSon([[660, 0.08, 'square', 0.03], [990, 0.08, 'square', 0.03, 0, 0.12]]);
    hisCuento(`⌛ Pieza ${H.rel} de 5`, txt, '#e0c060', 9);
    if (H.rel >= 5) { const a = hash2(s.x, s.y, 5) * 6.28, d = 60 + Math.floor(hash2(s.x, s.y, 6) * 40), mx = s.x + Math.round(Math.cos(a) * d), my = s.y + Math.round(Math.sin(a) * d);
      H.relDest = { x: mx, y: my }; hisMarca(mx, my, '⌛ Lo que señala el reloj'); hisDiario('Reparé el reloj del último relojero. Su aguja señala un lugar lejano.'); } } });
function hisRelDestino(c, t) { const H = hisD(); if (!H.relDest || H.done.relDest) return; const X = H.relDest.x * T + 16, Y = H.relDest.y * T + 24;
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 14, Y - 2, 28, 5); c.fillStyle = '#8a6a3a'; c.fillRect(X - 12, Y - 14, 24, 14); c.fillStyle = '#c8a050'; c.fillRect(X - 12, Y - 14, 24, 3); c.fillRect(X - 2, Y - 10, 4, 5);
  const g = 0.5 + 0.5 * Math.sin(t * 3); c.fillStyle = `rgba(255,220,120,${0.25 * g})`; c.fillRect(X - 16, Y - 20, 32, 22); }
function hisRelAbrir() { const H = hisD(), p = S.player; if (!H.relDest || H.done.relDest) return false; const X = H.relDest.x * T + 16, Y = H.relDest.y * T + 24; if (Math.hypot(p.x - X, p.y - Y) > 2 * T) return false;
  H.done.relDest = 1; hisDar('relojBolsillo', 1); hisSuelta([['coin', 60, 120], ['goldIngot', 2, 3]], X, Y); hisCuento('⌛ El último reloj', 'Dentro del cofre hay un reloj de bolsillo y una nota: «Para quien me devolvió el tiempo».', '#e0c060');
  hisSon([[523, 0.4, 'triangle'], [659, 0.4, 'triangle', 0.04, 0, 0.15], [784, 0.6, 'triangle', 0.04, 0, 0.3]]); hisDiario('Encontré el último reloj del relojero.'); hisRival(X, Y); return true; }

// Montones de chatarra antigua (dan piezas)
hisTipo({ id: 'chatarra', cell: 70, p: 0.32, w: 1, h: 1, r: 1.6, alto: 18,
  draw(c, s, t) { const X = s.x * T + 16, Y = s.cy - 6, H = hisD(), cog = !H.cogido[s.k];
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(X - 13, Y - 1, 26, 4); c.fillStyle = '#6a5a48'; c.fillRect(X - 12, Y - 6, 24, 6); c.fillStyle = '#8a7258'; c.fillRect(X - 8, Y - 10, 14, 5); c.fillStyle = '#a07a40'; c.fillRect(X - 4, Y - 14, 6, 5);
    c.fillStyle = '#5f7a44'; c.fillRect(X - 12, Y - 3, 5, 3); if (cog && Math.sin(t * 2 + s.n) > 0.7) { c.fillStyle = '#ffe9a0'; c.fillRect(X + 2, Y - 12, 1, 1); }
    if (cog) hisEtiqueta(c, s, 'F: rebuscar'); },
  f(s) { const H = hisD(); if (H.cogido[s.k]) { toast('Aquí ya no queda nada útil'); return; } H.cogido[s.k] = 1; hisDar('piezaAntigua', 1); if (Math.random() < 0.5) hisSuelta([['copperIngot', 1, 2], ['ironNugget', 1, 3]], s.cx, s.cy);
    toast('⚙ Entre la chatarra encuentras una pieza antigua de reloj'); hisSon([[880, 0.05, 'square', 0.025]]); } });

// ===================== 2. Autómatas dormidos =====================
const AUT = [['barriendo', '«…y cuando termine de barrer, la señora Ilsa volverá del mercado. Siempre vuelve a las cinco.» El autómata deja la escoba con cuidado y se apaga.'],
  ['con una carta', '«Entregar a: mi hijo, en la torre del este. Mensaje: perdóname por no ir a despedirte.» El autómata dobla la carta, la guarda en su pecho y se apaga.'],
  ['regando', '«Las rosas del jardín real necesitan agua cada mañana. Aunque ya no haya rey. Aunque ya no haya jardín.» Riega la tierra seca y se apaga.'],
  ['vigilando', '«Puesto de guardia número doce. Sin novedad. Sin novedad. Sin novedad desde hace… doscientos años.» Saluda al aire y se apaga.'],
  ['tocando una flauta', '«Esta canción era para su boda. No llegó a escucharla.» Toca cinco notas tristes y se apaga.'],
  ['cocinando', '«La sopa está lista, niños. ¿Niños?» Remueve la olla vacía, espera un momento y se apaga.']];
hisTipo({ id: 'automata', cell: 95, p: 0.36, w: 1, h: 1, r: 1.6, alto: 34,
  draw(c, s, t) { const X = s.x * T + 16, Y = s.cy - 4, H = hisD(), st = H.autom[s.k], viva = st && st.t && (performance.now() - st.t) < 5000, a = AUT[s.n % AUT.length], mov = viva ? Math.sin(t * 6) * 2 : 0;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 8, Y - 1, 16, 3);
    c.fillStyle = '#8a6a3a'; c.fillRect(X - 4, Y - 8, 3, 8); c.fillRect(X + 1, Y - 8, 3, 8); c.fillStyle = '#b08848'; c.fillRect(X - 6, Y - 20, 12, 12); c.fillStyle = '#7a5a2a'; c.fillRect(X + 2, Y - 20, 4, 12);
    c.fillStyle = '#c09a58'; c.fillRect(X - 4, Y - 28, 8, 8); c.fillStyle = viva ? '#7fe8ff' : '#2a2018'; c.fillRect(X - 2, Y - 25, 1, 1); c.fillRect(X + 1, Y - 25, 1, 1);
    c.fillStyle = '#b08848'; c.fillRect(X + 6, Y - 18 + mov, 2, 7); c.fillRect(X - 8, Y - 18 - mov, 2, 7);
    if (a[0] === 'barriendo') { c.fillStyle = '#8a6a3a'; c.fillRect(X + 8 + mov, Y - 14, 1, 14); c.fillStyle = '#c8a860'; c.fillRect(X + 6 + mov, Y - 2, 5, 2); }
    if (!st) { c.fillStyle = '#5f7a44'; c.fillRect(X - 6, Y - 22, 5, 3); c.fillRect(X + 1, Y - 30, 4, 2); c.fillRect(X - 4, Y - 4, 4, 2); }
    if (!st) hisEtiqueta(c, s, 'F: dar energía (2 redstone)'); },
  glow(c, s) { const st = hisD().autom[s.k]; if (st && st.t && performance.now() - st.t < 5000) { c.fillStyle = 'rgba(120,230,255,.25)'; c.fillRect(s.x * T + 8, s.cy - 34, 16, 14); } },
  f(s) { const H = hisD(); if (H.autom[s.k]) { toast('El autómata duerme para siempre. Parece en paz.'); return; }
    if (invCount('redstone') < 2) { toastErr('El autómata está parado a mitad de una tarea. Necesita energía: 2 de redstone'); return; }
    invTake('redstone', 2); invVersion++; H.autom[s.k] = { t: performance.now() }; const a = AUT[s.n % AUT.length]; hisSon([[220, 0.3, 'sawtooth', 0.03, 2], [440, 0.2, 'square', 0.02, 1, 0.3]]);
    setTimeout(() => { if (!S) return; hisCuento(`🤖 Un autómata ${a[0]}`, a[1], '#7fe8ff', 9); hisDar('piezaAntigua', 1); hisDiario(`Desperté a un autómata ${a[0]}. Terminó su tarea y se apagó.`); H.autom[s.k].t = 0; }, 4200); } });

// ===================== 3. Las cartas que nunca llegaron =====================
const CARTAS = [['Elsa a Tomás', '«Tomás: el trigo está alto y tú no estás. Vuelve antes de la cosecha. Te esperaré en el umbral.»', '«Elsa: si lees esto es que el camino me llevó más lejos de lo que pensé. Guarda el trigo. Guárdame un sitio.»'],
  ['Un padre a su hija', '«Pequeña: tu muñeca está en el arcón azul. No llores por la mudanza. La casa nueva tendrá ventanas grandes.»', '«Papá: encontré la muñeca. La casa nueva nunca la vimos. Pero la muñeca sí viajó conmigo, siempre.»'],
  ['El herrero al panadero', '«Te debo tres hogazas desde el invierno. Te las pago con esta herradura. Es la mejor que he hecho.»', '«Herrero: la herradura sigue colgada en mi puerta. Da suerte. Las hogazas eran un regalo, tonto.»'],
  ['Mira a su hermana', '«Hermana: me voy al mar. No se lo digas a madre hasta que esté lejos. Te escribiré desde cada puerto.»', '«Mira: madre lo supo enseguida. No se enfadó. Dijo que tú siempre olías a sal, incluso de niña.»'],
  ['Un aprendiz al relojero', '«Maestro: el norte está helado y no encuentro las piezas. Pero no volveré con las manos vacías. Lo prometo.»', '«Muchacho: no me importan las piezas. Vuelve. El reloj puede esperar. Yo ya no tanto.»']];
hisTipo({ id: 'cartero', cell: 220, p: 0.5, w: 1, h: 1, r: 1.8, alto: 34,
  draw(c, s, t) { const X = s.x * T + 16, Y = s.cy - 4, H = hisD(); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 9, Y - 1, 18, 3);
    c.fillStyle = '#7a6a5a'; c.fillRect(X - 4, Y - 8, 3, 8); c.fillRect(X + 1, Y - 8, 3, 8); c.fillStyle = '#4a5a7a'; c.fillRect(X - 6, Y - 20, 12, 12); c.fillStyle = '#a89878'; c.fillRect(X - 4, Y - 28, 8, 8); c.fillStyle = '#3a4a6a'; c.fillRect(X - 5, Y - 30, 10, 3);
    c.fillStyle = '#8a5a2a'; c.fillRect(X + 4, Y - 16, 7, 9); c.fillStyle = '#e8dcb8'; if (H.cartas < CARTAS.length) c.fillRect(X + 5, Y - 18, 5, 3); c.fillStyle = '#5f7a44'; c.fillRect(X - 6, Y - 10, 4, 3);
    hisEtiqueta(c, s, H.cartas < CARTAS.length ? (H.lleva ? 'Cartero (llevas una carta)' : 'F: coger una carta') : 'Cartero'); },
  f(s) { const H = hisD(); if (H.cartas >= CARTAS.length) { toast('La saca del cartero está vacía. Todas las cartas llegaron.'); return; }
    if (H.lleva || invCount('cartaAntigua')) { toast(`Primero entrega la carta de ${CARTAS[H.cartas][0]} en una casa en ruinas.`); return; }
    H.lleva = 1; hisDar('cartaAntigua', 1); const C = CARTAS[H.cartas]; hisCuento(`✉ Carta: ${C[0]}`, `${C[1]}\nLlévala a cualquier casa en ruinas: allí vivía el destinatario.`, '#e8dcb8', 9); } });
hisTipo({ id: 'casaRuina', cell: 75, p: 0.34, w: 2, h: 2, r: 2.2, alto: 46,
  draw(c, s, t) { hisCasa(c, s.x * T + 6, s.cy - 6, 52, 30, '#8a7a68', '#5a4030', true); c.fillStyle = '#5f7a44'; c.fillRect(s.x * T + 6, s.cy - 14, 10, 8); c.fillRect(s.x * T + 44, s.cy - 30, 8, 5);
    if (hisD().lleva) hisEtiqueta(c, s, 'F: entregar la carta'); },
  f(s) { const H = hisD(); if (!H.lleva || !invCount('cartaAntigua')) { toast('Una casa en ruinas. Huele a madera vieja y a recuerdos.'); return; }
    invTake('cartaAntigua', 1); invVersion++; const C = CARTAS[H.cartas]; H.lleva = null; H.cartas++; hisDar('respuestaAntigua', 1); hisSuelta([['coin', 15, 35]], s.cx, s.cy);
    hisCuento(`✉ Respuesta escondida (${H.cartas}/${CARTAS.length})`, `Bajo una tabla del suelo hay un papel doblado:\n${C[2]}`, '#e8dcb8', 10); hisDiario(`Entregué la carta de ${C[0]}. Encontré su respuesta.`); hisSon([[392, 0.5, 'sine'], [523, 0.6, 'sine', 0.03, 0, 0.2]]); } });

// ===================== 4. El corazón que late bajo tierra =====================
function hisLatido(dt) { if ((HIS.latT -= dt) > 0) return; HIS.latT = 90 + Math.random() * 120;
  if (!hisNoche() || (WX.cave || 0) > 0.5) return; const H = hisD(), A = S.antig ? S.antig.frag.length : 0, n = A + Object.keys(H.done).length + H.rel + H.cartas, f = Math.min(1, 0.25 + n / 14);
  for (let i = 0; i < 6; i++) { const w = i * 1.15; if (typeof tone === 'function') { tone(42, 0.22, 'sine', 0.05 * f, 0.8, w); tone(38, 0.25, 'sine', 0.04 * f, 0.8, w + 0.28); } }
  if (typeof HV_ONDAS !== 'undefined') for (let i = 0; i < 6; i++) setTimeout(() => { if (S && S.player) HV_ONDAS.push({ x: S.player.x, y: S.player.y + 10, t: 0, r: 30 * f }); }, i * 1150);
  if (!H.latido) { H.latido = 1; setTimeout(() => toast('…Bajo tus pies, algo late. Como un motor enorme que intenta arrancar.'), 2500); } }

// ===================== 5. La guardiana del faro =====================
hisTipo({ id: 'faro', cell: 170, p: 0.7, w: 2, h: 2, r: 2.4, alto: 100,
  ok(tx, ty) { for (let a = 0; a < 12; a++) for (const d of [3, 5]) { const g = GI[gnd(tx + Math.round(Math.cos(a / 12 * 6.28) * d), ty + Math.round(Math.sin(a / 12 * 6.28) * d))]; if (g && g.liquid === 'water' && /DEEP|OCEAN|SEA/.test(g.key || '')) return true; } return false; },
  draw(c, s, t) { const X = s.x * T + 32, Y = s.cy - 4, F = hisD().faro[s.k] || {};
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 16, Y - 2, 32, 5);
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#c84a3a' : '#ece4d8'; const w = 22 - i; c.fillRect(X - w / 2, Y - 10 - i * 9, w, 9); }
    c.fillStyle = '#3a3a44'; c.fillRect(X - 9, Y - 98, 18, 10); c.fillStyle = F.rep ? '#ffe090' : '#4a4a50'; c.fillRect(X - 6, Y - 96, 12, 6); c.fillStyle = '#2a2a30'; c.fillRect(X - 10, Y - 102, 20, 4);
    c.fillStyle = '#2a1e14'; c.fillRect(X - 4, Y - 12, 8, 12);
    if (!F.fin) hisPersona(c, X + 22, Y, { ropa: '#4a5a7a', pelo: '#e0e0e0', piel: '#e0b8a0', pelo2: 1, baston: 1 }, t); hisEtiqueta(c, s, F.fin ? 'Faro' : 'F: hablar'); },
  glow(c, s, t) { const F = hisD().faro[s.k] || {}; if (!F.rep || daylight() > 0.4) return; const X = s.x * T + 32, Y = s.cy - 97, a = t * 0.8;
    c.fillStyle = 'rgba(255,230,150,.16)'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a - 0.12) * 260, Y + Math.sin(a - 0.12) * 120); c.lineTo(X + Math.cos(a + 0.12) * 260, Y + Math.sin(a + 0.12) * 120); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,230,150,.5)'; c.fillRect(X - 6, Y - 3, 12, 6);
    if (F.noche === hisDia() && !F.fin) { const sx = X + 140 + Math.sin(t * 0.2) * 20, sy = Y + 110, al = Math.min(1, (t % 60) / 4) * 0.35; c.fillStyle = `rgba(200,220,255,${al})`; // barco fantasma
      c.fillRect(sx - 20, sy, 40, 6); c.fillRect(sx - 14, sy + 6, 28, 3); c.fillRect(sx - 1, sy - 30, 2, 30); c.fillRect(sx + 1, sy - 28, 14, 18); c.fillRect(sx - 14, sy - 24, 13, 14); if (Math.sin(t * 3) > 0) { c.fillStyle = `rgba(255,240,180,${al * 2})`; c.fillRect(sx + 16, sy - 4, 3, 3); } } },
  f(s) { const H = hisD(), F = H.faro[s.k] || (H.faro[s.k] = {});
    if (F.fin) { toast('El faro brilla solo. Ya nadie espera en la puerta.'); return; }
    if (F.rep) { if (F.noche !== hisDia() && hisNoche()) { F.noche = hisDia(); hisCuento('🗼 La guardiana', '«Mira… allí, en el horizonte. Es su barco. Ha visto la luz.» El barco fantasma enciende su farol tres veces y se desvanece. «Ya puedo descansar.»', '#a8c8ff', 10);
        setTimeout(() => { if (!S) return; F.fin = 1; hisDar('chalGuardiana', 1); hisSuelta([['coin', 40, 80], ['pearl', 1, 2]], s.cx, s.cy); hisDiario('La guardiana del faro vio volver el barco y descansó en paz.'); }, 9000); }
      else toast('«Vuelve de noche, cuando la luz se vea en el mar.»'); return; }
    if (invCount('glass') >= 4 && invCount('copperIngot') >= 2) { invTake('glass', 4); invTake('copperIngot', 2); invVersion++; F.rep = 1; hisSon([[330, 0.4, 'triangle'], [495, 0.6, 'triangle', 0.04, 0, 0.2]]);
      hisCuento('🗼 El faro vuelve a brillar', '«¡La luz! Hacía treinta años… Vuelve esta noche. Si él sigue ahí fuera, la verá.»', '#ffe090', 9); return; }
    hisCuento('🗼 La guardiana del faro', '«Mi marido salió a pescar una noche de tormenta y la lámpara se rompió. No volvió. Si me traes 4 de vidrio y 2 lingotes de cobre, la arreglaré. Quizá aún pueda encontrar el camino a casa.»', '#a8c8ff', 10); } });

// ===================== 6. El cazador y su perro =====================
hisTipo({ id: 'cazador', cell: 220, p: 0.5, w: 2, h: 1, r: 2, alto: 40, ok: (tx, ty) => /forest|taiga|grove|wood|pine|jungle/i.test(hisBioma(tx, ty)),
  draw(c, s, t) { const X = s.x * T + 32, Y = s.cy - 4, C = hisD().caz[s.k] || {};
    c.fillStyle = '#6a4a2a'; c.fillRect(X - 30, Y - 6, 18, 6); c.fillStyle = '#c84a2a'; c.fillRect(X - 26, Y - 10, 3, 5); c.fillStyle = '#ffa040'; if (Math.sin(t * 9) > 0) c.fillRect(X - 25, Y - 12, 1, 2); // hoguera
    if (C.fase !== 4) hisPersona(c, X, Y, { ropa: '#5a6a3a', pelo: '#3a2a1a', piel: '#c89070', sombrero: '#4a3a2a', saluda: !C.fase }, t);
    else { hisPersona(c, X, Y, { ropa: '#5a6a3a', pelo: '#3a2a1a', piel: '#c89070', sombrero: '#4a3a2a' }, t); c.fillStyle = '#8a5a3a'; c.fillRect(X + 8, Y - 7, 9, 5); c.fillRect(X + 15, Y - 10, 4, 4); }
    hisEtiqueta(c, s, C.fase === 4 ? 'Cazador' : 'F: hablar'); },
  f(s) { const H = hisD(), C = H.caz[s.k] || (H.caz[s.k] = { fase: 0 });
    if (C.fase === 0) { const a = hash2(s.x, s.y, 8) * 6.28; C.pistas = [0, 1, 2].map(i => ({ x: s.x + Math.round(Math.cos(a + i * 0.5) * (14 + i * 9)), y: s.y + Math.round(Math.sin(a + i * 0.5) * (14 + i * 9)) })); C.fase = 1;
      hisCuento('🐕 El cazador', '«¿Has visto a Brasa? Mi perra. Se fue tras un ciervo hace tres inviernos… La sigo buscando. Si encuentras huellas, síguelas, por favor.»\nBusca rastros por el bosque cercano.', '#c8a070', 10); return; }
    if (C.fase < 4) { if (C.fase === 3 && invCount('collarViejo')) { invTake('collarViejo', 1); invVersion++; C.fase = 4; hisCuento('🐕 Brasa', '«Su collar… ¿Y dices que está viva? ¿Con cachorros? Ja… esa perra testaruda. Llévate uno. Ella querría que alguien bueno lo cuidara.»', '#c8a070', 10);
        const sp = SPECIES.dog ? 'dog' : SPECIES.wolf ? 'wolf' : null; if (sp) { const hp = Math.round((30 + SPECIES[sp].s * 8) * (typeof CM === 'function' ? CM().petHp : 1)); (S.pets || (S.pets = [])).push({ sp, x: S.player.x + 16, y: S.player.y, hp, mhp: hp, mode: 'follow', prodT: 0, cd: 0, nombre: 'Ascua' }); toast('🐾 Un cachorro te sigue. Se llama Ascua.', true); }
        hisDiario('Encontré a Brasa, la perra del cazador. Adopté a uno de sus cachorros.'); return; }
      toast(['«Sigue buscando, por favor.»', '«Las huellas iban hacia el norte… o eso creo.»', '«Si encuentras su collar, tráemelo.»'][C.fase - 1]); return; }
    toast('«Brasa está bien. Eso es lo que importa.»'); } });
function hisCazPistas(c, t) { const H = hisD(); for (const k in H.caz) { const C = H.caz[k]; if (!C.pistas || C.fase < 1 || C.fase > 3) continue; const q = C.pistas[C.fase - 1], X = q.x * T + 16, Y = q.y * T + 20;
  if (C.fase < 3) { for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(50,30,15,.55)'; const px = X - 20 + i * 7, py = Y + (i % 2) * 4; c.fillRect(px, py, 3, 2); c.fillRect(px - 1, py - 2, 1, 1); c.fillRect(px + 1, py - 2, 1, 1); c.fillRect(px + 3, py - 2, 1, 1); } }
  else { c.fillStyle = '#6a4a2a'; c.fillRect(X - 12, Y - 4, 24, 6); c.fillStyle = '#8a5a3a'; c.fillRect(X - 6, Y - 9, 10, 6); c.fillRect(X + 2, Y - 12, 4, 4); for (let i = 0; i < 3; i++) { c.fillStyle = '#a07050'; c.fillRect(X - 10 + i * 6, Y - 3 + Math.round(Math.sin(t * 4 + i)), 4, 3); } } } }
function hisCazTick() { const H = hisD(), p = S.player; for (const k in H.caz) { const C = H.caz[k]; if (!C.pistas || C.fase < 1 || C.fase > 3) continue; const q = C.pistas[C.fase - 1];
  if (Math.hypot(p.x - (q.x * T + 16), p.y - (q.y * T + 20)) < 1.6 * T) { if (C.fase === 1) { C.fase = 2; toast('🐾 Huellas de perro. Van más lejos, hacia la espesura.'); }
    else if (C.fase === 2) { C.fase = 3; toast('🐾 Más huellas… y pelos rojizos enganchados en las zarzas. Está cerca.'); }
    else if (C.fase === 3 && !invCount('collarViejo') && !C.collar) { C.collar = 1; hisDar('collarViejo', 1); hisCuento('🐕 Una perra vieja', 'Una perra de pelo rojizo, canosa, cuida a tres cachorros en una madriguera. Lleva un collar gastado: «Brasa». Te deja cogerlo. Llévaselo al cazador.', '#c8a070', 9); } } } }

// ===================== 7. El bardo sin voz =====================
const BARDO_NOTAS = [523, 587, 659, 784, 880, 784, 659, 523];
hisTipo({ id: 'bardo', cell: 240, p: 0.5, w: 2, h: 1, r: 2, alto: 40,
  draw(c, s, t) { const X = s.x * T + 32, Y = s.cy - 4, H = hisD(); hisPersona(c, X, Y, { ropa: '#8a3a5a', pelo: '#c08040', piel: '#e0b090', sombrero: '#5a2a4a' }, t);
    c.fillStyle = '#c08a4a'; c.fillRect(X + 4, Y - 16, 6, 6); c.fillStyle = '#7a5a2a'; c.fillRect(X + 9, Y - 20, 8, 1);
    if (H.bardoFin && Math.sin(t * 2) > 0) { c.fillStyle = '#ffe9a8'; c.fillRect(X + 12, Y - 30 - (t * 10 % 10), 2, 3); } hisEtiqueta(c, s, H.bardoFin ? 'Bardo' : 'F: hablar'); },
  f(s) { const H = hisD(); if (H.bardoFin) { hisSon(BARDO_NOTAS.map((f, i) => [f, 0.25, 'triangle', 0.03, 0, i * 0.22])); toast('🎵 El bardo toca su canción para ti'); return; }
    const n = invCount('notaPiedra'); if (n) { invTake('notaPiedra', n); invVersion++; H.notas += n; }
    hisSon(BARDO_NOTAS.slice(0, Math.min(8, H.notas)).map((f, i) => [f, 0.25, 'triangle', 0.035, 0, i * 0.22]));
    if (H.notas >= 6) { H.bardoFin = 1; setTimeout(() => { if (!S) return; hisCuento('🎵 ¡La canción completa!', '«¡Mi voz! ¡Ha vuelto!» El bardo canta y, por un momento, todo el valle parece escuchar. Te regala su laúd.', '#ffb0d8', 10); hisDar('laudBardo', 1); hisSuelta([['coin', 50, 90]], s.cx, s.cy);
        if (typeof fxBurst === 'function') fxBurst(s.cx, s.cy - 30, 60, { col: '#ffd0f0', sp: 120, life: 1.5, size: 2, up: 40 }); hisDiario('El bardo recuperó su voz gracias a las notas de piedra.'); }, 2000); return; }
    hisCuento('🎵 El bardo sin voz', n ? `Mueve los labios sin sonido y señala las notas. Lleva ${H.notas} de 6. Toca lo que recuerda…` : 'Una bruja le robó la voz y la escondió en piedras con notas grabadas, repartidas por el mundo. Por señas te pide que le traigas 6.', '#ffb0d8', 9); } });
hisTipo({ id: 'piedraNota', cell: 85, p: 0.3, w: 1, h: 1, r: 1.5, alto: 22,
  draw(c, s, t) { const X = s.x * T + 16, Y = s.cy - 6, cog = hisD().cogido[s.k]; c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 7, Y - 1, 14, 3); c.fillStyle = '#8a8a96'; c.fillRect(X - 6, Y - 18, 12, 18); c.fillStyle = '#6a6a76'; c.fillRect(X + 2, Y - 18, 4, 18);
    if (!cog) { c.fillStyle = '#2a2a3a'; c.fillRect(X - 2, Y - 13, 1, 6); c.fillRect(X - 3, Y - 8, 2, 2); c.fillRect(X - 2, Y - 13, 4, 1); hisEtiqueta(c, s, 'F: arrancar la nota'); } },
  glow(c, s, t) { if (hisD().cogido[s.k] || !hisNoche()) return; c.fillStyle = `rgba(200,180,255,${0.2 + 0.15 * Math.sin(t * 2 + s.n)})`; c.fillRect(s.x * T + 10, s.cy - 22, 12, 14); },
  f(s) { const H = hisD(); if (H.cogido[s.k]) return; H.cogido[s.k] = 1; hisDar('notaPiedra', 1); hisSon([[BARDO_NOTAS[s.n % 8], 0.5, 'triangle', 0.04]]); toast('🎵 La piedra suelta una nota al tocarla. Te la llevas.'); } });

// ===================== 8. La niña que dibuja el futuro =====================
function hisProfecia() { const L = []; const nx = WX.next || '';
  if (/storm/.test(nx)) L.push('nubes negras y rayos que caen sobre los árboles'); else if (/rain/.test(nx)) L.push('lluvia cayendo sobre tejados'); else if (/snow|blizzard/.test(nx)) L.push('copos de nieve enormes'); else if (/heat/.test(nx)) L.push('un sol enorme que lo seca todo'); else if (/fog/.test(nx)) L.push('una niebla espesa con ojos dentro');
  if (typeof _bloodMoon !== 'undefined' && (_bloodMoon || (hisDia() % 10 === 9))) L.push('una luna roja con monstruos debajo');
  if (typeof EV !== 'undefined' && EV.enfr && EV.enfr.met < 60 && hisNoche()) L.push('piedras de fuego cayendo del cielo');
  if (typeof S.wb !== 'undefined' && S.wb) L.push('un gigante que hace temblar el suelo');
  if (!L.length) L.push(['a ti, de pie en lo alto de una montaña', 'un barco fantasma en el mar', 'un pájaro gigante tapando el sol', 'un pozo que habla'][(hisDia()) % 4]);
  return L; }
hisTipo({ id: 'nina', cell: 200, p: 0.5, w: 2, h: 2, r: 2.4, alto: 46,
  draw(c, s, t) { hisCasa(c, s.x * T + 4, s.cy - 6, 50, 28, '#c8a888', '#8a3a2a', false); hisPersona(c, s.x * T + 58, s.cy - 2, { ropa: '#d86a8a', pelo: '#e0a040', piel: '#f0c0a0', esc: 0.75, pelo2: 1 }, t); hisEtiqueta(c, s, 'F: ver sus dibujos'); },
  f(s) { const L = hisProfecia(); hisDar('dibujoNina', 1); hisCuento('✏ La niña que dibuja el futuro', `Te enseña su último dibujo, hecho con carbón: ${L.join('; ')}.\n«Lo soñé anoche. Siempre pasa lo que dibujo.»`, '#f0c0d0', 10);
    hisD().ninaVista = 1; } });

// ===================== 9. El árbol de los nombres =====================
hisTipo({ id: 'arbolNombres', cell: 260, p: 0.5, w: 3, h: 2, r: 2.6, alto: 110, ok: (tx, ty) => /forest|grove|plains|meadow|wood/i.test(hisBioma(tx, ty)),
  draw(c, s, t) { const X = s.x * T + 48, Y = s.cy - 4, A = hisD().arbol[s.k], flor = A != null && (hisDia() % (4 * (typeof SEASON_DAYS !== 'undefined' ? SEASON_DAYS : 10))) === A % (4 * (typeof SEASON_DAYS !== 'undefined' ? SEASON_DAYS : 10));
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 46, Y - 4, 92, 10); c.fillStyle = '#5a3e26'; c.fillRect(X - 10, Y - 60, 20, 60); c.fillStyle = '#4a321e'; c.fillRect(X + 4, Y - 60, 6, 60); c.fillRect(X - 18, Y - 6, 36, 6);
    for (let i = 0; i < 8; i++) { c.fillStyle = '#c8a878'; c.fillRect(X - 7 + (i % 3) * 5, Y - 52 + i * 5, 3, 1); }
    const hoja = flor ? ['#f0a8c8', '#ffd0e0', '#e888b0'] : ['#3a6a2a', '#4a8a3a', '#2a5a22'];
    for (let i = 0; i < 26; i++) { const a = hash2(i, s.x, 7) * 6.28, r = hash2(i, s.y, 8) * 38, sw = Math.sin(t * 1.2 + i) * 1.5; c.fillStyle = hoja[i % 3]; c.fillRect(Math.round(X + Math.cos(a) * r * 1.2 - 10 + sw), Math.round(Y - 86 + Math.sin(a) * r * 0.6 - 8), 22, 14); }
    if (flor) for (let i = 0; i < 8; i++) { c.fillStyle = '#ffd0e0'; c.fillRect(Math.round(X - 40 + ((t * 12 + i * 23) % 80)), Math.round(Y - 60 + ((t * 18 + i * 31) % 60)), 2, 1); }
    hisEtiqueta(c, s, A != null ? 'Tu nombre está tallado aquí' : 'F: tallar tu nombre'); },
  f(s) { const H = hisD(); if (H.arbol[s.k] != null) { toast('Tu nombre sigue ahí, entre cientos de nombres antiguos. Florecerá cada año en este día.'); return; }
    H.arbol[s.k] = hisDia(); hisCuento('🌳 El árbol de los nombres', 'Entre los nombres tallados hay familias enteras, parejas, niños. Talas el tuyo junto a ellos. El árbol florecerá cada año en este mismo día.', '#f0a8c8', 9);
    hisSuelta([['coin', 20, 40]], s.cx, s.cy); hisDiario('Tallé mi nombre en el Árbol de los Nombres.'); } });

// ===================== 10. La ciudad bajo el lago =====================
hisTipo({ id: 'lagoCiudad', cell: 210, p: 0.75, w: 4, h: 4, r: 3, alto: 40, agua: true,
  draw(c, s, t) { const X = s.x * T, Y = s.y * T, seco = WX.type === 'heat' && WX.int > 0.3, H = hisD();
    const a = seco ? 1 : 0.22; c.globalAlpha = a; c.fillStyle = seco ? '#7a6a58' : '#14303f';
    c.fillRect(X + 10, Y + 40, 30, 24); c.fillRect(X + 60, Y + 30, 34, 30); c.fillRect(X + 30, Y + 80, 40, 26); c.fillStyle = seco ? '#6a3a2a' : '#0e2430'; c.fillRect(X + 8, Y + 34, 34, 6); c.fillRect(X + 58, Y + 24, 38, 6); c.fillRect(X + 28, Y + 74, 44, 6);
    c.fillStyle = seco ? '#8a8070' : '#123040'; c.fillRect(X + 96, Y + 20, 14, 56); c.fillRect(X + 92, Y + 14, 22, 8); c.fillRect(X + 101, Y + 4, 4, 10); c.globalAlpha = 1;
    if (seco) { c.fillStyle = 'rgba(90,70,50,.5)'; c.fillRect(X, Y + 110, 128, 8); hisEtiqueta(c, s, H.lago[s.k] === hisDia() ? 'Ciudad hundida' : 'F: explorar el campanario'); } },
  f(s) { const H = hisD(); if (!(WX.type === 'heat' && WX.int > 0.3)) { toast('Bajo el agua quieta se ven tejados y un campanario. Si bajara el agua…'); return; }
    if (H.lago[s.k] === hisDia()) { toast('Ya exploraste la ciudad en esta sequía.'); return; } H.lago[s.k] = hisDia();
    hisSuelta([['coin', 40, 90], ['goldIngot', 1, 2], ['pearl', 1, 3]], s.cx, s.cy); hisCuento('🔔 La ciudad bajo el lago', 'En el campanario, entre algas secas, hay un libro de registros: «El dique se rompió una noche de fiesta. Nadie tuvo tiempo de huir. Que la campana suene por nosotros».', '#a8d8f0', 10);
    hisSon([[196, 2, 'sine', 0.05, 0.98], [294, 2, 'sine', 0.03, 0.98, 0.1]]); hisDiario('Exploré la ciudad hundida durante una sequía.'); }, oculto: () => false });

// ===================== 11. La montaña del dragón =====================
hisTipo({ id: 'dragon', cell: 320, p: 0.6, w: 4, h: 2, r: 3, alto: 70, ok: (tx, ty) => { let mn = 99; for (let a = 0; a < 8; a++) mn = Math.min(mn, lvAt(tx + Math.round(Math.cos(a) * 10), ty + Math.round(Math.sin(a) * 10))); return lvAt(tx, ty) - mn >= 2; },
  draw(c, s, t) { const X = s.x * T + 64, Y = s.cy - 4, inv = WX.type === 'snow' || WX.type === 'blizzard' || (typeof seasonK === 'function' && seasonK() === 'winter');
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 62, Y - 4, 124, 8); const roc = '#6a6660', osc = '#4e4a46';
    c.fillStyle = roc; c.fillRect(X - 60, Y - 24, 120, 24); c.fillRect(X - 40, Y - 44, 70, 22); c.fillRect(X + 10, Y - 60, 46, 20); c.fillStyle = osc; c.fillRect(X + 40, Y - 60, 16, 60); c.fillRect(X - 60, Y - 10, 120, 10);
    c.fillStyle = roc; c.fillRect(X + 54, Y - 52, 18, 12); c.fillStyle = '#2a2622'; c.fillRect(X + 60, Y - 48, 3, 2); c.fillRect(X + 66, Y - 48, 3, 2); c.fillStyle = '#e8c860'; c.fillRect(X + 44, Y - 54, 4, 2); // ojo
    for (let i = 0; i < 5; i++) { c.fillStyle = osc; c.fillRect(X - 30 + i * 14, Y - 50 - (i % 2) * 6, 6, 8); }
    if (inv) for (let i = 0; i < 6; i++) { const u = ((t * 0.6 + i / 6) % 1); c.fillStyle = `rgba(235,240,245,${0.5 * (1 - u)})`; c.fillRect(Math.round(X + 72 + u * 30), Math.round(Y - 48 - u * 20 + Math.sin(u * 9) * 3), 4 + u * 6, 3 + u * 4); }
    hisEtiqueta(c, s, hisD().done[s.k] ? 'La cima del dragón' : 'F: subir a la cima'); },
  f(s) { const H = hisD(); if (H.done[s.k]) { toast('Desde la cabeza del dragón se ve medio mundo. Ya tienes su regalo.'); return; } H.done[s.k] = 1;
    const jefes = S.bossesDown ? Object.values(S.bossesDown).reduce((a, b) => a + b, 0) : 0, hist = Object.keys(H.done).length + H.rel + H.cartas, m = jefes + hist;
    const premio = m >= 8 ? [['starShard', 3, 5], ['goldIngot', 3, 5]] : m >= 3 ? [['starShard', 1, 2], ['goldIngot', 1, 3]] : [['coin', 30, 60], ['copperIngot', 2, 4]];
    hisSuelta(premio, s.cx, s.cy); hisCuento('🐉 La montaña del dragón', m >= 8 ? 'Al tocar la roca de la cabeza, el «ojo» se abre un instante y te mira con respeto. A tus pies brilla un tesoro antiguo.' : m >= 3 ? 'La roca está tibia, como si respirara. Entre las escamas de piedra encuentras algo valioso.' : 'Solo es roca… ¿o no? Notas un temblor lento, como un ronquido. Quizá el dragón te premie más cuando hayas hecho grandes cosas.', '#e8c860', 10); hisDiario('Subí a la cima de la Montaña del Dragón.'); } });

// ===================== 12. Las campanas del valle =====================
hisTipo({ id: 'campana', cell: 130, p: 0.32, w: 1, h: 1, r: 1.6, alto: 20, ok: (tx, ty) => { let mx = -99; for (let a = 0; a < 8; a++) mx = Math.max(mx, lvAt(tx + Math.round(Math.cos(a) * 8), ty + Math.round(Math.sin(a) * 8))); return mx - lvAt(tx, ty) >= 1; },
  draw(c, s, t) { const X = s.x * T + 16, Y = s.cy - 6, ok = hisD().cogido[s.k];
    if (!ok) { c.fillStyle = 'rgba(70,50,30,.6)'; c.fillRect(X - 8, Y - 3, 16, 5); c.fillStyle = '#a08840'; c.fillRect(X - 3, Y - 6, 6, 3); hisEtiqueta(c, s, 'F: desenterrar'); }
    else { c.fillStyle = '#6a4a2a'; c.fillRect(X - 10, Y - 26, 2, 26); c.fillRect(X + 8, Y - 26, 2, 26); c.fillRect(X - 10, Y - 28, 20, 3); const sw = Math.sin(t * 2) * 2; c.fillStyle = '#c8a850'; c.fillRect(X - 5 + sw, Y - 24, 10, 10); c.fillRect(X - 6 + sw, Y - 15, 12, 2); } },
  f(s) { const H = hisD(); if (H.cogido[s.k]) return; H.cogido[s.k] = 1; H.campanas++; hisDar('campanita', 1); hisSon([[440, 2.5, 'sine', 0.05, 0.99], [660, 2, 'sine', 0.025, 0.99, 0.02]]);
    if (typeof fxBurst === 'function') fxBurst(s.cx, s.cy - 10, 40, { col: '#ffe0a0', sp: 90, life: 1.2, size: 1.8, up: 30 });
    for (let i = 0; i < 3; i++) { const sps = ['rabbit', 'deer', 'fox', 'bird'].filter(k => SPECIES[k]); if (!sps.length) break; const sp = sps[i % sps.length], c0 = getChunk((s.x + 3) >> CSH, s.y >> CSH); ANIMALS.push({ sp, x: s.cx + (i - 1) * 40, y: s.cy + 30, tx: s.cx, ty: s.cy, t: 2, face: 1, ph: 0, ck: ckey(c0.cx, c0.cy), cx: c0.cx, cy: c0.cy }); }
    hisCuento(`🔔 Campana del valle (${H.campanas})`, 'Al sacarla de la tierra, suena sola. El sonido despierta el valle: brotan flores, llegan animales y el viento cambia.', '#ffe0a0', 8); hisDiario('Desenterré una de las campanas del valle.'); } });
function hisCampanasSonido(dt) { HIS.campT = (HIS.campT || 8) - dt; if (HIS.campT > 0) return; HIS.campT = 12 + Math.random() * 10; const p = S.player, H = hisD();
  const L = hisCerca(HIS.tipos.find(d => d.id === 'campana'), p.x, p.y, 28).filter(s => !H.cogido[s.k]); if (!L.length || typeof AC === 'undefined' || !AC) return; const s = L[0], d = Math.hypot(s.cx - p.x, s.cy - p.y) / T, v = Math.max(0, 1 - d / 28) * 0.03;
  try { const pan = AC.createStereoPanner(); pan.pan.value = Math.max(-1, Math.min(1, (s.cx - p.x) / (12 * T))); pan.connect(MG); tone(440, 2, 'sine', v, 0.995, 0, pan); tone(660, 1.6, 'sine', v * 0.5, 0.995, 0.02, pan); } catch (e) { } }

// ===================== 13. El diario que se escribe solo =====================
function hisDiarioAbrir() { const H = hisD(); if (HIS.ui) return; const d = document.createElement('div'); HIS.ui = d; ui.open = 'diario';
  d.style.cssText = 'position:fixed;inset:6% 18%;background:#e8d8b0;color:#2a1c10;border:4px solid #6a4a2a;box-shadow:0 0 0 4px #2a1c10,0 10px 40px #000a;padding:22px 30px;overflow:auto;z-index:9999;font:14px/1.6 monospace;image-rendering:pixelated';
  const e = H.diario.slice().reverse(); d.innerHTML = `<h2 style="margin:0 0 12px;font-size:18px">📖 Diario del aventurero</h2>${e.length ? e.map(x => `<p style="margin:0 0 8px"><b>Día ${x.d}.</b> ${x.t.replace(/</g, '&lt;')}</p>`).join('') : '<p>Las páginas están en blanco… por ahora.</p>'}<p style="opacity:.6;margin-top:16px">(clic o Esc para cerrar)</p>`;
  const cerrar = () => { d.remove(); HIS.ui = null; if (ui.open === 'diario') ui.open = null; removeEventListener('keydown', k, true); }; const k = ev => { if (ev.key === 'Escape' || ev.key === 'f' || ev.key === 'F') { ev.stopPropagation(); ev.preventDefault(); cerrar(); } };
  d.addEventListener('click', cerrar); addEventListener('keydown', k, true); document.body.appendChild(d); hisSon([[300, 0.08, 'triangle', 0.02]]); }
{ const g0 = gainXP; gainXP = (k, n) => { const pc = S && S.pc, a = pc && pc.lv ? pc.lv[k] || 0 : 0, r = g0(k, n); try { if (pc && pc.lv && (pc.lv[k] || 0) > a && SKILLS[k]) hisDiario(`Subí ${SKILLS[k][0]} a nivel ${pc.lv[k]}.`); } catch (e) { } return r; }; }
{ const d0 = die; die = (...a) => { try { hisDiario(`Caí. Causa: ${(S.pc && S.pc.cause) || 'heridas'}. Me levanté otra vez.`); hisHerenciaMuerte(); } catch (e) { } return d0(...a); }; }

// ===================== 14. Tu estatua =====================
if (typeof bossDefeated === 'function') { const b0 = bossDefeated; bossDefeated = (f, ...a) => { const r = b0(f, ...a); try { const H = hisD(), n = (f.D && f.D.n) || 'un jefe'; hisDiario(`Derroté a ${n}.`);
  if (H.estatuas.length < 8) { H.estatuas.push({ n, d: hisDia() }); setTimeout(() => { if (S) toast(`🗿 Los aldeanos levantan una estatua tuya por vencer a ${n}`, true); }, 4000); } } catch (e) { } return r; }; }
function hisEstatuaPos(i) { const core = typeof L !== 'undefined' && L.core && L.core[0]; const bx = core ? core.x : Math.floor(((S.spawn && S.spawn.x) || 0) / T), by = core ? core.y : Math.floor(((S.spawn && S.spawn.y) || 0) / T); const a = i * 0.8 + 0.4; return { x: (bx + Math.cos(a) * 5) * T + 16, y: (by + Math.sin(a) * 4 + 2) * T + 24 }; }
function hisEstatuas(items, c, x0, y0, x1, y1, t) { const H = hisD(); H.estatuas.forEach((e, i) => { const p = hisEstatuaPos(i); if (p.x < x0 * T - 64 || p.x > x1 * T + 64 || p.y < y0 * T - 64 || p.y > y1 * T + 96) return;
  items.push([p.y, () => { const X = Math.round(p.x), Y = Math.round(p.y), st = '#b8b0a0', os = '#8a8478'; c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 11, Y - 1, 22, 3); c.fillStyle = os; c.fillRect(X - 10, Y - 10, 20, 10); c.fillStyle = '#c8a040'; c.fillRect(X - 6, Y - 7, 12, 3);
    c.fillStyle = st; c.fillRect(X - 4, Y - 18, 3, 8); c.fillRect(X + 1, Y - 18, 3, 8); c.fillRect(X - 5, Y - 30, 10, 12); c.fillRect(X - 4, Y - 38, 8, 8); c.fillRect(X + 5, Y - 40, 2, 18); c.fillStyle = os; c.fillRect(X + 2, Y - 30, 3, 12);
    const fl = Math.min(6, hisDia() - e.d); for (let j = 0; j < fl; j++) { c.fillStyle = ['#ff8ab0', '#ffe060', '#a0c0ff'][j % 3]; c.fillRect(X - 10 + j * 4, Y - 2 - (j % 2), 2, 2); c.fillStyle = '#4a8a3a'; c.fillRect(X - 10 + j * 4, Y, 1, 2); } }]); }); }

// ===================== 15. Herencia (modo difícil) =====================
function hisHerenciaMuerte() { if (!(typeof diff === 'function' && diff() >= 2)) return; const top = (S.inv || []).filter(Boolean).sort((a, b) => b.n - a.n).slice(0, 4).map(s => [s.id, Math.min(s.n, 10)]);
  try { localStorage.setItem('tc_herencia', JSON.stringify({ t: Date.now(), items: top, dia: hisDia() + 1, nivel: typeof charLevel === 'function' ? charLevel() : 1 })); } catch (e) { } }
function hisHerenciaTick() { const H = hisD(); if (H.herChk) return; H.herChk = 1; let h = null; try { h = JSON.parse(localStorage.getItem('tc_herencia') || 'null'); } catch (e) { } if (!h || S.time > 3 * ((S.gen && S.gen.dayLen) || DAY_LEN)) return;
  const p = S.player; H.tumba = { x: p.x + 7 * T, y: p.y + 2 * T, h }; try { localStorage.removeItem('tc_herencia'); } catch (e) { } }
function hisTumba(items, c) { const H = hisD(); if (!H.tumba || H.tumba.abierta) return; const X = Math.round(H.tumba.x), Y = Math.round(H.tumba.y);
  items.push([Y, () => { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 9, Y - 1, 18, 3); c.fillStyle = '#5a4a3a'; c.fillRect(X - 8, Y - 4, 16, 4); c.fillStyle = '#8a8a90'; c.fillRect(X - 6, Y - 20, 12, 16); c.fillRect(X - 4, Y - 22, 8, 2); c.fillStyle = '#5a5a60'; c.fillRect(X - 1, Y - 18, 2, 8); c.fillRect(X - 3, Y - 16, 6, 2);
    if (Math.hypot(S.player.x - X, S.player.y - Y) < 2 * T) { c.font = '6px monospace'; c.textAlign = 'center'; c.fillStyle = '#ffe9a8'; c.fillText('F: leer la lápida', X, Y - 28); } }]); }
function hisTumbaAbrir() { const H = hisD(), p = S.player; if (!H.tumba || H.tumba.abierta || Math.hypot(p.x - H.tumba.x, p.y - H.tumba.y) > 2 * T) return false; H.tumba.abierta = 1; const h = H.tumba.h;
  hisCuento('🪦 Una tumba conocida', `«Aquí descansa un aventurero que llegó hasta el nivel ${h.nivel} y aguantó ${h.dia} días. Si eres tú, otra vez: no cometas mis errores. Te dejo lo que pude salvar.»`, '#c8c8d0', 10);
  for (const [id, n] of h.items) if (ITEMS[id]) giSpawn(id, n, H.tumba.x + (Math.random() - 0.5) * 20, H.tumba.y + 10, 0, 0, false); hisDiario('Encontré la tumba de quien vino antes que yo.'); return true; }

// ===================== 16. El rival =====================
function hisRival(x, y) { const H = hisD(); if (H.rivalFin || H.rival >= 4) return; if (Math.random() < 0.45) { H.rival++; const N = ['«Llegaste tarde. Esto ya es mío. — V.»', '«¿Otra vez tú? Me llevo la mitad, por las molestias. — V.»', '«Empiezas a caerme bien. Pero el tesoro es mío. — V.»', '«Nos veremos pronto. Tengo algo que proponerte. — V.»'];
  setTimeout(() => { if (S) hisCuento('📝 Una nota clavada con un cuchillo', N[H.rival - 1], '#d8c090', 7); }, 2500); hisDiario('Otro aventurero llegó antes que yo a un tesoro. Firma «V.»'); } }
function hisRivalTick() { const H = hisD(); if (H.rivalFin || H.rival < 4 || HIS.rivalNpc || hisNoche()) return; if (Math.random() > 0.002) return; const p = S.player, a = Math.random() * 6.28; HIS.rivalNpc = { x: p.x + Math.cos(a) * 5 * T, y: p.y + Math.sin(a) * 3 * T, t: 0 }; toast('Alguien con capa verde te observa desde cerca…'); }
function hisRivalDibuja(items, c, t) { const r = HIS.rivalNpc; if (!r) return; items.push([r.y, () => { hisPersona(c, r.x, r.y, { ropa: '#2a5a3a', capucha: '#1e4a2e', piel: '#d0a080', pelo: '#1a1a1a', saluda: 1 }, t); if (Math.hypot(S.player.x - r.x, S.player.y - r.y) < 2 * T) { c.font = '6px monospace'; c.textAlign = 'center'; c.fillStyle = '#ffe9a8'; c.fillText('F: hablar con «V.»', r.x, r.y - 34); } }]); }
function hisRivalHablar() { const r = HIS.rivalNpc, p = S.player; if (!r || Math.hypot(p.x - r.x, p.y - r.y) > 2 * T) return false; const H = hisD(); H.rivalFin = 1; HIS.rivalNpc = null;
  hisCuento('🗡 Varek, el rival', '«Así que tú eres quien me pisa los talones. Llevo años buscando lo mismo que tú y siempre llego solo. Toma mi mapa. Quizá juntos lleguemos más lejos que separados.»', '#9ad0a0', 10);
  hisDar('mapaRival', 1); hisSuelta([['coin', 80, 150], ['starShard', 1, 2]], p.x, p.y); hisDiario('Conocí a Varek, el rival. Me dio su mapa y su amistad.'); return true; }

// ===================== 17. La casa que cambia =====================
const CASA_HAB = [['una biblioteca de techos infinitos', [['coin', 20, 50]]], ['una cocina del futuro, con máquinas que zumban', [['copperIngot', 2, 4]]], ['un camarote de barco que se balancea', [['pearl', 1, 2]]], ['una sala del trono cubierta de polvo', [['goldIngot', 1, 2]]], ['un jardín bajo un cielo con dos lunas', [['starShard', 1, 1]]], ['tu propia casa… pero con todo al revés', [['coin', 30, 60]]], ['una cueva de cristales que cantan', [['crystal', 2, 4], ['coin', 10, 20]]]];
hisTipo({ id: 'casaCambia', cell: 240, p: 0.5, w: 2, h: 2, r: 2.3, alto: 46, ok: (tx, ty) => /forest|taiga|grove|wood|swamp|jungle/i.test(hisBioma(tx, ty)),
  draw(c, s, t) { hisCasa(c, s.x * T + 6, s.cy - 6, 50, 28, '#5a4a40', '#3a2a2a', false); const n = hisDia() % 7, col = ['#8a2a2a', '#2a5a8a', '#6a2a8a', '#2a7a4a', '#a07a2a', '#1a1a1a', '#c0c0c0'][n];
    c.fillStyle = col; c.fillRect(s.x * T + 27, s.cy - 19, 8, 13); c.fillStyle = '#e0c060'; c.fillRect(s.x * T + 33, s.cy - 13, 1, 2); hisEtiqueta(c, s, hisNoche() ? 'F: abrir la puerta' : 'Cabaña (vuelve de noche)'); },
  glow(c, s, t) { if (!hisNoche()) return; c.fillStyle = `rgba(200,150,255,${0.15 + 0.1 * Math.sin(t * 2)})`; c.fillRect(s.x * T + 25, s.cy - 21, 12, 17); },
  f(s) { const H = hisD(); if (!hisNoche()) { toast('La puerta no se abre. Por debajo no sale luz. Quizá de noche…'); return; } if (H.casa[s.k] === hisDia()) { toast('Detrás de la puerta solo hay una pared de ladrillo. Mañana por la noche será otra cosa.'); return; }
    H.casa[s.k] = hisDia(); const [hab, pr] = CASA_HAB[(hisDia() + s.n) % CASA_HAB.length]; hisSuelta(pr, s.cx, s.cy); hisCuento('🚪 La casa que cambia', `Abres la puerta y no hay cabaña: hay ${hab}. Coges algo y, al volverte, estás otra vez en el bosque.`, '#c8a0ff', 9); hisDiario(`La puerta de la cabaña del bosque daba a ${hab}.`); } });

// ===================== 18. El niño de la linterna =====================
function hisNinoTick(dt) { const p = S.player;
  if (!HIS.nino) { if (!hisNoche() || (WX.cave || 0) > 0.5 || Math.random() > dt / (WX.type === 'fog' ? 60 : 400)) return;
    const L = hisTodosCerca(p.x, p.y, 70).filter(s => !hisD().done[s.k] && !hisD().cogido[s.k] && s.def.id !== 'chatarra'); if (!L.length) return; L.sort((a, b) => Math.hypot(a.cx - p.x, a.cy - p.y) - Math.hypot(b.cx - p.x, b.cy - p.y)); const obj = L[0];
    if (Math.hypot(obj.cx - p.x, obj.cy - p.y) < 8 * T) return; const a = Math.atan2(obj.cy - p.y, obj.cx - p.x); HIS.nino = { x: p.x + Math.cos(a) * 7 * T, y: p.y + Math.sin(a) * 7 * T, obj, t: 0 }; return; }
  const n = HIS.nino; n.t += dt; if (!hisNoche() || n.t > 240) { HIS.nino = null; return; }
  if (Math.hypot(n.x - p.x, n.y - p.y) < 3 * T) { const a = Math.atan2(n.obj.cy - n.y, n.obj.cx - n.x), d = Math.min(6 * T, Math.hypot(n.obj.cx - n.x, n.obj.cy - n.y) - 2 * T);
    if (d < T) { HIS.nino = null; toast('El niño de la linterna se desvanece en la niebla. Ha dejado algo a la vista…'); if (typeof fxBurst === 'function') fxBurst(n.x, n.y - 10, 20, { col: '#ffe0a0', sp: 40, life: 1, size: 1.6 }); return; }
    n.x += Math.cos(a) * d; n.y += Math.sin(a) * d; hisSon([[700, 0.15, 'sine', 0.015, 1.4]]); } }
function hisNinoDibuja(items, c, t) { const n = HIS.nino; if (!n) return; items.push([n.y, () => { c.globalAlpha = 0.8; hisPersona(c, n.x, n.y, { ropa: '#3a3a4a', piel: '#d8c8c0', pelo: '#2a2a2a', esc: 0.7, linterna: 1, saluda: 1 }, t); c.globalAlpha = 1; }]); }

// ===================== 19. El mercado de medianoche =====================
const MERC = [['frascoNiebla', 40], ['relojArena', 60], ['plumaLuna', 50], ['llaveSinPuerta', 80], ['semillaEstrella', 70], ['caracolaEco', 45]];
const mercAbierto = () => hisDia() % 3 === 0 && (hisHora() > 23 || hisHora() < 2.5);
hisTipo({ id: 'mercado', cell: 260, p: 0.55, w: 4, h: 2, r: 3.2, alto: 40, oculto: () => !mercAbierto(),
  draw(c, s, t) { if (!mercAbierto()) return; const X = s.x * T;
    for (let i = 0; i < 3; i++) { const x = X + 8 + i * 40, y = s.cy - 4, col = ['#7a2a5a', '#2a4a7a', '#5a7a2a'][i]; c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 2, y - 2, 34, 4);
      for (let j = 0; j < 5; j++) { c.fillStyle = j % 2 ? col : '#e8d8b0'; c.fillRect(x + j * 6, y - 34, 6, 10); } c.fillStyle = '#5a3a2a'; c.fillRect(x, y - 24, 2, 24); c.fillRect(x + 28, y - 24, 2, 24); c.fillStyle = '#6a4a2a'; c.fillRect(x, y - 10, 30, 6);
      c.fillStyle = ITEMS[MERC[(hisDia() + i) % MERC.length][0]].c; c.fillRect(x + 12, y - 14, 6, 4);
      const ojo = Math.sin(t * 1.5 + i) > 0.95 ? 0 : 1; c.fillStyle = '#1a1020'; c.fillRect(x + 10, y - 22, 10, 10); c.fillStyle = '#ffe060'; if (ojo) { c.fillRect(x + 12, y - 19, 2, 1); c.fillRect(x + 16, y - 19, 2, 1); } }
    hisEtiqueta(c, s, 'Mercado de medianoche · F: comprar'); },
  glow(c, s, t) { if (!mercAbierto()) return; for (let i = 0; i < 3; i++) { c.fillStyle = `rgba(255,200,120,${0.2 + 0.08 * Math.sin(t * 3 + i)})`; c.fillRect(s.x * T + 4 + i * 40, s.cy - 40, 38, 40); } },
  f(s) { if (!mercAbierto()) return; const p = S.player, i = Math.max(0, Math.min(2, Math.floor((p.x - s.x * T - 4) / 40))), [id, pr] = MERC[(hisDia() + i) % MERC.length];
    if (invCount('coin') < pr) { hisCuento('🌙 Mercado de medianoche', `Una voz sin cara susurra: «${ITEMS[id].n}… ${pr} monedas. Nada más. Nada menos.»`, '#c8a0ff', 6); return; }
    invTake('coin', pr); invVersion++; hisDar(id, 1); hisSon([[880, 0.1, 'sine', 0.03], [660, 0.2, 'sine', 0.03, 0, 0.1]]); toast(`🌙 Compras: ${ITEMS[id].n}`, true); if (!hisD().mercVisto) { hisD().mercVisto = 1; hisDiario('Compré en el Mercado de Medianoche. Al amanecer no quedará ni rastro.'); } } });

// ===================== 20. El mapa que alguien más dibuja =====================
hisTipo({ id: 'cartografo', cell: 420, p: 0.7, w: 2, h: 2, r: 2.4, alto: 46, oculto: () => hisD().carto < 3,
  draw(c, s, t) { if (hisD().carto < 3) return; hisCasa(c, s.x * T + 4, s.cy - 6, 52, 28, '#a89070', '#4a5a3a', false); hisPersona(c, s.x * T + 60, s.cy - 2, { ropa: '#3a3a5a', pelo: '#9a9a9a', piel: '#d8b090', sombrero: '#2a2a3a' }, t);
    hisEtiqueta(c, s, hisD().done[s.k] ? 'Cartógrafo' : 'F: hablar'); },
  f(s) { const H = hisD(); if (H.done[s.k]) { toast('«Sigue explorando. El mapa nunca está terminado.»'); return; } H.done[s.k] = 1; hisDar('plumaCartografo', 1); hisSuelta([['coin', 60, 120]], s.cx, s.cy);
    hisCuento('🖋 El cartógrafo', '«Así que seguiste mis marcas. Llevo cuarenta años dibujando este mundo, y cuando llegaste tú supe que alguien tenía que seguir. Las marcas eran para ti. Toma mi pluma: ahora el mapa es tuyo.»', '#d8c8a0', 10); hisDiario('Conocí al cartógrafo que dibujaba marcas en mi mapa.'); } });
function hisCartoTick(dt) { if ((HIS.cartoT -= dt) > 0) return; HIS.cartoT = 900 + Math.random() * 600; const H = hisD(), p = S.player;
  if (H.carto >= 3) { const d = HIS.tipos.find(q => q.id === 'cartografo'); const L = hisCerca(d, p.x, p.y, 500).filter(s => !H.done[s.k]); if (L.length && !H.cartoMarcado) { H.cartoMarcado = 1; hisMarca(L[0].x, L[0].y, '✒ «Ven a verme»'); toast('✒ Aparece una marca nueva en tu mapa, con letra antigua: «Ven a verme»'); } return; }
  const L = hisTodosCerca(p.x, p.y, 140).filter(s => !H.done[s.k] && !H.cogido[s.k] && !/chatarra|piedraNota|campana/.test(s.def.id)); if (!L.length) return; const s = L[(Math.random() * L.length) | 0];
  H.carto++; hisMarca(s.x, s.y, '✒ ' + ['«Aquí hay algo»', '«No te lo pierdas»', '«Mira con atención»'][H.carto - 1]); toast('✒ Alguien ha dibujado una marca nueva en tu mapa, con una letra que no es la tuya'); }

// ---------- Enganches ----------
{ const i0 = interact; interact = (shift, ctrl) => {
  try { if (S && S.player && !ui.open) { const p = S.player, sel = S.inv && S.inv[S.sel];
    if (sel && sel.id === 'diarioAventurero') { hisDiarioAbrir(); return; }
    if (hisRelAbrir() || hisTumbaAbrir() || hisRivalHablar()) return;
    let best = null, bd = 1e9; for (const s of hisTodosCerca(p.x, p.y, 6)) { const d = Math.hypot(s.cx - p.x, s.cy - p.y); if (d < s.def.r * T && d < bd) { bd = d; best = s; } }
    if (best && best.def.f) { best.def.f(best); return; } } } catch (e) { console.warn('historias', e); }
  return i0(shift, ctrl); }; }
let _hisDt = 0;
if (typeof treeExtras === 'function') { const t0 = treeExtras; treeExtras = (items, dc, x0, y0, x1, y1, front, pty) => { t0(items, dc, x0, y0, x1, y1, front, pty);
  if (!front || !S || !S.player) return; const t = performance.now() / 1000;
  try { const R = Math.max(x1 - x0, y1 - y0) / 2 + 6, cx = (x0 + x1) / 2 * T, cy = (y0 + y1) / 2 * T;
    for (const d of HIS.tipos) { if (!d.draw || (d.oculto && d.oculto())) continue; for (const s of hisCerca(d, cx, cy, R)) items.push([s.cy, () => { try { d.draw(dc, s, t); } catch (e) { if (!HIS.errD) { HIS.errD = e; console.warn('historias draw', d.id, e); } } }]); }
    hisEstatuas(items, dc, x0, y0, x1, y1, t); hisTumba(items, dc); hisRivalDibuja(items, dc, t); hisNinoDibuja(items, dc, t);
    items.push([-1e9, () => { hisCazPistas(dc, t); hisRelDestino(dc, t); }]); } catch (e) { if (!HIS.err) { HIS.err = e; console.warn('historias', e); } }
}; }
if (typeof drawWeatherScreen === 'function') { const w0 = drawWeatherScreen; drawWeatherScreen = (c, dt) => {
  if (S && S.player && window._rcam) try { const { k, ox, oy, x0, y0, x1, y1 } = window._rcam, t = performance.now() / 1000, R = Math.max(x1 - x0, y1 - y0) / 2 + 6, cx = (x0 + x1) / 2 * T, cy = (y0 + y1) / 2 * T; c.setTransform(k, 0, 0, k, ox, oy); c.globalCompositeOperation = 'lighter';
    for (const d of HIS.tipos) if (d.glow && !(d.oculto && d.oculto())) for (const s of hisCerca(d, cx, cy, R)) d.glow(c, s, t);
    if (HIS.nino) { const n = HIS.nino; c.fillStyle = 'rgba(255,200,110,.35)'; c.beginPath(); c.ellipse(n.x + 5, n.y - 8, 26, 18, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,220,140,.6)'; c.fillRect(n.x + 3, n.y - 10, 4, 4); }
    c.globalCompositeOperation = 'source-over'; c.setTransform(1, 0, 0, 1, 0, 0); } catch (e) { if (!HIS.errG) { HIS.errG = e; console.warn('historias glow', e); } }
  return w0(c, dt);
}; }
{ const w0 = weatherTick; weatherTick = (dt, ...a) => { const r = w0(dt, ...a); try { if (S && S.player && S.gen) { const d = Math.min(0.25, dt || 0); hisLatido(d); hisCazTick(); hisCampanasSonido(d); hisHerenciaTick(); hisRivalTick(); hisNinoTick(d); hisCartoTick(d);
  const H = hisD(); if (!H.diarioDado) { H.diarioDado = 1; hisDar('diarioAventurero', 1); hisDiario('Empiezo mi aventura. Este diario se escribirá solo.'); } } } catch (e) { if (!HIS.errT) { HIS.errT = e; console.warn('historias tick', e); } } return r; }; }
if (typeof worldReset === 'function') { const w0 = worldReset; worldReset = (...a) => { HIS.cache.clear(); HIS.nino = null; HIS.rivalNpc = null; HIS.latT = 20; HIS.cartoT = 600; return w0(...a); }; }
window.hisProbar = { cerca: (R = 120) => hisTodosCerca(S.player.x, S.player.y, R).map(s => s.def.id + ' ' + s.x + ',' + s.y), diario: hisDiarioAbrir, latido: () => { HIS.latT = 0; hisLatido(0.1); } };
