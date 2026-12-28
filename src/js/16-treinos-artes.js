/* ================= TREINOS (pedido do Vander): salão de treino em 3D no alto e uma arte do Blender para cada treino ================= */
const TREINO_KEY = 'torre-treinos';
const SALAO_PAL = {
  sala_tr_parede: ['#2f8a68', '#46a680', '#5a3418', '#6f7a9a'], sala_tr_chao: ['#b87a42', '#cc9054', '#7a4a24', '#8ff4e0'], sala_tr_boneco: ['#e6b850', '#f6d884', '#7a4a24', '#d8404a', '#141024', '#a8702c'],
  sala_tr_alvo: ['#7a4a24', '#e0404a', '#fff4e0', '#f2c040', '#7fe3d4'], sala_tr_cajados: ['#6b3f1c', '#b87a42', '#f2c040', '#7fe3d4', '#ff8ad0', '#ffd36a'], sala_tr_pano: ['#7a4ad0', '#f2c040', '#fff1c8'], sala_tr_cristal: ['#eafffb', '#3fd0b8', '#7fe3d4', '#6f7a9a'],
};
// retratos: [cores, giro para o lado, tamanho]; o pêndulo sai numa foto à parte para poder balançar
const TREINO_PAL = {
  cps: [['#a8562a', '#c8763c', '#f2b838', '#3a1a10', '#ffe08a'], 0], pendulo: [['#f2b838', '#3fd0b8', '#b4fff0', '#ffe08a'], 0], mem: [['#eafffb', '#3fd0b8', '#7fe3d4', '#f2b838', '#4a5290', '#ffd36a', '#7fe3d4', '#ff8ad0', '#9fd8ff', '#b59cff'], 0],
  selo: [['#3a2a7a', '#f2b838', '#ffe08a', '#8ff4e0', '#ff8ad0', '#ffd0ec', '#f2b838'], 0, 0.86], esf: [['#4fc8f0', '#ff8ad0', '#ffd23f', '#ffffff', '#3a2a5a', '#ff5a6a'], 0], equ: [['#7a86b0', '#a8b2d4', '#6fe06a', '#c8404a', '#b06a34', '#f2b838', '#3fd0b8', '#b4fff0'], 0],
  alqr: [['#4a4a72', '#7a7ca8', '#6fe06a', '#c8ffb0', '#ff9326', '#d4f3ff', '#b87a42', '#7a4a24'], 0], esp: [['#f2b838', '#8fc4f4', '#d8f0ff', '#5a4ed8', '#141024', '#fff6c8', '#b87a2a', '#ff5a8a', '#ffd0dc'], -0.12],
};
let ARTE_SALAO = ''; const TR_IMG = {};
function artesTreinos() {
  if (!THREEOK) return;
  const lista = Object.entries(TREINO_PAL), t = artesTreinos.toString() + pintaSala3d.toString() + arteLinha.toString() + JSON.stringify([SALAO_PAL, TREINO_PAL]) + Object.keys(SALAO_PAL).concat(lista.map(l => 'tr_' + l[0])).map(n => BLENDER[n].join()).join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = {}; try { c = JSON.parse(localStorage.getItem(TREINO_KEY) || '{}') || {}; } catch (e) { c = {}; }
  if (c.h !== h) {
    if (!thumbInit()) return; thumbR.setSize(384, 384); const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.0075; c = { h, f: {} };
    const cam = new THREE.OrthographicCamera(-1.25, 1.25, 1.25, -1.25, 0.1, 30); cam.position.set(0, 0, 8);
    const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 2.6, 3); cena.add(sol);
    for (const [k, [cor, giro, tam = 1]] of lista) {
      const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), g = new THREE.Group(); g.add(new THREE.Mesh(blenderGeo('tr_' + k, cor), mat));
      g.rotation.set(0.12, giro, 0); g.scale.setScalar(tam); if (tam < 1) g.position.x = -0.08; outline(g); cena.add(g); g.updateMatrixWorld(true); thumbR.render(cena, cam); c.f[k] = arteLinha(thumbR.domElement); cena.remove(g); mat.dispose();
    }
    lin.value = 0.0042; c.sala = pintaSala3d(SALAO_PAL); lin.value = lin0; thumbR.setSize(96, 96); thumbFree();
    try { localStorage.setItem(TREINO_KEY, JSON.stringify(c)); } catch (e) {}
  }
  ARTE_SALAO = c.sala || ''; Object.assign(TR_IMG, c.f); MEMV.sig = ''; TRNV.sig = {}; CPSV.sig = ''; TRNUPV.sig = '';
  const alvo = document.querySelector('[data-cv="tre:up"] svg'); if (alvo && ICO3D_IMG.target) { alvo.setAttribute('class', 'tr-svg'); alvo.innerHTML = `<image href="${ICO3D_IMG.target}" width="64" height="64"/>`; }
  for (const k of ['cps', 'mem'].concat(TRN_IDS)) { const s = document.querySelector(`[data-cv="tre:${k}"] svg`); if (s) { s.setAttribute('class', 'tr-svg'); s.innerHTML = trArte(k); } }
}
// a arte de um treino, com o seu movimento (o pêndulo balança, as esferas sobem, o cajado se equilibra)
function trArte(k) {
  if (!TR_IMG[k]) return '';
  const img = (n, c) => `<image class="${c}" href="${TR_IMG[n]}" width="64" height="64"/>`;
  const luz = (x, y, r, d) => `<path class="gu-estrela" style="transform-origin:${x}px ${y}px;animation-delay:${d}s" d="M${x} ${y - r}l${r * .26} ${r * .74} ${r * .74} ${r * .26}-${r * .74} ${r * .26}-${r * .26} ${r * .74}-${r * .26}-${r * .74}-${r * .74}-${r * .26} ${r * .74}-${r * .26}Z" fill="#fff"/>`;
  const L = { mem: [[32, 27, 6, 0]], selo: [[17, 24, 5, 0], [33, 16, 5, .8]], alqr: [[42, 12, 5, .5]], esp: [[24, 18, 6, .3]] };
  return img(k, 'tr-' + k) + (k === 'cps' ? img('pendulo', 'tr-pend') : '') + (L[k] || []).map(l => luz(...l)).join('');
}
