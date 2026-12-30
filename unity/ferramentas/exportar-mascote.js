// Leva para a versão em Unity a raposa da aba Mascote em camadas (caudas, corpo, cabeça, olhos fechados e acessório), para ela se mexer.
// Uso: node unity/ferramentas/exportar-mascote.js      (grava b_pet_* em unity/TorreDasRunas/Assets/Resources/Icones)
const fs = require('fs'), path = require('path'), abrir = require('./abrir-jogo.js'), SAI = process.env.SAIDA || path.resolve(__dirname, '../TorreDasRunas/Assets/Resources/Icones');
const naPagina = async () => {
  const N = 384, ico = {}; thumbInit(); const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.008;
  const tela = async src => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').drawImage(im, 0, 0); return c; };
  const monta = (st, p, h) => { S.skins = { mage: 'classico', pet: p, hat: h, own: {} }; const g = buildPet(st), ud = g.userData; g.scale.setScalar(1); g.rotation.y = st === 0 ? 0.2 : -0.5; g.traverse(n => { if (n.userData.isHull) n.material = outlineMat(); }); if (!ud.egg) { petPose(ud, 0, false, false, 1); ud.head.rotation.set(0.02, 0.22, 0.05); } return g; };
  const foto = async (g, st) => {
    thumbR.setSize(768, 768); const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 2.6, 3); cena.add(sol); cena.add(g);
    const R = st === 0 ? 0.72 : st < 3 ? 1.12 : 1.26, cx = st === 0 ? 0 : 0.1, cy = st === 0 ? 0.56 : st < 3 ? 0.86 : 0.94, cam = new THREE.OrthographicCamera(-R, R, R, -R, 0.1, 30); cam.position.set(cx, cy + 1.1, 8); cam.lookAt(cx, cy, 0); thumbR.render(cena, cam); cena.remove(g); return tela(arteLinha(thumbR.domElement, N, 5)); };
  const so = (g, L) => g.children.forEach(c => { c.visible = L.includes(c); }), M = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const metade = (ud, k) => { petPose(ud, 0, false, false, 1); for (let i = 0; i < ud.n; i++) if (ud.n > 1 && i % 2 !== k) ud.tails.setMatrixAt(i, zero); ud.tails.instanceMatrix.needsUpdate = true; };
  const muda = (a, b) => { const x = b.getContext('2d'), A = a.getContext('2d').getImageData(0, 0, N, N).data, I = x.getImageData(0, 0, N, N), B = I.data; let n = 0; for (let i = 0; i < B.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) + Math.abs(A[i + 3] - B[i + 3]) < 12) B[i + 3] = 0; else if (B[i + 3]) n++; x.putImageData(I, 0, 0); return n > 60; };
  const skins = S.skins;
  for (let st = 0; st < PET_ST.length; st++) {
    let corpo0, cabeca0;
    for (const s of SKINS.pet) {
      const k = `b_pet_${st}_${s.id}_`, g = monta(st, s.id, 'none'), ud = g.userData; if (ud.egg) { ico[k + 'corpo'] = (await foto(g, st)).toDataURL('image/png'); disposeTree(g); continue; }
      so(g, [ud.tails]); for (const m of ud.n > 1 ? [0, 1] : [0]) { metade(ud, m); ico[k + 'cauda' + m] = (await foto(g, st)).toDataURL('image/png'); }
      so(g, [ud.body, ud.legs]); const a = await foto(g, st); ico[k + 'corpo'] = a.toDataURL('image/png'); so(g, [ud.head]); const b = await foto(g, st); ico[k + 'cabeca'] = b.toDataURL('image/png'); if (s.id === 'natural') { corpo0 = a; cabeca0 = b; }
      // olhos fechados: o mesmo rosto, com a peça de dormir
      const P = petPal(st), claro = '#' + new THREE.Color(P.fur).lerp(new THREE.Color(P.cream), 0.4).getHexString(), aberto = ud.head.children.filter(c => c.isMesh).pop(); aberto.visible = false; const r = new THREE.Mesh(blenderGeo('pet_rosto_dorme', [P.fur, P.cream, P.dark, '#170f1e', '#ffffff', claro]), aberto.material); ud.head.add(r); ico[k + 'pisca'] = (await foto(g, st)).toDataURL('image/png'); disposeTree(g);
    }
    if (st) for (const h of SKINS.hat) { if (h.id === 'none') continue; const g = monta(st, 'natural', h.id), ud = g.userData, resto = g.children.filter(c => ![ud.body, ud.head, ud.legs, ud.tails].includes(c)); so(g, [ud.body, ud.legs, ...resto]); const a = await foto(g, st); if (muda(corpo0, a)) ico[`b_petc_${st}_${h.id}_corpo`] = a.toDataURL('image/png'); so(g, [ud.head]); const b = await foto(g, st); if (muda(cabeca0, b)) ico[`b_petc_${st}_${h.id}_cabeca`] = b.toDataURL('image/png'); disposeTree(g); }
  }
  S.skins = skins; lin.value = lin0;
  // só o pedaço pintado, com o lugar dele no quadro (0 a 1)
  const J = { fotos: [] }; for (const nome in ico) { const im = new Image(); im.src = ico[nome]; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, N, N).data; let x0 = N, y0 = N, x1 = -1, y1 = -1; for (let i = 0; i < N * N; i++) if (d[i * 4 + 3] > 3) { const a = i % N, b = i / N | 0; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(N - 1, x1 + 1); y1 = Math.min(N - 1, y1 + 1); const w = x1 - x0 + 1, h = y1 - y0 + 1, q = document.createElement('canvas'); q.width = w; q.height = h; q.getContext('2d').drawImage(c, -x0, -y0); ico[nome] = q.toDataURL('image/png'); const e = v => +(v / N).toFixed(5); J.fotos.push({ nome, grupo: -1, x: e(x0), y: e(y0), w: e(w), h: e(h) }); }
  return { ico, J };
};
(async () => {
  const save = { v: 3, eco253: 1, bal282: 1, castle: 5, intro: 1, lifeMana: 1e15, allTimeMana: 1e15, mana: 1e15, wave: 9, gens: { faisca: 2 }, upgrades: {}, path: '', abas: { tudo: 1, a: {}, v: {} } };
  const { browser, p, sim } = await abrir(save); const { ico: r, J } = await sim(naPagina); await browser.close(); fs.writeFileSync(path.join(SAI, '..', 'mascote.json'), JSON.stringify(J)); for (const k in r) fs.writeFileSync(path.join(SAI, k + '.png'), Buffer.from(r[k].split(',')[1], 'base64')); console.log(Object.keys(r).length + ' imagens');
})();
