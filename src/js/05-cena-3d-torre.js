/* ================= CENA 3D ================= */
const sky = $('sky');
let W = 0, H = 0, pulse = 0;
let renderer, scene, camera, THREEOK = typeof THREE !== 'undefined';
let towerG = null, crystal, crystalLight, halo, sunLight, hemi, stars, moonSpr, sunSpr, builtFloors = -1;
let TH = 0, TOWER_GY = 1, ENTR = null; const CRY_Y = 6.4; const FH = 3.6, R0 = 4, TS = 1.5, RT = R0 * TS, MAIN_MAX = 9, STAGE = 5; // v238: a torre é 1,5× maior que o mago (TS) e estica um pouco a cada círculo (TOWER_GY) // o visual muda a cada 5 andares
const famG = {}; // id -> array de modelos
let camYaw = 0.35, camPitch = 0.26, dragState = null, lastDrag = 0;
const ZOOM_MAX = 1.45; // v262: o Vander pediu um pouco menos (era 1,7 na v259, 2,2 na v256, 1,3 antes)
let warCam = 0, camZoom = 0.62, camZoomT = 0.62, shelter = 0, shieldHit = 0, shieldMesh = null;
// v259 (pedido do Vander): castelo de verdade. A torre fica no meio de uma muralha de pedra (WALL_R), com pátio de pedra (PATIO_R),
// casas, lago, jardim e poço dentro dos muros; o escudo (SR) fica do lado de fora e a floresta foi para mais longe, deixando campo para as hordas
const WALL_R = 46, PATIO_R = 12.5;
let SR = 52; let SH = 12; const WALL_H = 6; // raio do escudo e altura
const FOREST_R = 82, FOREST_OUT = 116, FOREST_A = 0, FOREST_SPAN = Math.PI * 2; // anel de floresta em volta da torre, de onde saem os inimigos
try { const z = parseFloat(localStorage.getItem('torre-zoom')); if (z > 0.4 && z < 3) camZoom = camZoomT = Math.min(ZOOM_MAX, z); } catch (e) {}
function setZoom(z) { camZoomT = Math.min(ZOOM_MAX, Math.max(0.45, z)); try { localStorage.setItem('torre-zoom', camZoomT); } catch (e) {} }
const foeLayer = THREEOK ? new THREE.Group() : null;
const boltLayer = THREEOK ? new THREE.Group() : null;
const fxLayer = THREEOK ? new THREE.Group() : null;
const ray = THREEOK ? new THREE.Raycaster() : null;
const C = c => new THREE.Color(c);
const WL = { lit: [], bl: [], mills: [], t: 0, dr: { a: 0 }, m: null, flags: [], smk: [] };
/* ---------- Estilo desenho animado: luz em 3 tons + contorno preto ---------- */
let _grad = null;
if (THREEOK) THREE.ShaderChunk.gradientmap_pars_fragment = THREE.ShaderChunk.gradientmap_pars_fragment.replace('texture2D( gradientMap, coord ).r )', 'texture2D( gradientMap, coord ).rgb )'); // usa a cor da faixa, não só o cinza
function toonGrad() {
  if (_grad) return _grad;
  // rodada 32: faixas coloridas (sombra fria arroxeada, meio-tom, luz morna), jeito de desenho pintado
  const d = new Uint8Array([74, 76, 112, 255, 166, 164, 184, 255, 255, 251, 240, 255]);
  _grad = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); _grad.minFilter = _grad.magFilter = THREE.NearestFilter; _grad.needsUpdate = true; _grad.userData.keep = true; return _grad;
}
function toonMat(o = {}) {
  const q = Object.assign({}, o); delete q.roughness; delete q.metalness; delete q.flatShading;
  if (q.emissiveIntensity != null) q.emissiveIntensity = Math.min(q.emissiveIntensity, 1.3);
  q.gradientMap = toonGrad();
  return new THREE.MeshToonMaterial(q);
}
let _outM = null;
function outlineMat() {
  if (_outM) return _outM;
  _outM = new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { thick: { value: 0.0042 } }]),
    vertexShader: `uniform float thick; attribute vec3 onormal;
      #include <fog_pars_vertex>
      void main(){
        vec4 p = vec4(position, 1.0); vec3 nn = onormal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; nn = mat3(instanceMatrix) * nn;
        #endif
        vec4 mv = modelViewMatrix * p; vec3 n = normalize(normalMatrix * nn);
        // v276: o contorno some junto com a peça encolhida a quase zero (enfeite de Natal não ganho, familiar nascendo); sem isso sobra uma bolinha preta
        vec4 ax = vec4(0.0, 1.0, 0.0, 0.0);
        #ifdef USE_INSTANCING
          ax = instanceMatrix * ax;
        #endif
        mv.xyz += n * thick * min(-mv.z, 60.0) * smoothstep(0.002, 0.02, length((modelViewMatrix * ax).xyz));
        gl_Position = projectionMatrix * mv; vec4 mvPosition = mv;
        #include <fog_vertex>
      }`,
    fragmentShader: `#include <fog_pars_fragment>
      void main(){ gl_FragColor = vec4(0.04, 0.035, 0.07, 1.0);
        #include <fog_fragment>
      }`,
  });
  _outM.userData.keep = true; return _outM;
}
const _flatGeo = { ShapeGeometry: 1, PlaneGeometry: 1, RingGeometry: 1, CircleGeometry: 1 };
function hullGeo(geo) {
  if (geo.userData.hull) return geo.userData.hull;
  const pos = geo.attributes.position, nor = geo.attributes.normal; const map = new Map(); const out = new Float32Array(pos.count * 3);
  const key = i => Math.round(pos.getX(i) * 500) + ',' + Math.round(pos.getY(i) * 500) + ',' + Math.round(pos.getZ(i) * 500);
  for (let i = 0; i < pos.count; i++) { const k = key(i); const v = map.get(k) || [0, 0, 0]; v[0] += nor.getX(i); v[1] += nor.getY(i); v[2] += nor.getZ(i); map.set(k, v); }
  for (let i = 0; i < pos.count; i++) { const v = map.get(key(i)); const l = Math.hypot(v[0], v[1], v[2]) || 1; out[i * 3] = v[0] / l; out[i * 3 + 1] = v[1] / l; out[i * 3 + 2] = v[2] / l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('onormal', new THREE.BufferAttribute(out, 3)); if (geo.index) g.setIndex(geo.index);
  if (geo.userData.keep) g.userData.keep = true;
  geo.userData.hull = g; return g;
}
// contorno: cópia "inflada" do objeto, desenhada só por trás, em preto
function outline(root) {
  const list = []; root.traverse(n => { if (n.isMesh && !n.userData.isHull) list.push(n); });
  for (const m of list) {
    const mt = m.material; if (!mt || Array.isArray(mt) || !mt.isMeshToonMaterial || mt.transparent || mt.side === THREE.DoubleSide || m.userData.noOutline) continue;
    if (_flatGeo[m.geometry.type] || !m.geometry.attributes.normal) continue;
    const h = m.isInstancedMesh ? new THREE.InstancedMesh(hullGeo(m.geometry), outlineMat(), m.count) : new THREE.Mesh(hullGeo(m.geometry), outlineMat());
    if (m.isInstancedMesh) { h.instanceMatrix = m.instanceMatrix; h.frustumCulled = false; }
    h.userData.isHull = true; h.raycast = () => {}; m.add(h);
  }
  return root;
}
function std(color, o = {}) { return toonMat(Object.assign({ color, roughness: 0.75, metalness: 0.05, flatShading: true }, o)); }
function glow(color, k = 1.4) { return toonMat({ color, emissive: color, emissiveIntensity: k, roughness: 0.4, flatShading: true }); }
function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }
const _texCache = new Map();
function spriteTex(inner, outer) {
  const key = inner + '|' + outer; if (_texCache.has(key)) return _texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(0.35, outer); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(c); tx.userData.keep = true; _texCache.set(key, tx); return tx;
}
// musgo no topo das pedras (rodada 33): faces viradas para cima ganham musgo com borda ondulada e traço escuro
function mossy(mat, moss = '#3c5e32', thr = 0.6) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.mossCol = { value: new THREE.Color(moss) }; sh.uniforms.mossThr = { value: thr };
    sh.vertexShader = 'varying float vMossY; varying vec3 vMossP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 mM = modelMatrix;
      #ifdef USE_INSTANCING
        mM = modelMatrix * instanceMatrix;
      #endif
      vMossY = normalize((mM * vec4(objectNormal, 0.0)).xyz).y; vMossP = (mM * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = 'uniform vec3 mossCol; uniform float mossThr; varying float vMossY; varying vec3 vMossP;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float mw = mossThr + 0.12 * sin(vMossP.x * 3.1 + vMossP.z * 2.3) * sin(vMossP.z * 4.7 - vMossP.x * 1.3) + 0.06 * sin(vMossP.y * 6.0);
      float mo = step(mw, vMossY), me = step(mw - 0.07, vMossY) - mo;
      diffuseColor.rgb = mix(diffuseColor.rgb, mossCol, mo);
      diffuseColor.rgb *= 1.0 - me * 0.55;`);
  };
  mat.customProgramCacheKey = () => 'moss' + thr; return mat;
}
// v77: grama e flores balançam ao vento (ondas que correm na direção do WIND) e se abrem para fora quando o cristal pulsa (toque = sopro de mana); tudo no shader, sem custo de CPU
const SWAY = { t: { value: 0 }, p: { value: 0 }, g: { value: 0 } };
// v142: copas da mata balançam pela altura no mundo (os 3 cones de cada pinheiro andam juntos); swG = rajada de vento
const TREE_SWAY_GLSL = () => `
      float ts_h = max(tsW.y - 1.2, 0.0) * 0.05;
      float ts_ph = dot(tsI.xz, vec2(${WIND[0]}, ${WIND[1]})) * 0.07 - swT * 1.3;
      float ts_w = (0.55 * sin(ts_ph) + 0.22 * sin(ts_ph * 2.7 + tsI.z * 0.3)) * (0.6 + 1.8 * swG * (0.5 + 0.5 * sin(ts_ph * 0.5 + swT)));
      tsW.xz += vec2(${WIND[0]}, ${WIND[1]}) * ts_w * ts_h * 3.0;`;
function treeSway(mat) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.swT = SWAY.t; sh.uniforms.swG = SWAY.g; sh.uniforms.snK = SNOW.k;
    sh.fragmentShader = 'uniform float snK;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if (snK > 0.001) { float snL = dot(diffuseColor.rgb, vec3(0.333)); float snP = smoothstep(0.1, 0.22, snL + 0.08 * sin(vUv.x * 40.0) ); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.95, 1.0), snK * mix(0.25, 0.92, snP) * smoothstep(0.15, 0.6, 1.0 - vUv.y)); }`);
    sh.vertexShader = 'uniform float swT; uniform float swG;\n' + sh.vertexShader.replace('#include <project_vertex>', `vec4 tsW = vec4(transformed, 1.0); vec3 tsI = vec3(0.0);
      #ifdef USE_INSTANCING
        tsW = instanceMatrix * tsW; tsI = instanceMatrix[3].xyz;
      #endif
      ${TREE_SWAY_GLSL()}
      vec4 mvPosition = modelViewMatrix * tsW; gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => 'treesway'; return mat;
}
let _outTree = null;
function outlineTreeMat() {
  if (_outTree) return _outTree; const b = outlineMat();
  _outTree = new THREE.ShaderMaterial({ side: THREE.BackSide, fog: true, uniforms: Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { thick: { value: 0.0042 } }]), { swT: SWAY.t, swG: SWAY.g }),
    vertexShader: b.vertexShader.replace('uniform float thick;', 'uniform float thick; uniform float swT; uniform float swG;').replace('p = instanceMatrix * p; nn = mat3(instanceMatrix) * nn;', `p = instanceMatrix * p; nn = mat3(instanceMatrix) * nn; { vec4 tsW = p; vec3 tsI = instanceMatrix[3].xyz; ${TREE_SWAY_GLSL()} p = tsW; }`),
    fragmentShader: b.fragmentShader });
  _outTree.userData.keep = true; return _outTree;
}
function swaying(mat, k = 1, base = 0) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.swT = SWAY.t; sh.uniforms.swP = SWAY.p;
    sh.vertexShader = 'uniform float swT; uniform float swP;\n' + sh.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        vec3 ip = instanceMatrix[3].xyz;
      #else
        vec3 ip = vec3(0.0);
      #endif
      float sh_h = max(transformed.y, 0.0) * ${k.toFixed(2)} + ${base.toFixed(2)};
      float sh_ph = dot(ip.xz, vec2(${WIND[0]}, ${WIND[1]})) * 0.22 - swT * 1.9;
      float sh_g = 0.55 + 0.45 * sin(swT * 0.37 + ip.x * 0.04);
      float sh_w = (0.35 * sin(sh_ph) + 0.15 * sin(sh_ph * 2.3 + ip.z)) * sh_g;
      float sh_r = length(ip.xz) + 0.001;
      float sh_b = swP * exp(-sh_r * 0.045) * 0.9;
      mvPosition.xz += (vec2(${WIND[0]}, ${WIND[1]}) * sh_w + ip.xz / sh_r * sh_b) * sh_h;
      mvPosition.y -= sh_b * sh_h * 0.25;
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => 'sway' + k + '_' + base; return mat;
}
// brilho em estrela (cristal e gemas): sprite de 4 pontas que pisca
let _starTex = null;
function starTex() {
  if (_starTex) return _starTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(220,255,250,0.6)'); gr.addColorStop(1, 'rgba(160,255,240,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(32, 0); g.quadraticCurveTo(35, 29, 64, 32); g.quadraticCurveTo(35, 35, 32, 64); g.quadraticCurveTo(29, 35, 0, 32); g.quadraticCurveTo(29, 29, 32, 0); g.fill();
  _starTex = new THREE.CanvasTexture(c); _starTex.userData.keep = true; return _starTex;
}
function glowSprite(inner, outer, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(inner, outer), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1); return s;
}
// texturas da torre (v50, nível 3 "Relevo" escolhido pelo Vander): pedras pintadas à mão + mapa de relevo
// ===== Níveis de textura da torre (0 a 4), tudo desenhado no navegador =====
// 0 liso (cores chapadas) · 1 atual (v49) · 2 pintado · 3 relevo · 4 máximo
// Cada pedra é uma "caixa arredondada" com borda torta (ruído), tons em faixas, contorno de tinta.
// Do nível 3 em diante sai também um mapa de relevo (normal map) que a luz do desenho usa.
const TEXLV = {
  names: ['Liso', 'Atual', 'Pintado', 'Relevo', 'Máximo'],
  cfg: [
    null, null,
    { W: 1024, rows: 6, warp: 2.5, moss: 0.10, normal: 0, ao: 0, stains: 0, speck: 0, hatch: 0, ivy: 0, roof: 1, chips: 1 },
    { W: 1024, rows: 6, warp: 3, moss: 0.16, normal: 2.2, ao: 1, stains: 1, speck: 0, hatch: 0, ivy: 0, roof: 1, chips: 1 },
    { W: 2048, rows: 7, warp: 3.5, moss: 0.2, normal: 3, ao: 1, stains: 1, speck: 1, hatch: 1, ivy: 1, roof: 1, chips: 1 },
  ],
};
function _rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
// ruído de valor que repete nas bordas (sem costura), com várias oitavas
function _noise(seed, PX, PY) {
  const N = 256, perm = new Uint8Array(N * 2), r = _rng(seed); const vals = new Float32Array(N);
  for (let i = 0; i < N; i++) { perm[i] = i; vals[i] = r(); }
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < N; i++) perm[i + N] = perm[i];
  const h = (x, y) => vals[perm[(perm[x & 255] + y) & 255]];
  const sm = t => t * t * (3 - 2 * t);
  const one = (x, y, px, py) => { const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi);
    const x0 = ((xi % px) + px) % px, y0 = ((yi % py) + py) % py, x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
    const a = h(x0, y0), b = h(x1, y0), c = h(x0, y1), d = h(x1, y1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  // u, v em 0..1; oct oitavas
  return (u, v, oct = 3) => { let s = 0, amp = 0.5, f = 1, tot = 0; for (let o = 0; o < oct; o++) { s += amp * one(u * PX * f, v * PY * f, PX * f, PY * f); tot += amp; amp *= 0.5; f *= 2; } return s / tot; };
}
const _RUNES = ['M4 0 L4 12 M4 4 L9 0 M4 4 L9 8', 'M0 12 L5 0 L10 12 M2 7 L8 7', 'M5 0 L5 12 M5 6 L0 2 M5 6 L10 2', 'M0 0 L10 12 M10 0 L0 12', 'M2 0 L2 12 M2 0 L8 4 L2 8'];
// pinta uma parede de pedras. o: { W, H, rows, minW, maxW, base:[r,g,b], seed, ...cfg }
function paintStones(o) {
  const W = o.W, H = o.H, k = W / 512; // k: escala em relação à textura de 512 px
  const r = _rng(o.seed || 7), nz = _noise((o.seed || 7) + 11, 8, 4 * H / W * 2), nz2 = _noise((o.seed || 7) + 23, 16, 8 * H / W * 2), nzw = _noise((o.seed || 7) + 5, 24, 12 * H / W * 2);
  // 1) onde fica cada pedra
  const rows = o.rows, bh = H / rows, stones = [], table = [];
  for (let row = 0; row < rows; row++) {
    const t = new Int32Array(W).fill(-1); table.push(t);
    let x = (row % 2) * -32 * k - r() * 10 * k; const xs = x; const ws = [];
    while (x < xs + W) { let w = (o.fixedW || (o.minW + r() * (o.maxW - o.minW))) * k; if (x + w > xs + W - 20 * k && x + w < xs + W + 20 * k) w = xs + W - x; if (x + w > xs + W) w = xs + W - x; ws.push([x, w]); x += w; }
    for (const [x0, w] of ws) {
      const v = 0.82 + r() * 0.3, warm = r() < 0.18 ? 10 : 0, id = stones.length;
      stones.push({ x0, w, y0: row * bh, h: bh, tone: [o.base[0] * v + warm, o.base[1] * v + warm * 0.5, o.base[2] * v], moss: r() < o.moss * 2.2, chip: r() });
      for (let X = Math.floor(x0); X < x0 + w; X++) t[((X % W) + W) % W] = id;
    }
  }
  // 2) cor e altura pixel a pixel
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const img = g.createImageData(W, H), D = img.data, HT = new Float32Array(W * H);
  const ink = [13, 11, 26], mort = [28, 32, 56], rad = 6 * k, mossC = [[112, 146, 92], [80, 114, 72], [52, 80, 58]];
  for (let py = 0; py < H; py++) {
    const v = py / H;
    for (let px = 0; px < W; px++) {
      const u = px / W, i = (py * W + px) * 4;
      // borda torta: desloca a amostra com ruído
      const wx = px + (nzw(u, v, 2) - 0.5) * 2 * o.warp * k, wy = py + (nzw(u + 0.37, v + 0.61, 2) - 0.5) * 2 * o.warp * k;
      const row = Math.min(rows - 1, Math.max(0, Math.floor(wy / bh))), id = table[row][((Math.round(wx) % W) + W) % W];
      const n1 = nz(u, v, 3), n2 = nz2(u, v, 2);
      let R = mort[0] * (0.85 + n2 * 0.3), G = mort[1] * (0.85 + n2 * 0.3), B = mort[2] * (0.85 + n2 * 0.3), h = 0;
      if (id >= 0) {
        const s = stones[id]; let lx = wx - s.x0; if (lx < -W / 2) lx += W; if (lx > W / 2) lx -= W;
        const hw = s.w / 2 - 2 * k, hh = s.h / 2 - 2 * k, qx = Math.abs(lx - s.w / 2) - (hw - rad), qy = Math.abs(wy - s.y0 - s.h / 2) - (hh - rad);
        const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad; // < 0 dentro da pedra
        const lw = (1.6 + n2 * 1.6) * k; // contorno com espessura que varia (traço à mão)
        if (sd < 0) {
          const fy = (wy - s.y0) / s.h + (n1 - 0.5) * 0.22; // faixa de luz ondulada
          const vv = 0.9 + (n1 - 0.5) * 0.28; let [sr, sg, sb] = s.tone; sr *= vv; sg *= vv; sb *= vv;
          let band = fy < 0.27 ? 1 : fy > 0.72 ? -1 : 0;
          if (-sd < 3.5 * k && wy - s.y0 < s.h * 0.4) band = 2; // brilho na borda de cima
          if (band === 2) { sr += (255 - sr) * 0.26; sg += (255 - sg) * 0.26; sb += (255 - sb) * 0.26; }
          else if (band === 1) { sr += (255 - sr) * 0.13; sg += (255 - sg) * 0.13; sb += (255 - sb) * 0.13; }
          else if (band === -1) { sr *= 0.76; sg *= 0.76; sb *= 0.8; if (o.hatch && ((px + py) % Math.round(7 * k)) < 1.2 * k) { sr *= 0.78; sg *= 0.78; sb *= 0.82; } }
          if (o.speck) { const sp = nz2(u * 7, v * 7, 1); if (sp > 0.8) { sr *= 1.12; sg *= 1.12; sb *= 1.1; } else if (sp < 0.16) { sr *= 0.86; sg *= 0.86; sb *= 0.9; } }
          // lascas nos cantos
          if (o.chips && s.chip < 0.35 && lx > s.w - 14 * k && wy - s.y0 < 12 * k && n2 > 0.55) { sr *= 0.6; sg *= 0.6; sb *= 0.66; }
          // musgo no alto de algumas pedras
          if (o.moss && s.moss) { const m = nz(u * 3 + 0.2, v * 3, 3) + (0.45 - (wy - s.y0) / s.h) * 0.9; if (m > 0.72) { const mc = m > 0.86 ? mossC[0] : m > 0.76 ? mossC[1] : mossC[2]; sr = mc[0] * vv; sg = mc[1] * vv; sb = mc[2] * vv; h += 0.25; } }
          R = sr; G = sg; B = sb;
          h += Math.pow(Math.min(1, -sd / (9 * k)), 0.6) + (n1 - 0.5) * 0.3;
          if (sd > -lw) { R = ink[0]; G = ink[1]; B = ink[2]; h *= 0.5; }
        } else if (sd < lw * 0.6) { R = ink[0]; G = ink[1]; B = ink[2]; }
      } else if (o.moss && nz(u * 3 + 0.2, v * 3, 3) > 0.74) { R = mossC[2][0]; G = mossC[2][1]; B = mossC[2][2]; }
      // escorridos de chuva (faixas verticais escuras que vêm de cima)
      if (o.stains) { const st = nz(u * 6, 0.13, 2); if (st > 0.66) { const f = 1 - Math.min(1, (st - 0.66) * 3) * 0.22 * (1 - v * 0.7); R *= f; G *= f; B *= f; } }
      // fuligem embaixo de cada andar (perto da borda de baixo)
      if (o.ao && v > 0.84) { const f = 1 - (v - 0.84) / 0.16 * 0.32; R *= f; G *= f; B *= f; }
      D[i] = R; D[i + 1] = G; D[i + 2] = B; D[i + 3] = 255; HT[py * W + px] = h;
    }
  }
  g.putImageData(img, 0, 0);
  // 3) rachaduras, runas e hera desenhadas por cima (e marcadas na máscara de altura)
  const e = document.createElement('canvas'); e.width = W; e.height = H; const ge = e.getContext('2d'); ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  const mk = document.createElement('canvas'); mk.width = W; mk.height = H; const gm = mk.getContext('2d'); gm.fillStyle = '#808080'; gm.fillRect(0, 0, W, H);
  for (const s of stones) {
    if (r() < 0.24) { const cx = s.x0 + 8 * k + r() * (s.w - 16 * k), cy = s.y0 + 6 * k; let px = cx, py = cy; const pts = [[px, py]];
      for (let q = 0; q < 5; q++) { px += (r() - 0.5) * 11 * k; py += (4 + r() * 5) * k; pts.push([px, Math.min(py, s.y0 + s.h - 5 * k)]); }
      for (const [ctx, col, lw] of [[g, '#0d0b1a', 1.7 * k], [gm, '#000', 3 * k]]) { ctx.beginPath(); pts.forEach(([a, b], j) => j ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.stroke(); }
      if (k >= 2) { g.beginPath(); pts.forEach(([a, b], j) => j ? g.lineTo(a + 2, b) : g.moveTo(a + 2, b)); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,0.25)'; g.stroke(); } }
    if (o.runes !== false && r() < 0.09 && s.x0 > 10 && s.x0 + s.w < W - 10) {
      const p = new Path2D(_RUNES[Math.floor(r() * _RUNES.length)]), sc = 2 * s.h / 42.67, ox = s.x0 + s.w / 2 - 5 * sc, oy = s.y0 + s.h / 2 - 6 * sc;
      for (const [ctx, col, lw] of [[g, '#0d0b1a', 5], [g, '#7fe3d4', 2.4], [ge, '#7fe3d4', 3.4], [gm, '#000', 5]]) { ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = lw / 2; ctx.strokeStyle = col; ctx.stroke(p); ctx.restore(); }
    }
  }
  if (o.ivy) { // hera pendurada embaixo da borda de cada andar
    for (let q = 0; q < 2; q++) {
      let x = (q + 0.2 + r() * 0.5) / 2 * W, y = 0; const len = H * (0.35 + r() * 0.35); const pts = [];
      while (y < len) { pts.push([x, y]); x += (r() - 0.5) * 18 * k; y += 10 * k; }
      g.beginPath(); pts.forEach(([a, b], j) => j ? g.lineTo(a, b) : g.moveTo(a, b)); g.lineWidth = 3 * k; g.strokeStyle = '#2c3a24'; g.stroke();
      for (const [a, b] of pts) for (const sgn of [-1, 1]) { if (r() < 0.25) continue;
        const lx = a + sgn * (6 + r() * 6) * k, ly = b + r() * 6 * k, rw = (7 + r() * 4) * k, rh = (5 + r() * 3) * k, rot = sgn * (0.5 + r() * 0.6);
        for (const [ctx, fill, st] of [[g, r() < 0.5 ? '#4f8a3f' : '#6aa64c', '#0d0b1a'], [gm, '#fff', null]]) { ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot); ctx.beginPath(); ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); if (st) { ctx.lineWidth = 1.6 * k; ctx.strokeStyle = st; ctx.stroke(); ctx.beginPath(); ctx.ellipse(-rw * 0.2, -rh * 0.3, rw * 0.45, rh * 0.25, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill(); } ctx.restore(); }
      }
    }
  }
  // 4) mapa de relevo a partir da altura (Sobel, repetindo nas bordas)
  let nrm = null;
  if (o.normal) {
    const md = gm.getImageData(0, 0, W, H).data; for (let j = 0; j < W * H; j++) HT[j] += (md[j * 4] - 128) / 128 * 0.7;
    const nc = document.createElement('canvas'); nc.width = W; nc.height = H; const gn = nc.getContext('2d'), ni = gn.createImageData(W, H), N = ni.data, s = o.normal * k * 0.6;
    const at = (x, y) => HT[((y + H) % H) * W + ((x + W) % W)];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
      let nx = -dx * s, ny = dy * s, nzv = 1; const l = Math.hypot(nx, ny, nzv); nx /= l; ny /= l; nzv /= l; const j = (y * W + x) * 4;
      N[j] = (nx * 0.5 + 0.5) * 255; N[j + 1] = (ny * 0.5 + 0.5) * 255; N[j + 2] = (nzv * 0.5 + 0.5) * 255; N[j + 3] = 255;
    }
    gn.putImageData(ni, 0, 0); nrm = nc;
  }
  return { color: c, glow: e, normal: nrm };
}
// grama desenhada (rodada 31): manchas claras/escuras, tufos com traço escuro e pedrinhas; repete sem costura
const GRASS_AVG = [74, 98, 72];
let _grassCv = null;
function grassCanvas() {
  if (_grassCv) return _grassCv;
  const W = 512, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), r = _rng(61), nz = _noise(62, 2, 2), nz2 = _noise(63, 12, 12);
  const img = g.createImageData(W, W), d = img.data;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const n = nz(x / W, y / W, 3), m = nz2(x / W, y / W, 2), k = (y * W + x) * 4;
    const v = 0.86 + (n - 0.5) * 0.28 + (m - 0.5) * 0.06, band = n > 0.62 ? 1.05 : n < 0.36 ? 0.95 : 1; // faixas chapadas, jeito de desenho
    d[k] = GRASS_AVG[0] * v * band * (n > 0.6 ? 1.08 : 1); d[k + 1] = GRASS_AVG[1] * v * band; d[k + 2] = GRASS_AVG[2] * v * band * (n < 0.38 ? 1.12 : 1); d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const wrap = (x, y, fn) => { for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { const X = x + ox, Y = y + oy; if (X > -30 && X < W + 30 && Y > -30 && Y < W + 30) fn(X, Y); } };
  for (let i = 0; i < 70; i++) { // pedrinhas e terra
    const x = r() * W, y = r() * W, rw = 2 + r() * 4;
    wrap(x, y, (X, Y) => { g.fillStyle = r() < 0.5 ? 'rgba(120,118,130,0.9)' : 'rgba(96,78,58,0.8)'; g.beginPath(); g.ellipse(X, Y, rw, rw * 0.65, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(14,18,14,0.8)'; g.lineWidth = 1.2; g.stroke(); });
  }
  for (let i = 0; i < 300; i++) { // tufos de 3 a 5 folhas
    const x = r() * W, y = r() * W, n = 3 + Math.floor(r() * 3), hgt = 7 + r() * 9, light = r() < 0.7, sh = 0.85 + r() * 0.35;
    const col = light ? `rgb(${Math.round(104 * sh)},${Math.round(150 * sh)},${Math.round(86 * sh)})` : `rgb(${Math.round(48 * sh)},${Math.round(70 * sh)},${Math.round(52 * sh)})`;
    const blades = []; for (let b = 0; b < n; b++) blades.push([(b - (n - 1) / 2) * 2.4 + (r() - 0.5) * 1.5, (b - (n - 1) / 2) * 0.35 + (r() - 0.5) * 0.3, hgt * (0.7 + r() * 0.4)]);
    wrap(x, y, (X, Y) => { for (const [ox, ang, h] of blades) {
      const tx = X + ox + Math.sin(ang) * h, ty = Y - Math.cos(ang) * h;
      g.beginPath(); g.moveTo(X + ox - 1.6, Y); g.quadraticCurveTo(X + ox, Y - h * 0.5, tx, ty); g.quadraticCurveTo(X + ox + 0.4, Y - h * 0.45, X + ox + 1.6, Y); g.closePath();
      g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(12,20,12,0.75)'; g.lineWidth = 1; g.stroke();
    } });
  }
  return (_grassCv = c);
}
// material de chão com a grama: cor final ≈ cor pedida (a textura é multiplicada por cor/média)
// v143: texturas pintadas à mão (canvas) para a mata e o calçamento em volta da torre
// pinheiro: 2 camadas de galhos por cone, borda serrilhada escura, pontas claras e risquinhos de agulhas; branco = cor do material
// v157: tecido do manto em tons de cinza (a cor vem do material e das roupas do guarda-roupa): dobras, estrelinhas bordadas e barra com runas
const ROBE_K = 1 / 0.86;
function robeCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#dbdbdb'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9; i++) { const x = i * 256 / 9 + 6; const gr = g.createLinearGradient(x - 10, 0, x + 18, 0); gr.addColorStop(0, 'rgba(160,160,160,0)'); gr.addColorStop(0.35, 'rgba(160,160,160,.75)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - 10, 0, 28, 256); }
  const star = (x, y, r) => { g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? r * 0.32 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
  g.fillStyle = '#ffffff'; let sd = 7; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  g.strokeStyle = '#a8a8a8'; g.lineWidth = 2; const st2 = (x, y, r) => { star(x, y, r); g.stroke(); };
  for (let i = 0; i < 11; i++) { const x = (i + 0.5) * 256 / 11 + (rnd() - 0.5) * 10, y = 20 + rnd() * 140, r = 8 + rnd() * 6; st2(x, y, r); if (x < 16) st2(x + 256, y, r); if (x > 240) st2(x - 256, y, r); }
  g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 50; i++) { g.beginPath(); g.arc(rnd() * 256, 10 + rnd() * 190, 1.2, 0, 7); g.fill(); }
  // barra: faixa clara com runas em traço escuro e uma linha dourada (clara) em cima
  g.fillStyle = '#ffffff'; g.fillRect(0, 190, 256, 66); g.fillStyle = '#9a9a9a'; g.fillRect(0, 188, 256, 4); g.fillRect(0, 232, 256, 3);
  g.strokeStyle = '#8a8a8a'; g.lineWidth = 2.4; g.lineCap = 'round';
  g.lineWidth = 3.2; for (let i = 0; i < 8; i++) { const x = 16 + i * 32, y = 210; g.save(); g.translate(x, y); g.beginPath(); const k = i % 4;
    if (k === 0) { g.moveTo(0, -10); g.lineTo(0, 10); g.moveTo(0, -4); g.lineTo(7, -10); } else if (k === 1) { g.moveTo(-6, -10); g.lineTo(0, 10); g.lineTo(6, -10); } else if (k === 2) { g.moveTo(-6, 10); g.lineTo(-6, -10); g.lineTo(6, 0); g.lineTo(-6, 0); } else { g.moveTo(0, -10); g.lineTo(6, 0); g.lineTo(0, 10); g.lineTo(-6, 0); g.closePath(); }
    g.stroke(); g.restore(); }
  return c;
}
function pineCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (const [y0, y1] of [[0, 128], [128, 256]]) {
    const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(0,0,0,0.22)'); gr.addColorStop(0.75, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, y0, 256, y1 - y0);
    // agulhas
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2;
    for (let i = 0; i < 70; i++) { const x = rnd() * 256, y = y0 + 25 + rnd() * (y1 - y0 - 45); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 8, y + 9); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 50; i++) { const x = rnd() * 256, y = y0 + 15 + rnd() * (y1 - y0 - 35); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 8, y + 8); g.stroke(); }
    // borda serrilhada da camada (embaixo): faixa clara das pontas + traço escuro
    const n = 16, w = 256 / n; g.beginPath(); g.moveTo(0, y1 - 26);
    for (let i = 0; i < n; i++) { g.lineTo(i * w + w / 2, y1 - 6); g.lineTo((i + 1) * w, y1 - 26); }
    g.lineTo(256, y1); g.lineTo(0, y1); g.closePath(); g.fillStyle = 'rgba(255,255,255,0.0)'; g.fill();
    g.beginPath(); g.moveTo(0, y1 - 34); for (let i = 0; i < n; i++) { g.lineTo(i * w + w / 2, y1 - 14); g.lineTo((i + 1) * w, y1 - 34); }
    g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 5; g.stroke();
    g.beginPath(); g.moveTo(0, y1 - 26); for (let i = 0; i < n; i++) { g.lineTo(i * w + w / 2, y1 - 6); g.lineTo((i + 1) * w, y1 - 26); }
    g.strokeStyle = 'rgba(10,20,15,0.75)'; g.lineWidth = 4; g.stroke();
  }
  return c;
}
function barkCanvas() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 128);
  let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 14; i++) { const x = rnd() * 64; g.strokeStyle = `rgba(0,0,0,${0.25 + rnd() * 0.3})`; g.lineWidth = 2 + rnd() * 3; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, 40, x - 6, 80, x + 2, 128); g.stroke(); }
  for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(rnd() * 60, rnd() * 124, 3, 8); }
  return c;
}
// calçamento: pedras irregulares com rejunte escuro (quadrado que se repete)
function cobbleCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#2a2d3c'; g.fillRect(0, 0, 256, 256);
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const N = 6, w = 256 / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const cx = (i + 0.5 + (j % 2) * 0.5) * w, cy = (j + 0.5) * w, k = 0.85 + rnd() * 0.3;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
      g.beginPath(); for (let a = 0; a < 8; a++) { const an = a / 8 * Math.PI * 2, r = w * (0.4 + 0.06 * Math.sin(a * 2.3 + i + j)); const px = cx + ox + Math.cos(an) * r, py = cy + oy + Math.sin(an) * r * 0.92; a ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.closePath(); const v = Math.round(200 * k); g.fillStyle = `rgb(${v},${v},${Math.round(v * 1.06)})`; g.fill(); g.strokeStyle = '#0a0b12'; g.lineWidth = 3; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(cx + ox - w * 0.1, cy + oy - w * 0.12, w * 0.18, w * 0.09, -0.4, 0, Math.PI * 2); g.fill();
    }
  }
  return c;
}
const _gpos = (a, r) => `vec2(${(Math.sin(a) * r).toFixed(2)}, ${(Math.cos(a) * r).toFixed(2)})`;
const GROUND_GLSL = `
float gSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float gN(vec2 p) { return sin(p.x * 0.11 + sin(p.y * 0.07) * 2.0) * sin(p.y * 0.13 + sin(p.x * 0.05) * 2.4); }
void groundPaint(inout vec3 c, vec2 p) {
  float r = length(p), n = gN(p), n2 = gN(p * 2.7 + 13.0);
  c *= 0.9 + 0.12 * n + 0.05 * n2;
  c = mix(c, c * vec3(1.12, 1.1, 0.8), smoothstep(0.45, 0.9, n2) * 0.5);
  float w = sin(p.x * 0.8 + p.y * 0.3) * 0.22 + sin(p.y * 1.1 - p.x * 0.4) * 0.18;
  float d = min(gSeg(p, ${_gpos(-2.35, PATIO_R)}, ${_gpos(-2.35, 25)}) + (1.0 - gTr.z) * 99.0, gSeg(p, ${_gpos(-0.9, PATIO_R)}, ${_gpos(-0.9, 27.2)}) + (1.0 - gTr.y) * 99.0);
  d = min(d, gSeg(p, ${_gpos(0.9, PATIO_R)}, ${_gpos(0.9, 23.5)}) + (1.0 - gTr.x) * 99.0); // gTr: jardim, poço e lago liberados pela Expansão do Castelo // v259: trilhas do pátio até o lago, o poço e o jardim
  d += w; float m = smoothstep(1.35, 0.85, d), e = smoothstep(1.9, 1.35, d) - m;
  float lum = dot(c, vec3(0.333));
  vec3 dirt = vec3(0.62, 0.47, 0.31) * (0.75 + 0.5 * lum) * (0.92 + 0.1 * n2);
  float peb = step(0.93, fract(sin(dot(floor(p * 3.0), vec2(12.9898, 78.233))) * 43758.5453));
  dirt = mix(dirt, vec3(0.78, 0.74, 0.68), peb * 0.6);
  c = mix(c, c * 0.78, e * 0.7);
  c = mix(c, dirt, m * 0.92 * smoothstep(5.5, 7.5, r));
}`;
const GTR = { value: THREEOK ? new THREE.Vector3(1, 1, 1) : null }; // v259: quais trilhas de terra aparecem
function grassMat(hex, span) {
  const t = _tex(grassCanvas(), span / 12, span / 12); t.anisotropy = 2; const col = new THREE.Color(hex);
  col.setRGB(Math.min(1, col.r * 255 / GRASS_AVG[0] / 0.86), Math.min(1, col.g * 255 / GRASS_AVG[1] / 0.86), Math.min(1, col.b * 255 / GRASS_AVG[2] / 0.86));
  const m = std(col, { map: t, flatShading: false });
  m.onBeforeCompile = sh => { sh.uniforms.snK = SNOW.k; sh.uniforms.gTr = GTR;
    // v169: chão com manchas grandes (quebra a repetição), trevos mais claros e trilhas de terra batida da torre até o lago, o jardim e o poço
    sh.vertexShader = 'varying vec2 vGw;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vGw = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = 'uniform float snK; uniform vec3 gTr; varying vec2 vGw;\n' + GROUND_GLSL + '\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    groundPaint(diffuseColor.rgb, vGw);
    if (snK > 0.001) { float snL = dot(diffuseColor.rgb, vec3(0.333)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.86, 0.96) * (0.82 + 0.9 * snL), snK * 0.85); }`); };
  m.customProgramCacheKey = () => 'grasssnow2'; return m;
}
function _tex(cv, rx, ry, srgb) { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; if (srgb === false) t.encoding = THREE.LinearEncoding; return t; }
// devolve as texturas de um nível (2 a 4) e quanto tempo levou para desenhar
function towerTexLevel(L) {
  const cf = TEXLV.cfg[L]; if (!cf) return null; const t0 = performance.now();
  const st = paintStones(Object.assign({ H: cf.W / 2, minW: 46, maxW: 80, base: [78, 86, 122], seed: 7 }, cf));
  const tr = paintStones(Object.assign({}, cf, { W: cf.W / 2, H: cf.W / 8, rows: 1, fixedW: 64 * 2, base: [80, 88, 126], seed: 3, moss: cf.moss * 0.6, ivy: 0, runes: false, stains: 0, ao: 0 }));
  const rf = cf.roof ? paintStones(Object.assign({}, cf, { W: cf.W / 4, H: cf.W / 4, rows: 2, fixedW: 300, base: [86, 72, 124], seed: 9, moss: cf.moss, ivy: 0, runes: false, stains: 0, ao: 0, hatch: 0 })) : null;
  const out = {
    stone: { map: _tex(st.color, 3, 1), glow: _tex(st.glow, 3, 1), normal: st.normal ? _tex(st.normal, 3, 1, false) : null },
    trim: { map: _tex(tr.color, 8, 1), normal: tr.normal ? _tex(tr.normal, 8, 1, false) : null },
    roof: rf ? { map: _tex(rf.color, 1, 1), normal: rf.normal ? _tex(rf.normal, 1, 1, false) : null } : null,
  };
  out.ms = Math.round(performance.now() - t0);
  return out;
}
function archShape(w, h) { const s = new THREE.Shape(); s.moveTo(-w/2, 0); s.lineTo(-w/2, h - w/2); s.absarc(0, h - w/2, w/2, Math.PI, 0, true); s.lineTo(w/2, 0); s.lineTo(-w/2, 0); return s; }

let MAT = {};
function initScene() {
  renderer = new THREE.WebGLRenderer({ canvas: sky, antialias: GFX.q !== 'leve' });
  renderer.setPixelRatio(gfxPR());
  renderer.powerPreference = 'high-performance';
  renderer.shadowMap.enabled = false;
  scene = new THREE.Scene(); scene.background = C('#0b0f22');
  camera = new THREE.PerspectiveCamera(42, 1, 0.5, 900);
  const TT = towerTexLevel(3);
  MAT = {
    stone: std('#ffffff', { map: TT.stone.map, normalMap: TT.stone.normal, emissiveMap: TT.stone.glow, emissive: '#ffffff', emissiveIntensity: 0.9, flatShading: false, roughness: 0.9 }),
    trim: std('#ffffff', { map: TT.trim.map, normalMap: TT.trim.normal }), merlon: std('#ffffff', { map: TT.roof.map, normalMap: TT.roof.normal }), trimPlain: std('#4a5277'), roof: std('#4b3f6e'), door: std('#120f1c'),
    win: toonMat({ color: '#f2b45a', emissive: '#f2b45a', emissiveIntensity: 1.2, side: THREE.DoubleSide }),
  };
  Object.values(MAT).forEach(m => { m.userData.keep = true; });
  hemi = new THREE.HemisphereLight('#9fb6ff', '#1a2030', 0.65); scene.add(hemi);
  sunLight = new THREE.DirectionalLight('#ffffff', 1.2); sunLight.castShadow = false;
  sunLight.shadow.mapSize.set(1024, 1024); Object.assign(sunLight.shadow.camera, { left: -26, right: 26, top: 30, bottom: -16, near: 1, far: 140 });
  scene.add(sunLight); scene.add(sunLight.target);
  // chão
  const ground = new THREE.Mesh(new THREE.CircleGeometry(WORLD_R, 72), grassMat('#24332c', WORLD_R * 2)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const path = new THREE.Mesh(new THREE.RingGeometry(RT * 1.18 + 0.3, RT * 1.18 + 1.8, 48), std('#6f7288', { map: _tex(cobbleCanvas(), 3.2, 3.2) })); path.rotation.x = -Math.PI / 2; path.position.y = 0.14; layerFix(path.material, 3); path.receiveShadow = true; scene.add(path);
  // árvores e pedras
  buildForest();
  buildEntrance(); buildCastle(CASTLE_LV[castleLv()].R); CASTLE.gtr = GTR;
  // pedras: uma InstancedMesh só (antes eram 30 peças, ~60 draw calls com contorno)
  { const rockG = new THREE.DodecahedronGeometry(0.6, 0), rockM = mossy(std('#4a4f63')), rocks = new THREE.InstancedMesh(rockG, rockM, 30), d = new THREE.Object3D();
    for (let i = 0; i < 30; i++) { let a = Math.random() * 6.28; const r = SR + 2 + Math.random() * (FOREST_R - SR - 6); if (Math.hypot(Math.cos(a) * r - POND.x, Math.sin(a) * r - POND.z) < POND.r + 1.5) a += 0.6; d.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r); d.scale.set(0.5 + Math.random(), 0.4 + Math.random() * 0.6, 0.5 + Math.random()); d.rotation.set(0, Math.random() * 6, 0); d.updateMatrix(); rocks.setMatrixAt(i, d.matrix); }
    { const rc = new THREE.Color(); for (let i = 0; i < 30; i++) { const k = 0.82 + Math.random() * 0.36, t = (Math.random() - 0.5) * 0.2; rocks.setColorAt(i, rc.setRGB(k * (1 + t), k, k * (1 - t * 0.5))); } rocks.instanceColor.needsUpdate = true; }
    rocks.instanceMatrix.needsUpdate = true; outline(rocks); scene.add(rocks); }
  buildMeadow(); buildPond();
  buildSkyFx();
  buildKingdoms(); try { buildWorldLife(); } catch (e) { console.warn('mundo vivo', e); } try { buildWaterfall(); } catch (e) { console.warn('cachoeira', e); }
  scene.fog = new THREE.Fog('#7fb3dd', 150, 430);
  // montanhas grandes fechando o horizonte
  // uma peça só por montanha: a neve vai pintada nas faces de cima, sem tampa separada
  const mtMat = toonMat({ color: '#ffffff', vertexColors: true }); mtMat.userData.keep = true; MT_MAT = mtMat;
  const ringN = 26;
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < ringN; i++) {
    const a = (i + ring * 0.5) / ringN * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const r = (ring ? 330 : 300) + Math.random() * 14, h = (ring ? 130 : 95) + Math.random() * 40, w = (ring ? 62 : 50) + Math.random() * 18; // bem longe, atrás da barreira de nuvens
    const mt = new THREE.Mesh(mountainGeo(w, h, Math.random() * 100, ring), mtMat);
    mt.position.set(Math.sin(a) * r, landH(r) - 6, Math.cos(a) * r); mt.rotation.y = Math.random() * 6;
    outline(mt); scene.add(mt);
  }
  // v155: céu em degradê (cúpula atrás de tudo): zênite mais fundo, horizonte claro, brilho do sol e da lua, faixas suaves de desenho
  { const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, hz: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3(0, 1, 0) }, moonD: { value: new THREE.Vector3(0, 1, 0) }, sk: { value: 1 }, mk: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 hz; uniform vec3 glow; uniform vec3 sunD; uniform vec3 moonD; uniform float sk; uniform float mk; varying vec3 vD;
        void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
          float b = pow(h, 0.55); float q = floor(b * 6.0) / 6.0; b = mix(b, q + smoothstep(0.0, 1.0, fract(b * 6.0)) / 6.0, 0.55);
          vec3 c = mix(hz, top, b);
          float s = max(dot(d, sunD), 0.0); c += glow * (pow(s, 6.0) * 0.55 + pow(s, 60.0) * 0.5) * sk;
          float m = max(dot(d, moonD), 0.0); c += vec3(0.35, 0.42, 0.7) * pow(m, 18.0) * 0.4 * mk;
          gl_FragColor = vec4(c, 1.0); }` });
    SKYD.mesh = new THREE.Mesh(new THREE.SphereGeometry(840, 32, 16), mat); SKYD.mesh.renderOrder = -20; SKYD.mesh.frustumCulled = false; scene.add(SKYD.mesh); }
  // estrelas
  const sg = new THREE.BufferGeometry(); const pts = [];
  for (let i = 0; i < 900; i++) { const th = Math.random() * 6.28, ph = Math.random() * 1.3; const r = 520; pts.push(Math.cos(th) * Math.sin(ph) * r, Math.cos(ph) * r * 0.9 + 10, Math.sin(th) * Math.sin(ph) * r); }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#e9e1cc', size: 2.2, transparent: true, opacity: 1, fog: false })); scene.add(stars);
  { // aurora: uma faixa em anel entre a floresta e as montanhas (o céu quase não aparece), ondulando no shader; cores em faixas (estilo desenho); só de noite
    const ag = new THREE.CylinderGeometry(90, 90, 1, 160, 1, true);
    AURORA.mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uOp: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `uniform float uT; varying float vA; varying float vH;
        void main() { vec3 p = position; float a = atan(p.z, p.x); vA = a; vH = p.y + 0.5;
          float r = 1.0 + 0.03 * sin(a * 9.0 + uT * 0.35) + 0.015 * sin(a * 23.0 - uT * 0.6);
          p.xz *= r; p.y = 6.0 + vH * (30.0 + 8.0 * sin(a * 5.0 + uT * 0.2)) + 4.0 * sin(a * 4.0 - uT * 0.25);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uT; uniform float uOp; varying float vA; varying float vH;
        void main() { float m = 0.5 + 0.5 * sin(vA * 3.0 + uT * 0.12) * sin(vA * 7.0 - uT * 0.18 + 1.3);
          m = smoothstep(0.3, 0.65, m); float cur = 0.75 + 0.25 * sin(vA * 140.0 + uT * 0.9);
          float h = vH; float band = h < 0.33 ? 1.0 : (h < 0.66 ? 0.7 : 0.4);
          vec3 c = h < 0.33 ? vec3(0.35, 1.0, 0.65) : (h < 0.66 ? vec3(0.3, 0.85, 0.95) : vec3(0.75, 0.45, 1.0));
          float fade = smoothstep(0.0, 0.08, h) * (1.0 - smoothstep(0.75, 1.0, h));
          float a = m * cur * band * fade * uOp * 0.95; if (a < 0.01) discard; gl_FragColor = vec4(c * a, a); }`
    });
    AURORA.mesh = new THREE.Mesh(ag, AURORA.mat); AURORA.mesh.frustumCulled = false; AURORA.mesh.visible = false; AURORA.mesh.renderOrder = -1; scene.add(AURORA.mesh);
  }
  { // estrela cadente: um único sprite esticado, reaproveitado
    const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(180,200,255,0)'); gr.addColorStop(0.85, 'rgba(230,235,255,.8)'); gr.addColorStop(1, 'rgba(255,252,235,1)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 16); g.lineTo(240, 11); g.arc(240, 16, 5, -Math.PI / 2, Math.PI / 2); g.lineTo(0, 16); g.fill();
    const rg = g.createRadialGradient(242, 16, 0, 242, 16, 16); rg.addColorStop(0, 'rgba(255,255,240,1)'); rg.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = rg; g.fillRect(224, 0, 32, 32);
    const tx = new THREE.CanvasTexture(c); tx.userData.keep = true;
    SHOOT.spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); SHOOT.spr.visible = false; scene.add(SHOOT.spr);
  }
  moonSpr = glowSprite('rgba(240,236,220,1)', 'rgba(200,210,255,.35)', 70); moonSpr.material.fog = false; scene.add(moonSpr);
  sunSpr = glowSprite('rgba(255,250,220,1)', 'rgba(255,200,120,.45)', 100); sunSpr.material.fog = false; scene.add(sunSpr);
  // cristal
  crystal = new THREE.Group();
  const cm = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), toonMat({ color: '#7fe3d4', emissive: '#3fbfae', emissiveIntensity: 1.3, roughness: 0.15, metalness: 0.2, flatShading: true }));
  cm.scale.y = 1.7; crystal.add(cm); crystal.userData.core = cm; outline(cm);
  halo = glowSprite('rgba(127,227,212,.9)', 'rgba(127,227,212,.25)', 7); crystal.add(halo);
  crystal.userData.stars = [0, 1, 2].map(i => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: '#e8fffb' })); sp.scale.setScalar(0.01); sp.userData.t = i * 0.55; crystal.add(sp); return sp; });
  crystalLight = new THREE.PointLight('#7fe3d4', 2.2, 30, 1.6); crystal.add(crystalLight);
  scene.add(crystal);
  mage = buildMage(); outline(mage); scene.add(mage); applyMageSkin();
  beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 6, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#9ff3e6', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(beam); applyPathLook(); forgeLook();
  scene.add(foeLayer, boltLayer, fxLayer);
  buildShield();
  GENS.forEach(g => famG[g.id] = []);
}
// entrada da torre: portal de pedra em arco, porta de madeira, degraus, lanternas e caminho até o escudo
function buildEntrance() {
  const g = new THREE.Group(), wood = std('#6b4a32'), iron = std('#2a2838'), pave = std('#4a4e63'), y0 = 0.4, Z = RT * 1.02;
  [wood, iron, pave].forEach(m => { m.userData.keep = true; });
  const ow = 2.7, oh = 3.7, iw = 1.9, ih = 3.2;
  const frameS = archShape(ow, oh); frameS.holes.push(archShape(iw, ih));
  const frame = mesh(new THREE.ExtrudeGeometry(frameS, { depth: 1.3, bevelEnabled: false, curveSegments: 10 }), MAT.trimPlain, 0, y0, Z - 0.45); g.add(frame);
  const back = mesh(new THREE.ShapeGeometry(archShape(iw, ih)), MAT.door, 0, y0, Z - 0.3); g.add(back); // fundo escuro do arco
  const leaf = mesh(new THREE.ExtrudeGeometry(archShape(iw - 0.05, ih - 0.03), { depth: 0.12, bevelEnabled: false, curveSegments: 10 }), wood, 0, y0, Z + 0.35); g.add(leaf);
  const bandG = new THREE.BoxGeometry(iw - 0.1, 0.12, 0.06);
  g.add(mesh(bandG, iron, 0, y0 + 0.7, Z + 0.5), mesh(bandG, iron, 0, y0 + 2.1, Z + 0.5));
  g.add(mesh(new THREE.BoxGeometry(0.06, ih - 0.15, 0.05), iron, 0, y0 + (ih - 0.15) / 2, Z + 0.5)); // junta das duas folhas
  const ringG = new THREE.TorusGeometry(0.13, 0.035, 6, 12);
  g.add(mesh(ringG, MAT.trimPlain, -0.25, y0 + 1.35, Z + 0.53), mesh(ringG, MAT.trimPlain, 0.25, y0 + 1.35, Z + 0.53));
  const key = mesh(new THREE.OctahedronGeometry(0.22, 0), glow('#7fe3d4', 1.3), 0, y0 + oh - 0.15, Z + 0.88); key.scale.y = 1.4; g.add(key); // runa na pedra-chave
  // telhadinho sobre o portal
  const tri = new THREE.Shape(); tri.moveTo(-1.75, 0); tri.lineTo(0, 1.1); tri.lineTo(1.75, 0); tri.lineTo(-1.75, 0);
  g.add(mesh(new THREE.ExtrudeGeometry(tri, { depth: 1.6, bevelEnabled: false }), MAT.roof, 0, y0 + oh, Z - 0.55));
  // degraus
  g.add(mesh(new THREE.BoxGeometry(3.4, 0.2, 1.7), MAT.trimPlain, 0, 0.1, Z + 1.15), mesh(new THREE.BoxGeometry(2.9, 0.2, 1.1), MAT.trimPlain, 0, 0.3, Z + 0.9));
  // lanternas dos dois lados
  const postG = new THREE.CylinderGeometry(0.08, 0.11, 2.3, 6), lampG = new THREE.BoxGeometry(0.36, 0.42, 0.36), capG = new THREE.ConeGeometry(0.32, 0.35, 4);
  for (const sx of [-1, 1]) {
    const x = sx * 2.1, z = Z + 1.6;
    g.add(mesh(postG, iron, x, 1.15, z), mesh(lampG, MAT.win, x, 2.5, z));
    const c = mesh(capG, MAT.roof, x, 2.88, z); c.rotation.y = Math.PI / 4; g.add(c);
  }
  // caminho de pedra até o escudo
  const L = SR - (Z + 1.9);
  const walk = mesh(new THREE.PlaneGeometry(2.4, L), pave, 0, 0.12, Z + 1.9 + L / 2); walk.rotation.x = -Math.PI / 2; layerFix(pave, 2); g.add(walk);
  scene.add(ENTR = mergeByMat(g));
}
// junta as peças paradas que usam o mesmo material numa malha só (menos draw calls)
function mergeByMat(g, noOutline) {
  g.updateMatrixWorld(true); const by = new Map();
  g.children.forEach(m => { if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(m); });
  const out = new THREE.Group();
  for (const [mat, list] of by) {
    if (list.length === 1) { const m = list[0]; out.add(m); continue; }
    const parts = list.map(m => { const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); q.applyMatrix4(m.matrixWorld); return q; });
    const n = parts.reduce((t, q) => t + q.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = mat.map ? new Float32Array(n * 2) : null, K = mat.vertexColors ? new Float32Array(n * 3) : null; let o = 0; // UV só quando o material tem textura (casas); cor por vértice quando o material usa (v259: castelo)
    for (const q of parts) { P.set(q.attributes.position.array, o * 3); N.set(q.attributes.normal.array, o * 3); if (U && q.attributes.uv) U.set(q.attributes.uv.array, o * 2); if (K && q.attributes.color) K.set(q.attributes.color.array, o * 3); o += q.attributes.position.count; q.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (U) geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (K) geo.setAttribute('color', new THREE.BufferAttribute(K, 3));
    list.forEach(m => m.geometry.dispose()); out.add(new THREE.Mesh(geo, mat));
  }
  return noOutline ? out : outline(out);
}
function disposeTree(o) {
  o.traverse(n => {
    if (n.geometry && !n.geometry.userData.keep) { n.geometry.dispose(); if (n.geometry.userData.hull) n.geometry.userData.hull = null; }
    const ms = Array.isArray(n.material) ? n.material : n.material ? [n.material] : [];
    for (const m of ms) { if (m.userData.keep) continue; if (m.map && !m.map.userData.keep) m.map.dispose(); m.dispose(); }
  });
}
const stageOf = andar => Math.floor(andar / STAGE);
const towerFloors = stage => Math.min(MAIN_MAX, 2 + stage);
// v256 (pedido do Vander): a torre sobe mais a cada círculo. Cada círculo soma 0,2 andar de altura (os andares esticam) e a cada 5 entra
// um andar novo, sem a torre encolher na troca; com os 9 andares ela ainda estica 0,1 por círculo, até 12 andares de altura.
function towerGrow(c) { const fl = towerFloors(stageOf(c)); const u = fl < MAIN_MAX ? fl + 0.19 * (c % STAGE) : Math.min(12, fl + 0.1 * (c - STAGE * (MAIN_MAX - 2))); return u / fl; }
/* ---------- Interiores (v102, pedido do Vander): a torre e as casas têm vãos de verdade nas paredes e salas mobiliadas por dentro ---------- */
// Tudo que fica dentro é juntado em 3 malhas por construção (cor guardada nos vértices): móveis com contorno, superfícies chatas sem contorno
// (paredes de dentro, chão, tapetes) e o que brilha sozinho (velas, poções, cristais). Assim a torre inteira ganha só uns 6 draw calls.
let IM = null;
function intMats() {
  if (IM) return IM;
  IM = {
    solid: toonMat({ color: '#ffffff', vertexColors: true }),
    flat: toonMat({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide, emissive: '#ffb070', emissiveIntensity: 0.1 }),
    lit: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  Object.values(IM).forEach(m => { m.userData.keep = true; }); return IM;
}
const _pbV = THREEOK ? [new THREE.Vector3(), new THREE.Vector3()] : null, _pbQ = THREEOK ? new THREE.Quaternion() : null, _pbE = THREEOK ? new THREE.Euler() : null, _pbC = THREEOK ? new THREE.Color() : null;
function PB() {
  const parts = [], base = new THREE.Matrix4(), loc = new THREE.Matrix4();
  const b = {
    parts, base,
    at(a, r, y) { base.makeRotationY(a + Math.PI).setPosition(Math.sin(a) * r, y, Math.cos(a) * r); return b; }, // de costas para a parede, de frente para o centro
    reset() { base.identity(); return b; },
    geo(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      loc.compose(_pbV[0].set(x, y, z), _pbQ.setFromEuler(_pbE.set(rx, ry, rz)), _pbV[1].set(sx, sy, sz)); loc.premultiply(base);
      const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(loc); if (!g.attributes.normal) g.computeVertexNormals();
      parts.push([g, _pbC.set(col).getHex()]); return b;
    },
    box(w, h, d, x, y, z, col, ry = 0, rx = 0, rz = 0) { return b.geo(new THREE.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz); },
    cyl(rt, rb, h, n, x, y, z, col, rx = 0, rz = 0) { return b.geo(new THREE.CylinderGeometry(rt, rb, h, n), col, x, y, z, rx, 0, rz); },
    build(mat, noOutline) {
      if (!parts.length) return null;
      let n = 0; for (const [g] of parts) n += g.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
      for (const [g, hex] of parts) {
        const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
        _pbC.setHex(hex); for (let i = 0; i < c; i++) { C[(o + i) * 3] = _pbC.r; C[(o + i) * 3 + 1] = _pbC.g; C[(o + i) * 3 + 2] = _pbC.b; }
        o += c; g.dispose();
      }
      parts.length = 0;
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
      const m = new THREE.Mesh(geo, mat); if (noOutline) m.userData.noOutline = true; return m;
    },
  };
  return b;
}
// os três construtores juntos: s = móveis, f = chato, l = brilho
function PB3() { const s = PB(), f = PB(), l = PB(); return { s, f, l, at(a, r, y) { s.at(a, r, y); f.at(a, r, y); l.at(a, r, y); return this; }, reset() { s.reset(); f.reset(); l.reset(); return this; },
  add(g) { const I = intMats(); for (const [pb, mat, no] of [[s, I.solid], [f, I.flat, true], [l, I.lit, true]]) { const m = pb.build(mat, no); if (m) g.add(m); } } }; }
const WOOD = '#7a5234', WOOD2 = '#5a3a26', WOODL = '#a8774c', IRON = '#3a3848', GOLD = '#f2c45a', PLASTER = '#e0b98c', CLOTH = '#b0344a', PAPER = '#efe3c4';
const BOOKC = ['#b0344a', '#3a5aa8', '#2f8a5a', '#c48a2a', '#6a3a8a', '#8a2f2f', '#2a6a7a', '#d0c090'];
// --- móveis (costas em z = 0, frente para +z, pé no chão em y = 0) ---
const FURN = {
  books(B, x0, x1, y, z, hMax, r) { let x = x0; while (x < x1 - 0.05) { const w = 0.05 + r() * 0.06, h = hMax * (0.7 + r() * 0.3), tilt = r() < 0.1 ? 0.25 : 0; if (x + w > x1) break; B.s.box(w, h, 0.26, x + w / 2, y + h / 2, z, BOOKC[(r() * BOOKC.length) | 0], 0, 0, tilt); x += w + 0.008; } },
  bookcase(B, w = 1.4, h = 2.2, seed = 1) {
    const r = _rng(seed), d = 0.42; B.s.box(0.08, h, d, -w / 2 + 0.04, h / 2, d / 2, WOOD2).box(0.08, h, d, w / 2 - 0.04, h / 2, d / 2, WOOD2).box(w, 0.08, d + 0.06, 0, h, d / 2, WOOD2);
    B.f.box(w, h, 0.02, 0, h / 2, 0.02, WOOD2);
    for (let j = 0; j < 4; j++) { const y = 0.06 + j * (h - 0.2) / 3.6; B.s.box(w - 0.1, 0.05, d, 0, y, d / 2, WOOD); if (j < 4 && y + 0.4 < h) FURN.books(B, -w / 2 + 0.1, w / 2 - 0.1, y + 0.025, d * 0.55, 0.36, r); }
  },
  potions(B, w = 1.2, h = 1.8, seed = 2) {
    const r = _rng(seed), d = 0.36, cols = ['#5af08a', '#ff5a8a', '#5ac8ff', '#ffb43a', '#c07aff'];
    B.s.box(0.07, h, d, -w / 2, h / 2, d / 2, WOOD2).box(0.07, h, d, w / 2, h / 2, d / 2, WOOD2); B.f.box(w, h, 0.02, 0, h / 2, 0.02, WOOD2);
    for (let j = 0; j < 3; j++) { const y = 0.1 + j * 0.6; B.s.box(w, 0.05, d, 0, y, d / 2, WOOD);
      for (let x = -w / 2 + 0.16; x < w / 2 - 0.1; x += 0.2 + r() * 0.08) { const bh = 0.16 + r() * 0.16, c = cols[(r() * cols.length) | 0];
        B.l.cyl(0.06, 0.075, bh, 7, x, y + 0.03 + bh / 2, d * 0.5, c); B.s.cyl(0.025, 0.03, 0.1, 5, x, y + 0.06 + bh, d * 0.5, '#d8c8a8'); } }
  },
  table(B, w = 1.1, d = 0.7, h = 0.75, col = WOOD) { B.s.box(w, 0.07, d, 0, h, d / 2, col); for (const sx of [-1, 1]) for (const sz of [0, 1]) B.s.box(0.07, h, 0.07, sx * (w / 2 - 0.06), h / 2, 0.06 + sz * (d - 0.12), WOOD2); },
  candle(B, x, y, z, k = 1) { B.s.cyl(0.04 * k, 0.045 * k, 0.18 * k, 6, x, y + 0.09 * k, z, '#f4ead2'); B.l.geo(new THREE.ConeGeometry(0.035 * k, 0.1 * k, 6), '#ffd36a', x, y + 0.23 * k, z); },
  book(B, x, y, z, ry = 0, open = true, col = '#b0344a') { if (open) { B.s.box(0.42, 0.03, 0.3, x, y + 0.015, z, col, ry); B.f.box(0.19, 0.01, 0.27, x - 0.1 * Math.cos(ry), y + 0.04, z + 0.1 * Math.sin(ry), PAPER, ry, 0, 0.08).box(0.19, 0.01, 0.27, x + 0.1 * Math.cos(ry), y + 0.04, z - 0.1 * Math.sin(ry), PAPER, ry, 0, -0.08); } else B.s.box(0.3, 0.07, 0.22, x, y + 0.035, z, col, ry); },
  desk(B, seed = 3) { FURN.table(B, 1.1, 0.62, 0.78); FURN.book(B, -0.1, 0.815, 0.32, 0.2); FURN.candle(B, 0.38, 0.815, 0.18); B.s.box(0.26, 0.07, 0.2, 0.36, 0.85, 0.44, '#3a5aa8', 0.3); B.s.box(0.4, 0.45, 0.4, 0, 0.45 / 2, 0.95, WOOD); B.s.box(0.4, 0.5, 0.06, 0, 0.7, 1.13, WOOD2); },
  cauldron(B, glowCol = '#5af08a') {
    B.s.geo(new THREE.SphereGeometry(0.5, 12, 7, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), '#2a2838', 0, 0.55, 0.6).geo(new THREE.TorusGeometry(0.42, 0.06, 6, 14), '#3a3848', 0, 0.86, 0.6, Math.PI / 2);
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; B.s.box(0.08, 0.3, 0.08, Math.sin(a) * 0.32, 0.15, 0.6 + Math.cos(a) * 0.32, '#2a2838'); }
    B.l.geo(new THREE.CircleGeometry(0.4, 14), glowCol, 0, 0.84, 0.6, -Math.PI / 2);
    for (const [x, z, s] of [[0.1, 0.05, 0.09], [-0.15, -0.1, 0.07], [0.05, -0.18, 0.05], [-0.05, 0.2, 0.06]]) B.l.geo(new THREE.SphereGeometry(s, 6, 4), glowCol, x, 0.87 + s * 0.4, 0.6 + z);
    for (let k = 0; k < 4; k++) B.l.geo(new THREE.ConeGeometry(0.1, 0.26, 5), k % 2 ? '#ff8a3d' : '#ffd36a', Math.sin(k * 1.6) * 0.15, 0.12, 0.6 + Math.cos(k * 1.6) * 0.15);
  },
  bed(B, col = CLOTH) {
    const L = 1.9, W = 1.0; B.s.box(W, 0.3, L, 0, 0.25, L / 2, WOOD).box(W + 0.06, 0.8, 0.1, 0, 0.4, 0.05, WOOD2).box(W + 0.06, 0.5, 0.1, 0, 0.25, L, WOOD2);
    B.s.box(W - 0.06, 0.14, L - 0.14, 0, 0.46, L / 2, '#ecebf2').box(W - 0.02, 0.1, L * 0.62, 0, 0.55, L * 0.62, col).box(0.6, 0.14, 0.3, 0, 0.58, 0.28, '#f4f0e6');
  },
  chest(B, open = true) {
    B.s.box(0.8, 0.45, 0.5, 0, 0.225, 0.3, WOOD).box(0.84, 0.06, 0.54, 0, 0.45, 0.3, GOLD).box(0.06, 0.46, 0.54, -0.25, 0.23, 0.3, GOLD).box(0.06, 0.46, 0.54, 0.25, 0.23, 0.3, GOLD);
    if (open) { B.s.box(0.8, 0.5, 0.08, 0, 0.7, 0.04, WOOD, 0, -0.3); for (let k = 0; k < 7; k++) B.l.geo(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8), GOLD, -0.28 + k * 0.09, 0.47 + (k % 3) * 0.04, 0.24 + (k % 2) * 0.12, 0.3 * k, 0, 0.4); B.l.geo(new THREE.OctahedronGeometry(0.08, 0), '#ff5a8a', 0.1, 0.55, 0.3); }
    else B.s.geo(new THREE.CylinderGeometry(0.26, 0.26, 0.8, 10, 1, false, 0, Math.PI), WOOD, 0, 0.45, 0.3, 0, 0, Math.PI / 2);
  },
  barrel(B, x = 0, z = 0.35, col = WOOD) { B.s.cyl(0.3, 0.27, 0.8, 10, x, 0.4, z, col); B.s.geo(new THREE.TorusGeometry(0.3, 0.025, 4, 12), IRON, x, 0.2, z, Math.PI / 2).geo(new THREE.TorusGeometry(0.3, 0.025, 4, 12), IRON, x, 0.62, z, Math.PI / 2); },
  globe(B, x = 0, z = 0.5) { B.s.cyl(0.18, 0.25, 0.08, 8, x, 0.04, z, WOOD2).cyl(0.04, 0.04, 0.7, 5, x, 0.4, z, WOOD2).geo(new THREE.IcosahedronGeometry(0.3, 1), '#3a7ac8', x, 0.95, z).geo(new THREE.TorusGeometry(0.34, 0.025, 4, 16), GOLD, x, 0.95, z, 0.4); B.s.geo(new THREE.IcosahedronGeometry(0.12, 0), '#4aa860', x + 0.18, 1.02, z + 0.18).geo(new THREE.IcosahedronGeometry(0.1, 0), '#4aa860', x - 0.2, 0.9, z + 0.14); },
  rug(B, rx = 1.6, rz = 1.0, x = 0, z = 1.0, col = '#8a2f4a', col2 = '#e2b46a') { B.f.geo(new THREE.CircleGeometry(1, 20), col2, x, 0.015, z, -Math.PI / 2, 0, 0, rx, rz, 1).geo(new THREE.CircleGeometry(0.85, 20), col, x, 0.02, z, -Math.PI / 2, 0, 0, rx, rz, 1); },
  tapestry(B, w = 0.9, h = 1.4, y = 1.0, col = '#3a5aa8', mark = '#f2c45a') { B.s.cyl(0.03, 0.03, w + 0.2, 5, 0, y + h + 0.05, 0.06, WOOD2, 0, Math.PI / 2); B.f.box(w, h, 0.02, 0, y + h / 2, 0.05, col).box(0.3, 0.3, 0.01, 0, y + h * 0.6, 0.065, mark, 0, 0, Math.PI / 4); },
  runeTable(B) { FURN.table(B, 1.2, 0.7, 0.8, WOOD2); const cs = ['#b59cff', '#7fe3d4', '#ff8ad8', '#7fe3d4']; cs.forEach((c, k) => B.l.geo(new THREE.OctahedronGeometry(0.08, 0), c, -0.4 + k * 0.26, 0.9, 0.3 + (k % 2) * 0.15)); B.f.box(0.5, 0.01, 0.36, 0.1, 0.84, 0.4, PAPER, 0.1); FURN.candle(B, 0.45, 0.835, 0.15); },
  pedestal(B, col = '#7fe3d4') { B.s.cyl(0.28, 0.36, 0.9, 8, 0, 0.45, 0.6, '#8a8fb0').cyl(0.38, 0.38, 0.08, 8, 0, 0.94, 0.6, '#6e7290'); B.l.geo(new THREE.OctahedronGeometry(0.22, 0), col, 0, 1.35, 0.6, 0, 0.5, 0, 1, 1.6, 1); },
  mapTable(B) { FURN.table(B, 1.4, 0.9, 0.82, WOOD); B.f.box(1.2, 0.01, 0.75, 0, 0.865, 0.45, '#e2cfa0').box(0.25, 0.012, 0.2, -0.3, 0.868, 0.35, '#7fb36a').box(0.35, 0.012, 0.18, 0.25, 0.868, 0.55, '#7fb36a').box(0.3, 0.012, 0.15, 0.2, 0.868, 0.25, '#5a8ad8'); B.l.geo(new THREE.ConeGeometry(0.05, 0.14, 5), '#ff5a5a', -0.15, 0.93, 0.45); FURN.candle(B, 0.55, 0.855, 0.15); },
  telescope(B) { for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; B.s.box(0.05, 1.0, 0.05, Math.sin(a) * 0.22, 0.48, 0.6 + Math.cos(a) * 0.22, WOOD2, 0, Math.cos(a) * 0.22, -Math.sin(a) * 0.22); } B.s.cyl(0.08, 0.13, 1.1, 8, 0, 1.15, 0.6, GOLD, -0.9, 0); },
  staffRack(B) { B.s.box(1.0, 0.08, 0.25, 0, 0.3, 0.15, WOOD2).box(1.0, 0.08, 0.25, 0, 1.4, 0.15, WOOD2); ['#7fe3d4', '#ff8a3d', '#b59cff'].forEach((c, k) => { const x = -0.3 + k * 0.3; B.s.cyl(0.03, 0.03, 1.6, 5, x, 0.85, 0.18, WOOD); B.l.geo(new THREE.IcosahedronGeometry(0.09, 0), c, x, 1.72, 0.18); }); },
  hearth(B, w = 1.2) { B.s.box(w + 0.4, 1.1, 0.5, 0, 0.55, 0.25, '#6e7290').box(w + 0.6, 0.15, 0.62, 0, 1.12, 0.3, '#5a5f75'); B.f.box(w, 0.7, 0.02, 0, 0.42, 0.51, '#1a1222'); for (let k = 0; k < 4; k++) B.l.geo(new THREE.ConeGeometry(0.13, 0.4 - (k % 2) * 0.12, 5), k % 2 ? '#ffd36a' : '#ff8a3d', -0.3 + k * 0.2, 0.28, 0.6); B.s.box(w * 0.8, 0.1, 0.12, 0, 0.1, 0.6, WOOD2, 0.2); },
  anvil(B) { B.s.box(0.4, 0.4, 0.3, 0, 0.2, 0.6, '#3a3848').box(0.7, 0.18, 0.3, 0.05, 0.49, 0.6, '#2a2838').geo(new THREE.ConeGeometry(0.12, 0.3, 6), '#2a2838', 0.52, 0.49, 0.6, 0, 0, -Math.PI / 2); B.l.box(0.35, 0.04, 0.06, -0.05, 0.6, 0.6, '#ffb43a'); },
  beams(B, r, y) { B.s.box(r * 2 - 0.1, 0.16, 0.18, 0, y, 0, WOOD2).box(0.18, 0.16, r * 2 - 0.1, 0, y, 0, WOOD2); },
};
// parede redonda com vãos (torre, observatório, árvore oca): faixas inteiras entre as faixas com vãos, e pedaços de parede entre um vão e outro
// o: { y0, h, rB, rT, T, bands: [{ ya, yb, opens: [ângulos], wo, door }], uvH, lining: PB3, liningCol, wainscot, wainCol }
function ringWall(out, mat, o) {
  const lerpR = (y, d = 0) => o.rB + (o.rT - o.rB) * (y - o.y0) / o.h - d;
  const seg = (t0, tl, ya, yb, d) => { const n = Math.max(2, Math.ceil(tl / (Math.PI * 2 / 28))), g = new THREE.CylinderGeometry(lerpR(yb, d), lerpR(ya, d), yb - ya, n, 1, true, t0, tl); g.translate(0, (ya + yb) / 2, 0);
    if (!d) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (t0 + uv.getX(i) * tl) / (Math.PI * 2), (ya - o.y0 + uv.getY(i) * (yb - ya)) / (o.uvH || o.h)); } return g; };
  const all = []; let y = o.y0;
  for (const bd of o.bands.slice().sort((p, q) => p.ya - q.ya)) { if (bd.ya > y + 0.01) all.push({ ya: y, yb: bd.ya, opens: [] }); all.push(bd); y = bd.yb; }
  if (y < o.y0 + o.h - 0.01) all.push({ ya: y, yb: o.y0 + o.h, opens: [] });
  const doBand = (bd, d, push) => {
    const { ya, yb, opens } = bd; if (yb - ya < 0.01) return;
    if (!opens.length) { push(seg(0, Math.PI * 2, ya, yb, d)); return; }
    const hw = Math.asin(Math.min(0.99, (bd.wo / 2) / lerpR((ya + yb) / 2, d) * 1.01)), s = opens.slice().sort((p, q) => p - q);
    for (let i = 0; i < s.length; i++) { const a0 = s[i] + hw, a1 = (i + 1 < s.length ? s[i + 1] : s[0] + Math.PI * 2) - hw; if (a1 - a0 > 0.005) push(seg(a0, a1 - a0, ya, yb, d)); }
  };
  for (const bd of all) doBand(bd, 0, g => out.add(new THREE.Mesh(g, mat)));
  if (o.lining) for (const bd of all) doBand(bd, o.T, g => o.lining.f.geo(g, bd.ya < o.y0 + (o.wainscot || 0) - 0.01 ? (o.wainCol || WOOD2) : o.liningCol || PLASTER));
  return lerpR;
}
// batentes dos vãos de uma parede redonda: a espessura deles forma o rebaixo da janela; janelas ganham peitoril e venezianas abertas
function ringFrames(out, mat, o, B, shutters = true) {
  const lerpR = y => o.rB + (o.rT - o.rB) * (y - o.y0) / o.h;
  for (const bd of o.bands) for (const a of bd.opens) {
    const ho = bd.yb - bd.ya, wi = bd.wi || bd.wo - 0.42, hi = ho - 0.32, rm = lerpR(bd.ya + ho / 2), dp = o.T + 0.3;
    const f = mesh(bd.door ? doorFrame(bd.wo, ho, wi, ho - 0.16, dp) : archFrame(bd.wo, ho, wi, hi, 0.14, dp), mat, Math.sin(a) * (rm - o.T / 2 + 0.03), bd.ya, Math.cos(a) * (rm - o.T / 2 + 0.03)); f.rotation.y = a; out.add(f);
    if (!B || bd.door) continue;
    const k = bd.wo / 1.45; B.s.at(a, rm + 0.1, bd.ya).box(wi + 0.3, 0.12, 0.3, 0, 0.11, -0.12, '#8a8fb0');
    if (shutters) for (const sx of [-1, 1]) B.s.box(wi * 0.5, hi - 0.2, 0.06, sx * (wi / 2 + 0.33 * k), 0.14 + (hi - 0.2) / 2, -0.32 * k, WOOD, sx * 0.5).box(wi * 0.5 - 0.04, 0.06, 0.07, sx * (wi / 2 + 0.33 * k), 0.14 + hi * 0.25, -0.33 * k, WOOD2, sx * 0.5).box(wi * 0.5 - 0.04, 0.06, 0.07, sx * (wi / 2 + 0.33 * k), 0.14 + hi * 0.7, -0.33 * k, WOOD2, sx * 0.5);
    B.s.reset();
  }
}
function archFrame(wo, ho, wi, hi, sill, depth) {
  const s = new THREE.Shape(); s.moveTo(-wo / 2, 0); s.lineTo(wo / 2, 0); s.lineTo(wo / 2, ho); s.lineTo(-wo / 2, ho); s.lineTo(-wo / 2, 0);
  const p = new THREE.Path(); p.moveTo(-wi / 2, sill); p.lineTo(-wi / 2, sill + hi - wi / 2); p.absarc(0, sill + hi - wi / 2, wi / 2, Math.PI, 0, true); p.lineTo(wi / 2, sill); p.lineTo(-wi / 2, sill); s.holes.push(p);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -depth / 2); return g;
}
function doorFrame(wo, ho, wi, hi, depth) { const g = new THREE.ExtrudeGeometry(wallShape(wo, ho, [{ x: 0, w: wi, h: hi, door: 1 }]), { depth, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -depth / 2); return g; }
// contorno de uma parede reta: as portas viram recortes na borda de baixo, as janelas viram furos em arco
function wallShape(W, H, holes = []) {
  const s = new THREE.Shape(); s.moveTo(-W / 2, 0);
  for (const d of holes.filter(h => h.door).sort((p, q) => p.x - q.x)) { s.lineTo(d.x - d.w / 2, 0); s.lineTo(d.x - d.w / 2, d.h - d.w / 2); s.absarc(d.x, d.h - d.w / 2, d.w / 2, Math.PI, 0, true); s.lineTo(d.x + d.w / 2, 0); }
  s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.lineTo(-W / 2, 0);
  for (const w of holes.filter(h => !h.door)) { const p = new THREE.Path(), y = w.y, r = w.w / 2; p.moveTo(w.x - r, y); p.lineTo(w.x - r, y + w.h - r); p.absarc(w.x, y + w.h - r, r, Math.PI, 0, true); p.lineTo(w.x + r, y); p.lineTo(w.x - r, y); s.holes.push(p); }
  return s;
}
// casa de paredes retas com vãos: sides = { f, b, l, r } (lista de vãos de cada lado, vistos de fora; null = lado aberto)
// cria as paredes (com espessura), o reboco de dentro, o chão, batentes, peitoris, venezianas e portas abertas
function roomWalls(g, B, mat, W, D, H, T, sides, o = {}) {
  const M = new THREE.Matrix4(), defs = { f: [W, 0, D / 2 - T, 0], b: [W, 0, -(D / 2 - T), Math.PI], l: [D - 2 * T, -(W / 2 - T), 0, -Math.PI / 2], r: [D - 2 * T, W / 2 - T, 0, Math.PI / 2] };
  for (const k in defs) {
    const holes = sides[k]; if (holes === null) continue;
    const [w, x, z, ry] = defs[k], sh = wallShape(w, H, holes || []), geo = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false, curveSegments: 8 });
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (o.uvk || 0.33), uv.getY(i) * (o.uvk || 0.33));
    const m = mesh(geo, mat, x, 0, z); m.rotation.y = ry; g.add(m);
    M.makeRotationY(ry).setPosition(x, 0, z);
    B.f.base.copy(M); B.f.geo(new THREE.ShapeGeometry(sh, 8), o.lining || PLASTER, 0, 0, -0.012);
    if (o.wainscot) B.f.box(w - 0.02, o.wainscot, 0.01, 0, o.wainscot / 2, -0.02, WOOD2);
    B.s.base.copy(M);
    for (const h of holes || []) {
      if (h.door) { // porta de madeira aberta para fora
        const hw = h.w, hh = h.h - 0.05, ph = 1.45, hx = h.x - hw / 2, hz = T + 0.04;
        B.s.box(hw, hh, 0.08, hx + Math.cos(ph) * hw / 2, hh / 2, hz + Math.sin(ph) * hw / 2, WOODL, -ph).box(0.07, hh * 0.9, 0.1, hx + Math.cos(ph) * hw * 0.85, hh * 0.47, hz + Math.sin(ph) * hw * 0.85 + 0.02, WOOD2, -ph);
        B.s.box(hw * 0.95, 0.07, 0.1, hx + Math.cos(ph) * hw / 2, hh * 0.25, hz + Math.sin(ph) * hw / 2 + 0.03, WOOD2, -ph).box(hw * 0.95, 0.07, 0.1, hx + Math.cos(ph) * hw / 2, hh * 0.75, hz + Math.sin(ph) * hw / 2 + 0.03, WOOD2, -ph);
        B.s.box(hw + 0.3, 0.1, 0.5, h.x, 0.05, T + 0.25, '#8a8fb0'); // degrau
      } else {
        B.s.box(h.w + 0.24, 0.09, T + 0.22, h.x, h.y - 0.045, T / 2 + 0.06, '#8a8fb0'); // peitoril
        if (o.shutters !== false) for (const sx of [-1, 1]) B.s.box(h.w * 0.5, h.h * 0.8, 0.05, h.x + sx * (h.w * 0.75 + 0.06), h.y + h.h * 0.42, T + 0.15, o.shutterCol || '#3a6a8a', sx * 0.45);
        B.f.base.copy(M); B.f.box(0.05, h.h - h.w / 2, T + 0.02, h.x, h.y + (h.h - h.w / 2) / 2, T / 2, WOOD2); // travessa da janela
      }
    }
  }
  B.reset();
  B.f.geo(new THREE.PlaneGeometry(W - 2 * T + 0.02, D - 2 * T + 0.02), o.floor || '#8a5a3a', 0, 0.035, 0, -Math.PI / 2);
  for (let k = 1; k < 5; k++) B.f.box(W - 2 * T, 0.004, 0.025, 0, 0.04, -D / 2 + T + k * (D - 2 * T) / 5, '#5a3a26');
  if (o.beams !== false) B.s.box(W - 2 * T, 0.14, 0.16, 0, H - 0.1, 0, WOOD2);
}
const TOWER_ROOMS = ['alquimia', 'biblioteca', 'quarto', 'runas', 'mapas', 'tesouro'];
function towerRoom(B, kind, i, aw, ri, y) {
  // 3 janelas por andar: do outro lado de cada janela fica um móvel grande encostado na parede (é o que se vê de fora); no meio, a peça principal da sala
  const opp = aw.map(a => a + Math.PI), wall = (k, f) => { B.at(opp[k % opp.length], ri, y); f(); }, mid = (f, a = opp[0]) => { B.at(a, 0.55, y); f(); };
  if (kind === 'alquimia') {
    wall(0, () => FURN.potions(B, 1.4, 2.0, 11 + i)); wall(1, () => { FURN.barrel(B, -0.45); FURN.barrel(B, 0.3, 0.4, WOOD2); FURN.tapestry(B, 0.8, 1.0, 1.1, '#2f6a4a', '#7fe3d4'); }); wall(2, () => FURN.potions(B, 1.4, 2.0, 12 + i));
    mid(() => FURN.cauldron(B)); B.at(opp[1] + 0.9, ri - 0.1, y); FURN.table(B, 1.0, 0.6, 0.75); FURN.candle(B, 0.3, 0.785, 0.2); B.l.cyl(0.07, 0.09, 0.2, 7, -0.2, 0.885, 0.3, '#ff5a8a').cyl(0.06, 0.08, 0.26, 7, 0, 0.915, 0.35, '#5ac8ff');
  } else if (kind === 'biblioteca') {
    [0, 1, 2].forEach(k => wall(k, () => FURN.bookcase(B, 1.6, 2.4, 20 + i * 4 + k)));
    mid(() => FURN.desk(B), opp[1]); B.reset(); FURN.rug(B, 1.2, 1.2, 0, 0, '#3a5aa8', '#e2b46a'); B.at(opp[2] + 1.0, ri - 0.1, y); FURN.globe(B, 0, 0.45);
  } else if (kind === 'quarto') {
    wall(0, () => FURN.bed(B)); wall(1, () => { B.s.box(1.2, 2.0, 0.55, 0, 1.0, 0.3, WOOD).box(0.04, 1.7, 0.02, 0, 1.05, 0.58, WOOD2); B.l.box(0.06, 0.06, 0.04, 0.12, 1.0, 0.6, GOLD); }); wall(2, () => { FURN.tapestry(B, 1.1, 1.4, 0.9, '#6a3a8a', GOLD); FURN.chest(B, false); });
    B.at(opp[0] + 0.75, ri - 0.1, y); FURN.table(B, 0.6, 0.6, 0.6); FURN.candle(B, 0, 0.635, 0.3, 1.2); B.reset(); FURN.rug(B, 1.1, 0.8, 0, 0, CLOTH, GOLD);
  } else if (kind === 'runas') {
    wall(0, () => FURN.staffRack(B)); wall(1, () => FURN.bookcase(B, 1.4, 2.1, 40 + i)); wall(2, () => { FURN.tapestry(B, 1.0, 1.5, 0.8, '#3a2a6a', '#b59cff'); FURN.pedestal(B, '#b59cff'); });
    mid(() => FURN.runeTable(B), opp[1]); B.reset(); B.l.geo(new THREE.RingGeometry(1.25, 1.35, 6), '#b59cff', 0, 0.01, 0, -Math.PI / 2);
  } else if (kind === 'mapas') {
    wall(0, () => FURN.bookcase(B, 1.4, 2.1, 50 + i)); wall(1, () => FURN.tapestry(B, 1.3, 1.2, 1.0, '#e2cfa0', '#3a5aa8')); wall(2, () => FURN.globe(B, 0, 0.4));
    mid(() => FURN.mapTable(B), opp[1]); B.at(opp[2] + 0.9, ri - 0.1, y); FURN.telescope(B);
  } else {
    wall(0, () => FURN.chest(B, true)); wall(1, () => FURN.staffRack(B)); wall(2, () => { FURN.chest(B, true); FURN.tapestry(B, 1.0, 1.2, 1.0, '#8a2f2f', GOLD); });
    mid(() => FURN.pedestal(B, '#7fe3d4'), opp[1]); B.reset(); for (let k = 0; k < 12; k++) B.l.geo(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 8), GOLD, Math.sin(k * 2.3) * 0.9, 0.02 + (k % 3) * 0.025, Math.cos(k * 1.9) * 0.9);
  }
  B.reset();
}
function buildTower(stage) {
  const fl = towerFloors(stage);
  if (towerG) { scene.remove(towerG); disposeTree(towerG); }
  towerG = new THREE.Group();
  const B = PB3(), T = 0.42, WO = 1.8, HO = 2.35, WI = 1.32, YA = 0.8; // vão na parede WO×HO; arco por dentro WI de largura
  const frames = new THREE.Group(), stairs = [], stepsG = new THREE.Group(), stepG = new THREE.BoxGeometry(1.15, 0.14, 0.62), stepM = MAT.stairs || (MAT.stairs = std(WOODL)); stepM.userData.keep = true;
  for (let i = 0; i < fl; i++) {
    const r = R0 * (1 - i * 0.03), y0 = i * FH, aw = [];
    for (let k = 0; k < 3; k++) aw.push(k * Math.PI * 2 / 3 + (i % 2 ? 0.35 : Math.PI / 3)); // 3 janelas; no térreo nenhuma fica na frente, onde está a entrada
    const rT = r * 0.97, rAt = y => r + (rT - r) * (y - y0) / FH;
    const ro = { y0, h: FH, rB: r, rT, T, bands: [{ ya: y0 + YA, yb: y0 + YA + HO, opens: aw, wo: WO, wi: WI }], lining: B, wainscot: YA - 0.15, uvH: FH };
    ringWall(towerG, MAT.stone, ro); ringFrames(frames, MAT.trimPlain, ro, B);
    towerG.add(mesh(new THREE.CylinderGeometry(r * 1.07, r * 1.07, 0.2, 24), MAT.trim, 0, y0 + FH, 0));
    const ri = rAt(y0 + 1.5) - T;
    B.reset(); B.f.geo(new THREE.CircleGeometry(ri + 0.02, 28), '#74492e', 0, y0 + (i ? 0.12 : 0.42), 0, -Math.PI / 2); // assoalho
    for (let k = 0; k < 6; k++) B.f.box(ri * 2 * Math.sqrt(Math.max(0, 1 - Math.pow((k - 2.5) / 3.1, 2))), 0.005, 0.03, 0, y0 + (i ? 0.13 : 0.43), (k - 2.5) * ri / 3.1, '#5a3a26'); // tábuas
    B.s.base.makeTranslation(0, y0 + FH - 0.18, 0); FURN.beams(B, ri, 0); B.reset();
    towerRoom(B, TOWER_ROOMS[i % TOWER_ROOMS.length], i, aw, ri, y0 + (i ? 0.12 : 0.42));
    // v238: escada em caracol junto à parede (entre duas janelas) até o alçapão do andar de cima; o mago sobe por ela na abertura
    { const fy = y0 + (i ? 0.12 : 0.42), a0 = aw[0] - 0.75, span = 1.5, N = 14, rr = ri - 0.62; stairs.push({ a0, span, r: rr, y0: fy, y1: y0 + FH + 0.12 });
      for (let k = 0; k < N; k++) { const a = a0 + (k + 0.5) / N * span, st = mesh(stepG, stepM, Math.sin(a) * rr, fy + (k + 1) * (FH - 0.1) / N - 0.06, Math.cos(a) * rr); st.rotation.y = a; stepsG.add(st); } }
  }
  towerG.add(mesh(new THREE.CylinderGeometry(R0 * 1.12, R0 * 1.18, 0.4, 24), MAT.trim, 0, 0.2, 0));
  const rTop = R0 * (1 - fl * 0.03);
  towerG.add(mesh(new THREE.CylinderGeometry(rTop + 0.55, rTop + 0.15, 0.4, 24), MAT.trim, 0, fl * FH + 0.2, 0)); // terraço
  const merG = new THREE.BoxGeometry(0.75, 1.0, 0.45);
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; const mm = mesh(merG, MAT.merlon, Math.sin(a) * (rTop + 0.35), fl * FH + 0.9, Math.cos(a) * (rTop + 0.35)); mm.rotation.y = a; towerG.add(mm); }
  towerG.add(frames); towerG.add(mergeByMat(stepsG)); B.add(towerG);
  outline(towerG); bakeModel(towerG, true); towerG.userData.stairs = stairs; towerG.userData.fl = fl;
  towerG.scale.set(TS, TS * TOWER_GY, TS); TH = fl * FH * TS * TOWER_GY; SH = TH + 8.5; scene.add(towerG); builtFloors = stage;
  layoutFamiliars(true);
}

// construções novas (uma a cada 5 andares), poucas peças cada e materiais compartilhados
// cada familiar (menos a Faísca, que fica no cristal) tem a sua casa dentro do escudo
const HOMES = {
  vela:     { kind: 6, name: 'Casa do Aprendiz' },
  coruja:   { kind: 4, name: 'Corujal' },
  golem:    { kind: 7, name: 'Mina de Ardósia' },
  sala:     { kind: 1, name: 'Forja' },
  fantasma: { kind: 0, name: 'Biblioteca' },
  wyrm:     { kind: 3, name: 'Santuário de Cristal' },
  estrela:  { kind: 2, name: 'Observatório' },
  fenix:    { kind: 5, name: 'Ninho de Brasas' },
  grifo:    { kind: 8, name: 'Rochedo do Grifo' },
  ent:      { kind: 9, name: 'Bosque Ancestral' },
  tita:     { kind: 10, name: 'Círculo de Menires' },
  kraken:   { kind: 11, name: 'Poço do Kraken' },
  dragao:   { kind: 12, name: 'Covil do Dragão' },
};
const HS = 1.5; // HS: escala das casas (na medida do mago)
// v259: dentro da muralha. 8 casas num anel perto do pátio (deixando livre a frente da entrada, +z) e 5 mais para fora, entre o lago, o jardim e o poço
const HOME_SPOT = { sala: [0.6, 20.5], vela: [1.34, 20.5], estrela: [2.08, 20.5], fantasma: [2.82, 20.5], fenix: [3.46, 20.5], coruja: [4.2, 20.5], golem: [4.94, 20.5], wyrm: [5.68, 20.5],
  kraken: [1.42, 37], grifo: [2.1, 35.5], tita: [2.85, 37.5], dragao: [3.4, 37.5], ent: [4.55, 35.5] }; // as mais pesadas de desenhar ficam fora do fundo da vista inicial
Object.keys(HOMES).forEach(id => { const [a, r] = HOME_SPOT[id]; HOMES[id].a = a; HOMES[id].r = r; HOMES[id].x = Math.sin(a) * r; HOMES[id].z = Math.cos(a) * r; });
let houseG = null, houseKey = '';
/* ---------- Nuvens de desenho e fumaça das chaminés (rodada 37) ---------- */
const CSH = { mesh: null };
let clouds = null, smoke = null, birds = null, flutter = null, runeRing = null; const FLUT = []; const BIRD_FLOCKS = [{ r: 44, h: 13, sp: 0.12, a: 0 }, { r: 62, h: 16, sp: -0.09, a: 2.1 }, { r: 50, h: 14, sp: 0.11, a: 4.2 }]; const CLOUD_SPAN = 250, WIND = [0.94, 0.34]; /* vento: direção fixa */ const SMK = [], _sv = THREEOK ? new THREE.Vector3() : null, _sd = THREEOK ? new THREE.Object3D() : null;
function buildSkyFx() {
  // nuvens fofas espalhadas pelo mapa todo, andando em linha reta com o vento (uma InstancedMesh só: 1 desenho + contorno)
  const NC = 26, PU = 6, cm = std('#f4f1ff', { emissive: '#3a3a5a', emissiveIntensity: 0.25 }); cm.userData.keep = true;
  clouds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), cm, NC * PU); clouds.frustumCulled = false; clouds.userData.mat = cm; clouds.userData.list = [];
  for (let i = 0; i < NC; i++) {
    const sc = 2.6 + Math.random() * 2.2, puffs = [];
    for (let k = 0; k < PU; k++) puffs.push([(k - 2.5) * sc * 0.9, Math.sin(k * 1.3) * sc * 0.35 + (k > 0 && k < 5 ? sc * 0.3 : 0), (Math.random() - 0.5) * sc, sc * (k > 0 && k < 5 ? 1.15 : 0.8)]);
    clouds.userData.list.push({ u: (Math.random() - 0.5) * 2 * CLOUD_SPAN, v: (Math.random() - 0.5) * 2 * 230, y: 20 + Math.random() * 18, sp: 2.2 + Math.random() * 2.4, puffs, sc });
  }
  scene.add(outline(clouds));
  // v164: sombra de cada nuvem passando pelo chão (manchas suaves numa InstancedMesh só, embaixo da nuvem de verdade)
  { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2); const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#08180f', transparent: true, opacity: 0.2, depthWrite: false }); layerFix(m, 2);
    CSH.mesh = new THREE.InstancedMesh(geo, m, NC); CSH.mesh.frustumCulled = false; CSH.mesh.renderOrder = 1; scene.add(CSH.mesh); }
  // fumaça: 32 bolinhas numa InstancedMesh só (1 desenho + contorno)
  smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std('#b9bdcf'), 32); smoke.frustumCulled = false;
  for (let i = 0; i < 32; i++) { SMK.push({ life: 0 }); _sd.scale.setScalar(0); _sd.updateMatrix(); smoke.setMatrixAt(i, _sd.matrix); }
  outline(smoke); scene.add(smoke);
  // pássaros (asa em 'm' de desenho): bandos em V voando em círculos sobre a mata (uma InstancedMesh só; batem as asas mudando a escala em y)
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, -0.55, 0.45, 0.05, 0, 0.06, -0.3, -0.55, 0.45, 0.1, -1.3, 0.08, -0.28, -0.55, 0.42, -0.22, 0, 0, 0.35, 0.55, 0.45, 0.05, 0, 0.06, -0.3, 0.55, 0.45, 0.1, 1.3, 0.08, -0.28, 0.55, 0.42, -0.22], 3)); bg.computeVertexNormals();
  birds = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: '#2a2838', side: THREE.DoubleSide }), BIRD_FLOCKS.length * 7); birds.frustumCulled = false;
  scene.add(birds);
  // borboletas coloridas passeando pela clareira de dia (uma InstancedMesh só, cor por instância)
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, -0.75, 0.12, 0.5, -0.8, 0.12, -0.05, 0, 0, 0.05, -0.6, 0.06, -0.1, -0.38, 0, -0.5, 0, 0, 0.25, 0.75, 0.12, 0.5, 0.8, 0.12, -0.05, 0, 0, 0.05, 0.6, 0.06, -0.1, 0.38, 0, -0.5], 3)); fg.computeVertexNormals();
  flutter = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), 18); flutter.frustumCulled = false;
  const BCOL = ['#ff9ad5', '#ffd36a', '#7fe3d4', '#b59cff', '#ff8a5b', '#a8e06a'], _c = new THREE.Color();
  for (let i = 0; i < 18; i++) { const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 13; FLUT.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, ph: Math.random() * 9, sp: 0.4 + Math.random() * 0.3 }); flutter.setColorAt(i, _c.set(BCOL[i % BCOL.length])); }
  scene.add(flutter);
  // círculo de runas no chão em volta da torre: acende a cada toque e brilha mais com o combo
  const rc = document.createElement('canvas'); rc.width = rc.height = 512; const x = rc.getContext('2d'); x.translate(256, 256); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineCap = 'round';
  x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 246, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 196, 0, 7); x.stroke();
  for (let i = 0; i < 16; i++) { x.save(); x.rotate(i / 16 * Math.PI * 2); x.translate(0, -221); x.lineWidth = 4; x.beginPath(); // runas simples feitas de traços
    const k = i % 4; if (k === 0) { x.moveTo(0, -12); x.lineTo(0, 12); x.moveTo(0, -4); x.lineTo(9, -12); } else if (k === 1) { x.moveTo(-8, -12); x.lineTo(0, 12); x.lineTo(8, -12); } else if (k === 2) { x.moveTo(0, -12); x.lineTo(0, 12); x.moveTo(0, -12); x.lineTo(9, -4); x.lineTo(0, 4); } else { x.moveTo(-9, 0); x.lineTo(0, -12); x.lineTo(9, 0); x.lineTo(0, 12); x.closePath(); }
    x.stroke(); x.restore(); }
  const rt = new THREE.CanvasTexture(rc); rt.anisotropy = 2;
  runeRing = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), new THREE.MeshBasicMaterial({ map: rt, color: '#7fe3d4', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }));
  runeRing.rotation.x = -Math.PI / 2; runeRing.position.y = 0.06; runeRing.renderOrder = 2; scene.add(runeRing);
}
// v142: rajada de vento a cada 25–60 s: as copas dobram mais e 36 folhas atravessam a clareira girando (um Points só)
const GUST = { k: 0, t: 0, next: 12, pts: null, seed: [] };
function updateGust(dt, t, n, war) {
  if (!GUST.pts) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.translate(32, 32); g.rotate(0.6); g.fillStyle = '#ffffff'; g.strokeStyle = '#05060c'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 0, 24, 11, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(-20, 0); g.lineTo(20, 0); g.stroke();
    const tex = new THREE.CanvasTexture(c); const N = 48, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), cc = new THREE.Color();
    for (let i = 0; i < N; i++) { GUST.seed.push({ v: (Math.random() - 0.5) * 60, u0: Math.random() * 30, y: 1 + Math.random() * 6, ph: Math.random() * 6.28, sp: 0.8 + Math.random() * 0.5 }); cc.set(['#7fbf4a', '#f2b45a', '#e07a3a', '#a8d65a', '#ffd36a'][i % 5]); col.set([cc.r, cc.g, cc.b], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    GUST.pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: tex, size: 1.7, vertexColors: true, transparent: true, alphaTest: 0.3, depthWrite: true }));
    GUST.pts.frustumCulled = false; GUST.pts.visible = false; scene.add(GUST.pts);
  }
  GUST.next -= dt;
  if (GUST.next <= 0 && GUST.t <= 0 && !war) { GUST.t = 7; GUST.next = 25 + Math.random() * 35; }
  if (GUST.t > 0) { GUST.t = Math.max(0, GUST.t - dt); }
  const want = GUST.t > 0 ? Math.min(1, Math.sin(Math.PI * (1 - GUST.t / 7)) * 1.6) : 0; GUST.k += (want - GUST.k) * Math.min(1, dt * 2);
  SWAY.g.value = GUST.k;
  const P = GUST.pts; P.visible = GUST.t > 0 && !war; if (!P.visible) return;
  const a = P.geometry.attributes.position.array, [wx, wz] = WIND, prog = 1 - GUST.t / 7;
  GUST.seed.forEach((s, i) => { const u = -70 + (prog * 140 + s.u0) * s.sp, sw = Math.sin(t * 2 + s.ph) * 2.5;
    a[i * 3] = u * wx - (s.v + sw) * wz; a[i * 3 + 1] = s.y + Math.sin(t * 3 + s.ph) * 1.2 + Math.sin(prog * Math.PI) * 2; a[i * 3 + 2] = u * wz + (s.v + sw) * wx; });
  P.geometry.attributes.position.needsUpdate = true; P.material.opacity = Math.min(1, Math.sin(Math.PI * prog) * 3);
}
function weatherTick(dt, t, n, war) {
  WX.left -= dt;
  if (WX.left <= 0) { let nx = WX_NEXT[WX.st]; if (nx === 'chuva' && (isWinter() || WX.forceSnow) && (WX.forceSnow || Math.random() < 0.65)) nx = 'neve'; if (nx === 'arcoiris' && (war || n > 0.4)) { WX.st = 'sol'; } else { WX.st = nx; } const [a, b] = WX_DUR[WX.st]; WX.left = a + Math.random() * (b - a);
    WX.storm = WX.st === 'chuva' && (WX.forceStorm || Math.random() < (has('tempestuoso') ? 0.6 : 0.35));
    if (WX.st === 'chuva') toast(WX.storm ? 'Tempestade! Raios cortam o céu: se um cair no cajado, o mago guarda a energia como mana.' : 'Começou a chover: a mata bebe a água e os familiares produzem +10%.', 4500);
    if (WX.st === 'neve') toast('Está nevando! O frio aguça a magia: produção +15%. Se a neve cobrir o chão, um boneco de neve aparece na clareira.', 5500);
    if (WX.st === 'arcoiris') { S.rainbows = (S.rainbows || 0) + 1; toast('Um arco-íris sobre a torre! Toda a produção +25% enquanto ele durar.', 5000); } }
  snowTick(dt, t, n, war);
  const wantK = WX.st === 'chuva' && !war ? 1 : 0, wantC = (WX.st === 'nublado' || WX.st === 'chuva' || WX.st === 'neve') ? 1 : 0, wantB = WX.st === 'arcoiris' && !war ? 1 : 0;
  WX.k += (wantK - WX.k) * Math.min(1, dt * 0.6); WX.cl += (wantC - WX.cl) * Math.min(1, dt * 0.4); WX.rb += (wantB - WX.rb) * Math.min(1, dt * (wantB ? 0.5 : 1));
  // céu e luz mais cinzas
  if (WX.cl > 0.01) { const g = WX.cl * (1 - n) * 0.45; scene.background.lerp(WX_GREY, g); if (scene.fog) scene.fog.color.copy(scene.background); sunLight.intensity *= 1 - 0.35 * WX.cl; if (clouds) clouds.userData.mat.color.multiplyScalar(1 - 0.3 * WX.cl); }
  stormTick(dt, t, n, war);
  // chuva: 700 riscos caindo em volta da torre (1 LineSegments, atualizado aqui)
  if (!WX.rain) {
    const N = 700, P = new Float32Array(N * 6); WX.seed = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = Math.random() * 6.28, r = 3 + Math.sqrt(Math.random()) * 46; WX.seed[i * 3] = Math.sin(a) * r; WX.seed[i * 3 + 1] = Math.random() * 40; WX.seed[i * 3 + 2] = Math.cos(a) * r; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    WX.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0, depthWrite: false })); WX.rain.frustumCulled = false; WX.rain.visible = false; scene.add(WX.rain);
  }
  WX.rain.visible = WX.k > 0.02;
  if (WX.rain.visible) { const a = WX.rain.geometry.attributes.position.array, s = WX.seed, N = s.length / 3, [wx, wz] = WIND, top = TH + 30;
    for (let i = 0; i < N; i++) { s[i * 3 + 1] -= dt * 38; if (s[i * 3 + 1] < 0) s[i * 3 + 1] += top; const x = s[i * 3], y = s[i * 3 + 1], z = s[i * 3 + 2];
      a[i * 6] = x; a[i * 6 + 1] = y; a[i * 6 + 2] = z; a[i * 6 + 3] = x - wx * 0.35; a[i * 6 + 4] = y - 1.3; a[i * 6 + 5] = z - wz * 0.35; }
    WX.rain.geometry.attributes.position.needsUpdate = true; WX.rain.material.opacity = 0.55 * WX.k; }
  // v231 (pedido do Vander): arco-íris de verdade em 3D, parado num lugar do mundo (antes era um anel chapado que girava junto com a câmera)
  if (!WX.bow) {
    const cols = ['#ff5a6a', '#ff9a4a', '#ffe066', '#6ee07a', '#5fd0ff', '#5a7bff', '#a066f0'], R = 58, tb = 1.5, parts = [];
    cols.forEach((c, k) => { const g = new THREE.TorusGeometry(R - k * tb * 1.7, tb, 7, 72, Math.PI).toNonIndexed(), cc = new THREE.Color(c), n = g.attributes.position.count, A = new Float32Array(n * 3);
      for (let v = 0; v < n; v++) { A[v * 3] = cc.r; A[v * 3 + 1] = cc.g; A[v * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(A, 3)); parts.push(g); });
    const N = parts.reduce((t, q) => t + q.attributes.position.count, 0), P = new Float32Array(N * 3), CL = new Float32Array(N * 3), NO = new Float32Array(N * 3); let o = 0;
    for (const q of parts) { P.set(q.attributes.position.array, o * 3); CL.set(q.attributes.color.array, o * 3); NO.set(q.attributes.normal.array, o * 3); o += q.attributes.position.count; q.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(CL, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(NO, 3));
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false });
    WX.bow = new THREE.Mesh(geo, mat); WX.bow.visible = false; WX.bow.renderOrder = -1;
    const a = WX.ba == null ? 3.7 : WX.ba, r = 232; // atrás da torre para quem olha da câmera inicial; o arco fica virado para a torre
    WX.bow.position.set(Math.sin(a) * r, terrY(Math.sin(a) * r, Math.cos(a) * r) - 6, Math.cos(a) * r); WX.bow.rotation.y = a; scene.add(WX.bow);
  }
  WX.bow.visible = WX.rb > 0.02 && !war;
  if (WX.bow.visible) WX.bow.material.opacity = Math.min(1, WX.rb * (1 - n) * 0.8);
}
const WX_GREY = THREEOK ? new THREE.Color('#8a96a8') : null;
// v153: neve (Points), chão e pinheiros embranquecem (SNOW.k nos shaders), lago congela e um boneco de neve aparece na clareira
const SNOWMAN_POS = { a: 2.45, r: 15.2 };
function buildSnowman() {
  const g = new THREE.Group(), wh = std('#f4f8ff'), coal = std('#1c1d26'), car = std('#ff8a2a'), wood = std('#6a4a30'), red = std('#e0404a'), hat = std('#262838'), band = std('#7fe3d4');
  g.add(mesh(new THREE.SphereGeometry(1.15, 14, 10), wh, 0, 0.95, 0)); g.add(mesh(new THREE.SphereGeometry(0.82, 14, 10), wh, 0, 2.5, 0)); g.add(mesh(new THREE.SphereGeometry(0.58, 14, 10), wh, 0, 3.65, 0));
  [[-0.2, 3.78, 0.5], [0.2, 3.78, 0.5], [0, 2.75, 0.78], [0, 2.4, 0.81], [0, 1.2, 1.1], [0, 0.85, 1.14]].forEach(([x, y, z]) => g.add(mesh(new THREE.SphereGeometry(0.08, 6, 5), coal, x, y, z)));
  const nose = mesh(new THREE.ConeGeometry(0.1, 0.6, 7), car, 0, 3.62, 0.78); nose.rotation.x = Math.PI / 2; g.add(nose);
  const sc = mesh(new THREE.TorusGeometry(0.62, 0.13, 6, 16), red, 0, 3.15, 0); sc.rotation.x = Math.PI / 2; g.add(sc);
  const tail = mesh(new THREE.BoxGeometry(0.26, 0.7, 0.08), red, 0.35, 2.82, 0.55); tail.rotation.z = 0.25; g.add(tail);
  [-1, 1].forEach(s => { const arm = mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.5, 5), wood, s * 1.25, 2.85, 0); arm.rotation.z = s * -1.0; g.add(arm);
    const f = mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.4, 4), wood, s * 1.78, 3.4, 0); f.rotation.z = s * -0.3; g.add(f); });
  g.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 14), hat, 0, 4.08, 0)); g.add(mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.7, 14), hat, 0, 4.45, 0)); g.add(mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 14), band, 0, 4.2, 0));
  const m = mergeByMat(g); const W = new THREE.Group(); W.add(m); m.userData.body = true;
  const x = Math.sin(SNOWMAN_POS.a) * SNOWMAN_POS.r, z = Math.cos(SNOWMAN_POS.a) * SNOWMAN_POS.r; W.position.set(x, Math.max(0, landH(SNOWMAN_POS.r)), z); W.rotation.y = Math.atan2(-x, -z) + 0.5; W.visible = false;
  scene.add(W); return W;
}
// v166: na chuva o mago abre um guarda-chuva de mana (cúpula translúcida com runas girando) sobre ele e a raposa; na neve a raposa pula atrás dos flocos
const UMB = { m: null, k: 0, drip: 0 };
function umbrellaTick(dt, t, war) {
  const want = WX.st === 'chuva' && !war && mage ? 1 : 0; UMB.k += (want - UMB.k) * Math.min(1, dt * 1.5);
  if (!UMB.m) { if (UMB.k < 0.01) return;
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: SWAY.t, k: { value: 0 } },
      vertexShader: 'varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float t; uniform float k; varying vec3 vP; varying vec3 vN;
        void main(){ float a = atan(vP.z, vP.x); float h = vP.y;
          float rim = 1.0 - abs(vN.z); float rib = smoothstep(0.92, 1.0, abs(sin(a * 4.0 + t * 0.6)));
          float band = smoothstep(0.03, 0.0, abs(h - 0.12)) + smoothstep(0.04, 0.0, abs(h - 0.55 - 0.03 * sin(a * 8.0 + t * 3.0)));
          float wave = 0.5 + 0.5 * sin(h * 18.0 - t * 4.0);
          vec3 c = mix(vec3(0.45, 0.95, 0.9), vec3(0.85, 1.0, 1.0), wave);
          float al = (0.12 + 0.35 * rim + 0.5 * rib + 0.6 * band) * k; gl_FragColor = vec4(c, al); }` });
    UMB.m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), mat); UMB.m.renderOrder = 3; scene.add(UMB.m); }
  UMB.m.visible = UMB.k > 0.01; if (!UMB.m.visible) return;
  const p = mage.getWorldPosition(_mv); const s = 2.6 * (0.3 + 0.7 * UMB.k) * (1 + 0.03 * Math.sin(t * 2.2));
  UMB.m.position.set(p.x + 0.6, p.y + 2.4 + 0.08 * Math.sin(t * 1.3), p.z); UMB.m.scale.set(s, s * 0.8, s); UMB.m.rotation.y = t * 0.3; UMB.m.material.uniforms.k.value = UMB.k;
  UMB.drip -= dt; if (UMB.drip <= 0 && UMB.k > 0.6) { UMB.drip = 0.35 + Math.random() * 0.5; const a = Math.random() * 6.28; burst3(_pv.set(UMB.m.position.x + Math.cos(a) * s * 0.85, UMB.m.position.y + s * 0.25, UMB.m.position.z + Math.sin(a) * s * 0.85), 3, '#cfe0ff'); }
}
// v168: tempestade (35% das chuvas): céu mais escuro, raios em zigue-zague (uma fita só, refeita a cada raio) com clarão; 1 em 4 cai no cajado = 20 s de produção
const _c3 = THREEOK ? new THREE.Color() : null;
const STORM = { k: 0, next: 4, f: 0, bolt: null, glow: null, staff: false };
function stormBolt(to) {
  const N = 18, cam = camera.matrixWorld.elements, rx = cam[0], rz = cam[2];
  const top = _pv.set(to.x + (Math.random() - 0.5) * 18, to.y + 55, to.z + (Math.random() - 0.5) * 18), pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N, j = i === 0 || i === N ? 0 : (1 - u * 0.5) * 2.2; pts.push([top.x + (to.x - top.x) * u + (Math.random() - 0.5) * j, top.y + (to.y - top.y) * u, top.z + (to.z - top.z) * u + (Math.random() - 0.5) * j]); }
  for (const [m, W] of [[STORM.bolt, 0.5], [STORM.glow, 2.0]]) { const P = m.geometry.attributes.position.array;
  for (let i = 0; i < N; i++) { const [a, b] = [pts[i], pts[i + 1]], w = W * (1.4 - i / N), o = i * 18;
    const q = [[a[0] - rx * w, a[1], a[2] - rz * w], [a[0] + rx * w, a[1], a[2] + rz * w], [b[0] - rx * w, b[1], b[2] - rz * w], [b[0] + rx * w, b[1], b[2] + rz * w]];
    [q[0], q[1], q[2], q[1], q[3], q[2]].forEach((v, k) => { P[o + k * 3] = v[0]; P[o + k * 3 + 1] = v[1]; P[o + k * 3 + 2] = v[2]; }); }
  m.geometry.attributes.position.needsUpdate = true; }
}
function stormTick(dt, t, n, war) {
  const on = WX.storm && WX.st === 'chuva' && !war; STORM.k += ((on ? 1 : 0) - STORM.k) * Math.min(1, dt * 0.5);
  if (STORM.k > 0.01) { scene.background.multiplyScalar(1 - 0.35 * STORM.k); if (scene.fog) scene.fog.color.copy(scene.background); sunLight.intensity *= 1 - 0.3 * STORM.k; }
  if (STORM.f > 0) { STORM.f = Math.max(0, STORM.f - dt * 3.2); const fl = STORM.f * (0.6 + 0.4 * Math.sin(t * 70)); hemi.intensity += 0.7 * fl; sunLight.intensity += 0.4 * fl; scene.background.lerp(_c3.set('#c8d6f0'), 0.3 * fl);
    if (STORM.bolt) { STORM.bolt.visible = STORM.glow.visible = STORM.f > 0.25 && (STORM.f > 0.7 || Math.sin(t * 55) > -0.6); STORM.glow.material.opacity = 0.7 * STORM.f; }
    const ov = $('boltFx'); if (ov) ov.style.opacity = (0.22 * fl).toFixed(2); }
  if (!on || WX.k < 0.6) return;
  STORM.next -= dt; if (STORM.next > 0) return; STORM.next = 3 + Math.random() * 6;
  if (!STORM.bolt) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18 * 18), 3));
    STORM.bolt = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fffbe6', side: THREE.DoubleSide, fog: false, depthWrite: false, transparent: true })); STORM.bolt.renderOrder = 6; STORM.bolt.frustumCulled = false;
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18 * 18), 3));
    STORM.glow = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ color: '#6f9cff', side: THREE.DoubleSide, fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending })); STORM.glow.renderOrder = 5; STORM.glow.frustumCulled = false;
    scene.add(STORM.bolt, STORM.glow); const d = document.createElement('div'); d.id = 'boltFx'; document.body.appendChild(d); }
  STORM.staff = !!mage && Math.random() < (has('pararaios') ? 0.5 : 0.25);
  const to = STORM.staff ? staffTip(new THREE.Vector3()) : (() => { const a = camYaw + (Math.random() - 0.5) * 0.9 + Math.PI, r = 40 + Math.random() * 35; return new THREE.Vector3(Math.sin(a) * r, Math.max(0, landH(r)) + 6, Math.cos(a) * r); })();
  stormBolt(to); STORM.f = 1; burst3(to, STORM.staff ? 26 : 10, '#dff0ff');
  if (STORM.staff) { const v = Math.max(10, (mps() + mpc()) * 20); gain(v); S.bolts = (S.bolts || 0) + 1; pulse = Math.max(pulse, 2.6); SND.play('feitico');
    const s = toScreen(to), vr = $('view').getBoundingClientRect(); floatText(`Raio no cajado! +${fmt(v)}`, s.x, s.y - 30, '#dff0ff'); flyGems(s.x, s.y, 'mana', 8);
    if (S.bolts === 1) toast(`Um raio caiu no cajado e virou mana: +${fmt(v)}!`, 4000); }
}
// v167: vagalumes de noite: 40 luzinhas (um Points só, piscam no shader) passeiam pela clareira; tocar num pega o vagalume (8 s de produção); 10 numa noite enchem o pote (+60 s)
const VAG = { pts: null, d: [], k: 0, night: 0, jar: 0, N: 40 };
function fireflyTick(dt, t, n, war) {
  const want = n > 0.35 && !war ? Math.min(1, (n - 0.35) / 0.3) : 0; VAG.k += (want - VAG.k) * Math.min(1, dt * 0.8);
  if (n < 0.2 && VAG.jar) VAG.jar = 0; // amanheceu: pote vazio de novo
  if (!VAG.pts) { if (VAG.k < 0.01) return;
    const N = VAG.N, pos = new Float32Array(N * 3), ph = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, r = 9 + Math.random() * 15; VAG.d.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.7 + Math.random() * 2, ph: Math.random() * 9, sp: 0.25 + Math.random() * 0.3, off: 0 }); ph[i * 2] = Math.random() * 9; ph[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('ph', new THREE.BufferAttribute(ph, 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: SWAY.t, k: { value: 0 }, px: { value: renderer.getPixelRatio() } },
      vertexShader: 'attribute vec2 ph; uniform float t; uniform float k; uniform float px; varying float vB; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float b = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(t * (1.6 + fract(ph.x) * 1.4) + ph.x * 7.0), 3.0); vB = b * k * ph.y; gl_PointSize = ph.y * px * (14.0 + 10.0 * b) * (30.0 / -mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vB; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); float core = smoothstep(0.16, 0.05, d); float halo = smoothstep(0.5, 0.0, d); vec3 col = mix(vec3(0.75, 1.0, 0.35), vec3(1.0, 1.0, 0.85), core); gl_FragColor = vec4(col * (halo * 0.55 + core) * vB, 1.0); }' });
    VAG.pts = new THREE.Points(g, m); VAG.pts.frustumCulled = false; VAG.pts.renderOrder = 4; scene.add(VAG.pts); }
  VAG.pts.visible = VAG.k > 0.01; if (!VAG.pts.visible) return; VAG.pts.material.uniforms.k.value = VAG.k;
  const P = VAG.pts.geometry.attributes.position, A = VAG.pts.geometry.attributes.ph; let ch = false;
  VAG.d.forEach((f, i) => { const u = t * f.sp + f.ph, x = f.x + Math.sin(u) * 2.6 + Math.sin(u * 2.3) * 0.6, z = f.z + Math.sin(u * 0.7) * 2.2, y = f.y + Math.sin(u * 1.9) * 0.5 + Math.max(0, landH(Math.hypot(x, z)));
    P.setXYZ(i, x, y, z); if (f.off > 0) { f.off -= dt; if (f.off <= 0) { A.setY(i, 1); ch = true; } } });
  P.needsUpdate = true; if (ch) A.needsUpdate = true;
}
function fireflyHit(x, y) {
  if (!THREEOK || !VAG.pts || !VAG.pts.visible || VAG.k < 0.5) return false;
  const P = VAG.pts.geometry.attributes.position, A = VAG.pts.geometry.attributes.ph; let bi = -1, bd = 28;
  for (let i = 0; i < VAG.N; i++) { if (VAG.d[i].off > 0) continue; const s = toScreen(_pv.set(P.getX(i), P.getY(i), P.getZ(i))), d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; bi = i; } }
  if (bi < 0) return false;
  VAG.d[bi].off = 25; A.setY(bi, 0); A.needsUpdate = true; const p = new THREE.Vector3(P.getX(bi), P.getY(bi), P.getZ(bi));
  const per = has('lanterna') ? 16 : 8, v = Math.max(5, (mps() + mpc()) * per); gain(v); S.flies = (S.flies || 0) + 1; VAG.jar++;
  floatText(`+${fmt(v)}`, x, y - 20, '#d8ff7a'); flyGems(x, y, 'mana', 4); burst3(p, 8, '#e6ff8a'); SND.play('cometa');
  const cap = has('potevidro') ? 7 : 10;
  if (VAG.jar === cap) { const b = (mps() + mpc()) * 60 * (has('lanterna') ? 2 : 1); gain(b); S.jars = (S.jars || 0) + 1; burst3(p, 30, '#fff7a8'); floatText(`Pote cheio! +${fmt(b)}`, x, y - 50, '#fff7a8'); toast(`Pote de vagalumes cheio! +${fmt(b)} de mana. Solte-os e pegue mais amanhã à noite.`, 4000); }
  else if (S.flies === 1) toast(`Você pegou um vagalume: +${fmt(v)} de mana. Pegue ${cap} numa mesma noite para encher o pote.`, 4500);
  return true;
}
// v170: Natal na clareira (dezembro até 6 de janeiro): pinheiro enfeitado com pisca-pisca; a cada 2–3 min uma bola de Natal brilhante aparece flutuando: tocar pendura na árvore (+30 s de produção, +1% de produção na temporada, até 30). Com 30, a estrela do topo acende.
const XMAS_POS = { a: -0.32, r: 23.3 }, XMAS_MAX = 30;
const XMAS = { g: null, orn: null, lights: null, star: null, drop: null, next: 20, dropT: 0, shake: 0, pop: -1, popT: 0, slots: [], force: false, shown: -1 };
function isFestive() { if (XMAS.force) return true; const d = new Date(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 6); }
function xmasSeason() { const d = new Date(); return d.getMonth() === 11 ? d.getFullYear() : d.getFullYear() - 1; }
function xmasOrn() { if (!isFestive()) return 0; const X = S.xmas; return X && X.yr === xmasSeason() ? X.orn || 0 : 0; }
const xmasMult = () => 1 + 0.01 * xmasOrn();
const XCOL = ['#e0404a', '#f2c45a', '#4aa8ff', '#b06aff', '#7fe3d4', '#ff8ad0'];
function buildXmas() {
  const g = new THREE.Group(), trunk = std('#6a4a30'), g1 = std('#2f8a4a'), snow = std('#f4f8ff');
  g.add(mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.2, 8), trunk, 0, 0.6, 0));
  [[2.5, 2.2, 1.5], [2.0, 2.0, 2.9], [1.5, 1.8, 4.2], [1.0, 1.6, 5.4]].forEach(([r, h, y], i) => { g.add(mesh(new THREE.ConeGeometry(r, h, 10), g1, 0, y, 0)); const s = mesh(new THREE.ConeGeometry(r * 0.42, h * 0.3, 10), snow, 0, y + h * 0.36, 0); g.add(s); });
  const red = std('#e0404a'), gold = std('#f2c45a'), XM = { '#e0404a': red, '#f2c45a': gold, '#f4f8ff': snow };
  const box = (w, h, d, x, z, ry, c, rb) => { const b = mesh(new THREE.BoxGeometry(w, h, d), XM[c], x, h / 2, z); b.rotation.y = ry; g.add(b); const r1 = mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.14), XM[rb], x, h / 2, z); r1.rotation.y = ry; g.add(r1); const r2 = mesh(new THREE.BoxGeometry(0.14, h + 0.04, d + 0.04), XM[rb], x, h / 2, z); r2.rotation.y = ry; g.add(r2); };
  box(0.9, 0.7, 0.9, 1.7, 1.4, 0.4, '#e0404a', '#f2c45a'); box(0.7, 0.55, 0.7, -1.5, 1.6, -0.3, '#f4f8ff', '#e0404a'); box(1.1, 0.5, 0.8, 0.2, 2.3, 0.1, '#f2c45a', '#e0404a'); box(0.6, 0.8, 0.6, -2.1, 0.2, 0.7, '#e0404a', '#f4f8ff');
  const body = mergeByMat(g); const W = new THREE.Group(); W.add(body);
  // estrela no topo
  const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.26 : 0.6; const px = Math.sin(a) * r, py = Math.cos(a) * r; i ? sh.lineTo(px, py) : sh.moveTo(px, py); } sh.closePath();
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }), glow('#ffd36a', 0.3)); star.geometry.center(); star.position.y = 6.75; outline(star); W.add(star); XMAS.star = star;
  // bolas: espiral nos cones
  for (let i = 0; i < XMAS_MAX; i++) { const u = (i + 0.5) / XMAS_MAX, y = 0.9 + u * 5.0, r = 2.35 * (1 - u * 0.82) + 0.12, a = i * 2.4; XMAS.slots.push([Math.sin(a) * r, y, Math.cos(a) * r]); }
  const orn = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), std('#ffffff', { flatShading: false }), XMAS_MAX), cc = new THREE.Color();
  for (let i = 0; i < XMAS_MAX; i++) orn.setColorAt(i, cc.set(XCOL[i % XCOL.length])); orn.frustumCulled = false; outline(orn); W.add(orn); XMAS.orn = orn;
  // pisca-pisca: 70 pontos na guirlanda (um Points só, pisca no shader)
  const N = 70, P = new Float32Array(N * 3), C = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const u = i / N, y = 0.8 + u * 5.1, r = 2.45 * (1 - u * 0.84) + 0.05, a = u * Math.PI * 2 * 5.5; P.set([Math.sin(a) * r, y, Math.cos(a) * r], i * 3); cc.set(['#ffdf6a', '#ff5a6a', '#6ac8ff', '#9aff8a'][i % 4]); C.set([cc.r, cc.g, cc.b], i * 3); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(P, 3)); lg.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const lm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: SWAY.t, k: { value: 1 }, px: { value: renderer.getPixelRatio() } },
    vertexShader: 'attribute vec3 color; uniform float t; uniform float k; uniform float px; varying vec3 vC; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float b = step(0.0, sin(t * 2.2 + floor(mod(position.y * 13.7, 4.0)) * 1.57)) * 0.7 + 0.3; vC = color * b * k; gl_PointSize = px * (10.0 + 8.0 * b) * (30.0 / -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); float core = smoothstep(0.18, 0.05, d); gl_FragColor = vec4((vC * a * 0.8 + vec3(core) * 0.6 * length(vC)), 1.0); }' });
  const lights = new THREE.Points(lg, lm); lights.frustumCulled = false; lights.renderOrder = 4; W.add(lights); XMAS.lights = lights;
  const x = Math.sin(XMAS_POS.a) * XMAS_POS.r, z = Math.cos(XMAS_POS.a) * XMAS_POS.r; W.position.set(x, Math.max(0, landH(XMAS_POS.r)), z); W.rotation.y = Math.atan2(-x, -z);
  // bola que aparece para pendurar
  const d = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), glow('#ff5a6a', 0.55)); d.visible = false; outline(d); const cap = mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.22, 8), std('#f2c45a'), 0, 0.62, 0); d.add(cap); scene.add(d); XMAS.drop = d;
  scene.add(W); XMAS.g = W;
}
function xmasTick(dt, t, n, war) {
  const fest = isFestive();
  if (!fest) { if (XMAS.g) XMAS.g.visible = false; if (XMAS.drop) XMAS.drop.visible = false; return; }
  if (!S.xmas || S.xmas.yr !== xmasSeason()) S.xmas = { yr: xmasSeason(), orn: 0 };
  if (!XMAS.g) buildXmas();
  XMAS.g.visible = !war; if (war) { XMAS.drop.visible = false; return; }
  const o = S.xmas.orn;
  if (XMAS.shown !== o) { XMAS.shown = o; for (let i = 0; i < XMAS_MAX; i++) { const [x, y, z] = XMAS.slots[i]; _sd.position.set(x, y, z); _sd.rotation.set(0, 0, 0); _sd.scale.setScalar(i < o ? 1 : 0.0001); _sd.updateMatrix(); XMAS.orn.setMatrixAt(i, _sd.matrix); } XMAS.orn.instanceMatrix.needsUpdate = true; }
  if (XMAS.popT > 0 && XMAS.pop >= 0) { XMAS.popT = Math.max(0, XMAS.popT - dt); const k = 1 - XMAS.popT / 0.6, [x, y, z] = XMAS.slots[XMAS.pop]; _sd.position.set(x, y, z); _sd.scale.setScalar(Math.max(0.0001, k < 0.6 ? k / 0.6 * 1.5 : 1.5 - (k - 0.6) / 0.4 * 0.5)); _sd.updateMatrix(); XMAS.orn.setMatrixAt(XMAS.pop, _sd.matrix); XMAS.orn.instanceMatrix.needsUpdate = true; }
  XMAS.lights.material.uniforms.k.value = 0.45 + 0.55 * n;
  const full = o >= XMAS_MAX; XMAS.star.rotation.y = t * (full ? 1.6 : 0.5); XMAS.star.material.emissiveIntensity = full ? 1.1 + 0.4 * Math.sin(t * 3) : 0.25;
  if (XMAS.shake > 0) { XMAS.shake = Math.max(0, XMAS.shake - dt); const k = XMAS.shake / 0.7; XMAS.g.rotation.z = Math.sin(t * 30) * 0.05 * k; XMAS.g.rotation.x = Math.cos(t * 26) * 0.03 * k; } else { XMAS.g.rotation.z = 0; XMAS.g.rotation.x = 0; }
  const D = XMAS.drop;
  if (!D.visible) { if (full) return; XMAS.next -= dt; if (XMAS.next > 0) return; XMAS.next = (has('festao') ? 70 : 120) + Math.random() * 80; XMAS.dropT = 60; D.visible = true; D.userData.ph = Math.random() * 6; D.userData.ang = (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 0.5); D.material.color.set(XCOL[o % XCOL.length]); D.material.emissive.set(XCOL[o % XCOL.length]); }
  XMAS.dropT -= dt; const k = Math.min(1, XMAS.dropT / 3, (60 - XMAS.dropT) / 0.6);
  if (XMAS.dropT <= 0) { D.visible = false; return; }
  const a = XMAS.g.rotation.y + D.userData.ang; _pv.set(Math.sin(a) * 3.6, 2.6 + Math.sin(t * 1.6 + D.userData.ph) * 0.5, Math.cos(a) * 3.6).add(XMAS.g.position);
  D.position.copy(_pv); D.scale.setScalar(Math.max(0.01, k) * (1 + 0.08 * Math.sin(t * 6))); D.rotation.z = Math.sin(t * 2) * 0.3;
  D.userData.sp = (D.userData.sp || 0) - dt; if (D.userData.sp <= 0) { D.userData.sp = 0.9; burst3(D.position.clone(), 4, '#fff3c0'); }
}
function xmasHit(x, y) {
  if (!THREEOK || !XMAS.g || !XMAS.g.visible) return false;
  const D = XMAS.drop;
  if (D.visible && XMAS.dropT > 0.5) { const s = toScreen(D.position); if (Math.hypot(s.x - x, s.y - y) < 48) {
    const i = S.xmas.orn; S.xmas.orn = Math.min(XMAS_MAX, i + 1); D.visible = false; XMAS.pop = i; XMAS.popT = 0.6; XMAS.shown = -2;
    const v = Math.max(10, (mps() + mpc()) * 30 * (has('festao') ? 2 : 1)); gain(v); S.xmasTotal = (S.xmasTotal || 0) + 1;
    const to = XMAS.g.localToWorld(_pv.set(...XMAS.slots[i])); manaShot(to.clone(), { from: D.position, color: XCOL[i % XCOL.length], dur: 0.5 }); burst3(D.position.clone(), 18, '#fff3c0'); SND.play('cometa');
    floatText(`+${fmt(v)}`, x, y - 24, '#ffd36a'); flyGems(x, y, 'mana', 8);
    skinCheck();
    if (S.xmas.orn === festaDe('natal').metade) toast(`Bola ${S.xmas.orn}/${XMAS_MAX} na árvore. A raposa ganhou os Chifres de Rena! Vista em Cosméticos. Com a árvore completa, vem o manto Bom Velhinho.`, 7000);
    else if (S.xmas.orn >= XMAS_MAX) { burst3(XMAS.star.getWorldPosition(new THREE.Vector3()), 60, '#ffd36a'); SND.play('reliquia'); toast('A árvore está completa e a estrela acendeu! Feliz Natal na torre: produção +30% até 6 de janeiro. E o manto Bom Velhinho é seu: vista em Cosméticos.', 7000); }
    else toast(i === 0 ? `Bola pendurada na árvore de Natal: +${fmt(v)} de mana e +1% de produção até 6 de janeiro. Outras vão aparecer perto do pinheiro.` : `Bola ${S.xmas.orn}/${XMAS_MAX} na árvore: +${fmt(v)} de mana. Produção +${S.xmas.orn}% na temporada.`, i === 0 ? 5500 : 2500);
    return true; } }
  const c = toScreen(_pv.set(0, 3, 0).add(XMAS.g.position)), c2 = toScreen(_pv.set(0, 6, 0).add(XMAS.g.position)), h = Math.abs(c.y - c2.y);
  if (Math.abs(x - c.x) < h * 0.5 && y > c2.y - h * 0.3 && y < c.y + h * 0.9) { XMAS.shake = 0.7; burst3(_pv.set(0, 4, 0).add(XMAS.g.position), 14, '#f4f8ff'); return true; }
  return false;
}
// v171: Baú Encantado: de tempos em tempos um baú cai do céu na clareira; toque nele várias vezes até a tampa abrir (madeira, prata ou ouro)
const CHEST_KIND = [
  { id: 'madeira', name: 'Baú de Madeira', col: '#a8774c', band: '#3a3848', glow: '#ffe7a0', p: 0.7, sec: 60, xp: 0, sh: 0 },
  { id: 'prata', name: 'Baú de Prata', col: '#c4cede', band: '#5a6688', glow: '#cfe6ff', p: 0.25, sec: 180, xp: 20, sh: 0 },
  { id: 'ouro', name: 'Baú de Ouro', col: '#f2c45a', band: '#fff3c0', glow: '#ffd36a', p: 0.05, sec: 600, xp: 60, sh: 3 } ];
const CHEST = { g: null, kind: null, next: 90, st: 'off', t: 0, taps: 0, shake: 0, life: 0, tex: null, glint: 2 };
const chestNeed = () => has('chavemestra') ? 5 : 10;
function plankCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#e8e2d8'; g.fillRect(0, 0, 128, 128);
  let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < 4; j++) { const y = j * 32; const k = 215 + Math.round(rnd() * 30); g.fillStyle = `rgb(${k},${k - 6},${k - 14})`; g.fillRect(0, y + 2, 128, 28);
    g.strokeStyle = 'rgba(60,40,20,.28)'; g.lineWidth = 1.5; for (let i = 0; i < 5; i++) { const yy = y + 6 + rnd() * 20; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(40, yy + (rnd() - 0.5) * 8, 80, yy + (rnd() - 0.5) * 8, 128, yy); g.stroke(); }
    g.fillStyle = 'rgba(60,40,20,.35)'; g.beginPath(); g.ellipse(20 + rnd() * 90, y + 16, 5, 3, 0, 0, 7); g.fill();
    g.fillStyle = '#1a1420'; g.fillRect(0, y, 128, 2.5); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, y + 3, 128, 2); }
  return c;
}
function buildChest(K) {
  if (CHEST.g) { scene.remove(CHEST.g); disposeTree(CHEST.g); }
  if (!CHEST.tex) { CHEST.tex = _tex(plankCanvas(), 1, 1); CHEST.tex.userData = { keep: true }; }
  const G = new THREE.Group(), wood = std(K.col, { map: CHEST.tex }), band = std(K.band), dark = std('#120f1c');
  const body = new THREE.Group(); body.add(mesh(new THREE.BoxGeometry(1.5, 0.85, 1.0), wood, 0, 0.425, 0));
  for (const x of [-0.55, 0.55]) body.add(mesh(new THREE.BoxGeometry(0.14, 0.88, 1.04), band, x, 0.43, 0));
  body.add(mesh(new THREE.BoxGeometry(0.32, 0.34, 0.08), band, 0, 0.62, 0.52)); body.add(mesh(new THREE.BoxGeometry(0.07, 0.14, 0.04), dark, 0, 0.58, 0.57));
  const B = mergeByMat(body); G.add(B);
  const lid = new THREE.Group(); lid.position.set(0, 0.85, -0.5); // dobradiça atrás
  const lg = new THREE.Group(); const cyl = mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 14, 1, false, 0, Math.PI), wood, 0, 0, 0.5); cyl.rotation.z = Math.PI / 2; cyl.rotation.y = 0; lg.add(cyl); lg.add(mesh(new THREE.BoxGeometry(1.48, 0.06, 0.98), std('#3a2418'), 0, 0.03, 0.5));
  const capL = mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 14, 1, false, 0, Math.PI), band, -0.55, 0, 0.5); capL.rotation.z = Math.PI / 2; lg.add(capL);
  const capR = mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 14, 1, false, 0, Math.PI), band, 0.55, 0, 0.5); capR.rotation.z = Math.PI / 2; lg.add(capR);
  lid.add(mergeByMat(lg)); G.add(lid);
  const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex('rgba(255,250,220,1)', 'rgba(255,220,120,.35)'), color: K.glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  light.position.set(0, 0.95, 0); light.scale.setScalar(0.1); G.add(light);
  outline(G); G.userData = { lid, light, body: B }; scene.add(G); return G;
}
function chestSpot() {
  const bk = document.querySelector('.book'), br = bk ? bk.getBoundingClientRect() : null, vr = $('view').getBoundingClientRect();
  for (let i = 0; i < 16; i++) { const a = camYaw + (Math.random() < 0.5 ? -1 : 1) * (1.7 + Math.random() * 0.9), r = 9 + Math.random() * 3; const p = new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r);
    if (Math.hypot(p.x - POND.x, p.z - POND.z) < POND.r + 3) continue; const s = toScreen(p), sx = s.x + vr.left, sy = s.y + vr.top;
    if (s.x < 60 || s.y < H * 0.35 || s.x > W - 60 || s.y > H - 90) continue; if (br && br.width > 0 && sx > br.left - 60 && sx < br.right + 60 && sy > br.top - 60 && sy < br.bottom + 60) continue;
    p.y = Math.max(0, landH(r)); return p; }
  return null;
}
/* ---------- v198: Balão da Sorte: de vez em quando um balão de arco-íris passa na frente da torre; um toque e ele solta um presente ---------- */
const BAL = { g: null, st: 'off', t: 0, s: 0, next: 150, dir: 1, right: null, tow: null, spark: 0, force: false };
const balDur = () => has('ancora') ? 90 : 45;
function buildBalloon() {
  const g = new THREE.Group();
  const env = new THREE.SphereGeometry(1, 14, 10), P = env.attributes.position, col = new Float32Array(P.count * 3), RB = ['#ff5a6a', '#ff9a3a', '#ffd34a', '#6fd36a', '#4aa8ff', '#8f5cff', '#ff7ab0'].map(c => new THREE.Color(c));
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = y < 0 ? 1 + y * 0.58 : 1; P.setXYZ(i, x * s, y * 1.12, z * s); const c = RB[Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI * 2) * 14 + 0.5) % 7]; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  env.computeVertexNormals(); env.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const e = mesh(env, toonMat({ color: '#ffffff', vertexColors: true })); e.scale.setScalar(1.7); g.add(e);
  const wood = std('#a8743f'), gift = std('#ff7ab0'), rib = std('#ffd34a');
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.6, 0.9), wood, 0, -2.95, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const r = mesh(new THREE.BoxGeometry(0.05, 1.1, 0.05), wood, x * 0.38, -2.25, z * 0.38); r.rotation.set(z * 0.28, 0, -x * 0.28); g.add(r); }
  const box = new THREE.Group(); box.position.set(0, -2.4, 0); box.add(mesh(new THREE.BoxGeometry(0.62, 0.5, 0.62), gift, 0, 0, 0), mesh(new THREE.BoxGeometry(0.66, 0.54, 0.14), rib, 0, 0, 0), mesh(new THREE.BoxGeometry(0.14, 0.54, 0.66), rib, 0, 0, 0)); { const b = mesh(new THREE.TorusGeometry(0.14, 0.05, 6, 10), rib, 0, 0.32, 0); b.rotation.y = 0.8; box.add(b); } g.add(box);
  g.userData.box = box; g.userData.env = e; outline(g); g.visible = false; scene.add(g); BAL.g = g;
}
function balPos(s, t) { return _bv.copy(BAL.right).multiplyScalar(BAL.dir * (-17 + 34 * s)).addScaledVector(BAL.tow, 7).setY(TH * 0.55 + 5 + Math.sin(t * 1.3) * 0.6); }
const _bv = THREEOK ? new THREE.Vector3() : null;
function balloonTick(dt, t, war) {
  const B = BAL; if (!THREEOK) return; if (!B.g) buildBalloon(); const G = B.g;
  if (B.st === 'off') { G.visible = false; if (war || document.hidden || CYC.phase !== 'day' || CYC.left < 25) return; B.next -= dt; if (B.next > 0 && !B.force) return;
    B.force = false; B.next = 300 + Math.random() * 240; B.st = 'fly'; B.s = 0; B.dir = Math.random() < 0.5 ? -1 : 1;
    B.tow = new THREE.Vector3(camera.position.x, 0, camera.position.z).normalize(); B.right = new THREE.Vector3(-B.tow.z, 0, B.tow.x);
    if (!S.balloons) toast('Um Balão da Sorte está passando! Toque nele para pegar o presente.', 5000); }
  if (war && B.st === 'fly') { B.st = 'off'; return; }
  G.visible = true;
  if (B.st === 'fly') { B.s += dt / balDur(); if (B.s >= 1) { B.st = 'off'; return; }
    G.position.copy(balPos(B.s, t)); G.rotation.set(Math.sin(t * 0.9) * 0.06, t * 0.3, Math.cos(t * 0.7) * 0.06); G.scale.setScalar(Math.min(1, B.s * 12, (1 - B.s) * 12));
    G.userData.box.rotation.y = Math.sin(t * 2) * 0.2; B.spark -= dt; if (B.spark <= 0) { B.spark = 0.5; burst3(_pv.copy(G.position).setY(G.position.y - 2.4), 2, '#ffd34a'); } }
  else if (B.st === 'pop') { B.t += dt; const k = Math.min(1, B.t / 1.4); G.position.y += dt * (4 + k * 10); G.scale.setScalar(Math.max(0.01, 1 - k * k)); G.rotation.y += dt * 4; G.userData.box.visible = false; if (k >= 1) { B.st = 'off'; G.userData.box.visible = true; } }
}
function balloonHit(x, y) {
  const B = BAL; if (!THREEOK || !B.g || B.st !== 'fly') return false;
  const s = toScreen(_pv.copy(B.g.position).setY(B.g.position.y - 0.8)), s2 = toScreen(_pv.copy(B.g.position).setY(B.g.position.y + 1.9)), R = Math.max(44, Math.abs(s.y - s2.y) * 1.05);
  if (Math.hypot(s.x - x, s.y - y) > R) return false;
  const k = has('ancora') ? 2 : 1, v = Math.max(50, (mps() + mpc()) * 120) * k; gain(v); const parts = [`+${fmt(v)} de mana`];
  if (hordesOpen()) { const sh = Math.ceil(shardPer(Math.max(1, S.bestWave || 1)) * 0.5 * k); S.shards += sh; parts.push(`+${fmt(sh)} Fragmentos`); }
  petXp(15 * k); parts.push(`+${15 * k} xp para a raposa`); S.balloons = (S.balloons || 0) + 1;
  const bp = B.g.userData.box.getWorldPosition(new THREE.Vector3()); for (const c of ['#ff5a6a', '#ffd34a', '#6fd36a', '#4aa8ff', '#ff7ab0']) burst3(bp, 9, c); ringFx(bp, 2.2, '#ffd34a');
  B.st = 'pop'; B.t = 0; SND.play('reliquia'); floatText('Balão da Sorte!', x, y - 40, '#ff9ad5'); floatText(parts[0], x, y - 12, '#ffffff'); flyGems(x, y, 'mana', 12);
  toast(`Balão da Sorte: ${parts.join(', ')}.`, 4500); return true;
}
function chestTick(dt, t, war) {
  const C = CHEST;
  if (C.st === 'off') { if (war) return; C.next -= dt; if (C.next > 0) return; const p = chestSpot(); if (!p) { C.next = 15; return; }
    let r = Math.random(), K = CHEST_KIND[0]; for (const k of CHEST_KIND) { if (r < k.p) { K = k; break; } r -= k.p; } if (C.forceKind) K = CHEST_KIND.find(k => k.id === C.forceKind) || K;
    C.kind = K; C.g = buildChest(K); C.g.position.copy(p); C.g.userData.sc = 1.3; C.g.userData.y0 = p.y; C.g.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) + (Math.random() - 0.5) * 0.6;
    C.st = 'drop'; C.t = 0; C.taps = 0; C.life = 90; return; }
  const G = C.g, U = G.userData; if (war && C.st !== 'open') { C.st = 'gone'; C.t = 0; }
  C.t += dt;
  if (C.st === 'drop') { const k = Math.min(1, C.t / 0.7); G.position.y = U.y0 + (1 - k * k) * 9; G.scale.setScalar(U.sc);
    if (k >= 1) { C.st = 'land'; C.t = 0; burst3(G.position.clone(), 16, '#d8c8a8'); SND.play('golpe'); } return; }
  if (C.st === 'land') { const k = Math.min(1, C.t / 0.45), sq = Math.sin(k * Math.PI) * 0.25 * (1 - k); G.scale.set(U.sc * (1 + sq), U.sc * (1 - sq), U.sc * (1 + sq)); G.position.y = U.y0; if (k >= 1) { C.st = 'idle'; C.t = 0; if (!S.chests || !S.chests.n) toast('Um baú caiu na clareira! Toque nele várias vezes para abrir.', 4500); } return; }
  if (C.st === 'idle') {
    C.life -= dt; if (C.life <= 0) { C.st = 'gone'; C.t = 0; return; }
    C.shake = Math.max(0, C.shake - dt); const sk = C.shake / 0.25, w = Math.sin(t * 50) * 0.12 * sk + (Math.sin(t * 2.1) > 0.97 ? Math.sin(t * 40) * 0.05 : 0);
    G.rotation.z = w; G.scale.set(U.sc * (1 + 0.08 * sk), U.sc * (1 - 0.06 * sk), U.sc * (1 + 0.08 * sk)); U.lid.rotation.x = -0.18 * sk - 0.05 * (C.taps / chestNeed()) * (0.5 + 0.5 * Math.sin(t * 8));
    const f = C.taps / chestNeed(); U.light.material.opacity = f * (0.6 + 0.3 * Math.sin(t * 10)); U.light.scale.setScalar(0.4 + 1.8 * f);
    C.glint -= dt; if (C.glint <= 0) { C.glint = 1.5 + Math.random() * 2; burst3(_pv.set(0, 1.1, 0.4).applyMatrix4(G.matrixWorld), 3, C.kind.glow); }
    return; }
  if (C.st === 'open') { const k = Math.min(1, C.t / 0.5); U.lid.rotation.x = -(1.95 + Math.sin(k * Math.PI) * 0.35) * k; G.rotation.z = 0; G.scale.setScalar(U.sc);
    U.light.material.opacity = Math.max(0, 1 - C.t / 2.5); U.light.scale.setScalar(2.4 + C.t * 1.5); U.light.position.y = 0.95 + C.t * 0.5;
    if (C.t > 0.15 && !U.fount) { U.fount = 1; for (let i = 0; i < 6; i++) setTimeout(() => { if (C.g === G) { burst3(_pv.set(0, 1.2, 0).applyMatrix4(G.matrixWorld), 10, i % 2 ? '#ffd36a' : C.kind.glow); manaShot(staffTip(), { from: _pv.set(0, 1.2, 0).applyMatrix4(G.matrixWorld), color: '#ffd36a', dur: 0.6, arc: 3 }); } }, i * 120); }
    if (C.t > 3.2) { C.st = 'gone'; C.t = 0; } return; }
  if (C.st === 'gone') { const k = Math.min(1, C.t / 0.5); G.scale.setScalar(Math.max(0.001, U.sc * (1 - k))); G.position.y = U.y0 + k * 0.6;
    if (k >= 1) { if (C.t < 2) burst3(G.position.clone(), 10, '#ffffff'); scene.remove(G); disposeTree(G); C.g = null; C.st = 'off'; C.next = (360 + Math.random() * 240) * (has('faro') ? 0.6 : 1); } }
}
function chestHit(x, y) {
  const C = CHEST; if (!THREEOK || !C.g || C.st !== 'idle') return false;
  const s = toScreen(_pv.set(0, 0.6, 0).add(C.g.position)), s2 = toScreen(_pv.set(0, 1.6, 0).add(C.g.position)), R = Math.max(40, Math.abs(s.y - s2.y) * 1.1);
  if (Math.hypot(s.x - x, s.y - y) > R) return false;
  C.taps++; C.shake = 0.25; burst3(_pv.set(0, 1.0, 0.3).applyMatrix4(C.g.matrixWorld), 5, C.kind.glow); SND.play('toque');
  if (C.taps >= chestNeed()) { const K = C.kind, P = mps() + mpc(), v = Math.max(30, P * K.sec); gain(v); const parts = [`+${fmt(v)} de mana`];
    if (K.xp) { petXp(K.xp); parts.push(`+${K.xp} xp para a raposa`); } if (K.sh && hordesOpen()) { const sh = Math.ceil(shardPer(Math.max(1, S.bestWave || 1)) * K.sh); S.shards += sh; parts.push(`+${fmt(sh)} Fragmentos`); }
    S.chests = S.chests || { n: 0, gold: 0 }; S.chests.n++; if (K.id === 'ouro') { S.chests.gold++; const vb = P * 1800; gain(vb); parts.push(`+${fmt(vb)} de mana extra (30 min de produção)`); }
    C.st = 'open'; C.t = 0; C.g.userData.fount = 0; SND.play(K.id === 'ouro' ? 'reliquia' : 'compra'); floatText(`${K.name}!`, x, y - 40, K.glow); floatText(parts[0], x, y - 12, '#ffffff'); flyGems(x, y, 'mana', K.id === 'madeira' ? 8 : 14);
    toast(`${K.name} aberto: ${parts.join(', ')}.`, K.id === 'madeira' ? 3000 : 5000);
  } else floatText(`${C.taps}/${chestNeed()}`, x, y - 20, C.kind.glow);
  return true;
}
function snowTick(dt, t, n, war) {
  umbrellaTick(dt, t, war); chestTick(dt, t, war); balloonTick(dt, t, war); xmasTick(dt, t, n, war); festaTick(dt, t, n, war); reinoTick(dt, t, n, war); fireflyTick(dt, t, n, war);
  if (SNOW.fall > 0.5 && !war && typeof PET !== 'undefined' && PET.hop <= 0 && PET.happy <= 0 && Math.random() < dt * 0.35) PET.hop = 0.45;
  const want = WX.st === 'neve' && !war ? 1 : 0; SNOW.fall += (want - SNOW.fall) * Math.min(1, dt * 0.5);
  // cobertura: junta devagar enquanto neva, derrete mais devagar ainda
  const K = SNOW.k; if (WX.st === 'neve') K.value = Math.min(1, K.value + dt / 45); else K.value = Math.max(0, K.value - dt / 110);
  if (!SNOW.pts && SNOW.fall > 0.01) {
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 15);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#f4f8ff'); gr.addColorStop(0.7, 'rgba(200,215,255,0.9)'); gr.addColorStop(1, 'rgba(200,215,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    const N = 900, P = new Float32Array(N * 3); SNOW.seed = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { const a = Math.random() * 6.28, r = 2 + Math.sqrt(Math.random()) * 50; SNOW.seed.set([Math.sin(a) * r, Math.random() * 40, Math.cos(a) * r, Math.random() * 6.28], i * 4); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    SNOW.pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.8, transparent: true, depthWrite: false, opacity: 0 })); SNOW.pts.frustumCulled = false; scene.add(SNOW.pts);
  }
  if (SNOW.pts) { SNOW.pts.visible = SNOW.fall > 0.02;
    if (SNOW.pts.visible) { const a = SNOW.pts.geometry.attributes.position.array, s = SNOW.seed, N = s.length / 4, [wx, wz] = WIND, top = TH + 28;
      for (let i = 0; i < N; i++) { const j = i * 4; s[j + 1] -= dt * (3.2 + (i % 5) * 0.5); if (s[j + 1] < 0) s[j + 1] += top; const ph = s[j + 3], y = s[j + 1], sw = Math.sin(t * 0.9 + ph) * 1.1 + (top - y) * 0.06;
        a[i * 3] = s[j] + wx * sw + Math.cos(t * 1.3 + ph) * 0.3; a[i * 3 + 1] = y; a[i * 3 + 2] = s[j + 2] + wz * sw; }
      SNOW.pts.geometry.attributes.position.needsUpdate = true; SNOW.pts.material.opacity = 0.95 * SNOW.fall; } }
  // boneco de neve: cresce com a cobertura, derrete (achata) quando ela some
  if (K.value > 0.55 && !SNOW.man) SNOW.man = buildSnowman();
  if (SNOW.man) { const W = SNOW.man, show = K.value > 0.35 && !war;
    if (K.value > 0.55 && !SNOW.built) { SNOW.built = true; SNOW.gift = true; SNOW.mk = 0; }
    if (K.value < 0.05) SNOW.built = false;
    SNOW.mk += ((show && SNOW.built ? 1 : 0) - SNOW.mk) * Math.min(1, dt * (show ? 0.9 : 0.4)); W.visible = SNOW.mk > 0.02;
    if (W.visible) { const melt = Math.min(1, K.value / 0.5), k = SNOW.mk; SNOW.hop = Math.max(0, SNOW.hop - dt);
      const h = SNOW.hop > 0 ? Math.sin((1 - SNOW.hop / 0.6) * Math.PI) : 0;
      W.scale.set(k * (1 + 0.15 * (1 - melt)), k * (0.35 + 0.65 * melt) * (1 + 0.12 * h), k * (1 + 0.15 * (1 - melt)));
      W.children[0].position.y = h * 0.9; W.children[0].rotation.z = Math.sin(t * 1.7) * 0.04 + (SNOW.hop > 0 ? Math.sin(SNOW.hop * 20) * 0.08 : 0); } }
}
function snowHit(x, y) {
  const W = SNOW.man; if (!W || !W.visible || SNOW.mk < 0.5 || !THREEOK) return false;
  const s = toScreen(_pv.copy(W.position).setY(W.position.y + 2.4 * W.scale.y)), s2 = toScreen(_pv.copy(W.position).setY(W.position.y + 4.6 * W.scale.y)); const r = Math.max(24, Math.abs(s.y - s2.y) * 1.2);
  if (Math.hypot(s.x - x, s.y - y) > r) return false;
  SNOW.hop = 0.6; SND.play('melhoria');
  if (SNOW.gift === true) { SNOW.gift = 'used'; const v = (mps() + mpc()) * 180; gain(v); S.snowmen = (S.snowmen || 0) + 1; floatText(`+${fmt(v)}`, x, y - 20, '#bfe6ff'); flyGems(x, y, 'mana', 10);
    burst3(_pv.copy(W.position).setY(W.position.y + 3), 30, '#eaf4ff'); toast(`O boneco de neve sacudiu um presente: +${fmt(v)} de mana (3 min de produção).`, 4000); }
  else floatText('❄', x, y - 20, '#eaf4ff');
  return true;
}
function updateSkyFx(dt, t, n, war) {
  if (!clouds) return;
  clouds.visible = !war && REI.fk < 0.2; /* v287: sem nuvem na frente do vilarejo que se está vendo */ clouds.userData.mat.color.setRGB(1 - n * 0.55, 1 - n * 0.55, 1 - n * 0.4); // à noite ficam azuladas
  if (!war) { let j = 0; const [wx, wz] = WIND;
    for (const c of clouds.userData.list) {
      c.u += c.sp * dt; if (c.u > CLOUD_SPAN) c.u -= CLOUD_SPAN * 2; // passou do fim: volta pelo outro lado, atrás da barreira
      // v259 (pedido do Vander): cada nuvem anda numa linha reta que passa longe da torre. Em vez de contornar a torre, a faixa
      // da nuvem (distância lateral v) nunca fica mais perto do centro que a torre + o tamanho da nuvem; ela só passa ao lado.
      const vmin = RT * 1.35 + c.sc * 2.4 + 3, v = Math.abs(c.v) < vmin ? (c.v < 0 ? -vmin : vmin) : c.v;
      const x = c.u * wx - v * wz, z = c.u * wz + v * wx, r = Math.hypot(x, z); const y = Math.max(c.y, landH(r) + 12);
      const fade = Math.max(0, Math.min(1, (BARRIER_R - r) / 25));
      if (CSH.mesh) { const i = j / c.puffs.length, k = r < 98 ? fade * Math.min(1, (98 - r) / 12) : 0; _sd.position.set(x, 0.12 + Math.max(0, landH(r)), z); _sd.rotation.set(0, Math.atan2(wx, wz), 0); _sd.scale.set(3.2 * c.sc * k + 0.0001, 1, 6.2 * c.sc * k + 0.0001); _sd.updateMatrix(); CSH.mesh.setMatrixAt(i, _sd.matrix); }
      for (const [px, py, pz, ps] of c.puffs) { _sd.position.set(x + px * wx - pz * wz, y + py, z + px * wz + pz * wx); _sd.rotation.set(0, 0, 0); _sd.scale.set(ps * fade, ps * 0.8 * fade, ps * fade); _sd.updateMatrix(); clouds.setMatrixAt(j++, _sd.matrix); }
    }
    clouds.instanceMatrix.needsUpdate = true; if (CSH.mesh) CSH.mesh.instanceMatrix.needsUpdate = true; }
  if (CSH.mesh) { CSH.mesh.visible = !war && n < 0.6; CSH.mesh.material.opacity = 0.32 * (1 - n / 0.6) * (1 - 0.75 * WX.cl); }
  if (runeRing) { const c = COMBO.n / 50, m = runeRing.material; runeRing.rotation.z += dt * (0.05 + 0.25 * Math.min(2, c));
    m.opacity = Math.min(0.9, 0.12 + n * 0.12 + pulse * 0.35 + Math.min(1, c) * 0.3); m.color.set(war ? '#ff9fb8' : c >= 1 ? '#ffd36a' : '#7fe3d4');
    if (RUNE_FLASH.t > 0) { RUNE_FLASH.t = Math.max(0, RUNE_FLASH.t - dt); const f = Math.min(1, RUNE_FLASH.t / 0.8); // nó novo da Árvore Rúnica
      runeRing.rotation.z += dt * 2.5 * f; m.opacity = Math.max(m.opacity, 0.95 * f); m.color.lerp(RUNE_FLASH.col, f); runeRing.scale.setScalar(1 + 0.18 * Math.sin((1.6 - RUNE_FLASH.t) * 6) * f); } else runeRing.scale.setScalar(1); }
  if (flutter) { flutter.visible = !war && n < 0.5; // borboletas só de dia
    if (flutter.visible) { FLUT.forEach((b, i) => { const u = t * b.sp + b.ph, x = b.x + Math.sin(u) * 2.2, z = b.z + Math.cos(u * 0.8) * 2.2, dx = Math.cos(u), dz = -0.8 * Math.sin(u * 0.8);
        _sd.position.set(x, 1 + Math.sin(t * 2.3 + b.ph) * 0.4 + Math.max(0, landH(Math.hypot(x, z))), z); _sd.rotation.set(0, Math.atan2(dx, dz), 0);
        const w = 0.2 + 0.8 * Math.abs(Math.sin(t * 14 + b.ph * 3)); _sd.scale.set(1.1 * w, 1.1, 1.1); _sd.updateMatrix(); flutter.setMatrixAt(i, _sd.matrix); });
      flutter.instanceMatrix.needsUpdate = true; } }
  if (birds) { birds.visible = !war && n < 0.6; // de noite e na horda os pássaros se recolhem
    if (birds.visible) { let i = 0; for (const f of BIRD_FLOCKS) { f.a += f.sp * dt; const dir = Math.sign(f.sp);
      for (let k = 0; k < 7; k++) { const row = Math.ceil(k / 2), side = k % 2 ? 1 : -1, a = f.a - dir * row * 0.1, rr = f.r + side * row * 4.6, y = f.h + Math.sin(t * 0.7 + f.a * 3) * 1.2 - row * 0.2;
        _sd.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); _sd.rotation.set(0, -a + (dir > 0 ? 0 : Math.PI), 0);
        const fl = Math.sin(t * 9 + k * 1.7 + f.r); _sd.scale.set(2.6, 0.9 + fl * 1.9, 2.6); _sd.updateMatrix(); birds.setMatrixAt(i++, _sd.matrix); } }
      birds.instanceMatrix.needsUpdate = true; } }
  smoke.visible = !war; if (war) return;
  // cada chaminé solta uma bolinha a cada 0,45 s; ela sobe, cresce e some
  if (houseG) houseG.children.forEach((h, hi) => {
    const ch = h.userData.chimney; if (!ch) return; h.userData.smT = (h.userData.smT || hi * 0.2) - dt; if (h.userData.smT > 0) return; h.userData.smT = 0.45;
    const free = SMK.find(p => p.life <= 0); if (!free) return;
    h.localToWorld(_sv.set(ch[0], ch[1], ch[2])); free.p = _sv.clone(); free.life = 1; free.dx = (Math.random() - 0.5) * 0.6; free.s = 0.35 + Math.random() * 0.2;
  });
  SMK.forEach((p, i) => {
    if (p.life > 0) { p.life -= dt / 2.8; const k = 1 - Math.max(0, p.life); _sd.position.set(p.p.x + p.dx * k * 3, p.p.y + k * 3.2, p.p.z + k * 0.8); _sd.scale.setScalar(p.life > 0 ? p.s * (0.6 + k * 1.6) * Math.min(1, p.life * 3) : 0); _sd.rotation.set(k * 2, k * 3, 0); }
    else _sd.scale.setScalar(0);
    _sd.updateMatrix(); smoke.setMatrixAt(i, _sd.matrix);
  });
  smoke.instanceMatrix.needsUpdate = true;
}
function layoutHouses(announce) {
  const key = Object.keys(HOMES).filter(id => S.gens[id] > 0).join(','); if (key === houseKey) return;
  const before = houseKey ? houseKey.split(',') : []; houseKey = key;
  if (houseG) { scene.remove(houseG); disposeTree(houseG); }
  houseG = new THREE.Group();
  key.split(',').filter(Boolean).forEach(id => { const hg = buildHouse(id); if (announce && !before.includes(id)) { hg.userData.rise = -SUMMON_T; hg.scale.setScalar(0.001); risers.push(hg); } houseG.add(hg); });
  outline(houseG); houseG.children.forEach(h => bakeModel(h, true)); scene.add(houseG);
}
const SUMMON_T = 0.9; let camLook = null; const risers = [], summons = [];
// o mago ergue o cajado e lança um orbe de mana até onde o familiar vai morar
function summon(g, first) {
  pulse = 1.4;
  const H = HOMES[g.id], to = H ? new THREE.Vector3(H.x, 0.2, H.z) : new THREE.Vector3(0, TH + CRY_Y, 0);
  const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex('rgba(200,255,248,1)', 'rgba(127,227,212,.35)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  orb.scale.setScalar(first ? 3.2 : 2.2); fxLayer.add(orb);
  summons.push({ orb, from: staffTip(), to, t: 0, first, color: g.color || '#7fe3d4', home: !!H });
  if (H && !H_.active) { const dd = y => { const v = y - camYaw; return Math.atan2(Math.sin(v), Math.cos(v)); }; const d1 = dd(H.a + 2.4), d2 = dd(H.a - 2.4), d = Math.abs(d1) < Math.abs(d2) ? d1 : d2; camLook = { yaw: camYaw + d, until: performance.now() + 2600 }; lastDrag = Date.now(); if (first) setZoom(0.75); } // a câmera vira para mostrar a invocação
}
// tudo que o mago faz sai do cajado: um orbe de mana voa da gema até o alvo (sprites reaproveitados)
const SHOTS = [], SHOT_POOL = []; let _shotTex = null;
function staffTip(v) { v = v || new THREE.Vector3(); if (mage) { mage.updateMatrixWorld(true); return mage.userData.gem.getWorldPosition(v); } return v.copy(crystal.position); }
function manaShot(to, o = {}) {
  if (!THREEOK) { if (o.hit) o.hit(); return; }
  let sp = SHOT_POOL.pop();
  if (!sp) sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: _shotTex || (_shotTex = spriteTex('rgba(240,255,252,1)', 'rgba(127,227,212,.35)')), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  sp.material.color.set(o.color || '#ffffff'); sp.scale.setScalar(o.size || 1.2); fxLayer.add(sp);
  SHOTS.push({ sp, from: o.from ? o.from.clone() : staffTip(), to: to.clone(), t: 0, dur: o.dur || 0.35, arc: o.arc === undefined ? 1.5 : o.arc, trail: o.trail === undefined ? 0.4 : o.trail, tc: o.tc || '#bff7ef', hit: o.hit });
  pulse = Math.max(pulse, o.pulse || 1);
}
function updateShots(dt) {
  for (let i = SHOTS.length - 1; i >= 0; i--) {
    const h = SHOTS[i]; h.t += dt; const k = Math.min(1, h.t / h.dur);
    h.sp.position.lerpVectors(h.from, h.to, k); h.sp.position.y += Math.sin(k * Math.PI) * h.arc;
    if (Math.random() < h.trail) burst3(h.sp.position, 1, h.tc);
    if (k >= 1) { fxLayer.remove(h.sp); SHOT_POOL.push(h.sp); SHOTS.splice(i, 1); if (h.hit) h.hit(); }
  }
}
// coluna de luz mágica (casa se formando, melhoria)
function columnFx(at, color, h = 8) {
  if (!THREEOK) return;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, h, 16, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(at.x, h / 2, at.z); fxLayer.add(m); fxList.push({ m, t: 0, life: 0.9, col: true });
}
function upgFx(u) {
  if (!THREEOK) return;
  const hs = (u.gen ? [u.gen] : u.gens ? u.gens.slice(0, 2) : []).map(id => HOMES[id]).filter(Boolean);
  if (hs.length) hs.forEach(H => { const p = new THREE.Vector3(H.x, 0.6, H.z);
    manaShot(p, { color: '#ffe08a', size: 1.7, dur: 0.6, arc: 6, trail: 0.8, tc: '#ffe7a0', pulse: 1.3, hit: () => { ringFx(p, 4.5, '#f2c45a'); columnFx(p, '#f2c45a', 7); burst3(p.clone().setY(2), 22, '#ffe7a0'); } }); });
  else manaShot(crystal.position, { color: '#ffe08a', size: 1.6, dur: 0.35, arc: 1, trail: 0.8, tc: '#ffe7a0', pulse: 1.3, hit: () => { ringFx(new THREE.Vector3(), R0 + 3, '#f2c45a'); burst3(crystal.position, 26, '#ffe7a0'); } });
}
function updateSummons(dt) {
  updateShots(dt);
  for (let i = summons.length - 1; i >= 0; i--) {
    const s = summons[i]; s.t += dt; const k = Math.min(1, s.t / SUMMON_T);
    s.orb.position.lerpVectors(s.from, s.to, k); s.orb.position.y += Math.sin(k * Math.PI) * (s.home ? 9 : 2);
    if (Math.random() < 0.5) burst3(s.orb.position, 1, '#bff7ef');
    if (k >= 1) {
      fxLayer.remove(s.orb); s.orb.material.dispose(); summons.splice(i, 1);
      if (s.home) { ringFx(s.to, s.first ? 6 : 3.5, '#7fe3d4'); ringFx(s.to, s.first ? 4 : 2.2, '#b59cff'); }
      burst3(s.to.clone().setY(s.home ? 0.8 : s.to.y), s.first ? 46 : 18, '#7fe3d4'); burst3(s.to.clone().setY(1), s.first ? 20 : 8, '#e9e1cc');
    }
  }
  for (let i = risers.length - 1; i >= 0; i--) { // casa nova se formando de mana: círculo, coluna de luz e a casa crescendo girando
    const h = risers[i]; h.userData.rise += dt; const q = h.userData.rise;
    if (q < 0) continue;
    const pos = new THREE.Vector3(h.position.x, 0, h.position.z);
    if (!h.userData.lit) { h.userData.lit = true; h.userData.rot = h.rotation.y; columnFx(pos, '#7fe3d4', 10); ringFx(pos, 5.5, '#b59cff'); }
    const x = Math.min(1, q / 1.2), e = 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
    h.scale.setScalar(Math.max(0.001, HS * e)); h.rotation.y = h.userData.rot + (1 - x) * (1 - x) * 3;
    if (Math.random() < 0.8) { const a = q * 9 + Math.random(), r = 3.2 * (1 - x) + 0.5; burst3(new THREE.Vector3(pos.x + Math.cos(a) * r, 0.4 + x * 4, pos.z + Math.sin(a) * r), 2, '#bff7ef'); }
    if (x >= 1) { h.scale.setScalar(HS); h.rotation.y = h.userData.rot; burst3(pos.clone().setY(2.5), 30, '#7fe3d4'); risers.splice(i, 1); }
  }
}
let HM = null;
// texturas das casas (rodada 30): paredes de pedra (paintStones), tábuas de madeira e telhas, tudo com contorno de desenho
function plankTexture(base) {
  const W = 256, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), r = _rng(31);
  const n = 6, bw = W / n;
  for (let i = 0; i < n; i++) {
    const v = 0.85 + r() * 0.3, col = base.map(x => Math.round(x * v)); const x = i * bw;
    g.fillStyle = `rgb(${col})`; g.fillRect(x, 0, bw, H);
    g.fillStyle = 'rgba(255,240,210,0.12)'; g.fillRect(x + 2, 0, bw * 0.25, H); // luz na beira da tábua
    g.fillStyle = 'rgba(20,10,5,0.22)'; g.fillRect(x + bw * 0.75, 0, bw * 0.25, H);
    g.strokeStyle = 'rgba(30,15,8,0.45)'; g.lineWidth = 1.2; // veios
    for (let k = 0; k < 4; k++) { const ox = x + 6 + r() * (bw - 12), ph = r() * 6, am = 1 + r() * 2.5; g.beginPath(); for (let y = 0; y <= H; y += 8) g.lineTo(ox + Math.sin(y / 23 + ph) * am, y); g.stroke(); }
    if (r() < 0.5) { const kx = x + bw * (0.3 + r() * 0.4), ky = 30 + r() * (H - 60); g.fillStyle = 'rgba(30,15,8,0.6)'; g.beginPath(); g.ellipse(kx, ky, 3, 6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,15,8,0.45)'; g.beginPath(); g.ellipse(kx, ky, 6, 11, 0, 0, 7); g.stroke(); } // nó
    g.fillStyle = '#1a120c'; for (const y of [14, H - 14]) { g.beginPath(); g.arc(x + bw / 2, y, 2.2, 0, 7); g.fill(); } // pregos
    g.strokeStyle = '#120a06'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 1, 0); g.lineTo(x + 1, H); g.stroke(); // contorno entre tábuas
  }
  return _tex(c, 2, 1);
}
function tileTexture(base, seed) {
  const W = 256, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), r = _rng(seed);
  g.fillStyle = `rgb(${base.map(x => Math.round(x * 0.5))})`; g.fillRect(0, 0, W, H);
  const rows = 8, th = H / rows, tw = 32;
  for (let row = -1; row < rows; row++) { // de cima para baixo: cada fileira cobre a de cima
    const y = row * th, off = (row & 1) * tw / 2;
    for (let x = -tw + off; x < W + tw; x += tw) {
      const v = 0.82 + r() * 0.3, col = base.map(q => Math.round(q * v));
      const path = () => { g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + tw - 1, y); g.lineTo(x + tw - 1, y + th * 0.9); g.quadraticCurveTo(x + tw / 2, y + th * 1.35, x + 1, y + th * 0.9); g.closePath(); };
      path(); g.fillStyle = `rgb(${col})`; g.fill();
      g.save(); path(); g.clip(); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(x, y, tw * 0.35, th * 1.4); g.fillStyle = 'rgba(10,5,20,0.25)'; g.fillRect(x, y + th * 0.85, tw, th * 0.6); g.restore();
      path(); g.strokeStyle = '#120c1a'; g.lineWidth = 2.2; g.stroke();
      if (r() < 0.06) { g.strokeStyle = '#120c1a'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x + tw * 0.6, y + 3); g.lineTo(x + tw * 0.5, y + th * 0.5); g.lineTo(x + tw * 0.62, y + th * 0.8); g.stroke(); } // telha rachada
    }
  }
  return _tex(c, 4, 1);
}
function houseTex() {
  const cf = TEXLV.cfg[3], wall = (base, seed) => { const st = paintStones(Object.assign({}, cf, { W: 512, H: 512, rows: 5, minW: 70, maxW: 120, base, seed, runes: false, ivy: 0, stains: 0, ao: 0, moss: 0.1 })); return { map: _tex(st.color, 1.5, 1), normal: st.normal ? _tex(st.normal, 1.5, 1, false) : null }; };
  return { wall: wall([110, 114, 146], 41), wall2: wall([92, 84, 114], 43), wood: plankTexture([110, 76, 52]), roof: tileTexture([150, 82, 108], 51), roof2: tileTexture([72, 128, 106], 53) };
}
function houseMats() {
  if (HM) return HM;
  const HT = houseTex();
  HM = { wall: std('#ffffff', { map: HT.wall.map, normalMap: HT.wall.normal }), wall2: std('#ffffff', { map: HT.wall2.map, normalMap: HT.wall2.normal }), wood: std('#ffffff', { map: HT.wood }), roof: std('#ffffff', { map: HT.roof }), roof2: std('#ffffff', { map: HT.roof2 }), dome: std('#8a9ac8'), ember: glow('#ff8a3d', 1.2), rune: glow('#b59cff', 1.1) };
  Object.values(HM).forEach(m => { m.userData.keep = true; }); return HM;
}
function buildHouse(id) {
  const M = houseMats(), g = new THREE.Group(), H = HOMES[id], kind = H.kind, B = PB3();
  g.position.set(H.x, 0, H.z); g.rotation.y = H.a + Math.PI; // porta virada para a torre
  g.userData.id = id;
  const at = (x, z, ry = 0, y = 0) => { for (const b of [B.s, B.f, B.l]) b.base.makeRotationY(ry).setPosition(x, y, z); }; // móveis: frente para +z girada por ry
  const win = (x, y, z, w = 0.55, h = 0.9) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(archShape(w, h)), MAT.win); m.position.set(x, y, z); return m; };
  const lantern = (x, y, z) => { B.s.box(0.26, 0.05, 0.26, x, y + 0.18, z, IRON).cyl(0.02, 0.02, 0.3, 4, x, y + 0.35, z, IRON).box(0.22, 0.04, 0.22, x, y - 0.16, z, IRON); B.l.box(0.18, 0.28, 0.18, x, y, z, '#ffd36a'); };
  if (kind === 0) { // biblioteca: salão comprido, janelões, estantes por dentro e livros voando (é a casa do fantasma)
    const W = 4.6, D = 3.2, Ht = 2.8, T = 0.28;
    roomWalls(g, B, M.wall, W, D, Ht, T, { f: [{ x: 0, w: 1.0, h: 1.95, door: 1 }, { x: -1.5, y: 0.75, w: 0.72, h: 1.4 }, { x: 1.5, y: 0.75, w: 0.72, h: 1.4 }], b: [{ x: -1.25, y: 0.75, w: 0.72, h: 1.4 }, { x: 1.25, y: 0.75, w: 0.72, h: 1.4 }], l: [{ x: 0, y: 0.75, w: 0.8, h: 1.4 }], r: [{ x: 0, y: 0.75, w: 0.8, h: 1.4 }] }, { wainscot: 0.6, shutterCol: '#6a3a5a' });
    const rf = mesh(new THREE.CylinderGeometry(0.01, 2.6, 1.8, 4, 1), M.roof, 0, 3.7, 0); rf.rotation.y = Math.PI / 4; rf.scale.set(1.25, 1, 0.9); g.add(rf);
    at(0, -(D / 2 - T)); FURN.bookcase(B, 1.5, 2.35, 61);
    for (const [x, z, ry] of [[-(W / 2 - T), -0.78, Math.PI / 2], [-(W / 2 - T), 0.78, Math.PI / 2], [W / 2 - T, -0.78, -Math.PI / 2], [W / 2 - T, 0.78, -Math.PI / 2]]) { at(x, z, ry); FURN.bookcase(B, 0.78, 2.2, 62 + x * 3 + z); }
    at(-0.9, -0.45, 0.2); FURN.desk(B); at(0.9, -0.2, -0.3); FURN.globe(B, 0, 0.2);
    B.reset(); FURN.rug(B, 1.3, 0.8, 0, 0.35, '#3a5aa8', '#e2b46a');
    for (const [x, y, z, r] of [[0.3, 1.7, 0.1, 0.5], [-0.4, 2.0, 0.5, -0.8], [0.9, 1.5, 0.6, 1.4]]) { B.s.box(0.32, 0.06, 0.24, x, y, z, BOOKC[(x * 10 & 7 + 8) % 8], r, 0.3, 0.2); B.f.box(0.28, 0.01, 0.22, x, y + 0.035, z, PAPER, r, 0.3, 0.2); } // livros flutuando
    B.s.geo(new THREE.TorusGeometry(0.45, 0.04, 5, 14), IRON, 0, 2.35, 0, Math.PI / 2).cyl(0.015, 0.015, 0.35, 4, 0, 2.55, 0, IRON); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; FURN.candle(B, Math.sin(a) * 0.45, 2.37, Math.cos(a) * 0.45, 0.8); } // lustre
  } else if (kind === 1) { // forja: oficina aberta na frente, fornalha acesa, bigorna, barril e ferramentas
    const W = 3.6, D = 3, Ht = 2.2, T = 0.25;
    roomWalls(g, B, M.wall2, W, D, Ht, T, { f: null, b: [], l: [{ x: 0, y: 0.8, w: 0.7, h: 0.9 }], r: [{ x: -0.5, y: 0.8, w: 0.6, h: 0.8 }] }, { floor: '#5a5f75', lining: '#8a6a5a', beams: false });
    B.s.box(W, 0.26, 0.3, 0, Ht - 0.13, D / 2 - 0.15, WOOD2).box(0.28, Ht, 0.28, -(W / 2 - 0.14), Ht / 2, D / 2 - 0.15, WOOD2).box(0.28, Ht, 0.28, W / 2 - 0.14, Ht / 2, D / 2 - 0.15, WOOD2); // viga da frente
    const rf = mesh(new THREE.CylinderGeometry(0.01, 2.4, 1.3, 4, 1), M.wood, 0, 2.85, 0); rf.rotation.y = Math.PI / 4; g.add(rf);
    g.add(mesh(new THREE.BoxGeometry(0.8, 2.6, 0.8), M.wall2, 1.1, 3.2, -0.6), mesh(new THREE.BoxGeometry(0.6, 0.25, 0.6), M.ember, 1.1, 4.6, -0.6));
    g.userData.chimney = [1.1, 4.8, -0.6];
    at(0.9, -(D / 2 - T)); FURN.hearth(B, 1.0); B.s.geo(new THREE.ConeGeometry(0.75, 0.7, 4), '#5a5f75', 0, 1.5, 0.35, 0, Math.PI / 4, 0);
    at(-0.2, -0.1, 0.3); FURN.anvil(B);
    at(-1.0, -(D / 2 - T)); FURN.table(B, 1.0, 0.55, 0.8, WOOD2); B.s.box(0.08, 0.04, 0.7, 0, 0.84, 0.3, '#c8ccd8', 1.3).box(0.25, 0.05, 0.05, -0.05, 0.84, 0.3, GOLD, 1.3); // espada na bancada
    at(-(W / 2 - T), 0.55, Math.PI / 2); B.s.box(1.0, 0.08, 0.06, 0, 1.6, 0.04, WOOD2); for (let k = 0; k < 3; k++) B.s.cyl(0.025, 0.025, 0.55, 4, -0.3 + k * 0.3, 1.3, 0.1, WOOD).box(0.16, 0.1, 0.1, -0.3 + k * 0.3, 1.05, 0.1, IRON); // ferramentas penduradas
    at(1.25, 0.8); FURN.barrel(B, 0, 0, WOOD2); B.s.geo(new THREE.CircleGeometry(0.27, 10), '#3a7ac8', 0, 0.79, 0, -Math.PI / 2);
    B.reset(); for (let k = 0; k < 3; k++) B.s.box(0.5, 0.18, 0.14, -0.6 + k * 0.08, 0.09 + k * 0.18, 1.0, k % 2 ? '#8a8fb0' : '#6e7290', 0.2 * k); // barras de metal
  } else if (kind === 2) { // observatório: torre redonda com cúpula; dentro, o planetário e mapas do céu
    const T = 0.24, o = { y0: 0, h: 3.4, rB: 1.9, rT: 1.7, T, bands: [], lining: B, liningCol: '#2a3a6a', wainscot: 0.7 };
    o.bands = [{ ya: 0, yb: 1.75, opens: [0], wo: 1.0, wi: 0.7, door: 1 }, { ya: 1.95, yb: 2.95, opens: [Math.PI * 0.62, -Math.PI * 0.62, Math.PI, 0], wo: 0.8, wi: 0.5 }];
    ringWall(g, M.wall, o); ringFrames(g, MAT.trimPlain, o, B, false);
    g.add(mesh(new THREE.SphereGeometry(1.75, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.dome, 0, 3.4, 0));
    const tube = mesh(new THREE.CylinderGeometry(0.22, 0.3, 2, 8), M.wood, 0.5, 4.6, 0.4); tube.rotation.x = -0.6; g.add(tube);
    B.f.geo(new THREE.CircleGeometry(1.68, 18), '#8a5a3a', 0, 0.04, 0, -Math.PI / 2).geo(new THREE.CircleGeometry(1.6, 18), '#1a2450', 0, 3.38, 0, Math.PI / 2);
    for (let k = 0; k < 14; k++) { const a = k * 2.3, r = 0.4 + (k * 0.37) % 1.1; B.l.geo(new THREE.OctahedronGeometry(0.05, 0), '#fff2b0', Math.sin(a) * r, 3.33, Math.cos(a) * r); } // estrelas pintadas no teto
    B.s.cyl(0.05, 0.08, 1.0, 6, 0, 0.5, 0, GOLD); B.l.geo(new THREE.IcosahedronGeometry(0.22, 1), '#ffd36a', 0, 1.15, 0); // planetário: sol no meio
    for (const [r, c, a] of [[0.5, '#5ac8ff', 0.4], [0.75, '#ff8a5a', 2.2], [1.0, '#7fe3d4', 4.4]]) { B.s.geo(new THREE.TorusGeometry(r, 0.012, 3, 24), GOLD, 0, 1.15, 0, Math.PI / 2 + 0.15); B.s.geo(new THREE.IcosahedronGeometry(0.08, 0), c, Math.sin(a) * r, 1.15 + Math.cos(a) * r * 0.15, Math.cos(a) * r); }
    at(-0.95, -0.85, 0.85); FURN.mapTable(B); at(1.05, -0.75, -0.9); FURN.bookcase(B, 0.8, 1.8, 71);
  } else if (kind === 3) { // santuário: base sextavada, pilares, altar, velas e cristal flutuante
    g.add(mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.5, 6), M.wall, 0, 0.25, 0));
    for (let k = 0; k < 3; k++) { const b = k / 3 * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(0.4, 2.4, 0.4), M.wall2, Math.sin(b) * 1.6, 1.7, Math.cos(b) * 1.6)); B.s.box(0.6, 0.18, 0.6, Math.sin(b) * 1.6, 2.95, Math.cos(b) * 1.6, '#8a8fb0'); B.l.geo(new THREE.OctahedronGeometry(0.12, 0), '#b59cff', Math.sin(b) * 1.6, 3.2, Math.cos(b) * 1.6); }
    const cr = mesh(new THREE.OctahedronGeometry(0.8, 0), M.rune, 0, 2.6, 0); cr.scale.y = 1.6; g.add(cr);
    B.l.geo(new THREE.RingGeometry(1.0, 1.12, 6), '#b59cff', 0, 0.515, 0, -Math.PI / 2).geo(new THREE.RingGeometry(0.55, 0.62, 24), '#7fe3d4', 0, 0.515, 0, -Math.PI / 2);
    B.s.box(1.0, 0.6, 0.55, 0, 0.8, -1.2, '#8a8fb0').box(1.15, 0.1, 0.65, 0, 1.12, -1.2, '#6e7290'); B.s.cyl(0.18, 0.12, 0.14, 8, 0, 1.24, -1.2, GOLD); B.l.geo(new THREE.ConeGeometry(0.1, 0.22, 6), '#7fe3d4', 0, 1.42, -1.2);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.5; FURN.candle(B, Math.sin(a) * 1.85, 0.5, Math.cos(a) * 1.85, 1.3); }
    B.f.box(0.8, 0.01, 1.4, 0, 0.51, 1.3, '#8a2f4a').box(0.6, 0.012, 1.3, 0, 0.512, 1.3, '#b0344a');
  } else if (kind === 4) { // corujal: torre quadrada alta; embaixo a escada e sacos, em cima o sótão dos ninhos com poleiros
    const W = 1.8, D = 1.8, Ht = 5.5, T = 0.18;
    roomWalls(g, B, M.wall2, W, D, Ht, T, { f: [{ x: 0, w: 0.72, h: 1.4, door: 1 }, { x: 0, y: 3.75, w: 0.85, h: 1.3 }], b: [{ x: 0, y: 2.0, w: 0.45, h: 0.8 }], l: [{ x: 0, y: 3.75, w: 0.75, h: 1.2 }], r: [{ x: 0, y: 3.75, w: 0.75, h: 1.2 }] }, { beams: false, shutterCol: '#5a4a2a', uvk: 0.4 });
    g.add(mesh(new THREE.BoxGeometry(2.4, 0.3, 2.4), M.wood, 0, 5.6, 0));
    const rf = mesh(new THREE.CylinderGeometry(0.01, 1.8, 1.6, 4, 1), M.roof, 0, 6.6, 0); rf.rotation.y = Math.PI / 4; g.add(rf);
    const iw = W - 2 * T; B.f.geo(new THREE.PlaneGeometry(iw, iw), '#8a5a3a', 0, 3.5, 0, -Math.PI / 2); B.f.geo(new THREE.PlaneGeometry(iw, iw), '#6a4a32', 0, 5.4, 0, Math.PI / 2);
    for (const x of [-0.22, 0.22]) B.s.box(0.06, 3.5, 0.06, x, 1.75, -(D / 2 - T) + 0.12, WOOD); for (let k = 0; k < 9; k++) B.s.box(0.44, 0.05, 0.05, 0, 0.35 + k * 0.37, -(D / 2 - T) + 0.12, WOODL); // escada
    B.s.box(0.4, 0.45, 0.35, 0.4, 0.225, 0.35, '#c8a870').box(0.35, 0.4, 0.3, -0.42, 0.2, 0.3, '#b89860', 0.4); // sacos de grãos
    for (const [x, z] of [[-0.42, -0.4], [0.42, -0.4]]) { B.s.box(0.5, 0.45, 0.45, x, 3.73, z, WOOD).box(0.42, 0.06, 0.4, x, 3.98, z + 0.02, '#e2c46a'); B.f.box(0.26, 0.26, 0.01, x, 3.76, z + 0.23, '#1a1222'); } // casinhas-ninho
    B.s.cyl(0.035, 0.035, iw, 5, 0, 4.4, 0.15, WOOD, 0, Math.PI / 2).cyl(0.035, 0.035, iw, 5, 0, 4.0, 0.45, WOODL, 0, Math.PI / 2); // poleiros
    for (const [x, z] of [[0.2, 0.15], [-0.35, 0.45]]) B.s.geo(new THREE.SphereGeometry(0.09, 6, 4), '#f4ead2', x, 4.5 - (z > 0.3 ? 0.4 : 0), z); // plumas brancas
    lantern(0, 4.95, 0);
  } else if (kind === 6) { // casa do aprendiz: chalé; dentro, cama, escrivaninha com vela, caldeirãozinho e estante
    const W = 3, D = 2.6, Ht = 2, T = 0.22;
    roomWalls(g, B, M.wall, W, D, Ht, T, { f: [{ x: -0.6, w: 0.78, h: 1.5, door: 1 }, { x: 0.75, y: 0.7, w: 0.62, h: 0.95 }], b: [{ x: 0.2, y: 0.7, w: 0.62, h: 0.95 }], l: [{ x: 0, y: 0.7, w: 0.62, h: 0.95 }], r: [{ x: 0, y: 0.7, w: 0.62, h: 0.95 }] }, { wainscot: 0.45, beams: false });
    const rf = mesh(new THREE.CylinderGeometry(0.01, 2.3, 1.7, 4, 1), M.roof, 0, 2.85, 0); rf.rotation.y = Math.PI / 4; rf.scale.set(1.05, 1, 0.95); g.add(rf);
    g.add(mesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), M.wall2, -0.8, 3, -0.4)); g.userData.chimney = [-0.8, 3.8, -0.4];
    at(-(W / 2 - T), -0.55, Math.PI / 2); FURN.bed(B, '#3a5aa8');
    at(0.75, -(D / 2 - T) + 0.02, 0); FURN.table(B, 0.9, 0.5, 0.72); FURN.book(B, -0.15, 0.755, 0.25, 0.1, true, '#6a3a8a'); FURN.candle(B, 0.3, 0.755, 0.15); B.s.box(0.34, 0.4, 0.34, 0, 0.2, 0.75, WOOD);
    at(W / 2 - T, 0.55, -Math.PI / 2); B.s.geo(new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), '#2a2838', 0, 0.35, 0.4); B.l.geo(new THREE.CircleGeometry(0.24, 12), '#c07aff', 0, 0.52, 0.4, -Math.PI / 2); B.l.geo(new THREE.ConeGeometry(0.08, 0.18, 5), '#ff8a3d', 0, 0.06, 0.4);
    at(-0.05, -(D / 2 - T), 0); B.s.box(0.62, 0.05, 0.22, 0, 1.45, 0.11, WOOD2); FURN.books(B, -0.28, 0.28, 1.475, 0.1, 0.28, _rng(81)); // prateleira
    B.reset(); FURN.rug(B, 0.7, 0.5, 0.15, 0.35, '#2f8a5a', '#e2b46a');
  } else if (kind === 7) { // mina: entrada escorada entre as rochas; lá dentro, trilhos, carrinho com minério e veios de cristal brilhando
    const rk = mossy(std('#5a5f75')), rk2 = mossy(std('#4e5268'));
    for (const [x, y, z, r, sx, sy, sz, m] of [[-1.85, 1.0, 0.1, 1.35, 1, 1.15, 1.3, rk], [1.85, 1.0, 0.1, 1.35, 1, 1.15, 1.3, rk2], [0, 1.3, -2.0, 2.3, 1.4, 1.0, 0.75, rk], [0, 2.55, 0.0, 1.35, 1.3, 0.55, 1.35, rk2]]) { const s = mesh(new THREE.DodecahedronGeometry(r, 0), m, x, y, z); s.scale.set(sx, sy, sz); g.add(s); }
    for (const x of [-0.62, 0.62]) B.s.box(0.2, 1.95, 0.2, x, 0.975, 1.65, WOOD); B.s.box(1.6, 0.22, 0.24, 0, 2.0, 1.65, WOOD2); // escora da entrada
    for (const x of [-0.6, 0.6]) B.s.box(0.16, 1.8, 0.16, x, 0.9, 0.2, WOOD2); B.s.box(1.4, 0.16, 0.18, 0, 1.85, 0.2, WOOD2);
    B.f.box(1.3, 0.02, 3.2, 0, 0.02, 0.2, '#2a2838').box(0.02, 2.0, 3.2, -0.66, 1.0, 0.2, '#33334a').box(0.02, 2.0, 3.2, 0.66, 1.0, 0.2, '#33334a').box(1.3, 0.02, 3.2, 0, 2.0, 0.2, '#262636').box(1.3, 2.0, 0.02, 0, 1.0, -1.3, '#2a2a40');
    for (const x of [-0.4, 0.4]) B.s.box(0.1, 0.08, 6.2, x, 0.06, 1.7, '#6e7290'); for (let k = 0; k < 15; k++) B.s.box(1.0, 0.05, 0.14, 0, 0.03, -1.1 + k * 0.42, WOOD2); // trilhos e dormentes
    B.s.box(0.8, 0.45, 0.6, 0, 0.42, 0.3, '#6a4a32').box(0.84, 0.06, 0.64, 0, 0.66, 0.3, IRON); for (const x of [-0.3, 0.3]) for (const z of [0.1, 0.5]) B.s.cyl(0.11, 0.11, 0.06, 8, x * 1.25, 0.14, z, IRON, 0, Math.PI / 2); // carrinho
    for (let k = 0; k < 6; k++) B.s.geo(new THREE.DodecahedronGeometry(0.13, 0), '#6e7290', -0.25 + (k % 3) * 0.25, 0.72 + (k > 2 ? 0.08 : 0), 0.2 + (k % 2) * 0.2); B.l.geo(new THREE.OctahedronGeometry(0.1, 0), '#7fe3d4', 0.05, 0.85, 0.3);
    for (const [x, y, c, s] of [[-0.35, 1.2, '#7fe3d4', 0.22], [0.1, 0.7, '#b59cff', 0.28], [0.42, 1.4, '#7fe3d4', 0.16], [-0.1, 1.6, '#ff8ad8', 0.13], [0.3, 0.35, '#b59cff', 0.18]]) B.l.geo(new THREE.OctahedronGeometry(s, 0), c, x, y, -1.22, 0.3, x * 3, 0.5, 1, 1.5, 0.6); // veio de cristais no fundo
    lantern(-0.5, 1.55, 1.0); lantern(0.5, 1.55, -0.3);
    B.s.box(0.06, 0.06, 0.9, 0.7, 0.5, 2.2, WOOD, 0.3, 0.9).box(0.5, 0.08, 0.08, 0.85, 0.9, 2.05, '#8a8fb0', 0.3, 0.9); // picareta encostada
  } else if (kind === 5) { // ninho de brasas: pilar oco com a chama eterna lá dentro e o ninho com ovos de fogo no alto
    const o = { y0: 0, h: 3.6, rB: 1.3, rT: 0.9, T: 0.18, bands: [{ ya: 0, yb: 1.75, opens: [0, Math.PI * 0.7, -Math.PI * 0.7], wo: 0.75, wi: 0.5, door: 1 }], lining: B, liningCol: '#5a3a3a' };
    ringWall(g, M.wall2, o); ringFrames(g, MAT.trimPlain, o, B, false);
    B.f.geo(new THREE.CircleGeometry(1.15, 12), '#3a2a2a', 0, 0.04, 0, -Math.PI / 2).geo(new THREE.CircleGeometry(1.0, 12), '#3a2a2a', 0, 1.9, 0, Math.PI / 2);
    B.s.cyl(0.4, 0.3, 0.35, 8, 0, 0.18, 0, IRON).geo(new THREE.TorusGeometry(0.4, 0.05, 4, 10), IRON, 0, 0.36, 0, Math.PI / 2);
    for (let k = 0; k < 5; k++) { const a = k * 1.25; B.l.geo(new THREE.ConeGeometry(0.15, 0.6 - (k % 2) * 0.2, 5), k % 2 ? '#ffd36a' : '#ff8a3d', Math.sin(a) * 0.15, 0.62, Math.cos(a) * 0.15); } B.l.geo(new THREE.ConeGeometry(0.12, 0.8, 5), '#fff2b0', 0, 0.75, 0); // chama eterna
    g.add(mesh(new THREE.CylinderGeometry(1.5, 1.0, 0.6, 10), M.wood, 0, 3.9, 0));
    const em = mesh(new THREE.SphereGeometry(1.1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), M.ember, 0, 4.1, 0); em.scale.y = 0.35; g.add(em);
    for (const [x, z, c] of [[0.35, 0.2, '#ffe0b0'], [-0.3, 0.3, '#ffcf8a'], [0, -0.35, '#ffe0b0']]) B.s.geo(new THREE.SphereGeometry(0.22, 8, 6), c, x, 4.45, z, 0.2, 0, 0, 1, 1.3, 1); B.l.geo(new THREE.SphereGeometry(0.24, 8, 6), '#ffb43a', -0.05, 4.5, 0, 0, 0, 0, 1, 1.3, 1); // ovos (um aceso)
    for (let k = 0; k < 3; k++) { const b = k / 3 * Math.PI * 2 + 1.1; const r = mesh(new THREE.DodecahedronGeometry(0.55, 0), M.wall, Math.sin(b) * 1.5, 0.3, Math.cos(b) * 1.5); r.scale.y = 0.6; g.add(r); }
  } else if (kind === 8) { // rochedo do grifo: pilha de rochas, gruta embaixo, ninho com ovos e bandeira
    const rk = mossy(std('#6b6f86'), '#3c5e32', 0.68);
    const a1 = mesh(new THREE.DodecahedronGeometry(1.8, 0), rk, 0, 1.2, -0.5); a1.scale.set(1.2, 0.8, 0.9); g.add(a1);
    const a2 = mesh(new THREE.DodecahedronGeometry(1.3, 0), M.wall2, 0.2, 3.0, -0.3); a2.scale.set(1, 1.1, 0.9); g.add(a2);
    const a3 = mesh(new THREE.DodecahedronGeometry(0.9, 0), rk, -0.1, 4.5, 0.1); g.add(a3);
    { const ns = mesh(new THREE.TorusGeometry(0.85, 0.28, 5, 10), M.wood, -0.1, 5.3, 0.1); ns.rotation.x = Math.PI / 2; g.add(ns); } // ninho
    B.f.geo(new THREE.CircleGeometry(0.62, 10), '#c8a870', -0.1, 5.2, 0.1, -Math.PI / 2);
    for (const [x, z] of [[0.15, 0.25], [-0.3, 0.2], [-0.05, -0.15]]) B.s.geo(new THREE.SphereGeometry(0.2, 8, 6), '#e8e0d0', x - 0.1, 5.38, z + 0.1, 0, 0, 0, 1, 1.3, 1);
    B.l.geo(new THREE.OctahedronGeometry(0.1, 0), GOLD, 0.35, 5.35, -0.2).geo(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 8), GOLD, -0.4, 5.3, -0.25, 0.3);
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 5), M.wood, 0.9, 5.4, -0.3));
    { const fl = mesh(new THREE.BoxGeometry(0.8, 0.5, 0.04), std('#e2b46a'), 1.3, 6.2, -0.3); g.add(fl); }
    // gruta na base: entrada escura com feno, penas e um baú
    for (const x of [-1.1, 1.1]) { const r = mesh(new THREE.DodecahedronGeometry(0.75, 0), rk, x, 0.55, 1.05); r.scale.set(0.8, 1.0, 0.9); g.add(r); }
    B.f.box(1.5, 0.02, 1.6, 0, 0.02, 0.6, '#3a3a4a').box(1.6, 1.3, 0.02, 0, 0.65, -0.05, '#2a2a3a');
    B.s.box(1.3, 0.3, 1.0, 0, 0.12, 0.55, '#d8b86a', 0.1); for (let k = 0; k < 4; k++) B.s.box(0.05, 0.02, 0.35, -0.4 + k * 0.25, 0.3, 0.5 + (k % 2) * 0.2, k % 2 ? '#ffffff' : '#c8a0e0', k); // feno e penas
    at(-0.45, 0.25, 0.4); FURN.chest(B, true);
    B.reset();
  } else if (kind === 9) { // bosque ancestral: árvore oca morando gente dentro: porta no tronco, janelinhas, mesa com lampião de cogumelo
    const bark = std('#6a4a32'), leaf = std('#357a40'), leaf2 = std('#43904c');
    const o = { y0: 0, h: 4.2, rB: 1.6, rT: 1.1, T: 0.2, bands: [{ ya: 0, yb: 1.7, opens: [0], wo: 0.85, wi: 0.6, door: 1 }, { ya: 2.0, yb: 2.85, opens: [1.5, -1.5, Math.PI], wo: 0.62, wi: 0.4 }], lining: B, liningCol: '#a0744c', wainscot: 0 };
    ringWall(g, bark, o); ringFrames(g, std('#5a3a26'), o, B, false);
    B.f.geo(new THREE.CircleGeometry(1.45, 14), '#8a5a3a', 0, 0.04, 0, -Math.PI / 2).geo(new THREE.CircleGeometry(1.2, 14), '#6a4a32', 0, 3.4, 0, Math.PI / 2);
    for (let k = 0; k < 4; k++) { const b = k / 4 * Math.PI * 2 + 0.4; const r = mesh(new THREE.CylinderGeometry(0.18, 0.4, 1.6, 5), bark, Math.sin(b) * 1.5, 0.35, Math.cos(b) * 1.5); r.rotation.set(Math.cos(b) * 0.9, 0, -Math.sin(b) * 0.9); g.add(r); } // raízes
    g.add(mesh(new THREE.IcosahedronGeometry(2.6, 0), leaf, 0, 5.6, 0));
    g.add(mesh(new THREE.IcosahedronGeometry(1.7, 0), leaf2, 1.6, 5.0, 0.6));
    g.add(mesh(new THREE.IcosahedronGeometry(1.6, 0), leaf2, -1.5, 5.2, -0.5));
    g.add(mesh(new THREE.IcosahedronGeometry(1.4, 0), leaf, 0.2, 7.2, -0.2));
    B.s.cyl(0.4, 0.4, 0.07, 10, 0.1, 0.6, -0.2, WOODL).cyl(0.07, 0.1, 0.58, 5, 0.1, 0.29, -0.2, WOOD2); B.s.cyl(0.03, 0.04, 0.2, 5, 0.25, 0.73, -0.25, '#f1e6cf'); B.l.geo(new THREE.SphereGeometry(0.14, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#5af0c0', 0.25, 0.82, -0.25); // mesa e lampião-cogumelo
    B.s.box(1.0, 0.25, 0.65, -0.6, 0.15, -0.7, '#4a8a3a', 0.6).box(0.35, 0.14, 0.25, -0.85, 0.32, -0.85, '#6aa850', 0.6); // cama de folhas
    at(0.95, -0.7, -0.95); FURN.potions(B, 0.7, 1.5, 91);
    const cap = std('#e0523f'), stem = std('#f1e6cf');
    for (const [x, z, sc] of [[1.9, 1.2, 1], [2.3, 0.2, 0.7], [-1.8, 1.4, 0.8]]) { g.add(mesh(new THREE.CylinderGeometry(0.12 * sc, 0.15 * sc, 0.5 * sc, 6), stem, x, 0.25 * sc, z)); const c = mesh(new THREE.SphereGeometry(0.38 * sc, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), cap, x, 0.48 * sc, z); g.add(c); }
  } else if (kind === 10) { // círculo de menires: pedras em pé com runas acesas e um altar com oferendas
    const rk = std('#7d8098'), rk2 = std('#666a85');
    for (let k = 0; k < 7; k++) { const b = k / 7 * Math.PI * 2; const h = 2.4 + (k % 3) * 0.6;
      const st = mesh(new THREE.BoxGeometry(0.8, h, 0.55), k % 2 ? rk : rk2, Math.sin(b) * 2.6, h / 2, Math.cos(b) * 2.6); st.rotation.y = b; st.rotation.z = (k % 2 ? 1 : -1) * 0.05; g.add(st);
      const ru = mesh(new THREE.BoxGeometry(0.22, 0.5, 0.05), M.rune, Math.sin(b) * 2.32, h * 0.6, Math.cos(b) * 2.32); ru.rotation.y = b; g.add(ru); }
    const lin = mesh(new THREE.BoxGeometry(2.4, 0.45, 0.7), rk, 0, 3.3, -2.5); g.add(lin); // dólmen ao fundo
    g.add(mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.7, 8), rk2, 0, 0.35, 0));
    g.add(mesh(new THREE.OctahedronGeometry(0.4, 0), M.rune, 0, 1.2, 0));
    B.l.geo(new THREE.RingGeometry(1.7, 1.82, 28), '#b59cff', 0, 0.03, 0, -Math.PI / 2); for (let k = 0; k < 7; k++) { const b = (k + 0.5) / 7 * Math.PI * 2; B.l.box(0.18, 0.01, 0.3, Math.sin(b) * 1.76, 0.035, Math.cos(b) * 1.76, '#7fe3d4', b); }
    for (let k = 0; k < 4; k++) { const b = k / 4 * Math.PI * 2 + 0.4; FURN.candle(B, Math.sin(b) * 0.7, 0.7, Math.cos(b) * 0.7, 1.4); }
    B.s.cyl(0.2, 0.14, 0.12, 8, 0.45, 0.76, 0.2, GOLD); for (const [x, z, c] of [[0.42, 0.18, '#e0523f'], [0.5, 0.25, '#7fb36a']]) B.s.geo(new THREE.SphereGeometry(0.07, 6, 4), c, x, 0.86, z);
    for (const [x, z] of [[-1.2, 1.5], [1.4, -1.0], [0.4, 1.9]]) for (let k = 0; k < 3; k++) B.s.geo(new THREE.SphereGeometry(0.08, 5, 4), ['#ff8ad8', '#ffd36a', '#ffffff'][k], x + k * 0.12, 0.08, z + (k % 2) * 0.1);
  } else if (kind === 11) { // poço do kraken: lago com borda de pedras, cais de madeira, vitórias-régias e luzes debaixo d'água
    const water = std('#2f7fc0', { emissive: '#0c2c4a', emissiveIntensity: 0.3 }), rk = std('#6b6f86'), tent = std('#e0609a');
    const wt = mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.2, 20), water, 0, 0.12, 0); g.add(wt);
    for (let k = 0; k < 12; k++) { const b = k / 12 * Math.PI * 2; if (k === 0) continue; const r = mesh(new THREE.DodecahedronGeometry(0.5, 0), rk, Math.sin(b) * 2.85, 0.25, Math.cos(b) * 2.85); r.scale.y = 0.6; g.add(r); }
    for (const [x, z, h, rz] of [[-1, -0.6, 1.8, 0.35], [0.9, -0.2, 1.4, -0.4], [0.1, 0.9, 1.1, 0.2]]) { const t = mesh(new THREE.ConeGeometry(0.22, h, 7), tent, x, h / 2, z); t.rotation.z = rz; g.add(t); }
    g.add(mesh(new THREE.OctahedronGeometry(0.35, 0), M.rune, 0, 0.6, 0));
    for (let k = 0; k < 5; k++) B.s.box(0.9, 0.06, 0.24, 0, 0.32, 1.7 + k * 0.28, k % 2 ? WOOD : WOODL); for (const x of [-0.4, 0.4]) for (const z of [1.7, 2.8]) B.s.cyl(0.07, 0.07, 0.6, 5, x, 0.12, z, WOOD2); // cais
    lantern(0.4, 0.75, 1.65); B.s.cyl(0.03, 0.03, 0.6, 4, 0.4, 0.45, 1.65, WOOD2);
    for (const [x, z, s] of [[-1.6, 0.8, 0.32], [1.5, 1.1, 0.26], [-0.7, -1.7, 0.3], [1.7, -1.2, 0.22]]) { B.f.geo(new THREE.CircleGeometry(s, 10, 0.4, Math.PI * 1.8), '#4a9a4a', x, 0.225, z, -Math.PI / 2); B.s.geo(new THREE.SphereGeometry(0.06, 5, 4), '#ff8ad8', x + 0.05, 0.26, z); }
    for (const [x, z, c] of [[-1.2, -0.4, '#7fe3d4'], [1.3, 0.3, '#5af0c0'], [-0.3, -1.3, '#b59cff'], [0.6, 1.0, '#7fe3d4']]) B.l.geo(new THREE.SphereGeometry(0.13, 6, 4), c, x, 0.17, z);
  } else if (kind === 12) { // covil do dragão: gruta entre rochas com o tesouro brilhando lá dentro e um poleiro no alto
    const rk = std('#6e5a5a'), rk2 = std('#5a4848');
    for (const [x, y, z, r, sx, sy, sz, m] of [[-1.9, 1.0, 0.2, 1.4, 1, 1.15, 1.3, rk2], [1.9, 1.0, 0.2, 1.4, 1, 1.15, 1.3, rk2], [0, 1.4, -1.9, 2.4, 1.4, 1.05, 0.8, rk], [0, 2.7, 0.0, 1.4, 1.35, 0.55, 1.4, rk]]) { const s = mesh(new THREE.DodecahedronGeometry(r, 0), m, x, y, z); s.scale.set(sx, sy, sz); g.add(s); }
    B.f.box(1.5, 0.02, 3.0, 0, 0.02, 0.4, '#2a1e26').box(0.02, 2.1, 3.0, -0.72, 1.05, 0.4, '#3a2a30').box(0.02, 2.1, 3.0, 0.72, 1.05, 0.4, '#3a2a30').box(1.5, 0.02, 3.0, 0, 2.1, 0.4, '#2a1e26').box(1.5, 2.1, 0.02, 0, 1.05, -1.1, '#2a1e26');
    for (const [x, z, sc] of [[0, -0.6, 1.0], [-0.4, -0.2, 0.6], [0.4, -0.3, 0.7], [0.1, 0.3, 0.45]]) B.l.geo(new THREE.ConeGeometry(0.55 * sc, 0.6 * sc, 8), GOLD, x, 0.3 * sc, z); // montes de ouro
    for (let k = 0; k < 12; k++) B.l.geo(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8), GOLD, Math.sin(k * 2.1) * 0.55, 0.03, 0.4 + Math.cos(k * 1.7) * 0.5, 0.2 * k, 0, 0.1 * k);
    B.l.geo(new THREE.OctahedronGeometry(0.12, 0), '#ff5a5a', -0.1, 0.62, -0.55).geo(new THREE.OctahedronGeometry(0.1, 0), '#5ac8ff', 0.3, 0.45, -0.25).geo(new THREE.OctahedronGeometry(0.09, 0), '#7fe3d4', -0.35, 0.36, -0.1);
    at(0.42, -0.9, -0.5); FURN.chest(B, true); B.reset();
    B.s.box(0.06, 0.06, 0.8, -0.45, 0.45, 0.35, '#c8ccd8', 0.3, 0.9).box(0.3, 0.06, 0.06, -0.45, 0.72, 0.25, GOLD, 0.3, 0.9); // espada fincada
    for (const [x, z, r] of [[0.5, 0.9, 0.3], [-0.5, 1.2, -0.6]]) B.s.cyl(0.04, 0.04, 0.5, 5, x, 0.05, z, '#ece6d6', Math.PI / 2, r).geo(new THREE.SphereGeometry(0.07, 5, 4), '#ece6d6', x + 0.2, 0.06, z); // ossos
    lantern(-0.55, 1.5, 1.2);
    g.add(mesh(new THREE.CylinderGeometry(0.35, 0.6, 1.2, 6), rk, 0.3, 4.3, -0.6)); // poleiro
    g.add(mesh(new THREE.OctahedronGeometry(0.35, 0), M.rune, 0.3, 5.2, -0.6));
  } else { // celeiro de mana: largo, telhado verde
    g.add(mesh(new THREE.BoxGeometry(5, 2.4, 3.6), M.wood, 0, 1.2, 0));
    const rf = mesh(new THREE.CylinderGeometry(0.01, 3.1, 1.6, 4, 1), M.roof2, 0, 3.2, 0); rf.rotation.y = Math.PI / 4; rf.scale.set(1.15, 1, 0.85); g.add(rf);
    g.add(win(0, 0.05, 1.82, 1.6, 1.8));
  }
  B.reset(); B.add(g);
  { // junta as peças de cada casa por material (menos desenhos por quadro). A posição da casa sai antes e volta depois,
    // senão as peças juntadas levariam a posição duas vezes.
    const pos = g.position.clone(), rot = g.rotation.y; g.position.set(0, 0, 0); g.rotation.y = 0;
    const kids = [...g.children], mm = mergeByMat(g, true); kids.forEach(k => g.remove(k)); while (mm.children.length) g.add(mm.children[0]);
    g.position.copy(pos); g.rotation.y = rot;
  }
  g.scale.setScalar(HS);
  return g;
}

// O arquimago: é você. Fica no terraço, logo abaixo do cristal, e canaliza a mana por ele.
let mage = null, beam = null, mageAim = 0;
// v193: molas da animação do mago (pulo ao tocar, chapéu atrasado, braço que passa do ponto e volta, piscar)
const MANI = { sq: 0, sv: 0, hx: 0, hvx: 0, hz: 0, hvz: 0, av: 0, lp: 0, ly: 0, bl: 2.5, bt: 0 };
// v241: Mago Arcano mais fiel à ficha do Vander: manto em pregas com barra em pontas, faixa clara e desenhos dourados pintados,
// capuz grande com borda dourada seguindo a abertura, fitas douradas largas na frente, gola de pele com pontas, mangas em sino,
// frascos de cristal facetado, livro grande com cantos dourados, cajado com berço dourado e espiral em volta do cristal.
// Cores do Guarda-roupa: robeM = casaco/capuz/mangas (c0), robe2 = forro do capuz (c1), capeM = painel de dentro (c2), gold = dourado (c3).
const MAGE_TEX = {};
function mageClothTex(N, GAP) { // tecido em cinza (a cor vem do material): sombra das pregas e faixa clara na barra
  if (MAGE_TEX.cloth) return MAGE_TEX.cloth;
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, W, H);
  const span = Math.PI * 2 - GAP * 2, folds = N * span / (Math.PI * 2);
  for (let x = 0; x < W; x++) { const th = GAP + x / W * span, k = Math.cos(N * (th - Math.PI)); const a = k > 0 ? 0.18 * k : -0.22 * k;
    g.fillStyle = k > 0 ? `rgba(255,255,255,${a})` : `rgba(40,40,60,${a})`; g.fillRect(x, 0, 1, H); }
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0.12)'); gr.addColorStop(0.25, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffffff'; g.fillRect(0, H * 0.8, W, H * 0.13); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, H * 0.78, W, H * 0.02);
  const t = new THREE.CanvasTexture(c); t.userData.keep = true; t.anisotropy = 4; MAGE_TEX.cloth = t; return t;
}
function mageGoldTex(N, GAP) { // máscara dos desenhos dourados do casaco (branco = dourado; o resto é recortado)
  if (MAGE_TEX.gold) return MAGE_TEX.gold;
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineJoin = 'round';
  const span = Math.PI * 2 - GAP * 2, uOf = th => (th - GAP) / span * W;
  g.fillRect(0, H * 0.94, W, H * 0.06); g.fillRect(0, H * 0.785, W, H * 0.018);
  const crests = []; for (let k = -N; k <= N; k++) { const th = Math.PI + k * Math.PI * 2 / N; if (th > GAP + 0.05 && th < Math.PI * 2 - GAP - 0.05) crests.push(uOf(th)); }
  const valleys = crests.map(x => x + (W * (Math.PI * 2 / N) / span) / 2).filter(x => x < W - 20);
  g.lineWidth = 9; for (const x of crests) { g.beginPath(); g.moveTo(x - 26, H * 0.83); g.lineTo(x, H * 0.9); g.lineTo(x + 26, H * 0.83); g.stroke(); }
  const dia = (x, y, w, h) => { g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h); g.lineTo(x - w, y); g.closePath(); g.fill(); };
  for (const x of valleys) { dia(x, H * 0.86, 9, 15); dia(x, H * 0.7, 7, 12); }
  for (const x of crests) { if (Math.abs(x - W / 2) > 120) dia(x, H * 0.5, 6, 10); }
  // estrela de 4 pontas nas costas, com raios menores entre as pontas
  const cx = W / 2, cy = H * 0.52, R = 120; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 - Math.PI / 2, rr = k % 4 === 0 ? R : k % 2 === 0 ? R * 0.5 : R * 0.27; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 1.1); } g.closePath(); g.fill();
  dia(cx - 150, H * 0.33, 8, 14); dia(cx + 150, H * 0.33, 8, 14); dia(cx - 175, H * 0.62, 7, 12); dia(cx + 175, H * 0.62, 7, 12);
  const t = new THREE.CanvasTexture(c); t.userData.keep = true; t.anisotropy = 4; MAGE_TEX.gold = t; return t;
}
// chapa com espessura a partir de uma superfície fn(u,v) -> [x,y,z] (normal para fora calculada); UV da face de fora = (u, 1-v)
function mageSlab(fn, nu, nv, t, out) {
  const P = [], Nn = [], e = 1e-3, V = (a, b) => new THREE.Vector3(...fn(a, b));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = V(u, v);
    const du = V(Math.min(1, u + e), v).sub(V(Math.max(0, u - e), v)), dv = V(u, Math.min(1, v + e)).sub(V(u, Math.max(0, v - e)));
    const n = du.cross(dv).normalize(); if (n.x * p.x + n.z * p.z < 0) n.negate(); P.push(p.add(n.clone().multiplyScalar(out || 0))); Nn.push(n); }
  const pos = [], uv = [], idx = []; let base = 0; const W = nu + 1;
  const grid = (off, flip) => { for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * W + i, p = P[k].clone().addScaledVector(Nn[k], off); pos.push(p.x, p.y, p.z); uv.push(i / nu, 1 - j / nv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * W + i, b = a + 1, c = a + W, d = c + 1; if (!flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); } base += W * (nv + 1); };
  grid(0, false); if (!t) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  grid(-t, true);
  const edge = list => { const s = base; for (const k of list) { const a = P[k], b = P[k].clone().addScaledVector(Nn[k], -t); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); uv.push(0, 0, 0, 0); }
    for (let q = 0; q < list.length - 1; q++) { const a = s + q * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, c, b, d); } base += list.length * 2; };
  const L = (f) => { const r = []; for (let q = 0; ; q++) { const k = f(q); if (k == null) break; r.push(k); } return r; };
  edge(L(q => q <= nu ? q : null).reverse()); edge(L(q => q <= nu ? nv * W + q : null)); edge(L(q => q <= nv ? q * W : null)); edge(L(q => q <= nv ? q * W + nu : null).reverse());
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function buildMage() {
  const g = new THREE.Group(), st = new THREE.Group(), hatR = new THREE.Group();
  const N = 12, GAP = 0.4, H = 1.95, CT = mageClothTex(N, GAP);
  const robeM = std('#2a3cb0', { map: CT }), robe2 = std('#1d2878'), capeM = std('#121a4a', { map: CT }), gold = std('#f2c45a');
  const forro = std('#1d2878', { side: THREE.BackSide }); // v286: o forro do capuz é visto por dentro (antes a cena aparecia através dele)
  const goldD = toonMat({ color: '#f2c45a', map: mageGoldTex(N, GAP), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const fur = std('#f1eff6'), dark = std('#0b0a1c'), leather = std('#6a4428'), leather2 = std('#4a2e1a'), navy = std('#1a1e46'), cream = std('#efe3c4');
  const cyan = std('#29c4f2', { emissive: '#0a8ac0', emissiveIntensity: 0.8 }), glass = std('#8ff0ff', { emissive: '#14a8d8', emissiveIntensity: 0.6 }), eyeM = std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.5 });
  const bar = (p, q, r, m, par) => { const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q), d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), m); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); (par || st).add(o); return o; };
  const diamond = (s, m) => { const o = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), m); o.scale.set(0.8, 1.15, 0.45); return o; };
  const star4 = (R, r, depth) => { const s = new THREE.Shape(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 2, rr = k % 2 ? r : R * (k % 4 === 0 ? 1 : 0.8); k ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); geo.translate(0, 0, -depth / 2); return geo; };
  const tube = (pts, r, m, par, n = 40) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 6, false), m); (par || st).add(o); return o; };
  // forma do manto: sino com pregas que crescem para baixo e barra em pontas nas cristas das pregas
  const R = y => 0.4 + 0.56 * Math.pow(Math.max(0, 1 - y / H), 1.25);
  const hemY = th => { const f = ((N * (th - Math.PI) / (Math.PI * 2)) % 1 + 1) % 1, d = Math.min(f, 1 - f) * 2; return 0.02 + 0.15 * d; };
  const rAt = (th, y) => { const v = 1 - y / H; return R(y) * (1 + 0.075 * Math.pow(Math.max(0, v), 1.4) * Math.cos(N * (th - Math.PI))); };
  const coatP = (th, v) => { const y = H - v * (H - hemY(th)), r = rAt(th, y); return [Math.sin(th) * r, y, Math.cos(th) * r]; };
  const coat = (u, v) => coatP(GAP + u * (Math.PI * 2 - GAP * 2), v);
  st.add(mesh(mageSlab(coat, 72, 18, 0.03), robeM));
  { const d = new THREE.Mesh(mageSlab(coat, 72, 18, 0, 0.004), goldD); d.userData.noOutline = true; st.add(d); }
  // painel de dentro (frente aberta) e runas ciano grandes
  const PW = GAP + 0.12, panel = (u, v) => { const th = -PW + u * PW * 2, y = H - v * (H - 0.05), r = R(y) * 0.965; return [Math.sin(th) * r, y, Math.cos(th) * r]; };
  st.add(mesh(mageSlab(panel, 14, 14, 0.03), capeM));
  const TILT = Math.atan(0.56 * 1.25 / H * 0.8);
  const RUNES = [[[0, -0.09, 0, 0.09], [0, -0.02, 0.06, -0.08]], [[-0.05, 0.08, 0, -0.08], [0, -0.08, 0.05, 0.08]], [[0, -0.09, 0, 0.09], [-0.06, 0.01, 0.06, 0.01]], [[0, -0.09, 0, 0.09], [0, 0.03, -0.06, 0.09], [0, 0.03, 0.06, 0.09]], [[0, -0.09, 0, 0.09], [0, -0.02, 0.06, 0.05]], [[-0.05, -0.09, -0.05, 0.09], [0.05, -0.09, 0.05, 0.09], [-0.05, 0, 0.05, 0]]];
  RUNES.forEach((L, i) => { const y = 1.62 - i * 0.27, rg = new THREE.Group(); rg.position.set(0, y, R(y) * 0.965 + 0.01); rg.rotation.x = -Math.atan((R(y - 0.05) - R(y + 0.05)) / 0.1); rg.scale.setScalar(1.35);
    for (const [x1, y1, x2, y2] of L) bar([x1, y1, 0], [x2, y2, 0], 0.017, cyan, rg); rg.updateMatrixWorld(true); [...rg.children].forEach(o => { o.applyMatrix4(rg.matrix); st.add(o); }); });
  // fitas douradas largas nas bordas da abertura e fitas finas no painel
  for (const s of [-1, 1]) {
    st.add(mesh(mageSlab((u, v) => { const th = s * (GAP - 0.02 + u * 0.16); const y = H - v * (H - hemY(th)), r = rAt(th, y) + 0.03; return [Math.sin(th) * r, y, Math.cos(th) * r]; }, 4, 18, 0.025), gold));
    st.add(mesh(mageSlab((u, v) => { const th = s * (GAP - 0.1 + u * 0.035); const y = H - 0.1 - v * (H - 0.15), r = R(y) * 0.965 + 0.032; return [Math.sin(th) * r, y, Math.cos(th) * r]; }, 1, 14, 0.015), gold));
  }
  // ombros, gola de pele com pontas e broches
  st.add(mesh(new THREE.SphereGeometry(0.5, 16, 10), robeM, 0, 1.8, -0.02));
  { const t = mesh(new THREE.TorusGeometry(0.42, 0.14, 8, 26), fur, 0, 1.97, 0); t.rotation.x = Math.PI / 2; t.scale.set(1, 1, 0.75); st.add(t); }
  for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2 + 0.1, r = 0.53, c = mesh(new THREE.ConeGeometry(0.085 + (k % 3) * 0.015, 0.24 + (k % 2) * 0.06, 6), fur, Math.sin(a) * r, 1.9 - (k % 2) * 0.03, Math.cos(a) * r);
    c.lookAt(Math.sin(a) * 2, 1.2, Math.cos(a) * 2); c.rotateX(Math.PI / 2); st.add(c); }
  for (const s of [-1, 1]) { const b = diamond(0.14, gold); b.position.set(s * 0.33, 1.72, 0.5); b.rotation.set(-0.25, s * 0.5, 0); st.add(b); const c = diamond(0.08, cyan); c.position.set(s * 0.345, 1.72, 0.55); c.rotation.set(-0.25, s * 0.5, 0); st.add(c); }
  // costas: colarinho dourado em V com 3 gemas; centro ciano da estrela pintada
  { const y = 1.8, s = new THREE.Shape(); s.moveTo(-0.52, 0); s.lineTo(0.52, 0); s.lineTo(0, -0.44); s.closePath();
    const o = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }), gold, 0, y, -R(y) - 0.08); o.rotation.set(0.35, Math.PI, 0); st.add(o);
    const s2 = new THREE.Shape(); s2.moveTo(-0.4, -0.03); s2.lineTo(0.4, -0.03); s2.lineTo(0, -0.34); s2.closePath(); const o2 = mesh(new THREE.ExtrudeGeometry(s2, { depth: 0.04, bevelEnabled: false }), robe2, 0, y, -R(y) - 0.1); o2.rotation.copy(o.rotation); st.add(o2);
    for (const [x, dy, sz] of [[-0.28, -0.08, 0.075], [0, -0.15, 0.095], [0.28, -0.08, 0.075]]) { const d = diamond(sz, cyan); d.position.set(x, y + dy, -R(y + dy) - 0.16); d.rotation.x = -0.35; st.add(d); } }
  { const y = H - 0.52 * (H - 0.1), d = diamond(0.08, cyan); d.position.set(0, y, -rAt(Math.PI, y) - 0.06); d.rotation.x = 0.3; st.add(d); }
  // cinto de couro com tachas, fivela, 2 frascos de cristal e livro grande com cantos dourados
  { const y = 1.2, r = R(y) + 0.05; const t = mesh(new THREE.TorusGeometry(r, 0.075, 6, 28), leather, 0, y, 0); t.rotation.x = Math.PI / 2; st.add(t);
    for (let k = -3; k <= 3; k++) if (k) { const a = k * 0.42; st.add(mesh(new THREE.SphereGeometry(0.03, 5, 4), gold, Math.sin(a) * (r + 0.06), y, Math.cos(a) * (r + 0.06))); }
    st.add(mesh(new THREE.BoxGeometry(0.2, 0.18, 0.07), gold, 0, y, r + 0.07)); st.add(mesh(new THREE.BoxGeometry(0.1, 0.09, 0.08), leather2, 0, y, r + 0.08)); }
  for (const [x, dy] of [[-0.4, 0], [-0.17, -0.07]]) { const z = R(0.9) + 0.16, y = 0.88 + dy;
    bar([x, 1.15, z - 0.12], [x, y + 0.2, z], 0.014, leather2);
    st.add(mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.06, 6), leather2, x, y + 0.22, z), mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.07, 6), glass, x, y + 0.16, z));
    st.add(mesh(new THREE.ConeGeometry(0.11, 0.07, 6), cyan, x, y + 0.095, z), mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 6), cyan, x, y, z));
    { const b = mesh(new THREE.ConeGeometry(0.11, 0.08, 6), cyan, x, y - 0.12, z); b.rotation.x = Math.PI; st.add(b); } }
  { const bk = new THREE.Group(); bk.position.set(R(1.0) + 0.13, 0.98, -0.06); bk.rotation.set(0, 0.2, 0.12);
    bk.add(mesh(new THREE.BoxGeometry(0.16, 0.52, 0.44), leather)); bk.add(mesh(new THREE.BoxGeometry(0.13, 0.48, 0.4), cream, -0.005, 0, 0.012));
    for (const [y, z] of [[0.22, 0.18], [0.22, -0.18], [-0.22, 0.18], [-0.22, -0.18]]) bk.add(mesh(new THREE.BoxGeometry(0.17, 0.09, 0.09), gold, 0.005, y, z));
    const sg = mesh(star4(0.15, 0.04, 0.025), cyan, 0.085, 0, 0); sg.rotation.y = Math.PI / 2; bk.add(sg);
    const rg = mesh(new THREE.TorusGeometry(0.1, 0.015, 4, 16), gold, 0.085, 0, 0); rg.rotation.y = Math.PI / 2; bk.add(rg);
    bar([-0.05, 0.27, -0.12], [-0.3, 0.32, -0.02], 0.016, leather2, bk);
    bk.updateMatrixWorld(true); [...bk.children].forEach(o => { o.applyMatrix4(bk.matrix); st.add(o); }); }
  for (const s of [-1, 1]) { const b = mesh(new THREE.SphereGeometry(0.17, 8, 6), navy, s * 0.26, 0.07, 0.8); b.scale.set(1, 0.6, 1.4); st.add(b); }
  // mangas em sino com punho de pele (esquerda) e luva
  const sleeve = (par, x, y, z, rz) => { const o = mesh(new THREE.CylinderGeometry(0.14, 0.31, 0.82, 12), robeM, x, y, z); o.rotation.z = rz; par.add(o);
    const dx = Math.sin(rz) * 0.42, dy = -Math.cos(rz) * 0.42; const c = mesh(new THREE.TorusGeometry(0.27, 0.085, 6, 16), fur, x + dx, y + dy, z); c.rotation.set(Math.PI / 2, 0, rz, 'ZYX'); par.add(c);
    par.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), fur, x + dx * 1.22, y + dy * 1.22, z + 0.04)); };
  sleeve(st, -0.62, 1.43, 0.08, -0.5);
  // rosto escuro e olhos brancos (o grupo pisca)
  st.add(mesh(new THREE.SphereGeometry(0.36, 14, 10), dark, 0, 2.26, 0.02));
  const eyeG = new THREE.Group(); eyeG.position.set(0, 2.28, 0.35);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.068, 10, 8), eyeM, s * 0.13, 0, 0); e.scale.set(1.25, 0.85, 0.4); eyeG.add(e); }
  // capuz grande: casca aberta em gomo na frente, forro escuro, ponta caída atrás, borda dourada seguindo a abertura e gema no alto
  const HR = 0.58, HS = [1, 1.1, 1.06], OP = 0.27;
  const hp = (phi, th, k = 1) => [-HR * k * Math.cos(phi) * Math.sin(th) * HS[0], HR * k * Math.cos(th) * HS[1], HR * k * Math.sin(phi) * Math.sin(th) * HS[2]];
  { const h = mesh(new THREE.SphereGeometry(HR, 22, 14, Math.PI * (0.5 + OP), Math.PI * (2 - OP * 2), 0, Math.PI * 0.66), robeM); h.scale.set(...HS); hatR.add(h);
    const l = mesh(new THREE.SphereGeometry(HR * 0.93, 18, 12, Math.PI * (0.5 + OP), Math.PI * (2 - OP * 2), 0, Math.PI * 0.66), forro); l.scale.set(...HS); l.userData.noOutline = true; hatR.add(l);
    const rim = []; for (let k = 0; k <= 10; k++) rim.push(hp(Math.PI * (0.5 - OP), Math.PI * 0.64 * (1 - k / 10) + 0.02, 1.03)); for (let k = 1; k <= 10; k++) rim.push(hp(Math.PI * (0.5 + OP), Math.PI * 0.64 * k / 10 + 0.02, 1.03));
    tube(rim, 0.06, gold, hatR, 48);
    const tip = [[0, 0.45, -0.3], [0, 0.42, -0.62], [0, 0.22, -0.82], [0, -0.05, -0.86]]; for (let k = 0; k < 3; k++) { const a = new THREE.Vector3(...tip[k]), b = new THREE.Vector3(...tip[k + 1]), o = new THREE.Mesh(k === 2 ? new THREE.ConeGeometry(0.1, a.distanceTo(b) + 0.1, 10) : new THREE.CylinderGeometry(0.1 + 0.07 * (1 - k), 0.17 + 0.07 * (1 - k), a.distanceTo(b) + 0.06, 10), robeM); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize()); hatR.add(o); }
    const d = diamond(0.11, gold); d.position.set(0, 0.56, 0.3); d.rotation.x = -0.5; hatR.add(d); const c = diamond(0.065, cyan); c.position.set(0, 0.565, 0.34); c.rotation.x = -0.5; hatR.add(c); }
  // braço direito e cajado: haste azul-escura com faixas douradas e traços ciano; berço dourado de 4 garras, cristal grande e espiral
  const arm = new THREE.Group(); arm.position.set(0.48, 1.72, 0.05); const ag = new THREE.Group();
  sleeve(ag, 0.14, -0.26, 0, 0.38);
  const shaft = mesh(new THREE.CylinderGeometry(0.055, 0.07, 2.95, 8), navy, 0.3, 0.33, 0.12); ag.add(shaft);
  for (const yy of [-1.08, -0.35, 0.45, 1.15]) { ag.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 8), gold, 0.3, yy, 0.12)); }
  ag.add(mesh(new THREE.ConeGeometry(0.085, 0.16, 8), gold, 0.3, -1.22, 0.12)).children; ag.children[ag.children.length - 1].rotation.x = Math.PI;
  for (const yy of [-0.72, 0.05, 0.8]) ag.add(mesh(new THREE.BoxGeometry(0.025, 0.24, 0.025), cyan, 0.3, yy, 0.19));
  ag.add(mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.12, 8), gold, 0.3, 1.58, 0.12), mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.1, 10), gold, 0.3, 1.68, 0.12));
  const GP = [0.3, 2.05, 0.12];
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, cx = Math.cos(a), cz = Math.sin(a);
    tube([[GP[0] + cx * 0.13, 1.7, GP[2] + cz * 0.13], [GP[0] + cx * 0.24, 1.88, GP[2] + cz * 0.24], [GP[0] + cx * 0.2, 2.12, GP[2] + cz * 0.2], [GP[0] + cx * 0.08, 2.3, GP[2] + cz * 0.08]], 0.028, gold, ag, 12); }
  { const pts = []; for (let k = 0; k <= 36; k++) { const f = k / 36, a = f * Math.PI * 2.4, r = 0.34; pts.push([GP[0] + Math.cos(a) * r, 1.82 + f * 0.62, GP[2] + Math.sin(a) * r]); } tube(pts, 0.022, gold, ag, 80); }
  { const r = mesh(new THREE.TorusGeometry(0.42, 0.028, 5, 30), gold, ...GP); r.rotation.set(1.25, 0.2, 0.45); ag.add(r); }
  const sm = mergeByMat(ag, true); while (sm.children.length) arm.add(sm.children[0]);
  const gem = mesh(new THREE.OctahedronGeometry(0.2, 0), std('#9ff3ff', { emissive: '#2fb8e0', emissiveIntensity: 1.0 }), ...GP); gem.scale.set(0.8, 1.65, 0.8); arm.add(gem);
  const halo = mesh(new THREE.TorusGeometry(0.3, 0.02, 4, 20), std('#bff7ff', { emissive: '#3fc8e8', emissiveIntensity: 0.9 }), ...GP); arm.add(halo);
  arm.userData.shaft = arm.children.find(c => c.material === navy) || arm.children[0];
  // junta tudo
  const body = new THREE.Group(); const mm = mergeByMat(st, true); while (mm.children.length) body.add(mm.children[0]); g.add(body);
  const hat = mergeByMat(hatR, true);
  hat.children.forEach(o => { if (o.material !== robeM) return; const P = o.geometry.attributes.position; // a base da ponta não fura mais o forro
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = Math.hypot(x / HR / HS[0], y / HR / HS[1], z / HR / HS[2]); if (n > 0.05 && n < 0.975) P.setXYZ(i, x * 0.975 / n, y * 0.975 / n, z * 0.975 / n); } });
  hat.position.set(0, 2.34, 0); body.add(hat, eyeG); g.add(arm);
  g.userData.mats = { robeM, robe2, forro, capeM, gold, goldD }; Object.assign(g.userData, { arm, gem, halo, body, hat, eyes: eyeG });
  return g;
}
// v85: aura lilás do Fôlego Arcano — brilho na gema do cajado e anel de runas girando aos pés do mago enquanto o Fôlego dura
// v105: brilho dourado do Cajado em Repouso — halo na gema e 4 faíscas girando em volta; quando a carga enche (5 min), as faíscas sobem
// v109: anel ciano que se abre aos pés do mago quando o toque cai no compasso (um só anel reaproveitado)
// v117: coroa de estrelas douradas girando em volta do chapéu do mago, uma por horda vencida seguida (até 10)
// Afinidade do Cajado no cajado: 1 anel de metal por 10 níveis (até 5), cor sobe de bronze a violeta; brilha ao subir de nível
const AFV = { pulse: 0 }, AFIN_COR = ['#c8834a', '#d8e0ea', '#ffd24a', '#3fd0b8', '#a46bff'];
function afinBands(dt) {
  const n = Math.min(5, Math.ceil(afinLv() / 10)); let A = mage.userData.afin;
  if (!A || A.n !== n) {
    if (A) { mage.userData.arm.remove(A.g); A.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); A.mat.dispose(); }
    if (!n) { mage.userData.afin = { n: 0, g: new THREE.Group(), mat: { dispose() {} } }; return; }
    const c = AFIN_COR[n - 1], mat = std(c, { emissive: c, emissiveIntensity: 0.15 }), g = new THREE.Group();
    for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.075 - i * 0.002, 0.03, 5, 12), mat); b.rotation.x = Math.PI / 2; b.position.set(0.3, 1.58 - i * 0.13, 0.12); g.add(b); }
    const m = mergeByMat(g, true); m.userData.afin = true; mage.userData.arm.add(m); A = mage.userData.afin = { n, g: m, mat };
  }
  if (!n) return;
  if (AFV.pulse > 0) { AFV.pulse = Math.max(0, AFV.pulse - dt * 0.8); }
  A.mat.emissiveIntensity = 0.15 + 1.5 * AFV.pulse;
}
// Transbordo: 10 gotas laranja giram em volta da gema; acendem conforme os toques (n/25) e o anel aperta com o tempo que falta
function transDrops(t) {
  let D = mage.userData.trans;
  if (!TRANS.on || H_.active) { if (D) D.g.visible = false; return; }
  if (!D) {
    const on = new THREE.SpriteMaterial({ map: spriteTex('rgba(255,240,200,1)', 'rgba(255,120,20,.9)'), color: '#ff8a2a', depthWrite: false, transparent: true });
    const off = new THREE.SpriteMaterial({ map: spriteTex('rgba(255,240,220,1)', 'rgba(255,200,150,.5)'), color: '#ffd9b8', depthWrite: false, transparent: true, opacity: 0.45 });
    const g = new THREE.Group(); g.position.copy(mage.userData.gem.position); mage.userData.arm.add(g);
    for (let i = 0; i < 10; i++) { const sp = new THREE.Sprite(off); sp.scale.setScalar(0.17); g.add(sp); }
    D = mage.userData.trans = { g, on, off };
  }
  D.g.visible = true; const lit = Math.min(10, Math.floor(TRANS.n / TRANS.need * 10)), left = Math.min(1, Math.max(0, (TRANS.end - Date.now()) / TRANS.dur)), r = 0.3 + 0.25 * left;
  D.g.children.forEach((sp, i) => { sp.material = i < lit ? D.on : D.off; const a = i / 10 * Math.PI * 2 + t * 2.2; sp.position.set(Math.cos(a) * r, Math.sin(t * 6 + i) * 0.04, Math.sin(a) * r); sp.scale.setScalar(i < lit ? 0.22 + 0.04 * Math.sin(t * 10 + i) : 0.15); });
}
// Centelha Rara: estrela amarela estoura na gema e 6 faíscas saem em leque (CENT.fx 1→0)
function centFx(dt) {
  let F = mage.userData.cent;
  if (!(CENT.fx > 0)) { if (F) F.g.visible = false; return; }
  if (!F) {
    const mat = new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,235,1)', 'rgba(255,225,60,.9)'), color: '#ffe95a', depthWrite: false, transparent: true });
    const g = new THREE.Group(); g.position.copy(mage.userData.gem.position); mage.userData.arm.add(g);
    const star = new THREE.Sprite(mat); g.add(star);
    for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(mat); sp.userData.a = i / 6 * Math.PI * 2; g.add(sp); }
    F = mage.userData.cent = { g, mat, star };
  }
  CENT.fx = Math.max(0, CENT.fx - Math.min(dt, 0.1) * 1.1); const k = 1 - CENT.fx;
  F.g.visible = true; F.mat.opacity = Math.min(1, CENT.fx * 2.5);
  F.star.scale.setScalar((0.4 + 1.0 * Math.sin(Math.min(1, k * 2.5) * Math.PI / 2)) * (1 - k * 0.4));
  F.g.children.forEach(sp => { if (sp === F.star) return; const r = 0.2 + k * 1.1; sp.position.set(Math.cos(sp.userData.a) * r, Math.sin(sp.userData.a) * r * 0.8 + k * 0.2, 0.05); sp.scale.setScalar(0.22 * (1 - k * 0.5)); });
}
// Concentração Arcana: 1 runa violeta flutua em volta do mago a cada 5 minutos de concentração (máx. 6); some na horda
function focoRunes(t, war) {
  const n = war ? 0 : Math.min(6, Math.ceil(focoMin() / 5)); let G = mage.userData.foco;
  if (!G) { if (!n) return;
    const mat = new THREE.SpriteMaterial({ map: spriteTex('rgba(255,250,255,1)', 'rgba(185,150,255,.9)'), color: '#e0d4ff', depthWrite: false, transparent: true });
    G = mage.userData.foco = new THREE.Group(); G.position.y = 1.2; mage.add(G);
    for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(mat); sp.scale.setScalar(0.3); G.add(sp); }
  }
  G.visible = n > 0; if (!n) return;
  const full = focoMin() >= focoCap();
  G.children.forEach((sp, i) => { sp.visible = i < n; if (i < n) { const a = i / 6 * Math.PI * 2 - t * 0.5; sp.position.set(Math.cos(a) * 1.15, Math.sin(t * 1.5 + i * 1.1) * 0.15, Math.sin(a) * 1.15); sp.scale.setScalar((full ? 0.42 : 0.36) + 0.05 * Math.sin(t * 3 + i)); } });
}
// v176: enquanto há um estudo na Biblioteca, um livro aberto flutua ao lado do mago e vira páginas sozinho
const BOOKV = { k: 0 };
// v186: Eco Rúnico: de tempos em tempos o cajado projeta 4 runas no ar e acende uma sequência; tocar nelas na mesma ordem dá mana (mais runas = prêmio maior)
const ECO_COL = ['#7fe3ff', '#ff8ad0', '#ffd24a', '#8af27a'];
const ECO_GLY = [[[[-.3,.35],[0,-.35],[.3,.35]],[[-.18,.05],[.18,.05]]], [[[0,-.4],[0,.4]],[[0,-.1],[.3,-.38]],[[0,.1],[-.3,.38]]], [[[-.3,-.3],[.3,.3]],[[.3,-.3],[-.3,.3]],[[0,-.4],[0,-.2]]], [[[-.28,.38],[-.28,-.38],[.28,-.05],[-.28,.12]]]];
const ECO = { st: '', next: 150, seq: [], i: 0, t: 0, k: 0, lit: [0, 0, 0, 0], g: null, step: 0.75, win: 12, rnd: Math.random, _r: null, _p: null, _q: null, bi: 0, ba: 0, bm: null };
const ecoWin = () => has('diapasao') ? 20 : ECO.win, ecoPrize = n => Math.max(20, (mps() + mpc()) * 15 * n * (has('coro') ? 2 : 1));
const ecoLen = () => 3 + Math.min(3, Math.floor((S.ecos || 0) / 5));
function ecoTex(i) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fillStyle = '#1c1636'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#0d0b1a'; g.stroke();
  g.beginPath(); g.arc(64, 64, 45, 0, 7); g.lineWidth = 6; g.strokeStyle = ECO_COL[i]; g.stroke();
  g.lineCap = g.lineJoin = 'round';
  for (const [w, col] of [[14, '#0d0b1a'], [8, ECO_COL[i]]]) { g.lineWidth = w; g.strokeStyle = col; for (const ln of ECO_GLY[i]) { g.beginPath(); ln.forEach(([x, y], j) => j ? g.lineTo(64 + x * 70, 64 + y * 70) : g.moveTo(64 + x * 70, 64 + y * 70)); g.stroke(); } }
  const tx = new THREE.CanvasTexture(c); tx.userData.keep = true; return tx;
}
function ecoStart() {
  const n = ecoLen(); ECO.seq = []; for (let i = 0; i < n; i++) { let r; do { r = Math.floor(ECO.rnd() * 4); } while (i && r === ECO.seq[i - 1]); ECO.seq.push(r); }
  ECO.st = 'show'; ECO.i = 0; ECO.t = -0.9; SND.play('feitico');
  if (!S.ecos) toast('Eco Rúnico! O cajado vai acender runas no ar: toque nelas na mesma ordem.', 5000);
}
function ecoEnd(ok) {
  ECO.st = ok ? 'win' : 'lose'; ECO.t = 0; ECO.next = (240 + ECO.rnd() * 180) * (has('diapasao') ? 0.7 : 1);
  if (!ok) { toast('A sequência se quebrou e as runas se apagaram. Outro Eco virá.', 3000); return; }
  const n = ECO.seq.length, v = ecoPrize(n); gain(v); S.ecos = (S.ecos || 0) + 1; S.ecoBest = Math.max(S.ecoBest || 0, n);
  SND.play('reliquia'); if (ECO.g) { const p = ECO.g.position, s = toScreen(p); floatText(`Eco Rúnico! +${fmt(v)}`, s.x, s.y - 40, '#ffe9a8'); flyGems(s.x, s.y, 'mana', 10); burst3(p, 40, '#ffe9a8'); }
  if (S.ecos === 1) toast(`Eco Rúnico completo: +${fmt(v)} de mana! A cada 5 ecos a sequência fica uma runa maior.`, 4500);
  if (typeof checkAchs === 'function') checkAchs();
}
function ecoTick(dt, t, war) {
  if (war && ECO.st && ECO.st !== 'lose') { ECO.st = 'lose'; ECO.t = 0; ECO.next = 120; }
  if (!ECO.st) { if (!war && S.totalClicks >= 200) { ECO.next -= dt; if (ECO.next <= 0) ecoStart(); } }
  const on = ECO.st === 'show' || ECO.st === 'input';
  ECO.k = Math.max(0, Math.min(1, ECO.k + (on ? 1.6 : -1.4) * dt));
  if (ECO.st === 'show') { ECO.t += dt; const j = Math.floor(ECO.t / ECO.step);
    if (ECO.t >= 0 && j !== ECO.i - 1 && j < ECO.seq.length && j >= ECO.i) { ECO.lit[ECO.seq[j]] = 1; ECO.i = j + 1; ECO.bi = ECO.seq[j]; ECO.ba = 1; SND.play('toque'); if (ECO.g) burst3(ECO.g.children[ECO.seq[j]].getWorldPosition(ECO._p), 6, ECO_COL[ECO.seq[j]]); }
    if (ECO.t >= ECO.seq.length * ECO.step + 0.2) { ECO.st = 'input'; ECO.i = 0; ECO.t = ecoWin(); } }
  else if (ECO.st === 'input') { ECO.t -= dt; if (ECO.t <= 0) ecoEnd(false); }
  else if ((ECO.st === 'win' || ECO.st === 'lose') && ECO.k <= 0) ECO.st = '';
  for (let i = 0; i < 4; i++) ECO.lit[i] = Math.max(0, ECO.lit[i] - dt * 2.2);
  let G = ECO.g; if (!G) { if (ECO.k <= 0) return;
    G = ECO.g = new THREE.Group(); ECO._r = new THREE.Vector3(); ECO._p = new THREE.Vector3();
    for (let i = 0; i < 4; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ecoTex(i), transparent: true, depthWrite: false, depthTest: false }));
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,255,1)', ECO_COL[i]), color: ECO_COL[i], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
      gl.scale.setScalar(2.0); gl.renderOrder = 5; sp.renderOrder = 6; sp.add(gl); sp.userData.gl = gl; G.add(sp); }
    scene.add(G); }
  G.visible = ECO.k > 0.01; if (!G.visible) return;
  const e = 1 - Math.pow(1 - ECO.k, 3), win = ECO.st === 'win';
  mage.getWorldPosition(G.position); G.position.y += 2.4; ECO._r.setFromMatrixColumn(camera.matrixWorld, 0); ECO._r.y = 0; ECO._r.normalize();
  G.children.forEach((sp, i) => { const x = (i - 1.5) * 1.9 * e, y = 1.0 * (1 - Math.abs(i - 1.5) / 1.5) + 0.08 * Math.sin(t * 2 + i) + (win ? (1 - ECO.k) * 2 : 0);
    sp.position.copy(ECO._r).multiplyScalar(x).setY(y); const l = ECO.lit[i];
    sp.scale.setScalar(1.5 * (0.95 + 0.4 * l) * (0.3 + 0.7 * e)); sp.material.opacity = 0.95 * e; sp.material.color.setScalar(0.62 + 0.38 * l); sp.material.rotation = 0.15 * Math.sin(t * 1.3 + i);
    sp.userData.gl.material.opacity = (l * 0.9 + (ECO.st === 'input' ? 0.12 + 0.08 * Math.sin(t * 5 + i) : 0) + (win ? 0.6 : 0)) * e;
    sp.material.rotation += l * l * 0.9; });
  ecoBeam(dt);
}
// v188: raio de mana do cajado até a runa que acende (2 fitas viradas para a câmera: miolo claro e brilho da cor da runa; refeitas a cada quadro enquanto o raio dura ~0,35 s)
function ecoBeam(dt) {
  const N = 10; if (!ECO.bm) { if (ECO.ba <= 0) return; ECO._q = new THREE.Vector3(); ECO.bm = [];
    for (const [c, op] of [['#ffffff', 1], [ECO_COL[0], 0.75]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 18), 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
      m.frustumCulled = false; m.renderOrder = 7; m.userData.op = op; scene.add(m); ECO.bm.push(m); } }
  ECO.ba = Math.max(0, ECO.ba - dt / 0.35); const on = ECO.ba > 0 && ECO.g && ECO.g.visible; ECO.bm.forEach(m => m.visible = on); if (!on) return;
  const a = staffTip(ECO._q), b = ECO.g.children[ECO.bi].getWorldPosition(ECO._p), cam = camera.matrixWorld.elements, pts = [];
  let dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; const fx = cam[8], fy = cam[9], fz = cam[10]; let px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
  for (let i = 0; i <= N; i++) { const u = i / N, j = i === 0 || i === N ? 0 : 0.35 * Math.sin(u * Math.PI); pts.push([a.x + (b.x - a.x) * u + (Math.random() - 0.5) * j, a.y + (b.y - a.y) * u + (Math.random() - 0.5) * j, a.z + (b.z - a.z) * u + (Math.random() - 0.5) * j]); }
  ECO.bm[1].material.color.set(ECO_COL[ECO.bi]);
  ECO.bm.forEach((m, k) => { const P = m.geometry.attributes.position.array, W = (k ? 0.22 : 0.06) * (0.4 + 0.6 * ECO.ba);
    for (let i = 0; i < N; i++) { const p = pts[i], q = pts[i + 1], o = i * 18, v = [[p[0] - px * W, p[1] - py * W, p[2] - pz * W], [p[0] + px * W, p[1] + py * W, p[2] + pz * W], [q[0] - px * W, q[1] - py * W, q[2] - pz * W], [q[0] + px * W, q[1] + py * W, q[2] + pz * W]];
      [v[0], v[1], v[2], v[1], v[3], v[2]].forEach((z, n) => { P[o + n * 3] = z[0]; P[o + n * 3 + 1] = z[1]; P[o + n * 3 + 2] = z[2]; }); }
    m.geometry.attributes.position.needsUpdate = true; m.material.opacity = m.userData.op * Math.min(1, ECO.ba * 1.6); });
}
function ecoHit(x, y) {
  if (!THREEOK || !ECO.g || !ECO.g.visible || (ECO.st !== 'input' && ECO.st !== 'show')) return false;
  let bi = -1, bd = 48; ECO.g.children.forEach((sp, i) => { const s = toScreen(sp.getWorldPosition(ECO._p)), d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; bi = i; } });
  if (bi < 0) return false; if (ECO.st === 'show') return true;
  ECO.lit[bi] = 1; burst3(ECO.g.children[bi].getWorldPosition(ECO._p), 8, ECO_COL[bi]);
  if (bi !== ECO.seq[ECO.i]) { SND.play('golpe'); ecoEnd(false); return true; }
  ECO.i++; ECO.bi = bi; ECO.ba = 1; SND.play('cometa'); floatText(`${ECO.i}/${ECO.seq.length}`, x, y - 30, ECO_COL[bi]);
  if (ECO.i >= ECO.seq.length) ecoEnd(true); return true;
}
// v184: pergaminho do Conselho: desce do céu girando quando chega um contrato e flutua à esquerda do mago; brilha dourado (oferta) ou ciano conforme o progresso
const SCRV = { k: 0, st: '' };
function contrScroll(dt, t, war) {
  const C = S.contr, st = !C ? '' : C.cur ? 'cur' : C.offer >= 0 ? 'offer' : '', on = !war && !!st;
  if (st && st !== SCRV.st && !SCRV.st) SCRV.k = 0; SCRV.st = st;
  SCRV.k = Math.max(0, Math.min(1, SCRV.k + (on ? 0.8 : -2.5) * dt)); let P = mage.userData.scroll;
  if (!P) { if (!on) return;
    const pap = std('#f3e2b8'), rol = std('#c9a46a'), seal = std('#c0392b'), tmp = new THREE.Group();
    tmp.add(mesh(new THREE.BoxGeometry(0.5, 0.62, 0.02), pap, 0, 0, 0));
    for (const y of [-0.33, 0.33]) { const c = mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.6, 8), rol, 0, y, 0.01); c.rotation.z = Math.PI / 2; tmp.add(c); }
    for (let i = 0; i < 4; i++) tmp.add(mesh(new THREE.BoxGeometry(0.34 - (i % 2) * 0.08, 0.025, 0.012), std('#8a6a3a'), -0.02, 0.18 - i * 0.1, 0.017));
    const sl = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 10), seal, 0.12, -0.2, 0.025); sl.rotation.x = Math.PI / 2; tmp.add(sl);
    P = mage.userData.scroll = new THREE.Group(); P.add(mergeByMat(tmp));
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,255,1)', 'rgba(255,210,90,.8)'), color: '#ffd36a', depthWrite: false, transparent: true, opacity: 0.7 }));
    gl.position.z = -0.08; gl.scale.setScalar(1.25); P.add(gl); P.userData.gl = gl; P.userData.gold = new THREE.Color('#ffd36a'); P.userData.cyan = new THREE.Color('#7fe3d4');
    mage.add(P);
  }
  P.visible = SCRV.k > 0.01; if (!P.visible) return;
  const k = SCRV.k, e = 1 - Math.pow(1 - k, 3);
  P.position.set(-1.35, 2.0 + (1 - e) * 3.5 + 0.08 * Math.sin(t * 1.8), 0.55); P.rotation.set(0.15, 0.35 + (1 - e) * 6.3 + 0.1 * Math.sin(t * 1.1), 0.06 * Math.sin(t * 1.5)); P.scale.setScalar(1.3 * (0.4 + 0.6 * e));
  const gl = P.userData.gl; let f = 0;
  if (C && C.cur) { const q = CONTR.find(z => z.id === C.cur.id); f = q ? Math.min(1, Math.max(0, q.val() - C.cur.base) / C.cur.goal) : 0; gl.material.color.copy(P.userData.cyan); gl.material.opacity = (0.35 + 0.45 * f) * e; gl.scale.setScalar(1.0 + 0.5 * f); }
  else { gl.material.color.copy(P.userData.gold); gl.material.opacity = (0.45 + 0.3 * Math.sin(t * 4)) * e; gl.scale.setScalar(1.2 + 0.1 * Math.sin(t * 4)); }
}
// v180: brilho do cajado forjado (Ouro em diante) e chuva de faíscas subindo pela haste ao forjar
const FORGE_GLOW = [0, 0, 0.1, 0.2, 0.35, 0.3, 0.45];
function forgeFx(dt, t, war) {
  const arm = mage.userData.arm, sh = arm && arm.userData.shaft; if (!sh) return; const l = forgeLv();
  FORGEV.fx = Math.max(0, FORGEV.fx - dt * 0.6); const fx = FORGEV.fx;
  { const lg = arm.userData.lglow; if (lg && lg.visible) { lg.scale.setScalar(lg.userData.s * (1 + 0.08 * Math.sin(t * 2.6) + fx * 0.8)); lg.material.opacity = Math.min(1, 0.8 + 0.12 * Math.sin(t * 2.6) + fx * 0.4); } } // v265: luz da forja
  sh.material.emissiveIntensity = FORGE_GLOW[l] * (l >= 4 ? 0.8 + 0.2 * Math.sin(t * 2.2) : 1) + fx * 1.6;
  const motes = war ? 0 : l >= 4 ? 3 : 0, n = fx > 0.01 ? 10 : motes; let G = arm.userData.fsp;
  if (!G) { if (!n) return;
    G = arm.userData.fsp = new THREE.Group(); arm.add(G); G.userData.mat = new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,255,1)', 'rgba(255,220,140,.9)'), color: '#ffffff', depthWrite: false, transparent: true });
    for (let i = 0; i < 10; i++) { const sp = new THREE.Sprite(G.userData.mat); sp.scale.setScalar(0.16); G.add(sp); }
  }
  G.visible = n > 0; if (!n) return; G.userData.mat.color.set(FORGE[l].c).lerp(new THREE.Color('#ffffff'), 0.35);
  G.children.forEach((sp, i) => { sp.visible = i < n; if (i >= n) return;
    const sp0 = fx > 0.01 ? 1.6 : 0.25, u = ((t * sp0 * 0.5 + i / n) % 1), a = i * 2.4 + t * (fx > 0.01 ? 6 : 1.5), r = 0.2 + 0.08 * Math.sin(i + t * 3);
    sp.position.set(0.3 + Math.cos(a) * r, -0.9 + u * 2.7, 0.12 + Math.sin(a) * r); sp.scale.setScalar((fx > 0.01 ? 0.42 : 0.26) * (1 - 0.5 * u) + 0.05 * Math.sin(t * 9 + i)); });
}
function studyBook(dt, t, war) {
  const on = !war && !!(S.res && S.res.cur); BOOKV.k = Math.max(0, Math.min(1, BOOKV.k + (on ? 2 : -3) * dt)); let B = mage.userData.book;
  if (!B) { if (!on) return;
    const cov = std('#8a3346'), pag = std('#f6ead0'), tmp = new THREE.Group();
    for (const sd of [-1, 1]) { const h = new THREE.Group(); h.rotation.z = sd * 0.22; tmp.add(h);
      h.add(mesh(new THREE.BoxGeometry(0.34, 0.035, 0.46), cov, sd * 0.17, 0, 0)); h.add(mesh(new THREE.BoxGeometry(0.3, 0.06, 0.41), pag, sd * 0.155, 0.045, 0)); }
    tmp.add(mesh(new THREE.BoxGeometry(0.05, 0.05, 0.46), cov, 0, -0.01, 0));
    tmp.updateMatrixWorld(true); const flat = new THREE.Group(); tmp.children.slice().forEach(h => { if (h.isMesh) flat.add(h); else h.children.slice().forEach(m => { m.applyMatrix4(h.matrix); flat.add(m); }); });
    B = mage.userData.book = new THREE.Group(); B.add(mergeByMat(flat));
    const pv = new THREE.Group(); pv.position.y = 0.08; B.add(pv); const pg = mesh(new THREE.BoxGeometry(0.29, 0.012, 0.39), pag, 0.145, 0, 0); pv.add(pg); B.userData.pv = pv;
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,255,1)', 'rgba(127,227,212,.85)'), color: '#9ff3e6', depthWrite: false, transparent: true, opacity: 0.8 }));
    gl.position.y = 0.32; gl.scale.setScalar(0.5); B.add(gl); B.userData.gl = gl;
    B.position.set(1.35, 1.9, 0.6); B.rotation.x = 0.55; mage.add(B);
  }
  B.visible = BOOKV.k > 0.01; if (!B.visible) return;
  const k = BOOKV.k, e = k * k * (3 - 2 * k); B.scale.setScalar(1.4 * (0.2 + 0.8 * e));
  B.position.y = 1.9 + 0.08 * Math.sin(t * 2.1); B.rotation.y = -0.35 + 0.12 * Math.sin(t * 0.9); B.rotation.z = 0.05 * Math.sin(t * 1.7);
  const ph = (t % 2.6) / 0.8, pv = B.userData.pv; pv.visible = ph < 1; if (ph < 1) { const q = ph * ph * (3 - 2 * ph); pv.rotation.z = 0.22 + q * (Math.PI - 0.44); pv.position.y = 0.08 + 0.06 * Math.sin(q * Math.PI); }
  B.userData.gl.material.opacity = (0.55 + 0.3 * Math.sin(t * 3.3)) * e;
}
// v204: caldeirão flutuante borbulhando ao lado do mago enquanto um elixir é preparado (líquido e bolhas na cor do elixir) + um orbe colorido girando em volta do mago para cada elixir ativo
const ALQFX = { k: 0 };
// R141 (v216): visual do Cofre Rúnico: cristal com faixa dourada flutua ao lado do mago enquanto há mana guardada; enche de luz (ciano → dourado) com o rendimento, faíscas giram em volta e pulsa no máximo
const COFX = { k: 0, c0: null, c1: null, tmp: null };
function cofreFx(dt, t, war) {
  const on = !war && !!(S.cofre && S.cofre.amt > 0); COFX.k = Math.max(0, Math.min(1, COFX.k + (on ? 2 : -3) * dt)); let C = mage.userData.cofre;
  if (!C && on) { const gold = std('#f2c445'), tmp = new THREE.Group();
    const band = mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 16), gold, 0, 0, 0); band.rotation.x = Math.PI / 2; tmp.add(band);
    tmp.add(mesh(new THREE.ConeGeometry(0.09, 0.14, 6), gold, 0, 0.56, 0)); const tip = mesh(new THREE.ConeGeometry(0.09, 0.14, 6), gold, 0, -0.56, 0); tip.rotation.x = Math.PI; tmp.add(tip);
    tmp.add(mesh(new THREE.BoxGeometry(0.12, 0.14, 0.06), std('#c99a2e'), 0, 0, 0.22));
    C = mage.userData.cofre = new THREE.Group(); C.add(mergeByMat(tmp));
    const g = new THREE.OctahedronGeometry(0.3, 0); g.scale(1, 1.6, 1); const cm = std('#7fe3ff'); cm.emissive && cm.emissive.set('#1f6a80'); const cr = new THREE.Mesh(g, cm); C.add(cr); C.userData.cm = cm;
    const am = new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,255,1)', 'rgba(255,255,255,.45)'), color: '#7fe3ff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7 });
    const au = new THREE.Sprite(am); C.add(au); C.userData.au = au; C.userData.mo = [];
    for (let i = 0; i < 6; i++) { const m = new THREE.Sprite(am); m.userData.a = i / 6 * Math.PI * 2; C.add(m); C.userData.mo.push(m); }
    COFX.c0 = new THREE.Color('#7fe3ff'); COFX.c1 = new THREE.Color('#ffd24a'); COFX.tmp = new THREE.Color();
    C.position.set(-1.25, 1.75, 1.0); mage.add(C); }
  if (!C) return; C.visible = COFX.k > 0.01; if (!C.visible) return;
  const k = COFX.k, e = k * k * (3 - 2 * k), f = on ? Math.min(1, cofreBonus() / COFRE.max) : 1, ripe = f >= 1, col = COFX.tmp.copy(COFX.c0).lerp(COFX.c1, f);
  C.scale.setScalar(1.6 * (0.2 + 0.8 * e) * (ripe ? 1 + 0.06 * Math.sin(t * 6) : 1)); C.position.y = 1.75 + 0.08 * Math.sin(t * 1.6 + 1); C.rotation.y = t * (0.6 + f);
  C.userData.cm.color.copy(col); if (C.userData.cm.emissive) { C.userData.cm.emissive.copy(col).multiplyScalar(0.15 + 0.25 * f); }
  const au = C.userData.au; au.material.color.copy(col); au.scale.setScalar(0.5 + 1.1 * f + (ripe ? 0.15 * Math.sin(t * 6) : 0)); au.material.opacity = 0.35 + 0.45 * f;
  const n = Math.ceil(f * 6); C.userData.mo.forEach((m, i) => { m.visible = i < n; if (!m.visible) return; const a = m.userData.a + t * (1.2 + 2 * f);
    m.position.set(Math.cos(a) * 0.48, 0.25 * Math.sin(t * 2 + i), Math.sin(a) * 0.48); m.scale.setScalar(0.12 + 0.05 * Math.sin(t * 5 + i)); });
}
/* R153: pedras da Fusão de Runas giram num halo sobre o chapéu do mago (1 InstancedMesh); a pedra fundida pisca e cresce */
const FUSFX = { m: null, k: 0, fx: 0, fi: -1, burst: false, sig: '', sc: new Float32Array(16), d: null, c: null, w: null };
function fusFx(dt, t, war) {
  const F = S.fus; if (!F || !F.g || !mage) return; const on = !war && F.g.some(v => v > 0);
  FUSFX.k = Math.max(0, Math.min(1, FUSFX.k + (on ? 2 : -3) * dt)); let M = FUSFX.m;
  if (!M) { if (!on) return; M = FUSFX.m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), std('#ffffff', { emissive: '#000000' }), 16); M.count = 0;
    M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.frustumCulled = false; FUSFX.d = new THREE.Object3D(); FUSFX.c = new THREE.Color(); FUSFX.w = new THREE.Vector3();
    for (let i = 0; i < 16; i++) M.setColorAt(i, FUSFX.c.set('#ffffff')); mage.add(M); }
  M.visible = FUSFX.k > 0.01; if (!M.visible) return;
  const fx0 = FUSFX.fx; FUSFX.fx = Math.max(0, FUSFX.fx - dt * 1.6); const sig = F.g.join(',');
  const n = Math.min(16, F.g.length); M.count = n;
  if (sig !== FUSFX.sig || fx0 > 0) { FUSFX.sig = sig; for (let i = 0; i < n; i++) { FUSFX.c.set(FUS_C3[F.g[i]] || '#ffffff'); if (i === FUSFX.fi && FUSFX.fx > 0) FUSFX.c.lerp(_fusW, FUSFX.fx * 0.8); M.setColorAt(i, FUSFX.c); } M.instanceColor.needsUpdate = true; }
  const d = FUSFX.d, e = FUSFX.k * FUSFX.k * (3 - 2 * FUSFX.k);
  for (let i = 0; i < n; i++) { const lv = F.g[i], tg = lv ? 0.075 + 0.02 * lv : 0; FUSFX.sc[i] += (tg - FUSFX.sc[i]) * Math.min(1, dt * 6);
    const pf = i === FUSFX.fi ? 1 + 1.5 * FUSFX.fx * FUSFX.fx : 1, sc = FUSFX.sc[i] * e * pf, a = i / n * Math.PI * 2 + t * 0.5;
    d.position.set(Math.cos(a) * 0.9, 3.7 + 0.06 * Math.sin(t * 2.2 + i * 1.7) + 0.15 * (pf - 1), Math.sin(a) * 0.72); d.rotation.set(0.25 * Math.sin(t + i), t * 1.4 + i, 0); d.scale.set(sc, sc * 1.45, sc); d.updateMatrix(); M.setMatrixAt(i, d.matrix); }
  M.instanceMatrix.needsUpdate = true;
  if (FUSFX.burst && FUSFX.fi >= 0 && THREEOK) { FUSFX.burst = false; M.getMatrixAt(FUSFX.fi, d.matrix); FUSFX.w.setFromMatrixPosition(d.matrix); mage.localToWorld(FUSFX.w); burst3(FUSFX.w, 22, FUS.COR[F.g[FUSFX.fi]] || '#ffd36a'); }
}
const FUS_C3 = ['', '#8a94a6', '#1fc7ae', '#3a7cff', '#8a52ff', '#ff3fa8', '#ff7a1a', '#ffc314', '#ffffff'];
const _fusW = THREEOK ? new THREE.Color('#ffffff') : null;

