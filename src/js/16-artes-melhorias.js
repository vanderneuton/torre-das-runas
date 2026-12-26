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
