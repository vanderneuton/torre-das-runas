/* ================= ABAS, DESPERTAR, TESTE ================= */
let curTab = 'fam', cardAcc = 0, _shopAcc = 0;
/* gaveta recolhível no celular: botão, arrastar para baixo/cima, tocar na aba aberta */
const SHEET = (() => {
  const root = document.documentElement, grip = $('sheetGrip'), mob = () => window.innerWidth <= 860;
  let min = false; try { min = localStorage.getItem('torre-gaveta') === 'min'; } catch (e) {}
  // tela cheia (pedido do Vander): no celular, o grimório ocupa a tela toda em qualquer aba; recolher a gaveta também sai dela
  const bc = document.createElement('button'); bc.type = 'button'; bc.className = 'cheiabtn'; document.querySelector('.book').append(bc);
  function cheia(v) {
    root.classList.toggle('cheia', !!v); bc.setAttribute('aria-pressed', String(!!v)); bc.setAttribute('aria-label', v ? 'Sair da tela cheia' : 'Ver em tela cheia');
    bc.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${v ? 'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6' : 'M9 3H3v6M15 3h6v6M9 21H3v-6M15 21h6v-6'}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  bc.addEventListener('click', e => { e.stopPropagation(); cheia(!root.classList.contains('cheia')); });
  cheia(false);
  let luta = false, antes = false; // v295 (pedido do Vander): na horda o grimório desce, fica só a setinha, e não dá para melhorar nada
  function horda(v) {
    if (v === luta) return; if (v) { antes = min; luta = true; if (mob()) set(true); } else { luta = false; if (mob()) set(antes); }
    root.classList.toggle('luta', luta); const b = document.querySelector('.book'); b.inert = luta && !mob();
  }
  function set(v) {
    if (!v && luta) return;
    if (v) cheia(false);
    min = !!v; root.classList.toggle('sheet-min', min);
    grip.setAttribute('aria-expanded', String(!min)); grip.setAttribute('aria-label', min ? 'Abrir o grimório' : 'Recolher o grimório');
    try { if (!luta) localStorage.setItem('torre-gaveta', min ? 'min' : 'open'); } catch (e) {}
    // v269: reenquadra a torre quando a gaveta abre ou fecha (antes isso dependia do desfoque do painel mudar o tamanho dele)
    setTimeout(() => { try { resize(); } catch (e) {} }, 0); setTimeout(() => { try { resize(); } catch (e) {} }, 400);
  }
  set(min);
  let y0 = null, moved = false;
  const down = e => { if (!mob()) return; y0 = e.clientY; moved = false; };
  const move = e => { if (y0 == null) return; const dy = e.clientY - y0; if (Math.abs(dy) > 36) { moved = true; set(dy > 0); y0 = null; } };
  const up = () => { y0 = null; };
  [grip, document.querySelector('.book .tabs')].forEach(el => el.addEventListener('pointerdown', down));
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  grip.addEventListener('click', () => { if (moved) { moved = false; return; } set(!min); });
  return { get min() { return min; }, set, horda, mob, swiped() { const m = moved; moved = false; return m; } };
})();
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
  if (SHEET.mob()) {
    if (SHEET.swiped()) return;
    if (SHEET.min) { SHEET.set(false); if (b.dataset.tab === curTab) return; }
    else if (b.dataset.tab === curTab) { SHEET.set(true); return; }
  }
  curTab = b.dataset.tab;
  document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
  ['fam','upg','war','rel','awk','pet','tre','lib','cos'].forEach(t => $('panel-' + t).hidden = t !== curTab);
  if (curTab === 'upg') { FORGEV.sig = ''; FUSV.sig = ''; }
  if (curTab === 'lib') { RESV.sig = ''; CONTRV.sig = ''; COFREV.sig = ''; dailyKey = ''; $('expList').dataset.sig = ''; GARV.sig = ''; renderLib(); }
  if (curTab === 'tre') { MEMV.sig = ''; TRNV.sig = {}; CPSV.sig = ''; TRNUPV.sig = ''; renderMem(); renderTrn(); renderCps(); renderTrnUp(); }
  if (curTab === 'cos') { $('cosDot').dataset.sk = ''; renderWardrobe(); }
  if (curTab === 'pet') { _petSig = ''; renderPet(); $('petNameIn').value = S.pet.name || ''; }
  if (curTab === 'rel') { unseenRelic = false; renderAtlas(); }
  if (curTab in CV && !CV[curTab]) playCards(curTab);
  if (curTab === 'war') { playWarCards(); BESTV.dirty = true; renderBestiary(); }
  cardsEnter($('panel-' + curTab));
}));

// v243: animações dos ícones
function icoPlay(el) { if (!el || document.body.classList.contains('calm')) return; el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); const tile = el.closest('.ico'); if (tile) { tile.classList.remove('shine'); void tile.offsetWidth; tile.classList.add('shine'); } }
document.addEventListener('animationend', e => { const t = e.target; if (t.classList && t.classList.contains('play') && (t.matches('canvas.ia') || t.matches('img.th'))) t.classList.remove('play'); if (e.animationName === 'iShine') t.classList.remove('shine'); if (e.animationName === 'cEnter') { const c = t.closest('.enter'); if (c && !c.querySelector('.ci:not(.done), svg:not(.done)')) {} } }, true);
document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('.item, .arm, .tnode, .sp'); if (b) icoPlay(b.querySelector('canvas.ia, img.th')); }, true);
// v244: deixa a animação terminar a volta antes de tirar a classe (assim ela acaba igual ao ícone)
function animSettle(el, cls) { if (!el) return; clearTimeout(el._st); let wait = 0;
  try { el.getAnimations({ subtree: true }).forEach(a => { if (a.playState !== 'running' || !a.effect || (a.animationName || '') === 'cEnter') return; const t = a.effect.getComputedTiming(), d = +t.duration || 0; if (!d) return;
    const ct = a.currentTime || 0, dl = t.delay || 0; if (t.iterations === Infinity) { const it = Math.max(0, Math.floor((ct - dl) / d)); a.effect.updateTiming({ iterations: it + 1 }); wait = Math.max(wait, dl + d * (it + 1) - ct); } else wait = Math.max(wait, t.endTime - ct); }); } catch (e) {}
  el._st = setTimeout(() => el.classList.remove(cls), Math.min(4000, Math.max(0, wait)) + 40); }
document.addEventListener('pointerout', e => { const t = e.target; if (!t.closest) return; const c = t.closest('.ccard, .wcard'); if (c && !c.contains(e.relatedTarget) && c.querySelector('svg')) { if (!reducedMo()) { c.classList.add('play'); animSettle(c, 'play'); } }
  const b = t.closest('.item, .arm, .tnode, .sp'); if (b && !b.contains(e.relatedTarget)) { const cv = b.querySelector('canvas.ia'); if (cv && cv.getAnimations().length && !cv.classList.contains('play')) { cv.classList.add('hold'); animSettle(cv, 'hold'); } } }, true);
document.addEventListener('pointerover', e => { const t = e.target; if (!t.closest) return; const loop = el => { clearTimeout(el._st); try { el.getAnimations({ subtree: true }).forEach(a => { if (a.animationName !== 'cEnter' && a.playState === 'running') a.effect.updateTiming({ iterations: Infinity }); }); } catch (e) {} };
  const c = t.closest('.ccard, .wcard'); if (c && c._st) { loop(c); c._st = 0; } const cv = t.closest('.item, .arm, .tnode, .sp'); const k = cv && cv.querySelector('canvas.ia.hold'); if (k) { loop(k); k.classList.remove('hold'); } }, true);
const ICOIDLE = { t: 0 };
setInterval(() => { if (document.hidden || document.body.classList.contains('calm') || (typeof INTRO !== 'undefined' && INTRO.on)) return;
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const L = [...document.querySelectorAll('.book canvas.ia, .book img.th')].filter(vis); if (L.length) icoPlay(L[Math.random() * L.length | 0]);
  const C = [...document.querySelectorAll('.ccard, .wcard')].filter(c => !c.classList.contains('play') && c.querySelector('svg') && vis(c)); if (C.length && Math.random() < 0.6) { const c = C[Math.random() * C.length | 0]; c.classList.add('play'); clearTimeout(c._st); c._st = setTimeout(() => animSettle(c, 'play'), 1900); }
}, 2600);
function cardsEnter(panel) { if (!panel || document.body.classList.contains('calm')) return; panel.querySelectorAll('.ccard, .wcard').forEach((c, k) => { if (!c.offsetParent) return; c.style.setProperty('--k', k); c.classList.remove('enter'); void c.offsetWidth; c.classList.add('enter'); clearTimeout(c._et); c._et = setTimeout(() => c.classList.remove('enter'), 600 + k * 55); }); }
// sem mouse (celular), os ícones da batalha tocam a animação uma vez ao abrir a aba
let _wcT = 0;
function playWarCards() { if (matchMedia('(hover: hover) and (pointer: fine)').matches) return; const cs = document.querySelectorAll('#warCards .wcard'); cs.forEach(c => c.classList.add('play')); clearTimeout(_wcT); _wcT = setTimeout(() => cs.forEach(c => animSettle(c, 'play')), 2200); }
function waitNight() { if (CYC.phase === 'day') { if (truceOn()) CYC.call = true; CYC.left = Math.min(CYC.left, 3); } }
function warView(v) { $('warCards').hidden = !!v; $('warInfo').hidden = !!v; $('panel-war').classList.toggle('inview', !!v); ['spells', 'arm', 'pact'].forEach(k => $('wv-' + k).hidden = k !== v); $('panel-war').scrollTop = 0; queueMicrotask(salaPinta); }
document.querySelectorAll('[data-wv]').forEach(b => b.addEventListener('click', () => warView(b.dataset.wv)));
document.querySelectorAll('[data-wback]').forEach(b => b.addEventListener('click', () => warView(null)));
$('waitBtn').addEventListener('click', waitNight); $('waitBtn2').addEventListener('click', waitNight); $('truceBtn').addEventListener('click', () => truceSet(!S.truce));
let armed = false;
$('awakeBtn').addEventListener('click', () => {
  const g = awakeGain(); if (g <= 0) return;
  if (!armed) { armed = true; $('awakeBtn').textContent = `Confirmar: ganhar ${fmt(g)} runa${g>1?'s':''} e ${desS().next ? `começar o desafio ${desDe(desS().next).nome}` : 'recomeçar'}`; $('awakeCancel').hidden = false; return; }
  if (AWK.busy) return; AWK.busy = true; $('awakeBtn').disabled = true; awakenFx(g, () => { AWK.busy = false; $('awakeBtn').disabled = false;
  const keep = { runes: S.runes + g, allTimeMana: S.allTimeMana, awakenings: S.awakenings + 1, cometsCaught: S.cometsCaught, started: S.started, shards: 50 * enchLvl('fragini') + 200 * enchLvl('fragini2') + efA('shards0'), bestWave: S.bestWave, kills: S.kills, relics: S.relics, arsenal: {}, pacts: {}, spells: {}, /* v238: o Despertar zera Fragmentos, Melhorias da Torre, feitiços, Dificuldade e a horda; só as relíquias ficam */ merBought: S.merBought, rains: S.rains, daily: S.daily, dailySets: S.dailySets, ench: S.ench, runeSpent: S.runeSpent || 0, ach: S.ach, gift: S.gift, well: S.well, fish: S.fish, garden: S.garden, best: S.best, auto: S.auto, rainbows: S.rainbows || 0, snowmen: S.snowmen || 0, wheel: S.wheel, res: S.res, rifts: S.rifts || 0, wisps: S.wisps || 0, leys: S.leys || 0, leyMax: S.leyMax || 0, meteors: S.meteors || 0, runcs: S.runcs || 0, runcDrops: S.runcDrops || 0, runcBest: S.runcBest || 0, craters: S.craters || 0, duels: S.duels || 0, duelLv: S.duelLv || 0, duelLoss: S.duelLoss || 0, alq: Object.assign({ cur: null, end: 0, t: 0, inv: {}, act: {}, brews: 0, drinks: 0 }, S.alq), ecos: S.ecos || 0, ecoBest: S.ecoBest || 0, contr: Object.assign({}, S.contr, { cur: null, offer: -1 }), cofre: Object.assign({ n: 0, gain: 0, best: 0 }, S.cofre, { amt: 0, t0: 0 }), fus: S.fus, balloons: S.balloons || 0, chests: S.chests || { n: 0, gold: 0 }, xmas: S.xmas || null, xmasTotal: S.xmasTotal || 0, fest: S.fest, reino: S.reino || {}, des: desDesperta(), ceu: S.ceu, abas: S.abas, bolts: S.bolts || 0, flies: S.flies || 0, jars: S.jars || 0, bloods: S.bloods || 0, bloodWins: S.bloodWins || 0, bloodPity: S.bloodPity || 0, consts: S.consts, constTotal: S.constTotal || 0, pet: S.pet, skins: S.skins, trolls: S.trolls || 0, gosmas: S.gosmas || 0, discharges: S.discharges || 0, sinfonias: S.sinfonias || 0, cargas: S.cargas || 0, compassos: S.compassos || 0, ritmoBest: S.ritmoBest || 0, trn: {}, trnUp: {}, cps: {}, truce: !!S.truce, mem: { until: 0, mult: 1, next: 0, best: (S.mem && S.mem.best) || 0, n: (S.mem && S.mem.n) || 0 }, rajadas: S.rajadas || 0, serie: S.serie || 0, afinidade: S.afinidade || 0, transbordos: S.transbordos || 0, centelhas: S.centelhas || 0, focoMax: S.focoMax || 0, erupcoes: S.erupcoes || 0, lichs: S.lichs || 0, golpes: S.golpes || 0, golpeViu: S.golpeViu || 0, bestCombo: S.bestCombo || 0, waves: S.waves || 0 }; // v280 (pedido do Vander): a Forja do Cajado e o Caminho do Arquimago também zeram
  if (H_.active) endHorde(false);
  { const m0 = marco(); keep.marcoSeen = S.marcoSeen || 0; keep.autoTree = !!S.autoTree; keep.chc = S.chc || {}; keep.chcAw = S.chcAw || {}; keep.chcV = S.chcV || 0; keep.refundAw = S.refundAw === undefined ? -1 : S.refundAw; keep.escBr = S.escBr || ''; /* v273 */ keep.marco = m0 < MARCO_MAX && keep.runes >= MARCO_NEED[m0 + 1] ? m0 + 1 : m0; if (keep.marco > m0) setTimeout(() => toast(`Marco ${keep.marco} aberto na Árvore Rúnica! Novas melhorias liberadas.`, 6000, ['crown', '#ffd36a']), 1800); }
  S = fresh(keep); if (enchSeed()) gain(enchSeed(), true); { const ml = enchLvl('memoria'); if (ml) { S.gens.faisca += 5 * ml; S.gens.vela += 3 * ml; } S.gens.coruja += 2 * enchLvl('memoria2'); } /* Memória dos Familiares (v260: e Memória Ancestral) */ disarm(); toDay(); save(); knownUnlocks.clear(); layoutFamiliars(); renderShop(true); pathArm = null; applyPathLook(); desComecou(); // o cajado volta à madeira e à cor neutra
  toast(`A torre despertou. Você tem ${fmt(S.runes)} Runas Ancestrais (+${fmt(S.runes*runePct())}% produção).`, 5000);
  });
});
function disarm() { armed = false; $('awakeBtn').textContent = 'Despertar'; $('awakeCancel').hidden = true; }
$('awakeCancel').addEventListener('click', disarm);
let wipeArmed = false;
function wipeAll() {
  if (H_.active) { H_.enemies.forEach(removeFoe); H_.enemies = []; H_.toSpawn = []; H_.active = false; }
  S = fresh(); abaZera(); toDay(); save(); knownUnlocks.clear(); layoutFamiliars(); renderShop(true); renderRelics(); renderAchs(); applyPathLook(); forgeLook(); _pathNoted = false; toast('Progresso apagado. Uma torre nova espera por você.');
}
let dbgArmed = false;
$('wipeBtn').addEventListener('click', () => {
  if (!wipeArmed) { wipeArmed = true; $('wipeBtn').textContent = 'Clique de novo para apagar tudo'; setTimeout(() => { wipeArmed = false; $('wipeBtn').textContent = 'Apagar progresso'; }, 4000); return; }
  if (H_.active) { H_.enemies.forEach(removeFoe); H_.enemies = []; H_.toSpawn = []; H_.active = false; }
  S = fresh(); abaZera(); toDay(); save(); wipeArmed = false; $('wipeBtn').textContent = 'Apagar progresso'; knownUnlocks.clear(); layoutFamiliars(); renderShop(true); renderRelics(); renderAchs(); applyPathLook(); forgeLook(); _pathNoted = false; toast('Progresso apagado. Uma torre nova espera por você.');
});
document.querySelectorAll('[data-dbg]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.dbg;
  if (k === 'm3') gain(1e3); if (k === 'm6') gain(1e6); if (k === 'm9') gain(1e9);
  if (k === 'x10') gain(Math.max(S.mana * 9, 100));
  if (k === 'sh') S.shards += 100;
  if (k === 'rel') grantRelic(false);
  if (k === 'clk') S.totalClicks += 500;
  if (k === 'cmt') { if (comet) { comet.el.remove(); comet = null; } spawnComet(); }
  if (k === 'rain') startRain();
  if (k === 'mer') { if (MER.model || MER.tag) leaveMerchant(); MER.next = 0; MER.force = true; }
  if (k === 'reset') {
    if (!dbgArmed) { dbgArmed = true; b.textContent = 'Clique de novo para confirmar'; setTimeout(() => { dbgArmed = false; b.textContent = 'Resetar progresso'; }, 4000); return; }
    dbgArmed = false; b.textContent = 'Resetar progresso'; wipeAll();
  }
  renderUI();
}));

/* ================= AJUDA ("?") ================= */
// v231 (pedido do Vander): textos de ajuda mais simples, em tópicos curtos, mas explicando tudo
const HL = (...l) => ({ html: '<ul class="hl">' + l.filter(Boolean).map(x => `<li>${x}</li>`).join('') + '</ul>' });
const HELP = {
  daily: () => HL('Todo dia aparecem <b>3 tarefas</b> novas.', `Cada tarefa cumprida dá <b>${dailyMins()} minutos da sua produção</b> de mana de uma vez${hordesOpen() ? ' e alguns Fragmentos' : ''}.`, 'Aperte <b>Receber</b> quando a barra encher.', 'Fazer as 3 no mesmo dia conta para algumas melhorias.'),
  war: () => hordesOpen()
    ? HL('Toda <b>noite</b> vem uma horda de monstros da floresta.', 'O mago ataca sozinho pelo cristal. <b>Toque nos monstros</b> para dar golpes extras.', 'Durante a horda a mana para de entrar.', 'A cada 5 hordas vem um <b>chefe</b> com golpes próprios. O aviso aparece antes: toque no chefe, na espada ou nas caveiras para defender. Defender deixa o chefe <b>tonto</b>, recebendo +50% de dano.', 'Se o <b>escudo</b> quebrar, eles levam 10% da sua mana e você volta uma horda.', 'Cada vitória dá <b>Fragmentos</b> e a próxima horda fica mais forte. A torre pula as hordas fracas demais para ela.', 'Quando amanhece uma noite segura vem a <b>Colheita da Noite</b>: mana de uma vez, maior com os bônus da noite.', 'Com o jogo fechado, a torre continua lutando sozinha até a horda que ela consegue vencer.')
    : HL(`As hordas começam no <b>Círculo Estelar ${HORDE_FLOOR + 1}</b>. Nessa hora nasce o escudo da torre.`, 'Os monstros deixam Fragmentos e Relíquias.', 'A cada Despertar a horda volta para a 1.'),
  spells: () => HL('Feitiços usados na horda, comprados com <b>Fragmentos</b>.', 'Use pelos botões embaixo da tela ou pelas teclas de número.', 'Cada nível deixa o feitiço mais forte e mais rápido de recarregar.', 'Os níveis zeram no Despertar.'),
  arsenal: () => HL('Melhorias de defesa da torre, compradas com <b>Fragmentos</b>.', 'Vão até o nível 25. O <b>Altar de Fragmentos</b> não tem limite: dá para melhorar para sempre.', 'Zeram no Despertar, junto com os Fragmentos.'),
  pacts: () => HL('Deixam os monstros <b>mais fortes</b>, mas dão <b>mais recompensas</b>.', 'Só dá para mudar de dia.', 'Desfazer não devolve os Fragmentos.'),
  relics: () => HL('Caem dos monstros (chefes sempre deixam uma).', 'Cada relíquia dá um bônus para sempre.', 'Repetidas sobem de nível: comum +1, rara +2, épica +4, lendária +8.', 'Continuam depois do Despertar.'),
  path: () => HL('Escolha um caminho quando a torre chegar ao <b>Círculo Estelar 10</b>.', '<b>Aurora</b> (luz): produção constante, dia mais forte, escudo que se cura, bênçãos maiores.', '<b>Eclipse</b> (sombra): toques fortes, noite mais forte, inimigos que rendem mana, combo dobrado.', 'Cada caminho libera melhorias e um ramo da Árvore Rúnica só dele.', 'O Despertar zera a escolha: na torre nova você escolhe de novo, de graça, no Círculo Estelar 10. Os nós já comprados do ramo ficam guardados.', 'Trocar no meio da torre custa runas.'),
  bestiary: () => HL('Cada monstro derrotado entra no Bestiário.', 'Derrotando muitos do mesmo tipo ele ganha <b>estrelas</b> (até 4).', 'Cada estrela dá +1% de dano da torre e +1% de Fragmentos.', 'Monstros que você ainda não enfrentou aparecem só como sombra.'),
  fus: () => HL(`A cada <b>${FUS.every} toques</b> no cristal cai uma Pedra Rúnica na mesa.`, 'Toque numa pedra e depois em outra <b>igual</b> para juntar as duas numa pedra mais forte.', 'Cada pedra aumenta a produção para sempre: nível I = +0,5%, IV = +10%, VIII = +175%. Fundir sempre rende mais que deixar as duas separadas.', '<b>Fundir tudo</b> junta todos os pares de uma vez.', 'As pedras continuam depois do Despertar.'),
  cofre: () => HL(`Guarda metade da sua mana (até ${COFRE.hrs || 1} hora${(COFRE.hrs || 1) > 1 ? 's' : ''} de produção).`, `Ela rende <b>${fmtPct(COFRE.rate)} por minuto</b>, até +${Math.round(COFRE.max * 100)}%, mesmo com o jogo fechado.`, 'Retire quando quiser: volta tudo mais o rendimento.', 'Retire antes de Despertar, porque o Despertar esvazia o cofre.'),
  contr: () => HL('De tempos em tempos o Conselho dos Magos propõe um <b>desafio com prazo</b>.', 'Aceite e cumpra a tempo para ganhar <b>vários minutos de produção</b> de uma vez.', 'Se recusar ou não der tempo, outro chega mais tarde.'),
  castelo: () => HL('O castelo começa pequeno: só o pátio de pedra e as casas do Aprendiz, da Coruja e do Golem.', 'O mago afasta a muralha com o cajado e o escudo cresce junto.', 'Cada <b>expansão</b> abre lugar para mais familiares e novidades. O que vem depois da próxima é segredo.', 'Um familiar que precisa de mais espaço mostra <b>Precisa da Expansão N</b>.', 'A autocompra de familiares também expande o castelo quando precisa.', 'O <b>Despertar</b> volta o castelo para o pátio, junto com os familiares.'),
  forja: () => HL('Gaste mana para melhorar o cajado em três partes, cada uma com um efeito.', '<b>Material</b>: toques 30% mais fortes por nível, inclusive na horda. <b>Luz</b>: +25% de dano da torre e do cajado na horda. <b>Runas</b>: +8% de produção de mana.', 'O cajado muda no desenho e no mago.', 'As três partes zeram no Despertar.'),
  mem: () => HL('Treino do mago: o cristal acende runas em sequência. Toque nelas <b>na mesma ordem</b>.', 'A cada acerto a sequência cresce uma runa e o prêmio aumenta. Complete todas as sequências do nível para o prêmio máximo: <b>+100% de mana por 30 min</b> no nível 1, e mais 20% por nível.', 'O bônus vale para a produção e para os toques. Errar termina o treino e você fica com o que já ganhou.', 'Depois do treino o mago descansa 10 minutos. Não dá para treinar durante a horda.'),
  alq: () => HL('Prepare um elixir por vez: custa <b>1 runa</b> e leva <b>3 minutos</b>.', 'Ele fica pronto mesmo com o jogo fechado e vai para a prateleira (até 3 de cada).', 'Beba quando quiser: o efeito dura alguns minutos e soma se beber de novo.'),
  lib: () => HL('Escolha um livro e pague com mana. O mago lê <b>um livro por vez</b>.', 'A leitura leva um tempo real e continua com o jogo fechado.', 'Cada nível lido fica <b>para sempre</b>, mesmo depois de despertar.', 'Cada livro tem 10 níveis. Quanto maior o nível, mais caro e mais demorado.'),
  garden: () => HL('Plante sementes nos canteiros perto do lago. Cada uma custa um pouco de mana.', 'Elas crescem em tempo real, mesmo com o jogo fechado.', 'Quando a planta brilhar, <b>colha</b> aqui ou tocando nela no jardim.', 'Erva-luz: rápida. Cogumelo-runa: dá Fragmentos. Flor-estrela: produção ×1,5 por 20 min. Lírio-lunar: demora, mas rende muito.'),
  fish: () => HL('Os peixes do lago pulam de vez em quando.', '<b>Toque no peixe no ar</b> para pescar. Toque na água do lago para ver de perto.', 'Os peixes estão em ordem de raridade: os mais raros rendem mais mana e mais produção.', 'Cada espécie tem 4 metas: <b>10, 25, 50 e 100</b> pescados. Cada meta dá <b>produção para sempre</b> e libera uma <b>melhoria</b> (compre aqui ou na aba Melhorias).', 'As melhorias do Peixinho-lume deixam os peixes raros mais fáceis; as do Peixe-estrela dão produção.'),
  atlas: () => HL('Às vezes aparecem estrelas no céu (fora da horda).', 'Toque nelas <b>na ordem</b>, começando pela que pisca mais forte.', 'Cada desenho completo dá produção, e cada constelação nova dá <b>+2% de produção</b> para sempre.'),
  ceu: () => HL('A fase depois do <b>Marco 10</b>: o cajado acende estrelas no céu, uma por vez.', 'Cada estrela pede um <b>total de runas</b> ganhas (as gastas contam, e nada é cobrado) e uma <b>missão</b>.', 'Quando as duas barras encherem, toque em <b>Acender a estrela</b>. O prêmio fica para sempre, também depois do Despertar.', 'As 12 estrelas formam a constelação do Arquimago. Depois delas vêm as <b>Estrelas Eternas</b>, sem fim, com +20% de produção cada.'),
  des: () => HL('Escolha um desafio e <b>desperte</b>: a torre nova segue a regra dele.', 'Chegando à meta, a regra <b>some na hora</b> e o prêmio fica para sempre. As runas do Despertar vêm normalmente.', 'Se for difícil demais, dá para desistir sem perder a torre, ou despertar de novo e tentar outra vez.', 'Só as hordas vencidas <b>nesta torre</b> contam, também com o jogo fechado.', 'Os prêmios automáticos têm um botão para ligar e desligar.'),
  reino: () => HL('Toque num vilarejo no fundo, ou em <b>Ver</b>, para a câmera ir até ele.', 'Com mana, o mago tira a névoa e faz o vilarejo <b>crescer até o nível 5</b>. A partir do nível 3, ele também precisa de pedidos atendidos.', 'As <b>carroças</b> chegam mesmo com o jogo fechado e param na muralha. Toque nelas ou em Receber.', 'Cada <b>pedido</b> atendido paga 2 cargas.', 'As flechas da Vila dos Arqueiros são gastas nas hordas, com o jogo aberto.', 'Com os três vilarejos no nível 3, os <b>reinos</b> aceitam amizade: cada coração pede mana, Fragmentos e uma missão.', 'Com 3 corações em cada reino, o mago pode atacar a <b>Fortaleza Sombria</b>.', 'Nada do Reino Vivo <b>volta atrás</b> no Despertar.'),
  fest: () => HL('Cinco festas passam pela torre durante o ano. Na data, o castelo ganha enfeites e uma brincadeira só daquela festa.', 'Na <b>metade</b> da meta a raposa ganha um acessório. Na <b>meta completa</b>, o mago ganha um manto. Os dois ficam seus para sempre.', 'O bônus de produção cresce a cada item e vale só até o fim da festa.', 'Não completou? A festa volta no ano seguinte, com a contagem do zero.'),
  exp: () => HL('Mande a raposa explorar: ela volta depois do tempo marcado, mesmo com o jogo fechado.', 'Ela traz mana, experiência e, nos lugares longe, Fragmentos e Runas.', 'Os bônus dela continuam valendo enquanto está fora.', 'Lugares novos abrem nos níveis 10, 25 e 50.'),
  pet: () => HL('A Raposa Rúnica ganha experiência com seus toques, com carinho e comendo.', 'Cada refeição custa 90 segundos de produção. Você tem até 5, e volta 1 a cada 30 minutos.', 'Cada nível dá <b>+1% de produção</b> e <b>+2% de mana por toque</b>.', 'Cada evolução libera um poder novo. Ela continua depois do Despertar.'),
  trn: () => HL('Cada treino é um minijogo do mago.', 'Jogar dá <b>XP</b> (1 a 3, conforme você foi). Com XP o treino sobe de nível, até o <b>nível 6</b>.', 'Cada nível deixa o treino <b>mais difícil</b> e o prêmio <b>20% maior</b>, e aumenta a sua <b>produção em 2%</b>.', 'Todo treino descansa o mesmo tempo depois de jogado: 10 minutos. Os outros ficam livres.', 'Ao <b>despertar</b>, os treinos voltam ao nível 1. No card Melhorias dos Treinos dá para deixar tudo mais fácil.', 'Prêmios: Selo = toques mais fortes, Esferas = mana na hora, Equilíbrio = escudo maior, Alquimia = mais Fragmentos, Duelo = dano da torre.'),
  cps: () => HL('Toque no cristal quando a barra embaixo do mago acender. Cada batida seguida soma +10% ao bônus do toque.', `A sequência tem um <b>máximo</b> (agora ${ritmoMax()} batidas). Ao chegar nele você ganha o <b>Grande Compasso</b>: vários minutos de produção de uma vez e Fragmentos. Depois a sequência recomeça.`, 'O <b>Pêndulo Rúnico</b> aumenta o máximo e o <b>Coro do Compasso</b> aumenta o prêmio. Os dois zeram no Despertar.'),
  cos: () => HL('Cosméticos só mudam a aparência do mago e da raposa.', 'Cada visual é liberado por uma meta e fica seu para sempre, até depois do Despertar.', 'Toque num visual liberado para vestir.'),
  ench: () => HL('Gaste <b>Runas Ancestrais</b> em melhorias que ficam para sempre.', 'Comece pelo Coração Rúnico, no centro. Para abrir um nó, <b>complete</b> o nó de antes (todos os níveis): o aro em volta mostra quanto falta e a linha enche até o próximo.', '<b>Marcos:</b> cada anel é um marco. Para abrir o próximo, junte as runas pedidas (contando as gastas) e desperte. Cada despertar abre no máximo 1 marco. O <b>Escriba Rúnico</b> (ramo Automação) compra os nós sozinho. Os nós quadrados com uma caixinha são <b>pacotes</b>: liberam melhorias rúnicas novas para os familiares ou para a batalha na aba Melhorias. Os <b>Marcos 7 a 10</b> são do fim do jogo e guardam as coroas mais fortes. Cada marco aberto também dá um <b>prêmio</b> para sempre: toque nos números no alto da árvore para ver.', 'A <b>autocompra</b> fica no ramo Automação.', 'Gastar runas não tira produção: o bônus conta todas as runas que você já ganhou.', 'No ramo Batalha fica a <b>Trégua da Lua</b>, que deixa você desligar as hordas que vêm sozinhas à noite.', 'No ramo das Runas ficam as Vigílias, que deixam a torre lutar sozinha por mais tempo com o jogo fechado.'),
  bless: () => ({ html: '<div class="blesswk">' + [1, 2, 3, 4, 5, 6, 0].map(i => `<div class="bw${i === blessDay ? ' today' : ''}"><b>${DIAS[i]}:</b> ${BLESS[i].txt}</div>`).join('') + '</div>' }), // v231: uma linha por dia, hoje em destaque
  achs: () => HL('Cada conquista dá <b>+2% de produção</b> para sempre.', 'Continuam depois do Despertar.'),
  awake: () => HL('Recomece a torre do zero e ganhe <b>Runas Ancestrais</b>.', 'Cada runa dá <b>+5% de produção</b> para sempre, mesmo depois de gasta na árvore.', 'As runas crescem com o <b>número de dígitos</b> da mana juntada nesta torre: cada dígito a mais vale mais runas. O 1º Despertar dá pelo menos 3.', 'Zeram: mana, familiares, melhorias, Fragmentos, feitiços, Melhorias da Torre, Dificuldade, a horda, os treinos, a Forja do Cajado e o Caminho do Arquimago.', 'Ficam: runas, Árvore Rúnica, relíquias, conquistas, livros da Biblioteca e cosméticos.', 'Cada despertar pode abrir <b>1 marco</b> novo da Árvore Rúnica.'),
  locked: () => HL('Melhorias novas aparecem com toques no cristal, mais familiares e Círculos Estelares novos.'),
};
let helpEl = null, helpBtn = null;
function closeHelp() { if (helpEl) { helpEl.remove(); helpEl = null; } if (helpBtn) { helpBtn.setAttribute('aria-expanded', 'false'); helpBtn = null; } }
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.help, .bless');
  if (!b) { if (helpEl && !helpEl.contains(e.target)) closeHelp(); return; }
  e.stopPropagation(); const same = helpBtn === b; closeHelp(); if (same) return;
  const t = HELP[b.dataset.help]; helpEl = document.createElement('div'); helpEl.className = 'helppop'; helpEl.setAttribute('role', 'tooltip');
  { const tv = typeof t === 'function' ? t() : t; if (tv && tv.html) helpEl.innerHTML = tv.html; else helpEl.textContent = tv; } document.body.appendChild(helpEl); helpBtn = b; b.setAttribute('aria-expanded', 'true');
  const r = b.getBoundingClientRect(), w = helpEl.offsetWidth, h = helpEl.offsetHeight;
  let x = Math.min(window.innerWidth - w - 12, Math.max(12, r.left + r.width / 2 - w / 2)); let y = r.bottom + 8; if (y + h > window.innerHeight - 12) y = Math.max(12, r.top - h - 8);
  helpEl.style.left = x + 'px'; helpEl.style.top = y + 'px';
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeHelp(); });
document.querySelector('.book').addEventListener('scroll', closeHelp, true);

/* ================= PAINÉIS ================= */
function renderStats() {
  renderEnch(); renderPath(); renderCeu(); renderDes();
  const g = awakeGain(); $('runeGain').textContent = g ? `+${fmt(g)}` : '0';
  { const now = runeMult(), aft = 1 + runePct() / 100 * runeEffOf((S.runes || 0) + g), nx = Math.max(g, runesFor(S.lifeMana)) + 1;
    armNums($('awCard'), [['Produção', `×${fmt2(now)}`, g ? `×${fmt2(aft)}` : ''], [g ? 'Próxima runa' : 'Primeira runa', `${fmt(runeManaFor(g ? nx : 1))} de mana`, '']]); }
  { // barra: sem runas a ganhar, a mana que falta; depois, o próximo Marco da árvore
    const m = marco(), tem = (S.runes || 0) + g, abre = g && m < MARCO_MAX && tem >= MARCO_NEED[m + 1], fim = g && m >= MARCO_MAX;
    $('runeBar').hidden = fim; $('runeBar').classList.toggle('ok', !!abre);
    $('runeNeed').textContent = !g ? 'Mana desta torre' : abre ? `Despertando agora, você abre o Marco ${m + 1} da árvore!` : `Marco ${m + 1} da árvore`;
    $('runeNeedN').textContent = !g ? `${fmt(S.lifeMana)} de ${fmt(runeManaFor(1))}` : abre || fim ? '' : `${fmt(tem)} de ${fmt(MARCO_NEED[m + 1])} runas`;
    $('runeBar').style.setProperty('--p', (!g ? Math.min(1, S.lifeMana / runeManaFor(1)) : fim ? 1 : Math.min(1, tem / MARCO_NEED[m + 1])).toFixed(3)); }
  if (!armed) $('awakeBtn').disabled = g <= 0;
  const rows = [
    ['Runas Ancestrais', `${fmt(S.runes)} (+${fmt(runeEff()*runePct())}%)`], ['Despertares', S.awakenings], ['Mana nesta torre', fmt(S.lifeMana)],
    ['Mana de todas as eras', fmt(S.allTimeMana)], ['Toques', S.totalClicks.toLocaleString('pt-BR')], ['Cometas pegos', S.cometsCaught], ['Cargas do cajado', S.cargas || 0], ['Toques no compasso', (S.compassos || 0) + (S.ritmoBest ? ` (maior sequência ${S.ritmoBest})` : '')], ['Rajadas rúnicas', S.rajadas || 0], ['Erupções do cajado', S.erupcoes || 0], ['Elixires preparados', (S.alq && S.alq.brews) || 0], ['Fusões rúnicas', ((S.fus && S.fus.n) || 0) + (S.fus && S.fus.best ? ` (maior pedra nível ${S.fus.best})` : '')], ['Nós de Ley ancorados', S.leys || 0], ['Meteoros quebrados', (S.meteors || 0) + ` (${S.craters || 0} caíram)`], ['Fendas seladas', (S.rifts || 0) + ` (${S.wisps || 0} sombras desfeitas)`], ['Duelos vencidos', (S.duels || 0) + (S.duelLoss ? ` (${S.duelLoss} derrotas)` : '')], ['Ecos rúnicos', (S.ecos || 0) + (S.ecoBest ? ` (recorde ${S.ecoBest} runas)` : '')], ['Cajado forjado', `${FORGE[forgeLv()].name}, ${FLUZ[fluzLv()].name}, ${frunLv()} runas`], ['Contratos cumpridos', `${(S.contr && S.contr.done) || 0} (falhou ${(S.contr && S.contr.fail) || 0})`], ['Concentração arcana', `+${focoPer() * focoMin()}% agora (recorde ${S.focoMax || 0} min)`], ['Centelhas raras', S.centelhas || 0], ['Transbordos liberados', S.transbordos || 0], ['Afinidade do cajado', afinLv() >= AFIN_MAX ? `nível ${AFIN_MAX} (máximo)` : `nível ${afinLv()} (${(S.afinidade || 0).toLocaleString('pt-BR')}/${afinNext(afinLv()).toLocaleString('pt-BR')} toques)`], ['Série de vitórias', (S.serie || 0) + ' (+' + Math.min(10, S.serie || 0) * (has('estandarte') ? 8 : 5) + '% de produção)'],
    ['Familiares', Object.values(S.gens).reduce((a,b)=>a+b,0)], ['Inimigos derrotados', S.kills.toLocaleString('pt-BR')], ['Golpes de chefe defendidos', S.golpes || 0],
    ['Melhor horda', S.bestWave], ['Tempo de jogo', fmtTime((Date.now()-S.started)/1000)],
  ];
  $('stats').innerHTML = rows.map(r => `<div${String(r[1]).length > 14 ? ' class="larga"' : ''}><span>${r[0]}</span><span>${r[1]}</span></div>`).join('');
}
function renderWar() {
  const open = hordesOpen();
  const pt = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }), poe = (id, h) => { const e = $(id); if (e._h !== h) { e._h = h; e.innerHTML = h; } }; // só mexe na tela quando muda
  poe('warTitle', open ? `Horda ${S.wave}<small>nível ${hordeLvl()}</small>` : 'Hordas da Névoa');
  const f0 = FOES[0], ic = (n, c = '') => ICO3D_IMG[n] ? `<img class="${c}" alt="" src="${ICO3D_IMG[n]}">` : '', lin = (n, t, v) => `<div>${ic(n)}<span>${t}</span><b>${v}</b></div>`;
  const nb = Math.ceil(S.wave / 5) * 5, fb = nb % 25 ? FOES[3] : FOES[7], falta = nb - S.wave; // próxima horda com chefe
  poe('warStats', !open ? `<p class="wfecha">Abrem no Círculo Estelar ${HORDE_FLOOR + 1}. Os inimigos derrotados deixam Fragmentos Sombrios e Relíquias.</p>` : `
    <div class="wlado def"><h4>Sua defesa</h4>${lin('orb', 'Torre por segundo', fmt(shotDps()))}${lin('hand', 'Cada toque seu', fmt(clickDmg()))}${lin('shield', 'Escudo', fmt(wallMax()))}</div>
    <div class="wlado ini"><h4>Inimigos</h4>${lin('skull', 'Quantos vêm', waveCount(S.wave) + 2 * pactLvl('multidao'))}${lin('heart', 'Vida de cada', fmt(waveHp(hordeLvl()) * pactMul.hp()))}${lin('sword', 'Dano por segundo', fmt(foeAtk(f0)))}</div>
    <div class="wchefe${falta ? '' : ' hoje'}"><img alt="" src="${curTab === 'war' ? foeThumb(fb) : BESTV.pics[fb.id] || ''}"><span>${falta ? `Chefe na horda ${nb}` : 'Chefe nesta horda'}</span><b>${fb.name}</b></div>
    <div class="wtres"><div>${ic('shard')}<b>${fmt(S.shards)}</b><span>Fragmentos</span></div><div>${ic('bag')}<b>×${pt(pactMul.loot())}</b><span>Recompensa</span></div><div>${ic('crown')}<b>${S.bestWave}</b><span>Recorde</span></div></div>`);
  $('waitBtn2').disabled = CYC.phase !== 'day' || CYC.left <= 3; { const tx = truceOn() ? 'Chamar a horda' : 'Esperar até a noite'; if ($('waitBtn2').textContent !== tx) $('waitBtn2').textContent = tx; }
  { const n = H_.enemies.length + H_.toSpawn.length, tx = CYC.phase === 'day' ? (truceOn() ? 'De dia, em trégua' : `Anoitece em ${fmtTime(CYC.left)}`) : H_.active ? `${n === 1 ? 'Falta 1 inimigo' : `Faltam ${n} inimigos`}` : 'Noite calma', e = $('warStatus'); if (e.textContent !== tx) e.textContent = tx; e.classList.toggle('luta', H_.active); }
  $('warDot').hidden = !H_.active; if (curTab === 'war') renderBestiary();
  const nSp = SPELLS.filter(sp => spellLvl(sp.id) > 0).length, aL = ARSENAL.reduce((t, a) => t + armLvl(a.id), 0), pL = PACTS.reduce((t, a) => t + pactLvl(a.id), 0);
  $('wcSpells').textContent = open ? `${nSp} de ${SPELLS.length} aprendidos` : 'Abre com as hordas'; $('wcArm').textContent = open ? `${aL} ${aL === 1 ? 'nível' : 'níveis'}` : 'Abre com as hordas';
  $('wcPact').textContent = open ? (pL ? `Recompensa ×${pactMul.loot().toLocaleString('pt-BR', { maximumFractionDigits: 2 })}` : 'Normal') : 'Abre com as hordas';
  document.body.classList.toggle('inwar', H_.active); renderSpellBar();
}
let lastFloor = -1, booted = false, uiTick = 0;
/* ================= TAREFAS DO DIA ================= */
const DAILY_POOL = [
  { id:'tap',   goal:300, txt:n=>`Toque a torre ${n} vezes` },
  { id:'buy',   goal:30,  txt:n=>`Invoque ${n} familiares` },
  { id:'comet', goal:2,   txt:n=>`Pegue ${n} cometas de mana` },
  { id:'kill',  goal:40,  txt:n=>`Derrote ${n} inimigos nas hordas`, need:()=>hordesOpen() },
  { id:'rain',  goal:1,   txt:()=>'Aproveite uma Chuva de Mana', need:()=>fi() >= 1 },
  { id:'mer',   goal:1,   txt:()=>'Compre uma oferta do Mercador Viajante', need:()=>fi() >= 1 },
];
function dayKey() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function ensureDaily() {
  const k = dayKey(); if (S.daily && S.daily.day === k && Array.isArray(S.daily.list)) return S.daily;
  let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pool = DAILY_POOL.filter(d => !d.need || d.need()), list = [];
  while (list.length < 3 && pool.length) { h = (h * 1103515245 + 12345) >>> 0; list.push(pool.splice(h % pool.length, 1)[0]); }
  S.daily = { day: k, list: list.map(d => ({ id: d.id, goal: d.goal, prog: 0, got: false })) }; dailyKey = ''; return S.daily;
}
function dailyAdd(id, n = 1) { const D = ensureDaily(); for (const t of D.list) if (t.id === id && !t.got) t.prog = Math.min(t.goal, t.prog + n); }
function dailyReward() { return Math.max(200, mps() * 600) * (has('diario') ? 3 : 1) * (1 + 0.5 * enchLvl('diario2')) * (1 + enchLvl('diario3')) * efM('daily'); }
const dailyMins = () => Math.round(10 * (has('diario') ? 3 : 1) * (1 + 0.5 * enchLvl('diario2')) * (1 + enchLvl('diario3'))); // v231: o prêmio da tarefa em minutos de produção, escrito no cartão
function claimDaily(i) {
  const D = ensureDaily(), t = D.list[i]; if (!t || t.got || t.prog < t.goal) return;
  t.got = true; const m = dailyReward(); gain(m); { const row = document.querySelectorAll('#dailyList .avl button')[i] || $('dailyList'); flyFrom(row, 'mana', 8); } let sh = 0; if (hordesOpen()) { sh = 10 + S.bestWave * 2; S.shards += sh; }
  SND.play('melhoria');
  if (D.list.every(x => x.got)) { S.dailySets = (S.dailySets || 0) + 1; toast(`Todas as tarefas do dia cumpridas! (${S.dailySets} no total)`, 3500); }
  else toast(`Tarefa cumprida: +${fmt(m)} de mana (${dailyMins()} min de produção)${sh ? ` e +${sh} Fragmentos` : ''}.`, 2500);
  dailyKey = ''; renderShop(true);
}
let dailyKey = '';
const DAILY_ART = { tap: ['hand', '#2f8a9a'], buy: ['bag', '#a86a24'], comet: ['comet', '#3f5fb8'], kill: ['skull', '#a03a44'], rain: ['cloud', '#4a6f9a'], mer: ['coin', '#8a6a1c'] };
function renderDaily() {
  const D = ensureDaily(), el = $('dailyList'); if (!el) return false;
  const key = D.day + D.list.map(t => t.id + t.got).join();
  if (key !== dailyKey) {
    dailyKey = key; el.innerHTML = trnPares([[`${D.list.filter(t => t.got).length} de ${D.list.length}`, 'feitas hoje'], [fmt(S.dailySets || 0), (S.dailySets || 0) === 1 ? 'dia completo' : 'dias completos']]);
    D.list.forEach((t, i) => {
      const def = DAILY_POOL.find(d => d.id === t.id), [ic, cor] = DAILY_ART[t.id] || ['hand', '#a8842a'], row = document.createElement('div'); row.className = 'avl'; row.style.setProperty('--p1', cor);
      row.innerHTML = `<div class="plc">${trIco(ic)}</div><div class="cx"><h3></h3><div class="avfs"></div><span class="runeBar"><i></i></span><div class="ave"><b class="dn"></b><button class="btn" type="button">Receber</button></div></div>`;
      row.querySelector('h3').textContent = def ? def.txt(t.goal) : t.id; row.querySelector('button').addEventListener('click', () => claimDaily(i)); el.appendChild(row);
    });
  }
  let any = false;
  el.querySelectorAll('.avl').forEach((row, i) => {
    const t = D.list[i]; if (!t) return; const ok = t.prog >= t.goal && !t.got; any = any || ok;
    row.querySelector('.runeBar i').style.width = (t.got ? 100 : t.prog / t.goal * 100).toFixed(1) + '%';
    atTexto(row.querySelector('.dn'), t.got ? 'Prêmio recebido' : `${fmt(Math.floor(t.prog))} de ${fmt(t.goal)}`);
    atFichas(row.querySelector('.avfs'), t.got ? [] : [['mana', dailyReward()], ...(hordesOpen() ? [['shard', 10 + S.bestWave * 2]] : [])]);
    const b = row.querySelector('button'); b.disabled = !ok; b.hidden = !ok; row.classList.toggle('ok', ok); row.classList.toggle('got', t.got);
  });
  return any;
}
let dailyReady = false;
// v159: festa de Círculo novo: faixa no topo, runas do chão acendem, ondas na clareira, mago gira o cajado e a barra do Círculo brilha
function circBanner(f) {
  if (H_.active) return; // sem faixa durante a horda
  const B = $('circBanner'); if (!B.querySelector('.medal') && ICO3D_IMG.av_constel) B.prepend(medalhao('av_constel', '#7a4fd0'));
  $('circN').textContent = 'Novo círculo'; $('circName').textContent = `Círculo Estelar ${f + 1}`; B.hidden = false; B.classList.remove('go'); void B.offsetWidth; B.classList.add('go');
  clearTimeout(B._t); B._t = setTimeout(() => { B.hidden = true; }, 3600);
}
function circleUpFx(f) {
  if (TREEV.open) TREEV.circ = f; else circBanner(f); // v271: com a árvore aberta, a faixa espera ela fechar
  const fb = document.querySelector('.floorbar'); if (fb) { fb.classList.remove('lvup'); void fb.offsetWidth; fb.classList.add('lvup'); }
  if (!THREEOK || H_.active) return;
  RUNE_FLASH.t = 1.6; RUNE_FLASH.col = new THREE.Color('#ffd36a');
  [0, 300].forEach((d, i) => setTimeout(() => ringFx(new THREE.Vector3(0, 0.3, 0), 14 + i * 10, i ? '#b59cff' : '#ffd36a'), d));
  if (!MIDLE.kind) { MIDLE.kind = 'twirl'; MIDLE.k = 0; MIDLE.dur = 1.6; MIDLE.fired = false; }
  for (let i = 0; i < 4; i++) setTimeout(() => { const a = Math.random() * 6.28; burst3(new THREE.Vector3(Math.sin(a) * 3, TH + CRY_Y + 2 + Math.random() * 3, Math.cos(a) * 3), 24, ['#ffd36a', '#b59cff', '#7fe3d4', '#ff9ab4'][i]); }, 200 + i * 220);
}
// número sempre inteiro: a barra de cima é fixa e a letra encolhe só o necessário para caber
function fitTxt(el, t) {
  if (el.textContent !== t) el.textContent = t;
  const k = t.length + '|' + innerWidth; if (el._k === k) return;
  el.style.removeProperty('font-size'); if (!el.clientWidth) return; el._k = k;
  for (let s = parseFloat(getComputedStyle(el).fontSize); s > 10 && el.scrollWidth > el.clientWidth; ) el.style.setProperty('font-size', --s + 'px', 'important');
}
document.fonts && document.fonts.ready.then(() => { for (const id of ['mana', 'mps', 'shards', 'runesV']) $(id)._k = 0; });
function renderUI() {
  dailyReady = renderDaily();
  fitTxt($('mana'), fmt(S.mana)); fitTxt($('mps'), fmt(mps())); $('mpc').textContent = fmt(mpc());
  $('shardLine').hidden = !hordesOpen(); fitTxt($('shards'), fmt(S.shards));
  $('runeLine').hidden = !(S.runes > 0); fitTxt($('runesV'), fmt(enchFree()));
  const f = fi();
  if (f !== lastFloor) {
    if (lastFloor >= 0 && f > lastFloor) {
      if (THREEOK) burst3(crystal.position, 30, '#b59cff'); SND.play('circulo'); circleUpFx(f);
    }
    lastFloor = f;
  }
  $('floorName').textContent = `Círculo Estelar ${f + 1}`; $('floorBonus').textContent = `+${f*10}% produção`;
  const a = floorReq(f), b = floorReq(f + 1); $('floorMeter').style.width = (Math.min(1, (S.lifeMana - a) / (b - a)) * 100).toFixed(1) + '%';
  const m = mps(); const left = b - S.lifeMana;
  $('floorNext').textContent = `Próximo círculo em ${fmt(left)} de mana` + (m > 0 ? ` (cerca de ${fmtTime(left / m)})` : '');
  $('buffline').textContent = H_.active ? '' : [buffMult() > 1 ? `${S.buff.name || 'Fúria Arcana'} ×${S.buff.mult} · ${Math.ceil((S.buff.until - Date.now())/1000)}s` : '', rainMult() > 1 ? `Chuva de Mana: toques ×${RAIN.mult} · ${Math.ceil((RAIN.until - Date.now())/1000)}s` : ''].filter(Boolean).join('  ·  ');
  const hintTxt = H_.active ? `<span class="war${S.wave > 9999 ? ' longo' : ''}">Horda ${S.wave}</span>` : S.totalClicks < 8 ? '<b>Toque na torre</b> para canalizar mana' : '';
  if ($('hintLine').innerHTML !== hintTxt) $('hintLine').innerHTML = hintTxt;
  $('hint').classList.toggle('off', !hintTxt && !$('buffline').textContent);
  $('clock').textContent = CYC.phase === 'day' ? (WX_NAME[WX.st] ? `${WX.storm && WX.st === 'chuva' ? 'Tempestade' : WX_NAME[WX.st]} · ${WX.st === 'arcoiris' ? '' : 'noite em '}${fmtTime(CYC.left)}` : `Dia · anoitece em ${fmtTime(CYC.left)}`) : H_.active ? (BLOOD.on ? `Lua de Sangue · horda ${S.wave}` : `Noite · horda ${S.wave}`) : 'Noite calma';
  $('clock').classList.toggle('night', CYC.phase === 'night');
  $('waitBtn').hidden = CYC.phase !== 'day' || CYC.left <= 3 || curTab === 'war'; // v265: na aba Batalha o botão já está no painel (não aparece duas vezes)
  $('wallBox').hidden = !H_.active; $('wallTxt').textContent = `Escudo mágico ${fmt(Math.max(0, wall))} / ${fmt(wallMax())}`; $('wallFill').style.width = (Math.max(0, wall) / wallMax() * 100).toFixed(1) + '%';
  $('relDot').hidden = !unseenRelic;
  // desempenho (v268): as listas de Familiares, Melhorias e Batalha só são refeitas 10x/s com a aba aberta; fechadas, 1x/s (só para o ponto de aviso da aba)
  if (curTab === 'fam' || curTab === 'upg' || curTab === 'war' || (_shopAcc = (_shopAcc + 1) % 10) === 0) renderShop(); if (H_.active || document.body.classList.contains('inwar')) { document.body.classList.toggle('inwar', H_.active); renderSpellBar(); } resTick(); renderLib(); alqTick(); renderAlq(); renderMem(); renderForge(); renderCastle(); contrTick(); renderContr(); renderFus(); if (curTab === 'awk' || !$('sndPanel').hidden) renderStats(); else if (TREEV.open) renderEnch(); if (uiTick % 10 === 0) { checkAchs(); const d = blessForce ?? new Date().getDay(); if (d !== blessDay || !$('blessChip').textContent) { blessDay = d; _mc.v = -1; renderBless(); } } if (curTab === 'war' || uiTick % 5 === 0) renderWar(); uiTick++;
}

/* ================= LAÇO ================= */
let last = performance.now(), uiAcc = 0, saveAcc = 0, famCount = '';
