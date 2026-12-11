'use strict';
// =====================================================================================
//  Maravillas: 20 pequeños momentos mágicos (todo en píxeles; se guarda lo necesario en S.marav).
//   1 Ecos de tu pasado (fantasmas donde caíste)   2 El bosque te recuerda (talar / replantar)
//   3 Huellas que llevan a un tesoro               4 Tu sombra hace un gesto que tú no hiciste
//   5 Lluvia de colores                            6 Flores que cantan
//   7 Estrellas fugaces con deseo                  8 Linternas flotantes
//   9 El viajero misterioso                       10 Zorros y cuervos ladrones
//  11 Peces que saltan a tu barca al atardecer    12 Luciérnagas que forman figuras
//  13 Luna llena gigante                          14 Tormenta de hojas en otoño
//  15 La nieve derretida guarda secretos          16 Granizo
//  17 Mensajes en botellas                        18 Cuevas que respiran
//  19 Puertas de piedra que se abren con el sol   20 Constelaciones que señalan tesoros
// =====================================================================================
const MAR = { last: 0, ruta: [], rT: 0, sombra: null, sT: 300, colores: [], estrella: null, eT: 120, linternas: [], viajero: null, vT: 400, robT: 2, pezT: 30, lucis: [], quieto: 0, hojas: [], hT: 90, nieveN: 0, granizo: null, gr: [], botella: null, bT: 240, florT: new Map(), notaI: 0, notaT: 0, cueT: 0 };
const marD = () => S.marav || (S.marav = { ecos: [], tala: {}, huellas: null, tesoros: [], deseo: 0, constel: {}, nieveDia: -1, nieveN: 0, colorDia: -1 });
const marOn = () => typeof OPT === 'undefined' || !OPT.reduceMotion;
const marFuera = () => !((WX.cave || 0) > 0.5) && !(typeof muTecho === 'function' && muTecho()) && !(typeof layerHere === 'function' && layerHere());
const marReg = (x, y) => Math.floor(x / T / 24) + ',' + Math.floor(y / T / 24);
function marDt() { const now = performance.now() / 1000, dt = Math.min(0.05, MAR.last ? now - MAR.last : 0.016); MAR.last = now; return dt; }
const MAR_CURIO = ['frascoNiebla', 'relojArena', 'plumaLuna', 'llaveSinPuerta', 'semillaEstrella', 'caracolaEco'];

// ---------- Tesoros enterrados (huellas, botellas, constelaciones) ----------
function marTesoro(x, y, n) { marD().tesoros.push({ x, y, n }); }
function marTesoroAbrir() { const M = marD(), p = S.player; const i = M.tesoros.findIndex(q => Math.hypot(q.x * T + 16 - p.x, q.y * T + 20 - p.y) < 1.7 * T); if (i < 0) return false; const q = M.tesoros.splice(i, 1)[0];
  hisSuelta([['coin', 30, 90], ['goldIngot', 0, 2], ['starShard', 0, 1], [MAR_CURIO[(Math.random() * 6) | 0], 0, 1]], q.x * T + 16, q.y * T + 20); if (typeof fxBurst === 'function') fxBurst(q.x * T + 16, q.y * T + 16, 30, { col: '#ffe060', sp: 80, life: 1, size: 2, up: 20 });
  hisSon([[523, 0.2, 'triangle'], [784, 0.4, 'triangle', 0.04, 0, 0.12]]); toast(`💰 Desentierras un tesoro${q.n ? ' (' + q.n + ')' : ''}`, true); hisDiario(`Desenterré un tesoro${q.n ? ': ' + q.n : ''}.`);
  if (S.marks) S.marks = S.marks.filter(m => !(m.x === q.x && m.y === q.y)); if (typeof hisRival === 'function') hisRival(q.x * T, q.y * T); return true; }
function marTesorosDibuja(c, t) { const p = S.player; for (const q of marD().tesoros) { const X = q.x * T + 16, Y = q.y * T + 20, d = Math.hypot(X - p.x, Y - p.y); if (d > 10 * T) continue;
  c.fillStyle = 'rgba(80,55,30,.55)'; c.fillRect(X - 7, Y - 2, 14, 4); c.fillStyle = 'rgba(60,40,20,.6)'; for (let i = -4; i <= 4; i++) { c.fillRect(X + i - 1, Y + i * 0.5 - 1, 2, 1); c.fillRect(X + i - 1, Y - i * 0.5 - 1, 2, 1); }
  if (Math.sin(t * 3 + q.x) > 0.8) { c.fillStyle = '#fff4b0'; c.fillRect(X + 3, Y - 4, 1, 1); } if (d < 1.7 * T) { c.font = '6px monospace'; c.textAlign = 'center'; c.fillStyle = '#ffe9a8'; c.fillText('F: cavar', X, Y - 10); } } }

// ---------- 1. Ecos de tu pasado ----------
function marRutaTick(dt) { if ((MAR.rT -= dt) > 0) return; MAR.rT = 0.25; const p = S.player; MAR.ruta.push([Math.round(p.x), Math.round(p.y)]); if (MAR.ruta.length > 60) MAR.ruta.shift(); }
{ const d0 = die; die = (...a) => { try { const M = marD(); if (MAR.ruta.length > 8) { M.ecos.push({ r: MAR.ruta.slice(), d: hisDia() }); if (M.ecos.length > 8) M.ecos.shift(); } } catch (e) { } return d0(...a); }; }
function marEcos(items, c, t) { if (daylight() > 0.3) return; const p = S.player;
  for (const e of marD().ecos) { const r = e.r, a = r[r.length - 1]; if (Math.hypot(a[0] - p.x, a[1] - p.y) > 22 * T) continue; const i = Math.floor(t * 4) % (r.length + 8), q = r[Math.min(r.length - 1, i)], al = i >= r.length ? Math.max(0, 1 - (i - r.length) / 8) : Math.min(1, i / 4);
    items.push([q[1], () => { c.globalAlpha = 0.32 * al; hisPersona(c, q[0], q[1], { ropa: '#a8c8ff', pant: '#8aa8e0', piel: '#d8e8ff', pelo: '#c8d8ff' }, t); c.globalAlpha = 1; }]); } }

// ---------- 2. El bosque te recuerda ----------
{ const s0 = setGround; setGround = (x, y, tt, ...a) => { let antes = null; try { antes = GI[gnd(x, y)]; } catch (e) { } const r = s0(x, y, tt, ...a);
  try { if (S && S.player && antes && Math.hypot(x * T - S.player.x, y * T - S.player.y) < 7 * T) { const g = GI[tt], M = marD(), k = marReg(x * T, y * T);
    if (antes.tree && !(g && g.tree) && !(typeof EV !== 'undefined' && EV.fuegos && EV.fuegos.has(x + ',' + y))) { M.tala[k] = (M.tala[k] || 0) + 1; if (M.tala[k] === 14) toast('🌲 El bosque está más oscuro. Los animales te miran con desconfianza.'); }
    else if (g && g.tree && !antes.tree) { M.tala[k] = (M.tala[k] || 0) - 2; if (typeof fxBurst === 'function') fxBurst(x * T + 16, y * T + 20, 12, { col: '#ffb0d8', sp: 40, life: 1, size: 1.6, up: 20 }); if (M.tala[k] === -4) toast('🌸 El bosque florece donde replantaste.'); } } } catch (e) { } return r; }; }
function marBosqueTick() { const M = marD(), p = S.player, v = M.tala[marReg(p.x, p.y)] || 0; if (v < 14) return;
  for (const a of ANIMALS) { if (HOSTILE[a.sp]) continue; const dx = a.x - p.x, dy = a.y - p.y, d = Math.hypot(dx, dy); if (d < 9 * T && d > 1) { a.tx = a.x + dx / d * 6 * T; a.ty = a.y + dy / d * 6 * T; a.t = 1; a.rest = false; } } }
function marBosqueDibuja(c, x0, y0, x1, y1, t) { const M = marD(); if (typeof cieArboles !== 'function') return;
  cieArboles(x0, y0, x1, y1, (tx, ty) => { const v = M.tala[marReg(tx * T, ty * T)] || 0; if (v >= 14) { c.fillStyle = 'rgba(30,10,40,.22)'; c.beginPath(); c.ellipse(tx * T + 16, ty * T + 4, 22, 26, 0, 0, 7); c.fill(); }
    else if (v <= -4) { for (let i = 0; i < 3; i++) { const h = hash2(tx + i, ty, 66); c.fillStyle = ['#ffb0d8', '#fff0a0', '#ffffff'][i]; c.fillRect(Math.round(tx * T + 4 + h * 24), Math.round(ty * T + 22 + hash2(tx, ty + i, 67) * 10), 2, 2); } } }); }

// ---------- 3. Huellas que llevan a un tesoro ----------
function marHuellasTick(dt) { const M = marD(), p = S.player; if (M.huellas) { const f = M.huellas.fin; if (Math.hypot(f[0] * T - p.x, f[1] * T - p.y) < 1.5 * T) { marTesoro(f[0], f[1], 'al final de las huellas'); M.huellas = null; toast('🐾 Las huellas terminan en un montículo de tierra removida…'); } return; }
  if ((MAR.hT2 = (MAR.hT2 ?? 400) - dt) > 0 || daylight() < 0.35 || !marFuera()) return; MAR.hT2 = 600 + Math.random() * 600; if (Math.random() > 0.4) return;
  let x = Math.floor(p.x / T) + 4, y = Math.floor(p.y / T), a = Math.random() * 6.28; const pts = [];
  for (let i = 0; i < 40; i++) { a += (Math.random() - 0.5) * 0.7; const nx = x + Math.round(Math.cos(a)), ny = y + Math.round(Math.sin(a)), g = GI[gnd(nx, ny)]; if (!g || g.solid || g.liquid) { a += 1.5; continue; } x = nx; y = ny; pts.push([x, y]); }
  if (pts.length < 20) return; M.huellas = { pts, fin: pts[pts.length - 1] }; toast('🐾 Ves unas huellas extrañas en el suelo. Alguien pasó por aquí cargando algo pesado…'); }
function marHuellasDibuja(c) { const M = marD(); if (!M.huellas) return; c.fillStyle = 'rgba(40,28,16,.5)';
  M.huellas.pts.forEach(([x, y], i) => { const X = x * T + 16 + (i % 2 ? 4 : -4), Y = y * T + 20; c.fillRect(X - 1, Y - 2, 3, 4); c.fillRect(X - 1, Y - 4, 3, 1); }); }

// ---------- 4. Tu sombra tiene vida propia ----------
function marSombraTick(dt) { if (MAR.sombra) { MAR.sombra.t += dt; if (MAR.sombra.t > 2.6) MAR.sombra = null; return; } if ((MAR.sT -= dt) > 0) return; MAR.sT = 420 + Math.random() * 600;
  if (daylight() < 0.3 && marFuera() && Math.random() < 0.35) { MAR.sombra = { t: 0, g: (Math.random() * 3) | 0 }; if (typeof tone === 'function') tone(90, 1.5, 'sine', 0.02, 0.8); } }
function marSombraDibuja(c) { const s = MAR.sombra; if (!s) return; const p = S.player, X = Math.round(p.x), Y = Math.round(p.y + 12), a = Math.sin(Math.min(1, s.t / 0.4) * Math.PI / 2) * Math.min(1, (2.6 - s.t) / 0.4);
  c.globalAlpha = 0.45 * a; c.fillStyle = '#05050c'; c.fillRect(X - 3, Y, 6, 22); c.fillRect(X - 4, Y + 18, 8, 7); // cuerpo tumbado hacia abajo
  if (s.g === 0) { const w = Math.sin(s.t * 10) * 3; c.fillRect(X + 3, Y + 4, 8, 2); c.fillRect(X + 10, Y + 1 + w, 2, 5); } else if (s.g === 1) { c.fillRect(X - 10, Y + 6, 7, 2); c.fillRect(X + 3, Y + 6, 7, 2); } else { c.fillRect(X - 6 + Math.sin(s.t * 3) * 4, Y + 24, 3, 3); }
  c.globalAlpha = 1; }

// ---------- 5. Lluvia de colores ----------
const marColorHoy = () => (WX.type === 'rain' || WX.type === 'storm') && hash2(hisDia(), 1, 5150) < 0.1;
function marColoresTick(dt) { const M = marD(); for (let i = MAR.colores.length - 1; i >= 0; i--) if ((MAR.colores[i].t += dt) > 70) MAR.colores.splice(i, 1);
  if (!marColorHoy() || !marFuera()) return; if (M.colorDia !== hisDia()) { M.colorDia = hisDia(); toast('🌈 ¡Llueven gotas de colores!', true); hisDiario('Hoy llovieron gotas de colores.'); }
  const p = S.player; for (let i = 0; i < 3; i++) MAR.colores.push({ x: p.x + (Math.random() - 0.5) * 30 * T, y: p.y + (Math.random() - 0.5) * 20 * T, c: ['#ff6a8a', '#ffd060', '#6ad0ff', '#a0ff8a', '#c88aff'][(Math.random() * 5) | 0], t: 0 });
  if (MAR.colores.length > 600) MAR.colores.splice(0, 50); }
function marColoresDibuja(c) { for (const q of MAR.colores) { c.globalAlpha = 0.55 * Math.min(1, (70 - q.t) / 10); c.fillStyle = q.c; c.fillRect(Math.round(q.x), Math.round(q.y), 3, 2); } c.globalAlpha = 1; }
function marColoresPantalla(c, W, H) { if (!marColorHoy() || !marFuera()) return; const t = performance.now() / 1000, cols = ['#ff6a8a', '#ffd060', '#6ad0ff', '#a0ff8a', '#c88aff'];
  for (let i = 0; i < 90; i++) { const x = (hash2(i, 1, 51) * W + t * 60) % W, y = ((hash2(i, 2, 52) * H + t * 700) % (H + 30)) - 15; c.globalAlpha = 0.6; c.fillStyle = cols[i % 5]; c.fillRect(Math.round(x), Math.round(y), 2 * dpr, 10 * dpr); } c.globalAlpha = 1; }

// ---------- 6. Flores que cantan ----------
const MAR_PENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319];
function marFloresTick(dt, x0, y0, x1, y1) { if (typeof gdVisibles !== 'function') return; MAR.notaT -= dt; if (MAR.notaT < -1.5) MAR.notaI = 0; const p = S.player, V = gdVisibles(x0, y0, x1, y1), now = performance.now();
  for (const o of V.bajo.concat(V.alto || [])) { const ob = Array.isArray(o) ? o[1] : o; if (!ob || !/^flor/.test(ob.cat || '') || hash2(Math.round(ob.px), Math.round(ob.py), 4747) > 0.08) continue;
    const cx = ob.px + ob.w / 2, cy = ob.py; if (Math.hypot(cx - p.x, cy - p.y - 10) > 14) continue; const k = Math.round(ob.px) + ',' + Math.round(ob.py); if (now - (MAR.florT.get(k) || 0) < 2500) continue; MAR.florT.set(k, now);
    const f = MAR_PENTA[MAR.notaI % MAR_PENTA.length]; MAR.notaI++; MAR.notaT = 0; if (typeof tone === 'function') { tone(f, 0.5, 'sine', 0.035, 1); tone(f * 2, 0.3, 'sine', 0.01, 1, 0.02); }
    if (typeof fxText === 'function') fxText(cx, cy - ob.h - 4, '♪', '#ffe0f0'); } }

// ---------- 7. Estrellas fugaces con deseo ----------
function marEstrellaTick(dt) { const M = marD(), p = S.player;
  if (M.deseo && hisDia() >= M.deseo && daylight() > 0.5) { M.deseo = 0; hisSuelta([['starShard', 1, 2], ['coin', 20, 50], ['semillaEstrella', 1, 1]], p.x, p.y); toast('✨ Tu deseo se ha cumplido: algo brillante ha aparecido a tus pies', true); hisDiario('Pedí un deseo a una estrella fugaz y se cumplió.'); }
  const e = MAR.estrella; if (e) { e.t += dt; if (pmove.moving) e.mov = 1; if (e.t > 3.2) { if (!e.mov && !M.deseo) { M.deseo = hisDia() + 1; toast('🌠 Cierras los ojos y pides un deseo…'); hisSon([[1319, 0.6, 'sine', 0.02], [1568, 0.8, 'sine', 0.015, 0, 0.2]]); } MAR.estrella = null; } return; }
  if ((MAR.eT -= dt) > 0) return; MAR.eT = 150 + Math.random() * 250; if (daylight() < 0.2 && marFuera()) MAR.estrella = { t: 0, x: 0.2 + Math.random() * 0.6, y: 0.05 + Math.random() * 0.2, mov: 0 }; }
function marEstrellaDibuja(c, W, H) { const e = MAR.estrella; if (!e || e.t > 1.2) return; const u = e.t / 1.2, x = (e.x + u * 0.25) * W, y = (e.y + u * 0.12) * H, px = Math.max(2, Math.round(W / 400));
  for (let i = 0; i < 18; i++) { c.globalAlpha = (1 - i / 18) * (1 - u * 0.6); c.fillStyle = i < 2 ? '#ffffff' : '#c8e0ff'; c.fillRect(Math.round(x - i * px * 2), Math.round(y - i * px), px, px); } c.globalAlpha = 1; }

// ---------- 8. Linternas flotantes ----------
const marNocheLinternas = () => hisDia() % 5 === 2 && hisHora() > 20 && hisHora() < 23.8;
function marLinternasTick(dt) { for (let i = MAR.linternas.length - 1; i >= 0; i--) { const l = MAR.linternas[i]; l.t += dt; l.y -= 9 * dt; l.x += (typeof WIND !== 'undefined' ? WIND.dir * (WIND.str || 0.3) * 6 : 2) * dt + Math.sin(l.t + l.ph) * 3 * dt; if (l.t > 60) MAR.linternas.splice(i, 1); }
  if (!marNocheLinternas() || !marFuera()) return; if (!MAR.linAviso) { MAR.linAviso = hisDia(); toast('🏮 Desde los pueblos suben farolillos al cielo'); } else if (MAR.linAviso !== hisDia()) MAR.linAviso = 0;
  if (MAR.linternas.length < 45 && Math.random() < dt * 1.5) { const p = S.player; let x = p.x + (Math.random() - 0.5) * 36 * T, y = p.y + (Math.random() * 10 + 4) * T;
    if (typeof roofHouses === 'function') { const H = roofHouses().filter(h => Math.abs(h.x0 * T - p.x) < 25 * T && Math.abs(h.y0 * T - p.y) < 18 * T); if (H.length && Math.random() < 0.7) { const h = H[(Math.random() * H.length) | 0]; x = (h.x0 + Math.random() * (h.x1 - h.x0 + 1)) * T; y = h.y0 * T; } }
    MAR.linternas.push({ x, y, t: 0, ph: Math.random() * 6 }); } }
function marLinternasDibuja(c, t) { for (const l of MAR.linternas) { const a = Math.min(1, l.t / 2, (60 - l.t) / 5), f = 0.8 + 0.2 * Math.sin(t * 7 + l.ph), X = Math.round(l.x), Y = Math.round(l.y);
  c.globalAlpha = 0.22 * a * f; c.fillStyle = '#ff9a40'; c.fillRect(X - 7, Y - 8, 14, 16); c.globalAlpha = 0.9 * a; c.fillStyle = '#ffb860'; c.fillRect(X - 3, Y - 4, 6, 7); c.fillStyle = '#fff0b0'; c.fillRect(X - 1, Y - 1, 2, 2); } c.globalAlpha = 1; }

// ---------- 9. El viajero misterioso ----------
function marViajeroTick(dt) { const v = MAR.viajero; if (v) { v.t += dt; if (v.t > 160) { if (typeof fxBurst === 'function') fxBurst(v.x, v.y - 12, 20, { col: '#b8a8d8', sp: 50, life: 0.8, size: 1.8 }); MAR.viajero = null; } return; }
  if ((MAR.vT -= dt) > 0) return; MAR.vT = 500 + Math.random() * 500; if (!marFuera() || daylight() < 0.3 || Math.random() > 0.45) return; const p = S.player, a = Math.random() * 6.28, x = p.x + Math.cos(a) * 6 * T, y = p.y + Math.sin(a) * 4 * T, g = GI[gnd(Math.floor(x / T), Math.floor(y / T))];
  if (!g || g.solid || g.liquid) return; MAR.viajero = { x, y, t: 0 }; toast('🧳 Un viajero encapuchado aparece en el camino. Dicen que cambia cosas raras…'); }
function marViajeroDibuja(items, c, t) { const v = MAR.viajero; if (!v) return; items.push([v.y, () => { const X = Math.round(v.x), Y = Math.round(v.y); c.fillStyle = '#6a4a2a'; c.fillRect(X - 10, Y - 24, 8, 14); c.fillStyle = '#8a6a3a'; c.fillRect(X - 9, Y - 27, 6, 4);
  hisPersona(c, X, Y, { ropa: '#4a3a6a', capucha: '#3a2a5a', piel: '#a89080', pelo: '#1a1a1a', baston: 1 }, t); if (Math.hypot(S.player.x - X, S.player.y - Y) < 2.2 * T) { c.font = '6px monospace'; c.textAlign = 'center'; c.fillStyle = '#ffe9a8'; c.fillText('F: cambiar lo que llevas en la mano', X, Y - 36); } }]); }
function marViajeroHablar() { const v = MAR.viajero, p = S.player; if (!v || Math.hypot(p.x - v.x, p.y - v.y) > 2.2 * T) return false; const s = S.inv[S.sel];
  if (!s || MAR_CURIO.includes(s.id)) { hisCuento('🧳 El viajero misterioso', '«Enséñame algo tuyo… lo que lleves en la mano. Te daré algo que no encontrarás en ningún otro sitio.»', '#b8a8d8', 6); return true; }
  const n0 = ITEMS[s.id] ? ITEMS[s.id].n : s.id; if (--s.n <= 0) S.inv[S.sel] = null; invVersion++; const id = MAR_CURIO[(Math.random() * MAR_CURIO.length) | 0]; hisDar(id, 1);
  hisCuento('🧳 Trato hecho', `«Un ${n0.toLowerCase()}… interesante.» A cambio te da: ${ITEMS[id].n}. Cuando levantas la vista, ya no está.`, '#b8a8d8', 7); if (typeof fxBurst === 'function') fxBurst(v.x, v.y - 12, 24, { col: '#b8a8d8', sp: 60, life: 0.8, size: 1.8 }); MAR.viajero = null; hisDiario('Hice un trato con un viajero misterioso.'); return true; }

// ---------- 10. Zorros y cuervos ladrones ----------
function marLadronesTick(dt) { if ((MAR.robT -= dt) > 0) return; MAR.robT = 1; if (!S.gitems || !S.gitems.length) return;
  for (const a of ANIMALS) { if (!/fox|zorro|crow|raven|magpie|cuervo|urraca/i.test(a.sp)) continue; if (a._robo) continue; let best = null, bd = 6 * T;
    for (const o of S.gitems) { const d = Math.hypot(o.x - a.x, o.y - a.y); if (d < bd) { bd = d; best = o; } } if (!best) continue;
    if (bd < 12) { S.gitems.splice(S.gitems.indexOf(best), 1); a._robo = { id: best.id, n: best.n }; const p = S.player, dx = a.x - p.x, dy = a.y - p.y, d = Math.hypot(dx, dy) || 1; a.tx = a.x + dx / d * 14 * T; a.ty = a.y + dy / d * 14 * T; a.t = 6; a.rest = false;
      if (Math.hypot(a.x - S.player.x, a.y - S.player.y) < 14 * T) toast(`🦊 ¡${(SPECIES[a.sp] && SPECIES[a.sp].n) || 'Un animal'} se lleva ${ITEMS[best.id] ? ITEMS[best.id].n : 'algo'}! Atrápalo.`); }
    else { a.tx = best.x; a.ty = best.y; a.t = 2; a.rest = false; } } }
{ const h0 = hitAnimal; hitAnimal = (an, ...a) => { try { if (an._robo) { giSpawn(an._robo.id, an._robo.n, an.x, an.y, 0, 0, false); an._robo = null; toast('Suelta lo que había robado'); } } catch (e) { } return h0(an, ...a); }; }

// ---------- 11. Peces que saltan a tu barca ----------
function marPecesTick(dt) { if (!S.boat || (MAR.pezT -= dt) > 0) return; MAR.pezT = 35 + Math.random() * 25; const h = hisHora(); if (h < 17.3 || h > 20 || Math.random() > 0.4 || !ITEMS.fish) return;
  const p = S.player, a = Math.random() * 6.28; MAR.pez = { x0: p.x + Math.cos(a) * 50, y0: p.y + Math.sin(a) * 30, t: 0 }; if (typeof splash === 'function') splash(MAR.pez.x0, MAR.pez.y0, 8); }
function marPezDibuja(c, dt) { const f = MAR.pez; if (!f) return; f.t += dt; const u = Math.min(1, f.t / 0.8), p = S.player, x = f.x0 + (p.x - f.x0) * u, y = f.y0 + (p.y - f.y0) * u - Math.sin(u * Math.PI) * 30;
  c.fillStyle = '#7ab0d0'; c.fillRect(Math.round(x) - 4, Math.round(y) - 2, 8, 4); c.fillStyle = '#4a80a0'; c.fillRect(Math.round(x) + 3, Math.round(y) - 3, 3, 6);
  if (u >= 1) { MAR.pez = null; hisDar('fish', 1); toast('🐟 ¡Un pez salta dentro de tu barca!'); if (typeof splash === 'function') splash(p.x, p.y, 4); } }

// ---------- 12. Luciérnagas que forman figuras ----------
const MAR_FIG = [ // corazón, estrella, luna, flor
  i => { const a = i / 24 * 6.28; return [16 * Math.pow(Math.sin(a), 3), -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; },
  i => { const a = i / 24 * 6.28, r = i % 2 ? 8 : 18; return [Math.cos(a) * r, Math.sin(a) * r]; },
  i => { const a = (i / 24) * 4.2 + 1, r = 16; return [Math.cos(a) * r - (i > 12 ? 4 : 0), Math.sin(a) * r]; },
  i => { const a = i / 24 * 6.28, r = 10 + 7 * Math.cos(a * 5); return [Math.cos(a) * r, Math.sin(a) * r]; }];
function marLucisTick(dt) { const p = S.player; MAR.quieto = pmove.moving ? 0 : MAR.quieto + dt;
  if (daylight() < 0.3 && marFuera() && MAR.quieto > 6 && !MAR.lucis.length) { for (let i = 0; i < 24; i++) MAR.lucis.push({ x: p.x + (Math.random() - 0.5) * 200, y: p.y + (Math.random() - 0.5) * 140, i, a: 0 }); MAR.fig = hisDia() % MAR_FIG.length; }
  const forma = MAR.quieto > 9; for (let k = MAR.lucis.length - 1; k >= 0; k--) { const l = MAR.lucis[k];
    if (pmove.moving || daylight() > 0.35) { l.a -= dt; l.x += (l.x - p.x) * dt * 0.8; l.y += (l.y - p.y) * dt * 0.8 - 10 * dt; if (l.a <= -1) MAR.lucis.splice(k, 1); continue; }
    l.a = Math.min(1, l.a + dt * 0.5); const [fx, fy] = forma ? MAR_FIG[MAR.fig](l.i) : [Math.cos(l.i + MAR.quieto) * 30, Math.sin(l.i * 1.7 + MAR.quieto) * 18]; const tx = p.x + fx * 1.6, ty = p.y - 46 + fy * 1.6;
    l.x += (tx - l.x) * dt * 1.5; l.y += (ty - l.y) * dt * 1.5; } }
function marLucisDibuja(c, t) { for (const l of MAR.lucis) { const a = Math.max(0, l.a) * (0.6 + 0.4 * Math.sin(t * 5 + l.i)); c.globalAlpha = 0.25 * a; c.fillStyle = '#d8ff7a'; c.fillRect(Math.round(l.x) - 2, Math.round(l.y) - 2, 5, 5); c.globalAlpha = a; c.fillStyle = '#f4ffb0'; c.fillRect(Math.round(l.x), Math.round(l.y), 1, 1); } c.globalAlpha = 1; }

// ---------- 13. Luna llena gigante ----------
const marLunaLlena = () => hisDia() % 8 === 4 && daylight() < 0.3;
function marLunaPantalla(c, W, H) { if (typeof AG !== 'undefined') AG.lunaK = marLunaLlena() ? 2.4 : 1; if (!marLunaLlena() || !marFuera()) return; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.05; c.fillStyle = '#b8c8ff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  if (!MAR.lunaAviso || MAR.lunaAviso !== hisDia()) { MAR.lunaAviso = hisDia(); toast('🌕 Esta noche hay luna llena. Todo brilla un poco plateado.'); } }

// ---------- 14. Tormenta de hojas en otoño ----------
function marHojasTick(dt) { for (let i = MAR.hojas.length - 1; i >= 0; i--) { const h = MAR.hojas[i]; h.t += dt; h.a += dt * h.w; if (h.t > h.d) MAR.hojas.splice(i, 1); }
  if ((MAR.hT -= dt) > 0) return; MAR.hT = 120 + Math.random() * 120; if (!(typeof seasonK === 'function' && seasonK() === 'autumn') || !marFuera() || daylight() < 0.3) return;
  const dir = typeof WIND !== 'undefined' && WIND.dir < 0 ? -1 : 1; for (let i = 0; i < 160; i++) MAR.hojas.push({ t: -Math.random() * 3, d: 6, y: Math.random(), a: Math.random() * 6, w: 2 + Math.random() * 4, r: 0.02 + Math.random() * 0.06, dir, c: ['#e08a3a', '#c8602a', '#f0b040', '#a04a2a'][(Math.random() * 4) | 0] });
  if (typeof noise === 'function') noise(3, 0.04, 400); }
function marHojasDibuja(c, W, H) { const px = Math.max(2, Math.round(W / 320)); for (const h of MAR.hojas) { if (h.t < 0) continue; const u = h.t / h.d, x = h.dir > 0 ? -40 + u * (W + 80) : W + 40 - u * (W + 80), y = h.y * H + Math.sin(h.a) * h.r * H + Math.sin(u * 6 + h.y * 9) * 30;
  c.fillStyle = h.c; c.fillRect(Math.round(x), Math.round(y), px * 2, px); if (Math.sin(h.a * 2) > 0) c.fillRect(Math.round(x) + px, Math.round(y) - px, px, px); } }

// ---------- 15. La nieve derretida guarda secretos ----------
function marNieveTick() { const M = marD(), p = S.player, g = GI[gnd(Math.floor(p.x / T), Math.floor((p.y + 10) / T))]; if (!g || g.key !== 'SNOW' || /snow|blizzard/.test(WX.type) || daylight() < 0.5) return;
  if (M.nieveDia !== hisDia()) { M.nieveDia = hisDia(); M.nieveN = 0; } if (M.nieveN >= 3 || Math.random() > 0.004) return; M.nieveN++;
  const L = [['coin', 5, 25], ['bone', 1, 2], ['ironNugget', 1, 3], ['starShard', 0, 1], ['campanita', 0, 1]]; hisSuelta([L[(Math.random() * L.length) | 0]], p.x + 14, p.y + 4); toast('❄ La nieve, al derretirse, deja ver algo enterrado'); }

// ---------- 16. Granizo ----------
function marGranizoTick(dt) { const g = MAR.granizo;
  if (!g) { if (WX.type === 'storm' && WX.int > 0.5 && hash2(hisDia(), 2, 717) < 0.4 && Math.random() < dt / 90) { MAR.granizo = { t: 0, d: 25 }; toast('🧊 ¡Granizo!'); } }
  else { g.t += dt; if (g.t > g.d || WX.type !== 'storm') MAR.granizo = null; else { const p = S.player, techo = typeof muTecho === 'function' && muTecho();
    if (!techo) for (let i = 0; i < 6; i++) MAR.gr.push({ x: p.x + (Math.random() - 0.5) * 30 * T, y: p.y + (Math.random() - 0.5) * 20 * T, z: 80 + Math.random() * 60, vz: -200, t: 0, b: 0 });
    if (Math.random() < dt * (techo ? 30 : 14) && typeof noise === 'function') noise(0.03, techo ? 0.03 : 0.015, 3000); } }
  for (let i = MAR.gr.length - 1; i >= 0; i--) { const q = MAR.gr[i]; q.t += dt; q.vz -= 420 * dt; q.z += q.vz * dt; if (q.z <= 0) { q.z = 0; if (q.b < 2 && q.vz < -40) { q.vz = -q.vz * 0.35; q.b++; } else q.vz = 0; } if (q.t > 4) MAR.gr.splice(i, 1); }
  if (MAR.gr.length > 500) MAR.gr.splice(0, 100); }
function marGranizoDibuja(c) { for (const q of MAR.gr) { c.globalAlpha = Math.min(1, (4 - q.t)); c.fillStyle = '#eef6ff'; c.fillRect(Math.round(q.x), Math.round(q.y - q.z), 2, 2); if (q.z > 0) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(Math.round(q.x), Math.round(q.y + 1), 2, 1); } } c.globalAlpha = 1; }

// ---------- 17. Mensajes en botellas ----------
const MAR_BOT = ['«Si alguien encuentra esto: no estoy perdido, estoy de vacaciones. Para siempre.»', '«Día 40 en la isla. He hecho amistad con un cangrejo. Se llama Don Pinzas.»', '«A quien lea esto: ella dijo que sí. ¡Ella dijo que sí!»', '«No confíes en el viajero encapuchado. O sí. Yo qué sé, me dio una pluma muy bonita.»', '«La ciudad bajo el lago sale cuando hace mucho calor. Pocos lo saben.»', '«Las campanas del valle suenan para quien sabe escuchar.»'];
function marBotellaTick(dt) { const b = MAR.botella; if (b) { b.t += dt; if (b.t < 6) { b.x += b.vx * dt; b.y += b.vy * dt; } if (b.t > 300) MAR.botella = null; return; }
  if ((MAR.bT -= dt) > 0) return; MAR.bT = 360 + Math.random() * 360; if (Math.random() > 0.45) return; const p = S.player, tx0 = Math.floor(p.x / T), ty0 = Math.floor(p.y / T);
  for (let i = 0; i < 60; i++) { const x = tx0 + ((Math.random() - 0.5) * 22 | 0), y = ty0 + ((Math.random() - 0.5) * 16 | 0), g = GI[gnd(x, y)]; if (!g || !/SAND|BEACH/.test(g.key || '')) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const w = GI[gnd(x + dx * 2, y + dy * 2)]; if (w && w.liquid === 'water') { MAR.botella = { x: (x + dx * 2) * T + 16, y: (y + dy * 2) * T + 16, vx: -dx * 2 * T / 6, vy: -dy * 2 * T / 6, t: 0 }; return; } } } }
function marBotellaDibuja(items, c, t) { const b = MAR.botella; if (!b) return; items.push([b.y, () => { const X = Math.round(b.x), Y = Math.round(b.y + (b.t < 6 ? Math.sin(t * 3) * 1.5 : 0)); c.fillStyle = 'rgba(160,220,210,.85)'; c.fillRect(X - 4, Y - 3, 8, 4); c.fillStyle = '#8a5a3a'; c.fillRect(X + 4, Y - 2, 2, 2); c.fillStyle = '#f0e8d0'; c.fillRect(X - 2, Y - 2, 4, 2);
  if (Math.sin(t * 4) > 0.85) { c.fillStyle = '#fff'; c.fillRect(X - 3, Y - 4, 1, 1); } if (Math.hypot(S.player.x - X, S.player.y - Y) < 1.8 * T) { c.font = '6px monospace'; c.textAlign = 'center'; c.fillStyle = '#ffe9a8'; c.fillText('F: coger la botella', X, Y - 10); } }]); }
function marBotellaCoger() { const b = MAR.botella, p = S.player; if (!b || Math.hypot(p.x - b.x, p.y - b.y) > 1.8 * T) return false; MAR.botella = null; hisDar('botellaMensaje', 1);
  if (Math.random() < 0.45) { const a = Math.random() * 6.28, d = 30 + Math.random() * 40, x = Math.floor(p.x / T + Math.cos(a) * d), y = Math.floor(p.y / T + Math.sin(a) * d); marTesoro(x, y, 'mapa de la botella'); hisMarca(x, y, '✖ Mapa de la botella');
    hisCuento('🍾 Mensaje en una botella', 'Dentro hay un mapa con una X y una frase: «Lo enterré donde nadie mira». La X ya está en tu mapa.', '#9ad0c8', 8); }
  else hisCuento('🍾 Mensaje en una botella', MAR_BOT[(Math.random() * MAR_BOT.length) | 0], '#9ad0c8', 8); hisSon([[700, 0.1, 'sine', 0.02]]); return true; }

// ---------- 18. Cuevas que respiran ----------
function marCuevasDibuja(c, x0, y0, x1, y1, t) { const p = S.player; let cerca = 99;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { if (hash2(tx, ty, 8181) > 0.006) continue; const g = GI[gnd(tx, ty)], b = GI[gnd(tx, ty + 1)]; if (!g || !g.solid || !b || b.solid || b.liquid) continue;
    const X = tx * T + 16, Y = (ty + 1) * T + 2, ciclo = (t + hash2(tx, ty, 8) * 6) % 6, sale = ciclo < 3; cerca = Math.min(cerca, Math.hypot(X - p.x, Y - p.y) / T);
    c.fillStyle = 'rgba(10,8,10,.55)'; c.fillRect(X - 8, Y - 8, 16, 8);
    for (let i = 0; i < 8; i++) { const u = sale ? (ciclo / 3 + i / 8) % 1 : 1 - ((ciclo - 3) / 3 + i / 8) % 1; c.fillStyle = `rgba(225,230,235,${0.32 * (1 - u)})`; c.fillRect(Math.round(X - 4 + Math.sin(i * 2.1) * 6 * u), Math.round(Y + u * 16), 4 + u * 6, 3 + u * 3); } }
  if (cerca < 7 && (MAR.cueT -= 1 / 60) <= 0 && typeof noise === 'function') { MAR.cueT = 3; noise(2.2, 0.03 * (1 - cerca / 7), 120); } }

// ---------- 19. Puertas de piedra que se abren con el sol ----------
hisTipo({ id: 'puertaSol', cell: 190, p: 0.45, w: 2, h: 1, r: 2.2, alto: 46, ok: (tx, ty) => { const g = GI[gnd(tx, ty - 1)], g2 = GI[gnd(tx + 1, ty - 1)]; return !!(g && g.solid && g2 && g2.solid); },
  draw(c, s, t) { const X = s.x * T + 32, Y = s.cy - 4, hora = 7 + (s.n % 9), ab = marD()[s.k], luz = !ab && Math.floor(hisHora()) === hora;
    c.fillStyle = '#5e5a54'; c.fillRect(X - 26, Y - 46, 52, 46); c.fillStyle = '#4a4640'; c.fillRect(X - 26, Y - 46, 52, 4); c.fillRect(X + 18, Y - 46, 8, 46);
    if (!ab) { c.fillStyle = '#7a766e'; c.fillRect(X - 16, Y - 38, 32, 38); c.fillStyle = '#5a564e'; c.fillRect(X - 1, Y - 38, 2, 38); c.fillStyle = luz ? '#ffe070' : '#3a3630'; c.fillRect(X - 5, Y - 32, 10, 10); c.fillRect(X - 8, Y - 28, 3, 2); c.fillRect(X + 5, Y - 28, 3, 2); c.fillRect(X - 1, Y - 36, 2, 3); c.fillRect(X - 1, Y - 21, 2, 3); }
    else { c.fillStyle = '#14100c'; c.fillRect(X - 16, Y - 38, 32, 38); }
    hisEtiqueta(c, s, ab ? 'Puerta abierta' : luz ? 'F: abrir (¡el sol toca el símbolo!)' : `Puerta sellada · un sol y el número ${hora}`); },
  glow(c, s, t) { const hora = 7 + (s.n % 9); if (marD()[s.k] || Math.floor(hisHora()) !== hora) return; const X = s.x * T + 32, Y = s.cy - 31; c.fillStyle = 'rgba(255,230,140,.18)'; c.beginPath(); c.moveTo(X - 3, Y); c.lineTo(X + 3, Y); c.lineTo(X + 60, Y - 140); c.lineTo(X + 40, Y - 140); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,230,140,.5)'; c.fillRect(X - 6, Y - 5, 12, 10); },
  f(s) { const M = marD(), hora = 7 + (s.n % 9); if (M[s.k]) { toast('La sala de dentro está vacía. Solo queda polvo dorado.'); return; }
    if (Math.floor(hisHora()) !== hora) { hisCuento('🚪 Puerta de piedra sellada', `No se mueve. En el dintel hay un sol grabado y el número ${hora}. Quizá a esa hora…`, '#c8b890', 6); return; }
    M[s.k] = 1; hisSuelta([['coin', 50, 110], ['goldIngot', 1, 3], ['starShard', 1, 1], [MAR_CURIO[s.n % 6], 1, 1]], s.cx, s.cy); if (typeof shake !== 'undefined') shake = Math.max(shake, 0.3);
    hisCuento('☀ La puerta del sol', 'El rayo de sol toca el símbolo y la piedra se abre con un rugido. Dentro, un pequeño tesoro y una inscripción: «La paciencia abre lo que la fuerza no puede».', '#ffe070', 9); hisDiario('Abrí una puerta de piedra a la hora exacta del sol.'); if (typeof hisRival === 'function') hisRival(s.cx, s.cy); } });

// ---------- 20. Constelaciones ----------
const MAR_CONST = [['El Ciervo', [[0, 0], [2, -1], [4, 0], [5, 2], [3, 3], [1, 3], [4, -3], [5, -4], [3, -4]]], ['La Llave', [[0, 0], [1, -1], [2, 0], [1, 1], [0, 0], [4, 0], [6, 0], [6, 1], [5, 0]]],
  ['El Barco', [[0, 2], [6, 2], [5, 3], [1, 3], [0, 2], [3, 2], [3, -2], [5, 1], [3, 1]]], ['La Corona', [[0, 0], [1, -2], [2, 0], [3, -3], [4, 0], [5, -2], [6, 0], [0, 0]]], ['El Ojo', [[0, 0], [2, -1], [4, -1], [6, 0], [4, 1], [2, 1], [0, 0], [3, 0]]]];
function marConstPantalla(c, W, H) { if (daylight() > 0.25 || !marFuera()) return; const alto = typeof EPI !== 'undefined' && EPI.mir; if (!alto) return; const i = hisDia() % MAR_CONST.length, [nom, pts] = MAR_CONST[i], M = marD(), t = performance.now() / 1000;
  const e = Math.min(1, EPI.mir.t / 2), sx = W * 0.35, sy = H * 0.14, k = Math.min(W, H) / 22; c.globalAlpha = 0.7 * e; c.strokeStyle = 'rgba(200,220,255,.5)'; c.lineWidth = Math.max(1, dpr); c.beginPath();
  pts.forEach(([x, y], j) => { const X = sx + x * k, Y = sy + y * k; if (j) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.stroke();
  for (const [x, y] of pts) { c.fillStyle = '#ffffff'; const s = 2 * dpr + (Math.sin(t * 3 + x) > 0.5 ? dpr : 0); c.fillRect(sx + x * k - s / 2, sy + y * k - s / 2, s, s); }
  c.font = `${10 * dpr}px monospace`; c.fillStyle = '#dfe8ff'; c.textAlign = 'left'; c.fillText(nom, sx, sy + 5 * k); c.globalAlpha = 1;
  if (!M.constel[nom] && EPI.mir.t > 3) { M.constel[nom] = 1; const p = S.player, a = i * 1.3 + 0.5, d = 45 + i * 8, x = Math.floor(p.x / T + Math.cos(a) * d), y = Math.floor(p.y / T + Math.sin(a) * d); marTesoro(x, y, 'constelación ' + nom); hisMarca(x, y, '★ ' + nom);
    toast(`★ La constelación «${nom}» señala un lugar. Lo marcas en tu mapa.`, true); hisDiario(`Desde un mirador vi la constelación «${nom}». Señalaba un tesoro.`); } }

// ---------- Enganches ----------
{ const i0 = interact; interact = (shift, ctrl) => { try { if (S && S.player && !ui.open && (marTesoroAbrir() || marViajeroHablar() || marBotellaCoger())) return; } catch (e) { console.warn('maravillas', e); } return i0(shift, ctrl); }; }
if (typeof drawGroundDecor === 'function') { const d0 = drawGroundDecor; drawGroundDecor = (ctx2, k, ox, oy, x0, y0, x1, y1) => {
  if (S && S.player && marOn()) try { const dt = marDt(); marRutaTick(dt); marBosqueTick(); marHuellasTick(dt); marSombraTick(dt); marColoresTick(dt); marFloresTick(dt, x0, y0, x1, y1); marEstrellaTick(dt); marLinternasTick(dt); marViajeroTick(dt);
    marLadronesTick(dt); marPecesTick(dt); marLucisTick(dt); marHojasTick(dt); marNieveTick(); marGranizoTick(dt); marBotellaTick(dt);
    ctx2.setTransform(k, 0, 0, k, ox, oy); marHuellasDibuja(ctx2); marColoresDibuja(ctx2); marSombraDibuja(ctx2); marTesorosDibuja(ctx2, performance.now() / 1000); } catch (e) { if (!MAR.err) { MAR.err = e; console.warn('maravillas', e); } }
  return d0(ctx2, k, ox, oy, x0, y0, x1, y1);
}; }
if (typeof treeExtras === 'function') { const t0 = treeExtras; treeExtras = (items, dc, x0, y0, x1, y1, front, pty) => { t0(items, dc, x0, y0, x1, y1, front, pty);
  if (!front || !S || !S.player || !marOn()) return; const t = performance.now() / 1000;
  try { marEcos(items, dc, t); marViajeroDibuja(items, dc, t); marBotellaDibuja(items, dc, t); items.push([9e8 + 4, () => { marGranizoDibuja(dc); marPezDibuja(dc, 1 / 60); marBosqueDibuja(dc, x0, y0, x1, y1, t); if ((WX.cave || 0) <= 0.5) marCuevasDibuja(dc, x0, y0, x1, y1, t); }]); } catch (e) { if (!MAR.err2) { MAR.err2 = e; console.warn('maravillas2', e); } }
}; }
if (typeof drawWeatherScreen === 'function') { const w0 = drawWeatherScreen; drawWeatherScreen = (c, dt) => {
  if (S && S.player && marOn() && window._rcam) try { const { k, ox, oy } = window._rcam, t = performance.now() / 1000; c.setTransform(k, 0, 0, k, ox, oy); c.globalCompositeOperation = 'lighter'; marLinternasDibuja(c, t); marLucisDibuja(c, t); c.globalCompositeOperation = 'source-over'; c.setTransform(1, 0, 0, 1, 0, 0); } catch (e) { console.warn(e); }
  const r = w0(c, dt);
  if (S && S.player && marOn()) try { const W = c.canvas.width, H = c.canvas.height; c.setTransform(1, 0, 0, 1, 0, 0); marColoresPantalla(c, W, H); marEstrellaDibuja(c, W, H); marLunaPantalla(c, W, H); marHojasDibuja(c, W, H); marConstPantalla(c, W, H); } catch (e) { if (!MAR.err3) { MAR.err3 = e; console.warn('maravillas3', e); } }
  return r;
}; }
if (typeof worldReset === 'function') { const w0 = worldReset; worldReset = (...a) => { MAR.ruta = []; MAR.sombra = null; MAR.colores = []; MAR.estrella = null; MAR.linternas = []; MAR.viajero = null; MAR.lucis = []; MAR.hojas = []; MAR.granizo = null; MAR.gr = []; MAR.botella = null; MAR.pez = null; return w0(...a); }; }
window.marProbar = { viajero: () => { MAR.vT = 0; const r = Math.random; Math.random = () => 0.1; try { marViajeroTick(0.01); } finally { Math.random = r; } }, estrella: () => { MAR.estrella = { t: 0, x: 0.3, y: 0.1, mov: 0 }; }, hojas: () => { MAR.hT = 0; const s0 = window.seasonK; marHojasTick(0.01); },
  huellas: () => { MAR.hT2 = 0; const r = Math.random; Math.random = () => 0.2; try { marHuellasTick(0.01); } finally { Math.random = r; } }, sombra: () => { MAR.sombra = { t: 0, g: 0 }; }, granizo: () => { MAR.granizo = { t: 0, d: 25 }; }, botella: () => { MAR.bT = 0; const r = Math.random; Math.random = () => 0.3; try { marBotellaTick(0.01); } finally { Math.random = r; } } };
