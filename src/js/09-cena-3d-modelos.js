/* ---------- Modelos dos familiares (fancy = melhoria especial de visual) ----------
   v295: todos modelados no Blender (modelos/familiares.py). Aqui ficam só as cores, a montagem e o movimento.
   A cor de cada peça é um número (ordem escrita no topo de cada familiar no arquivo do Blender). */
const MODELS = {
  faisca(fancy) {
    const g = new THREE.Group(), cor = fancy ? ['#d8800c', '#f0c860', '#2a1608', '#ffffff', '#ff7a4a', '#ffc21e', '#e23c3c'] : ['#159080', '#8fdcc8', '#0d2a30', '#ffffff', '#ff8f9c', '#ffc21e', '#c98a1e'];
    const pele = std('#ffffff', { vertexColors: true, emissive: cor[0], emissiveIntensity: 0.25 }), peca = nome => mesh(blenderGeo(nome, cor), pele), corpo = new THREE.Group(); g.add(corpo); corpo.add(peca('faisca_corpo'));
    g.add(glowSprite(fancy ? 'rgba(255,240,190,1)' : 'rgba(180,255,245,1)', fancy ? 'rgba(255,200,90,.45)' : 'rgba(127,227,212,.4)', fancy ? 1.9 : 1.4));
    const sat = []; for (let i = 0; i < (fancy ? 5 : 3); i++) { const s = peca('faisca_lasca'); g.add(s); sat.push(s); }
    if (fancy) corpo.add(peca('faisca_coroa'));
    g.userData.anim = (t, k = 0) => { corpo.rotation.set(Math.sin(t * 2.1 + k) * 0.12, 0, Math.sin(t * 3.2 + k) * 0.16); corpo.scale.y = 1 + Math.sin(t * 7 + k) * 0.05; sat.forEach((s, i) => { const a = t * 2.6 + i * 6.28 / sat.length; s.position.set(Math.cos(a) * 0.46, Math.sin(a * 1.3) * 0.15, Math.sin(a) * 0.46); }); };
    return g;
  },
  vela(fancy) {
    const g = new THREE.Group(), pele = std('#ffffff', { vertexColors: true });
    const cor = fancy ? ['#6a35b0', '#472080', '#f0b429', '#4f2394', '#e2a071', '#e0685a', '#e8e2f4', '#21140f', '#ffffff', '#5a3520', '#fbf0d2', '#b0243f', '#c79bff', '#fff3d6', '#8a35d8'] : ['#3a55b8', '#263a88', '#dfb35e', '#2c4298', '#e2a071', '#e0685a', '#a4552a', '#21140f', '#ffffff', '#6b3f24', '#fbf0d2', '#b0243f', '#c79bff', '#fff3d6', '#2468b8'];
    const peca = (nome, espelho) => mesh(blenderGeo(nome, cor, espelho), pele), body = new THREE.Group(); g.add(body); body.add(peca('vela_corpo')); if (fancy) body.add(peca('vela_manto'));
    const head = peca('vela_cabeca'); head.position.y = 1; body.add(head); const rosto = peca('vela_rosto'); rosto.userData.noOutline = true; head.add(rosto);
    const armR = peca('vela_braco_vela'), armL = peca(fancy ? 'vela_braco_cajado' : 'vela_braco_livro', true); armR.position.set(0.22, 0.86, 0.02); armL.position.set(-0.22, 0.86, 0.02); body.add(armR, armL);
    const flame = mesh(blenderGeo('sala_fogo', ['#ff9d1e', '#fff0a0']), std('#ffffff', { vertexColors: true, emissive: '#ff9a20', emissiveIntensity: 0.4 }), 0.065, 0.08, 0.33); armR.add(flame);
    const fglow = glowSprite('rgba(255,220,140,.8)', 'rgba(255,170,70,.25)', 0.7); fglow.position.set(0.065, 0.17, 0.33); armR.add(fglow);
    g.userData.anim = (t, k) => {
      flame.scale.set(0.36 + Math.sin(t * 23 + k) * 0.04, 0.4 + Math.sin(t * 17 + k) * 0.08, 0.36); fglow.material.opacity = 0.65 + Math.sin(t * 13 + k) * 0.2;
      head.rotation.y = Math.sin(t * 0.7 + k) * 0.4; head.rotation.x = fancy ? 0 : 0.06 + Math.sin(t * 0.5 + k) * 0.06; head.rotation.z = Math.sin(t * 1.1 + k) * 0.04;
      body.position.y = Math.abs(Math.sin(t * 2 + k)) * 0.02; body.scale.y = 1 + Math.sin(t * 2.2 + k) * 0.012; armR.rotation.x = Math.sin(t * 1.3 + k) * 0.08; armL.rotation.x = Math.sin(t * 0.9 + k) * 0.06;
    };
    return g;
  },
  coruja(fancy) { // v295: modelada no Blender (modelos/familiares.py)
    const g = new THREE.Group(), pele = std('#ffffff', { vertexColors: true }), luz = glow(fancy ? '#22c4e8' : '#ff9d12', 0.4);
    //           corpo      claro      pena       bico       preto      branco     marca      ouro       ouro 2     pluma      runa
    const cor = fancy ? ['#6a4cae', '#dccff5', '#432d78', '#e8901c', '#17131f', '#ffffff', '#9d84d6', '#f0b020', '#a8690f', '#e2384f', '#7ff0ff']
      : ['#8f5a2e', '#e8cfa0', '#5a341b', '#e8901c', '#17131f', '#ffffff', '#b98650', '#ffc93c', '#c98a1e', '#e2384f', '#7fe3d4'];
    const peca = (nome, espelho) => mesh(blenderGeo(nome, cor, espelho), pele);
    g.add(peca('coruja_corpo'));
    const head = new THREE.Group(); head.position.y = 0.3; g.add(head);
    head.add(peca('coruja_cabeca'), peca(fancy ? 'coruja_elmo' : 'coruja_orelhas'), mesh(blenderGeo('coruja_brilho', ['#ffffff']), luz));
    const wings = [-1, 1].map(s => { const w = peca('coruja_asa', s < 0); w.position.set(s * 0.31, 0.13, 0.02); g.add(w); return w; });
    g.userData.anim = (t, k) => { const f = 0.42 + Math.sin(t * 12 + k) * 0.42; wings[0].rotation.z = -0.12 - f; wings[1].rotation.z = 0.12 + f; head.rotation.y = Math.sin(t * 0.9 + k) * 0.5; };
    return g;
  },
  golem(fancy) { // v295: modelado no Blender (modelos/familiares.py)
    const g = new THREE.Group(), pele = std('#ffffff', { vertexColors: true }), luz = glow(fancy ? '#8f2dff' : '#19d3c0', 0.6);
    //           pedra      borda      escura     borda 2    placa      borda 3    musgo      musgo 2    preto      runa       cristais
    const cor = fancy ? ['#4d5478', '#7f89b4', '#2f3350', '#4d5478', '#626b98', '#98a3d2', '#4f9a34', '#74bd45', '#14121f', '#a94dff', '#8a3ff0', '#c08aff', '#5f22c4']
      : ['#566076', '#8893ab', '#363e52', '#59647c', '#6d7990', '#a5b1c6', '#4f9a34', '#74bd45', '#14161f', '#4ff0de', '#8a3ff0', '#c08aff', '#5f22c4'];
    const peca = (nome, espelho) => mesh(blenderGeo(nome, cor, espelho), pele);
    g.add(peca('golem_corpo'), peca(fancy ? 'golem_geodo' : 'golem_peito'), mesh(blenderGeo('golem_olhos', ['#ffffff']), luz));
    if (!fancy) g.add(mesh(blenderGeo('golem_nucleo', ['#ffffff']), luz));
    const arms = [-1, 1].map(s => { const a = peca('golem_braco', s < 0); a.position.set(s * 0.72, 1.34, 0); g.add(a); return a; });
    const legs = [-1, 1].map(s => { const l = peca('golem_perna', s < 0); l.position.set(s * 0.25, 0.62, 0); g.add(l); return l; });
    g.userData.anim = (t, k) => { const w = Math.sin(t * 3 + k) * 0.45; legs[0].rotation.x = w; legs[1].rotation.x = -w; arms[0].rotation.x = -w * 0.7; arms[1].rotation.x = w * 0.7; luz.emissiveIntensity = 0.6 + Math.sin(t * 2.4 + k) * 0.25; };
    return g;
  },
  sala(fancy) {
    const g = new THREE.Group(), pele = std('#ffffff', { vertexColors: true });
    const cor = fancy ? ['#2f52c8', '#1c2f86', '#a5dcff', '#10142a', '#ffffff', '#5fd0ff', '#ffc93c'] : ['#df4f26', '#8f2516', '#ffc566', '#2a100c', '#ffffff', '#ff9a2e', '#ffd23c'], peca = nome => mesh(blenderGeo(nome, cor), pele);
    g.add(peca('sala_corpo')); const head = peca('sala_cabeca'), tail = peca('sala_cauda'); head.position.set(0, 0.3, 0.42); tail.position.set(0, 0.24, -0.4); g.add(head, tail);
    const fl = mesh(blenderGeo('sala_fogo', fancy ? ['#2f9dff', '#c8f2ff'] : ['#ff7a14', '#ffe45e']), std('#ffffff', { vertexColors: true, emissive: fancy ? '#1e70ff' : '#ff6a10', emissiveIntensity: 0.4 }), 0, 0.33, -0.58); tail.add(fl);
    const fs = glowSprite(fancy ? 'rgba(170,220,255,.8)' : 'rgba(255,170,90,.75)', fancy ? 'rgba(80,160,255,.25)' : 'rgba(255,120,60,.25)', 1.2); fs.position.set(0, 0.5, -0.58); tail.add(fs);
    g.userData.anim = (t, k) => { head.rotation.y = Math.sin(t * 2.4 + k) * 0.22; head.rotation.x = Math.sin(t * 1.7 + k) * 0.06; tail.rotation.y = Math.sin(t * 3 + k) * 0.4; fl.scale.set(1, 0.95 + Math.sin(t * 16 + k) * 0.16, 1); };
    return g;
  },
  fantasma(fancy) {
    const g = new THREE.Group(), cor = fancy ? ['#6fd6a0', '#3f9f72', '#16302a', '#ffffff', '#ff9fb8', '#e8ab22', '#7a3fb0', '#fbf0d2', '#4a4560', '#b8ffe0', '#234a40'] : ['#a391e6', '#6f59c4', '#1f1838', '#ffffff', '#ff9fc4', '#e8ab22', '#a83246', '#fbf0d2', '#4a4560', '#b8ffe0', '#3a2c78'];
    const pele = std('#ffffff', { vertexColors: true, emissive: fancy ? '#1f8a58' : '#4a34a8', emissiveIntensity: 0.05 }), body = mesh(blenderGeo('fantasma_corpo', cor), pele), held = mesh(blenderGeo(fancy ? 'fantasma_lanterna' : 'fantasma_livro', cor), std('#ffffff', { vertexColors: true })); g.add(body, held);
    if (fancy) held.add(glowSprite('rgba(170,255,210,.8)', 'rgba(80,230,150,.3)', 1.1));
    g.userData.anim = (t, k) => { body.scale.set(1 + Math.sin(t * 3 + k) * 0.03, 1 + Math.sin(t * 3 + k + 1.5) * 0.02, 1); held.position.set(0, 0.6 + Math.sin(t * 2 + k) * 0.04, 0.6); held.rotation.y = Math.sin(t + k) * 0.25; };
    return g;
  },
  wyrm(fancy) {
    const g = new THREE.Group(), pele = std('#ffffff', { vertexColors: true });
    const cor = fancy ? ['#2c62c8', '#a8d4f4', '#b040e0', '#f090ea', '#7a2fc0', '#14183a', '#ffffff', '#ff7ae0', '#f0b429'] : ['#1d84c0', '#a8dcee', '#3fb4e0', '#b8ecfa', '#2382b8', '#10203a', '#ffffff', '#ffd23c', '#a8e6fa'], peca = (nome, e) => mesh(blenderGeo(nome, cor, e), pele);
    g.add(peca('wyrm_corpo')); const tail = peca('wyrm_cauda'); tail.position.set(0, 0, -0.7); g.add(tail);
    const asa = std('#ffffff', { vertexColors: true, emissive: fancy ? '#8a2fc0' : '#1d7cb0', emissiveIntensity: 0.3 }), wings = [-1, 1].map(s => { const w = mesh(blenderGeo('wyrm_asa', cor, s < 0), asa, s * 0.24, 0.22, 0.2); g.add(w); return w; });
    g.userData.anim = (t, k) => { const f = 0.12 + Math.sin(t * 4 + k) * 0.6; wings[0].rotation.z = -f; wings[1].rotation.z = f; tail.rotation.y = Math.sin(t * 2.4 + k) * 0.35; tail.rotation.x = Math.sin(t * 1.9 + k) * 0.12; };
    return g;
  },
  estrela(fancy) {
    const g = new THREE.Group(), cor = fancy ? ['#dc7a08', '#f0b830', '#3a1c08', '#ffffff', '#ff6a3c', '#ffc21e', '#e2571c'] : ['#d89a10', '#f0cc58', '#3a2408', '#ffffff', '#ff9a6a', '#8f86c8', '#5a4fa0'];
    const star = mesh(blenderGeo('estrela_corpo', cor), std('#ffffff', { vertexColors: true, emissive: cor[0], emissiveIntensity: 0.25 })); g.add(star);
    g.add(glowSprite('rgba(255,250,210,.8)', 'rgba(255,241,168,.3)', fancy ? 4 : 3));
    const rays = mesh(blenderGeo(fancy ? 'estrela_coroa' : 'estrela_anel', cor), std('#ffffff', { vertexColors: true })); g.add(rays);
    g.userData.anim = (t, k) => { star.rotation.y = Math.sin(t * 1.5 + k) * 0.5; star.rotation.z = Math.sin(t + k) * 0.15; rays.rotation.z = t * 0.6; if (!fancy) rays.rotation.x = Math.sin(t * 0.8 + k) * 0.5; };
    return g;
  },
};

MODELS.fenix = function (fancy) {
  const g = new THREE.Group(), cor = fancy ? ['#2a6fe0', '#a8e6ff', '#4fc0ff', '#f0fcff', '#f0a820', '#10142e', '#ffffff', '#ffe04a'] : ['#e03a1e', '#ffc04a', '#ff8a1a', '#ffe25a', '#f0a820', '#2a0e0c', '#ffffff', '#5fe0f0'];
  const pele = std('#ffffff', { vertexColors: true, emissive: fancy ? '#1a50c0' : '#c02a08', emissiveIntensity: 0.22 }), peca = (nome, e) => mesh(blenderGeo(nome, cor, e), pele); g.add(peca('fenix_corpo'));
  const wings = [-1, 1].map(s => { const w = peca('fenix_asa', s < 0); w.position.set(s * 0.2, 0.12, 0.05); g.add(w); return w; });
  const fs = glowSprite(fancy ? 'rgba(200,240,255,.5)' : 'rgba(255,190,110,.5)', fancy ? 'rgba(80,170,255,.18)' : 'rgba(255,110,50,.18)', fancy ? 2.4 : 1.8); g.add(fs);
  g.userData.anim = (t, k) => { const f = 0.15 + Math.sin(t * 6 + k) * 0.7; wings[0].rotation.z = -f; wings[1].rotation.z = f; fs.scale.setScalar((fancy ? 2.4 : 1.8) * (1 + Math.sin(t * 8 + k) * 0.08)); };
  g.scale.setScalar(1.3);
  return g;
};
MODELS.grifo = function (fancy) {
  const g = new THREE.Group(), pele = std('#ffffff', { vertexColors: true });
  const cor = fancy ? ['#8f9fd0', '#5f70b0', '#d8d8ea', '#a4acd0', '#f0a820', '#1a1630', '#ffffff', '#38c8f0', '#4f86e0', '#a8d0ff', '#ffc62e', '#c08212'] : ['#cf8f3e', '#7a4524', '#f4eadb', '#d2bfa6', '#f0a820', '#2a1810', '#ffffff', '#ffd23c', '#7a4524', '#b5713a', '#ffc62e', '#c08212'];
  const peca = (nome, e) => mesh(blenderGeo(nome, cor, e), pele); g.add(peca('grifo_corpo')); if (fancy) g.add(peca('grifo_ouro'));
  const wings = [-1, 1].map(s => { const w = peca('grifo_asa', s < 0); w.position.set(s * 0.22, 0.2, 0.0); g.add(w); return w; });
  g.userData.anim = (t, k) => { const f = 0.2 + Math.sin(t * 3.2 + k) * 0.55; wings[0].rotation.z = -f; wings[1].rotation.z = f; };
  g.scale.setScalar(1.25);
  return g;
};
MODELS.ent = function (fancy) {
  const g = new THREE.Group(), pele = std('#ffffff', { vertexColors: true });
  const cor = fancy ? ['#7f5236', '#a87248', '#553020', '#dc6496', '#ee90b6', '#b84478', '#1f120c', '#ffd84a', '#c84a5a', '#fff6fa', '#e070a0'] : ['#7f5532', '#a87a48', '#55351e', '#3f9a3a', '#78c848', '#28702e', '#1f140a', '#ffd84a', '#d8402e', '#fbf0dc', '#5aa83a'];
  const peca = (nome, e) => mesh(blenderGeo(nome, cor, e), pele); g.add(peca('ent_corpo')); if (fancy) g.add(peca('ent_flores'));
  const arms = [-1, 1].map(s => { const a = peca('ent_braco', s < 0); a.position.set(s * 0.42, 1.32, 0); g.add(a); return a; });
  g.userData.anim = (t, k) => { const w = Math.sin(t * 1.6 + k); arms[0].rotation.x = w * 0.5; arms[1].rotation.x = -w * 0.5; g.rotation.z = w * 0.04; };
  g.scale.setScalar(1.15);
  return g;
};
MODELS.tita = function (fancy) {
  const g = new THREE.Group(), pele = std('#ffffff', { vertexColors: true });
  const cor = fancy ? ['#4c4a68', '#8583a8', '#312f48', '#5b5878', '#63608a', '#a09dc8', '#12101e', '#ffcf2e', '#ffc21e', '#b87a10'] : ['#5a5470', '#938ca8', '#3a3550', '#645d7c', '#766e90', '#b2aac8', '#14111e', '#35d0ff', '#ffc21e', '#b87a10'];
  const peca = (nome, e) => mesh(blenderGeo(nome, cor, e), pele); g.add(peca('tita_corpo')); if (fancy) g.add(peca('tita_coroa'));
  const arms = [-1, 1].map(s => { const a = peca('tita_braco', s < 0); a.position.set(s * 0.95, 1.9, 0); g.add(a); return a; });
  const orb = mesh(blenderGeo('tita_pedra', cor), std('#ffffff', { vertexColors: true, emissive: cor[7], emissiveIntensity: 0.3 }), 0, 3.35, 0); g.add(orb); // pedra rúnica flutuando
  g.userData.anim = (t, k) => { const w = Math.sin(t * 1.2 + k); arms[0].rotation.x = w * 0.35; arms[1].rotation.x = -w * 0.35; orb.position.y = 3.35 + Math.sin(t * 2 + k) * 0.12; orb.rotation.y = t * 1.5; };
  g.scale.setScalar(1.2);
  return g;
};
MODELS.kraken = function (fancy) {
  const g = new THREE.Group(), pele = std('#ffffff', { vertexColors: true });
  const cor = fancy ? ['#4a30b8', '#2f1d86', '#b8a0ff', '#120c28', '#ffffff', '#ffc93c', '#7fe0ff', '#ffe25a'] : ['#d23c7c', '#96204f', '#ffb4cc', '#2a0c1c', '#ffffff', '#ffd23c', '#ff8ab4', '#ffe25a'];
  g.add(mesh(blenderGeo('kraken_corpo', cor), pele)); if (fancy) g.add(mesh(blenderGeo('kraken_estrelas', cor), std('#ffffff', { vertexColors: true, emissive: '#a08020', emissiveIntensity: 0.4 })));
  const tents = []; for (let k = 0; k < 6; k++) { const b = (k + 0.5) / 6 * Math.PI * 2, pv = new THREE.Group(), t = mesh(blenderGeo('kraken_braco', cor), pele); pv.position.set(Math.sin(b) * 0.3, 0.28, Math.cos(b) * 0.3); pv.rotation.y = b; pv.add(t); g.add(pv); tents.push(t); }
  g.userData.anim = (t, k) => tents.forEach((m, i) => { m.rotation.x = -0.05 + Math.sin(t * 3 + i + k) * 0.24; });
  g.scale.setScalar(1.1);
  return g;
};
MODELS.dragao = function (fancy) {
  const g = new THREE.Group(), pele = std('#ffffff', { vertexColors: true });
  const cor = fancy ? ['#3a3058', '#201838', '#9a78e8', '#7452c4', '#e8dcf8', '#0c0818', '#ffffff', '#ff5ad0', '#6a3fc0', '#a94dff', '#e0b8ff'] : ['#cf3322', '#861a16', '#ffc65a', '#e09a34', '#f6e8c8', '#26090a', '#ffffff', '#ffd23c', '#f08030', '#a94dff', '#e0b8ff'];
  const peca = (nome, e) => mesh(blenderGeo(nome, cor, e), pele); g.add(peca('dragao_corpo'), peca(fancy ? 'dragao_cristais' : 'dragao_espinhos'));
  const tail = peca('dragao_cauda'); tail.position.set(0, -0.05, -0.8); g.add(tail);
  const wings = [-1, 1].map(s => { const w = peca('dragao_asa', s < 0); w.position.set(s * 0.3, 0.28, 0.1); g.add(w); return w; });
  g.userData.anim = (t, k) => { const f = 0.25 + Math.sin(t * 4 + k) * 0.55; wings[0].rotation.z = -f; wings[1].rotation.z = f; tail.rotation.y = Math.sin(t * 2 + k) * 0.25; };
  g.scale.setScalar(1.25);
  return g;
};
const SHOW_MAX = 2; // v231: no máximo 2 por local (pedido do Vander; antes 3)
function layoutFamiliars() {
  if (!THREEOK) return;
  layoutHouses(window.__booted);
  GENS.forEach(g => {
    const want = Math.min(S.gens[g.id], SHOW_MAX); const arr = famG[g.id]; const fancy = has('look_' + g.id);
    if (arr.length && arr[0].userData.fancy !== fancy) while (arr.length) { const m = arr.pop(); scene.remove(m); disposeTree(m); }
    while (arr.length < want) { const m = MODELS[g.id](fancy); m.userData.fancy = fancy; outline(m); bakeModel(m); outlineFino(m); m.visible = !famHidden; m.userData.bs = m.scale.x; if (window.__booted) { m.userData.spawn = -SUMMON_T; m.scale.setScalar(0.001); } scene.add(m); arr.push(m); }
    while (arr.length > want) { const m = arr.pop(); scene.remove(m); disposeTree(m); }
  });
}
// desempenho (v70): junta as peças paradas de cada familiar numa malha só, com a cor de cada peça guardada nos vértices.
// As partes que se mexem (asas, cabeça, braços, chamas) ficam separadas; o desenho na tela é o mesmo, com bem menos draw calls.
const _bakeM4 = THREEOK ? new THREE.Matrix4() : null, _bakeN3 = THREEOK ? new THREE.Matrix3() : null, _bakeV = THREEOK ? new THREE.Vector3() : null;
function bakeModel(root, sameMat) {
  if (!THREEOK) return root;
  const nodes = []; root.traverse(o => { if (o !== root && !o.userData.isHull) nodes.push(o); });
  const snap = () => nodes.map(o => { const m = o.material, p = o.position, q = o.quaternion, c = o.scale; let s = p.x + ',' + p.y + ',' + p.z + ',' + q.x + ',' + q.y + ',' + q.z + ',' + q.w + ',' + c.x + ',' + c.y + ',' + c.z + ',' + o.visible;
    if (m && !Array.isArray(m)) s += ',' + m.opacity + ',' + (m.color ? m.color.getHex() : '') + ',' + (m.emissive ? m.emissive.getHex() : '') + ',' + m.emissiveIntensity; return s; });
  const moving = new Set(), anim = root.userData.anim;
  if (anim) { const s0 = snap(); for (const t of [0.37, 1.91, 3.3, 5.3, 8.6, 11.7]) for (const k of [0, 2.3]) { anim(t, k); snap().forEach((v, i) => { if (v !== s0[i]) moving.add(nodes[i]); }); } }
  // peças guardadas em userData (por nome) ou com material compartilhado/animado ficam como estão
  const refd = new Set(); const addRef = v => { if (v && v.isObject3D) refd.add(v); else if (Array.isArray(v)) v.forEach(addRef); };
  [root, ...nodes].forEach(o => { for (const k in o.userData) addRef(o.userData[k]); });
  const matUse = new Map(); nodes.forEach(o => { if (o.isMesh) matUse.set(o.material, (matUse.get(o.material) || 0) + 1); });
  const groups = new Map();
  for (const m of nodes) {
    if (!m.isMesh || m.isInstancedMesh || moving.has(m) || refd.has(m) || !m.visible) continue;
    const mt = m.material; if (!mt || Array.isArray(mt) || !mt.isMeshToonMaterial || mt.transparent || mt.vertexColors || mt.alphaTest || mt.wireframe) continue;
    // cor nos vértices só para material próprio e simples; os demais (com textura, sombreado especial ou compartilhados) juntam só com o mesmo material
    const own = !sameMat && !mt.map && !mt.userData.keep && mt.opacity === 1 && mt.onBeforeCompile === THREE.Material.prototype.onBeforeCompile;
    if (m.children.some(c => !c.userData.isHull) || m.geometry.morphAttributes.position || !m.geometry.attributes.normal || m.geometry.userData.keep) continue;
    let a = m.parent; while (a !== root && !moving.has(a)) a = a.parent;
    let ok = true; for (let b = m.parent; b !== a; b = b.parent) if (!b.visible) ok = false; if (!ok) continue;
    const hull = m.children.find(c => c.userData.isHull) || null;
    const key = !own ? a.uuid + '|m' + mt.uuid + '|' + !!hull : a.uuid + '|' + mt.emissive.getHex() + '|' + mt.emissiveIntensity + '|' + mt.side + '|' + (mt.gradientMap ? mt.gradientMap.uuid : '') + '|' + mt.fog + '|' + !!hull;
    if (!groups.has(key)) groups.set(key, { a, own, list: [] }); groups.get(key).list.push(m);
  }
  root.updateMatrixWorld(true);
  for (const { a, own, list } of groups.values()) {
    if (list.length < 2) continue;
    let n = 0; for (const m of list) n += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), Cc = new Float32Array(n * 3), withHull = !!list[0].children.find(c => c.userData.isHull), O = withHull ? new Float32Array(n * 3) : null, U = list.every(m => m.geometry.attributes.uv) ? new Float32Array(n * 2) : null;
    const inv = new THREE.Matrix4().copy(a.matrixWorld).invert(); let o = 0;
    for (const m of list) {
      const g = m.geometry, ix = g.index ? g.index.array : null, cnt = ix ? ix.length : g.attributes.position.count, pos = g.attributes.position, nor = g.attributes.normal;
      const hl = withHull ? m.children.find(c => c.userData.isHull).geometry.attributes.onormal : null;
      _bakeM4.multiplyMatrices(inv, m.matrixWorld); _bakeN3.getNormalMatrix(_bakeM4); const col = m.material.color;
      for (let i = 0; i < cnt; i++, o++) {
        const j = ix ? ix[i] : i;
        _bakeV.fromBufferAttribute(pos, j).applyMatrix4(_bakeM4); P[o * 3] = _bakeV.x; P[o * 3 + 1] = _bakeV.y; P[o * 3 + 2] = _bakeV.z;
        _bakeV.fromBufferAttribute(nor, j).applyMatrix3(_bakeN3).normalize(); N[o * 3] = _bakeV.x; N[o * 3 + 1] = _bakeV.y; N[o * 3 + 2] = _bakeV.z;
        if (U) { const uv = g.attributes.uv; U[o * 2] = uv.getX(j); U[o * 2 + 1] = uv.getY(j); }
        Cc[o * 3] = col.r; Cc[o * 3 + 1] = col.g; Cc[o * 3 + 2] = col.b;
        if (O) { _bakeV.fromBufferAttribute(hl, j).applyMatrix3(_bakeN3); O[o * 3] = _bakeV.x; O[o * 3 + 1] = _bakeV.y; O[o * 3 + 2] = _bakeV.z; }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (U) geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    let mat = list[0].material; if (own) { geo.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); mat = mat.clone(); mat.color.setRGB(1, 1, 1); mat.vertexColors = true; }
    const bm = new THREE.Mesh(geo, mat); bm.userData.baked = list.length; a.add(bm);
    if (O) { const hg = new THREE.BufferGeometry(); hg.setAttribute('position', geo.attributes.position); hg.setAttribute('onormal', new THREE.BufferAttribute(O, 3)); const h = new THREE.Mesh(hg, outlineMat()); h.userData.isHull = true; h.raycast = () => {}; bm.add(h); }
    for (const m of list) {
      m.parent.remove(m);
      for (const c of m.children) if (c.userData.isHull && c.geometry !== m.geometry.userData.hull) c.geometry.dispose();
      if (m.geometry.userData.hull) { m.geometry.userData.hull.dispose(); m.geometry.userData.hull = null; }
      m.geometry.dispose(); if (own && (matUse.set(m.material, matUse.get(m.material) - 1), matUse.get(m.material)) === 0) m.material.dispose();
    }
  }
  return root;
}
let famHidden = false;
// v98 (pedido do Vander): no máximo 3 familiares por local, e cada um com uma rotina própria em vez de só girar em volta da casa.
// Cada passo da rotina: [f, s, y, ação, segundos, olhar]. f = metros da casa em direção à torre, s = para o lado, y = altura.
// Entre um passo e outro o familiar anda (pés no chão, com gingado) ou voa (em arco). olhar: 't' = para a torre, 'h' = para a casa.
const FAM_MOVE = {
  vela: { v: 1.6, step: 9, bob: 0.08 }, golem: { v: 1.1, step: 6, bob: 0.12 }, sala: { v: 1.9, step: 14, bob: 0.05, hop: 0.6 },
  ent: { v: 0.7, step: 3, bob: 0.06 }, tita: { v: 0.8, step: 3.5, bob: 0.14 },
  coruja: { v: 4, fly: 1, hop: 2.5 }, fantasma: { v: 1.6, fly: 1, hop: 1 }, wyrm: { v: 3.5, fly: 1, hop: 3 }, estrela: { v: 2.5, fly: 1, hop: 2 },
  fenix: { v: 4, fly: 1, hop: 3 }, grifo: { v: 4, fly: 1, hop: 2.5 }, kraken: { v: 1.8, fly: 1, hop: 1 }, dragao: { v: 5, fly: 1, hop: 4 },
};
const FAM_ROUT = {
  vela: [ [[4, -1.5, 0, 'ler', 8, 't'], [6.5, -3, 0, 'look', 3]], [[4, 1.5, 0, 'cast', 4, 't'], [8, 0.5, 0, 'cast', 3, 't'], [5, 3, 0, 'hop', 2]], [[3.2, 0, 0, 'idle', 2, 'h'], [6, 2.5, 0, 'ler', 6, 't'], [5.5, -0.5, 0, 'spin', 1.5]] ],
  coruja: [ [[0, 0, 6.95, 'look', 6], [7, -3, 5, 'hover', 2], [4.5, -2, 0.45, 'hop', 3, 't'], [0, 0, 6.95, 'sleep', 5]], [[5, 2.5, 0.45, 'hop', 4], [9, 1, 7, 'hover', 2.5], [3, 4, 3, 'hover', 1.5], [0.6, 0, 6.6, 'look', 4]], [[6, 0, 9, 'hover', 3], [2, -4, 8, 'hover', 2], [8, 3, 6, 'hover', 2], [4, 0, 0.45, 'hop', 3]] ],
  golem: [ [[3.8, -1, 0, 'work', 5, 'h'], [7, -3, 0, 'idle', 2], [7, -3, 0, 'work', 3]], [[4, 1.2, 0, 'work', 6, 'h'], [6.5, 2.5, 0, 'look', 2]], [[6, 0, 0, 'idle', 3, 't'], [4.5, -3.5, 0, 'work', 4], [5.5, 3.5, 0, 'work', 4]] ],
  sala: [ [[3.5, -1.5, 0.22, 'idle', 3, 'h'], [0, 0, 4.3, 'sleep', 6], [5, -3, 0.22, 'spin', 2]], [[4.5, 1.5, 0.22, 'work', 4, 'h'], [6.5, 0, 0.22, 'spin', 2], [4, 3, 0.22, 'sleep', 4]], [[5.5, -2, 0.22, 'hop', 3], [3.6, 2.5, 0.22, 'work', 4, 'h'], [6, 3, 0.22, 'look', 2]] ],
  fantasma: [ [[0, 0, 2, 'hover', 3], [0, 0, 5.2, 'spin', 2], [5, -2.5, 1.4, 'look', 4], [0, 0, 2, 'hover', 2]], [[4, 2, 1.3, 'ler', 5, 't'], [2, 0, 5, 'hover', 3], [6, 1, 2.6, 'spin', 2]], [[6, -1, 3, 'hover', 3], [-1, 2, 1.5, 'hover', 3], [4.5, 3, 1, 'look', 3]] ],
  wyrm: [ [[0, 0, 3.8, 'sleep', 7], [8, -3, 8, 'hover', 2], [5, 2.5, 7, 'hover', 2]], [[5.5, -2, 0.4, 'look', 4, 't'], [6, 2, 8.5, 'hover', 2.5], [4.5, 1.8, 0.4, 'sleep', 5]], [[9, 0, 9, 'hover', 3], [4, -3, 7.5, 'hover', 2], [6.5, 1.5, 0.4, 'hop', 2]] ],
  estrela: [ [[0, 0, 7, 'twinkle', 5], [5, -3, 10, 'spin', 2], [0, 0, 7, 'twinkle', 3]], [[4, 3, 9, 'twinkle', 4], [8, -1, 12, 'spin', 2], [2, -2, 8, 'hover', 3]], [[6, 0, 6, 'hover', 3], [0, 0, 9.5, 'spin', 3], [3, -4, 7, 'twinkle', 3]] ],
  fenix: [ [[0, 0, 4.6, 'sleep', 6], [7, -4, 11, 'hover', 2], [10, 2, 8, 'hover', 1.5]], [[6, 3, 10, 'hover', 2], [3, -4, 12, 'spin', 1.5], [0, 0, 4.6, 'look', 4]], [[9, -2, 6, 'hover', 2], [4, 4, 9, 'hover', 2], [6, 0, 1.2, 'hop', 2.5]] ],
  grifo: [ [[0, 0, 6.6, 'look', 6], [10, -4, 10, 'hover', 2.5], [6, 3, 0.9, 'hop', 3]], [[5.5, -3, 0.9, 'look', 4, 't'], [8, 3, 11, 'hover', 2.5], [0, 0, 6.6, 'sleep', 4]], [[11, 0, 12, 'hover', 3], [3, -5, 9, 'hover', 2], [4.5, 1, 0.9, 'idle', 3]] ],
  ent: [ [[4.5, -2.5, 0, 'look', 6], [5.5, 1, 0, 'work', 4, 'h']], [[6, 2.5, 0, 'idle', 6], [4, 3.5, 0, 'look', 4]], [[7, -0.5, 0, 'work', 5, 't'], [5, -4, 0, 'idle', 5]] ],
  tita: [ [[4.5, -3, 0, 'work', 5], [4.5, 3, 0, 'work', 5]], [[7, 0, 0, 'look', 5, 't'], [5, -4.5, 0, 'idle', 4]], [[6, 4.5, 0, 'idle', 4], [8, 1.5, 0, 'work', 3, 't']] ],
  kraken: [ [[0, 0, -2.5, 'sleep', 4], [0, 0, 3, 'hover', 3], [5, -3, 3, 'spin', 2], [0, 0, 3, 'hover', 2]], [[4, 2, 2.5, 'hover', 4], [6, -1, 4, 'spin', 2], [0, 0, -2.5, 'sleep', 3]], [[0.8, -0.8, 2.2, 'hover', 3], [5.5, 3.5, 3.5, 'hover', 3], [2, -3.5, 2.8, 'look', 3]] ],
  dragao: [ [[0, 0, 5.6, 'sleep', 8], [10, -6, 13, 'hover', 2], [12, 4, 11, 'hover', 2]], [[11, 0, 14, 'hover', 2.5], [4, -6, 12, 'hover', 2], [6, 2, 0.7, 'look', 4, 't']], [[6, -3, 0.7, 'sleep', 5], [9, 4, 12, 'hover', 2.5], [0, 0, 5.6, 'look', 4]] ],
};
const _famV = THREEOK ? new THREE.Vector3() : null;
function famPt(H, st, out) { const ca = Math.cos(H.a), sa = Math.sin(H.a); return out.set(H.x - sa * st[0] + ca * st[1], st[2], H.z - ca * st[0] - sa * st[1]); }
const angTo = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
function famRoutine(g, m, j, t, dt) {
  const H = HOMES[g.id], seqs = FAM_ROUT[g.id], mv = FAM_MOVE[g.id]; if (!H || !seqs) return;
  const seq = seqs[j % seqs.length]; let b = m.userData.rt;
  if (!b) { // começa já no primeiro passo, cada um num ponto diferente do tempo
    m.rotation.order = 'YXZ'; b = m.userData.rt = { i: 0, ph: 'act', tt: seq[0][4] * (0.35 + 0.3 * j), tau: 0, from: new THREE.Vector3(), to: famPt(H, seq[0], new THREE.Vector3()), k: 0, dist: 1, yaw: H.a + Math.PI, fired: false };
  }
  const st = seq[b.i % seq.length]; let x, y, z, yawT = b.yaw, pitch = 0, roll = 0, sc = 1;
  if (b.ph === 'move') {
    b.k = Math.min(1, b.k + dt * mv.v / b.dist); const e = mv.fly ? b.k * b.k * (3 - 2 * b.k) : b.k;
    x = b.from.x + (b.to.x - b.from.x) * e; z = b.from.z + (b.to.z - b.from.z) * e;
    y = b.from.y + (b.to.y - b.from.y) * e + Math.sin(b.k * Math.PI) * (mv.hop || 0) * Math.min(1, b.dist / 4);
    if (Math.hypot(b.to.x - b.from.x, b.to.z - b.from.z) > 0.2) yawT = Math.atan2(b.to.x - b.from.x, b.to.z - b.from.z);
    if (mv.fly) pitch = 0.12; else { y += Math.abs(Math.sin(t * mv.step)) * mv.bob; roll = Math.sin(t * mv.step) * 0.07; }
    if (b.k >= 1) { b.ph = 'act'; b.tt = st[4]; b.tau = 0; b.fired = false; }
  } else {
    b.tau += dt; b.tt -= dt; const tau = b.tau, k = j * 1.7;
    x = b.to.x; y = b.to.y; z = b.to.z;
    if (st[5] === 't') yawT = Math.atan2(-x, -z); else if (st[5] === 'h') yawT = Math.atan2(H.x - x, H.z - z);
    switch (st[3]) {
      case 'ler': pitch = 0.14 + Math.sin(tau * 1.2) * 0.05; yawT += Math.sin(tau * 0.4 + k) * 0.15; break; // lendo, cabeça baixa
      case 'work': pitch = Math.max(0, Math.sin(tau * 4)) * 0.4; y += Math.max(0, Math.sin(tau * 4 + 2)) * 0.06; break; // martelando, cavando
      case 'look': yawT += Math.sin(tau * 1.3) * 0.8; break; // olha em volta
      case 'hop': y += Math.abs(Math.sin(tau * 5)) * 0.45; break; // pulinhos
      case 'spin': yawT = b.yaw + dt * 6; break; // rodopio
      case 'cast': yawT = b.yaw + dt * (tau < 1 ? 7 : 0); y += Math.max(0, Math.sin(tau * 3)) * 0.2;
        if (!b.fired && tau > 0.9) { b.fired = true; burst3(_famV.set(x, y + 2.3, z), 8, g.id === 'vela' ? '#ffd76b' : g.color); } break; // pratica um feitiço: gira e solta faíscas
      case 'sleep': pitch = 0.08; y -= 0.04; sc = 1 + Math.sin(tau * 1.6) * 0.035; break; // dormindo, respirando
      case 'hover': y += Math.sin(tau * 2 + k) * 0.35; break;
      case 'twinkle': sc = 1 + Math.sin(tau * 5) * 0.14; yawT = b.yaw + dt * 1.2; y += Math.sin(tau * 1.5) * 0.25; break; // pisca e gira devagar
      default: sc = 1 + Math.sin(tau * 1.6) * 0.02; // parado, respirando
    }
    if (b.tt <= 0) { // próximo passo da rotina
      b.from.copy(b.to); b.i = (b.i + 1) % seq.length; famPt(H, seq[b.i], b.to);
      b.dist = Math.max(0.3, b.from.distanceTo(b.to)); b.k = 0; b.ph = 'move';
    }
  }
  b.yaw = st[3] === 'spin' || st[3] === 'cast' || st[3] === 'twinkle' ? yawT : angTo(b.yaw, yawT, Math.min(1, dt * 6));
  m.position.set(x, y, z); m.rotation.set(pitch, b.yaw, roll);
  if (m.userData.spawn === undefined) m.scale.setScalar(m.userData.bs * sc);
}
// as 3 Faíscas do cristal: uma faz um oito, outra sobe e desce em espiral, a terceira dá piques de um ponto a outro
function faiscaRoutine(m, j, t, dt, cy) {
  const b = m.userData.rt || (m.userData.rt = { p: new THREE.Vector3(0, cy, 2), from: new THREE.Vector3(0, cy, 2), to: new THREE.Vector3(0, cy, 2), k: 1, wait: 0.5 + j * 0.4 });
  let x, y, z;
  if (j % 3 === 0) { x = Math.sin(t * 0.9) * 2.6; z = Math.sin(t * 1.8) * 1.3; y = cy + Math.sin(t * 1.3) * 0.5; }
  else if (j % 3 === 1) { const a = t * 1.7, r = 1.6 + Math.sin(t * 0.5) * 0.7; x = Math.cos(a) * r; z = Math.sin(a) * r; y = cy + Math.sin(t * 0.6) * 1.6; }
  else {
    if (b.k >= 1) { b.wait -= dt; if (b.wait <= 0) { b.from.copy(b.p); const a = Math.random() * Math.PI * 2, r = 1.4 + Math.random() * 1.6; b.to.set(Math.cos(a) * r, cy + (Math.random() - 0.4) * 2, Math.sin(a) * r); b.k = 0; b.wait = 0.6 + Math.random() * 1.2; } }
    else b.k = Math.min(1, b.k + dt * 3.5);
    const e = 1 - Math.pow(1 - b.k, 3); b.p.lerpVectors(b.from, b.to, e);
    x = b.p.x + (b.k >= 1 ? Math.sin(t * 9) * 0.05 : 0); y = b.p.y + (b.k >= 1 ? Math.cos(t * 7) * 0.05 : 0); z = b.p.z;
  }
  const dx = x - m.position.x, dz = z - m.position.z; if (Math.abs(dx) + Math.abs(dz) > 1e-3) m.rotation.y = Math.atan2(dx, dz);
  m.position.set(x, y, z); b.p.set(x, y, z);
}
let famT = -1;
function animateFamiliars(t) {
  const hide = H_.active;
  if (hide !== famHidden) { famHidden = hide; GENS.forEach(g => famG[g.id].forEach(m => { m.visible = !hide; })); }
  const dt = famT < 0 ? 0 : Math.min(0.1, Math.max(0, t - famT)); famT = t;
  if (hide) return;
  const cy = TH + CRY_Y;
  GENS.forEach((g, gi) => {
    const dentro = !HOMES[g.id] || castleOk(g.id); // v295 (pedido do Vander): nada fora da muralha
    famG[g.id].forEach((m, j) => {
      m.visible = dentro; if (!dentro) return;
      const k = j * 1.7 + gi;
      if (g.id === 'faisca') faiscaRoutine(m, j, t, dt, cy); else famRoutine(g, m, j, t, dt);
      if (m.userData.spawn !== undefined) { // nascendo da mana: cresce girando
        m.userData.spawn += 1 / 60; const q = m.userData.spawn;
        if (q >= 0.7) { delete m.userData.spawn; m.scale.setScalar(m.userData.bs); }
        else if (q < 0) { m.scale.setScalar(0.001); if (q + 1 / 60 >= 0) burst3(m.position, 14, g.color || '#7fe3d4'); }
        else { const x = q / 0.7, e = 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2); m.scale.setScalar(m.userData.bs * Math.max(0.001, e)); m.rotation.y += (1 - x) * 0.5; }
      }
      if (m.userData.anim) m.userData.anim(t, k);
    });
  });
}

/* ---------- Miniaturas 3D para a loja ---------- */
let thumbR = null, thumbS = null, thumbCam = null;
// desempenho (v268): as fotos dos familiares ficam guardadas no aparelho (torre-fotos). Só são tiradas de novo quando o
// desenho do familiar muda no código (a chave leva uma soma do código do modelo) ou o visual novo é comprado.
// O 3D extra das fotos é desligado logo depois, para não ficar ocupando memória de vídeo.
const THUMB_KEY = 'torre-fotos';
const thumbSig = (g, look) => { const t = MODELS[g.id].toString(); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0; return 'i' + g.id + (look ? 'f' : '') + ':' + (h >>> 0).toString(36); };
function thumbShow(g, url) {
  THUMB[g.id] = url;
  const ico = famEls[g.id].querySelector('.ico'); ico.innerHTML = ''; const img = new Image(); img.src = url; img.alt = ''; img.width = 44; img.height = 44; ico.appendChild(img);
}
let _thumbT = 0;
function thumbInit() { // 3D pequeno só para tirar fotos (familiares e bestiário); desligado 3 s depois do último uso
  clearTimeout(_thumbT);
  if (!thumbR) {
    try { thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return false; }
    thumbR.setSize(96, 96); thumbR.setPixelRatio(1);
    if (!thumbS) { thumbS = new THREE.Scene(); thumbS.add(new THREE.HemisphereLight('#d8e4ff', '#303040', 0.9)); const dl = new THREE.DirectionalLight('#fff', 1.1); dl.position.set(2, 3, 4); thumbS.add(dl); }
    if (!thumbCam) thumbCam = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  }
  return true;
}
function thumbFree() { clearTimeout(_thumbT); _thumbT = setTimeout(() => { if (thumbR) { thumbR.dispose(); thumbR.forceContextLoss(); thumbR = null; } }, 3000); }
// v295 (pedido do Vander): o familiar enche o retrato (192×192) e ganha uma linha preta em volta, como os outros ícones do jogo.
// Ordem do desenho: brilho atrás, linha preta no meio, familiar na frente.
const THUMB_LINHA = 6, THUMB_T = { wyrm: 0.4, grifo: 0.5, dragao: 0.4 }, THUMB_POSE = { vela: -0.2, wyrm: 0.75, sala: 0.8, grifo: 0.6, estrela: -0.45, coruja: -0.2, golem: 0.3 }; // de que lado cada um aparece no retrato
function thumbRecorta(src) {
  const N = 192, n = src.width, tela = k => { const e = document.createElement('canvas'); e.width = e.height = k; return e; };
  const a = tela(n), c = a.getContext('2d', { willReadFrequently: true }); c.drawImage(src, 0, 0);
  const d = c.getImageData(0, 0, n, n).data; let x0 = n, y0 = n, x1 = 0, y1 = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 150) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0) return src.toDataURL();
  const w = Math.max(x1 - x0, y1 - y0) * N / (N - 2 * THUMB_LINHA - 6), o = tela(N), oc = o.getContext('2d', { willReadFrequently: true });
  oc.drawImage(a, (x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - w / 2, w, w, 0, 0, N, N);
  const corpo = oc.getImageData(0, 0, N, N), brilho = oc.createImageData(N, N), preto = oc.createImageData(N, N), C = corpo.data, B = brilho.data, P = preto.data;
  for (let i = 0; i < C.length; i += 4) {
    if (C[i + 3] > 150) { P[i] = 5; P[i + 1] = 6; P[i + 2] = 12; P[i + 3] = 255; continue; }
    const q = i >> 2, r = Math.hypot(q % N - 95.5, (q / N | 0) - 95.5) / 96; // o brilho some aos poucos na borda, para não aparecer um quadrado cortado
    B[i] = C[i]; B[i + 1] = C[i + 1]; B[i + 2] = C[i + 2]; B[i + 3] = C[i + 3] * Math.min(1, Math.max(0, (0.98 - r) / 0.4)); C[i + 3] = 0;
  }
  const s = tela(N); s.getContext('2d').putImageData(preto, 0, 0); a.width = a.height = N; c.putImageData(corpo, 0, 0);
  oc.putImageData(brilho, 0, 0); for (const l of [THUMB_LINHA / 2, THUMB_LINHA]) for (let k = 0; k < 24; k++) oc.drawImage(s, Math.cos(k * Math.PI / 12) * l, Math.sin(k * Math.PI / 12) * l);
  oc.drawImage(s, 0, 0); oc.drawImage(a, 0, 0); return o.toDataURL();
}
function makeThumbnails(only) {
  if (!THREEOK) return;
  let cache = {}; try { cache = JSON.parse(localStorage.getItem(THUMB_KEY) || '{}') || {}; } catch (e) { cache = {}; }
  const keep = {}, todo = [];
  GENS.forEach(g => { const k = thumbSig(g, has('look_' + g.id)); if (cache[k] && (!only || g.id !== only)) { keep[k] = cache[k]; thumbShow(g, cache[k]); } else if (!only || g.id === only || !cache[k]) todo.push([g, k]); });
  if (todo.length) {
    if (!thumbInit()) return; thumbR.setSize(384, 384); const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.0085; // v295: retrato nítido, com as linhas de dentro mais grossas
    todo.forEach(([g, key]) => {
      const m = outline(MODELS[g.id](has('look_' + g.id))); if (m.userData.anim) m.userData.anim(THUMB_T[g.id] || 1.3, 0);
      m.rotation.y = THUMB_POSE[g.id] === undefined ? 0.45 : THUMB_POSE[g.id];
      if (g.id === 'faisca' || g.id === 'estrela') m.traverse(o => { const q = o.material; if (q && q.emissiveIntensity) { o.material = q.clone(); o.material.emissiveIntensity *= 0.12; } }); // sem isto o brilho estoura e fica tudo branco
      thumbS.add(m); m.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(m); const c = box.getCenter(new THREE.Vector3()); const sz = box.getSize(new THREE.Vector3()).length();
      thumbCam.position.set(c.x, c.y + sz * 0.2, c.z + sz * 1.35); thumbCam.lookAt(c);
      thumbR.render(thumbS, thumbCam);
      const url = thumbRecorta(thumbR.domElement); keep[key] = url; thumbShow(g, url);
      thumbS.remove(m); disposeTree(m);
    });
    lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); // libera o 3D das fotos logo depois
  }
  // guarda só as fotos atuais (as velhas saem); sem espaço no aparelho, segue sem guardar
  try { localStorage.setItem(THUMB_KEY, JSON.stringify(keep)); } catch (e) {}
}
function onLook(gen) { try { makeThumbnails(gen); } catch (e) {} layoutFamiliars(); try { renderShop(true); } catch (e) {} }

/* ---------- Modelos dos inimigos ---------- */
let TROLL_ROCK = null; // material das pedras nas costas (compartilhado)
const FOE_MODELS = {
  diabrete() {
    const g = new THREE.Group(); const red = std('#d8483a');
    g.add(mesh(new THREE.SphereGeometry(0.38, 9, 7), red, 0, 0.6, 0));
    for (const s of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(0.08, 0.3, 5), std('#2a1a1a'), s * 0.18, 0.98, 0); h.rotation.z = -s * 0.4; g.add(h); g.add(mesh(new THREE.SphereGeometry(0.06, 6, 4), glow('#ffe066', 2.5), s * 0.13, 0.7, 0.32)); const w = mesh(new THREE.ConeGeometry(0.25, 0.5, 3), std('#7a2020'), s * 0.42, 0.7, -0.1); w.rotation.z = s * 1.2; g.add(w); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 5), red, s * 0.15, 0.15, 0)); }
    return g;
  },
  lobo() {
    const g = new THREE.Group(); const fur = std('#4b3f7a');
    const body = mesh(new THREE.SphereGeometry(0.4, 9, 7), fur, 0, 0.7, 0); body.scale.set(0.8, 0.75, 1.6); g.add(body);
    const head = mesh(new THREE.SphereGeometry(0.28, 8, 6), fur, 0, 0.95, 0.65); g.add(head);
    const snout = mesh(new THREE.ConeGeometry(0.14, 0.4, 6), fur, 0, 0.88, 0.95); snout.rotation.x = Math.PI / 2; g.add(snout);
    for (const s of [-1, 1]) { g.add(mesh(new THREE.ConeGeometry(0.08, 0.22, 4), fur, s * 0.14, 1.22, 0.6)); g.add(mesh(new THREE.SphereGeometry(0.05, 6, 4), glow('#c9b8ff', 3), s * 0.12, 1.0, 0.88)); }
    const legs = []; for (let i = 0; i < 4; i++) { const l = mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.5, 5), fur, (i % 2 ? 1 : -1) * 0.2, 0.25, i < 2 ? 0.35 : -0.35); g.add(l); legs.push(l); }
    const tail = mesh(new THREE.ConeGeometry(0.1, 0.6, 5), fur, 0, 0.85, -0.75); tail.rotation.x = -2.2; g.add(tail);
    g.userData.walk = (t) => legs.forEach((l, i) => l.rotation.x = Math.sin(t * 14 + i * 1.6) * 0.6);
    return g;
  },
  esqueleto() {
    const g = new THREE.Group(); const bone = std('#e4ddc8');
    g.add(mesh(new THREE.SphereGeometry(0.24, 9, 7), bone, 0, 1.45, 0));
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.06, 6, 4), glow('#7fe3d4', 3), s * 0.09, 1.47, 0.2));
    g.add(mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.55, 7, 1, true), bone, 0, 1.0, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 5), bone, 0, 0.6, 0));
    const legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * 0.12, 0.4, 0); l.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 5), bone, 0, -0.2, 0)); g.add(l); return l; });
    for (const s of [-1, 1]) { const a = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 5), bone, s * 0.32, 1.0, 0.1); a.rotation.x = -0.6; g.add(a); }
    const bow = mesh(new THREE.TorusGeometry(0.4, 0.03, 4, 12, Math.PI), std('#6b4a2a'), 0.35, 1.05, 0.35); bow.rotation.y = Math.PI / 2; g.add(bow);
    g.userData.walk = (t) => { legs[0].rotation.x = Math.sin(t * 8) * 0.5; legs[1].rotation.x = -Math.sin(t * 8) * 0.5; };
    return g;
  },
  morcego() {
    const g = new THREE.Group(), fur = std('#4a2f6a'), dark = std('#2a1a3a');
    const body = mesh(new THREE.SphereGeometry(0.3, 9, 7), fur, 0, 0.6, 0); body.scale.set(0.9, 1, 1.1); g.add(body);
    g.add(mesh(new THREE.SphereGeometry(0.22, 9, 7), fur, 0, 0.88, 0.18));
    for (const s of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(0.08, 0.3, 4), dark, s * 0.12, 1.12, 0.14); ear.rotation.z = -s * 0.3; g.add(ear);
      g.add(mesh(new THREE.SphereGeometry(0.05, 6, 4), glow('#ff5a7a', 2.5), s * 0.08, 0.92, 0.37));
      const fang = mesh(new THREE.ConeGeometry(0.025, 0.09, 4), std('#f4f0e6'), s * 0.05, 0.75, 0.36); fang.rotation.x = Math.PI; g.add(fang);
    }
    const ws = new THREE.Shape(); ws.moveTo(0, 0.25); ws.lineTo(0.5, 0.45); ws.lineTo(1.0, 0.55); ws.lineTo(1.2, 0.1); ws.lineTo(0.95, -0.3); ws.lineTo(0.75, -0.05); ws.lineTo(0.5, -0.4); ws.lineTo(0.3, -0.1); ws.lineTo(0, -0.3);
    const wm = toonMat({ color: '#3a2252', side: THREE.DoubleSide, flatShading: true });
    const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(s * 0.2, 0.65, 0); const w = new THREE.Mesh(new THREE.ShapeGeometry(ws), wm); w.rotation.x = -Math.PI / 2; w.scale.x = s; pv.add(w); g.add(pv); return pv; });
    g.userData.walk = (t) => { const f = Math.sin(t * 16) * 0.8; wings[0].rotation.z = f; wings[1].rotation.z = -f; };
    return g;
  },
  gosma() { // v80: gosma de mana que pula; ao morrer vira 2 gosminhas
    const g = new THREE.Group(), goo = std('#a8e05f'), dark = std('#6fa83a'), white = std('#ffffff'), pup = std('#1a1a22');
    const body = new THREE.Group(); g.add(body);
    const blob = mesh(new THREE.SphereGeometry(0.62, 10, 8), goo, 0, 0.55, 0); blob.scale.set(1.1, 0.85, 1.1); body.add(blob);
    body.add(mesh(new THREE.SphereGeometry(0.3, 8, 6), goo, 0, 1.0, -0.05));
    for (const [x, z, r] of [[-0.45, 0.35, 0.16], [0.5, 0.2, 0.14], [0.1, -0.55, 0.18]]) body.add(mesh(new THREE.SphereGeometry(r, 7, 5), dark, x, 0.12, z)); // pingos no chão
    body.add(mesh(new THREE.OctahedronGeometry(0.16, 0), glow('#ff8ad8', 1.2), 0, 0.6, 0.05)); // runa de mana presa dentro
    for (const sx of [-1, 1]) { body.add(mesh(new THREE.SphereGeometry(0.15, 8, 6), white, sx * 0.2, 0.85, 0.5)); body.add(mesh(new THREE.SphereGeometry(0.07, 6, 4), pup, sx * 0.2, 0.86, 0.63)); }
    const mouth = mesh(new THREE.TorusGeometry(0.1, 0.03, 4, 8, Math.PI), pup, 0, 0.62, 0.62); mouth.rotation.z = Math.PI; body.add(mouth);
    g.userData.walk = (t) => { const k = Math.abs(Math.sin(t * 6)); body.position.y = k * 0.35; body.scale.set(1 + (1 - k) * 0.18, 0.82 + k * 0.3, 1 + (1 - k) * 0.18); };
    return g;
  },
  troll() { // troll corcunda de pedra: braços compridos, pedras com musgo nas costas, olhos acesos
    const g = new THREE.Group(), skin = std('#7d8aa0'), dark = std('#5a6478'), rock = TROLL_ROCK || (TROLL_ROCK = mossy(std("#8a90a2")), TROLL_ROCK.userData.keep = true, TROLL_ROCK), eye = glow('#ffd36a', 1.2);
    const body = mesh(new THREE.SphereGeometry(0.62, 9, 7), skin, 0, 1.05, 0); body.scale.set(1.1, 0.95, 0.9); g.add(body);
    const belly = mesh(new THREE.SphereGeometry(0.42, 8, 6), dark, 0, 0.85, 0.32); belly.scale.set(1, 0.9, 0.6); g.add(belly);
    const head = mesh(new THREE.SphereGeometry(0.3, 8, 6), skin, 0, 1.5, 0.45); head.scale.set(1.15, 0.85, 1); g.add(head);
    g.add(mesh(new THREE.BoxGeometry(0.5, 0.1, 0.12), dark, 0, 1.6, 0.68)); // sobrancelha de pedra
    for (const s of [-1, 1]) { g.add(mesh(new THREE.SphereGeometry(0.055, 6, 4), eye, s * 0.12, 1.52, 0.72)); g.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 4), std('#e8e0c8'), s * 0.1, 1.33, 0.7)); }
    for (const [x, y, z, r] of [[-0.3, 1.55, -0.35, 0.3], [0.28, 1.5, -0.3, 0.26], [0, 1.3, -0.55, 0.32]]) g.add(mesh(new THREE.DodecahedronGeometry(r, 0), rock, x, y, z));
    const arms = [], legs = [];
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * 0.68, 1.3, 0.05);
      arm.add(mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.9, 6), skin, 0, -0.45, 0), mesh(new THREE.DodecahedronGeometry(0.2, 0), dark, 0, -0.95, 0.05)); // braço e punho
      g.add(arm); arms.push(arm);
      const leg = mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.5, 6), dark, s * 0.3, 0.25, 0); g.add(leg); legs.push(leg);
    }
    g.scale.setScalar(1.15);
    g.userData.walk = (t) => { arms.forEach((a, i) => a.rotation.x = Math.sin(t * 5 + i * Math.PI) * 0.45); legs.forEach((l, i) => l.rotation.x = Math.sin(t * 5 + i * Math.PI) * 0.35); body.rotation.z = Math.sin(t * 5) * 0.06; };
    return g;
  },
  xama() { // xamã encapuzado, cajado com orbe verde
    const g = new THREE.Group(), robe = std('#2f5a4a'), robe2 = std('#244638'), bone = std('#e4ddc8'), orbM = std('#4fe09a', { emissive: '#1f7a50', emissiveIntensity: 0.35 });
    g.add(mesh(new THREE.ConeGeometry(0.42, 1.2, 9), robe, 0, 0.6, 0));
    g.add(mesh(new THREE.SphereGeometry(0.26, 9, 7), robe2, 0, 1.25, 0));
    { const h = mesh(new THREE.ConeGeometry(0.3, 0.55, 9), robe2, 0, 1.55, -0.05); h.rotation.x = -0.3; g.add(h); }
    g.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), bone, 0, 1.22, 0.14)); // máscara de osso
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.04, 6, 4), orbM, s * 0.06, 1.25, 0.29));
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.6, 5), std('#6b4a2a'), 0.42, 0.85, 0.15));
    const orb = mesh(new THREE.IcosahedronGeometry(0.14, 0), orbM, 0.42, 1.72, 0.15); g.add(orb);
    g.userData.walk = (t) => { orb.position.y = 1.72 + Math.sin(t * 4) * 0.05; orb.rotation.y = t * 2; };
    return g;
  },
  lich() { // feiticeiro morto-vivo flutuando: manto rasgado, crânio, coroa de gelo, cajado com orbe e névoa azul
    const g = new THREE.Group(), robe = std('#2b3350'), robe2 = std('#1d2238'), bone = std('#e8e4d4'), ice = std('#9fe8ff', { emissive: '#2a8aa8', emissiveIntensity: 0.6 }), eye = glow('#7fe3ff', 1.3);
    g.add(mesh(new THREE.ConeGeometry(0.75, 1.9, 8), robe, 0, 1.25, 0));
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; const r = mesh(new THREE.ConeGeometry(0.16, 0.55, 4), robe2, Math.cos(a) * 0.62, 0.35, Math.sin(a) * 0.62); r.rotation.x = Math.PI; g.add(r); } // barra rasgada
    g.add(mesh(new THREE.SphereGeometry(0.42, 9, 7), robe2, 0, 2.25, -0.05)); // capuz
    g.add(mesh(new THREE.SphereGeometry(0.3, 9, 7), bone, 0, 2.2, 0.12)); // crânio
    for (const s of [-1, 1]) { g.add(mesh(new THREE.SphereGeometry(0.065, 6, 4), eye, s * 0.11, 2.24, 0.38)); g.add(mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.8, 5), robe2, s * 0.62, 1.75, 0.15)); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; g.add(mesh(new THREE.ConeGeometry(0.06, 0.32, 4), ice, Math.cos(a) * 0.3, 2.62, Math.sin(a) * 0.3)); } // coroa de gelo
    const staff = new THREE.Group(); staff.position.set(0.75, 1.3, 0.3); staff.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 5), std('#4a3a5a'), 0, 0.5, 0)); const orb = mesh(new THREE.IcosahedronGeometry(0.2, 0), ice, 0, 1.8, 0); staff.add(orb); g.add(staff);
    { const _o = glowSprite('rgba(127,227,255,.55)', 'rgba(127,227,255,.15)', 4.5); _o.position.y = 1.4; g.add(_o); }
    g.scale.setScalar(1.6);
    g.userData.walk = (t) => { orb.rotation.y = t * 2; orb.position.y = 1.8 + Math.sin(t * 3) * 0.08; g.children[0].rotation.y = Math.sin(t) * 0.1; };
    return g;
  },
  arqueiro() { // v98: goblin de capuz com arco curto e aljava; para longe do escudo e atira flechas
    const g = new THREE.Group(), skin = std('#7fae3a'), hood = std('#5a3e2a'), cloth = std('#7a5a34'), wood = std('#6b4a2a'), eye = glow('#ffe066', 2.2);
    g.add(mesh(new THREE.ConeGeometry(0.4, 0.95, 8), cloth, 0, 0.62, 0)); // túnica
    const head = mesh(new THREE.SphereGeometry(0.3, 9, 7), skin, 0, 1.28, 0.04); head.scale.set(1.1, 0.95, 1); g.add(head);
    { const h = mesh(new THREE.ConeGeometry(0.34, 0.55, 8), hood, 0, 1.5, -0.08); h.rotation.x = -0.35; g.add(h); }
    for (const sx of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.08, 0.42, 4), skin, sx * 0.36, 1.32, 0); ear.rotation.z = -sx * 1.25; g.add(ear); g.add(mesh(new THREE.SphereGeometry(0.055, 6, 4), eye, sx * 0.11, 1.3, 0.3)); }
    { const n = mesh(new THREE.ConeGeometry(0.06, 0.2, 4), skin, 0, 1.2, 0.36); n.rotation.x = Math.PI / 2; g.add(n); } // nariz
    const quiver = mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.6, 6), hood, -0.12, 1.0, -0.3); quiver.rotation.z = 0.35; g.add(quiver);
    for (let i = 0; i < 3; i++) g.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 3), std('#d84a3a'), -0.22 + i * 0.06, 1.38, -0.34));
    const legs = [-1, 1].map(sx => { const l = mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.32, 5), skin, sx * 0.14, 0.14, 0); g.add(l); return l; });
    const arm = new THREE.Group(); arm.position.set(0.32, 0.95, 0.05); g.add(arm); // braço do arco (esquerdo do goblin)
    arm.add(mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.45, 5), skin, 0, -0.2, 0));
    const bow = new THREE.Group(); bow.position.set(0, -0.42, 0.08); arm.add(bow);
    { const b = mesh(new THREE.TorusGeometry(0.58, 0.055, 4, 12, Math.PI), wood); b.rotation.set(0, Math.PI / 2, Math.PI / 2); bow.add(b); }
    const nock = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 4), std('#d84a3a'), 0, 0, 0.1); nock.rotation.x = Math.PI / 2; bow.add(nock); // flecha pronta no arco
    g.userData.walk = (t) => { legs[0].rotation.x = Math.sin(t * 10) * 0.6; legs[1].rotation.x = -Math.sin(t * 10) * 0.6; arm.rotation.x = Math.sin(t * 10) * 0.25; };
    g.userData.shoot = (k, t) => { // ergue o arco, puxa e solta (a flecha some do arco quando sai)
      const up = k <= 0 ? 0.55 + Math.sin(t * 2) * 0.05 : k < 0.3 ? 0.55 + k / 0.3 * 0.45 : k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25 * 0.45; arm.rotation.x = -1.45 * up; nock.visible = k === 0 || k > 0.6;
      head.rotation.x = -0.15 * up; legs.forEach(l => l.rotation.x = 0);
    };
    return g;
  },
  bruxa() { // v98: bruxa corcunda de chapéu pontudo; ergue o cajado e lança um orbe de veneno
    const g = new THREE.Group(), robe = std('#4a2a6a'), robe2 = std('#33204a'), skin = std('#8fc27a'), hat = std('#2a1a3a'), wood = std('#5a3e2a'), orbM = glow('#c06aff', 1.4);
    g.add(mesh(new THREE.ConeGeometry(0.5, 1.3, 9), robe, 0, 0.65, 0));
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; const r = mesh(new THREE.ConeGeometry(0.12, 0.35, 4), robe2, Math.cos(a) * 0.44, 0.12, Math.sin(a) * 0.44); r.rotation.x = Math.PI; g.add(r); }
    const head = new THREE.Group(); head.position.set(0, 1.42, 0.08); g.add(head);
    head.add(mesh(new THREE.SphereGeometry(0.27, 9, 7), skin, 0, 0, 0));
    { const n = mesh(new THREE.ConeGeometry(0.07, 0.38, 5), skin, 0, -0.04, 0.38); n.rotation.x = Math.PI / 2 + 0.35; head.add(n); }
    for (const sx of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.05, 6, 4), glow('#ffe066', 2.4), sx * 0.1, 0.06, 0.24));
    head.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 14), hat, 0, 0.2, 0));
    { const c = mesh(new THREE.ConeGeometry(0.28, 0.85, 9), hat, 0, 0.6, -0.08); c.rotation.x = -0.3; head.add(c); head.add(mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.07, 9), std('#c06aff'), 0, 0.28, -0.02)); }
    const arm = new THREE.Group(); arm.position.set(0.42, 1.05, 0.1); g.add(arm);
    arm.add(mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.45, 5), robe2, 0, -0.18, 0));
    const staff = new THREE.Group(); staff.position.set(0, -0.35, 0.1); arm.add(staff);
    staff.add(mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.7, 5), wood, 0, 0.35, 0));
    const orb = mesh(new THREE.IcosahedronGeometry(0.17, 0), orbM, 0, 1.25, 0); staff.add(orb);
    const halo = glowSprite('rgba(230,170,255,.9)', 'rgba(170,90,255,.3)', 1.1); halo.position.y = 1.25; staff.add(halo);
    g.userData.walk = (t) => { g.children[0].rotation.y = Math.sin(t * 5) * 0.08; head.rotation.z = Math.sin(t * 5) * 0.08; orb.rotation.y = t * 2; };
    g.userData.shoot = (k, t) => { // gira o cajado para a frente; o orbe incha e solta
      const up = k > 0 ? Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) : 0; arm.rotation.x = -1.3 * up; orb.rotation.y = t * 3;
      const sw = k > 0 && k < 0.6 ? 1 + k * 1.6 : 1; orb.scale.setScalar(sw); halo.scale.setScalar(1.1 * sw); head.rotation.x = -0.2 * up;
    };
    return g;
  },
  ogro() { // v98: ogro grandalhão que arremessa pedras por cima da cabeça
    const g = new THREE.Group(), skin = std('#c08a52'), dark = std('#8a5e36'), cloth = std('#6a4a8a'), eye = glow('#ff5a3a', 2);
    const body = mesh(new THREE.SphereGeometry(0.7, 10, 8), skin, 0, 1.15, 0); body.scale.set(1.1, 1, 0.95); g.add(body);
    g.add(mesh(new THREE.SphereGeometry(0.5, 9, 7), dark, 0, 0.95, 0.3)); // barriga
    g.add(mesh(new THREE.CylinderGeometry(0.72, 0.66, 0.35, 9), cloth, 0, 0.62, 0)); // tanga
    const head = mesh(new THREE.SphereGeometry(0.34, 9, 7), skin, 0, 1.92, 0.15); g.add(head);
    for (const sx of [-1, 1]) { g.add(mesh(new THREE.SphereGeometry(0.06, 6, 4), eye, sx * 0.13, 1.98, 0.45)); const tusk = mesh(new THREE.ConeGeometry(0.05, 0.18, 4), std('#f4ecd8'), sx * 0.12, 1.78, 0.44); g.add(tusk); const ear = mesh(new THREE.SphereGeometry(0.1, 6, 4), skin, sx * 0.36, 1.98, 0.1); ear.scale.set(0.6, 1, 0.5); g.add(ear); }
    const legs = [-1, 1].map(sx => { const l = mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.55, 6), dark, sx * 0.34, 0.27, 0); g.add(l); return l; });
    const arms = [-1, 1].map(sx => { const a = new THREE.Group(); a.position.set(sx * 0.78, 1.55, 0.05); a.add(mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.95, 6), skin, 0, -0.45, 0), mesh(new THREE.SphereGeometry(0.2, 7, 5), dark, 0, -0.95, 0.04)); g.add(a); return a; });
    const rock = mesh(new THREE.DodecahedronGeometry(0.5, 0), mossy(std('#8a8478'), '#4a6a3a', 0.55), 0, 2.75, 0.1); g.add(rock); // a pedra que vai arremessar (o jogo aumenta o ogro em ×1,25: FOES big)
    g.userData.walk = (t) => { legs.forEach((l, i) => l.rotation.x = Math.sin(t * 5 + i * Math.PI) * 0.4); arms.forEach((a, i) => a.rotation.x = Math.sin(t * 5 + i * Math.PI) * 0.35); body.rotation.z = Math.sin(t * 5) * 0.05; rock.visible = false; };
    g.userData.shoot = (k, t) => { // pedra erguida sobre a cabeça; arremessa os dois braços para a frente
      legs.forEach(l => l.rotation.x = 0); body.rotation.z = 0;
      const sw = k <= 0 ? 0 : k < 0.3 ? k / 0.3 : k < 0.65 ? 1 : 1 - (k - 0.65) / 0.35, back = -2.9 + sw * 3.6 + (k > 0 ? 0 : Math.sin(t * 2) * 0.06);
      arms.forEach(a => { a.rotation.x = back; }); rock.visible = k === 0 || k > 0.8; // a pedra sai da mão e outra é erguida
    };
    return g;
  },
  chefe() {
    const g = new THREE.Group(); const armor = std('#2a2838', { metalness: 0.6, roughness: 0.4 }), trim = std('#8a2f45', { metalness: 0.4 });
    g.add(mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.3, 8), armor, 0, 1.25, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.72, 0.6, 0.15, 8), trim, 0, 0.65, 0));
    for (const s of [-1, 1]) { g.add(mesh(new THREE.SphereGeometry(0.32, 8, 6), armor, s * 0.7, 1.85, 0)); g.add(mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.7, 6), armor, s * 0.22, 0.35, 0)); }
    g.add(mesh(new THREE.CylinderGeometry(0.33, 0.38, 0.55, 8), armor, 0, 2.25, 0));
    g.add(mesh(new THREE.BoxGeometry(0.45, 0.06, 0.05), glow('#ff3355', 3), 0, 2.27, 0.36));
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; const sp = mesh(new THREE.ConeGeometry(0.06, 0.3, 4), trim, Math.cos(a) * 0.3, 2.62, Math.sin(a) * 0.3); g.add(sp); }
    const sword = new THREE.Group(); sword.position.set(0.85, 1.4, 0.3); sword.add(mesh(new THREE.BoxGeometry(0.1, 1.8, 0.04), std('#c9d0e0', { metalness: 0.8, roughness: 0.2 }), 0, 0.5, 0)); sword.add(mesh(new THREE.BoxGeometry(0.4, 0.07, 0.1), trim, 0, -0.4, 0)); g.add(sword);
    { const _o = glowSprite('rgba(255,60,90,.5)', 'rgba(255,60,90,.15)', 4); _o.position.y = 1.5; g.add(_o); }
    g.scale.setScalar(1.5); g.userData.swing = sword;
    return g;
  },
};
function hpBar() {
  const g = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.2), new THREE.MeshBasicMaterial({ color: '#0d1120', depthTest: false, transparent: true, opacity: 0.85, fog: false }));
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.14).translate(0.67, 0, 0), new THREE.MeshBasicMaterial({ color: '#8fe39a', depthTest: false, fog: false }));
  fg.position.set(-0.67, 0, 0.001); bg.renderOrder = 10; fg.renderOrder = 11; g.add(bg, fg); g.userData.fg = fg; return g;
}

/* ---------- Partículas ---------- */
// desempenho (v268): todas as faíscas moram numa InstancedMesh só, reaproveitada (1 desenho para todas).
// Antes cada explosão criava material e malha novos: ao invocar familiares eram ~400 por segundo e o pico de desenhos dobrava.
// As faíscas vivas ficam juntas no começo da lista (a que morre troca de lugar com a última), e a malha desenha só essas.
const PART_MAX = 1200;
const partGeo = THREEOK ? new THREE.SphereGeometry(0.07, 5, 4) : null;
const _pm = THREEOK ? new THREE.Matrix4() : null, _pq = THREEOK ? new THREE.Quaternion() : null, _ps = THREEOK ? new THREE.Vector3() : null, _pp = THREEOK ? new THREE.Vector3() : null, _pc = THREEOK ? new THREE.Color() : null;
const PART = { n: 0, mesh: null, P: new Float32Array(PART_MAX * 3), V: new Float32Array(PART_MAX * 3), T: new Float32Array(PART_MAX), L: new Float32Array(PART_MAX), C: new Float32Array(PART_MAX * 3), A: null };
function partMesh() {
  if (PART.mesh) return PART.mesh;
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }); mat.userData.burst = true; mat.userData.keep = true;
  mat.onBeforeCompile = sh => { // transparência de cada faísca (some aos poucos, como antes)
    sh.vertexShader = 'attribute float aA;\nvarying float vA;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vA = aA;');
    sh.fragmentShader = 'varying float vA;\n' + sh.fragmentShader.replace('#include <output_fragment>', '#include <output_fragment>\n  gl_FragColor.a *= vA;'); };
  const m = new THREE.InstancedMesh(partGeo, mat, PART_MAX); m.frustumCulled = false; m.count = 0; m.visible = false;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < PART_MAX; i++) m.setColorAt(i, _pc.set('#ffffff')); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  PART.A = new THREE.InstancedBufferAttribute(new Float32Array(PART_MAX), 1); PART.A.setUsage(THREE.DynamicDrawUsage); partGeo.setAttribute('aA', PART.A);
  partGeo.userData.keep = true; fxLayer.add(m); return (PART.mesh = m);
}
function burst3(pos, n, color) {
  if (!THREEOK) return;
  partMesh(); _pc.set(color);
  for (let k = 0; k < n; k++) {
    let i = PART.n; if (i >= PART_MAX) i = Math.floor(Math.random() * PART_MAX); else PART.n++; // cheio: troca uma faísca qualquer
    PART.P[i * 3] = pos.x; PART.P[i * 3 + 1] = pos.y; PART.P[i * 3 + 2] = pos.z;
    PART.V[i * 3] = (Math.random() - 0.5) * 6; PART.V[i * 3 + 1] = (Math.random() * 0.9 + 0.2) * 6; PART.V[i * 3 + 2] = (Math.random() - 0.5) * 6;
    PART.T[i] = 0; PART.L[i] = 0.6 + Math.random() * 0.5; PART.C[i * 3] = _pc.r; PART.C[i * 3 + 1] = _pc.g; PART.C[i * 3 + 2] = _pc.b;
  }
}
function updateParts(dt) {
  const m = PART.mesh; if (!m) return;
  const P = PART.P, V = PART.V, T = PART.T, L = PART.L, C = PART.C;
  for (let i = PART.n - 1; i >= 0; i--) {
    T[i] += dt;
    if (T[i] > L[i]) { const j = --PART.n; if (i !== j) { P[i * 3] = P[j * 3]; P[i * 3 + 1] = P[j * 3 + 1]; P[i * 3 + 2] = P[j * 3 + 2]; V[i * 3] = V[j * 3]; V[i * 3 + 1] = V[j * 3 + 1]; V[i * 3 + 2] = V[j * 3 + 2]; T[i] = T[j]; L[i] = L[j]; C[i * 3] = C[j * 3]; C[i * 3 + 1] = C[j * 3 + 1]; C[i * 3 + 2] = C[j * 3 + 2]; } continue; }
    V[i * 3 + 1] -= 9 * dt; P[i * 3] += V[i * 3] * dt; P[i * 3 + 1] += V[i * 3 + 1] * dt; P[i * 3 + 2] += V[i * 3 + 2] * dt;
  }
  const n = PART.n, A = PART.A.array, IC = m.instanceColor.array;
  for (let i = 0; i < n; i++) {
    const k = T[i] / L[i], s = 1 - k * 0.5;
    _pm.compose(_pp.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), _pq, _ps.set(s, s, s)); m.setMatrixAt(i, _pm);
    A[i] = 1 - k; IC[i * 3] = C[i * 3]; IC[i * 3 + 1] = C[i * 3 + 1]; IC[i * 3 + 2] = C[i * 3 + 2];
  }
  m.count = n; m.visible = n > 0;
  if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; PART.A.needsUpdate = true; }
}
const _v = THREEOK ? new THREE.Vector3() : null;
function toScreen(pos) { _v.copy(pos).project(camera); return { x: (_v.x + 1) / 2 * W, y: (1 - _v.y) / 2 * H }; }

function resize() {
  const r = sky.getBoundingClientRect(); W = r.width; H = r.height;
  if (renderer) {
    renderer.setSize(W, H, false); camera.aspect = W / H;
    const bk = document.querySelector('.book').getBoundingClientRect();
    if (window.innerWidth <= 860) camera.setViewOffset(W, H, 0, Math.max(0, (H - bk.top) / 2 - 30), W, H); // centro acima da gaveta
    else camera.setViewOffset(W, H, Math.max(0, (W - bk.left) / 2), 0, W, H); // centro à esquerda do painel
    camera.updateProjectionMatrix();
  }
}
window.addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(document.querySelector('.book'));

