// Compara as contas do Unity com as do jogo atual. Uso: node unity/ferramentas/conferir-contas.js
const abrir = require('./abrir-jogo'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const naPagina = () => {
  BLESS.forEach(b => b.v = 1); // a Bênção do Dia ainda não existe na versão em Unity
  const D = window.__arg, guarda = S, casos = [], R = Math.random, tem = D.melhorias.map(m => m.id);
  for (let k = 0; k < 60; k++) {
    const s = fresh(), nivel = k / 59, vida = k ? Math.pow(10, R() * 4 + nivel * 60) : 0; s.lifeMana = s.allTimeMana = vida; s.mana = vida * R(); s.totalClicks = Math.floor(R() * R() * 20000); s.afinidade = Math.floor(R() * nivel * 300000); s.runes = Math.floor(R() * nivel * 300); s.awakenings = R() < 0.5 ? 0 : 3;
    GENS.forEach((g, i) => { if (R() < 0.3 + nivel) s.gens[g.id] = Math.floor(R() * 220 * Math.max(0, nivel * 2 - i / 14 + 0.1)); }); for (const id of tem) if (R() < nivel * 0.8) s.upgrades[id] = true;
    ARSENAL.forEach(a => s.arsenal[a.id] = Math.floor(R() * 26 * nivel)); SPELLS.forEach(f => s.spells[f.id] = Math.floor(R() * 11 * nivel)); s.wave = 1 + Math.floor(R() * nivel * 90); s.bestWave = s.wave + Math.floor(R() * 5); s.serie = Math.floor(R() * 20 * nivel); ['trolls', 'gosmas', 'sinfonias'].forEach(q => s[q] = Math.floor(R() * nivel * 300));
    S = s; UPV++; casos.push({ bat: [towerDps(), shotDps(), spellDps(), clickDmg(), wallMax(), lootMult(), slowMult(), fireRate(), hordeLvl(), hordaProx(s.wave), foeAtk(FOES[0]), hordesOpen() ? 1 : 0], ars: ARSENAL.map(armCost), fei: SPELLS.map(f => [spellCost(f), spellCd(f), f.id === 'cura' ? spellHeal(spellPow(f)) : f.id === 'cadeia' ? spellHops(spellLvl(f.id)) : f.id === 'vento' ? spellPush(spellLvl(f.id)) : spellCold()]), s: { arsenal: ARSENAL.map(a => s.arsenal[a.id]), feiticos: SPELLS.map(f => s.spells[f.id]), horda: s.wave, recorde: s.bestWave, serie: s.serie, trolls: s.trolls, gosmas: s.gosmas, sinfonias: s.sinfonias, mana: s.mana, manaTorre: vida, manaTotal: vida, runas: s.runes, toques: s.totalClicks, afinidade: s.afinidade, despertares: s.awakenings, familiares: GENS.map(g => s.gens[g.id] || 0), melhorias: Object.keys(s.upgrades) }, fi: fi(), mps: mps(), mpc: mpc(), runas: awakeGain(),
      fam: GENS.map((g, i) => [genRate(g), costOf(g, 1), costOf(g, 10), maxAfford(g), unlockedGen(i) || s.gens[g.id] > 0 ? 1 : 0]), mel: tem.map(id => { const u = UPGRADES.find(x => x.id === id); return [u.cost, u.req(s) ? 1 : 0]; }) });
  }
  S = guarda; UPV++; const numeros = [0, 0.1, 0.25, 1.5, 9.95, 12.34, 99.95, 100, 999, 999.9, 1000, 1005, 1234, 59, 3600, 7325, 99999, 123456, 1e6, 12.345e6, 2.5e15]; for (let i = 0; i < 80; i++) numeros.push(Math.pow(10, R() * 90)); return { casos, numeros: numeros.map(n => [n, fmt(n), fmt2(n), fmtTime(n)]) };
};
// batalhas inteiras: o jogo atual luta com a sorte presa num número, anotando tudo a cada meio segundo; o C# tem que lutar igual
const batalhas = () => {
  const L = [], sorte = Math.random, agora = performance.now, guarda = S; let T = 0; performance.now = () => T * 1000; grantRelic = () => RARITY[0]; bestAdd = () => {};
  for (let k = 0; k < 48; k++) {
    const R = (a, b) => a + (b - a) * ((k * 7919 % 101) / 101 * 0.5 + (k * 31 % 17) / 17 * 0.5), n = [1, 3, 5, 7, 10, 13, 15, 20, 25, 28, 32, 50][k % 12], forca = [0.002, 0.01, 0.04, 0.3][k >> 2 & 3], s = fresh(), fix = 0.05 + (k * 37 % 91) / 100;
    s.intro = 1; INTRO.on = false; s.lifeMana = s.allTimeMana = s.mana = Math.pow(10, 5 + n / 6); s.wave = n; s.bestWave = n - (k % 2); s.serie = k % 13; ARSENAL.forEach((a, i) => s.arsenal[a.id] = Math.floor(Math.min(25, n / 6 + (k * (i + 3)) % 3))); SPELLS.forEach((f, i) => s.spells[f.id] = (k + i) % 5 ? 1 + (k * (i + 2)) % 10 : 0);
    if (k % 3 === 0) for (const id of ['fogo2', 'raio2', 'gelo2', 'cura2', 'tempestade', 'furacao', 'ciclone', 'acorde', 'baluarte', 'estandarte', 'selo', 'martelo', 'dissolver', 'geleia']) s.upgrades[id] = true;
    S = s; UPV++; { const alvo = 15 * Math.pow(1.28, hordeLvl() - 1) * waveCount(n) * 2.2 / 25 * forca; let g = GENS.length - 1; while (g > 0 && GENS[g].atk > alvo) g--; S.gens[GENS[g].id] = Math.max(1, Math.round(alvo / GENS[g].atk / towerDps() * 3)); UPV++; }
    const entra = { arsenal: ARSENAL.map(a => s.arsenal[a.id]), feiticos: SPELLS.map(f => s.spells[f.id]), horda: n, recorde: s.bestWave, serie: s.serie, mana: s.mana, manaTorre: s.lifeMana, manaTotal: s.lifeMana, familiares: GENS.map(g => s.gens[g.id] || 0), melhorias: Object.keys(s.upgrades) };
    Math.random = () => fix; for (const q in spellReady) delete spellReady[q]; for (const q in spellMin) delete spellMin[q]; SINF.list = []; RAIO.ang = 0; RAIO.via = 0; RAIO.hitT = 0; SHOTS.length = 0; H_.active = false; H_.enemies = []; H_.toSpawn = []; startHorde();
    const tipos = H_.toSpawn.map((f, i) => f.boss ? FOES.indexOf(f) : [0, 1, 2, 4, 5, 6, 8, 9, 10, 11][(i * 7 + k) % (n < 7 ? 3 : n < 20 ? 8 : 10)]); H_.toSpawn = tipos.map(i => FOES[i]);
    const notas = [], dt = 1 / 30; let p = 0;
    for (; p < 5400 && H_.active; p++) { T += dt; updateShots(dt); updateHorde(dt, T); if (!H_.active) break;
      if (k % 2 && p % 15 === 7) { const f = SPELLS[(p / 15 | 0) % 6]; if (spellLvl(f.id) && spellLeft(f) <= 1e-7) { const e = H_.enemies.find(x => x.hp > 0); if (e) castSpell(f, f.aim ? foePos(e) : null); } }
      if (k % 3 && p % 9 === 4) { const e = H_.enemies.find(x => x.hp > 0); if (e) damage(e, e.small && has('dissolver') ? e.hp + 1 : clickDmg() * (e.f.armor && has('martelo') ? 3 : 1)); }
      if (k % 4 > 1 && p % 11 === 5 && GP.id) { if (GOLPES[GP.id].toques) golpeHit(GP.x, GP.y); else { const v = GP.voa.find(x => x.vivo && x.t >= 0); if (v) v.vivo = false; } }
      if (p % 15 === 0) notas.push([wall, H_.enemies.length, H_.enemies.reduce((t, e) => t + e.hp, 0), H_.enemies.reduce((t, e) => t + e.d, 0), S.shards, H_.shots.length]); }
    L.push({ entra, fix, tipos, p, notas, fim: [S.wave, S.bestWave, S.shards, S.mana, S.serie, S.kills || 0, S.sinfonias || 0, CYC.lost ? 1 : 0] });
  }
  Math.random = sorte; performance.now = agora; S = guarda; UPV++; return L;
};
(async () => {
  const dados = path.join(__dirname, '../TorreDasRunas/Assets/Resources/dados.json'), { browser, sim } = await abrir({ v: 3, eco253: 1, bal282: 1, castle: 5, intro: 1, gens: {}, upgrades: {} }); const r = await sim(naPagina, JSON.parse(fs.readFileSync(dados))); r.batalhas = await sim(batalhas); await browser.close();
  const f = path.join(__dirname, '../../testes/.cache/contas.json'); fs.writeFileSync(f, JSON.stringify(r)); process.exit(spawnSync('dotnet', ['run', '--project', path.join(__dirname, 'conferir-contas'), '--', dados, f], { stdio: 'inherit' }).status);
})();
