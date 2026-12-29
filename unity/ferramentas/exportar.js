// Tira do jogo atual os modelos, as texturas, os números e os desenhos usados pela versão em Unity.
// Uso: node unity/ferramentas/exportar.js      (grava em unity/TorreDasRunas/Assets/Resources)
// cena.bytes = [tamanho do json][json][números]. O eixo z já sai invertido, porque o Unity usa a mão esquerda.
const fs = require('fs'), path = require('path'), abrir = require('./abrir-jogo.js');
const RES = path.resolve(__dirname, '../TorreDasRunas/Assets/Resources');
const GENS = 'faisca vela coruja golem sala fantasma wyrm estrela fenix grifo ent tita kraken dragao'.split(' ');

const naPagina = async () => {
  const partes = []; let tam = 0;
  const poe = arr => { const off = tam; const u = new Uint8Array(arr.buffer.slice(arr.byteOffset, arr.byteOffset + arr.byteLength)); partes.push(u); tam += u.length; while (tam % 4) { partes.push(new Uint8Array(1)); tam++; } return off; };
  const R = { formas: [], mats: [], texs: [], nos: [], animes: [], andares: [] }, texArq = {};
  const MAGO = mage.userData.mats; S.skins = { mage: 'classico', pet: 'natural', hat: 'none', own: {} }; applyMageSkin();
  const fI = new Map(), mI = new Map(), tI = new Map(), r3 = c => [c.r, c.g, c.b].map(v => +v.toFixed(4));
  const b8 = v => Math.max(-127, Math.min(127, Math.round(v * 127))), u8 = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  function forma(g, hull, rep) {
    const key = g.uuid + (hull ? 'h' : '') + (rep ? rep.join() : ''); if (fI.has(key)) return fI.get(key);
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, U = g.attributes.uv, O = hull ? hull.attributes.onormal : null, K = g.userData.marca, ix = g.index ? g.index.array : null, n = ix ? ix.length : P.count;
    const map = new Map(), pos = [], nor = [], cor = [], uv = [], ono = [], idx = [];
    for (let i = 0; i < n; i++) { const j = ix ? ix[i] : i;
      const p = [P.getX(j), P.getY(j), -P.getZ(j)], a = N ? [b8(N.getX(j)), b8(N.getY(j)), b8(-N.getZ(j)), 0] : [0, 127, 0, 0], c = C ? [u8(C.getX(j)), u8(C.getY(j)), u8(C.getZ(j)), 255 - (K ? K[j] : 0)] : [255, 255, 255, 255];
      const o = O ? [b8(O.getX(j)), b8(O.getY(j)), b8(-O.getZ(j)), 0] : null, w = U ? [U.getX(j) * (rep ? rep[0] : 1), U.getY(j) * (rep ? rep[1] : 1)] : null;
      const k = p.map(v => Math.round(v * 5000)).join() + '|' + a.join() + '|' + c.join() + '|' + (o ? o.join() : '') + '|' + (w ? w.map(v => Math.round(v * 5000)).join() : '');
      let q = map.get(k); if (q === undefined) { q = pos.length / 3; map.set(k, q); pos.push(...p); nor.push(...a); cor.push(...c); if (o) ono.push(...o); if (w) uv.push(...w); }
      idx.push(q); }
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } // eixo invertido: vira o lado de cada triângulo
    const nv = pos.length / 3, f = { nv, ni: idx.length, pos: poe(new Float32Array(pos)), nor: poe(new Int8Array(nor)), cor: C ? poe(new Uint8Array(cor)) : -1, uv: U ? poe(new Float32Array(uv)) : -1, ono: O ? poe(new Int8Array(ono)) : -1, idx: poe(nv < 65536 ? new Uint16Array(idx) : new Uint32Array(idx)) };
    R.formas.push(f); fI.set(key, R.formas.length - 1); return R.formas.length - 1;
  }
  function tex(t) { if (!t) return -1; if (tI.has(t.image)) return tI.get(t.image); const n = 't' + R.texs.length; const c = document.createElement('canvas'); c.width = t.image.width; c.height = t.image.height; c.getContext('2d').drawImage(t.image, 0, 0); texArq[n] = c.toDataURL('image/png'); R.texs.push(n); tI.set(t.image, R.texs.length - 1); return R.texs.length - 1; }
  function mat(m, o) {
    let ck = ''; try { ck = m.customProgramCacheKey(); } catch (e) {} const src = m.onBeforeCompile ? String(m.onBeforeCompile) : '', hull = o.children.find(c => c.userData.isHull);
    let tipo = m.isSpriteMaterial ? 'brilho' : m.type === 'MeshBasicMaterial' ? 'chapado' : 'desenho';
    if (/^grass/.test(ck)) tipo = 'chao'; else if (ck === 'grama3d') tipo = 'grama'; else if (/^treesway/.test(ck)) tipo = 'arvore'; else if (/campo\(/.test(src)) tipo = 'campo'; else if (/bruma\(mix/.test(src)) tipo = 'montanha';
    if (m.type === 'ShaderMaterial') tipo = m === POND.mat ? 'lago' : m.transparent ? 'queda' : 'rio';
    const linha = !hull ? 0 : hull.material.uniforms.teto.value < 20 ? 2 : 1, k = m.uuid + tipo + linha; if (mI.has(k)) return mI.get(k);
    R.mats.push({ tipo, cor: m.color ? r3(m.color) : [1, 1, 1], emi: m.emissive && !m.emissiveMap ? r3(m.emissive.clone().multiplyScalar(m.emissiveIntensity)) : [0, 0, 0], tex: tex(m.map), opaco: m.opacity, transp: m.transparent && !m.isSpriteMaterial, soma: m.blending === 2, dois: m.side === 2, corte: m.alphaTest || 0, of: m.polygonOffset ? m.polygonOffsetFactor : 0, ou: m.polygonOffset ? m.polygonOffsetUnits : 0, linha,
      papel: m === MAT.win ? 'janela' : m === MAT.runa ? 'runa' : m === WELL.water.material ? 'poco' : IM && m === IM.flat ? 'sala' : CASA_M && m === CASA_M.dentro ? 'casa' : m === crystal.userData.core.material ? 'cristal' : m === MAGO.robeM ? 'manto0' : m === MAGO.robe2 ? 'manto1' : m === MAGO.capeM ? 'manto2' : m === MAGO.gold || m === MAGO.goldD ? 'manto3' : '' });
    mI.set(k, R.mats.length - 1); return R.mats.length - 1;
  }
  const trs = o => ({ p: [o.position.x, o.position.y, -o.position.z].map(v => +v.toFixed(5)), q: [-o.quaternion.x, -o.quaternion.y, o.quaternion.z, o.quaternion.w].map(v => +v.toFixed(6)), s: o.scale.toArray().map(v => +v.toFixed(5)) });
  function no(o, pai, nome, grupo, nomes) {
    if (o.userData.isHull || o.isPoints || o.isLight || o.isLine || (!o.visible && !nome)) return -1;
    if (o.isMesh && o.material.type === 'ShaderMaterial' && (o.material.blending === 2 || (o.material !== POND.mat && !(FALL.g && FALL.g.children.includes(o))))) return -1;
    const N = Object.assign({ nome: nome || (nomes && nomes.get(o)) || '', grupo: grupo || '', pai, forma: -1, mat: -1, inst: -1, ninst: 0, icor: -1 }, trs(o)); R.nos.push(N); const eu = R.nos.length - 1; o.userData.__no = eu;
    if (o.isMesh || o.isSprite) { N.mat = mat(o.material, o); if (o.isMesh) { const h = o.children.find(c => c.userData.isHull), mp = o.material.map; N.forma = forma(o.geometry, h && h.geometry, mp && (mp.repeat.x !== 1 || mp.repeat.y !== 1) ? [mp.repeat.x, mp.repeat.y] : null); }
      if (o.isInstancedMesh) { const M = new Float32Array(o.count * 12), Q = o.instanceMatrix.array; // linhas da matriz com o z invertido dos dois lados
        for (let i = 0; i < o.count; i++) for (let l = 0; l < 3; l++) for (let c = 0; c < 4; c++) M[i * 12 + l * 4 + c] = Q[i * 16 + c * 4 + l] * ((l === 2) !== (c === 2) ? -1 : 1);
        N.inst = poe(M); N.ninst = o.count; if (o.instanceColor) N.icor = poe(o.instanceColor.array.slice(0, o.count * 3)); } }
    for (const c of o.children) no(c, eu, null, null, nomes); return eu;
  }
  // grupos que o jogo liga, desliga ou move
  const foraIx = new Set([shieldMesh, foeLayer, boltLayer, fxLayer, runeRing, beam, SKYD.mesh, sunSpr, moonSpr, XMAS.g, FLIES.pts, POND.fish, POND.ring, POND.sombras, birds, flutter, smoke, clouds, CSH.mesh, scene.children.find(c => c.userData.egg), scene.children.find(c => 'w' in c.userData)]);
  const fams = new Set(); GENS.forEach(g => famG[g.id].forEach(m => fams.add(m)));
  scene.updateMatrixWorld(true);
  WELL.spark.visible = WELL.coin.visible = false; const gramas = GRAMA.tipos ? Object.values(GRAMA.tipos) : []; const castelo0 = S.castle, casas0 = houseKey;
  // o gramado de cada tamanho de castelo
  for (let l = 1; l <= CASTLE_MAX; l++) { S.castle = l; houseKey = Object.keys(HOMES).filter(castleOk).join(','); gramaPlanta(); for (const T of gramas) { const n = T.casas.reduce((t, c) => t + c.n, 0), g = T.m.geometry; if (!g.attributes.normal) { const nn = new Float32Array(g.attributes.position.count * 3); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); }
    const A = T.tudo.slice(0, n * 4); for (let i = 0; i < n; i++) A[i * 4 + 1] *= -1;
    R.nos.push(Object.assign({ nome: '', grupo: 'grama_' + l, pai: -1, forma: forma(g, null, null), mat: mat(T.m.material, T.m), inst: poe(A), ninst: n, icor: -1 }, trs(T.m))); foraIx.add(T.m); } }
  S.castle = castelo0; houseKey = casas0; gramaPlanta();
  // a muralha de cada tamanho, e o jardim, o poço e o lago, que só aparecem quando o castelo chega até eles
  for (let l = 1; l <= CASTLE_MAX; l++) { buildCastle(CASTLE_LV[l].R); CASTLE.g.scale.set(1, 1, 1); no(CASTLE.g, -1, 'castelo_' + l, 'castelo'); } foraIx.add(CASTLE.g);
  for (const [k, L] of [['jardim', [GARV.g]], ['poco', [WELL.g]], ['lago', POND.objs]]) for (const o of L) { if (!foraIx.has(o)) no(o, -1, null, k); foraIx.add(o); }
  for (const o of [REI.puf, GUE.g, REI.gen && REI.gen.g, ...Object.values(REI.v).flatMap(X => [X.g, X.novo, ...(X.mov || []).map(m => m.g)]), ...Object.values(REI.car).map(C => C.g)]) if (o) foraIx.add(o); // o Reino Vivo vai em peças próprias
  for (const o of scene.children) if (!foraIx.has(o) && !fams.has(o) && o !== towerG && o !== houseG && o !== crystal && o !== mage) no(o, -1, null, 'mundo');
  no(clouds, -1, 'nuvens', 'nuvens');
  // jardim, poço e lago: plantas, montinho de terra, peixes de cada espécie, a sombra que nada e o anel na água
  for (const s of SEEDS) no(plantModel(s.id), -1, 'planta_' + s.id, 'atividade'); { const m = mesh(new THREE.SphereGeometry(0.22, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), plantMat()); m.scale.y = 0.6; no(m, -1, 'semente', 'atividade'); }
  for (const f of FISH) { const w = new THREE.Group(); w.add(outline(buildFish(f.id))); w.scale.setScalar(f.sc * FISH_ESC); no(w, -1, 'peixe_' + f.id, 'atividade'); }
  no(new THREE.Mesh(POND.sombras.geometry, POND.sombras.material), -1, 'sombra_peixe', 'atividade'); POND.ring.scale.setScalar(1); POND.ring.position.set(0, 0, 0); no(POND.ring, -1, 'anel', 'atividade');
  { crystal.position.set(0, 0, 0); crystal.userData.core.rotation.set(0, 0, 0); crystal.userData.core.scale.set(1, 1.7, 1); halo.scale.setScalar(6); no(crystal, -1, 'cristal', 'cristal', new Map([[crystal.userData.core, 'nucleo'], [halo, 'halo']])); }
  { const u = mage.userData, cj = u.arm.userData.cj; for (let l = 0; l <= FORGE_MAX; l++) { cajadoVeste(cj, l, 6); const g = new THREE.Group(); g.add(cj.cabeca, cj.punho); no(g, -1, 'cajado_' + l, 'cajado'); } cajadoVeste(cj, 0, 6); // a cabeça e o punho do cajado mudam com a Forja
    mage.position.set(0, 0, 0); mage.rotation.set(0, 0, 0); [u.body, u.arm, u.hat, u.halo].forEach(o => { o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); }); u.eyes.scale.set(1, 1, 1); no(mage, -1, 'mago', 'mago', new Map([[u.body, 'corpo'], [u.arm, 'braco'], [u.hat, 'chapeu'], [u.gem, 'gema'], [u.halo, 'argola'], [u.eyes, 'olhos'], [cj.haste, 'haste'], ...cj.runas.map((q, i) => [q, 'gravada' + i])])); }
  // o que flutua ao lado do mago: pergaminho do Conselho, livro da Biblioteca e caldeirão (os brilhos são do próprio Unity)
  { const g = [S.contr, S.res, S.alq], u = mage.userData; S.contr = { cur: null, offer: 0 }; S.res = { cur: 'toque', lv: {} }; S.alq = { cur: 'vigor', act: {}, inv: {} }; SCRV.k = BOOKV.k = ALQFX.k = 1; SCRV.st = 'offer'; contrScroll(0, 0, false); studyBook(0, 0, false); alqFx(0, 0, false);
    for (const [k, o, nm] of [['pergaminho', u.scroll, []], ['livro', u.book, [[u.book.userData.pv, 'pagina']]], ['caldeirao', u.cald, [[u.cald.userData.liq, 'liquido']]]]) { mage.remove(o); o.children.filter(c => c.isSprite).forEach(c => o.remove(c)); o.visible = true; o.traverse(c => { c.visible = true; }); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); if (k === 'livro') u.book.userData.pv.rotation.set(0, 0, 0); no(o, -1, k, 'mago', new Map(nm)); } [S.contr, S.res, S.alq] = g; }
  Object.keys(HOMES).filter(id => S.gens[id] > 0).forEach((id, i) => no(houseG.children[i], -1, 'casa_' + id, 'casa'));
  GENS.forEach(g => { const m = famG[g.id][0], bs = m.userData.bs || m.scale.x; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(bs);
    if (m.userData.anim) m.userData.anim(0, 0); m.rotation.set(0, 0, 0); const raiz = no(m, -1, 'fam_' + g.id, 'fam');
    const L = []; m.traverse(o => { if (o !== m && o.userData.__no !== undefined && !o.userData.isHull) L.push(o); });
    const FPS = 12, SEG = 12, NQ = FPS * SEG, MIX = FPS, Q = L.map(() => []);
    if (m.userData.anim) for (let f = 0; f < NQ + MIX; f++) { m.userData.anim(f / FPS, 0); L.forEach((o, i) => { const t = trs(o); Q[i].push([...t.p, ...t.q, ...t.s]); }); }
    L.forEach((o, i) => { const q = Q[i]; if (!q.length || !q.some(v => v.some((x, k) => Math.abs(x - q[0][k]) > 1e-4))) return;
      const out = new Float32Array(NQ * 10); // o fim emenda no começo: o primeiro segundo é misturado com o que viria depois do último quadro
      for (let f = 0; f < NQ; f++) { const v = q[f].slice(); if (f < MIX) { const w = q[NQ + f], k = f / MIX; let d = 0; for (let c = 3; c < 7; c++) d += v[c] * w[c]; const s = d < 0 ? -1 : 1; for (let c = 0; c < 10; c++) v[c] = w[c] * (c >= 3 && c < 7 ? s : 1) * (1 - k) + v[c] * k; const n = Math.hypot(v[3], v[4], v[5], v[6]) || 1; for (let c = 3; c < 7; c++) v[c] /= n; } out.set(v, f * 10); }
      R.animes.push({ raiz, no: o.userData.__no, quadros: NQ, fps: FPS, off: poe(out) }); });
  });
  // monstros das hordas: cada movimento vira uma volta gravada (anda, mira, atira). A espada do Cavaleiro é girada pelo próprio Unity
  const trsV = o => { const t = trs(o); return [...t.p, ...t.q, ...(o.visible ? t.s : [0, 0, 0])]; };
  const grava = (raiz, L, clipe, NQ, fps, pose) => { const Q = L.map(() => new Float32Array(NQ * 10)); for (let f = 0; f < NQ; f++) { pose(f); L.forEach((o, i) => Q[i].set(trsV(o), f * 10)); }
    L.forEach((o, i) => { let muda = false; const q = Q[i]; for (let f = 0; f < NQ && !muda; f++) for (let c = 0; c < 10; c++) if (Math.abs(q[f * 10 + c] - q[c]) > 1e-4) { muda = true; break; } const base = R.nos[o.userData.__no], b = [...base.p, ...base.q, ...base.s]; if (!muda && !b.some((v, c) => Math.abs(v - q[c]) > 1e-4)) return; R.animes.push({ raiz, no: o.userData.__no, clipe, quadros: NQ, fps, off: poe(q) }); }); };
  const volta = (L, pose) => { const foto = t => { pose(t); return L.map(trsV).flat(); }; const T = [20, 16, 15, 14, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(k => 2 * Math.PI / k).concat(10 * Math.PI); // o menor tempo em que o movimento se repete
    for (const x of T) if ([0.13, 0.71, 1.37, 2.9].every(t => { const a = foto(t), b = foto(t + x); return a.every((v, i) => Math.abs(v - b[i]) < 1e-3 || (Math.abs(v + b[i]) < 1e-3 && i % 10 > 2 && i % 10 < 7)); })) return x; return 0; };
  for (const f of FOES) { const m = outline(FOE_MODELS[f.id]()), u = m.userData; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(1); const raiz = no(m, -1, 'foe_' + f.id, 'monstro', new Map(u.swing ? [[u.swing, 'espada']] : [])), L = []; m.traverse(o => { if (o !== m && o.userData.__no !== undefined && !o.userData.isHull) L.push(o); });
    for (const [clipe, pose] of [['anda', u.walk], ['mira', u.shoot && (t => u.shoot(0, t))]]) if (pose) { const T = volta(L, pose), n = Math.max(16, Math.ceil(T * 30)); if (!T) throw new Error('movimento sem volta: ' + f.id + ' ' + clipe); grava(raiz, L, clipe, n, n / T, q => pose(q * T / n)); }
    if (u.shoot) grava(raiz, L, 'atira', 31, 60, q => u.shoot(Math.max(0.001, q / 30), 0.3)); }
  // cada ponto da raposa leva, no lugar da transparência da cor, de qual parte da pelagem ele é (1 pelo, 2 claro, 3 escuro, 4 patas, 5 brilho, 6 pelo claro): assim o Unity troca a pelagem sem outro modelo
  { const cor = { fur: '#100000', cream: '#200000', dark: '#300000', sock: '#400000', glow: '#500000' }, claro = new THREE.Color(cor.fur).lerp(new THREE.Color(cor.cream), 0.4), V = [cor.fur, cor.cream, cor.dark, cor.sock, cor.glow, '#' + claro.getHexString()].map(c => new THREE.Color(c).r); SKINS.pet.push({ id: 'marca', c: cor });
    for (let st = 1; st < PET_ST.length; st++) { S.skins.pet = 'marca'; const A = []; buildPet(st).traverse(o => { if (o.isMesh && !o.userData.isHull) A.push(o.geometry.attributes.color); }); S.skins.pet = 'natural'; let i = 0;
      buildPet(st).traverse(o => { if (!o.isMesh || o.userData.isHull) return; const a = A[i++], m = new Uint8Array(a.count); if (a.count !== o.geometry.attributes.color.count) throw new Error('raposa: peças trocadas'); for (let j = 0; j < a.count; j++) if (a.getY(j) < 1e-4 && a.getZ(j) < 1e-4) m[j] = 1 + V.reduce((b, v, k) => Math.abs(v - a.getX(j)) < Math.abs(V[b] - a.getX(j)) ? k : b, 0); o.geometry.userData.marca = m; }); } SKINS.pet.pop(); }
  // acessórios da raposa e o Mercador Viajante
  for (const id in CHAPEU_PAL) { S.skins.hat = id; const g = new THREE.Group(), c = new THREE.Group(); petHat(g, c); outlineFino(g); outlineFino(c); no((g.children[0] || c.children[0]), -1, 'acess_' + id, 'acess'); } S.skins.hat = 'none';
  { const m = merModel(); no(m, -1, 'mercador', 'mercador', new Map([[m.userData.braco, 'braco']])); }
  // o mago rival dos duelos
  { const m = duelBuild(), P = m.children[0].children.filter(o => !o.userData.isHull); m.scale.setScalar(1); no(m, -1, 'rival', 'rival', new Map([[P[1], 'cabeca'], [P[2], 'capa'], [P[3], 'braco'], [P[4], 'chama'], [m.userData.gema, 'gema']])); scene.remove(m); }
  // Reino Vivo: cada nível de vilarejo e cada coração de praça é um pedaço a mais; a fortaleza vai em base, torres e tocos
  { const A = REINO_ARTE, poe = (raw, nome, nomes) => no(festaJunta(raw), -1, nome, 'reino', nomes); R.partes = []; R.lugares = [];
    for (const V of VILAS) { poe(A.vila(V.id, 0, 0), `vila_${V.id}_0`); poe(A.vila(V.id, 0, 1), `vila_${V.id}_1`); for (let l = 2; l <= VILA_MAX; l++) poe(A.vila(V.id, l - 1, l), `vila_${V.id}_${l}`);
      let antes = 0; for (let l = 1; l <= VILA_MAX; l++) { const L = A.partes(V.id, l); L.slice(antes).forEach((m, i) => { const nome = `parte_${V.id}_${antes + i}`; poe(m.raw, nome); R.partes.push({ vila: V.id, nome, tipo: m.tipo, nivel: l, x: m.p[0], y: m.p[1], z: m.p[2], k: m.k, sp: m.sp || 1 }); }); antes = L.length; }
      poe(A.morador(V.id), 'morador_' + V.id);
      const c = A.puxa(V.id), P = c.children[0].children; no(c, -1, 'carroca_' + V.id, 'reino', new Map([[P[2], 'cabeca'], [P[3], 'rodas'], [P[4], 'rabo'], ...P.slice(5, 9).map((o, i) => [o, 'perna' + i])])); }
    for (const k of REINOS) for (let n = 0; n <= AMZ_MAX; n++) { const g = A.praca(k.id, n), q = n ? A.praca(k.id, n - 1).children.length : 0; g.children.slice(0, q).forEach(o => g.remove(o)); poe(g, `praca_${k.id}_${n}`); }
    poe(A.cavaleiro(), 'cavaleiro'); const T = A.TORRES, T0 = T.slice(); R.torres = T0.flat(); T.length = 0; poe(A.fortaleza(0), 'fort_base'); T.push(...T0); poe(A.fortaleza(5), 'fort_alvorada');
    T0.forEach((t, i) => { poe(A.torreCaindo(i), 'fort_torre_' + i); if (i < 4) { const g = A.fortaleza(4); g.children.filter(o => Math.abs(o.position.x - t[0]) + Math.abs(o.position.z - t[1]) > 1e-6).forEach(o => g.remove(o)); g.children.forEach(o => { o.position.x = o.position.z = 0; }); poe(g, 'fort_toco_' + i); } });
    { const m = new THREE.Mesh(blenderGeo('nuv_b', ['#ffffff']), std('#7a6f92')); outline(m); no(m, -1, 'nevoa', 'reino'); }
    { const g = new THREE.Group(), o = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: '#a04aff' })), an = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 6, 28), new THREE.MeshBasicMaterial({ color: '#ffffff' })), mi = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: '#1a0f2a' })); outline(o); g.add(o, an, mi); no(g, -1, 'orbe_sombrio', 'reino', new Map([[o, 'bola'], [an, 'anel'], [mi, 'miolo']])); }
    for (const id of Object.keys(VILA_A)) { const p = vilaPos(id, 0, 0, 0); R.lugares.push({ id, a: VILA_A[id], x: p.x, y: p.y, z: p.z }); } }
  // Festas do Ano: enfeite, brincadeira, bandeirolas de cada tamanho de muralha, fantasias dos monstros, e o que os mantos e acessórios de festa têm a mais
  { const A = FESTA_ARTE, dele = (raw, nome, tudo) => raw.children.length ? no(festaJunta(raw, tudo), -1, nome, 'festa') : -1, junto = f => { const g = new THREE.Group(); f(g); return g; };
    const branco = std('#ffffff', { vertexColors: true }), aceso = new THREE.MeshBasicMaterial({ color: '#ffffff' }), repete = raw => { raw.updateMatrixWorld(true); const by = new Map(), g = new THREE.Group(), resto = new THREE.Group(), c = new THREE.Color();
      raw.traverse(n => { if (!n.isMesh) return; const P = n.geometry.attributes.position.array; let h = P.length; for (let i = 0; i < P.length; i++) h = (h * 31 + Math.round(P[i] * 1000)) | 0; const mt = n.material, em = mt.emissive && mt.emissive.getHex() !== 0, k = h + (em ? 'l' : 'f'); if (!by.has(k)) by.set(k, { em, geo: n.geometry, L: [] }); c.copy(mt.color); if (em) { const e = mt.emissiveIntensity; c.setRGB(Math.min(1, c.r * 0.7 + mt.emissive.r * e), Math.min(1, c.g * 0.7 + mt.emissive.g * e), Math.min(1, c.b * 0.7 + mt.emissive.b * e)); } by.get(k).L.push([n, c.clone()]); });
      for (const { em, geo, L } of by.values()) { if (L.length === 1) { const n = L[0][0], q = new THREE.Mesh(n.geometry, n.material); q.applyMatrix4(n.matrixWorld); resto.add(q); continue; } if (!geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3)); const im = new THREE.InstancedMesh(geo, em ? aceso : branco, L.length); L.forEach(([n, q], i) => { im.setMatrixAt(i, n.matrixWorld); im.setColorAt(i, q); }); if (!em) outline(im); g.add(im); }
      if (resto.children.length) g.add(festaJunta(resto)); return g; };
    const R0 = CASTLE.R; for (const id of ['carnaval', 'pascoa', 'saojoao', 'bruxas']) { const F = A[id]; dele(junto(g => F.enfeite(g)), 'festa_' + id); if (F.peca) for (let i = 0; i < 3; i++) dele(junto(g => F.peca(g, i)), `peca_${id}_${i}`); for (let l = 1; l <= CASTLE_MAX; l++) { CASTLE.R = CASTLE_LV[l].R; no(repete(F.muralha ? F.muralha(F.cores, F.tipo) : A.muralha(F.cores, F.tipo)), -1, `varal_${id}_${l}`, 'festa'); } } CASTLE.R = R0;
    dele(A.saojoao.fogo(), 'festa_fogo'); for (let i = 0; i < 5; i++) dele(junto(g => A.saojoao.balao(g, [0, 0, 0], 1.5, i)), 'balao_' + i, true); dele(A.bruxas.morcegos(), 'festa_morcegos'); for (const id of ['diabrete', 'esqueleto', 'lobo']) dele(junto(g => A.bruxas.fantasia(id, g)), 'fant_' + id);
    { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.27 : 0.62; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }); geo.translate(0, 0, -0.08); no(outline(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffdf7a' }))), -1, 'ceu_estrela', 'festa'); }
    if (!XMAS.g) buildXmas(); no(outline(boneco('nat')), -1, 'festa_natal', 'festa'); XMAS.star.position.set(0, 0, 0); XMAS.star.rotation.set(0, 0, 0); no(XMAS.star, -1, 'nat_estrela', 'festa'); XCOL.forEach((c, i) => { no(outline(new THREE.Mesh(XMAS.orn.geometry, std(c, { vertexColors: true }))), -1, 'nat_bola_' + i, 'festa'); const m = new THREE.Mesh(XMAS.drop.geometry, glow(c, 0.55)); m.add(mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.22, 8), std('#f2c45a'), 0, 0.62, 0)); outline(m); no(m, -1, 'nat_solta_' + i, 'festa'); });
    { const P = XMAS.lights.geometry.attributes.position, K = XMAS.lights.geometry.attributes.color, L = [[], [], [], []], M = new THREE.Matrix4(), c = new THREE.Color(), esf = new THREE.IcosahedronGeometry(0.1, 1); for (let i = 0; i < P.count; i++) L[Math.floor((P.getY(i) * 13.7) % 4)].push(i); L.forEach((l, k) => { const im = new THREE.InstancedMesh(esf, aceso, l.length); l.forEach((i, j) => { im.setMatrixAt(j, M.makeTranslation(P.getX(i), P.getY(i), P.getZ(i))); im.setColorAt(j, c.setRGB(K.getX(i), K.getY(i), K.getZ(i))); }); no(im, -1, 'nat_luz_' + k, 'festa'); }); }
    R.festaP = [XMAS_POS.a, XMAS_POS.r, Math.max(0, landH(XMAS_POS.r))]; R.bolas = XMAS.slots.flat();
    R.mantos = []; const u = mage.userData; for (const sk of SKINS.mage) { if (!sk.fest) continue; const F = A[sk.fest]; festaManto(sk.fest); const [H, B] = MANTO.add; u.hat.remove(H); u.body.remove(B); if (H.children.length) no(H, -1, 'manto_' + sk.fest + '_chapeu', 'festa'); if (B.children.length) no(B, -1, 'manto_' + sk.fest + '_corpo', 'festa');
      if (F.chapeu && !R.mantos.some(m => m.liso)) { const g = new THREE.Group(); u.hat.children.forEach(m => { if (!m.isMesh || !m.visible || m.userData.isHull) return; const q = new THREE.Mesh(m.geometry.clone(), m.material); q.position.copy(m.position); q.quaternion.copy(m.quaternion); q.scale.copy(m.scale); g.add(q); }); outline(g); no(g, -1, 'manto_liso', 'festa'); }
      if (F.tecido) console.log('tecido', F.tecido().repeat.toArray(), MANTO.map && MANTO.map.repeat.toArray(), F.tecido().wrapS, F.tecido().flipY); R.mantos.push({ id: sk.id, festa: sk.fest, liso: !!F.chapeu, olhos: F.olhos || '', tecido: F.tecido ? 'tecido_' + sk.fest : '' }); MANTO.add = []; } festaManto('');
    for (const k of SKINS.hat) if (k.fest) { const a = new THREE.Group(), b = new THREE.Group(); A[k.fest].raposa(a, b); const f = (g, n) => { if (!g.children.length) return; const q = festaJunta(g); outlineFino(q); no(q, -1, n, 'acess'); }; f(a, 'acess_' + k.id); f(b, 'acess_' + k.id + '_corpo'); } }
  // a raposa em cada evolução: patas e caudas saem uma de cada, porque o Unity põe e move todas
  for (let st = 0; st < PET_ST.length; st++) { const v = buildPet(st), u = v.userData, nm = new Map([[u.body, 'corpo']]); let g = v;
    if (u.egg) { u.crack.visible = true; nm.set(u.crack, 'racha'); } else { g = new THREE.Group(); const pa = new THREE.Mesh(u.legs.geometry, u.legs.material), ca = new THREE.Mesh(u.tails.geometry, u.tails.material), t = new THREE.Group(); t.add(pa, ca); outlineFino(outline(t)); g.add(u.body, u.head, pa, ca); nm.set(u.head, 'cabeca').set(pa, 'pata').set(ca, 'cauda'); }
    g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); no(g, -1, 'raposa_' + st, 'raposa', nm); }
  for (const k of ['flecha', 'orbe', 'pedra']) no(projMesh(k), -1, 'tiro_' + k, 'tiro');
  for (const [k, o] of [['pilar', ESC.pil], ['cristal', ESC.cri]]) { const g = new THREE.Group(); g.add(new THREE.Mesh(o.geometry, o.material)); outline(g); no(g.children[0], -1, 'escudo_' + k, 'escudo'); }
  const batTex = { runa: raioRunaTex(RAIO_COR.nenhum), estrela: duelOrbTex('#12a8ff'), clarao: flashTex(), tecido_saojoao: FESTA_ARTE.saojoao.tecido(), ...Object.fromEntries(VILAS.map(V => ['carga_' + V.id, reinoIcone(V.id).material.map])) }, arte = {}; for (const k in batTex) arte[k] = batTex[k].image.toDataURL('image/png');
  R.campo = { SR, FR: FOREST_R };
  for (let st = 0; st < 8; st++) { buildTower(st); const fl = towerG.userData.fl; towerG.scale.set(1, 1, 1); towerG.position.set(0, 0, 0); no(towerG, -1, 'torre_' + st, 'torre'); R.andares.push(fl); }
  R.casas = Object.keys(HOMES).map(id => ({ id, a: HOMES[id].a, x: HOMES[id].x, z: -HOMES[id].z, nome: HOMES[id].name }));
  R.medidas = { TS, FH, CRY_Y, lagoR: POND.r, estagio: STAGE, dia: DAY_LEN, noite: QUIET_NIGHT, jardimP: trs(GARV.g).p, jardimQ: trs(GARV.g).q, jardimS: GARV.g.scale.x, canteiros: GARV.local.flatMap(([x, z]) => [x, -z]), poco: [WELL.top.x, WELL.top.y, -WELL.top.z], lago: [POND.x, -POND.z] };
  R.rotinas = GENS.filter(g => FAM_ROUT[g.id]).map(g => ({ id: g.id, v: FAM_MOVE[g.id].v, passo: FAM_MOVE[g.id].step || 0, bob: FAM_MOVE[g.id].bob || 0, voa: !!FAM_MOVE[g.id].fly, pulo: FAM_MOVE[g.id].hop || 0,
    seqs: FAM_ROUT[g.id].map(s => ({ passos: s.map(p => ({ f: p[0], s: p[1], y: p[2], acao: p[3], seg: p[4], olha: p[5] || '' })) })) }));
  // números e textos do jogo
  const cond = u => { const s = u.req.toString().replace(/\s+/g, ''), L = []; let m;
    if (u.kind === 'look') return [{ t: 'fam', id: u.gen, n: 15 }];
    return null; };
  const D = { familiares: GENS.map(g => ({ id: g.id, nome: g.name, desc: g.desc, base: g.base, mana: g.rate, atk: g.atk, cor: g.color, castelo: GEN_CASTLE[g.id] || 1 })), circulos: FLOORS, crescimento: GROW,
    inimigos: FOES.map(f => ({ id: f.id, nome: f.name, vida: f.hp, veloz: f.speed, cor: f.color, chefe: !!f.boss, voa: !!f.fly, cura: !!f.heal, chama: !!f.summon, divide: !!f.split, casca: f.armor || 1, bate: f.atk || 1, grande: f.big || 1, tiro: f.ranged ? f.ranged.kind : '', para: f.ranged ? f.ranged.stop : 0, cada: f.ranged ? f.ranged.cd : 0, dura: f.ranged ? f.ranged.dur : 0, arco: f.ranged ? f.ranged.arc : 0, mao: f.ranged ? f.ranged.hand : 0 })),
    feiticos: SPELLS.map(f => ({ id: f.id, nome: f.name, texto: f.txt, tecla: f.key, cor: SPELL_FX[f.id], icone: 'i_' + GUERRA_ICO.spell[f.id], custo: f.base, cresce: f.grow, max: f.max, recarga: f.cd, mira: !!f.aim })),
    arsenal: ARSENAL.map(a => ({ id: a.id, nome: a.name, texto: a.txt, mostra: ARM_NUM[a.id], icone: 'i_' + GUERRA_ICO.arm[a.id], cor: a.color, custo: a.base, cresce: a.grow, cada: a.per, suave: a.soft || 0, cada2: a.per2 || 0, max: a.max === Infinity ? 0 : a.max })),
    golpes: Object.entries(GOLPES).map(([id, g]) => ({ id, nome: g.nome, dura: g.dur, toques: g.toques || 0, voam: g.voa || 0, dano: g.dano, cura: g.cura || 0 })) };
  // Expansão do Castelo, Forja do Cajado e Fusão de Runas
  D.expansoes = CASTLE_LV.slice(1).map((L, i) => ({ nome: L.n, raio: L.R, custo: i ? castleCost(i + 1) : 0, itens: L.it }));
  D.forja = ['mat', 'luz', 'run'].map(k => { const T = FTRACK[k]; return { id: k, nome: T.t, efeito: T.eff, verbo: T.verb, texto: T.tip, custo: T.base, cada: k === 'mat' ? 0.3 : k === 'luz' ? FLUZ_K : FRUN_K, porcento: k === 'run', nomes: T.list.map(x => x.name), cores: T.list.map((x, i) => T.c(i)), brilhos: T.list.map(x => x.e || '#000000') }; });
  D.fusao = { vale: FUS_VAL, cores: FUS.COR.map(c => c || '#ffffff'), luzes: FUS_C3.map(c => c || '#ffffff'), icones: FUS_VAL.map((_, i) => 'i_r' + Math.max(1, i)) };
  // dificuldade da horda, relíquias, bênçãos do dia, caminhos e a Árvore Rúnica (posições já prontas para cada caminho)
  D.pactos = PACTS.map(a => ({ id: a.id, nome: a.name, texto: a.txt, icone: 'i_' + GUERRA_ICO.pact[a.id], cor: a.color, custo: a.base, cresce: a.grow, max: a.max }));
  D.reliquias = RELICS.map(r => { const m = /^(.*?)([+]?[\d.,]+%)\s*(.*)$/.exec(r.txt(1e4)), v = parseFloat(m[2].replace('+', '').replace(/\./g, '').replace(',', '.')) / 100; return { id: r.id, nome: r.name, cor: r.color, tipo: r.stat, cada: r.per, teto: v < 1e4 ? +v.toFixed(6) : 0, texto: (m[1].trim() + ' ' + m[3]).trim() }; });
  D.raridades = RARITY.map(r => ({ nome: r.name, cor: r.color, niveis: r.pts }));
  D.bencaos = BLESS.map(b => ({ nome: b.name, texto: b.txt, tipo: b.kind, vale: b.v }));
  D.caminhos = Object.keys(PATHS).map(k => ({ id: k, nome: PATHS[k].name, texto: PATHS[k].txt, cor: PATHS[k].gem, botao: PATHS[k].btn, ganha: PATH_GANHA[k].map(([i, t]) => ({ icone: 'i_' + i, texto: t })) }));
  D.marcos = MARCO_NEED.map((n, i) => ({ runas: n, tipo: MARCO_PRIZE[i] ? MARCO_PRIZE[i].k : '', vale: MARCO_PRIZE[i] ? MARCO_PRIZE[i].v : 1, texto: MARCO_PRIZE[i] ? MARCO_PRIZE[i].t : '' }));
  D.ramos = TREE_BR.map(b => { const x = BR_BONUS.find(q => q.id === b.id); return { id: b.id, nome: b.name, raiz: b.root, cor: b.bg, premio: x.t, fx: x.fx.map(([t, v]) => ({ t, v, m: '' })) }; });
  { const ES = {}; // nós de coisas que ainda não existem na versão em Unity: ES[id] = o que falta
    const raiz = id => enchBr(id) || ''; D.nos = ENCH.map(e => ({ id: e.id, nome: e.name, texto: e.txt, max: e.max, cor: e.color, icone: 'n_' + icoOf('ENCH', e) + e.color.slice(1), req: [].concat(e.req || []), custo: e.base, cresce: enchGrow(e), anel: enchRing(e.id), ramo: raiz(e.id), grande: !!e.big || e.id === 'raiz' || e.id === 'coroa', pacote: !!e.pack, caminho: e.path || '', escolha: e.choice || '', espera: ES[e.id] || '', fx: (e.fx || []).map(([t, v, m]) => ({ t, v, m: m || '' })) })); }
  D.desenhos = ['', 'luz', 'trevas'].map(c => { const g = S.path; S.path = c || null; const L = treeLayout(); S.path = g; return { caminho: c, lugares: L.list.map(e => { const p = L.xy(L.pos[e.id]); return { id: e.id, x: +(p[0] - TREE_SZ / 2).toFixed(1), y: +(p[1] - TREE_SZ / 2).toFixed(1) }; }), setores: L.sect.map(q => ({ ramo: q.b.id, a0: +q.a0.toFixed(5), a1: +q.a1.toFixed(5) })) }; });
  D.raposas = PET_ST.map(p => ({ nivel: p.lv, nome: p.name, texto: p.txt, tamanho: p.sc, caudas: p.tails, cor: p.fur }));
  // treinos do mago (o primeiro é o das Runas de Memória), melhorias dos treinos e do Toque no Compasso
  D.treinos = [{ id: 'mem', nome: 'Runas de Memória', texto: 'O cristal acende as runas. Toque nelas na mesma ordem. A cada acerto vem uma runa a mais.', icone: 'i_mana', oque: 'de mana', cor: SALAS['tre:mem'].c }].concat(TRN_IDS.map(k => ({ id: k, nome: TRN[k].name, texto: TRN[k].txt, icone: 'i_' + TRN[k].ic, oque: TRN[k].what, cor: SALAS['tre:' + k].c })));
  const melTr = (u, moeda) => ({ id: u.id, nome: u.name, texto: u.txt, icone: 'i_' + u.ic, cor: u.cor, moeda, max: u.max, custo: u.base || 0, segundos: u.sec || 0, cresce: u.grow, mostra: u.num[0], vale: Array.from({ length: u.max + 1 }, (_, l) => String(u.num[1](l))) });
  D.treinoMelhorias = TRN_UP.map(u => melTr(u, u.cur === 'mana' ? 'i_mana' : 'i_shard')); D.compassoMelhorias = CPS_UP.map(u => melTr(u, 'i_mana'));
  // jardim, pesca, constelações e tarefas do dia
  D.sementes = SEEDS.map(s => ({ id: s.id, nome: s.name, texto: s.txt, precisa: s.need, segundos: s.dur, custo: s.cost })); D.peixes = FISH.map(f => ({ id: f.id, nome: f.name, raridade: f.rar, cor: f.col, estrelas: f.st, chance: f.p, minutos: f.min, tamanho: f.sc, xp: f.xp || 0, fragmentos: f.sh || 0, producao: f.pm }));
  D.constelacoes = CONSTS.map(c => ({ id: c.id, nome: c.name, fecha: !!c.close, x: c.p.map(p => p[0]), y: c.p.map(p => p[1]) })); D.tarefas = DAILY_POOL.map(t => ({ id: t.id, texto: t.txt(t.goal), icone: 'i_' + DAILY_ART[t.id][0], cor: DAILY_ART[t.id][1], meta: t.goal }));
  // contratos do Conselho, biblioteca, caldeirão e presente do dia
  D.contratos = CONTR.map(k => ({ id: k.id, texto: k.id === 'mana' ? 'Junte {n} de mana' : k.txt('{n}'), meta: k.id === 'mana' ? 0 : k.goal(), minutos: k.min, premio: k.rw }));
  D.livros = RES.map(r => ({ id: r.id, nome: r.name, texto: r.d, efeito: r.txt(1).replace(/\d+/, '{n}'), cada: +/\d+/.exec(r.txt(1))[0], custo: r.base, segundos: r.t, icone: 'i_' + RES_ART[r.id][0], cor: RES_ART[r.id][1] }));
  D.elixires = ALQ.map(k => ({ id: k.id, nome: k.name, texto: k.txt, minutos: k.min, cor: k.c, fundo: ALQ_COR[k.id] }));
  { const g = S; S = fresh(); UPV++; D.presentes = GIFTS.map(x => { const r = x.f(1); return { texto: x.t, icones: x.ic.map(i => 'i_' + (i === 'rune' ? 'r1' : i)), bau: !!x.bau, segundos: r.mana ? Math.round(r.mana / (mps() + mpc())) : 0, fragmentos: r.shards ? r.shards / 2 : 0, raposa: !!r.xp, runas: r.runes || 0 }; }); S = g; UPV++; }
  // cosméticos (só visual) e ofertas do Mercador Viajante
  { const CONTA = { rubi: ['despertares', 1], druida: ['afinidade', 10], fervor: ['erupcoes', 25], meianoite: ['recorde', 20], aurora: ['luz', 1], eclipse: ['trevas', 1], estelar: ['conquistas', 60], mestre: ['despertares', 10], foliao: ['carnaval', 30], primavera: ['pascoa', 30], arraial: ['saojoao', 15], abobora: ['bruxas', 30], velhinho: ['natal', 30], alvorada: ['fortaleza', 5], provas: ['desafios', 6], celeste: ['estrelas', 12],
      laco: ['refeicoes', 10], gorro: ['neve', 1], flores: ['colheitas', 20], cachecol: ['peixes', 20], chapeu: ['raposa', 25], coroa: ['coroa', 25], penas: ['carnaval', 15], coelho: ['pascoa', 15], palha: ['saojoao', 8], morcego: ['bruxas', 15], rena: ['natal', 15],
      neve: ['recorde', 10], cristal: ['refeicoes', 30], brasa: ['erupcoes', 50], sombra: ['abates', 2000], flor: ['bolhas', 40], dourada: ['raposa', 50] };
    D.cosmeticos = ['mage', 'pet', 'hat'].flatMap((t, i) => SKINS[t].map(k => { const c = t === 'pet' && k.id === 'celeste' ? ['estrelas', 6] : k.req ? CONTA[k.id] : ['', 0]; return { id: k.id, tipo: i, nome: k.name, meta: k.rt || '', conta: c[0], n: c[1], festa: COS_FESTAS.includes(k.fest), placa: cosCor(t, k), cores: t === 'mage' ? k.c : t === 'hat' ? k.col : k.c ? ['fur', 'cream', 'dark', 'sock', 'glow'].map(q => k.c[q]) : [] }; }));
    D.ofertas = merOffers().map(o => ({ id: o.id, nome: o.name, texto: o.txt, rara: !!o.rare })); D.falas = [MER_FALA.oi, ...MER_FALA.vendeu, MER_FALA.fim]; }
  D.festas = FESTAS.map(f => ({ id: f.id, nome: f.nome, um: f.um, meta: f.meta, metade: f.metade, item: f.item, cor: f.cor[0], brilho: f.glow, como: f.como }));
  // Desafios do Despertar e Céu do Arquimago
  D.desafios = DES.map(d => ({ id: d.id, nome: d.nome, regra: d.regra, meta: d.meta, auto: !!d.auto, premio: d.premio, texto: d.ptx, cor: d.cor[0] }));
  { const conta = m => { const t = m[0]; return /horda \d/.test(t) ? 'horda' : /Desafios/.test(t) ? 'desafios' : /golpes/.test(t) ? 'golpes' : /vilarejos/.test(t) ? 'vilas' : /Fortaleza/.test(t) ? 'fortaleza' : /Derrote/.test(t) ? 'abates' : (() => { throw new Error('missão ' + t); })(); }; D.estrelas = CEU.map(c => ({ nome: c.nome, runas: c.need, tipo: c.k, vale: c.v, texto: c.t, x: c.x, y: c.y, missao: c.m ? c.m[0] : '', conta: c.m ? conta(c.m) : '', n: c.m ? c.m[2] : 0 })); D.linhasDoCeu = CEU_LIN.flat(); }
  // Reino Vivo
  D.vilas = VILAS.map(V => ({ id: V.id, nome: V.nome, cor: V.cor[0], brilho: V.glow, manda: V.manda, traz: V.traz, obra: V.obra })); D.pedidos = PEDIDOS.map(p => ({ id: p.id, n: p.n, texto: p.txt }));
  D.reinos = REINOS.map(k => ({ id: k.id, nome: k.nome, cor: k.cor[0], brilho: k.glow, pedido: k.ped, n: k.q, missoes: [1, 2, 3, 4, 5].map(c => k.txt(k.q * c)), ajudas: [0, 1, 2, 3, 4, 5].map(c => k.ajuda(c)) }));
  D.viagens = EXPS.map(e => ({ id: e.id, nome: e.name, minutos: e.min, nivel: e.lv, cor: EXP_COR[e.id] }));
  // cada condição é achada testando o próprio jogo: um estado cheio que cumpre tudo, e depois cada número baixado até a condição quebrar
  const CONTAS_OK = ['bestWave', 'serie', 'trolls', 'gosmas', 'sinfonias', 'kills', 'lichs', 'bloodWins', 'bestCombo', 'waves', 'discharges', 'cometsCaught', 'rains', 'compassos', 'constTotal', 'dailySets', 'cargas', 'rajadas', 'transbordos', 'centelhas', 'erupcoes', 'focoMax', 'afinidade', 'merBought', 'duels', 'xmasTotal'], guarda = S, cheio0 = () => { const s = fresh(); s.lifeMana = s.allTimeMana = 1e300; s.totalClicks = 1e9; GENS.forEach(g => s.gens[g.id] = 1e6); for (const k of CONTAS_OK) s[k] = 1e6; SPELLS.forEach(f => s.spells[f.id] = 10); s.mem = { n: 1e6, best: 1e6 }; s.trn = Object.fromEntries(Object.keys(TRN_UPS).map(k => [k, { lv: 6 }])); s.pet = { xp: 25e4, fed: 1e6, trips: 1e6, meals: 5 }; s.garden = { plots: [], harv: 1e6, buff: 0, kinds: {} }; s.well = { next: 0, n: 1e6, wish: 0 }; s.fish = Object.fromEntries(FISH.map(f => [f.id, 1e6])); s.contr = { done: 1e6 }; s.alq = { brews: 1e6, act: {}, inv: {} }; s.res = { done: 1e6, lv: {} }; s.marco = 10; s.forja = 6; s.fus = { g: [], n: 1e6, best: 8 }; s.ench = Object.fromEntries(ENCH.map(e => [e.id, e.max])); return s; };
  const busca = (ok, lo, hi) => { while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); ok(m) ? hi = m : lo = m; } return hi; };
  D.melhorias = []; D.fora = [];
  for (const u of UPGRADES) { if (!['click', 'swarm', 'pair', 'gen', 'look', 'global', 'reso', 'dmg', 'wallx', 'lootx', 'awayloot', 'spellup', 'chain', 'sinf', 'serie', 'bossdmg', 'armorclick', 'gosma', 'combo', 'wave', 'disc', 'vigil', 'pday', 'pchoir', 'paegis', 'pnight', 'psouls', 'comet', 'cometlen', 'cometpow', 'rain', 'pet', 'exp', 'porb', 'pcomet', 'pfire', 'paway', 'ritmo', 'mem', 'trnesf', 'trndur', 'gar', 'fish', 'well', 'cst', 'dailyx', 'fishrare', 'fishfreq', 'fishair', 'fishmana', 'fishduo', 'fishxp', 'fishsh', 'carga', 'rajada', 'afin', 'trans', 'cent', 'foco', 'fervor', 'contr', 'alq', 'lib', 'forja', 'fus', 'merchant', 'duel', 'xmas'].includes(u.kind)) { D.fora.push(u.id); continue; }
    const cheio = () => { const s = cheio0(); s.path = u.path || null; return s; }, testa = s => { S = s; try { return !!u.req(s); } catch (e) { return false; } }, c = [], z = fresh();
    if (!testa(cheio()) || testa(fresh())) { D.fora.push(u.id); continue; }
    { const s = cheio(); s.totalClicks = 0; if (!testa(s)) c.push({ t: 'toques', id: '', n: busca(n => { s.totalClicks = n; return testa(s); }, 0, 1e9) }); }
    if (u.path) c.push({ t: 'caminho', id: u.path, n: 1 });
    if (u.pack) c.push({ t: 'no', id: u.pack, n: 1 });
    for (const g of GENS) { const s = cheio(); s.gens[g.id] = 0; if (!testa(s)) c.push({ t: 'fam', id: g.id, n: busca(n => { s.gens[g.id] = n; return testa(s); }, 0, 1e6) }); }
    for (const k of CONTAS_OK) { const s = cheio(); s[k] = 0; if (!testa(s)) c.push({ t: k, id: '', n: busca(n => { s[k] = n; return testa(s); }, 0, 1e6) }); }
    { const s = cheio(); s.pet.xp = 0; if (!testa(s)) c.push({ t: 'raposa', id: '', n: busca(n => { s.pet.xp = 25 * n * n; return testa(s); }, 0, 100) }); }
    for (const k in TRN_UPS) { const s = cheio(); s.trn[k].lv = 1; if (!testa(s)) c.push({ t: 'treino', id: k, n: busca(n => { s.trn[k].lv = n; return testa(s); }, 1, 6) }); }
    for (const [k, t] of [['n', 'memorias'], ['best', 'memoriaRecorde']]) { const s = cheio(); s.mem[k] = 0; if (!testa(s)) c.push({ t, id: '', n: busca(n => { s.mem[k] = n; return testa(s); }, 0, 1e6) }); }
    for (const [k, t] of [['fed', 'refeicoes'], ['trips', 'viagens']]) { const s = cheio(); s.pet[k] = 0; if (!testa(s)) c.push({ t, id: '', n: busca(n => { s.pet[k] = n; return testa(s); }, 0, 1e6) }); }
    for (const [t, põe] of [['colheitas', (s, n) => s.garden.harv = n], ['moedas', (s, n) => s.well.n = n], ['peixes', (s, n) => s.fish = { lume: n }], ['contratos', (s, n) => s.contr.done = n], ['elixires', (s, n) => s.alq.brews = n], ['estudos', (s, n) => s.res.done = n], ['forja', (s, n) => s.forja = n], ['fusoes', (s, n) => s.fus.n = n]]) { if (t === 'peixes' && u.fish) continue; const s = cheio(); põe(s, 0); if (!testa(s)) c.push({ t, id: '', n: busca(n => { põe(s, n); return testa(s); }, 0, 1e6) }); }
    for (const f of FISH) { const s = cheio(); s.fish[f.id] = 0; if (!testa(s)) c.push({ t: 'peixe', id: f.id, n: busca(n => { s.fish[f.id] = n; return testa(s); }, 0, 1e6) }); }
    for (const f of SPELLS) { const s = cheio(); s.spells[f.id] = 0; if (!testa(s)) c.push({ t: 'feitico', id: f.id, n: busca(n => { s.spells[f.id] = n; return testa(s); }, 0, 10) }); }
    { const s = cheio(); s.lifeMana = 0; if (!testa(s)) { let lo = 0, hi = 300; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; s.lifeMana = Math.pow(10, m); testa(s) ? hi = m : lo = m; } const v = Math.pow(10, hi); let circ = -1; for (let f = 1; f < 200; f++) if (Math.abs(Math.log10(floorReq(f)) - hi) < 1e-6) circ = f; c.push(circ > 0 ? { t: 'circulo', id: '', n: circ } : { t: 'mana', id: '', n: +v.toPrecision(6) }); } }
    S = fresh(); const custo0 = u.cost; S.lifeMana = floorReq(200); const custo30 = u.cost;
    D.melhorias.push({ id: u.id, nome: u.name, desc: u.desc, req: u.reqText || '', tipo: u.kind, mult: u.mult || 0, soma: u.add || 0, chances: u.fr || [], gens: u.gens || (u.gen ? [u.gen] : []), custo: custo0, sobe: custo30 !== custo0, caminho: u.path || '', cond: c }); }
  S = guarda;
  // retratos dos familiares e ícones já prontos
  const ico = {}; document.querySelectorAll('#famList .item, #famList > *').forEach((el, i) => { const im = el.querySelector('img'); if (im && GENS[i]) ico['fam_' + GENS[i].id] = im.src; });
  for (const k in ICO3D_IMG) ico['i_' + k] = ICO3D_IMG[k];
  const hint = document.getElementById('hint').style, urlDe = v => (/url\("?(data:[^")]+)/.exec(v) || [])[1]; for (const k of ['placa', 'sangue']) { const v = urlDe(hint.getPropertyValue('--h-' + k)); if (v) ico['b_' + k] = v; }
  const esc = document.getElementById('wallBox').style; for (const k of ['cheio', 'meio', 'fraco']) { const v = urlDe(esc.getPropertyValue('--e-' + k)); if (v) ico['b_escudo_' + k] = v; }
  document.querySelectorAll('[data-wv="spells"] image[href], [data-wv="arm"] image[href]').forEach(im => { const v = im.getAttribute('href'), k = im.closest('[data-wv]').dataset.wv; if (!ico['b_carta_' + k]) ico['b_carta_' + k] = v; });
  ico.b_chefe = foeThumb(FOES[3]); ico.b_lich = foeThumb(FOES[7]); FOES.forEach(f => ico['b_foe_' + f.id] = foeThumb(f)); RELICS.forEach(r => ico['b_rel_' + r.id] = COL_IMG['r:' + r.id]); for (const k of ['luz', 'trevas']) ico['b_caminho_' + k] = caminhoFoto(k);
  for (const e of ENCH) { const k = 'n_' + icoOf('ENCH', e) + e.color.slice(1); if (ico[k]) continue; const c = document.createElement('canvas'); c.width = c.height = 64; drawIcon(c, icoOf('ENCH', e), e.color); ico[k] = c.toDataURL('image/png'); }
  for (const k in GOLPE_SVG) { const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(GOLPE_SVG[k].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" ')); await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 160; c.getContext('2d').drawImage(im, 0, 0, 160, 160); ico['b_' + k] = c.toDataURL('image/png'); }
  await artesBonus(); for (const [k, n] of [['furia', 'furia'], ['chuva', 'chuva'], ['cabeca', 'cometa'], ['caudaA', 'cauda1'], ['caudaB', 'cauda2'], ['pocao', 'pocao']]) ico['b_bonus_' + n] = BONUSF[k]; // placas dos bônus e o cometa
  { const vira = async (src) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/png'); }, acha = h => (/src="([^"]+)"/.exec(h) || [])[1];
    for (let st = 0; st < PET_ST.length; st++) ico['b_raposa_' + st] = await vira(acha(petFoto(st))); await artesAtividades(); for (const e of EXPS) ico['b_viagem_' + e.id] = await vira(AT_IMG['ex_' + e.id]);
    for (const k of ['daily', 'gar', 'terra', 'broto', 'pl_luz', 'pl_cogu', 'pl_estrela', 'pl_lirio', 'contr', ...RES.map(r => 'lv_' + r.id), ...ALQ.map(q => 'fr_' + q.id)]) ico['b_at_' + k] = await vira(AT_IMG[k]); { const im = new Image(); im.src = bauFoto(); await im.decode(); const n = im.naturalHeight; for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(im, i * n, 0, n, n, 0, 0, 256, 256); ico['b_bau_' + i] = c.toDataURL('image/png'); } } for (const f of FISH) ico['b_peixe_' + f.id] = await vira(castFoto('peixe:' + f.id)); for (const t of D.tarefas) if (!ico[t.icone]) console.log('sem ícone', t.icone); }
  { await artesTreinos(); for (const k in TR_IMG) ico['b_tre_' + k] = TR_IMG[k]; await artesJogos(); for (const k in TJ) ico['b_tj_' + k] = TJ[k].src; } // retratos dos treinos e as figuras dos joguinhos
  { // fotos do cajado (material x runas) e do castelo de cada tamanho
    const menor = async (src, w, h) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); return c.toDataURL('image/png'); };
    for (let m = 0; m <= 6; m++) for (let q = 0; q <= 6; q++) ico[`b_cajado_${m}_${q}`] = await menor(cajadoFoto(m, q), 180, 450); for (const k of [1, 2, 3, 4, 5, 'torre', 'patio', 'jardim', 'poco', 'lago']) { const im = new Image(); im.src = castFoto(k); await im.decode(); console.log(k, im.naturalWidth, im.naturalHeight); ico['b_cast_' + k] = await menor(im.src, im.naturalWidth, im.naturalHeight); } }
  { // cosméticos: cada roupa vestida, o ateliê e a tenda do mercador com as ofertas
    const menor = async (src, w, h, q) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); return c.toDataURL(q ? 'image/jpeg' : 'image/png', 0.92); };
    await artesCosmeticos(); S.pet = Object.assign({}, S.pet, { xp: 25 * PET_ST[3].lv * PET_ST[3].lv }); UPV++; if (!thumbInit()) throw new Error('sem fotos'); for (const c of D.cosmeticos) { const t = ['mage', 'pet', 'hat'][c.tipo]; ico[`b_cos_${c.tipo}_${c.id}`] = await menor(cosTira(t + ':' + c.id), 320, c.tipo ? 320 : 360); }
    { const im = new Image(); im.src = ARTE_ATELIE; await im.decode(); ico.b_atelie = await menor(ARTE_ATELIE, im.naturalWidth, im.naturalHeight); console.log('ateliê', im.naturalWidth, im.naturalHeight); } await artesMercador(); for (const k of ['fundo', 'corpo', 'olhos', 'braco', 'balcao']) ico['b_mer_' + k] = await menor(MER_IMG[k], 1200, 420, k === 'fundo'); for (const o of D.ofertas) ico['b_of_' + o.id] = await menor(MER_IMG[o.id], 256, 256); }
  { // fotos dos lugares do Reino Vivo, de cada nível
    const L = [...VILAS.flatMap(V => [0, 1, 2, 3, 4, 5].map(n => `vila.${V.id}.${n}`)), ...REINOS.flatMap(k => [0, 1, 2, 3, 4, 5].map(n => `praca.${k.id}.${n}`)), ...[0, 1, 2, 3, 4, 5].map(n => `fort.x.${n}`)];
    for (const k of L) { delete AT_IMG[k]; atFoto(k); await atFila; if (!AT_IMG[k]) { console.log('sem foto', k); continue; } const im = new Image(); im.src = AT_IMG[k]; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); ico['b_' + k.replace('.x.', '.').replace(/\./g, '_')] = c.toDataURL('image/png'); } }
  { // fotos das festas
    for (const f of FESTAS) { let v = AT_IMG.fe_natal; if (f.id !== 'natal') { const k = 'festa.' + f.id; delete AT_IMG[k]; atFoto(k); await atFila; v = AT_IMG[k]; } if (!v) { console.log('sem foto', f.id); continue; } const im = new Image(); im.src = v; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); ico['b_festa_' + f.id] = c.toDataURL('image/png'); } }
  { await artesDespertar(); const vira = async src => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/png'); }; for (const k in AW_IMG) ico['b_aw_' + k] = await vira(AW_IMG[k]); console.log('despertar', Object.keys(AW_IMG).join()); if (ARTE_DESPERTAR) ico.b_camara = await vira(ARTE_DESPERTAR); if (COL_IMG.trofeu) ico.b_trofeu = await vira(COL_IMG.trofeu); else console.log('sem troféu'); }
  const bin = new Uint8Array(tam); let o = 0; for (const u of partes) { bin.set(u, o); o += u.length; }
  let b = ''; for (let i = 0; i < bin.length; i += 32768) b += String.fromCharCode(...bin.subarray(i, i + 32768));
  return { R, D, texArq, arte, ico, bin: btoa(b) };
};
(async () => {
  const save = { v: 3, eco253: 1, bal282: 1, castle: 5, intro: 1, lifeMana: 1e15, allTimeMana: 1e15, mana: 1e15, gens: Object.fromEntries(GENS.map(k => [k, 2])), upgrades: {}, abas: { tudo: 1, a: {}, v: {} } };
  const { browser, sim } = await abrir(save); const r = await sim(naPagina); await browser.close();
  for (const d of ['Texturas', 'Icones', 'Efeitos']) fs.mkdirSync(path.join(RES, d), { recursive: true });
  const soDados = process.argv[2] === 'dados'; // só números, textos e ícones
  const j = Buffer.from(JSON.stringify(r.R)), n = Buffer.alloc(4), folga = Buffer.alloc((4 - (j.length % 4)) % 4, 32); n.writeInt32LE(j.length + folga.length);
  if (!soDados) fs.writeFileSync(path.join(RES, 'cena.bytes'), Buffer.concat([n, j, folga, Buffer.from(r.bin, 'base64')])); fs.writeFileSync(path.join(RES, 'dados.json'), JSON.stringify(r.D, null, 1));
  const png = (dir, L) => { for (const k in L) { const m = /^data:image\/(\w+);base64,(.*)$/.exec(L[k]); if (m) fs.writeFileSync(path.join(RES, dir, k + '.' + m[1]), Buffer.from(m[2], 'base64')); else console.log('sem imagem:', k, String(L[k]).slice(0, 40)); } };
  if (!soDados) { png('Texturas', r.texArq); png('Efeitos', r.arte); } png('Icones', r.ico);
  console.log(`formas ${r.R.formas.length}, pontos ${r.R.formas.reduce((t, f) => t + f.nv, 0)}, nós ${r.R.nos.length}, materiais ${r.R.mats.length}, texturas ${r.R.texs.length}, animações ${r.R.animes.length}; melhorias ${r.D.melhorias.length}, fora ${r.D.fora.length}`);
})().catch(e => { console.error(e); process.exit(1); });
