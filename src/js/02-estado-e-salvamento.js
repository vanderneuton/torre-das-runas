/* ================= ESTADO ================= */
function fresh(keep) {
  const gens = {}; GENS.forEach(g => gens[g.id] = 0);
  const k = keep || {};
  return {
    v: 3, eco253: 1, bal282: 1, castle: 1, diff: k.diff || 0, mana: 0, lifeMana: 0, allTimeMana: k.allTimeMana || 0, totalClicks: 0, gens, upgrades: {},
    runes: k.runes || 0, marco: k.marco || 1, marcoSeen: k.marcoSeen || 0, autoTree: !!k.autoTree, chc: k.chc || {}, chcAw: k.chcAw || {}, chcV: k.chcV || 0, refundAw: k.refundAw === undefined ? -1 : k.refundAw, escBr: k.escBr || '', intro: 0, awakenings: k.awakenings || 0, cometsCaught: k.cometsCaught || 0, buff: null,
    shards: k.shards || 0, wave: 1, bestWave: k.bestWave || 0, kills: k.kills || 0,
    relics: k.relics || {}, arsenal: k.arsenal || {}, pacts: k.pacts || {}, spells: k.spells || {},
    merBought: k.merBought || 0, rains: k.rains || 0, snowmen: k.snowmen || 0, forja: k.forja || 0, fLuz: k.fLuz || 0, fRun: k.fRun || 0, cajSkin: Object.assign({}, k.cajSkin), rifts: k.rifts || 0, wisps: k.wisps || 0, leys: k.leys || 0, leyMax: k.leyMax || 0, meteors: k.meteors || 0, runcs: k.runcs || 0, runcDrops: k.runcDrops || 0, runcBest: k.runcBest || 0, craters: k.craters || 0, duels: k.duels || 0, duelLv: k.duelLv || 0, duelLoss: k.duelLoss || 0, alq: k.alq || { cur: null, end: 0, t: 0, inv: {}, act: {}, brews: 0, drinks: 0 }, ecos: k.ecos || 0, balloons: k.balloons || 0, ecoBest: k.ecoBest || 0, cofre: k.cofre || { amt: 0, t0: 0, n: 0, gain: 0, best: 0 }, fus: k.fus && Array.isArray(k.fus.g) ? k.fus : { g: [0, 0, 0, 0, 0, 0, 0, 0], c: 0, n: 0, best: 0, drops: 0 }, contr: k.contr || { offer: -1, cur: null, next: Date.now() + 120000, done: 0, fail: 0 }, res: k.res || { cur: null, end: 0, t: 0, lv: {}, done: 0 }, wheel: k.wheel || { next: 0, n: 0, jack: 0, tok: 0 }, chests: k.chests || { n: 0, gold: 0 }, xmas: k.xmas || null, xmasTotal: k.xmasTotal || 0, fest: k.fest || {}, reino: k.reino || null, des: k.des || null, ceu: k.ceu || null, hist: k.hist || { n: 0, v: {} }, gig: k.gig || null, gigantes: k.gigantes || 0, abas: k.abas || { a: {}, v: {} }, bolts: k.bolts || 0, flies: k.flies || 0, jars: k.jars || 0, bloods: k.bloods || 0, bloodWins: k.bloodWins || 0, bloodPity: k.bloodPity || 0, daily: k.daily || null, dailySets: k.dailySets || 0, ench: k.ench || {}, ach: k.ach || {}, gift: k.gift || { last: '', streak: 0, total: 0 }, well: k.well || { next: 0, n: 0, wish: 0 }, fish: k.fish || {}, garden: k.garden || { plots: [], harv: 0, buff: 0, kinds: {} }, best: k.best || (k.trolls || k.lichs ? { troll: k.trolls || 0, lich: k.lichs || 0 } : {}), auto: k.auto || { gen: false, upg: false }, rainbows: k.rainbows || 0, consts: k.consts || {}, constTotal: k.constTotal || 0, skins: k.skins || { mage: 'classico', pet: 'natural', own: {} }, pet: k.pet || { xp: 0, meals: 5, mealT: Date.now(), name: '', lastPet: 0, fed: 0, finds: 0 }, trolls: k.trolls || 0, gosmas: k.gosmas || 0, discharges: k.discharges || 0, sinfonias: k.sinfonias || 0, cargas: k.cargas || 0, compassos: k.compassos || 0, ritmoBest: k.ritmoBest || 0, trn: k.trn || {}, trnUp: k.trnUp || {}, cps: k.cps || {}, truce: !!k.truce, mem: k.mem || { until: 0, mult: 1, next: 0, best: 0, n: 0 }, rajadas: k.rajadas || 0, serie: k.serie || 0, afinidade: k.afinidade || 0, transbordos: k.transbordos || 0, centelhas: k.centelhas || 0, focoMax: k.focoMax || 0, erupcoes: k.erupcoes || 0, lichs: k.lichs || 0, golpes: k.golpes || 0, golpeViu: k.golpeViu || 0, bestCombo: k.bestCombo || 0, waves: k.waves || 0, path: k.path || null, lastSave: Date.now(), started: k.started || Date.now()
  };
}
let S = fresh();
function load() {
  let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch (e) {}
  if (!raw) return false;
  try {
    const d = JSON.parse(raw); const b = fresh(), gens0 = b.gens;
    S = Object.assign(b, d); S.gens = Object.assign(gens0, d.gens || {}); // familiares novos começam em 0 em saves antigos
    GENS.forEach(g => { if (!Number.isFinite(S.gens[g.id])) S.gens[g.id] = 0; });
    if (!d.abas) S.abas = { tudo: 1, a: {}, v: {} }; // v292: quem já jogava continua com tudo aberto
    if (!d.castle) { // v259: saves de antes do castelo ganham a expansão que já usam (familiares, jardim, poço e pesca), para ninguém perder nada
      let l = 1; GENS.forEach(g => { if (S.gens[g.id] > 0) l = Math.max(l, GEN_CASTLE[g.id] || 1); });
      if (S.garden && S.garden.plots && S.garden.plots.some(Boolean)) l = Math.max(l, 2); if (S.well && S.well.n) l = Math.max(l, 3); if (S.fish && Object.keys(S.fish).length) l = Math.max(l, 4); S.castle = l; }
    // conserto: na v20 saves antigos ficavam sem a Fênix e a mana virava "nada"; recupera uma estimativa pelo que já foi gasto
    if (!Number.isFinite(S.lifeMana) || !Number.isFinite(S.mana) || !Number.isFinite(S.allTimeMana)) {
      let spent = 0; GENS.forEach(g => { const n = S.gens[g.id]; if (n > 0) spent += g.base * (Math.pow(GROW, n) - 1) / (GROW - 1); });
      UPGRADES.forEach(u => { if (S.upgrades && S.upgrades[u.id]) spent += u.cost; });
      if (!Number.isFinite(S.mana)) S.mana = 0;
      if (!Number.isFinite(S.lifeMana)) S.lifeMana = spent + S.mana;
      if (!Number.isFinite(S.allTimeMana)) S.allTimeMana = S.lifeMana;
      S.repaired = true;
    }
    if (!d.marco) { let m = 1; Object.keys(S.ench || {}).forEach(id => { if (S.ench[id] > 0 && ENCH.find(e => e.id === id)) m = Math.max(m, enchRing(id)); }); S.marco = Math.min(MARCO_MAX, m);
      S.ench = S.ench || {}; if ((S.awakenings || 0) >= 1 || fi(S) >= 5) S.ench.autofam = 1; if ((S.awakenings || 0) >= 2 || fi(S) >= 9) S.ench.autoupg = 1; }
    if (S.trn) Object.values(S.trn).forEach(t => { if (t && t.lv > TRN_MAX) { t.lv = TRN_MAX; t.xp = 0; } });
    if (d.intro === undefined) S.intro = 1;
    if (S.cofre && S.cofre.amt > 0) { try { S.mana += cofreVal(); } catch (e) { S.mana += S.cofre.amt; } S.cofre.amt = 0; } // v239: Cofre Rúnico saiu do jogo; a mana guardada volta
    S.upgrades = d.upgrades || {}; S.relics = d.relics || {}; S.arsenal = d.arsenal || {}; S.pacts = d.pacts || {}; S.spells = d.spells || {};
    if (!d.eco253) { // v253: economia nova. Saves antigos com runas demais: as runas viram um valor justo para o marco onde a pessoa está; marcos e nós comprados ficam
      const m = marco(), old = S.runes || 0, cap = m < MARCO_MAX ? Math.round(Math.max(MARCO_NEED[m], MARCO_NEED[m + 1] * 0.6)) : Math.round(MARCO_NEED[MARCO_MAX] * 1.5);
      if (old > cap) { S.runes = cap; S.runeSpent = Math.min(S.runeSpent || 0, cap); setTimeout(() => toast(`Economia reequilibrada (v253): suas ${fmt(old)} runas viraram ${fmt(cap)}. Seus marcos e os nós da árvore continuam todos seus.`, 12000, ['gem', '#b59cff']), 4500); }
      S.eco253 = 1;
    }
    if (!d.bal282) S.bal282 = 0; // v282: hordaAjuste() (js/15) acerta o número da horda ao abrir o jogo
    if (!d.v || d.v < 2) { // ajuste de ritmo da v2: ninguém perde andares já conquistados no protótipo
      S.v = 2;
    }
    return true;
  } catch (e) { return false; }
}
let SAVE_LOCK = false; // v285: ligado enquanto a página recarrega com uma cópia restaurada
function save() { if (SAVE_LOCK) return; S.lastSave = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }

