/* ================= FAMILIARES (pedido do Vander): galeria de invocação em 3D no alto da aba, com os familiares que o jogador já tem ================= */
const GALERIA_KEY = 'torre-galeria';
const GALERIA_PAL = {
  sala_fa_ceu: ['#ffb884', '#fff3c4', '#ffe6d2', '#b06a9a', '#7a4a86'], sala_fa_arcos: ['#2b6f9e', '#8fc4e4', '#5a9cc8', '#e8b84a'], sala_fa_chao: ['#3a6f98', '#4c86b0'],
  sala_fa_circulo: ['#5b7fae', '#a4c4e6', '#e8b84a', '#8ffff0', '#2fa8b4'], sala_fa_pedestal: ['#7d8fb4', '#b4c4e0', '#e8b84a'], sala_fa_poleiro: ['#6b3f1c', '#a8703a', '#e8b84a'], sala_fa_canteiro: ['#7d8fb4', '#b4c4e0', '#4a9a4a', '#7fd06a', '#ff7a9c', '#ffe08a', '#ffffff'],
  sala_fa_flamula: ['#a8323f', '#d8505a', '#e8b84a', '#ffe9c0'], sala_fa_cristais: ['#4a5f8a', '#eafffb', '#3fd0b8', '#7fe3d4'],
};
// os lugares, de trás para a frente. Em cada um aparece o familiar mais novo que o jogador tem.
// familiar: [x, chão, z, altura, giro]
const GALERIA_LUGAR = [
  { faisca: [-0.8, 0.45, -0.3, 0.86, 0.2], wyrm: [-0.85, 0.6, -0.3, 0.78, 0.75], estrela: [-0.85, 0.4, -0.3, 1.12, -0.3] },
  { vela: [0.02, 0.51, -0.4, 0.78, 0.3], fantasma: [0.02, 0.55, -0.4, 0.74, 0.3] },
  { coruja: [2.72, 0.54, -0.35, 0.66, -0.25], fenix: [2.72, 0.54, -0.35, 0.8, -0.4], grifo: [2.72, 0.53, -0.35, 0.86, -0.75] },
  { golem: [1.25, 0.2, 0, 1.15, 0.15], tita: [1.25, 0.2, 0, 1.3, 0.15], kraken: [1.25, 0.24, 0, 1.2, 0.1], dragao: [1.25, 0.2, 0, 1.15, 0.7] },
  { sala: [3.5, 0.2, 0.05, 0.8, -0.7], ent: [3.52, 0.17, 0, 1.1, -0.2] },
];
let ARTE_GALERIA = ''; const GALF = new Map(); // familiar|visual -> [foto, x, y, largura, altura] na cena de 414×130
async function artesFamiliares() {
  if (!THREEOK) return; const t = artesFamiliares.toString() + pintaSala3d.toString() + JSON.stringify(GALERIA_PAL) + Object.keys(GALERIA_PAL).map(n => BLENDER[n].join()).join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = await jogoBanco(null, GALERIA_KEY) || {};
  if (c.h !== h) { if (!thumbInit()) return; const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.0042; c = { h, sala: pintaSala3d(GALERIA_PAL) }; lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); jogoBanco(c, GALERIA_KEY); }
  ARTE_GALERIA = c.sala;
}
const galeriaQuem = () => GALERIA_LUGAR.map(L => Object.keys(L).filter(id => S.gens[id] > 0).pop()).filter(Boolean);
// o familiar no lugar dele, com a mesma câmera da sala; a foto guarda só o pedaço onde ele aparece
function galeriaFoto(id) {
  const look = has('look_' + id), k = id + '|' + (look ? 1 : 0); if (GALF.has(k)) return GALF.get(k); if (!thumbInit()) return null;
  const [x, y, z, alto, giro] = GALERIA_LUGAR.find(L => L[id])[id], m = outline(MODELS[id](look)), g = new THREE.Group(); if (m.userData.anim) m.userData.anim(THUMB_T[id] || 1.3, 0);
  if (id === 'faisca' || id === 'estrela') m.traverse(o => { const q = o.material; if (q && q.emissiveIntensity) { o.material = q.clone(); o.material.emissiveIntensity *= 0.6; } }); // como no retrato: sem isto fica tudo branco
  m.rotation.y = giro; g.add(m); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m), e = alto / (b.max.y - b.min.y), c = b.getCenter(new THREE.Vector3());
  g.scale.setScalar(e); g.position.set(x - c.x * e, y - b.min.y * e, z - c.z * e); g.updateMatrixWorld(true);
  // onde ele cai na cena, com uma folga para a linha preta
  const cam = salaCam(); cam.updateMatrixWorld(); b.setFromObject(g); let x0 = 414, y0 = 130, x1 = 0, y1 = 0; const v = new THREE.Vector3();
  for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(cam); const px = (v.x + 1) * 207, py = (1 - v.y) * 65; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
  x0 = Math.floor(x0) - 3; y0 = Math.floor(y0) - 3; const w = Math.ceil(x1) + 3 - x0, h = Math.ceil(y1) + 3 - y0;
  const cena = salaCena(), luz = new THREE.DirectionalLight('#fff', 0.45); luz.position.set(2, 3, 5); cena.add(luz); // um pouco mais de luz que a sala, para os familiares escuros não sumirem
  const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = id === 'estrela' || id === 'faisca' ? 0.002 : 0.0055; // nos dois pequenos a linha grossa tapava o rosto
  cena.add(g); cam.setViewOffset(1242, 390, x0 * 3, y0 * 3, w * 3, h * 3);
  thumbR.setSize(w * 3, h * 3); thumbR.render(cena, cam); const r = [arteLinha(thumbR.domElement, w * 3, 3, h * 3), x0, y0, w, h];
  lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); cena.remove(g); disposeTree(g); GALF.set(k, r); return r;
}
const galeriaCena = () => `<image href="${ARTE_GALERIA}" width="414" height="130"/>` + galeriaQuem().map(id => { const f = galeriaFoto(id); return f ? `<image href="${f[0]}" x="${f[1]}" y="${f[2]}" width="${f[3]}" height="${f[4]}"/>` : ''; }).join('');
