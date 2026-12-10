'use strict';
// =====================================================================================
//  Sonido según dónde estás (sintetizado, sin archivos), con lado izquierdo/derecho:
//   · Viento: más fuerte en montañas, nieve y tormentas de arena; suena del lado del que sopla.
//   · Olas: crecen al acercarte al mar o a un lago y suenan del lado donde está el agua.
//   · Grillos de noche en la hierba y pájaros de día, cada uno desde un sitio distinto.
//   · Cuevas: todo hace eco.
//  Todo bajito y se mezcla suave al caminar. Respeta el volumen de efectos y el silencio.
// =====================================================================================
const SNV = { ok: false, t: 0, chT: 1, avT: 4, agT: 0, agua: 0, aguaP: 0 };
function snInit() {
  if (SNV.ok || typeof AC === 'undefined' || !AC || typeof MG === 'undefined' || !MG) return SNV.ok; const a = AC;
  try {
    const len = a.sampleRate * 3, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // ruido marrón (grave y suave)
    const lazo = () => { const s = a.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = Math.random(); s.start(0, Math.random() * 2); return s; };
    const pan = () => a.createStereoPanner ? a.createStereoPanner() : a.createGain();
    SNV.vF = a.createBiquadFilter(); SNV.vF.type = 'bandpass'; SNV.vF.frequency.value = 500; SNV.vF.Q.value = 0.8; SNV.vG = a.createGain(); SNV.vG.gain.value = 0; SNV.vP = pan();
    lazo().connect(SNV.vF); SNV.vF.connect(SNV.vG); SNV.vG.connect(SNV.vP); SNV.vP.connect(MG);
    SNV.oF = a.createBiquadFilter(); SNV.oF.type = 'lowpass'; SNV.oF.frequency.value = 520; SNV.oG = a.createGain(); SNV.oG.gain.value = 0; SNV.oP = pan();
    lazo().connect(SNV.oF); SNV.oF.connect(SNV.oG); SNV.oG.connect(SNV.oP); SNV.oP.connect(MG);
    // eco de cueva: todo lo que suena pasa también por un retardo con realimentación
    SNV.eD = a.createDelay(1); SNV.eD.delayTime.value = 0.27; SNV.eF = a.createGain(); SNV.eF.gain.value = 0.38; SNV.eW = a.createGain(); SNV.eW.gain.value = 0; SNV.eL = a.createBiquadFilter(); SNV.eL.type = 'lowpass'; SNV.eL.frequency.value = 2200;
    MG.connect(SNV.eD); SNV.eD.connect(SNV.eL); SNV.eL.connect(SNV.eF); SNV.eF.connect(SNV.eD); SNV.eL.connect(SNV.eW); SNV.eW.connect(a.destination);
    SNV.pan = pan; SNV.ok = true;
  } catch (e) { console.warn(e); SNV.ok = false; SNV.fallo = true; }
  return SNV.ok;
}
function snPip(f0, f1, dur, vol, p, when) { // una nota corta con su lado
  const a = AC, t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain(), pn = SNV.pan();
  o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (pn.pan) pn.pan.value = p; o.connect(g); g.connect(pn); pn.connect(MG); o.start(t); o.stop(t + dur + 0.02);
}
function snTick(dt) {
  if (SNV.fallo || !S || !S.player || !snInit()) return;
  const a = AC, now = a.currentTime, mudo = S.mute || document.hidden || ui.open === 'title', vol = mudo ? 0 : (typeof OPT !== 'undefined' && OPT.sfx != null ? OPT.sfx : 1);
  const p = S.player, tx = Math.floor(p.x / T), ty = Math.floor(p.y / T), cueva = (typeof WX !== 'undefined' && WX.cave > 0.5) || (typeof layerHere === 'function' && !!layerHere());
  const techo = typeof indoorRegion === 'function' && !!indoorRegion(), fuera = !cueva && !techo, b = BIOMES[biomeOf(tx, ty)] || {}, key = b.key || '';
  const lluvia = typeof WX !== 'undefined' && /rain|storm/.test(WX.type) ? WX.int : 0, str = typeof WIND !== 'undefined' ? WIND.str : 0.5, dir = typeof WIND !== 'undefined' ? WIND.dir : 0;
  SNV.t += dt;
  // viento
  const alto = /peak|mountain|snow|tundra|glacier|frozen|alpine|highland/i.test(key) ? 1 : 0, duro = typeof WX !== 'undefined' && /blizzard|sandstorm/.test(WX.type) ? WX.int : 0;
  const vG = (fuera ? 0.01 + str * 0.016 + alto * 0.035 + duro * 0.07 : techo ? 0.004 : 0) * vol;
  SNV.vG.gain.setTargetAtTime(vG, now, 0.8); SNV.vF.frequency.setTargetAtTime(380 + str * 420 + Math.sin(SNV.t * 0.37) * 120 + alto * 200, now, 0.6); if (SNV.vP.pan) SNV.vP.pan.setTargetAtTime(clamp(dir * 0.6, -0.8, 0.8), now, 1);
  // olas: cuánta agua hay alrededor y hacia qué lado
  if ((SNV.agT -= dt) <= 0) { SNV.agT = 0.5; let n = 0, sx = 0;
    for (let r = 3; r <= 11; r += 4) for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283, x = tx + Math.round(Math.cos(an) * r), y = ty + Math.round(Math.sin(an) * r), g = GI[gnd(x, y)]; if (g && g.liquid === 'water') { n++; sx += Math.cos(an); } }
    SNV.agua = n / 48; SNV.aguaP = n ? clamp(sx / n, -1, 1) : 0; }
  const ola = 0.55 + 0.45 * Math.sin(SNV.t * 0.9) * Math.sin(SNV.t * 0.31 + 1);
  SNV.oG.gain.setTargetAtTime((cueva ? 0 : Math.min(1, SNV.agua * 1.6) * 0.07 * ola * (techo ? 0.3 : 1)) * vol, now, 0.5); SNV.oF.frequency.setTargetAtTime(360 + ola * 380, now, 0.4); if (SNV.oP.pan) SNV.oP.pan.setTargetAtTime(SNV.aguaP * 0.75, now, 0.8);
  // eco en cuevas
  SNV.eW.gain.setTargetAtTime(cueva && !mudo ? 0.3 : 0, now, 0.6);
  if (mudo || !fuera || lluvia > 0.3) return;
  const dia = daylight(), hierba = /GRASS|MOSS/.test((GI[gnd(tx, ty)] || {}).key || '');
  // grillos de noche
  if (dia < 0.3 && (hierba || /forest|plain|meadow|savanna|swamp|jungle/i.test(key)) && (SNV.chT -= dt) <= 0) { SNV.chT = 0.35 + Math.random() * 1.1; const pn = (Math.random() - 0.5) * 1.6, f = 4000 + Math.random() * 900, n = 3 + ((Math.random() * 2) | 0);
    for (let i = 0; i < n; i++) snPip(f, f * 0.97, 0.03, 0.006 * vol, pn, i * 0.055); }
  // pájaros de día
  if (dia > 0.5 && !/desert|dune|ocean|ice|frozen|tundra/i.test(key) && (SNV.avT -= dt) <= 0) { SNV.avT = 3 + Math.random() * 7; const pn = (Math.random() - 0.5) * 1.7, n = 2 + ((Math.random() * 4) | 0), f = 2400 + Math.random() * 1600;
    for (let i = 0; i < n; i++) { const up = Math.random() < 0.5; snPip(up ? f : f * 1.3, up ? f * 1.35 : f * 0.9, 0.07 + Math.random() * 0.05, 0.007 * vol, pn, i * (0.1 + Math.random() * 0.06)); } }
}
{ const w0 = weatherTick; weatherTick = dt => { w0(dt); try { snTick(dt); } catch (e) { console.warn(e); SNV.fallo = true; } }; }
// En la pantalla de inicio, con el juego en pausa o la pestaña oculta, el ambiente se apaga solo
SNV.tUlt = 0; { const w1 = weatherTick; weatherTick = dt => { SNV.tUlt = performance.now(); return w1(dt); }; }
setInterval(() => { if (!SNV.ok || !AC) return; const parado = performance.now() - SNV.tUlt > 400 || !S || (typeof ui !== 'undefined' && ui.open === 'title') || document.hidden; if (!parado) return;
  const now = AC.currentTime; SNV.vG.gain.setTargetAtTime(0, now, 0.3); SNV.oG.gain.setTargetAtTime(0, now, 0.3); SNV.eW.gain.setTargetAtTime(0, now, 0.3); }, 300);
