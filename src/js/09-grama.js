/* ================= GRAMA 3D (pedido do Vander, 2026-12-29) =================
   Tufos, moitas e flores de verdade (modelos/grama.py) no gramado do castelo e na clareira, no lugar da grama que era pintada no chão.
   Para ser leve: um desenho só para cada tipo; o gramado é dividido em quadrados e só vão para a placa de vídeo os que aparecem na tela;
   de longe parte dos tufos encolhe até sumir (cada tufo tem um número de sorteio, e os de número alto somem primeiro);
   o balanço do vento é todo calculado na placa de vídeo. O lugar de cada tufo só é refeito quando o castelo cresce ou nasce uma casa. */
const GRAMA = { tipos: null, chave: '', mat: null, q: { value: 1 } };
const GRAMA_COR = ['#2c6a30', '#387d35', '#4b983f', '#1b4a22', '#ffffff', '#ffc93a']; // funda, média, clara, contorno, pétala, miolo
const GRAMA_CASA = 12, GRAMA_L = [80, 190], GRAMA_MIN = 0.22; // lado do quadrado; até que distância fica tudo e onde chega ao mínimo; o mínimo
const gramaFica = d => (1 + (GRAMA_MIN - 1) * Math.min(1, Math.max(0, (d - GRAMA_L[0]) / (GRAMA_L[1] - GRAMA_L[0])))) * GRAMA.q.value;
function gramaMat() {
  const m = toonMat({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide }); m.userData.keep = true;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { swT: SWAY.t, swP: SWAY.p, swG: SWAY.g, snK: SNOW.k, gQ: GRAMA.q, gW: GTRW });
    sh.vertexShader = `uniform float swT, swP, swG, gQ; attribute vec4 aG; varying float vAlt; varying float vTinta;\n` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);') // mesma luz do chão: a grama se mistura com ele
      .replace('#include <color_vertex>', `#include <color_vertex>
        vTinta = 1. - step(.06, color.g); vAlt = position.y;
        if (color.b > .95) { float c = fract(aG.z * 91.7) * 5.; vColor = c < 1. ? vec3(1., .96, .86) : c < 2. ? vec3(1., .62, .1) : c < 3. ? vec3(1., .16, .42) : c < 4. ? vec3(.42, .2, 1.) : vec3(1., .86, .9); }
        else if (vTinta < .5) vColor *= .92 + .16 * fract(aG.z * 57.3);`)
      .replace('#include <project_vertex>', `
        float gD = distance(cameraPosition, vec3(aG.x, 0., aG.y)), gF = mix(1., ${GRAMA_MIN.toFixed(2)}, clamp((gD - ${GRAMA_L[0]}.) / ${GRAMA_L[1] - GRAMA_L[0]}., 0., 1.)) * gQ;
        float gS = aG.w * smoothstep(0., .1, gF * 1.1 - aG.z) * (1. + gD * .002), gA = fract(aG.z * 37.7) * 6.2832, gs = sin(gA), gc = cos(gA);
        vec3 gP = position * gS; gP.xz = vec2(gP.x * gc + gP.z * gs, gP.z * gc - gP.x * gs);
        float gH = max(gP.y, 0.); gH *= .55 + gH * .35;
        float gf = dot(aG.xy, vec2(${WIND[0]}, ${WIND[1]})) * .2 - swT * 1.9;
        float gw = (.2 * sin(gf) + .09 * sin(gf * 2.3 + aG.y)) * (.6 + .4 * sin(swT * .37 + aG.x * .04)) * (1. + 1.6 * swG);
        float gr = length(aG.xy) + .001, gb = swP * exp(-gr * .045) * .7;
        gP.xz += (vec2(${WIND[0]}, ${WIND[1]}) * gw + aG.xy / gr * gb) * gH; gP.y -= gb * gH * .25;
        vec4 mvPosition = viewMatrix * vec4(gP.x + aG.x, gP.y + .04, gP.z + aG.y, 1.);
        gl_Position = projectionMatrix * mvPosition;
        if (vTinta > .5) { vec4 atras = projectionMatrix * (mvPosition + vec4(normalize(mvPosition.xyz) * 1.4, 0.)); gl_Position.z = atras.z / atras.w * gl_Position.w; }`); // o contorno fica um pouco atrás da folha
    sh.fragmentShader = 'uniform float snK, gW; varying float vAlt; varying float vTinta;\n' + sh.fragmentShader
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;') // o avesso da folha não escurece
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vTinta < .5) { diffuseColor.rgb *= vAlt < .16 ? .88 : 1.; diffuseColor.rgb *= 1. - .3 * gW; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .92, 1.), snK * (vAlt > .3 ? .9 : .6)); }`);
  };
  m.customProgramCacheKey = () => 'grama3d'; return m;
}
const _grSeg = (x, z, a, r0, r1) => { const s = Math.sin(a), c = Math.cos(a), k = Math.min(r1, Math.max(r0, x * s + z * c)); return Math.hypot(x - s * k, z - c * k); };
function gramaLivre(x, z, casas) { // fora do pátio, das trilhas de terra, da muralha, do escudo e do que já está construído
  const r = Math.hypot(x, z), R = CASTLE_LV[castleLv()].R, E = R + 6; if (r < PATIO_R + 0.9 || r > FOREST_R - 1.5 || (r > R - 2.6 && r < R + 1.8) || (r > E - 1.6 && r < E + 1.9)) return false;
  const w = Math.sin(x * 0.8 + z * 0.3) * 0.22 + Math.sin(z * 1.1 - x * 0.4) * 0.18; // a mesma curva das trilhas de groundPaint
  if (_grSeg(x, z, 0, PATIO_R, 79) + w < 1.75) return false;
  if (gardenOpen() && (_grSeg(x, z, 0.9, PATIO_R, 23.5) + w < 1.75 || Math.hypot(x - GARDEN_X, z - GARDEN_Z) < 6)) return false;
  if (wellOpen() && (_grSeg(x, z, -0.9, PATIO_R, 27.2) + w < 1.75 || Math.hypot(x - WELL_X, z - WELL_Z) < 3)) return false;
  if (pondOpen() && (_grSeg(x, z, -2.35, PATIO_R, 25) + w < 1.75 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 1.3)) return false;
  if (gramaFesta() && Math.hypot(x - Math.sin(XMAS_POS.a) * XMAS_POS.r, z - Math.cos(XMAS_POS.a) * XMAS_POS.r) < 5.2) return false; // árvore de Natal e enfeites das festas
  if (Math.hypot(x - Math.sin(SNOWMAN_POS.a) * SNOWMAN_POS.r, z - Math.cos(SNOWMAN_POS.a) * SNOWMAN_POS.r) < 1.7) return false; // boneco de neve
  for (const h of casas) if (Math.hypot(x - h.x, z - h.z) < 4.9) return false;
  return true;
}
const gramaFesta = () => !!GRAMA.festa || isFestive(); // GRAMA.festa: 15-festas.js avisa quando há enfeite montado
const gramaChave = () => castleLv() + '|' + houseKey + (gramaFesta() ? '|festa' : '');
function gramaPlanta() { // sorteio próprio (sempre igual): o gramado não muda de lugar toda vez que o jogo abre
  GRAMA.chave = gramaChave(); let s = 20261229; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const casas = houseKey.split(',').filter(Boolean).map(id => HOMES[id]), R = CASTLE_LV[castleLv()].R, P = 1.03, listas = { gra_tufo: [], gra_moita: [], gra_flor: [] };
  const onda = (x, z) => 0.5 + 0.28 * Math.sin(x * 0.21 + Math.sin(z * 0.13) * 1.7) + 0.28 * Math.sin(z * 0.24 + Math.sin(x * 0.17 + 2) * 1.5); // touceiras: mais grama em uns lugares, menos em outros
  for (let gz = -FOREST_R; gz < FOREST_R; gz += P) for (let gx = -FOREST_R; gx < FOREST_R; gx += P) {
    const x = gx + rnd() * P, z = gz + rnd() * P, q = rnd(), tam = rnd(), tipo = rnd(), v = onda(x, z), dentro = Math.hypot(x, z) < R;
    if (q > (dentro ? 0.42 + 0.6 * v : 0.12 + 0.42 * v) || !gramaLivre(x, z, casas)) continue;
    const flor = tipo > 0.93 && v > 0.45, moita = !flor && tipo < (dentro ? 0.07 : 0.05);
    listas[flor ? 'gra_flor' : moita ? 'gra_moita' : 'gra_tufo'].push([x, z, rnd(), (flor ? 1.15 : moita ? 0.8 : 0.9) + tam * 0.5]);
  }
  for (const n in listas) { const T = GRAMA.tipos[n], cs = new Map(), L = listas[n]; if (L.length > T.max) L.length = T.max;
    for (const p of L) { const k = Math.floor((p[0] + 90) / GRAMA_CASA) * 100 + Math.floor((p[1] + 90) / GRAMA_CASA); if (!cs.has(k)) cs.set(k, []); cs.get(k).push(p); }
    T.casas = []; let o = 0; for (const l of cs.values()) { l.sort((a, b) => a[2] - b[2]); let x = 0, z = 0; for (const p of l) { x += p[0] / l.length; z += p[1] / l.length; }
      let r = 0; for (const p of l) r = Math.max(r, Math.hypot(p[0] - x, p[1] - z)); l.forEach((p, i) => T.tudo.set(p, (o + i) * 4)); T.casas.push({ x, z, r: r + 1.6, o, n: l.length, k: -1 }); o += l.length; } }
}
function buildGrama() {
  GRAMA.mat = gramaMat(); GRAMA.tipos = {};
  for (const [n, max] of [['gra_tufo', 9000], ['gra_moita', 900], ['gra_flor', 900]]) {
    const b = blenderGeo(n, GRAMA_COR), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', b.attributes.position); g.setAttribute('color', b.attributes.color); if (b.index) g.setIndex(b.index); g.userData.keep = true;
    const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aG', a); g.instanceCount = 0;
    const m = new THREE.Mesh(g, GRAMA.mat); m.frustumCulled = false; m.raycast = () => {}; m.matrixAutoUpdate = false; scene.add(m); GRAMA.tipos[n] = { m, a, max, tudo: new Float32Array(max * 4), casas: [] };
  }
}
function gramaCorta(cam) { // antes de cada desenho (10-fora-da-tela.js, que já preparou os lados da tela): escolhe os quadrados que aparecem e quantos tufos de cada um
  if (!GRAMA.tipos) return; const nova = GRAMA.chave !== gramaChave(); if (nova) gramaPlanta(); GRAMA.q.value = GFX.q === 'alta' ? 1 : GFX.q === 'media' ? 0.65 : 0.35;
  GTRW.value = warCam; const c = cam.position;
  for (const n in GRAMA.tipos) { const T = GRAMA.tipos[n]; let refaz = nova, t = 0;
    for (const C of T.casas) { let k = 0;
      if (!CORTE.on || corteDentro(C.x, 0.6, C.z, C.r)) { const f = gramaFica(Math.max(0, Math.hypot(c.x - C.x, c.y, c.z - C.z) - C.r)) * 1.1; let a = C.o, b = C.o + C.n; while (a < b) { const m = a + b >> 1; if (T.tudo[m * 4 + 2] < f) a = m + 1; else b = m; } k = a - C.o; }
      if (k > C.k || k < C.k - 6 || (!k && C.k)) { C.k = k; refaz = true; } t += C.k; }
    if (refaz) { let o = 0; for (const C of T.casas) if (C.k > 0) { T.a.array.set(T.tudo.subarray(C.o * 4, (C.o + C.k) * 4), o * 4); o += C.k; } T.a.updateRange.count = o * 4; T.a.needsUpdate = true; T.m.geometry.instanceCount = o; T.m.visible = o > 0; } }
}
