// Compara as contas do Unity com as do jogo atual. Uso: node unity/ferramentas/conferir-contas.js
const abrir = require('./abrir-jogo'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const naPagina = () => {
  const D = window.__arg, guarda = S, casos = [], R = Math.random, tem = D.melhorias.map(m => m.id);
  for (let k = 0; k < 60; k++) {
    const s = fresh(), nivel = k / 59, vida = k ? Math.pow(10, R() * 4 + nivel * 60) : 0; s.lifeMana = s.allTimeMana = vida; s.mana = vida * R(); s.totalClicks = Math.floor(R() * R() * 20000); s.afinidade = Math.floor(R() * nivel * 300000); s.runes = Math.floor(R() * nivel * 300); s.awakenings = R() < 0.5 ? 0 : 3;
    GENS.forEach((g, i) => { if (R() < 0.3 + nivel) s.gens[g.id] = Math.floor(R() * 220 * Math.max(0, nivel * 2 - i / 14 + 0.1)); }); for (const id of tem) if (R() < nivel * 0.8) s.upgrades[id] = true;
    S = s; UPV++; casos.push({ s: { mana: s.mana, manaTorre: vida, manaTotal: vida, runas: s.runes, toques: s.totalClicks, afinidade: s.afinidade, despertares: s.awakenings, familiares: GENS.map(g => s.gens[g.id] || 0), melhorias: Object.keys(s.upgrades) }, fi: fi(), mps: mps(), mpc: mpc(), runas: awakeGain(),
      fam: GENS.map((g, i) => [genRate(g), costOf(g, 1), costOf(g, 10), maxAfford(g), unlockedGen(i) || s.gens[g.id] > 0 ? 1 : 0]), mel: tem.map(id => { const u = UPGRADES.find(x => x.id === id); return [u.cost, u.req(s) ? 1 : 0]; }) });
  }
  S = guarda; UPV++; const numeros = [0, 0.1, 0.25, 1.5, 9.95, 12.34, 99.95, 100, 999, 999.9, 1000, 1005, 1234, 59, 3600, 7325, 99999, 123456, 1e6, 12.345e6, 2.5e15]; for (let i = 0; i < 80; i++) numeros.push(Math.pow(10, R() * 90)); return { casos, numeros: numeros.map(n => [n, fmt(n), fmt2(n), fmtTime(n)]) };
};
(async () => {
  const dados = path.join(__dirname, '../TorreDasRunas/Assets/Resources/dados.json'), { browser, sim } = await abrir({ v: 3, eco253: 1, bal282: 1, castle: 5, intro: 1, gens: {}, upgrades: {} }); const r = await sim(naPagina, JSON.parse(fs.readFileSync(dados))); await browser.close();
  const f = path.join(__dirname, '../../testes/.cache/contas.json'); fs.writeFileSync(f, JSON.stringify(r)); process.exit(spawnSync('dotnet', ['run', '--project', path.join(__dirname, 'conferir-contas'), '--', dados, f], { stdio: 'inherit' }).status);
})();
