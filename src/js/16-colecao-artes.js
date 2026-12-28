/* ================= COLECIONÁVEIS (pedido do Vander): museu em 3D no alto das cinco telas, cartões, relíquias e medalhas com artes do Blender ================= */
const COLECAO_KEY = 'torre-colecao';
const MUSEU_PAL = {
  sala_mu_parede: ['#246a70', '#2c7a80', '#6b3f1c', '#8a5a2a', '#e8b84a'], sala_mu_chao: ['#8a5a30', '#a87440', '#a8323f', '#e8b84a'], sala_mu_janela: ['#e8b84a', '#1c1a5a', '#fff1a8'],
  sala_mu_pedestal: ['#a9b1c8', '#e2e6f4', '#8a2f62', '#e8b84a'], sala_mu_reliquia: ['#f2b838', '#ffe08a', '#ff4f7a', '#ffd0dc'], sala_mu_trofeu: ['#f2b838', '#ffe08a', '#6b3f1c'],
  sala_mu_aquario: ['#6b3f1c', '#4ab8e0', '#f0d79a', '#3fa85a', '#ff8a3a', '#ffe0b0', '#141024', '#e8b84a'], sala_mu_luneta: ['#e0a03a', '#ffd36a', '#6b3f1c', '#bfeaff'], sala_mu_quadro: ['#e8b84a', '#f2925a', '#6a3a7a', '#fff1a8'],
};
// retratos: [peça do Blender, cores, giro para o lado]
const COLECAO_PAL = {
  amuleto: ['co_amuleto', ['#f2b838', '#ffe08a', '#ff4f7a', '#ffd0dc'], -0.2], trofeu: ['co_trofeu', ['#f2b838', '#ffe08a', '#7a4a22'], 0.15], globo: ['co_globo', ['#2c4ac0', '#e0a03a', '#ffd36a', '#fff6c8', '#9fd8ff', '#7a4a22'], 0],
  medalha: ['co_medalha', ['#f2b838', '#ffe08a', '#d8404e', '#ff7a80'], 0], cadeado: ['co_cadeado', ['#77809c', '#aab2cc', '#2a2f48'], 0.2],
};
const RELIC_ART = {
  amuleto: ['co_amuleto', ['#e0a93c', '#ffe08a', '#2fc8b0', '#c8fff4'], -0.2], pena: ['co_pena', ['#ff6a2a', '#ffb83f', '#fff1a8'], 0], arco: ['co_arco', ['#e8dcc0', '#fff8e4', '#d8d4e8', '#e8505a', '#7a5ad0'], 0],
  manopla: ['co_manopla', ['#8a94b0', '#d0d8ea', '#e8b84a', '#ff5a7a'], -0.2], ampulheta: ['ic_hourglass', null, -0.3], moeda: ['ic_coin', null, -0.3], olho: ['ic_eye', null, -0.2],
  presa: ['co_presa', ['#f6eeda', '#ffffff', '#e8b84a', '#d8303f'], 0], sino: ['ic_bell', ['#5fc8ff', '#d8f4ff', '#2f86d8'], -0.3], grimorio: ['ic_book', ['#8a2f2a', '#d8603a', '#e8cf9a', '#3a2430', '#ff9b2d'], -0.36],
  escama: ['co_escama', ['#3f8fe0', '#8fd0ff', '#2a5fb0'], -0.15], lasca: ['ic_comet', null, -0.3], perola: ['co_perola', ['#8a78d8', '#b8a8f4', '#f4f4ff', '#ffffff'], 0], lagrima: ['co_lagrima', ['#5fd8f0', '#f0feff', '#2f9ad0'], 0],
  concha: ['co_buzio', ['#ff9a8a', '#ffd8c0', '#7a2f4a'], -0.1], chifre: ['co_chifre', ['#e8d4a8', '#fff1d0', '#e8b84a', '#7a2f3a'], -0.1], calice: ['ic_cup', ['#b8c0dc', '#eef2ff', '#a87cff'], -0.2], relogio: ['ic_hourglass', ['#4a3a90', '#8a7ae0', '#e0ecff', '#d8c4ff', '#c9d4f4'], -0.3],
  plumav: ['co_pena', ['#2fc09a', '#a8f8dc', '#f0fff8'], 0], sentinela: ['ic_eye', ['#8a94b0', '#f4f8ff', '#3fa8f0', '#141024', '#ffffff'], -0.2],
};
let ARTE_MUSEU = ''; const COL_IMG = {};
function artesColecao() {
  if (!THREEOK) return;
  const lista = Object.entries(COLECAO_PAL).concat(Object.entries(RELIC_ART).map(([k, v]) => ['r:' + k, v])).map(([k, [peca, cor, giro]]) => [k, peca, cor || ICO3D[peca.slice(3)], giro]), salas = Object.keys(MUSEU_PAL);
  const t = artesColecao.toString() + pintaSala3d.toString() + arteLinha.toString() + JSON.stringify([MUSEU_PAL, lista]) + salas.concat(lista.map(l => l[1])).map(n => BLENDER[n].join()).join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = {}; try { c = JSON.parse(localStorage.getItem(COLECAO_KEY) || '{}') || {}; } catch (e) { c = {}; }
  if (c.h !== h) {
    if (!thumbInit()) return; thumbR.setSize(384, 384); const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.0075; c = { h, f: {} };
    const cam = new THREE.OrthographicCamera(-1.25, 1.25, 1.25, -1.25, 0.1, 30); cam.position.set(0, 0, 8);
    const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 2.6, 3); cena.add(sol);
    for (const [k, peca, cor, giro] of lista) {
      const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), g = new THREE.Group(); g.add(new THREE.Mesh(blenderGeo(peca, cor), mat));
      g.rotation.set(0.14, giro, 0); outline(g); cena.add(g); g.updateMatrixWorld(true); thumbR.render(cena, cam); c.f[k] = arteLinha(thumbR.domElement); cena.remove(g); mat.dispose();
    }
    lin.value = 0.0042; c.sala = pintaSala3d(MUSEU_PAL); lin.value = lin0; thumbR.setSize(96, 96); thumbFree();
    try { localStorage.setItem(COLECAO_KEY, JSON.stringify(c)); } catch (e) {}
  }
  ARTE_MUSEU = c.sala || ''; Object.assign(COL_IMG, c.f); $('achList').style.setProperty('--med', `url(${COL_IMG.medalha})`); $('achList').style.setProperty('--cad', `url(${COL_IMG.cadeado})`);
  const img = (u, x = 0, y = 0, w = 64) => `<image href="${u}" x="${x}" y="${y}" width="${w}" height="${w}"/>`, poe = (k, html) => { const s = document.querySelector(`[data-cv="rel:${k}"] svg`); if (s) { s.setAttribute('class', 'co-svg'); s.innerHTML = html; } };
  const halo = (id, cor) => `<defs><radialGradient id="${id}"><stop offset=".2" stop-color="${cor}" stop-opacity=".9"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient></defs><circle class="gu-halo" style="transform-origin:32px 32px" cx="32" cy="32" r="31" fill="url(#${id})"/>`;
  const estrela = (x, y, r, d) => `<path class="gu-estrela" style="transform-origin:${x}px ${y}px;animation-delay:${d}s" d="M${x} ${y - r}l${r * .26} ${r * .74} ${r * .74} ${r * .26}-${r * .74} ${r * .26}-${r * .26} ${r * .74}-${r * .26}-${r * .74}-${r * .74}-${r * .26} ${r * .74}-${r * .26}Z" fill="#fff"/>`;
  poe('relic', `${halo('coA', '#ff9ac0')}<g class="co-pendulo" style="transform-origin:32px 4px">${img(COL_IMG.amuleto)}</g>${estrela(38, 38, 8, 0)}`);
  poe('achs', `${halo('coB', '#ffe9a0')}<g class="co-pulo" style="transform-origin:32px 58px">${img(COL_IMG.trofeu)}</g>${estrela(20, 16, 8, .2)}${estrela(45, 26, 6, .9)}`);
  poe('atlas', `${halo('coC', '#8fb0ff')}${img(COL_IMG.globo)}${estrela(24, 18, 7, 0)}${estrela(41, 16, 7, .6)}${estrela(37, 33, 6, 1.2)}`);
  const px = castFoto('peixe:lume'); if (px) poe('fish', `${halo('coD', '#a8f4ff')}<g class="co-nado" style="transform-origin:32px 32px">${img(px, 2, 0, 60)}</g><g fill="none" stroke="#dffaff" stroke-width="2.2"><circle class="co-bolha" cx="10" cy="46" r="3"/><circle class="co-bolha" style="animation-delay:.8s" cx="17" cy="52" r="2.2"/><circle class="co-bolha" style="animation-delay:1.5s" cx="52" cy="50" r="2.6"/></g>`);
  renderRelics(); FLOG.sig = ''; renderFishLog();
}
