/* ================= NÃO DESENHAR O QUE ESTÁ FORA DA TELA (pedido do Vander, 2026-12-29) =================
   O three.js já pula uma peça inteira fora da tela, mas não olha dentro dos lotes (InstancedMesh: mata, capim, casas longe, nuvens, pilares...):
   se uma árvore aparece, ele manda todas. Aqui, logo antes de cada desenho, cada lote é conferido unidade por unidade e só as que aparecem vão
   para a placa de vídeo. O jogo não percebe: os lotes voltam a ser como eram assim que o desenho termina.
   Um lote que não deve ser mexido leva userData.semCorte; os que mudam inteiros a cada quadro (a horda, vista de cima) já ficam de fora.
   Mora em scene.onBeforeRender, então vale para qualquer desenho da cena. */
const CORTE = { on: true, q: 0, recs: new Map(), fila: [], troca: [], pl: new Float32Array(24), quem: 1 };
const CORTE_BORDA = 1.5, CORTE_FOLGA = 6; // borda: contorno e balanço do vento passam um pouco da forma; folga: a lista só é refeita quando a câmera anda isso
const _coF = THREEOK ? new THREE.Frustum() : null, _coM = THREEOK ? new THREE.Matrix4() : null, _coV = THREEOK ? new THREE.Vector3() : null;
const _coEsf = new WeakMap();
function corteEsfera(pos) { // bola que envolve a forma (a geometry.boundingSphere não serve: na mata ela é a da fatia inteira)
  let s = _coEsf.get(pos); if (s && s.v === pos.version) return s;
  const b = new THREE.Box3().setFromBufferAttribute(pos), c = b.getCenter(new THREE.Vector3()); let r = 0;
  for (let i = 0; i < pos.count; i++) r = Math.max(r, _coV.fromBufferAttribute(pos, i).distanceToSquared(c));
  s = { x: c.x, y: c.y, z: c.z, r: Math.sqrt(r), v: pos.version }; _coEsf.set(pos, s); return s;
}
function corteServe(o) {
  if (o.userData.semCorte || o.instanceMatrix.usage === THREE.DynamicDrawUsage) return false;
  const A = o.geometry.attributes; if (!A.position || A.position.isInterleavedBufferAttribute) return false;
  for (const k in A) if (A[k].isInstancedBufferAttribute) return false; // dados próprios por unidade: não dá para reordenar daqui
  return true;
}
function corteAnota(o) { // o contorno e a peça usam as mesmas posições: um registro só para os dois
  if (o._corte === undefined) o._corte = corteServe(o); if (!o._corte || !o.count) return;
  const src = o.instanceMatrix; let R = CORTE.recs.get(src);
  if (!R) CORTE.recs.set(src, R = { src, pos: new Set(), s: null, n: 0, ver: -1, mw: new THREE.Matrix4(), W: new Float32Array(src.count * 4), vis: new Uint8Array(src.count), idx: new Uint32Array(src.count), k: 0, out: null, cores: new Map(), q: -1, ms: [], mist: false, novo: true });
  if (R.q !== CORTE.q) { R.q = CORTE.q; R.ms.length = 0; R.mist = false; if (R.n !== o.count) { R.n = o.count; R.novo = true; } if (!R.mw.equals(o.matrixWorld)) { R.mw.copy(o.matrixWorld); R.novo = true; } CORTE.fila.push(R); }
  else if (R.n !== o.count || !R.mw.equals(o.matrixWorld)) R.mist = true;
  const p = o.geometry.attributes.position;
  if (!R.pos.has(p)) { R.pos.add(p); const e = corteEsfera(p); R.s = R.pos.size === 1 ? e : { x: 0, y: 0, z: 0, r: Math.max(R.s.r + Math.hypot(R.s.x, R.s.y, R.s.z), e.r + Math.hypot(e.x, e.y, e.z)) }; R.novo = true; }
  R.ms.push(o);
}
function corteMede(R) { // onde está cada unidade no mundo
  const s = R.s, W = R.W, A = R.src.array;
  for (let i = 0; i < R.n; i++) {
    _coM.fromArray(A, i * 16).premultiply(R.mw); const e = _coM.elements, k = _coM.getMaxScaleOnAxis(), o = i * 4;
    W[o] = e[0] * s.x + e[4] * s.y + e[8] * s.z + e[12]; W[o + 1] = e[1] * s.x + e[5] * s.y + e[9] * s.z + e[13]; W[o + 2] = e[2] * s.x + e[6] * s.y + e[10] * s.z + e[14];
    W[o + 3] = k < 1e-4 ? -1 : s.r * k + CORTE_BORDA; // encolhida a zero = escondida pelo jogo
  }
}
function corteDentro(x, y, z, r) { const P = CORTE.pl; for (let j = 0; j < 24; j += 4) if (P[j] * x + P[j + 1] * y + P[j + 2] * z + P[j + 3] < -r) return false; return true; }
function corteCor(R, c, tudo) {
  let C = R.cores.get(c); if (!C) { C = { ver: -1, out: new THREE.InstancedBufferAttribute(new Float32Array(c.array.length), c.itemSize, c.normalized) }; C.out.setUsage(THREE.DynamicDrawUsage); R.cores.set(c, C); }
  if (!tudo && C.ver === c.version && C.k === R.lista) return C.out;
  const n = c.itemSize, a = c.array, b = C.out.array; for (let i = 0; i < R.k; i++) { const de = R.idx[i] * n, pa = i * n; for (let j = 0; j < n; j++) b[pa + j] = a[de + j]; }
  C.out.updateRange.count = R.k * n; C.out.needsUpdate = true; C.ver = c.version; C.k = R.lista; return C.out;
}
function corteLote(R) {
  if (R.mist) { R.novo = true; return; } // peças que usam as mesmas posições de jeitos diferentes: fica como estava
  const W = R.W, V = R.vis; let refaz = R.novo || R.ver !== R.src.version, n = 0;
  if (refaz) { corteMede(R); R.novo = false; R.ver = R.src.version; }
  for (let i = 0; i < R.n; i++) { const o = i * 4; if (W[o + 3] < 0 || !corteDentro(W[o], W[o + 1], W[o + 2], W[o + 3])) continue; n++; if (!V[i]) refaz = true; }
  if (n && (refaz || n < R.k * 0.7 - 4)) {
    if (!R.out) { R.out = new THREE.InstancedBufferAttribute(new Float32Array(R.src.array.length), 16); R.out.setUsage(THREE.DynamicDrawUsage); }
    const A = R.src.array, B = R.out.array; let k = 0; V.fill(0);
    for (let i = 0; i < R.n; i++) { const o = i * 4; if (W[o + 3] < 0 || !corteDentro(W[o], W[o + 1], W[o + 2], W[o + 3] + CORTE_FOLGA)) continue; V[i] = 1; R.idx[k] = i; for (let j = 0, a = i * 16, b = k * 16; j < 16; j++) B[b + j] = A[a + j]; k++; }
    R.k = k; R.lista = (R.lista || 0) + 1; R.out.updateRange.count = k * 16; R.out.needsUpdate = true;
  }
  for (const m of R.ms) {
    CORTE.troca.push(m, R.src, R.n, m.instanceColor, m.layers.mask);
    if (!n) { m.layers.mask = 0; continue; } // nada deste lote aparece (as peças filhas continuam sendo conferidas)
    if (m.instanceColor) m.instanceColor = corteCor(R, m.instanceColor); m.instanceMatrix = R.out; m.count = R.k;
  }
}
function corteAnda(o, go) {
  if (o.visible === false) return;
  if (o.layers.mask & CORTE.quem) { if (o.isGroup) go = o.renderOrder; else if (o.isInstancedMesh) corteAnota(o); else if (o.isSprite) atlasAnota(o, go); }
  const L = o.children; for (let i = 0, n = L.length; i < n; i++) corteAnda(L[i], go);
}
function corteVista(cam) { _coF.setFromProjectionMatrix(_coM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); _coF.planes.forEach((p, i) => { CORTE.pl[i * 4] = p.normal.x; CORTE.pl[i * 4 + 1] = p.normal.y; CORTE.pl[i * 4 + 2] = p.normal.z; CORTE.pl[i * 4 + 3] = p.constant; }); }
function corteAntes(cam) {
  corteVolta(); if (!CORTE.on) { for (const B of ATLAS.lotes.values()) B.m.visible = false; corteVista(cam); gramaCorta(cam); return; } // desligar serve para os testes compararem a imagem
  CORTE.q++; CORTE.quem = cam.layers.mask; CORTE.fila.length = 0;
  corteVista(cam); gramaCorta(cam); corteAnda(scene, 0); for (const R of CORTE.fila) corteLote(R); atlasJunta(cam);
  if (CORTE.q % 600 === 0) corteLimpa();
}
function corteVolta() { // devolve tudo como o jogo deixou
  const T = CORTE.troca; for (let i = 0; i < T.length; i += 5) { const m = T[i]; m.instanceMatrix = T[i + 1]; m.count = T[i + 2]; m.instanceColor = T[i + 3]; m.layers.mask = T[i + 4]; } T.length = 0; atlasVolta();
}
function corteLimpa() { // lotes que saíram do jogo (festa que acabou, vilarejo refeito): solta a memória de vídeo deles
  for (const [src, R] of CORTE.recs) { if (CORTE.q - R.q < 1200 || !R.ms.length) continue; CORTE.recs.delete(src); if (!R.out) continue;
    const m = R.ms[0], cor = m.instanceColor, C = [...R.cores.values()]; m.instanceMatrix = R.out; m.instanceColor = C.length ? C[0].out : null; m.dispose(); m.instanceMatrix = src; m.instanceColor = cor; }
}
function corteLiga() { scene.onBeforeRender = (r, s, cam) => corteAntes(cam); scene.onAfterRender = corteVolta; }
