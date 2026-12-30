// Teste dos toques na torre: vários dedos, zoom com dois dedos, giro com um dedo, limite de 20 por segundo e
// nenhum aviso rápido ao pegar peixe, cometa ou meteoro. Usa toques de verdade do navegador (tela de celular).
// Uso: node testes/toques.js      Sai com erro se algo falhar. Leva menos de 1 minuto. Fotos em testes/toques/.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '..'), CACHE = path.join(__dirname, '.cache'), OUT = path.join(__dirname, 'toques');

function three() {
  const f = path.join(CACHE, 'package/build/three.min.js');
  if (!fs.existsSync(f)) { fs.mkdirSync(CACHE, { recursive: true }); execFileSync('npm', ['pack', 'three@0.149.0', '--silent'], { cwd: CACHE }); execFileSync('tar', ['xzf', 'three-0.149.0.tgz'], { cwd: CACHE }); }
  return fs.readFileSync(f, 'utf8');
}

(async () => {
  fs.mkdirSync(CACHE, { recursive: true }); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
  const copia = path.join(CACHE, 'toques.html'); execFileSync('python3', [path.join(RAIZ, 'build.py'), '--teste', copia], { stdio: 'ignore' });
  const THREE = three(), save = fs.readFileSync(path.join(__dirname, 'save-prints.json'), 'utf8');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const p = await ctx.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('**/three.min.js', r => r.fulfill({ body: THREE, contentType: 'application/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.addInitScript(() => { window.__fotosJa = true; }); // as fotos das abas saem de uma vez, sem pausas
  await p.addInitScript(save => { const s = JSON.parse(save); s.lastSave = s.lastGift = s.started = Date.now(); localStorage.setItem('torre-das-runas-v1', JSON.stringify(s)); localStorage.setItem('torre-som', '0'); }, save);
  await p.goto('file://' + copia, { timeout: 120000 }); await p.waitForFunction(() => window.__booted && window.__artes !== 0 && window.__sim, null, { timeout: 120000, polling: 200 });
  const jogo = src => p.evaluate(s => window.__sim(s), `() => { ${src} }`);
  // relógio dos toques na mão do teste (o robô desenha o 3D devagar, então o tempo de verdade não serve para contar)
  // sem telas por cima e, fora das fotos, sem desenhar o 3D (deixa o teste rápido)
  await p.addStyleTag({ content: '#treeView,#giftView,#awayView,#introUi,#openView{display:none!important}' });
  await jogo(`const rd = renderer.render.bind(renderer); window.__desenha = false; renderer.render = (s, c) => { if (window.__desenha) rd(s, c); else { s.updateMatrixWorld(); c.updateMatrixWorld(); } };
    petHit = () => false; // a raposa passeia pela tela e pegaria alguns toques
    S.pet.xp = 1e7; $('toast').innerHTML = '';
    const real = performance.now.bind(performance); let extra = 0, preso = null; performance.now = () => preso === null ? real() + extra : preso;
    window.__relogio = { prende() { preso = real() + extra; }, anda(ms) { preso += ms; }, solta() { extra = preso - real(); preso = null; } };
    CYC.phase = 'day'; CYC.left = 9999; nextComet = Infinity;`);
  const cdp = await ctx.newCDPSession(p);
  const ev = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const est = () => jogo(`return { n: S.totalClicks, z: camZoomT, yaw: camYaw, avisos: document.querySelectorAll('#toast .tst').length, preso: touches.size, drag: !!dragState };`);
  const limpa = () => jogo(`$('toast').innerHTML = ''; __relogio.prende(); __relogio.anda(1500); __relogio.solta();`);
  const A = [130, 330], B = [200, 300], C = [265, 340];
  const foto = async nome => { await p.evaluate(() => new Promise(ok => { window.__desenha = true; requestAnimationFrame(() => requestAnimationFrame(() => { window.__desenha = false; ok(); })); })); await p.screenshot({ path: path.join(OUT, nome + '.png') }); };
  let falhas = 0; const confere = (nome, ok, det) => { console.log((ok ? 'ok    ' : 'FALHOU ') + nome + (det === undefined ? '' : ': ' + det)); if (!ok) falhas++; };
  let a, d;

  a = await est(); await ev('touchStart', [A]); await ev('touchEnd', []); d = await est(); confere('1 dedo conta 1 toque', d.n - a.n === 1, d.n - a.n);
  await limpa(); a = await est(); await ev('touchStart', [A, B]); await ev('touchEnd', []); d = await est(); confere('2 dedos juntos contam 2', d.n - a.n === 2, d.n - a.n);
  await limpa(); a = await est(); await ev('touchStart', [A, B, C]); await ev('touchEnd', []); d = await est(); confere('3 dedos juntos contam 3, sem mexer no zoom', d.n - a.n === 3 && d.z === a.z, d.n - a.n);
  await limpa(); a = await est(); await ev('touchStart', [A]); await ev('touchStart', [A, B]); await ev('touchEnd', [A]); await ev('touchEnd', []); d = await est(); confere('dedos que se cruzam (um encosta antes do outro sair) contam 2', d.n - a.n === 2, d.n - a.n);
  await limpa(); a = await est(); await ev('touchStart', [A, B, C]); await ev('touchMove', [[134, 334], [196, 303], [268, 336]]); await ev('touchEnd', []); d = await est(); confere('dedos que tremem um pouco ainda contam 3', d.n - a.n === 3 && d.z === a.z, d.n - a.n);

  for (const [nome, passo] of [['abrir', 10], ['fechar', -5]]) {
    await limpa(); a = await est(); await ev('touchStart', [A, C]); for (let i = 1; i <= 8; i++) await ev('touchMove', [[A[0] - i * passo, A[1]], [C[0] + i * passo, C[1]]]); await ev('touchEnd', []); d = await est();
    confere(`${nome} dois dedos muda o zoom e não conta toque`, d.n === a.n && (passo > 0 ? d.z < a.z : d.z > a.z), `${a.z.toFixed(2)} -> ${d.z.toFixed(2)}`);
  }
  await limpa(); a = await est(); await ev('touchStart', [A]); for (let i = 1; i <= 6; i++) await ev('touchMove', [[A[0] + i * 15, A[1]]]); await ev('touchEnd', []); d = await est();
  confere('arrastar um dedo gira a câmera e não conta toque', d.n === a.n && a.yaw - d.yaw > 0.4, (a.yaw - d.yaw).toFixed(2));
  confere('nenhum dedo fica preso', d.preso === 0 && !d.drag);

  const rajada = async n => { const x = (await est()).n; for (let i = 0; i < n; i++) { await ev('touchStart', [A, B, C]); await ev('touchEnd', []); } return (await est()).n - x; };
  await limpa(); await jogo('__relogio.prende(); __relogio.anda(1500);');
  const r1 = await rajada(10); await jogo('__relogio.anda(990);'); const r2 = await rajada(3); await jogo('__relogio.anda(20);'); const r3 = await rajada(10); await jogo('__relogio.solta();');
  confere('limite de 20 por segundo (30 toques no mesmo segundo, depois mais 30 no seguinte)', r1 === 20 && r2 === 0 && r3 === 20, [r1, r2, r3].join(' / '));

  // avisos rápidos: pesca toda espécie (1ª vez e meta de 10), cometa nos dois prêmios e meteoro
  await limpa();
  const peixes = await jogo(`const out = []; for (const f of FISH) for (const n of [0, 9]) { S.fish[f.id] = n; const m = S.mana; POND.sp = f; POND.caught = false; POND.jump = 0.5; POND.fish.visible = true; const s = toScreen(POND.fish.position); const ok = fishHit(s.x, s.y); out.push(ok && S.fish[f.id] > n && S.mana > m); } return out;`);
  d = await est(); confere('peixe: ganho e diário contam, sem aviso', peixes.every(Boolean) && d.avisos === 0, `${peixes.length} pescas, ${d.avisos} avisos`);
  await foto('peixe');
  await jogo(`const R = Math.random; for (const r of [0.1, 0.9]) { if (comet) { comet.el.remove(); comet = null; } spawnComet(); comet.x = 195; comet.y = 260; Math.random = () => r; catchComet(); Math.random = R; }`);
  d = await est(); confere('cometa: sem aviso', d.avisos === 0, d.avisos); await foto('cometa');
  const met = await jogo(`if (!METEO.g) meteoBuild(); METEO.g.position.set(0, 8, 0); const n = S.meteors || 0; meteoBreak(); return S.meteors === n + 1;`);
  d = await est(); confere('meteoro quebrado: sem aviso', met && d.avisos === 0, d.avisos); await foto('meteoro');
  confere('nenhum erro no console', !erros.length, erros.join(' | ') || undefined);
  await b.close();
  if (falhas) { console.log(`ERRO: ${falhas} falha(s) nos toques`); process.exit(1); }
  console.log('ok: toques');
})();
