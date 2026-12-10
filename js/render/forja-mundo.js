'use strict';
// Mundo de prueba de Forja Sprite (solo con «?forja=1», que abre Forja con «--forja-prueba»).
// · Entra directo a un mundo propio que no se guarda ni sale en la lista de mundos, con un personaje
//   que tampoco se guarda. El juego normal (sin ?forja=1) no cambia en nada.
// · Cada sprite de forja_pruebas/ aparece junto al jugador: árboles plantados, bloques puestos,
//   animales y enemigos sueltos, cultivos en sus 4 etapas, y objetos y bloques en el inventario.
// · Un sprite con un nombre que el juego no tiene se añade como algo NUEVO, pero solo aquí: un árbol,
//   un animal, un enemigo, un objeto o un bloque más, copiando el comportamiento de uno parecido.
// · Hora, clima, modo creativo y semilla salen de forja_pruebas/mundo.json (lo escribe Forja).
const FORJA_MUNDO = CS_FORJA && !(typeof MOTOR_PRUEBA !== 'undefined' && MOTOR_PRUEBA);
const FM = { on: false, cfg: null, hora: null, clima: '', nuevos: [], vistos: [] };

if (FORJA_MUNDO) {
  const FM_ID = 'forja-prueba', FM_PJ = 'forja-prueba';
  const titulo = s => { s = String(s).replace(/_\d+$/, '').replace(/_/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
  const porNombre = (obj, slug) => Object.keys(obj).find(k => _cslug(k) === slug || (obj[k] && obj[k].n && _cslug(obj[k].n) === slug));

  // Nada de esto se guarda: ni el mundo (no entra en la lista) ni el personaje de prueba
  { const sg = saveGame; saveGame = q => currentWorld === FM_ID ? true : sg(q); }
  { const ps = pfSaveLocal; pfSaveLocal = () => { const L = PF.list, a = PF.active; PF.list = L.filter(c => c.id !== FM_PJ); if (a === FM_PJ) PF.active = null; try { ps(); } finally { PF.list = L; PF.active = a; } }; }

  // Hora fija y clima fijo (con «siempre de día» el juego ya no hace noches ni eventos)
  { const t0 = tick; tick = dt => {
    t0(dt); if (!FM.on || currentWorld !== FM_ID || !S) return;
    if (FM.hora != null) setHour(FM.hora);
    if (FM.clima && WX_T[FM.clima] && (WX.type !== FM.clima || WX.t < 60)) { WX.type = FM.clima; WX.t = 300; }
  }; }

  async function fmJSON(p) { try { const r = await fetch(p, { cache: 'no-cache' }); if (r.ok) return await r.json(); } catch (e) { } return null; }

  // Los sprites de la prueba: «carpeta/nombre» (como los agrupa customsprites.js)
  async function fmBases() {
    const t = await fmJSON('forja_pruebas/lista.json'), set = new Set();
    for (const [p] of (t && t.files) || []) {
      const segs = String(p).replace(/\.[a-z0-9]+$/i, '').split('/').map(_cslug);
      set.add(segs[0] === 'jugador' ? 'jugador' : segs[0] + '/' + segs[1]);
    }
    return [...set];
  }

  // Lo que el juego no tiene se crea, copiando algo parecido. Devuelve el código para usarlo.
  function fmAsegurar(folder, slug) {
    if (folder === 'arboles') {
      const n = slug.replace(/_\d+$/, ''); let t = GI.findIndex(g => g && g.tree && _cslug(g.n) === n);
      if (t < 0) { const base = GI.findIndex(g => g && g.key === 'TREE'); t = GI.length; GI.push({ ...GI[base], n: titulo(n), key: 'FORJA_' + n.toUpperCase() }); if (typeof G !== 'undefined') G['FORJA_' + n.toUpperCase()] = t; FM.nuevos.push('árbol ' + titulo(n)); }
      return t;
    }
    if (folder === 'animales') {
      let k = porNombre(SPECIES, slug);
      if (!k) { k = slug; SPECIES[k] = { ...SPECIES[SPECIES.deer ? 'deer' : Object.keys(SPECIES).find(q => !SPECIES[q].fly)], n: titulo(slug) }; FM.nuevos.push('animal ' + titulo(slug)); }
      return k;
    }
    if (folder === 'enemigos') {
      let k = porNombre(ENEMIES, slug) || porNombre(BOSSES, slug);
      if (!k) { k = slug; ENEMIES[k] = { ...ENEMIES.zombie, n: titulo(slug), night: false }; FM.nuevos.push('enemigo ' + titulo(slug)); }
      return k;
    }
    if (folder === 'objetos') {
      let k = porNombre(ITEMS, slug) || porNombre(BD, slug);
      if (!k) { k = slug; ITEMS[k] = { n: titulo(slug), c: '#ffd88a', s: 'gem', cat: 0, d: 'Objeto de prueba de Forja Sprite (solo existe en el mundo de prueba).' }; FM.nuevos.push('objeto ' + titulo(slug)); }
      return k;
    }
    if (folder === 'bloques') {
      let k = porNombre(BD, slug);
      if (!k) { k = slug; BD[k] = { ...BD.stoneBlock, n: titulo(slug), d: 'Bloque de prueba de Forja Sprite (solo existe en el mundo de prueba).' }; if (DRAW.stoneBlock) DRAW[k] = { ...DRAW.stoneBlock }; FM.nuevos.push('bloque ' + titulo(slug)); }
      return k;
    }
    if (folder === 'cultivos') return porNombre(CROP, slug);
    return null;
  }

  // Un hueco libre de 2×2 cerca de (x, y) para poner algo
  function fmHueco(x, y, ocupado) {
    for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const X = x + dx, Y = y + dy;
      if (ocupado.has(X + ',' + Y) || at(X, Y)) continue; return [X, Y];
    }
    return [x, y];
  }

  // El escaparate: todo junto al jugador, en filas por tipo
  function fmEscaparate(items) {
    const px = Math.floor(S.player.x / T), py = Math.floor(S.player.y / T), ocupado = new Set(), lleno = new Set();
    const limpiar = (x, y) => { const b = at(x, y); if (b && b.type !== 'core') delBlock(b); setGround(x, y, G.GRASS, 0); ocupado.add(x + ',' + y); };
    let ia = 0, ib = 0, ic = 0;
    const dar = (id, n) => { if (!lleno.has(id)) { lleno.add(id); slotsAdd(S.inv, id, n, false, FILL_ORDER); } };
    for (const { folder, slug, k } of items) {
      if (k == null) continue;
      if (folder === 'arboles') { const x = px - 3 - (ia % 4) * 4, y = py + 5 + Math.floor(ia / 4) * 5; ia++; limpiar(x, y); setGround(x, y, k, GI[k].hp || 0); }
      else if (folder === 'bloques') { const [x, y] = fmHueco(px + 3 + (ib % 5) * 2, py + 2 + Math.floor(ib / 5) * 2, ocupado); ib++; limpiar(x, y); const b = makeB(k, x, y, 0); addBlock(b); dar(k, 16); }
      else if (folder === 'objetos') dar(k, 16);
      else if (folder === 'cultivos') { for (let s = 0; s < 4; s++) { const x = px + 3 + s, y = py + 8 + ic * 2; limpiar(x, y); const b = makeB('crop', x, y, 0); b.crop = k; b.g = [0, 0.3, 0.7, 1][s]; addBlock(b); } ic++; }
      else if (folder === 'animales') for (let i = 0; i < 2; i++) { const x = S.player.x + (i ? 50 : -50), y = S.player.y + 40, c = getChunk(Math.floor(x / T) >> CSH, Math.floor(y / T) >> CSH); ANIMALS.push({ sp: k, x, y, tx: 0, ty: 0, t: 0, face: 1, ph: Math.random() * 6, ck: ckey(c.cx, c.cy), cx: c.cx, cy: c.cy }); }
      else if (folder === 'enemigos') spawnFoe(k, S.player.x + 90, S.player.y - 30 + FOES.length % 3 * 20);
    }
    invVersion++;
  }

  async function fmEntrar() {
    try {
      // espera a que estén cargadas las imágenes de la prueba
      for (let i = 0; i < 60 && !CSPR.ready; i++) await new Promise(r => setTimeout(r, 100));
      const cfg = FM.cfg = { hora: 'dia', clima: '', creativo: true, semilla: 1234, escaparate: true, ...(await fmJSON('forja_pruebas/mundo.json')) };
      const bases = await fmBases(), items = [];
      for (const b of bases) { if (b === 'jugador') continue; const [folder, slug] = b.split('/'); const k = fmAsegurar(folder, slug); items.push({ folder, slug, k }); FM.vistos.push(b); }
      if (typeof csAnimBlocks === 'function') csAnimBlocks();
      // personaje de prueba (no se guarda) y mundo nuevo cada vez, siempre en el mismo sitio si hay semilla
      let c = PF.list.find(c => c.id === FM_PJ);
      if (!c) { c = { id: FM_PJ, name: 'Probador', char: { name: 'Probador', look: { ...DEFAULT_LOOK }, prof: 'vagabond', traits: [], made: true }, worlds: {} }; PF.list.push(c); }
      PF.active = c.id;
      const H = { dia: 12, amanecer: 6.5, atardecer: 18.5, noche: 0 };
      newGame({ seed: +cfg.semilla || ((Math.random() * 1e9) | 0) }, { name: 'Mundo de prueba de Forja', kit: 'empty', alwaysDay: cfg.hora === 'dia', sandbox: !!cfg.creativo });
      currentWorld = FM_ID; charData(); S.char.made = true; S.cheats = true; S.created = Date.now();
      enterWorld();
      FM.on = true; FM.hora = cfg.hora === 'ciclo' || cfg.hora === 'dia' ? null : (H[cfg.hora] ?? (isFinite(+cfg.hora) ? +cfg.hora : null));
      if (FM.hora != null) setHour(FM.hora);
      FM.clima = WX_T[cfg.clima] ? cfg.clima : '';
      if (cfg.creativo && CMDS.modo) { try { CMDS.modo.run(['creativo'], 'modo creativo'); } catch (e) { } }
      if (cfg.escaparate !== false) fmEscaparate(items);
      csRefresh();
      const n = items.length + (bases.includes('jugador') ? 1 : 0);
      toast(`Mundo de prueba · ${n} sprite${n === 1 ? '' : 's'} junto a ti` + (FM.nuevos.length ? ' · nuevo solo aquí: ' + FM.nuevos.join(', ') : ''));
    } catch (e) { console.error('Mundo de prueba de Forja', e); toast('No se pudo montar el mundo de prueba: ' + e.message, true); }
  }
  addEventListener('load', () => setTimeout(fmEntrar, 300));
}
