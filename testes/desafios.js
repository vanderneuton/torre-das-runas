// Desafios do Despertar (v289): escolhe e desperta, confere a regra e o prêmio de cada desafio, a desistência, o tempo fora e os prêmios dos seis.
// Uso: node testes/desafios.js     Prints em testes/desafios/ (celular e PC).
const { palco } = require('./palco');
const aba = '() => { document.querySelector(\'.tabs [data-tab="awk"]\').click(); __anda(20); const h = document.getElementById("desHead"); h.scrollIntoView(); }';
const desperta = async (m, id) => { // pelos botões de verdade
  await m.sim(aba); await m.p.evaluate(id => { document.querySelector(`[data-dn="${id}"]`).click(); document.getElementById('awakeBtn').click(); }, id);
  const tx = await m.p.textContent('#awakeBtn'); await m.p.evaluate(() => document.getElementById('awakeBtn').click());
  for (let i = 0; i < 40 && !(await m.sim(`() => S.des.on === "${id}"`)); i++) { await m.p.waitForTimeout(150); await m.sim('() => __anda(5)'); }
  await m.sim('() => { INTRO.on && introEnd(); S.intro = 1; __anda(40); CYC.left = 1e6; }'); return tx;
};
palco('desafios', 'Desafios do Despertar', {
  async regras({ abrir, foto, ok }) {
    const m = await abrir('pc', { awakenings: 1, bestWave: 20, des: null }), { p, sim } = m;
    await sim(aba); ok(await sim('() => !desOpen() && !document.querySelector("[data-dn]:not([disabled])")'), 'desafios abertos antes do 2º Despertar'); await foto(p, 'fechados');
    await sim('() => { S.awakenings = 2; __anda(12); }'); await foto(p, 'lista');
    const tx = await desperta(m, 'silencio'); ok(/Torre Silenciosa/.test(tx), 'o botão Despertar não diz o desafio: ' + tx);
    ok(await sim('() => S.des.on === "silencio" && S.des.m === 10 && S.awakenings === 3 && S.wave === 1 && !document.getElementById("desChip").hidden'), 'o desafio não começou'); await foto(p, 'torre-nova');
    // silêncio: feitiço não sai; a meta dá o prêmio e a regra some
    ok(await sim('() => { S.lifeMana = 1e6; S.spells.raio = 3; startHorde(); __anda(10); trySpell(SPELLS[1]); const a = spellLeft(SPELLS[1]) === 0; endHorde(false); __anda(3); return a && S.des.b === 1; }'), 'feitiço saiu na Torre Silenciosa, ou a horda não contou');
    ok(await sim('() => { for (let n = 2; n <= 9; n++) desVence(n); __anda(8); const a = S.des.on; desVence(10); __anda(8); return a === "silencio" && !S.des.on && S.des.w.silencio && document.getElementById("desChip").hidden; }'), 'a meta não deu o prêmio');
    // prêmio: feitiços saem sozinhos, e o botão desliga
    const v = await sim('() => { const f = on => { S.des.off.silencio = on ? 0 : 1; S.spells = { fogo: 2, raio: 2, gelo: 2, cura: 2 }; for (const k in spellReady) spellReady[k] = 0; S.wave = 12; startHorde(); __anda(40); const n = SPELLS.filter(s => spellLeft(s) > 0).map(s => s.id); endHorde(false); __anda(3); return n; }; return [f(false), f(true)]; }');
    ok(!v[0].length && v[1].includes('fogo') && v[1].includes('raio') && v[1].includes('gelo') && !v[1].includes('cura'), 'Voz do Cajado errada ' + JSON.stringify(v));
    // mãos atadas e toque contínuo
    const r = await sim('() => { const k = {}; S.des.on = "maos"; k.mpc = mpc(); S.des.on = null; k.livre = mpc() > 1; S.des.on = "vidro"; const w = wallMax(); S.des.on = null; k.wall = wallMax() / w; S.des.on = "furia"; const h = pactMul.hp(); S.des.on = null; k.hp = h / pactMul.hp(); const d = towerDps(); S.des.w.furia = 1; k.dmg = towerDps() / d; S.des.on = "noite"; toDay(); k.dia = CYC.left; S.des.on = null; toDay(); k.diaN = CYC.left; const g = wallRegen(); S.des.w.noite = 1; k.reg = wallRegen() - g; CYC.left = 1e6; return k; }');
    ok(r.mpc === 1 && r.livre && Math.abs(r.wall - 3) < 1e-9 && r.hp === 2 && Math.abs(r.dmg - 1.25) < 1e-9 && r.dia === 25 && r.diaN === 90 && Math.abs(r.reg - 0.01) < 1e-9, 'regra errada ' + JSON.stringify(r));
    const q = await sim('() => { S.mana = 1e30; S.lifeMana = 1e12; S.castle = 5; S.des.on = "poucos"; buyQty = 100; buyGen(GENS[0]); buyGen(GENS[0]); const a = S.gens.faisca; buyQty = "max"; buyGen(GENS[1]); const b = S.gens.vela; renderShop(true); const c = famEls.faisca.disabled; S.des.on = null; buyQty = 10; buyGen(GENS[0]); return [a, b, c, S.gens.faisca]; }'); ok(q.join() === '25,25,true,35', 'Poucos Amigos errado ' + q);
    ok(await sim('() => { S.des.w.poucos = 1; S.shards = 500; S.arsenal = {}; S.spells = {}; __anda(60); const c = S.shards < 500 && Object.keys(S.arsenal).length + Object.keys(S.spells).length > 0; S.des.off.poucos = 1; S.shards = 500; const n = JSON.stringify(S.arsenal); __anda(30); return c && JSON.stringify(S.arsenal) === n && S.shards === 500; }'), 'Mestre de Armas errado');
    // segundo fôlego: só uma vez por horda
    ok(await sim('() => { S.des.w.vidro = 1; S.arsenal = {}; startHorde(); __anda(5); wall = 0; __anda(1); const a = H_.active && wall > wallMax() * 0.3; wall = 0; __anda(1); const b = !H_.active; toDay(); CYC.left = 1e6; return a && b; }'), 'Segundo Fôlego errado');
    await sim(aba); await foto(p, 'vencidos'); ok(!m.erros.length, 'erro no jogo: ' + m.erros[0]); await m.ctx.close();
  },
  async celular({ abrir, foto, ok }) {
    const m = await abrir('celular', { awakenings: 6, bestWave: 164, des: { on: 'furia', m: 41, next: null, b: 9, w: { silencio: 1, maos: 1 }, off: {} } }), { p, sim } = m;
    ok(await sim('() => desAlvo(desDe("vidro")) === 41'), 'a meta não acompanha o recorde'); await foto(p, 'celular-torre');
    await sim('() => { SHEET.set(true); __anda(3); document.getElementById("desChip").click(); __anda(20); }'); ok(await sim('() => curTab === "awk" && !SHEET.min'), 'a etiqueta não abriu a aba'); await foto(p, 'celular-lista');
    // segurar o dedo: 6 toques por segundo; arrastar não conta
    const t = await p.evaluate(() => { const c = document.getElementById('sky'), ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 5, pointerType: 'touch', clientX: x, clientY: y, button: 0, bubbles: true })); const S_ = () => __sim('() => S.totalClicks'); const a = S_(); ev('pointerdown', 195, 260); __anda(24); const b = S_(); ev('pointerup', 195, 260); const c2 = S_(); ev('pointerdown', 195, 260); ev('pointermove', 260, 260); __anda(24); ev('pointerup', 260, 260); return [b - a, c2 - b, S_() - c2]; });
    ok(t[0] >= 10 && t[0] <= 13 && !t[1] && !t[2], 'Toque Contínuo errado ' + t);
    await p.evaluate(() => { const b = document.querySelector('[data-dx]'); b.click(); b.click(); }); ok(await sim('() => !S.des.on && !S.des.w.furia'), 'desistir errado');
    // tempo fora conta para a meta, e vencer os seis dá os dois visuais
    ok(await sim('() => { S.des.on = "noite"; S.des.m = 3; S.des.b = 0; S.wave = 1; S.truce = false; offlineWaves(3600); __anda(8); return !S.des.on && !!S.des.w.noite; }'), 'hordas com o jogo fechado não contaram');
    ok(await sim('() => { ["poucos", "vidro"].forEach(k => S.des.w[k] = 1); S.des.on = "furia"; S.des.m = 3; S.des.b = 3; __anda(8); return !!S.skins.own["mage:provas"] && !!S.skins.own["pet:provas"]; }'), 'os seis não deram os visuais');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'a tela do celular estourou para o lado'); await foto(p, 'celular-seis'); ok(!m.erros.length, 'celular: erro no jogo: ' + m.erros[0]); await m.ctx.close();
    const c = await abrir('pc', { awakenings: 6, des: { on: null, next: null, b: 0, w: Object.fromEntries(['silencio', 'maos', 'poucos', 'vidro', 'furia', 'noite'].map(k => [k, 1])), off: {} } });
    await c.sim('() => { wearSkin("mage", "provas"); wearSkin("pet", "provas"); __anda(20); camYaw = 0; camPitch = 0.12; camZoom = camZoomT = 0.3; lastDrag = Date.now(); __anda(10); camZoom = camZoomT = 0.12; camPitch = 0.12; __anda(1); }'); await foto(c.p, 'premios'); ok(!c.erros.length, 'prêmios: erro no jogo: ' + c.erros[0]); await c.ctx.close();
  },
});
