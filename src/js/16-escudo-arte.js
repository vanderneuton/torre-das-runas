/* ================= BARRA DE VIDA DO ESCUDO (pedido do Vander) =================
   O emblema é um modelo do Blender (modelos/escudo.py) fotografado em três estados: inteiro, rachado e quase quebrado.
   As cores são as mesmas do escudo em volta da torre (ESC_COR), e cada divisão da barra é um dos 12 cristais. */
const ESCUDO_KEY = 'torre-escudo', ESCUDO_EST = {
  cheio: ['#d59a2c', '#f2c860', '#147f8c', '#1fa3a6', '#5ff0dd', '#d2fff6', '#2fc4b8'],
  meio: ['#d59a2c', '#f2c860', '#8f4d12', '#b96a1c', '#ffc23d', '#fff0b8', '#e09a20'],
  fraco: ['#a8772a', '#d0a050', '#6a1026', '#8f1a34', '#ff4560', '#ffc4cc', '#c82040'],
};
async function artesEscudo() {
  if (!THREEOK) return;
  const t = artesEscudo.toString() + arteLinha.toString() + JSON.stringify(ESCUDO_EST) + ['emblema', 'racha1', 'racha2'].map(n => BLENDER['escudo_' + n].join()).join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = await jogoBanco(null, ESCUDO_KEY) || {};
  if (c.h !== h) {
    if (!thumbInit()) return; const L = 192, lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.012; c = { h };
    const cam = new THREE.OrthographicCamera(-1.28, 1.28, 1.22, -1.34, 0.1, 20); cam.position.set(0, 0, 8); thumbR.setSize(L, L);
    const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#e4e8ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 3, 4); cena.add(sol);
    const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), risco = new THREE.MeshBasicMaterial({ color: '#05060c' });
    Object.entries(ESCUDO_EST).forEach(([n, cor], i) => {
      const g = new THREE.Group(); g.add(new THREE.Mesh(blenderGeo('escudo_emblema', cor), mat)); outline(g);
      for (let k = 1; k <= i; k++) g.add(new THREE.Mesh(blenderGeo('escudo_racha' + k, ['#05060c']), risco));
      cena.add(g); g.updateMatrixWorld(true); thumbR.render(cena, cam); c[n] = arteLinha(thumbR.domElement, L, 6); cena.remove(g);
    });
    mat.dispose(); risco.dispose(); lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); jogoBanco(c, ESCUDO_KEY);
  }
  const e = $('wallBox'); for (const n in ESCUDO_EST) e.style.setProperty('--e-' + n, `url(${c[n]})`);
}
function barraEscudo() { // chamada a cada atualização da tela
  const b = $('wallBox'); b.hidden = !H_.active; if (b.hidden) { b.dataset.est = ''; return; }
  const v = Math.max(0, Math.min(1, wall / wallMax())), est = v > 0.6 ? 'cheio' : v > 0.27 ? 'meio' : 'fraco', w = (v * 100).toFixed(1) + '%';
  const tx = `${fmt(Math.max(0, wall))} / ${fmt(wallMax())}`; if ($('wallTxt').textContent !== tx) $('wallTxt').textContent = tx;
  if (b.dataset.est !== est) b.dataset.est = est;
  $('wallFill').style.width = w; $('wallLag').style.width = w;
}
