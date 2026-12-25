// Céu do Arquimago (v291): fechado antes do Marco 10, acende as 12 estrelas (runas + missão), confere os prêmios, as Estrelas Eternas e que tudo fica depois do Despertar.
// Uso: node testes/ceu.js     Prints em testes/ceu/ (celular e PC).
const { palco } = require('./palco');
const aba = '() => { document.querySelector(\'.tabs [data-tab="awk"]\').click(); __anda(6); const h = document.getElementById("ceuHead"); if (!h.hidden) h.scrollIntoView(); __anda(2); }';
const V5 = { v: Object.fromEntries(['moinho', 'forja', 'arqueiros'].map(i => [i, { lv: 5, n: 0, t: 0, ped: null, pn: 9e15, pc: 9 }])), fl: 0, sem: 0, av: 1, fort: 5 };
const W6 = { on: null, next: null, b: 0, off: { silencio: 1, poucos: 1 }, w: Object.fromEntries(['silencio', 'maos', 'poucos', 'vidro', 'furia', 'noite'].map(k => [k, 1])) };
palco('ceu', 'Céu do Arquimago', {
  async estrelas({ abrir, foto, ok }) {
    const m = await abrir('pc', { marco: 6, ceu: null }), { p, sim } = m;
    await sim(aba); ok(await sim('() => document.getElementById("ceuHead").hidden && !ceuAcende()'), 'o cartão apareceu antes do Marco 7');
    await sim('() => { S.marco = 9; S.runes = 5e9; __anda(6); }'); ok(await sim('() => !document.getElementById("ceuHead").hidden && !document.getElementById("ceuBtn") && !ceuAcende()'), 'antes do Marco 10 devia só anunciar'); await sim(aba); await foto(p, 'fechado');
    await sim('() => { S.marco = 10; S.runes = 1.05e8; __anda(6); }'); ok(await sim('() => document.getElementById("ceuBtn").disabled && !ceuAcende()'), 'acendeu sem as runas'); await sim(aba); await foto(p, 'aberto');
    await sim('() => { S.runes = 1.1e8; S.bestWave = 0; __anda(12); }'); const pr = await sim('() => { const a = mps(); document.getElementById("ceuBtn").click(); return [ceuN(), mps() / a, S.runes]; }'); ok(pr[0] === 1 && Math.abs(pr[1] - 1.5) < 1e-6 && pr[2] === 1.1e8, 'primeira estrela errada ' + pr);
    await sim('() => __anda(14)'); await foto(p, 'uma-estrela');
    // a missão também é exigida
    ok(await sim('() => { S.runes = 1.25e8; const a = ceuAcende(); S.bestWave = 60; return !a && ceuReady(); }'), 'a missão não foi exigida');
    const r = await sim(`() => { S.reino = ${JSON.stringify(V5)}; S.des = ${JSON.stringify(W6)}; S.golpes = 60; S.bestWave = 120; S.kills = 25000; S.runes = 9e8; const f = () => ({ click: mpc() - 0, rune: runeGainMult(), dmg: towerDps(), loot: lootMult(), wall: wallMax(), prod: mps() }), o = []; for (let i = 2; i <= 12; i++) { const C = ceuProx(), a = f(); if (!ceuAcende()) { o.push('não acendeu ' + i); break; } const b = f(); if (C.k !== 'away' && Math.abs(b[C.k] / a[C.k] - C.v) > 1e-6) o.push(C.nome + ' ' + b[C.k] / a[C.k]); __anda(2); if (i === 6 && !S.skins.own['pet:celeste']) o.push('raposa'); } __anda(20); return o; }`);
    ok(!r.length, 'estrelas erradas: ' + r.join(' | ')); ok(await sim('() => ceuN() === 12 && ceuMul("away") === 1.5 && !!S.skins.own["mage:celeste"]'), 'fim da constelação errado'); await sim(aba); await foto(p, 'completa');
    const e = await sim('() => { const a = mps(), n1 = ceuNeed(13) / ceuNeed(12); S.runes = 8e8; const x = ceuAcende(); S.runes = 1e9; const y = ceuAcende(); return { x, y, n1, q: 0, n: ceuN() }; }'); ok(!e.x && e.y && Math.abs(e.n1 - 1.3) < 1e-9 && e.n === 13, 'Estrela Eterna errada ' + JSON.stringify(e));
    ok(await sim('() => { const k = fresh({ ceu: S.ceu }); return k.ceu.n === 13; }'), 'as estrelas não passaram pelo Despertar');
    await sim('() => { S.skins.own["pet:celeste"] = 1; wearSkin("mage", "celeste"); wearSkin("pet", "celeste"); camYaw = 0; camPitch = 0.1; camZoom = camZoomT = 0.75; lastDrag = Date.now(); __anda(12); }'); await foto(p, 'no-ceu'); await sim('() => { camZoom = camZoomT = 0.12; camPitch = 0.12; __anda(1); }'); await foto(p, 'manto');
    await sim('() => { startHorde(); __anda(3); }'); ok(await sim('() => !CEUG.g.visible && !ceuAcende()'), 'as estrelas atrapalham a horda'); ok(!m.erros.length, 'erro no jogo: ' + m.erros[0]); await m.ctx.close();
  },
  async celular({ abrir, foto, ok }) {
    const m = await abrir('celular', { marco: 10, runes: 3e8, ceu: { n: 5, avi: 6 }, bestWave: 90 }); await m.sim(aba); await foto(m.p, 'celular'); await m.sim('() => { document.querySelector(".ceulist").open = true; document.getElementById("ceuBtn").scrollIntoView({ block: "start" }); }'); await foto(m.p, 'celular-2');
    ok(await m.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'a tela do celular estourou para o lado'); ok(!m.erros.length, 'celular: erro no jogo: ' + m.erros[0]); await m.ctx.close();
  },
});
