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
function arteLinha(src) {
  const N = 192, tela = () => { const e = document.createElement('canvas'); e.width = e.height = N; return e; };
  const a = tela(), c = a.getContext('2d', { willReadFrequently: true }); c.drawImage(src, 0, 0, N, N);
  const d = c.getImageData(0, 0, N, N), P = d.data;
  for (let i = 0; i < P.length; i += 4) { const cheio = P[i + 3] > 110; P[i] = 5; P[i + 1] = 6; P[i + 2] = 12; P[i + 3] = cheio ? 255 : 0; }
  const s = tela(); s.getContext('2d').putImageData(d, 0, 0);
  const o = tela(), oc = o.getContext('2d');
  for (let k = 0; k < 24; k++) oc.drawImage(s, Math.cos(k * Math.PI / 12) * 6, Math.sin(k * Math.PI / 12) * 6);
  oc.drawImage(a, 0, 0); return o.toDataURL();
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
  sun: ['#ffd23f', '#ff9326', '#fff3b8'], moon: ['#cbb8ff', '#9a84e0', '#ffe08a'], crown: [OURO[0], OURO[1], '#e8405a', '#4ad8ff'],
};
const ICO3D_IMG = {};
function icones3d() {
  const nomes = Object.keys(ICO3D), t = icones3d.toString() + arteLinha.toString() + JSON.stringify(ICO3D) + nomes.map(n => BLENDER['ic_' + n].join()).join();
  let h = 0; for (let i = 0; i < t.length; i++) h = h * 31 + t.charCodeAt(i) | 0;
  let c = null; try { c = JSON.parse(localStorage.getItem('torre-icones-3d')); } catch (e) {}
  const pronto = () => { Object.assign(ICO3D_IMG, c.f); document.querySelectorAll('.cfgsec[data-ic]').forEach(h => { const u = ICO3D_IMG[h.dataset.ic]; if (u && !h.querySelector('img')) h.insertAdjacentHTML('afterbegin', `<img alt="" src="${u}">`); }); document.querySelectorAll('.item[data-ic3]').forEach(b => ico3d(b, b.dataset.ic3)); hud3d(); FUSV.sig = ''; };
  if (c && c.h === h) return pronto();
  if (!thumbInit()) return; const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.01; thumbR.setSize(256, 256);
  const cam = new THREE.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, .1, 20); cam.position.set(0, 0, 6);
  const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 2.6, 3); cena.add(sol);
  const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), fotos = nomes.map(n => {
    const m = new THREE.Mesh(blenderGeo('ic_' + n, ICO3D[n]), mat), g = new THREE.Group(); g.add(m); g.rotation.set(0.22, -0.36, 0); outline(g); cena.add(g); thumbR.render(cena, cam);
    const u = arteLinha(thumbR.domElement); cena.remove(g); return [n, u];
  });
  lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); mat.dispose();
  c = { h, f: Object.fromEntries(fotos) }; try { localStorage.setItem('torre-icones-3d', JSON.stringify(c)); } catch (e) {} pronto();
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
function artesMelhorias() {
  if (!THREEOK) return;
  const nomes = Object.keys(ARTE_PAL);
  let h = 5381; const t = artesMelhorias.toString() + salaFoto.toString() + JSON.stringify([SALA_PAL, SALA_OBJ]) + Object.keys(SALA_PAL).map(n => BLENDER[n].join()).join() + nomes.map(n => BLENDER[n].join() + ARTE_PAL[n] + ARTE_VISTA[n] + ARTE_ZOOM[n]).join(); for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = {}; try { c = JSON.parse(localStorage.getItem(ARTE_KEY) || '{}') || {}; } catch (e) { c = {}; }
  if (c.h !== h) {
    if (!thumbInit()) return; thumbR.setSize(384, 384); const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.0065;
    const cam = new THREE.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, 0.1, 30); cam.position.set(0, 0, 8);
    c = { h };
    const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.55)); const sol = new THREE.DirectionalLight('#fff', 0.75); sol.position.set(-2, 3, 4); cena.add(sol); // luz própria, mais baixa: com a das fotos as cores claras estouravam
    for (const n of nomes) {
      const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), g = new THREE.Group(); g.add(new THREE.Mesh(blenderGeo(n, ARTE_PAL[n]), mat));
      const [ry, rx] = ARTE_VISTA[n] || [0, 0.12]; g.rotation.set(rx, ry, 0); g.scale.setScalar(ARTE_ZOOM[n] || 1); outline(g);
      cena.add(g); g.updateMatrixWorld(true); thumbR.render(cena, cam); c[n] = arteLinha(thumbR.domElement); cena.remove(g); mat.dispose();
    }
    lin.value = 0.0042; c.sala = salaFoto();
    lin.value = lin0; thumbR.setSize(96, 96); thumbFree();
    try { localStorage.setItem(ARTE_KEY, JSON.stringify(c)); } catch (e) {}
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
    bolha(1.12, .1, '#e8d39a', 0, .6); bolha(.92, .08, '#35a8e8', .07, .6); bolha(.55, .03, '#2376c8', .14, 2).userData.noOutline = true;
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
  {
    if (k === 'torre') { torre(g, 0, 0); cam.position.set(0, 4, 8.6); cam.lookAt(0, 1.9, 0); }
    else if (k === 'patio') { cil(g, 1.2, 1.2, .2, '#cfc3a4', 0, 0, 0, 24); [-1, 0, 1].forEach(i => { caixa(g, .5, .5, .3, '#b9bfd2', i * .55, .2, -.55); caixa(g, .22, .18, .32, '#d3d7e6', i * .55, .7, -.55); }); cam.position.set(0, 3.4, 4.6); cam.lookAt(0, .25, 0); }
    else if (k === 'jardim') { jardim(g, 0, 0); cam.position.set(0, 2.2, 2.6); cam.lookAt(0, .2, 0); }
    else if (k === 'poco') { poco(g, 0, 0); cam.position.set(0, 2.2, 4); cam.lookAt(0, .7, 0); }
    else { lago(g, 0, 0); cam.position.set(0, 4.2, 4.6); cam.lookAt(0, .12, 0); }
    lin.value = .009;
  }
  outline(g); cena.add(g); cam.updateProjectionMatrix();
  try { thumbR.setSize(w, h); thumbR.render(cena, cam); url = thumbR.domElement.toDataURL('image/png'); } catch (e) {}
  lin.value = lin0; thumbR.setSize(96, 96); g.traverse(n => { if (n.isMesh && !n.userData.isHull) { n.geometry.dispose(); n.material.dispose(); } }); thumbFree();
  if (url) CASTF[k] = url; return url;
}
/* o castelo como ele é no jogo (pedido do Vander): a própria cena 3D vista de cima, no nível de agora */
const CASTJ = {};
const castJogoPronto = l => THREEOK && !!CASTLE.g && CASTLE.to === CASTLE_LV[l].R && CASTLE.k >= 1;
function castJogo(l) { // a foto vale 15 s, para acompanhar o que muda no jogo (dia, noite, construções)
  if (CASTJ[l] && Date.now() - CASTJ[l].t < 15000) return CASTJ[l].url;
  if (!castJogoPronto(l)) return CASTJ[l] ? CASTJ[l].url : '';
  // desenha com a tela do jogo no tamanho que ela já tem (sem realocar) e recorta o meio
  const R = CASTLE_LV[l].R, cv = renderer.domElement, A = 720 / 440, a = cv.width / cv.height, fog = scene.fog;
  const cam = new THREE.PerspectiveCamera(a < A ? Math.atan(.305 * A / a) * 360 / Math.PI : 34, a, 1, 900);
  cam.position.set(0, R * 1.45, R * 2.25); cam.lookAt(0, R * .08, 0);
  const tela = document.createElement('canvas'); tela.width = 720; tela.height = 440; let url = '';
  const w = Math.min(cv.width, cv.height * A), h = w / A;
  try { scene.fog = null; renderer.render(scene, cam); tela.getContext('2d').drawImage(cv, (cv.width - w) / 2, (cv.height - h) / 2, w, h, 0, 0, 720, 440); url = tela.toDataURL('image/jpeg', .9); } catch (e) {}
  scene.fog = fog; try { renderer.render(scene, camera); } catch (e) {}
  if (url) CASTJ[l] = { url, t: Date.now() }; return url;
}

/* v295 (pedido do Vander): ao expandir, a tela trava por uns instantes e só mostra, de cima, o castelo crescendo */
const CINE = { on: false, t: 0, dur: 4.6, cam: null, end: 0 };
const cineTecla = e => { e.preventDefault(); e.stopImmediatePropagation(); };
function cineCastelo() {
  if (!THREEOK || !CASTLE.g || CINE.on) return;
  CINE.on = true; CINE.t = 0; if (!CINE.cam) CINE.cam = new THREE.PerspectiveCamera(34, 1, 1, 900);
  let v = $('castView'); if (!v) { v = document.createElement('div'); v.id = 'castView'; v.setAttribute('role', 'status'); document.body.appendChild(v); }
  v.innerHTML = `<b>${CASTLE_LV[castleLv()].n}</b>`; v.hidden = false; document.documentElement.classList.add('cine');
  if (document.activeElement) document.activeElement.blur(); addEventListener('keydown', cineTecla, true);
  CINE.end = setTimeout(cineFim, (CINE.dur + 2) * 1000); // garantia: nunca fica preso
}
function cineFim() {
  if (!CINE.on) return; CINE.on = false; clearTimeout(CINE.end); removeEventListener('keydown', cineTecla, true);
  $('castView').hidden = true; document.documentElement.classList.remove('cine'); CASTJ[castleLv()] = null; CASTLEV.sig = '';
}
function cineDesenha(dt) {
  CINE.t += dt; if (CINE.t >= CINE.dur) return cineFim();
  const R = CASTLE_LV[castleLv()].R, cam = CINE.cam, cv = renderer.domElement, a = cv.width / cv.height, gira = -.3 + .5 * CINE.t / CINE.dur, D = R * 2.05, fog = scene.fog;
  cam.aspect = a; cam.fov = a < 1.64 ? Math.atan(.385 / a) * 360 / Math.PI : 34; cam.updateProjectionMatrix();
  cam.position.set(Math.sin(gira) * D, R * 2.15, Math.cos(gira) * D); cam.lookAt(0, R * .12, 0);
  scene.fog = null; foeDraw(); renderer.render(scene, cam); scene.fog = fog;
}
