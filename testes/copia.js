// Cópia de segurança: guardar (código e arquivo), restaurar, voltar ao anterior e recusar códigos ruins.
// Uso: node testes/copia.js [--fotos PASTA]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '..'), CACHE = path.join(__dirname, '.cache'), KEY = 'torre-das-runas-v1';
const fi = process.argv.indexOf('--fotos'), FOTOS = fi > 0 ? process.argv[fi + 1] : null;
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHOU ') + t); if (!c) falhas++; };
function three() {
  const f = path.join(CACHE, 'package/build/three.min.js');
  if (!fs.existsSync(f)) { fs.mkdirSync(CACHE, { recursive: true }); execFileSync('npm', ['pack', 'three@0.149.0', '--silent'], { cwd: CACHE }); execFileSync('tar', ['xzf', 'three-0.149.0.tgz'], { cwd: CACHE }); }
  return fs.readFileSync(f, 'utf8');
}
(async () => {
  const copia = path.join(CACHE, 'jogo-copia.html'); fs.mkdirSync(CACHE, { recursive: true });
  execFileSync('python3', [path.join(RAIZ, 'build.py'), '--teste', copia], { stdio: 'ignore' });
  const THREE = three(), save = JSON.parse(fs.readFileSync(path.join(__dirname, 'save-prints.json'), 'utf8'));
  save.pet = Object.assign(save.pet || {}, { name: "Açaí D'Ávila" });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const abrir = async (sv, opts = {}) => { // cada contexto é um aparelho diferente
    const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, locale: 'pt-BR', acceptDownloads: true, ...opts }), p = await ctx.newPage();
    p.erros = []; p.on('pageerror', e => p.erros.push(e.message));
    await p.route('**/three.min.js', r => r.fulfill({ body: THREE, contentType: 'application/javascript' }));
    // fora do modo --fotos ninguém olha a torre: o jogo roda igual, só não pinta os pixels do 3D (o passo lento sem placa de vídeo)
    await p.addInitScript(() => { window.__fotosJa = true; }); // as fotos das abas saem de uma vez, sem pausas
    if (!FOTOS) await p.addInitScript(() => { const G = WebGL2RenderingContext.prototype; for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) G[f] = () => {}; });
    await p.addInitScript(([k, s]) => { // sem área de transferência nem tela de compartilhar: testa o caminho reserva
      if (!localStorage.getItem('ja')) { localStorage.setItem('ja', '1'); localStorage.setItem('torre-som', '0'); if (s) { s.lastSave = Date.now(); localStorage.setItem(k, JSON.stringify(s)); } }
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { if (window.__semCopia) return Promise.reject(1); window.__copiado = t; return Promise.resolve(); } } });
      Object.defineProperty(navigator, 'canShare', { value: undefined });
    }, [KEY, sv]);
    await p.goto('file://' + copia, { timeout: 120000 }); await pronto(p); return p;
  };
  const pronto = async p => { await p.waitForFunction(() => window.__booted && window.__artes !== 0 && window.__sim, null, { timeout: 120000, polling: 200 }); await p.evaluate(() => { ['openView', 'giftView', 'awayView'].forEach(i => { const e = document.getElementById(i); if (e) e.hidden = true; }); __sim('() => { if (THREEOK) { renderer.render(scene, camera); renderer.render = () => {}; } }'); }); }; // desenha uma vez e para: o 3D no robô é lento
  const clicar = (p, id) => p.evaluate(i => document.getElementById(i).click(), id);
  const estado = p => p.evaluate(() => __sim('() => JSON.stringify({ r: S.runes, a: S.awakenings, g: S.gens.dragao, u: Object.keys(S.upgrades).length, e: Object.keys(S.ench).length, n: S.pet.name })'));
  const recarrega = async p => { const t = await p.evaluate(() => performance.timeOrigin); await clicar(p, 'bkGo'); await p.waitForFunction(x => performance.timeOrigin !== x && window.__booted && window.__artes !== 0, t, { timeout: 120000 }); await pronto(p); }; // espera a página nova de verdade
  const colar = async (p, t) => { await p.fill('#bkIn', t); return p.evaluate(() => ({ err: bkErr.textContent, prev: !bkPrev.hidden })); };

  const A = await abrir(save), eA = await estado(A);
  await clicar(A, 'bkOpen'); await clicar(A, 'bkCopy'); await A.waitForFunction(() => window.__copiado);
  const cod = await A.evaluate(() => window.__copiado); ok(/^TORRE1\.[0-9a-f]{8}\.[\w-]+$/.test(cod), `código copiado (${cod.length} letras)`);
  const [dl] = await Promise.all([A.waitForEvent('download'), clicar(A, 'bkFile')]); const arq = path.join(CACHE, 'copia.txt'); await dl.saveAs(arq);
  ok(/^torre-das-runas-\d{4}-\d\d-\d\d\.txt$/.test(dl.suggestedFilename()) && fs.readFileSync(arq, 'utf8').startsWith('TORRE1.'), 'arquivo baixado: ' + dl.suggestedFilename());
  await A.evaluate(() => { window.__semCopia = true; }); await clicar(A, 'bkCopy'); await A.waitForFunction(() => !bkCode.hidden);
  ok(await A.evaluate(() => bkCode.value.startsWith('TORRE1.')), 'sem área de transferência, o código aparece para copiar à mão');

  const B = await abrir(null), eB = await estado(B); await clicar(B, 'bkOpen');
  ok(await B.evaluate(() => bkUndo.hidden), 'aparelho novo: sem botão de voltar ao anterior');
  for (const [n, t] of [['texto qualquer', 'oi'], ['só o começo', 'TORRE1.'], ['cortado', cod.slice(0, -40)], ['letra trocada', cod.slice(0, 200) + (cod[200] === 'A' ? 'B' : 'A') + cod.slice(201)],
    ['sem progresso', await B.evaluate(() => __sim(`() => bkpCode('{"a":1}')`))], ['null', await B.evaluate(() => __sim(`() => bkpCode('null')`))]]) { const r = await colar(B, t); ok(r.err && !r.prev, `recusa ${n}: ${r.err}`); }
  const partido = 'Minha cópia: ' + cod.match(/.{1,500}/g).join('\n '); let r = await colar(B, partido); ok(!r.err && r.prev, 'aceita código com quebras de linha e espaços');
  await recarrega(B); ok(await estado(B) === eA, 'código restaurado em aparelho novo: ' + await estado(B));
  await B.evaluate(() => __sim('() => save()')); ok(await estado(B) === eA && await B.evaluate(k => JSON.parse(localStorage.getItem(k)).runes, KEY) === save.runes, 'o progresso restaurado continua salvo');
  await clicar(B, 'bkOpen'); await clicar(B, 'bkUndo'); await recarrega(B); ok(await estado(B) === eB, 'voltou ao progresso anterior');
  await clicar(B, 'bkOpen'); await B.setInputFiles('#bkUp', arq); await B.waitForFunction(() => !bkPrev.hidden); await recarrega(B); { const e = await estado(B); ok(e === eA, 'arquivo restaurado' + (e === eA ? '' : `: ${e} em vez de ${eA}`)); }

  const mau = await B.evaluate(() => __sim(`() => { const d = JSON.parse(JSON.stringify(S)); d.pet.name = '<img src=x onerror=window.__xss=1>'; d.upgrades = 7; d.wave = 'x'; d.pet.exp = null; return bkpCode(JSON.stringify(d)); }`));
  await clicar(B, 'bkOpen'); await colar(B, mau); await recarrega(B); await B.evaluate(() => { document.querySelector('.tabs button[data-tab="pet"]').click(); }); await B.waitForTimeout(1500);
  ok(await B.evaluate(() => !window.__xss && !document.querySelector('img[src="x"]') && __sim('() => !/[<>]/.test(S.pet.name) && typeof S.wave === "number" && Number.isFinite(mps())')), 'código malicioso não roda nada e o jogo abre');
  await B.evaluate(() => __sim(`() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === BKP.ANTES) throw new Error('cheio'); return o.call(this, k, v); }; }`));
  const antes = await estado(B); await clicar(B, 'bkOpen'); await colar(B, cod); await clicar(B, 'bkGo'); ok(await B.evaluate(() => /sem espaço/.test(bkErr.textContent)) && await estado(B) === antes, 'aparelho sem espaço: avisa e não muda nada');
  ok(!A.erros.length && !B.erros.length, 'sem erros no jogo ' + [...A.erros, ...B.erros].slice(0, 3).join(' | '));

  await A.context().close(); await B.context().close();
  if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true });
    for (const [n, o] of [['pc', {}], ['celular', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ['deitado', { viewport: { width: 740, height: 360 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
      const p = await abrir(save, o); await clicar(p, 'sndBtn'); await p.evaluate(() => bkOpen.scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); await p.screenshot({ path: `${FOTOS}/${n}-1-config.png` });
      await p.evaluate(() => localStorage.setItem('torre-das-runas-antes', localStorage.getItem('torre-das-runas-v1'))); await clicar(p, 'bkOpen'); await p.waitForTimeout(900); await p.screenshot({ path: `${FOTOS}/${n}-2-abrir.png` });
      await colar(p, 'TORRE1.abc'); await p.screenshot({ path: `${FOTOS}/${n}-3-erro.png` });
      await colar(p, cod); await p.waitForTimeout(300); await p.screenshot({ path: `${FOTOS}/${n}-4-previa.png` }); await p.context().close(); } }
  await b.close(); if (falhas) { console.log(falhas + ' falha(s)'); process.exit(1); } console.log('Cópia de segurança funcionando.');
})().catch(e => { console.error(e); process.exit(1); });
