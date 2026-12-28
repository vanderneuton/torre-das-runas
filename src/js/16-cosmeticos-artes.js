/* ================= COSMÉTICOS (pedido do Vander): o ateliê em 3D no alto e o mago e a raposa de verdade em cada roupa ================= */
const COS_KEY = 'torre-cosmeticos';
const ATELIE_PAL = {
  sala_co_parede: ['#a8466e', '#b8557d', '#5a2a3c', '#74384e', '#f2c040', '#8a5230', '#9c6240'], sala_co_tablado: ['#7a4a24', '#d8a466', '#f2c040', '#4a3aa8', '#f2c040'], sala_co_espelho: ['#f2c040', '#a8e0f4', '#e4f8ff', '#ff6f9a'],
  sala_co_arara: ['#f2c040', '#7a4a24', '#b8303f', '#2f8a50', '#2f48c0', '#f0e2ba', '#f2c040', '#e3cf86', '#f2c040', '#c89a3a', '#ffe28a'], sala_co_chapeus: ['#7a4a24', '#6a4ad8', '#e0404a', '#f2c040', '#fff0d4', '#3f9a58', '#3a6fd0', '#ff8ab4'], sala_co_pufe: ['#d8486a', '#f2c040', '#7a4a24', '#5fd9c6'],
};
// acessórios da raposa feitos no Blender (os das festas vêm de FESTA_ARTE)
const CHAPEU_PAL = {
  laco: ['#ff6a9e', '#ffb8d0', '#ffd6e6'], gorro: ['#d83a3a', '#ff7a6a', '#ffffff'], flores: ['#3f8a44', '#6cc25c', '#ff86bc', '#ffd84a', '#ffffff', '#c090ff', '#ff9a2e'],
  chapeu: ['#5a4ed8', '#7d72f0', '#f2b838', '#ffe27a'], coroa: ['#f2b838', '#ffe07a', '#a8283e', '#ff3a4e', '#3a8aff'], cachecol: ['#3a8adf', '#ffffff'],
};
// quanto já foi feito de cada meta: [feito, total]; sem conta aqui, a tela mostra só a meta escrita
const COS_META = {
  'mage:rubi': s => [s.awakenings || 0, 1], 'mage:druida': s => [afinLv(), 10], 'mage:fervor': s => [s.erupcoes || 0, 25], 'mage:meianoite': s => [s.bestWave || 0, 20], 'mage:estelar': s => [Object.values(s.ach || {}).filter(Boolean).length, 60], 'mage:mestre': s => [s.awakenings || 0, 10],
  'mage:foliao': s => [festaMax(s, 'carnaval'), 30], 'mage:primavera': s => [festaMax(s, 'pascoa'), 30], 'mage:arraial': s => [festaMax(s, 'saojoao'), 15], 'mage:abobora': s => [festaMax(s, 'bruxas'), 30], 'mage:velhinho': s => [festaMax(s, 'natal'), 30],
  'mage:provas': s => [desN(s), DES.length], 'mage:celeste': s => [ceuN(s), CEU_FIM],
  'hat:laco': s => [(s.pet && s.pet.fed) || 0, 10], 'hat:flores': s => [(s.garden && s.garden.harv) || 0, 20], 'hat:cachecol': s => [Object.values(s.fish || {}).reduce((a, b) => a + b, 0), 20], 'hat:chapeu': s => [petLvOf(s), 25],
  'hat:coroa': s => (s.awakenings || 0) / 3 > (s.bestWave || 0) / 25 ? [s.awakenings, 3] : [s.bestWave || 0, 25],
  'hat:penas': s => [festaMax(s, 'carnaval'), 15], 'hat:coelho': s => [festaMax(s, 'pascoa'), 15], 'hat:palha': s => [festaMax(s, 'saojoao'), 8], 'hat:morcego': s => [festaMax(s, 'bruxas'), 15], 'hat:rena': s => [festaMax(s, 'natal'), 15],
  'pet:neve': s => [s.bestWave || 0, 10], 'pet:cristal': s => [(s.pet && s.pet.fed) || 0, 30], 'pet:brasa': s => [s.erupcoes || 0, 50], 'pet:sombra': s => [s.kills || 0, 2000], 'pet:flor': s => [(s.pet && s.pet.finds) || 0, 40], 'pet:dourada': s => [petLvOf(s), 50],
  'pet:provas': s => [desN(s), DES.length], 'pet:celeste': s => [ceuN(s), 6],
};
for (const k of ['mage', 'hat']) COS_META[k + ':alvorada'] = s => [(s.reino && s.reino.fort) || 0, 5];

/* ---------- fotos: o próprio modelo do jogo com cada roupa; ficam guardadas no aparelho e só mudam quando o modelo muda ---------- */
const COSF = { c: null, pedida: {}, fila: Promise.resolve() };
let ARTE_ATELIE = '';
const cosRaposa = () => Math.max(1, petStage()); // no ovo ainda não há pelagem: a foto mostra a primeira raposa
const cosSig = k => k.startsWith('mage') ? '' : k.startsWith('pet') ? [cosRaposa(), S.skins.hat].join() : [cosRaposa(), S.skins.pet].join();
async function artesCosmeticos() {
  if (!THREEOK || COSF.c) return;
  const t = [artesCosmeticos, cosTira, pintaSala3d, arteLinha, buildPet, petHat].map(String).join() + JSON.stringify([ATELIE_PAL, CHAPEU_PAL, SKINS]) + Object.keys(ATELIE_PAL).concat(Object.keys(CHAPEU_PAL).map(n => 'ch_' + n)).map(n => BLENDER[n].join()).join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = await jogoBanco(null, COS_KEY) || {};
  if (c.h !== h) { if (!thumbInit()) return; const lin = outlineMat().uniforms.thick, l0 = lin.value; lin.value = 0.0042; c = { h, f: {}, sala: pintaSala3d(ATELIE_PAL) }; lin.value = l0; thumbR.setSize(96, 96); thumbFree(); jogoBanco(c, COS_KEY); }
  COSF.c = c; ARTE_ATELIE = c.sala; if (curTab === 'cos') { renderWardrobe(); salaPinta(); }
}
const COS_FOCO = { foliao: [10.4, 1.86], primavera: [11.4, 2.06], arraial: [9.8, 1.74], abobora: [11.6, 2.1], velhinho: [9, 1.56], alvorada: [10.6, 1.9], provas: [9.4, 1.64], celeste: [10.8, 1.94],
   cachecol: [0.86, 1.14], palha: [0.88, 1.3], coelho: [1.02, 1.56], penas: [1.0, 1.52], rena: [0.98, 1.5], morcego: [0.98, 1.38] }; // [distância ou tamanho, altura] do retrato de quem tem enfeite alto
// veste, tira a foto e devolve a roupa que o jogador estava usando, tudo antes do próximo quadro do jogo
function cosTira(k) {
  const [tipo, id] = k.split(':'), antes = S.skins[tipo], lin = outlineMat().uniforms.thick, l0 = lin.value, cena = new THREE.Scene(), soltos = []; let cam, g, W = 320, H = 320;
  cena.add(new THREE.HemisphereLight('#e4e8ff', '#3a3054', 0.68)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 3, 4); cena.add(sol);
  try {
    S.skins[tipo] = id;
    if (tipo === 'mage') {
      applyMageSkin(); const e = mage.userData.eyes.scale, pisca = e.y; e.y = 1; g = mageCopia(soltos, null, true); e.y = pisca; g.rotation.y = -0.22; H = 360; lin.value = 0.0055; outlineFino(outline(g));
      cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 60); const [d, y0] = COS_FOCO[id] || [8.4, 1.42]; cam.position.set(0, y0 + 0.45, d); cam.lookAt(0, y0, 0);
    } else {
      const st = cosRaposa(); g = buildPet(st); const ud = g.userData, perto = tipo === 'hat', [R, cy] = perto ? COS_FOCO[id === 'alvorada' ? '' : id] || [0.8, 1.36] : st < 3 ? [1.06, 0.86] : [1.2, 0.94], cx = perto ? 0.06 : 0.1;
      g.scale.setScalar(1); g.rotation.y = perto ? -0.3 : -0.5; g.traverse(n => { if (n.userData.isHull) n.material = outlineMat(); }); petPose(ud, 0, false, false, 1); if (perto) ud.tails.visible = false; /* só o rosto e o acessório */ ud.head.rotation.set(0.02, perto ? 0.1 : 0.22, 0.05); lin.value = perto ? 0.0045 : 0.008;
      cam = new THREE.OrthographicCamera(-R, R, R, -R, 0.1, 30); cam.position.set(cx, cy + 0.9, 8); cam.lookAt(cx, cy, 0);
    }
    cena.add(g); g.updateMatrixWorld(true); thumbR.setSize(W * 1.5, H * 1.5); thumbR.render(cena, cam); if (tipo !== 'hat') return arteLinha(thumbR.domElement, W, 5, H);
    const b = document.createElement('canvas'); b.width = b.height = W * 1.5; const x = b.getContext('2d'); x.drawImage(thumbR.domElement, 0, 0); x.clearRect(0, W * 1.5 - 9, W * 1.5, 9); return arteLinha(b, W, 5, H); // o busto termina com a linha preta embaixo
  } finally { S.skins[tipo] = antes; if (tipo === 'mage') applyMageSkin(); else if (g) disposeTree(g); soltos.forEach(m => m.dispose()); lin.value = l0; thumbR.setSize(96, 96); thumbFree(); }
}
// a imagem de uma roupa; a que falta entra na fila e aparece sozinha no lugar
function cosFoto(k) {
  const c = COSF.c; if (!c) return ''; const f = c.f[k], sig = cosSig(k);
  if ((!f || f[0] !== sig) && !COSF.pedida[k]) { COSF.pedida[k] = 1;
    COSF.fila = COSF.fila.then(atRespira).then(() => { delete COSF.pedida[k]; const s = cosSig(k); if ((c.f[k] || [])[0] === s || !mage || !thumbInit()) return;
      const u = cosTira(k); c.f[k] = [s, u]; clearTimeout(COSF.grava); COSF.grava = setTimeout(() => jogoBanco(c, COS_KEY), 800); // guarda uma vez no fim da fila
      document.querySelectorAll(`[data-cf="${k}"]`).forEach(e => { e.innerHTML = `<img alt="" src="${u}">`; }); cosCartoes(); if (curTab === 'cos') salaPinta(); }).catch(() => {}); }
  return f ? `<img alt="" src="${f[1]}">` : '';
}
const cosAtual = tipo => tipo + ':' + (S.skins[tipo] || SKINS[tipo][0].id), cosUrl = k => { cosFoto(k); const f = COSF.c && COSF.c.f[k]; return f ? f[1] : ''; };
// os três cartões da entrada mostram o que está sendo usado agora
function cosCartoes() { for (const t of ['mage', 'pet', 'hat']) { const s = document.querySelector(`[data-cv="cos:${t}"] svg`), k = cosAtual(t), u = COSF.c && COSF.c.f[k]; if (s && u && s.dataset.u !== k + u[0]) { s.dataset.u = k + u[0]; s.setAttribute('class', 'tr-svg'); s.innerHTML = `<image class="cos-${t}" href="${u[1]}" width="64" height="64"/>`; } } }
// o mago e a raposa do jogador em cima do tablado; nas telas de dentro eles já aparecem grandes logo abaixo
const atelieCena = dentro => { const m = !dentro && cosUrl(cosAtual('mage')), r = !dentro && cosUrl(cosAtual('pet')); return `<image href="${ARTE_ATELIE}" width="414" height="130"/>${m ? `<image href="${m}" x="196" y="36" width="70" height="79"/>` : ''}${r ? `<image href="${r}" x="248" y="68" width="48" height="48"/>` : ''}`; };

/* ---------- telas ---------- */
const COS_FESTAS = ['carnaval', 'pascoa', 'saojoao', 'bruxas', 'natal'];
// a cor da placa atrás de cada foto; roupa clara ganha uma placa mais escura para aparecer bem
const PELO_FUNDO = { natural: '#2f8a84', neve: '#3e5aa0', cristal: '#7a4a9a', brasa: '#3a4f96', sombra: '#8468cc', flor: '#3f9478', dourada: '#6f3f94', provas: '#b0603a', celeste: '#b8862e' };
const cosLuz = c => { const n = parseInt(c.slice(1), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11; };
const cosCor = (tipo, sk) => { const [a, b] = tipo === 'mage' ? [sk.c[0], sk.c[2]] : tipo === 'pet' ? [PELO_FUNDO[sk.id]] : sk.id === 'none' ? ['#5a628a'] : sk.col; return b && cosLuz(a) > 170 && cosLuz(b) < cosLuz(a) ? b : a; };
const COS_TX = { mage: { box: 'wrMage', tem: 'Seus mantos' }, pet: { box: 'wrPet', tem: 'Suas pelagens' }, hat: { box: 'wrHat', tem: 'Seus acessórios' } };
function renderWardrobe() {
  if (!CV.cos) { ['mage', 'pet', 'hat'].forEach(t => cosFoto(cosAtual(t))); cosCartoes(); return; }
  const tipo = CV.cos, T = COS_TX[tipo], atual = cosAtual(tipo), usa = SKINS[tipo].find(k => tipo + ':' + k.id === atual) || SKINS[tipo][0];
  const foto = (k, c = '') => `<span class="cosf${c}" data-cf="${k}">${cosFoto(k)}</span>`;
  const cartao = sk => { const k = tipo + ':' + sk.id, tem = skinOwned(tipo, sk), on = k === atual, m = !tem && COS_META[k] && COS_META[k](S).map(Math.floor);
    return `<button type="button" class="cosc${on ? ' on' : ''}${tem ? '' : ' lock'}" data-id="${sk.id}" style="--p1:${cosCor(tipo, sk)}"${tem ? '' : ' disabled'}><span class="plc">${foto(k)}</span><span class="cx"><b>${sk.name}</b>`
      + (on ? '<span class="uso">Usando</span>' : tem ? `<span class="btn">${sk.id === 'none' ? 'Tirar' : 'Vestir'}</span>` : `<small>${sk.rt}</small>${m && m[1] > 1 ? `<span class="runeBar"><i style="width:${Math.min(100, m[0] / m[1] * 100).toFixed(1)}%"></i></span><em>${Math.min(m[0], m[1]).toLocaleString('pt-BR')} de ${m[1].toLocaleString('pt-BR')}</em>` : ''}`) + '</span></button>'; };
  const L = SKINS[tipo], meus = L.filter(k => skinOwned(tipo, k)), falta = L.filter(k => !skinOwned(tipo, k)), festa = falta.filter(k => COS_FESTAS.includes(k.fest)), meta = falta.filter(k => !COS_FESTAS.includes(k.fest));
  const parte = (t, l) => l.length ? `<h3 class="avt">${t}</h3><div class="cosg">${l.map(cartao).join('')}</div>` : '';
  const B = $(T.box); B.innerHTML = `<div class="trcard cosp ${tipo}" style="--p1:${cosCor(tipo, usa)}"><div class="plc">${foto(atual)}<span class="lv">Usando agora</span></div><div class="cx"><h3>${usa.name}</h3></div></div>` + parte(T.tem, meus) + parte('Para conquistar', meta) + parte('Nas festas do ano', festa);
  B.querySelectorAll('.cosc:not(.lock)').forEach(b => b.addEventListener('click', () => wearSkin(tipo, b.dataset.id)));
}
