// Teste de ritmo: o robô da economia joga a versão montada de src/ e confere as metas de testes/metas-ritmo.json.
// Uso: node testes/ritmo.js            (monta a cópia de teste sozinho)
//      node testes/ritmo.js --so-medir (só mostra os números, não falha)
//      node testes/ritmo.js --exato    (refaz todas as contas a cada passo, sem atalhos: bem mais lento, tem que dar o mesmo resultado)
// Sai com erro (código 1) se algum Marco chegar cedo demais.
// O relógio fica parado em 15/12/2026 (terça, sem festa): a Bênção do Dia e as festas mudam a produção, e o resultado não pode depender do dia em que o teste roda.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '..'), CACHE = path.join(__dirname, '.cache');
const metas = JSON.parse(fs.readFileSync(path.join(__dirname, 'metas-ritmo.json'), 'utf8'));
const soMedir = process.argv.includes('--so-medir'), exato = process.argv.includes('--exato');
const HORA = Date.parse('2026-12-15T15:00:00Z'); // o dia em que as metas foram medidas

function three() { // three.js do npm (o teste não depende da internet do jogo)
  const f = path.join(CACHE, 'package/build/three.min.js');
  if (!fs.existsSync(f)) { fs.mkdirSync(CACHE, { recursive: true }); execFileSync('npm', ['pack', 'three@0.149.0', '--silent'], { cwd: CACHE }); execFileSync('tar', ['xzf', 'three-0.149.0.tgz'], { cwd: CACHE }); }
  return fs.readFileSync(f, 'utf8');
}

// roda DENTRO do jogo (window.__sim): mesmo robô da revisão da v253, regra "rate" (desperta quando as runas por hora param de subir)
function robo({ cps, days, exato }) {
  let t = 0, runT = 0, RB = 0, nAw = 0; const END = days * 86400, dt = 10, marcoAt = {}; let arvoreAt = null;
  const luz = ENCH.filter(e => !e.path || e.path === 'luz');
  // A produção só muda quando o robô compra algo, desperta ou sobe de Círculo. Entre uma coisa e outra, a conta fica guardada.
  let P = 0, C = 0, ok = false, prox = 0;
  const ganho = () => { if (exato || !ok || S.lifeMana >= prox) { P = mps(); C = mpc(); prox = floorReq(fi() + 1); ok = true; } return P * dt + C * cps * dt; };
  const buyStuff = () => {
    for (let k = 0; k < 50; k++) { const L = buyAllPlan(); if (!L.length) break; for (const u of L) { S.mana -= u.cost; upgSet(u.id); } }
    const temCastelo = typeof castleAuto === 'function'; // v259: paga a Expansão do Castelo quando um familiar descoberto ainda não cabe
    // o que cada familiar rende só muda por fatores iguais para todos (a ordem não muda), então basta uma conta por rodada de compras
    const rende = GENS.map(genRate), valor = (g, gi) => exato ? genRate(g) : rende[gi];
    for (let k = 0; k < 400; k++) { if (temCastelo) castleAuto(); let best = null, bv = 0; GENS.forEach((g, gi) => { if (!(temCastelo ? genOpen(gi) : unlockedGen(gi))) return; const c = costOf(g, 1); if (c > S.mana) return; const v = valor(g, gi) / c; if (v > bv) { bv = v; best = g; } }); if (!best) break; S.mana -= costOf(best, 1); S.gens[best.id]++; }
  };
  const buyTree = () => { for (let k = 0; k < 500; k++) { const L = ENCH.filter(e => enchLvl(e.id) < e.max && enchOpen(e) && enchCost(e) <= enchFree()).sort((a, b) => enchCost(a) - enchCost(b)); if (!L.length) break; buyEnch(L[0], true); } };
  S.intro = 1; if (INTRO.on) introEnd(); // o robô pula a abertura (ela segura a mana)
  while (t < END) {
    gain(ganho()); S.totalClicks += cps * dt; t += dt; runT += dt;
    if (t % 60 === 0) { buyStuff(); ok = false; }
    if (!S.path && pathOpen()) { S.path = 'luz'; _mc.v = -1; buyTree(); ok = false; } // v280: o caminho zera no Despertar e volta no Círculo Estelar 10
    const g = runesFor(S.lifeMana), rt = g / (runT + 60);
    if (runT < 600) RB = 0; RB = Math.max(RB, rt);
    if (runT >= 1200 && g >= 1 && rt < RB * 0.97) {
      const m0 = marco(), keepR = S.runes + g;
      const keep = { runes: keepR, allTimeMana: S.allTimeMana, awakenings: (S.awakenings || 0) + 1, ench: S.ench, runeSpent: S.runeSpent || 0, auto: S.auto, best: S.best, relics: S.relics };
      keep.marco = m0 < MARCO_MAX && keepR >= MARCO_NEED[m0 + 1] ? m0 + 1 : m0;
      nAw++; S = fresh(keep); S.intro = 1; _mc.v = -1; // o robô pula a abertura (na v256 ela segura a mana) if (enchSeed()) gain(enchSeed());
      const ml = enchLvl('memoria'); if (ml) { S.gens.faisca += 5 * ml; S.gens.vela += 3 * ml; } S.gens.coruja += 2 * enchLvl('memoria2');
      buyTree(); runT = 0; ok = false;
      for (let m = 1; m <= keep.marco; m++) if (marcoAt[m] == null) marcoAt[m] = +(t / 3600).toFixed(1);
      if (arvoreAt == null && luz.every(e => enchFull(e.id))) arvoreAt = +(t / 3600).toFixed(1);
    }
  }
  return { marcoAt, arvoreAt, despertares: nAw, runas: S.runes };
}

(async () => {
  const copia = path.join(CACHE, 'jogo-ritmo.html'); fs.mkdirSync(CACHE, { recursive: true });
  execFileSync('python3', [path.join(RAIZ, 'build.py'), '--teste', copia], { stdio: 'ignore' });
  const THREE = three();
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 800, height: 600 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' })).newPage();
  await p.clock.setFixedTime(HORA);
  await p.route('**/three.min.js', r => r.fulfill({ body: THREE, contentType: 'application/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.goto('file://' + copia, { timeout: 120000 }); await p.waitForFunction(() => window.__booted && window.__artes !== 0 && window.__sim, null, { timeout: 120000, polling: 200 });
  const t0 = Date.now();
  const r = await p.evaluate(([src, a]) => window.__sim(`() => (${src})(${JSON.stringify(a)})`), [robo.toString(), { cps: metas.toques_por_segundo, days: metas.dias, exato }]);
  await b.close();
  console.log(`Robô jogou ${metas.dias} dias em ${Math.round((Date.now() - t0) / 1000)} s: ${r.despertares} despertares, árvore completa em ${r.arvoreAt ?? 'nunca'} h`);
  let falhou = false; const lento = metas.folga_mais_lento;
  console.log('Marco   meta(h)  agora(h)  diferença');
  for (const [k, ref] of Object.entries(metas.horas)) {
    const m = +k.split('_')[1], h = r.marcoAt[m];
    const min = ref * (1 - metas.folga_mais_rapido), max = lento == null ? Infinity : ref * (1 + lento);
    const dif = h == null ? 'não chegou' : `${h >= ref ? '+' : ''}${Math.round((h / ref - 1) * 100)}%`;
    let st = 'ok';
    if (h != null && h < min) { st = 'RÁPIDO DEMAIS'; falhou = true; }
    else if ((h == null && lento != null) || h > max) { st = 'LENTO DEMAIS'; falhou = true; }
    console.log(`${String(m).padStart(5)}  ${String(ref).padStart(7)}  ${String(h ?? '-').padStart(8)}  ${dif.padStart(9)}  ${st}`);
  }
  if (!r.despertares || r.marcoAt[2] == null) { console.log('O robô não conseguiu jogar (nenhum Despertar ou Marco 2): algo quebrou no jogo ou no teste.'); falhou = true; }
  if (erros.length) { console.log('Erros no jogo:', erros.slice(0, 3)); falhou = true; }
  if (soMedir) { console.log(JSON.stringify(r.marcoAt)); process.exit(0); }
  console.log(falhou ? 'FALHOU: o ritmo saiu das metas. A versão não deve sair.' : 'PASSOU: ritmo dentro das metas.');
  process.exit(falhou ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
