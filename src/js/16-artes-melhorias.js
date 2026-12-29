/* ================= ARTES DA ABA MELHORIAS (pedido do Vander: como nos familiares) =================
   Os cinco desenhos dos cartões são modelos do Blender fotografados uma vez, com a linha preta em volta, e guardados no
   aparelho. Cada parte que se mexe é uma foto separada, posta no mesmo lugar do SVG antigo para a animação continuar.
   Depois de fotografados são imagens paradas: não custam nada por quadro. */
const ARTE_KEY = 'torre-artes';
const PEDRAS = ['#9aa0bd', '#cdd2ea', '#747a9c', '#6a4fc0', '#a892ff', '#2a1f3a', '#ffd36a', '#e0483e', '#8a5a3a'];
const ARTE_PAL = {
  mel_livro: ['#4f3fa0', '#8a78e0', '#f1e6c8', '#e0a93c', '#ffe08a', '#3a2c7c'],
  mel_seta: ['#ffc93c', '#fff1a8'],
  mel_bigorna: ['#6b7290', '#a9b1d0', '#4a5070', '#ff8a3d', '#ffe08a'],
  mel_martelo: ['#b9bfd2', '#eef0f8', '#8a5a3a', '#b98055', '#e0a93c'],
  mel_cristal: ['#c9b3ff', '#9c7cf0', '#7a58d0'],
  mel_pedra_e: ['#b6f5ea', '#5fd6c4', '#35a898'],
  mel_pedra_d: ['#ffc4e6', '#ff86c8', '#d25a9c'],
  mel_altar: ['#6b7290', '#a9b1d0', '#9ff3e6'],
  mel_muro_tras: PEDRAS, mel_torre: PEDRAS, mel_muro_frente: PEDRAS,
  mel_sol: ['#ffc93c', '#fff1c8'], mel_lua: ['#4a2e8c', '#b59cff', '#33206a'],
};
const ARTE_VISTA = { mel_livro: [-0.4, 0.14], mel_seta: [-0.4, 0.14], mel_bigorna: [0.35, 0.3], mel_martelo: [0.3, 0.2], mel_muro_tras: [0, 0.42], mel_torre: [0, 0.42], mel_muro_frente: [0, 0.42], mel_sol: [0, 0.08], mel_lua: [0, 0.08] }; // giro [para o lado, de cima]
const ARTE_ZOOM = { mel_muro_tras: 0.84, mel_torre: 0.84, mel_muro_frente: 0.84, mel_sol: 1 }; // o castelo é largo e alto: menor na foto para nada sair cortado
/* linha preta em volta, sem recortar: as partes de uma mesma arte precisam continuar no mesmo lugar */
function arteLinha(src, N = 192, L = N / 32, H = N) { // L: grossura da linha preta; H: altura, quando a foto não é quadrada
  const tela = () => { const e = document.createElement('canvas'); e.width = N; e.height = H; return e; };
  const a = tela(), c = a.getContext('2d', { willReadFrequently: true }); c.drawImage(src, 0, 0, N, H);
  const d = c.getImageData(0, 0, N, H), P = d.data;
  for (let i = 0; i < P.length; i += 4) { const cheio = P[i + 3] > 110; P[i] = 5; P[i + 1] = 6; P[i + 2] = 12; P[i + 3] = cheio ? 255 : 0; }
  const s = tela(); s.getContext('2d').putImageData(d, 0, 0);
  const o = tela(), oc = o.getContext('2d');
  for (let k = 0; k < 24; k++) oc.drawImage(s, Math.cos(k * Math.PI / 12) * L, Math.sin(k * Math.PI / 12) * L);
  oc.drawImage(a, 0, 0); return o.toDataURL("image/webp", 0.92);
}
/* a sala do alto da aba, em 3D: paredes, chão, janela, estante e velas, com a forja acesa e a bigorna com o cajado */
const SALA_PAL = {
  sala_parede: ['#4a3796', '#6a52ba', '#32246e'], sala_chao: ['#7a4f2a', '#9a6a38', '#a8323f', '#e0a93c'], sala_janela: ['#6b7290', '#1d1546', '#fff1c8', '#a9b1d0'],
  sala_estante: ['#6b3f1c', '#9a6432', '#2e1a0c', '#9a3048', '#3a6fb0', '#a86a30', '#3f7f52', '#e8b84a', '#bfeee6', '#5fd6c4'], sala_toco: ['#5a3418', '#c9975a', '#6b7290'],
  sala_oficina: ['#5b6180', '#9aa1c2', '#7a4a22', '#b07a3e', '#e8b84a', '#4fb8d8', '#d9c4ff', '#9a68f0'],
  sala_forja: ['#8b90ab', '#b6bbd2', '#5c6080', '#1a0c10', '#d8452a', '#ff8a3d', '#ffe08a', '#4a4f68'], sala_vela: ['#5b6180', '#f1e6c8', '#ff9b3d', '#ffe08a'],
};
/* [parte, x, y, z, tamanho]: a bigorna apoiada no toco; o resto já vem no lugar do Blender */
const SALA_OBJ = [['mel_bigorna', .75, 1.09, -.05, .75]];
let ARTE_SALA = '';
function salaFoto() {
  const cena = new THREE.Scene(); cena.background = new THREE.Color(SALA_PAL.sala_parede[0]); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.7); sol.position.set(-3, 4, 4); cena.add(sol);
  const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), g = new THREE.Group();
  for (const n in SALA_PAL) g.add(new THREE.Mesh(blenderGeo(n, SALA_PAL[n]), mat));
  for (const [n, x, y, z, k] of SALA_OBJ) { const m = new THREE.Mesh(blenderGeo(n, ARTE_PAL[n]), mat); m.position.set(x, y, z); m.scale.setScalar(k); if (n === 'mel_bigorna') m.rotation.y = .08; g.add(m); }
  outline(g); cena.add(g); g.updateMatrixWorld(true);
  const cam = new THREE.PerspectiveCamera(22, 414 / 130, 0.1, 60); cam.position.set(0, 2.55, 6.6); cam.lookAt(0, 1.08, 0);
  thumbR.setSize(828, 260); thumbR.render(cena, cam); const url = thumbR.domElement.toDataURL('image/jpeg', 0.9); mat.dispose(); return url;
}
/* ícones em 3D da lista de Poderes Arcanos (pedido do Vander): as cores de cada número de modelos/familiares.py (icones) */
const OURO = ['#f2b838', '#ffe08a'], ICO3D = {
  bo_furia: ['#8a3ae0', '#ff5aa8', '#ffe27a', '#ffc62e', '#fff0a0'], bo_chuva: ['#a9c8f0', '#ffffff', '#3fd0c0', '#c8fff6'], bo_circulo: [...OURO, '#9a68f0', '#e6d8ff'], // placas dos bônus (16-bonus-arte.js)
  hand: ['#f4c08a', '#d99a66', '#6a4ac0', OURO[0], '#7cf3ff'], spark: ['#ff8a2a', '#ffd23f', '#fff6c8'], wand: ['#7a4a22', '#b07a3e', OURO[0], '#ffd23f', '#fff1c8'], bolt: ['#ffc928', '#fff19a'],
  shield: [OURO[0], OURO[1], '#3a63c8', '#6f9bf0', '#ff5a8a'], note: ['#8a5ae0', '#b896ff', '#ffd23f'], hourglass: ['#7a4a22', '#b07a3e', '#cfeaff', '#ffb53d', OURO[0]], arrow: ['#a8723a', '#c9d4ea', '#e8505a', '#ff9aa0'],
  banner: ['#7a4a22', OURO[0], '#d8404e', '#ff8a8a'], wave: ['#2f86e0', '#8fd0ff', '#f4fbff'], orb: ['#8a5ae0', '#f0e4ff', OURO[0], OURO[1]], eye: ['#6a4ac0', '#f4f0ff', '#2fc8b0', '#141024', '#ffffff'],
  flame: ['#e8402a', '#ff9326', '#ffe45a'], paw: ['#e89a4a', '#ffc4c4'], map: ['#f4dfa8', '#d9bd7e', '#d8404e', '#5fa04a', '#b07a3e'], telescope: ['#d8922e', '#ffd36a', '#7a3a2a', '#8fe4ff', '#5b6180'],
  sprout: ['#c8643a', '#e8905a', '#5a3418', '#4cae48', '#a0e06a'], fish: ['#ff8a3a', '#ffd08a', '#e8502a', '#ffffff', '#141024'], balloon: ['#e8404e', '#ffd23f', '#a8723a', '#4a3020'], key: [OURO[0], OURO[1], '#4fd8c8'],
  tree: ['#7a4a22', '#2f9450', '#7fd07a', '#ffd23f', '#e8404e'], jar: ['#a8d8e8', '#b07a3e', '#6b7290', '#d8ff5a', '#fbffd0'], coin: [OURO[0], OURO[1], '#c8881e'], anvil: ['#6f7696', '#aab1d0', '#ff8a2a', '#ffe45a'],
  scroll: ['#f6e4b4', '#d9b874', '#6a4a2a', '#c8343f'], potion: ['#cfeaff', '#e8508a', '#a8723a', '#ffffff'], sword: ['#c4d2ea', '#f4f8ff', OURO[0], '#7a3a2a', '#e8405a'], swirl: ['#9a5ae8', '#e0c8ff'],
  comet: ['#8fd8e8', '#ffffff', '#3f8fe0', '#bff4ff'], gem: ['#d9c4ff', '#9a68f0', '#b896ff'], bell: [OURO[0], OURO[1], '#c8881e'], book: ['#6a3ab8', '#9a6ae0', '#f6ecd0', OURO[0], '#7cf3ff'],
  bag: ['#b07a46', '#d9a86a', '#5a3418', OURO[0]], cloud: ['#eef3ff', '#3f9ae8'], skull: ['#f1ead8', '#2a1c38', '#ff5a6a'], target: ['#e0404e', '#f6f2e8', '#a8723a', '#4ad8ff'],
  mana: ['#eafffb', '#3fd0b8', '#7fe3d4'], shard: ['#ffd6e0', '#e0486c', '#ff7a9c'], rune: ['#8a62e0', '#b89aff', '#4a2f96', '#f4ecff'],
  night: ['#ffd23f', '#eaa21e'],
  gift: ['#e8486c', '#ff8aa4', '#ffd23f'], gear: ['#e0a93c', '#ffe08a', '#4a3a60'],
  // pedras da Fusão de Runas: pedra, quina clara, sulco, traço de luz, metal, metal claro
  r1: ['#97a2b6', '#d5dce8', '#2b3044', '#f4f8ff', '#8a94a6', '#cfd6e4'], r2: ['#28bfa8', '#a6f4e6', '#0b4a46', '#eafffb', '#8a94a6', '#cfd6e4'], r3: ['#3d7ee8', '#a8ccff', '#12306e', '#eef6ff', '#8a94a6', '#cfd6e4'],
  r4: ['#8a52e8', '#cfb2ff', '#32106e', '#f6eeff', OURO[0], OURO[1]], r5: ['#e8489c', '#ffa8d4', '#6e0f42', '#ffeef7', OURO[0], OURO[1]], r6: ['#f2761e', '#ffc07a', '#6e2804', '#fff4e4', OURO[0], OURO[1]],
  r7: ['#e8404e', '#ff9aa2', '#5e0814', '#fff1b0', OURO[0], OURO[1]], r8: ['#fff4d8', '#ffffff', '#8a62e0', '#fff1b0', OURO[0], OURO[1]],
  floco: ['#5fc8ff', '#e8f8ff'], heart: ['#e8404e', '#ff9aa2', '#ffd23f'], chain: ['#f2a828', '#ffd36a', '#fff6a0'], meat: ['#c8503a', '#ee8a6a', '#f6ecd0'], cup: [OURO[0], OURO[1], '#4fe0c8'],
  carinho: ['#f0405e', '#ffc2cc'],
  // itens de compra da Batalha
  punho: ['#ffcf9a', '#d08a58', '#c2304a', OURO[0], '#7cf3ff'], veloz: ['#3fd8c8', '#b8fff2', '#1c9aa0', '#ffffff', '#cfe0ff', OURO[0]], fosso: ['#5fc8ff', '#e8f8ff', '#2f86d8', '#a8e6ff'],
  furia: ['#aab4d0', '#f4f8ff', '#7a4a22', OURO[0], '#ff6a1e', '#ffe45a'], multidao: ['#fbf4e2', '#2a1c38', '#ff5a6a', '#b9a8d8', '#8a4aa8'],
  sun: ['#ffd23f', '#ff9326', '#fff3b8'], moon: ['#cbb8ff', '#9a84e0', '#ffe08a'], crown: [OURO[0], OURO[1], '#e8405a', '#4ad8ff'],
  // ícones das abas (modelos/abas.py): lâmpada, degraus, elmo, ânfora, borboleta, casinha, halter, placa e paleta
  ab_fam: [OURO[0], OURO[1], '#45b4f5', '#d4f1ff', '#141024', '#ffffff'], ab_upg: ['#6d4fd0', '#8a5ff0', '#ab6cff', '#c4b0ff', '#d2b8ff', '#e4c8ff', '#ffc928', '#fff19a'],
  ab_war: ['#b4c0da', '#f4f8ff', '#1c1a30', OURO[0], '#e8343f', '#ff8a8a'], ab_rel: ['#e0713a', '#a84a22', '#1f8f9c', '#ffd45a'],
  ab_awk: ['#b04cf0', '#ff9af0', '#6a5cf5', '#3a2468', '#ffe45a'], ab_pet: ['#a8683a', '#dba05c', '#e2453c', '#ff8a6a', '#2a1624', '#ffe45a', OURO[0]],
  ab_tre: ['#2fae8c', '#8af0cc', '#8d97b5', OURO[0]], ab_lib: ['#8a5530', '#ffc23c', '#a86a18', '#5cc4f0', '#1f6fa8', '#5cb84a', OURO[1]],
  ab_cos: ['#e8b878', '#a86c34', '#ff4f6a', '#ffd23f', '#4fd86a', '#4aa8ff', '#b05cf0', '#7a3ab8', '#d4dcf0', '#ff6ab4'],
  // desenhos dos avisos (modelos/avisos.py): moldura, barraca, tempestade, boneco de neve, arco-íris, meteoro, fenda, rival, casa, fortaleza, baú, constelação e escudo partido
  av_moldura: [OURO[0], OURO[1], '#b8741a', '#8a5af0', '#e4d2ff'], av_merc: ['#8a5530', '#c98a4e', '#e2434e', '#fff1d8', '#ffc928', '#45d0c0', '#8a5af0'],
  av_chuva: ['#7f8fc4', '#dbe4ff', '#4ab8ff', '#ffc928', '#fff19a'], av_neve: ['#f6faff', '#8a5a3a', '#1a1630', '#ff8a2a', '#e2434e', '#ff9aa0', '#4a3a8a'],
  av_arco: ['#f0485a', '#ff9a2e', '#ffe14a', '#4ed07a', '#4aa8ff', '#eef4ff', '#ffffff'], av_meteoro: ['#7a68a0', '#c4b4e8', '#7cf3ff', '#f0502a', '#ff9a2e', '#ffe45a', '#4a3a6a'],
  av_fenda: ['#8a3ae0', '#d29aff', '#1a0a30', '#ff5a7a', '#fff1a8'], av_rival: ['#a8243c', '#e8505a', '#1c0c1e', '#ffe14a', OURO[0], '#4fe0c8', '#eafffb'],
  av_casa: ['#f6e2b8', '#8a5530', '#e2583c', '#ff9a78', '#ffe14a', '#9aa4c0', '#4cae48'], av_forte: ['#5a4a86', '#9484c4', '#a8243c', '#ff8a8a', '#ff8a2a', '#1c1230'],
  av_bau: ['#a8622e', '#dc9450', OURO[0], OURO[1], '#ffc928', '#45d8c4', '#5a1f3a'], av_constel: ['#ffd23f', '#fff6c0', '#8fd0ff'], av_quebrado: [OURO[0], OURO[1], '#3a63c8', '#7fa6f4'],
};
const ICO3D_IMG = {};
async function icones3d() {
  const nomes = Object.keys(ICO3D), t = icones3d.toString() + arteLinha.toString() + JSON.stringify(ICO3D) + nomes.map(n => BLENDER['ic_' + n].join()).join();
  let h = 0; for (let i = 0; i < t.length; i++) h = h * 31 + t.charCodeAt(i) | 0;
  let c = await jogoBanco(null, 'torre-icones-3d');
  const pronto = () => { Object.assign(ICO3D_IMG, c.f); document.querySelectorAll('.cfgsec[data-ic]').forEach(h => { const u = ICO3D_IMG[h.dataset.ic]; if (u && !h.querySelector('img')) h.insertAdjacentHTML('afterbegin', `<img alt="" src="${u}">`); }); document.querySelectorAll('.item[data-ic3]').forEach(b => ico3d(b, b.dataset.ic3)); hud3d(); abas3d(); icosGuerra(); FUSV.sig = ''; };
  if (c && c.h === h) return pronto();
  if (!thumbInit()) return; const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.01; thumbR.setSize(256, 256);
  const cam = new THREE.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, .1, 20); cam.position.set(0, 0, 6);
  const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 2.6, 3); cena.add(sol);
  const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), fotos = []; let n0 = 0;
  for (const n of nomes) {
    await fotoRespira(n0++, 256, 0.01, lin0); const m = new THREE.Mesh(blenderGeo('ic_' + n, ICO3D[n]), mat), g = new THREE.Group(); g.add(m); g.rotation.set(0.22, -0.36, 0); outline(g); cena.add(g); thumbR.render(cena, cam);
    const u = arteLinha(thumbR.domElement); cena.remove(g); fotos.push([n, u]);
  }
  lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); mat.dispose();
  c = { h, f: Object.fromEntries(fotos) }; jogoBanco(c, 'torre-icones-3d'); pronto();
}
function ico3d(b, forma) {
  b.dataset.ic3 = forma; const src = ICO3D_IMG[forma], ico = b.querySelector('.ico'); if (!src || !ico || ico.querySelector('.th')) return;
  ico.querySelector('canvas')?.remove(); ico.insertAdjacentHTML('afterbegin', `<img class="th" alt="" src="${src}">`); ico.classList.add('thumb');
}
// os ícones em cima da tela da torre usam os mesmos desenhos (os botões de compra copiam a moeda daqui)
function hud3d() {
  for (const [q, n] of [['.chip.mana svg', 'mana'], ['.chip.shard svg', 'shard'], ['.chip.rune svg', 'rune'], ['#waitBtn svg', 'night'], ['#giftBtn svg', 'gift'], ['#sndBtn > svg', 'gear']]) {
    const s = document.querySelector(q), src = ICO3D_IMG[n]; if (s && src) { s.setAttribute('viewBox', '2 2 20 20'); s.innerHTML = `<image href="${src}" width="24" height="24"/>`; }
  }
}
/* ícones das abas: o desenho antigo em SVG fica só enquanto as fotos não estão prontas */
function abas3d() {
  document.querySelectorAll('.tabs [data-tab]').forEach(b => { const s = b.querySelector('.ti'), src = ICO3D_IMG['ab_' + b.dataset.tab]; if (s && src) { s.setAttribute('viewBox', '0 0 24 24'); s.classList.add('ti3'); s.innerHTML = `<image href="${src}" width="24" height="24"/>`; } });
}
async function artesMelhorias() {
  if (!THREEOK) return;
  const nomes = Object.keys(ARTE_PAL);
  let h = 5381; const t = artesMelhorias.toString() + salaFoto.toString() + JSON.stringify([SALA_PAL, SALA_OBJ]) + Object.keys(SALA_PAL).map(n => BLENDER[n].join()).join() + nomes.map(n => BLENDER[n].join() + ARTE_PAL[n] + ARTE_VISTA[n] + ARTE_ZOOM[n]).join(); for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = await jogoBanco(null, ARTE_KEY) || {};
  if (c.h !== h) {
    if (!thumbInit()) return; thumbR.setSize(384, 384); const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.0065;
    const cam = new THREE.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, 0.1, 30); cam.position.set(0, 0, 8);
    c = { h };
    const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.55)); const sol = new THREE.DirectionalLight('#fff', 0.75); sol.position.set(-2, 3, 4); cena.add(sol); // luz própria, mais baixa: com a das fotos as cores claras estouravam
    let n0 = 0;
    for (const n of nomes) {
      await fotoRespira(n0++, 384, 0.0065, lin0);
      const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), g = new THREE.Group(); g.add(new THREE.Mesh(blenderGeo(n, ARTE_PAL[n]), mat));
      const [ry, rx] = ARTE_VISTA[n] || [0, 0.12]; g.rotation.set(rx, ry, 0); g.scale.setScalar(ARTE_ZOOM[n] || 1); outline(g);
      cena.add(g); g.updateMatrixWorld(true); thumbR.render(cena, cam); c[n] = arteLinha(thumbR.domElement); cena.remove(g); mat.dispose();
    }
    await fotoRespira(0, 384, 0.0042, lin0); c.sala = salaFoto();
    lin.value = lin0; thumbR.setSize(96, 96); thumbFree();
    jogoBanco(c, ARTE_KEY);
  }
  ARTE_SALA = c.sala || '';
  const img = n => `<image href="${c[n]}" width="64" height="64"/>`;
  const poe = (cv, html) => { const s = document.querySelector(`[data-cv="${cv}"] svg`); if (s) s.innerHTML = html; };
  const luz = (x, y) => `<path d="M${x} ${y - 3}v6M${x - 3} ${y}h6" stroke="#fff1a8" stroke-width="2.2" stroke-linecap="round"/>`;
  poe('upg:list', `${img('mel_livro')}<g class="a-bob">${img('mel_seta')}</g><g class="a-glow">${luz(57, 9)}${luz(7, 45)}</g>`);
  poe('upg:forja', `${img('mel_bigorna')}<g class="fg-sp"><path d="M22 28l-7-6M29 26l-1-9M36 27l5-8M42 30l8-4" stroke="#ffb347" stroke-width="2.6" stroke-linecap="round"/></g><g class="fg-ham" style="transform-box:view-box;transform-origin:55px 19px;transform:rotate(38deg)">${img('mel_martelo')}</g>`);
  // fusão: as duas pedras giram como num carrossel. Cada uma tem uma cópia atrás e outra na frente do cristal do meio; aparece uma de cada vez.
  const pedra = (n, lado, onde) => `<g class="fu-${onde} fu-${lado}" style="transform-box:view-box;transform-origin:${lado === 'e' ? 13 : 51}px 29px">${img(n)}</g>`;
  poe('upg:fus', `${img('mel_altar')}${pedra('mel_pedra_e', 'e', 'atras')}${pedra('mel_pedra_d', 'd', 'atras')}<g class="fu-mid" style="transform-box:view-box;transform-origin:32px 30px">${img('mel_cristal')}</g>${pedra('mel_pedra_e', 'e', 'frente')}${pedra('mel_pedra_d', 'd', 'frente')}`);
  // castelo: a muralha se abre para os lados, por trás e pela frente da torre, uma vez só
  const eixo = (y) => `style="transform-box:view-box;transform-origin:32px ${y}px"`;
  poe('upg:castelo', `<g transform="translate(-4.5 -4.5) scale(1.14)"><g class="cs-muro" ${eixo(45)}>${img('mel_muro_tras')}</g>${img('mel_torre')}<g class="cs-muro" ${eixo(45)}>${img('mel_muro_frente')}</g></g><g class="cs-luz">${luz(4, 34)}${luz(60, 34)}${luz(10, 12)}${luz(55, 10)}</g>`);
  // caminho: o sol parado, irradiando; a lua roxa chega, tampa o sol inteiro e vai embora
  // o brilho amarelo do sol, sem pontas: um clarão suave que pulsa e apaga quando a lua cobre o sol
  const halo = '<defs><radialGradient id="ecG"><stop offset=".45" stop-color="#fff1a8" stop-opacity=".95"/><stop offset=".7" stop-color="#ffd36a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd36a" stop-opacity="0"/></radialGradient></defs><circle class="ec-halo" cx="32" cy="32" r="31" fill="url(#ecG)"/>';
  poe('upg:path', `<g class="ec-brilho" ${eixo(32)}>${halo}</g>${img('mel_sol')}<g class="ec-lua">${img('mel_lua')}</g>`);
}
/* o baú do presente do dia em 3D (pedido do Vander): seis quadros da tampa abrindo, lado a lado numa imagem só */
const BAU_PAL = ['#b0662c', '#d98a44', '#6e3a18', '#f2b838', '#ffe08a', '#4fd8c8', '#2a130a', '#ff6a8a'], BAU_ABRE = [0, -14, -42, -78, -112, -104];
let BAU_IMG = '';
function bauFoto() {
  if (BAU_IMG || !THREEOK || !thumbInit()) return BAU_IMG;
  const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.01; const N = 360; thumbR.setSize(N, N);
  const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.75); sol.position.set(-2, 3, 4); cena.add(sol);
  const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), g = new THREE.Group(), tampa = new THREE.Group(), malha = n => new THREE.Mesh(blenderGeo(n, BAU_PAL), mat);
  tampa.position.set(0, 1.02, -0.6); tampa.add(malha('bau_tampa')); g.add(malha('bau_corpo'), malha('bau_tesouro'), tampa); g.rotation.y = -0.32; outline(g); cena.add(g);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30); cam.position.set(0, 3.3, 7.4); cam.lookAt(0, 0.95, 0);
  const tira = document.createElement('canvas'); tira.width = N * BAU_ABRE.length; tira.height = N; const c = tira.getContext('2d');
  BAU_ABRE.forEach((a, i) => { tampa.rotation.x = a * Math.PI / 180; g.updateMatrixWorld(true); thumbR.render(cena, cam); c.drawImage(thumbR.domElement, i * N, 0, N, N); });
  lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); mat.dispose();
  return BAU_IMG = tira.toDataURL();
}
/* foto do cajado para a tela da Forja: o mesmo modelo, o mesmo cristal e as mesmas cores do cajado do mago; fica guardada enquanto o jogo está aberto */
const CAJADO_IMG = new Map();
function cajadoFoto(sk = skinLv('mat'), rn = skinLv('run')) {
  const P = PATHS[S.path], gc = P ? P.gem : '#5fdcff', ge = P ? P.emi : '#1590c8', chave = sk + ':' + rn + ':' + gc;
  if (CAJADO_IMG.has(chave)) return CAJADO_IMG.get(chave);
  if (!THREEOK || !thumbInit()) return '';
  const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.009; thumbR.setSize(360, 900);
  const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.55)); const sol = new THREE.DirectionalLight('#fff', 0.68); sol.position.set(-3, 2, 3); cena.add(sol);
  const c = buildCajado(); cajadoVeste(c, sk, rn);
  const gem = mesh(blenderGeo('mago_gema', ['#7fe8ff', '#5fd8ff', '#c8f8ff', '#2fb0ea']), std(gc, { vertexColors: true, emissive: ge, emissiveIntensity: 0.55 }), 0.3, 2.05, 0.12), g = new THREE.Group();
  g.add(...c.pecas, gem); outline(g); cena.add(g); g.updateMatrixWorld(true);
  const cam = new THREE.OrthographicCamera(-0.92, 0.92, 2.3, -2.3, 0.1, 20); cam.position.set(0.3, 0.68, 8); thumbR.render(cena, cam);
  const url = thumbR.domElement.toDataURL(); lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); g.traverse(o => { if (o.isMesh && !o.userData.isHull) o.material.dispose(); }); CAJADO_IMG.set(chave, url); return url;
}

/* v295: o castelo em miniatura 3D (pedido do Vander: desenho caprichado). Cada foto é tirada uma vez e guardada na memória. */
const CASTF = {};
// retrato do jardim, do poço e do lago tirado das próprias peças do jogo: sempre igual ao que aparece na tela
function castDoJogo(k) {
  const gj = new THREE.Group(), copia = o => { const c = o.clone(true); c.traverse(n => { n.visible = true; }); return c; };
  if (k === 'poco') { if (!WELL.g) buildWell(); const c = copia(WELL.g); c.position.set(0, 0, 0); c.rotation.y = 0.5; gj.add(c); }
  else if (k === 'jardim') { if (!GARV.g) buildGarden(); const c = new THREE.Group(); GARV.g.children.slice(0, 1).forEach(o => c.add(copia(o)));
    GARV.local.forEach(([x, z], i) => { const p = plantModel(['luz', 'cogu', 'estrela', 'lirio'][i % 4]); p.position.set(x, 0.28, z); outline(p); c.add(p); }); gj.add(c); }
  else { if (!POND.objs.length) return null; const c = new THREE.Group(); POND.objs.forEach(o => { const q = copia(o); q.position.x -= POND.x; q.position.z -= POND.z; if (o !== POND.sombras) c.add(q); });
    c.rotation.y = Math.PI - Math.atan2(-POND.x, -POND.z); gj.add(c); const fw = new THREE.Group(), fi = outline(buildFish('lume')); fw.add(fi); fw.scale.setScalar(2.4); fw.position.set(0, 2.4, 1); fw.rotation.set(-0.25, Math.PI / 2, 0); gj.add(fw); }
  return gj;
}
/* retratos do Caminho do Arquimago: o próprio mago do jogador (mesmo manto e cajado) com a mana da cor do caminho, na frente do sol ou da lua em 3D */
const CAMF = {};
const mageSig = () => [S.skins.mage, skinLv('mat'), skinLv('luz'), skinLv('run')].join('|'); // roupa do Guarda-roupa e cajado da Forja: mudou, o retrato é refeito
// cópia do mago (corpo e braço, sem os enfeites que flutuam em volta) para as fotos; P troca a cor da mana; semCajado mostra só a roupa
function mageCopia(soltos, P, semCajado) {
  const u = mage.userData, fora = new Set(semCajado ? [...u.arm.userData.cj.pecas, u.gem, u.halo, u.afin && u.afin.g] : []), copia = o => { let n;
    if (o.isMesh && !o.isInstancedMesh) { let m = o.material; if (P && (o === u.gem || o === u.halo)) { m = m.clone(); m.color.set(o === u.gem ? P.gem : P.beam); m.emissive.set(P.emi); soltos.push(m); } n = new THREE.Mesh(o.geometry, m); n.userData.noOutline = o.userData.noOutline; }
    else n = new THREE.Group();
    n.position.copy(o.position); n.quaternion.copy(o.quaternion); n.scale.copy(o.scale);
    o.children.forEach(c => { if (c.visible && !fora.has(c) && !c.userData.isHull && (c.isMesh || c.isGroup)) n.add(copia(c)); });
    return n; };
  const g = new THREE.Group(); g.add(copia(u.body), copia(u.arm)); return g;
}
function caminhoFoto(p) {
  if (!THREEOK || !mage || !thumbInit()) return '';
  const P = PATHS[p], sig = p + '|' + mageSig();
  if (CAMF[sig]) return CAMF[sig];
  const soltos = [];
  forgeLook(); // o cajado do retrato é sempre o que está na mão do mago
  const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight(p === 'luz' ? '#fff0cc' : '#c8b8ff', '#2a2440', 0.66)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 3, 4); cena.add(sol);
  const g = new THREE.Group(), m = mageCopia(soltos, P); m.rotation.set(0, -0.22, 0); m.scale.setScalar(1); g.add(m);
  const n = p === 'luz' ? 'mel_sol' : 'mel_lua', mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), astro = new THREE.Mesh(blenderGeo(n, ARTE_PAL[n]), mat);
  astro.position.set(0, 2.25, -1.5); astro.scale.setScalar(p === 'luz' ? 1.9 : 1.7); g.add(astro); soltos.push(mat);
  const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = .0055; outlineFino(outline(g)); cena.add(g);
  const cam = new THREE.PerspectiveCamera(24, 360 / 420, .1, 60); cam.position.set(0, 2.65, 11.1); cam.lookAt(0, 2.08, 0);
  thumbR.setSize(360, 420); thumbR.render(cena, cam); const url = thumbR.domElement.toDataURL('image/png');
  lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); soltos.forEach(x => x.dispose());
  return CAMF[sig] = url;
}
function castFoto(k) {
  if (CASTF[k]) return CASTF[k];
  if (typeof thumbInit !== 'function' || !thumbInit()) return '';
  const M = c => std(c), peca = (g, geo, cor, x, y, z) => { const m = mesh(geo, M(cor), x, y, z); g.add(m); return m; };
  const cil = (g, r1, r2, h, cor, x, y, z, n = 14) => peca(g, new THREE.CylinderGeometry(r1, r2, h, n), cor, x, y + h / 2, z);
  const cone = (g, r, h, cor, x, y, z, n = 12) => peca(g, new THREE.ConeGeometry(r, h, n), cor, x, y + h / 2, z);
  const caixa = (g, w, h, d, cor, x, y, z) => peca(g, new THREE.BoxGeometry(w, h, d), cor, x, y + h / 2, z);
  const torre = (g, x, z) => {
    cil(g, .62, .78, 1.5, '#c3c8da', x, 0, z); cil(g, .76, .7, .18, '#8d93ab', x, 1.5, z); cil(g, .52, .56, .9, '#d3d7e6', x, 1.66, z); cone(g, .82, 1.15, '#7a4fd0', x, 2.5, z); peca(g, new THREE.OctahedronGeometry(.22), '#8ff2e4', x, 3.85, z);
    caixa(g, .34, .52, .12, '#7a4a22', x, 0, z + .75); caixa(g, .2, .3, .1, '#ffd36a', x, .85, z + .68); caixa(g, .18, .28, .1, '#ffd36a', x, 1.92, z + .52);
  };
  const jardim = (g, x, z) => {
    caixa(g, 1.15, .14, .9, '#8a5a3a', x, 0, z);
    ['#ff6fa8', '#ffd23f', '#b896ff', '#ff7a5a', '#ffffff', '#ffd23f'].forEach((c, i) => { const px = x - .36 + (i % 3) * .36, pz = z - .2 + Math.floor(i / 3) * .4; cone(g, .15, .26, '#4cae48', px, .12, pz, 7); peca(g, new THREE.IcosahedronGeometry(.11), c, px, .46, pz); });
  };
  const poco = (g, x, z) => {
    cil(g, .46, .5, .42, '#a9b1d0', x, 0, z); cil(g, .33, .33, .06, '#3fb8e8', x, .4, z);
    caixa(g, .08, .8, .08, '#7a4a22', x - .4, .3, z); caixa(g, .08, .8, .08, '#7a4a22', x + .4, .3, z); cone(g, .66, .42, '#d8484e', x, 1.05, z, 4).rotation.y = Math.PI / 4;
  };
  const lago = (g, x, z) => { // margem torta de areia, água com fundo mais escuro, pedras, vitórias-régias, taboas, píer e um peixe pulando
    const bolha = (r, h, cor, y, f) => { const geo = new THREE.CylinderGeometry(r, r, h, 40), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .13 * Math.sin(3 * a + f) + .06 * Math.cos(5 * a); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * .8); } return peca(g, geo, cor, x, y + h / 2, z); };
    bolha(1.05, .1, '#2f7a3a', 0, .6); // sem areia (pedido do Vander)
     bolha(.92, .08, '#35a8e8', .07, .6); bolha(.55, .03, '#2376c8', .14, 2).userData.noOutline = true;
    [[-1.02, -.3, .17], [-.82, -.56, .11], [1.0, .26, .15], [.82, .52, .1], [-.2, -.82, .13]].forEach(([a, b, r]) => peca(g, new THREE.DodecahedronGeometry(r), '#a9b1c8', x + a, .1 + r * .5, z + b).scale.y = .7);
    [[-.5, .28, .2], [-.18, .46, .13], [.5, -.3, .16]].forEach(([a, b, r], i) => { peca(g, new THREE.CylinderGeometry(r, r, .04, 16, 1, false, .5, 5.4), '#4cc04a', x + a, .18, z + b); if (i !== 1) { cone(g, .09, .13, '#ff86c0', x + a, .2, z + b, 7); peca(g, new THREE.IcosahedronGeometry(.045), '#ffd23f', x + a, .35, z + b); } });
    [[.72, -.5, .7], [.88, -.36, .52], [.6, -.64, .48]].forEach(([a, b, h]) => { cil(g, .025, .03, h, '#3f8a34', x + a, .08, z + b, 6); cil(g, .065, .065, .2, '#8a5232', x + a, .08 + h - .1, z + b, 8); });
    for (let i = 0; i < 4; i++) caixa(g, .42, .07, .15, i % 2 ? '#c08a52' : '#a8723f', x + .45, .18, z + .78 - i * .17); [-.19, .19].forEach(a => cil(g, .045, .045, .3, '#7a4a22', x + .45 + a, 0, z + .28, 8));
    const p = new THREE.Group(); p.position.set(x - .1, .62, z - .08); p.rotation.z = .5; g.add(p);
    peca(p, new THREE.SphereGeometry(.17, 14, 10), '#ff8a2a', 0, 0, 0).scale.set(1.5, 1, .7); const r = cone(p, .14, .2, '#ff6a2a', 0, 0, 0, 4); r.position.set(-.33, 0, 0); r.rotation.z = -Math.PI / 2; r.scale.z = .5;
    peca(p, new THREE.SphereGeometry(.035, 8, 6), '#141024', .15, .05, .115);
    [[-.34, .26], [.12, .22], [-.2, .08]].forEach(([a, b]) => peca(g, new THREE.SphereGeometry(.05, 8, 6), '#cfefff', x - .1 + a, .18 + b, z - .08));
  };
  const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#e4ecff', '#3a3050', 0.62)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-3, 5, 4); cena.add(sol);
  const g = new THREE.Group(), cam = new THREE.PerspectiveCamera(26, 1, .1, 80), lin = outlineMat().uniforms.thick, lin0 = lin.value;
  let w = 192, h = 192, url = '';
  const gj = k === 'jardim' || k === 'poco' || k === 'lago' ? castDoJogo(k) : null;
  if (gj) {
    cena.add(gj); gj.updateMatrixWorld(true); const bx = new THREE.Box3(); gj.traverse(n => { if (n.isMesh && !n.isInstancedMesh) bx.expandByObject(n); }); const cm = bx.getCenter(new THREE.Vector3()), tam = bx.getSize(new THREE.Vector3());
    const d = Math.max(tam.x, tam.y * 1.25, tam.z) * 0.5 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * (k === 'lago' ? 0.98 : 1.12), el = k === 'lago' ? 0.95 : 0.55;
    cam.position.set(cm.x, cm.y + d * Math.sin(el), cm.z + d * Math.cos(el)); cam.lookAt(cm); lin.value = .006;
  } else if (typeof k === 'number') {
    const R = [0, 2.8, 3.2, 3.6, 4, 4.5][k], N = Math.round(R * 8), B = R + .95;
    const bola = (r, cor, x, y, z, sy = 1) => { const m = peca(g, new THREE.IcosahedronGeometry(r, 1), cor, x, y, z); m.scale.y = sy; return m; };
    const em = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
    // ilha: grama e borda de terra (sem pedra pendurada embaixo: parecia solta)
    cil(g, B, B, .22, '#6cc04a', 0, -.22, 0, 40); cil(g, B * 1.02, B * .9, .34, '#a8723f', 0, -.56, 0, 24);
    // pátio de pedras com anel e caminho até o portão
    cil(g, R * .58, R * .58, .05, '#d9cdb0', 0, 0, 0, 36).userData.noOutline = true; cil(g, R * .4, R * .4, .06, '#c4b595', 0, 0, 0, 32).userData.noOutline = true;
    for (let i = 0; i < 9; i++) { const z = R * .5 + i * (B - R * .5 - .12) / 9; caixa(g, .42, .05, .2, i % 2 ? '#e6dcc0' : '#cbbd9c', (i % 2) * .05, .02, z).userData.noOutline = true; }
    // muralha com ameias; mais baixa na frente para se ver o pátio
    for (let i = 0; i < N; i++) {
      const a = (i + .5) / N * Math.PI * 2, [x, z] = em(a, R); if (Math.cos(a) > .95) continue;
      const alt = z > R * .45 ? .3 : .6, p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = a; g.add(p);
      const larg = 2 * Math.PI * R / N + .04; caixa(p, larg, alt, .26, '#c3c8da', 0, 0, 0); caixa(p, larg, .07, .32, '#8d93ab', 0, alt, 0); caixa(p, larg * .5, .17, .3, '#dde0ee', 0, alt + .07, 0);
      if (alt > .4 && i % 3 === 0) caixa(p, .07, .2, .03, '#2b2140', 0, .18, .14).userData.noOutline = true;
    }
    const guarita = (a, h, telha, bandeira) => { const [x, z] = em(a, R); cil(g, .28, .34, h, '#c3c8da', x, 0, z, 12); cil(g, .35, .35, .1, '#8d93ab', x, h, z, 12); cone(g, .42, .6, telha, x, h + .1, z, 12);
      caixa(g, .09, .17, .06, '#ffd36a', x * (1 - .31 / R), h * .5, z * (1 - .31 / R)).userData.noOutline = true; cil(g, .018, .018, .36, '#7a4a22', x, h + .62, z, 6); caixa(g, .28, .17, .02, bandeira, x + .14, h + .8, z); };
    [-1, 1].forEach(q => guarita(q * .34, .72, '#d8484e', '#ffd23f'));
    [1.45, -1.45, 2.55, -2.55].forEach(a => guarita(a, k >= 5 ? 1.25 : .92, k >= 5 ? '#d8a82e' : '#5a6fd0', '#ff6fa8'));
    { const [x, z] = em(0, R); caixa(g, .66, .14, .34, '#8d93ab', x, .66, z); caixa(g, .5, .5, .06, '#a8723f', x, 0, z - .06); [-.12, 0, .12].forEach(d => caixa(g, .02, .5, .02, '#5a3418', x + d, 0, z - .02).userData.noOutline = true); }
    // a torre do mago: base, anéis, sacada, janelas acesas, telhado e cristal
    { const z = -R * .14;
      cil(g, .86, .92, .2, '#8d93ab', 0, 0, z, 16); cil(g, .64, .76, 1.45, '#cfd3e6', 0, .2, z, 16); cil(g, .7, .72, .1, '#9aa0bc', 0, .82, z, 16);
      cil(g, .86, .68, .2, '#8d93ab', 0, 1.65, z, 16); for (let i = 0; i < 12; i++) { const [x, q] = em(i / 12 * Math.PI * 2, .8); caixa(g, .14, .17, .14, '#dde0ee', x, 1.85, z + q); }
      cil(g, .5, .54, .95, '#dde0ee', 0, 1.85, z, 16); cone(g, .84, .5, '#5c3aa8', 0, 2.76, z, 16); cone(g, .66, 1.05, '#8a5ae0', 0, 2.98, z, 16); bola(.1, '#ffd23f', 0, 4.05, z);
      peca(g, new THREE.OctahedronGeometry(.2), '#8ff2e4', 0, 4.4, z).scale.y = 1.4; [[-.4, 4.25], [.42, 4.5], [.3, 4.1]].forEach(([x, y]) => peca(g, new THREE.OctahedronGeometry(.07), '#fff1a8', x, y, z).userData.noOutline = true);
      caixa(g, .36, .46, .1, '#7a4a22', 0, .2, z + .72); cil(g, .18, .18, .1, '#7a4a22', 0, .48, z + .72, 12).rotation.x = Math.PI / 2;
      [[-.55, 1.15], [.55, 1.15], [0, 1.2]].forEach(([a, y]) => { const [x, q] = em(a, .69); const j = caixa(g, .15, .27, .08, '#ffd36a', x, y, z + q); j.rotation.y = a; });
      [-.6, .6, 0].forEach(a => { const [x, q] = em(a, .52); const j = caixa(g, .13, .24, .08, '#ffd36a', x, 2.2, z + q); j.rotation.y = a; }); }
    // casinhas dos familiares
    const casa = (x, z, telha, giro) => { const p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = giro; g.add(p); caixa(p, .5, .34, .42, '#f1e2bc', 0, 0, 0); cone(p, .46, .36, telha, 0, .34, 0, 4).rotation.y = Math.PI / 4; caixa(p, .13, .2, .04, '#7a4a22', -.08, 0, .21); caixa(p, .1, .1, .04, '#ffd36a', .13, .13, .21); caixa(p, .08, .2, .08, '#8d93ab', .16, .46, -.08); };
    casa(-R * .68, -R * .1, '#e0713c', .9); if (k === 1) { casa(R * .66, -R * .14, '#3fa8c8', -.9); casa(R * .4, R * .48, '#d8589a', -.5); }
    if (k >= 2) jardim(g, -R * .52, R * .36);
    if (k >= 3) { poco(g, R * .56, R * .26); casa(-R * .34, -R * .62, '#3fa8c8', .3); }
    if (k >= 4) lago(g, R * .5, -R * .42);
    // postes com cristal aceso ao longo do caminho
    [-1, 1].forEach(q => { cil(g, .03, .04, .46, '#4a3a60', q * .42, 0, R * .66, 6); peca(g, new THREE.OctahedronGeometry(.1), '#8ff2e4', q * .42, .56, R * .66); });
    // flores, arbustos, pedras e árvores em volta
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = R * (.66 + (i % 4) * .07), [x, z] = em(a, r); if (Math.abs(x) < .5 && z > 0) continue; bola(.05, ['#ff6fa8', '#ffd23f', '#ffffff', '#b896ff'][i % 4], x, .05, z).userData.noOutline = true; }
    [.62, -.62, 1.05, -1.9, 2.1].forEach((a, i) => { const [x, z] = em(a, R * .83); bola(.19, i % 2 ? '#3f9a3c' : '#54b044', x, .12, z, .8); bola(.12, '#54b044', x + .17, .08, z + .05, .8); });
    const pinheiro = (x, z, e) => { cil(g, .06, .08, .2 * e, '#7a4a22', x, 0, z, 6); [0, 1, 2].forEach(n => cone(g, (.34 - n * .07) * e, .4 * e, n % 2 ? '#3f9a50' : '#2f8448', x, (.16 + n * .22) * e, z, 9)); };
    const copa = (x, z, c) => { cil(g, .06, .09, .34, '#7a4a22', x, 0, z, 6); bola(.27, c, x, .55, z); bola(.18, c, x + .18, .44, z); bola(.17, c, x - .16, .45, z + .05); };
    [[.8, 1.1], [1.9, .9], [3.0, 1.15], [3.5, .95], [4.4, 1.1], [5.6, 1]].forEach(([a, e]) => { const [x, z] = em(a, R + .55); pinheiro(x, z, e); });
    [[2.4, '#7fd05a'], [4.9, '#ff9ac4'], [-.95, '#7fd05a']].forEach(([a, c]) => { const [x, z] = em(a, R + .55); copa(x, z, c); });
    // nuvens fofas
    [[-B - .5, 2.4, -1, 1], [B + .4, 3.3, -1.4, .8], [-B * .7, 4.2, -2, .6]].forEach(([x, y, z, e]) => { [[0, 0, .42], [.42, -.06, .3], [-.4, -.08, .28]].forEach(([a, b, r]) => bola(r * e, '#ffffff', x + a * e, y + b * e, z, .72)); });
    w = 720; h = 540; const d = (B + .2) * 4.05; cam.aspect = w / h; cam.position.set(0, d * .5, d * .84); cam.lookAt(0, .55, 0); lin.value = .0042;
  } else {
    if (String(k).startsWith('peixe:')) { g.add(buildFish(k.slice(6))); w = 240; h = 180; cam.aspect = w / h; const d = 0.66 / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))); cam.position.set(d * 0.96, d * 0.16, d * 0.26); cam.lookAt(0, 0.04, -0.14); }
    else if (k === 'torre') { torre(g, 0, 0); cam.position.set(0, 4, 8.6); cam.lookAt(0, 1.9, 0); }
    else if (k === 'patio') { cil(g, 1.2, 1.2, .2, '#cfc3a4', 0, 0, 0, 24); [-1, 0, 1].forEach(i => { caixa(g, .5, .5, .3, '#b9bfd2', i * .55, .2, -.55); caixa(g, .22, .18, .32, '#d3d7e6', i * .55, .7, -.55); }); cam.position.set(0, 3.4, 4.6); cam.lookAt(0, .25, 0); }
    else if (k === 'jardim') { jardim(g, 0, 0); cam.position.set(0, 2.2, 2.6); cam.lookAt(0, .2, 0); }
    else if (k === 'poco') { poco(g, 0, 0); cam.position.set(0, 2.2, 4); cam.lookAt(0, .7, 0); }
    else { lago(g, 0, 0); cam.position.set(0, 4.2, 4.6); cam.lookAt(0, .12, 0); }
    lin.value = String(k).startsWith('peixe:') ? .006 : .009;
  }
  if (!gj) outline(g); cena.add(g); cam.updateProjectionMatrix();
  try { thumbR.setSize(w, h); thumbR.render(cena, cam); url = thumbR.domElement.toDataURL('image/png'); } catch (e) {}
  lin.value = lin0; thumbR.setSize(96, 96); g.traverse(n => { if (n.isMesh) { n.geometry.dispose(); if (!n.userData.isHull) n.material.dispose(); } }); if (gj) gj.traverse(n => { if (n.isMesh) n.geometry.dispose(); }); thumbFree(); // o contorno também sai da memória; o que é da torre volta sozinho no próximo quadro
  if (url) CASTF[k] = url; return url;
}
