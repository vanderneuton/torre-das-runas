// Equilíbrio das hordas: pulo das hordas fracas, Colheita da Noite e feitiços que crescem com a cadência.
// Uso: node testes/hordas.js     Prints em testes/hordas/ (celular e PC).
const { palco } = require('./palco');
const VENCE = n => `() => { if (H_.active) endHorde(false); __anda(2); CYC.phase = 'night'; S.wave = ${n}; startHorde(); __anda(3); H_.enemies.forEach(e => { e.hp = 0; }); endHorde(false); return S.wave; }`;
async function regras(m, ok) {
  const { sim } = m;
  // forte: uma torre que derruba tudo; fraca: a que mal atira
  await sim('() => { S.des && (S.des.on = null); S.lifeMana = Math.max(S.lifeMana, 1e9); S.arsenal = { dano: 25, cad: 25, muralha: 25 }; S.bestWave = 64; }');
  let r = await sim('() => { let n = 2; while (hordaPeso(n) <= HFACIL) n++; return { facil: n, p1: hordaProx(1), rec: S.bestWave }; }');
  ok(r.p1 === Math.max(2, Math.min(r.facil, 65)), 'pulo errado ' + JSON.stringify(r));
  ok(await sim('() => { S.bestWave = 7; const p = hordaProx(7); S.bestWave = 64; return p <= 10; }'), 'pulou um chefe acima do recorde');
  ok(await sim(VENCE(1)) === r.p1, 'a vitória não levou à horda certa');
  ok(await sim('() => { S.gens = Object.fromEntries(GENS.map(g => [g.id, 0])); const a = S.arsenal, u = S.runes; S.arsenal = {}; S.runes = 0; const p = hordaProx(60); S.arsenal = a; S.runes = u; return p === 61; }'), 'torre fraca pulou horda');
  // Desafio do Despertar: só até a metade da meta
  ok(await sim('() => { S.gens.faisca = 500; S.gens.dragao = 500; const D = S.des; S.des = { on: "furia", m: 40, b: 0, w: {}, off: {} }; const p = hordaProx(1); S.des = D; return p <= 20 && p >= 2; }'), 'desafio: pulo passou da metade da meta');
  // Colheita da Noite: base + bônus da noite, uma vez, e nada na derrota
  r = await sim(`() => { S.path = null; const go = (lost, lua) => { S.ench.lua = lua; _mc.v = -1; CYC.phase = 'night'; H_.active = false; CYC.dia = 90; CYC.lost = lost; const m = mps() / nightMult(), a = S.lifeMana, s = colheitaSecs(), v = colheita(); return [v / m, s, (S.lifeMana - a) / v, CYC.dia]; }; const rel = S.relics; S.relics = {}; const o = [go(false, 0), go(false, 5), go(true, 5)]; S.relics = rel; return o; }`);
  ok(Math.abs(r[0][0] - r[0][1]) < 1e-6 && r[1][0] > r[0][0] + 80 && r[2][0] === 0 && r[1][3] === 0, 'colheita errada ' + JSON.stringify(r));
  // o amanhecer paga sozinho, e abrir o jogo não paga
  ok(await sim('() => { CYC.phase = "night"; CYC.dia = 90; CYC.lost = false; CYC.left = 0.1; COLH.v = 0; __anda(3); return CYC.phase === "day" && COLH.v > 0; }'), 'amanheceu sem a colheita');
  ok(await sim('() => { const c = S.arsenal.cad; S.arsenal.cad = 0; const a = spellDps() / towerDps(), x = cadMul(); S.arsenal.cad = 25; const b = spellDps() / towerDps(), y = cadMul(); S.arsenal.cad = c; return Math.abs(b / a - Math.sqrt(y / x)) < 1e-9 && b > a; }'), 'feitiços não cresceram com a cadência');
}
const cena = async (m, foto, pre) => {
  await m.sim('() => { S.bestWave = 64; S.arsenal = { dano: 25, cad: 25, muralha: 25 }; S.gens.dragao = 500; }'); await m.sim(VENCE(3)); await foto(m.p, pre + '-vitoria');
  await m.p.evaluate(() => {}); await m.sim('() => { __anda(30); CYC.phase = "night"; CYC.dia = 90; CYC.lost = false; CYC.left = 0.1; __anda(4); }'); await foto(m.p, pre + '-colheita');
};
palco('hordas', 'hordas, Colheita da Noite e feitiços', {
  async pc({ abrir, foto, ok }) { const m = await abrir('pc'); await cena(m, foto, 'pc'); await regras(m, ok); ok(!m.erros.length, 'erro no jogo: ' + m.erros[0]); await m.ctx.close(); },
  async celular({ abrir, foto, ok }) { const m = await abrir('celular'); await cena(m, foto, 'celular'); ok(!m.erros.length, 'celular: erro no jogo: ' + m.erros[0]); await m.ctx.close(); },
});
