'use strict';
// =====================================================================================
//  Historias de terror y suspenso (20). Usa el armazón de lugares de sim/historias.js (hisTipo, F para usar)
//  y añade objetos móviles de los eventos (velas, farolillos, tumba, vecino…). Se guarda en S.terror.
//   1 Casa del reloj parado   2 Pozo que susurra (jefe)   3 Espantapájaros (jefe)   4 Huellas detrás (jefe)
//   5 Pueblo que sonríe       6 Faro de los ahogados (jefe)   7 Niebla roja        8 Muñeco del ático
//   9 Mina de las voces      10 Bosque de los ojos (jefe)  11 Tren fantasma       12 Lago quieto (jefe)
//  13 Capilla de las campanas mudas (jefe)  14 Velas del camino  15 Hospital de campaña
//  16 El vecino nuevo (jefe) 17 Cueva de los dibujos  18 Carnaval de medianoche (jefe)  19 Señal de radio (jefe)
//  20 La última noche
// =====================================================================================
const TRR = { last: 0, sc: new Map(), velas: null, niebla: null, monje: null, ultima: null, eco: [], ecoT: 0, rT: 0, mT: 60, radT: 0, ojosT: 0 };
const teD = () => S.terror || (S.terror = { fin: {}, casa: {}, pozo: {}, granja: {}, pueblo: {}, faro: {}, mina: {}, tren: {}, lago: {}, capilla: {}, hosp: {}, feria: { n: 0, rob: [] }, cueva: {}, pend: {}, huellas: {}, muneco: {}, vecino: {}, radio: { n: 0 }, ultima: 0, nieblaDia: -1, velasDia: -1, cogido: {} });
const teFinN = () => Object.keys(teD().fin).length;
const tePisable = (tx, ty) => { const g = GI[gnd(tx, ty)]; return !!g && !g.solid && !g.liquid && !g.tree && !at(tx, ty); };
function teBase() { const core = typeof L !== 'undefined' && L.core && L.core[0]; return core ? { x: core.x, y: core.y } : { x: Math.floor(((S.spawn && S.spawn.x) || S.player.x) / T), y: Math.floor(((S.spawn && S.spawn.y) || S.player.y) / T) }; }
function teLejos(d0, d1) { const p = S.player; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, d = d0 + Math.random() * (d1 - d0), x = Math.floor(p.x / T + Math.cos(a) * d), y = Math.floor(p.y / T + Math.sin(a) * d); if (tePisable(x, y) && tePisable(x + 1, y)) return { x, y }; } return { x: Math.floor(p.x / T) + d0, y: Math.floor(p.y / T) }; }
function teMover(d0, d1, txt) { const q = teLejos(d0, d1); S.player.x = q.x * T + 16; S.player.y = q.y * T + 20; if (typeof screenFlash === 'function') screenFlash('#000', 0.9); hisCuento('…', txt, '#c8a0a0', 7); }
function teJefe(k, x, y, pend) { if (typeof BOSS !== 'undefined' && BOSS) { toastErr('Ya hay algo despierto cerca. Acaba con ello primero.'); return false; } if (!BOSSES[k]) return false; if (summonBoss(k, false, { x, y })) { teD().pend[k] = pend || 1; if (typeof shake !== 'undefined') shake = Math.max(shake, 0.5); return true; } return false; }
const teSusurro = (v = 0.03) => { if (typeof noise === 'function') { noise(1.2, v, 900); noise(0.8, v * 0.7, 2400, 0.4); } if (typeof tone === 'function') tone(110 + Math.random() * 40, 1.4, 'sine', v * 0.6, 0.85); };
const teGolpe = () => { if (typeof tone === 'function') { tone(55, 0.6, 'sawtooth', 0.06, 0.5); tone(40, 0.9, 'sine', 0.06, 0.7, 0.05); } if (typeof shake !== 'undefined') shake = Math.max(shake, 0.25); };
const teRisa = () => { if (typeof tone === 'function') for (let i = 0; i < 4; i++) tone(900 - i * 60, 0.09, 'triangle', 0.02, 1, i * 0.12); };
const teTiene = id => invCount(id) > 0;
function teFin(id, txt, col) { const D = teD(); if (D.fin[id]) return; D.fin[id] = hisDia() + 1; hisDiario(txt); if (col) setTimeout(() => { if (S) toast(`☠ Historias de terror resueltas: ${teFinN()} de 20`, true); }, 3000); }
const teSonrisa = (c, X, Y) => { c.fillStyle = '#1a0a0a'; c.fillRect(X - 3, Y - 20, 6, 1); c.fillRect(X - 4, Y - 21, 1, 1); c.fillRect(X + 3, Y - 21, 1, 1); };
const teOjo = (c, X, Y, ab, dx, dy, w = 4) => { if (ab <= 0) { c.fillStyle = '#2a1a10'; c.fillRect(X - w, Y, w * 2, 1); return; } const h = Math.max(1, Math.round(w * ab * 0.8)); c.fillStyle = '#efe6c8'; c.fillRect(X - w, Y - h, w * 2, h * 2); c.fillStyle = '#7a1a10'; c.fillRect(Math.round(X - 1 + dx), Math.round(Y - 1 + dy), 3, Math.min(3, h * 2)); c.fillStyle = '#000'; c.fillRect(Math.round(X + dx), Math.round(Y + dy), 1, 1); };
const teSitios = id => HIS.tipos.find(d => d.id === id);

// ======================= 1. La casa del reloj parado =======================
const CASA_V = ['Entras. Todos los relojes marcan las 3:17. En el pasillo, un retrato de una niña… que, cuando vuelves a mirar, tiene otra cara. Te lo llevas.',
  'La segunda noche, el comedor está ordenado: la mesa puesta para dos y una vela recién apagada. En el sótano hay un diario: «Paré el tiempo para que no se fuera».',
  'La tercera noche oyes una niña tararear arriba. En su cuarto, la cama está deshecha y tibia. Sobre la almohada, una llave de cuerda oxidada.'];
hisTipo({ id: 'tCasaReloj', cell: 300, p: 0.5, w: 3, h: 2, r: 2.6, alto: 80, ok: (tx, ty) => /forest|taiga|wood|swamp|grove|dark/i.test(hisBioma(tx, ty)),
  draw(c, s, t) { const X = s.x * T, Y = s.cy - 4, C = teD().casa[s.k] || {}, fin = C.fin, n = hisNoche();
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X, Y - 3, 96, 7); c.fillStyle = fin ? '#4a443e' : '#3a3036'; c.fillRect(X + 4, Y - 58, 88, 58); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X + 70, Y - 58, 22, 58);
    c.fillStyle = '#22181e'; for (let i = 0; i < 12; i++) c.fillRect(X - 2 + i * 2, Y - 60 - i * 2, 100 - i * 4, 2); c.fillRect(X + 40, Y - 92, 16, 12); c.fillRect(X + 44, Y - 98, 8, 6);
    const cx = X + 48, cy = Y - 86; c.fillStyle = fin ? '#8a8270' : '#e8e0c8'; c.fillRect(cx - 5, cy - 4, 10, 9); c.fillStyle = '#1a1010'; c.fillRect(cx, cy - 3, 1, 4); c.fillRect(cx, cy, 3, 1); // 3:17
    for (let i = 0; i < 4; i++) { const wx = X + 12 + i * 20, wy = Y - 44; c.fillStyle = n && !fin && (i === (hisDia() % 4)) ? '#ffcc70' : '#140e12'; c.fillRect(wx, wy, 8, 10); c.fillStyle = '#3a3036'; c.fillRect(wx + 3, wy, 1, 10); }
    if (n && !fin) { c.fillStyle = '#e8e0f0'; const wx = X + 12 + (hisDia() % 4) * 20; c.fillRect(wx + 1, Y - 41, 2, 5); c.fillRect(wx + 1, Y - 43, 2, 2); }
    c.fillStyle = '#1a1010'; c.fillRect(X + 42, Y - 18, 12, 18); if (fin) { c.fillStyle = '#5f7a44'; c.fillRect(X + 4, Y - 20, 14, 20); c.fillRect(X + 76, Y - 50, 12, 8); }
    hisEtiqueta(c, s, fin ? 'Mansión (en paz)' : n ? 'F: entrar' : 'Mansión de los relojes (de noche…)'); },
  glow(c, s) { const C = teD().casa[s.k] || {}; if (C.fin || !hisNoche()) return; const wx = s.x * T + 12 + (hisDia() % 4) * 20; c.fillStyle = 'rgba(255,200,110,.3)'; c.fillRect(wx - 3, s.cy - 51, 14, 16); },
  f(s) { const D = teD(), C = D.casa[s.k] || (D.casa[s.k] = { v: 0, d: -1 }); if (C.fin) { toast('Los relojes marcan la hora de verdad. La casa está en paz.'); return; }
    if (!hisNoche()) { hisCuento('🕰 La casa del reloj parado', 'La puerta no cede. A través de la ventana ves relojes, todos a las 3:17. Uno hace tic… y se para. Vuelve de noche.', '#b0a0c0', 7); return; }
    if (C.v >= 3 && teTiene('llaveCuerda')) { invTake('llaveCuerda', 1); invVersion++; C.fin = 1; teGolpe(); hisCuento('🕰 El tiempo vuelve a correr', 'Das cuerda al gran reloj. Las agujas saltan, el polvo cae del techo y la casa envejece cien años en segundos. En la escalera, una niña te dice adiós con la mano y se desvanece.', '#c8c8e0', 10);
      hisDar('relojDetenido', 1); hisSuelta([['coin', 60, 120], ['goldIngot', 1, 2]], s.cx, s.cy); teFin('casa', 'Devolví el tiempo a la casa del reloj parado. La niña pudo irse.', 1); return; }
    if (C.v >= 3) { toast('«Dale cuerda…», susurra alguien desde arriba. Necesitas la llave de cuerda.'); return; }
    if (C.d === hisDia()) { toast('Ya has entrado esta noche. La casa te deja en paz… por ahora.'); return; }
    C.d = hisDia(); hisCuento(`🕰 Noche ${C.v + 1} en la casa`, CASA_V[C.v], '#b0a0c0', 10); hisDar(['retratoCambiante', 'diarioFamilia', 'llaveCuerda'][C.v], 1); C.v++; teSusurro(0.04); } });

// ======================= 2. El pozo que susurra =======================
const POZO_D = ['dienteViejo', 'munecaRota', 'cartaTuLetra'];
hisTipo({ id: 'tPozo', cell: 180, p: 0.42, w: 1, h: 1, r: 1.8, alto: 30,
  draw(c, s, t) { const X = s.x * T + 16, Y = s.cy - 6, P = teD().pozo[s.k] || {}; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X - 13, Y - 1, 26, 4); c.fillStyle = '#6a6460'; c.fillRect(X - 12, Y - 12, 24, 12); c.fillStyle = '#4e4a46'; c.fillRect(X - 12, Y - 12, 24, 2); c.fillRect(X + 6, Y - 12, 6, 12);
    c.fillStyle = '#05040a'; c.fillRect(X - 9, Y - 14, 18, 3); c.fillStyle = '#5a3a22'; c.fillRect(X - 12, Y - 30, 2, 18); c.fillRect(X + 10, Y - 30, 2, 18); c.fillRect(X - 12, Y - 31, 24, 2); c.fillStyle = '#8a7a5a'; c.fillRect(X - 1, Y - 29, 1, 12);
    hisEtiqueta(c, s, P.fin ? 'Pozo (callado)' : (P.n || 0) >= 3 ? (hisNoche() ? 'F: bajar al pozo' : 'El pozo dice «baja» (de noche)') : 'F: tirar lo que llevas en la mano'); },
  glow(c, s, t) { const P = teD().pozo[s.k] || {}; if (P.fin || !hisNoche()) return; c.fillStyle = `rgba(160,120,255,${0.12 + 0.08 * Math.sin(t * 2)})`; c.fillRect(s.x * T + 6, s.cy - 22, 20, 8); },
  f(s) { const D = teD(), P = D.pozo[s.k] || (D.pozo[s.k] = { n: 0 }); if (P.fin) { toast('El pozo está callado. Solo se oye agua, muy abajo.'); return; }
    if (P.n >= 3) { if (!hisNoche()) { toast('Desde el fondo, un susurro: «de noche…»'); return; } hisCuento('🕳 Bajas al pozo', 'Con la cuerda llegas a una cueva de raíces y huesos. Al fondo, algo hecho de todo lo que ha caído ahí durante siglos se gira hacia ti.', '#b8a0d0', 8); teJefe('hAcumuladora', s.cx, s.cy + 5 * T, s.k); return; }
    const sl = S.inv[S.sel]; if (!sl) { hisCuento('🕳 El pozo que susurra', 'De noche se oye tu nombre ahí abajo. Dicen que si le das algo, el pozo devuelve otra cosa. Llévalo en la mano y pulsa F.', '#b8a0d0', 7); return; }
    const n0 = ITEMS[sl.id] ? ITEMS[sl.id].n : sl.id; if (--sl.n <= 0) S.inv[S.sel] = null; invVersion++; teSusurro(0.05);
    setTimeout(() => { if (!S) return; const id = POZO_D[P.n]; P.n++; giSpawn(id, 1, s.cx, s.cy + 12, 0, -60, false); hisCuento('🕳 El pozo devuelve algo', `Tiras ${n0.toLowerCase()}. Tras un silencio largo, algo sale volando del pozo: ${ITEMS[id].n.toLowerCase()}.${P.n >= 3 ? '\nEn la carta pone, con tu letra: «baja».' : ''}`, '#b8a0d0', 8); }, 1800); } });

// ======================= 3. El espantapájaros que se mueve =======================
hisTipo({ id: 'tGranja', cell: 230, p: 0.45, w: 4, h: 3, r: 3.4, alto: 50, ok: (tx, ty) => /plain|meadow|grass|savanna|field|farm/i.test(hisBioma(tx, ty)),
  draw(c, s, t) { const X = s.x * T, Y = s.cy - 4, G = teD().granja[s.k] || {}; hisCasa(c, X + 4, Y - 4, 46, 30, '#8a2a22', '#3a2a22', true);
    for (let i = 0; i < 5; i++) { c.fillStyle = '#6a4a2a'; c.fillRect(X + 58, Y - 80 + i * 12, 64, 3); c.fillStyle = '#a08a40'; for (let j = 0; j < 8; j++) c.fillRect(X + 60 + j * 8, Y - 84 + i * 12, 2, 4); }
    if (!G.fin) { const q = teEspPos(s), sx = Math.round(q.x), sy = Math.round(q.y); c.fillStyle = '#5a3a22'; c.fillRect(sx - 1, sy - 30, 2, 30); c.fillRect(sx - 12, sy - 24, 24, 2);
      c.fillStyle = '#6a5a3a'; c.fillRect(sx - 6, sy - 24, 12, 12); c.fillStyle = '#c8a850'; c.fillRect(sx - 13, sy - 23, 3, 3); c.fillRect(sx + 10, sy - 23, 3, 3); c.fillStyle = '#d8c070'; c.fillRect(sx - 5, sy - 34, 10, 10);
      c.fillStyle = '#3a2a1a'; c.fillRect(sx - 7, sy - 36, 14, 3); c.fillRect(sx - 4, sy - 40, 8, 4); c.fillStyle = hisNoche() ? '#ff3a1a' : '#1a1010'; c.fillRect(sx - 3, sy - 31, 2, 2); c.fillRect(sx + 1, sy - 31, 2, 2); teSonrisa(c, sx, sy - 6); }
    hisEtiqueta(c, s, G.fin ? 'Granja abandonada' : G.nota ? (teTiene('antorchaBrea') && hisNoche() ? 'F: quemar el espantapájaros' : 'Espantapájaros (quémalo de noche)') : 'F: entrar al granero'); },
  f(s) { const D = teD(), G = D.granja[s.k] || (D.granja[s.k] = {}); if (G.fin) { toast('Solo queda un poste quemado en mitad del campo.'); return; }
    if (!G.nota) { G.nota = 1; hisDar('notaGranero', 1); hisDar('antorchaBrea', 1); hisCuento('🌾 El granero', 'Una nota clavada en la puerta: «No lo mires a los ojos. No le des la espalda». Junto a ella, una antorcha de brea sin estrenar. Los cuervos no se posan en el espantapájaros: huyen de él.', '#d8c070', 9); return; }
    if (!hisNoche()) { toast('De día es solo paja y trapos. De noche… mejor tener la antorcha preparada.'); return; }
    if (!teTiene('antorchaBrea')) { toastErr('Necesitas la antorcha de brea'); return; }
    const q = teEspPos(s); invTake('antorchaBrea', 1); invVersion++; if (typeof fxBurst === 'function') fxBurst(q.x, q.y - 20, 40, { col: '#ff7a2a', sp: 90, life: 1, size: 2, up: 50 });
    hisCuento('🔥 Prendes fuego al espantapájaros', 'La paja arde y algo grita dentro. El espantapájaros se arranca del poste y se lanza a por ti.', '#ff9a4a', 7); if (teJefe('hEspantapajaros', q.x, q.y, s.k)) G.boss = 1; } });
function teEspPos(s) { let q = TRR.sc.get(s.k); if (!q) { q = { x: s.x * T + 90, y: s.cy - 30, t: 0 }; TRR.sc.set(s.k, q); } return q; }
function teEspTick(dt) { const p = S.player; for (const [k, q] of TRR.sc) { const G = teD().granja[k]; if (!G || G.fin) continue; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d > 16 * T || !hisNoche()) continue;
  const a = Math.atan2(q.y - p.y, q.x - p.x), da = Math.abs(((a - pmove.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (da < Math.PI / 2) continue; // lo estás mirando
  if ((q.t -= dt) > 0) continue; q.t = 2.5; const st = Math.min(T, d - T); q.x -= Math.cos(a) * st; q.y -= Math.sin(a) * st; if (typeof noise === 'function') noise(0.25, 0.02, 1500);
  if (d < 2 * T) { hitPlayer(6, 'cut', 'El Espantapájaros'); teGolpe(); toast('¡Estaba justo detrás de ti!'); q.x += Math.cos(a) * 8 * T; q.y += Math.sin(a) * 8 * T; } } }

// ======================= 4. Las huellas que vienen detrás =======================
function teHuellasTick(dt) { const H = teD().huellas, p = S.player; if (H.fin) return;
  if (!H.on) { if (hisDia() >= 2 && hisNoche() && Math.random() < dt / 500) { H.on = 1; H.t = 0; toast('…Junto a tus huellas aparecen otras. Descalzas. A tu ritmo.'); } return; }
  if ((TRR.ecoT -= dt) <= 0) { TRR.ecoT = 0.35; TRR.eco.push([p.x, p.y, pmove.moving ? 1 : 0]); if (TRR.eco.length > 40) TRR.eco.shift(); }
  if (hisNoche()) H.t = (H.t || 0) + dt; if (H.t > 100 && !H.tumba) { const q = teLejos(25, 40); H.tumba = q; hisMarca(q.x, q.y, '⚰ Donde empiezan las huellas'); hisCuento('👣 Las huellas', 'Te paras. Las otras huellas se paran… un paso después. Siguiéndolas hacia atrás se llega a algún sitio. Lo marcas en el mapa.', '#c0b0a0', 8); } }
function teHuellasDibuja(c) { const H = teD().huellas; if (!H.on || H.fin || !hisNoche()) return; c.fillStyle = 'rgba(30,20,20,.55)';
  for (let i = 0; i < TRR.eco.length - 3; i++) { const [x, y] = TRR.eco[i], X = Math.round(x + (i % 2 ? 7 : 11)), Y = Math.round(y + 14); c.fillRect(X, Y, 3, 5); c.fillRect(X - 1, Y - 2, 1, 1); c.fillRect(X + 1, Y - 2, 1, 1); c.fillRect(X + 3, Y - 2, 1, 1); } }

// ======================= 5. El pueblo donde todos sonríen =======================
const PUEBLO_F = ['«¡Qué día tan bonito! Siempre es un día bonito.»', '«¿Dormir? ¿Para qué? Quédate. Quédate con nosotros.»', '«Hace mucho que no llegaba nadie. Mucho. Mucho. Mucho.»', '«No entres en la iglesia. Sonríe. Sonríe.»'];
hisTipo({ id: 'tPueblo', cell: 320, p: 0.45, w: 6, h: 3, r: 4, alto: 60,
  draw(c, s, t) { const X = s.x * T, Y = s.cy - 4, P = teD().pueblo[s.k] || {}, fin = P.fin;
    for (let i = 0; i < 3; i++) hisCasa(c, X + 4 + i * 44, Y - 2 - (i % 2) * 6, 36, 24, fin ? '#7a7066' : '#f0e8d8', fin ? '#4a3a30' : '#c84a4a', fin);
    c.fillStyle = fin ? '#6a6058' : '#e8e0d0'; c.fillRect(X + 140, Y - 50, 40, 50); c.fillRect(X + 152, Y - 76, 16, 26); c.fillStyle = '#4a3a30'; c.fillRect(X + 150, Y - 80, 20, 5); c.fillRect(X + 156, Y - 18, 8, 18);
    if (!fin) for (let i = 0; i < 4; i++) { const px = X + 20 + i * 36, py = Y + 6; hisPersona(c, px, py, { ropa: ['#6a8ac8', '#c86a8a', '#8ac86a', '#c8a86a'][i], piel: '#f0d0b0', pelo: '#6a4a2a', ph: 0 }, 0); teSonrisa(c, px, py - 2); }
    else { c.fillStyle = 'rgba(220,210,240,.4)'; for (let i = 0; i < 10; i++) c.fillRect(X + 20 + ((t * 8 + i * 17) % 140), Y - ((t * 10 + i * 13) % 40), 1, 1); }
    hisEtiqueta(c, s, fin ? 'Pueblo en ruinas (libre)' : P.foto ? 'F: entrar en la iglesia (de noche)' : 'F: hablar con los aldeanos'); },
  f(s) { const D = teD(), P = D.pueblo[s.k] || (D.pueblo[s.k] = {}); if (P.fin) { toast('Solo quedan ruinas y un polvo que brilla. Por fin descansan.'); return; }
    if (!P.foto) { if (!hisNoche()) { hisCuento('😊 Un pueblo perfecto', PUEBLO_F[(P.h = (P.h || 0) + 1) % 4] + '\nNadie come. Nadie duerme. Todos sonríen. Si te quedaras una noche…', '#f0d0b0', 8); return; }
      P.foto = hisDia(); hisDar('fotoSonriente', 1); teSusurro(0.04); hisCuento('😊 Te quedas a pasar la noche', 'Duermes en la posada. Al despertar ves tu retrato colgado en la pared, junto a los de los aldeanos. En él, sonríes. No recuerdas haber sonreído así nunca.', '#f0d0b0', 10); return; }
    if (!hisNoche()) { toast('La iglesia está cerrada de día. Los aldeanos te sonríen. Siempre.'); return; }
    P.fin = 1; hisDar('mascaraAlegria', 1); hisDar('polvoAgradecido', 3); hisSuelta([['coin', 70, 130], ['starShard', 1, 1]], s.cx, s.cy); teGolpe();
    if (typeof fxBurst === 'function') fxBurst(s.cx, s.cy - 20, 80, { col: '#e8e0f0', sp: 100, life: 2, size: 2, up: 30 });
    hisCuento('😊 La Máscara de la Alegría', 'Bajo el altar hay una máscara de yeso que sonríe. La rompes. El pueblo se agrieta, las casas envejecen y los aldeanos, por primera vez, dejan de sonreír… y se convierten en polvo. Parece que te dan las gracias.', '#e8e0f0', 10); teFin('pueblo', 'Rompí la Máscara de la Alegría. El pueblo que sonreía quedó libre.', 1); } });

// ======================= 6. El faro de los ahogados =======================
hisTipo({ id: 'tFaroA', cell: 260, p: 0.6, w: 2, h: 2, r: 2.4, alto: 100, ok: (tx, ty) => { const f = teSitios('faro'); return f ? f.ok(tx, ty) : false; },
  draw(c, s, t) { const X = s.x * T + 32, Y = s.cy - 4, F = teD().faro[s.k] || {}; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X - 16, Y - 2, 32, 5);
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#3a5a52' : '#5a6a66'; const w = 22 - i; c.fillRect(X - w / 2, Y - 10 - i * 9, w, 9); } c.fillStyle = '#5f7a44'; c.fillRect(X - 10, Y - 20, 6, 8);
    c.fillStyle = '#1a2422'; c.fillRect(X - 9, Y - 98, 18, 10); c.fillStyle = F.fin ? '#fff0c0' : teTormenta() ? '#7affb0' : '#2a3a36'; c.fillRect(X - 6, Y - 96, 12, 6); c.fillStyle = '#12181a'; c.fillRect(X - 10, Y - 102, 20, 4); c.fillRect(X - 4, Y - 12, 8, 12);
    if (!F.fin && teTormenta()) for (let i = 0; i < 3; i++) { const u = ((t * 0.05 + i / 3) % 1); c.globalAlpha = 0.45; hisPersona(c, X + 120 - u * 100, Y + 30 - u * 25 + i * 8, { ropa: '#2a3a5a', piel: '#8aa0a0', pelo: '#1a2a2a', sombrero: '#1a2a3a' }, t); c.globalAlpha = 1; }
    hisEtiqueta(c, s, F.fin ? 'Faro (luz clara)' : teTiene('lenteClara') ? 'F: subir y cambiar la lente' : 'F: mirar el faro'); },
  glow(c, s, t) { const F = teD().faro[s.k] || {}; if (!(F.fin || teTormenta()) || daylight() > 0.4) return; const X = s.x * T + 32, Y = s.cy - 97, a = t * (F.fin ? 0.8 : 0.4); c.fillStyle = F.fin ? 'rgba(255,240,190,.14)' : 'rgba(120,255,170,.16)';
    c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a - 0.12) * 260, Y + Math.sin(a - 0.12) * 120); c.lineTo(X + Math.cos(a + 0.12) * 260, Y + Math.sin(a + 0.12) * 120); c.closePath(); c.fill(); },
  f(s) { const D = teD(), F = D.faro[s.k] || (D.faro[s.k] = {}); if (F.fin) { toast('La luz clara del faro guía a los barcos de vuelta a casa.'); return; }
    if (!teTiene('lenteClara')) { if (invCount('glass') >= 3 && invCount('pearl') >= 1) { invTake('glass', 3); invTake('pearl', 1); invVersion++; hisDar('lenteClara', 1); toast('🔍 Tallas una lente clara con el vidrio y la perla', true); return; }
      hisCuento('🗼 El faro de los ahogados', 'Las noches de tormenta se enciende solo. Su luz verde no guía a los barcos: los lleva contra las rocas. En la orilla aparecen marineros mojados que caminan hacia él sin hablar. Para cambiar la lente maldita necesitas una clara (3 de vidrio y 1 perla).', '#a0e0c8', 10); return; }
    hisCuento('🗼 Arriba del faro', 'El farero sigue girando la lámpara, aunque murió hace décadas. Se vuelve hacia ti con los ojos llenos de agua: «Nadie toca mi luz».', '#a0e0c8', 7); teJefe('hFarero', s.cx + 2 * T, s.cy + 2 * T, s.k); } });
const teTormenta = () => (WX.type === 'storm' || WX.type === 'rain') && daylight() < 0.4;

// ======================= 7. La niebla roja =======================
function teNieblaTick(dt) { const D = teD(), N = TRR.niebla;
  if (!N) { if (!hisNoche() || D.nieblaDia === hisDia() || hisDia() < 3 || (WX.cave || 0) > 0.5 || hash2(hisDia(), 7, 1313) > 0.12 || hisHora() < 21) return; D.nieblaDia = hisDia();
    TRR.niebla = { pts: [0, 1, 2].map(() => ({ ...teLejos(10, 22), lit: 0 })), t: 0 }; hisCuento('🌫 La niebla roja', 'El mundo se cubre de una niebla roja. No se ve nada. Se oyen pasos, toses, risas. La brújula gira loca. Enciende tres farolillos de sal antes del amanecer.', '#ff6a5a', 9); return; }
  N.t += dt; if (Math.random() < dt / 6) { if (Math.random() < 0.5) teSusurro(0.025); else teRisa(); }
  if (N.pts.every(q => q.lit)) { TRR.niebla = null; hisDar('salBendita', 3); hisDar('brujulaLoca', 1); hisDar('farolilloSal', 1); hisCuento('🌫 La niebla se abre', 'El tercer farolillo enciende una luz blanca y la niebla roja se retira como si tuviera miedo. Las siluetas altas ya no están.', '#ffffff', 8); teFin('niebla', 'Sobreviví a la niebla roja encendiendo los tres farolillos de sal.', 1); return; }
  if (daylight() > 0.45) { TRR.niebla = null; teMover(35, 60, 'Amanece. Despiertas tirado en otro lugar del mapa, sin recordar cómo llegaste. Tienes barro en las manos.'); } }
function teNieblaPantalla(c, W, H) { const N = TRR.niebla; if (!N || !window._rcam) return; const { k, ox, oy } = window._rcam, p = S.player, sx = p.x * k + ox, sy = (p.y - 10) * k + oy, r = 5 * T * k * (1 + 0.06 * Math.sin(N.t));
  const g = c.createRadialGradient(sx, sy, r * 0.3, sx, sy, r); g.addColorStop(0, 'rgba(120,10,10,0)'); g.addColorStop(1, 'rgba(110,8,10,0.88)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (const q of N.pts) if (q.lit) { const lx = (q.x * T + 16) * k + ox, ly = (q.y * T + 16) * k + oy; c.globalCompositeOperation = 'lighter'; const g2 = c.createRadialGradient(lx, ly, 0, lx, ly, 3 * T * k); g2.addColorStop(0, 'rgba(255,255,255,.35)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2; c.fillRect(lx - 3 * T * k, ly - 3 * T * k, 6 * T * k, 6 * T * k); c.globalCompositeOperation = 'source-over'; }
  const px = Math.max(2, Math.round(k * 2)); for (let i = 0; i < 4; i++) { const a = i * 1.7 + N.t * 0.05, d = r * (1.05 + 0.1 * Math.sin(N.t * 0.3 + i)), x = sx + Math.cos(a) * d, y = sy + Math.sin(a) * d * 0.7; if (Math.sin(N.t * 0.7 + i * 2) < 0) continue;
    c.fillStyle = 'rgba(10,0,0,.8)'; c.fillRect(Math.round(x - px * 2), Math.round(y - px * 22), px * 4, px * 22); c.fillRect(Math.round(x - px * 3), Math.round(y - px * 26), px * 6, px * 5); } }

// ======================= 8. El muñeco del ático =======================
hisTipo({ id: 'tBaul', cell: 210, p: 0.4, w: 1, h: 1, r: 1.6, alto: 20,
  draw(c, s) { const X = s.x * T + 16, Y = s.cy - 6, M = teD().muneco; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X - 11, Y - 1, 22, 4); c.fillStyle = '#5a3a22'; c.fillRect(X - 10, Y - 12, 20, 12); c.fillStyle = '#7a5a32'; c.fillRect(X - 10, Y - 14, 20, 4); c.fillStyle = '#c8a040'; c.fillRect(X - 1, Y - 10, 2, 3);
    if (!M.e) hisEtiqueta(c, s, 'F: abrir el baúl'); },
  f(s) { const M = teD().muneco; if (M.e) { toast('El baúl está vacío. Huele a lavanda y a polvo.'); return; } M.e = 1; hisDar('munecoTrapo', 1); const a = Math.random() * 6.28; M.casa = { x: s.x + Math.round(Math.cos(a) * 70), y: s.y + Math.round(Math.sin(a) * 70) }; hisMarca(M.casa.x, M.casa.y, '🧸 Casa de la niña');
    hisCuento('🧸 Un muñeco de trapo', 'Dentro del baúl, un muñeco con una nota cosida: «Llévame a casa». La dirección está en la etiqueta. La marcas en el mapa. Al cerrar el baúl, te parece que el muñeco ha girado la cabeza.', '#e0b8a0', 9); } });
function teMunecoTick(dt) { const M = teD().muneco; if (M.e !== 1 || !hisNoche() || !teTiene('munecoTrapo') || Math.random() > dt / 70) return; teRisa();
  const i = S.inv.findIndex(q => q && q.id === 'munecoTrapo'), j = (Math.random() * S.inv.length) | 0; if (i >= 0 && j !== i) { const tmp = S.inv[j]; S.inv[j] = S.inv[i]; S.inv[i] = tmp; }
  if (Math.random() < 0.35) { const L = S.inv.map((q, k) => [q, k]).filter(([q]) => q && q.id !== 'munecoTrapo' && !(ITEMS[q.id] && ITEMS[q.id].weapon)); if (L.length) { const [q, k] = L[(Math.random() * L.length) | 0]; q.n--; giSpawn(q.id, 1, S.player.x + 30, S.player.y + 10, 0, 0, false); if (q.n <= 0) S.inv[k] = null; toast(`🧸 Risitas… el muñeco ha tirado ${ITEMS[q.id] ? ITEMS[q.id].n.toLowerCase() : 'algo'} al suelo`); } }
  else toast('🧸 Oyes risitas. El muñeco ha cambiado de sitio en tu mochila.'); invVersion++; }
function teMunecoCasa() { const M = teD().muneco; if (!M.casa || M.e !== 1) return null; return { x: M.casa.x * T + 32, y: M.casa.y * T + 40, r: 2.2 * T, et: 'F: devolver el muñeco',
  draw(c, t) { hisCasa(c, M.casa.x * T + 6, M.casa.y * T + 34, 50, 28, '#c8a8b8', '#6a3a5a', false); c.fillStyle = '#ffd0e0'; c.fillRect(M.casa.x * T + 14, M.casa.y * T + 16, 6, 6); },
  f() { if (!teTiene('munecoTrapo')) { toast('Una casa pequeña. En la ventana, una niña pálida mira hacia ti… y desaparece.'); return; } invTake('munecoTrapo', 1); invVersion++; M.e = 2; hisDar('lazoRosa', 1); hisDar('dibujoInfantil', 1); hisSuelta([['coin', 50, 90]], S.player.x, S.player.y);
    hisCuento('🧸 De vuelta a casa', 'Dejas el muñeco en el umbral. La puerta se abre sola y una mano pequeña lo coge. Sobre el escalón aparecen un lazo rosa y un dibujo: una niña y su muñeco, de la mano. Pone «gracias».', '#ffd0e0', 10); teFin('muneco', 'Devolví el muñeco del ático a su dueña.', 1); } }; }

// ======================= 9. La mina de las voces =======================
hisTipo({ id: 'tMina', cell: 240, p: 0.45, w: 2, h: 2, r: 2.4, alto: 50, ok: (tx, ty) => { const g = GI[gnd(tx, ty - 1)], g2 = GI[gnd(tx + 1, ty - 1)]; return !!(g && g.solid && g2 && g2.solid); },
  draw(c, s, t) { const X = s.x * T + 32, Y = s.cy - 4, M = teD().mina[s.k] || {}; c.fillStyle = '#4a4440'; c.fillRect(X - 28, Y - 44, 56, 44); c.fillStyle = M.e >= 3 ? '#6a6058' : '#0a0806'; c.fillRect(X - 16, Y - 34, 32, 34);
    c.fillStyle = '#6a4a2a'; c.fillRect(X - 20, Y - 38, 40, 5); c.fillRect(X - 20, Y - 36, 4, 36); c.fillRect(X + 16, Y - 36, 4, 36); if (!M.e) { for (let i = 0; i < 3; i++) c.fillRect(X - 18, Y - 30 + i * 9, 36, 4); c.fillStyle = '#d8c8a0'; c.fillRect(X - 10, Y - 26, 20, 7); c.fillStyle = '#8a1a1a'; c.fillRect(X - 8, Y - 24, 16, 1); c.fillRect(X - 8, Y - 22, 12, 1); }
    if (M.e >= 3) { c.fillStyle = '#5a524a'; for (let i = 0; i < 6; i++) c.fillRect(X - 14 + i * 5, Y - 12 - (i % 3) * 6, 8, 12); }
    hisEtiqueta(c, s, ['F: arrancar los tablones', 'F: entrar en la mina', 'F: sellar la veta (4 carbón)', 'Mina derrumbada'][M.e || 0]); },
  f(s) { const D = teD(), M = D.mina[s.k] || (D.mina[s.k] = { e: 0 });
    if (M.e === 0) { M.e = 1; hisDar('tablonAviso', 1); teSusurro(0.05); hisCuento('⛏ La mina de las voces', 'Arrancas los tablones. Uno dice «NO ESCUCHÉIS». Desde la oscuridad llegan voces: «¡Ayuda! ¡Estamos aquí! ¡Pica, por favor, pica!»', '#c8b090', 8); return; }
    if (M.e === 1) { M.e = 2; hisDar('menaSusurrante', 3); hisDar('cascoFantasma', 1); teSusurro(0.06); setTimeout(() => { if (S) teSusurro(0.08); }, 1500);
      hisCuento('⛏ Dentro de la mina', 'Picas donde suenan las voces. Solo hay roca… y ahora la voz suena detrás de ti. Al fondo, una veta de mineral negro que late. Coges lo que puedes y un casco con la lámpara aún encendida. La veta hay que sellarla.', '#c8b090', 10); return; }
    if (M.e === 2) { if (invCount('coal') < 4) { toastErr('Para preparar una carga y sellar la veta necesitas 4 de carbón'); return; } invTake('coal', 4); invVersion++; hisDar('cargaMinera', 1); M.e = 3; teGolpe(); setTimeout(() => { if (!S) return; teGolpe(); if (typeof shake !== 'undefined') shake = 1; }, 600);
      hisSuelta([['goldIngot', 2, 3], ['coin', 60, 110], ['menaSusurrante', 1, 2]], s.cx, s.cy + 20); hisCuento('⛏ La mina se derrumba', 'Enciendes la carga y corres. A tu espalda la mina se viene abajo y las voces se callan de golpe. Por un momento, una sola dice: «gracias».', '#c8b090', 9); teFin('mina', 'Sellé la veta negra de la mina de las voces.', 1); return; }
    toast('Solo escombros. Ya no se oye nada.'); } });

// ======================= 10. El bosque de los ojos =======================
hisTipo({ id: 'tArbolOjo', cell: 280, p: 0.5, w: 3, h: 2, r: 2.8, alto: 110, ok: (tx, ty) => /forest|taiga|wood|grove|dark|jungle/i.test(hisBioma(tx, ty)),
  draw(c, s, t) { const X = s.x * T + 48, Y = s.cy - 4, A = teD().fin['ojo:' + s.k], p = S.player, ab = A ? 0 : hisNoche() ? 1 : 0.15, dx = Math.max(-2, Math.min(2, (p.x - X) / 60)), dy = Math.max(-1, Math.min(1, (p.y - Y) / 80));
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X - 44, Y - 4, 88, 10); c.fillStyle = '#2e2018'; c.fillRect(X - 14, Y - 70, 28, 70); c.fillStyle = '#1e140e'; c.fillRect(X + 6, Y - 70, 8, 70); c.fillRect(X - 22, Y - 6, 44, 6);
    for (let i = 0; i < 22; i++) { const a = hash2(i, s.x, 9) * 6.28, r = hash2(i, s.y, 3) * 36; c.fillStyle = ['#1e3a1a', '#2a4a22', '#14281a'][i % 3]; c.fillRect(Math.round(X + Math.cos(a) * r * 1.2 - 10), Math.round(Y - 96 + Math.sin(a) * r * 0.6 - 8), 22, 14); }
    teOjo(c, X, Y - 42, ab, dx * 2, dy, 8); hisEtiqueta(c, s, A ? 'Árbol dormido' : teTiene('espinaPlata') ? 'F: clavar la espina en el ojo' : 'F: mirar el gran ojo'); },
  f(s) { const D = teD(); if (D.fin['ojo:' + s.k]) { toast('El ojo está cerrado para siempre.'); return; }
    if (!teTiene('espinaPlata')) { const pl = invCount('silver2') ? 'silver2' : invCount('goldIngot') >= 2 ? 'goldIngot' : null; if (pl) { invTake(pl, pl === 'silver2' ? 1 : 2); invVersion++; hisDar('espinaPlata', 1); toast('🗡 Forjas una espina de plata', true); return; }
      hisCuento('👁 El bosque de los ojos', 'Los árboles tienen caras en la corteza. De noche se abren ojos que siguen cada paso. Si talas uno, sangra savia roja. En el centro, un árbol con un solo ojo enorme. Dicen que solo una espina de plata lo cierra (1 lingote de plata pura o 2 de oro).', '#e0d080', 10); return; }
    if (!hisNoche()) { toast('De día el ojo está entornado. Clávale la espina cuando lo abra, de noche.'); return; }
    invTake('espinaPlata', 1); invVersion++; teGolpe(); hisCuento('👁 El gran ojo despierta', 'Clavas la espina. El árbol entero grita, las raíces se arrancan del suelo y todos los ojos del bosque se cierran a la vez.', '#e0d080', 7); teJefe('hOjoBosque', s.cx, s.cy - 30, s.k); } });
function teOjosArboles(c, x0, y0, x1, y1, t) { if (!hisNoche() || typeof cieArboles !== 'function') return; const d = teSitios('tArbolOjo'), cx = (x0 + x1) / 2 * T, cy = (y0 + y1) / 2 * T, L = hisCerca(d, cx, cy, 40).filter(s => !teD().fin['ojo:' + s.k]); if (!L.length) return; const p = S.player;
  cieArboles(x0, y0, x1, y1, (tx, ty) => { if (!L.some(s => Math.abs(s.x - tx) < 18 && Math.abs(s.y - ty) < 18) || hash2(tx, ty, 515) > 0.45) return; const X = tx * T + 16, Y = ty * T + 6, bl = Math.sin(t * 0.7 + tx * 3 + ty) > 0.96 ? 0 : 1;
    teOjo(c, X - 3, Y, bl, Math.max(-1, Math.min(1, (p.x - X) / 80)), 0, 2); teOjo(c, X + 3, Y, bl, Math.max(-1, Math.min(1, (p.x - X) / 80)), 0, 2); }); }

// ======================= 11. El tren fantasma =======================
const tTrenPara = () => hisHora() >= 0 && hisHora() < 0.8; const tTrenPasa = () => hisHora() >= 23.4 || hisHora() < 1.4;
hisTipo({ id: 'tVias', cell: 280, p: 0.5, w: 8, h: 1, r: 4.5, alto: 40,
  draw(c, s, t) { const X = s.x * T, Y = s.cy - 10, V = teD().tren[s.k] || {};
    for (let i = -4; i < 12; i++) { const a = i < 0 || i > 7 ? 0.35 : 1; c.globalAlpha = a; c.fillStyle = '#5a3e26'; for (let j = 0; j < 4; j++) c.fillRect(X + i * 32 + j * 8, Y - 6, 4, 14); c.fillStyle = '#6a6a72'; c.fillRect(X + i * 32, Y - 4, 32, 2); c.fillRect(X + i * 32, Y + 4, 32, 2); } c.globalAlpha = 1;
    if (!V.fin && tTrenPasa()) { const h = hisHora() >= 23.4 ? hisHora() - 24 : hisHora(), u = tTrenPara() ? 0 : h < 0 ? (h / 0.6) : ((h - 0.8) / 0.6), tx = X + 128 + u * 900;
      c.globalAlpha = 0.85; for (let w = 0; w < 4; w++) { const wx = tx - 70 - w * 74; c.fillStyle = '#14121a'; c.fillRect(wx, Y - 44, 70, 40); c.fillStyle = '#0a080e'; c.fillRect(wx, Y - 6, 70, 4); for (let k = 0; k < 4; k++) { c.fillStyle = '#ffd890'; c.fillRect(wx + 6 + k * 16, Y - 36, 10, 10); c.fillStyle = 'rgba(0,0,0,.8)'; if ((k + w + s.n) % 3 === 0) c.fillRect(wx + 9 + k * 16, Y - 33, 4, 7); } }
      c.fillStyle = '#1a161e'; c.fillRect(tx, Y - 50, 60, 46); c.fillRect(tx + 40, Y - 66, 10, 16); c.fillStyle = '#8affb0'; c.fillRect(tx + 54, Y - 30, 6, 6); c.globalAlpha = 1;
      for (let i = 0; i < 5; i++) { const u2 = (t * 0.6 + i / 5) % 1; c.fillStyle = `rgba(200,200,210,${0.3 * (1 - u2)})`; c.fillRect(tx + 42 - u2 * 30, Y - 70 - u2 * 30, 6 + u2 * 10, 4 + u2 * 6); } }
    hisEtiqueta(c, s, V.fin ? 'Vías viejas' : tTrenPara() ? 'F: subir al tren negro' : 'Vías sin estación (a medianoche…)'); },
  glow(c, s, t) { const V = teD().tren[s.k] || {}; if (V.fin || !tTrenPara()) return; c.fillStyle = 'rgba(255,210,130,.2)'; for (let w = 0; w < 4; w++) c.fillRect(s.x * T + 58 - w * 74, s.cy - 50, 70, 30); },
  f(s) { const D = teD(), V = D.tren[s.k] || (D.tren[s.k] = {}); if (V.fin) { toast('El tren no ha vuelto a pasar.'); return; }
    if (!tTrenPara()) { hisCuento('🚂 Vías sin estación', 'Unas vías oxidadas que no van a ningún sitio. Los viejos dicen que a medianoche pasa un tren negro con las ventanas encendidas. Que para un momento. Que no te subas sin billete.', '#c0c0d0', 8); return; }
    const esc = ['Vagón 1: una boda. Todos bailan sin música y se giran a la vez para mirarte.', 'Vagón 2: un aula. Los niños escriben tu nombre en la pizarra, una y otra vez.', 'Vagón 3: un velatorio. En el ataúd abierto hay alguien con tu ropa.'];
    hisCuento('🚂 Subes al tren negro', esc[0], '#c0c0d0', 5); setTimeout(() => S && hisCuento('🚂 El tren negro', esc[1], '#c0c0d0', 5), 5200); setTimeout(() => S && hisCuento('🚂 El tren negro', esc[2], '#c0c0d0', 5), 10400);
    setTimeout(() => { if (!S) return; if (teTiene('billetePerdido')) { invTake('billetePerdido', 1); invVersion++; V.fin = 1; hisDar('farolTren', 1); hisDar('relojEstacion', 1); hisSuelta([['coin', 80, 140], ['goldIngot', 1, 2]], S.player.x, S.player.y);
      hisCuento('🚂 La locomotora', 'El maquinista, sin cara bajo la gorra, coge su billete perdido. «Por fin puedo bajar.» El tren se detiene, los pasajeros se desvanecen uno a uno y tú te quedas solo en las vías, con su farol en la mano.', '#c0c0d0', 10); teFin('tren', 'Devolví el billete al maquinista del tren fantasma.', 1); }
      else teMover(50, 80, 'El maquinista te pide un billete que no tienes. El tren acelera, todo se vuelve negro… y despiertas en unas vías lejanas, de noche, sin luz.'); }, 15600); } });
hisTipo({ id: 'tAnden', cell: 170, p: 0.38, w: 2, h: 1, r: 1.8, alto: 30,
  draw(c, s) { const X = s.x * T, Y = s.cy - 6; c.fillStyle = '#7a7268'; c.fillRect(X + 2, Y - 6, 60, 6); c.fillStyle = '#5a3e26'; c.fillRect(X + 14, Y - 16, 30, 3); c.fillRect(X + 16, Y - 13, 2, 7); c.fillRect(X + 40, Y - 13, 2, 7); c.fillStyle = '#3a3a40'; c.fillRect(X + 52, Y - 34, 2, 28); c.fillStyle = '#d8d0c0'; c.fillRect(X + 47, Y - 40, 12, 8);
    if (!teD().cogido[s.k]) hisEtiqueta(c, s, 'F: buscar en el andén'); },
  f(s) { const D = teD(); if (D.cogido[s.k]) { toast('Un andén vacío. El reloj marca las 0:00.'); return; } D.cogido[s.k] = 1; if (teTiene('billetePerdido') || D.fin.tren) { hisSuelta([['coin', 10, 30]], s.cx, s.cy); toast('Unas monedas viejas bajo el banco'); return; }
    hisDar('billetePerdido', 1); hisCuento('🎫 Un andén sin vías', 'Bajo el banco hay un billete amarillento: «Último tren. Destino: casa». La fecha es de hace cien años.', '#e0c890', 7); } });

// ======================= 12. El lago quieto =======================
hisTipo({ id: 'tLago', cell: 230, p: 0.6, w: 4, h: 4, r: 3.4, alto: 30, agua: true,
  draw(c, s, t) { const X = s.x * T, Y = s.y * T, Lg = teD().lago[s.k] || {}; c.fillStyle = 'rgba(20,30,50,.35)'; c.fillRect(X + 4, Y + 4, 120, 120); c.fillStyle = 'rgba(200,220,255,.08)'; c.fillRect(X + 4, Y + 4, 120, 2);
    const p = S.player; if (!Lg.fin && p.x > X - 2 * T && p.x < X + 6 * T && p.y > Y - 3 * T && p.y < Y + 6 * T) { const q = TRR.lagoEco || [p.x, p.y], rx = Math.max(X + 12, Math.min(X + 116, q[0])), ry = Math.max(Y + 40, Math.min(Y + 124, Y + 40 + (Y - q[1]) * -0.3 + 40));
      c.save(); c.globalAlpha = 0.45; c.translate(rx, ry); c.scale(1, -1); hisPersona(c, 0, 0, { ropa: '#3a4a6a', piel: '#a0b0c8', pelo: '#1a2030' }, t); c.restore(); if (hisNoche()) { c.fillStyle = '#ff2a2a'; c.fillRect(Math.round(rx) - 3, Math.round(ry) + 20, 6, 1); } }
    hisEtiqueta(c, s, Lg.fin ? 'Lago (con olas)' : hisNoche() ? 'F: mirar tu reflejo' : 'F: pescar en el lago quieto'); },
  f(s) { const D = teD(), Lg = D.lago[s.k] || (D.lago[s.k] = {}); if (Lg.fin) { toast('El viento por fin riza el agua. Tu reflejo se mueve contigo.'); return; }
    if (!hisNoche()) { if (Lg.d === hisDia()) { toast('El lago no te da nada más hoy.'); return; } Lg.d = hisDia(); hisDar('pezPodrido', 1); hisDar('aguaQuieta', 1); hisCuento('🎣 El lago quieto', 'Nunca tiene olas, ni con viento ni con lluvia. Pescas… y sacas un pez podrido que huele a ti. Tu reflejo tarda un segundo en moverse.', '#a0b8d8', 8); return; }
    hisCuento('🪞 Tu reflejo', 'Esta noche el reflejo no se mueve. Te mira. Sonríe. Y sale del agua.', '#a0b8d8', 6); teJefe('hReflejo', s.cx, s.y * T + 2 * T, s.k); } });

// ======================= 13. La capilla de las campanas mudas =======================
hisTipo({ id: 'tCapilla', cell: 250, p: 0.45, w: 3, h: 2, r: 2.8, alto: 80,
  draw(c, s, t) { const X = s.x * T, Y = s.cy - 4, C = teD().capilla[s.k] || {}; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X, Y - 3, 96, 7); c.fillStyle = '#7a746c'; c.fillRect(X + 10, Y - 40, 76, 40); c.fillStyle = '#5e5850'; c.fillRect(X + 36, Y - 72, 24, 34);
    c.fillStyle = '#3a2a22'; for (let i = 0; i < 8; i++) c.fillRect(X + 8 + i * 1.5, Y - 42 - i * 1.4, 80 - i * 3, 2); c.fillStyle = '#1a1210'; c.fillRect(X + 42, Y - 18, 12, 18); c.fillStyle = '#5f7a44'; c.fillRect(X + 10, Y - 12, 10, 12); c.fillRect(X + 70, Y - 34, 8, 6);
    for (let i = 0; i < 7; i++) { c.fillStyle = i < (C.n || 0) ? '#e0b850' : '#5a5040'; c.fillRect(X + 22 + i * 8, Y - 60 + (i % 2) * 6, 5, 5); }
    hisEtiqueta(c, s, C.camp ? 'Capilla (cripta abierta)' : (C.n || 0) >= 7 ? 'F: bajar a la cripta' : `Campanas mudas (${C.n || 0}/7)`); },
  f(s) { const D = teD(), C = D.capilla[s.k] || (D.capilla[s.k] = { n: 0 }); if (C.camp) { toast(D.fin.monje ? 'Los siete monjes descansan juntos por fin.' : 'Seis ataúdes cerrados y uno vacío. El séptimo monje anda por ahí fuera.'); return; }
    if (C.n < 7) { hisCuento('🔔 La capilla de las campanas mudas', `Golpeas las campanas: no suenan. Pero cada vez que muere una criatura cerca, una suena sola. Llevan ${C.n} de 7.`, '#d8c090', 7); return; }
    C.camp = 1; hisDar('campanaMano', 1); hisDar('cuentaRosario', 1); teSusurro(0.05); hisCuento('🔔 La cripta', 'Al sonar la séptima, el suelo se abre. Abajo descansan siete monjes… y uno de los ataúdes está vacío. Sobre él, una campana de mano. Solo suena cuando él está cerca.', '#d8c090', 10); } });
{ const k0 = killFoe; killFoe = (f, ...a) => { const r = k0(f, ...a); try { if (S && S.player && !f.boss) { const d = teSitios('tCapilla'); for (const s of hisCerca(d, f.x, f.y, 25)) { const C = teD().capilla[s.k] || (teD().capilla[s.k] = { n: 0 }); if (C.n < 7) { C.n++; if (typeof tone === 'function') tone(330, 2, 'sine', 0.04, 0.99); if (C.n === 7) toast('🔔 Suena la séptima campana. Algo se ha abierto en la capilla.', true); } } } } catch (e) { } return r; }; }
function teMonjeTick(dt) { const D = teD(); if (D.fin.monje || !teTiene('campanaMano')) { TRR.monje = null; return; } const p = S.player;
  if (!TRR.monje) { if (!hisNoche() || Math.random() > dt / 40) return; const a = pmove.ang + Math.PI + (Math.random() - 0.5); TRR.monje = { x: p.x + Math.cos(a) * 7 * T, y: p.y + Math.sin(a) * 7 * T, t: 0 }; return; }
  const m = TRR.monje; m.t += dt; if (!hisNoche()) { TRR.monje = null; return; } const d = Math.hypot(m.x - p.x, m.y - p.y); if (d > 6 * T) { const a = Math.atan2(p.y - m.y, p.x - m.x); m.x += Math.cos(a) * 1.6 * T * dt; m.y += Math.sin(a) * 1.6 * T * dt; }
  const sl = S.inv[S.sel]; if (sl && sl.id === 'campanaMano' && (TRR.mT -= dt) <= 0) { TRR.mT = 1.4; if (typeof tone === 'function') tone(1200, 0.4, 'triangle', 0.04 * Math.max(0.2, 1 - d / (12 * T)), 1); } }
function teMonjeObj() { const m = TRR.monje; if (!m) return null; return { x: m.x, y: m.y, r: 2 * T, et: 'F: «¿Quién eres?»', draw(c, t) { hisPersona(c, m.x, m.y, { ropa: '#4a3a2a', capucha: '#3a2a1e', piel: '#c8b8a8', pelo: '#2a1a10' }, t); },
  f() { hisCuento('🔔 El séptimo monje', 'El aldeano que te seguía se baja la capucha. No tiene cara: solo una sonrisa de hueso. «Me has encontrado.»', '#d8c090', 6); if (teJefe('hMonje', m.x, m.y, 'monje')) TRR.monje = null; } }; }

// ======================= 14. Las velas del camino =======================
function teVelasTick(dt) { const D = teD(), V = TRR.velas, p = S.player;
  if (!V) { if (!hisNoche() || D.velasDia === hisDia() || hisDia() < 2 || hash2(hisDia(), 3, 1414) > 0.25 || TRR.niebla || (WX.cave || 0) > 0.5) return; D.velasDia = hisDia();
    let x = Math.floor(p.x / T) + 2, y = Math.floor(p.y / T), a = Math.random() * 6.28; const pts = []; for (let i = 0; i < 80 && pts.length < 10; i++) { a += (Math.random() - 0.5) * 0.6; const nx = Math.round(x + Math.cos(a) * 3), ny = Math.round(y + Math.sin(a) * 3); if (!tePisable(nx, ny)) { a += 1.3; continue; } x = nx; y = ny; pts.push({ x, y, on: 1 }); }
    if (pts.length < 6) return; TRR.velas = { pts, fase: 0, sig: pts.length - 1, sigue: 0 }; toast('🕯 En el suelo hay velas encendidas, formando un camino…'); return; }
  if (daylight() > 0.45) { TRR.velas = null; if (V.fase === 1) toast('🕯 Amanece antes de que termines. Algo te ha seguido toda la noche… y se queda esperando.'); return; }
  if (V.fase === 0) for (const q of V.pts) if (q.on && Math.hypot(q.x * T + 16 - p.x, q.y * T + 20 - p.y) < T && Math.random() < 0.15 && !V.sigue) { V.sigue = 1; q.apag = 1; teSusurro(0.05); const a = Math.random() * 6.28; spawnFoe('ghost', p.x + Math.cos(a) * 9 * T, p.y + Math.sin(a) * 9 * T); toast('🕯 Una vela se apaga a tu paso. Algo te sigue.'); } }
function teVelasObjs() { const V = TRR.velas; if (!V) return []; const out = [];
  V.pts.forEach((q, i) => { const fin = i === V.pts.length - 1; out.push({ x: q.x * T + 16, y: q.y * T + 22, r: 1.4 * T, et: fin ? (V.fase === 0 ? 'F: leer el altar' : '') : V.fase === 1 && i === V.sig && q.on ? 'F: apagar la vela' : '', vela: q,
    draw(c, t) { const X = q.x * T + 16, Y = q.y * T + 22; if (fin) { c.fillStyle = '#3a3030'; c.fillRect(X - 12, Y - 12, 24, 12); c.fillStyle = '#5a4a40'; c.fillRect(X - 14, Y - 14, 28, 3); c.fillStyle = '#c8b890'; c.fillRect(X - 6, Y - 10, 12, 6); }
      c.fillStyle = '#2a2020'; c.fillRect(X - 1, Y - 7, 3, 7); if (q.on && !q.apag) { c.fillStyle = Math.sin(t * 12 + i) > 0 ? '#ffd060' : '#ff9a30'; c.fillRect(X, Y - 10, 1, 3); } },
    f() { if (fin && V.fase === 0) { V.fase = 1; V.sig = V.pts.length - 2; hisDar('pergaminoAltar', 1); teGolpe(); hisCuento('🕯 El altar', 'En la piedra está escrito tu nombre, con cera aún caliente. Junto a él, un pergamino: el ritual solo se rompe apagando las velas al revés, desde aquí hasta la primera, antes del amanecer.', '#ffd080', 9); return; }
      if (V.fase !== 1) return; if (i !== V.sig) { toast('La vela no se apaga. Tiene que ser en orden, desde el altar hacia atrás.'); return; }
      q.on = 0; V.sig--; if (typeof tone === 'function') tone(500 - i * 25, 0.3, 'sine', 0.03, 0.8);
      if (V.sig < 0) { TRR.velas = null; hisDar('velaNegra', 2); hisDar('ceraRitual', 1); hisSuelta([['coin', 60, 100], ['starShard', 0, 1]], S.player.x, S.player.y); hisCuento('🕯 El ritual se rompe', 'Al apagar la primera vela, el camino entero se convierte en humo. Muy lejos, alguien grita de rabia. Tu nombre se borra del altar.', '#ffd080', 8); teFin('velas', 'Rompí el ritual de las velas del camino.', 1); } } }); });
  return out; }

// ======================= 15. El hospital de campaña =======================
hisTipo({ id: 'tHospital', cell: 260, p: 0.45, w: 5, h: 2, r: 3.6, alto: 46,
  draw(c, s, t) { const X = s.x * T, Y = s.cy - 4, Hs = teD().hosp[s.k] || {}, n = hisNoche() && !Hs.fin;
    for (let i = 0; i < 3; i++) { const tx = X + 6 + i * 52; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(tx - 2, Y - 2, 48, 5); c.fillStyle = '#6a6a48'; for (let j = 0; j < 14; j++) c.fillRect(tx + j * 1.6, Y - j * 2.4, 44 - j * 3.2, 2.4); c.fillStyle = '#3a3a28'; c.fillRect(tx + 18, Y - 16, 8, 16);
      c.fillStyle = '#e8e0d0'; c.fillRect(tx + 18, Y - 30, 8, 8); c.fillStyle = '#c83a2a'; c.fillRect(tx + 21, Y - 29, 2, 6); c.fillRect(tx + 19, Y - 27, 6, 2); }
    c.fillStyle = '#8a7a5a'; c.fillRect(X + 40, Y + 2, 20, 4); c.fillRect(X + 92, Y + 4, 20, 4);
    if (n) for (let i = 0; i < 4; i++) { const sx = X + 20 + ((t * 18 + i * 45) % 160); c.globalAlpha = 0.35; hisPersona(c, sx, Y + 22, { ropa: '#5a6a4a', pant: '#4a5a3a', piel: '#c8d0c8', pelo: '#3a3a2a', sombrero: '#4a5a3a' }, t); c.globalAlpha = 1; if (Math.sin(t * 7 + i * 3) > 0.97) { c.fillStyle = '#ffe080'; c.fillRect(sx + 8, Y + 6, 3, 2); } }
    hisEtiqueta(c, s, Hs.fin ? 'Hospital vacío' : ['F: buscar en la tienda', 'F: buscar en otra tienda', 'F: tienda del médico (de noche)', 'F: leer la orden de retirada'][Math.min(3, Hs.n || 0)]); },
  f(s) { const D = teD(), Hs = D.hosp[s.k] || (D.hosp[s.k] = { n: 0 }); if (Hs.fin) { toast('Solo quedan camillas vacías. El viento mueve las lonas.'); return; }
    if (Hs.n === 0) { Hs.n = 1; hisDar('botiquinCampana', 2); hisCuento('⛺ El hospital de campaña', 'Camillas, vendas y cajas. Al caer la noche se oyen gritos y órdenes: los soldados de una guerra antigua siguen luchando contra algo que nadie ve. Encuentras dos botiquines.', '#c8c8a0', 8); return; }
    if (Hs.n === 1) { Hs.n = 2; hisDar('medallaRegimiento', 1); hisDar('cartaSoldado', 1); hisCuento('⛺ Cartas sin enviar', 'Un montón de cartas atadas con cordel. Una dice: «Mamá: volveré en Navidad». Junto a ellas, una medalla del regimiento.', '#c8c8a0', 8); return; }
    if (Hs.n === 2) { if (!hisNoche()) { toast('La tienda del médico está cerrada con correas. De noche se oye a alguien dentro, escribiendo.'); return; } Hs.n = 3; hisDar('ordenRetirada', 1); teSusurro(0.05);
      hisCuento('⛺ El diario del médico', '«Los heridos se levantan otra vez. Siguen luchando aunque estén muertos. La orden de retirada nunca llegó.» Bajo el diario, un sobre sellado: la orden. Léela aquí.', '#c8c8a0', 10); return; }
    if (!teTiene('ordenRetirada') || !hisNoche()) { toast('Lee la orden de retirada aquí, de noche, cuando los soldados estén formados.'); return; }
    invTake('ordenRetirada', 1); invVersion++; Hs.fin = 1; hisSuelta([['coin', 70, 120], ['goldIngot', 1, 2], ['ironIngot', 3, 5]], s.cx, s.cy);
    if (typeof tone === 'function') [392, 392, 523, 659].forEach((f, i) => tone(f, 0.35, 'square', 0.03, 1, i * 0.4)); hisCuento('⛺ ¡Retirada!', 'Lees la orden en voz alta. Los disparos paran. Los soldados se miran, bajan las armas y se marchan en fila hacia la niebla. El último se gira y te saluda.', '#c8c8a0', 10); teFin('hospital', 'Leí la orden de retirada. Los soldados del hospital de campaña volvieron a casa.', 1); } });
{ const i0 = interact; interact = (shift, ctrl) => { try { if (S && S.player && !ui.open) { const sl = S.inv[S.sel];
  if (sl && sl.id === 'botiquinCampana' && !teCerca()) { if (--sl.n <= 0) S.inv[S.sel] = null; invVersion++; if (typeof atsHeal === 'function') atsHeal(60); toast('⛑ Te curas con el botiquín. Esta noche soñarás con trincheras.'); return; }
  if (sl && sl.id === 'relojDetenido' && !teCerca()) { if ((TRR.rT || 0) > performance.now()) { toastErr('El relojito aún no ha recuperado la cuerda'); return; } TRR.rT = performance.now() + 30000; let n = 0; for (const f of FOES) if (Math.hypot(f.x - S.player.x, f.y - S.player.y) < 8 * T) { f.frz = Math.max(f.frz || 0, 2); n++; }
    if (typeof screenFlash === 'function') screenFlash('#c8c8ff', 0.3); toast(`🕰 El tiempo se detiene${n ? ` (${n} enemigos congelados)` : ''}`); return; }
  const o = teObjCerca(); if (o) { o.f(); return; } } } catch (e) { console.warn('terror', e); } return i0(shift, ctrl); }; }

// ======================= 16. El vecino nuevo =======================
function teVecinoPos() { const V = teD().vecino; if (!V.on) return null; return { x: V.x * T, y: V.y * T }; }
function teVecinoTick() { const V = teD().vecino; if (V.on || hisDia() < 4) return; const b = teBase(); for (let i = 0; i < 20; i++) { const x = b.x + 7 + (i % 5), y = b.y - 2 + Math.floor(i / 5); if (tePisable(x, y) && tePisable(x + 1, y) && tePisable(x, y - 1)) { V.on = 1; V.x = x; V.y = y; toast('🏠 Junto a tu casa hay una casa nueva. Ayer no estaba.', true); return; } } V.on = 1; V.x = b.x + 8; V.y = b.y; }
function teVecinoObj() { const V = teD().vecino; if (!V.on || V.fin === 2) return null; const X = V.x * T, Y = V.y * T + 30; return { x: X + 30, y: Y, r: 2.4 * T, et: V.fin ? '' : hisNoche() ? (V.e ? 'F: bajar al sótano' : 'F: mirar por la ventana') : V.d === hisDia() ? 'Casa del vecino' : 'F: recoger el regalo',
  draw(c, t) { hisCasa(c, X + 4, Y, 52, 30, V.fin ? '#6a6058' : '#d8d0c0', V.fin ? '#3a3030' : '#4a5a6a', !!V.fin); c.fillStyle = hisNoche() ? '#0a0a10' : '#a0c0d8'; c.fillRect(X + 10, Y - 24, 8, 8); c.fillRect(X + 42, Y - 24, 8, 8);
    if (!V.fin && !hisNoche() && V.d !== hisDia()) { c.fillStyle = '#c86a8a'; c.fillRect(X + 22, Y - 4, 8, 6); c.fillStyle = '#ffd040'; c.fillRect(X + 25, Y - 4, 2, 6); c.fillRect(X + 22, Y - 2, 8, 1); }
    if (!V.fin && !hisNoche()) { hisPersona(c, X + 64, Y + 2, { ropa: '#e8e0d8', piel: '#f0e0d8', pelo: '#2a2a2a', saluda: 1 }, t); teSonrisa(c, X + 64, Y); } },
  f() { if (V.fin) return; if (!hisNoche()) { if (V.d === hisDia()) { toast('«¡Buenos días, vecino!», dice sin dejar de sonreír. Nunca le has visto parpadear.'); return; } V.d = hisDia(); hisDar('regaloVecino', 1);
      hisSuelta([[['ironIngot', 'copperIngot', 'goldIngot', 'glass', 'coin'][(Math.random() * 5) | 0], 2, 5]], S.player.x, S.player.y); hisCuento('🎁 Un regalo del vecino', '«Lo encontré por ahí. Creo que es tuyo.» Es algo que perdiste hace días. No recuerdas habérselo contado a nadie.', '#d8c0c8', 7); return; }
    if (!V.e) { V.e = 1; hisDar('fotoDurmiendo', 1); teGolpe(); hisCuento('🏠 Por la ventana', 'La casa está vacía. Sin muebles, sin vecino. En la pared hay fotos, cientos de fotos. Todas tuyas. Durmiendo. Desde dentro de tu casa.', '#d8c0c8', 9); return; }
    hisCuento('🏠 El sótano', 'Bajas por una trampilla. Un túnel largo, húmedo… que acaba justo debajo de tu cama. Detrás de ti, alguien dice: «Hola, vecino».', '#d8c0c8', 7); teJefe('hVecino', X + 30, Y + 2 * T, 'vecino'); } }; }

// ======================= 17. La cueva de los dibujos =======================
hisTipo({ id: 'tCueva', cell: 230, p: 0.45, w: 3, h: 1, r: 2.6, alto: 46, ok: (tx, ty) => { for (let i = 0; i < 3; i++) { const g = GI[gnd(tx + i, ty - 1)]; if (!g || !g.solid) return false; } return true; },
  draw(c, s, t) { const X = s.x * T, Y = s.cy - 4, C = teD().cueva[s.k] || {}, P = (x, y, w, h, col) => { c.fillStyle = col || '#a8402a'; c.fillRect(X + x, Y + y, w, h); };
    c.fillStyle = '#5a524a'; c.fillRect(X, Y - 46, 96, 46); c.fillStyle = '#4a443e'; c.fillRect(X, Y - 46, 96, 3); c.fillStyle = '#0a0806'; c.fillRect(X + 40, Y - 22, 16, 22);
    for (let i = 0; i < 3; i++) { P(6 + i * 9, -36, 2, 6); P(5 + i * 9, -38, 4, 2); P(8 + i * 9, -34, 4, 1); } P(32, -36, 10, 5, '#2a2a2a'); P(30, -38, 3, 3, '#2a2a2a'); P(42, -32, 2, 4, '#2a2a2a');
    const ult = (hisD().diario.slice(-1)[0] || {}).t || ''; P(60, -40, 2, 6, '#e8e0d0'); P(59, -42, 4, 2, '#e8e0d0'); if (/Derrot|jefe/i.test(ult)) P(66, -40, 10, 6); else if (/Subí|nivel/i.test(ult)) P(66, -42, 3, 3, '#e8d040'); else P(66, -36, 8, 2);
    if (!C.fin) { P(80, -40, 2, 6, '#e8e0d0'); P(79, -42, 4, 2, '#e8e0d0'); c.globalAlpha = 0.6 + 0.4 * Math.sin(t); P(84, -44, 9, 12, '#2a2a2a'); P(85, -42, 2, 1, '#c83a2a'); P(89, -42, 2, 1, '#c83a2a'); c.globalAlpha = 1; } else { P(78, -42, 3, 8, '#e8d040'); P(84, -40, 6, 6, '#e8d040'); }
    hisEtiqueta(c, s, C.fin ? 'Cueva de los dibujos' : 'F: mirar los dibujos'); },
  f(s) { const D = teD(), C = D.cueva[s.k] || (D.cueva[s.k] = {}); if (C.fin) { toast('Tu final sigue pintado en la roca: tú, de pie, con el sol detrás.'); return; }
    const pig = ['pigmentoRojo', 'pigmentoNegro', 'pigmentoBlanco']; if (!pig.every(teTiene)) { const ult = (hisD().diario.slice(-1)[0] || {}).t || 'nada';
      hisCuento('🖐 La cueva de los dibujos', `Pinturas de cazadores, una criatura y una cueva sellada. Y al final, algo nuevo, pintado hoy: lo último que hiciste («${ult}»). El último dibujo eres tú… con la criatura detrás. Con los tres pigmentos antiguos podrías pintar otro final (tienes ${pig.filter(teTiene).length} de 3).`, '#d8a060', 11); return; }
    pig.forEach(p => invTake(p, 1)); invVersion++; C.fin = 1; hisDar('pinturaFinal', 1); hisSuelta([['starShard', 1, 2], ['coin', 80, 140], ['goldIngot', 1, 2]], s.cx, s.cy); if (typeof fxBurst === 'function') fxBurst(s.cx, s.cy - 30, 50, { col: '#e8d040', sp: 80, life: 1.4, size: 2 });
    hisCuento('🖐 Otro final', 'Borras la criatura y pintas un sol detrás de ti. Al terminar, la cueva tiembla y algo enorme se aleja por los túneles, para siempre. Lo que pintas, pasa.', '#d8a060', 9); teFin('cueva', 'Pinté otro final en la cueva de los dibujos.', 1); } });
hisTipo({ id: 'tPigmento', cell: 90, p: 0.3, w: 1, h: 1, r: 1.5, alto: 18,
  draw(c, s) { if (teD().cogido[s.k]) return; const X = s.x * T + 16, Y = s.cy - 6, col = ['#c84a2a', '#2a2a2a', '#f0f0e0'][s.n % 3]; c.fillStyle = '#7a7268'; c.fillRect(X - 7, Y - 6, 14, 6); c.fillStyle = col; c.fillRect(X - 4, Y - 8, 8, 3); hisEtiqueta(c, s, 'F: raspar el pigmento'); },
  f(s) { const D = teD(); if (D.cogido[s.k]) return; D.cogido[s.k] = 1; const id = ['pigmentoRojo', 'pigmentoNegro', 'pigmentoBlanco'][s.n % 3]; hisDar(id, 1); toast(`🎨 ${ITEMS[id].n}`); } });

// ======================= 18. El carnaval de medianoche =======================
const feriaAbierta = () => hisDia() % 4 === 1 && (hisHora() > 21 || hisHora() < 4) && !teD().fin.feria;
hisTipo({ id: 'tFeria', cell: 320, p: 0.55, w: 6, h: 3, r: 4.5, alto: 70, oculto: () => !feriaAbierta(),
  draw(c, s, t) { if (!feriaAbierta()) return; const X = s.x * T, Y = s.cy - 4;
    for (let i = 0; i < 3; i++) { const x = X + 6 + i * 46, col = ['#c82a3a', '#2a6ac8', '#c8a02a'][i]; for (let j = 0; j < 10; j++) { c.fillStyle = j % 2 ? col : '#f0e8d8'; c.fillRect(x + j * 4, Y - 34 + Math.abs(j - 5) * 2, 4, 34 - Math.abs(j - 5) * 2); } c.fillStyle = '#1a1010'; c.fillRect(x + 16, Y - 14, 8, 14); }
    const wx = X + 160, wy = Y - 50; c.fillStyle = '#5a3a5a'; c.fillRect(wx - 1, wy, 2, 50); for (let i = 0; i < 8; i++) { const a = t * 0.4 + i * 0.785, px = wx + Math.cos(a) * 26, py = wy + Math.sin(a) * 26; c.fillStyle = '#ffd040'; c.fillRect(Math.round(px) - 3, Math.round(py) - 2, 6, 5); c.fillStyle = 'rgba(200,180,220,.6)'; c.fillRect(Math.round(wx + Math.cos(a) * 13), Math.round(wy + Math.sin(a) * 13), 1, 1); }
    hisPersona(c, X + 186, Y + 4, { ropa: '#5a1a3a', piel: '#f0e0e0', pelo: '#1a1a1a', sombrero: '#0a0a0a', baston: 1 }, t); teSonrisa(c, X + 186, Y + 2);
    hisEtiqueta(c, s, (teD().feria.n || 0) >= 3 ? 'F: enfrentarte al dueño' : 'Carnaval de medianoche · F: jugar'); },
  glow(c, s, t) { if (!feriaAbierta()) return; for (let i = 0; i < 12; i++) { c.fillStyle = `hsla(${(i * 30 + t * 60) % 360},90%,60%,.35)`; c.fillRect(s.x * T + 4 + i * 16, s.cy - 44 + Math.sin(t * 3 + i) * 2, 4, 4); } },
  f(s) { if (!feriaAbierta()) return; const F = teD().feria; if (typeof tone === 'function') [523, 659, 784, 659].forEach((f, i) => tone(f, 0.2, 'square', 0.02, 1, i * 0.18));
    if (F.n >= 3) { hisCuento('🎪 El dueño del carnaval', '«¿Vienes a por tus recuerdos? Los guardo en frascos, ¿sabes? Son tan bonitos…» Se quita el sombrero de copa y debajo no hay nada.', '#ffd040', 7); teJefe('hDuenoFeria', s.cx + 2 * T, s.cy, 'feria'); return; }
    const pr = [['goldIngot', 2, 4], ['starShard', 1, 2], ['crystal', 3, 5], ['coin', 80, 150]][F.n % 4]; hisSuelta([pr], S.player.x, S.player.y); hisDar('fichaFeria', 1); F.n++;
    let perdido = 'el nombre de alguien a quien querías'; if (S.marks && S.marks.length) { const m = S.marks.pop(); F.rob.push(m); perdido = `una marca de tu mapa («${m.n || 'sin nombre'}»)`; }
    hisCuento('🎪 ¡Has ganado!', `La atracción te da un premio increíble. Pero al alejarte te das cuenta de que has olvidado ${perdido}. El dueño guarda algo brillante en un frasco.`, '#ffd040', 8); } });

// ======================= 19. La señal de radio =======================
hisTipo({ id: 'tBunker', cell: 300, p: 0.45, w: 2, h: 1, r: 2.2, alto: 34,
  draw(c, s, t) { const X = s.x * T + 32, Y = s.cy - 4, R = teD().radio; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X - 26, Y - 2, 52, 5); c.fillStyle = '#7a7a74'; c.fillRect(X - 24, Y - 22, 48, 22); c.fillStyle = '#5a5a54'; c.fillRect(X - 24, Y - 24, 48, 4); c.fillStyle = '#3a3a36'; c.fillRect(X - 8, Y - 18, 16, 18);
    c.fillStyle = '#c8a020'; c.fillRect(X - 6, Y - 14, 12, 2); c.fillStyle = '#5f7a44'; c.fillRect(X - 24, Y - 8, 8, 8); if (R.n >= 3 && !teD().fin.radio && Math.sin(t * 4) > 0) { c.fillStyle = '#ff8a3a'; c.fillRect(X - 1, Y - 30, 2, 2); }
    hisEtiqueta(c, s, teD().fin.radio ? 'Búnker (silencio)' : R.n >= 3 ? 'F: bajar al búnker más profundo' : R.radio ? 'Búnker' : 'F: entrar en el búnker'); },
  f(s) { const D = teD(), R = D.radio; if (D.fin.radio) { toast('Silencio. Solo estática, muy bajita.'); return; }
    if (!R.radio) { R.radio = 1; R.bunker = { x: s.x, y: s.y }; hisDar('radioVieja', 1); hisCuento('📻 El búnker', 'Hormigón, literas y una radio vieja que aún funciona. Solo capta una emisora: estática… y de vez en cuando, una voz que da coordenadas. Llévala encima de noche.', '#c8c8a0', 9); return; }
    if (R.n < 3) { toast('La radio solo habla de noche. Sigue sus coordenadas.'); return; }
    hisCuento('📻 El búnker más profundo', 'Bajas escaleras y más escaleras. Al fondo, una máquina enorme llena de válvulas brilla cada vez que la voz habla. «Te estaba esperando», dice. Con tu voz.', '#ff8a3a', 8); teJefe('hMaquina', s.cx, s.cy + 3 * T, 'radio'); } });
function teRadioTick(dt) { const D = teD(), R = D.radio; if (!R.radio || D.fin.radio || R.n >= 3 || !teTiene('radioVieja') || !hisNoche() || R.dest || R.dia === hisDia()) return; if ((TRR.radT -= dt) > 0) return; TRR.radT = 20;
  R.dia = hisDia(); R.dest = teLejos(30, 55); hisMarca(R.dest.x, R.dest.y, '📻 Coordenadas'); teSusurro(0.03);
  const V = ['«…cuarenta y dos… norte… ven… ven…»', '«…sé que me oyes. Te veo encender el fuego. Ven…»', '«…llevas la radio en la mochila izquierda. Acabas de pararte a escuchar. Ven…»']; hisCuento('📻 La radio se enciende sola', V[R.n] + '\nApuntas las coordenadas en el mapa.', '#c8c8a0', 8); }
function teRadioObj() { const R = teD().radio; if (!R.dest) return null; const X = R.dest.x * T + 16, Y = R.dest.y * T + 20; return { x: X, y: Y, r: 1.8 * T, et: 'F: registrar',
  draw(c) { c.fillStyle = '#4a4a50'; c.fillRect(X - 12, Y - 4, 22, 5); c.fillStyle = '#c8b8a8'; c.fillRect(X + 8, Y - 5, 5, 5); c.fillStyle = '#6a6a5a'; c.fillRect(X - 16, Y - 6, 6, 5); c.fillStyle = '#ff3a2a'; if (Math.sin(performance.now() / 300) > 0) c.fillRect(X - 14, Y - 6, 1, 1); },
  f() { R.dest = null; R.n++; hisSuelta([['coin', 30, 60], ['ironNugget', 2, 4]], X, Y); if (R.n === 2) hisDar('cintaGrabada', 1); if (S.marks) S.marks = S.marks.filter(m => m.n !== '📻 Coordenadas'); teSusurro(0.05);
    hisCuento('📻 Otro como tú', R.n >= 3 ? 'Otro cuerpo con otra radio igual. La voz dice: «La última coordenada es tu casa. Pero yo estoy abajo. En el búnker. Ven».' : 'Un viajero muerto, abrazado a una radio igual que la tuya. Sigue encendida. Por ella, la voz se ríe.', '#c8c8a0', 9); if (R.n >= 3 && R.bunker) hisMarca(R.bunker.x, R.bunker.y, '📻 El búnker'); } }; }

// ======================= 4b. La tumba abierta =======================
function teTumbaObj() { const H = teD().huellas; if (!H.tumba || H.fin) return null; const X = H.tumba.x * T + 16, Y = H.tumba.y * T + 24; return { x: X, y: Y, r: 2 * T, et: teTiene('rosarioHueso') ? (hisNoche() ? 'F: enterrar al Caminante' : 'Tumba (de noche)') : 'F: mirar la tumba (6 huesos)',
  draw(c) { c.fillStyle = '#2a1e14'; c.fillRect(X - 10, Y - 4, 20, 10); c.fillStyle = '#5a4a3a'; c.fillRect(X - 13, Y - 6, 4, 4); c.fillRect(X + 9, Y + 2, 5, 4); c.fillStyle = '#8a8a90'; c.fillRect(X - 6, Y - 22, 12, 16); c.fillStyle = '#5a5a60'; c.fillRect(X - 6, Y - 22, 12, 2); },
  f() { if (!teTiene('rosarioHueso')) { if (invCount('bone') >= 6) { invTake('bone', 6); invVersion++; hisDar('rosarioHueso', 1); toast('📿 Ensartas los huesos en un rosario', true); return; }
      hisCuento('⚰ La tumba sin nombre', 'Está abierta… desde dentro. La tierra está arañada hacia fuera. Para volver a enterrar a lo que salió necesitas un rosario de hueso (6 huesos).', '#c0b0a0', 8); hisDar('tierraTumba', 1); return; }
    if (!hisNoche()) { toast('Lo que te sigue solo camina de noche. Vuelve entonces.'); return; } hisCuento('⚰ El Caminante', 'Levantas el rosario. Las huellas que te seguían toman forma: una figura flaca y descalza que lleva días caminando detrás de ti.', '#c0b0a0', 6); teJefe('hCaminante', X, Y + 2 * T, 'huellas'); } }; }

// ======================= 20. La última noche =======================
function teUltimaTick(dt) { const D = teD(), U = TRR.ultima;
  if (!U) { if (D.ultima || teFinN() < 6 || hisDia() < 8 || !hisNoche() || hisHora() < 20.5 || hisHora() > 21.5) return; TRR.ultima = { t: 0, sp: 3 }; D.ultima = 1;
    hisCuento('🌑 La última noche', 'No hay luna. Los aldeanos se encierran. Todo lo que no resolviste en estas tierras viene a por ti a la vez. Esta noche durará el triple. Aguanta hasta el amanecer.', '#ff5a4a', 10); if (typeof tone === 'function') { tone(60, 4, 'sawtooth', 0.05, 0.5); tone(45, 5, 'sine', 0.06, 0.6, 0.3); } return; }
  U.t += dt; if (hisNoche()) S.time -= dt * 0.66; if ((U.sp -= dt) <= 0) { U.sp = 22; const L = ['zombie', 'skeletonShadow', 'ghost', 'wraith', 'shade', 'ghoul', 'ghostShadow', 'werewolf'], p = S.player, n = 3 + Math.min(4, Math.floor(U.t / 120));
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, k = L[(Math.random() * L.length) | 0]; if (ENEMIES[k]) spawnFoe(k, p.x + Math.cos(a) * 11 * T, p.y + Math.sin(a) * 11 * T); } }
  if (daylight() > 0.5) { TRR.ultima = null; D.ultima = 2; hisDar('lamparaAmanecer', 1); hisDar('cenizaNoche', 5); hisSuelta([['starShard', 2, 3], ['goldIngot', 3, 5], ['coin', 200, 300]], S.player.x, S.player.y);
    hisCuento('🌅 El sol sale rojo', 'Lo has conseguido. Las criaturas se deshacen en ceniza con la primera luz. En tus manos aparece una lámpara que arde sola: la Lámpara del Amanecer. El terror ya no se acercará a ti.', '#ffb070', 12); teFin('ultima', 'Sobreviví a la última noche. El sol salió rojo.', 1); } }

// ---------- Objetos de los eventos (se dibujan y se usan con F) ----------
function teObjs() { const L = teVelasObjs(); for (const o of [teMunecoCasa(), teMonjeObj(), teVecinoObj(), teRadioObj(), teTumbaObj()]) if (o) L.push(o);
  if (TRR.niebla) TRR.niebla.pts.forEach(q => L.push({ x: q.x * T + 16, y: q.y * T + 22, r: 1.6 * T, et: q.lit ? '' : 'F: encender el farolillo', draw(c, t) { const X = q.x * T + 16, Y = q.y * T + 22; c.fillStyle = '#5a5a60'; c.fillRect(X - 1, Y - 18, 2, 18); c.fillStyle = q.lit ? '#ffffff' : '#7a7a80'; c.fillRect(X - 4, Y - 26, 8, 8); c.fillStyle = '#3a3a40'; c.fillRect(X - 5, Y - 27, 10, 2); },
    f() { if (q.lit) return; q.lit = 1; if (typeof tone === 'function') tone(880, 0.6, 'sine', 0.04, 1); toast(`🏮 Farolillo encendido (${TRR.niebla.pts.filter(z => z.lit).length}/3)`); } }));
  return L; }
function teObjCerca() { const p = S.player; let best = null, bd = 1e9; for (const o of teObjs()) { if (!o.et && !(o.vela && TRR.velas && TRR.velas.fase === 1)) continue; const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < o.r && d < bd) { bd = d; best = o; } } return best; }
function teCerca() { const p = S.player; if (teObjCerca()) return true; return hisTodosCerca(p.x, p.y, 6).some(s => Math.hypot(s.cx - p.x, s.cy - p.y) < s.def.r * T); }

// ---------- Cuando cae un jefe de terror ----------
const TE_FIN = {
  hAcumuladora: k => { teD().pozo[k] && (teD().pozo[k].fin = 1); hisCuento('🕳 La Acumuladora cae', 'Se deshace en mil objetos perdidos: llaves, juguetes, cartas. Entre ellos, algo que perdiste tú de niño.', '#b8a0d0', 8); teFin('pozo', 'Vencí a la Acumuladora en el fondo del pozo que susurra.', 1); },
  hEspantapajaros: k => { teD().granja[k] && (teD().granja[k].fin = 1); hisCuento('🌾 Ceniza y paja', 'Del espantapájaros solo queda ceniza… y dentro, la ropa del granjero que desapareció hace años.', '#d8c070', 8); teFin('granja', 'Quemé al espantapájaros que se movía.', 1); },
  hCaminante: () => { teD().huellas.fin = 1; TRR.eco = []; hisCuento('👣 Silencio', 'Entierras al Caminante con el rosario. Esta noche, por primera vez, solo hay un par de huellas en el barro: las tuyas.', '#c0b0a0', 8); teFin('huellas', 'Volví a enterrar al Caminante. Ya no me siguen huellas.', 1); },
  hFarero: k => { const F = teD().faro[k]; if (F) F.fin = 1; if (invCount('lenteClara')) { invTake('lenteClara', 1); invVersion++; } hisDar('lenteMaldita', 1); hisCuento('🗼 Luz clara', 'Cambias la lente. La luz verde se vuelve blanca y cálida. En la orilla, los marineros ahogados se giran hacia el mar y se adentran en él, en paz.', '#a0e0c8', 9); teFin('faro', 'Cambié la lente del faro de los ahogados. Los marineros descansan.', 1); },
  hOjoBosque: k => { teD().fin['ojo:' + k] = 1; hisCuento('👁 El bosque duerme', 'El gran ojo se cierra para siempre. Los demás ojos se convierten en simples nudos de la madera. Te llevas madera vigilante.', '#e0d080', 8); teFin('ojos', 'Cerré el gran ojo del bosque.', 1); },
  hReflejo: k => { const Lg = teD().lago[k]; if (Lg) Lg.fin = 1; hisCuento('🪞 El espejo negro', 'Tu reflejo se rompe como un cristal. Queda un espejo negro en la orilla. Cuando lo miras, ves dónde se esconden las criaturas.', '#a0b8d8', 8); teFin('lago', 'Vencí a mi reflejo del lago quieto.', 1); },
  hMonje: () => { hisCuento('🔔 Siete campanas', 'El séptimo monje vuelve a su ataúd. Las campanas de la capilla suenan todas a la vez, por primera vez en siglos.', '#d8c090', 8); teFin('monje', 'Devolví al séptimo monje a su cripta.', 1); },
  hVecino: () => { teD().vecino.fin = 1; hisCuento('🏠 La casa vacía', 'El vecino se deshace en sombras. Su casa se queda vacía y en ruinas, como si llevara cien años así. El túnel bajo tu cama ya no existe.', '#d8c0c8', 8); teFin('vecino', 'Me libré del vecino nuevo.', 1); },
  hDuenoFeria: () => { const F = teD().feria; if (!S.marks) S.marks = []; for (const m of F.rob) S.marks.push(m); F.rob = []; hisCuento('🎪 La feria arde', 'Rompes los frascos y tus recuerdos vuelven a ti. La feria arde sin calor y desaparece. Solo queda un sombrero de copa en la hierba.', '#ffd040', 9); teFin('feria', 'Recuperé mis recuerdos del carnaval de medianoche.', 1); },
  hMaquina: () => { hisCuento('📻 Estática', 'La máquina se apaga. Antes de morir, la voz dice tu nombre. Luego solo queda estática… muy bajita.', '#ff8a3a', 8); teFin('radio', 'Apagué la máquina de la radio del búnker.', 1); },
};
{ const b0 = bossDefeated; bossDefeated = (f, ...a) => { const r = b0(f, ...a); try { const D = teD(); if (TE_FIN[f.k] && D.pend[f.k] != null) { const k = D.pend[f.k]; delete D.pend[f.k]; setTimeout(() => { if (S) TE_FIN[f.k](k); }, 1500); } } catch (e) { console.warn('terror jefe', e); } return r; }; }
// Talar en el bosque de los ojos: sangra
{ const s0 = setGround; setGround = (x, y, tt, ...a) => { let antes = null; try { antes = GI[gnd(x, y)]; } catch (e) { } const r = s0(x, y, tt, ...a);
  try { if (S && S.player && antes && antes.tree && !(GI[tt] && GI[tt].tree) && hisNoche() && Math.hypot(x * T - S.player.x, y * T - S.player.y) < 6 * T) { const d = teSitios('tArbolOjo'); if (hisCerca(d, x * T, y * T, 18).some(s => !teD().fin['ojo:' + s.k])) { giSpawn('saviaRoja', 1, x * T + 16, y * T + 16, 0, 0, false); if ((TRR.ojosT || 0) < performance.now()) { TRR.ojosT = performance.now() + 20000; spawnFoe('treant', x * T + 16 + 5 * T, y * T + 16); toast('👁 El árbol sangra. Todos los ojos se cierran a la vez… y algo grande se mueve entre los troncos.'); } } } } catch (e) { } return r; }; }

// ---------- Enganches de dibujo y tiempo ----------
if (typeof treeExtras === 'function') { const t0 = treeExtras; treeExtras = (items, dc, x0, y0, x1, y1, front, pty) => { t0(items, dc, x0, y0, x1, y1, front, pty); if (!front || !S || !S.player) return; const t = performance.now() / 1000;
  try { for (const o of teObjs()) { if (o.x < x0 * T - 96 || o.x > x1 * T + 96 || o.y < y0 * T - 96 || o.y > y1 * T + 128) continue; items.push([o.y, () => { o.draw(dc, t); if (o.et && Math.hypot(S.player.x - o.x, S.player.y - o.y) < o.r) { dc.font = '6px monospace'; dc.textAlign = 'center'; const w = dc.measureText(o.et).width + 6, X = Math.round(o.x), Y = Math.round(o.y - 40); dc.fillStyle = 'rgba(16,12,8,.75)'; dc.fillRect(X - w / 2, Y - 6, w, 9); dc.fillStyle = '#ffe9a8'; dc.fillText(o.et, X, Y + 1); } }]); }
    items.push([-1e9, () => teHuellasDibuja(dc)]); items.push([9e8 + 5, () => teOjosArboles(dc, x0, y0, x1, y1, t)]); } catch (e) { if (!TRR.err) { TRR.err = e; console.warn('terror', e); } } }; }
if (typeof drawWeatherScreen === 'function') { const w0 = drawWeatherScreen; drawWeatherScreen = (c, dt) => {
  if (S && S.player && window._rcam) try { const { k, ox, oy } = window._rcam, t = performance.now() / 1000, p = S.player; c.setTransform(k, 0, 0, k, ox, oy); c.globalCompositeOperation = 'lighter';
    for (const o of teVelasObjs()) if (o.vela.on && !o.vela.apag) { c.fillStyle = `rgba(255,190,90,${0.18 + 0.05 * Math.sin(t * 9 + o.x)})`; c.fillRect(o.x - 10, o.y - 18, 20, 18); }
    if (invCount('lamparaAmanecer') && daylight() < 0.4) { const g = c.createRadialGradient(p.x, p.y - 10, 0, p.x, p.y - 10, 5 * T); g.addColorStop(0, 'rgba(255,220,150,.32)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(p.x - 5 * T, p.y - 5 * T - 10, 10 * T, 10 * T); for (const f of FOES) if (!f.boss && Math.hypot(f.x - p.x, f.y - p.y) < 3 * T) f.slow = Math.max(f.slow || 0, 0.5); }
    const sl = S.inv[S.sel]; if (sl && sl.id === 'espejoNegro') for (const f of FOES) { c.fillStyle = 'rgba(255,60,60,.4)'; c.fillRect(f.x - f.D.s / 2, f.y - f.D.s, f.D.s, f.D.s); }
    if (sl && sl.id === 'cascoFantasma' || invCount('cascoFantasma') && (WX.cave || 0) > 0.5) { const g = c.createRadialGradient(p.x, p.y - 10, 0, p.x, p.y - 10, 3 * T); g.addColorStop(0, 'rgba(255,230,160,.25)'); g.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = g; c.fillRect(p.x - 3 * T, p.y - 3 * T - 10, 6 * T, 6 * T); }
    c.globalCompositeOperation = 'source-over'; c.setTransform(1, 0, 0, 1, 0, 0); } catch (e) { if (!TRR.errG) { TRR.errG = e; console.warn('terror glow', e); } }
  const r = w0(c, dt);
  if (S && S.player) try { const W = c.canvas.width, H = c.canvas.height; c.setTransform(1, 0, 0, 1, 0, 0); teNieblaPantalla(c, W, H);
    if (TRR.ultima) { c.fillStyle = `rgba(20,0,0,${0.22 + 0.05 * Math.sin(performance.now() / 700)})`; c.fillRect(0, 0, W, H); } } catch (e) { if (!TRR.errS) { TRR.errS = e; console.warn('terror pantalla', e); } }
  return r; }; }
{ const w0 = weatherTick; weatherTick = (dt, ...a) => { const r = w0(dt, ...a); try { if (S && S.player && S.gen) { const d = Math.min(0.25, dt || 0); teEspTick(d); teHuellasTick(d); teNieblaTick(d); teMunecoTick(d); teMonjeTick(d); teVelasTick(d); teVecinoTick(); teRadioTick(d); teUltimaTick(d);
  const p = S.player; if ((TRR.lagoT = (TRR.lagoT || 0) - d) <= 0) { TRR.lagoT = 1; TRR.lagoEco = TRR.lagoNext || [p.x, p.y]; TRR.lagoNext = [p.x, p.y]; } } } catch (e) { if (!TRR.errT) { TRR.errT = e; console.warn('terror tick', e); } } return r; }; }
window.teProbar = { niebla: () => { teD().nieblaDia = -1; TRR.niebla = { pts: [0, 1, 2].map(() => ({ ...teLejos(4, 8), lit: 0 })), t: 0 }; }, velas: () => { teD().velasDia = -1; TRR.velas = null; const h = hash2; window.hash2 = () => 0; try { teVelasTick(0.1); } finally { window.hash2 = h; } },
  ultima: () => { teD().ultima = 0; TRR.ultima = { t: 0, sp: 0.1 }; }, monje: () => { TRR.monje = { x: S.player.x + 3 * T, y: S.player.y, t: 0 }; }, huellas: () => { teD().huellas.on = 1; teD().huellas.t = 99; }, cerca: (R = 200) => hisTodosCerca(S.player.x, S.player.y, R).filter(s => s.def.id[0] === 't' && s.def.id[1] === s.def.id[1].toUpperCase()).map(s => s.def.id + ' ' + s.x + ',' + s.y) };
