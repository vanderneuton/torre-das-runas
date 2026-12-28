/* ================= ARTES DA BATALHA (pedido do Vander): sala de guerra em 3D no alto, três cartões com artes do Blender e ícones animados ================= */
const GUERRA_KEY = 'torre-guerra';
const GUERRA_PAL = {
  sala_gu_parede: ['#5e2436', '#7e3448', '#3c1624'], sala_gu_chao: ['#4a4558', '#5c566c', '#8f2a36', '#e0a93c'], sala_gu_janela: ['#8a8298', '#241a52', '#ff7a5c', '#0e0a24'],
  sala_gu_estandarte: ['#b8323f', '#e8b84a', '#f4eeda', '#1a0c14', '#6b3f1c'], sala_gu_mesa: ['#6b3f1c', '#9a6432', '#efdcae', '#6fb050', '#3a86d8', '#d8404e', '#f2b838', '#a9b1c8'],
  sala_gu_armas: ['#9aa3c0', '#dde4f4', '#7a4a22', '#f2b838', '#b8323f'], sala_gu_braseiro: ['#4a4658', '#ff5a2a', '#ff9b2d', '#ffe27a'],
};
const CARTA_PAL = {
  gu_grimorio: ['#5a3ab0', '#f2b838', '#fbf0d0', '#d9bd86', '#8a62e0', '#5fe0ff'], gu_chama: ['#ff6a1e', '#ffb42e', '#fff2a8'],
  gu_torre: ['#aab2d0', '#dfe4f6', '#6a7298', '#6b3f1c', '#ffd36a', '#e8404e', '#f2b838'], gu_cristal: ['#8ff6e4', '#35c8c0', '#d8fff8'],
  gu_caveira: ['#f4eeda', '#cfc4a4', '#1a0c1c', '#7a3a8a', '#f2b838', '#ff4f6d'],
};
let ARTE_GUERRA = '';
// foto da sala do alto: a primeira cor da paleta é a da parede
function salaCena() { const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#ffe4d8', '#2a1830', 0.62)); const sol = new THREE.DirectionalLight('#fff', 0.68); sol.position.set(-3, 4, 4); cena.add(sol); return cena; }
function salaCam() { const cam = new THREE.PerspectiveCamera(22, 414 / 130, 0.1, 60); cam.position.set(0, 2.55, 6.6); cam.lookAt(0, 1.08, 0); return cam; }
function pintaSala3d(pal) {
  const cena = salaCena(); cena.background = new THREE.Color(Object.values(pal)[0][0]);
  const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), g = new THREE.Group();
  for (const n in pal) g.add(new THREE.Mesh(blenderGeo(n, pal[n]), mat));
  outline(g); cena.add(g); g.updateMatrixWorld(true);
  thumbR.setSize(828, 260); thumbR.render(cena, salaCam()); const url = thumbR.domElement.toDataURL('image/jpeg', 0.9); mat.dispose(); return url;
}
async function artesGuerra() {
  if (!THREEOK) return;
  const nomes = Object.keys(CARTA_PAL), t = artesGuerra.toString() + pintaSala3d.toString() + arteLinha.toString() + JSON.stringify([GUERRA_PAL, CARTA_PAL]) + Object.keys(GUERRA_PAL).concat(nomes).map(n => BLENDER[n].join()).join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = await jogoBanco(null, GUERRA_KEY) || {};
  if (c.h !== h) {
    if (!thumbInit()) return; thumbR.setSize(384, 384); const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.0065;
    const cam = new THREE.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, 0.1, 30); cam.position.set(0, 0, 8); c = { h };
    const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.55)); const sol = new THREE.DirectionalLight('#fff', 0.75); sol.position.set(-2, 3, 4); cena.add(sol);
    let n0 = 0;
    for (const n of nomes) {
      await fotoRespira(n0++, 384, 0.0065, lin0);
      const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), g = new THREE.Group(); g.add(new THREE.Mesh(blenderGeo(n, CARTA_PAL[n]), mat));
      g.rotation.set(0.1, n === 'gu_torre' ? 0.3 : 0, 0); outline(g); cena.add(g); g.updateMatrixWorld(true); thumbR.render(cena, cam); c[n] = arteLinha(thumbR.domElement); cena.remove(g); mat.dispose();
    }
    await fotoRespira(0, 384, 0.0042, lin0); c.sala = pintaSala3d(GUERRA_PAL);
    lin.value = lin0; thumbR.setSize(96, 96); thumbFree();
    jogoBanco(c, GUERRA_KEY);
  }
  ARTE_GUERRA = c.sala || '';
  const img = n => `<image href="${c[n]}" width="64" height="64"/>`, poe = (q, html) => { const s = document.querySelector(q); if (s) s.innerHTML = html; };
  const halo = (id, cor, x, y, r) => `<defs><radialGradient id="${id}"><stop offset=".2" stop-color="${cor}" stop-opacity=".95"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient></defs><circle class="gu-halo" style="transform-origin:${x}px ${y}px" cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
  // Feitiços (como o Vander pediu): o livro fica parado e, no meio dele, o fogo cresce, solta foguinhos para fora e encolhe
  const brasa = (x, y, k) => `<g class="gu-brasa" style="--x:${x}px;--y:${y}px;transform-origin:32px 28px"><g transform="translate(32 28) scale(${k}) translate(-32 -22)">${img('gu_chama')}</g></g>`;
  poe('[data-wv="spells"] svg', `${halo('guA', '#ffb347', 32, 30, 28)}<g transform="translate(0 7)">${img('gu_grimorio')}</g>${brasa(-21, -8, .42)}${brasa(21, -9, .44)}${brasa(-13, -20, .36)}${brasa(14, -19, .34)}<g transform="translate(0 9)"><g class="gu-fogo" style="transform-origin:32px 33px">${img('gu_chama')}</g></g>`);
  // Torre (como o Vander pediu): o cristal fica parado em cima, só brilhando
  const estrela = (x, y, r, d) => `<path class="gu-estrela" style="transform-origin:${x}px ${y}px;animation-delay:${d}s" d="M${x} ${y - r}l${r * .26} ${r * .74} ${r * .74} ${r * .26}-${r * .74} ${r * .26}-${r * .26} ${r * .74}-${r * .26}-${r * .74}-${r * .74}-${r * .26} ${r * .74}-${r * .26}Z" fill="#fff"/>`;
  poe('[data-wv="arm"] svg', `${halo('guB', '#7fffe9', 32, 14, 24)}${img('gu_torre')}<g transform="translate(0 -1)">${img('gu_cristal')}<g class="gu-acende"><g style="filter:brightness(1.7)">${img('gu_cristal')}</g></g></g>${estrela(36, 10, 9, 0)}${estrela(28, 20, 5, .5)}`);
  // Dificuldade: a caveira chega para frente e os olhos acendem
  poe('[data-wv="pact"] svg', `${halo('guC', '#ff4f6d', 32, 32, 31)}<g class="gu-bote" style="transform-origin:32px 40px">${img('gu_caveira')}<g class="gu-olhos"><circle cx="26.2" cy="32.6" r="2.5" fill="#ff4f6d"/><circle cx="37.8" cy="32.6" r="2.5" fill="#ff4f6d"/></g></g>`);
}
// ícones 3D (os mesmos de Poderes Arcanos) nos feitiços, nas melhorias da torre, nos pactos e nos botões de feitiço da horda
const GUERRA_ICO = {
  spell: { fogo: 'flame', raio: 'bolt', gelo: 'floco', cura: 'heart', cadeia: 'chain', vento: 'swirl' },
  arm: { dano: 'arrow', cad: 'veloz', toque: 'punho', gelo: 'fosso', saque: 'bag', muralha: 'shield', altar: 'cup' },
  pact: { carne: 'meat', furia: 'furia', multidao: 'multidao', coroa: 'crown' },
};
function icosGuerra() {
  const poe = (el, forma) => { if (!el || !ICO3D_IMG[forma]) return; const cv = el.querySelector('canvas'); let im = el.querySelector('img.i3');
    if (!im) { if (!cv) return; im = document.createElement('img'); im.className = 'i3 an-' + forma; im.alt = ''; cv.after(im); cv.remove(); } im.src = ICO3D_IMG[forma]; };
  for (const id in GUERRA_ICO.spell) { poe(spellEls[id] && spellEls[id].querySelector('.ico'), GUERRA_ICO.spell[id]); poe(spellBtns[id], GUERRA_ICO.spell[id]); }
  for (const id in GUERRA_ICO.arm) poe(armEls[id] && armEls[id].querySelector('.ico'), GUERRA_ICO.arm[id]);
  for (const id in GUERRA_ICO.pact) poe(pactEls[id] && pactEls[id].querySelector('.ico'), GUERRA_ICO.pact[id]);
}
