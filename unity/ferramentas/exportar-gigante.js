// Leva o Colosso da Montanha para a versão em Unity: as peças (Resources/gigante.bytes), o chão do caminho dele e o ícone.
// Uso: node unity/ferramentas/exportar-gigante.js      (formas em arte/colosso-formas.js, geradas por modelos/gigantes.py)
const fs = require('fs'), path = require('path'), abrir = require('./abrir-jogo.js'), RES = path.resolve(__dirname, '../TorreDasRunas/Assets/Resources');
const naPagina = () => {
  const COR = ['#7a7896', '#bab8d4', '#56546f', '#8482a0', '#2f9434', '#62bf38', '#ffffff', '#bcd8f5', '#7a4a2a', '#1f8a5b', '#36b56e', '#1b1a2c', '#c9bb9a', '#2f57cf', '#ffd75a', '#f0463c'];
  eval(window.__arg.formas); const b8 = v => Math.max(-127, Math.min(127, Math.round(v * 127))), u8 = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  const pecas = [];
  const poe = (nome, g, semCor) => { // o z troca de sinal e cada triângulo vira de lado (mão esquerda)
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, O = hullGeo(g).attributes.onormal, ix = g.index ? [...g.index.array] : [...Array(P.count).keys()], f = { nome, pos: [], nor: [], cor: [], ono: [], idx: [] };
    for (let i = 0; i < P.count; i++) { f.pos.push(P.getX(i), P.getY(i), -P.getZ(i)); f.nor.push(b8(N.getX(i)), b8(N.getY(i)), b8(-N.getZ(i)), 0); f.cor.push(...(semCor ? semCor : [u8(C.getX(i)), u8(C.getY(i)), u8(C.getZ(i))]), 255); f.ono.push(b8(O.getX(i)), b8(O.getY(i)), b8(-O.getZ(i)), 0); }
    for (let i = 0; i < ix.length; i += 3) f.idx.push(ix[i], ix[i + 2], ix[i + 1]); pecas.push(f);
  };
  for (const n of ['corpo', 'cabeca', 'testa', 'barba', 'arvore', 'rocha']) poe(n, blenderGeo('g_montanha_' + n, COR));
  poe('luz', blenderGeo('g_montanha_cabeca_luz', ['#5df2ff', '#ffffff']));
  for (const n of ['braco', 'antebraco', 'mao', 'dedos', 'pontas', 'polegar', 'coxa', 'canela', 'pe']) for (const e of [false, true]) poe(n + (e ? '_e' : ''), blenderGeo('g_montanha_' + n, COR, e));
  poe('cristal', new THREE.OctahedronGeometry(0.34, 0).scale(0.8, 1.35, 0.8), [93, 242, 255]);
  const chao = []; const AZ = 3.72; for (let r = 60; r <= 270; r += 3) for (let o = -15; o <= 15; o += 5) chao.push(terrY(Math.sin(AZ) * r + Math.cos(AZ) * o, Math.cos(AZ) * r - Math.sin(AZ) * o));
  // retrato para a placa e para a tela da troca: ele acenando
  const C = eval(window.__arg.montar + ';COLOSSO')(); C.pose('acenar', 1.2); thumbInit(); thumbR.setSize(768, 768); const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#4a4068', 0.75)); const sol = new THREE.DirectionalLight('#fff', 0.7); sol.position.set(2, 3, 4); cena.add(sol, C.g); C.g.rotation.y = -0.18;
  const lin = outlineMat().uniforms.thick, l0 = lin.value; lin.value = 0.008; const R = 2.2, cam = new THREE.OrthographicCamera(-R, R, R, -R, 0.1, 40); cam.position.set(0.35, 4.3, 9); cam.lookAt(0.35, 3.85, 0); thumbR.setClearColor(0, 0); thumbR.render(cena, cam); lin.value = l0;
  const c = document.createElement('canvas'); c.width = c.height = 384; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(thumbR.domElement, 0, 0, 384, 384);
  return { pecas, chao, foto: c.toDataURL('image/png') };
};
(async () => {
  const save = { v: 3, eco253: 1, bal282: 1, castle: 5, intro: 1, lifeMana: 1e15, allTimeMana: 1e15, mana: 1e15, wave: 9, gens: { faisca: 2 }, upgrades: {}, path: '', abas: { tudo: 1, a: {}, v: {} } };
  const { browser, sim } = await abrir(save), R = await sim(naPagina, { formas: fs.readFileSync(path.join(__dirname, 'arte/colosso-formas.js'), 'utf8'), montar: fs.readFileSync(path.join(__dirname, 'arte/colosso-montar.js'), 'utf8') }); await browser.close();
  const L = [], i32 = (...v) => L.push(Buffer.from(new Int32Array(v).buffer)), par = b => { L.push(b); while (b.length % 4) { L.push(Buffer.alloc(4 - b.length % 4)); break; } }; let tri = 0;
  i32(R.pecas.length, R.chao.length); L.push(Buffer.from(new Float32Array(R.chao).buffer));
  for (const f of R.pecas) { const n = Buffer.from(f.nome); i32(n.length, f.pos.length / 3, f.idx.length); par(n); L.push(Buffer.from(new Float32Array(f.pos).buffer), Buffer.from(new Int8Array(f.nor).buffer), Buffer.from(new Uint8Array(f.cor).buffer), Buffer.from(new Int8Array(f.ono).buffer)); par(Buffer.from(new Uint16Array(f.idx).buffer)); tri += f.idx.length / 3; }
  fs.writeFileSync(path.join(RES, 'Icones/b_gigante.png'), Buffer.from(R.foto.split(',')[1], 'base64')); const b = Buffer.concat(L); fs.writeFileSync(path.join(RES, 'gigante.bytes'), b); console.log(R.pecas.map(f => f.nome).join(' '), '|', tri, 'triângulos,', b.length, 'bytes; chão', Math.min(...R.chao).toFixed(1), Math.max(...R.chao).toFixed(1));
})();
