/* ================= DENTRO DOS TREINOS (pedido do Vander): cenários e figuras do Blender para os seis joguinhos =================
   As fotos são tiradas quando a aba Treinos abre pela primeira vez e ficam guardadas no banco do navegador
   (IndexedDB, fora do espaço pequeno em que mora o progresso). Sem 3D, o desenho simples de reserva aparece. */
const JOGO_KEY = 'torre-joguinhos';
const JOGO_FUNDO = {
  selo: ['#5a3a6e', '#4c3060', '#2a2458', '#f2b838', '#8ff4e0', '#7fe3d4'], esf: ['#123a5c', '#2c5478', '#3f6e94', '#1d3450', '#4fd8d0', '#eafffb', '#3fb8d8', '#7fe3f4', '#24486a', '#1a4c74'],
  equ: ['#5fb8d0', '#ffe08a', '#f4fbff', '#3f8a72', '#57a878', '#7a86b0', '#a8b2d4', '#6f7a9a', '#f2b838'], alqr: ['#5c2c52', '#6e3862', '#7a4a24', '#a8702c', '#f6e2b4', '#6fe06a', '#ff8ad0', '#4fc8f0', '#d4f3ff', '#ff9326'],
  esp: ['#33306a', '#5a5a9a', '#8a8ac8', '#28285a', '#32326c', '#8a2c5a', '#f2b838', '#8fc4f4', '#d8f0ff', '#5a4ed8', '#141024', '#fff6c8', '#a8386a'],
};
const JOGO_ESC = [['#ff6a3d', '#ffb07a', '#fff1c8'], ['#4fb8ee', '#b4e8ff', '#ffffff'], ['#f2c020', '#ffee8a', '#7a3a10'], ['#8a48d8', '#c89aff', '#f0e0ff'], ['#46b04a', '#a4ec8a', '#f0ffd8'], ['#f06ab4', '#ffc0e2', '#fff4c0']];
const jgClaro = (h, k) => '#' + new THREE.Color(h).lerp(new THREE.Color(k < 0 ? '#0c0a1c' : '#ffffff'), Math.abs(k)).getHexString();
// figuras: nome: [peça, cores, giro para o lado, tamanho da foto, linha]
function jogoFiguras() {
  const F = {
    disco: ['jf_mem', ['#39427e', '#5561a4', '#f2b838', '#27306a', '#7f8cd4'], 0, 512, 5], pedra: ['jg_runa', ['#5a6496', '#7f8abc', '#3a4272']], cristal: ['jg_cristal', ['#eafffb', '#3fd0b8', '#7fe3d4'], 0, 192],
    feita: ['jg_runa', ['#e0982a', '#ffd36a', '#ffe9a0'], 0, 96], vez: ['jg_runa', ['#8f5cf5', '#d8c0ff', '#fff6dc'], 0, 96], falta: ['jg_runa', ['#4a4e8c', '#7a80c4', '#343872'], 0, 96],
    sombria: ['jg_sombria', ['#4a2a6e', '#ff4f6d', '#ff8ad0']], caldeirao: ['jg_caldeirao', ['#4a4a72', '#7a7ca8', '#6fe06a', '#c8ffb0'], 0, 256, 5], estragou: ['jg_caldeirao', ['#4a4a72', '#7a7ca8', '#c8404a', '#ff9a8a'], 0, 256, 5],
    cajado: ['jg_cajado', ['#b06a34', '#d08a4a', '#f2b838', '#3fd0b8', '#b4fff0'], 0, 512, 6], cajadoFora: ['jg_cajado', ['#b06a34', '#d08a4a', '#f2b838', '#e8505a', '#ffb4a8'], 0, 512, 6],
    cogumelo: ['jg_cogumelo', ['#f0483e', '#f6e6c8', '#ffffff']], pena: ['jg_pena', ['#4fa8e8', '#a4dcff', '#fff6dc']], gema: ['jg_gema', ['#ece0ff', '#8f5cf5', '#b59cff'], 0.2], flor: ['jg_flor', ['#f06ab4', '#ffd36a', '#ffb0da']],
    osso: ['jg_osso', ['#f6ead0'], 0.2], estrela: ['jg_estrela', ['#ffc83a', '#ffe894']], folha: ['jg_folha', ['#46b04a', '#8ee07a', '#2a7a3a']], gota: ['jg_gota', ['#3a86f0', '#ffffff']], lua: ['jg_lua', ['#d8dcf4', '#ffffff']],
  };
  MEM_COL.forEach((c, k) => { F['pedra' + k] = ['jg_runa', [jgClaro(c, -0.25), jgClaro(c, 0.45), c]]; F['cristal' + k] = ['jg_cristal', [jgClaro(c, 0.75), jgClaro(c, -0.2), c], 0, 192]; });
  [TCOL.mana, TCOL.sky, TCOL.rune, TCOL.pink].forEach((c, k) => { F['esfera' + k] = ['jg_esfera', [c, '#ffffff']]; });
  JOGO_ESC.forEach(([c, clara, sim], k) => { F['escudo' + k] = ['jg_escudo' + k, ['#f2b838', c, sim, clara]]; F['magia' + k] = ['jg_magia' + k, [clara, c, sim, clara]]; });
  return F;
}
// lê (sem valor) ou guarda o pacote de fotos; sem banco, devolve null e as fotos são refeitas
const BANCO_JA = {}; // leituras pedidas de uma vez no começo do jogo, para as abas não esperarem uma pela outra
function jogoBanco(valor, nome = JOGO_KEY) {
  if (valor) { delete BANCO_JA[nome]; return jogoBancoCru(valor, nome); }
  const ja = BANCO_JA[nome]; delete BANCO_JA[nome];
  return (ja || jogoBancoCru(null, nome)).then(v => juntaPronta(nome, v));
}
function jogoBancoCru(valor, nome) {
  return new Promise(ok => { try {
    const q = indexedDB.open(nome, 1); q.onupgradeneeded = () => q.result.createObjectStore('f'); q.onerror = q.onblocked = () => ok(null);
    q.onsuccess = () => { try { const b = q.result, o = b.transaction('f', valor ? 'readwrite' : 'readonly').objectStore('f'), r = valor ? o.put(valor, 1) : o.get(1); r.onsuccess = () => { ok(r.result || null); b.close(); }; r.onerror = () => { ok(null); b.close(); }; } catch (e) { ok(null); } };
  } catch (e) { ok(null); } });
}
const TJ = {}; let tjPronto = false; // imagens prontas para o quadro do treino
async function artesJogos() {
  if (tjPronto || !THREEOK) return; tjPronto = true;
  const F = jogoFiguras(), t = artesJogos.toString() + arteLinha.toString() + JSON.stringify([JOGO_FUNDO, F]) + Object.values(F).map(f => f[0]).concat(Object.keys(JOGO_FUNDO).map(k => 'jf_' + k)).map(n => BLENDER[n].join()).join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = await jogoBanco() || {};
  if (c.h !== h) {
    if (!thumbInit()) return; const lin = outlineMat().uniforms.thick, lin0 = lin.value; c = { h, f: {} };
    const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 2.6, 3); cena.add(sol);
    const foto = (peca, cor, giro, lado, N, abre) => {
      const cam = new THREE.OrthographicCamera(-abre, abre, abre, -abre, 0.1, 30); cam.position.set(0, 0, 8); thumbR.setSize(N, N);
      const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), g = new THREE.Group(); g.add(new THREE.Mesh(blenderGeo(peca, cor), mat)); g.rotation.set(giro, lado, 0); outline(g); cena.add(g); g.updateMatrixWorld(true); thumbR.render(cena, cam); cena.remove(g); mat.dispose(); return thumbR.domElement;
    };
    lin.value = 0.0032; for (const k in JOGO_FUNDO) c.f['fundo_' + k] = foto('jf_' + k, JOGO_FUNDO[k], 0, 0, 720, 1).toDataURL('image/webp', 0.88);
    for (const k in F) { const [peca, cor, lado = 0, N = 128, L] = F[k]; lin.value = N > 200 ? 0.004 : 0.0075; c.f[k] = arteLinha(foto(peca, cor, N > 200 ? 0 : 0.1, lado, 384, 1.25), N, L); }
    lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); jogoBanco(c);
  }
  for (const k in c.f) { const i = new Image(); i.src = c.f[k]; TJ[k] = i; }
  // Runas de Memória: o círculo, as pedras e o cristal são da página, não do quadro
  const r = $('memRing'), u = k => `url(${c.f[k]})`; r.classList.add('arte'); r.style.setProperty('--disco', u('disco')); r.style.setProperty('--pedra', u('pedra')); r.style.setProperty('--errada', u('pedra6'));
  r.querySelectorAll('[data-mr]').forEach(b => b.style.setProperty('--acesa', u('pedra' + b.dataset.mr))); r.querySelector('.memcris').innerHTML = `<img alt="" src="${c.f.cristal}">`;
}
// desenha a figura n com o centro em (x, y) e o lado s; devolve false enquanto ela não existir
function tFig(c, n, x, y, s) { const i = TJ[n]; if (!i || !i.complete || !i.naturalWidth) return false; c.drawImage(i, x - s / 2, y - s / 2, s, s); return true; }
function tFundo(c, k, top, bot) { if (!tFig(c, 'fundo_' + k, 180, 180, 360)) tBg(c, top, bot); }
// barra do tempo, igual nos cinco treinos do quadro
function tBarra(c, k, cor) {
  const faixa = (x, w, h, f) => { c.fillStyle = f; c.beginPath(); c.roundRect ? c.roundRect(x, 346 - h / 2, w, h, h / 2) : c.rect(x, 346 - h / 2, w, h); c.fill(); };
  faixa(27, 306, 15, TCOL.ink); faixa(30, 300, 9, '#3a3658'); if (k > 0.03) faixa(30, 300 * k, 9, cor);
}
