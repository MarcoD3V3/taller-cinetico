'use strict';
const GFX_NUB = { t: 0, x: 0, y: 0, v: 6 }; // sombras de nubes: desplazamiento acumulado y velocidad suave
// =====================================================================================
//  Gráficos por la tarjeta gráfica (WebGL2): una capa transparente encima del mundo.
//   · Sombras de las terrazas, de la roca y de los árboles según la hora (el sol sale por el este y se pone
//     por el oeste: por la mañana y al atardecer las sombras son largas).
//   · Sombras de nubes que pasan con el viento (más con nublado, lluvia o tormenta).
//   · Rayos de sol, brillos y reflejos del agua, resplandor de la lava y viñeta suave.
//   · Partículas por GPU: lluvia, nieve, arena, ceniza, esporas, polvo, luciérnagas y polvo de cueva a miles,
//     y las chispas, estrellas y polvo de los golpes (fxBurst) sin coste de procesador.
//   Todo en píxeles: las formas se cortan a la rejilla del mundo y los bordes se tramán (dither), sin degradados.
//   Si el equipo no tiene WebGL2 la capa no se crea y el juego se ve como siempre.
//   Calidad: Opciones → Efectos → «Gráficos»; con «Ajuste automático» baja sola para no caer de 60 FPS.
// =====================================================================================
const GFX = { on: false, level: 0, autoCap: 4, ms: 0, fps: 0, burstMul: 1, T: 0, err: null, parts: 0 };
const GFX_NAMES = ['Apagados', 'Bajos', 'Medios', 'Altos', 'Ultra'];
// Sol de este fotograma (lo usan los shaders y las sombras de plantas de render/grounddecor.js):
// dx, dy = hacia dónde caen las sombras; len = largo por unidad de alto; str = fuerza (0 de noche, en cuevas o bajo techo)
const _sol = { n: -1, dx: 0, dy: 1, len: 0.6, str: 0, elev: 1 };
function solSombra() {
  const fn = typeof frameNo !== 'undefined' ? frameNo : 0; if (_sol.n === fn) return _sol; _sol.n = fn;
  if (!S || typeof daylight !== 'function') { _sol.str = 0; return _sol; }
  const dl = (S.gen && S.gen.dayLen) || DAY_LEN, ph = S.alwaysDay ? 0.5 : (S.time % dl) / dl, day = daylight();
  const sa = Math.max(0, Math.min(1, (ph - 0.2) / 0.6)), sunX = Math.cos(Math.PI * sa), elev = Math.sin(Math.PI * sa);
  let dx = -sunX * 0.85, dy = 0.55; const l = Math.hypot(dx, dy); _sol.dx = dx / l; _sol.dy = dy / l; _sol.elev = elev;
  _sol.len = 0.55 + (1 - elev) * 1.4;
  const ty = typeof WX !== 'undefined' ? WX.type : 'clear', I = typeof WX !== 'undefined' ? WX.int || 0 : 0;
  const covT = { clear: 0.34, heat: 0.06, cloudy: 0.62, rain: 0.78, storm: 0.9, snow: 0.7, blizzard: 0.85, fog: 0.5, sandstorm: 0.4, ashfall: 0.72, spores: 0.4 }[ty] ?? 0.3;
  const gloom = Math.max(0, 0.34 + (covT - 0.34) * I - 0.3) * 1.4, cave = typeof WX !== 'undefined' && (WX.cave || 0) > 0.5, indoor = typeof _indoorA !== 'undefined' && _indoorA > 0.5;
  _sol.str = cave || indoor ? 0 : Math.max(0, Math.min(1, (day - 0.12) / 0.4)) * (1 - Math.min(0.8, gloom));
  return _sol;
}
{
  const cv0 = document.getElementById('c');
  const gc = document.createElement('canvas'); gc.id = 'gfx';
  gc.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:none;pointer-events:none;image-rendering:pixelated';
  cv0.after(gc);
  let gl = null;
  try { gl = gc.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
  if (!gl) { GFX.err = 'sin WebGL2'; }
  else {
    // ---------- Utilidades ----------
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    const COMMON = `#version 300 es
precision highp float;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vnoise(p) * .55 + vnoise(p * 2.03 + 7.1) * .3 + vnoise(p * 4.1 - 3.3) * .15; }
float bayer4(vec2 p){ ivec2 i = ivec2(mod(p, 4.)); int k = i.x + i.y * 4;
  const float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (m[k] + .5) / 16.; }
`;
    // ---------- Pase de pantalla: sombras, nubes, sol, agua, lava y viñeta ----------
    const FS_FX = COMMON + `
uniform vec2 uRes; uniform vec3 uCam; uniform float uTime;
uniform sampler2D uTiles; uniform vec2 uTileOrg, uTileSize;
uniform vec2 uSd; uniform float uShLen, uShStr, uTreeStr;
uniform vec2 uCloud; uniform vec2 uWind;
uniform float uRay; uniform vec3 uSunCol;
uniform float uWater, uSpark, uVig, uLava;
out vec4 o;
vec4 tileAt(vec2 w){ vec2 t = floor(w / 32.) - uTileOrg; if (t.x < 0. || t.y < 0. || t.x >= uTileSize.x || t.y >= uTileSize.y) return vec4(0); return texelFetch(uTiles, ivec2(t), 0); }
float lev(vec4 t){ return floor(t.r * 255. / 16. + .5); }
float liq(vec4 t){ return floor(t.g * 255. / 40. + .5); }
void main(){
  vec2 sp = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 wp = (sp - uCam.yz) / uCam.x;
  vec2 pp = floor(wp / 2.) * 2. + 1.;           // centro del píxel del mundo (2×2)
  vec2 cell = floor(wp / 2.);
  float dith = bayer4(cell);
  vec4 t0 = tileAt(pp);
  float vis = step(.5, t0.a);
  float dark = 0.; vec3 add = vec3(0);
  // Sombras de terraza / roca: mira hacia el sol; si hay suelo más alto cerca, estás en su sombra
  if (uShStr > 0. && vis > 0.) {
    float h0 = lev(t0), s = 0.;
    for (int i = 1; i <= 8; i++) {
      float d = float(i) * 8.;
      float hq = lev(tileAt(pp - uSd * d));
      if (hq - h0 >= max(1., ceil(d / (32. * uShLen)))) { s = 1. - float(i - 1) * .04; break; }
    }
    dark += s * uShStr;
    // Sombras de los árboles: un óvalo tramado al pie, hacia donde no da el sol
    if (uTreeStr > 0.) {
      vec2 tc = floor(pp / 32.);
      float ts = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 tt = tc + vec2(x, y);
        vec4 q = tileAt(tt * 32. + 16.);
        if (q.b < .02) continue;
        float sz = .8 + q.b * .7;
        vec2 c = tt * 32. + vec2(16., 26.) + uSd * 12. * uShLen * sz;
        vec2 d = (pp - c) / (vec2(24., 11.) * sz);
        float r = dot(d, d);
        if (r < 1.) ts = max(ts, r < .55 ? 1. : step(dith, (1. - r) / .45));
      }
      dark += ts * uTreeStr * (1. - min(1., s));
    }
  }
  // Nubes: manchas de sombra que se mueven con el viento (bordes tramados en píxeles)
  if (uCloud.y > 0.) {
    float n = fbm((pp + uWind) / 300.); // uWind: desplazamiento ya sumado (no «tiempo × viento», que saltaba al cambiar el clima)
    float c = clamp((n - (1. - uCloud.x)) / .1, 0., 1.);
    dark += step(dith, c) * uCloud.y;
  }
  // Agua: red de luz (cáusticas) y destellos del sol
  float lq = liq(t0);
  if (vis > 0. && (lq == 1. || lq == 2.) && uWater > 0.) {
    float tt = uTime;
    float v = vnoise((pp + vec2(tt * 9., tt * 5.)) / 22.) + vnoise((pp - vec2(tt * 7., -tt * 6.)) / 17.);
    float web = step(abs(v - 1.), .055 + .02 * (lq == 1. ? 1. : 0.));
    add += vec3(.55, .8, 1.) * web * uWater * (lq == 2. ? .5 : 1.);
    vec2 sc = floor(pp / 4.);
    float r = h12(sc + floor(tt * 2.5 + h12(sc) * 7.) * 1.37);
    add += vec3(1., .97, .85) * step(.988, r) * uSpark;
  }
  // Lava: late y calienta el suelo de alrededor
  if (uLava > 0. && vis > 0.) {
    float pulse = .75 + .25 * sin(uTime * 2.2 + vnoise(pp / 40. + uTime * .3) * 6.);
    if (lq == 3.) add += vec3(1., .42, .08) * .16 * pulse * uLava;
    else {
      float nb = 0.;
      nb += step(2.5, liq(tileAt(pp + vec2(12, 0)))) + step(2.5, liq(tileAt(pp - vec2(12, 0)))) + step(2.5, liq(tileAt(pp + vec2(0, 12)))) + step(2.5, liq(tileAt(pp - vec2(0, 12))));
      add += vec3(1., .38, .06) * step(dith, nb * .22) * .07 * pulse * uLava;
    }
  }
  // Rayos de sol: franjas de luz diagonales que se mueven muy despacio
  if (uRay > 0.) {
    vec2 rd = normalize(vec2(-uSd.x, 1.2));
    float u = dot(pp, vec2(rd.y, -rd.x)) / 70.;
    float r = vnoise(vec2(u + uTime * .05, uTime * .03)) * .7 + vnoise(vec2(u * 2.7 - uTime * .04, 3.)) * .3;
    float b = clamp((r - .58) / .2, 0., 1.);
    add += uSunCol * step(dith, b) * uRay * (1. - min(1., dark * 2.));
  }
  // Viñeta tramada
  if (uVig > 0.) {
    vec2 q = sp / uRes - .5; q.x *= uRes.x / uRes.y;
    float v = clamp((length(q) - .42) / .5, 0., 1.);
    v = floor(v * 6. + dith) / 6.;
    dark += v * uVig;
  }
  float a = clamp(dark, 0., .78);
  o = vec4(vec3(.02, .03, .09) * a + add, a);
}`;
    const VS_FULL = `#version 300 es
in vec2 aP; void main(){ gl_Position = vec4(aP, 0, 1); }`;
    // ---------- Partículas de golpes (fxBurst): física analítica en la GPU ----------
    const VS_BURST = COMMON + `
in vec2 aQ; in vec4 aA; in vec4 aB; in vec2 aC; in vec4 aCol;
uniform vec2 uRes; uniform vec3 uCam; uniform float uTime, uLight;
out vec2 vL; out vec4 vCol; out float vSz, vKind, vA, vR;
void main(){
  float t = uTime - aB.x, life = aB.y;
  if (t < 0. || t > life) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float g = aB.z, dr = aB.w; vec2 p;
  if (dr > .001) { float e = exp(-dr * t), vt = g / dr; p = vec2(aA.x + aA.z * (1. - e) / dr, aA.y + vt * t + (aA.w - vt) * (1. - e) / dr); }
  else p = vec2(aA.x + aA.z * t, aA.y + aA.w * t + .5 * g * t * t);
  p = floor(p + .5);
  float k = t / life, sz = max(1., floor(aC.x + .5)), kind = aC.y;
  float r = max(2., floor(aC.x * 2. + .5));
  float half_ = (kind > .5) ? r + 1. : sz * .5 + 1.;
  vL = aQ * half_; vSz = sz; vKind = kind; vR = r;
  vA = min(1., (1. - k) * 2.);
  vCol = aCol; if (kind < .5 || kind > 1.5 && kind < 2.5) vCol.rgb *= uLight;   // de noche las motas normales se oscurecen; las que brillan, no
  vec2 s = (p + vL) * uCam.x + uCam.yz;
  gl_Position = vec4(s.x / uRes.x * 2. - 1., 1. - s.y / uRes.y * 2., 0, 1);
}`;
    const FS_BURST = COMMON + `
in vec2 vL; in vec4 vCol; in float vSz, vKind, vA, vR;
out vec4 o;
void main(){
  vec2 l = floor(vL); float a = vA * vCol.a;
  float lo = -floor(vSz * .5);
  bool core = l.x >= lo && l.x < lo + vSz && l.y >= lo && l.y < lo + vSz;
  if (vKind > 1.5) {                       // estrella: cruz fina
    core = (l.y == 0. && abs(l.x) <= vSz) || (l.x == 0. && abs(l.y) <= vSz);
  }
  if (core) { o = vec4(vCol.rgb * a, a); return; }
  if (vKind == 1. || vKind == 3.) {        // halo de píxeles en cruz, aditivo
    float r = vR; bool h = (abs(l.y) <= 1. && abs(l.x) <= r) || (abs(l.x) <= 1. && abs(l.y) <= r) || (abs(l.x) <= floor(r * .5) && abs(l.y) <= floor(r * .5));
    if (h) { float ha = .28 * min(1., vA); o = vec4(vCol.rgb * ha, 0.); return; }
  }
  discard;
}`;
    // ---------- Partículas de ambiente: campo infinito sin estado (posición = f(semilla, tiempo)) ----------
    const VS_AMB = COMMON + `
in vec2 aQ;
uniform vec2 uRes; uniform vec3 uCam; uniform float uTime, uSeed, uLight;
uniform vec2 uSpan, uCen, uVel, uSize; uniform float uSway, uBlink, uSplash, uRise;
uniform vec4 uCol; uniform vec4 uCol2; uniform float uMix;
out vec2 vL; out vec4 vCol; out vec2 vSize; out float vGlow;
void main(){
  float id = float(gl_InstanceID);
  vec2 h = h22(vec2(id * .731 + uSeed, id * 1.37 - uSeed * .5)), h2 = h22(h * 91.7 + uSeed);
  float spd = .7 + .6 * h2.x;
  vec2 p; float a = 1.;
  if (uSplash > .5) {                     // salpicaduras de lluvia: aparecen, se abren y se van
    float cyc = uTime * 1.6 + h2.y * 9.;
    float n = floor(cyc), f = fract(cyc);
    vec2 hh = h22(vec2(id, n) * .173 + uSeed);
    p = uCen - uSpan * .5 + hh * uSpan;
    a = f < .35 ? 1. : 0.;
    vL = aQ * vec2(3. + f * 6., 1.5);
    vSize = vec2(f, 0.);
  } else {
    p = h * uSpan + uVel * spd * uTime;
    p.x += sin(uTime * (1.1 + h2.y) + h.y * 40.) * uSway;
    if (uRise > 0.) p.y += sin(uTime * (.8 + h2.x) + h.x * 30.) * uSway;
    vec2 org = uCen - uSpan * .5;
    p = org + mod(p - org, uSpan);
    vL = aQ * (uSize * .5 + .5);
    vSize = uSize;
    if (uBlink > 0.) a = clamp(.5 + .5 * sin(uTime * (2. + h2.x * 3.) + h.x * 50.), 0., 1.) * 1.2;
  }
  p = floor(p + .5);
  vCol = mix(uCol, uCol2, step(1. - uMix, h2.y)); vCol.a *= a * (.6 + .4 * h2.x);
  vGlow = uBlink > 0. || vCol.a > 1.5 ? 1. : 0.;
  if (vGlow < .5) vCol.rgb *= uLight;
  vec2 s = (p + vL) * uCam.x + uCam.yz;
  gl_Position = vec4(s.x / uRes.x * 2. - 1., 1. - s.y / uRes.y * 2., 0, 1);
}`;
    const FS_AMB = COMMON + `
in vec2 vL; in vec4 vCol; in vec2 vSize; in float vGlow;
uniform float uSplash;
out vec4 o;
void main(){
  vec2 l = floor(vL);
  float a = min(1., vCol.a);
  if (uSplash > .5) {                     // dos gotitas que se separan
    float d = 1. + floor(vSize.x * 8.);
    bool hit = l.y == 0. && (l.x == d || l.x == -d - 1. || (vSize.x < .12 && (l.x == 0. || l.x == -1.)));
    if (vSize.x < .12 && l.y == -1. && l.x == 0.) hit = true;   // la gota que cae
    if (hit) { o = vec4(vCol.rgb * a, a); return; }
    discard;
  }
  vec2 hs = floor(vSize * .5);
  if (l.x >= -hs.x && l.x < -hs.x + vSize.x && l.y >= -hs.y && l.y < -hs.y + vSize.y) { o = vec4(vCol.rgb * a, a); return; }
  if (vGlow > .5 && abs(l.x) + abs(l.y) <= 2.) { o = vec4(vCol.rgb * a * .3, 0.); return; }  // halo aditivo
  discard;
}`;
    try {
      const PFX = prog(VS_FULL, FS_FX), PB = prog(VS_BURST, FS_BURST), PA = prog(VS_AMB, FS_AMB);
      // Geometría
      const vaoFull = gl.createVertexArray(); gl.bindVertexArray(vaoFull);
      const bFull = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bFull); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      { const l = gl.getAttribLocation(PFX.p, 'aP'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); }
      const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
      // Golpes: anillo de CAP partículas
      const CAP = 24576, STRIDE = 10;
      const bData = new Float32Array(CAP * STRIDE), bCol = new Uint8Array(CAP * 4);
      const vaoB = gl.createVertexArray(); gl.bindVertexArray(vaoB);
      { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW); const l = gl.getAttribLocation(PB.p, 'aQ'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); }
      const bufB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufB); gl.bufferData(gl.ARRAY_BUFFER, bData.byteLength, gl.DYNAMIC_DRAW);
      for (const [n, sz, off] of [['aA', 4, 0], ['aB', 4, 4], ['aC', 2, 8]]) { const l = gl.getAttribLocation(PB.p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, sz, gl.FLOAT, false, STRIDE * 4, off * 4); gl.vertexAttribDivisor(l, 1); }
      const bufC = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufC); gl.bufferData(gl.ARRAY_BUFFER, bCol.byteLength, gl.DYNAMIC_DRAW);
      { const l = gl.getAttribLocation(PB.p, 'aCol'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.UNSIGNED_BYTE, true, 4, 0); gl.vertexAttribDivisor(l, 1); }
      const vaoA = gl.createVertexArray(); gl.bindVertexArray(vaoA);
      { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW); const l = gl.getAttribLocation(PA.p, 'aQ'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); }
      gl.bindVertexArray(null);
      // Textura de casillas (altura, líquido, árbol, visible)
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      let tileBuf = new Uint8Array(4), tKey = '', tAge = 0, tw = 1, th = 1, tox = 0, toy = 0;
      function buildTiles(x0, y0, x1, y1) {
        const M = 3, ax = x0 - M, ay = y0 - M, w = x1 - x0 + 1 + M * 2, h = y1 - y0 + 1 + M * 2;
        const key = ax + ',' + ay + ',' + w + ',' + h + ',' + (typeof topoVer !== 'undefined' ? topoVer : 0);
        if (key === tKey && ++tAge < 30) return; tKey = key; tAge = 0;
        if (tileBuf.length < w * h * 4) tileBuf = new Uint8Array(w * h * 4);
        const fh = typeof fogHidden === 'function';
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const tx = ax + x, ty = ay + y, o = (y * w + x) * 4;
          if (!peekChunk(tx >> CSH, ty >> CSH)) { tileBuf[o] = tileBuf[o + 1] = tileBuf[o + 2] = tileBuf[o + 3] = 0; continue; }
          const g = GI[gnd(tx, ty)] || {};
          let lv = 0; try { lv = typeof lvAt === 'function' ? lvAt(tx, ty) : 0; } catch (e) { }
          tileBuf[o] = Math.max(0, Math.min(15, lv + 4)) * 16;
          const lq = g.liquid === 'water' ? (/DEEP/.test(g.key || '') ? 2 : 1) : g.liquid === 'lava' ? 3 : g.liquid ? 4 : 0;
          tileBuf[o + 1] = lq * 40;
          tileBuf[o + 2] = g.tree ? 150 + Math.min(105, ((g.tree.h || g.tree.size || 1) * 30) | 0) : 0;
          tileBuf[o + 3] = fh && fogHidden(tx, ty) ? 0 : 255;
        }
        tox = ax; toy = ay; tw = w; th = h;
        gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, tileBuf.subarray(0, w * h * 4));
      }
      // ---------- Colores CSS → RGBA ----------
      const colCache = new Map(), cc = document.createElement('canvas').getContext('2d');
      function rgba(s) {
        let v = colCache.get(s); if (v) return v;
        let m, str = String(s || '#fff').trim();
        if ((m = str.match(/^#([0-9a-f]{3,8})$/i))) { let h = m[1]; if (h.length <= 4) h = h.split('').map(c => c + c).join(''); v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length >= 8 ? parseInt(h.slice(6, 8), 16) : 255]; }
        else if ((m = str.match(/^rgba?\(([^)]*)\)?$/i))) { const p = m[1].split(',').map(x => parseFloat(x)); v = [p[0] | 0, p[1] | 0, p[2] | 0, p.length > 3 && !isNaN(p[3]) ? Math.round(p[3] * 255) : 255]; }
        else { cc.fillStyle = '#fff'; cc.fillStyle = str; return rgba(cc.fillStyle === str ? '#fff' : cc.fillStyle); }
        if (colCache.size > 500) colCache.clear(); colCache.set(s, v); return v;
      }
      // ---------- Cola de partículas de golpe (se suben al final del fotograma: así valen los cambios que se les hagan después de crearlas) ----------
      const queue = []; let head = 0, live = 0, deadAt = 0; // deadAt: cuándo se apaga la última (después no se dibuja nada)
      GFX.take = o => {
        if (!GFX.on || GFX.level < 1) return false;
        if (o.ring || o.smoke || o.grow || o.wander || o.sway || o.fly || o.shape === 'leaf') return false;
        if (OPT.particles < 1 && Math.random() >= OPT.particles) return true; // se descarta como antes
        queue.push(o); return true;
      };
      function flushQueue() {
        if (!queue.length) return;
        const n = Math.min(queue.length, CAP); let lo = head, wrap = false;
        for (let i = queue.length - n; i < queue.length; i++) {
          const p = queue[i], o = head * STRIDE, c = rgba(p.col);
          bData[o] = p.x; bData[o + 1] = p.y; bData[o + 2] = p.vx || 0; bData[o + 3] = p.vy || 0;
          bData[o + 4] = GFX.T - (p.t || 0); bData[o + 5] = p.life || 0.6; deadAt = Math.max(deadAt, GFX.T + (p.life || 0.6)); bData[o + 6] = p.grav || 0; bData[o + 7] = p.drag || 0;
          bData[o + 8] = p.size || 2; bData[o + 9] = p.shape === 'star' ? (p.glow ? 3 : 2) : p.glow ? 1 : 0;
          bCol.set(c, head * 4);
          head++; if (head >= CAP) { head = 0; wrap = true; }
        }
        queue.length = 0; live = wrap ? CAP : Math.max(live, head); // se dibujan los huecos 0…live
        gl.bindBuffer(gl.ARRAY_BUFFER, bufB);
        if (wrap || head < lo) { gl.bufferSubData(gl.ARRAY_BUFFER, 0, bData); gl.bindBuffer(gl.ARRAY_BUFFER, bufC); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bCol); }
        else { gl.bufferSubData(gl.ARRAY_BUFFER, lo * STRIDE * 4, bData, lo * STRIDE, (head - lo) * STRIDE); gl.bindBuffer(gl.ARRAY_BUFFER, bufC); gl.bufferSubData(gl.ARRAY_BUFFER, lo * 4, bCol, lo * 4, (head - lo) * 4); }
      }
      // ---------- Capas de ambiente según clima, hora y lugar ----------
      const C = (r, g, b, a) => [r / 255, g / 255, b / 255, a];
      function ambLayers(day, cave, key, q) {
        const L = [], I = WX.int || 0, ty = WX.type, wind = ty === 'blizzard' || ty === 'sandstorm' ? 6 : ty === 'storm' ? 3 : 1;
        if (cave) { L.push({ n: 420 * q, vel: [3, 7], size: [1, 1], sway: 5, col: C(200, 180, 150, 0.35), seed: 1 }); return L; }
        if (I > 0.02) {
          if (ty === 'rain' || ty === 'storm') {
            const st = ty === 'storm';
            L.push({ n: (st ? 4200 : 2600) * I * q, vel: [wind * 45, st ? 720 : 560], size: [1, st ? 11 : 8], col: C(185, 210, 255, st ? 0.5 : 0.42), seed: 2 });
            L.push({ n: (st ? 700 : 420) * I * q, splash: 1, col: C(205, 225, 255, 0.55), seed: 3 });
          } else if (ty === 'snow' || ty === 'blizzard') {
            const bl = ty === 'blizzard';
            L.push({ n: (bl ? 4200 : 2000) * I * q, vel: [bl ? 300 : 18, bl ? 140 : 42], size: [2, 2], sway: bl ? 8 : 16, col: C(255, 255, 255, 0.85), col2: C(225, 235, 255, 0.7), mix: 0.4, seed: 4 });
          } else if (ty === 'sandstorm') L.push({ n: 3000 * I * q, vel: [420, 14], size: [3, 1], sway: 6, col: C(225, 185, 115, 0.55), col2: C(190, 150, 90, 0.5), mix: 0.5, seed: 5 });
          else if (ty === 'ashfall') { L.push({ n: 1600 * I * q, vel: [10, 32], size: [2, 2], sway: 10, col: C(95, 88, 82, 0.75), seed: 6 }); L.push({ n: 160 * I * q, vel: [8, -20], size: [1, 1], sway: 12, blink: 1, col: C(255, 140, 60, 0.9), seed: 7 }); }
          else if (ty === 'spores') L.push({ n: 900 * I * q, vel: [0, -14], size: [2, 2], sway: 10, rise: 1, col: C(200, 160, 255, 0.6), col2: C(255, 190, 230, 0.6), mix: 0.3, seed: 8 });
          else if (ty === 'heat') L.push({ n: 300 * q, vel: [4, -10], size: [1, 1], sway: 6, col: C(255, 220, 160, 0.35), seed: 9 });
        }
        const wet = ty === 'rain' || ty === 'storm' || ty === 'snow' || ty === 'blizzard' || ty === 'sandstorm' ? I : 0;
        if (day > 0.25 && wet < 0.5) L.push({ n: 320 * q * day, vel: [7, -3], size: [1, 1], sway: 6, rise: 1, col: C(255, 240, 200, 0.4), seed: 10 }); // motas de polvo al sol
        if (/flower|meadow|plains|forest|grove|jungle/i.test(key) && day > 0.3 && wet < 0.3) L.push({ n: 140 * q, vel: [9, -4], size: [1, 1], sway: 10, rise: 1, col: C(255, 245, 160, 0.75), seed: 11 }); // polen
        if (day < 0.35 && wet < 0.3 && /forest|plains|meadow|swamp|jungle|grove|savanna|bamboo|marsh|bog/i.test(key)) L.push({ n: 260 * q * Math.min(1, (0.35 - day) * 5), vel: [2, -1], size: [1, 1], sway: 18, rise: 1, blink: 1, col: C(232, 255, 122, 1), seed: 12 }); // luciérnagas
        if (/crystal|amethyst|prism|mushroom|fung|myc/i.test(key)) L.push({ n: 220 * q, vel: [0, -6], size: [1, 1], sway: 9, rise: 1, blink: 1, col: C(210, 170, 255, 1), seed: 13 });
        return L;
      }
      // ---------- Calidad ----------
      const LV = [
        null,
        { amb: 0.35, burst: 0.8, ray: 0, water: 0.5, tree: 1, cloud: 1, vig: 1, dpr: 1 },   // bajos
        { amb: 0.65, burst: 1, ray: 0, water: 1, tree: 1, cloud: 1, vig: 1, dpr: 1.5 },     // medios
        { amb: 1, burst: 1.5, ray: 1, water: 1, tree: 1, cloud: 1, vig: 1, dpr: 2 },        // altos
        { amb: 1.6, burst: 2, ray: 1, water: 1, tree: 1, cloud: 1, vig: 1, dpr: 2 },        // ultra
      ];
      let ema = 1 / 60, slowT = 0, fastT = 0, coolT = 8, lastFilter = null; // coolT: al entrar, unos segundos de gracia (la carga de terreno da tirones)
      function adapt(fdt) {
        const want = Math.max(0, Math.min(4, Math.round(OPT.gfx ?? 3)));
        if (OPT.gfxAuto === false) GFX.autoCap = 4;
        else if (fdt > 0 && fdt < 0.25 && !document.hidden && !ui.open) {
          ema += (fdt - ema) * 0.05; GFX.fps = 1 / ema; coolT -= fdt;
          if (ema > 1 / 52) { slowT += fdt; fastT = 0; } else if (ema < 1 / 57) { fastT += fdt; slowT = 0; } else { slowT = Math.max(0, slowT - fdt); }
          if (slowT > 3.5 && coolT <= 0 && GFX.autoCap > 1) { GFX.autoCap--; slowT = 0; coolT = 3; ema = 1 / 58; }
          if (fastT > 12 && GFX.autoCap < want) { GFX.autoCap++; fastT = 0; coolT = 3; }
        }
        const lv = Math.min(want, GFX.autoCap);
        if (lv !== GFX.level) {
          GFX.level = lv;
          const cap = lv ? LV[lv].dpr : 2;
          if (window._dprCap !== cap) { window._dprCap = cap; if (typeof resize === 'function') resize(); }
        }
        GFX.burstMul = lv ? LV[lv].burst : 1;
      }
      // ---------- Fotograma ----------
      let wasOn = false;
      GFX.frame = fdt => {
        const t0 = performance.now();
        adapt(fdt);
        const R = window._rcam, show = GFX.level > 0 && R && S && (ui.open !== 'title' || (typeof PANO !== 'undefined' && PANO.on)) && cw >= 2;
        if (!show) { if (wasOn) { gc.style.display = 'none'; wasOn = false; } GFX.on = GFX.level > 0 && !!S; queue.length = 0; return; }
        if (!wasOn) { gc.style.display = 'block'; wasOn = true; }
        GFX.on = true;
        GFX.T += fdt || 0;
        if (gc.width !== cv0.width || gc.height !== cv0.height) { gc.width = cv0.width; gc.height = cv0.height; }
        const f = cv0.style.filter || ''; if (f !== lastFilter) { gc.style.filter = f; lastFilter = f; }
        const Q = LV[GFX.level], W = gc.width, H = gc.height, T0 = GFX.T;
        gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const cave = (WX.cave || 0) > 0.5, alwaysDay = !!S.alwaysDay, indoor = typeof _indoorA !== 'undefined' && _indoorA > 0.5; // bajo techo: ni lluvia, ni nubes, ni rayos
        const dl = (S.gen && S.gen.dayLen) || DAY_LEN, ph = alwaysDay ? 0.5 : (S.time % dl) / dl, day = daylight();
        const sa = Math.max(0, Math.min(1, (ph - 0.2) / 0.6)), sunX = Math.cos(Math.PI * sa), elev = Math.sin(Math.PI * sa);
        const SOL = solSombra(), sdx = SOL.dx, sdy = SOL.dy;
        const ty = WX.type, I = WX.int || 0;
        const covT = { clear: 0.34, heat: 0.06, cloudy: 0.62, rain: 0.78, storm: 0.9, snow: 0.7, blizzard: 0.85, fog: 0.5, sandstorm: 0.4, ashfall: 0.72, spores: 0.4 }[ty] ?? 0.3;
        const cov = 0.34 + (covT - 0.34) * I, gloom = Math.max(0, cov - 0.3) * 1.4;
        const sunVis = cave ? 0 : Math.max(0, Math.min(1, (day - 0.12) / 0.4));
        const light = 1 - Math.min(0.85, (R.dark || 0) * 0.95);
        const p = S.player, B = BIOMES[biomeOf(Math.floor(p.x / T), Math.floor(p.y / T))] || {}, key = B.key || '';
        // Pase de efectos
        buildTiles(R.x0, R.y0, R.x1, R.y1);
        gl.useProgram(PFX.p); const u = PFX.u;
        gl.uniform2f(u.uRes, W, H); gl.uniform3f(u.uCam, R.k, R.ox, R.oy); gl.uniform1f(u.uTime, T0);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uTiles, 0);
        gl.uniform2f(u.uTileOrg, tox, toy); gl.uniform2f(u.uTileSize, tw, th);
        gl.uniform2f(u.uSd, sdx, sdy); gl.uniform1f(u.uShLen, 0.55 + (1 - elev) * 1.4);
        const shStr = 0.36 * sunVis * (1 - Math.min(0.8, gloom));
        gl.uniform1f(u.uShStr, 0); gl.uniform1f(u.uTreeStr, 0); // ahora van en el suelo, bajo la flora (render/sombras-suelo.js)
        gl.uniform2f(u.uCloud, cov, cave || indoor || !Q.cloud ? 0 : 0.2 * Math.max(0.25, sunVis));
        { const nowN = performance.now() / 1000, dN = Math.min(0.1, Math.max(0, nowN - (GFX_NUB.t || nowN))), vN = ty === 'blizzard' || ty === 'sandstorm' ? 30 : ty === 'storm' ? 18 : 6; GFX_NUB.t = nowN;
          GFX_NUB.v += (vN - GFX_NUB.v) * Math.min(1, dN * 0.5); GFX_NUB.x = (GFX_NUB.x + GFX_NUB.v * dN) % 3e5; GFX_NUB.y = (GFX_NUB.y + GFX_NUB.v * 0.36 * dN) % 3e5; // la velocidad cambia poco a poco
          gl.uniform2f(u.uWind, GFX_NUB.x, GFX_NUB.y); }
        const rayStr = Q.ray && !cave && !indoor ? 0.07 * sunVis * (0.45 + (1 - elev) * 0.9) * Math.max(0, 1 - gloom * 1.6) : 0;
        gl.uniform1f(u.uRay, rayStr);
        gl.uniform3f(u.uSunCol, 1, 0.78 + elev * 0.17, 0.5 + elev * 0.35);
        gl.uniform1f(u.uWater, cave ? 0.05 : 0.075 * Q.water * (0.35 + 0.65 * sunVis));
        gl.uniform1f(u.uSpark, cave ? 0 : Q.water * (0.25 + 0.55 * sunVis) * (1 - Math.min(0.9, gloom)));
        gl.uniform1f(u.uLava, 1);
        gl.uniform1f(u.uVig, Q.vig ? (cave ? 0.32 : 0.14 + (1 - day) * 0.1) : 0);
        gl.bindVertexArray(vaoFull); gl.drawArrays(gl.TRIANGLES, 0, 3);
        // Partículas de ambiente
        gl.useProgram(PA.p); const a = PA.u; let parts = 0;
        gl.uniform2f(a.uRes, W, H); gl.uniform3f(a.uCam, R.k, R.ox, R.oy); gl.uniform1f(a.uTime, T0); gl.uniform1f(a.uLight, light);
        const spanW = W / R.k + 80, spanH = H / R.k + 80, cx = (W / 2 - R.ox) / R.k, cy = (H / 2 - R.oy) / R.k;
        gl.uniform2f(a.uSpan, spanW, spanH); gl.uniform2f(a.uCen, cx, cy);
        gl.bindVertexArray(vaoA);
        if (OPT.wxScreen !== false && !indoor) for (const l of ambLayers(day, cave, key, Q.amb * Math.min(1.6, (spanW * spanH) / (1000 * 700)) * (OPT.particles ?? 1))) {
          const n = Math.floor(l.n); if (n < 1) continue;
          gl.uniform1f(a.uSeed, l.seed * 13.7); gl.uniform2f(a.uVel, l.vel ? l.vel[0] : 0, l.vel ? l.vel[1] : 0); gl.uniform2f(a.uSize, l.size ? l.size[0] : 1, l.size ? l.size[1] : 1);
          gl.uniform1f(a.uSway, l.sway || 0); gl.uniform1f(a.uBlink, l.blink || 0); gl.uniform1f(a.uSplash, l.splash || 0); gl.uniform1f(a.uRise, l.rise || 0);
          gl.uniform4fv(a.uCol, l.col); gl.uniform4fv(a.uCol2, l.col2 || l.col); gl.uniform1f(a.uMix, l.mix || 0);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); parts += n;
        }
        // Partículas de golpes
        flushQueue();
        if (live && GFX.T > deadAt) { live = 0; head = 0; } // todas apagadas: se vuelve a llenar desde el principio
        if (live) {
          gl.useProgram(PB.p); const b = PB.u;
          gl.uniform2f(b.uRes, W, H); gl.uniform3f(b.uCam, R.k, R.ox, R.oy); gl.uniform1f(b.uTime, T0); gl.uniform1f(b.uLight, light);
          gl.bindVertexArray(vaoB); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, live); parts += live;
        }
        gl.bindVertexArray(null);
        GFX.parts = parts;
        GFX.ms = GFX.ms * 0.9 + (performance.now() - t0) * 0.1;
      };
      gc.addEventListener('webglcontextlost', e => { e.preventDefault(); GFX.err = 'contexto perdido'; GFX.frame = () => { GFX.on = false; gc.style.display = 'none'; }; });
    } catch (e) { console.warn('gfx', e); GFX.err = String(e && e.message || e); }
  }
}
// ---------- Enganches ----------
{ const r0 = render; render = fdt => { r0(fdt); if (GFX.frame) try { GFX.frame(fdt || 0); } catch (e) { console.warn('gfx', e); GFX.frame = null; GFX.on = false; const g = document.getElementById('gfx'); if (g) g.style.display = 'none'; } }; }
{ const a0 = fxAdd; fxAdd = o => (GFX.take && GFX.take(o)) ? o : a0(o); }
{ const b0 = fxBurst; fxBurst = (x, y, n, o) => b0(x, y, GFX.on && GFX.burstMul !== 1 ? Math.max(1, Math.round(n * GFX.burstMul)) : n, o); }
