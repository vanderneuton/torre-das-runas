// Reino Vivo (v287): restaura e faz crescer os 3 vilarejos, recebe carroças, atende pedidos, usa as flechas na horda e confere
// que nada volta atrás no Despertar. Uso: node testes/reino.js     Prints em testes/reino/ (celular e PC).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '..'), CACHE = path.join(__dirname, '.cache'), OUT = path.join(__dirname, 'reino');
const TELA = { pc: { viewport: { width: 1366, height: 768 } }, celular: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };
function three() {
  const f = path.join(CACHE, 'package/build/three.min.js');
  if (!fs.existsSync(f)) { fs.mkdirSync(CACHE, { recursive: true }); execFileSync('npm', ['pack', 'three@0.149.0', '--silent'], { cwd: CACHE }); execFileSync('tar', ['xzf', 'three-0.149.0.tgz'], { cwd: CACHE }); }
  return fs.readFileSync(f, 'utf8');
}
const falhas = [], ok = (c, m) => { if (!c) { falhas.push(m); console.log('  ERRO ' + m); } };
async function abrir(browser, arquivo, T3, tela, muda = {}) {
  const ctx = await browser.newContext({ ...TELA[tela], deviceScaleFactor: 1, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' }), p = await ctx.newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) erros.push(m.text().slice(0, 300)); });
  await p.route('**/three.min.js', r => r.fulfill({ body: T3, contentType: 'application/javascript' })); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const hora = Date.parse('2027-08-10T15:00:00Z'), s = JSON.parse(fs.readFileSync(path.join(__dirname, 'save-prints.json'), 'utf8')); s.lastSave = s.lastGift = s.started = hora; s.castle = 5; delete s.reino; Object.assign(s, muda);
  await p.addInitScript(() => { window.__fotosJa = true; }); // as fotos das abas saem de uma vez, sem pausas
  await p.addInitScript(([s, hora]) => { // o relógio e os quadros só andam quando o teste manda; __des(false) pula o desenho, que é lento sem placa de vídeo
    localStorage.setItem('torre-das-runas-v1', s); localStorage.setItem('torre-som', '0'); localStorage.setItem('torre-gfx', JSON.stringify({ auto: false }));
    let T = 1000, q = []; const RD = Date; window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(hora + T); } static now() { return hora + T; } }; performance.now = () => T;
    window.requestAnimationFrame = f => { q.push(f); return q.length; }; window.__pula = ms => { T += ms; };
    window.__anda = n => { for (let i = 0; i < n; i++) { T += 100; const c = q; q = []; c.forEach(f => f(T)); } };
  }, [JSON.stringify(s), hora]);
  await p.goto('file://' + arquivo, { timeout: 120000 }); await p.waitForFunction(() => window.__booted && window.__artes !== 0 && window.__sim, null, { timeout: 120000, polling: 200 });
  await p.evaluate(() => { const r = __t3.renderer(); r.__r = r.render; window.__des = on => { r.render = on ? r.__r : () => {}; }; __des(false); __sim('() => { DUEL.next = 1e6; INTRO.on = false; OPEN.on = false; S.intro = 1; S.gift.last = dayStr(); CYC.phase = "day"; CYC.left = 1e6; }'); ['openView', 'giftView', 'awayView', 'introUi'].forEach(i => { const e = document.getElementById(i); if (e) e.hidden = true; }); __anda(12); });
  return { p, ctx, erros, sim: f => p.evaluate(f => __sim(f), f) };
}
const foto = async (p, nome) => { await p.evaluate(() => { document.getElementById('toast').innerHTML = ''; __des(true); __anda(1); __des(false); }); await p.screenshot({ path: path.join(OUT, nome + '.png'), animations: 'disabled' }); };
const RICO = '() => { S.mana = Math.max(S.mana, 1e6, (mps() + mpc()) * 1e6); }';
async function vilarejos(browser, arquivo, T3) {
  const { p, ctx, erros, sim } = await abrir(browser, arquivo, T3, 'pc');
  ok(await sim('() => fi() + 1 >= REINO_CIRC && reinoOpen()'), 'o save de teste precisa estar no Círculo 8 ou mais');
  await sim('() => { camYaw = VILA_A.moinho + Math.PI; camPitch = 0.3; camZoom = camZoomT = 1.1; __anda(3); }'); await foto(p, 'longe-0');
  await sim('() => { reinoAbre("moinho"); __anda(30); }'); await foto(p, 'moinho-0');
  ok(await sim('() => REI.foc === "moinho" && REI.fk > 0.95'), 'a câmera não foi até o vilarejo');
  // sem mana não cresce; com mana cresce até o nível 5, com pedidos entre um e outro
  await sim('() => { S.mana = 0; vilaMelhora("moinho"); }'); ok(await sim('() => vilaS("moinho").lv === 0'), 'restaurou sem mana');
  await sim(`() => { (${RICO})(); const m = S.mana, c = vilaCusto("moinho"); vilaMelhora("moinho"); if (Math.abs(m - S.mana - c) > m * 1e-9) throw new Error("preço"); __anda(8); }`); await foto(p, 'moinho-raio'); await sim('() => __anda(30)'); await foto(p, 'moinho-1');
  for (let l = 2; l <= 5; l++) { if (l === 3) { await sim('() => { vilaS("moinho").pc = 0; }'); await sim(`() => { (${RICO})(); vilaMelhora("moinho"); }`); ok(await sim('() => vilaS("moinho").lv === 2'), 'nível 3 saiu sem pedido atendido'); }
    await sim(`() => { (${RICO})(); vilaS("moinho").pc = 9; vilaMelhora("moinho"); __anda(40); }`); ok(await sim(`() => vilaS("moinho").lv === ${l} && REI.v.moinho.lv === ${l}`), `moinho não chegou ao nível ${l}`); if (l !== 4) await foto(p, 'moinho-' + l); }
  for (const id of ['forja', 'arqueiros']) { await sim(`() => { reinoFoca("${id}"); for (let i = 0; i < 5; i++) { (${RICO})(); vilaS("${id}").pc = 9; vilaMelhora("${id}"); __anda(38); if (vilaS("${id}").lv !== i + 1) throw new Error("${id} " + i); } }`); await foto(p, id + '-5'); }
  await sim('() => { CYC.phase = "night"; CYC.left = QUIET_NIGHT; CYC.night = 1; __anda(25); }'); await foto(p, 'arqueiros-noite');
  await sim('() => { toDay(); CYC.left = 1e6; CYC.night = 0; reinoSolta(); __anda(140); }'); ok(await sim('() => !REI.foc && REI.fk < 0.02'), 'a câmera não voltou para a torre');
  // carroças: chegam à muralha e entregam com um toque
  for (const id of ['moinho', 'forja', 'arqueiros']) {
    const r = await sim(`() => { S.reino.fl = 0; S.reino.sem = 0; S.pet.meals = 0; vilaS('${id}').n = 1; camYaw = VILA_A.${id}; camPitch = 0.45; camZoom = camZoomT = 1; REI.car['${id}'].st === 'fora' || (REI.car['${id}'].st = 'para'); lastDrag = Date.now(); __anda(130); lastDrag = Date.now(); const C = REI.car['${id}'], a = [S.pet.meals, S.shards, S.reino.fl]; window.__c = { st: C.st, r: Math.hypot(C.g.position.x, C.g.position.z) }; return a; }`);
    await sim(`() => { camYaw = VILA_A.${id} + Math.PI + 0.45; camPitch = 0.4; camZoom = camZoomT = 0.75; lastDrag = Date.now(); __anda(2); }`); await foto(p, 'carroca-' + id); await sim(`() => { camYaw = VILA_A.${id}; __anda(2); }`);
    const d = await sim(`() => { const C = REI.car['${id}'], s = toScreen(C.g.position.clone().setY(3)); handleClick(s.x, s.y); return { n: vilaS('${id}').n, a: [S.pet.meals, S.shards, S.reino.fl], c: window.__c, sem: S.reino.sem }; }`);
    ok(d.c.st === 'para' && d.n === 0, `${id}: a carroça não entregou no toque ${JSON.stringify(d)}`); const i = { moinho: 0, forja: 1, arqueiros: 2 }[id]; ok(d.a[i] > r[i], `${id}: a carga não chegou`); if (id === 'moinho') ok(d.sem > 0, 'sementes não chegaram'); }
  // semente grátis no jardim
  ok(await sim('() => { S.garden.plots[0] = null; S.mana = 5; S.reino.sem = 2; const k = S.reino.sem; const sd = SEEDS.find(s => s.ok()); gardenPlant(0, sd.id); return S.reino.sem === k - 1 && S.mana >= 0 && !!S.garden.plots[0]; }'), 'a semente grátis não plantou');
  // tempo fora: enche até o limite e não passa
  ok(await sim('() => { VILAS.forEach(V => { vilaS(V.id).n = 0; vilaS(V.id).t = Date.now(); }); __pula(10 * 3600e3); reinoConta(); return VILAS.every(V => vilaS(V.id).n === 4); }'), 'as carroças do tempo fora não contaram certo');
  // pedido: conta, paga dobrado e soma para o próximo nível
  const q = await sim('() => { const v = vilaS("forja"); v.ped = { id: "horda", b: S.kills }; const a = pedidoProg("forja").ok; S.kills += 25; const b = pedidoProg("forja").ok, sh = S.shards, pc = v.pc; vilaEntrega("forja"); return { a, b, g: S.shards - sh, pc: v.pc - pc, ped: v.ped }; }'); ok(!q.a && q.b && q.g > 0 && q.pc === 1 && !q.ped, 'pedido errado ' + JSON.stringify(q));
  // flechas na horda
  const h = await sim('() => { S.reino.fl = 60; startHorde(); __anda(45); const f0 = S.reino.fl; return { f0, voo: REI.fl.length, on: H_.active }; }'); ok(h.on && h.f0 < 60, 'as flechas não saíram na horda ' + JSON.stringify(h)); await sim('() => { REI.flT = 0; camYaw = VILA_A.arqueiros; camPitch = 0.5; __anda(9); }'); await foto(p, 'horda-flechas'); await sim('() => { endHorde(false); __anda(40); }');
  // Despertar: o reino fica
  ok(await sim('() => { const k = fresh({ reino: S.reino }); return k.reino.v.moinho.lv === 5; }'), 'o reino não passou pelo Despertar');
  await sim('() => { camYaw = VILA_A.moinho + Math.PI; camPitch = 0.3; camZoom = camZoomT = 1.1; lastDrag = Date.now(); __anda(5); }'); await foto(p, 'longe-5');
  ok(!erros.length, 'erro no jogo: ' + erros[0]); await ctx.close();
}
const V3 = lv => Object.fromEntries(['moinho', 'forja', 'arqueiros'].map(i => [i, { lv, n: 0, t: 0, ped: null, pn: 9e15, pc: 9 }]));
// segunda parte (v288): corações dos reinos, ajuda na horda e no jardim, e as 5 batalhas da Fortaleza Sombria
async function guerra(browser, arquivo, T3) {
  const { p, ctx, erros, sim } = await abrir(browser, arquivo, T3, 'pc', { reino: { v: V3(2), fl: 0, sem: 0, av: 1 } });
  await sim('() => { reinoAbre("rubro"); __anda(20); }'); ok(await sim('() => !reinosOpen() && !fortOpen() && !document.querySelector("[data-rv=am]")'), 'reinos abertos cedo demais'); await foto(p, 'reinos-fechados');
  await sim('() => { VILAS.forEach(V => vilaS(V.id).lv = 3); __anda(20); }'); ok(await sim('() => reinosOpen() && !fortOpen()'), 'reinos não abriram com os vilarejos no nível 3');
  await sim('() => { const w = wallMax(); window.__w = w; }');
  for (const id of ['rubro', 'azul', 'elfica']) {
    const r = await sim(`() => { const o = []; for (let i = 0; i < 5; i++) { (${RICO})(); S.shards = 1e9; const P = PEDIDOS.find(p => p.id === reinoDe('${id}').ped); amzDa('${id}', 'm'); amzDa('${id}', 'f'); const antes = amz('${id}'); const q = amzMissao('${id}').q; if (P.id === 'horda') S.kills += q; if (P.id === 'peixe') S.fish.teste = (S.fish.teste || 0) + q; if (P.id === 'planta') S.garden.harv = (S.garden.harv || 0) + q; amzVe('${id}'); o.push([antes, amz('${id}')].join()); if (${id === 'rubro'} && i === 1) { reinoFoca('rubro'); __anda(25); window.__r2 = 1; } } delete S.fish.teste; return o; }`);
    ok(r.join('|') === '0,1|1,2|2,3|3,4|4,5', `${id}: corações errados ${r.join('|')}`); await sim(`() => { REI.aba = 'k'; reinoFoca('${id}'); __anda(35); }`); await foto(p, 'reino-' + id); }
  ok(await sim('() => Math.abs(wallMax() / window.__w - 1.2) < 0.001'), 'o Reino Azul não fortaleceu o escudo'); ok(await sim('() => fortOpen() && cercoVidas() === 6'), 'a fortaleza não abriu');
  // cavaleiros
  await sim('() => { reinoSolta(); startHorde(); __anda(12); wall = wallMax() * 0.3; __anda(9); }'); ok(await sim('() => !!GUE.cav && GUE.cavOk'), 'os cavaleiros não vieram'); await sim('() => { __anda(9); }'); await foto(p, 'horda-cavaleiros'); await sim('() => { __anda(60); }'); ok(await sim('() => !GUE.cav'), 'os cavaleiros não foram embora'); await sim('() => { if (H_.active) endHorde(false); __anda(40); toDay(); CYC.left = 300; __anda(20); }');
  await sim('() => { reinoAbre("fortaleza"); __anda(35); }'); await foto(p, 'fortaleza-0');
  // perder: sem tocar, as proteções acabam e nada é tirado do jogador
  const d = await sim('() => { const sh = S.shards; cercoComeca(); const on = CERCO.on, l = CYC.left; __anda(30); const parado = CYC.left === l; let k = 0; while (CERCO.on && k++ < 600) __anda(1); return { on, parado, acabou: !CERCO.on, f: fortN(), sh: S.shards >= sh, classe: document.body.classList.contains("cerco") }; }'); ok(d.on && d.parado && d.acabou && d.f === 0 && d.sh && !d.classe, 'derrota errada ' + JSON.stringify(d));
  for (let s = 0; s < 5; s++) { await sim('() => { REI.foc || reinoFoca("fortaleza"); __anda(25); cercoComeca(); __anda(24); }'); if (s === 0 || s === 4) await foto(p, 'batalha-' + (s + 1));
    const r = await sim('() => { let k = 0; while (CERCO.on && !CERCO.fim && k++ < 900) { __pula(120); const o = CERCO.orbs.find(o => o.on && o.t > 0.35); if (o) { const s = toScreen(o.g.position.clone()); handleClick(s.x, s.y); } __anda(1); } return { f: fortN(), vid: CERCO.vid, k }; }'); ok(r.f === s + 1, `torre ${s + 1} não caiu ${JSON.stringify(r)}`); console.log(`  torre ${s + 1}: ${(r.k / 10).toFixed(0)} s, ${r.vid} proteções sobrando`);
    if (s === 1) { await sim('() => __anda(12)'); await foto(p, 'torre-caindo'); } await sim('() => { __anda(40); }'); if (s === 2) await foto(p, 'fortaleza-3'); }
  await sim('() => { __anda(30); }'); await foto(p, 'fortaleza-5'); const f = await sim('() => ({ m: !!S.skins.own["mage:alvorada"], h: !!S.skins.own["hat:alvorada"], fim: !cercoComeca() && !CERCO.on, k: fresh({ reino: S.reino }).reino.fort })'); ok(f.m && f.h && f.fim && f.k === 5, 'fim da fortaleza errado ' + JSON.stringify(f));
  await sim('() => { reinoSolta(); wearSkin("mage", "alvorada"); wearSkin("hat", "alvorada"); __anda(30); camYaw = 0; camPitch = 0.12; camZoom = camZoomT = 0.3; lastDrag = Date.now(); __anda(25); camPitch = 0.12; __anda(8); }'); await foto(p, 'premios');
  await sim('() => { camYaw = VILA_A.fortaleza + Math.PI; camPitch = 0.3; camZoom = camZoomT = 1.1; lastDrag = Date.now(); __anda(25); }'); await foto(p, 'longe-fortaleza');
  ok(!erros.length, 'guerra: erro no jogo: ' + erros[0]); await ctx.close();
  const m = await abrir(browser, arquivo, T3, 'celular', { reino: { v: V3(5), fl: 0, sem: 0, av: 1, avk: 1, avf: 1, k: Object.fromEntries(['rubro', 'azul', 'elfica'].map(i => [i, { c: 3, m: true, f: false, b: 0 }])) } });
  await m.sim('() => { reinoAbre("elfica"); __anda(30); }'); await foto(m.p, 'celular-reinos'); await m.sim('() => { reinoAbre("fortaleza"); __anda(30); cercoComeca(); __anda(28); }'); await foto(m.p, 'celular-batalha');
  const c = await m.sim('() => { let fora = 0, n = 0; for (let i = 0; i < 200 && CERCO.on && !CERCO.fim; i++) { __anda(1); for (const o of CERCO.orbs) if (o.on) { const s = toScreen(o.g.position.clone()); n++; if (s.x < 10 || s.x > W - 10 || s.y < document.getElementById("reinoVoltar").getBoundingClientRect().bottom + 8 || s.y > document.getElementById("cercoHud").getBoundingClientRect().top - 12) fora++; } } return { fora, n }; }'); ok(c.n > 0 && !c.fora, `celular: orbes fora da área livre ${JSON.stringify(c)}`);
  ok(!m.erros.length, 'guerra celular: erro no jogo: ' + m.erros[0]); await m.ctx.close();
}
async function celular(browser, arquivo, T3) {
  const m = await abrir(browser, arquivo, T3, 'celular'), { p, sim } = m;
  await sim('() => { reinoAbre("moinho"); __anda(30); }'); await foto(p, 'celular-cartao-0');
  await sim(`() => { for (let i = 0; i < 3; i++) { (${RICO})(); vilaS('moinho').pc = 9; vilaMelhora('moinho'); __anda(40); } vilaS('moinho').pc = 3; vilaS('moinho').n = 2; vilaPede('moinho'); renderReino(); __anda(5); }`); await foto(p, 'celular-cartao-3');
  await sim('() => { cardOpen("lib", null); __anda(20); }'); await foto(p, 'celular-atividades'); ok(await sim('() => !REI.foc'), 'sair do cartão devia soltar a câmera');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'tela do celular estourou para o lado'); ok(!m.erros.length, 'celular: erro no jogo: ' + m.erros[0]); await m.ctx.close();
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const arquivo = path.join(CACHE, 'jogo-reino.html'); execFileSync('python3', [path.join(RAIZ, 'build.py'), '--teste', arquivo], { stdio: 'ignore' });
  const T3 = three(), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pega = n => e => { falhas.push(`${n}: ${e.message.slice(0, 500)}`); };
  await Promise.all([vilarejos(browser, arquivo, T3).catch(pega('vilarejos')), celular(browser, arquivo, T3).catch(pega('celular')), guerra(browser, arquivo, T3).catch(pega('guerra'))]);
  await browser.close(); if (falhas.length) { console.log('\nFALHOU:\n- ' + falhas.join('\n- ')); process.exit(1); } console.log('\nPASSOU: Reino Vivo.');
})().catch(e => { console.error(e); process.exit(1); });
