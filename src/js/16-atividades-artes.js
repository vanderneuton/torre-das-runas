/* ================= ATIVIDADES (pedido do Vander): a praça em 3D no alto e uma arte do Blender para cada atividade ================= */
const ATIV_KEY = 'torre-atividades';
const PRACA_PAL = {
  sala_at_ceu: ['#8fd4f2', '#ffffff', '#7cc3a4', '#6fbf62', '#a9b1d0', '#c9d0e6', '#7a4fd0'], sala_at_chao: ['#b9a68c', '#cdbb9f', '#6fbf62'], sala_at_quadro: ['#7a4a24', '#c08a4e', '#fff4dc', '#8a6a4a', '#e0404a', '#c4384a', '#c4504a'],
  sala_at_barraca: ['#8a5228', '#b87a42', '#e0484e', '#fff4e4', '#e8404a', '#ff9a2e', '#5fbf4a', '#4f8fd0'], sala_at_moinho: ['#f6e6c8', '#d8683a', '#7a4a24', '#fff8ea', '#f2c040'], sala_at_festa: ['#5a3a24', '#ffc93c', '#ff6f9a', '#5fd0c0', '#8f5cf5'],
  sala_at_lampiao: ['#3a3450', '#ffe28a', '#8a5228', '#b87a42', '#7fe3d4', '#c8fff4'],
};
const _plan = ['#4a9a48', '#6cc25c'];
// retratos: nome: [peça do Blender, cores, giro para cima, giro para o lado, tamanho]
const ATIV_PAL = {
  daily: ['at_daily', ['#a8662e', '#fff6e0', '#a08a6a', '#3fb85a', '#f2c040', '#ff9a3a', '#f6dcae', '#4a3a5a'], 0, -0.16], contr: ['at_contr', ['#f6e2b4', '#fff0cc', '#a8875a', '#d8303e', '#ff7a7e', '#8a1c2a', '#5f8fe8', '#a8ccff', '#8a5228'], 0, 0.12, 0.93],
  cofre: ['at_cofre', ['#5b6a9a', '#8d9cc8', '#f2b838', '#46547e', '#d8fff8', '#3fd0b8', '#a8f4e6', '#3a4468'], 0.1, -0.24], exp: ['at_exp', ['#b8683a', '#d88a4a', '#7a3f1e', '#f2c040', '#3f9a78', '#8fe0b8', '#fff0cc', '#e0404a', '#c4303a'], 0.08, 0, 0.94],
  gar: ['at_gar', ['#d8683a', '#f08a52', '#5a3820', '#3f9a48', '#6cc25c', '#ff86b8', '#ffb0d2', '#ffd23f', '#ff86b8'], 0.12, 0], reino: ['at_reino', ['#74c45c', '#a06a3e', '#fff0d4', '#e0643a', '#7a4a24', '#fff8ea', '#f2c040', '#4aa050', '#5a7fd0', '#e8c88a'], 0.36, 0, 0.92],
  pas: ['at_pas', ['#fff0d4', '#e0643a', '#7a4a24', '#fff8ea', '#f2c040'], 0, 0, 0.92], fest: ['at_fest', ['#ff5f9c', '#8f5cf5', '#ffc93c', '#1c1230', '#3fd0b8', '#ffd23f', '#ff7a3a', '#7fe3d4'], 0, 0, 0.9], alq: ['jg_caldeirao', ['#4a4a72', '#7a7ca8', '#6fe06a', '#c8ffb0'], 0.18, 0, 0.92],
  // um livro de cada cor na Biblioteca; o emblema é o ícone 3D do jogo, por cima
  lv_tratado: ['at_livro', ['#2f8a9a', '#48b0be', '#fff0d0', '#f2c040', '#e0404a'], 0, -0.3], lv_toque: ['at_livro', ['#8a4ad0', '#a870ea', '#fff0d0', '#f2c040', '#ffd23f'], 0, -0.3], lv_economia: ['at_livro', ['#3f8a48', '#5cb066', '#fff0d0', '#f2c040', '#e0404a'], 0, -0.3],
  lv_cronos: ['at_livro', ['#3a5ab8', '#5a80de', '#fff0d0', '#f2c040', '#ff8ad0'], 0, -0.3], lv_cerco: ['at_livro', ['#b8343e', '#de5a5e', '#fff0d0', '#f2c040', '#4a90e0'], 0, -0.3], lv_fauna: ['at_livro', ['#c86a24', '#ee9446', '#fff0d0', '#f2c040', '#3fb0a0'], 0, -0.3],
  fr_vigor: ['at_frasco', ['#dff4ff', '#ff5a4a', '#ff9a8a', '#a8662e', '#f2c040', '#fff0ec'], 0.12, 0], fr_fartura: ['at_frasco', ['#dff4ff', '#ffc42e', '#ffe48a', '#a8662e', '#e08a2a', '#fffbe0'], 0.12, 0],
  fr_raposa: ['at_frasco', ['#dff4ff', '#ff8a2e', '#ffc07a', '#a8662e', '#f2c040', '#fff2de'], 0.12, 0], fr_estelar: ['at_frasco', ['#dff4ff', '#5ab4ff', '#b0e0ff', '#a8662e', '#f2c040', '#f4fbff'], 0.12, 0],
  ex_bosque: ['at_bosque', ['#5fb052', '#8a5a36', '#fff0d4', '#e8404a', '#ffffff', '#2f8048', '#4a8fe0', '#7a4a24'], 0.3, 0, 0.92], ex_ruinas: ['at_ruinas', ['#a8b45a', '#a07a4a', '#c0b08e', '#dccfae', '#5fa04a', '#7fe3d4', '#4fd0c0'], 0.3, 0, 0.92],
  ex_picos: ['at_picos', ['#eaf4ff', '#7a88b4', '#6f80b0', '#8a9ac8', '#ffffff', '#3f8a78', '#7a4a24', '#e8404a'], 0.3, 0, 0.9], ex_lago: ['at_lago', ['#4a7a6a', '#4a4a7a', '#3a6fd0', '#8fc0ff', '#4aa860', '#ffb0e0', '#ffe27a', '#ffe48a', '#a8683a', '#8a90b8'], 0.4, 0, 0.92],
  terra: ['at_terra', ['#9a6234', '#c08a52', '#5a3820', '#7a5030'], 0.34, 0], broto: ['at_broto', _plan, 0.2, 0], pl_luz: ['at_p_luz', [..._plan, '#ffe14a', '#fffbe0', '#3f9a48'], 0.2, 0], pl_cogu: ['at_p_cogu', [..._plan, '#fff0d4', '#9a5ae0', '#efe2ff'], 0.2, 0],
  pl_estrela: ['at_p_estrela', [..._plan, '#ffc42e', '#ffe48a', '#ff7a3a'], 0.12, 0], pl_lirio: ['at_p_lirio', [..._plan, '#c4d8ff', '#f2f6ff', '#ffd23f'], 0.12, 0], fe_natal: ['at_natal', ['#2f9a52', '#48b866', '#7a4a24', '#ffd23f', '#e8404a', '#4a90ff', '#ffffff'], 0.16, 0, 0.92],
};
const AT_IMG = {}; let atPac = null, atFila = Promise.resolve();
const atImg = (k, c = '') => AT_IMG[k] ? `<img alt="" class="${c}" src="${AT_IMG[k]}">` : '';
// pausa entre as fotos: só depois de trabalhar um pouco (com o jogo aberto, o dobro do que o aparelho levou para desenhar o jogo na última pausa)
const AT_R = { fim: 0, pausa: 0 };
const atCansou = () => !window.__fotosJa && performance.now() - AT_R.fim > (OPEN.on ? 90 : Math.max(50, Math.min(1500, AT_R.pausa * 2))); // na abertura só respira para as runas andarem; os testes ligam __fotosJa para tirar tudo de uma vez
async function atRespira() { if (!atCansou()) return; const t = performance.now(); await atQuadro(); AT_R.fim = performance.now(); AT_R.pausa = AT_R.fim - t; }
const atQuadro = () => new Promise(ok => { const c = new MessageChannel(); let n = 0; c.port1.onmessage = () => ++n < 3 ? c.port2.postMessage(0) : (c.port1.close(), ok()); c.port2.postMessage(0); }); // entre um punhado de fotos e outro o jogo continua andando
function atRefaz() { RESV.sig = CONTRV.sig = COFREV.sig = ALQV.sig = GARV.sig = REI.sig = FESTV.sig = dailyKey = ''; $('expList').dataset.sig = ''; if (curTab === 'lib') { renderDaily(); renderContr(); renderCofre(); renderExps(); renderGarden(); renderLib(); renderAlq(); renderReino(); renderFest(); } }
function atCartoes() { for (const k of ['daily', 'contr', 'cofre', 'exp', 'gar', 'lib', 'alq', 'reino', 'fest']) { const s = document.querySelector(`[data-cv="lib:${k}"] svg`), u = AT_IMG[k === 'lib' ? 'lv_toque' : k]; if (s && u) { s.setAttribute('class', 'tr-svg'); s.innerHTML = `<image class="at-${k}" href="${u}" width="64" height="64"/>` + (k === 'lib' ? `<image href="${ICO3D_IMG.r7 || ''}" x="21.5" y="16" width="27" height="27"/>` : k === 'reino' ? `<g class="a-spin at-pas"><image href="${AT_IMG.pas}" x="8" y="-5.9" width="64" height="64"/></g>` : ''); } } } // as pás giram no eixo do moinho
async function artesAtividades() {
  if (!THREEOK || atPac) return; atPac = {};
  const nomes = Object.keys(ATIV_PAL), t = artesAtividades.toString() + atModelo.toString() + pintaSala3d.toString() + arteLinha.toString() + JSON.stringify([PRACA_PAL, ATIV_PAL]) + Object.keys(PRACA_PAL).concat(nomes.map(n => ATIV_PAL[n][0])).map(n => BLENDER[n].join()).join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = await jogoBanco(null, ATIV_KEY) || {};
  if (c.h !== h) {
    c = { h, f: {} }; const lin = outlineMat().uniforms.thick;
    const cam = new THREE.OrthographicCamera(-1.25, 1.25, 1.25, -1.25, 0.1, 30); cam.position.set(0, 0, 8);
    const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 2.6, 3); cena.add(sol);
    const lote = fn => { if (!thumbInit()) return false; const l0 = lin.value; fn(); lin.value = l0; thumbR.setSize(96, 96); thumbFree(); return true; };
    if (!lote(() => { lin.value = 0.0042; c.f.sala = pintaSala3d(PRACA_PAL); })) return;
    for (let i = 0; i < nomes.length; i += 2) { await atRespira();
      lote(() => { lin.value = 0.0075; thumbR.setSize(384, 384); for (const n of nomes.slice(i, i + 2)) { const [peca, cor, gx, gy, tam = 1] = ATIV_PAL[n], mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), g = new THREE.Group();
        g.add(new THREE.Mesh(blenderGeo(peca, cor), mat)); g.rotation.set(gx, gy, 0); g.scale.setScalar(tam); outline(g); cena.add(g); g.updateMatrixWorld(true); thumbR.render(cena, cam); c.f[n] = arteLinha(thumbR.domElement); cena.remove(g); disposeTree(g); } }); }
    jogoBanco(c, ATIV_KEY);
  }
  atPac = c; Object.assign(AT_IMG, c.f); atCartoes(); atRefaz(); if (curTab === 'lib') salaPinta();
}
// vilarejos, reinos, fortaleza e enfeites das festas: a foto sai do próprio modelo do jogo, no nível em que ele está
function atModelo(k) {
  const [tipo, id, n] = k.split('.'), g = new THREE.Group();
  if (tipo === 'vila') { g.add(REINO_ARTE.vila(id, 0, +n)); for (const m of REINO_ARTE.partes(id, +n)) { m.raw.scale.setScalar(m.k); m.raw.position.set(...m.p); g.add(m.raw); } }
  if (tipo === 'praca') g.add(REINO_ARTE.praca(id, +n)); if (tipo === 'fort') g.add(REINO_ARTE.fortaleza(+n));
  if (tipo === 'festa') { const X = new THREE.Group(); FESTA_ARTE[id].enfeite(X); X.children.filter(m => m.isMesh && m.position.y < 0.3 && (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere.radius < 0.3)).forEach(m => X.remove(m)); /* sem o confete do chão */ X.rotation.y = Math.PI; g.add(X); }
  return festaJunta(g);
}
function atFoto(k, c = '') { // devolve a imagem; se ainda não existe, tira a foto e a tela se refaz sozinha
  if (AT_IMG[k]) return atImg(k, c); if (!THREEOK || !atPac || !atPac.f || AT_IMG[k] === null) return ''; AT_IMG[k] = null;
  atFila = atFila.then(atRespira).then(() => { if (!thumbInit()) return;
    const lin = outlineMat().uniforms.thick, l0 = lin.value, cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#e4ecff', '#4a4460', 0.72)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-3, 5, -4); cena.add(sol);
    const g = atModelo(k), festa = k.startsWith('festa'), asp = festa ? 1 : 1.6, cam = new THREE.PerspectiveCamera(24, asp, 1, 900); cena.add(g); g.updateMatrixWorld(true);
    // enquadra pelos pontos do modelo que aparecem: o chão comprido abaixo da praça fica de fora
    const P = []; g.traverse(m => { if (!m.isMesh || m.userData.isHull) return; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) if (a.getY(i) > -4.5) P.push(new THREE.Vector3().fromBufferAttribute(a, i)); });
    const cx = new THREE.Box3().setFromPoints(P), alvo = cx.getCenter(new THREE.Vector3()), q = new THREE.Vector3(); let d = cx.getSize(new THREE.Vector3()).length() * 2.2;
    for (let v = 0; v < 3; v++) { cam.position.set(alvo.x + d * 0.16, alvo.y + d * (festa ? 0.22 : 0.42), alvo.z - d * 0.88); cam.lookAt(alvo); cam.updateMatrixWorld(true); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of P) { q.copy(p).project(cam); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      alvo.copy(q.set((x0 + x1) / 2, (y0 + y1) / 2, q.copy(alvo).project(cam).z).unproject(cam)); d *= Math.max(x1 - x0, y1 - y0) / 2 / 0.95; }
    cam.position.set(alvo.x + d * 0.16, alvo.y + d * (festa ? 0.22 : 0.42), alvo.z - d * 0.88); cam.lookAt(alvo);
    lin.value = 0.003; const N = festa ? 320 : 480, H = N / asp; thumbR.setSize(N * 1.5, H * 1.5); thumbR.render(cena, cam); AT_IMG[k] = atPac.f[k] = arteLinha(thumbR.domElement, N, 4.5, H); lin.value = l0; thumbR.setSize(96, 96); thumbFree(); disposeTree(g);
    jogoBanco(atPac, ATIV_KEY); REI.sig = FESTV.sig = ''; if (curTab === 'lib') { renderReino(); renderFest(); }
  }).catch(() => {}); return '';
}
/* ---------- pedaços usados pelas telas ---------- */
// tempo curto e limpo: 5 min · 1 h 20 min · 45 s (nos últimos dez minutos mostra os segundos)
function atTempo(s) { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), g = s % 60; return (h ? `${h} h${m ? ` ${m} min` : ''}` : m ? `${m} min${g && m < 10 ? ` ${g} s` : ''}` : `${g} s`).replace(/ /g, '\u00a0'); }
const atFicha = (ic, tx) => `<span class="avf">${/^(mana|shard|rune)$/.test(ic) ? curSvg(ic) : trIco(ic)}<b>${tx}</b></span>`;
// os prêmios em fichas; só refaz quando um número muda
function atFichas(e, L) { const k = L.map(([i, v]) => i + (typeof v === 'number' ? fmt(v) : v)).join('|') + !!ICO3D_IMG.paw; if (e.dataset.k === k) return; e.dataset.k = k; e.innerHTML = L.map(([i, v]) => atFicha(i, typeof v === 'number' ? fmt(v) : v)).join(''); }
const atTexto = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
