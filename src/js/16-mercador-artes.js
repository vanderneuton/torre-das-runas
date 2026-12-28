/* ================= TELA DO MERCADOR (pedido do Vander): a tenda em 3D no alto, o mercador atrás do balcão e uma arte do Blender para cada oferta =================
   Modelos em modelos/mercador.py. A cena é feita em camadas do mesmo tamanho (tenda, corpo, olhos, braço, balcão), para ele acenar e piscar só com CSS (css/16-mercador.css). */
const MER_KEY = 'torre-mercador';
const MER_PAL = {
  corpo: ['#2f8f86', '#f2c45a', '#f4c090', '#e88a6a', '#8a4a26', '#a8622f', '#6b3f1c', '#a86a34', '#f2b838', '#3a5fb0', '#e8404e', '#1a1020', '#fff4dc', '#b8323f', '#ffd36a', '#ffe9a0'],
  olhos: ['#1a1020', '#ffffff'],
};
const TENDA_PAL = {
  mer_t_pano: ['#8c2f45', '#a8405a', '#f2c45a', '#e8404e'], mer_t_estante: ['#5a3418', '#8a5228', '#3fa89a', '#8a5ae0', '#e8784a', '#4a7fd8', '#d8a83a', '#ffe08a', '#c9975a'],
  mer_t_lanterna: ['#4a3020', '#ffb53d', '#ff7a5c', '#8fe06a', '#fff6d0'],
};
const BALCAO_PAL = ['#7a4722', '#a8683a', '#5b3aa8', '#f2c45a', '#f2b838', '#ffe08a', '#ff6f92', '#ffb0c4', '#7cc8ff', '#ffffff', '#f4dfa8'];
// ofertas: nome: [cores, giro para cima, giro para o lado]
const OFERTA_PAL = {
  pocao: [['#d4f0ff', '#9a4ae8', '#d9a8ff', '#a8683a', '#f2b838', '#ffffff'], 0.1, 0], saco: [['#b87a42', '#d89a5c', '#f2c45a', '#ff5f88', '#ff9ab4', '#ffc8d6'], 0.12, -0.12],
  reliq: [['#6a3ab8', '#9068e0', '#f2b838', '#ffe08a', '#fff2a8', '#ffe27a'], 0.24, -0.3], ampulheta: [['#7a4722', '#a8683a', '#d4f0ff', '#35c8b8', '#a0f4e6', '#f2b838'], 0.14, 0.12],
  pergaminho: [['#fbeac0', '#e0bd7c', '#8a4a26', '#f2b838', '#7a4ac8', '#d8404e'], 0.1, -0.2], garrafa: [['#5a8fe0', '#ffffff', '#c8dcff', '#a8683a', '#f2b838', '#a8f0ff', '#e4f4ff'], 0.08, 0],
  mapa: [['#fbeac0', '#ecd092', '#a8622f', '#e0303e', '#3f9a50', '#7a7fa8', '#ffffff', '#f2b838', '#4a90e0'], 0.06, -0.14],
};
const MER_IMG = {}, MER_L = 1200, MER_A = 420;
function merCam() { const c = new THREE.PerspectiveCamera(22, MER_L / MER_A, 0.1, 60); c.position.set(0, 2.2, 6.6); c.lookAt(0, 1.22, 0); return c; }
const merMat = () => toonMat({ color: '#ffffff', vertexColors: true, flatShading: true });
const MER_LUGAR = [1.32, 0.1, 0], MER_TAM = 0.84; // onde ele fica na tenda, atrás do balcão
const MER_OMBRO = [-0.5, 1.3, 0.1]; // OMBRO em modelos/mercador.py
function merPartes(mat) { // as três peças do mercador; o braço gira no ombro
  const L = { corpo: MER_PAL.corpo, olhos: MER_PAL.olhos, braco: MER_PAL.corpo }, r = {};
  for (const n in L) { r[n] = new THREE.Mesh(blenderGeo('mer_' + n, L[n]), mat); if (n === 'olhos') r[n].userData.noOutline = true; }
  r.braco.position.set(...MER_OMBRO); return r;
}
async function artesMercador() {
  if (!THREEOK) return;
  const nomes = Object.keys(OFERTA_PAL), pecas = ['mer_corpo', 'mer_olhos', 'mer_braco', 'mer_balcao', ...Object.keys(TENDA_PAL), ...nomes.map(n => 'of_' + n)];
  const t = [artesMercador, merCam, merMat, merPartes, arteLinha].join() + JSON.stringify([MER_PAL, TENDA_PAL, BALCAO_PAL, OFERTA_PAL, MER_LUGAR, MER_TAM, MER_OMBRO]) + pecas.map(n => BLENDER[n].join()).join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = await jogoBanco(null, MER_KEY) || {};
  if (c.h !== h) {
    if (!thumbInit()) return; c = { h }; const lin = outlineMat().uniforms.thick, lin0 = lin.value;
    // as ofertas
    let i = 0; thumbR.setSize(384, 384); lin.value = 0.0065;
    { const cam = new THREE.OrthographicCamera(-1.25, 1.25, 1.25, -1.25, 0.1, 30), cena = new THREE.Scene(); cam.position.set(0, 0, 8); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 2.6, 3); cena.add(sol);
      for (const n of nomes) { await fotoRespira(i++, 384, 0.0065, lin0); const [cor, gx, gy] = OFERTA_PAL[n], mat = merMat(), g = new THREE.Group(); g.add(new THREE.Mesh(blenderGeo('of_' + n, cor), mat)); g.rotation.set(gx, gy, 0); outline(g); cena.add(g); g.updateMatrixWorld(true); thumbR.render(cena, cam); c[n] = arteLinha(thumbR.domElement, 256, 6); cena.remove(g); mat.dispose(); } }
    // a tenda em camadas
    await fotoRespira(i, 384, 0.0042, lin0); thumbR.setSize(MER_L, MER_A); lin.value = 0.0042;
    const cena = new THREE.Scene(), cam = merCam(), mat = merMat(), P = merPartes(mat); cena.add(new THREE.HemisphereLight('#ffe8d0', '#3a2040', 0.64)); const sol = new THREE.DirectionalLight('#fff', 0.66); sol.position.set(-3, 4, 5); cena.add(sol);
    const camada = (n, ms, fundo) => { const g = new THREE.Group(); ms.forEach(m => g.add(m)); outline(g); cena.add(g); g.updateMatrixWorld(true); cena.background = fundo ? new THREE.Color(fundo) : null; thumbR.render(cena, cam); c[n] = thumbR.domElement.toDataURL(fundo ? 'image/jpeg' : 'image/webp', 0.9); cena.remove(g); };
    camada('fundo', Object.keys(TENDA_PAL).map(n => new THREE.Mesh(blenderGeo(n, TENDA_PAL[n]), mat)), TENDA_PAL.mer_t_pano[0]);
    for (const n in P) { const m = new THREE.Group(); m.add(P[n]); m.position.set(...MER_LUGAR); m.scale.setScalar(MER_TAM); camada(n, [m]); }
    camada('balcao', [new THREE.Mesh(blenderGeo('mer_balcao', BALCAO_PAL), mat)]);
    mat.dispose(); lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); jogoBanco(c, MER_KEY);
  }
  Object.assign(MER_IMG, c); delete MER_IMG.h;
}
// a tenda da tela; sem as fotos (3D desligado) fica só a cor do pano
const merCena = () => MER_IMG.fundo ? `<div class="mcam">${['fundo', 'corpo', 'olhos', 'braco', 'balcao'].map(n => `<img alt="" class="mc-${n}" src="${MER_IMG[n]}">`).join('')}</div>` : '';
const MER_FALA = { oi: 'Coisas raras, preços justos!', vendeu: ['Ótima escolha!', 'Negócio fechado!', 'Faça bom proveito!'], fim: 'Vendi tudo! Até a próxima!' };
function merFala(txt) { const f = MER.shop && MER.shop.querySelector('.mfala'); if (!f) return; f.textContent = txt; for (const [e, k] of [[f, 'nova'], [MER.shop.querySelector('.mcam'), 'feliz']]) if (e) { e.classList.remove(k); void e.offsetWidth; e.classList.add(k); } }
// o mercador na entrada da torre: o mesmo modelo da tela
function merModel() {
  const g = new THREE.Group(), P = merPartes(merMat()); for (const n in P) g.add(P[n]);
  const sp = glowSprite('rgba(255,230,150,.8)', 'rgba(255,190,90,.2)', 1.1); sp.position.set(1.12, 2.12, 0.18); g.add(sp);
  g.userData.braco = P.braco; outlineFino(outline(g)); g.scale.setScalar(1.15); return g;
}
