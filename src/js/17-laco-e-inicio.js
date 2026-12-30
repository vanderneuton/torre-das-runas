let coverAcc = 0, _covers = null;
const coverOpen = () => { if (!_covers) _covers = ['treeView', 'trnView', 'giftView', 'awayView', 'mbView', 'bkView', 'histView'].map(id => $(id)).filter(Boolean); for (const e of _covers) if (!e.hidden) return true; return SHEET.mob() && document.documentElement.classList.contains('cheia'); };
function frame(now) {
  if (GFX.fps30 && now - last < 30) { requestAnimationFrame(frame); return; } // v231: limite de 30 quadros por segundo
  const rawDt = (now - last) / 1000, dt = Math.min(0.1, rawDt); last = now; const t = now / 1000;
  if (!H_.active && !introBusy()) gain(mps() * dt);
  if (COMBO.k) comboTick();
  if (S.buff && S.buff.until <= Date.now()) S.buff = null;
  if (!comet && !H_.active && Date.now() > nextComet) spawnComet();
  if (comet) moveComet(dt);
  transTick(); focoTick(); constTick(dt); autoTick(dt); if (HEAT.h > 0) HEAT.h = Math.max(0, HEAT.h - heatDec() * dt);
  updateMerchant(dt, t); updateRain(dt);
  updateCycle(dt); desTick(dt); abaTick(dt); histTick();
  updateHorde(dt, t); reinoHorda(dt); SHEET.horda(H_.active);
  if (TRNG.cur) trnTick(dt);
  if (THREEOK) {
    const sig = GENS.map(g => Math.min(S.gens[g.id], SHOW_MAX) + (has('look_' + g.id) ? 'f' : '')).join(','); if (sig !== famCount) { famCount = sig; layoutFamiliars(); }
    updateWorld(dt, t); gigTick(dt, t); ceuTick(dt, t); updateParts(dt); updateFx(dt); updateSummons(dt); hullTick(dt); autoQTick(rawDt); vidaTick(dt, t);
    // desempenho (v268): com uma tela cheia aberta por cima (Árvore Rúnica, treino, presente, resumo, fontes de mana), a torre quase não aparece: desenha 12 vezes por segundo em vez de 60
    // enquanto a abertura prepara os desenhos, a torre está coberta: só os primeiros quadros são pintados
    if (OPEN.on && !OPEN.ready && OPEN.n > 6) {} else if (!coverOpen() || (coverAcc += dt) >= 0.083) { coverAcc = 0; foeDraw(); cenaPinta(); }
  }
  openTick(rawDt);
  uiAcc += dt; saveAcc += dt;
  if (uiAcc > 0.1) { uiAcc = 0; renderUI(); if ((cardAcc = (cardAcc || 0) + 1) % 4 === 0) renderCards(); if (curTab === 'pet') renderPet(); else if (curTab === 'lib') { if (CV.lib === 'gar') renderGarden(); else if (CV.lib === 'exp') renderExps(); else if (CV.lib === 'fest') renderFest(); else if (CV.lib === 'reino') renderReino(); } else if (curTab === 'tre') { renderTrn(); renderCps(); renderTrnUp(); } { const now_ = Date.now(), ld = curTab !== 'lib' && (dailyReady || !!COFREV.ripe || !!(S.contr && !S.contr.cur && S.contr.offer >= 0) || expDone() || gardenReadyN() > 0 || reinoAviso() || !!(S.alq && S.alq.cur && now_ >= S.alq.end) || !!(S.res && S.res.cur && now_ >= S.res.end)); if ($('libDot').hidden === ld) $('libDot').hidden = !ld; const pd = !PET.orb; if ($('petDot').hidden !== pd) $('petDot').hidden = pd; const cd = !$('cosDot').dataset.sk; if ($('cosDot').hidden !== cd) $('cosDot').hidden = cd; renderTruce(); } if ((skinAcc = (skinAcc || 0) + 1) % 20 === 0) { skinCheck(); giftCheck(); } }
  if (saveAcc > 10) { saveAcc = 0; save(); }
  requestAnimationFrame(frame);
}
// as artes das abas saem todas durante a abertura (pedido do Vander). Na primeira vez o aparelho tira as fotos; depois quase tudo é lido do banco
async function artesAbrem() {
  window.__artes = 0;
  try { prontasNaMemoria(); } catch (e) { console.warn('arte fora', e); }
  try { await Promise.all(['400 16px "Lilita One"', '400 16px Nunito'].map(f => document.fonts.load(f))); } catch (e) {} // as letras já entram prontas
  for (const k of ['torre-fotos', 'torre-monstros', 'torre-artes']) try { localStorage.removeItem(k); } catch (e) {} // versões antigas guardavam as fotos no mesmo espaço do progresso
  if (!(window.__fotosJa && PRONTAS)) await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))); // (nos testes o relógio fica parado, e com as artes prontas não precisa esperar) o mundo (lago, poço...) se monta nos primeiros quadros
  const abas = [foeAbre, icones3d, makeThumbnails, artesMelhorias, artesGuerra, artesHorda, artesEscudo, artesMercador, artesBonus, artesColecao, artesDespertar, artesMascote, artesTreinos, artesAtividades, artesCosmeticos, artesFamiliares];
  let feito = 0, total = abas.length + 60; // os desenhos avulsos só são contados depois que as peças das abas chegam
  const passo = async f => { try { await f(); } catch (e) { console.warn('arte fora', e); } prepBarra(Math.min(1, ++feito / total)); };
  for (const f of abas) await passo(async () => { await atRespira(); await f(); });
  if (THREEOK) { const L = prepExtras(); total = abas.length + L.length; for (const f of L) await passo(f); }
  renderShop(true); renderRelics(); salaPinta();
  try { await prepAbre(); } catch (e) { console.warn('arte fora', e); }
  prepBarra(1); OPEN.ready = true; window.__artes = 1; // os testes esperam por aqui
}
function start() {
  for (const k of ['torre-monstros', 'torre-icones-3d', THUMB_KEY, ARTE_KEY, GUERRA_KEY, HORDA_KEY, ESCUDO_KEY, MER_KEY, BONUS_KEY, COLECAO_KEY, DESPERTAR_KEY, 'torre-toca', TREINO_KEY, ATIV_KEY, COS_KEY, GALERIA_KEY]) BANCO_JA[k] = jogoBancoCru(null, k);
  const had = load();
  if (THREEOK) { try { initScene(); corteLiga(); } catch (e) { THREEOK = false; console.error("3D falhou:", e); } }
  gfxApply(false);
  if (!THREEOK) { const n = document.createElement('div'); n.className = 'no3d'; n.textContent = 'Seu navegador não conseguiu abrir o 3D. O jogo funciona, mas sem a torre animada.'; $('view').appendChild(n); }
  resize();
  if (had) {
    const rawAway = Math.max(0, (Date.now() - (S.lastSave || Date.now())) / 1000), away = Math.min(rawAway, (8 + 2 * enchLvl('sonho') + efA('awayH')) * 3600); S.buff = null;
    let ow = null; try { hordaAjuste(); if (rawAway > 60) ow = offlineWaves(rawAway); } catch (e) { console.warn('hordas fora', e); }
    const earned = mps() * away * (0.5 + 0.1 * enchLvl('eco') + 0.1 * enchLvl('eco2') + efA('away')) * efM('awayX') * ceuMul('away') * (owns('luz5') ? 1.25 : 1) * petAwayMult() * (1 + upAdd('awayloot'));
    if (away > 300 && earned > 0) { AWAYN.hold = true; AWAY.sum = awaySim(earned); setTimeout(() => opened(() => { try { awayShow(away, earned, ow); } catch (e) { console.warn('resumo fora', e); AWAYN.hold = false; $('awayView').hidden = true; } }), 600); }
    else if (away > 30 && earned > 0) { gain(earned); setTimeout(() => opened(() => toast(`Enquanto você estava fora (${fmtTime(away)}), seus familiares juntaram ${fmt(earned)} de mana.${ow && ow.won ? ' ' + offWaveTxt(ow) : ''}`, 6000)), 400); }
  }
  lastFloor = fi(); wall = wallMax();
  UPGRADES.forEach(u => { if (u.req(S)) knownUnlocks.add(u.id); });
  renderShop(true); renderRelics(); scheduleComet(); nextComet = Date.now() + 35000; toDay(); CYC.left = 60;
  skinCheck(); renderUI(); abaZera(); booted = true; window.__booted = true; artesAbrem();
  const gTry = () => { if (INTRO.on || OPEN.on) { setTimeout(gTry, 3000); return; } if (giftReady() && $('awayView').hidden) giftOpen(true); }; if (giftCheck()) setTimeout(gTry, had ? 2500 : 60000);
  requestAnimationFrame(t => { last = t; frame(t); });
}
window.addEventListener('beforeunload', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
window.claude?.hot?.snapshot?.(() => (save(), {}));
start();
document.querySelectorAll('.wcard svg, .treeopen .to-ico svg, .chip svg.ic, .giftbtn svg, .pcard .pemb svg, .awake svg, .gseed svg').forEach(celify);
