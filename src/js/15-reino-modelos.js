/* ================= REINO VIVO: MODELOS (v287) =================
   Só o desenho: os três vilarejos do fundo em cada nível (0 = na névoa, 5 = completo), as partes que mexem, os moradores e as carroças.
   As regras ficam em 15-reino.js. As peças são montadas soltas e festaJunta() (15-festas-modelos.js) junta tudo em poucas malhas.
   Medidas: y = 0 é o chão do vilarejo; -z é o lado da torre (de onde a câmera olha). */
// cores da carroça de cada vilarejo: 'cor' segue a ordem do corpo e 'carga' a da carga, no topo de cada peça em modelos/carroca.py
const CARROCA = {
  moinho: { cor: ['#b4652c', '#8a4a20', '#f3dca6', '#f0cfa0', '#4a3226', '#6e3b22', '#f0b429', '#d8482e', '#a42c22', '#1c1218', '#ffffff', '#a4642e', '#c98a45', '#6b3d20', '#5d6378'],
    carga: ['#cfa468', '#7a4a26', '#f07a1e', '#4fa83a', '#e8b02e', '#d2a548', '#ee7a22', '#d2601a', '#e4c48c'] },
  forja: { cor: ['#6c7088', '#50546a', '#262a40', '#b4b4c2', '#23222e', '#4a2c28', '#f0b429', '#3566c4', '#22448e', '#14121c', '#ffffff', '#7c5638', '#a0744a', '#4c3426', '#565c72'],
    carga: ['#f0509a', '#c8327c', '#ff8cc0', '#35a8e8', '#1f7fc4', '#80d8ff', '#f4b826', '#d28e18', '#ffdc6a', '#565a70', '#7c8098'] },
  arqueiros: { cor: ['#d8cdb8', '#b8a88e', '#8a5630', '#dba894', '#4a3a30', '#6e3b22', '#f0b429', '#2f9448', '#1f6a36', '#1c1218', '#ffffff', '#96602e', '#bd8644', '#5f3a20', '#5d6378'],
    carga: ['#a4642e', '#5d6378', '#e4c48c', '#36a852', '#e0402e', '#8d93a8', '#f2e6cc', '#e0402e', '#7a3f1e', '#f2e6cc'] },
};
const REINO_ARTE = !THREEOK ? null : (() => {
  const T = THREE, mats = {}, M = c => mats[c] || (mats[c] = std(c)), GL = (c, k = 0.7) => mats['g' + c] || (mats['g' + c] = glow(c, k));
  const add = (g, geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = 1) => { const m = mesh(geo, mat, ...p); m.rotation.set(...r); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); g.add(m); return m; };
  const box = (x, y, z) => new T.BoxGeometry(x, y, z), cyl = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n), cone = (r, h, n = 10) => new T.ConeGeometry(r, h, n), sph = (r, a = 8, b = 6) => new T.SphereGeometry(r, a, b), ico = (r, d = 1) => new T.IcosahedronGeometry(r, d);
  const prisma = (w, h, d) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
  const grupo = (g, x, z, ry = 0, y = 0) => { const q = new T.Group(); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); return q; };
  const seco = o => { o.userData.noOutline = true; return o; };
  const LUZ = '#ffd977', MADEIRA = '#8a5a32', ESCURA = '#5a3a24';

  // modelo do Blender (modelos/reinos.py): a forma com contorno, os desenhos rentes e as luzes sem
  const VC = std('#ffffff', { vertexColors: true }), VL = new T.MeshBasicMaterial({ color: '#ffffff', vertexColors: true }); VC.userData.keep = VL.userData.keep = VL.userData.luz = true;
  const B = (g, nome, lugar, x = 0, y = 0, z = 0, ry = 0, s = 1) => { for (const f of ['', '_det', '_luz']) if (BLENDER[nome + f]) { const m = add(g, reinoGeo(nome + f, lugar), f === '_luz' ? VL : VC, [x, y, z], [0, ry, 0], s); if (f) seco(m); } };
  const PINT = {}, pinta = (nome, folha, clara) => PINT[nome + folha] || (PINT[nome + folha] = Object.assign(blenderGeo(nome, [folha, folha, clara, '#6a4a30', '#523722']).clone(), { userData: { keep: true } }));
  const arvore = (g, x, z, s = 1, c = '#5fae4a') => add(g, pinta('arv_bosque_copa', c, '#' + new T.Color(c).lerp(new T.Color('#fff2a0'), 0.3).getHexString()), VC, [x, -0.1, z], [0, x * 2, 0], s * 0.78);
  const seca = (g, x, z, s = 1) => { add(g, cyl(0.12 * s, 0.35 * s, 3 * s, 5), M('#4a4250'), [x, 1.5 * s, z], [0, 0, 0.1]); add(g, cyl(0.05 * s, 0.14 * s, 1.6 * s, 4), M('#4a4250'), [x + 0.5 * s, 2.6 * s, z], [0, 0, -0.9]); add(g, cyl(0.05 * s, 0.14 * s, 1.4 * s, 4), M('#4a4250'), [x - 0.5 * s, 2.3 * s, z], [0, 0, 1]); };
  const poste = (g, x, z, l = 'moinho') => B(g, 'vil_poste', l, x, 0, z);
  const cerca = (g, x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 1.6)), a = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i <= n; i++) add(g, box(0.24, 1.25, 0.24), M(MADEIRA), [x0 + (x1 - x0) * i / n, 0.6, z0 + (z1 - z0) * i / n]); for (const y of [0.5, 0.95]) add(g, box(L, 0.16, 0.12), M('#a8743f'), [(x0 + x1) / 2, y, (z0 + z1) / 2], [0, a, 0]); };
  const barraca = (g, x, z, l, ry = 0) => B(g, 'vil_barraca', l, x, 0, z, ry);
  const varal = (g, a, b, cores) => { const n = 11; for (let i = 0; i <= n; i++) { const u = i / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * 0.9, z = a[2] + (b[2] - a[2]) * u; if (i && i < n) { const m = add(g, cone(0.34, 0.8, 3), M(cores[i % cores.length]), [x, y - 0.4, z], [Math.PI, 0, 0], [1, 1, 0.25]); m.userData.noOutline = true; } if (i < n) { const v = (i + 1) / n, x2 = a[0] + (b[0] - a[0]) * v, y2 = a[1] + (b[1] - a[1]) * v - Math.sin(v * Math.PI) * 0.9, z2 = a[2] + (b[2] - a[2]) * v, d = new T.Vector3(x2 - x, y2 - y, z2 - z), m = add(g, cyl(0.04, 0.04, d.length(), 4), M('#3a3444'), [(x + x2) / 2, (y + y2) / 2, (z + z2) / 2]); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); m.userData.noOutline = true; } } };
  const canteiro = (g, x, z, w, d, terra, fn) => { seco(add(g, box(w, 0.3, d), M(terra), [x, 0.1, z])); fn(x, z, w, d); };
  const horta = (g, x, z, w, d, c) => canteiro(g, x, z, w, d, '#7a5234', () => { for (let i = 0; i < Math.round(w / 1.1); i++) for (let j = 0; j < Math.round(d / 1.1); j++) { const a = x - w / 2 + 0.6 + i * 1.1, b = z - d / 2 + 0.6 + j * 1.1; add(g, cone(0.22, 0.5, 5), M(c), [a, 0.4, b], [Math.PI, 0, 0]); seco(add(g, ico(0.3, 0), M('#5fbf4a'), [a, 0.8, b])); } });
  const alvo = (g, x, z, ry = 0) => { const q = grupo(g, x, z, ry); for (const s of [-0.5, 0.5]) add(q, box(0.15, 2.4, 0.15), M(MADEIRA), [s, 1.1, 0.25], [-0.15, 0, 0]); [['#fff6e0', 1], ['#e8453c', 0.74], ['#fff6e0', 0.48], ['#e8453c', 0.22]].forEach(([c, r], i) => { const m = add(q, cyl(r, r, 0.16, 18), M(c), [0, 1.7, -0.05 * i], [Math.PI / 2, 0, 0]); if (i) m.userData.noOutline = true; }); add(q, cyl(0.05, 0.05, 1.1, 4), M(MADEIRA), [0.2, 1.8, -0.6], [Math.PI / 2, 0, 0]); add(q, cone(0.18, 0.4, 3), M('#5fbf4a'), [0.2, 1.8, -1.15], [Math.PI / 2, 0, 0]); };
  const bandeira = (g, x, z, h, c) => { add(g, cyl(0.1, 0.13, h, 6), M(MADEIRA), [x, h / 2, z]); add(g, box(1.5, 2.1, 0.1), M(c), [x + 0.8, h - 1.2, z]); add(g, cone(0.75, 0.9, 3), M(c), [x + 0.8, h - 2.6, z], [Math.PI, Math.PI / 6, 0], [1, 1, 0.13]); add(g, sph(0.22), M('#f2c45a'), [x, h + 0.1, z]); };
  const bigorna = (g, x, z, s = 1) => { add(g, cyl(0.7 * s, 0.8 * s, 0.8 * s, 8), M(ESCURA), [x, 0.4 * s, z]); add(g, box(1.5 * s, 0.4 * s, 0.7 * s), M('#4a4e62'), [x, 1.25 * s, z]); add(g, box(0.7 * s, 0.5 * s, 0.5 * s), M('#4a4e62'), [x, 0.95 * s, z]); add(g, cone(0.33 * s, 0.8 * s, 6), M('#4a4e62'), [x - 1.05 * s, 1.25 * s, z], [0, 0, Math.PI / 2]); };
  const PRACA = { moinho: '#e2c48a', forja: '#8f8ba0', arqueiros: '#c9ae7c' };
  // o que cada vilarejo ganha em cada nível
  const casas1 = l => g => { B(g, 'vil_casa_' + l, l, -7.5, 0, 1, -0.25); B(g, 'vil_casa_' + l, l, 7.5, 0, 0, 0.25); B(g, 'vil_casa_' + l, l, 13.4, 0, 7, 0.4, 0.9); };
  const casa2 = (g, l) => B(g, 'vil_casa_' + l, l, -13.5, 0, 9.5, -0.4, 0.95), sobrado = (g, l) => { B(g, 'vil_sobrado_' + l, l, 7.4, 0, 10, 0.2); B(g, 'vil_poco', l, 0, 0, -3.5); poste(g, -3.9, -5, l); poste(g, 3.9, -5, l); };
  const festao = (g, c) => varal(g, [-3.9, 3.9, -5], [3.9, 3.9, -5], c);
  const NIVEL = {
    moinho: [null,
      g => { casas1('moinho')(g); for (const x of [-11, -6.7]) B(g, 'vil_trigo', 'moinho', x, 0, -10.6); arvore(g, -15.5, 4.5, 1.2, '#6fbf4a'); },
      g => { casa2(g, 'moinho'); horta(g, 6.6, -12.6, 6.6, 4, '#f08a2a'); B(g, 'vil_feno', 'moinho', 12.6, 0, -3.6, 0.4); B(g, 'vil_moinho2', 'moinho', -16, 0, -2); },
      g => { sobrado(g, 'moinho'); cerca(g, 11, -10.5, 16.5, -6.5); cerca(g, 16.5, -6.5, 18.6, -1); cerca(g, 11, -10.5, 11, -14.6); B(g, 'vil_ovelha', 'moinho', 14.6, 0, -11.2, 0.6); B(g, 'vil_ovelha', 'moinho', 16.8, 0, -8.2, -0.8, 0.9); B(g, 'vil_ovelha', 'moinho', 12.6, 0, -13.6, 2.2, 0.85); arvore(g, 17, 1.5, 1.1, '#6fbf4a'); },
      g => { B(g, 'vil_silo', 'moinho', -8.6, 0, 8.2); B(g, 'vil_trigo', 'moinho', -15.2, 0, -8.6, 0.25, 0.85); barraca(g, -5.6, -5.6, 'moinho', 0.5); barraca(g, 5.8, -6.2, 'arqueiros', -0.5); festao(g, ['#ffd23a', '#e8453c', '#fff6e0', '#5fd8ff']); },
      g => { B(g, 'vil_moinho', 'moinho', 0, 0, 9.5); B(g, 'vil_feno', 'moinho', -5.6, 0, 4.2, -0.5, 0.8); for (const s of [-1, 1]) poste(g, s * 3.2, 2.2); }],
    forja: [null,
      g => { casas1('forja')(g); bigorna(g, -3.4, -8.4, 1.2); B(g, 'vil_minerio', 'forja', -11, 0, -9.5, 0.4, 1.15); B(g, 'vil_minerio', 'elfica', -7.6, 0, -12, 1.8, 0.95); seca(g, -15.8, 5.6, 1); },
      g => { casa2(g, 'forja'); B(g, 'vil_forno', 'forja', 11.4, 0, -6.6, -0.35); B(g, 'vil_minerio', 'sombria', 15.8, 0, -3.4, 2.4); },
      g => { sobrado(g, 'forja'); // trilho com carrinho de minério
        for (let i = 0; i < 9; i++) add(g, box(0.4, 0.2, 2.2), M(ESCURA), [2.8 + i * 1.2, 0.15, -12.8]); for (const s of [-0.65, 0.65]) add(g, box(11, 0.18, 0.18), M('#8d93a8'), [7.6, 0.33, -12.8 + s]); add(g, box(2.4, 1.3, 1.6), M('#6a4a30'), [7.5, 1.2, -12.8]); add(g, box(2.55, 0.25, 1.75), M('#4a4e62'), [7.5, 1.85, -12.8]); for (const [a, c] of [[-0.6, '#ff6f9a'], [0.2, '#5fd8ff'], [0.8, '#ffd23a']]) add(g, new T.OctahedronGeometry(0.55, 0), GL(c, 0.5), [7.5 + a, 2.1, -12.8]); arvore(g, 17, 1, 1.1, '#4a8a5a'); },
      g => { B(g, 'vil_forno', 'forja', -8.8, 0, 7.6, 0.2, 1.15); barraca(g, -5.6, -5.4, 'forja', 0.5); bigorna(g, 5.6, -6.6); festao(g, ['#5fd8ff', '#ff6f9a', '#ffd23a']); B(g, 'vil_minerio', 'alvorada', -15.6, 0, -4.2, 0.8, 1.05); B(g, 'vil_minerio', 'forja', 14.5, 0, 13, 3, 1.05); },
      g => { B(g, 'vil_forja', 'forja', 0, 0, 10.4); add(g, box(0.9, 8, 0.9), M('#6a6478'), [6.6, 4, 4.4]); bigorna(g, 0, 1.4, 1.9); }], // o martelo é de partes()
    arqueiros: [null,
      g => { casas1('arqueiros')(g); alvo(g, -9.4, -9.5, 0.2); alvo(g, -6.2, -11.4, 0); arvore(g, -16, 4.5, 1.3, '#3f8a4a'); },
      g => { casa2(g, 'arqueiros'); for (let i = 0; i < 4; i++) { const a = 0.62 + i * 0.185; B(g, 'vil_estacas', 'arqueiros', Math.sin(a) * 17, 0, -Math.cos(a) * 17 + 2, Math.PI - a); } alvo(g, -12.6, -7.4, 0.5); },
      g => { sobrado(g, 'arqueiros'); bandeira(g, -5.6, -7.2, 6, '#2f9a5a'); bandeira(g, 4.2, -7.2, 6, '#2f9a5a'); arvore(g, 17.4, 0, 1.2, '#3f8a4a'); arvore(g, 12, 14.4, 1.4, '#4f9a4a'); },
      g => { barraca(g, 6.6, -4.4, 'arqueiros', -0.6); festao(g, ['#2f9a5a', '#ffd23a', '#fff6e0']); B(g, 'vil_arsenal', 'arqueiros', -8.4, 0, 8.6, -0.1); },
      g => { B(g, 'vil_vigia', 'arqueiros', 0, 0, 9.5); add(g, cyl(0.12, 0.12, 3, 6), M(MADEIRA), [0, 25.6, 9.5]); // torre de vigia
        for (const s of [-1, 1]) { const q = grupo(g, s * 2.3, 6.3, 0, 14.8); gente(q, '#2f7a45'); q.scale.setScalar(1.5); } }],
  };
  function gente(g, roupa) { add(g, cone(0.5, 1.25, 8), M(roupa), [0, 0.62, 0]); add(g, sph(0.33, 9, 7), M('#f3c79a'), [0, 1.42, 0]); add(g, cone(0.36, 0.5, 8), M(roupa), [0, 1.78, 0.04], [0.15, 0, 0]); for (const s of [-1, 1]) add(g, sph(0.05, 5, 4), M('#1a1420'), [s * 0.12, 1.45, -0.31]); }
  const COR = { rubro: { cor: '#c4384a', chao: '#4a8242', piso: '#c9b48e', pedra: '#a3a9be' }, azul: { cor: '#3a6fd1', chao: '#4a8242', piso: '#c8ccd8', pedra: '#cfd2de' }, elfica: { cor: '#4fae7a', chao: '#4f8f52', piso: '#e8e2cc', pedra: '#eef0f6' } };
  const TORRES = [[-8, -11, 22, 2.6], [10, -10, 25, 2.8], [-12, 6, 28, 3], [11, 7, 30, 3], [0, 0, 40, 4]]; // na ordem em que caem
  const ROUPA = { moinho: '#d8683a', forja: '#4a68a8', arqueiros: '#3a8a4a' };
  return {
    // peças dos níveis de..até (0 = vilarejo apagado)
    vila(id, de, ate) { const g = new T.Group();
      if (de === 0) { const viva = ate > 0; B(g, 'vil_chao', viva ? 'chao_' + id : 'ruina');
        if (!viva) { for (const [x, z, ry, k] of [[-7.5, 1, -0.25, 1], [7.5, 0, 0.35, 1.05], [13, 7, 0.4, 0.9], [-12, 9.5, -0.6, 0.95]]) B(g, 'vil_ruina', 'ruina', x, 0, z, ry, k); seca(g, -15, 4, 1.3); seca(g, 3, 8, 1.5); seca(g, 15, -5, 1.1); seca(g, -10, -9, 1.1); for (let i = 0; i < 7; i++) add(g, ico(0.5 + (i % 3) * 0.25, 0), M('#5f5d68'), [Math.sin(i * 2.4) * 11, 0.2, -5 + Math.cos(i * 2.4) * 8]); } }
      for (let l = Math.max(1, de + (de ? 1 : 0)); l <= ate; l++) NIVEL[id][l](g);
      return g; },
    // o que mexe: devolve [{ g, tipo }]
    partes(id, lv) { const L = [], pas = (k, x, y, z) => { const g = new T.Group(); B(g, 'vil_pas', 'moinho'); L.push({ raw: g, tipo: 'pas', p: [x, y, z], k, sp: 0.6 / Math.sqrt(k) }); };
      if (id === 'moinho') { if (lv >= 2) pas(0.42, -16, 5.4, -3.6); if (lv >= 5) pas(1.15, 0, 14.6, 5.4); }
      if (id === 'forja' && lv >= 5) { const g = new T.Group(); add(g, box(0.5, 5.4, 0.5), M(MADEIRA), [0, 2.7, 0]); add(g, box(1.6, 1.5, 2.6), M('#4a4e62'), [0, 5.4, 0]); add(g, box(1.75, 0.35, 2.75), M('#f2c45a'), [0, 5.4, 0]); L.push({ raw: g, tipo: 'martelo', p: [6.6, 2.4, 3.4], k: 1 }); }
      if (id === 'arqueiros' && lv >= 5) { const g = new T.Group(); add(g, box(3, 1.7, 0.1), M('#ffd23a'), [1.6, 0, 0]); add(g, cone(0.5, 0.9, 3), M('#2f9a5a'), [1.6, 0, -0.08], [0, 0, 0], [1, 1, 0.1]); L.push({ raw: g, tipo: 'bandeira', p: [0, 25.6, 9.5], k: 1 }); }
      return L; },
    morador(id) { const g = new T.Group(); gente(g, ROUPA[id]); return g; },
    puxa(id) { // cavalo e carroça, modelados no Blender (modelos/carroca.py); -z é a frente. anda(d, t, v): d = quanto já andou, v = 0 parada a 1 andando
      const g = new T.Group(), q = new T.Group(), A = CARROCA[id], pele = CARROCA.pele || (CARROCA.pele = std('#ffffff', { vertexColors: true })), luz = CARROCA.luz || (CARROCA.luz = std('#ffffff', { vertexColors: true, emissive: '#a04a80', emissiveIntensity: 0.35 })); q.rotation.y = Math.PI; g.add(q); pele.userData.keep = luz.userData.keep = true;
      const peca = (nome, pai, x = 0, y = 0, z = 0) => { const m = mesh(blenderGeo('car_' + nome, A.cor), pele, x, y, z); pai.add(m); return m; };
      peca('corpo', q); q.add(mesh(blenderGeo('car_carga_' + id, A.carga), id === 'forja' ? luz : pele)); const cab = peca('cabeca', q, 0, 2.2, 2.75); seco(peca('rosto', cab));
      const rodas = peca('rodas', q, 0, 0.95, -1.55), rabo = peca('rabo', q, 0, 1.85, 0.72), pernas = [[-1, 2.3], [1, 2.3], [-1, 1.02], [1, 1.02]].map(([s, z]) => peca('perna', q, s * 0.31, 1.15, z));
      g.userData.anda = (d, t, v) => { rodas.rotation.x = d / 0.99; pernas.forEach((p, i) => { p.rotation.x = Math.sin(d * 2.1 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.5 * v; }); // trote: as pernas andam cruzadas
        cab.rotation.x = v * Math.sin(d * 4.2) * 0.07 + (1 - v) * (0.05 + Math.max(0, Math.sin(t * 0.7)) ** 6 * 0.35); cab.rotation.y = (1 - v) * Math.sin(t * 0.43) * 0.22; rabo.rotation.z = Math.sin(t * (2 + v * 3)) * 0.22; rabo.rotation.x = -0.12 - v * 0.25; };
      outline(g).traverse(n => { if (n.userData.isHull) n.userData.sempre = true; }); return g; },
    /* ---------- v288: praça da amizade na estrada de cada reino (cresce com os corações) ---------- */
    praca(id, n) { const g = new T.Group(), c = COR[id]; seco(add(g, cyl(11.5, 21, 22, 26), M(c.chao), [0, -11, 0])); seco(add(g, cyl(7.2, 7.2, 0.24, 20), M(c.piso), [0, 0.02, 0])); seco(add(g, box(3.4, 0.22, 24), M(c.piso), [0, 0.01, 0]));
      { // tenda do embaixador
        const q = grupo(g, -6, 2.5, -0.5); add(q, cyl(2.1, 2.3, 2.6, 8), M('#fff6e0'), [0, 1.3, 0]); add(q, cone(2.9, 2.4, 8), M(c.cor), [0, 3.7, 0]); add(q, sph(0.28), M('#f2c45a'), [0, 5, 0]); add(q, box(1.2, 1.9, 0.3), M(ESCURA), [0, 0.95, -2.2]); }
      if (n >= 1) { for (const s of [-1, 1]) for (const z of [-8, 5]) poste(g, s * 2.7, z); { const q = grupo(g, 2.9, -2.5, 0.2); embaixador(q, id); q.scale.setScalar(1.25); } }
      if (n >= 2) { for (const s of [-1, 1]) bandeira(g, s * 4.6 - (s > 0 ? 0 : 1.6), 6.5, 7, c.cor); B(g, 'vil_barraca', id, 6.2, 0, 1.2, -0.5); }
      if (n >= 3) { add(g, cyl(2.1, 2.3, 0.9, 14), M('#a09cb0'), [6, 0.45, -5]); seco(add(g, cyl(1.8, 1.8, 0.06, 14), M('#5fc3f0'), [6, 0.92, -5])); add(g, cyl(0.35, 0.5, 2, 8), M('#c8c4d6'), [6, 1.5, -5]); add(g, sph(0.6), GL('#9fe8ff', 0.6), [6, 2.8, -5]); for (let i = 0; i < 5; i++) { const a = 2.2 + i * 0.5; add(g, ico(0.7), M('#4f9a4a'), [Math.sin(a) * 9.6, 0.5, Math.cos(a) * 9.6]); add(g, sph(0.28), M(c.cor), [Math.sin(a) * 9.6, 1.2, Math.cos(a) * 9.4]); } }
      if (n >= 4) { varal(g, [-2.7, 3.6, -8], [2.7, 3.6, -8], [c.cor, '#ffd36a', '#fff6e0']); varal(g, [-2.7, 3.6, 5], [2.7, 3.6, 5], ['#ffd36a', c.cor, '#fff6e0']); for (const s of [-1, 1]) { const q = grupo(g, s * 4.2, 8.2, 0); guarda(q, id); q.scale.setScalar(1.35); } }
      if (n >= 5) { for (const s of [-1, 1]) { add(g, box(1.7, 8, 1.7), M(c.pedra), [s * 3.6, 4, 9.6]); add(g, box(2.2, 0.7, 2.2), M('#f2c45a'), [s * 3.6, 8.2, 9.6]); } add(g, box(9.4, 1.5, 1.7), M(c.pedra), [0, 9, 9.6]); add(g, prisma(10, 1.8, 2), M(c.cor), [0, 9.7, 9.6]); add(g, new T.OctahedronGeometry(1.1, 0), GL('#7fe3d4', 0.7), [0, 12.6, 9.6], [0, 0, 0], [0.8, 1.4, 0.8]); }
      return g; },
    cavaleiro() { const g = new T.Group(), p = '#efe6da', c = '#c4384a'; add(g, box(0.95, 1, 2), M(p), [0, 1.5, 0.1]); add(g, box(1.1, 0.7, 1.3), M(c), [0, 1.65, 0.2]); add(g, box(0.5, 1.2, 0.6), M(p), [0, 2.3, -1], [-0.45, 0, 0]); add(g, box(0.5, 0.55, 1), M(p), [0, 2.8, -1.45]); add(g, box(0.16, 0.9, 0.5), M('#8a5a32'), [0, 2.75, -0.75], [-0.45, 0, 0]); for (const a of [-0.32, 0.32]) for (const [b, r] of [[-0.75, -0.5], [0.95, 0.5]]) add(g, box(0.26, 1.1, 0.26), M(p), [a, 0.55, b], [r, 0, 0]); add(g, box(0.2, 0.9, 0.25), M('#8a5a32'), [0, 1.6, 1.25], [0.5, 0, 0]);
      add(g, cyl(0.38, 0.5, 1.1, 8), M('#b8bccb'), [0, 2.6, 0.25]); add(g, sph(0.4), M('#b8bccb'), [0, 3.4, 0.25]); add(g, box(0.5, 0.14, 0.3), M('#1a1420'), [0, 3.42, -0.05]); add(g, cone(0.2, 0.7, 6), M(c), [0, 3.95, 0.3], [0.3, 0, 0]); add(g, cyl(0.08, 0.1, 4.2, 6), M('#f2c45a'), [0.6, 2.4, -1.2], [Math.PI / 2 - 0.08, 0, 0]); add(g, cone(0.17, 0.6, 6), M('#dfe6f4'), [0.6, 2.57, -3.5], [-Math.PI / 2, 0, 0]); add(g, box(0.16, 0.9, 0.75), M(c), [-0.55, 2.5, 0.1]); return g; },
    /* ---------- v288: Fortaleza Sombria; q = torres que já caíram (5 = virou a Fortaleza da Alvorada) ---------- */
    fortaleza(q) { const g = new T.Group(), luz = q >= 5, l = luz ? 'alvorada' : 'sombria'; B(g, 'fort_morro', l); B(g, 'fort_portao', l);
      TORRES.forEach(([x, z, h, r], i) => { if (luz || i >= q) B(g, 'fort_torre' + i, l, x, 0, z); else B(g, 'fort_toco', l, x, 0, z, i * 1.7, r * 1.05); });
      if (luz) { B(g, 'fort_grade', l); for (let i = 0; i < 14; i++) { const a = i * 0.45 + 0.12; if (Math.abs(a - Math.PI) > 0.42) arvore(g, Math.sin(a) * 19, Math.cos(a) * 19, 1.5, i % 2 ? '#e07ab8' : '#6fb84a'); } for (const s of [-1, 1]) bandeira(g, s * 8.4 - 0.8, -17.4, 8, '#f2bb3e'); }
      else { B(g, 'fort_presas', l); B(g, 'fort_espinhos', l); B(g, 'fort_cristais', l); }
      return g; },
    torreCaindo(i) { const g = new T.Group(); B(g, 'fort_torre' + i, 'sombria'); return g; },
    TORRES,
  };
  function embaixador(g, id) { const c = COR[id]; add(g, cone(0.55, 1.5, 9), M(c.cor), [0, 0.75, 0]); add(g, sph(0.36, 9, 7), M('#f3c79a'), [0, 1.65, 0]); add(g, cyl(0.38, 0.3, 0.3, 8), M('#f2c45a'), [0, 2, 0]); add(g, cyl(0.05, 0.05, 2.2, 5), M(MADEIRA), [0.6, 1.1, -0.1]); add(g, sph(0.16), M('#f2c45a'), [0.6, 2.25, -0.1]); for (const s of [-1, 1]) add(g, sph(0.05, 5, 4), M('#1a1420'), [s * 0.13, 1.68, -0.34]); }
  function guarda(g, id) { const c = COR[id]; add(g, cyl(0.4, 0.5, 1.3, 8), M(c.cor), [0, 0.65, 0]); add(g, sph(0.36), M('#b8bccb'), [0, 1.6, 0]); add(g, box(0.45, 0.12, 0.2), M('#1a1420'), [0, 1.6, -0.3]); add(g, cone(0.14, 0.45, 6), M(c.cor), [0, 2.1, 0]); add(g, cyl(0.05, 0.05, 2.8, 5), M(MADEIRA), [0.6, 1.4, 0]); add(g, cone(0.14, 0.45, 5), M('#dfe6f4'), [0.6, 3, 0]); }
})();
// v288: prêmio da Fortaleza Sombria (usa as mesmas peças extras dos mantos de festa, mas não é uma festa)
if (THREEOK) FESTA_ARTE.alvorada = {
  sol(g, y, z, s) { const T = THREE; const o = std('#ffd36a'); g.add(mesh(new T.CylinderGeometry(0.3 * s, 0.3 * s, 0.1 * s, 18).rotateX(Math.PI / 2), glow('#fff1a8', 0.7), 0, y, z)); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42, m = mesh(new T.ConeGeometry(0.09 * s, (i % 2 ? 0.34 : 0.5) * s, 4), o, Math.sin(a) * 0.52 * s, y + Math.cos(a) * 0.52 * s, z); m.rotation.z = -a; g.add(m); } },
  manto(hat, body) { this.sol(hat, 0.82, 0.02, 0.95); const T = THREE; for (const s of [-1, 1]) { const m = mesh(new T.OctahedronGeometry(0.16, 0), glow('#a06af0', 0.6), s * 0.62, 0.98, 0.1); m.scale.set(0.8, 1.3, 0.8); body.add(m); } },
  raposa(a) { const T = THREE; const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(0.2, 0.18, 0.09, 16, 1), std('#ffd36a'), 0, 0, 0)); for (let i = 0; i < 6; i++) { const u = i * Math.PI / 3; g.add(mesh(new T.ConeGeometry(0.045, 0.17, 4), std('#ffd36a'), Math.sin(u) * 0.17, 0.12, Math.cos(u) * 0.17)); } g.add(mesh(new T.OctahedronGeometry(0.07, 0), glow('#a06af0', 0.7), 0, 0.02, 0.2)); g.position.set(0, 0.32, -0.02); a.add(g); },
};
