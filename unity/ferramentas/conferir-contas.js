// Compara as contas do Unity com as do jogo atual. Uso: node unity/ferramentas/conferir-contas.js
const abrir = require('./abrir-jogo'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
// sorteia a Árvore Rúnica, o caminho, as relíquias, o bestiário e a dificuldade, dos dois lados iguais
const sorteia = (s, R, nivel) => {
  s.marco = 1 + Math.floor(R() * 10 * nivel); s.awakenings = s.awakenings || 0; s.path = R() < 0.35 ? 'luz' : R() < 0.55 ? 'trevas' : null; s.ench = {}; s.chc = {}; s.runeSpent = Math.floor(R() * (s.runes || 0));
  for (const e of ENCH) if (R() < nivel * 0.9) { s.ench[e.id] = R() < 0.6 ? e.max : 1 + Math.floor(R() * e.max); if (e.choice && !s.chc[e.choice]) s.chc[e.choice] = e.id; }
  RELICS.forEach(r => { if (R() < nivel) s.relics[r.id] = Math.floor(R() * 60 * nivel); }); FOES.forEach(f => s.best[f.id] = Math.floor(R() * R() * (f.boss ? 300 : 26000) * nivel)); PACTS.forEach(p => { s.pacts[p.id] = Math.floor(R() * (p.max + 1) * nivel * 0.4); s.pacts['_' + p.id] = s.pacts[p.id] + Math.floor(R() * 2); });
};
const extra = s => ({ marco: s.marco, caminho: s.path || '', runasGastas: s.runeSpent, nos: Object.entries(s.ench).map(([id, n]) => ({ id, n })), escolhas: Object.values(s.chc), reliquias: RELICS.map(r => s.relics[r.id] || 0), bestiario: FOES.map(f => s.best[f.id] || 0), pactos: PACTS.map(p => s.pacts[p.id] || 0), pactosPagos: PACTS.map(p => s.pacts['_' + p.id] || 0) });
const naPagina = () => {
  const D = window.__arg, guarda = S, casos = [], R = Math.random, tem = D.melhorias.map(m => m.id);
  for (let k = 0; k < 60; k++) {
    const s = fresh(), nivel = k / 59, vida = k ? Math.pow(10, R() * 4 + nivel * 60) : 0; s.lifeMana = s.allTimeMana = vida; s.mana = vida * R(); s.totalClicks = Math.floor(R() * R() * 20000); s.afinidade = Math.floor(R() * nivel * 300000); s.runes = Math.floor(R() * nivel * 300); s.awakenings = R() < 0.5 ? 0 : 3;
    GENS.forEach((g, i) => { if (R() < 0.3 + nivel) s.gens[g.id] = Math.floor(R() * 220 * Math.max(0, nivel * 2 - i / 14 + 0.1)); }); for (const id of tem) if (R() < nivel * 0.8) s.upgrades[id] = true;
    ARSENAL.forEach(a => s.arsenal[a.id] = Math.floor(R() * 26 * nivel)); SPELLS.forEach(f => s.spells[f.id] = Math.floor(R() * 11 * nivel)); s.wave = 1 + Math.floor(R() * nivel * 90); s.bestWave = s.wave + Math.floor(R() * 5); s.serie = Math.floor(R() * 20 * nivel); ['trolls', 'gosmas', 'sinfonias'].forEach(q => s[q] = Math.floor(R() * nivel * 300)); if (k % 4) sorteia(s, R, nivel); else { s.marco = 1; s.path = null; s.ench = {}; s.chc = {}; } s.bestCombo = Math.floor(R() * 110); s.waves = Math.floor(R() * 200); s.discharges = Math.floor(R() * 200); blessDay = k % 7; CYC.phase = k % 3 ? 'day' : 'night';
    S = s; UPV++; casos.push({ dia: blessDay, noite: CYC.phase === 'night', arv: [enchFree(), runeGainMult(), wallRegen(), dropChance(), nightMult(), pactMul.loot(), bestMult(), enchSeed(), comboWin(), comboMult.call ? comboCap() : 0, offWaveHrs() === Infinity ? 1e9 : offWaveHrs(), pathSwapCost()], sim: [1, 7, 12, 20, 25, 33, 47].map(simWave), nos: ENCH.map(e => [enchCost(e), enchOpen(e) ? 1 : 0, enchOn(e.id)]), pac: PACTS.map(p => pactPaid(p.id) > pactLvl(p.id) ? 0 : pactCost(p)), rel: RELICS.map(r => relicVal(r.stat)), anel: TREE_BR.map(b => enchFxCalc().brk[b.id] || 0), bat: [towerDps(), shotDps(), spellDps(), clickDmg(), wallMax(), lootMult(), slowMult(), fireRate(), hordeLvl(), hordaProx(s.wave), foeAtk(FOES[0]), hordesOpen() ? 1 : 0], ars: ARSENAL.map(armCost), fei: SPELLS.map(f => [spellCost(f), spellCd(f), f.id === 'cura' ? spellHeal(spellPow(f)) : f.id === 'cadeia' ? spellHops(spellLvl(f.id)) : f.id === 'vento' ? spellPush(spellLvl(f.id)) : spellCold()]), s: { arsenal: ARSENAL.map(a => s.arsenal[a.id]), feiticos: SPELLS.map(f => s.spells[f.id]), horda: s.wave, recorde: s.bestWave, melhorCombo: s.bestCombo, ondas: s.waves, descargas: s.discharges, ...extra(s), serie: s.serie, trolls: s.trolls, gosmas: s.gosmas, sinfonias: s.sinfonias, mana: s.mana, manaTorre: vida, manaTotal: vida, runas: s.runes, toques: s.totalClicks, afinidade: s.afinidade, despertares: s.awakenings, familiares: GENS.map(g => s.gens[g.id] || 0), melhorias: Object.keys(s.upgrades) }, fi: fi(), mps: mps(), mpc: mpc(), runas: awakeGain(),
      fam: GENS.map((g, i) => [genRate(g), costOf(g, 1), costOf(g, 10), maxAfford(g), unlockedGen(i) || s.gens[g.id] > 0 ? 1 : 0]), mel: tem.map(id => { const u = UPGRADES.find(x => x.id === id); return [u.cost, u.req(s) ? 1 : 0]; }) });
  }
  S = guarda; UPV++; const numeros = [0, 0.1, 0.25, 1.5, 9.95, 12.34, 99.95, 100, 999, 999.9, 1000, 1005, 1234, 59, 3600, 7325, 99999, 123456, 1e6, 12.345e6, 2.5e15]; for (let i = 0; i < 80; i++) numeros.push(Math.pow(10, R() * 90)); return { casos, numeros: numeros.map(n => [n, fmt(n), fmt2(n), fmtTime(n)]) };
};
// batalhas inteiras: o jogo atual luta com a sorte presa num número, anotando tudo a cada meio segundo; o C# tem que lutar igual
const batalhas = () => {
  const L = [], sorte = Math.random, agora = performance.now, guarda = S; let T = 0; performance.now = () => T * 1000;
  for (let k = 0; k < 48; k++) {
    const R = (a, b) => a + (b - a) * ((k * 7919 % 101) / 101 * 0.5 + (k * 31 % 17) / 17 * 0.5), n = [1, 3, 5, 7, 10, 13, 15, 20, 25, 28, 32, 50][k % 12], forca = [0.002, 0.01, 0.04, 0.3][k >> 2 & 3], s = fresh(), fix = 0.05 + (k * 37 % 91) / 100;
    s.intro = 1; INTRO.on = false; s.lifeMana = s.allTimeMana = s.mana = Math.pow(10, 5 + n / 6); s.wave = n; s.bestWave = n - (k % 2); s.serie = k % 13; ARSENAL.forEach((a, i) => s.arsenal[a.id] = Math.floor(Math.min(25, n / 6 + (k * (i + 3)) % 3))); SPELLS.forEach((f, i) => s.spells[f.id] = (k + i) % 5 ? 1 + (k * (i + 2)) % 10 : 0);
    if (k % 3 === 0) for (const id of ['fogo2', 'raio2', 'gelo2', 'cura2', 'tempestade', 'furacao', 'ciclone', 'acorde', 'baluarte', 'estandarte', 'selo', 'martelo', 'dissolver', 'geleia']) s.upgrades[id] = true;
    { let a = k * 7717 + 11; const Q = () => (a = (a * 16807) % 2147483647) / 2147483647; Q(); if (k % 4) sorteia(s, Q, 0.35 + (k % 5) * 0.1); else { s.marco = 1; s.path = null; s.ench = {}; s.chc = {}; } if (k % 5 === 1) for (const id of ['vigia', 'guardiao', 'luz4', 'tre3', 'tre4']) s.upgrades[id] = true; blessDay = k % 7; CYC.phase = 'night'; }
    S = s; UPV++; { const alvo = 15 * Math.pow(1.28, hordeLvl() - 1) * waveCount(n) * 2.2 / 25 * forca; let g = GENS.length - 1; while (g > 0 && GENS[g].atk > alvo) g--; S.gens[GENS[g].id] = Math.max(1, Math.round(alvo / GENS[g].atk / towerDps() * 3)); UPV++; }
    const entra = { ...extra(s), arsenal: ARSENAL.map(a => s.arsenal[a.id]), feiticos: SPELLS.map(f => s.spells[f.id]), horda: n, recorde: s.bestWave, serie: s.serie, mana: s.mana, manaTorre: s.lifeMana, manaTotal: s.lifeMana, familiares: GENS.map(g => s.gens[g.id] || 0), melhorias: Object.keys(s.upgrades) };
    Math.random = () => fix; for (const q in spellReady) delete spellReady[q]; for (const q in spellMin) delete spellMin[q]; SINF.list = []; RAIO.ang = 0; RAIO.via = 0; RAIO.hitT = 0; SHOTS.length = 0; H_.active = false; H_.enemies = []; H_.toSpawn = []; startHorde();
    const tipos = H_.toSpawn.map((f, i) => f.boss ? FOES.indexOf(f) : [0, 1, 2, 4, 5, 6, 8, 9, 10, 11][(i * 7 + k) % (n < 7 ? 3 : n < 20 ? 8 : 10)]); H_.toSpawn = tipos.map(i => FOES[i]);
    const notas = [], dt = 1 / 30; let p = 0;
    for (; p < 5400 && H_.active; p++) { T += dt; updateShots(dt); updateHorde(dt, T); if (!H_.active) break;
      if (k % 2 && p % 15 === 7) { const f = SPELLS[(p / 15 | 0) % 6]; if (spellLvl(f.id) && spellLeft(f) <= 1e-7) { const e = H_.enemies.find(x => x.hp > 0); if (e) castSpell(f, f.aim ? foePos(e) : null); } }
      if (k % 3 && p % 9 === 4) { const e = H_.enemies.find(x => x.hp > 0); if (e) damage(e, e.small && has('dissolver') ? e.hp + 1 : clickDmg() * (e.f.armor && has('martelo') ? 3 : 1)); }
      if (k % 4 > 1 && p % 11 === 5 && GP.id) { if (GOLPES[GP.id].toques) golpeHit(GP.x, GP.y); else { const v = GP.voa.find(x => x.vivo && x.t >= 0); if (v) v.vivo = false; } }
      if (p % 15 === 0) notas.push([wall, H_.enemies.length, H_.enemies.reduce((t, e) => t + e.hp, 0), H_.enemies.reduce((t, e) => t + e.d, 0), S.shards, H_.shots.length]); }
    L.push({ entra, relics: RELICS.map(r => S.relics[r.id] || 0), best: FOES.map(f => S.best[f.id] || 0), dia: blessDay, fix, tipos, p, notas, fim: [S.wave, S.bestWave, S.shards, S.mana, S.serie, S.kills || 0, S.sinfonias || 0, CYC.lost ? 1 : 0] });
  }
  Math.random = sorte; performance.now = agora; S = guarda; UPV++; return L;
};
const pega = `const sorteia = ${sorteia}, extra = ${extra};`;
(async () => {
  const dados = path.join(__dirname, '../TorreDasRunas/Assets/Resources/dados.json'), { browser, sim } = await abrir({ v: 3, eco253: 1, bal282: 1, castle: 5, intro: 1, gens: {}, upgrades: {} }); const r = await sim(`(() => { ${pega} return (${naPagina})(); })`, JSON.parse(fs.readFileSync(dados))); r.batalhas = await sim(`(() => { ${pega} return (${batalhas})(); })`); await browser.close();
  const f = path.join(__dirname, '../../testes/.cache/contas.json'); fs.writeFileSync(f, JSON.stringify(r)); process.exit(spawnSync('dotnet', ['run', '--project', path.join(__dirname, 'conferir-contas'), '--', dados, f], { stdio: 'inherit' }).status);
})();
