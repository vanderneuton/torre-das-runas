/* ================= PLACA DA HORDA (pedido do Vander) =================
   A placa "Horda N" é um modelo do Blender (modelos/horda.py) fotografado uma vez e guardado no aparelho, em duas cores: a comum e a da
   Lua de Sangue. Os olhos da caveira são outra foto, no mesmo lugar, que acende de vez em quando. As letras são do jogo (css/15-horda.css). */
const HORDA_KEY = 'torre-horda', HORDA_OLHO = ['#ff5a2a', '#ffe27a'];
const HORDA_PAL = {
  placa: ['#3b2a63', '#6a52a0', '#4a5070', '#a9b1d0', '#f2b838', '#ffe08a', '#f4eeda', '#cfb98c', '#1a0c1c', '#b8323f', '#e8505a'],
  sangue: ['#8c1626', '#d8404e', '#4a2034', '#b0607a', '#f2b838', '#ffe08a', '#ffe9d8', '#d99a86', '#1a060c', '#5e0814', '#a81e30'],
};
async function artesHorda() {
  if (!THREEOK) return;
  const t = artesHorda.toString() + arteLinha.toString() + JSON.stringify([HORDA_PAL, HORDA_OLHO]) + BLENDER.horda_placa.join() + BLENDER.horda_olhos.join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = await jogoBanco(null, HORDA_KEY) || {};
  if (c.h !== h) {
    if (!thumbInit()) return; const L = 720, A = 336, lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.004; c = { h };
    const cam = new THREE.OrthographicCamera(-2.85, 2.85, 1.7, -0.96, 0.1, 30); cam.position.set(0, 0, 8); thumbR.setSize(L, A);
    const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#e4e8ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 3, 4); cena.add(sol);
    for (const [n, peca, cor] of [['placa', 'horda_placa', HORDA_PAL.placa], ['sangue', 'horda_placa', HORDA_PAL.sangue], ['olhos', 'horda_olhos', HORDA_OLHO]]) {
      const mat = n === 'olhos' ? new THREE.MeshBasicMaterial({ vertexColors: true }) : toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), g = new THREE.Group(); g.add(new THREE.Mesh(blenderGeo(peca, cor), mat));
      if (n !== 'olhos') outline(g); cena.add(g); g.updateMatrixWorld(true); thumbR.render(cena, cam);
      c[n] = n === 'olhos' ? thumbR.domElement.toDataURL('image/webp', 0.92) : arteLinha(thumbR.domElement, L, 7, A); cena.remove(g); mat.dispose();
    }
    lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); jogoBanco(c, HORDA_KEY);
  }
  const e = $('hint'); for (const n of ['placa', 'sangue', 'olhos']) e.style.setProperty('--h-' + n, `url(${c[n]})`);
  e.classList.add('arte');
}
