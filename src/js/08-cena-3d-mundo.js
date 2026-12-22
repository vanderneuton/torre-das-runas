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
function buildPond() {
  const sh = new THREE.Shape(), N = 28; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = POND.r * (1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5)); const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const geo = new THREE.ShapeGeometry(sh, 6); geo.rotateX(-Math.PI / 2);
  POND.mat = new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 }, n: { value: 0 }, R: { value: POND.r } }]),
    vertexShader: `varying vec2 vP; #include <fog_pars_vertex>
      void main(){ vP = position.xz; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; #include <fog_vertex> }`.replace(/#include <fog_pars_vertex>/, '\n#include <fog_pars_vertex>\n').replace(/#include <fog_vertex>/, '\n#include <fog_vertex>\n'),
    fragmentShader: `uniform float t; uniform float n; uniform float R; uniform float ic; varying vec2 vP;
      #include <fog_pars_fragment>
      void main(){
        float a = atan(vP.y, vP.x); float edge = R * (1.0 + 0.12 * sin(a * 3.0 + 1.0) + 0.07 * sin(a * 5.0)); float d = length(vP) / edge;
        vec3 deep = mix(vec3(0.16, 0.42, 0.62), vec3(0.05, 0.1, 0.22), n), shal = mix(vec3(0.32, 0.72, 0.82), vec3(0.12, 0.22, 0.38), n);
        vec3 c = mix(deep, shal, smoothstep(0.35, 0.95, d));
        float w = sin(vP.x * 1.3 + vP.y * 0.6 - t * 1.6) + sin(vP.y * 1.7 - vP.x * 0.4 + t * 1.1) * 0.7;
        c += step(1.25, w) * vec3(0.12, 0.16, 0.16) * (1.0 - n * 0.6);
        float sp = step(0.993, fract(sin(dot(floor(vP * 2.5), vec2(12.9898, 78.233))) * 43758.5453)) * step(0.3, sin(t * 3.0 + vP.x * 4.0 + vP.y * 2.0));
        c += sp * vec3(0.5, 0.55, 0.5) * (1.0 - n);
        if (ic > 0.001) { float cr = step(0.96, abs(sin(vP.x * 2.1 + sin(vP.y * 1.3) * 2.0))) + step(0.97, abs(sin(vP.y * 1.7 - vP.x * 0.6))); vec3 ice = mix(vec3(0.74, 0.88, 0.96), vec3(0.3, 0.42, 0.6), n) + 0.1 * smoothstep(0.5, 1.0, d) - cr * 0.18; c = mix(c, ice, ic * 0.92); }
        float foam = smoothstep(0.86, 0.93, d + 0.03 * sin(a * 9.0 + t * 2.0)); c = mix(c, vec3(0.88, 0.96, 0.98) * (1.0 - n * 0.5), foam);
        float rim = smoothstep(0.975, 1.0, d); c = mix(c, vec3(0.04, 0.035, 0.07), rim);
        gl_FragColor = vec4(c, 1.0);
        #include <fog_fragment>
      }` });
  layerFix(POND.mat, 3); const water = new THREE.Mesh(geo, POND.mat); water.position.set(POND.x, 0.22, POND.z); scene.add(water); POND.objs.push(water);
  // pedras da margem (uma InstancedMesh com contorno)
  const st = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), mossy(std('#6a7088')), 22), d = new THREE.Object3D(), cc = new THREE.Color();
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2 + Math.random() * 0.15, r = POND.r * (1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5)) + 0.15; d.position.set(POND.x + Math.cos(a) * r, 0.15, POND.z + Math.sin(a) * r); d.rotation.set(Math.random(), Math.random() * 6, 0); d.scale.set(0.7 + Math.random() * 0.8, 0.5 + Math.random() * 0.5, 0.7 + Math.random() * 0.8); d.updateMatrix(); st.setMatrixAt(i, d.matrix); st.setColorAt(i, cc.setScalar(0.85 + Math.random() * 0.3)); }
  st.instanceMatrix.needsUpdate = true; st.instanceColor.needsUpdate = true; outline(st); scene.add(st); POND.objs.push(st);
  // vitórias-régias (folha redonda com cortezinho) e flores
  const lg = new THREE.CylinderGeometry(0.65, 0.65, 0.06, 12, 1, false, 0.3, Math.PI * 2 - 0.3), pads = new THREE.InstancedMesh(lg, std('#4f9a4a'), 7), fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 0), std('#ff9ccf', { emissive: '#ff9ccf', emissiveIntensity: 0.2 }), 4);
  POND.pads = [];
  for (let i = 0; i < 7; i++) { const a = Math.random() * 6.28, r = Math.random() * POND.r * 0.7; POND.pads.push({ x: POND.x + Math.cos(a) * r, z: POND.z + Math.sin(a) * r, s: 0.6 + Math.random() * 0.6, ry: Math.random() * 6, ph: Math.random() * 6 }); }
  outline(pads); scene.add(pads, fl); POND.objs.push(pads, fl); POND.padM = pads; POND.flM = fl;
  // peixe: corpo laranja + cauda, pula num arco
  const fg = new THREE.Group(), fo = std('#ff8a3a'); POND.fishM = fo; { const b = mesh(new THREE.SphereGeometry(0.32, 10, 8), fo); b.scale.set(0.6, 0.7, 1.4); fg.add(b); } { const tl = mesh(new THREE.ConeGeometry(0.25, 0.4, 4), fo, 0, 0, -0.55); tl.rotation.x = -Math.PI / 2; tl.scale.set(1, 0.3, 1); fg.add(tl); }
  fg.add(mesh(new THREE.SphereGeometry(0.05, 6, 5), std('#05060c'), 0.15, 0.08, 0.3), mesh(new THREE.SphereGeometry(0.05, 6, 5), std('#05060c'), -0.15, 0.08, 0.3));
  POND.fish = outline(fg); POND.fish.visible = false; scene.add(POND.fish);
  POND.ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), new THREE.MeshBasicMaterial({ color: '#e8f6ff', transparent: true, opacity: 0, depthWrite: false })); POND.ring.rotation.x = -Math.PI / 2; POND.ring.visible = false; scene.add(POND.ring);
}
function updatePond(dt, t, n, war) {
  if (!POND.mat) return; { const on = pondOpen(); if (POND.on !== on) { POND.on = on; POND.objs.forEach(o => o.visible = on); } if (!on) { POND.fish.visible = POND.ring.visible = false; POND.jump = 0; return; } } // v259: o lago só existe com a Expansão 4
  POND.mat.uniforms.t.value = t; POND.mat.uniforms.n.value = n; POND.mat.uniforms.ic = SNOW.k;
  const d = _pd || new THREE.Object3D();
  POND.pads.forEach((p, i) => { d.position.set(p.x + Math.sin(t * 0.3 + p.ph) * 0.15, 0.38 + Math.sin(t * 1.1 + p.ph) * 0.02, p.z + Math.cos(t * 0.25 + p.ph) * 0.15); d.rotation.set(0, p.ry + Math.sin(t * 0.2 + p.ph) * 0.2, 0); d.scale.set(p.s, 1, p.s); d.updateMatrix(); POND.padM.setMatrixAt(i, d.matrix);
    if (i < 4) { d.position.y += 0.18; d.scale.setScalar(p.s); d.rotation.set(0, t * 0.2, 0); d.updateMatrix(); POND.flM.setMatrixAt(i, d.matrix); } });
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
function buildForest() {
  const trunkG = new THREE.CylinderGeometry(0.18, 0.26, 1.4, 6), coneG = new THREE.ConeGeometry(1.35, 3.4, 7);
  const pineT = _tex(pineCanvas(), 1, 1), barkT = _tex(barkCanvas(), 2, 1); pineT.wrapT = THREE.ClampToEdgeWrapping;
  const trunkM = std('#5a4234', { map: barkT }), leafA = treeSway(std('#2a6a50', { map: pineT })), leafB = treeSway(std('#33805a', { map: pineT })), leafC = treeSway(std('#215443', { map: pineT }));
  const pts = [];
  const step = 2.3; // grade com variação: anel totalmente fechado
  for (let x = -FOREST_OUT; x <= FOREST_OUT; x += step) for (let z = -FOREST_OUT; z <= FOREST_OUT; z += step) {
    const jx = x + (Math.random() - 0.5) * step * 0.8, jz = z + (Math.random() - 0.5) * step * 0.8; const r = Math.hypot(jx, jz);
    if (r < FOREST_R + Math.random() * 1.5 || r > FOREST_OUT - Math.random() * 4) continue; if (r > 88 && TSITES.some(s => Math.hypot(jx - s.x, jz - s.z) < s.rad * 0.8)) continue; if (r > 89 && Math.random() < 0.6) continue; /* mata funda mais rala (árvores maiores lá): menos triângulos */ pts.push([jx, jz]); // v231: mata mais funda (até 108), sem invadir vilarejos
  }
  const tcol = new THREE.Color();
  // desempenho (v70): a mata é dividida em 8 fatias (pedaços de pizza); a fatia que está fora da tela não é desenhada
  const SECT = 8, secOf = pts.map(([x, z]) => Math.min(SECT - 1, Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI * 2) * SECT))), slot = [], cnt = new Array(SECT).fill(0);
  pts.forEach((_, i) => { slot[i] = cnt[secOf[i]]++; });
  const cl = g => { const c = g.clone(); c.userData = {}; return c; }; // clone() do three divide o userData: cada fatia precisa do seu contorno
  const SEC = cnt.map(n => [new THREE.InstancedMesh(cl(trunkG), trunkM, n), new THREE.InstancedMesh(cl(coneG), leafA, n), new THREE.InstancedMesh(cl(coneG), leafB, n), new THREE.InstancedMesh(cl(coneG), leafC, n)]);
  const d = new THREE.Object3D();
  pts.forEach(([x, z], pi) => {
    const [trunks, c1, c2, c3] = SEC[secOf[pi]], i = slot[pi];
    const r = Math.hypot(x, z); const s = (0.85 + Math.random() * 0.7 + Math.min(0.6, (r - FOREST_R) / 60)) * (r > 89 ? 1.3 : 1);
    d.rotation.set(0, Math.random() * 6.28, 0);
    const b = r > 90 ? terrY(x, z) - 0.2 : 0; // no morro a árvore pisa no chão de verdade
    d.position.set(x, b + 0.7 * s, z); d.scale.setScalar(s); d.updateMatrix(); trunks.setMatrixAt(i, d.matrix);
    d.position.set(x, b + 2.8 * s, z); d.updateMatrix(); c1.setMatrixAt(i, d.matrix);
    d.position.set(x, b + 4.0 * s, z); d.scale.setScalar(s * 0.75); d.updateMatrix(); c2.setMatrixAt(i, d.matrix);
    d.position.set(x, b + 5.0 * s, z); d.scale.setScalar(s * 0.5); d.updateMatrix(); c3.setMatrixAt(i, d.matrix);
    const k = 0.84 + Math.random() * 0.3, t = (Math.random() - 0.5) * 0.24; tcol.setRGB(k * (1 + t), k, k * (1 - t)); // cada árvore com seu tom
    c1.setColorAt(i, tcol); c2.setColorAt(i, tcol); c3.setColorAt(i, tcol); tcol.multiplyScalar(0.95 + Math.random() * 0.1); trunks.setColorAt(i, tcol);
  });
  SEC.forEach((list, si) => {
    // esfera que envolve todas as árvores da fatia (com folga para a copa e o contorno)
    const c = new THREE.Vector3(); let n = 0; pts.forEach(([x, z], i) => { if (secOf[i] === si) { c.x += x; c.z += z; n++; } }); if (!n) return; c.divideScalar(n); c.y = 4;
    let R = 0; pts.forEach(([x, z], i) => { if (secOf[i] === si) R = Math.max(R, Math.hypot(x - c.x, z - c.z)); }); const sph = new THREE.Sphere(c, Math.hypot(R + 4, 8));
    for (const m of list) {
      m.instanceColor.needsUpdate = true; m.instanceMatrix.needsUpdate = true; m.geometry.boundingSphere = sph.clone(); outline(m);
      m.children.forEach(h => { FOREST_OUTL.push(h); h.frustumCulled = true; h.geometry.boundingSphere = sph.clone(); if (m.material !== trunkM) h.material = outlineTreeMat(); }); scene.add(m);
    }
  });
  // chão escuro sob a mata e clareira de terra até a muralha
  const under = new THREE.Mesh(new THREE.RingGeometry(FOREST_R - 1, 93, 64), grassMat('#18281f', 182)); under.rotation.x = -Math.PI / 2; under.position.y = 0.05; layerFix(under.material, 1); scene.add(under);
  const clear = new THREE.Mesh(new THREE.RingGeometry(SR + 0.3, FOREST_R - 1, 64), grassMat('#2b3a2c', (FOREST_R - 1) * 2)); clear.rotation.x = -Math.PI / 2; clear.position.y = 0.09; layerFix(clear.material, 2); clear.receiveShadow = true; scene.add(clear);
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
function buildKingdoms() {
  const solid = [], flat = []; const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  let K = { x: 0, z: 0, a: 0 }; // reino atual (posição e giro)
  const put = (list, geo, col, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0) => {
    const ca = Math.cos(K.a), sa = Math.sin(K.a);
    _p.set(K.x + x * ca + z * sa, y, K.z - x * sa + z * ca); _q.setFromEuler(_e.set(rx, ry + K.a, 0)); _s.set(sx, sy, sz);
    const y0 = y; _p.y += (K.y || 0) + terrY(_p.x, _p.z); const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(_m.compose(_p, _q, _s));
    if (list === flat) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, terrY(P.getX(i), P.getZ(i)) + y0 + 0.85); } // v231: estradas, campos e lago seguem o chão
    list.push([g, new THREE.Color(col)]);
  };
  const S_ = (...a) => put(solid, ...a), F_ = (...a) => put(flat, ...a);
  // v192: ponto de luz de janela (aceso à noite), puxado para o lado da torre para não ficar dentro da parede
  const wpt = (x, y, z) => { const ca = Math.cos(K.a), sa = Math.sin(K.a), wx = K.x + x * ca + z * sa, wz = K.z - x * sa + z * ca; return [wx, y + (K.y || 0) + terrY(wx, wz), wz]; }; // v201
  const lit = (x, y, z, off) => { const ca = Math.cos(K.a), sa = Math.sin(K.a); let wx = K.x + x * ca + z * sa, wz = K.z - x * sa + z * ca; const r = Math.hypot(wx, wz); wx -= wx / r * off; wz -= wz / r * off; WL.lit.push(wx, y + (K.y || 0) + terrY(wx, wz), wz); };
  const plat = new THREE.CylinderGeometry(1, 1.8, 1, 26), box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 10), cone = new THREE.ConeGeometry(1, 1, 10), cone4 = new THREE.ConeGeometry(1, 1, 4), ico = new THREE.IcosahedronGeometry(1, 1), plane = new THREE.PlaneGeometry(1, 1, 4, 24), disc = new THREE.CircleGeometry(1, 20), pine = new THREE.ConeGeometry(1, 1, 6);
  const tower = (x, z, r, h, wall, roof, flag) => { S_(cyl, wall, x, h / 2, z, 0, r, h, r); lit(x, h * 0.72, z, r * 1.08); if (h > 20) lit(x, h * 0.42, z, r * 1.08); S_(cyl, wall, x, h + 0.6, z, 0, r * 1.15, 1.2, r * 1.15); S_(cone, roof, x, h + 1.2 + r * 1.4, z, 0, r * 1.3, r * 2.8, r * 1.3); if (flag) { S_(box, '#3a2a22', x, h + r * 3 + 2.4, z, 0, 0.15, 3, 0.15); WL.flags.push([...wpt(x, h + r * 3 + 3.2, z), K.a, flag]); } };
  const wallRing = (w, h, stone, cren) => { for (const [x, z, sx, sz] of [[0, -w / 2, w, 1.6], [0, w / 2, w, 1.6], [-w / 2, 0, 1.6, w], [w / 2, 0, 1.6, w]]) { S_(box, stone, x, h / 2, z, 0, sx, h, sz); const n = Math.round(Math.max(sx, sz) / 2.2); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5; S_(box, cren, x + (sx > sz ? t * sx : 0), h + 0.5, z + (sz > sx ? t * sz : 0), 0, 1, 1, 1); } } };
  const village = (cx, cz, n, wall, roofs, fz) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random() * 0.5, r = 8 + Math.random() * 10, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, w = 2.4 + Math.random() * 1.6, h = 2 + Math.random() * 1.5, ry = Math.random() * 3; if (Math.hypot(x + 22, z + 6) < 8 || (fz != null && z > fz - 12 && Math.abs(x) < 16)) continue; S_(box, wall, x, h / 2 - 0.6, z, ry, w, h + 1.2, w * 0.8); if (i % 3 !== 2) lit(x, h * 0.5, z, w * 0.62); if (i % 2 === 0) WL.smk.push(wpt(x, h + 2.3, z)); S_(cone4, roofs[i % roofs.length], x, h + 1.1, z, ry + 0.785, w * 0.85, 2.2, w * 0.7); } };
  const field = (cx, cz, n, cols) => { for (let i = 0; i < n; i++) F_(plane, cols[i % cols.length], cx + (i - n / 2) * 6.2, 0.18, cz, 0, 6, 18, 1, -Math.PI / 2); };
  // 1) Reino Rubro: castelo de pedra com telhados vermelhos
  K = { x: Math.sin(0.7) * 165, z: Math.cos(0.7) * 165, a: 0.7 };
  wallRing(34, 8, '#8d93a8', '#a3a9be'); for (const [x, z] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) tower(x, z, 3.2, 14, '#9aa0b5', '#c4384a', '#e8453c');
  S_(box, '#7d8399', 0, 9, 0, 0, 14, 18, 12); tower(0, 0, 4, 30, '#a3a9be', '#c4384a', '#ffd34a'); S_(box, '#2a1f3a', 0, 3, -17.9, 0, 5, 6, 0.6);
  K = { x: Math.sin(0.7) * 165, z: Math.cos(0.7) * 165, a: 0.7 }; village(-34, -30, 9, '#efe2c4', ['#c4384a', '#a8592f']); field(-22, -58, 6, ['#d8c25a', '#9cc05a']);
  // 2) Reino Azul: castelo grande em cima de um morro
  K = { x: Math.sin(2.55) * 190, z: Math.cos(2.55) * 190, a: 2.55 };
  S_(plat, '#3f6a3e', 0, -1.2, 0, 0, 31, 22, 31); // v231: morro em forma de platô (topo plano a 9,8) com encosta larga que entra no chão
  K.y = 9.8; wallRing(40, 9, '#b8bccb', '#cfd2de'); S_(box, '#b0b5c6', 0, 11, 0, 0, 14, 22, 14);
  for (const [x, z] of [[-20, -20], [20, -20], [-20, 20], [20, 20], [0, -20]]) tower(x, z, 3.4, 16, '#c3c7d6', '#3a6fd1', '#4a90ff'); tower(-5, 4, 4.5, 34, '#cfd2de', '#3a6fd1', '#f2f2f2'); tower(6, -3, 3.2, 26, '#cfd2de', '#2d58ad');
  K.y = 0;
  village(36, 26, 10, '#f3ead3', ['#3a6fd1', '#6a7da8']); field(30, 60, 7, ['#9cc05a', '#d8c25a', '#7fae4a']);
  // 3) Cidade Élfica: torres finas e brancas com cúpulas douradas
  K = { x: Math.sin(4.15) * 178, z: Math.cos(4.15) * 178, a: 4.15 };
  for (const [x, z, h, r] of [[0, 0, 44, 2.6], [-10, 6, 30, 2], [9, 8, 34, 2.1], [-6, -10, 26, 1.8], [12, -8, 24, 1.8], [2, 16, 20, 1.6]]) { S_(cyl, '#eef0f6', x, h / 2, z, 0, r, h, r); lit(x, h * 0.66, z, r * 1.1); S_(ico, '#f2c45a', x, h + r * 0.6, z, 0, r * 1.5, r * 1.8, r * 1.5); S_(cone, '#f2c45a', x, h + r * 2.6, z, 0, 0.4, 3, 0.4); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26; S_(box, '#dfe3ee', Math.cos(a) * 11, 6, Math.sin(a) * 11, -a, 12, 1.4, 1.6); } // pontes entre as torres
  for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = 20 + Math.random() * 14, s = 2.4 + Math.random() * 2; S_(cyl, '#5a3f2e', Math.cos(a) * r, s, Math.sin(a) * r, 0, 0.5, s * 2, 0.5); S_(ico, i % 2 ? '#e3a6d8' : '#8fd07a', Math.cos(a) * r, s * 2.4, Math.sin(a) * r, 0, s * 1.4, s * 1.2, s * 1.4); } // árvores floridas
  // 4) Fortaleza Sombria: de onde vem a névoa (torres pontudas e roxas)
  K = { x: Math.sin(5.45) * 200, z: Math.cos(5.45) * 200, a: 5.45 };
  S_(plat, '#3a3446', 0, -1.2, 0, 0, 22, 22, 22); // v231: morro de pedra com topo plano sob as torres
  K.y = 9.8;
  for (const [x, z, h, r] of [[0, 0, 40, 4], [-12, 6, 28, 3], [11, 7, 30, 3], [-8, -11, 22, 2.6], [10, -10, 25, 2.8]]) { S_(cyl, '#2e2838', x, h / 2, z, 0, r, h, r * 0.9); S_(cone, '#5b2f7a', x, h + r * 2.2, z, 0, r * 1.2, r * 4.4, r * 1.2); S_(box, '#c98aff', x, h * 0.8, z + r * 0.95, 0, r * 0.5, r * 0.8, 0.3); }
  K.y = 0;
  for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, r = 22 + Math.random() * 10; S_(cone, '#2a2432', Math.cos(a) * r, 4, Math.sin(a) * r, 0, 2, 9 + Math.random() * 6, 2, (Math.random() - 0.5) * 0.4); } // espinhos de pedra
  // 5) morros, vilarejos soltos, lago, estradas e bosques espalhados
  K = { x: 0, z: 0, a: 0 };
  const occupied = [[0.7, 165], [2.55, 190], [4.15, 178], [5.45, 200], [3.2, 174], ...VILLAGE_A.map(a => [a, 128]), [LAKE.a, LAKE.r]].map(([a, r]) => [Math.sin(a) * r, Math.cos(a) * r]); // v197: [3.2, 174] = cachoeira e rio (sem morros por cima)
  const free = (x, z, d) => occupied.every(([ox, oz]) => Math.hypot(x - ox, z - oz) > d);
  for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = 110 + Math.random() * 135, x = Math.sin(a) * r, z = Math.cos(a) * r; if (!free(x, z, 45)) continue; const s = 14 + Math.random() * 18; if (i >= 0) continue; /* v231: morros soltos tirados (viravam manchas cortadas no chão novo, que já tem relevo) */ S_(ico, ['#3f6a3e', '#4b7a44', '#36603a'][i % 3], x, -s * 0.35, z, Math.random() * 3, s, s * (0.45 + Math.random() * 0.3), s * 0.9); }
  for (const a of VILLAGE_A) { const r = 128, x = Math.sin(a) * r, z = Math.cos(a) * r; K = { x, z, a }; village(0, 0, 7, '#efe2c4', ['#a8592f', '#7a5a8a', '#c4384a'], 14); field(0, 14, 4, ['#d8c25a', '#9cc05a']); K = { x: 0, z: 0, a: 0 }; }
  { const lx = Math.sin(LAKE.a) * LAKE.r, lz = Math.cos(LAKE.a) * LAKE.r; F_(disc, '#4a8fc4', lx, 0.3, lz, LAKE.a, 17, 15, 1, -Math.PI / 2); F_(disc, '#7fb8e0', lx, 0.4, lz, LAKE.a, 11, 9.5, 1, -Math.PI / 2); } // v231: lago no fim do rio, em chão plano
  for (const [a, r] of [[0.7, 165], [2.55, 190], [4.15, 178], [5.45, 200]]) { const L = r - 90; K = { x: Math.sin(a) * (90 + L / 2), z: Math.cos(a) * (90 + L / 2), a }; F_(plane, '#8a7456', 0, 0.16, 0, 0, 3.2, L, 1, -Math.PI / 2); }
  K = { x: 0, z: 0, a: 0 };
  for (let i = 0; i < 520; i++) { // bosques: pinheiros em grupos
    const g = Math.floor(i / 20), ga = g * 2.4 + 0.3, gr = 100 + (g * 37) % 140, cx = Math.sin(ga) * gr, cz = Math.cos(ga) * gr;
    const x = cx + (Math.random() - 0.5) * 30, z = cz + (Math.random() - 0.5) * 30; if (Math.hypot(x, z) < 92 || Math.hypot(x, z) > 250 || !free(x, z, 30)) continue;
    const s = 2.2 + Math.random() * 1.6; S_(pine, ['#1d4636', '#245a40', '#2a5e3a'][i % 3], x, s * 1.6, z, 0, s, s * 3.6, s);
  }
  const mergeCol = (list) => {
    const n = list.reduce((t, [g]) => t + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), Cc = new Float32Array(n * 3); let o = 0;
    for (const [g, c] of list) { const k = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); for (let i = 0; i < k; i++) { Cc[(o + i) * 3] = c.r; Cc[(o + i) * 3 + 1] = c.g; Cc[(o + i) * 3 + 2] = c.b; } o += k; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); return geo;
  };
  { // encosta do vale: anel que sobe da borda da floresta até a barreira de nuvens
    const GC2 = new THREE.Color(), rg = new THREE.RingGeometry(86, WORLD_R, 200, 48); /* v268: 200×48 (era 300×72, 43 mil triângulos, o objeto mais pesado do mundo) */ rg.rotateX(-Math.PI / 2); const P = rg.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), r2 = 86 + (WORLD_R - 86) * Math.pow(Math.max(0, r - 86) / (WORLD_R - 86), 1.6); P.setX(i, x * r2 / r); P.setZ(i, z * r2 / r); } /* malha mais fina perto dos reinos, para o chão bater com estradas e campos */
    const Cc = new Float32Array(P.count * 3), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), w = Math.sin(x * 0.05) * Math.cos(z * 0.045); P.setY(i, terrY(x, z) - 0.05); if (r < FOREST_OUT + 3) c.set('#1d3024'); else { c.set('#376239'); c.lerp(GC2.set(w > 0 ? '#3f6e40' : '#2f5636'), Math.min(1, Math.abs(w) * 1.6)); } /* chão escuro sob a mata funda */ Cc[i * 3] = c.r; Cc[i * 3 + 1] = c.g; Cc[i * 3 + 2] = c.b; }
    rg.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); rg.computeVertexNormals(); { const Nn = rg.attributes.normal; for (let i = 0; i < Nn.count; i++) { const nx = Nn.getX(i) * 0.3, ny = Nn.getY(i) * 0.3 + 1, nz = Nn.getZ(i) * 0.3, l = Math.hypot(nx, ny, nz); Nn.setXYZ(i, nx / l, ny / l, nz / l); } } /* luz suave no chão: sem faixas escuras recortadas do desenho animado */
    const sm = toonMat({ color: '#ffffff', vertexColors: true }); scene.add(new THREE.Mesh(rg, sm));
  }
  const km = toonMat({ color: '#ffffff', vertexColors: true }); km.userData.keep = true;
  const solidM = new THREE.Mesh(mergeCol(solid), km); outline(solidM); scene.add(solidM);
  const fm = toonMat({ color: '#ffffff', vertexColors: true }); layerFix(fm, 2); const flatM = new THREE.Mesh(mergeCol(flat), fm); scene.add(flatM);
  [plat, box, cyl, cone, cone4, ico, plane, disc, pine].forEach(g => g.dispose());
  // barreira de nuvens: um anel de bolas fofas (uma InstancedMesh só) que esconde o fim do mapa
  const NB = 150, bar = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std('#ffffff', { emissive: '#8890b0', emissiveIntensity: 0.35 }), NB), d = new THREE.Object3D(), bc = new THREE.Color();
  for (let i = 0; i < NB; i++) {
    const layer = i % 3, a = i / NB * Math.PI * 2 + Math.random() * 0.05, r = BARRIER_R + layer * 12 + Math.random() * 8, s = 16 + Math.random() * 12 + layer * 6;
    d.position.set(Math.sin(a) * r, landH(r) + layer * 14 + Math.random() * 6 - 4, Math.cos(a) * r); d.scale.set(s * 1.4, s * (0.8 + layer * 0.15), s); d.rotation.set(0, Math.random() * 6, 0); d.updateMatrix(); bar.setMatrixAt(i, d.matrix);
    const k = 0.9 + Math.random() * 0.1; bar.setColorAt(i, bc.setRGB(k, k, k * 1.03));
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
  { // moinhos nos 3 vilarejos soltos (corpo juntado + pás em InstancedMesh)
    const body = new THREE.Group(), wall = std('#efe2c4'), roof = std('#a8592f');
    const bladeG = new THREE.Group(), bw = std('#e9e2cf');
    for (let k = 0; k < 4; k++) { const piv = new THREE.Group(); piv.rotation.z = k * Math.PI / 2; const arm = mesh(new THREE.BoxGeometry(0.22, 4.6, 0.16), bw, 0, 2.3, 0); const sail = mesh(new THREE.BoxGeometry(1.1, 3.2, 0.08), bw, 0.62, 2.8, 0); piv.add(arm, sail); bladeG.add(piv); }
    bladeG.add(mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.5, 8).rotateX(Math.PI / 2), bw, 0, 0, 0));
    bladeG.updateMatrixWorld(true);
    const bl = []; bladeG.traverse(m => { if (m.isMesh) bl.push(m); });
    const n = bl.reduce((t, m) => t + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count), 0), Pp = new Float32Array(n * 3), Nn = new Float32Array(n * 3); let o = 0;
    for (const m of bl) { const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); q.applyMatrix4(m.matrixWorld); Pp.set(q.attributes.position.array, o * 3); Nn.set(q.attributes.normal.array, o * 3); o += q.attributes.position.count; q.dispose(); m.geometry.dispose(); }
    const bgeo = new THREE.BufferGeometry(); bgeo.setAttribute('position', new THREE.BufferAttribute(Pp, 3)); bgeo.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
    const blades = new THREE.InstancedMesh(bgeo, bw, 3);
    VILLAGE_A.forEach((a, i) => {
      const lx = -22, lz = -6, ca = Math.cos(a), sa = Math.sin(a), cx = Math.sin(a) * 128, cz = Math.cos(a) * 128, x = cx + lx * ca + lz * sa, z = cz - lx * sa + lz * ca, y = terrY(x, z);
      const face = Math.atan2(-x, -z); // pás viradas para a torre
      body.add(mesh(new THREE.CylinderGeometry(1.5, 2.3, 7, 8), wall, x, y + 3.5, z)); const rf = mesh(new THREE.ConeGeometry(2, 2.6, 8), roof, x, y + 8.3, z); body.add(rf);
      const door = mesh(new THREE.BoxGeometry(1, 1.6, 0.3), roof, x + Math.sin(face) * 2.05, y + 0.8, z + Math.cos(face) * 2.05); door.rotation.y = face; body.add(door);
      WL.mills.push({ x: x + Math.sin(face) * 2.1, y: y + 7.2, z: z + Math.cos(face) * 2.1, face, sp: 0.7 + i * 0.15, ph: i });
    });
    const bm = mergeByMat(body); bm.traverse(m => { if (m.material) m.material.userData.keep = true; }); scene.add(bm); WL.millBody = bm;
    bw.userData.keep = true; blades.frustumCulled = false; outline(blades); scene.add(blades); WL.blades = blades;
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
  WL.env.visible = WL.bas.visible = WL.blades.visible = WL.dr.g.visible = vis; if (WL.flagM) WL.flagM.visible = vis; if (WL.smoke) { WL.smoke.visible = vis; WL.smU.t.value = t; WL.smU.n.value = n; } if (WL.millBody) WL.millBody.visible = vis;
  WL.lights.visible = vis && n > 0.05; WL.lights.material.opacity = Math.min(1, n * 2.2) * (0.85 + Math.sin(t * 3) * 0.08);
  if (!vis) return;
  if (!WL.m) WL.m = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3()]; const [m, q, e, p, s] = WL.m;
  WL.bl.forEach((b, i) => { b.a += b.sp * dt; const y = b.h + Math.sin(t * 0.35 + b.ph) * 2.5 + landH(b.r);
    p.set(Math.sin(b.a) * b.r, y, Math.cos(b.a) * b.r); q.setFromEuler(e.set(Math.sin(t * 0.5 + b.ph) * 0.04, t * 0.05 + b.ph, Math.cos(t * 0.4 + b.ph) * 0.04)); s.setScalar(b.s);
    m.compose(p, q, s); WL.env.setMatrixAt(i, m); WL.bas.setMatrixAt(i, m); });
  WL.env.instanceMatrix.needsUpdate = WL.bas.instanceMatrix.needsUpdate = true;
  const gust = 1 + (SWAY.g.value || 0) * 1.5;
  WL.mills.forEach((w, i) => { w.ph += dt * w.sp * gust; p.set(w.x, w.y, w.z); q.setFromEuler(e.set(0, w.face, w.ph, 'YXZ')); s.setScalar(1); m.compose(p, q, s); WL.blades.setMatrixAt(i, m); });
  WL.blades.instanceMatrix.needsUpdate = true;
  const D = WL.dr; D.a += dt * 0.12; const R = 38; const x = D.cx + Math.cos(D.a) * R, z = D.cz + Math.sin(D.a) * R, y = D.y + Math.sin(t * 0.6) * 4;
  D.g.position.set(x, y, z); D.g.rotation.set(Math.sin(t * 0.6 + 1) * 0.12, Math.atan2(-Math.sin(D.a), Math.cos(D.a)), -0.35);
  const f = Math.sin(t * 3.2); D.wings[0].rotation.z = -f * 0.7; D.wings[1].rotation.z = f * 0.7;
}
function mountainGeo(w, h, seed, far) {
  // ruído pela posição: vértices repetidos (costuras) se movem juntos, sem rachaduras
  const nz = (x, y, z) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed * 4.13) * 43758.5453; return v - Math.floor(v); };
  const base = new THREE.ConeGeometry(w, h, 11, 7, true).translate(0, h / 2, 0);
  const pos = base.attributes.position;
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k); if (y > h - 0.01) continue;
    const kx = Math.round(x * 10) / 10, ky = Math.round(y * 10) / 10, kz = Math.round(z * 10) / 10;
    const f = 0.8 + nz(kx, ky, kz) * 0.42, t = y / h;
    pos.setXYZ(k, x * f, y + (nz(kz, kx, ky) - 0.5) * h * 0.07 * (1 - t) * (t > 0.02 ? 1 : 0), z * f);
  }
  const g = base.toNonIndexed(); base.dispose(); g.computeVertexNormals();
  const P = g.attributes.position, col = new Float32Array(P.count * 3);
  const rockA = C(far ? '#3d4357' : '#454b63'), rockB = C(far ? '#343a4d' : '#3b4156'), snow = C('#eef2fa'), tc = new THREE.Color();
  for (let f = 0; f < P.count; f += 3) {
    const cy = (P.getY(f) + P.getY(f + 1) + P.getY(f + 2)) / 3 / h;
    const cx = (P.getX(f) + P.getX(f + 1) + P.getX(f + 2)) / 3, cz = (P.getZ(f) + P.getZ(f + 1) + P.getZ(f + 2)) / 3;
    const line = 0.66 + (nz(Math.round(cx), 0, Math.round(cz)) - 0.5) * 0.22;
    if (cy > line) tc.copy(snow); else tc.copy(nz(cx, cy, cz) > 0.5 ? rockA : rockB);
    for (let v = 0; v < 3; v++) { col[(f + v) * 3] = tc.r; col[(f + v) * 3 + 1] = tc.g; col[(f + v) * 3 + 2] = tc.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
function layerFix(m, k) { m.polygonOffset = true; m.polygonOffsetFactor = -k; m.polygonOffsetUnits = -k * 4; }
function buildShield() {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uHit: { value: 0 }, uStr: { value: 0.35 }, uColor: { value: C('#7fe3d4') } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; uniform float uHit; uniform float uStr; uniform vec3 uColor; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
        float a = atan(vP.z, vP.x);
        float hex = abs(sin(a * 60.0)) * abs(sin(vP.y * 9.0 - uTime * 0.8));
        float lines = smoothstep(0.93, 1.0, hex);
        float wave = smoothstep(0.9, 1.0, sin(vP.y * 5.0 - uTime * 2.0));
        float fade = 1.0 - smoothstep(0.55, 1.0, vP.y);
        float rim = smoothstep(0.9, 1.0, vP.y) * 0.0 + smoothstep(0.08, 0.0, vP.y) * 0.6;
        float alpha = ((f * 0.6 + 0.25 + lines * 0.45 + wave * 0.3) * fade + rim) * uStr + uHit * (0.35 + f * 0.4) * fade;
        gl_FragColor = vec4(uColor * (1.0 + uHit * 1.5), alpha);
      }`,
  });
  shieldMesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, 0.5, 0), mat);
  shieldMesh.scale.set(SR, WALL_H, SR); shieldMesh.renderOrder = 5; scene.add(shieldMesh);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08 / 46, 6, 96), glow('#7fe3d4', 1.5)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; scene.add(ring); shieldMesh.userData.ring = ring;
}
const SHV = { k: -1, toast: false };
function updateShield(dt, t, n) {
  if (!shieldMesh) return;
  { const want = hordesOpen() && !INTRO.on ? 1 : 0; if (SHV.k < 0) SHV.k = want; // ao abrir a batalha o escudo nasce do chão e sobe
    if (want && SHV.k < 1 && !SHV.toast && booted) { SHV.toast = true; toast('O escudo da torre despertou! As hordas da névoa vão chegar à noite.', 5000, ['shield', '#7fe3d4']); ringFx(new THREE.Vector3(0, 0.3, 0), SR, '#7fe3d4'); }
    if (!want) SHV.toast = false; SHV.k += ((want) - SHV.k) * Math.min(1, dt * 1.4); if (Math.abs(SHV.k - want) < 0.002) SHV.k = want;
    const k = SHV.k, vis = k > 0.01; shieldMesh.visible = shieldMesh.userData.ring.visible = vis; if (!vis) return;
    shieldMesh.scale.set(SR * (0.6 + 0.4 * k), WALL_H * k, SR * (0.6 + 0.4 * k)); shieldMesh.userData.ring.scale.set(SR * (0.6 + 0.4 * k), SR * (0.6 + 0.4 * k), 1); }
  shieldHit = Math.max(0, shieldHit - dt * 3);
  const u = shieldMesh.material.uniforms; u.uTime.value = t; u.uHit.value = shieldHit;
  const target = H_.active ? 1.0 : 0.35 + n * 0.25;
  u.uStr.value += (target - u.uStr.value) * Math.min(1, dt * 2);
  const low = H_.active ? Math.max(0, wall) / wallMax() : 1; // fica vermelho quando está fraco
  u.uColor.value.set('#7fe3d4').lerp(C('#ff6b8a'), 1 - low);
  shieldMesh.userData.ring.material.emissive.copy(u.uColor.value);
}

/* ---------- v259: o castelo. Muralha de pedra em volta da torre, com ameias, torres redondas, portão na frente (+z) e pátio de pedra ----------
   Tudo junto por material (poucos desenhos): muralha + torres + portão ~8 desenhos com contorno, ameias numa InstancedMesh só. */
const CASTLE = { g: null, R: 0 };
const WALL_T = 1.7, WALL_WH = 4.4, GATE_W = 7; // espessura, altura da muralha e largura da abertura do portão
function castleMats() {
  if (CASTLE.m) return CASTLE.m;
  const st = MAT.stone.map.clone(); st.needsUpdate = true; st.repeat.set(1, 1); st.userData.keep = true;
  const m = { wall: std('#ffffff', { map: st }), top: std('#7d84a3'), cren: std('#8d94b4'), roof: MAT.roof, trim: MAT.trimPlain, wood: std('#6b4a32'), iron: std('#2a2838'), win: MAT.win, flag: std('#7fe3d4', { side: THREE.DoubleSide }), patio: std('#767c98', { map: _tex(cobbleCanvas(), PATIO_R / 1.3, PATIO_R / 1.3) }), curb: std('#5d6482'), curbF: std('#3e4360') };
  m.col = toonMat({ color: '#ffffff', vertexColors: true }); ['top', 'cren', 'roof', 'trim', 'wood', 'iron', 'curb'].forEach(k => { m[k] = std(m[k].color.getStyle()); m[k].userData.flat = true; }); // só servem de cor: viram m.col
  Object.values(m).forEach(x => { x.userData.keep = true; }); m.patio.map.userData.keep = true; layerFix(m.patio, 3);
  return CASTLE.m = m;
}
function buildCastle(R = WALL_R) {
  if (!THREEOK) return; if (CASTLE.g) { scene.remove(CASTLE.g); CASTLE.g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
  const M = castleMats(), g = new THREE.Group(), half = GATE_W / 2 / R, a0 = half, len = Math.PI * 2 - 2 * half;
  // muralha: face de fora (um pouco inclinada), face de dentro (virada para dentro) e o caminho de ronda em cima
  const reps = Math.round(Math.PI * 2 * R / 10);
  const outer = new THREE.CylinderGeometry(R, R + 0.35, WALL_WH, 160, 1, true, a0, len); outer.translate(0, WALL_WH / 2, 0);
  { const uv = outer.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * reps); }
  const inner = new THREE.CylinderGeometry(R - WALL_T, R - WALL_T, WALL_WH, 160, 1, true, a0, len); inner.translate(0, WALL_WH / 2, 0); inner.scale(-1, 1, 1); // espelhar: as faces passam a olhar para dentro
  { const nn = inner.attributes.normal, uv = inner.attributes.uv; for (let i = 0; i < nn.count; i++) { nn.setXYZ(i, -nn.getX(i), 0, -nn.getZ(i)); uv.setX(i, uv.getX(i) * reps); } }
  const top = new THREE.RingGeometry(R - WALL_T, R, 160, 1, a0 - Math.PI / 2, len); top.rotateX(-Math.PI / 2); top.translate(0, WALL_WH, 0);
  // ameias na beira de fora (uma InstancedMesh só, com contorno)
  const step = 2.3, n = Math.floor(len * R / step), crenG = new THREE.BoxGeometry(1.15, 0.95, 0.55);
  const parts = new THREE.Group(); parts.add(mesh(outer, M.wall), mesh(inner, M.wall), mesh(top, M.top));
  for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) / n * len, r = R - 0.3, c = mesh(crenG, M.cren, Math.sin(a) * r, WALL_WH + 0.47, Math.cos(a) * r); c.rotation.y = a; parts.add(c); }
  // torres redondas: duas no portão e o resto espalhado pela volta
  const tcyl = new THREE.CylinderGeometry(1, 1.08, 1, 18), tcone = new THREE.ConeGeometry(1, 1, 18), tbox = new THREE.BoxGeometry(1, 1, 1), win = new THREE.BoxGeometry(0.5, 1.1, 0.3);
  const tower = (a, big) => {
    const r = R - WALL_T / 2, x = Math.sin(a) * r, z = Math.cos(a) * r, tr = big ? 2.7 : 2.3, th = big ? 8.2 : 7;
    const body = mesh(tcyl, M.wall, x, th / 2, z); body.scale.set(tr, th, tr); parts.add(body);
    const crown = mesh(tcyl, M.top, x, th + 0.35, z); crown.scale.set(tr * 1.16, 0.7, tr * 1.16); parts.add(crown);
    for (let k = 0; k < 8; k++) { const b = (k + 0.5) / 8 * Math.PI * 2, c = mesh(tbox, M.cren, x + Math.sin(b) * tr * 1.05, th + 1.05, z + Math.cos(b) * tr * 1.05); c.scale.set(0.75, 0.75, 0.45); c.rotation.y = b; parts.add(c); }
    const roof = mesh(tcone, M.roof, x, th + 0.7 + tr * 1.1, z); roof.scale.set(tr * 1.22, tr * 2.2, tr * 1.22); parts.add(roof);
    const pole = mesh(tbox, M.iron, x, th + 0.7 + tr * 2.2 + 0.7, z); pole.scale.set(0.12, 1.6, 0.12); parts.add(pole);
    const fl = mesh(new THREE.PlaneGeometry(1.3, 0.75), M.flag, x + Math.cos(a) * 0.68, th + 0.7 + tr * 2.2 + 1.1, z - Math.sin(a) * 0.68); fl.rotation.y = a + Math.PI / 2; parts.add(fl); // bandeirinha virada de lado
    // janelinhas acesas (magia lá dentro), viradas para dentro e para fora
    for (const s of [1, -1]) { const w = mesh(win, M.win, x + Math.sin(a) * tr * s * 0.98, th * 0.62, z + Math.cos(a) * tr * s * 0.98); w.rotation.y = a; parts.add(w); }
  };
  tower(half + 2.6 / R, true); tower(-half - 2.6 / R, true);
  const NT = Math.max(4, Math.round(len * R / 34)); for (let i = 1; i < NT; i++) tower(a0 + i / NT * len, false);
  // portão: arco de pedra sobre a abertura, portas de madeira abertas e uma faixa de runas acesas
  { const z = R - WALL_T / 2, gw = GATE_W + 0.2, gh = WALL_WH + 2.2;
    const fr = archShape(gw + 1.6, gh); fr.holes.push(archShape(gw - 1.2, gh - 1.4));
    const arch = mesh(new THREE.ExtrudeGeometry(fr, { depth: WALL_T + 0.4, bevelEnabled: false, curveSegments: 12 }), M.trim, 0, 0, z - WALL_T / 2 - 0.2); parts.add(arch);
    const lw = (gw - 1.2) / 2;
    for (const s of [-1, 1]) { const leaf = mesh(tbox, M.wood, s * (lw + 0.15), (gh - 1.6) / 2 - 0.3, z - WALL_T / 2 - 0.9 - lw / 2 * 0); leaf.scale.set(0.25, gh - 2.6, lw); leaf.position.set(s * (lw - 0.1), (gh - 2.6) / 2, z - WALL_T / 2 - lw / 2 - 0.2); parts.add(leaf);
      for (const yy of [0.25, 0.7]) { const band = mesh(tbox, M.iron, s * (lw - 0.1), (gh - 2.6) * yy, z - WALL_T / 2 - lw / 2 - 0.2); band.scale.set(0.3, 0.22, lw * 0.96); parts.add(band); } }
    const rune = mesh(tbox, M.win, 0, gh - 0.55, z + WALL_T / 2 + 0.25); rune.scale.set(gw * 0.55, 0.35, 0.12); parts.add(rune);
    const rune2 = rune.clone(); rune2.position.z = z - WALL_T / 2 - 0.25; parts.add(rune2);
  }
  // as peças de cor lisa viram uma malha só com cor por vértice (1 desenho + contorno em vez de 1 por cor)
  parts.updateMatrixWorld(true);
  parts.children.forEach(m => { const mt = m.material; if (!mt.userData.flat) return; let q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); const k = q.attributes.position.count, A = new Float32Array(k * 3);
    for (let i = 0; i < k; i++) { A[i * 3] = mt.color.r; A[i * 3 + 1] = mt.color.g; A[i * 3 + 2] = mt.color.b; } q.setAttribute('color', new THREE.BufferAttribute(A, 3)); m.geometry = q; m.material = M.col; });
  g.add(mergeByMat(parts)); [tcyl, tcone, tbox, win, crenG].forEach(x => x.dispose());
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
