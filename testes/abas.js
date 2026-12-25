// Abas que abrem aos poucos (v292): jogo novo do zero, com o robô tocando e comprando; confere a ordem, o espaço entre uma e outra e as histórias.
// Também confere que quem já jogava não perde nada, que o Despertar não esconde nada e que o botão das Configurações abre tudo.
// Uso: node testes/abas.js     Prints em testes/abas/ (celular e PC).
const { palco } = require('./palco');
const VIS = '() => [...document.querySelectorAll(".tabs button")].filter(b => b.offsetParent).map(b => b.dataset.tab).join()';
palco('abas', 'abas que abrem aos poucos', {
  async novo({ abrir, foto, ok }) {
    const m = await abrir('celular', null), { p, sim } = m; await sim('() => __anda(8)');
    ok(await sim(VIS) === 'fam', 'jogo novo devia ter só Familiares: ' + await sim(VIS)); await foto(p, 'celular-comeco');
    // ganha mana aos poucos e anota quando cada coisa abre
    const ordem = await sim('() => { const o = []; const A = () => Object.keys(S.abas.a).length; let n = A(); for (let d = 0; d < 9; d += 0.05) { const alvo = Math.pow(10, d); if (alvo > S.lifeMana) gain(alvo - S.lifeMana); S.castle = 5; __anda(6); if (H_.active) endHorde(false); CYC.phase = "day"; CYC.left = 1e6; const k = Object.keys(S.abas.a).slice(n); if (k.length) o.push([d.toFixed(2), k]); n = A(); } return o; }');
    ok(ordem.every(o => o[1].length <= 2), 'coisas demais abrindo juntas: ' + JSON.stringify(ordem.filter(o => o[1].length > 2))); console.log('  ' + ordem.map(o => o[0] + ' ' + o[1].join('+')).join(', '));
    ok(await sim('() => Object.keys(ABAS).every(abaAberta) && Object.keys(CARDS_AOS).every(abaAberta) && !document.querySelector(".abafora:not(.tbrk)")'), 'nem tudo abriu até o fim'); ok(!m.erros.length, 'erro no jogo: ' + m.erros[0]); await m.ctx.close();
  },
  async historias({ abrir, foto, ok }) {
    const m = await abrir('celular', null), { p, sim } = m; await sim('() => { gain(170); __anda(12); }');
    ok(await p.locator('.abahist b').textContent() === 'Melhorias', 'a história da aba não apareceu'); await foto(p, 'celular-historia');
    await p.evaluate(() => document.querySelector('.abahist [data-ab="upg"]').click()); await sim('() => __anda(6)'); ok(await sim('() => curTab === "upg" && S.abas.v.upg && !document.querySelector(".abahist")'), 'o botão Ver não abriu a aba'); await foto(p, 'celular-melhorias');
    await sim('() => { gain(1e4); __anda(70); }'); ok(await sim('() => document.querySelectorAll(".abahist").length === 1'), 'devia haver um pergaminho por vez'); await p.evaluate(() => document.querySelector('.abahist [data-ab=""]').click()); await sim('() => __anda(5)');
    ok(await sim(VIS) === 'fam,upg,war,pet', 'abas erradas com 10 mil de mana: ' + await sim(VIS));
    await sim('() => { S.abas.v.pet = S.abas.v.rel = S.abas.v.war = 1; gain(5e5); __anda(8); document.querySelector(\'[data-tab="tre"]\').click(); __anda(10); }'); await foto(p, 'celular-treinos'); await p.evaluate(() => document.querySelector('[data-cv="tre:mem"]').click()); await sim('() => __anda(3)');
    ok(await p.locator('.cardhist').count() === 1, 'a história do cartão não apareceu'); await foto(p, 'celular-cartao'); await p.evaluate(() => { document.querySelector('[data-view="tre:mem"] [data-cback]').click(); document.querySelector('[data-cv="tre:mem"]').click(); }); ok(await p.locator('.cardhist').count() === 0, 'a história do cartão repetiu');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'a tela do celular estourou para o lado');
    // guardar e abrir de novo mantém; Despertar não esconde; botão abre tudo
    ok(await sim('() => { const a = JSON.stringify(S.abas); save(); load(); return JSON.stringify(S.abas) === a && !S.abas.tudo; }'), 'as abas não voltaram do progresso guardado');
    ok(await sim('() => { const n = Object.keys(S.abas.a).length; S = fresh({ abas: S.abas, allTimeMana: S.allTimeMana, awakenings: 1 }); __anda(8); return Object.keys(S.abas.a).length >= n && abaAberta("tre"); }'), 'o Despertar escondeu abas');
    await p.evaluate(() => document.getElementById('abasTudo').click()); await sim('() => __anda(6)'); ok(await sim('() => !document.querySelector(".abafora") && document.getElementById("abasBox").hidden'), 'o botão não abriu tudo'); ok(!m.erros.length, 'histórias: erro no jogo: ' + m.erros[0]); await m.ctx.close();
  },
  async pc({ abrir, foto, ok }) {
    const m = await abrir('pc', null); await m.sim('() => __anda(8)'); await foto(m.p, 'pc-comeco'); await m.sim('() => { gain(170); __anda(12); }'); await foto(m.p, 'pc-historia'); await m.sim('() => { S.abas.v = { upg: 1, pet: 1, war: 1, rel: 1, tre: 1 }; gain(4e5); __anda(70); document.querySelector(\'[data-tab="lib"]\').click(); __anda(8); }'); await foto(m.p, 'pc-atividades'); ok(!m.erros.length, 'pc: erro no jogo: ' + m.erros[0]); await m.ctx.close();
    const v = await abrir('pc', {}); ok(await v.sim('() => S.abas.tudo === 1 && !document.querySelector(".abafora") && !document.querySelector(".abahist")'), 'quem já jogava perdeu abas');
    ok(await v.sim('() => { wipeAll(); __anda(8); return !S.abas.tudo && document.querySelectorAll(".tabs button:not(.abafora)").length === 1 && curTab === "fam"; }'), 'apagar o progresso não voltou ao começo'); await v.ctx.close();
  },
});
