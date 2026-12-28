// Festas do ano (v286): abre o jogo na data de cada festa, joga a atividade até o fim com toques de verdade na cena,
// confere a contagem, os prêmios, o cartão e a limpeza quando a festa acaba. Também confere as datas de 2026 a 2040.
// Uso: node testes/festas.js [festa]     Prints em testes/festas/ (celular e PC). Três festas rodam ao mesmo tempo.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '..'), CACHE = path.join(__dirname, '.cache'), OUT = path.join(__dirname, 'festas');
const DIAS = { carnaval: '2027-02-06', pascoa: '2027-03-27', saojoao: '2027-06-23', bruxas: '2027-10-30', natal: '2026-12-20', nenhuma: '2027-08-10' };
const TELA = { pc: { viewport: { width: 1366, height: 768 } }, celular: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };
function three() {
  const f = path.join(CACHE, 'package/build/three.min.js');
  if (!fs.existsSync(f)) { fs.mkdirSync(CACHE, { recursive: true }); execFileSync('npm', ['pack', 'three@0.149.0', '--silent'], { cwd: CACHE }); execFileSync('tar', ['xzf', 'three-0.149.0.tgz'], { cwd: CACHE }); }
  return fs.readFileSync(f, 'utf8');
}
const falhas = [], ok = (c, m) => { if (!c) { falhas.push(m); console.log('  ERRO ' + m); } };
async function abrir(browser, arquivo, T3, dia, tela) {
  const ctx = await browser.newContext({ ...TELA[tela], deviceScaleFactor: 1, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' }), p = await ctx.newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) erros.push(m.text().slice(0, 300)); });
  await p.route('**/three.min.js', r => r.fulfill({ body: T3, contentType: 'application/javascript' })); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const hora = Date.parse(dia + 'T15:00:00Z'), s = JSON.parse(fs.readFileSync(path.join(__dirname, 'save-prints.json'), 'utf8')); s.lastSave = s.lastGift = s.started = hora; s.castle = 5; delete s.fest; delete s.xmas;
  await p.addInitScript(() => { window.__fotosJa = true; }); // as fotos das abas saem de uma vez, sem pausas
  await p.addInitScript(([s, hora]) => { // o relógio e os quadros só andam quando o teste manda; __des(false) pula o desenho, que é lento sem placa de vídeo
    localStorage.setItem('torre-das-runas-v1', s); localStorage.setItem('torre-som', '0'); localStorage.setItem('torre-gfx', JSON.stringify({ auto: false }));
    let T = 1000, q = []; const RD = Date; window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(hora + T); } static now() { return hora + T; } }; performance.now = () => T;
    window.requestAnimationFrame = f => { q.push(f); return q.length; }; window.__pula = ms => { T += ms; };
    window.__anda = n => { for (let i = 0; i < n; i++) { T += 100; const c = q; q = []; c.forEach(f => f(T)); } };
  }, [JSON.stringify(s), hora]);
  await p.goto('file://' + arquivo, { timeout: 120000 }); await p.waitForFunction(() => window.__booted && window.__artes !== 0 && window.__sim, null, { timeout: 120000, polling: 200 });
  await p.evaluate(() => { const r = __t3.renderer(); r.__r = r.render; window.__des = on => { r.render = on ? r.__r : () => {}; }; __des(false); __sim('() => { INTRO.on = false; OPEN.on = false; S.intro = 1; S.gift.last = dayStr(); }'); ['openView', 'giftView', 'awayView', 'introUi'].forEach(i => { const e = document.getElementById(i); if (e) e.hidden = true; }); __anda(12); });
  return { p, ctx, erros };
}
const foto = async (p, nome) => { await p.evaluate(() => { document.getElementById('toast').innerHTML = ''; __des(true); __anda(1); __des(false); }); await p.screenshot({ path: path.join(OUT, nome + '.png'), animations: 'disabled' }); };
// roda dentro do jogo: joga a festa até completar a meta, tocando na cena
function jogar(id) {
  const F = festaDe(id), log = { voltas: 0, erro: '' }; camPitch = 0.5; const mira = p => { camYaw = Math.atan2(p.x, p.z); lastDrag = Date.now(); __anda(1); const s = toScreen(p); return s; };
  CYC.phase = 'day'; CYC.left = 1e6; DUEL.next = 1e6;
  while (festaN(id) < F.meta && log.voltas++ < 600) { __pula(1000);
    if (id === 'natal') { if (!XMAS.drop || !XMAS.drop.visible) { XMAS.next = 0; __anda(8); continue; } const s = mira(XMAS.drop.position); handleClick(s.x, s.y); continue; }
    if (id === 'saojoao') { if (FEST.arde > 0) { FEST.arde = 0; FEST.calor = 0; __anda(80); } const s = mira(FEST.g.position.clone().setY(FEST.g.position.y + 3)); handleClick(s.x, s.y); continue; }
    if (FEST.itens.every(i => !i.on)) { FEST.next = 0; __anda(18); }
    const I = FEST.itens.find(i => i.on && i.g.visible); if (!I) { __anda(3); continue; }
    const s = id === 'carnaval' ? toScreen(I.g.position) : mira(I.g.position); handleClick(s.x, s.y); }
  __anda(30); return { n: festaN(id), voltas: log.voltas, chao: FEST.itens.map(i => +i.p.length().toFixed(1)), mage: !!S.skins.own['mage:' + festaPremios(id).mage.id], hat: !!S.skins.own['hat:' + festaPremios(id).hat.id], bonus: festaMult() };
}
async function festa(browser, arquivo, T3, id) {
  const t0 = Date.now(), { p, ctx, erros } = await abrir(browser, arquivo, T3, DIAS[id], 'pc'), sim = f => p.evaluate(f => __sim(f), f);
  if (id === 'nenhuma') {
    ok(await sim('() => festaAgora() === "" && !FEST.g && !FEST.wall && festaMult() === 1'), 'fora das datas não pode haver festa');
    await sim('() => { cardOpen("lib", "fest"); }'); ok(await sim('() => document.querySelectorAll("#festBox .festrow").length === 5'), 'fora das datas o cartão lista as 5 festas');
  } else {
    ok(await sim('() => festaAgora()') === id, `${id}: não reconheceu a data`);
    const antes = await sim(`() => { __anda(260); return { on: FEST.itens.filter(i => i.on).length, ovos: FEST.itens.map(i => +Math.hypot(i.p.x, i.p.z).toFixed(1)) }; }`);
    if (!['natal', 'saojoao'].includes(id)) ok(antes.on > 0, `${id}: nada apareceu para pegar`);
    if (id === 'saojoao') await sim('() => { FEST.calor = 1; FEST.arde = 150; }'); if (id === 'saojoao' || id === 'bruxas') await sim('() => { CYC.phase = "night"; CYC.left = QUIET_NIGHT; CYC.night = 1; }');
    await sim('() => { camYaw = XMAS_POS.a + 2.45; camPitch = 0.5; camZoom = camZoomT = 1.1; lastDrag = Date.now(); }'); await foto(p, id + '-pc');
    if (antes.on) { // o que se pega, na distância normal da câmera
      await sim(`() => { FEST.itens.forEach(i => i.on = false); FEST.next = 0; camPitch = 0.6; camZoom = camZoomT = 0.8; __anda(1); __anda(${id === 'carnaval' ? 50 : 25}); if ('${id}' !== 'carnaval') { const p = FEST.itens[1].g.position; camYaw = Math.atan2(p.x, p.z) + 2.5; } lastDrag = Date.now(); }`); await foto(p, id + '-atividade'); }
    await sim('() => { toDay(); CYC.night = 0; }'); if (id === 'carnaval') await sim('() => { FEST.itens.forEach(i => i.on = false); FEST.next = 0; __anda(1); }');
    const r = await sim(`() => { ${jogar}\n return jogar('${id}'); }`), meta = await sim(`() => festaDe('${id}').meta`);
    ok(r.n === meta, `${id}: parou em ${r.n} de ${meta}`); ok(r.mage && r.hat, `${id}: prêmios não liberados`); if (id !== 'natal') ok(Math.abs(r.bonus - 1.1) < 1e-9, `${id}: bônus ${r.bonus}`);
    // prêmios vestidos, com o mago de perto
    await sim(`() => { const P = festaPremios('${id}'); wearSkin('mage', P.mage.id); wearSkin('hat', P.hat.id); __anda(6); camPitch = 0.12; camZoom = camZoomT = 0.3; lastDrag = Date.now(); }`); await foto(p, id + '-premios');
    // o visual volta ao normal ao trocar de manto
    const v = await sim(`() => { const n = () => { let k = 0; mage.traverse(() => k++); return k; }, a = n(); wearSkin('mage', 'classico'); const b = n(); wearSkin('mage', '${await sim(`() => festaPremios('${id}').mage.id`)}'); wearSkin('mage', 'classico'); return { a, b, c: n(), mapa: mage.userData.mats.robeM.map === MANTO.map }; }`);
    ok(v.b < v.a && v.b === v.c && v.mapa, `${id}: o manto não saiu por inteiro (${JSON.stringify(v)})`);
    await sim('() => { camZoom = camZoomT = 0.8; }');
    if (id === 'bruxas') { await sim('() => { startHorde(); __anda(14); }'); ok(await sim('() => FBAT.fant === true && H_.enemies.length > 0'), 'bruxas: a horda não veio fantasiada'); await foto(p, 'bruxas-horda'); await sim('() => { endHorde(false); __anda(40); }'); }
    await sim('() => { const k = fresh({ fest: S.fest }); if (!k.fest) throw new Error("fest"); }');
    if (id !== 'natal') { // acabou a festa: tudo sai da cena, os prêmios ficam
      const f = await sim(`() => { let a = 0; FEST.force = ''; const real = Date.now; const d = 40 * 864e5; __pula(d); FEST.c.t = 0; __anda(4); return { g: !FEST.g && !FEST.wall && !FEST.itens.length && !FEST.baloes, own: !!S.skins.own['mage:' + festaPremios('${id}').mage.id], fant: !!FBAT.fant, b: festaMult() }; }`);
      ok(f.g && f.own && !f.fant && f.b === 1, `${id}: não limpou depois da festa ${JSON.stringify(f)}`);
    }
  }
  ok(!erros.length, `${id}: erro no jogo: ${erros[0]}`); await ctx.close();
  // celular
  const m = await abrir(browser, arquivo, T3, DIAS[id], 'celular');
  await m.p.evaluate(() => { __sim('() => { __anda(240); camYaw = XMAS_POS.a + 2.6; camPitch = 0.6; camZoom = camZoomT = 1.2; lastDrag = Date.now(); }'); }); if (id !== 'nenhuma') await foto(m.p, id + '-celular');
  await m.p.evaluate(() => { document.querySelector('.tabs button[data-tab="lib"]').click(); __sim('() => { cardOpen("lib", null); }'); __anda(6); }); if (id === 'nenhuma' || id === 'carnaval') await foto(m.p, id + '-atividades');
  await m.p.evaluate(() => { __sim('() => { cardOpen("lib", "fest"); }'); __anda(6); }); await foto(m.p, id + '-cartao');
  ok(await m.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${id}: tela do celular estourou para o lado`); ok(!m.erros.length, `${id} celular: erro no jogo: ${m.erros[0]}`); await m.ctx.close();
  console.log(`${id}: conferido em ${Math.round((Date.now() - t0) / 1000)} s`);
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const arquivo = path.join(CACHE, 'jogo-festas.html'); execFileSync('python3', [path.join(RAIZ, 'build.py'), '--teste', arquivo], { stdio: 'ignore' });
  const T3 = three(), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), so = process.argv[2];
  if (!so) { // datas: a Páscoa de anos conhecidos e nenhuma festa por cima da outra
    const { p, ctx } = await abrir(browser, arquivo, T3, DIAS.nenhuma, 'pc');
    const d = await p.evaluate(() => __sim(`() => { const f = d => (d.getMonth() + 1) + '/' + d.getDate(), P = {}; for (const y of [2026, 2027, 2028, 2030, 2038]) P[y] = f(pascoaDia(y)); let cruza = 0, L = []; for (let y = 2026; y <= 2040; y++) for (const F of FESTAS) L.push(festaDatas(F.id, y)); L.sort((a, b) => a[0] - b[0]); for (let i = 1; i < L.length; i++) if (L[i][0] <= L[i - 1][1]) cruza++; return { P, cruza, c: festaDatas('carnaval', 2027).map(f), p: festaDatas('pascoa', 2027).map(f) }; }`));
    ok(JSON.stringify(d.P) === JSON.stringify({ 2026: '4/5', 2027: '3/28', 2028: '4/16', 2030: '4/21', 2038: '4/25' }), 'datas da Páscoa erradas ' + JSON.stringify(d.P)); ok(!d.cruza, `${d.cruza} festas se cruzam`); ok(d.c.join() === '1/30,2/10' && d.p.join() === '3/21,3/31', 'datas de 2027 erradas ' + JSON.stringify(d)); await ctx.close();
  }
  // três de cada vez: as seis juntas disputam o processador e demoram mais
  const fila = Object.keys(DIAS).filter(i => !so || i === so);
  await Promise.all([1, 2, 3].map(async () => { for (let id; (id = fila.shift());) await festa(browser, arquivo, T3, id).catch(e => { falhas.push(`${id}: ${e.message.slice(0, 400)}`); }); }));
  await browser.close(); if (falhas.length) { console.log('\nFALHOU:\n- ' + falhas.join('\n- ')); process.exit(1); } console.log('\nPASSOU: festas do ano.');
})().catch(e => { console.error(e); process.exit(1); });
