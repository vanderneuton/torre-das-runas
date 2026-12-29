/* ================= FESTAS DO ANO: MODELOS (v286, artes aprovadas pelo Vander) =================
   Só o desenho das peças: enfeite de cada festa, bandeirolas da muralha, mantos do mago, acessórios da raposa e o que se pega.
   As regras (datas, atividade, prêmios) ficam em 15-festas.js. As peças são montadas soltas, com cores simples, e festaJunta()
   transforma tudo em poucas malhas (cor guardada no vértice), então cada festa custa poucos desenhos por quadro. */
const FESTA_ARTE = !THREEOK ? null : (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  const mats = {}, M = (c, o) => { const k = c + JSON.stringify(o || ''); return mats[k] || (mats[k] = std(c, o)); }, GL = (c, k = 0.6) => mats['g' + c + k] || (mats['g' + c + k] = glow(c, k));
  // aqui dentro ninguém contorna nem junta: festaJunta() faz isso no fim, uma vez só
  const outline = g => g, mergeByMat = g => g;
  const add = (g, geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = 1) => { const m = mesh(geo, mat, ...p); m.rotation.set(...r); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); g.add(m); return m; };
  const sph = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b), cyl = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n), cone = (r, h, n = 12) => new T.ConeGeometry(r, h, n), box = (x, y, z) => new T.BoxGeometry(x, y, z), tor = (r, t, a = 8, b = 28) => new T.TorusGeometry(r, t, a, b);
  const tube = (pts, r, n = 40) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 7, false);
  const ext = (s, d) => { const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -d / 2); return g; };
  const poly = pts => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; };
  const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; t.userData.keep = true; return t; };
  const rnd = (() => { let a = 77; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
  const fin = (G, g) => { const m = mergeByMat(g); G.add(m); return m; };
  // ---------- peças comuns ----------
  const pena = (g, L, w, c1, c2, p, r) => { const k = new T.Group(); add(k, sph(0.5, 12, 10), M(c1), [0, L * 0.5, 0], [0, 0, 0], [w, L, w * 0.35]); add(k, sph(0.5, 12, 10), M(c2), [0, L * 0.74, w * 0.1], [0, 0, 0], [w * 0.55, L * 0.32, w * 0.32]); add(k, cyl(w * 0.05, w * 0.05, L * 0.6, 5), M('#fff1c8'), [0, L * 0.32, w * 0.19]); k.position.set(...p); k.rotation.set(...r); k.updateMatrixWorld(true); [...k.children].forEach(o => { o.updateMatrix(); o.matrix.premultiply(k.matrix); o.matrix.decompose(o.position, o.quaternion, o.scale); g.add(o); }); };
  const metade = (s, folga = 0) => { const f = folga, q = new T.Shape(); q.moveTo(0, 0.5 + f); q.bezierCurveTo(s * 0.5, 0.85 + f, s * 1.2, 0.8 + f, s * (2.15 + f), 1.15 + f); q.bezierCurveTo(s * (2.1 + f), 0.2, s * (1.75 + f), -0.8 - f, s * 1.0, -0.82 - f); q.bezierCurveTo(s * 0.6, -0.8 - f, s * 0.35, -0.5 - f, 0, -0.2 - f); q.closePath();
    const h = new T.Path(); h.absellipse(s * 0.95, 0.1, 0.46 - f * 0.6, 0.27 - f * 0.6, 0, Math.PI * 2, false, s * 0.28); q.holes.push(h); return q; };
  const mascara = (g, k, p, cE, cD, z = 0.22) => { const m = new T.Group(); add(m, ext(metade(-1), z), M(cE)); add(m, ext(metade(1), z), M(cD)); add(m, ext(metade(-1, 0.13), z * 0.7), M('#f2c45a'), [0, 0, -z * 0.35]); add(m, ext(metade(1, 0.13), z * 0.7), M('#f2c45a'), [0, 0, -z * 0.35]);
    for (const s of [-1, 1]) { const a = add(m, tor(1, 0.09, 6, 26), M('#f2c45a'), [s * 0.95, 0.1, z * 0.5], [0, 0, s * 0.28], [0.47, 0.28, 0.7]); a.scale.z = 0.7; }
    add(m, new T.OctahedronGeometry(0.24, 0), GL('#ff5a8a', 0.4), [0, 0.42, z * 0.7], [0, 0, 0], [0.8, 1.2, 0.5]); m.scale.setScalar(k); m.position.set(...p); m.updateMatrixWorld(true); [...m.children].forEach(o => { o.updateMatrix(); o.matrix.premultiply(m.matrix); o.matrix.decompose(o.position, o.quaternion, o.scale); g.add(o); }); };
  const aboTex = {}; const aboboraMat = (cara, k = 1) => { const id = cara + '|' + k; if (aboTex[id]) return aboTex[id]; const W = 1024, H = 512; const rosto = (x, cor, borda) => { x.save(); x.translate(W * 0.25, H * 0.5); x.fillStyle = cor; x.strokeStyle = '#1a0a06'; x.lineWidth = 16; x.lineJoin = 'round';
      const p = L => { x.beginPath(); L.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0], q[1])); x.closePath(); if (borda) x.stroke(); x.fill(); };
      if (cara) { p([[-118, -28], [-88, -96], [-38, -22]]); p([[118, -28], [88, -96], [38, -22]]); p([[-15, 14], [0, -18], [15, 14]]); p([[-138, 28], [-96, 50], [-78, 34], [-60, 58], [-22, 62], [-12, 44], [12, 44], [22, 62], [60, 58], [78, 34], [96, 50], [138, 28], [104, 92], [70, 106], [54, 88], [36, 112], [-36, 112], [-54, 88], [-70, 106], [-104, 92]]); } x.restore(); };
    const map = tex(W, H, x => { x.fillStyle = '#f08a28'; x.fillRect(0, 0, W, H); for (let i = 0; i < 10; i++) { const c = (i + 0.25) / 10 * W + 26, gr = x.createLinearGradient(c - 22, 0, c + 22, 0); gr.addColorStop(0, 'rgba(150,50,10,0)'); gr.addColorStop(0.5, 'rgba(150,50,10,.75)'); gr.addColorStop(1, 'rgba(150,50,10,0)'); x.fillStyle = gr; x.fillRect(c - 22, 0, 44, H); } rosto(x, '#ffe066', true); });
    const em = tex(W, H, x => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); rosto(x, '#ffcf4a', false); }); const mt = toonMat({ color: '#ffffff', map, emissive: '#ffffff', emissiveMap: em, emissiveIntensity: k }); mt.userData.keep = true; return aboTex[id] = mt; };
  const abobora = (g, r, p, rot = 0, cara = 1) => { const q = sph(r, 60, 24), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(x, z), h = Math.hypot(x, z) / r, k = 1 + 0.07 * h * Math.abs(Math.cos(a * 5)) - 0.05 * h, dip = y > 0 ? 1 - 0.32 * Math.pow(Math.max(0, 1 - h), 2) : 1; P.setXYZ(i, x * k * 1.12, y * 0.84 * dip, z * k * 1.12); } q.computeVertexNormals();
    add(g, q, aboboraMat(cara), p, [0, rot, 0]); add(g, cyl(r * 0.09, r * 0.17, r * 0.42, 7), M('#4f7a34'), [p[0] + r * 0.03, p[1] + r * 0.82, p[2]], [0.1, 0, -0.22]); };
  const chapeuBruxa = (g, k, p, r) => { const h = new T.Group(), a = M('#33235a'), b = M('#ff8a2a'); add(h, cyl(1.05, 1.1, 0.09, 26), a); add(h, cyl(0.52, 0.62, 0.3, 20), a, [0, 0.17, 0]); add(h, cyl(0.635, 0.655, 0.2, 20), b, [0, 0.14, 0]); add(h, cyl(0.31, 0.53, 0.55, 18), a, [0, 0.57, 0]); add(h, cyl(0.15, 0.32, 0.46, 16), a, [-0.06, 1.02, -0.02], [0, 0, 0.28]); add(h, cone(0.155, 0.5, 12), a, [-0.25, 1.38, -0.03], [0, 0, 0.75]);
    add(h, box(0.32, 0.26, 0.06), M('#f2c45a'), [0, 0.15, 0.645]); add(h, box(0.17, 0.12, 0.08), a, [0, 0.15, 0.65]); h.scale.setScalar(k); h.position.set(...p); h.rotation.set(...r); g.add(outline(h)); return h; };
  let palhaM = null; const palhaMat = () => { if (palhaM) return palhaM; const t = tex(256, 256, (x, w) => { x.fillStyle = '#efcf74'; x.fillRect(0, 0, w, w); x.strokeStyle = '#c8973a'; x.lineWidth = 5; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(128, 128, 14 + i * 14, 0, 7); x.stroke(); } x.lineWidth = 2; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128); x.stroke(); } }); palhaM = std('#ffffff', { map: t }); palhaM.userData.keep = true; return palhaM; };
  const chapeuPalha = (g, k, p, r, fita = '#d8343a') => { const h = new T.Group(), pal = M('#e8c25e'), pe = M('#c99a3c'); add(h, cyl(1, 1.04, 0.07, 30), palhaMat()); add(h, cyl(0.47, 0.56, 0.42, 20), pal, [0, 0.23, 0]); add(h, sph(0.47, 18, 8), pal, [0, 0.43, 0], [0, 0, 0], [1, 0.32, 1]); add(h, cyl(0.545, 0.575, 0.14, 20), M(fita), [0, 0.12, 0]); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + rnd() * 0.2; add(h, cone(0.035, 0.22 + rnd() * 0.12, 4), pe, [Math.sin(a) * 1.07, 0, Math.cos(a) * 1.07], [Math.PI / 2, 0, -a, 'YXZ']).rotation.set(Math.PI / 2 + 0.2 * (rnd() - 0.5), 0, 0); const o = h.children[h.children.length - 1]; o.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.sin(a), -0.15 + rnd() * 0.3, Math.cos(a)).normalize()); }
    h.scale.setScalar(k); h.position.set(...p); h.rotation.set(...r); g.add(outline(h)); return h; };
  // abóbora leve (sem textura): serve nas bandeirolas e na fantasia dos monstros
  const aboboraLeve = (g, r, p, rot = 0) => { const q = new T.Group(); add(q, new T.SphereGeometry(r, 12, 7), M('#f08a28'), [0, 0, 0], [0, 0, 0], [1.12, 0.86, 1.12]); add(q, cyl(r * 0.09, r * 0.17, r * 0.42, 5), M('#4f7a34'), [0, r * 0.95, 0]);
    const lz = GL('#ffe066', 1), f = (pts, z) => { const m = add(q, new T.ShapeGeometry(poly(pts.map(a => [a[0] * r, a[1] * r]))), lz, [0, 0, z * r]); m.userData.noOutline = true; }; f([[-0.62, 0.1], [-0.42, 0.5], [-0.16, 0.12]], 1.03); f([[0.16, 0.12], [0.42, 0.5], [0.62, 0.1]], 1.03); f([[-0.66, -0.08], [-0.3, -0.24], [-0.12, -0.16], [0.12, -0.16], [0.3, -0.24], [0.66, -0.08], [0.4, -0.5], [0.14, -0.36], [-0.14, -0.36], [-0.4, -0.5]], 1.1);
    q.position.set(...p); q.rotation.y = rot; g.add(q); };
  // bandeirinhas entre as torres da muralha (e onde mais precisar)
  const varal = (g, A, B, cai, cores, tipo, k = 1, dens = 1.0) => { const N = 20, pt = u => V(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - Math.sin(u * Math.PI) * cai, A[2] + (B[2] - A[2]) * u); const pts = []; for (let i = 0; i <= N; i++) pts.push(pt(i / N).toArray()); g.add(outline(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), 14, 0.05 * k, 4, false), M('#4a3a2a'))));
    const L = Math.hypot(B[0] - A[0], B[2] - A[2]), n = Math.max(3, Math.floor(L / (1.05 * k) * dens)), ry = Math.atan2(-(B[2] - A[2]), B[0] - A[0]);
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, p = pt(u), s = tipo === 'sj' ? poly([[-0.4, 0], [0.4, 0], [0.4, -1.05], [0, -0.7], [-0.4, -1.05]]) : tipo === 'fita' ? poly([[-0.42, 0], [0.42, 0], [0, -1.0]]) : tipo === 'folha' ? poly([[-0.32, 0], [0.32, 0], [0.42, -0.45], [0, -0.95], [-0.42, -0.45]]) : null;
      if (tipo === 'abo') { const q = new T.Group(); if (i % 2) { aboboraLeve(q, 0.46, [0, -0.6, 0]); } else { const m = new T.Mesh(ext(morcegoS(), 0.08), M('#33235a')); m.scale.setScalar(0.75); m.position.y = -0.55; q.add(m); outline(q); } q.position.copy(p); q.rotation.y = ry + Math.PI; q.scale.setScalar(k); g.add(q); continue; }
      const m = new T.Mesh(ext(s, 0.05), M(cores[i % cores.length])); m.position.copy(p); m.rotation.set(0.12 * Math.sin(i * 2.1), ry, 0); m.scale.setScalar(k); g.add(outline(m)); } };
  function morcegoS() { return poly([[0, 0.28], [0.1, 0.42], [0.17, 0.26], [0.45, 0.3], [0.95, 0.5], [1.2, 0.05], [0.95, 0.08], [0.78, -0.18], [0.55, -0.02], [0.32, -0.3], [0.12, -0.14], [0, -0.4], [-0.12, -0.14], [-0.32, -0.3], [-0.55, -0.02], [-0.78, -0.18], [-0.95, 0.08], [-1.2, 0.05], [-0.95, 0.5], [-0.45, 0.3], [-0.17, 0.26], [-0.1, 0.42]]); }
  const muralha = (cores, tipo) => { const g = new T.Group(), R = CASTLE.R, half = GATE_W / 2 / R, len = Math.PI * 2 - 2 * half, NT = Math.max(4, Math.round(len * R / 34)), L = [half + 2.6 / R]; for (let i = 1; i < NT; i++) L.push(half + i / NT * len); L.push(Math.PI * 2 - half - 2.6 / R); const r = R - 3.6; for (let i = 0; i < L.length - 1; i++) { const m = (L[i] + L[i + 1]) / 2, P = a => [Math.sin(a) * r, 7.6, Math.cos(a) * r], C = [Math.sin(m) * r, 7.4, Math.cos(m) * r]; varal(g, P(L[i]), C, 1.0, cores, tipo, 1.25, 0.8); varal(g, C, P(L[i + 1]), 1.0, cores, tipo, 1.25, 0.8); const q = new T.Group(); add(q, cyl(0.12, 0.14, 7.8, 8), M('#6a4a30'), [C[0], 3.9, C[2]]); add(q, sph(0.28), M('#f2c45a'), [C[0], 7.85, C[2]]); g.add(outline(q)); } return g; };
  // xadrez da festa junina
  let xadrezT = null; const xadrez = (a, b, c) => { const t = tex(1024, 512, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); const s = 64; x.globalAlpha = 0.55; x.fillStyle = b; for (let i = 0; i < w; i += s) x.fillRect(i, 0, s / 2, h); for (let i = 0; i < h; i += s) x.fillRect(0, i, w, s / 2); x.globalAlpha = 0.9; x.fillStyle = c; for (let i = 0; i < w; i += s) x.fillRect(i + s * 0.72, 0, 5, h); for (let i = 0; i < h; i += s) x.fillRect(0, i + s * 0.72, w, 5); }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  const CARN = ['#ffd23a', '#2fbf5a', '#ff4f9a', '#3a8dff', '#a24aff'], SJ = ['#e8383a', '#ffd23a', '#2f9a4a', '#3a7dff', '#ff8a2a', '#ffffff'], PAS = ['#ff9ccf', '#fff0a0', '#a8e6b0', '#a8d8ff', '#d0b0ff'];

  const F = {};
  /* ================= NATAL (o pinheiro já existe; aqui só os prêmios) ================= */
  F.natal = {
    manto(hat, body) { const h = new T.Group(), w = M('#ffffff');
      add(h, sph(0.2), w, [0, -0.08, -0.9]); // pompom na ponta do capuz
      for (const [x, y, r] of [[-0.17, 0.62, 0.95], [0.17, 0.62, -0.95]]) add(h, sph(0.14, 10, 8), M('#2f9a4a'), [x, y, 0.33], [0, 0, r], [0.6, 1.35, 0.35]); for (const [x, y] of [[-0.06, 0.64], [0.07, 0.65], [0, 0.55]]) add(h, sph(0.075, 10, 8), GL('#ff3a4a', 0.25), [x, y, 0.44]); hat.add(outline(h));
      const b = new T.Group(); for (const [x, y, z, r] of [[0, 1.92, 0.5, 0.2], [-0.17, 1.93, 0.46, 0.15], [0.17, 1.93, 0.46, 0.15], [-0.1, 1.77, 0.6, 0.17], [0.1, 1.77, 0.6, 0.17], [0, 1.6, 0.66, 0.15], [0, 1.47, 0.7, 0.1]]) add(b, sph(r, 12, 10), w, [x, y, z]); for (const s of [-1, 1]) add(b, sph(0.1, 10, 8), w, [s * 0.09, 2.1, 0.43], [0, 0, s * 0.4], [1.3, 0.55, 0.8]); body.add(outline(mergeByMat(b, true))); },
    raposa(head, g) { const h = new T.Group(), c = M('#7a4a2a'); for (const s of [-1, 1]) { add(h, tube([[s * 0.08, 0.24, -0.04], [s * 0.17, 0.46, -0.06], [s * 0.3, 0.62, -0.04], [s * 0.3, 0.84, -0.02]], 0.035, 14), c); add(h, tube([[s * 0.19, 0.48, -0.06], [s * 0.36, 0.52, 0], [s * 0.46, 0.66, 0.03]], 0.028, 10), c); add(h, tube([[s * 0.29, 0.64, -0.04], [s * 0.18, 0.74, 0], [s * 0.17, 0.84, 0.02]], 0.026, 10), c); } add(h, sph(0.095), GL('#ff2a3a', 0.6), [0, -0.05, 0.51]); head.add(outline(h));
      const n = new T.Group(); add(n, tor(0.215, 0.05), M('#d0202c'), [0, 0, 0], [Math.PI / 2, 0, 0]); add(n, sph(0.085), GL('#ffd23a', 0.25), [0, -0.09, 0.23]); n.position.set(0, 0.84, 0.34); n.rotation.x = 0.35; g.add(outline(n)); } };

  /* ================= CARNAVAL ================= */
  F.carnaval = { cores: CARN, tipo: 'fita',
    enfeite(G) { G.add(peca3('carn'));
      for (let i = 0; i < 130; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 8; add(G, box(0.24, 0.03, 0.17), M(CARN[i % 5]), [Math.sin(a) * r, 0.1, Math.cos(a) * r], [0, rnd() * 6, 0]).userData.noOutline = true; } },
    peca(g, v = 0) { g.add(peca3('carn_peca', 'carn_peca_' + v % 3)); },
    manto(hat, body) { const h = new T.Group(); for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; pena(h, 1.25 - Math.abs(u) * 0.28, 0.3, CARN[i % 5], CARN[(i + 2) % 5], [u * 0.34, 0.42 - Math.abs(u) * 0.12, 0.05 - Math.abs(u) * 0.03], [-0.18, 0, -u * 0.95]); } add(h, new T.OctahedronGeometry(0.17, 0), GL('#ff4f9a', 0.4), [0, 0.6, 0.36], [-0.4, 0, 0], [0.85, 1.2, 0.5]); hat.add(outline(mergeByMat(h, true)));
      const m = new T.Group(); mascara(m, 0.185, [0, 2.29, 0.405], '#ff4f9a', '#ffd23a', 0.2); body.add(outline(mergeByMat(m, true)));
      const c = new T.Group(); for (let i = 0; i < 26; i++) { const a = -2.2 + i / 25 * 4.4; add(c, sph(0.075, 8, 6), GL(CARN[i % 5], 0.15), [Math.sin(a) * 0.6, 1.78 - Math.cos(a) * 0.16, Math.cos(a) * 0.62]); } body.add(outline(mergeByMat(c, true))); },
    raposa(head, g) { const h = new T.Group(); for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; pena(h, 0.72 - Math.abs(u) * 0.14, 0.17, CARN[i % 5], CARN[(i + 2) % 5], [u * 0.22, 0.2 - Math.abs(u) * 0.05, -0.12], [-0.12, 0, -u * 1.05]); } add(h, tube([[-0.29, 0.1, 0.02], [-0.2, 0.22, 0.13], [0, 0.27, 0.17], [0.2, 0.22, 0.13], [0.29, 0.1, 0.02]], 0.04, 20), M('#ffd23a')); add(h, new T.OctahedronGeometry(0.075, 0), GL('#ff4f9a', 0.4), [0, 0.29, 0.21]); head.add(outline(h));
      const n = new T.Group(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; add(n, sph(0.05, 8, 6), M(CARN[i % 5]), [Math.sin(a) * 0.23, 0, Math.cos(a) * 0.23]); } n.position.set(0, 0.84, 0.34); n.rotation.x = 0.35; g.add(outline(n)); } };

  /* ================= PÁSCOA ================= */
  F.pascoa = { cores: PAS, tipo: 'folha',
    enfeite(G) { const c = boneco('coe'); c.position.z = -1.5; G.add(c, peca3('pasc')); }, // o coelho de chocolate senta atrás do ninho
    peca(g, v = 0) { g.add(peca3('ovo_' + v % 3)); },
    manto(hat, body) { const h = new T.Group(); for (const s of [-1, 1]) { add(h, sph(0.5, 14, 12), M('#ffffff'), [s * 0.27, 1.05, -0.05], [-0.1, 0, -s * 0.16], [0.4, 1.35, 0.24]); add(h, sph(0.5, 14, 12), M('#ff9ccb'), [s * 0.275, 1.04, 0.03], [-0.1, 0, -s * 0.16], [0.22, 1.05, 0.16]); }
      ['#ffffff', '#ffe066', '#c8a0ff', '#ffffff', '#ffe066'].forEach((c, i) => { const a = (i - 2) * 0.5; const k = new T.Group(); for (let j = 0; j < 5; j++) { const b = j / 5 * 6.283; add(k, sph(0.075, 8, 6), M(c), [Math.cos(b) * 0.09, Math.sin(b) * 0.09, 0], [0, 0, 0], [1, 1, 0.6]); } add(k, sph(0.06, 8, 6), M(c === '#ffe066' ? '#ff8a3a' : '#ffd23a'), [0, 0, 0.04]); k.position.set(Math.sin(a) * 0.62, 0.64 * Math.cos(a) + 0.02, 0.36); k.rotation.set(-0.35, 0, -a); h.add(k); }); hat.add(outline(h));
      const c = new T.Group(); add(c, cone(0.16, 0.6, 10), M('#ff8a2a'), [0.62, 0.86, 0.62], [Math.PI, 0, 0.1]); for (const k of [-0.3, 0, 0.3]) add(c, cone(0.05, 0.28, 6), M('#3f9a4a'), [0.62 + k * 0.25, 1.27, 0.62], [0, 0, -k]); body.add(outline(c)); },
    raposa(head, g) { const h = new T.Group(); for (const s of [-1, 1]) { add(h, sph(0.5, 12, 10), M('#ffffff'), [s * 0.15, 0.6, -0.04], [-0.12, 0, -s * 0.22], [0.24, 0.78, 0.18]); add(h, sph(0.5, 12, 10), M('#ff9ccb'), [s * 0.152, 0.6, 0.02], [-0.12, 0, -s * 0.22], [0.13, 0.58, 0.12]); } add(h, tube([[-0.29, 0.08, 0], [-0.2, 0.24, 0.02], [0, 0.31, 0.02], [0.2, 0.24, 0.02], [0.29, 0.08, 0]], 0.04, 20), M('#ff7ab0')); head.add(outline(h));
      const n = new T.Group(); for (const s of [-1, 1]) add(n, cone(0.11, 0.2, 8), M('#7ec8ff'), [s * 0.11, 0, 0.02], [0, 0, s * Math.PI / 2], [1, 1, 0.6]); add(n, sph(0.055), M('#ffffff'), [0, 0, 0.05]); add(n, tor(0.21, 0.03), M('#7ec8ff'), [0, 0.02, -0.21], [Math.PI / 2, 0, 0]); n.position.set(0, 0.8, 0.58); n.rotation.x = 0.2; g.add(outline(n)); } };

  /* ================= SÃO JOÃO ================= */
  F.saojoao = { cores: SJ, tipo: 'sj',
    fogo() { const g = new T.Group(), d = peca3('sj_fogo_dentro', 'sj_fogo', true), f = peca3('sj_fogo', 'sj_fogo', true); f.userData.noOutline = false; g.add(f, d); return g; },
    balao(g, p, k, i) { const q = peca3('sj_balao', 'sj_balao_' + i % 5, true); q.userData.noOutline = false; q.position.set(...p); q.scale.setScalar(k); q.rotation.y = p[0]; g.add(q); },
    enfeite(G) { G.add(peca3('sj')); },
    chapeu: true, tecido: () => xadrezT || (xadrezT = xadrez('#d8302f', '#7a1418', '#ffe9b0')),
    manto(hat, body) { chapeuPalha(hat, 0.86, [0, 0.62, -0.03], [-0.12, 0, 0.05]); const c = new T.Group();
      for (const s of [-1, 1]) add(c, cone(0.17, 0.32, 10), M('#ffd23a'), [s * 0.17, 1.83, 0.6], [0, 0, s * Math.PI / 2], [1, 1, 0.55]); add(c, sph(0.09), M('#e8383a'), [0, 1.83, 0.64]); for (const [a, y, k, cc] of [[0.95, 0.72, 1, '#ffd23a'], [-0.85, 0.55, -1, '#2f9a4a'], [-1.2, 0.95, 1, '#3a7dff']]) add(c, box(0.28, 0.28, 0.03), M(cc), [Math.sin(a) * (0.98 - y * 0.32), y, Math.cos(a) * (0.98 - y * 0.32)], [-0.4, a, k * 0.12]); body.add(outline(c)); },
    raposa(head, g) { chapeuPalha(head, 0.4, [0, 0.27, -0.02], [-0.14, 0, 0.1]); const n = new T.Group(); add(n, tor(0.215, 0.05), M('#e8383a'), [0, 0, 0], [Math.PI / 2, 0, 0]); add(n, cone(0.2, 0.3, 3), M('#e8383a'), [0, -0.14, 0.23], [Math.PI, 0, 0], [1.15, 1, 0.3]); for (const [x, y] of [[-0.07, -0.08], [0.07, -0.08], [0, -0.17]]) add(n, sph(0.022, 6, 5), M('#ffffff'), [x, y, 0.275]); n.position.set(0, 0.84, 0.34); n.rotation.x = 0.2; g.add(outline(n)); } };

  /* ================= DIA DAS BRUXAS ================= */
  F.bruxas = { cores: null, tipo: 'abo',
    morcegos() { const G = new T.Group(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + (i % 2) * 0.4, R = 4.6 + (i % 3) * 1.1, q = new T.Group(), k = 1.25 + (i % 3) * 0.2; q.add(peca3('mrc_corpo', 'mrc'));
      for (const s of [-1, 1]) { const w = new T.Mesh(blenderGeo('mrc_asa', BONECO_PAL.mrc, s < 0), boneMats().fosco); w.position.set(s * 0.17, 0.08, -0.05); w.rotation.set(0, s * 0.3, s * [0.35, -0.1, 0.15][i % 3]); q.add(w); }
      q.position.set(Math.sin(a) * R, 7 + (i * 1.7) % 3.2, Math.cos(a) * R); q.scale.setScalar(k); q.rotation.set(0.15, a + Math.PI / 2, 0.15); G.add(q); } return G; }, // giram em volta, com a cara para onde vão
    enfeite(G) { G.add(peca3('bru'), peca3('bru_luz', 'bru_luz', true)); },
    peca(g, v = 0) { g.add(peca3('bru_doce', 'bru_doce_' + v % 3)); },
    chapeu: true, olhos: '#ffb02a',
    manto(hat, body) { chapeuBruxa(hat, 0.92, [0, 0.61, -0.04], [-0.13, 0, -0.06]); const c = new T.Group(); abobora(c, 0.24, [0.6, 0.86, 0.68], 0.5); add(c, cyl(0.014, 0.014, 0.16, 4), M('#4a2e1a'), [0.6, 1.14, 0.66]); body.add(outline(c)); },
    raposa(head, g) { const h = new T.Group(); abobora(h, 0.235, [0, 0.41, 0.0], 0.1); head.add(outline(h)); const w = new T.Group(); const asa = poly([[0, 0.1], [0.2, 0.42], [0.62, 0.56], [0.6, 0.28], [0.46, 0.27], [0.38, 0.06], [0.25, 0.12], [0.15, -0.08], [0, -0.1]]); for (const s of [-1, 1]) { const m = add(w, ext(asa, 0.05), M('#7a4ad0'), [s * 0.2, 0.9, -0.1], [0, s > 0 ? 0.35 : Math.PI - 0.35, 0]); } g.add(outline(w)); },
    fantasia(id, m) { // presa no corpo do monstro; entra no desenho em lote da horda
      const q = new T.Group();
      if (id === 'diabrete') aboboraLeve(q, 0.34, [0, 1.08, 0], 0.1);
      else if (id === 'esqueleto') chapeuBruxa(q, 0.42, [0, 1.63, 0], [-0.12, 0, 0.1]);
      else if (id === 'lobo') { const asa = poly([[0, 0.1], [0.3, 0.42], [0.95, 0.55], [0.85, 0.2], [0.62, 0.24], [0.5, -0.04], [0.3, 0.06], [0.2, -0.14], [0, -0.1]]); for (const s of [-1, 1]) add(q, ext(asa, 0.05), M('#ff8a2a'), [s * 0.2, 0.98, 0.05], [0, s > 0 ? 0.35 : Math.PI - 0.35, 0]); }
      else return; m.add(q); } };
  F.muralha = muralha; return F;
})();
// junta uma árvore de peças em poucas malhas. Peças foscas numa, as que brilham noutra (sem sombra de luz), e uma por textura.
// tudo = true põe tudo na malha que brilha, na ordem das peças (os balões usam isso para mostrar só os primeiros)
let _festM = null;
function festaMats() { if (!_festM) { _festM = { fosco: toonMat({ color: '#ffffff', vertexColors: true }), brilho: new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true }) }; for (const k in _festM) _festM[k].userData.keep = true; } return _festM; }
function festaJunta(root, tudo) {
  root.updateMatrixWorld(true); const by = new Map(), inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), rel = new THREE.Matrix4(), out = new THREE.Group(), FM = festaMats(), c = new THREE.Color();
  root.traverse(n => { if (!n.isMesh) return; const mt = n.material, em = mt.userData.luz || !mt.map && mt.emissive && mt.emissive.getHex() !== 0, k = em ? mt.emissiveIntensity : 0;
    const mat = mt.map ? mt : em || tudo ? FM.brilho : FM.fosco, key = mat.uuid + (n.userData.noOutline ? 's' : ''); if (!by.has(key)) by.set(key, { mat, sem: !!n.userData.noOutline, list: [] });
    const q = n.geometry.index ? n.geometry.toNonIndexed() : n.geometry.clone(); q.applyMatrix4(rel.copy(inv).multiply(n.matrixWorld));
    c.copy(mt.color); if (em && !mt.userData.luz) c.setRGB(Math.min(1, c.r * 0.7 + mt.emissive.r * k), Math.min(1, c.g * 0.7 + mt.emissive.g * k), Math.min(1, c.b * 0.7 + mt.emissive.b * k));
    by.get(key).list.push({ q, r: c.r, g: c.g, b: c.b }); n.geometry.dispose(); });
  for (const { mat, sem, list } of by.values()) {
    const N = list.reduce((t, x) => t + x.q.attributes.position.count, 0), P = new Float32Array(N * 3), Q = new Float32Array(N * 3), K = mat.map ? null : new Float32Array(N * 3), U = mat.map ? new Float32Array(N * 2) : null; let o = 0;
    for (const x of list) { const A = x.q.attributes, m = A.position.count; P.set(A.position.array, o * 3); Q.set(A.normal.array, o * 3); if (U) U.set(A.uv.array, o * 2);
      if (K) for (let i = 0; i < m; i++) { const s = mat === FM.brilho && A.normal.getY(i) < -0.25 ? 0.8 : 1, V = A.color; K[(o + i) * 3] = x.r * s * (V ? V.getX(i) : 1); K[(o + i) * 3 + 1] = x.g * s * (V ? V.getY(i) : 1); K[(o + i) * 3 + 2] = x.b * s * (V ? V.getZ(i) : 1); } o += m; x.q.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); if (K) geo.setAttribute('color', new THREE.BufferAttribute(K, 3)); if (U) geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    const m = new THREE.Mesh(geo, mat); out.add(m);
    if (!sem) { const h = new THREE.Mesh(hullGeo(geo), outlineMat()); h.userData.isHull = true; h.raycast = () => {}; m.add(h); }
  }
  return out;
}
