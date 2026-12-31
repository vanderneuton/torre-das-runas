// Colosso da Montanha (formas em modelos/gigantes.py, só as g_montanha_*): cores, juntas e animações. Usado por 16-gigante.js (teste).
// Uso no escopo do jogo:  const c = COLOSSO(); scene.add(c.g);  c.pose('andar', t)  com t em segundos do próprio movimento.
//   Passe também o dt, c.pose(nome, t, dt): ao trocar de movimento ele emenda um no outro em 0,45 s, sem pulo.
//   c.pose(nome, t): 'andar' e 'andarArvore' repetem sozinhos; os outros vão de 0 a COLOSSO_T[nome] segundos: 'arvore' (arranca uma e fica com ela; seguir com 'andarArvore' e, para largar, 'plantar'),
//   'rocha' (joga para o alto, pega e devolve ao chão), 'espreguicar', 'acenar' e 'troca' (na chegada: ajoelha e estende a mão com um cristal; parar no fim).
//   Pedido do Vander: ele NÃO é inimigo. Faz coisas diferentes no caminho e, quando chega, propõe uma troca. Nada de golpe na torre.
//   A volta diz o que aconteceu naquele instante: { pisou: 1 ou -1 (lado do pé, uma vez por passo) }.
//   c.avanco: quanto ele anda por segundo no 'andar' (vezes a escala do grupo); com isso o pé não escorrega no chão.
// Tamanho aprovado pelo Vander: escala 17 (uns 95 de altura), do azimute 3,72 com r = 262 até r = 72, y = terrY(x, z) - 1.
// De longe o material usa só 40% da névoa. A câmera precisa recuar e subir para caber a cabeça.
const COLOSSO_COR = ['#7a7896', '#bab8d4', '#56546f', '#8482a0', '#2f9434', '#62bf38', '#ffffff', '#bcd8f5', '#7a4a2a', '#1f8a5b', '#36b56e', '#1b1a2c', '#c9bb9a', '#2f57cf', '#ffd75a', '#f0463c'];
const COLOSSO_T = { andar: 2.6, andarArvore: 2.6, arvore: 6.2, plantar: 6.2, rocha: 7.6, espreguicar: 5.4, acenar: 4.4, troca: 5 };
// quadros-chave: [segundo, { mudanças }]. c: tronco (inclina, gira, tomba), h: agacha, k: cabeça, D e E: mãos (x, y, z a partir do quadril), d e e: dedos (0 aberto, 1 fechado),
// p e q: giro da palma da mão direita e da esquerda, b: barba aberta (boca), s: sobrancelha (-1 alta e simpática, 1 brava), x: tremor, o e u: cotovelo direito e esquerdo para baixo (0 a 1)
const COLOSSO_BASE = { c: [0.08, 0, 0], h: 0.06, k: [0, 0, 0], D: [1.85, -0.3, 0.35], E: [-1.85, -0.3, 0.35], d: 0.75, e: 0.75, p: 1.1, q: 1.1, b: 0, s: -0.9, x: 0, o: 0, u: 0 };
const COLOSSO_ATO = {
  arvore: [
    [0, {}],
    [0.8, { c: [0.12, -0.3, 0], k: [0.35, -0.35, 0], D: [2.0, 0.1, 0.9], d: 0.1 }], // vê a árvore
    [1.7, { c: [0.55, -0.35, -0.08], h: 0.42, k: [0.1, -0.2, 0], D: [1.25, -0.95, 1.75], E: [-1.7, -0.1, -0.2], d: 0, p: 1.5 }],
    [2.1, { c: [0.57, -0.35, -0.08], h: 0.44, k: [0.1, -0.2, 0], D: [1.25, -0.97, 1.75], E: [-1.7, -0.1, -0.2], d: 1, p: 1.5, s: 1 }], // agarra
    [2.5, { c: [0.5, -0.32, -0.05], h: 0.36, k: [0.1, -0.2, 0], D: [1.25, -0.9, 1.72], E: [-1.75, -0.1, -0.3], d: 1, p: 1.5, s: 1, x: 1 }],
    [3.0, { c: [0.47, -0.3, -0.03], h: 0.32, k: [0.05, -0.2, 0], D: [1.25, -0.84, 1.7], E: [-1.8, -0.1, -0.35], d: 1, p: 1.5, s: 1, x: 1 }], // faz força
    [3.35, { c: [-0.1, -0.1, 0.04], h: 0.02, k: [-0.2, -0.1, 0], D: [1.6, 1.3, 1.55], E: [-1.95, 0.1, -0.2], d: 1, p: 1.4, b: 0.5 }], // arranca
    [4.1, { c: [0, -0.15, 0], k: [-0.05, -0.45, 0.1], D: [1.5, 1.15, 1.6], d: 1, p: 1.4 }], // olha para ela
    [4.9, { c: [0.0, -0.15, 0], k: [0.0, -0.4, -0.1], D: [1.5, 1.2, 1.6], d: 1, p: 1.4 }],
    [6.2, { D: [1.95, 0.75, 1.15], d: 1, p: 1.3 }],
  ],
  rocha: [
    [0, {}],
    [0.9, { c: [0.6, 0, 0], h: 0.46, k: [0.1, 0, 0], D: [1.05, -0.95, 1.75], E: [-1.05, -0.95, 1.75], d: 0.1, e: 0.1, p: 1.5, q: 1.5 }],
    [1.3, { c: [0.6, 0, 0], h: 0.48, k: [0.1, 0, 0], D: [0.92, -0.98, 1.75], E: [-0.92, -0.98, 1.75], d: 0.35, e: 0.35, p: 1.5, q: 1.5 }],
    [1.8, { c: [0.46, 0, 0], h: 0.36, k: [0.1, 0, 0], D: [0.92, -0.7, 1.75], E: [-0.92, -0.7, 1.75], d: 0.35, e: 0.35, p: 1.5, q: 1.5, x: 1 }],
    [2.5, { c: [0.05, 0, 0], h: 0.2, k: [0.05, 0, 0], D: [0.92, 0.35, 1.8], E: [-0.92, 0.35, 1.8], d: 0.35, e: 0.35, p: 1.5, q: 1.5 }],
    [3.0, { c: [0.14, 0, 0], h: 0.34, k: [-0.1, 0, 0], D: [0.92, 0.05, 1.8], E: [-0.92, 0.05, 1.8], d: 0.35, e: 0.35, p: 1.5, q: 1.5 }], // pega impulso
    [3.3, { c: [-0.12, 0, 0], h: 0, k: [-0.4, 0, 0], D: [1.05, 1.75, 1.75], E: [-1.05, 1.75, 1.75], d: 0, e: 0, p: 1.5, q: 1.5, b: 0.6 }], // joga para o alto
    [4.1, { c: [-0.06, 0, 0], h: 0.05, k: [-0.55, 0, 0], D: [1.15, 1.35, 1.8], E: [-1.15, 1.35, 1.8], d: 0, e: 0, p: 1.5, q: 1.5, b: 0.7 }],
    [4.75, { c: [0, 0, 0], h: 0.05, k: [-0.25, 0, 0], D: [0.95, 1.2, 1.8], E: [-0.95, 1.2, 1.8], d: 0.3, e: 0.3, p: 1.5, q: 1.5, b: 0.4 }], // pega de volta
    [5.05, { c: [0.2, 0, 0], h: 0.38, k: [0.05, 0, 0], D: [0.92, 0.2, 1.8], E: [-0.92, 0.2, 1.8], d: 0.35, e: 0.35, p: 1.5, q: 1.5 }],
    [5.5, { c: [0.1, 0, 0], h: 0.2, k: [0.05, 0, 0], D: [0.92, 0.3, 1.8], E: [-0.92, 0.3, 1.8], d: 0.35, e: 0.35, p: 1.5, q: 1.5 }],
    [6.4, { c: [0.6, 0, 0], h: 0.48, k: [0.1, 0, 0], D: [0.92, -0.98, 1.75], E: [-0.92, -0.98, 1.75], d: 0.35, e: 0.35, p: 1.5, q: 1.5 }], // devolve ao chão
    [6.8, { c: [0.5, 0, 0], h: 0.4, k: [0.1, 0, 0], D: [1.25, -0.8, 1.7], E: [-1.25, -0.8, 1.7], d: 0, e: 0, p: 1.5, q: 1.5 }],
    [7.6, {}],
  ],
  espreguicar: [
    [0, {}],
    [0.9, { c: [0.24, 0, 0], h: 0.2, k: [0.35, 0.1, 0.1], D: [1.6, -0.1, 0.9], E: [-1.6, -0.1, 0.9] }], // sonolento
    [2.0, { c: [-0.18, 0, 0.06], h: 0, k: [-0.4, 0, 0.1], D: [2.15, 3.2, 0.2], E: [-2.35, 2.95, 0.2], d: 1, e: 1, p: 0.4, q: 0.4, o: 0.6, u: 0.6, b: 1.2 }], // boceja com os braços para cima
    [2.9, { c: [-0.24, 0, -0.1], h: 0, k: [-0.45, 0, -0.1], D: [2.05, 3.3, 0.0], E: [-2.3, 3.15, 0.0], d: 0.7, e: 0.7, p: 0.4, q: 0.4, o: 0.6, u: 0.6, b: 1.3, x: 0.5 }],
    [3.6, { c: [-0.15, 0, 0.05], h: 0, k: [-0.3, 0, 0], D: [2.8, 1.6, 0.3], E: [-2.8, 1.6, 0.3], d: 0, e: 0, p: 0.4, q: 0.4, b: 0.6 }],
    [4.4, { c: [0.14, 0, 0], h: 0.14, k: [0.1, -0.15, 0], D: [1.95, 0, 0.6], E: [-1.95, 0, 0.6], d: 0.4, e: 0.4 }],
    [5.4, {}],
  ],
  acenar: [
    [0, {}],
    [0.8, { c: [-0.02, 0, 0.1], k: [-0.1, 0, 0.12], D: [2.95, 2.55, 0.6], d: 0, p: -1.2, o: 1, b: 0.45, s: -1.4 }],
    [1.2, { c: [-0.02, 0, 0.05], k: [-0.1, 0, 0.06], D: [2.0, 3.05, 0.7], d: 0, p: -1.2, o: 1, b: 0.5, s: -1.4 }],
    [1.6, { c: [-0.02, 0, 0.1], k: [-0.1, 0, 0.12], D: [2.95, 2.55, 0.6], d: 0, p: -1.2, o: 1, b: 0.5, s: -1.4 }],
    [2.0, { c: [-0.02, 0, 0.05], k: [-0.1, 0, 0.06], D: [2.0, 3.05, 0.7], d: 0, p: -1.2, o: 1, b: 0.5, s: -1.4 }],
    [2.4, { c: [-0.02, 0, 0.1], k: [-0.1, 0, 0.12], D: [2.95, 2.55, 0.6], d: 0, p: -1.2, o: 1, b: 0.45, s: -1.4 }],
    [2.8, { c: [-0.02, 0, 0.05], k: [-0.1, 0, 0.06], D: [2.0, 3.05, 0.7], d: 0, p: -1.2, o: 1, b: 0.4, s: -1.4 }],
    [3.2, { c: [-0.02, 0, 0.08], k: [-0.1, 0, 0.08], D: [2.95, 2.55, 0.6], d: 0, p: -1.2, o: 1, b: 0.25, s: -1.4 }],
    [4.4, {}],
  ],
  troca: [
    [0, {}],
    [1.3, { c: [0.2, 0.1, 0], h: 0.62, k: [0, 0, 0], D: [1.9, 0.0, 0.8], E: [-1.75, -0.6, 0.9], d: 0.8, e: 0.6 }], // ajoelha
    [2.3, { c: [0.16, -0.05, 0], h: 0.62, k: [0.1, 0, 0.05], D: [1.35, 1.1, 1.65], E: [-1.75, -0.6, 0.9], d: 0.9, e: 0.6, p: 0, o: 1 }], // traz a mão fechada
    [3.0, { c: [0.2, -0.05, 0], h: 0.62, k: [0, 0, 0.08], D: [1.5, 1.2, 1.95], E: [-1.75, -0.6, 0.9], d: 0.12, e: 0.6, p: 0, o: 1, b: 0.35, s: -1.4 }], // abre: o cristal
    [5, { c: [0.19, -0.05, 0], h: 0.62, k: [0, 0, 0.12], D: [1.5, 1.26, 1.95], E: [-1.75, -0.6, 0.9], d: 0.12, e: 0.6, p: 0, o: 1, b: 0.3, s: -1.4 }],
  ],
};
function COLOSSO() {
  const g = new THREE.Group(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), QU = 1.62, L1 = 0.9, L2 = 1.24, C1 = 0.76, C2 = 0.5;
  const nevoa = m => { const n = m.clone(); n.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * 0.4);\n#endif'); }; n.userData.keep = true; return n; };
  const pele = nevoa(foeMats().pele), luz = nevoa(foeMats().rosto);
  const pc = (n, pai, x = 0, y = 0, z = 0, esp = false) => { const o = new THREE.Group(); o.position.set(x, y, z); pai.add(o); if (n) { o.add(mesh(blenderGeo('g_montanha_' + n, COLOSSO_COR, esp), pele)); } return o; };
  const corpo = pc('', g, 0, QU, 0); pc('corpo', corpo, 0, -QU, 0);
  const cab = pc('cabeca', corpo, 0, 1.7, 0.52), testa = pc('testa', cab, 0, 0.6, 0.45), barba = pc('barba', cab, 0, 0.08, 0.4), olhos = pc('', cab, 0, 0.36, 0);
  { const m = mesh(blenderGeo('g_montanha_cabeca_luz', ['#5df2ff', '#ffffff']), luz, 0, -0.36, 0); m.userData.noOutline = true; olhos.add(m); }
  const lados = [1, -1].map(s => { // 0: direito (x positivo), 1: esquerdo
    const e = s < 0, a = pc('braco', corpo, s * 1.5, 1.5, 0.05, e), b = pc('antebraco', a, 0, -L1, 0, e), m = pc('mao', b, 0, -0.92, 0.02, e), d = pc('dedos', m, 0, -0.46, 0, e), t = pc('pontas', d, 0, -0.3, 0, e), p = pc('polegar', m, s * 0.42, -0.14, 0.1, e);
    const coxa = pc('coxa', g, s * 0.56, QU, 0, e), canela = pc('canela', coxa, 0, -C1, 0, e), pe = pc('pe', canela, 0, -C2, 0, e); return { s, a, b, m, d, t, p, coxa, canela, pe };
  });
  const arvore = pc('arvore', g), rocha = pc('rocha', g), cristal = new THREE.Group(); cristal.add(mesh(new THREE.OctahedronGeometry(0.34, 0).scale(0.8, 1.35, 0.8), glow('#5df2ff', 0.5))); g.add(cristal); cristal.visible = false; outline(g); arvore.visible = rocha.visible = false;
  // braço: da posição da mão saem o ombro e o cotovelo (o cotovelo aponta para fora e para trás)
  const M4 = new THREE.Matrix4(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), base = (x, y, q) => { const z = V().crossVectors(x, y).normalize(); return q.setFromRotationMatrix(M4.makeBasis(x, y, z)); };
  const braco = (l, alvo, baixo = 0) => {
    const v = V(...alvo).sub(l.a.position), D = Math.min(L1 + L2 - 0.02, Math.max(0.6, v.length())), u = v.normalize(), polo = V(l.s * 0.75, -0.35, -0.75).lerp(V(l.s * 0.45, -1, -0.15), baixo); polo.addScaledVector(u, -polo.dot(u)).normalize();
    const k = (L1 * L1 + D * D - L2 * L2) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - k * k)), E = u.clone().multiplyScalar(k).addScaledVector(polo, h), F = u.clone().multiplyScalar(D).sub(E).normalize(), y1 = E.normalize().negate();
    const x = V().crossVectors(y1, polo.negate()).normalize(); base(x, y1, QA); l.a.quaternion.copy(QA); base(x, F.negate(), QB); l.b.quaternion.copy(QA.invert().multiply(QB));
  };
  // perna: o pé fica plantado onde o alvo manda, sempre deitado no chão
  const perna = (l, h, y, z, dedo = 0) => { const dy = h - y - 0.36, D = Math.min(C1 + C2 - 0.005, Math.hypot(dy, z)), a = Math.acos(Math.max(-1, Math.min(1, (C1 * C1 + D * D - C2 * C2) / (2 * C1 * D)))), j = Math.PI - Math.acos(Math.max(-1, Math.min(1, (C1 * C1 + C2 * C2 - D * D) / (2 * C1 * C2)))), r = Math.atan2(z, dy);
    l.coxa.position.y = h; l.coxa.rotation.x = -r - a; l.canela.rotation.x = j; l.pe.rotation.x = r + a - j + dedo; };
  const mao = (l, dedos, palma) => { l.m.rotation.y = -l.s * palma; l.d.rotation.x = -0.1 - dedos * 1.35; l.t.rotation.x = -0.15 - dedos * 1.5; l.p.rotation.set(-0.35 - dedos * 0.75, 0, l.s * (0.55 - dedos * 0.75)); };
  const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k, suave = k => k * k * (3 - 2 * k);
  const quadro = (ato, t) => { const Q = COLOSSO_ATO[ato]; let i = 0; while (i < Q.length - 2 && t > Q[i + 1][0]) i++; const [t0, a] = Q[i], [t1, b] = Q[i + 1], k = suave(Math.max(0, Math.min(1, (t - t0) / (t1 - t0)))), r = {}; for (const n in COLOSSO_BASE) r[n] = mix(a[n] ?? COLOSSO_BASE[n], b[n] ?? COLOSSO_BASE[n], k); return r; };
  const S = 0.42, DUTY = 0.62, T = COLOSSO_T.andar; let antes = [0, 0];
  const segura = (o, P, giro) => { o.position.copy(P); if (giro) o.rotation.set(...giro); };
  const palma = l => { l.d.updateWorldMatrix(true, false); return g.worldToLocal(l.m.localToWorld(V(0, -0.42, 0.3))); };
  const juntas = [corpo, cab, testa, barba]; lados.forEach(l => juntas.push(l.a, l.b, l.m, l.d, l.t, l.p, l.coxa, l.canela, l.pe)); let ultimo = null, foto = null, emenda = 1;
  function pose(nome, t, dt = 0) {
    if (nome !== ultimo) { if (dt && ultimo) { foto = juntas.map(j => [j.quaternion.clone(), j.position.clone()]); emenda = 0; } else emenda = 1; ultimo = nome; }
    if (nome === 'plantar') { nome = 'arvore'; t = COLOSSO_T.arvore - t; } // a mesma cena de trás para a frente
    const anda = nome === 'andar' || nome === 'andarArvore', out = {}; let P;
    if (anda) {
      const f = ((t / T) % 1 + 1) % 1, w = f * Math.PI * 2, sw = Math.sin(w), cw = Math.cos(w); P = JSON.parse(JSON.stringify(COLOSSO_BASE));
      const pisa = Math.exp(-(((f * 2) % 1)) * 9), h = 0.12 + 0.05 * Math.cos(2 * w) + 0.05 * pisa; // afunda quando o pé bate no chão
      P.c = [0.1 + 0.05 * pisa, 0.2 * cw, -0.075 * sw]; P.h = h; P.k = [0.02 - 0.07 * pisa + 0.03 * sw, -0.16 * cw + 0.1 * Math.sin(w / 1), 0.05 * sw];
      P.D = [1.9 + 0.06 * sw, -0.22 + 0.1 * Math.abs(cw), 0.4 - 0.85 * cw]; P.E = [-1.9 + 0.06 * sw, -0.22 + 0.1 * Math.abs(cw), 0.4 + 0.85 * cw]; P.d = 0.62 + 0.15 * cw; P.e = 0.62 - 0.15 * cw;
      if (nome === 'andarArvore') { P.D = [1.95, 0.75 + 0.08 * Math.sin(2 * w), 1.15 - 0.12 * cw]; P.d = 1; P.p = 1.3; }
      lados.forEach((l, i) => { const q = (f + i * 0.5) % 1; let y = 0, z, d = 0; if (q < DUTY) { z = S - 2 * S * q / DUTY; d = q < 0.07 ? -0.22 * (1 - q / 0.07) : q > DUTY - 0.1 ? 0.3 * (q - DUTY + 0.1) / 0.1 : 0; } else { const k = (q - DUTY) / (1 - DUTY), e = suave(k); z = -S + 2 * S * e; y = 0.34 * Math.sin(k * Math.PI); d = 0.3 * (1 - k) ** 2 - 0.22 * k * k; }
        perna(l, QU - h, y, z, d); if (q < antes[i]) out.pisou = l.s; antes[i] = q; });
    } else { P = quadro(nome, t); lados.forEach((l, i) => { const kj = nome === 'troca' ? suave(Math.min(1, t / 1.3)) : 0; perna(l, QU - P.h, i ? 0.3 * kj : 0, i ? 0.14 - 0.75 * kj : -0.14 + 0.55 * kj, i ? 0.9 * kj : 0); }); }
    const tr = P.x ? Math.sin(t * 46) * 0.018 * P.x : 0, resp = Math.sin(t * 2.1) * 0.012;
    corpo.position.set(tr, QU - P.h, 0); corpo.rotation.set(P.c[0] + resp, P.c[1], P.c[2] + tr); cab.rotation.set(P.k[0] - P.c[0] * 0.55, P.k[1] - P.c[1] * 0.4, P.k[2] + tr); cab.position.y = 1.7 - Math.max(0, P.c[0]) * 0.1;
    braco(lados[0], P.D, P.o); braco(lados[1], P.E, P.u); mao(lados[0], P.d, P.p); mao(lados[1], P.e, P.q);
    barba.rotation.set(0.62 * P.b - 0.06 - cab.rotation.x * 0.35 + Math.sin(t * 4.8 - 0.8) * 0.05, 0, Math.sin(t * 2.42 - 1) * 0.06); barba.position.y = 0.08 - 0.24 * P.b;
    testa.position.y = 0.61 - 0.06 * P.s; testa.rotation.x = 0.08 * P.s; olhos.scale.y = (t % 3.7) > 3.58 && P.s <= 0 ? 0.12 : 1 - 0.15 * P.s;
    if (emenda < 1) { emenda = Math.min(1, emenda + dt / 0.45); const k = suave(emenda); juntas.forEach((j, i) => { j.quaternion.copy(foto[i][0].clone().slerp(j.quaternion.clone(), k)); j.position.lerpVectors(foto[i][1], j.position.clone(), k); }); }
    // o que ele carrega
    g.updateMatrixWorld(true); arvore.visible = nome === 'arvore' || nome === 'andarArvore'; rocha.visible = nome === 'rocha';
    arvore.scale.setScalar(nome === 'arvore' ? Math.max(0.01, suave(Math.min(1, t / 0.8))) : 1); rocha.scale.setScalar(nome === 'rocha' ? Math.max(0.01, suave(Math.min(1, Math.min(t, COLOSSO_T.rocha - t) / 0.8))) : 1); // crescem do chão em vez de brotar de uma vez
    if (arvore.visible) { const p = palma(lados[0]), k = nome === 'arvore' ? suave(Math.max(0, Math.min(1, (t - 3.0) / 0.4))) : 1, fim = nome === 'arvore' ? suave(Math.max(0, Math.min(1, (t - 4.9) / 1.3))) : 1; if (nome === 'arvore' && t < 2.1) p.copy(COLOSSO.pega || p); segura(arvore, p, [0.12 * k - 0.6 * fim + (P.x ? tr * 3 : 0), 0, -0.12 * k - 0.3 * fim]); }
    if (rocha.visible) { const m = palma(lados[0]).add(palma(lados[1])).multiplyScalar(0.5); rocha.rotation.x = 0; if (t < 1.3) m.copy(COLOSSO.pedra || m); if (t > 6.4) m.copy(COLOSSO.volta || m); if (t > 3.3 && t < 4.75) { const k = (t - 3.3) / 1.45; m.copy(COLOSSO.sobe || m).lerp(COLOSSO.desce || m, k); m.y += 7.5 * k * (1 - k); rocha.rotation.x = -suave(k) * Math.PI * 2; } rocha.position.copy(m); }
    cristal.visible = nome === 'troca' && t > 2.5; if (cristal.visible) { const k = suave(Math.min(1, (t - 2.5) / 0.7)); cristal.position.copy(palma(lados[0])); cristal.position.y += 0.35 + 0.35 * k + Math.sin(t * 2.4) * 0.06; cristal.scale.setScalar(Math.max(0.01, k * 1.15)); cristal.rotation.y = t * 1.5; }
    return out;
  }
  // onde a árvore e a rocha esperam no chão e de onde a rocha sai: tirado das próprias poses
  pose('arvore', 2.1); COLOSSO.pega = arvore.position.clone(); pose('rocha', 1.3); COLOSSO.pedra = rocha.position.clone(); pose('rocha', 3.3); COLOSSO.sobe = rocha.position.clone(); pose('rocha', 4.75); COLOSSO.desce = rocha.position.clone(); pose('rocha', 6.4); COLOSSO.volta = rocha.position.clone(); pose('andar', 0);
  return { g, pose, avanco: 2 * S / DUTY / T };
}
