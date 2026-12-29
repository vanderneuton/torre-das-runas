/* ---------- Gramado: tufos de grama e flores (2 draw calls, sem contorno para não poluir) ---------- */
const FLIES = { pts: null, seed: [] };
function buildMeadow() {
  const free = (x, z) => { // fora da torre, do caminho da entrada, das casas e da muralha
    const r = Math.hypot(x, z); if (r < PATIO_R + 0.6 || (r > SR - 1.2 && r < SR + 1.5) || (r > WALL_R - 2.2 && r < WALL_R + 1.6) || r > FOREST_R - 2) return false;
    if (Math.hypot(x - GARDEN_X, z - GARDEN_Z) < 6.5 || Math.hypot(x - WELL_X, z - WELL_Z) < 3.2) return false;
    if (z > 0 && Math.abs(x) < 2.6 && r < SR + 2) return false;
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 1.2) return false;
    for (const id in HOMES) { const h = HOMES[id]; if (Math.hypot(x - h.x, z - h.z) < 5.2) return false; }
    return true;
  };
  const pick = (n, inner) => { const out = []; let guard = 0; while (out.length < n && guard++ < n * 20) { const a = Math.random() * 6.28, r = inner ? PATIO_R + 0.6 + Math.random() * (WALL_R - PATIO_R - 2.8) : SR + 1.5 + Math.random() * (FOREST_R - SR - 3.5); const x = Math.sin(a) * r, z = Math.cos(a) * r; if (free(x, z)) out.push([x, z]); } return out; };
  const d = new THREE.Object3D(), col = new THREE.Color();
  // tufos: 3 folhinhas por tufo
  const spots = pick(230, true).concat(pick(110, false)), NB = spots.length * 3;
  const blade = new THREE.ConeGeometry(0.13, 0.75, 4).translate(0, 0.375, 0), grass = new THREE.InstancedMesh(blade, swaying(std('#4f8a4a'), 0.9, 0), NB);
  spots.forEach(([x, z], i) => { for (let k = 0; k < 3; k++) {
    const a = k / 3 * 6.28 + Math.random(); d.position.set(x + Math.cos(a) * 0.14, 0.1, z + Math.sin(a) * 0.14); d.rotation.set(Math.sin(a) * 0.35, Math.random() * 6, Math.cos(a) * 0.35); d.scale.setScalar(0.7 + Math.random() * 0.6); d.updateMatrix(); grass.setMatrixAt(i * 3 + k, d.matrix);
    grass.setColorAt(i * 3 + k, col.set(['#447f45', '#4f8c4b', '#386c3d'][(i + k) % 3])); } });
  grass.instanceMatrix.needsUpdate = true; grass.instanceColor.needsUpdate = true; scene.add(grass);
  // flores em grupinhos, cores de desenho animado
  const FL = ['#fff4d6', '#ffd447', '#ff4f97', '#8f5cff', '#ff6a3d'], fspots = pick(60, true).concat(pick(30, false)), per = 4;
  const fg = new THREE.IcosahedronGeometry(0.17, 0), fm = swaying(std('#ffffff', { emissive: '#3a3020', emissiveIntensity: 0.4 }), 0.4, 0.3), flowers = new THREE.InstancedMesh(fg, fm, fspots.length * per);
  fspots.forEach(([x, z], i) => { const c = FL[i % FL.length]; for (let k = 0; k < per; k++) {
    d.position.set(x + (Math.random() - 0.5) * 1.1, 0.28 + Math.random() * 0.12, z + (Math.random() - 0.5) * 1.1); d.rotation.set(0, Math.random() * 6, 0); d.scale.set(1, 0.6, 1).multiplyScalar(0.8 + Math.random() * 0.5); d.updateMatrix();
    flowers.setMatrixAt(i * per + k, d.matrix); flowers.setColorAt(i * per + k, col.set(c)); } });
  flowers.instanceMatrix.needsUpdate = true; flowers.instanceColor.needsUpdate = true; scene.add(flowers);
  // vaga-lumes da noite: um único Points, só aparece no escuro
  const fl = pick(70, true).concat(pick(90, false)), fp = new Float32Array(fl.length * 3);
  FLIES.seed = fl.map(([x, z]) => ({ x, z, y: 0.6 + Math.random() * 2.2, ph: Math.random() * 6.28, sp: 0.5 + Math.random() * 0.8 }));
  const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  FLIES.pts = new THREE.Points(fgeo, new THREE.PointsMaterial({ map: spriteTex('rgba(240,255,170,1)', 'rgba(190,255,110,.55)'), color: '#ffffff', size: 1.3, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  FLIES.pts.frustumCulled = false; FLIES.pts.visible = false; scene.add(FLIES.pts);
}
const AURORA = { mesh: null, mat: null };
function updateAurora(t, n, war) {
  const M = AURORA.mesh; if (!M) return; const op = war ? 0 : Math.max(0, (n - 0.55) / 0.45);
  M.visible = op > 0.01; if (!M.visible) return; AURORA.mat.uniforms.uOp.value = op; AURORA.mat.uniforms.uT.value = t;
}
const SHOOT = { spr: null, t: 0, life: 0, next: 3, a: null, b: null, n: 0 };
const _sv1 = THREEOK ? new THREE.Vector3() : null, _sv2 = THREEOK ? new THREE.Vector3() : null;
function startShoot() { // nasce na parte de cima da tela, a 100 de distância (na frente das montanhas, acima das árvores)
  const at = (x, y) => { const v = new THREE.Vector3(x, y, 0.5).unproject(camera).sub(camera.position).normalize(); return camera.position.clone().addScaledVector(v, 100); };
  const x0 = -0.6 + Math.random() * 0.8, y0 = 0.78 + Math.random() * 0.17, side = Math.random() < 0.5 ? -1 : 1;
  SHOOT.a = at(x0, y0); SHOOT.b = at(x0 + side * (0.5 + Math.random() * 0.3), y0 - 0.22 - Math.random() * 0.12);
  SHOOT.t = 0; SHOOT.life = 0.8 + Math.random() * 0.4; SHOOT.n++;
}
function updateShoot(dt, n, war) {
  const P = SHOOT.spr; if (!P) return;
  if (n < 0.6 || war) { P.visible = false; SHOOT.a = null; return; }
  if (!SHOOT.a) { SHOOT.next -= dt; if (SHOOT.next > 0) { P.visible = false; return; } startShoot(); }
  SHOOT.t += dt; const k = SHOOT.t / SHOOT.life;
  if (k >= 1) { P.visible = false; SHOOT.a = null; SHOOT.next = 4 + Math.random() * 9; return; }
  const head = _sv1.copy(SHOOT.a).lerp(SHOOT.b, k), tail = _sv2.copy(SHOOT.a).lerp(SHOOT.b, Math.max(0, k - 0.45));
  const len = head.distanceTo(tail); P.position.copy(head).add(tail).multiplyScalar(0.5); P.scale.set(Math.max(len, 1), 1.6, 1);
  const h = head.clone().project(camera), tl = tail.clone().project(camera);
  P.material.rotation = Math.atan2((h.y - tl.y) * H, (h.x - tl.x) * W); P.material.opacity = Math.sin(k * Math.PI) * Math.min(1, (n - 0.6) * 3); P.visible = true;
}
// v150: Lago dos Peixes Rúnicos: água em desenho animado (faixas de onda que correm, espuma na margem, brilhos), pedras na margem,
// vitórias-régias com flores e um peixe que pula de vez em quando (anel na água)
const POND = { x: Math.sin(-2.35) * 31, z: Math.cos(-2.35) * 31, objs: [], on: null, r: 6.2, mat: null, fish: null, jump: 0, next: 6, splash: [] };
// peixes modelados no Blender (modelos/familiares.py): corpo, barriga, nadadeira, detalhe, preto, branco, marcas
const PEIXE_COR = { lume: ['#ff8a3a', '#ffe2b0', '#ff5a2a', '#ffd23f', '#141022', '#ffffff', '#fff3df'], azul: ['#3d8fe8', '#e8f4ff', '#2a58c0', '#8fd6ff', '#141022', '#ffffff', '#ff8fc0'],
  runa: ['#9a58e8', '#f0d8ff', '#6a34b8', '#e0b0ff', '#141022', '#ffffff', '#7ff4ff'], ouro: ['#ffc21e', '#fff2b0', '#ff8c1a', '#fff08a', '#141022', '#ffffff', '#ff5f7a'], estrela: ['#3fdcc4', '#e8fff8', '#7a62e8', '#ffe66a', '#141022', '#ffffff', '#b8fff0'] };
function buildFish(id) {
  const c = PEIXE_COR[id] || PEIXE_COR.lume;
  return mesh(blenderGeo('peixe_' + id, c), std('#ffffff', { vertexColors: true, flatShading: false, emissive: c[0], emissiveIntensity: id === 'ouro' || id === 'estrela' ? 0.3 : 0.14 }));
}
const pondR = a => POND.r * (1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5));
// ponto do mundo no ângulo a da margem, a k vezes o raio
const pondP = (a, k, y, out) => out.set(POND.x + Math.cos(a) * pondR(a) * k, y, POND.z - Math.sin(a) * pondR(a) * k);
function pondShape(k, y, mat) {
  const sh = new THREE.Shape(), N = 72; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = pondR(a) * k; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(r * Math.cos(a), r * Math.sin(a)); }
  const geo = new THREE.ShapeGeometry(sh); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, mat); m.position.set(POND.x, y, POND.z); return m;
}
// pedras, plantas, taboas e o píer: uma peça só, com cor por ponto
function pondDecor() {
  const g = new THREE.Group(), M = {}, mat = c => M[c] || (M[c] = std(c)), v = new THREE.Vector3();
  const pc = (geo, cor, x, y, z) => { const m = mesh(geo, mat(cor), x, y, z); g.add(m); return m; };
  const rnd = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const pedra = new THREE.DodecahedronGeometry(0.5, 0), a0 = Math.atan2(POND.z, -POND.x); // a0: lado da torre (o píer)
  const longe = (a, d) => Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0))) > d;
  // pedras em montinhos, em alguns pontos da margem
  [0.5, 1.5, 2.7, 3.9, 5.1].forEach((d, i) => { const a = a0 + d; [[0, 1.05, 1.25], [0.13, 1.09, 0.8], [-0.11, 1.1, 0.6]].forEach(([da, k, e], j) => {
    pondP(a + da, k, 0.2 + e * 0.12, v); const m = pc(pedra, ['#7d87a3', '#67708c', '#939cb6'][(i + j) % 3], v.x, v.y, v.z); m.scale.set(e, e * 0.72, e * 0.9); m.rotation.set(rnd() * 0.4, rnd() * 6, rnd() * 0.3); }); });
  // taboas
  const haste = new THREE.CylinderGeometry(0.05, 0.07, 1, 5), espiga = new THREE.CylinderGeometry(0.15, 0.15, 0.5, 8), folha = new THREE.ConeGeometry(0.11, 1.3, 4);
  [1.05, 2.15, 4.5].forEach(d => { const a = a0 + d; for (let j = 0; j < 5; j++) { pondP(a + (j - 2) * 0.055, 0.98 + (j % 3) * 0.05, 0, v); const h = 1.1 + rnd() * 0.9;
    if (j % 2) { const f = pc(folha, j % 4 === 1 ? '#3f9a48' : '#5cbc50', v.x, h * 0.45, v.z); f.scale.y = h * 0.75; f.rotation.set((rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.6); }
    else { pc(haste, '#4f9a3c', v.x, h / 2, v.z).scale.y = h; pc(espiga, '#d9772e', v.x, h + 0.15, v.z); pc(haste, '#8a5a2a', v.x, h + 0.5, v.z).scale.y = 0.22; } } });
  // tufos baixos e florzinhas na areia
  for (let i = 0; i < 26; i++) { const a = a0 + i * 0.2417 + rnd() * 0.1; if (!longe(a, 0.35)) continue; pondP(a, 1.07 + rnd() * 0.08, 0.25, v);
    if (i % 4 === 0) pc(new THREE.IcosahedronGeometry(0.17, 0), ['#ffffff', '#ffd23f', '#ff86c0'][(i / 4) % 3], v.x, 0.32, v.z);
    else pc(folha, '#57b04a', v.x, 0.34, v.z).scale.set(1.4, 0.45, 1.4); }
  // píer de tábuas do lado da torre
  const p = new THREE.Group(); pondP(a0, 1.0, 0, v); p.position.set(v.x, 0, v.z); p.rotation.y = Math.atan2(POND.x - v.x, POND.z - v.z); g.add(p);
  const tab = new THREE.BoxGeometry(2.1, 0.14, 0.52), poste = new THREE.CylinderGeometry(0.15, 0.15, 0.95, 8);
  for (let i = 0; i < 8; i++) p.add(mesh(tab, mat(i % 2 ? '#b57a45' : '#c98d52'), 0, 0.52, -1.3 + i * 0.57));
  for (const x of [-0.95, 0.95]) for (const z of [-1.1, 1.1, 2.6]) p.add(mesh(poste, mat('#7a4a28'), x, 0.34, z));
  // junta tudo numa malha só
  g.updateMatrixWorld(true); const todas = []; g.traverse(m => { if (m.isMesh) todas.push(m); });
  const um = std('#ffffff', { vertexColors: true }), junto = new THREE.Group();
  for (const m of todas) { const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); q.applyMatrix4(m.matrixWorld); const n = q.attributes.position.count, C = new Float32Array(n * 3), k = m.material.color;
    for (let i = 0; i < n; i++) { C[i * 3] = k.r; C[i * 3 + 1] = k.g; C[i * 3 + 2] = k.b; } q.setAttribute('color', new THREE.BufferAttribute(C, 3)); junto.add(new THREE.Mesh(q, um)); }
  const out = mergeByMat(junto); Object.values(M).forEach(m => m.dispose()); scene.add(out); return out;
}
function buildPond() {
  // sem areia (pedido do Vander): a grama vai até a água, só com um filete escuro de contorno
  { const borda = pondShape(1.035, 0.17, std('#14251c')); layerFix(borda.material, 2); scene.add(borda); POND.objs.push(borda); }
  const geo = pondShape(1, 0, null).geometry;
  POND.mat = new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 }, n: { value: 0 }, R: { value: POND.r } }]),
    vertexShader: `varying vec2 vP; #include <fog_pars_vertex>
      void main(){ vP = position.xz; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; #include <fog_vertex> }`.replace(/#include <fog_pars_vertex>/, '\n#include <fog_pars_vertex>\n').replace(/#include <fog_vertex>/, '\n#include <fog_vertex>\n'),
    fragmentShader: `uniform float t; uniform float n; uniform float R; uniform float ic; varying vec2 vP;
      #include <fog_pars_fragment>
      void main(){
        float a = atan(-vP.y, vP.x); float edge = R * (1.0 + 0.12 * sin(a * 3.0 + 1.0) + 0.07 * sin(a * 5.0)); float d = length(vP) / edge;
        float dd = d + 0.025 * sin(a * 7.0 + t * 0.8);
        // três tons chapados: raso, meio e fundo
        vec3 c = mix(vec3(0.07, 0.38, 0.72), vec3(0.13, 0.56, 0.86), smoothstep(0.45, 0.47, dd));
        c = mix(c, vec3(0.36, 0.83, 0.93), smoothstep(0.72, 0.74, dd));
        // risquinhos de onda que andam devagar
        vec2 q = vP * vec2(0.55, 1.15) + vec2(t * 0.25, 0.0); q.x += floor(q.y) * 0.5; vec2 f = fract(q) - 0.5;
        float on = step(0.62, fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453));
        float arco = on * (1.0 - step(0.06, abs(f.y - 0.22 * f.x * f.x * 4.0 + 0.08))) * (1.0 - step(0.3, abs(f.x)));
        c = mix(c, vec3(0.75, 0.95, 1.0), arco * 0.85);
        // espuma da margem e um segundo anel fino
        c = mix(c, vec3(0.93, 0.99, 1.0), smoothstep(0.915, 0.93, d + 0.018 * sin(a * 11.0 + t * 2.0)));
        c = mix(c, vec3(0.8, 0.96, 1.0), (1.0 - step(0.012, abs(d - 0.83 - 0.02 * sin(t * 1.3)))) * step(0.1, sin(a * 9.0 + t * 0.6)));
        c = mix(c, vec3(0.05, 0.17, 0.32), smoothstep(0.978, 0.988, d));
        c *= mix(vec3(1.0), vec3(0.28, 0.34, 0.6), n);
        if (ic > 0.001) { float cr = step(0.96, abs(sin(vP.x * 2.1 + sin(vP.y * 1.3) * 2.0))) + step(0.97, abs(sin(vP.y * 1.7 - vP.x * 0.6))); vec3 ice = mix(vec3(0.74, 0.88, 0.96), vec3(0.3, 0.42, 0.6), n) + 0.1 * smoothstep(0.5, 1.0, d) - cr * 0.18; c = mix(c, ice, ic * 0.92); }
        gl_FragColor = vec4(c, 1.0);
        #include <fog_fragment>
      }` });
  layerFix(POND.mat, 3); const water = new THREE.Mesh(geo, POND.mat); water.position.set(POND.x, 0.22, POND.z); scene.add(water); POND.objs.push(water);
  POND.objs.push(pondDecor());
  // sombras de peixes nadando
  { const sh = new THREE.Shape(); sh.moveTo(0.75, 0); sh.quadraticCurveTo(0.25, 0.36, -0.4, 0.07); sh.lineTo(-0.85, 0.3); sh.lineTo(-0.72, 0); sh.lineTo(-0.85, -0.3); sh.lineTo(-0.4, -0.07); sh.quadraticCurveTo(0.25, -0.36, 0.75, 0);
    const g2 = new THREE.ShapeGeometry(sh, 8); g2.rotateX(-Math.PI / 2); const sm = new THREE.MeshBasicMaterial({ color: '#0b3566', transparent: true, opacity: 0.55, depthWrite: false }); layerFix(sm, 5);
    POND.sombras = new THREE.InstancedMesh(g2, sm, 4); POND.sombras.frustumCulled = false; POND.sombras.renderOrder = 2; scene.add(POND.sombras); POND.objs.push(POND.sombras); }
  // vitórias-régias (folha redonda com cortezinho) e flores
  const lg = new THREE.CylinderGeometry(0.65, 0.65, 0.06, 12, 1, false, 0.3, Math.PI * 2 - 0.3), pads = new THREE.InstancedMesh(lg, std('#4cc04a'), 7), fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 0), std('#ff9ccf', { emissive: '#ff9ccf', emissiveIntensity: 0.2 }), 4);
  POND.pads = [];
  for (let i = 0; i < 7; i++) { const a = Math.random() * 6.28, r = Math.random() * POND.r * 0.7; POND.pads.push({ x: POND.x + Math.cos(a) * r, z: POND.z + Math.sin(a) * r, s: 0.6 + Math.random() * 0.6, ry: Math.random() * 6, ph: Math.random() * 6 }); }
  outline(pads); scene.add(pads, fl); POND.objs.push(pads, fl); POND.padM = pads; POND.flM = fl;
  // 2026-12-28 (pedido do Vander: as vitórias-régias sumiam de longe): a água passa à frente das outras peças (layerFix 3), então folhas e flores
  // precisam passar à frente dela; e as peças repetidas não podem ser descartadas pelo ponto (0,0,0), onde fica o pé da torre
  for (const m of [pads, fl]) { layerFix(m.material, 6); m.frustumCulled = false; }
  // peixe que pula num arco: um modelo por espécie, só o da vez aparece
  const fg = new THREE.Group(); POND.especie = {}; for (const id in PEIXE_COR) { const m = outline(buildFish(id)); const w = new THREE.Group(); w.add(m); w.visible = id === 'lume'; fg.add(w); POND.especie[id] = w; }
  POND.fish = fg; POND.fish.visible = false; scene.add(POND.fish);
  POND.ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), new THREE.MeshBasicMaterial({ color: '#e8f6ff', transparent: true, opacity: 0, depthWrite: false })); POND.ring.rotation.x = -Math.PI / 2; layerFix(POND.ring.material, 6); POND.ring.visible = false; scene.add(POND.ring);
}
function updatePond(dt, t, n, war) {
  if (!POND.mat) return; { const on = pondOpen(); if (POND.on !== on) { POND.on = on; POND.objs.forEach(o => o.visible = on); } if (!on) { POND.fish.visible = POND.ring.visible = false; POND.jump = 0; return; } } // v259: o lago só existe com a Expansão 4
  POND.mat.uniforms.t.value = t; POND.mat.uniforms.n.value = n; POND.mat.uniforms.ic = SNOW.k;
  const d = _pd || new THREE.Object3D();
  POND.pads.forEach((p, i) => { d.position.set(p.x + Math.sin(t * 0.3 + p.ph) * 0.15, 0.38 + Math.sin(t * 1.1 + p.ph) * 0.02, p.z + Math.cos(t * 0.25 + p.ph) * 0.15); d.rotation.set(0, p.ry + Math.sin(t * 0.2 + p.ph) * 0.2, 0); d.scale.set(p.s, 1, p.s); d.updateMatrix(); POND.padM.setMatrixAt(i, d.matrix);
    if (i < 4) { d.position.y += 0.18; d.scale.setScalar(p.s); d.rotation.set(0, t * 0.2, 0); d.updateMatrix(); POND.flM.setMatrixAt(i, d.matrix); } });
  for (let i = 0; i < 4; i++) { const w = t * (0.22 + i * 0.05) * (i % 2 ? -1 : 1) + i * 1.7, r = POND.r * (0.28 + 0.13 * i + 0.05 * Math.sin(t * 0.7 + i));
    d.position.set(POND.x + Math.cos(w) * r, 0.25, POND.z + Math.sin(w) * r); d.rotation.set(0, -w - (i % 2 ? -1 : 1) * Math.PI / 2 + Math.sin(t * 6 + i) * 0.14, 0); d.scale.setScalar(0.85 + i * 0.12); d.updateMatrix(); POND.sombras.setMatrixAt(i, d.matrix); }
  POND.sombras.instanceMatrix.needsUpdate = true;
  POND.padM.instanceMatrix.needsUpdate = true; POND.flM.instanceMatrix.needsUpdate = true;
  // peixe pula
  POND.next -= dt;
  if (POND.next <= 0 && POND.jump <= 0 && !war && SNOW.k.value > 0.4) POND.next = 5;
  if (POND.next <= 0 && POND.jump <= 0 && !war) { POND.jump = 1; const a = Math.random() * 6.28, r = Math.random() * POND.r * 0.5; POND.jx = POND.x + Math.cos(a) * r; POND.jz = POND.z + Math.sin(a) * r; POND.ja = Math.random() * 6.28; POND.next = (5 + Math.random() * 9) * fishGap(); fishPick(); POND.rt = 0; POND.rx = POND.jx - Math.cos(POND.ja) * 1.2; POND.rz = POND.jz - Math.sin(POND.ja) * 1.2; }
  if (POND.jump > 0) { POND.jump = Math.max(0, POND.jump - dt / fishAir()); const k = 1 - POND.jump, F = POND.fish; F.visible = POND.jump > 0;
    F.position.set(POND.jx + Math.cos(POND.ja) * (k - 0.5) * 2.4, 0.1 + Math.sin(k * Math.PI) * 1.6, POND.jz + Math.sin(POND.ja) * (k - 0.5) * 2.4); F.rotation.set(-(k - 0.5) * 2.4, Math.PI / 2 - POND.ja, 0);
    if (POND.jump === 0) { POND.rt = 0; POND.rx = F.position.x; POND.rz = F.position.z; } }
  { const R = POND.ring; if (POND.rt != null && POND.rt < 1.1) { POND.rt += dt; const k = Math.min(1, POND.rt / 1.1); R.visible = true; R.position.set(POND.rx, 0.3, POND.rz); R.scale.setScalar(0.3 + k * 2); R.material.opacity = 0.8 * (1 - k); } else R.visible = false; }
}
function updateFlies(t, n, war) {
  const P = FLIES.pts; if (!P) return; const on = n > 0.08 && !war; P.visible = on; if (!on) return;
  P.material.opacity = Math.min(1, (n - 0.08) * 1.6);
  const a = P.geometry.attributes.position, arr = a.array;
  FLIES.seed.forEach((f, i) => { const w = t * f.sp + f.ph; arr[i * 3] = f.x + Math.sin(w) * 0.9; arr[i * 3 + 1] = f.y + Math.sin(w * 1.7) * 0.35; arr[i * 3 + 2] = f.z + Math.cos(w * 0.8) * 0.9; });
  a.needsUpdate = true;
}

/* ---------- Floresta e escudo ---------- */
// Árvores, montanhas e nuvens feitas no Blender (modelos/paisagem.py). A folha vem em cinza e a cor de cada árvore é dada aqui.
//                    folha      escura     clara      tronco     tronco2
const ARVORE_COR = ['#c4cfca', '#98a8a4', '#ffffff', '#7a4a30', '#5c3524'];
const VERDES = {
  pinheiro: ['#1f6e58', '#26805a', '#1c6250', '#338a58'], copa: ['#377c38', '#478a36', '#2c7042', '#5c9238'], alta: ['#5a9038', '#42803a', '#76963a'],
  outono: ['#c08428', '#b86428', '#c89a34'], flor: ['#c474a4', '#b46098', '#d08cb4'],
};
let ARVM = null; const arvoreMat = () => { if (!ARVM) { ARVM = treeSway(toonMat({ color: '#ffffff', vertexColors: true })); ARVM.userData.keep = true; } return ARVM; };
// que árvore nasce em cada lugar: manchas de pinheiros e manchas de copas redondas, com algumas douradas e poucas floridas
function arvoreDe(x, z, longe) {
  const v = Math.sin(x * 0.052 + 1.3) * Math.cos(z * 0.061 - 0.4) + Math.sin((x + z) * 0.027) * 0.5 + (Math.random() - 0.5) * 0.5, w = Math.sin(x * 0.083 - 2) * Math.sin(z * 0.071 + 1), sorte = Math.random();
  const forma = v < 0.12 ? 'pinheiro' : sorte < 0.16 && !longe ? 'alta' : 'copa';
  const tom = forma === 'pinheiro' ? 'pinheiro' : w > 0.7 && sorte > 0.4 ? 'outono' : w < -0.72 && sorte > 0.45 ? 'flor' : sorte > 0.98 ? 'outono' : forma;
  const L = VERDES[tom]; return [forma, L[Math.floor(Math.random() * L.length)]];
}
function buildForest() {
  // a mata é dividida em 8 fatias (pedaços de pizza) e a que está fora da tela não é desenhada (v70). As fatias são iguais e giradas: usam as mesmas formas.
  // Na beira (até FRENTE) vão as árvores detalhadas; atrás delas só aparece a copa, então são as leves (arv_longe_*), maiores e mais espaçadas.
  const SECT = 8, FRENTE = 91, TIPOS = ['arv_pinheiro', 'arv_copa', 'arv_alta', 'arv_longe_pinheiro', 'arv_longe_copa'], fatias = Array.from({ length: SECT }, () => TIPOS.map(() => []));
  const planta = (x, z, y, s, sy, tipo, cor) => { const si = Math.floor(((Math.atan2(x, z) / (Math.PI * 2) + 1) % 1) * SECT) % SECT; fatias[si][TIPOS.indexOf(tipo)].push([x, y, z, s, sy, cor]); };
  const grade = (passo, r0, r1, frente) => {
    for (let x = -FOREST_OUT; x <= FOREST_OUT; x += passo) for (let z = -FOREST_OUT; z <= FOREST_OUT; z += passo) {
      const jx = x + (Math.random() - 0.5) * passo * 0.75, jz = z + (Math.random() - 0.5) * passo * 0.75, r = Math.hypot(jx, jz);
      if (r < r0 + Math.random() * 1.5 || r > r1 - (frente ? 0 : Math.random() * 6)) continue;
      if (r > 88 && TSITES.some(s => Math.hypot(jx - s.x, jz - s.z) < s.rad * 0.8)) continue; // sem invadir os vilarejos
      const [forma, cor] = arvoreDe(jx, jz, !frente), s = (0.72 + Math.random() * 0.42) * (frente ? 0.85 + (r - r0) * 0.03 : 1.2);
      planta(jx, jz, r > 90 ? terrY(jx, jz) - 0.2 : 0, s, s * (0.92 + Math.random() * 0.2), (frente ? 'arv_' : 'arv_longe_') + forma, cor);
    }
  };
  grade(2.9, FOREST_R + 0.6, FRENTE, true); grade(4.1, FRENTE, FOREST_OUT, false);
  // moitas na beira da mata: a copa leve, pequena e meio enterrada (longe do caminho da porta)
  for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI * 2 + (Math.random() - 0.5) * 0.05, r = FOREST_R - 0.6 + Math.random() * 1.6, s = 0.3 + Math.random() * 0.28; if (Math.abs(Math.sin(a) * r) < 4 && Math.cos(a) > 0) continue; const L = VERDES.copa; planta(Math.sin(a) * r, Math.cos(a) * r, -s * 2, s, s, 'arv_longe_copa', L[i % L.length]); }
  const d = new THREE.Object3D(), c = new THREE.Color(), mat = arvoreMat(), sph = new THREE.Sphere(new THREE.Vector3(0, 6, 94), 54); // esfera que envolve qualquer fatia, com folga para a copa e o contorno
  const geos = TIPOS.map(n => { const g = blenderGeo(n, ARVORE_COR); g.boundingSphere = sph; hullGeo(g).boundingSphere = sph; return g; });
  fatias.forEach((lista, si) => {
    const a = (si + 0.5) / SECT * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    lista.forEach((arvs, k) => {
      if (!arvs.length) return; const m = new THREE.InstancedMesh(geos[k], mat, arvs.length); m.rotation.y = a;
      arvs.forEach(([x, y, z, s, sy, cor], i) => {
        d.position.set(x * ca - z * sa, y, x * sa + z * ca); d.rotation.set(0, Math.random() * 6.28, 0); d.scale.set(s, sy, s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
        const b = 0.88 + Math.random() * 0.24; m.setColorAt(i, c.set(cor).multiplyScalar(b));
      });
      outline(m); m.children.forEach(h => { FOREST_OUTL.push(h); h.frustumCulled = true; h.material = outlineTreeMat(); }); scene.add(m);
    });
  });
  // chão escuro sob a mata (a clareira é o próprio chão: uma arte só, sem anel)
  const under = new THREE.Mesh(new THREE.RingGeometry(FOREST_R - 1, 93, 64), grassMat('#18281f', 182)); under.rotation.x = -Math.PI / 2; under.position.y = 0.05; layerFix(under.material, 1); scene.add(under);
}
// bosques do mundo distante: árvores leves com tronco, uma InstancedMesh por forma. lista: [x, y, z, tamanho, 'pinheiro' ou 'copa', cor]
function plantaLonge(lista) {
  const d = new THREE.Object3D(), c = new THREE.Color();
  for (const forma of ['pinheiro', 'copa']) {
    const L = lista.filter(a => a[4] === forma); if (!L.length) continue; const g = blenderGeo(forma === 'copa' ? 'arv_bosque_copa' : 'arv_longe_pinheiro', ARVORE_COR).clone(); g.userData = { keep: true }; g.boundingSphere = null;
    const m = new THREE.InstancedMesh(g, arvoreMat(), L.length); m.frustumCulled = false;
    L.forEach(([x, y, z, s, , cor], i) => { d.position.set(x, y, z); d.rotation.set(0, Math.random() * 6.28, 0); d.scale.setScalar(s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.set(cor).multiplyScalar(0.88 + Math.random() * 0.24)); });
    outline(m); m.children.forEach(h => { FOREST_OUTL.push(h); h.material = outlineTreeMat(); }); scene.add(m);
  }
}
// montanhas do horizonte: três formas do Blender, em duas fileiras. As de trás são maiores e mais azuladas
//                 rocha      sombra     neve       sombra     mato       sombra
const MONT_COR = ['#7f87a8', '#565d84', '#ffffff', '#a9bfe6', '#4f8a56', '#38694a'];
function buildMountains() {
  const mtMat = toonMat({ color: '#ffffff', vertexColors: true }); mtMat.userData.keep = true; MT_MAT = mtMat;
  mtMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb = bruma(mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * 0.5));'); }; // a névoa azula a serra, mas não apaga a neve e as quinas
  const N = [17, 21], total = N[0] + N[1], nomes = ['mon_a', 'mon_b', 'mon_c'], ms = nomes.map(n => { const m = new THREE.InstancedMesh(blenderGeo(n, MONT_COR), mtMat, total); m.frustumCulled = false; m.count = 0; return m; });
  const d = new THREE.Object3D(), c = new THREE.Color();
  N.forEach((n, ring) => { for (let i = 0; i < n; i++) {
    const a = (i + ring * 0.37 + (Math.random() - 0.5) * 0.35) / n * Math.PI * 2, r = (ring ? 352 : 300) + Math.random() * 12, m = ms[ring ? [0, 1, 0, 1, 2][i % 5] : [2, 0, 2, 1][i % 4]];
    const h = (ring ? 74 : 40) + Math.random() * (ring ? 34 : 22), w = (ring ? 74 : 56) + Math.random() * 16;
    d.position.set(Math.sin(a) * r, landH(r) - 5, Math.cos(a) * r); d.rotation.set(0, a + Math.PI, 0); d.scale.set(w, h, w * 0.8); d.updateMatrix();
    m.setMatrixAt(m.count, d.matrix); m.setColorAt(m.count++, ring ? c.setRGB(0.86, 0.93, 1.1) : c.setRGB(1, 1, 1));
  } });
  ms.forEach(m => { outline(m); m.children.forEach(h => { h.count = m.count; }); scene.add(m); });
}
/* ---------- Mapa aberto (v62): reinos, castelos e vilas além da floresta, fechados por uma barreira de nuvens ---------- */
// tudo que é sólido vira UMA peça com cor por vértice (1 desenho + contorno); chão de campos/estradas/lago é outra peça sem contorno
const WORLD_R = 420, BARRIER_R = 262;
const landH = r => r < 92 ? 0 : Math.min(42, Math.pow(r - 92, 1.15) * 0.17); // o vale: fora da floresta o terreno sobe em planaltos, onde ficam os reinos
// v231 (pedido do Vander: nada flutuando ou enterrado no fundo): lugares onde o morro é aplainado (castelos, vilarejos, lago) e a altura real do chão em (x, z)
const VILLAGE_A = [1.6, 3.75, 4.9], LAKE = { a: 3.2, r: 150 };
const TSITES = [[0.7, 165, 40], [2.55, 190, 50], [4.15, 178, 44], [5.45, 200, 46], ...VILLAGE_A.map(a => [a, 128, 34]), [LAKE.a, LAKE.r, 44], [3.2, 184, 18]].map(([a, r, rad]) => ({ x: Math.sin(a) * r, z: Math.cos(a) * r, rad, h: landH(r) }));
function terrY(x, z) {
  const r = Math.hypot(x, z); let y = landH(r) + (r > 100 ? Math.sin(x * 0.05) * Math.cos(z * 0.045) * 3 : 0);
  for (const s of TSITES) { const d = Math.hypot(x - s.x, z - s.z); if (d < s.rad) { const k = Math.min(1, (s.rad - d) / (s.rad * 0.4)); y += (s.h - y) * k * k * (3 - 2 * k); } }
  return y;
}
// castelos, fortaleza e vilarejos do fundo (modelos/reinos.py). Ordem: parede, clara, escura, pedra do pé, telha, telha escura, ouro, madeira, madeira escura, pano, verde, verde escuro, vão escuro, luz, luz 2, extra
const REINO_COR = {
  rubro: ['#8b90a6', '#b9bdcd', '#6b7089', '#5b5f78', '#d23f48', '#8e2338', '#f2b73a', '#8a5a34', '#4a2e22', '#e8453c', '#4f8f3e', '#35693a', '#1c1530', '#ffd977', '#ffb84a', '#e8453c'],
  azul: ['#a3abc8', '#ccd3e6', '#8089ae', '#6a739b', '#3f78dc', '#264a9c', '#f2c04a', '#8a5a34', '#4a3246', '#2f62c8', '#4f8f3e', '#35693a', '#1a1c3c', '#ffe08a', '#8fe0ff', '#7fb8ff'],
  elfica: ['#c3c2c8', '#ddd6bf', '#9d9fb6', '#8a8fae', '#dc9a26', '#a0641a', '#d08a22', '#8a5a34', '#5a3a2a', '#4fae7a', '#4fa04a', '#2f7a4a', '#2a2a48', '#8ff0e0', '#4fd0c8', '#ef8fc0'],
  sombria: ['#3d3350', '#6d5c8c', '#2b2340', '#241d36', '#7a35ac', '#431b68', '#a86ae0', '#4a3a5c', '#2a2038', '#7a35ac', '#4a3f58', '#352c44', '#0e0a18', '#e6a8ff', '#b45cff', '#5a4d68'],
  alvorada: ['#d9d3c6', '#f0e9d6', '#b8b0a4', '#a39a92', '#f2bb3e', '#bd7f22', '#f2b73a', '#a06a3a', '#6a4228', '#f2bb3e', '#5fa648', '#3f7d40', '#3a2c4a', '#9fecff', '#fff1a8', '#7cc455'],
  moinho: ['#ecd9b0', '#fff0cc', '#c9b086', '#96909e', '#e2702f', '#a8431f', '#f0b83a', '#9a6236', '#5f3a24', '#e8453c', '#5f9f40', '#417a3a', '#2a1c26', '#ffdf80', '#ff9a3a', '#ff7aa8'],
  forja: ['#a29db4', '#cdc8da', '#7c778f', '#6d687e', '#4a74bd', '#2c4884', '#f0b83a', '#7a4e38', '#4a4658', '#3f6fc8', '#5f9f40', '#417a3a', '#1e1a2c', '#ffe27a', '#ff7a24', '#5fd8ff'],
  arqueiros: ['#b98048', '#e0b478', '#8a5a30', '#8d8795', '#4c9a48', '#2a6238', '#f0b83a', '#94602f', '#5c3a20', '#2f9a5a', '#5f9f40', '#417a3a', '#241a1c', '#ffdf80', '#ff9a3a', '#ff8f5a'],
  ruina: ['#6f6b7c', '#8b8698', '#555163', '#4d495a', '#4d4860', '#34303f', '#8a8496', '#4f4148', '#352b34', '#6a6474', '#55604f', '#3d463e', '#1c1824', '#8a8496', '#6f6b7c', '#7a7488'],
};
// chão dos vilarejos: 0 piso, 1 beirada clara, 2 e 4 pedras, 3 borda do caminho, 10 grama, 11 barranco
for (const [id, piso, a, b, borda] of [['moinho', '#d9b878', '#c29d5c', '#e8cd94', '#a37a45'], ['forja', '#8f8aa0', '#77728a', '#a8a3b8', '#5f5b72'], ['arqueiros', '#c4a56c', '#aa8a54', '#d8bd88', '#84653c']]) REINO_COR['chao_' + id] = [piso, '#5c9438', a, borda, b, b, '#ffd23a', '', '', '#ffffff', '#4a8237', '#37672f', '#000', '', '', '#ff6f9a'].map(c => c || '#fff');
const _reinoGeo = new Map();
function reinoGeo(nome, lugar) { // as formas vêm 10 vezes menores (textos curtos): aqui voltam ao tamanho do jogo
  const k = nome + '|' + lugar; if (!_reinoGeo.has(k)) { const g = blenderGeo(nome, REINO_COR[lugar]).clone(); g.scale(10, 10, 10); g.userData.keep = true; _reinoGeo.set(k, g); } return _reinoGeo.get(k);
}
function buildKingdoms() {
  const solid = [], rente = [], flat = [], longe = [], BR = new THREE.Color('#ffffff'); const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  let K = { x: 0, z: 0, a: 0 }; // reino atual (posição e giro)
  const put = (list, geo, col, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0) => {
    const ca = Math.cos(K.a), sa = Math.sin(K.a);
    _p.set(K.x + x * ca + z * sa, y, K.z - x * sa + z * ca); _q.setFromEuler(_e.set(rx, ry + K.a, 0)); _s.set(sx, sy, sz);
    const y0 = y; _p.y += (K.y || 0) + terrY(_p.x, _p.z); const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(_m.compose(_p, _q, _s));
    if (list === flat) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, terrY(P.getX(i), P.getZ(i)) + y0 + 0.85); } // v231: estradas, campos e lago seguem o chão
    list.push([g, new THREE.Color(col)]);
  };
  const S_ = (...a) => put(solid, ...a), F_ = (...a) => put(flat, ...a);
  const B_ = (nome, lugar, x = 0, y = 0, z = 0, ry = 0, s = 1) => { for (const [f, l] of [['', solid], ['_det', rente], ['_luz', rente]]) if (BLENDER[nome + f]) put(l, reinoGeo(nome + f, lugar), BR, x, y, z, ry, s, s, s); }; // modelo do Blender: a forma com contorno, os desenhos rentes sem
  // v192: ponto de luz de janela (aceso à noite), puxado para o lado da torre para não ficar dentro da parede
  const wpt = (x, y, z) => { const ca = Math.cos(K.a), sa = Math.sin(K.a), wx = K.x + x * ca + z * sa, wz = K.z - x * sa + z * ca; return [wx, y + (K.y || 0) + terrY(wx, wz), wz]; }; // v201
  const lit = (x, y, z, off) => { const ca = Math.cos(K.a), sa = Math.sin(K.a); let wx = K.x + x * ca + z * sa, wz = K.z - x * sa + z * ca; const r = Math.hypot(wx, wz); wx -= wx / r * off; wz -= wz / r * off; WL.lit.push(wx, y + (K.y || 0) + terrY(wx, wz), wz); };
  const plat = new THREE.CylinderGeometry(1, 1.8, 1, 26), box = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1, 2, 8), sulco = new THREE.PlaneGeometry(1, 1, 1, 8), rua = new THREE.PlaneGeometry(1, 1, 2, 24), disc = new THREE.CircleGeometry(1, 28), praia = new THREE.RingGeometry(0.98, 1.11, 28), margem = new THREE.RingGeometry(1.07, 1.17, 28);
  const torres = (lista, flag) => { for (const [x, z, h, topo, r] of lista) { lit(x, h, z, r); if (topo) { S_(box, '#3a2a22', x, topo + 1.4, z, 0, 0.18, 3.4, 0.18); WL.flags.push([...wpt(x, topo + 2.4, z), K.a, flag]); } } };
  const village = (cx, cz, n, lugares, fz) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random() * 0.3, r = 9 + (i % 3) * 4.5 + Math.random() * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (Math.hypot(x + 22, z + 6) < 8 || (fz != null && z > fz - 12 && Math.abs(x) < 16)) continue; const s = 1 + Math.random() * 0.35; B_('rei_casinha', lugares[i % lugares.length], x, 0, z, (Math.random() - 0.5) * 1.1, s); if (i % 3 !== 2) lit(x, 1.4 * s, z, 1.9 * s); if (i % 2 === 0) WL.smk.push(wpt(x, 5.4 * s, z)); } };
  // plantação: canteiros listrados de sulcos, cada um de uma cor, com cerca viva em volta
  const field = (cx, cz, n, cols) => { for (let i = 0; i < n; i++) { const c = cols[i % cols.length]; F_(plane, c[0], cx + (i - n / 2) * 6.6, 0.16, cz, 0, 6, 18, 1, -Math.PI / 2); for (let k = 0; k < 4; k++) F_(sulco, c[1], cx + (i - n / 2) * 6.6 - 2.1 + k * 1.4, 0.3, cz, 0, 0.62, 17, 1, -Math.PI / 2); } };
  const TRIGO = ['#c99a35', '#e8c14e'], VERDURA = ['#4f7f34', '#86b84a'], TERRA = ['#7a5230', '#9c6e40'], LILAS = ['#5b6a3a', '#b98ae0'];
  // 1) Reino Rubro: castelo forte de pedra com telhados vermelhos
  K = { x: Math.sin(0.7) * 165, z: Math.cos(0.7) * 165, a: 0.7 }; B_('rei_rubro', 'rubro');
  torres([[-17, -17, 9.5, 24.5, 3.6], [17, -17, 9.5, 24.5, 3.6], [-17, 17, 12, 26.5, 3.6], [17, 17, 12, 26.5, 3.6], [0, 6, 30, 46.5, 4.2], [-5.4, -4, 10, 0, 1], [5.4, -4, 10, 0, 1], [0, -4, 10, 0, 1]], '#ff5a4a');
  village(-34, -30, 9, ['rubro', 'moinho']); field(36, -24, 6, [TRIGO, VERDURA, TERRA]);
  // 2) Reino Azul: castelo grande em cima de um morro
  K = { x: Math.sin(2.55) * 190, z: Math.cos(2.55) * 190, a: 2.55 };
  S_(plat, '#3f7a3c', 0, -1.2, 0, 0, 31, 22, 31); // v231: morro em forma de platô (topo plano a 9,8) com encosta larga que entra no chão
  K.y = 9.8; B_('rei_azul', 'azul');
  torres([[-20, -18, 10.5, 27, 3.4], [20, -18, 10.5, 27, 3.4], [-19, 18, 14, 30, 3.4], [19, 18, 14, 30, 3.4], [-3.2, 9.5, 35, 57, 3.8], [4.6, 8.5, 31, 46, 2.6], [-4.3, -2, 15.6, 0, 1], [4.3, -2, 15.6, 0, 1], [0, -2, 16, 0, 1]], '#4a90ff');
  K.y = 0; village(36, 26, 10, ['azul', 'forja']); field(30, 60, 7, [VERDURA, TRIGO, LILAS]);
  // 3) Cidade Élfica: torres finas de marfim com cúpulas douradas e jardins suspensos
  K = { x: Math.sin(4.15) * 178, z: Math.cos(4.15) * 178, a: 4.15 }; B_('rei_elfica', 'elfica');
  for (const [x, z, h, r] of [[0, 1, 46, 3], [-10.5, 6, 30, 2], [10, 7.5, 35, 2.1], [-7.5, -8, 24, 1.8], [11.5, -7, 26, 1.8], [1.5, 15.5, 22, 1.7]]) lit(x, h * 0.75, z, r * 1.1); lit(0, 12.6, -17.4, 1);
  for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = 24 + Math.random() * 12, s = 2.4 + Math.random() * 2; if (Math.abs(Math.sin(a) + 1) < 0.06) continue; const p = wpt(Math.cos(a) * r, 0, Math.sin(a) * r); longe.push([...p, s * 0.72, 'copa', i % 2 ? VERDES.flor[i % 3] : '#4a9444']); } // árvores floridas
  // 4) Fortaleza Sombria: agora faz parte do jogo (v288, 15-reino-guerra.js)
  // 5) morros, vilarejos soltos, lago, estradas e bosques espalhados
  K = { x: 0, z: 0, a: 0 };
  const occupied = [[0.7, 165], [2.55, 190], [4.15, 178], [5.45, 200], [3.2, 174], ...VILLAGE_A.map(a => [a, 128]), [0.7, 132], [2.55, 142], [4.15, 132], [LAKE.a, LAKE.r]].map(([a, r]) => [Math.sin(a) * r, Math.cos(a) * r]); // v197: [3.2, 174] = cachoeira e rio (sem morros por cima)
  occupied.push([Math.sin(0.7) * 141 + Math.cos(0.7) * 33, Math.cos(0.7) * 141 - Math.sin(0.7) * 33]); // a plantação do Reino Rubro
  const free = (x, z, d) => occupied.every(([ox, oz]) => Math.hypot(x - ox, z - oz) > d);
  // v287: os 3 vilarejos soltos agora fazem parte do jogo (15-reino.js)
  { const lx = Math.sin(LAKE.a) * LAKE.r, lz = Math.cos(LAKE.a) * LAKE.r; for (const [c, y, g] of [['#2c6034', 0.12, margem], ['#cfb377', 0.2, praia]]) F_(g, c, lx, y, lz, LAKE.a, 17, 15, 1, -Math.PI / 2); for (const [c, y, r, ox, oz] of [['#d8ecf6', 0.24, 1.02, 0, 0], ['#3f8fc8', 0.3, 0.98, 0, 0], ['#58aadc', 0.38, 0.78, 0.6, 0.8], ['#7cc6ec', 0.46, 0.5, 1.4, 1.6]]) F_(disc, c, lx + ox, y, lz + oz, LAKE.a, 17 * r, 15 * r, 1, -Math.PI / 2); } // v231: lago no fim do rio, em chão plano
  for (const [a, r] of [[0.7, 165], [2.55, 190], [4.15, 178], [5.45, 200]]) { const L = r - 90; K = { x: Math.sin(a) * (90 + L / 2), z: Math.cos(a) * (90 + L / 2), a }; F_(rua, '#6f5436', 0, 0.14, 0, 0, 4.1, L, 1, -Math.PI / 2); F_(rua, '#b08a58', 0, 0.26, 0, 0, 3.1, L, 1, -Math.PI / 2); }
  K = { x: 0, z: 0, a: 0 };
  for (let i = 0; i < 520; i++) { // bosques em grupos, de pinheiros ou de copas redondas
    const g = Math.floor(i / 20), ga = g * 2.4 + 0.3, gr = 100 + (g * 37) % 140, cx = Math.sin(ga) * gr, cz = Math.cos(ga) * gr;
    const x = cx + (Math.random() - 0.5) * 30, z = cz + (Math.random() - 0.5) * 30; if (Math.hypot(x, z) < 92 || Math.hypot(x, z) > 250 || !free(x, z, 30)) continue;
    const forma = g % 3 === 1 ? 'copa' : 'pinheiro', L = g % 9 === 4 ? VERDES.outono : VERDES[forma]; longe.push([x, terrY(x, z) - 0.4, z, 1.0 + Math.random() * 0.7, forma, L[i % L.length]]);
  }
  const mergeCol = (list) => {
    const n = list.reduce((t, [g]) => t + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), Cc = new Float32Array(n * 3); let o = 0;
    for (const [g, c] of list) { const k = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); const V = g.attributes.color; for (let i = 0; i < k; i++) { Cc[(o + i) * 3] = V ? V.getX(i) : c.r; Cc[(o + i) * 3 + 1] = V ? V.getY(i) : c.g; Cc[(o + i) * 3 + 2] = V ? V.getZ(i) : c.b; } o += k; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); return geo;
  };
  { // encosta do vale: anel que sobe da borda da floresta até a barreira de nuvens
    const GC2 = new THREE.Color(), rg = new THREE.RingGeometry(86, WORLD_R, 200, 48); /* v268: 200×48 (era 300×72, 43 mil triângulos, o objeto mais pesado do mundo) */ rg.rotateX(-Math.PI / 2); const P = rg.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), r2 = 86 + (WORLD_R - 86) * Math.pow(Math.max(0, r - 86) / (WORLD_R - 86), 1.6); P.setX(i, x * r2 / r); P.setZ(i, z * r2 / r); } /* malha mais fina perto dos reinos, para o chão bater com estradas e campos */
    const Cc = new Float32Array(P.count * 3), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z); P.setY(i, terrY(x, z) - 0.05); { { // a cor de base; as manchas nítidas (claras, fundas e douradas) são do desenho do material, logo abaixo
      c.set('#376a35'); if (r > 235) c.lerp(GC2.set('#3c6a5a'), Math.min(1, (r - 235) / 50));
      c.lerp(GC2.set('#1d3024'), Math.max(0, Math.min(1, (FOREST_OUT - 1 - r) / 6)) * TSITES.reduce((k, s) => Math.min(k, Math.max(0, Math.min(1, (Math.hypot(x - s.x, z - s.z) - s.rad * 0.75) / 5))), 1)); } } /* chão escuro sob a mata funda */ Cc[i * 3] = c.r; Cc[i * 3 + 1] = c.g; Cc[i * 3 + 2] = c.b; }
    rg.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); rg.computeVertexNormals(); { const Nn = rg.attributes.normal; for (let i = 0; i < Nn.count; i++) { const nx = Nn.getX(i) * 0.3, ny = Nn.getY(i) * 0.3 + 1, nz = Nn.getZ(i) * 0.3, l = Math.hypot(nx, ny, nz); Nn.setXYZ(i, nx / l, ny / l, nz / l); } } /* luz suave no chão: sem faixas escuras recortadas do desenho animado */
    const sm = toonMat({ color: '#ffffff', vertexColors: true });
    /* campo em desenho animado: ruído feito na hora (procedural), cortado em tons chapados com a borda nítida; tufos de capim e flores só de perto */
    sm.onBeforeCompile = sh => { sh.uniforms.snK = SNOW.k; sh.vertexShader = 'varying vec3 vCampo;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vCampo = position;');
      sh.fragmentShader = `uniform float snK; varying vec3 vCampo;
        float cH(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
        float cN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(cH(i), cH(i + vec2(1, 0)), f.x), mix(cH(i + vec2(0, 1)), cH(i + vec2(1, 1)), f.x), f.y); }
        float cB(float v, float l) { float w = max(fwidth(v), .004); return smoothstep(l - w, l + w, v); }
        vec3 campo(vec3 c) {
          vec2 p = vCampo.xz; float px = length(fwidth(p)), n = cN(p * .035) * .62 + cN(p * .1 + 7.) * .28 + cN(p * .31) * .1, m = cN(p * .022 + 40.) * .7 + cN(p * .12 + 9.) * .3;
          c = mix(c, c * vec3(.8, .88, .94), 1. - cB(n, .4)); c = mix(c, c * vec3(1.13, 1.12, 1.), cB(n, .56)); c = mix(c, c * vec3(1.1, 1.06, .97), cB(n, .7));
          c = mix(c, c * vec3(1.26, 1.03, .85), cB(m, .7) * .6);
          float perto = 1. - smoothstep(.1, .24, px);
          if (perto > 0.) {
            vec2 q = p * .42, g = floor(q), f = fract(q) - .5; float h = cH(g + 3.); f += (vec2(h, cH(g + 11.)) - .5) * .5;
            float tufo = step(.55, h) * (1. - smoothstep(.0, .05, abs(f.x) * 1.1 + abs(f.y + abs(f.x) * 1.6) - .1)); c = mix(c, c * vec3(1.22, 1.2, 1.), tufo * perto);
            q = p * .8; g = floor(q); f = fract(q) - .5; h = cH(g + 71.); float zona = cB(cN(p * .06 + 90.), .6);
            float flor = step(.8, h) * zona * (1. - smoothstep(.12, .17, length(f))); vec3 k = h < .88 ? vec3(1., .82, .22) : h < .94 ? vec3(1., .93, .96) : vec3(.95, .42, .62); c = mix(c, k, flor * perto);
          }
          return c;
        }
` + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = campo(diffuseColor.rgb);\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.7, 0.82) + diffuseColor.rgb * 0.35, snK * 0.9);'); }; // a neve também cobre os campos distantes
    scene.add(new THREE.Mesh(rg, sm));
  }
  const km = toonMat({ color: '#ffffff', vertexColors: true }); km.userData.keep = true;
  const solidM = new THREE.Mesh(mergeCol(solid), km); outline(solidM); scene.add(solidM); scene.add(new THREE.Mesh(mergeCol(rente), km));
  const fm = toonMat({ color: '#ffffff', vertexColors: true }); layerFix(fm, 2); const flatM = new THREE.Mesh(mergeCol(flat), fm); scene.add(flatM);
  [plat, box, plane, sulco, rua, disc, praia, margem].forEach(g => g.dispose()); plantaLonge(longe);
  // mar de nuvens no pé das montanhas (fecha o mapa sem tampar os picos): uma forma do Blender, numa InstancedMesh só
  const NB = 52, bar = new THREE.InstancedMesh(blenderGeo('nuv_mar', ['#ffffff']), std('#ffffff', { emissive: '#6a78a8', emissiveIntensity: 0.32 }), NB), d = new THREE.Object3D(), bc = new THREE.Color(); bar.frustumCulled = false;
  for (let i = 0; i < NB; i++) {
    const layer = i % 2, a = (i + Math.random() * 0.6) / NB * Math.PI * 2, r = BARRIER_R + 6 + layer * 22 + Math.random() * 8, s = 13 + Math.random() * 6 + layer * 5;
    d.position.set(Math.sin(a) * r, landH(r) + layer * 5 + Math.random() * 3 - 1, Math.cos(a) * r); d.scale.set(s * 1.25, s * (0.85 + Math.random() * 0.3), s); d.rotation.set(0, a + (i % 4 < 2 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.3, 0); d.updateMatrix(); bar.setMatrixAt(i, d.matrix);
    const k = 0.94 + Math.random() * 0.06; bar.setColorAt(i, bc.setRGB(k, k, 1));
  }
  bar.instanceMatrix.needsUpdate = true; bar.instanceColor.needsUpdate = true; bar.material.userData.keep = true; outline(bar); scene.add(bar); cloudWall = bar;
}
let cloudWall = null;
let MT_MAT = null; const DUSKV = { k: -1 }; // v199: entardecer dourado
/* ---------- v197: cachoeira ao longe: penhasco de pedra, queda d'água animada, espuma e rio até o lago dos reinos ---------- */
const FALL = { g: null, u: { t: { value: 0 }, n: { value: 0 } }, foam: null, fd: [] };
function buildWaterfall() {
  const a = 3.2, R = 186, cx = Math.sin(a) * R, cz = Math.cos(a) * R, gy = r => landH(r) + (r > 100 ? 0 : 0);
  const terr = terrY;
  const g = new THREE.Group(); const base = terr(cx, cz), face = Math.atan2(-cx, -cz); // a frente do penhasco olha para a torre
  const fwd = new THREE.Vector3(Math.sin(face), 0, Math.cos(face)), side = new THREE.Vector3(fwd.z, 0, -fwd.x);
  // penhasco: pedras empilhadas (uma malha com cor por vértice + contorno)
  const parts = [], ico = new THREE.IcosahedronGeometry(1, 1), cc = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pp = new THREE.Vector3(), sc = new THREE.Vector3();
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rock = (sx, up, back, s, sy, col) => { pp.copy(fwd).multiplyScalar(-back).addScaledVector(side, sx).add(new THREE.Vector3(cx, 0, cz)); pp.y = terr(pp.x, pp.z) + up; q.setFromEuler(e.set(rnd() * 0.6, rnd() * 6, rnd() * 0.6)); sc.set(s, s * sy, s * (0.8 + rnd() * 0.4)); const gg = ico.clone(); gg.applyMatrix4(m4.compose(pp, q, sc)); parts.push([gg, cc.set(col).clone()]); };
  for (let i = 0; i < 9; i++) { const sx = (i - 4) * 4.2 + (rnd() - 0.5) * 2; if (Math.abs(sx) < 7) continue; rock(sx, 6 + rnd() * 8, 1 + rnd() * 3, 6 + rnd() * 3, 1.8 + rnd() * 0.8, ['#6b6f86', '#5c6075', '#777b92'][i % 3]); }
  for (let i = 0; i < 5; i++) rock((i - 2) * 6.5, 20 + rnd() * 3, 7, 6 + rnd() * 2, 1.0, ['#6b6f86', '#5c6075'][i % 2]); rock(0, 9, 9, 6, 2.2, '#4e5266'); // fundo escuro atrás da água
  rock(-5.4, 19, 2.5, 3.4, 1.3, '#5c6075'); rock(5.4, 19, 2.5, 3.4, 1.3, '#5c6075'); // as bordas de onde a água cai
  for (let i = 0; i < 7; i++) rock((rnd() - 0.5) * 30, 27 + rnd() * 2, 6 + rnd() * 3, 2.2 + rnd(), 1.4, '#2f6a44'); // moitas no alto
  const n = parts.reduce((t, [p]) => t + p.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), Cc = new Float32Array(n * 3); let o = 0;
  for (const [p, c] of parts) { p.computeVertexNormals(); const k = p.attributes.position.count; P.set(p.attributes.position.array, o * 3); N.set(p.attributes.normal.array, o * 3); for (let i = 0; i < k; i++) { Cc[(o + i) * 3] = c.r; Cc[(o + i) * 3 + 1] = c.g; Cc[(o + i) * 3 + 2] = c.b; } o += k; p.dispose(); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(P, 3)); rg.setAttribute('normal', new THREE.BufferAttribute(N, 3)); rg.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
  const rocks = new THREE.Mesh(rg, toonMat({ color: '#ffffff', vertexColors: true, flatShading: true })); outline(rocks); g.add(rocks); ico.dispose();
  // água: faixa com listras que descem (shader), um pouco curvada para fora no alto
  const top = base + 22, bot = base + 1.5, H = top - bot, wg = new THREE.PlaneGeometry(7, H, 1, 10), wp = wg.attributes.position;
  for (let i = 0; i < wp.count; i++) { const v = (wp.getY(i) + H / 2) / H; wp.setZ(i, Math.pow(v, 3) * 2.2 + 0.6); wp.setX(i, wp.getX(i) * (0.85 + 0.3 * (1 - v))); }
  const wm = new THREE.ShaderMaterial({ uniforms: { uT: FALL.u.t, uN: FALL.u.n }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uT; uniform float uN; varying vec2 vU;
      float h(float x){ return fract(sin(x*91.7)*437.5); }
      void main(){ float col = floor(vU.x*9.0); float sp = 0.9 + h(col)*0.6; float y = vU.y*5.0 + uT*sp*1.6 + h(col+3.0)*4.0;
        float st = smoothstep(0.55, 0.8, fract(y)) * (0.5 + 0.5*h(col+7.0));
        vec3 c = mix(vec3(0.32,0.62,0.95), vec3(0.55,0.85,1.0), vU.x*0.4+0.3); c = mix(c, vec3(1.0), st*0.8 + smoothstep(0.12,0.0,vU.y)*0.7);
        float edge = smoothstep(0.0,0.12,vU.x)*smoothstep(1.0,0.88,vU.x);
        c *= mix(1.0, 0.45, uN); gl_FragColor = vec4(c, (0.82+0.18*st)*edge); }` });
  const water = new THREE.Mesh(wg, wm); water.position.set(cx + fwd.x * 1.2, (top + bot) / 2, cz + fwd.z * 1.2); water.rotation.y = face; water.renderOrder = 2; g.add(water);
  // rio: fita no chão da base da cachoeira até o lago (r 150)
  const pts = []; for (let i = 0; i <= 42; i++) { const r = R - 2 - i * (R - 2 - 150) / 42, aa = a + Math.sin(i * 0.7 / 3) * 0.025; const x = Math.sin(aa) * r, z = Math.cos(aa) * r; pts.push(new THREE.Vector3(x, terr(x, z) + 0.7, z)); }
  const rgeo = new THREE.BufferGeometry(), rp = [], ru = []; const sv = new THREE.Vector3();
  pts.forEach((p, i) => { const nx = pts[Math.min(i + 1, pts.length - 1)], pv = pts[Math.max(i - 1, 0)]; sv.subVectors(nx, pv).setY(0).normalize(); const w = 2.4 + i * 0.04; rp.push(p.x - sv.z * w, p.y, p.z + sv.x * w, p.x + sv.z * w, p.y, p.z - sv.x * w); ru.push(0, i / 42, 1, i / 42); });
  const idx = []; for (let i = 0; i < 42; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  rgeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rgeo.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); rgeo.setIndex(idx);
  const rm = new THREE.ShaderMaterial({ uniforms: { uT: FALL.u.t, uN: FALL.u.n }, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uT; uniform float uN; varying vec2 vU; void main(){ float w = sin(vU.y*60.0 - uT*5.0 + sin(vU.x*9.0)*1.5); vec3 c = mix(vec3(0.27,0.55,0.83), vec3(0.62,0.86,1.0), smoothstep(0.75,1.0,w)*0.8);
      c = mix(c, vec3(0.13,0.2,0.3), smoothstep(0.35,0.5,abs(vU.x-0.5))); c *= mix(1.0, 0.45, uN); gl_FragColor = vec4(c,1.0); }` });
  const river = new THREE.Mesh(rgeo, rm); g.add(river);
  // espuma: bolinhas brancas que pulsam na base da queda
  const NF = 14, foam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std('#f4f8ff', { emissive: '#8fb8e8', emissiveIntensity: 0.3 }), NF); foam.frustumCulled = false;
  for (let i = 0; i < NF; i++) FALL.fd.push({ x: cx + fwd.x * (2.5 + rnd() * 2.5) + side.x * (rnd() - 0.5) * 6, z: cz + fwd.z * (2.5 + rnd() * 2.5) + side.z * (rnd() - 0.5) * 6, y: bot - 0.6, s: 0.9 + rnd() * 0.9, ph: rnd() * 6.28 });
  outline(foam); g.add(foam); FALL.foam = foam;
  scene.add(g); FALL.g = g;
}
function waterfallTick(dt, t, n, war) {
  if (!FALL.g) return; FALL.g.visible = !war; if (war) return; FALL.u.t.value = t; FALL.u.n.value = n * 0.8;
  const d = _sd; FALL.fd.forEach((f, i) => { const k = (t * 1.6 + f.ph) % 1; d.position.set(f.x, f.y + k * 1.2, f.z); d.rotation.set(f.ph, t * 0.5 + f.ph, 0); d.scale.setScalar(f.s * (0.6 + Math.sin(k * Math.PI) * 0.6)); d.updateMatrix(); FALL.foam.setMatrixAt(i, d.matrix); });
  FALL.foam.instanceMatrix.needsUpdate = true;
}
/* ---------- v192: mundo vivo ao longe: balões, moinhos girando, luzes nas janelas à noite e um dragão rondando a Fortaleza Sombria ---------- */
function buildWorldLife() {
  const sd = new THREE.Object3D();
  { // balões de ar quente: 2 InstancedMesh (balão listrado + cesto) para os 4 balões
    const env = new THREE.SphereGeometry(1, 14, 10), P = env.attributes.position, col = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); const s = y < 0 ? 1 + y * 0.58 : 1; P.setXYZ(i, x * s, y * 1.12, z * s); const st = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI * 2) * 14 + 0.5) % 2; const band = Math.abs(y - 0.25) < 0.12; const k = band ? 1.25 : st ? 1 : 0.72; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = Math.min(1, k); if (band) { col[i * 3 + 2] = 0.55; } }
    env.computeVertexNormals(); env.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const em = toonMat({ color: '#ffffff', vertexColors: true }); const envM = new THREE.InstancedMesh(env, em, 4);
    const bg = new THREE.Group(); const wood = std('#8a5a32'); bg.add(mesh(new THREE.BoxGeometry(0.5, 0.36, 0.5), wood, 0, -1.72, 0));
    for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) { const r = mesh(new THREE.BoxGeometry(0.04, 0.62, 0.04), wood, x * 1.25, -1.28, z * 1.25); r.rotation.set(z * 0.6, 0, -x * 0.6); bg.add(r); }
    bg.add(mesh(new THREE.CylinderGeometry(0.42, 0.4, 0.12, 10), std('#c9864a'), 0, -1.06, 0));
    const parts = bg.children.slice();
    // as peças do cesto viram uma geometria só
    const n = parts.reduce((t, m) => t + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count), 0), Pp = new Float32Array(n * 3), Nn = new Float32Array(n * 3); let o = 0;
    for (const m of parts) { m.updateMatrix(); const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); q.applyMatrix4(m.matrix); Pp.set(q.attributes.position.array, o * 3); Nn.set(q.attributes.normal.array, o * 3); o += q.attributes.position.count; q.dispose(); m.geometry.dispose(); }
    const bgg = new THREE.BufferGeometry(); bgg.setAttribute('position', new THREE.BufferAttribute(Pp, 3)); bgg.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
    const basM = new THREE.InstancedMesh(bgg, toonMat({ color: '#a8743f' }), 4);
    const cols = ['#e8453c', '#3a6fd1', '#f2b45a', '#7a5ac8'];
    [[0.3, 128, 52, 0.010], [2.0, 150, 64, 0.007], [3.9, 118, 46, -0.009], [5.0, 160, 70, 0.006]].forEach(([a, r, h, sp], i) => { WL.bl.push({ a, r, h, sp, ph: i * 1.7, s: 6.5 + i * 0.6 }); envM.setColorAt(i, C(cols[i])); });
    envM.instanceColor.needsUpdate = true;
    [envM, basM].forEach(m => { m.frustumCulled = false; m.material.userData.keep = true; outline(m); scene.add(m); });
    WL.env = envM; WL.bas = basM;
  }
  { // luzes das janelas (acendem ao anoitecer): um Points só
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(WL.lit, 3));
    const m = new THREE.PointsMaterial({ map: spriteTex('rgba(255,236,170,1)', 'rgba(255,180,80,.45)'), size: 3.2, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    WL.lights = new THREE.Points(g, m); WL.lights.frustumCulled = false; scene.add(WL.lights);
  }
  { // v201: bandeiras que tremulam (InstancedMesh com onda no shader) e fumaça das chaminés (Points animados só no shader)
    const fg = new THREE.PlaneGeometry(2.2, 1.3, 8, 1).translate(1.1, 0, 0), fm = toonMat({ color: '#ffffff', side: THREE.DoubleSide });
    fm.onBeforeCompile = sh => { sh.uniforms.swT = SWAY.t; sh.uniforms.swG = SWAY.g; sh.vertexShader = 'uniform float swT; uniform float swG;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float fk = transformed.x / 2.2; transformed.z += sin(transformed.x * 2.6 - swT * (6.0 + swG * 6.0) + instanceMatrix[3].x) * 0.32 * fk * (1.0 + swG); transformed.y -= fk * fk * 0.18 * (1.0 - swG);`); };
    fm.customProgramCacheKey = () => 'flagwave';
    const fl = new THREE.InstancedMesh(fg, fm, Math.max(1, WL.flags.length)), d = new THREE.Object3D();
    WL.flags.forEach(([x, y, z, a, col], i) => { d.position.set(x, y, z); d.rotation.set(0, a, 0); d.updateMatrix(); fl.setMatrixAt(i, d.matrix); fl.setColorAt(i, C(col)); });
    fl.count = WL.flags.length; if (fl.instanceColor) fl.instanceColor.needsUpdate = true; fm.userData.keep = true; scene.add(fl); WL.flagM = fl;
    const n = WL.smk.length * 6, P = new Float32Array(n * 3), SD = new Float32Array(n); for (let i = 0; i < n; i++) { const c = WL.smk[Math.floor(i / 6)]; P.set(c, i * 3); SD[i] = (i % 6) / 6 + Math.random() * 0.05; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(P, 3)); sg.setAttribute('seed', new THREE.BufferAttribute(SD, 1));
    WL.smU = { t: { value: 0 }, n: { value: 0 } };
    const sm = new THREE.ShaderMaterial({ uniforms: Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), { uT: WL.smU.t, uN: WL.smU.n, uMap: { value: spriteTex('rgba(255,255,255,1)', 'rgba(235,240,250,.6)') } }), transparent: true, depthWrite: false, fog: true,
      vertexShader: `attribute float seed; uniform float uT; varying float vA;
        #include <fog_pars_vertex>
        void main(){ float k = fract(seed + uT * 0.12); vec3 p = position + vec3(k * 3.5 + sin(k * 6.0 + seed * 20.0) * 0.6, k * 9.0, k * 1.5); vA = sin(k * 3.14159) * 0.9;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (4.0 + k * 11.0) * 300.0 / -mvPosition.z; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uN; varying float vA;
        #include <fog_pars_fragment>
        void main(){ vec4 c = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(mix(vec3(0.93,0.94,0.97), vec3(0.45,0.48,0.6), uN), c.a * vA);
          #include <fog_fragment>
        }` });
    WL.smoke = new THREE.Points(sg, sm); WL.smoke.frustumCulled = false; scene.add(WL.smoke);
  }
  { // dragão distante rondando a Fortaleza Sombria
    const d = new THREE.Group(), skin = std('#3b2c4e'), belly = std('#6a4a7a'), eye = glow('#c98aff', 1.2);
    const bodyM = mesh(new THREE.SphereGeometry(1, 8, 6), skin); bodyM.scale.set(0.9, 0.8, 2.2); d.add(bodyM);
    const neck = mesh(new THREE.CylinderGeometry(0.35, 0.6, 1.8, 6), skin, 0, 0.6, 2.2); neck.rotation.x = 1.0; d.add(neck);
    const head = mesh(new THREE.ConeGeometry(0.55, 1.6, 6), skin, 0, 1.1, 3.4); head.rotation.x = Math.PI / 2; d.add(head);
    d.add(mesh(new THREE.SphereGeometry(0.16, 6, 4), eye, 0.3, 1.3, 3.1), mesh(new THREE.SphereGeometry(0.16, 6, 4), eye, -0.3, 1.3, 3.1));
    for (const s of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(0.14, 0.8, 4), belly, s * 0.3, 1.6, 2.9); h.rotation.x = -0.6; d.add(h); }
    const tail = mesh(new THREE.ConeGeometry(0.5, 3.6, 6), skin, 0, -0.1, -3.6); tail.rotation.x = -Math.PI / 2; d.add(tail);
    const tip = mesh(new THREE.ConeGeometry(0.5, 0.7, 3), belly, 0, -0.1, -5.5); tip.rotation.x = -Math.PI / 2; tip.scale.set(1, 1, 0.3); d.add(tip);
    const wsh = new THREE.Shape(); wsh.moveTo(0, 0.5); wsh.lineTo(2.2, 1.6); wsh.lineTo(4.6, 2.2); wsh.quadraticCurveTo(4.2, 0.6, 4.4, -0.8); wsh.quadraticCurveTo(3.6, -0.3, 3.1, -1.2); wsh.quadraticCurveTo(2.4, -0.4, 1.7, -1.3); wsh.quadraticCurveTo(1.1, -0.4, 0, -0.9); wsh.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wsh, { depth: 0.12, bevelEnabled: false }); wingGeo.translate(0, 0, -0.06); wingGeo.rotateX(-Math.PI / 2); // asa de morcego deitada (ponta para +x)
    const wings = [];
    for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 0.6, 0.4, 0.4); const w = mesh(wingGeo, belly); w.scale.set(0.95, 1, 0.95); if (s < 0) w.rotation.y = Math.PI; piv.add(w); d.add(piv); wings.push(piv); }
    d.scale.setScalar(2.2); outline(d); scene.add(d);
    const ca = 5.45; WL.dr = { g: d, wings, cx: Math.sin(ca) * 200, cz: Math.cos(ca) * 200, a: 0, y: landH(200) + 62 };
  }
}
function worldLifeTick(dt, t, n, war) {
  if (!WL.env) return; const vis = !war;
  WL.dr.g.visible = vis; WL.env.visible = WL.bas.visible = vis && REI.fk < 0.2; /* v288: sem balão na frente do lugar que se está vendo */ if (WL.flagM) WL.flagM.visible = vis; if (WL.smoke) { WL.smoke.visible = vis; WL.smU.t.value = t; WL.smU.n.value = n; }
  WL.lights.visible = vis && n > 0.05; WL.lights.material.opacity = Math.min(1, n * 2.2) * (0.85 + Math.sin(t * 3) * 0.08);
  if (!vis) return;
  if (!WL.m) WL.m = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3()]; const [m, q, e, p, s] = WL.m;
  WL.bl.forEach((b, i) => { b.a += b.sp * dt; const y = b.h + Math.sin(t * 0.35 + b.ph) * 2.5 + landH(b.r);
    p.set(Math.sin(b.a) * b.r, y, Math.cos(b.a) * b.r); q.setFromEuler(e.set(Math.sin(t * 0.5 + b.ph) * 0.04, t * 0.05 + b.ph, Math.cos(t * 0.4 + b.ph) * 0.04)); s.setScalar(b.s);
    m.compose(p, q, s); WL.env.setMatrixAt(i, m); WL.bas.setMatrixAt(i, m); });
  WL.env.instanceMatrix.needsUpdate = WL.bas.instanceMatrix.needsUpdate = true;
  const D = WL.dr; D.a += dt * 0.12; const R = 38; const x = D.cx + Math.cos(D.a) * R, z = D.cz + Math.sin(D.a) * R, y = D.y + Math.sin(t * 0.6) * 4;
  D.g.position.set(x, y, z); D.g.rotation.set(Math.sin(t * 0.6 + 1) * 0.12, Math.atan2(-Math.sin(D.a), Math.cos(D.a)), -0.35);
  const f = Math.sin(t * 3.2); D.wings[0].rotation.z = -f * 0.7; D.wings[1].rotation.z = f * 0.7;
}
function layerFix(m, k) { m.polygonOffset = true; m.polygonOffsetFactor = -k; m.polygonOffsetUnits = -k * 4; }
/* Escudo mágico (pedido do Vander): favos de magia em desenho animado, numa parede baixa que se curva para dentro, com um círculo de runas no
   chão e 12 pilares do Blender (modelos/escudo.py). Na horda ele mostra a própria vida: a cor vai de ciano a ouro e a vermelho, os favos racham
   e caem, e cada cristal apagado é 1/12 da vida. Tudo em 5 desenhos: a parede e o chão, os pilares e os cristais (com o contorno de cada um). */
const ESC = { n: 12, comp: 9, incl: 42 * Math.PI / 180, favo: 4.2, g: null, luz: [], cor: new THREE.Color(), hits: [], hi: 0 };
const ESC_COR = { cheio: '#3fdccb', meio: '#ffc23d', fraco: '#ff4560', apagado: '#2c2f45' };
const escCor = (v, out) => v > 0.6 ? out.set(ESC_COR.meio).lerpHSL(_escC.set(ESC_COR.cheio), Math.min(1, (v - 0.6) / 0.25)) : out.set(ESC_COR.fraco).lerp(_escC.set(ESC_COR.meio), Math.max(0, Math.min(1, (v - 0.2) / 0.25)));
const _escC = new THREE.Color(), _escC2 = new THREE.Color(), _escM = new THREE.Matrix4(), _escQ = new THREE.Quaternion(), _escE = new THREE.Euler(), _escP = new THREE.Vector3(), _escS = new THREE.Vector3();
function buildShield() {
  // cada ponto é (ângulo, comprimento a partir do chão); a curva é feita na placa de vídeo, então o raio muda sem refazer a forma
  const N = 120, S_ = [-2.4, 0, 0.001, 1.5, 3, 4.5, 6, 7.5, 9.75], P = [], I = [];
  for (let i = 0; i <= N; i++) for (const s of S_) P.push(i / N, s, 0);
  for (let i = 0; i < N; i++) for (let j = 0; j < S_.length - 1; j++) { if (j === 1) continue; const a = i * S_.length + j, b = a + S_.length; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
  for (let i = 0; i < 4; i++) ESC.hits.push(new THREE.Vector4(0, 0, 9, 0));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    uniforms: { uTime: { value: 0 }, uHit: { value: 0 }, uStr: { value: 0.35 }, uColor: { value: C(ESC_COR.cheio) }, uR: { value: SR }, uK: { value: 1 }, uVida: { value: 1 }, uN: { value: 78 }, uB: { value: 1 }, uH: { value: 0 }, uM: { value: 58 }, uHits: { value: ESC.hits } },
    vertexShader: `uniform float uR, uK, uB, uH; varying vec2 vQ;
      void main(){ vQ = position.xy; float a = position.x * 6.2831853, s = position.y, k = ${(ESC.incl / ESC.comp).toFixed(6)};
        float r = uR * (0.6 + 0.4 * uK) + (s < 0.0 ? -s * uB : -(1.0 - cos(s * k)) / k * (1.0 + 0.7 * uH) - s * 0.12 * uH), y = s <= 0.0 ? 0.09 : sin(s * k) / k * uK + 0.05;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(a) * r, y, cos(a) * r, 1.0); }`,
    fragmentShader: `uniform float uTime, uHit, uStr, uR, uVida, uN, uB, uM, uH; uniform vec3 uColor; uniform vec4 uHits[4]; varying vec2 vQ;
      float sorte(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float risco(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
      void main(){
        vec3 tinta = vec3(0.02, 0.05, 0.10), clara = mix(uColor, vec3(1.0), 0.55);
        if (vQ.y < 0.0) { // círculo de runas no chão: dois aros e uma runa em cada casa
          float t = -vQ.y, px = fwidth(t), c = vQ.x * uM, id = floor(c); vec2 q = vec2((fract(c) - 0.5) * uR * 6.2831853 / uM / uB, t - 1.15);
          float h = sorte(vec2(id, 3.0)), h2 = sorte(vec2(id, 9.0)), l = max(0.09, px * 0.75);
          float r = risco(q, vec2(-0.3, -0.5), vec2(-0.3, 0.5));
          r = min(r, risco(q, vec2(-0.3, h > 0.5 ? 0.5 : -0.1), vec2(0.35, h > 0.5 ? 0.1 : 0.4)));
          r = min(r, h2 > 0.5 ? risco(q, vec2(0.35, h > 0.5 ? 0.1 : 0.4), vec2(-0.3, -0.25)) : risco(q, vec2(0.35, -0.5), vec2(0.35, 0.1)));
          float aro = min(abs(t - 0.22), abs(t - 2.05)), forma = min(r - l, aro - max(0.13, px * 0.8));
          float dentro = 1.0 - smoothstep(0.0, px, forma), fora = 1.0 - smoothstep(0.12, 0.12 + px, forma);
          float acesa = step(0.72, sin(vQ.x * 18.849556 - uTime * 0.7));
          vec3 cor = mix(tinta, mix(uColor, clara, max(acesa, uHit)), dentro);
          float a = max(fora * (0.35 + 0.65 * uStr), 0.16 * uStr * step(t, 2.05)); if (a < 0.01) discard;
          gl_FragColor = vec4(fora > 0.01 ? cor : uColor, a); return;
        }
        // favos: id = o centro do favo, g = o ponto dentro dele, d = distância até a beira (0 na beira, 0,5 no meio)
        vec2 p = vec2(vQ.x * uN, vQ.y / ${ESC.favo.toFixed(2)}), s = vec2(1.0, 1.7320508);
        vec2 a = mod(p, s) - s * 0.5, b = mod(p - s * 0.5, s) - s * 0.5, g = dot(a, a) < dot(b, b) ? a : b, id = p - g;
        vec2 q = abs(g); float d = 0.5 - max(q.x, dot(q, vec2(0.5, 0.8660254)));
        vec2 casa = vec2(floor(mod(id.x + 0.01, uN) * 2.0 + 0.5), floor(id.y * 2.0 + 0.5)); float h = sorte(casa), h2 = sorte(casa + 17.0);
        // a fileira de cima respira; com pouca vida os favos encolhem até sumir
        float k = id.y > 1.5 ? mix(0.45 + 0.3 * sin(uTime * 0.8 + h * 6.28) + 0.25 * h2, 0.85 + 0.15 * sin(uTime * 1.5 + h * 6.28), uH) : 1.0;
        k *= smoothstep(-0.05, 0.05, uVida - (h * 0.5 - 0.06));
        d -= 0.5 * (1.0 - k) + 0.012; float px = fwidth(p.x) + fwidth(p.y); px = max(px * 0.5, 0.004); if (d < -px || k < 0.03) discard;
        float bate = 0.0; // as batidas acendem os favos em volta, em onda
        for (int i = 0; i < 4; i++) { vec4 H = uHits[i]; if (H.z > 0.8) continue; float da = abs(fract(id.x / uN - H.x + 0.5) - 0.5) * uR * 6.2831853, r = length(vec2(da, id.y * ${ESC.favo.toFixed(2)} - H.y));
          bate = max(bate, H.w * (1.0 - H.z / 0.8) * (1.0 - smoothstep(2.0, 4.0, abs(r - H.z * 22.0)))); }
        px = min(px, 0.05); float racha = step(uVida, 0.3 + h2 * 0.62);
        float ondas = step(0.86, sin(id.x / uN * 12.566371 - uTime * 0.6 + id.y * 0.5)), tinge = max(0.022, px * 0.45), luz = max(0.085, px * 2.3);
        float beira = 1.0 - smoothstep(luz, luz + px, d), traco = 1.0 - smoothstep(tinge, tinge + px, d);
        float brilho = step(abs(g.x + g.y * 0.5 + 0.17), 0.045) + step(abs(g.x + g.y * 0.5 + 0.06), 0.02); // reflexo de vidro
        vec3 cor = uColor * (0.62 + 0.22 * h + 0.22 * uStr * uStr); float al = 0.1 + 0.5 * uStr * uStr + 0.06 * uStr + 0.1 * h2;
        cor = mix(cor, clara, clamp(brilho * 0.8 + ondas * 0.5, 0.0, 1.0)); al += (brilho * 0.22 + ondas * 0.14) * uStr;
        cor = mix(cor, mix(uColor, clara, 0.35), beira); al = mix(al, 0.35 + 0.55 * uStr, beira);
        cor = mix(cor, tinta, traco); al = mix(al, 0.3 + 0.55 * uStr, traco);
        if (racha > 0.5) { float r = length(g), an = atan(g.y, g.x) + 0.4 * sin(r * 24.0 + h * 9.0), f = abs(sin(an * 1.5 + h * 6.28)) * (r + 0.04);
          float fio = 1.0 - smoothstep(max(0.022, px * 0.6), max(0.022, px * 0.6) + px, f); cor = mix(cor * 0.92, tinta, fio * (1.0 - beira) * (1.0 - 0.45 * uH)); al = max(al, fio * (0.3 + 0.55 * uStr)); }
        float pisca = max(bate, uHit * 0.35); cor = mix(cor, vec3(1.0), pisca * (1.0 - traco)); al = max(al, pisca * 0.9);
        gl_FragColor = vec4(cor, al * smoothstep(-px, 0.0, d));
      }`,
  });
  layerFix(mat, 4);
  shieldMesh = new THREE.Mesh(geo, mat); shieldMesh.frustumCulled = false; shieldMesh.renderOrder = 5; scene.add(shieldMesh);
  // pilares e cristais: uma malha só para os 12
  const g = ESC.g = new THREE.Group(), pm = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), cm = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true });
  cm.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.55;'); }; // brilha sozinho, também à noite
  ESC.pil = new THREE.InstancedMesh(blenderGeo('escudo_pilar', ['#6a71a4', '#959dcb', '#474d7e', '#6a71a4', '#d59a2c', '#f2c860', '#4fc4b6']), pm, ESC.n);
  ESC.cri = new THREE.InstancedMesh(blenderGeo('escudo_cristal', ['#ffffff', '#cfd4dc', '#9aa2b4']), cm, ESC.n);
  for (const m of [ESC.pil, ESC.cri]) { m.frustumCulled = false; m.raycast = () => {}; g.add(m); }
  for (let i = 0; i < ESC.n; i++) { ESC.luz.push(1); ESC.cri.setColorAt(i, _escC.set(ESC_COR.cheio)); }
  outline(g); scene.add(g);
}
const escAng = i => (i + 0.5) / ESC.n * Math.PI * 2; // o caminho do portão (+z) passa entre dois pilares
// favos acesos em volta de onde o golpe bateu
function shieldBate(at, forca) { const h = ESC.hits[ESC.hi++ % 4]; if (h) h.set(((Math.atan2(at.x, at.z) / 6.2831853) + 1) % 1, at.y, 0, forca); }
const SHV = { k: -1, toast: false, vida: 1, rk: -1 };
function updateShield(dt, t, n) {
  if (!shieldMesh) return;
  { const want = hordesOpen() && !INTRO.on ? 1 : 0; if (SHV.k < 0) SHV.k = want; // ao abrir a batalha o escudo nasce do chão e sobe
    if (want && SHV.k < 1 && !SHV.toast && booted) { SHV.toast = true; toast('O escudo da torre despertou! As hordas da névoa vão chegar à noite.', 5000, ['shield', '#7fe3d4']); ringFx(new THREE.Vector3(0, 0.3, 0), SR, '#7fe3d4'); }
    if (!want) SHV.toast = false; SHV.k += ((want) - SHV.k) * Math.min(1, dt * 1.4); if (Math.abs(SHV.k - want) < 0.002) SHV.k = want;
    const vis = SHV.k > 0.01; shieldMesh.visible = ESC.g.visible = vis; if (!vis) return; }
  const k = SHV.k, u = shieldMesh.material.uniforms, R = SR * (0.6 + 0.4 * k);
  shieldHit = Math.max(0, shieldHit - dt * 3); for (const h of ESC.hits) h.z += dt;
  // a vida mostrada desce depressa e, depois da batalha, volta aos poucos: o escudo quebrado se refaz favo por favo
  const v = H_.active ? Math.max(0, Math.min(1, wall / wallMax())) : 1; SHV.vida += (v - SHV.vida) * Math.min(1, dt * (v < SHV.vida ? 6 : 1.2)); if (Math.abs(v - SHV.vida) < 0.001) SHV.vida = v;
  u.uTime.value = t; u.uHit.value = shieldHit; u.uR.value = SR; u.uK.value = k; u.uVida.value = SHV.vida;
  // na horda a câmera olha lá do alto: runas e cristais crescem para se ler bem no celular
  { const w = warCam * warCam * (3 - 2 * warCam); u.uB.value = 1 + 0.75 * w; u.uH.value = w; u.uM.value = Math.round(u.uN.value * (w > 0.5 ? 0.46 : 0.75)); ESC.g.userData.w = w; }
  u.uN.value = Math.round(((CASTLE.to || SR - 6) + 6) * 6.2831853 / ESC.favo);
  const target = H_.active ? 1.0 : 0.5 + n * 0.1;
  u.uStr.value += (target - u.uStr.value) * Math.min(1, dt * 2);
  escCor(SHV.vida, ESC.cor); u.uColor.value.copy(ESC.cor);
  // cristais: acesos conforme a vida; o último aceso pisca quando está para apagar
  const cheios = SHV.vida * ESC.n;
  for (let i = 0; i < ESC.n; i++) {
    const a = escAng(i), on = i < cheios - 0.02 ? 1 : 0, l0 = ESC.luz[i], l = ESC.luz[i] += (on - l0) * Math.min(1, dt * 7);
    if (l0 > 0.5 && l <= 0.5 && H_.active) burst3(_escP.set(Math.sin(a) * (R - 3), 10, Math.cos(a) * (R - 3)).clone(), 12, ESC_COR.fraco);
    const falta = i === Math.ceil(cheios) - 1 && H_.active && SHV.vida < 0.999 ? 0.75 + 0.25 * Math.sin(t * 9) : 1;
    ESC.cri.setColorAt(i, _escC2.set(ESC_COR.apagado).lerp(ESC.cor, l * falta));
    const r = R - (3.35 + 2.4 * ESC.g.userData.w) * k, y = (9.35 + (0.12 * Math.sin(t * 1.6 + i * 1.7)) * l - 0.35 * (1 - l)) * k;
    ESC.cri.setMatrixAt(i, _escM.compose(_escP.set(Math.sin(a) * r, y, Math.cos(a) * r), _escQ.setFromEuler(_escE.set(0, a + t * 0.5 * l, 0)), _escS.setScalar(Math.max(0.001, k * (0.6 + 0.4 * l) * (1 + shieldHit * 0.08 * l) * (1 + 0.7 * ESC.g.userData.w)))));
  }
  ESC.cri.instanceMatrix.needsUpdate = true; ESC.cri.instanceColor.needsUpdate = true;
  if (SHV.rk !== R + k + ESC.g.userData.w) { SHV.rk = R + k + ESC.g.userData.w; for (let i = 0; i < ESC.n; i++) { const a = escAng(i); ESC.pil.setMatrixAt(i, _escM.compose(_escP.set(Math.sin(a) * R, 0, Math.cos(a) * R), _escQ.setFromEuler(_escE.set(-0.24 * ESC.g.userData.w, a, 0, 'YXZ')), _escS.setScalar(Math.max(0.001, k)))); } ESC.pil.instanceMatrix.needsUpdate = true; }
}

/* ---------- v259: o castelo. Muralha em volta da torre, com torres redondas, portão na frente (+z) e pátio de pedra ----------
   Peças do Blender (modelos/castelo.py). Tudo junto por material: 5 desenhos, mais o contorno. */
const CASTLE = { g: null, R: 0, torres: [] };
const WALL_T = 1.7, WALL_WH = 4.4, GATE_W = 7, MURO_L = 6.9; // espessura, altura da muralha, largura da abertura do portão e comprimento de um pedaço de muro
function castleMats() {
  if (CASTLE.m) return CASTLE.m;
  const m = { flag: std('#7fe3d4', { side: THREE.DoubleSide }), patio: std('#767c98', { map: _tex(cobbleCanvas(), PATIO_R / 1.3, PATIO_R / 1.3) }), curbF: std('#3e4360') };
  Object.values(m).forEach(x => { x.userData.keep = true; }); m.patio.map.userData.keep = true; layerFix(m.patio, 3);
  return CASTLE.m = m;
}
function buildCastle(R = WALL_R) {
  if (!THREEOK) return; if (CASTLE.g) { scene.remove(CASTLE.g); CASTLE.g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
  const M = castleMats(), g = new THREE.Group(), half = GATE_W / 2 / R, a0 = half, len = Math.PI * 2 - 2 * half, forma = [], rente = [], luz = [], jan = [], flags = new THREE.Group(); CASTLE.torres = [];
  const torre = (a, big) => { CASTLE.torres.push(a); // torres redondas: duas no portão (telhado rubro) e o resto espalhado pela volta
    const r = R - WALL_T / 2, k = big ? 1.17 : 1, x = Math.sin(a) * r, z = Math.cos(a) * r, m = lugar(a, x, 0, z, k, k);
    forma.push(['mur_torre', big ? TELHA_RUBRA : CASTELO_COR, m]); rente.push(['mur_torre_pedra', CASTELO_COR, m]); jan.push(['mur_torre_janela', COR_JANELA, m]);
    const fl = mesh(new THREE.PlaneGeometry(1.5, 0.85), M.flag, x + Math.cos(a) * 0.8, 13.45 * k, z - Math.sin(a) * 0.8); fl.rotation.y = a; flags.add(fl); // bandeirinha virada de lado
  };
  const NT = Math.max(4, Math.round(len * R / 34)); torre(half + 2.6 / R, true); torre(-half - 2.6 / R, true); for (let i = 1; i < NT; i++) torre(a0 + i / NT * len, false);
  // muro: entre uma torre e outra cabem pedaços inteiros, curvados até o raio; o pilar com cristal entra um sim, um não
  for (let i = 0; i < NT; i++) { const n = Math.max(1, Math.round(len / NT * R / MURO_L)), da = len / NT / n;
    for (let k = 0; k < n; k++) { const am = a0 + i / NT * len + (k + 0.5) * da, nome = k % 2 ? 'mur_pilar' : 'mur_liso';
      const curva = (p, nn) => { const a = am + p.x / MURO_L * da, s = Math.sin(a), c = Math.cos(a), r = R + p.z; p.set(s * r, p.y, c * r); nn.set(nn.x * c + nn.z * s, nn.y, nn.z * c - nn.x * s); };
      forma.push([nome, CASTELO_COR, curva]); rente.push([nome + '_pedra', CASTELO_COR, curva]); if (k % 2) luz.push(['mur_pilar_luz', COR_RUNA, curva]); } }
  const mp = lugar(0, 0, 0, R - WALL_T / 2); forma.push(['mur_portao', CASTELO_COR, mp]); rente.push(['mur_portao_pedra', CASTELO_COR, mp]); luz.push(['mur_portao_luz', COR_RUNA, mp]);
  g.add(outline(juntaPecas(forma, MAT.pedra)), juntaPecas(rente, MAT.pedra, true), outline(juntaPecas(luz, MAT.runa)), juntaPecas(jan, MAT.win, true), mergeByMat(flags, true));
  CASTLE.g = g; CASTLE.R = R; scene.add(g);
  if (!CASTLE.patio) { // pátio de pedra em volta da torre, com meio-fio (fica fixo; só a muralha se mexe)
    const patio = new THREE.Mesh(new THREE.RingGeometry(RT * 1.18 + 1.6, PATIO_R, 64, 1), M.patio); patio.rotation.x = -Math.PI / 2; patio.position.y = 0.1; scene.add(patio);
    const curb = new THREE.Mesh(new THREE.RingGeometry(PATIO_R - 0.05, PATIO_R + 0.45, 64, 1), M.curbF); curb.rotation.x = -Math.PI / 2; curb.position.y = 0.12; layerFix(M.curbF, 4); scene.add(curb); CASTLE.patio = patio; }
}
// a muralha segue o nível da Expansão do Castelo: quando muda (compra ou Despertar) ela desliza até o raio novo, com magia saindo do cajado
const _cv = THREEOK ? new THREE.Vector3() : null;
function updateCastle(dt, t) {
  if (!CASTLE.g) return; const want = CASTLE_LV[castleLv()].R;
  if (CASTLE.to !== want) { const from = CASTLE.cur || want; CASTLE.from = from; CASTLE.to = want; CASTLE.k = CASTLE.cur && booted ? 0 : 1; if (CASTLE.R !== want) buildCastle(want);
    if (CASTLE.k < 1) castleFx(from, want); }
  if (CASTLE.k < 1) { CASTLE.k = Math.min(1, CASTLE.k + dt / 2.6); const R = CASTLE.cur;
    if (Math.random() < dt * 30) { const a = Math.random() * 6.28; burst3(_cv.set(Math.sin(a) * R, WALL_WH + 0.6, Math.cos(a) * R), 4, ['#b59cff', '#7fe3d4', '#ffd36a'][Math.floor(Math.random() * 3)]); } }
  const k = CASTLE.k, e = k * k * (3 - 2 * k), R = CASTLE.from + (CASTLE.to - CASTLE.from) * e; CASTLE.cur = R;
  const sc = R / CASTLE.to; if (CASTLE.g.scale.x !== sc) CASTLE.g.scale.set(sc, 1, sc);
  SR = R + 6; if (CASTLE.gtr) CASTLE.gtr.value.set(gardenOpen() ? 1 : 0, wellOpen() ? 1 : 0, pondOpen() ? 1 : 0);
}
function castleFx(from, to) { // o mago gira o cajado; um anel de luz corre do muro velho até o novo
  if (mage && !MIDLE.kind) { MIDLE.kind = 'twirl'; MIDLE.k = 0; MIDLE.dur = 1.6; MIDLE.fired = false; }
  const c = new THREE.Vector3(0, 0.3, 0); ringFx(c, to, '#b59cff'); setTimeout(() => ringFx(c, to + 2, '#7fe3d4'), 350); setTimeout(() => ringFx(c, to + 4, '#ffd36a'), 700);
  if (mage) burst3(staffTip(new THREE.Vector3()), 30, '#b59cff');
}
