// História da Torre (v296): páginas em ordem, uma por horda vencida ou Despertar, leitura, nome borrado, prêmios, e nada se perde no Despertar.
// Uso: node testes/historia.js     Prints em testes/historia/ (celular e PC).
const { palco } = require('./palco');
const V = n => ({ n, v: Object.fromEntries([...Array(n).keys()].map(i => [i, 1])) });
const abre = '() => { document.querySelector(\'.tabs [data-tab="rel"]\').click(); __anda(6); cardOpen("rel", "hist"); __anda(8); }';
palco('historia', 'História da Torre', {
  async paginas({ abrir, foto, ok }) {
    const m = await abrir('pc', { hist: null, bestWave: 0, wave: 1, marco: 1, shards: 0 }), { p, sim } = m;
    ok(await sim('() => HIST_PG.length === 21 && !histChega() && histN() === 0'), 'caiu página sem vencer horda');
    ok(await sim('() => { startHorde(); __anda(3); endHorde(false); return histN() === 1 && !document.querySelector(".abahist"); }'), 'a primeira horda vencida não deu a página');
    await sim('() => __anda(12)'); ok(await p.locator('.abahist b').textContent() === 'A Primeira Torre', 'o pergaminho não apareceu'); await foto(p, 'pc-achou');
    await p.evaluate(() => document.querySelector('.abahist [data-hp="0"]').click()); await sim('() => __anda(3)');
    ok(await sim('() => !document.getElementById("histView").hidden && histLidas() === 1 && !document.querySelector(".abahist") && document.querySelector("#histE .hpg")'), 'o botão Ler não abriu a página'); await p.waitForTimeout(2500); ok(await sim('() => !document.querySelector("#histLivro .hpg.molhada") && getComputedStyle(document.querySelector("#histE .htx > *")).visibility === "visible"'), 'a pena não escreveu a página'); await foto(p, 'pc-ler');
    await p.keyboard.press('Escape'); await p.waitForTimeout(900); ok(await sim('() => document.getElementById("histView").hidden'), 'Esc não fechou');
    ok(await sim('() => { S.wave = 2; startHorde(); __anda(2); endHorde(false); return histN() === 1; }'), 'caiu página antes da condição');
    ok(await sim('() => { startHorde(); __anda(2); endHorde(true); return histN() === 1; }'), 'horda perdida deu página');
    // quem já jogou muito recebe uma por vez
    ok(await sim('() => { S.bestWave = 99; S.marco = 10; histChega(); return histN() === 2; }'), 'devia cair uma página por vez');
    // prêmio do capítulo só uma vez, e nome borrado até a página 16
    const c = await sim('() => { S.hist = { n: 4, v: { 0: 1, 1: 1, 2: 1 } }; const a = S.shards; histLe(3); const b = S.shards; histLe(2); histLe(3); return [b > a, S.shards === b, !!document.querySelector("#histD .hborrao")]; }'); ok(c.every(Boolean), 'prêmio ou borrão errado: ' + c); await foto(p, 'pc-capitulo-completo');
    const r = await sim('() => { S.hist = { n: 21, v: ' + JSON.stringify(V(16).v) + ' }; histLe(16); histLe(1); const a = [!document.querySelector("#histLivro .hborrao"), document.querySelector("#histLivro .hnome").textContent, !S.skins.own["mage:aldren"]]; for (let i = 17; i < 21; i++) histLe(i); return a.concat(!!S.skins.own["mage:aldren"], !histChega()); }');
    ok(r[0] && r[1] === 'Aldren' && r[2] && r[3] && r[4], 'nome ou manto errado: ' + r); await sim('() => histFecha()'); await p.waitForTimeout(900);
    for (let i = 0; i < 5; i++) { await sim(`() => { histMostra(HIST_FOLHAS.findIndex(f => f.k === "cap" && f.c === ${i})); __anda(2); }`); await foto(p, 'cap' + (i + 1)); }
    // página apagada: não dá para ler, a próxima mostra palavras voltando, e virar a folha termina no lugar certo
    const z = await sim('() => { const g = S.hist, bw = S.bestWave, mk = S.marco; S.hist = { n: 1, v: { 0: 1 } }; S.marco = 1; S.bestWave = 2; histLe(1); const q = document.querySelector("#histD .hpg.apagada"), r = [!q.textContent.includes("Meu irmão Morvan sabe"), q.querySelectorAll(".hvolta").length > 5, /Vença a horda 3/.test(q.textContent), histLidas() === 1]; return r; }'); ok(z.every(Boolean), 'página apagada errada: ' + z); await foto(p, 'pc-apagada');
    await p.evaluate(() => document.getElementById('histProx').click()); await p.waitForTimeout(200); await foto(p, 'pc-virando'); await p.waitForTimeout(900); ok(await sim('() => HISTV.f === 4 && document.querySelectorAll(".hvira").length === 0 && document.querySelector("#histE .hnum").textContent === "3" && document.querySelector("#histD .hnum").textContent === "4" && histLidas() === 1'), 'virar a folha para a frente falhou');
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(1100); ok(await sim('() => document.querySelector("#histE .hnum").textContent === "1" && document.querySelector("#histD .hnum").textContent === "2"'), 'virar a folha para trás falhou'); await sim('() => { S.hist = { n: 21, v: ' + JSON.stringify(V(21).v) + ' }; S.bestWave = 99; S.marco = 10; }'); await sim('() => histFecha()'); await p.waitForTimeout(900);
    await p.waitForTimeout(900); await sim(abre); await foto(p, 'pc-livro'); await sim('() => { wearSkin("mage", "aldren"); camYaw = 0; camPitch = 0.1; camZoom = camZoomT = 0.12; lastDrag = Date.now(); __anda(12); }'); await foto(p, 'manto');
    ok(await sim('() => { save(); load(); return histN() === 21 && histLidas() === 21 && fresh({ hist: S.hist }).hist.n === 21; }'), 'o livro não foi guardado');
    ok(!m.erros.length, 'erro no jogo: ' + m.erros[0]); await m.ctx.close();
  },
  async despertar({ abrir, ok }) {
    const m = await abrir('pc', { hist: V(5), bestWave: 60, lifeMana: 1e30, allTimeMana: 1e30 }); await m.sim('() => { document.querySelector(\'.tabs [data-tab="awk"]\').click(); __anda(6); const b = document.getElementById("awakeBtn"); b.click(); b.click(); }'); await m.p.waitForTimeout(6000);
    ok(await m.sim('() => histN() === 6 && histLidas() === 5'), 'o Despertar perdeu o livro ou não deu página: ' + await m.sim('() => JSON.stringify([S.hist, AWK.busy, S.awakenings])')); ok(!m.erros.length, 'despertar: erro no jogo: ' + m.erros[0]); await m.ctx.close();
  },
  async celular({ abrir, foto, ok }) {
    const m = await abrir('celular', { hist: { n: 10, v: V(9).v }, bestWave: 20, marco: 3 }), { p, sim } = m; await sim('() => { document.querySelector(\'.tabs [data-tab="rel"]\').click(); if (SHEET.min) SHEET.set(false); __anda(8); }'); await foto(p, 'celular-cartoes');
    await sim('() => { cardOpen("rel", "hist"); __anda(8); }'); await foto(p, 'celular-livro'); await sim('() => { histLe(6); __anda(2); }'); await foto(p, 'celular-ler'); await sim('() => { histLe(10); __anda(2); }'); await foto(p, 'celular-apagada'); await p.evaluate(() => document.getElementById('histAnt').click()); await p.waitForTimeout(1100); ok(await sim('() => document.querySelector("#histD .hnum").textContent === "10"'), 'celular: a folha não voltou'); await sim('() => { histMostra(11); __anda(2); }'); await foto(p, 'celular-capitulo'); await sim('() => { histMostra(22); __anda(2); }'); await foto(p, 'celular-capitulo-apagado');
    ok(await p.evaluate(() => { const r = document.getElementById('histFecha').getBoundingClientRect(); return r.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth; }), 'a página não cabe na tela do celular');
    await sim('() => histFecha()'); await p.waitForTimeout(900); await sim('() => { S.bestWave = 25; HISTV.novo = 9; CYC.phase = "day"; __anda(3); }'); await foto(p, 'celular-achou'); ok(!m.erros.length, 'celular: erro no jogo: ' + m.erros[0]); await m.ctx.close();
  },
});
