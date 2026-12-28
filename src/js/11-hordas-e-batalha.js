/* ================= HORDAS ================= */
const BOLT = THREEOK ? { geo: new THREE.SphereGeometry(0.5, 10, 8), mat: new THREE.MeshBasicMaterial({ color: '#ffffff' }), burstT: 0 } : {};
// os raios seguem a cor do cristal do mago (pedido do Vander): azul sem escolha, amarelo na Aurora, roxo no Eclipse
const BOLT_COR = { nenhum: { clara: '#d4f8ff', cor: '#1fc4ff', brilho: '31,180,255', faisca: '#8fe6ff' }, luz: { clara: '#fff3b0', cor: '#ffbf10', brilho: '255,200,30', faisca: '#ffe08a' }, trevas: { clara: '#ecd4ff', cor: '#9a3cff', brilho: '160,80,255', faisca: '#d48cff' } };
const boltCor = () => BOLT_COR[S.path] || BOLT_COR.nenhum;
function boltMats() {
  const k = BOLT_COR[S.path] ? S.path : 'nenhum', C = BOLT_COR[k], M = BOLT.porCor || (BOLT.porCor = {}); if (M[k]) return M[k];
  const brilho = (a, b, op) => new THREE.SpriteMaterial({ map: spriteTex(a, b), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op });
  // orbe de desenho: miolo branco, a cor do caminho por fora e contorno preto (aparece bem em cima da grama)
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(26, 26, 2, 32, 32, 26); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, C.clara); gr.addColorStop(1, C.cor);
  g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fillStyle = gr; g.fill(); g.lineWidth = 5; g.strokeStyle = '#05060c'; g.stroke();
  const t = new THREE.CanvasTexture(c); t.userData.keep = true;
  // v259 (pedido do Vander): a magia que a torre lança nos monstros ficou maior, com rastro de 3 brilhos e um clarão quando acerta
  return M[k] = { spr: brilho(`rgba(${C.brilho},1)`, `rgba(${C.brilho},.55)`, 1), trail: brilho(`rgba(${C.brilho},.9)`, `rgba(${C.brilho},.3)`, 0.7), orb: new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }) };
}
function boltMesh() {
  const P = boltMats(), m = new THREE.Mesh(BOLT.geo, BOLT.mat), g = new THREE.Sprite(P.spr); g.scale.set(8, 8, 1); m.add(g);
  const o = new THREE.Sprite(P.orb); o.scale.set(3.4, 3.4, 1); o.renderOrder = 25; m.add(o); boltLayer.add(m);
  m.userData.tr = [0.75, 0.55, 0.38].map(k => { const t = new THREE.Sprite(P.trail); t.scale.set(6.5 * k, 6.5 * k, 1); boltLayer.add(t); return t; }); return m;
}
function boltDrop(b) { if (!b.m) return; boltLayer.remove(b.m); b.m.userData.tr.forEach(t => boltLayer.remove(t)); }
const H_ = { active: false, enemies: [], toSpawn: [], a0: 0, hitSum: 0, hitT: 0, killed: 0, total: 0, shotT: 0, bolts: [], shots: [] };
function startHorde() {
  if (H_.active || !hordesOpen()) return;
  const n = S.wave; const cnt = waveCount(n) + 2 * pactLvl('multidao'); const q = [];
  const pool = n < 3 ? [0] : n < 6 ? [0, 1] : n < 9 ? [0, 1, 2] : n < 14 ? [0, 1, 2, 4, 4] : n < 19 ? [0, 1, 2, 4, 4, 5] : n < 30 ? [0, 1, 2, 4, 4, 5, 6] : [0, 1, 2, 4, 4, 5, 6, 8];
  if (n >= 7) pool.push(9); if (n >= 12) pool.push(10); if (n >= 24) pool.push(11); // v98: arqueiros, bruxas e ogros atiram de longe
  for (let i = 0; i < cnt; i++) q.push(FOES[pool[Math.floor(Math.random() * pool.length)]]);
  if (n % 5 === 0) q.push(n % 25 === 0 ? FOES[7] : FOES[3]); // a cada 25 hordas vem o Lich
  Object.assign(H_, { active: true, enemies: [], toSpawn: q, a0: Math.random() * 6.28, hitSum: 0, hitT: 0, killed: 0, total: q.length, bolts: [], shots: [], dur: 0, folego: false });
  if (S.bestWave < 19 && q.some(f => f.armor)) setTimeout(() => toast('Chegaram Trolls de Pedra! A casca deles corta pela metade os tiros da torre, mas toques e feitiços acertam com força total.', 6000), 9000);
  if (S.bestWave < 30 && q.some(f => f.split)) setTimeout(() => toast('Gosmas Arcanas (verdes) chegaram: ao serem derrotadas, cada uma se divide em duas gosminhas!', 6000), 7000);
  if (S.bestWave < 7 && q.some(f => f.id === 'arqueiro')) setTimeout(() => toast('Goblins Arqueiros chegaram: eles param longe e atiram flechas no escudo. Toque neles para derrubá-los!', 6000), 6000);
  if (S.bestWave < 12 && q.some(f => f.id === 'bruxa')) setTimeout(() => toast('Bruxas do Pântano chegaram: lançam orbes de veneno de longe, que tiram muito escudo.', 6000), 8000);
  if (S.bestWave < 24 && q.some(f => f.id === 'ogro')) setTimeout(() => toast('Ogros Arremessadores chegaram: jogam pedras enormes por cima da floresta. Derrube-os antes que o escudo rache!', 6000), 10000);
  if (S.bestWave < 14 && q.some(f => f.heal)) setTimeout(() => toast('Cuidado: os Xamãs da Névoa (verdes) curam os inimigos por perto. Derrote-os primeiro!', 5000), 5000);
  wall = wallMax(); SND.play('hordaChega'); SND.mood('horda'); bloodRoll();
  if (!BLOOD.on) toast(`A noite caiu. A horda ${n} (nível ${hordeLvl()}) sai da floresta! A mana para de fluir até o amanhecer.`, 4500);
}
// v162: Lua de Sangue: às vezes (15%, garantida depois de 8 noites sem) a lua fica vermelha: inimigos +30% de vida, Fragmentos ×2 e a cena toda avermelha
const BLOOD = { on: false, k: 0, sky: THREEOK ? new THREE.Color('#5a0e1c') : null, light: THREEOK ? new THREE.Color('#ff5a4a') : null };
function bloodRoll() {
  BLOOD.on = false; if (S.bestWave < 4) return;
  if (Math.random() < 0.15 || (S.bloodPity || 0) >= 8 || BLOOD.force) { BLOOD.on = true; S.bloodPity = 0; S.bloods = (S.bloods || 0) + 1; BLOOD.force = false;
    toast(`Lua de Sangue! A horda ${S.wave} vem mais forte (+30% de vida), mas cada inimigo deixa o dobro de Fragmentos.`, 6000); SND.play('chefe');
    const B = $('circBanner'); $('circN').textContent = 'Lua de Sangue'; $('circName').textContent = 'Inimigos +30% de vida · Fragmentos ×2'; B.classList.add('blood'); B.hidden = false; B.classList.remove('go'); void B.offsetWidth; B.classList.add('go'); clearTimeout(B._t); B._t = setTimeout(() => { B.hidden = true; B.classList.remove('blood'); }, 3600);
  } else S.bloodPity = (S.bloodPity || 0) + 1;
}
function bloodEnd(won) { if (BLOOD.on && won) { S.bloodWins = (S.bloodWins || 0) + 1; setTimeout(() => toast(`Você venceu a Lua de Sangue! (${S.bloodWins} no total)`, 4000), 1500); } BLOOD.on = false; }
function spawnFoe(f, ang = Math.random() * Math.PI * 2, d = 1) {
  const hp = waveHp(hordeLvl()) * f.hp * pactMul.hp() * (f.boss ? 1 + 0.6 * pactLvl('coroa') : 1) * (BLOOD.on ? 1.3 : 1);
  const e = { f, hp, max: hp, d, ang, bob: Math.random() * 6, hit: 0, atkT: 0, born: 0, pend: 0 };
  if (THREEOK) {
    e.m = foeModel(f.id); { const p = foePos(e); burst3(p.setY(0.8), f.boss ? 26 : 6, '#8a7a5a'); }
    e.el = document.createElement('div'); e.el.className = 'fbar' + (f.boss ? ' boss' : ''); e.el.innerHTML = '<i></i>'; $('foeBars').appendChild(e.el);
  }
  H_.enemies.push(e);
}
// v279 (pedido do Vander): a horda inteira sai da mata de uma vez, em roda em volta do castelo. São 6 por quadro (0,2 s no total) para a tela não engasgar.
const SPAWN_FRAME = 6;
function spawnWave() {
  for (let k = 0; k < SPAWN_FRAME && H_.toSpawn.length; k++) {
    const i = H_.total - H_.toSpawn.length, step = Math.PI * 2 / H_.total;
    spawnFoe(H_.toSpawn.shift(), H_.a0 + (i + (Math.random() - 0.5) * 0.7) * step, 1 + Math.random() * 0.08);
  }
}
/* v279: desenho da horda em lote. Com todos os inimigos juntos, desenhar peça por peça daria ~2.000 desenhos por quadro.
   Cada tipo de inimigo vira poucas malhas (as peças paradas juntas, com a cor no vértice; as que mexem, separadas), e cada malha desenha todos os inimigos
   daquele tipo de uma vez. O modelo original continua existindo, invisível, só para as animações calcularem as posições. */
const FBAT = { g: null, kits: {}, pool: {}, mark: null, MAX: 96, mats: null };
function foeBuild(id) { const m = FOE_MODELS[id](); if (FBAT.fant && FESTA_ARTE) FESTA_ARTE.bruxas.fantasia(id, m); return m; } // v286: no Dia das Bruxas alguns vêm fantasiados
function foeReset(fant) { // joga fora os modelos guardados para refazer com (ou sem) fantasia; só entre uma horda e outra
  for (const id in FBAT.kits) for (const p of FBAT.kits[id].parts) { FBAT.g.remove(p.im); if (p.hull) { FBAT.g.remove(p.hull); p.hull.geometry.dispose(); p.hull.dispose(); } p.im.geometry.dispose(); p.im.dispose(); }
  for (const id in FBAT.pool) FBAT.pool[id].forEach(disposeTree); FBAT.kits = {}; FBAT.pool = {}; FBAT.fant = fant;
}
function foeNodes(m) { const L = []; m.traverse(n => L.push(n)); return L; }
function foeMovers(id) { // quais peças as animações mexem: roda as animações numa cópia e compara
  const m = foeBuild(id), L = foeNodes(m), u = m.userData, sig = n => [...n.position.toArray(), n.rotation.x, n.rotation.y, n.rotation.z, ...n.scale.toArray(), n.visible].join();
  const base = L.map(sig), mv = new Set([0]), chk = () => L.forEach((n, i) => { if (sig(n) !== base[i]) mv.add(i); });
  if (u.walk) for (const t of [0.13, 0.37, 0.71, 1.9]) { u.walk(t); chk(); }
  if (u.shoot) for (const k of [0, 0.2, 0.5, 0.9]) { u.shoot(k, 0.37); chk(); }
  if (u.swing) mv.add(L.indexOf(u.swing));
  disposeTree(m); return mv;
}
function foeKit(id) {
  if (FBAT.kits[id]) return FBAT.kits[id];
  if (!FBAT.g) {
    FBAT.g = new THREE.Group(); scene.add(FBAT.g);
    FBAT.mats = { toon: toonMat({ color: '#ffffff', vertexColors: true }), dupla: toonMat({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide }), brilho: new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true }) }; FBAT.mats.rosto = FBAT.mats.brilho; // rosto: igual ao brilho, mas sem contorno
    for (const k in FBAT.mats) FBAT.mats[k].userData.keep = true;
  }
  const mv = foeMovers(id), m = foeBuild(id), L = foeNodes(m), by = new Map(), inv = new THREE.Matrix4(), rel = new THREE.Matrix4(), c = new THREE.Color();
  m.position.set(0, 0, 0); m.scale.setScalar(1); m.updateMatrixWorld(true);
  L.forEach((n, i) => {
    if (!n.isMesh) return; let a = n; while (!mv.has(L.indexOf(a))) a = a.parent; // a peça que mexe mais próxima (ou o corpo)
    const mt = n.material, em = mt.emissive && mt.emissive.getHex() !== 0, kind = n.userData.noOutline ? 'rosto' : em || mt.isMeshBasicMaterial ? 'brilho' : mt.side === THREE.DoubleSide ? 'dupla' : 'toon', key = L.indexOf(a) + '|' + kind;
    const q = n.geometry.index ? n.geometry.toNonIndexed() : n.geometry.clone(); rel.copy(inv.copy(a.matrixWorld).invert()).multiply(n.matrixWorld); q.applyMatrix4(rel);
    c.copy(mt.color); if (em) { const k = mt.emissiveIntensity; c.setRGB(Math.min(1, c.r * 0.7 + mt.emissive.r * k), Math.min(1, c.g * 0.7 + mt.emissive.g * k), Math.min(1, c.b * 0.7 + mt.emissive.b * k)); }
    const N = q.attributes.normal, C = new Float32Array(N.count * 3), V = mt.vertexColors ? q.attributes.color : null; // modelo do Blender: a cor já vem em cada ponto
    for (let v = 0; v < N.count; v++) { C[v * 3] = c.r * (V ? V.getX(v) : 1); C[v * 3 + 1] = c.g * (V ? V.getY(v) : 1); C[v * 3 + 2] = c.b * (V ? V.getZ(v) : 1); }
    if (!by.has(key)) by.set(key, { i: L.indexOf(a), kind, list: [] }); by.get(key).list.push({ q, C });
  });
  const parts = [...by.values()].map(({ i, kind, list }) => {
    const n = list.reduce((t, x) => t + x.C.length, 0), P = new Float32Array(n), N = new Float32Array(n), C = new Float32Array(n); let o = 0;
    for (const x of list) { P.set(x.q.attributes.position.array, o); N.set(x.q.attributes.normal.array, o); C.set(x.C, o); o += x.C.length; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.userData.keep = true;
    const im = new THREE.InstancedMesh(geo, FBAT.mats[kind], FBAT.MAX); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; FBAT.g.add(im);
    let hull = null; if (kind !== 'dupla' && kind !== 'rosto') { hull = new THREE.InstancedMesh(hullGeo(geo), outlineMat(), FBAT.MAX); hull.instanceMatrix = im.instanceMatrix; hull.frustumCulled = false; hull.count = 0; hull.userData.isHull = true; FBAT.g.add(hull); }
    return { i, im, hull, n: 0 };
  });
  disposeTree(m); return FBAT.kits[id] = { parts };
}
function foeModel(id) { // modelo que só anima (as peças não são desenhadas; os brilhos em volta dos chefes e da bruxa são); quem morre volta para a reserva
  foeKit(id); let m = (FBAT.pool[id] || (FBAT.pool[id] = [])).pop();
  if (!m) { m = foeBuild(id); m.userData.id = id; m.userData.nodes = foeNodes(m); m.traverse(n => { if (n.isMesh) n.layers.disableAll(); }); }
  m.rotation.set(0, 0, 0); m.scale.setScalar(0.001); foeLayer.add(m); return m;
}
function foeRelease(m) { foeLayer.remove(m); FBAT.pool[m.userData.id].push(m); }
// marca brilhante no chão embaixo de cada inimigo, para achá-los fácil vista de cima (uma malha só para todos)
const _mkM = THREEOK ? new THREE.Matrix4() : null, _mkL = THREEOK ? new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, 0.08, 0) : null, _mkS = THREEOK ? new THREE.Matrix4() : null, _mkC = THREEOK ? new THREE.Color() : null;
function foeMarks() {
  if (FBAT.mark) return FBAT.mark;
  const g = new THREE.CircleGeometry(1, 24), mt = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }); g.userData.keep = mt.userData.keep = true;
  const m = new THREE.InstancedMesh(g, mt, FBAT.MAX); m.frustumCulled = false; m.renderOrder = 2; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, _mkC.set('#ffffff')); m.instanceColor.setUsage(THREE.DynamicDrawUsage); FBAT.g.add(m); return FBAT.mark = m;
}
function foeDraw() { // uma vez por quadro, logo antes de desenhar a cena
  if (!FBAT.g) return; const any = H_.enemies.length > 0 || DYING.length > 0; FBAT.g.visible = any; if (!any) return;
  for (const id in FBAT.kits) for (const p of FBAT.kits[id].parts) p.n = 0;
  const M = foeMarks(); let mk = 0;
  const put = (m, f) => {
    m.updateMatrixWorld(true);
    for (const p of FBAT.kits[m.userData.id].parts) { const nd = m.userData.nodes[p.i]; if (nd.visible && p.n < FBAT.MAX) p.im.setMatrixAt(p.n++, nd.matrixWorld); }
    if (mk < FBAT.MAX) { const r = f.boss ? 1.3 : 0.9; M.setMatrixAt(mk, _mkM.multiplyMatrices(m.matrixWorld, _mkL).multiply(_mkS.makeScale(r, r, r))); M.setColorAt(mk++, _mkC.set(f.color)); }
  };
  for (const e of H_.enemies) if (e.m) put(e.m, e.f);
  for (const D of DYING) put(D.m, D.f);
  for (const id in FBAT.kits) for (const p of FBAT.kits[id].parts) { p.im.count = p.n; if (p.hull) p.hull.count = p.n; if (p.n) p.im.instanceMatrix.needsUpdate = true; }
  M.count = mk; M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true;
}
const _fp = THREEOK ? new THREE.Vector3() : null, _camA = THREEOK ? new THREE.Vector3() : null, _camB = THREEOK ? new THREE.Vector3() : null, _lookA = THREEOK ? new THREE.Vector3() : null, _lookB = THREEOK ? new THREE.Vector3() : null;
function foePos(e) { const stop = SR + 0.7; const r = stop + e.d * (FOREST_R + 1 - stop); return new THREE.Vector3(Math.sin(e.ang) * r, 0, Math.cos(e.ang) * r); }
function lichSummon(x) { // o Lich ergue 4 Esqueletos da Névoa em volta dele
  x.sumN = (x.sumN || 0) + 1; const p = foePos(x);
  for (let i = 0; i < 4; i++) { spawnFoe(FOES[2]); const e = H_.enemies[H_.enemies.length - 1]; e.ang = x.ang + (i - 1.5) * 0.06; e.d = Math.min(1, x.d + 0.04); H_.total++; }
  if (THREEOK) { ringFx(p, 6, '#7fe3ff'); burst3(p.clone().setY(1.5), 24, '#bff4ff'); const sc = toScreen(p.clone().setY(3)); floatText('O Lich ergue os mortos!', sc.x, sc.y - 20, '#7fe3ff'); }
}
function xamaHeal(x) { // cura 8% da vida máxima dos inimigos por perto (inclusive ele mesmo)
  const p = foePos(x); let n = 0;
  for (const o of H_.enemies) if (o.hp > 0 && o.hp < o.max && foePos(o).distanceTo(p) < 7) { o.hp = Math.min(o.max, o.hp + o.max * 0.08); n++; }
  if (n && THREEOK) { ringFx(p, 7, '#5fe0a0'); burst3(p.clone().setY(1.5), 8, '#7fffc0'); }
  return n;
}
function gosmaSplit(x) { // a Gosma Arcana se divide em 2 gosminhas com 35% da vida cada
  for (let i = 0; i < 2; i++) { spawnFoe(x.f); const e = H_.enemies[H_.enemies.length - 1]; e.small = true; e.hp = e.max = x.max * 0.35; e.ang = x.ang + (i ? 0.05 : -0.05); e.d = Math.min(1, x.d + 0.02); H_.total++; }
  if (THREEOK) { const p = foePos(x); burst3(p.clone().setY(1), 16, '#a8e05f'); }
}
// v98: projéteis dos monstros de longe (flecha, orbe de veneno, pedra). Peças e materiais são compartilhados; cada tiro é 1 a 3 desenhos.
const SHOOT_A = 0.5; // duração da pose de disparo
const PROJ = {};
function projMesh(kind) {
  if (!PROJ[kind]) {
    const keep = o => { o.userData.keep = true; return o; };
    if (kind === 'flecha') PROJ.flecha = { parts: [[keep(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 5).rotateX(Math.PI / 2)), keep(std('#8a5a2a'))], [keep(new THREE.ConeGeometry(0.26, 0.7, 5).rotateX(Math.PI / 2).translate(0, 0, 1.9)), keep(glow('#e8ff9a', 1.2))], [keep(new THREE.ConeGeometry(0.34, 0.7, 3).rotateX(-Math.PI / 2).translate(0, 0, -1.5)), keep(std('#d84a3a'))]], spr: ['rgba(240,255,170,1)', 'rgba(200,224,90,.35)', 2.6], trail: 'rgba(230,255,160,.9)' };
    if (kind === 'orbe') PROJ.orbe = { parts: [[keep(new THREE.IcosahedronGeometry(0.9, 1)), keep(glow('#c06aff', 1.6))], [keep(new THREE.IcosahedronGeometry(0.45, 0)), keep(glow('#8aff7a', 2))]], spr: ['rgba(230,170,255,1)', 'rgba(170,90,255,.45)', 5.5], trail: 'rgba(200,120,255,.9)' };
    if (kind === 'pedra') PROJ.pedra = { parts: [[keep(new THREE.DodecahedronGeometry(1.6, 0)), keep(mossy(std('#8a8478'), '#4a6a3a', 0.55))]], spr: null, outline: true, trail: 'rgba(210,200,180,.7)' };
  }
  const P = PROJ[kind], g = new THREE.Group();
  P.parts.forEach(([geo, mat]) => g.add(new THREE.Mesh(geo, mat)));
  if (P.outline) outline(g); // o contorno usa a mesma casca guardada (hullGeo) em todas as pedras
  if (P.spr) { const sp = new THREE.Sprite(P.sprMat || (P.sprMat = new THREE.SpriteMaterial({ map: spriteTex(P.spr[0], P.spr[1]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))); sp.scale.set(P.spr[2], P.spr[2], 1); g.add(sp); }
  return g;
}
// rastro: 4 brilhos atrás do projétil (posições antigas na mesma curva), para ver o tiro de cima
function projTrail(kind) {
  const P = PROJ[kind]; if (!P.trailMat) P.trailMat = new THREE.SpriteMaterial({ map: spriteTex(P.trail, 'rgba(0,0,0,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const out = []; for (let i = 0; i < 4; i++) { const sp = new THREE.Sprite(P.trailMat); const z = (kind === 'pedra' ? 4.2 : 3.4) * (1 - i * 0.18); sp.scale.set(z, z, 1); boltLayer.add(sp); out.push(sp); } return out;
}
function foeShoot(e) {
  const R = e.f.ranged, p = foePos(e), a = e.ang + (Math.random() - 0.5) * 0.05;
  const from = p.clone().setY(R.hand), to = new THREE.Vector3(Math.sin(a) * SR, 1 + Math.random() * 2, Math.cos(a) * SR);
  const s = { from, to, t: 0, dur: R.dur, arc: R.arc, dmg: foeAtk(e.f), kind: R.kind, color: e.f.color, spin: Math.random() * 6 };
  if (THREEOK) { s.m = projMesh(R.kind); s.m.scale.setScalar(1.6); s.m.position.copy(from); boltLayer.add(s.m); s.tr = projTrail(R.kind); s.tr.forEach(sp => sp.position.copy(from)); }
  H_.shots.push(s); e.shootA = SHOOT_A;
}
const _sp0 = THREEOK ? new THREE.Vector3() : null;
function shotPos(s, k, out) { out.lerpVectors(s.from, s.to, k); out.y += Math.sin(k * Math.PI) * s.arc; return out; }
function updateFoeShots(dt) {
  for (const s of H_.shots) {
    s.t += dt; const k = Math.min(1, s.t / s.dur);
    if (s.m) {
      shotPos(s, k, s.m.position); s.tr.forEach((sp, i) => shotPos(s, Math.max(0, k - (i + 1) * 0.05), sp.position));
      if (s.kind === 'flecha') s.m.lookAt(shotPos(s, Math.min(1, k + 0.02), _sp0)); // a flecha aponta para onde vai
      else if (s.kind === 'pedra') s.m.rotation.set(s.t * 5 + s.spin, s.t * 3, 0);
      else { s.m.children[1].position.set(Math.sin(s.t * 14) * 0.5, Math.cos(s.t * 11) * 0.5, 0); s.m.scale.setScalar(1.6 * (1 + Math.sin(s.t * 18) * 0.12)); }
    }
    if (k >= 1 && !s.done) { s.done = true; if (s.m) { boltLayer.remove(s.m); s.tr.forEach(sp => boltLayer.remove(sp)); } shotHit(s); }
  }
  H_.shots = H_.shots.filter(s => !s.done);
}
function shotHit(s) {
  if (!H_.active) return;
  wall -= s.dmg; shieldHit = Math.max(shieldHit, s.kind === 'pedra' ? 1 : 0.6); SND.play('escudo');
  if (!THREEOK) return;
  const sc = toScreen(s.to); floatText(`-${fmt(s.dmg)}`, sc.x, sc.y - 8, '#ff8f87');
  burst3(s.to, s.kind === 'pedra' ? 18 : 8, s.kind === 'pedra' ? '#b8ae98' : s.color);
  shieldRipple(s.to, s.kind === 'pedra' ? 6.5 : s.kind === 'orbe' ? 5 : 3.2, s.kind === 'orbe' ? '#c06aff' : '#bff8ff');
}
// onda no escudo onde o projétil bate: anel em pé, virado para fora da torre, que abre e some
let _ripGeo = null;
function shieldRipple(at, R, color) {
  if (!_ripGeo) { _ripGeo = new THREE.RingGeometry(0.75, 1, 32); _ripGeo.userData.keep = true; }
  const m = new THREE.Mesh(_ripGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.position.copy(at); m.lookAt(at.x * 2, at.y, at.z * 2); fxLayer.add(m); fxList.push({ m, t: 0, life: 0.5, R, rip: true });
}
// v148: animações da batalha: inimigo nasce da mata (cresce com poeira), morre caindo e sumindo; vitória com fogos sobre a torre
const DYING = [];
function dieFoe(e) {
  if (!e.m) return removeFoe(e); if (e.el) { e.el.remove(); e.el = null; }
  const m = e.m; e.m = null;
  DYING.push({ m, t: 0, s0: m.scale.x, y0: m.position.y, rx: (Math.random() < 0.5 ? -1 : 1), boss: !!e.f.boss, f: e.f });
  if (THREEOK) { const p = m.position.clone(); ringFx(p, e.f.boss ? 4 : 2.2, '#e9e1cc'); }
}
function updateDying(dt) {
  for (let i = DYING.length - 1; i >= 0; i--) { const D = DYING[i]; D.t += dt; const dur = D.boss ? 1.1 : 0.55, k = Math.min(1, D.t / dur);
    D.m.rotation.x = -k * 1.5 * D.rx; D.m.rotation.z = k * 0.6 * D.rx; D.m.scale.setScalar(D.s0 * (1 - k * k) + 0.001); D.m.position.y = D.y0 + Math.sin(k * Math.PI) * 0.8 - k * 0.6;
    if (k >= 1) { if (THREEOK) burst3(D.m.position.clone().setY(1.2), D.boss ? 30 : 10, '#e9e1cc'); foeRelease(D.m); DYING.splice(i, 1); } }
}
function victoryFx() {
  if (!THREEOK) return; const C = ['#ffd36a', '#ff7ab0', '#7fe3d4', '#b59cff', '#8fe39a'];
  for (let i = 0; i < 6; i++) setTimeout(() => { const a = Math.random() * 6.28, r = 3 + Math.random() * 6, p = new THREE.Vector3(Math.sin(a) * r, TH + 3 + Math.random() * 4, Math.cos(a) * r);
    manaShot(p, { from: crystal.position.clone(), color: C[i % 5], size: 1.2, dur: 0.5, arc: 1, trail: 1, tc: C[i % 5], pulse: 0.3, hit: () => { burst3(p, 34, C[i % 5]); ringFx(p.clone().setY(TH + 0.4), 3, C[i % 5]); } }); }, i * 260);
  MIDLE.kind = 'stretch'; MIDLE.k = 0; MIDLE.dur = 2; PET.happy = 0.9;
}
function removeFoe(e) { if (e.m) { foeRelease(e.m); e.m = null; } if (e.el) { e.el.remove(); e.el = null; } }
function damage(e, amt) { if (e.hp <= 0) return; if (e.f.boss) { if (has('selo')) amt *= 2; amt *= (1 + relicVal('boss')) * (1 + 0.5 * enchLvl('golpe')) * efM('boss'); if (e.tonto > 0) amt *= 1.5; } e.hp -= amt; e.hit = 0.12; if (e.hp <= 0) killFoe(e); }
function vigilia(e) { // v91: cada abate adianta a recarga dos feitiços
  const lv = enchLvl('vigilia'); if (!lv) return 0;
  if (has('guardiao')) wall = Math.min(wallMax(), wall + wallMax() * (e.f.boss ? 0.05 : 0.01)); const cut = 100 * lv * (e.f.boss ? 5 : 1) * (1 + Math.min(relicVal('vigil'), 1)) * (has('vigia') ? 2 : 1), now = performance.now(); let n = 0;
  const hit = [];
  for (const id in spellReady) { const r = Math.max(now, spellMin[id] || 0, spellReady[id] - cut); if (r < spellReady[id]) { spellReady[id] = r; n++; hit.push(id); } }
  if (n) { renderSpellBar(); vigiliaFx(e, hit); } return cut;
}
function vigiliaFx(e, ids) { // v93: uma faísca azul volta do inimigo para o cajado e os botões dos feitiços piscam
  const flash = () => ids.forEach(id => { const b = spellBtns[id]; if (!b || b.hidden) return; b.classList.remove('vig'); void b.offsetWidth; b.classList.add('vig'); });
  if (THREEOK && e) manaShot(staffTip(), { from: foePos(e).setY(1.2), color: '#9fd8ff', tc: '#9fd8ff', size: 0.9, dur: 0.45, arc: 2.5, trail: 0.5, hit: flash }); else flash();
}
function killFoe(e) {
  const p = foePos(e).add(new THREE.Vector3(0, 1.2, 0)); const sc = toScreen(p);
  const sh = Math.ceil(shardPer(hordeLvl()) * (e.f.boss ? 8 : 1) * lootMult() * pactMul.loot() * (BLOOD.on ? 2 : 1)); SND.play('abate', !!e.f.boss);
  S.shards += sh; S.kills++; bestAdd(e.f, sc); vigilia(e); if (e.f.id === 'troll') S.trolls = (S.trolls || 0) + 1; if (e.f.id === 'lich') S.lichs = (S.lichs || 0) + 1; if (e.f.split && !e.small) { S.gosmas = (S.gosmas || 0) + 1; gosmaSplit(e); if (has('geleia')) { const v = mps() * 30; if (v > 0) { gain(v); floatText(`+${fmt(v)}`, sc.x, sc.y + 26, '#a8e05f'); } } } dailyAdd('kill'); H_.killed++;
  const lf = Math.min(relicVal('leech'), 0.05); if (lf > 0) wall = Math.min(wallMax(), wall + wallMax() * lf);
  floatText(`+${fmt(sh)} ◆`, sc.x, sc.y - 10, '#ff7a9c'); burst3(p, 14, e.f.color);
  { const secs = (owns('tre3') ? 20 : 0) * (e.f.boss ? 10 : 1) + 5 * enchOn('d_alma'); if (secs > 0) { const v = mps() * secs; if (v > 0) { gain(v); floatText(`+${fmt(v)}`, sc.x, sc.y + 12, '#c48cff'); } } }
  if (e.f.boss || Math.random() < dropChance()) { const rar = grantRelic(e.f.boss); floatText('Relíquia!', sc.x, sc.y - 34, rar.color); }
  dieFoe(e);
}
function endHorde(lost) {
  bloodEnd(!lost);
  H_.active = false; golpeLimpa(); setAim(null); const n = S.wave; SND.play(lost ? 'derrota' : 'vitoria'); SND.mood('noite'); if (!lost) setTimeout(victoryFx, 300);
  H_.enemies.forEach(removeFoe); H_.enemies = []; H_.toSpawn = []; H_.bolts.forEach(boltDrop); H_.bolts = []; H_.shots.forEach(b => { if (b.m) { boltLayer.remove(b.m); b.tr.forEach(sp => boltLayer.remove(sp)); } }); H_.shots = [];
  CYC.lost = lost;
  if (!lost) {
    const bonus = Math.ceil(shardPer(hordeLvl()) * 3 * lootMult() * pactMul.loot());
    S.shards += bonus; const px = hordaProx(n); S.bestWave = Math.max(S.bestWave, n); S.wave = px; desVence(n);
    S.serie = (S.serie || 0) + 1; { const sr = S.serie; setTimeout(() => toast(`Série de vitórias: ${sr} seguida${sr > 1 ? 's' : ''}! Produção +${Math.min(10, sr) * (has('estandarte') ? 8 : 5)}%${sr >= 10 ? ' (máximo)' : ''}.`, 3500), 4200); }
    toast(`Horda ${n} vencida! +${fmt(bonus)} fragmentos de bônus.${px > n + 1 ? ` As mais fracas fugiram: a próxima é a horda ${px}!` : ' Logo amanhece.'}`, px > n + 1 ? 5000 : 4000);
    { const rl = enchLvl('reservatorio'), v = rl ? mps() * (H_.dur || 0) * 0.2 * rl : 0; // v87: Reservatório Noturno
      if (v > 0) { gain(v); /* v262: sem aviso rápido do Reservatório Noturno */ if (THREEOK) { burst3(crystal.position, 40, '#7fb8ff'); ringFx(new THREE.Vector3(), R0 + 5, '#7fb8ff'); } } }
  } else {
    const steal = S.mana * 0.1; S.mana -= steal; S.wave = Math.max(1, n - 1); const lostSerie = S.serie || 0; S.serie = has('baluarte') ? Math.floor(lostSerie / 2) : 0;
    toast(`O escudo caiu! Os inimigos levaram ${fmt(steal)} de mana. Voltando para a horda ${S.wave}.${lostSerie > 1 ? (S.serie ? ` A série caiu de ${lostSerie} para ${S.serie}.` : ` A série de ${lostSerie} vitórias acabou.`) : ''}`, 5000);
  }
  CYC.left = 8; // a noite termina com calma e o dia nasce
}
// Colheita da Noite (pedido do Vander, 2026-12-26): a mana para durante a horda, então os bônus "à noite" quase não rendiam.
// Quando amanhece, a noite paga tudo de uma vez: COLH.base segundos de produção + os bônus da noite contados sobre o dia que passou. Noite perdida não paga.
const COLH = { base: 30, k: 1, v: 0 };
const nightMult = () => (1 + 0.2 * enchLvl('lua')) * (1 + relicVal('night')) * efM('night') * (S.path === 'trevas' && owns('tre2') ? 3 : 1);
function colheitaSecs() { return COLH.base + COLH.k * (nightMult() - 1) * Math.min(desDia(), CYC.dia || 0); } // em segundos de produção sem os bônus da noite
function colheita() { // chamada ainda de noite: mps() já vem com os bônus da noite, por isso a divisão
  const v = CYC.lost ? 0 : mps() / nightMult() * colheitaSecs(); CYC.lost = false; CYC.dia = 0; if (!(v > 0) || !Number.isFinite(v)) return 0;
  gain(v); COLH.v = v; const sc = THREEOK ? toScreen(crystal.position) : { x: W / 2, y: H / 3 }; floatText('Colheita da Noite +' + fmt(v), sc.x, sc.y - 80, '#c9d4ff'); flyGems(sc.x, sc.y, 'mana', 8);
  if (THREEOK) { burst3(crystal.position, 36, '#c9d4ff'); ringFx(new THREE.Vector3(), SR + 3, '#c9d4ff'); pulse = Math.max(pulse, 1.4); } return v;
}
function toDay() { SND.mood('dia'); CYC.phase = 'day'; CYC.left = desDia(); wall = wallMax(); }
function toNight() {
  if (CYC.phase === 'night') return; CYC.phase = 'night'; CYC.left = QUIET_NIGHT; SND.mood('noite');
  const call = CYC.call; CYC.call = false;
  if (hordesOpen() && truceOn() && !call) { toast('A Trégua da Lua afasta as hordas: noite calma. Para lutar, toque em "Chamar a horda".', 3500); return; }
  if (hordesOpen()) startHorde(); else toast('A noite caiu. A torre ainda é pequena demais para atrair as hordas (Círculo Estelar 3).', 3500);
}
function updateCycle(dt) {
  if (!CERCO.on) CYC.left -= dt; // v288: a noite espera a batalha da fortaleza
  if (CYC.phase === 'day') { CYC.dia = (CYC.dia || 0) + dt; if (CYC.left <= 0) toNight(); }
  else if (!H_.active && CYC.left <= 0) { colheita(); toDay(); }
}
const wallRegen = () => 0.005 * enchLvl('pedra') + 0.005 * enchOn('l_cura') + (owns('luz4') ? 0.02 : 0) + 0.01 * enchLvl('egide') + efA('regen') + desRegen();
const VOLLEY = 4; // magias por disparo, no máximo
function updateHorde(dt, t) {
  if (DYING.length) updateDying(dt);
  if (!H_.active) return;
  H_.dur = (H_.dur || 0) + dt; // tempo de horda (Reservatório Noturno)
  { const rg = wallRegen(); if (rg > 0 && wall > 0) wall = Math.min(wallMax(), wall + wallMax() * rg * dt); }
  if (H_.toSpawn.length) spawnWave();
  const sm = slowMult(); H_.hitT -= dt;
  for (const e of H_.enemies) {
    if (e.slowT > 0) e.slowT -= dt;
    const R = e.f.ranged, stop = R ? R.stop : 0, moving = e.d > stop && !(e.f.boss && (e.tonto > 0 || golpeAtivo(e))); // v290: o chefe para enquanto golpeia ou está tonto
    if (moving) e.d = Math.max(stop, e.d - dt * (1 / 30) * e.f.speed * desFoeSpd() * (e.slowT > 0 ? COLD_SPD : sm));
    if (R && !moving && e.hp > 0) { e.atkT -= dt * (e.slowT > 0 ? 0.5 : 1); if (e.atkT <= 0) { e.atkT = R.cd * (0.85 + Math.random() * 0.3); foeShoot(e); } } // v98: atira de longe
    if (e.shootA > 0) e.shootA = Math.max(0, e.shootA - dt);
    e.bob += dt * 8; e.hit = Math.max(0, e.hit - dt);
    if (e.f.summon && e.hp > 0 && (e.sumN || 0) < 2 && e.hp / e.max < (e.sumN ? 0.33 : 0.66)) lichSummon(e);
    if (e.f.heal && e.hp > 0) { e.healT = (e.healT === undefined ? 2 : e.healT) - dt; if (e.healT <= 0) { e.healT = 3; xamaHeal(e); } }
    if (e.d <= 0 && !(e.tonto > 0)) { // atacando a muralha
      e.atkT -= dt; if (e.atkT <= 0) { e.atkT = 1; const dmg = foeAtk(e.f); wall -= dmg; H_.hitSum += dmg; shieldHit = 1; SND.play('escudo'); if (THREEOK && H_.hitT <= 0) { const sc = toScreen(foePos(e).add(new THREE.Vector3(0, 1.6, 0))); floatText(`-${fmt(H_.hitSum)}`, sc.x, sc.y, '#ff8f87'); H_.hitSum = 0; H_.hitT = 0.2; } } // v279: com muitos batendo juntos, os golpes somam num número só a cada 0,2 s
    }
    if (e.m) {
      const p = foePos(e); e.m.position.set(p.x, e.f.fly ? 2.4 + Math.sin(e.bob * 0.5) * 0.4 : e.d <= 0 ? Math.abs(Math.sin(e.bob)) * 0.15 : Math.abs(Math.sin(e.bob)) * 0.08, p.z);
      e.m.rotation.y = e.ang + Math.PI; e.m.rotation.z = e.tonto > 0 ? Math.sin(t * 7) * 0.16 : 0;
      if (e.m.userData.walk && (moving || !R)) e.m.userData.walk(t);
      if (e.m.userData.shoot) e.m.userData.shoot(e.shootA > 0 ? 1 - e.shootA / SHOOT_A : 0, t);
      if (e.m.userData.swing) e.m.userData.swing.rotation.x = golpeAtivo(e) ? -1.9 + Math.sin(t * 20) * 0.08 : e.d <= 0 ? Math.sin(t * 6) * 0.9 : 0;
      e.born = (e.born || 0) + dt; const bk = Math.min(1, e.born / 0.45), grow = bk < 1 ? Math.sin(bk * Math.PI * 0.5) * (1 + 0.25 * Math.sin(bk * Math.PI)) : 1;
      e.m.scale.setScalar((e.f.boss ? 3.2 : 2.3) * (e.f.big || 1) * (e.small ? 0.65 : 1) * (1 + e.hit * 0.8) * (e.f.boss && golpeAtivo(e) ? 1.1 + 0.05 * Math.sin(t * 14) : 1) * grow); // maiores para enxergar de cima
      if (e.el) {
        const sc = toScreen(_fp.copy(p).setY(e.f.boss ? 9 : e.f.fly ? 6.6 : e.f.big ? 4.5 * e.f.big * 1.45 : 4.5)); const k = Math.max(0, e.hp / e.max);
        e.el.style.transform = `translate(${sc.x.toFixed(1)}px, ${sc.y.toFixed(1)}px)`;
        const fill = e.el.firstChild; fill.style.width = (k * 100).toFixed(1) + '%';
        fill.style.background = e.f.boss ? '#ff4f6d' : k > 0.6 ? '#8fe39a' : k > 0.3 ? '#f2d35a' : '#ff7a6b';
        e.el.classList.toggle('cold', e.slowT > 0); e.el.classList.toggle('hit', e.hit > 0);
      }
    }
  }
  if (wall <= 0 && desCaiu()) { wall = 0; endHorde(true); return; }
  H_.enemies = H_.enemies.filter(e => e.hp > 0);
  // torre dispara. v279: o dano que sobra de um inimigo quase morto passa para o próximo (até 4 magias por disparo), senão a torre
  // gastaria um disparo inteiro em cada diabrete e a horda, que agora vem toda junta, chegaria ao escudo mesmo com a torre forte
  H_.shotT -= dt;
  if (H_.enemies.length && H_.shotT <= 0) {
    const alvos = H_.enemies.filter(e => e.hp > (e.pend || 0)).sort((a, b) => a.d - b.d); let left = shotDps() / fireRate();
    if (alvos.length) { H_.shotT = Math.max(0, H_.shotT + 1 / fireRate()); SND.play('tiro'); H_.aim = alvos[0]; }
    for (let i = 0; i < alvos.length && i < VOLLEY && left > 0; i++) {
      const e = alvos[i], arm = e.f.armor || 1, need = (e.hp - (e.pend || 0)) / arm * 1.001, dmg = i === alvos.length - 1 ? left : Math.min(left, need); left -= dmg;
      const b = { t: -0.05 * i, dur: 0.35, target: e, dmg, pend: dmg * arm, from: crystal.position.clone() }; e.pend = (e.pend || 0) + b.pend;
      if (THREEOK) { b.m = boltMesh(); b.m.position.copy(b.from); b.m.userData.tr.forEach(t => t.position.copy(b.from)); b.hist = []; }
      H_.bolts.push(b);
    }
  }
  for (const b of H_.bolts) {
    b.t += dt; const k = Math.max(0, Math.min(1, b.t / b.dur)); const to = foePos(b.target).add(new THREE.Vector3(0, 0.8, 0));
    if (b.m) { b.m.position.lerpVectors(b.from, to, k); b.m.position.y += Math.sin(k * Math.PI) * 2; 
      b.hist.unshift(b.m.position.clone()); if (b.hist.length > 7) b.hist.pop(); b.m.userData.tr.forEach((t, i) => t.position.copy(b.hist[Math.min(b.hist.length - 1, i * 2 + 2)])); }
    if (k >= 1 && !b.done) { b.done = true; boltDrop(b); b.target.pend = Math.max(0, b.target.pend - b.pend); damage(b.target, b.dmg * (b.target.f.armor || 1));
      if (THREEOK) { flashFx(to, 8, boltCor().faisca, 0.3); if (b.target.f.armor) burst3(to, 4, '#b8c2d4'); else if (BOLT.burstT <= 0) { BOLT.burstT = 0.2; burst3(to, 6, boltCor().faisca); } } }
  }
  H_.bolts = H_.bolts.filter(b => !b.done); BOLT.burstT -= dt;
  updateFoeShots(dt); golpeTick(dt);
  if (wall <= 0 && desCaiu()) { wall = 0; endHorde(true); return; }
  H_.enemies = H_.enemies.filter(e => e.hp > 0);
  if (!H_.toSpawn.length && !H_.enemies.length && !H_.bolts.length && !H_.shots.length) endHorde(false);
}

/* ================= FEITIÇOS DE BATALHA ================= */
const spellLvl = id => (S.spells && S.spells[id]) || 0;
const spellCost = sp => Math.ceil(sp.base * Math.pow(sp.grow, spellLvl(sp.id)));
const spellPow = (sp, lv = spellLvl(sp.id)) => (1 + 0.35 * (lv - 1)) * (1 + 0.25 * enchLvl('ardente')) * efM('spow'); // v260: Feitiços Ardentes
// v282 (pedido do Vander): nenhum feitiço recarrega em menos de 4 s. Com tudo no máximo, a recarga fica em cerca de um terço da inicial (antes, 13%)
const SPELL_CD_MIN = 4;
const spellCd = (sp, lv = spellLvl(sp.id)) => Math.max(SPELL_CD_MIN, sp.cd * Math.pow(0.97, Math.max(0, lv - 1)) * (1 - Math.min(relicVal('spell'), 0.2)) * (1 - 0.03 * enchLvl('grimorio')) * (1 - 0.03 * enchLvl('mestrefeit')) / efM('cd'));
// força de cada feitiço: a mesma conta vale na batalha e nos números do cartão
const SPELL_HIT = { fogo: 5, raio: 14, gelo: 1.2, cadeia: 6, vento: 2 }; // dano, em segundos de tiros da torre
const spellHeal = pow => Math.min((has('cura2') ? 0.5 : 0.3) * pow, 0.9), spellHops = lv => 5 + Math.floor((lv - 1) / 2) + (has('tempestade') ? 3 : 0), spellCold = () => has('gelo2') ? 10 : 6;
const spellPush = lv => (0.18 + 0.02 * (lv - 1)) * (has('ciclone') ? 1.5 : 1) * (1 + relicVal('gust'));
function spellNums(sp, lv, dps) {
  const pow = spellPow(sp, lv), n = SPELL_HIT[sp.id] ? [['Dano', fmt(dps * SPELL_HIT[sp.id] * (sp.id === 'vento' && has('ciclone') ? 3 : 1) * pow)]] : [['Escudo', `+${fmtPct(spellHeal(pow))}`]];
  if (sp.id === 'gelo') n.push(['Congela por', `${spellCold()} s`]); if (sp.id === 'cadeia') n.push(['Pulos', String(spellHops(lv))]); if (sp.id === 'vento') n.push(['Empurrão', fmtPct(spellPush(lv))]);
  n.push(['Recarga', `${nfmt(spellCd(sp, lv), 1)} s`]); return n;
}
const spellReady = {}, spellMin = {}; let spellAim = null; // spellMin: antes desta hora nem a Vigília do Cajado libera o feitiço
const spellEls = {}, spellBtns = {};
SPELLS.forEach(sp => {
  const el = makeArm(sp, false); el.querySelector('.buy').addEventListener('click', () => buySpell(sp)); $('spellList').appendChild(el); spellEls[sp.id] = el;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'sp'; b.hidden = true; b.title = `${sp.name} (tecla ${sp.key}): ${sp.txt}`; b.setAttribute('aria-label', `${sp.name}, tecla ${sp.key}`);
  b.innerHTML = `<canvas></canvas><span class="k">${sp.key}</span><span class="cdv"></span><span class="cdn"></span>`; drawIcon(b.querySelector('canvas'), icoOf('SPELLS', sp), sp.color);
  b.addEventListener('click', () => trySpell(sp)); $('spellBar').appendChild(b); spellBtns[sp.id] = b;
});
function buySpell(sp) { if (spellLvl(sp.id) >= sp.max || !hordesOpen()) return; const c = spellCost(sp); if (S.shards < c) return; S.shards -= c; S.spells[sp.id] = spellLvl(sp.id) + 1; renderSpells(); renderSpellBar(); SND.play('compra'); }
function renderSpells() {
  const open = hordesOpen(), dps = spellDps();
  SPELLS.forEach(sp => { const lv = spellLvl(sp.id), c = spellCost(sp); paintArm(spellEls[sp.id], lv, sp.max, lv ? `Melhorar ◆ ${fmt(c)}` : `Aprender ◆ ${fmt(c)}`, open && S.shards >= c);
    const a = lv ? spellNums(sp, lv, dps) : [], b = lv < sp.max ? spellNums(sp, lv + 1, dps) : []; armNums(spellEls[sp.id], (lv ? a : b).map(([nome], i) => [nome, a[i] && a[i][1], b[i] && b[i][1]])); });
}
function spellLeft(sp) { return Math.max(0, ((spellReady[sp.id] || 0) - performance.now()) / 1000); }
function renderSpellBar() {
  let any = false;
  SPELLS.forEach(sp => {
    const b = spellBtns[sp.id], lv = spellLvl(sp.id); b.hidden = !lv; if (!lv) return; any = true;
    const left = spellLeft(sp); b.disabled = left > 0 || !H_.active || desOn('silencio');
    b.querySelector('.cdv').style.setProperty('--cd', left > 0 ? (left / spellCd(sp) * 100).toFixed(1) + '%' : '0%');
    b.querySelector('.cdn').textContent = left > 0 ? Math.ceil(left) : '';
    b.setAttribute('aria-pressed', spellAim === sp ? 'true' : 'false');
  });
  $('spellBar').classList.toggle('has', any);
}
function setAim(sp) { spellAim = sp; sky.classList.toggle('aiming', !!sp); $('aimTip').hidden = !sp; if (aimRing) { aimRing.visible = !!sp; aimRing.scale.setScalar(has('fogo2') ? 1.5 : 1); } renderSpellBar(); }
function trySpell(sp) {
  if (!H_.active || !spellLvl(sp.id) || spellLeft(sp) > 0) return; if (desOn('silencio')) { floatText('Torre Silenciosa: sem feitiços', W / 2, H * 0.6, '#b9c2ff'); return; }
  if (sp.aim) { setAim(spellAim === sp ? null : sp); return; }
  castSpell(sp, null);
}
const _gp = THREEOK ? new THREE.Plane(new THREE.Vector3(0, 1, 0), 0) : null;
function groundAt(x, y) { ray.setFromCamera({ x: x / W * 2 - 1, y: -(y / H) * 2 + 1 }, camera); const v = new THREE.Vector3(); return ray.ray.intersectPlane(_gp, v) ? v : null; }
function castAt(sp, x, y) { const g = groundAt(x, y); if (!g) return; setAim(null); castSpell(sp, g); }
let aimRing = null;
const SPELL_FX = { fogo: '#ff8a5b', raio: '#d9ccff', gelo: '#bfeaff', cadeia: '#f2d35a', cura: '#7fe3d4', vento: '#bff7e3' };
const SINF = { list: [], win: 6000 }; // v95: Sinfonia Arcana — 3 feitiços diferentes em 6 s
function sinfonia(id) {
  const now = performance.now(); SINF.list = SINF.list.filter(c => now - c.t < (has('regente') ? 10000 : SINF.win) && c.id !== id); SINF.list.push({ id, t: now });
  if (SINF.list.length < 3) return false;
  const trio = SINF.list.map(c => c.id); SINF.list = []; S.sinfonias = (S.sinfonias || 0) + 1;
  const dmg = spellDps() * 8 * (has('acorde') ? 3 : 1), alive = H_.enemies.filter(e => e.hp > 0); alive.forEach(e => damage(e, dmg));
  const sh = shardPer(hordeLvl()) * 3 * (has('acorde') ? 2 : 1); S.shards += sh;
  if (THREEOK) { ringFx(new THREE.Vector3(0, 0, 0), SR + 1, '#f2b45a'); ringFx(new THREE.Vector3(0, 0, 0), FOREST_R - 4, '#b59cff'); pulse = Math.max(pulse, 2.2); sinfoniaFx(trio); }
  return true; // v293 (pedido do Vander): feitiço não mostra aviso na batalha, só o efeito
}
function sinfoniaFx(trio) { // v97: 12 notas de mana nas cores dos 3 feitiços saem do cajado em leque e caem em volta da torre
  const cols = trio.map(id => SPELL_FX[id] || '#f2b45a'), R0 = (SR + FOREST_R) / 2;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, c = cols[i % cols.length];
    manaShot(new THREE.Vector3(Math.sin(a) * R0, 0.8, Math.cos(a) * R0), { color: c, tc: c, size: 2.4, dur: 0.6 + 0.04 * i, arc: 7, trail: 0.8, pulse: 1.6, hit: () => burst3(new THREE.Vector3(Math.sin(a) * R0, 0.8, Math.cos(a) * R0), 8, c) }); }
  columnFx(new THREE.Vector3(0, 0, 0), '#f2b45a', 14);
}
function castSpell(sp, at) {
  sinfonia(sp.id); MANI.cast = sp.id; MANI.ct = 0; if (sp.id === 'gelo' || sp.id === 'raio') MANI.sv -= 2.6; if (sp.id === 'vento') MANI.hvz += 9; // v202: pose do mago para cada feitiço
  spellReady[sp.id] = performance.now() + spellCd(sp) * 1000; spellMin[sp.id] = performance.now() + SPELL_CD_MIN * 1000; SND.play('feitico', sp.id === 'cadeia' ? 'raio' : sp.id === 'vento' ? 'gelo' : sp.id);
  // o feitiço sai do cajado como um orbe de mana e faz efeito ao chegar
  let to = at ? at.clone() : null; const alive0 = H_.enemies.filter(e => e.hp > 0);
  if (sp.id === 'raio' && alive0.length) to = foePos(alive0.reduce((a, b) => a.hp > b.hp ? a : b));
  if (sp.id === 'cadeia' && alive0.length) to = foePos(alive0.reduce((a, b) => foePos(a).length() < foePos(b).length() ? a : b));
  if (sp.id === 'gelo' || sp.id === 'vento') to = new THREE.Vector3(0, TH + 10, 0);
  if (sp.id === 'cura' || !to) to = crystal.position.clone();
  manaShot(to.setY(Math.max(to.y, 0.8)), { color: SPELL_FX[sp.id], tc: SPELL_FX[sp.id], size: 3, dur: 0.38, arc: sp.id === 'fogo' ? 4 : 1, trail: 1, pulse: 1.8, hit: () => spellHit(sp, at) }); // v259: orbe maior
  if (THREEOK) burst3(staffTip(), 16, SPELL_FX[sp.id]);
  renderSpellBar();
}
function spellHit(sp, at) {
  const pow = spellPow(sp), base = spellDps();
  const alive = H_.enemies.filter(e => e.hp > 0);
  if (sp.id === 'fogo') {
    const R = has('fogo2') ? 9 : 6;
    for (const e of alive) if (foePos(e).distanceTo(at) < R + (e.f.boss ? 1.5 : 0)) damage(e, base * SPELL_HIT.fogo * pow);
    ringFx(at, R * 1.3, '#ff8a5b', 0.6); ringFx(at, R * 0.7, '#f2d35a', 0.6); burst3(at.clone().setY(0.6), 50, '#ff8a5b'); burst3(at.clone().setY(0.6), 26, '#f2d35a');
    if (THREEOK) { flashFx(at.clone().setY(1.5), R * 5, '#ff9a5b', 0.7); flashFx(at.clone().setY(1.8), R * 2.8, '#ffe08a', 0.45); columnFx(at, '#ff8a5b', 7); fxShake(0.7); } // v259: explosão bem maior
  } else if (sp.id === 'raio') {
    if (!alive.length) return; const tgt = alive.reduce((a, b) => a.hp > b.hp ? a : b); const p = foePos(tgt);
    damage(tgt, base * SPELL_HIT.raio * pow); boltFx(p, '#d9ccff'); burst3(p.clone().setY(1), 36, '#d9ccff'); ringFx(p, 5, '#b59cff', 0.6); fxShake(0.6);
    if (has('raio2')) { const rest = alive.filter(e => e !== tgt && e.hp > 0); if (rest.length) { const t2 = rest.reduce((a, b) => a.hp > b.hp ? a : b), p2 = foePos(t2); damage(t2, base * SPELL_HIT.raio * pow); boltFx(p2, '#d9ccff'); burst3(p2.clone().setY(1), 20, '#d9ccff'); } }
  } else if (sp.id === 'gelo') {
    let nf = 0; for (const e of alive) { e.slowT = spellCold(); damage(e, base * SPELL_HIT.gelo * pow); if (THREEOK) { const q = foePos(e).setY(1); burst3(q, 8, '#bfeaff'); if (nf++ < 14) flashFx(q, 6, '#9fe2ff', 0.6); } }
    ringFx(new THREE.Vector3(0, 0, 0), FOREST_R + 2, '#5fd0ff', 0.75); ringFx(new THREE.Vector3(0, 0, 0), (SR + FOREST_R) / 2, '#bfeaff', 0.75); ringFx(new THREE.Vector3(0, 0, 0), SR + 1, '#5fd0ff', 0.6);
    if (THREEOK) { columnFx(new THREE.Vector3(0, 0, 0), '#9fe2ff', TH + 14); fxShake(0.35); } // v259: onda de gelo bem visível
  } else if (sp.id === 'cadeia') {
    if (!alive.length) return;
    const hops = spellHops(spellLvl(sp.id)), left = alive.slice(); let cur = null, n = 0, dmg = base * SPELL_HIT.cadeia * pow;
    while (left.length && n < hops) {
      const from = cur ? foePos(cur) : new THREE.Vector3(0, 0, 0); let bi = 0, bd = Infinity;
      left.forEach((e, i) => { const d = foePos(e).distanceTo(from); if (d < bd) { bd = d; bi = i; } });
      cur = left.splice(bi, 1)[0]; const p = foePos(cur); damage(cur, dmg); dmg *= 0.9; n++;
      if (THREEOK) { // v259: o trovão aparece pulando de um monstro para o outro
        if (n === 1) boltFx(p, '#f2d35a'); else { jagFx(from.clone().setY(1.2), p.clone().setY(1.2), '#f2d35a', 0.5, 0.45 + n * 0.04); flashFx(p.clone().setY(1.2), 6, '#fff0a0', 0.35); }
        burst3(p.clone().setY(1), 12, '#f2d35a'); }
    }
    fxShake(0.45);
  } else if (sp.id === 'vento') {
    const cic = has('ciclone'), push = spellPush(spellLvl(sp.id));
    for (const e of alive) { e.d = Math.min(1, e.d + push * (e.f.boss ? 0.3 : 1)); if (has('furacao')) e.slowT = Math.max(e.slowT || 0, 4); damage(e, base * SPELL_HIT.vento * pow * (cic ? 3 : 1)); if (THREEOK) burst3(foePos(e).setY(1), 6, '#bff7e3'); }
    if (THREEOK) { gustFx(FOREST_R + 4, '#8ff0cf'); ringFx(new THREE.Vector3(0, 0, 0), SR + 2, '#8ff0cf', 0.75); ringFx(new THREE.Vector3(0, 0, 0), FOREST_R, '#bff7e3', 0.75); fxShake(0.4); }
  } else if (sp.id === 'cura') {
    const heal = wallMax() * spellHeal(pow); wall = Math.min(wallMax(), wall + heal); shieldHit = 0.6;
    ringFx(new THREE.Vector3(0, 0, 0), SR, '#7fe3d4', 0.7);
    if (THREEOK) { columnFx(new THREE.Vector3(0, 0, 0), '#7fe3d4', TH + 16); burst3(crystal.position, 40, '#7fe3d4'); // v259: o selo sobe pela torre e se espalha no escudo
      [250, 500].forEach((d, i) => setTimeout(() => ringFx(new THREE.Vector3(0, 0, 0), SR * (0.55 + 0.25 * i), i ? '#bff7ef' : '#7fe3d4', 0.7), d)); }
  }
  renderSpellBar();
}
const fxList = [];
/* ---------- Ritual do Despertar (v158): coluna de luz, ondas, tremor e tela de runas; o recomeço acontece no clarão ---------- */
const AWK = { busy: false, shake: 0, t: -1, beam: null };
/* ---------- v238 (pedido do Vander): abertura. No jogo novo e depois de cada Despertar o mago sai da floresta, para ao lado do cristal
   e ergue a torre com magia; depois entra pela porta e sobe a escada em caracol até o terraço. Botão "Pular". ---------- */
const INTRO = { on: false, t: 0, W: 6, C: 4.2, D: 2.2, F: 2.1, cam: null, look: null, cap: '', bt: 0 };
function introSay(t) { if (INTRO.cap === t) return; INTRO.cap = t; const c = $('introCap'); c.style.opacity = 0; setTimeout(() => { c.textContent = t; c.style.opacity = t ? 1 : 0; }, 250); }
function introStart() {
  INTRO.on = true; INTRO.t = 0; INTRO.cap = ''; S.intro = 1; INTRO.fl = towerG.userData.fl; INTRO.st = towerG.userData.stairs;
  const zf = RT * 1.18; INTRO.P0 = new THREE.Vector3(0.4, 0, 52); INTRO.P1 = new THREE.Vector3(-1.2, 0, zf + 4.2); INTRO.C0 = new THREE.Vector3(1.4, 1.7, zf + 3.0); INTRO.DOOR = new THREE.Vector3(0, 0.4, RT * 1.02 + 0.6);
  INTRO.cam = new THREE.Vector3(10, 6, 66); INTRO.look = new THREE.Vector3(0, 2, 40); INTRO.tc = new THREE.Vector3(); INTRO.tl = new THREE.Vector3(); INTRO.v = new THREE.Vector3();
  towerG.visible = false; if (ENTR) ENTR.visible = false; $('introUi').hidden = false; document.body.classList.add('intro'); camZoomT = camZoom = 0.62;
  if (typeof closeTree === 'function') closeTree();
  try { [...$('toast').children].forEach(toastClose); } catch (e) {}
}
function introEnd() {
  INTRO.on = false; towerG.visible = true; if (ENTR) ENTR.visible = true; towerG.scale.set(TS, TS * TOWER_GY, TS); $('introUi').hidden = true; document.body.classList.remove('intro'); mage.visible = true;
  mage.position.set(0, TH + 0.4 * TS, 0); burst3(mage.position.clone().setY(TH + 1.5), 40, '#9ff3e6'); ringFx(new THREE.Vector3(0, 0.3, 0), RT + 5, '#b59cff'); SND.play('circulo');
  toast((S.awakenings || 0) ? 'A torre renasceu! Toque no cristal para juntar mana de novo.' : 'Bem-vindo, aprendiz! Toque no cristal para juntar mana e invoque seu primeiro familiar.', 6000, ['gem', '#7fe3d4']);
  TOASTQ.splice(0).slice(-3).forEach((q, i) => setTimeout(() => toast(q[0], q[1], q[2]), 1800 * (i + 1)));
}
$('introSkip').addEventListener('click', () => { if (INTRO.on) introEnd(); });
function introTick(dt, t) {
  if (!INTRO.on) introStart(); if (!OPEN.on) INTRO.t += Math.min(dt, 0.1); const I = INTRO, T = I.t, sm = x => x * x * (3 - 2 * x), fl = I.fl;
  const full = fl * FH * TS * TOWER_GY, tEnd = I.W + I.C + I.D + fl * I.F + 0.5;
  if (T >= tEnd) { introEnd(); return; }
  const M = mage; M.visible = true; let face = Math.PI;
  if (T < I.W) { // 1) sai da floresta andando até o cristal
    const u = sm(Math.min(1, T / I.W)); M.position.lerpVectors(I.P0, I.P1, u); const st = Math.sin(T * 7); M.position.y = Math.max(0, terrY(M.position.x, M.position.z)) + Math.abs(st) * 0.14; M.rotation.z = st * 0.05;
    crystal.position.copy(I.C0).setY(I.C0.y + Math.sin(t * 2) * 0.2); pulse = 0.2; introSay(T < 3 ? 'Um jovem mago sai da floresta…' : '…e encontra um cristal de mana.');
    I.tc.set(M.position.x + 8, 4.5, M.position.z - 13); I.tl.copy(M.position).setY(2.2); if (T < 0.05) { I.cam.copy(I.tc); I.look.copy(I.tl); }
  } else if (T < I.W + I.C) { // 2) ergue a torre com magia
    const u = (T - I.W) / I.C, k = sm(u); M.position.copy(I.P1); M.rotation.z = 0; face = Math.atan2(-I.P1.x, -I.P1.z);
    towerG.visible = true; towerG.scale.set(TS * (0.35 + 0.65 * k), Math.max(0.001, TS * TOWER_GY * k), TS * (0.35 + 0.65 * k));
    I.v.set(0, full * k + CRY_Y * (0.4 + 0.6 * k), 0); crystal.position.lerpVectors(I.C0, I.v, sm(Math.min(1, u * 1.6))); pulse = 1.2;
    I.bt -= dt; if (I.bt <= 0) { I.bt = 0.12; const a = Math.random() * 6.28; burst3(new THREE.Vector3(Math.sin(a) * RT, full * k, Math.cos(a) * RT), 5, ['#b59cff', '#7fe3d4', '#ffd36a'][Math.floor(Math.random() * 3)]); }
    if (u < 0.02 && !I.r1) { I.r1 = 1; ringFx(new THREE.Vector3(0, 0.3, 0), RT + 4, '#b59cff'); SND.play('invocacao'); }
    introSay('Com o cajado, ele ergue uma torre de pedra!');
    I.tc.set(16, full * 0.55 + 8, RT + 34); I.tl.set(0, full * 0.45, 4);
  } else if (T < I.W + I.C + I.D) { // 3) a porta aparece e ele entra
    I.r1 = 0; towerG.visible = true; if (ENTR && !ENTR.visible) { ENTR.visible = true; burst3(I.DOOR.clone().setY(1.5), 30, '#ffd36a'); }
    towerG.scale.set(TS, TS * TOWER_GY, TS); crystal.position.set(0, full + CRY_Y + Math.sin(t * 1.4) * 0.25, 0); pulse = 0.3;
    const u = sm((T - I.W - I.C) / I.D); M.position.lerpVectors(I.P1, I.DOOR, u); M.position.y = 0.4 * (u > 0.8 ? 1 : 0) + Math.abs(Math.sin(T * 7)) * 0.12; face = Math.atan2(I.DOOR.x - I.P1.x, I.DOOR.z - I.P1.z);
    introSay('Agora ele sobe a escada até o topo…');
    I.tc.set(10, 9, RT + 30); I.tl.set(0, 3, RT * 0.6);
  } else { // 4) sobe a escada em caracol, andar por andar
    towerG.visible = true; towerG.scale.set(TS, TS * TOWER_GY, TS); if (ENTR) ENTR.visible = true;
    const k = (T - I.W - I.C - I.D) / I.F, i = Math.min(fl - 1, Math.floor(k)), u = Math.min(1, k - i), s = I.st[i];
    const a = s.a0 + u * s.span; M.position.set(Math.sin(a) * s.r * TS, (s.y0 + u * (s.y1 - s.y0)) * TS * TOWER_GY, Math.cos(a) * s.r * TS); face = a + Math.PI / 2;
    crystal.position.set(0, full + CRY_Y + Math.sin(t * 1.4) * 0.25, 0); pulse = 0.2;
    const ca = s.a0 + s.span / 2, wy = (s.y0 + 2.1) * TS * TOWER_GY; I.tc.set(Math.sin(ca) * 20, wy + 4, Math.cos(ca) * 20); I.tl.set(Math.sin(ca) * s.r * TS, wy, Math.cos(ca) * s.r * TS);
  }
  M.rotation.y = face;
  const kk = Math.min(1, dt * 2); I.cam.lerp(I.tc, kk); I.look.lerp(I.tl, kk);
}
function awakenFx(g, done) {
  const ov = $('awkFx'); $('awkN').textContent = `+${fmt(g)} Runa${g > 1 ? 's' : ''} Ancestra${g > 1 ? 'is' : 'l'}`; ov.hidden = false; ov.classList.remove('go'); void ov.offsetWidth; ov.classList.add('go');
  SND.play('invocacao'); AWK.t = 0; MIDLE.kind = 'stretch'; MIDLE.k = 0; MIDLE.dur = 2.4;
  if (THREEOK) { const base = new THREE.Vector3(0, TH + 0.2, 0); [0, 260, 560].forEach((d, i) => setTimeout(() => { ringFx(new THREE.Vector3(0, 0.3, 0), 10 + i * 9, ['#b59cff', '#7fe3d4', '#ffd36a'][i]); burst3(base.clone().setY(TH + CRY_Y), 40, ['#b59cff', '#7fe3d4', '#ffd36a'][i]); }, d)); }
  const F = $('awkFlash'); if (THREEOK && crystal) { const sp = toScreen(crystal.position); F.style.setProperty('--fx', (sp.x / innerWidth * 100).toFixed(1) + '%'); F.style.setProperty('--fy', (sp.y / innerHeight * 100).toFixed(1) + '%'); }
  setTimeout(() => { F.hidden = false; F.className = 'awkflash go'; SND.play('reliquia'); }, 700); // v238: o cristal brilha até cobrir a tela toda
  setTimeout(() => { ov.hidden = true; ov.classList.remove('go'); try { done(); } finally { AWK.shake = 0; AWK.t = -1; if (AWK.beam) AWK.beam.visible = false; } F.className = 'awkflash out'; }, 2000);
  setTimeout(() => { F.hidden = true; F.className = 'awkflash'; }, 3300);
}
function updateAwaken(dt) {
  if (AWK.t < 0) return; AWK.t += dt; const t = AWK.t; AWK.shake = Math.max(0, (t < 1.3 ? t / 1.3 : 1 - (t - 1.3) / 1.2)) * 1.0;
  if (!AWK.beam) { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.3, 'rgba(220,200,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 64);
    AWK.beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#d8c8ff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    AWK.beam.frustumCulled = false; scene.add(AWK.beam); }
  const B = AWK.beam, up = Math.min(1, t / 0.9), fade = t < 1.6 ? 1 : Math.max(0, 1 - (t - 1.6) / 1.4); B.visible = fade > 0;
  B.position.set(0, TH + CRY_Y + 80 * up, 0); B.scale.set(1.2 + 1.6 * Math.sin(Math.min(1, t / 1.3) * Math.PI) + 0.3 * Math.sin(t * 20), 160 * up + 0.01, 1.2 + 1.6 * Math.sin(Math.min(1, t / 1.3) * Math.PI) + 0.3 * Math.sin(t * 20));
  B.rotation.y = t * 2; B.material.opacity = fade; pulse = Math.max(pulse, fade * 1.2);
  if (t > 3.2) { AWK.t = -1; AWK.shake = 0; B.visible = false; }
}
function ringFx(at, R, color, inner = 0.85) { // v259: inner menor = anel mais grosso (feitiços)
  if (!THREEOK) return;
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(at.x, 0.3, at.z); fxLayer.add(m); fxList.push({ m, t: 0, life: 0.6, R });
}
// v259 (pedido do Vander): raio em zigue-zague, grosso, com contorno escuro e clarão no chão (antes era um cilindro fino)
function boltFx(p, color = '#e7dcff') {
  if (!THREEOK) return;
  jagFx(staffTip(), new THREE.Vector3(p.x, 0.8, p.z), color, 0.8, 0.6); // sai do cajado (vista de cima na horda: a linha aparece inteira)
  flashFx(new THREE.Vector3(p.x, 1.4, p.z), 10, color, 0.45);
}
function jagFx(a, b, color, w = 0.5, life = 0.5) { // linha quebrada de a até b: núcleo branco, cor por fora e traço preto (estilo desenho)
  const n = Math.max(4, Math.round(a.distanceTo(b) / 3)), pts = [a.clone()], d = b.clone().sub(a), side = new THREE.Vector3(-d.z, 0, d.x).normalize(); if (side.lengthSq() < 0.1) side.set(1, 0, 0);
  for (let i = 1; i < n; i++) { const k = i / n, q = a.clone().addScaledVector(d, k); q.addScaledVector(side, (Math.random() - 0.5) * 2.4).y += (Math.random() - 0.5) * 1.6; pts.push(q); }
  pts.push(b.clone()); const path = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  [[w * 1.9, '#05060c', 0.9, 0], [w * 1.35, color, 1, 1], [w * 0.55, '#ffffff', 1, 2]].forEach(([r, c, op, o]) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(path, pts.length * 2, r, 5, false), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false })); m.renderOrder = 30 + o; m.frustumCulled = false;
    fxLayer.add(m); fxList.push({ m, t: 0, life, jag: op });
  });
}
const FLASH_POOL = []; let _flashTex = null;
function flashTex() { // estrela de explosão de desenho: miolo branco, ponta na cor (o material tinge) e contorno preto
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.lineJoin = 'round';
  const burst = (r1, r2, n) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, r = i % 2 ? r2 : r1; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); };
  burst(58, 34, 9); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#05060c'; g.stroke();
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 34); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,.6)'); g.globalCompositeOperation = 'lighter'; burst(36, 22, 9); g.fillStyle = gr; g.fill();
  const t = new THREE.CanvasTexture(c); t.userData.keep = true; return t;
}
function flashFx(at, size, color, life = 0.35) { // clarão redondo que cresce e some (sprites reaproveitados)
  if (!THREEOK) return;
  let m = FLASH_POOL.pop();
  if (!m) m = new THREE.Sprite(new THREE.SpriteMaterial({ map: _flashTex || (_flashTex = flashTex()), depthWrite: false, transparent: true })); m.material.rotation = Math.random() * 6.28;
  m.material.color.set(color); m.material.opacity = 1; m.position.copy(at); m.scale.setScalar(size * 0.4); fxLayer.add(m); fxList.push({ m, t: 0, life, flash: size });
}
const FXK = { shake: 0 };
function fxShake(k) { if (reducedMo()) return; FXK.shake = Math.max(FXK.shake, k); } // tremidinha da câmera nos feitiços fortes
let _gustGeo = null;
function gustGeo() { // 7 braços em espiral (faixas que afinam nas pontas), achatados no chão: o redemoinho do Vendaval
  if (_gustGeo) return _gustGeo;
  const pos = [], idx = [], ARMS = 7, SEG = 18;
  for (let a = 0; a < ARMS; a++) {
    const a0 = a / ARMS * Math.PI * 2, base = pos.length / 3;
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG, r = 0.25 + 0.75 * u, th = a0 + u * 2.1, w = 0.07 * Math.sin(Math.PI * u) + 0.006;
      const nx = Math.cos(th), ny = Math.sin(th);
      pos.push(nx * (r - w), ny * (r - w), 0, nx * (r + w), ny * (r + w), 0);
      if (i < SEG) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return _gustGeo = g;
}
function gustFx(R, color) {
  if (!THREEOK) return;
  [[R, color, 1.1, 1], [R * 0.6, '#ffffff', 0.8, -1]].forEach(([r, c, life, dir]) => {
    const m = new THREE.Mesh(gustGeo(), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.4; m.userData.keepGeo = true; fxLayer.add(m); fxList.push({ m, t: 0, life, gust: r, dir });
  });
}
function updateFx(dt) {
  FXK.shake = Math.max(0, FXK.shake - dt * 2.2);
  for (let i = fxList.length - 1; i >= 0; i--) {
    const f = fxList[i]; f.t += dt; const k = f.t / f.life;
    if (k >= 1) { fxLayer.remove(f.m); if (f.flash) { FLASH_POOL.push(f.m); fxList.splice(i, 1); continue; } if (!f.gust && !f.rip) f.m.geometry.dispose(); f.m.material.dispose(); fxList.splice(i, 1); continue; }
    if (f.flash) { const e = 1 - (1 - k) * (1 - k); f.m.scale.setScalar(f.flash * (0.4 + 0.6 * e)); f.m.material.opacity = 1 - k * k; continue; }
    if (f.jag) { f.m.material.opacity = f.jag * (k < 0.6 ? (Math.random() < 0.15 ? 0.35 : 1) : 1 - (k - 0.6) / 0.4); continue; } // pisca e some
    if (f.gust) { const e = 1 - (1 - k) * (1 - k); f.m.scale.setScalar(f.gust * (0.3 + 0.75 * e)); f.m.rotation.z += dt * 3.2 * f.dir * (1 - k * 0.6); f.m.material.opacity = 0.9 * (1 - k) * Math.min(1, k * 6); continue; }
    if (f.R) f.m.scale.setScalar(0.2 * f.R + k * 0.8 * f.R); else if (f.col) { f.m.scale.x = f.m.scale.z = 0.6 + k * 0.5; f.m.scale.y = Math.min(1, k * 4); } else f.m.scale.x = f.m.scale.z = 1 - k * 0.6;
    f.m.material.opacity = (f.col ? 0.6 : 1) * (1 - k);
  }
  if (aimRing && spellAim) { const g = lastPointer && groundAt(lastPointer.x, lastPointer.y); if (g) aimRing.position.set(g.x, 0.35, g.z); }
}
let lastPointer = null;
if (THREEOK) {
  aimRing = new THREE.Mesh(new THREE.RingGeometry(5.6, 6, 48), new THREE.MeshBasicMaterial({ color: '#ff8a5b', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  aimRing.rotation.x = -Math.PI / 2; aimRing.visible = false; fxLayer.add(aimRing);
}
window.addEventListener('keydown', e => {
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === 'Escape' && spellAim) { setAim(null); return; }
  const sp = SPELLS.find(s => s.key === e.key); if (sp && H_.active) { e.preventDefault(); trySpell(sp); }
});

