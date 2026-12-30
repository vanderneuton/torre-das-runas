// Teste de desempenho: mede o peso de cada tela e procura vazamento de memória, num perfil de PC e num de celular.
// Falha se alguma tela passar dos limites de testes/metas-desempenho.json.
//
// O que mede, em cada tela (as mesmas dos prints fixos, mais a noite e o modo leve):
//   desenhos  = chamadas de desenho por quadro (draw calls). É o que mais pesa na placa de vídeo do celular.
//   triângulos, geometrias e texturas guardadas na memória de vídeo.
//   ms/quadro = tempo de processador da página por quadro (scripts + preparar o desenho). No celular o
//               processador fica 4× mais lento (como um celular médio). Só informa, não reprova: o servidor varia.
// Checagem de memória (memcheck): repete algumas vezes (metas: memoria.voltas) uma volta por tudo (abas, árvore, horda até o fim, noite,
// mercador, cometa, chuva). Se geometrias, texturas ou objetos da cena crescerem de uma volta para a outra,
// alguma coisa está sendo criada e nunca jogada fora. Também conta o que está na memória de vídeo mas não
// está mais em nenhum objeto da cena (sobra que alguém esqueceu de apagar com dispose).
//
// Quando acha sobra, mostra a função que criou a geometria ou textura (ex.: "spawnFoe < startHorde").
// Uso: node testes/desempenho.js                 mede a versão montada de src/
//      node testes/desempenho.js --so-medir      só mostra os números, não falha
//      node testes/desempenho.js --so-memoria    pula as telas, faz só a checagem de memória
//      node testes/desempenho.js --voltas 6      mais voltas na checagem de memória
//      node testes/desempenho.js --arquivo X.html
// Resultado também em testes/desempenho/resultado.json.
// As quatro medidas (telas e memória, no PC e no celular) rodam ao mesmo tempo, e o último passo do desenho, pintar os
// pixels, fica desligado: sem placa de vídeo é o mais lento, e nada aqui olha a imagem (quem olha é o prints.js). O
// three.js monta e conta cada quadro igual. O ms/quadro é tempo de processador (threadTicks), que não muda com testes ao lado.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '..'), CACHE = path.join(__dirname, '.cache'), OUT = path.join(__dirname, 'desempenho');
const metas = JSON.parse(fs.readFileSync(path.join(__dirname, 'metas-desempenho.json'), 'utf8'));
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const soMedir = process.argv.includes('--so-medir'), soMemoria = process.argv.includes('--so-memoria');
const NV = +(arg('--voltas') || metas.memoria.voltas || 3);
const HORA = new Date('2026-12-15T15:00:00Z').getTime(); // de dia, igual aos prints

const PERFIS = {
  pc: { ctx: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 }, cpu: 1 },
  // celular médio: tela de 390×844 com 3 pixels por ponto (o jogo limita a 1,5 na qualidade alta) e processador 4× mais lento
  celular: { ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }, cpu: 4 },
};
const ABAS = ['fam', 'upg', 'war', 'rel', 'pet', 'tre', 'lib', 'cos', 'awk'];
// nome -> [ação antes de medir, quadros para esperar]
const TELAS = [
  ['topo', null],
  ...ABAS.map(t => [`aba-${t}`, `abrirAba('${t}')`]),
  ['arvore-runica', `abrirAba('awk'); document.getElementById('treeOpen').click()`],
  ['noite', `__sim('() => { CYC.phase = "night"; CYC.left = QUIET_NIGHT; }')`, 120], // noite calma, sem horda
  ['horda', `__sim('() => { startHorde(); }')`, 240],
  ['vilarejo', `__sim('() => { reinoAbre("arqueiros"); }')`, 180],
  ['fortaleza', `__sim('() => { reinoAbre("fortaleza"); }')`, 180],
  ['leve', `__sim('() => { GFX.q = "leve"; gfxApply(true); }')`, 30],
];
// uma volta por tudo para a checagem de memória
const VOLTA = [
  ...ABAS.map(t => [`abrirAba('${t}')`, 10]),
  [`abrirAba('awk'); document.getElementById('treeOpen').click()`, 20],
  [`fecharTudo()`, 5],
  [`__sim('() => { startHorde(); }')`, 120],
  [`__sim('() => { endHorde(false); }')`, 30],
  [`__sim('() => { CYC.phase = "night"; CYC.left = QUIET_NIGHT; }')`, 60],
  [`__sim('() => { toDay(); }')`, 60],
  [`__sim('() => { spawnMerchant(); spawnComet(); startRain(); }')`, 90],
];

// acrescentado ao three.js dos testes: guarda onde cada geometria nasceu (para a checagem de memória apontar o culpado)
const RASTRO = `;(function () { const G = THREE.BufferGeometry.prototype, set = G.setAttribute, dis = G.dispose; window.__geos = new Set();
  G.setAttribute = function (n, a) { if (!this.__nasc) { this.__nasc = (new Error().stack || '').split('\\n').slice(2, 5).map(l => l.trim().replace(/^at /, '').replace(/ \\(.*/, '')).join(' < '); window.__geos.add(this); } return set.call(this, n, a); };
  G.dispose = function () { window.__geos.delete(this); return dis.call(this); };
  const T = THREE.Texture.prototype, d = Object.getOwnPropertyDescriptor(T, 'needsUpdate'), tdis = T.dispose; window.__texs = new Set();
  Object.defineProperty(T, 'needsUpdate', { set(v) { if (v && !this.__nasc) { this.__nasc = (new Error().stack || '').split('\\n').slice(2, 5).map(l => l.trim().replace(/^at /, '').replace(/ \\(.*/, '')).join(' < '); window.__texs.add(this); } d.set.call(this, v); }, configurable: true });
  T.dispose = function () { window.__texs.delete(this); return tdis.call(this); }; })();`;
function three() {
  const f = path.join(CACHE, 'package/build/three.min.js');
  if (!fs.existsSync(f)) { fs.mkdirSync(CACHE, { recursive: true }); execFileSync('npm', ['pack', 'three@0.149.0', '--silent'], { cwd: CACHE }); execFileSync('tar', ['xzf', 'three-0.149.0.tgz'], { cwd: CACHE }); }
  return fs.readFileSync(f, 'utf8') + RASTRO;
}

// roda dentro do jogo: o que o último quadro desenhou e o que está na memória de vídeo
function contar() {
  const r = __t3.renderer(), sc = __t3.scene(), geo = new Set(), tex = new Set(); let obj = 0;
  sc.traverse(o => {
    obj++; if (o.geometry) geo.add(o.geometry.uuid);
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) for (const k in m) { const v = m[k]; if (v && v.isTexture) tex.add(v.uuid); }
  });
  for (const k of ['background', 'environment']) if (sc[k] && sc[k].isTexture) tex.add(sc[k].uuid);
  const mem = r.info.memory, rd = r.info.render;
  // geometrias que estão na memória de vídeo (o three pôs um aviso de dispose nelas) mas em nenhum objeto da cena
  // (as marcadas com userData.keep são guardadas de propósito para reusar)
  const fora = {}, vivo = o => o._listeners && o._listeners.dispose && o._listeners.dispose.length;
  for (const g of window.__geos || []) if (vivo(g) && !geo.has(g.uuid) && !g.userData.keep) fora['geometria: ' + g.__nasc] = (fora['geometria: ' + g.__nasc] || 0) + 1;
  for (const t of window.__texs || []) if (vivo(t) && !tex.has(t.uuid) && !t.userData.keep) fora['textura: ' + t.__nasc] = (fora['textura: ' + t.__nasc] || 0) + 1;
  return { desenhos: rd.calls, triangulos: rd.triangles, geometrias: mem.geometries, texturas: mem.textures, objetos: obj,
    fora };
}

async function abrir(browser, arquivo, THREE, perfil, save) {
  const ctx = await browser.newContext({ ...perfil.ctx, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
  const p = await ctx.newPage(), erros = [];
  await p.route('**/three.min.js', r => r.fulfill({ body: THREE, contentType: 'application/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  p.on('pageerror', e => erros.push(e.message));
  await p.clock.install({ time: HORA - 1000 }); await p.clock.pauseAt(HORA);
  await p.addInitScript(() => { window.__fotosJa = true; }); // as fotos das abas saem de uma vez, sem pausas
  await p.addInitScript(() => { const G = WebGL2RenderingContext.prototype; for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) G[f] = () => {}; });
  await p.addInitScript(([save, hora]) => {
    let a = 20261215; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const s = JSON.parse(save); s.lastSave = hora; s.lastGift = hora; s.started = hora;
    s.reino = { v: Object.fromEntries(['moinho', 'forja', 'arqueiros'].map(i => [i, { lv: 5, n: 3, t: hora, ped: null, pn: hora + 9e6, pc: 9 }])), fl: 60, sem: 0, av: 1, avk: 1, avf: 1, k: Object.fromEntries(['rubro', 'azul', 'elfica'].map(i => [i, { c: 5, m: false, f: false, b: 0 }])), fort: 4 }; s.ceu = { n: 12, avi: 13 }; // v288: o caso mais pesado (v291: e as 12 estrelas do Céu do Arquimago), com vilarejos e reinos completos e as carroças na muralha
    localStorage.setItem('torre-das-runas-v1', JSON.stringify(s));
    localStorage.setItem('torre-som', '0'); localStorage.setItem('torre-gfx', JSON.stringify({ auto: false })); // o robô não tem placa de vídeo: sem a nitidez automática, que baixaria a imagem
    window.abrirAba = t => { const b = document.querySelector(`.tabs button[data-tab="${t}"]`); const p = document.getElementById('panel-' + t); b.click(); if (p.hidden || document.querySelector('.book.min, body.sheetmin')) b.click(); };
    window.fecharTudo = () => { document.querySelectorAll('#treeView,#giftView,#awayView,#introUi,#openView').forEach(v => v.hidden = true); const sp = document.getElementById('sndPanel'); if (sp && !sp.hidden) document.getElementById('sndBtn').click(); const ts = document.getElementById('toast'); if (ts) ts.innerHTML = ''; };
  }, [save, HORA]);
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Performance.enable', { timeDomain: 'threadTicks' });
  await p.goto('file://' + arquivo, { timeout: 120000 });
  for (let i = 0; i < 1200 && !(await p.evaluate(() => window.__booted && window.__artes !== 0 && window.__sim && window.__t3)); i++) await new Promise(r => setTimeout(r, 100));
  await p.evaluate(() => fecharTudo()); await p.clock.fastForward(17); // a abertura do app (v283) sai antes de contar o tempo
  await p.clock.fastForward(8000);
  if (perfil.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: perfil.cpu });
  return { ctx, p, cdp, erros };
}

const QUADRO = 1000 / 60;
// andar no jogo: cada passo de 100 ms vira um quadro com o passo máximo do jogo (dt 0,1 s). Bem mais rápido que
// desenhar 6 quadros de 16 ms, e o jogo anda o mesmo tanto (o 3D no robô sem placa de vídeo é lento).
async function andar(p, quadros) { for (let i = 0; i < Math.ceil(quadros / 6); i++) await p.clock.fastForward(100); }
async function cpuPorQuadro(p, cdp, quadros) {
  // tempo de processador da LÓGICA do jogo por quadro: o desenho fica desligado durante a medida, porque aqui o
  // desenho é feito por software (sem placa de vídeo) e esconderia o resto. O peso do desenho é medido pelos desenhos.
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
  await p.evaluate(() => { const r = __t3.renderer(); r.__render = r.render; r.render = () => {}; });
  const a = await m(); await p.clock.runFor(Math.round(quadros * QUADRO)); const b = await m();
  await p.evaluate(() => { const r = __t3.renderer(); r.render = r.__render; });
  return +(((b.TaskDuration - a.TaskDuration) * 1000) / quadros).toFixed(2);
}

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(CACHE, { recursive: true });
  let arquivo = arg('--arquivo');
  if (!arquivo) { arquivo = path.join(CACHE, 'jogo-desempenho.html'); execFileSync('python3', [path.join(RAIZ, 'build.py'), '--teste', arquivo], { stdio: 'ignore' }); }
  else {
    arquivo = path.resolve(arquivo); let html = fs.readFileSync(arquivo, 'utf8');
    if (!html.includes('window.__sim')) { const i = html.indexOf('\nwindow.__t3 = {'); html = html.slice(0, i + 1) + 'window.__sim = s => eval(s)();\n' + html.slice(i + 1); }
    arquivo = path.join(CACHE, 'desempenho-arquivo.html'); fs.writeFileSync(arquivo, html);
  }
  const THREE = three(), save = fs.readFileSync(path.join(__dirname, 'save-prints.json'), 'utf8');
  const res = {}, falhas = [], navegadores = [];
  const abreNav = async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); navegadores.push(b); return b; };

  // 1) peso de cada tela
  const medeTelas = async (nomePerfil, perfil) => {
    const browser = await abreNav(), { ctx, p, cdp, erros } = await abrir(browser, arquivo, THREE, perfil, save);
    for (const [tela, acao, espera = 20] of TELAS) {
      await p.evaluate(() => fecharTudo());
      if (acao) await p.evaluate(acao);
      await andar(p, espera);
      const ms = await cpuPorQuadro(p, cdp, 60);
      await andar(p, 1); // um quadro desenhado depois da medida
      const c = await p.evaluate(contar);
      c.msQuadro = ms; res[nomePerfil].telas[tela] = c; console.log(`  ${nomePerfil} ${tela}: ${c.desenhos} desenhos, ${ms} ms/quadro`);
      if (tela === 'horda') await p.evaluate(() => __sim('() => { endHorde(false); }'));
      if (tela === 'noite') await p.evaluate(() => __sim('() => { toDay(); }'));
    }
    if (erros.length) falhas.push(`${nomePerfil}: erro no jogo: ${erros[0]}`);
    await ctx.close();
    { // limites: mediana e pico dos desenhos entre as telas, pico de triângulos, memória de vídeo
      const T = Object.values(res[nomePerfil].telas), L = metas.limites[nomePerfil], ord = T.map(c => c.desenhos).sort((a, b) => a - b);
      const R = res[nomePerfil].resumo = { desenhos_mediana: ord[ord.length >> 1], desenhos_pico: ord.at(-1), triangulos_pico: Math.max(...T.map(c => c.triangulos)), geometrias: Math.max(...T.map(c => c.geometrias)), texturas: Math.max(...T.map(c => c.texturas)) };
      for (const k in L) if (R[k] > L[k]) falhas.push(`${nomePerfil}: ${k.replace('_', ' ')} ${R[k]} passou do limite ${L[k]}`);
    }
  };
  // 2) checagem de memória (memcheck): 3 voltas por tudo, numa página nova
  const medeMemoria = async (nomePerfil, perfil) => {
    // tela pequena: a memória não depende do tamanho da tela, e desenhar fica rápido
    const browser = await abreNav(), s = await abrir(browser, arquivo, THREE, { ctx: { ...perfil.ctx, viewport: { width: 480, height: 320 }, deviceScaleFactor: 1 }, cpu: 1 }, save);
    const voltas = [];
    await andar(s.p, 30); voltas.push(await s.p.evaluate(contar)); // antes de tudo
    for (let v = 0; v < NV; v++) {
      for (const [acao, q] of VOLTA) { await s.p.evaluate(acao); await andar(s.p, q); }
      await s.p.evaluate(() => fecharTudo()); await andar(s.p, 60);
      voltas.push(await s.p.evaluate(contar)); console.log(`  ${nomePerfil} memória, volta ${v + 1}: ${voltas.at(-1).geometrias} geometrias, ${voltas.at(-1).texturas} texturas`);
    }
    if (s.erros.length) falhas.push(`${nomePerfil}: erro no jogo durante a checagem de memória: ${s.erros[0]}`);
    await s.ctx.close();
    const M = metas.memoria, cresc = k => voltas[NV][k] - voltas[1][k]; // da 1ª para a última volta (a 1ª pode carregar coisas pela primeira vez)
    const origens = Object.entries(voltas[NV].fora).map(([k, n]) => [k, n - (voltas[1].fora[k] || 0)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    const soma = (v, tipo) => Object.entries(v.fora).filter(([k]) => k.startsWith(tipo)).reduce((a, [, n]) => a + n, 0);
    voltas.forEach(v => { v.geoSobra = soma(v, 'geometria'); v.texSobra = soma(v, 'textura'); delete v.fora; });
    res[nomePerfil].memoria = { origensQueCresceram: origens.slice(0, 8), voltas, crescimento: { geometrias: cresc('geometrias'), texturas: cresc('texturas'), objetos: cresc('objetos') } };
    for (const k of ['geometrias', 'texturas', 'objetos']) { const pv = cresc(k) / Math.max(1, NV - 1), lim = M['crescer_' + k + '_por_volta'];
      if (pv > lim) falhas.push(`${nomePerfil}: ${k} cresceram ${pv.toFixed(1)} por volta (limite ${lim}): algo é criado e nunca jogado fora`); }
    const ult = voltas[NV];
    if (ult.geoSobra > M.sobra_geometrias) falhas.push(`${nomePerfil}: ${ult.geoSobra} geometrias na memória de vídeo fora da cena (limite ${M.sobra_geometrias})`);
    if (ult.texSobra > M.sobra_texturas) falhas.push(`${nomePerfil}: ${ult.texSobra} texturas na memória de vídeo fora da cena (limite ${M.sobra_texturas})`);
  };
  await Promise.all(Object.entries(PERFIS).flatMap(([n, perfil]) => { res[n] = { telas: {} }; return [soMemoria ? null : medeTelas(n, perfil), medeMemoria(n, perfil)]; }));
  await Promise.all(navegadores.map(b => b.close()));
  fs.writeFileSync(path.join(OUT, 'resultado.json'), JSON.stringify(res, null, 1));

  for (const [perfil, r] of Object.entries(res)) {
    console.log(`\n${perfil === 'pc' ? 'PC 1366×768' : 'Celular 390×844, processador 4× mais lento'}`);
    console.log('tela              desenhos  triângulos  geometrias  texturas  ms/quadro');
    if (r.resumo) console.log(`resumo: desenhos mediana ${r.resumo.desenhos_mediana} e pico ${r.resumo.desenhos_pico}, triângulos pico ${r.resumo.triangulos_pico}`);
    for (const [t, c] of Object.entries(r.telas)) console.log(`${t.padEnd(16)}  ${String(c.desenhos).padStart(8)}  ${String(c.triangulos).padStart(10)}  ${String(c.geometrias).padStart(10)}  ${String(c.texturas).padStart(8)}  ${String(c.msQuadro).padStart(9)}`);
    const v = r.memoria.voltas;
    for (const [k, n] of r.memoria.origensQueCresceram) console.log(`  +${n} ${k.replace(': ', ' fora da cena, criada em: ')}`);
    console.log(`memória: geometrias ${v.map(x => x.geometrias).join(' → ')}, texturas ${v.map(x => x.texturas).join(' → ')}, objetos ${v.map(x => x.objetos).join(' → ')}; fora da cena: ${v.at(-1).geoSobra} geometrias, ${v.at(-1).texSobra} texturas`);
  }
  if (soMedir) process.exit(0);
  if (falhas.length) { console.log('\nFALHOU:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('\nPASSOU: desempenho e memória dentro dos limites.');
})().catch(e => { console.error(e); process.exit(1); });
