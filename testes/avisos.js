// Avisos que o Vander tirou na v293: feitiços na horda (com a Sinfonia Arcana) e fim do duelo de magos. Confere as placas dos bônus (de dia aparecem, na horda não) e o moinho do ícone do Reino Vivo.
// Uso: node testes/avisos.js     Prints em testes/avisos/ (celular e PC).
const { palco } = require('./palco');
const HORDA = `() => { S.wave = 12; S.lifeMana = Math.max(S.lifeMana, 1e6); S.golpeViu = 1; startHorde(); let k = 0; while (H_.enemies.length < 4 && k++ < 80) { H_.shotT = 1e9; __anda(1); } H_.toSpawn = []; H_.enemies.forEach(e => { e.max = e.hp = 1e300; e.d = 0.6; }); H_.shotT = 1e9; for (const s of SPELLS) S.spells[s.id] = Math.max(1, S.spells[s.id] || 0); wall = wallMax() * 0.3; $('toast').innerHTML = ''; window.__txt = []; new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => __txt.push(n.textContent)))).observe(document.body, { childList: true, subtree: true }); return H_.enemies.length; }`;
const FEITICO = id => `() => { const sp = SPELLS.find(s => s.id === '${id}'), e = H_.enemies.find(e => e.hp > 0), w = wall; castSpell(sp, sp.aim ? foePos(e).clone() : null); const V = towerDps() * 1e6; H_.enemies.forEach(e => e.hp = e.max = V); __anda(20); const fez = '${id}' === 'cura' ? wall > w : H_.enemies.some(e => e.hp < V); H_.enemies.forEach(e => { e.max = e.hp = 1e300; e.d = 0.6; }); return fez; }`;
const DUELO = win => `() => { $('toast').innerHTML = ''; duelStart(); let k = 0; while (DUEL.st !== 'fight' && k++ < 200) __anda(1); const antes = $('toast').children.length; $('toast').innerHTML = ''; duelEnd(${win}); __anda(20); const r = { chegou: antes > 0, avisos: $('toast').children.length, sobrou: DUEL.st }; DUEL.next = 1e6; return r; }`;
async function tudo(tela, { abrir, foto, ok }) {
  const m = await abrir(tela), { p, sim } = m;
  ok(await sim(HORDA) > 0, `${tela}: a horda não veio`);
  ok(await sim(`() => { toast('aviso na horda'); circBanner(3); return !$('toast').children.length && $('circBanner').hidden; }`), `${tela}: apareceu notificação durante a horda`);
  ok(await sim(`() => { S.buff = { mult: 7, until: Date.now() + 50000, dur: 50000 }; __anda(5); return !document.querySelector('.bplaca'); }`), `${tela}: a placa do bônus apareceu durante a horda`);
  for (const id of ['fogo', 'raio', 'gelo', 'cadeia', 'vento', 'cura']) ok(await sim(FEITICO(id)), `${tela}: ${id} não fez efeito`);
  await foto(p, `${tela}-feiticos`);
  const r = await sim('() => ({ t: __txt.filter(t => /Bola de Fogo|Raio Arcano|Nevasca|Corrente|Vendaval|Selo Restaurador|Sinfonia/.test(t)), s: S.sinfonias })');
  ok(!r.t.length, `${tela}: aviso de feitiço na horda: ${r.t.join(' | ')}`); ok(r.s > 0, `${tela}: a Sinfonia Arcana não aconteceu`);
  await sim('() => { endHorde(true); __anda(60); toDay(); CYC.left = 1e6; __anda(5); }');
  const b = await sim(`() => { S.buff = { mult: 7, until: Date.now() + 50000, dur: 50000 }; startRain(); __anda(3); const t = [...document.querySelectorAll('.bplaca')].map(e => e.textContent); S.buff = null; RAIN.until = 0; __anda(3); return { t, sobra: document.querySelectorAll('.bplaca:not(.sai)').length }; }`);
  ok(b.t.length === 2 && /Fúria Arcana.*×7/.test(b.t[0]) && /Chuva de Mana/.test(b.t[1]) && !b.sobra, `${tela}: placas dos bônus ${JSON.stringify(b)}`);
  for (const win of [true, false]) { const d = await sim(DUELO(win)); ok(d.chegou && !d.avisos, `${tela}: duelo ${win ? 'ganho' : 'perdido'}: ${JSON.stringify(d)}`); }
  await p.waitForFunction(() => document.querySelector('.c-reino .a-spin image'), null, { polling: 300 }); // as artes novas ficam prontas pouco depois de abrir
  // moinho: o miolo das pás não sai do lugar em nenhum ponto da volta, e nada mais no ícone se mexe
  const g = await p.evaluate(() => { const c = document.querySelector('.c-reino'), out = { meio: 0, outros: 0, anima: 0 }; document.querySelector('[data-tab="lib"]').click(); c.hidden = false; c.classList.remove('enter'); c.classList.add('play');
    const s = c.querySelector('.a-spin'), h = s.querySelector('image'), an = s.getAnimations().find(a => a.animationName === 'ciSpin'); const eixo = () => { const m = h.getScreenCTM(), x = 40, y = 26.1; return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; };
    an.pause(); an.currentTime = 0; const a = eixo(); for (const t of [400, 750, 1500, 2300]) { an.currentTime = t; const b = eixo(); out.meio = Math.max(out.meio, Math.hypot(b[0] - a[0], b[1] - a[1])); }
    out.anima = c.querySelector('svg').getAnimations({ subtree: true }).filter(a => a.animationName === 'ciSpin').length; out.outros = c.querySelector('svg').getAnimations({ subtree: true }).filter(a => !s.contains(a.effect.target) && a.animationName !== 'cEnter').length; return out; });
  ok(g.meio < 0.1 && g.anima === 1 && !g.outros, `${tela}: moinho do Reino Vivo ${JSON.stringify(g)}`);
  for (const t of [0, 400, 1100]) { await p.evaluate(t => { const a = document.querySelector('.c-reino .a-spin').getAnimations()[0]; a.pause(); a.currentTime = t; }, t); await p.locator('.c-reino').screenshot({ path: require('path').join(__dirname, 'avisos', `${tela}-moinho-${t}.png`) }); }
  ok(!m.erros.length, `${tela}: erro no jogo: ${m.erros[0]}`); await m.ctx.close();
}
palco('avisos', 'feitiços e duelo sem avisos, e moinho no lugar', { pc: t => tudo('pc', t), celular: t => tudo('celular', t) });
