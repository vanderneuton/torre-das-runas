/* ================= RAIO DO CRISTAL (pedido do Vander, 2026-12-28) =================
   Na horda o cristal não solta mais bolinhas: é um raio só, contínuo, que passa de um inimigo para outro.
   A força é a mesma de antes: shotDps() por segundo, no máximo VOLLEY inimigos por 1/fireRate() (é o tempo que o raio leva para pular)
   e a energia juntada durante o pulo nunca passa de um disparo antigo. H_.shotT > 0 segura o raio (carga no começo da horda; os testes também usam). */
const VOLLEY = 4, RAIO_CARGA = 0.35;
// o raio segue a cor do caminho do mago (pedido do Vander): azul sem escolha, amarelo na Aurora, roxo no Eclipse
const RAIO_COR = { nenhum: { clara: '#9deeff', cor: '#12a8ff', faisca: '#8fe6ff' }, luz: { clara: '#fff0a0', cor: '#ffb300', faisca: '#ffe08a' }, trevas: { clara: '#e2b8ff', cor: '#9a35ff', faisca: '#d48cff' } };
const raioCor = () => RAIO_COR[S.path] || RAIO_COR.nenhum;
const RAIO = { e: null, via: 0, dano: 0, ang: 0, hitT: 0, burstT: 0, k: 0, m: null, SEG: 28 };
function raioPara() { RAIO.e = null; RAIO.dano = 0; }
const angDif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function raioAlvo() { // o mais perto do escudo; entre os parecidos, o vizinho de quem o raio está acertando (assim ele varre a roda em vez de ficar cruzando a tela)
  let m = null, mv = 1e9;
  for (const e of H_.enemies) { if (e.hp <= 0) continue; const v = e.d + 0.12 * Math.abs(angDif(e.ang, RAIO.ang)) / Math.PI - (e === RAIO.e ? 0.1 : 0); if (v < mv) { mv = v; m = e; } }
  return m;
}
function raioFere(e, d) {
  const h = e.hit; damage(e, d); if (e.hp > 0) { if (RAIO.hitT > 0) e.hit = h; else RAIO.hitT = 0.3; } // o inimigo pisca de vez em quando, não sem parar
  if (e.hp <= 0 && THREEOK) flashFx(foePos(e).setY(2), e.f.boss ? 16 : 9, raioCor().faisca, 0.3);
}
function raioTick(dt) {
  const R = RAIO, fr = fireRate(), dps = shotDps(), salto = 1 / (VOLLEY * fr); R.hitT -= dt; H_.shotT = Math.max(0, H_.shotT - dt);
  if (!H_.enemies.length || H_.shotT > 0 || !(dps > 0)) return raioPara();
  let resta = dt;
  for (let n = 0; n < 40 && resta > 1e-6; n++) {
    const e = raioAlvo(); if (!e) { R.e = null; break; }
    if (e !== R.e) { R.e = H_.aim = e; R.via = 0; }
    if (R.via < 1) { const p = Math.min(resta, (1 - R.via) * salto); R.via += p / salto; R.dano = Math.min(dps / fr, R.dano + dps * p); resta -= p; if (R.via < 0.999) break; R.via = 1; R.ang = e.ang; }
    const arm = e.f.armor || 1, falta = e.hp / arm * 1.001, p = Math.min(resta, Math.max(0, (falta - R.dano) / dps)); R.dano += dps * p; resta -= p;
    const d = Math.min(R.dano, falta); R.dano -= d; if (d > 0) raioFere(e, d * arm);
  }
  if (R.e) SND.play('raio');
}
/* ---------- arte: fita de desenho virada para a câmera (contorno preto, cor do caminho, miolo branco, duas fitas de energia enroladas),
   dois círculos de runas na saída do cristal, um no chão embaixo do alvo e a explosão onde acerta ---------- */
function raioRunaTex(C) { // círculo mágico: aros, runas e estrela, com contorno preto
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); g.lineJoin = g.lineCap = 'round';
  const risco = (w, cor) => { g.lineWidth = w; g.strokeStyle = cor; g.stroke(); };
  const aro = (r, w) => { g.beginPath(); g.arc(0, 0, r, 0, 7); risco(w + 9, '#0a0912'); };
  const estrela = f => { for (const g0 of [0, Math.PI / 4]) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = g0 + i * Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 68, Math.sin(a) * 68); } g.closePath(); f(); } };
  aro(117, 8); aro(72, 6); estrela(() => risco(13, '#0a0912'));
  g.beginPath(); g.arc(0, 0, 117, 0, 7); risco(9, C.cor); g.beginPath(); g.arc(0, 0, 117, 0, 7); risco(3, '#ffffff');
  g.beginPath(); g.arc(0, 0, 72, 0, 7); risco(7, C.cor); estrela(() => risco(6, C.clara));
  for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.translate(0, -94); g.scale(2.1, 2.1); g.translate(-5, -6); const p = new Path2D(_RUNES[i % _RUNES.length]); g.lineWidth = 6; g.strokeStyle = '#0a0912'; g.stroke(p); g.lineWidth = 2.6; g.strokeStyle = '#ffffff'; g.stroke(p); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.userData.keep = true; t.anisotropy = 4; return t;
}
function raioMonta() {
  const R = RAIO, n = R.SEG + 1, g = new THREE.BufferGeometry(), idx = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('sv', new THREE.BufferAttribute(new Float32Array(n * 4), 2));
  for (let i = 0; i < R.SEG; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } g.setIndex(idx); g.userData.keep = true;
  R.u = { T: { value: 0 }, cor: { value: new THREE.Color() }, clara: { value: new THREE.Color() }, K: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: R.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, extensions: { derivatives: true },
    vertexShader: 'attribute vec2 sv; varying vec2 q; void main(){ q = sv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float T, K; uniform vec3 cor, clara; varying vec2 q;
      void main(){
        float s = q.x, v = q.y, a = abs(v), w = fwidth(v) * .75 + 1e-4;
        float pulso = pow(.5 + .5 * sin(s * .42 - T * 11.), 5.);                       // energia correndo do cristal para o inimigo
        float r = 1. + .09 * sin(s * 1.1 - T * 15. + v) + .05 * sin(s * 2.7 - T * 27.) + .38 * pulso;
        vec3 preto = vec3(.035, .03, .07), c = cor; float al = .42 * (1. - smoothstep(r, 2.6, a)) ;
        #define FAIXA(d, col) { float m = 1. - smoothstep(-w, w, d); c = mix(c, col, m); al = max(al, m); }
        float f = s * .75 - T * 8., h1 = sin(f) * 1.5, h2 = -h1, fr = cos(f), e = .23;  // duas fitas enroladas no raio
        float t1 = fr > 0. ? h2 : h1, frente = fr > 0. ? h1 : h2;
        FAIXA(abs(v - t1) - e - .2, preto) FAIXA(abs(v - t1) - e, cor)                 // a de trás
        FAIXA(a - r - .26, preto) FAIXA(a - r, cor) FAIXA(a - r * .66, clara) FAIXA(a - r * (.3 + .2 * pulso), vec3(1.))
        FAIXA(abs(v - frente) - e - .17, preto) FAIXA(abs(v - frente) - e, clara) // a da frente
        gl_FragColor = vec4(c, al * K * smoothstep(0., 1.5, s));
      }` });
  R.m = new THREE.Mesh(g, mat); R.m.frustumCulled = false; R.m.renderOrder = 26;
  const pl = new THREE.PlaneGeometry(1, 1); pl.userData.keep = true; const disco = o => { const m = new THREE.Mesh(pl, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false })); m.renderOrder = o; return m; };
  R.c1 = disco(25); R.c2 = disco(27); R.chao = disco(3); R.chao.rotation.x = -Math.PI / 2;
  R.hit = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false })); R.hit.renderOrder = 28;
  R.g = new THREE.Group(); R.g.add(R.m, R.c1, R.c2, R.chao, R.hit); R.g.visible = false; boltLayer.add(R.g);
  R.tx = {}; for (const k of ['a', 'b', 'c', 'p', 'q', 'd', 'l']) R['_' + k] = new THREE.Vector3(); R.P = new Float32Array((R.SEG + 1) * 3); R.tip = null;
}
function raioPinta() { // cores do caminho escolhido
  const R = RAIO, k = RAIO_COR[S.path] ? S.path : 'nenhum'; if (R.cam === k) return; R.cam = k; const C = RAIO_COR[k], X = R.tx[k] || (R.tx[k] = { r: raioRunaTex(C), h: duelOrbTex(C.cor) });
  R.u.cor.value.set(C.cor); R.u.clara.value.set(C.clara); R.hit.material.map = X.h; [R.c1, R.c2, R.chao].forEach(m => { m.material.map = X.r; m.material.needsUpdate = true; }); R.hit.material.needsUpdate = true;
}
function raioFx(dt) { // roda todo quadro, para o raio apagar com calma quando a horda acaba
  const R = RAIO; if (!THREEOK || (!R.e && R.k <= 0)) return; if (!R.m) raioMonta(); raioPinta();
  R.k = Math.max(0, Math.min(1, R.k + dt * (R.e ? 5 : -6))); R.g.visible = R.k > 0; if (!R.g.visible) { R.tip = null; return; }
  const T = R.u.T.value = (R.u.T.value + dt) % 1000, sm = v => 1 - Math.exp(-dt * v); let alto = R.alto || 2.2;
  if (R.e) { // a ponta corre em volta do escudo até o próximo inimigo; o meio do raio vem atrás, como um chicote
    const e = R.e, b = e.m ? e.m.scale.x / 2.3 : 1; alto = R.alto = (e.m ? e.m.position.y : 0) + 2 * b; const p = foePos(e, R._f || (R._f = new THREE.Vector3())), rr = Math.hypot(p.x, p.z);
    if (!R.tip) R.tip = { a: e.ang, r: rr, y: alto, m: e.ang, z: b };
    const q = sm(Math.min(34, Math.max(16, 11 * fireRate()))); R.tip.a += angDif(e.ang, R.tip.a) * q; R.tip.r += (rr - R.tip.r) * q; R.tip.y += (alto - R.tip.y) * q; R.tip.z += (b - R.tip.z) * q; R.tip.m += angDif(R.tip.a, R.tip.m) * sm(9);
  }
  const t = R.tip, ab = 1 - (1 - R.k) * (1 - R.k), a = R._a.copy(crystal.position), b = R._b.set(Math.sin(t.a) * t.r, t.y, Math.cos(t.a) * t.r);
  const alvo = R._q.copy(b); if (R.e) b.lerpVectors(a, alvo, ab); // nasce do cristal e cresce até o alvo
  const c = R._c.set(Math.sin(t.m) * t.r * 0.55, a.y * 0.55 + b.y * 0.45 + 3, Math.cos(t.m) * t.r * 0.55), cp = camera.position;
  const w = Math.min(1.5, Math.max(0.5, cp.distanceTo(R._p.copy(a).lerp(b, 0.5)) / 120)) * (0.85 + 0.35 * Math.min(1, (S.arsenal.dano || 0) / 25)) * (R.e ? 1 : R.k); // mais grosso com as Pontas de Runa
  const n = R.SEG, P = R.P; for (let i = 0; i <= n; i++) { const u = i / n, k0 = (1 - u) * (1 - u), k1 = 2 * u * (1 - u), k2 = u * u; P[i * 3] = a.x * k0 + c.x * k1 + b.x * k2; P[i * 3 + 1] = a.y * k0 + c.y * k1 + b.y * k2; P[i * 3 + 2] = a.z * k0 + c.z * k1 + b.z * k2; }
  const O = R.m.geometry.attributes.position, V = R.m.geometry.attributes.sv, A = O.array, B = V.array; let s = 0;
  for (let i = 0; i <= n; i++) {
    const j = Math.min(n, i + 1) * 3, h = Math.max(0, i - 1) * 3, o = i * 3, d = R._d.set(P[j] - P[h], P[j + 1] - P[h + 1], P[j + 2] - P[h + 2]), x = P[o], y = P[o + 1], z = P[o + 2];
    const l = R._l.set(x - cp.x, y - cp.y, z - cp.z).cross(d).normalize().multiplyScalar(w * 2.6); if (i) s += Math.hypot(x - P[o - 3], y - P[o - 2], z - P[o - 1]) / w;
    A[i * 6] = x - l.x; A[i * 6 + 1] = y - l.y; A[i * 6 + 2] = z - l.z; A[i * 6 + 3] = x + l.x; A[i * 6 + 4] = y + l.y; A[i * 6 + 5] = z + l.z; B[i * 4] = B[i * 4 + 2] = s; B[i * 4 + 1] = -2.6; B[i * 4 + 3] = 2.6;
  }
  O.needsUpdate = V.needsUpdate = true; R.u.K.value = Math.min(1, R.k * 2);
  const dir = R._d.copy(c).sub(a).normalize(), pu = 1 + 0.06 * Math.sin(T * 14), op = Math.min(1, R.k * 1.6);
  // na horda a câmera olha de cima: o círculo grande fica deitado sobre o cristal, e o pequeno abraça o raio meio virado para a câmera
  R.c1.position.copy(a).setY(a.y + 1.5); R.c1.rotation.set(-Math.PI / 2, 0, T * 1.3); R.c1.scale.setScalar(17 * ab * pu); R.c1.material.opacity = op;
  R.c2.position.copy(a).addScaledVector(dir, 11 * Math.max(0.8, w)); R.c2.lookAt(R._p.copy(cp).sub(R.c2.position).normalize().multiplyScalar(0.8).add(dir).add(R.c2.position)); R.c2.rotateZ(-T * 2.6); R.c2.scale.setScalar(9.5 * ab * pu * Math.max(0.8, w)); R.c2.material.opacity = op;
  R.chao.position.set(alvo.x, 0.36, alvo.z); R.chao.rotation.z = -T * 1.8; R.chao.scale.setScalar(13 * t.z * ab * pu); R.chao.material.opacity = 0.9 * op;
  R.hit.position.copy(b); R.hit.scale.setScalar((6 + 1.1 * Math.sin(T * 23)) * Math.min(1.7, t.z) * Math.max(0.8, w) * ab); R.hit.material.rotation = T * 5; R.hit.material.opacity = op;
  if (R.e && (R.burstT -= dt) <= 0) { R.burstT = 0.09; burst3(b, 3, R.e.f.armor ? '#b8c2d4' : raioCor().faisca); }
}
function duelOrbTex(cor) { // bola de energia de desenho: miolo branco, cor chapada, pontas e contorno preto
  const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d');
  const star = (R, r, c) => { g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, q = i % 2 ? r : R; g[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); };
  star(62, 47, '#0a0912'); star(54, 40, cor); g.beginPath(); g.arc(64, 64, 26, 0, 7); g.fillStyle = '#ffffff'; g.fill();
  const tx = new THREE.CanvasTexture(k); tx.userData.keep = true; return tx;
}
