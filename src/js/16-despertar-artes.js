/* ================= DESPERTAR (pedido do Vander): câmara das runas em 3D no alto e artes do Blender no cristal, na árvore e nos seis desafios ================= */
const DESPERTAR_KEY = 'torre-despertar';
const CAMARA_PAL = {
  sala_aw_parede: ['#4a3396', '#5a42aa', '#7a6ac8', '#e8b84a', '#2a1c60'], sala_aw_janela: ['#e8b84a', '#1b1c62', '#fff1a8', '#fff6d8'], sala_aw_chao: ['#3a2a78', '#46348c', '#8ff4e0'],
  sala_aw_altar: ['#6f62b8', '#a79ae8', '#e8b84a'], sala_aw_cristal: ['#eafffb', '#3fd0b8', '#7fe3d4', '#f2c04a', '#ffffff'], sala_aw_monolito: ['#5f5a9c', '#8d88cc', '#8ff4e0'],
  sala_aw_arvore: ['#8a7ad8', '#b9adf4', '#ffd23f', '#3fd8b8', '#ff6a8a', '#5fb0ff', '#ff9a4a', '#ffffff', '#e8b84a'],
};
// retratos: [cores, giro para o lado]
const DESPERTAR_PAL = {
  despertar: [['#eafffb', '#3fd0b8', '#7fe3d4', '#f2b838', '#ffe08a', '#8d80d8'], 0], arvore: [['#9a8ae0', '#c6bcf8', '#ffd23f', '#3fd8b8', '#ff6a8a', '#5fb0ff', '#ff9a4a', '#ffffff', '#f2b838'], 0],
  silencio: [['#6a3ab8', '#9a6ae0', '#f6ecd0', '#aab2cc', '#f2b838', '#2a2f48'], -0.45], maos: [['#f4c08a', '#d99a66', '#2f7f9a', '#f2b838', '#e0b070', '#b8824a'], -0.15],
  poucos: [['#ffb53d', '#ffe6a8', '#ffffff', '#141024', '#6b5a78', '#8a7a98', '#ff8a6a'], -0.15], vidro: [['#6fc8f4', '#d4f3ff', '#f2b838', '#ffffff', '#3a86b8'], -0.25],
  furia: [['#e0303c', '#ff7a68', '#fff1d0', '#ffe45a', '#1a0c18', '#ffffff', '#ff9326'], -0.15], noite: [['#ffe9a8', '#eac25a', '#fff6c8', '#8a7ae0', '#c8bcff'], 0],
};
let ARTE_DESPERTAR = ''; const AW_IMG = {};
function artesDespertar() {
  if (!THREEOK) return;
  const lista = Object.entries(DESPERTAR_PAL), t = artesDespertar.toString() + pintaSala3d.toString() + arteLinha.toString() + JSON.stringify([CAMARA_PAL, DESPERTAR_PAL]) + Object.keys(CAMARA_PAL).concat(lista.map(l => 'aw_' + l[0])).map(n => BLENDER[n].join()).join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = {}; try { c = JSON.parse(localStorage.getItem(DESPERTAR_KEY) || '{}') || {}; } catch (e) { c = {}; }
  if (c.h !== h) {
    if (!thumbInit()) return; thumbR.setSize(384, 384); const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.0075; c = { h, f: {} };
    const cam = new THREE.OrthographicCamera(-1.25, 1.25, 1.25, -1.25, 0.1, 30); cam.position.set(0, 0, 8);
    const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 2.6, 3); cena.add(sol);
    for (const [k, [cor, giro]] of lista) {
      const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), g = new THREE.Group(); g.add(new THREE.Mesh(blenderGeo('aw_' + k, cor), mat));
      g.rotation.set(0.14, giro, 0); outline(g); cena.add(g); g.updateMatrixWorld(true); thumbR.render(cena, cam); c.f[k] = arteLinha(thumbR.domElement); cena.remove(g); mat.dispose();
    }
    lin.value = 0.0042; c.sala = pintaSala3d(CAMARA_PAL); lin.value = lin0; thumbR.setSize(96, 96); thumbFree();
    try { localStorage.setItem(DESPERTAR_KEY, JSON.stringify(c)); } catch (e) {}
  }
  ARTE_DESPERTAR = c.sala || ''; Object.assign(AW_IMG, c.f); DESV.sig = '';
  const luz = (x, y, r, d) => `<path class="gu-estrela" style="transform-origin:${x}px ${y}px;animation-delay:${d}s" d="M${x} ${y - r}l${r * .26} ${r * .74} ${r * .74} ${r * .26}-${r * .74} ${r * .26}-${r * .26} ${r * .74}-${r * .26}-${r * .74}-${r * .74}-${r * .26} ${r * .74}-${r * .26}Z" fill="#fff"/>`;
  const brilhos = { despertar: [[24, 18, 7, 0], [43, 30, 6, .9]], arvore: [[14, 26, 5, 0], [32, 10, 5, .6], [51, 27, 5, 1.2]] };
  document.querySelectorAll('[data-aw]').forEach(e => { const k = e.dataset.aw; e.innerHTML = `<img alt="" src="${AW_IMG[k]}"><svg viewBox="0 0 64 64">${brilhos[k].map(b => luz(...b)).join('')}</svg>`; });
}
