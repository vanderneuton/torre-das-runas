/* ================= VIDA NO DESENHO (pedido do Vander, 2026-12-29: "dá pra aplicar todos?") =================
   Sombra suave desenhada no chão (não é sombra em tempo real), esticar e amassar nos movimentos, inimigo que pisca branco ao levar golpe,
   clarão rápido na tela nos golpes fortes e poeira de magia subindo em volta da torre. Roda depois das animações de sempre e só mexe na escala e na cor. */
const VIDA = { som: null, n: 0, clT: 0, tremT: 0, motes: null, pe: new WeakMap() };
const _vdM = THREEOK ? new THREE.Matrix4() : null, _vdB = THREEOK ? new THREE.Box3() : null, _vdV = THREEOK ? new THREE.Vector3() : null;
/* ---------- sombra: um disco de borda macia embaixo de cada personagem, todos num desenho só ---------- */
function vidaSombras() {
  const g = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2); g.userData.keep = true;
  const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8,
    vertexShader: 'varying float r; void main(){ r = length(position.xz); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float r; void main(){ gl_FragColor = vec4(.03, .02, .12, .66 * (1. - smoothstep(.5, 1., r))); }' }); mt.userData.keep = true;
  const m = new THREE.InstancedMesh(g, mt, 96); m.frustumCulled = false; m.renderOrder = 1; m.count = 0; m.raycast = () => {}; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return VIDA.som = m;
}
function sombraEm(x, y, z, r) { if (VIDA.n < 96 && r > 0.05) VIDA.som.setMatrixAt(VIDA.n++, _vdM.makeScale(r, 1, r).setPosition(x, y, z)); }
function vidaRaio(m) { // largura do personagem, medida uma vez só
  const u = m.userData; if (u.larg) return u.larg; const e = m.scale.clone(), r = m.rotation.clone(); m.scale.setScalar(1); m.rotation.set(0, 0, 0); m.updateMatrixWorld(true); // no tamanho e na posição normais (pode estar nascendo)
  _vdB.makeEmpty(); m.traverse(n => { if (n.isMesh && !n.isInstancedMesh && !n.userData.isHull && !(n.material && n.material.transparent)) _vdB.expandByObject(n); }); m.scale.copy(e); m.rotation.copy(r);
  if (_vdB.isEmpty()) return 0; _vdB.getSize(_vdV); return u.larg = Math.min(0.62 * Math.sqrt(_vdV.x * _vdV.z), 0.7 * Math.min(_vdV.x, _vdV.z));
}
/* ---------- esticar e amassar: uma mola por personagem; o volume se mantém (o que estica no alto afina dos lados) ---------- */
const vidaPe = m => { let s = VIDA.pe.get(m); if (!s) VIDA.pe.set(m, s = { q: 0, v: 0, y: m.position.y, vy: 0, fl: 0 }); return s; };
function mola(s, dt) { for (let i = 0; i < 2; i++) { const h = dt / 2; s.v += (-230 * s.q - 13 * s.v) * h; s.q += s.v * h; } s.q = Math.max(-0.3, Math.min(0.32, s.q)); }
function amassa(m, k) { k = Math.max(-0.34, Math.min(0.36, k)); m.scale.y *= 1 + k; const l = 1 / Math.sqrt(1 + k); m.scale.x *= l; m.scale.z *= l; }
/* ---------- clarão rápido na tela e tremida: no máximo dois por segundo, e nada para quem pediu menos movimento ---------- */
function clarao(cor, k) { if (!THREEOK || reducedMo() || !BRI.soma || VIDA.clT > 0) return; VIDA.clT = 0.55; VIDA.clK = Math.min(0.34, k); VIDA.clA = 1; (VIDA.clC || (VIDA.clC = new THREE.Color())).set(cor); }
function treme(k, espera = 0.35) { if (VIDA.tremT > 0 && k < 0.5) return; VIDA.tremT = espera; fxShake(k); }
function vidaInimigos(dt, t) {
  for (const e of H_.enemies) { const m = e.m; if (!m) continue; const s = vidaPe(m), boss = e.f.boss, chao = !e.f.fly;
    if (s.de !== e) { s.de = e; s.q = -0.2; s.v = 5; s.hit = 0; s.fl = 0; s.at = e.atkT; s.sh = 0; s.pas = 0; } // acabou de aparecer: nasce esticando
    if (e.hit > s.hit + 0.04 && t > (s.ht || 0)) { s.ht = t + 0.3; s.fl = 1; s.v -= boss ? 1.6 : 4.2; if (boss) treme(0.12, 0.5); } s.hit = e.hit; s.fl = Math.max(0, s.fl - dt * 8);
    if (e.shootA > s.sh + 0.1) s.v += 3.4; s.sh = e.shootA || 0;
    let k = 0; const parado = e.d <= 0;
    if (parado && !(e.tonto > 0) && !golpeAtivo(e)) { // batendo no escudo: encolhe antes e se joga para a frente no golpe
      const f = 1 - Math.max(0, Math.min(1, e.atkT)), junta = f > 0.72 ? Math.sin((f - 0.72) / 0.28 * Math.PI / 2) : 0, bote = f < 0.3 ? Math.sin(f / 0.3 * Math.PI) : 0; k = -0.13 * junta + 0.17 * bote;
      const a = (bote * 0.9 - junta * 0.35) * (boss ? 1.5 : 1); m.position.x -= Math.sin(e.ang) * a; m.position.z -= Math.cos(e.ang) * a;
    } else if (chao) { const u = Math.abs(Math.sin(e.bob)); k = (u - 0.5) * (boss ? 0.08 : 0.17); if (boss && u < 0.2 && s.pas > 0.5 && t > (s.pt || 0)) { s.pt = t + 0.75; treme(0.1, 0.6); burst3(_vdV.copy(m.position).setY(0.5), 5, '#cdb892'); } s.pas = u; } // o chefe levanta poeira a cada passo
    else k = Math.sin(e.bob * 0.5 + 1.2) * 0.07;
    mola(s, dt); amassa(m, k + s.q); m.userData.fl = s.fl;
    const r = vidaRaio(m) * m.scale.x * 1.75; sombraEm(m.position.x, 0.06, m.position.z, chao ? r : r * 0.8);
  }
  for (const D of DYING) { const k = Math.min(1, D.t / (D.boss ? 1.1 : 0.55)); amassa(D.m, k < 0.28 ? -0.3 * Math.sin(k / 0.28 * Math.PI) : 0.3 * (k - 0.28)); D.m.userData.fl = Math.max(0, 1 - k * 3.2); sombraEm(D.m.position.x, 0.06, D.m.position.z, vidaRaio(D.m) * D.m.scale.x * 1.3); }
}
function vidaFamiliares(dt) {
  if (famHidden) return;
  for (const g of GENS) { if (g.id === 'faisca') continue; const mv = FAM_MOVE[g.id];
    for (const m of famG[g.id]) { const b = m.userData.rt; if (!m.visible || !b || !mv) continue; const s = vidaPe(m), y = m.position.y;
      if (m.userData.spawn === undefined && dt > 0) { const vy = (y - s.y) / dt, sal = Math.abs(vy) > 30; let k = 0;
        if (!sal) { if (s.vy < -1.1 && vy > -0.4) s.v += Math.max(-3.6, s.vy * 0.85); k = Math.max(-0.07, Math.min(0.15, vy * (mv.fly ? 0.022 : 0.045))); }
        if (b.ph === 'move' && !mv.fly) k += (Math.abs(Math.sin(famT * mv.step)) - 0.5) * 0.11; // passo: amassa ao pisar, estica no alto
        s.vy = sal ? 0 : vy; mola(s, dt); amassa(m, k + s.q); }
      s.y = y; const e = b.ph === 'move' ? b.k : 1, chao = mv.fly ? 0 : b.from.y + (b.to.y - b.from.y) * e, alto = Math.max(0, y - chao), r = vidaRaio(m) * m.scale.x * 1.6;
      sombraEm(m.position.x, chao + 0.17, m.position.z, r * Math.max(0.45, 1 - alto * 0.05)); } }
}
function sombraDe(m, dt, f = 1) { // quem anda pela torre: o chão é o ponto mais baixo por onde passou há pouco
  if (!m || !m.visible) return; const s = vidaPe(m), y = m.position.y; if (s.ch === undefined || Math.abs(y - s.ch) > 3) s.ch = y; s.ch = Math.min(y, s.ch + dt * 0.4); sombraEm(m.position.x, s.ch + 0.06, m.position.z, vidaRaio(m) * m.scale.x * f * Math.max(0.6, 1 - (y - s.ch) * 0.2));
}
/* ---------- poeira de magia: pontinhos de luz que sobem girando em volta da torre (um desenho só, a conta é toda da placa de vídeo) ---------- */
function vidaMotes() {
  const N = 70, a = new Float32Array(N * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < N; i++) { a[i * 3] = i / N; a[i * 3 + 1] = (i * 0.618) % 1; a[i * 3 + 2] = (i * 0.383) % 1; } g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, alt: { value: 30 }, px: { value: 1 }, f: { value: 0 } },
    vertexShader: `uniform float t, alt, px; varying float v; varying float c; void main(){ float k = fract(position.y + t * (.018 + .02 * position.z)), a = position.x * 40. + t * (.12 + .1 * position.z) + k * 3., r = 6. + 12. * position.z + sin(t * .5 + position.x * 50.) * .8;
      vec4 p = modelViewMatrix * vec4(sin(a) * r, 1. + k * (alt + 8.), cos(a) * r, 1.); v = sin(k * 3.1416) * (.6 + .4 * sin(t * 2.5 + position.x * 90.)); c = position.z; gl_Position = projectionMatrix * p; gl_PointSize = clamp((26. + 26. * position.x) * px * 7. / -p.z, 2., 26. * px); }`,
    fragmentShader: 'uniform float f; varying float v; varying float c; void main(){ vec2 q = abs(gl_PointCoord - .5) * 2.; float e = 1. - smoothstep(.0, 1., pow(q.x, .55) + pow(q.y, .55)), n = 1. - smoothstep(.12, .3, length(q)); vec3 k = c < .45 ? vec3(.5, 1., .9) : c < .8 ? vec3(1., .86, .45) : vec3(.8, .62, 1.); gl_FragColor = vec4(mix(k, vec3(1.), n) * (e + n) * v * f, 1.); }' })); // estrelinhas de quatro pontas
  m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 6; scene.add(m); return VIDA.motes = m;
}
function vidaTick(dt, t) {
  const V = VIDA; if (!V.som) vidaSombras(); V.n = 0; V.clT = Math.max(0, V.clT - dt); V.tremT = Math.max(0, V.tremT - dt);
  if (H_.active || DYING.length) vidaInimigos(dt, t); vidaFamiliares(dt); if (mage) sombraDe(mage, dt, 1.15); if (petG && petG.parent) sombraDe(petG, dt, 1.25); if (DUEL.g && DUEL.g.visible) sombraDe(DUEL.g, dt, 1.15);
  V.som.count = V.n; V.som.visible = V.n > 0; V.som.instanceMatrix.needsUpdate = true;
  if (BRI.soma) { V.clA = Math.max(0, (V.clA || 0) - dt * 6.5); const u = BRI.soma.material.uniforms.cl.value; if (V.clA > 0) u.copy(V.clC).multiplyScalar(V.clK * V.clA * V.clA); else u.setRGB(0, 0, 0); }
  const on = GFX.q !== 'leve' && !INTRO.on; if (on && !V.motes) vidaMotes(); if (V.motes) { const u = V.motes.material.uniforms; u.f.value += ((on ? 0.35 + 0.65 * CYC.night : 0) * (1 - warCam) - u.f.value) * Math.min(1, dt * 3); u.t.value = t % 10000; u.alt.value = TH; u.px.value = renderer.getPixelRatio() * H / 700; V.motes.visible = u.f.value > 0.02; }
}
