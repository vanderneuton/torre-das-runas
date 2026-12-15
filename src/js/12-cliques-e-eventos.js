/* ================= CLIQUES ================= */
// combo de toques (rodada 40): toques seguidos (menos de 0,6 s entre eles) somam combo; cada passo +2% de mana no toque, até ×2 com 50
const COMBO = { n: 0, t: 0, k: 0 }; // k = toques seguidos sem teto (Onda do Cajado)
const comboMult = () => 1 + 0.02 * COMBO.n * (1 + Math.min(relicVal('combo'), 1)) * (owns('tre5') ? 2 : 1); // Fome Sombria (Eclipse) // Lágrima de Cristal
const comboCap = () => has('transe') ? 100 : has('ritmo') ? 75 : 50; // melhorias Ritmo Arcano e Transe Rúnico
const comboWin = () => (has('transe') ? 800 : 600) + 150 * enchLvl('pulso'); // ms entre toques antes de o combo zerar
// v79: Descarga do Cajado — quando o combo acaba (10+ toques), o cajado solta a mana guardada
const FOLEGO = { until: 0 }; // v83: Fôlego Arcano — toques mais fortes por 8 s depois de uma Descarga
const folegoMult = () => performance.now() < FOLEGO.until ? 1 + 0.5 * enchLvl('folego') : 1;
function comboTick() {
  if (COMBO.k < discMin() || performance.now() - COMBO.t <= comboWin()) return 0;
  const k = COMBO.k, lv = enchLvl('descarga'); COMBO.k = 0; COMBO.n = 0; if (!lv || H_.active) return 0;
  const v = mps() * 0.2 * k * lv * discMult() * (1 + relicVal('disc')); gain(v); S.discharges = (S.discharges || 0) + 1;
  { const fl = enchLvl('folego'); if (fl) FOLEGO.until = performance.now() + 8000 * (1 + Math.min(relicVal('folego'), 1)); } // Fôlego Arcano
  const sc = THREEOK ? toScreen(crystal.position) : { x: W / 2, y: H / 3 };
  floatText('Descarga do Cajado +' + fmt(v), sc.x, sc.y - 90, '#c9b3ff');
  if (THREEOK) { burst3(crystal.position, 36, '#b9a3ff'); pulse = 1.4; }
  return v;
}
function comboStep() {
  const now = performance.now(); COMBO.n = now - COMBO.t < comboWin() ? Math.min(comboCap(), COMBO.n + 1) : 0; COMBO.t = now;
  if (COMBO.n > (S.bestCombo || 0)) S.bestCombo = COMBO.n;
  COMBO.k = COMBO.n ? COMBO.k + 1 : 0;
  return COMBO.n;
}
// v101: Cajado em Repouso — sem tocar no cristal, a gema do cajado junta mana; depois de 30 s o próximo toque solta 10% da produção do tempo parado (até 5 min)
const CARGA = { t: performance.now(), min: 30, cap: 300, k: 0.1, told: false };
const cMin = () => has('paciente') ? 15 : CARGA.min, cCap = () => has('cisterna') ? 600 : CARGA.cap, cK = () => has('cisterna') ? 0.15 : CARGA.k;
function cargaSecs() { return Math.min(cCap(), (performance.now() - CARGA.t) / 1000); }
function cargaFrac() { const s = cargaSecs(), mn = cMin(), cp = cCap(); return s < mn ? s / mn * 0.35 : 0.35 + 0.65 * (s - mn) / (cp - mn); }
function cargaRelease(x, y) {
  const s = cargaSecs(); CARGA.t = performance.now(); if (s < cMin()) return 0;
  const v = (mps() + mpc()) * s * cK(); if (!(v > 0) || !Number.isFinite(v)) return 0;
  gain(v); S.cargas = (S.cargas || 0) + 1;
  floatText((s >= cCap() ? 'Cajado Transbordando +' : 'Cajado Carregado +') + fmt(v), x || W / 2, (y || H / 3) - 70, '#ffe08a');
  if (!CARGA.told && (S.cargas || 0) <= 3) { CARGA.told = true; toast('O cajado juntou mana enquanto você descansava. Quanto mais tempo parado (até 5 min), maior a carga.'); }
  if (THREEOK) { manaShot(crystal.position, { size: 2.2, dur: 0.45, arc: 2.5, trail: 0.9, color: '#ffd36a', tc: '#ffe7a0', hit: () => burst3(crystal.position, 30, '#ffd36a') }); pulse = 1.5; }
  return v;
}
// v111: Rajada Rúnica — a cada 100 toques no cristal o cajado solta 30 s de produção de uma vez
// v113: nos últimos 10 toques antes da Rajada a gema do cajado fica rosa (e avisa a partir de 5)
const RAJ_C = { base: null, pink: null };
// Fervor do Cajado: tocar rápido esquenta o cajado (+5% por toque, esfria 20%/s). Acima de 70% cada toque vale ×2; em 100% vem a Erupção (20 s de produção + toque) e esfria
const HEAT = { h: 0, add: 0.05, dec: 0.2, hot: 0.7, hint: false }, heatDec = () => has('brasa') ? HEAT.dec / 2 : HEAT.dec, eruptS = () => has('vulcao') ? 40 : 20;
function heatTap(v, x, y) {
  if (!(v > 0)) return 0; HEAT.h = Math.min(1, HEAT.h + HEAT.add); let g = 0;
  if (HEAT.h >= HEAT.hot) { g += v; gain(v); if (!HEAT.hint && !(S.erupcoes > 0)) { HEAT.hint = true; toast('Fervor do Cajado! Tocando rápido o cajado esquenta: acima de 70% cada toque vale ×2, e em 100% ele entra em erupção.', 4500); } }
  if (HEAT.h >= 1) { const e = (mps() + mpc()) * eruptS(); if (e > 0 && Number.isFinite(e)) { gain(e); g += e; S.erupcoes = (S.erupcoes || 0) + 1; floatText('Erupção! +' + fmt(e), (x || W / 2) + 20, (y || H / 3) - 85, '#ff8a5a'); if (THREEOK) burst3(crystal.position, 30, '#ff6a3a'); if (S.erupcoes === 1) toast(`Erupção do Cajado! +${fmt(e)} mana. O cajado esfriou; esquente de novo tocando rápido.`, 4000); } HEAT.h = 0; }
  return g;
}
// Centelha Rara: cada toque tem 3% de chance de sair do cajado como centelha (vale ×10)
const CENT = { p: 0.03, x: 10, rnd: Math.random, fx: 0 }, centP = () => (has('lapidada') ? 0.05 : CENT.p) * (alqOn('estelar') ? 2 : 1), centX = () => has('estelar') ? 20 : CENT.x;
function centelha(v, x, y) {
  if (!(v > 0) || CENT.rnd() >= centP()) return 0;
  const cx = centX(), extra = v * (cx - 1); gain(extra); S.centelhas = (S.centelhas || 0) + 1; CENT.fx = 1;
  floatText('Centelha Rara! ×' + cx, (x || W / 2) - 20, (y || H / 3) - 70, '#fff38a');
  if (S.centelhas === 1) toast('Centelha Rara! De vez em quando um toque sai do cajado como centelha e vale ×10.', 4000);
  if (THREEOK) burst3(crystal.position, 18, '#fff38a'); return extra;
}
// Transbordo do Cajado: de 3 a 6 minutos a gema transborda (laranja); 25 toques em 8 s liberam 60 s de produção + toque
const TRANS = { next: 0, on: false, end: 0, n: 0, need: 25, dur: 8000, or: null };
function transAgenda() { TRANS.next = Date.now() + 180000 + Math.random() * 180000; }
function transTick() {
  const now = Date.now();
  if (TRANS.on) { if (H_.active) { TRANS.on = false; transAgenda(); } else if (now > TRANS.end) { TRANS.on = false; transAgenda(); toast('O transbordo se acalmou. Fica para a próxima!', 2500); } return; }
  if (!TRANS.next) { transAgenda(); return; }
  if (H_.active || (S.afinidade || 0) < 200 || now < TRANS.next) return;
  TRANS.on = true; TRANS.n = 0; TRANS.dur = has('comporta') ? 12000 : 8000; TRANS.end = now + TRANS.dur;
  toast(`O cajado está transbordando! Toque ${TRANS.need} vezes em ${TRANS.dur / 1000} segundos para liberar a mana.`, 4000);
}
function transTap(x, y) {
  if (!TRANS.on) return 0; TRANS.n++;
  if (TRANS.n < TRANS.need) { floatText(TRANS.n + '/' + TRANS.need, (x || W / 2) + 30, (y || H / 3) - 20, '#ffb070'); return 0; }
  TRANS.on = false; transAgenda(); const v = (mps() + mpc()) * (has('enxurrada') ? 120 : 60); if (!(v > 0) || !Number.isFinite(v)) return 0;
  gain(v); S.transbordos = (S.transbordos || 0) + 1;
  floatText('Transbordo! +' + fmt(v), x || W / 2, (y || H / 3) - 60, '#ff9f5a');
  toast(S.transbordos === 1 ? `Transbordo liberado! +${fmt(v)} mana. De tempos em tempos o cajado transborda de novo: fique de olho na gema laranja.` : `Transbordo liberado! +${fmt(v)} mana.`, 3500);
  if (THREEOK) burst3(crystal.position, 36, '#ff9f5a'); return v;
}
const rajN = () => has('cadencia') ? 75 : 100;
const rajadaProx = () => { const N = rajN(), n = S.totalClicks % N; return n >= N - 10 ? (n - (N - 11)) / 10 : 0; };
function rajada(x, y) {
  { const N = rajN(), n = S.totalClicks % N; if (n >= N - 5) floatText('Rajada em ' + (N - n), x || W / 2, (y || H / 3) - 42, '#ffb3dc'); }
  if (S.totalClicks % rajN() !== 0) return 0;
  const v = (mps() + mpc()) * (has('ressoar') ? 60 : 30); if (!(v > 0) || !Number.isFinite(v)) return 0;
  gain(v); S.rajadas = (S.rajadas || 0) + 1;
  floatText('Rajada Rúnica +' + fmt(v), x || W / 2, (y || H / 3) - 55, '#ff9ad5');
  if (S.rajadas === 1) toast('Rajada Rúnica! A cada 100 toques no cristal o cajado solta 30 segundos de produção.');
  if (THREEOK) { manaShot(crystal.position, { size: 2.4, dur: 0.4, arc: 3, trail: 0.9, color: '#ff9ad5', tc: '#ffc6e8', hit: () => burst3(crystal.position, 34, '#ff9ad5') }); pulse = 1.5; }
  return v;
}
// v107: Toque no Compasso — a gema do cajado pisca a cada 1,5 s; um toque bem na piscada rende o triplo
const RITMO = { P: 800, win: 100, stk: 0, last: -9, lost: 0 };
// v234: sequência do compasso: cada batida seguida acertada soma +10% ao bônus do compasso (até +200% com 20 seguidas); errar o toque ou deixar passar uma batida zera
const RITMO_STEP = 0.1, RITMO_MAX = 20;
const ritmoWin = () => RITMO.win * (has('metronomo') ? 1.6 : 1);
const ritmoBeat = () => Math.round(performance.now() / RITMO.P);
const ritmoBonus = () => Math.min(ritmoMax(), RITMO.stk) * RITMO_STEP;
function ritmoLose(x, y) { if (RITMO.stk >= 3) floatText('Sequência perdida', x == null ? W / 2 : x, (y == null ? H / 3 : y) - 44, '#ff8f87'); if (RITMO.stk > 0) RITMO.lost = 1; RITMO.stk = 0; }
function ritmoDist() { const ph = performance.now() % RITMO.P; return Math.min(ph, RITMO.P - ph); }
const ritmoFlash = () => Math.max(0, 1 - ritmoDist() / 170);
let _ringN = 0, _bumpT = 0;
function tapRing(x, y, col) {
  if (reducedMo() || _ringN > 5) return; const L = $('floaters'); if (!L) return; const r = document.createElement('i'); r.className = 'tapRing'; r.style.left = x + 'px'; r.style.top = y + 'px'; r.style.setProperty('--rc', col); L.appendChild(r); _ringN++; setTimeout(() => { r.remove(); _ringN--; }, 520);
  const now = performance.now(); if (now - _bumpT > 120) { _bumpT = now; const ic = document.querySelector('.chip.mana .ic'); if (ic) juice(ic, 'bump'); }
}
function channel(x, y) {
  if (H_.active) { floatText('Sem mana durante a horda', x == null ? W / 2 : x, (y == null ? H / 3 : y) - 10, '#ff8f87'); return; }
  cargaRelease(x, y); duelTap();
  const cn = comboStep(), fm = folegoMult(), v = mpc() * comboMult() * fm; gain(v); S.totalClicks++; { const l0 = afinLv(); S.afinidade = (S.afinidade || 0) + (has('empunhadura') ? 2 : 1); const l1 = afinLv(); if (l1 > l0) { AFV.pulse = 1; floatText('Afinidade ' + l1 + '!', (x || W / 2), (y || H / 3) - 54, '#ffe08a'); toast(l1 === 1 ? 'Afinidade do Cajado nível 1! Cada toque conta para sempre: o cajado fica mais forte e o bônus não some no Despertar (+3% de mana por toque por nível).' : `Afinidade do Cajado nível ${l1}: toques valem +${afinPer() * l1}% de mana.`, 4500); } } dailyAdd('tap'); SND.play('toque');
  if (x == null && THREEOK) { const sc = toScreen(crystal.position); x = sc.x; y = sc.y; }
  floatText('+' + fmt(v), (x || W / 2) + (Math.random() * 20 - 10), (y || H / 3) - 10, cn >= 50 ? '#ffd36a' : cn >= 25 ? '#ffe7a0' : fm > 1 ? '#c9b3ff' : undefined); tapRing(x || W / 2, y || H / 3, cn >= 50 ? '#ffd36a' : cn >= 25 ? '#ffe7a0' : '#7fe3d4');
  rajada(x, y); transTap(x, y); centelha(v, x, y); heatTap(v, x, y); petTap(); fusTap(x, y);
  if (ritmoDist() <= ritmoWin()) { const b = ritmoBeat(); if (b !== RITMO.last) { RITMO.stk = b === RITMO.last + 1 ? RITMO.stk + 1 : 1; RITMO.last = b; RITMO.bump = 1; if (RITMO.stk > (S.ritmoBest || 0)) S.ritmoBest = RITMO.stk; } const rx = (has('batuta') ? 5 : 3) * (1 + ritmoBonus()); gain(v * (rx - 1)); S.compassos = (S.compassos || 0) + 1; RITMO.ring = 1; floatText('No compasso! ×' + rx.toLocaleString('pt-BR', { maximumFractionDigits: 1 }), (x || W / 2), (y || H / 3) - 28, '#9ff3e6'); if (S.compassos === 1) toast('Toque no Compasso! Toque quando a barra do mago acender. Cada acerto seguido aumenta o bônus; errar zera. No máximo você ganha o Grande Compasso!', 6000); if (THREEOK && mage) burst3(staffTip(), 6, '#9ff3e6'); if (RITMO.stk >= ritmoMax()) cpsPrize(x, y); }
  else if (RITMO.stk > 0) ritmoLose(x, y);
  { const ol = enchLvl('onda'); if (ol && COMBO.k > 0 && COMBO.k % waveEvery() === 0) { const w = mps() * 5 * ol * (1 + relicVal('wave')) * waveMult(); gain(w); S.waves = (S.waves || 0) + 1; { const ml = enchLvl('mare'); if (ml) S.shards = (S.shards || 0) + ml; } /* Maré Arcana */ floatText('Onda do Cajado +' + fmt(w), (x || W / 2), (y || H / 3) - 70, '#7fe3d4'); if (THREEOK) burst3(crystal.position, 30, '#7fe3d4'); } }
  if (cn >= 5 && cn % 5 === 0) floatText(`Combo ×${comboMult().toLocaleString('pt-BR', { maximumFractionDigits: 1 })}`, (x || W / 2), (y || H / 3) - 40, cn >= 100 ? '#ff9ad5' : cn >= 50 ? '#ffd36a' : '#b59cff');
  if (THREEOK && (cn === 25 || cn === 50 || cn === 75 || cn === 100)) burst3(crystal.position, cn >= 50 ? 40 : 24, cn === 100 ? '#ff9ad5' : cn >= 50 ? '#ffd36a' : '#b59cff');
  if (THREEOK) { if (SHOTS.length < 10) manaShot(crystal.position, { size: 0.9, dur: 0.22, arc: 0.5, trail: 0.7, hit: () => burst3(crystal.position, 8, '#7fe3d4') }); else burst3(crystal.position, 8, '#7fe3d4'); } pulse = 1;
}
const touches = new Map(); let pinch = null;
sky.addEventListener('pointerdown', e => {
  if (e.button !== undefined && e.button > 0) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { sky.setPointerCapture(e.pointerId); } catch (_) {}
  if (touches.size === 2) { // segundo dedo: vira gesto de pinça (zoom), sem clique
    const [a, b] = [...touches.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: camZoomT };
    if (dragState) dragState.moved = true; return;
  }
  if (touches.size > 2) return;
  dragState = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, id: e.pointerId, tol: e.pointerType === 'touch' ? 12 : 6 };
});
sky.addEventListener('pointermove', e => {
  { const r = sky.getBoundingClientRect(); lastPointer = { x: e.clientX - r.left, y: e.clientY - r.top }; }
  if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && touches.size >= 2) { const [a, b] = [...touches.values()]; setZoom(pinch.z * pinch.d / (Math.hypot(a.x - b.x, a.y - b.y) || 1)); lastDrag = Date.now(); return; }
  if (!dragState || e.pointerId !== dragState.id) return;
  if (!dragState.moved && Math.hypot(e.clientX - dragState.sx, e.clientY - dragState.sy) > dragState.tol) { dragState.moved = true; sky.classList.add('dragging'); }
  if (dragState.moved) {
    camYaw -= (e.clientX - dragState.x) * 0.006;
    camPitch = Math.min(0.95, Math.max(0.04, camPitch + (e.clientY - dragState.y) * 0.004));
    lastDrag = Date.now();
  }
  dragState.x = e.clientX; dragState.y = e.clientY;
});
function endDrag(e, cancel) {
  touches.delete(e.pointerId); if (touches.size < 2) pinch = null;
  if (!dragState || e.pointerId !== dragState.id) { if (dragState && !touches.size) { dragState = null; sky.classList.remove('dragging'); } return; }
  const wasClick = !dragState.moved && !cancel; dragState = null; sky.classList.remove('dragging');
  if (wasClick) { const r = sky.getBoundingClientRect(); handleClick(e.clientX - r.left, e.clientY - r.top); }
}
sky.addEventListener('pointerup', e => endDrag(e, false));
sky.addEventListener('pointercancel', e => endDrag(e, true));
function handleClick(x, y) {
  if (H_.active && THREEOK) {
    ray.setFromCamera({ x: x / W * 2 - 1, y: -(y / H) * 2 + 1 }, camera);
    if (spellAim) { castAt(spellAim, x, y); return; }
    let hitFoe = null, bd = 1e9;
    for (const en of H_.enemies) { if (en.hp <= 0) continue; const sc = toScreen(_fp.copy(foePos(en)).setY(en.f.boss ? 2.4 : 1.2)); const d = Math.hypot(sc.x - x, sc.y - y); if (d < (en.f.boss ? 70 : 46) && d < bd) { bd = d; hitFoe = en; } }
    if (!hitFoe) { const hits = ray.intersectObjects(foeLayer.children, true);
      for (const h of hits) { let o = h.object; while (o && !o.userData.foe) o = o.parent; if (o && o.userData.foe && o.userData.foe.hp > 0) { hitFoe = o.userData.foe; break; } } }
    if (hitFoe) { const dmg = hitFoe.small && has('dissolver') ? hitFoe.hp + 1 : clickDmg() * (hitFoe.f.armor && has('martelo') ? 3 : 1); SND.play('golpe'); damage(hitFoe, dmg); floatText(fmt(dmg), x, y - 10, '#ffffff'); return; }
  }
  if (!H_.active && cstHit(x, y)) return;
  if (!H_.active && meteoHit(x, y)) return;
  if (!H_.active && leyHit(x, y)) return;
  if (!H_.active && riftHit(x, y)) return;
  if (!H_.active && ecoHit(x, y)) return;
  if (!H_.active && chestHit(x, y)) return;
  if (!H_.active && balloonHit(x, y)) return;
  if (!H_.active && fishHit(x, y)) return;
  if (!H_.active && fireflyHit(x, y)) return;
  if (!H_.active && xmasHit(x, y)) return;
  if (!H_.active && petHit(x, y)) return;
  if (!H_.active && snowHit(x, y)) return;
  if (!H_.active && gardenHit(x, y)) return;
  if (!H_.active && wellHit(x, y)) return;
  channel(x, y);
}
sky.addEventListener('wheel', e => { e.preventDefault(); setZoom(camZoomT * (1 + Math.sign(e.deltaY) * 0.1)); }, { passive: false });
$('zoomIn').addEventListener('click', () => setZoom(camZoomT * 0.85));
$('zoomOut').addEventListener('click', () => setZoom(camZoomT * 1.18));
sky.addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) channel(); } });

/* ================= COMETAS ================= */
let nextComet = 0, comet = null;
function scheduleComet() { let f = 1; if (has('cometa1')) f *= 0.7; if (has('and8')) f *= 0.7; f *= 1 - 0.08 * enchLvl('astros'); f /= blessMul('comet'); nextComet = Date.now() + (55000 + Math.random() * 80000) * f; }
function spawnComet() {
  const el = document.createElement('button'); el.className = 'comet'; el.type = 'button'; el.setAttribute('aria-label', 'Cometa de mana: clique para pegar');
  el.innerHTML = '<span class="tail"></span><span class="head"></span>';
  const fromLeft = Math.random() < 0.5; const y0 = 30 + Math.random() * H * 0.3; const y1 = y0 + 40 + Math.random() * H * 0.25;
  comet = { el, x0: fromLeft ? -120 : W + 120, x1: fromLeft ? W + 120 : -120, y0, y1, t: 0, dur: 6.5 };
  el.addEventListener('pointerdown', ev => { ev.stopPropagation(); catchComet(); });
  el.addEventListener('click', catchComet);
  $('view').appendChild(el); moveComet(0);
}
function moveComet(dt) {
  const c = comet; c.t += dt; const k = c.t / c.dur;
  const x = lerp(c.x0, c.x1, k), y = lerp(c.y0, c.y1, k) - Math.sin(k * Math.PI) * 30;
  const ang = Math.atan2(c.y1 - c.y0, c.x1 - c.x0) * 180 / Math.PI;
  c.el.style.transform = `translate(${x}px, ${y}px) rotate(${ang}deg)`; c.x = x; c.y = y;
  if (k >= 1) { c.el.remove(); comet = null; scheduleComet(); if (petStage() >= 2 && !H_.active) petCatchComet(c); }
}
function catchComet() {
  if (!comet) return; const { x, y } = comet; comet.el.remove(); comet = null; S.cometsCaught++; dailyAdd('comet'); scheduleComet(); SND.play('cometa');
  if (Math.random() < 0.5) { const v = Math.max(mps() * 90, mpc() * 40, 25); gain(v); floatText('+' + fmt(v), x, y, '#f2b45a'); flyGems(x, y, 'mana', 9); toast(`Cometa capturado! +${fmt(v)} mana.`); }
  else { const mu = has('cauda2') ? 10 : 7, sec = Math.round((has('cauda') ? 40 : 25) * (1 + Math.min(relicVal('fury'), 1)) * (1 + 0.2 * enchLvl('rastro'))); S.buff = { mult: mu, until: Date.now() + sec * 1000 }; toast(`Fúria Arcana! Toda a produção ×${mu} por ${sec} segundos.`); }
}

/* ================= CHUVA DE MANA ================= */
// de vez em quando, de dia, chove mana: por 20 s cada toque na torre vale ×5 (com Céu Generoso, ×8)
const RAIN = { until: 0, next: Date.now() + 300000 + Math.random() * 240000, mult: 5, pts: null };
const rainMult = () => RAIN.until > Date.now() ? RAIN.mult + 2 * enchLvl('chuva') : 1; // Chuva Farta
function startRain() {
  RAIN.mult = has('ceugen') ? 8 : 5; RAIN.until = Date.now() + 20000 + 4000 * enchLvl('astros'); S.rains = (S.rains || 0) + 1; dailyAdd('rain');
  if (THREEOK) {
    if (!RAIN.pts) {
      const N = 260, P = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 22; P[i * 3] = Math.sin(a) * r; P[i * 3 + 1] = Math.random() * 30; P[i * 3 + 2] = Math.cos(a) * r; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
      const mat = new THREE.PointsMaterial({ size: 0.9, map: spriteTex('rgba(210,255,250,1)', 'rgba(127,227,212,.45)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 });
      RAIN.pts = new THREE.Points(geo, mat); RAIN.pts.frustumCulled = false; geo.userData.keep = mat.userData.keep = true; scene.add(RAIN.pts);
    }
    RAIN.pts.visible = true;
  }
  toast(`Chuva de Mana! Por 20 segundos cada toque na torre vale ×${RAIN.mult}.`, 4000); SND.play('cometa');
}
function updateRain(dt) {
  const on = RAIN.until > Date.now();
  if (!on) {
    if (RAIN.pts && RAIN.pts.visible) RAIN.pts.visible = false;
    if (Date.now() > RAIN.next) { RAIN.next = Date.now() + 360000 + Math.random() * 300000; if (CYC.phase === 'day' && !H_.active && fi() >= 1) startRain(); }
    return;
  }
  if (H_.active || CYC.phase !== 'day') { RAIN.until = 0; return; }
  if (RAIN.pts) { const P = RAIN.pts.geometry.attributes.position, a = P.array; for (let i = 1; i < a.length; i += 3) { a[i] -= dt * 14; if (a[i] < 0) a[i] += 30; } P.needsUpdate = true; }
}

/* ================= MERCADOR VIAJANTE ================= */
// de dia, depois que as hordas despertam, um mercador visita a entrada da torre por pouco tempo
const MER = { model: null, tag: null, shop: null, until: 0, next: Date.now() + 120000 + Math.random() * 120000, sold: {}, force: false };
const merCanCome = () => MER.force || (hordesOpen() && CYC.phase === 'day' && !H_.active);
function merOffers() {
  const m = Math.max(mps(), 1), war = S.bestWave || 0;
  return [
    { id: 'pocao', name: 'Poção Borbulhante', txt: 'Toda a produção ×3 por 3 minutos', mana: Math.max(m * 300, 500), ok: () => !(S.buff && S.buff.until > Date.now()),
      buy: () => { S.buff = { mult: 3, until: Date.now() + 180000, name: 'Poção Borbulhante' }; toast('Poção Borbulhante! Toda a produção ×3 por 3 minutos.'); } },
    { id: 'saco', name: 'Saco de Fragmentos', txt: `+${fmt(15 + 4 * war)} Fragmentos`, mana: Math.max(m * 600, 1000), ok: () => true,
      buy: () => { const v = 15 + 4 * war; S.shards += v; toast(`+${fmt(v)} Fragmentos do mercador.`); } },
    { id: 'reliq', name: 'Caixa Misteriosa', txt: 'Uma relíquia aleatória', shards: 60 + 12 * war, ok: () => true, buy: () => grantRelic(false) },
    { id: 'ampulheta', name: 'Ampulheta Adiantada', txt: 'Ganhe agora 30 minutos de produção', mana: Math.max(m * 600, 1000), ok: () => true,
      buy: () => { const v = m * 1800; gain(v); toast(`A ampulheta virou: +${fmt(v)} de mana.`); } },
    { id: 'pergaminho', name: 'Pergaminho de Invocação', txt: `+1 ${merTopGen() ? merTopGen().name : 'familiar'} pela metade do preço`, mana: merTopGen() ? Math.max(1, costOf(merTopGen(), 1) * 0.5) : 1e300, ok: () => !!merTopGen(),
      buy: () => { const g = merTopGen(); S.gens[g.id]++; dailyAdd('buy'); renderShop(true); layoutFamiliars(); toast(`O pergaminho invocou: ${g.name}!`); } },
    { id: 'garrafa', rare: true, name: 'Nuvem Engarrafada', txt: 'Começa uma Chuva de Mana agora', shards: 40 + 8 * war, ok: () => !(RAIN.until > Date.now()), buy: () => startRain() },
    { id: 'mapa', rare: true, name: 'Mapa do Tesouro', txt: 'Uma relíquia rara, épica ou lendária', shards: 150 + 25 * war, ok: () => true, buy: () => grantRelic(true) },
  ];
}
function merTopGen() { for (let i = GENS.length - 1; i >= 0; i--) if (S.gens[GENS[i].id] > 0) return GENS[i]; return null; }
const MER_NORMAL = ['pocao', 'saco', 'reliq', 'ampulheta', 'pergaminho'], MER_RARE = ['garrafa', 'mapa'];
function merPick() { // 3 ofertas comuns sorteadas e, às vezes, uma rara
  const pool = MER_NORMAL.slice(), pick = [];
  while (pick.length < 3) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  if (MER.forceRare || Math.random() < (has('fregues') ? 0.35 : 0.25)) pick.push(MER_RARE[Math.floor(Math.random() * MER_RARE.length)]);
  MER.forceRare = false; return pick;
}
function merList() { const pick = MER.pick || MER_NORMAL.slice(0, 3); return merOffers().filter(o => pick.includes(o.id));
}
function merModel() {
  const g = new THREE.Group(), st = new THREE.Group();
  const cloak = std('#3f6a5a'), cloak2 = std('#2f5246'), skin = std('#f1c9a5'), bag = std('#8a5a3a'), strap = std('#5a3f2e'), gold = std('#f2c45a');
  st.add(mesh(new THREE.ConeGeometry(0.75, 1.8, 10), cloak, 0, 0.9, 0));
  st.add(mesh(new THREE.SphereGeometry(0.36, 10, 8), cloak2, 0, 1.6, -0.05));
  st.add(mesh(new THREE.SphereGeometry(0.29, 10, 8), skin, 0, 2.0, 0.14));
  { const h = mesh(new THREE.ConeGeometry(0.4, 0.7, 10), cloak2, 0, 2.42, -0.06); h.rotation.x = -0.45; st.add(h); } // capuz
  st.add(mesh(new THREE.SphereGeometry(0.09, 6, 5), std('#c98a6a'), 0, 1.97, 0.44)); // nariz
  for (const sx of [-1, 1]) st.add(mesh(new THREE.SphereGeometry(0.045, 6, 4), std('#1a1630'), sx * 0.11, 2.07, 0.39)); // olhos
  { const bd = mesh(new THREE.ConeGeometry(0.2, 0.45, 8), std('#b9a88a'), 0, 1.72, 0.3); bd.rotation.x = Math.PI + 0.3; st.add(bd); } // barba
  st.add(mesh(new THREE.BoxGeometry(0.95, 1.15, 0.6), bag, 0, 1.55, -0.6)); // mochila enorme
  st.add(mesh(new THREE.BoxGeometry(1.05, 0.2, 0.7), strap, 0, 2.15, -0.6));
  { const r = mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.1, 8), std('#b9a88a'), 0, 2.4, -0.6); r.rotation.z = Math.PI / 2; st.add(r); } // tapete enrolado
  st.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6), strap, 0.6, 1.2, 0.25)); // cajado
  st.add(mesh(new THREE.TorusGeometry(0.12, 0.03, 5, 10), gold, 0.6, 2.38, 0.25));
  st.add(mesh(new THREE.SphereGeometry(0.11, 8, 6), glow('#ffd76b', 1.6), 0.6, 2.2, 0.25)); // lanterna
  const mm = mergeByMat(st, true); while (mm.children.length) g.add(mm.children[0]);
  const sp = glowSprite('rgba(255,230,150,.8)', 'rgba(255,190,90,.2)', 1.4); sp.position.set(0.6, 2.2, 0.25); g.add(sp);
  outline(g); g.scale.setScalar(1.1); return g;
}
function spawnMerchant() {
  MER.force = false; MER.sold = {}; MER.pick = merPick(); MER.until = Date.now() + 80000; MER.t = 0;
  if (THREEOK) { MER.model = merModel(); MER.model.position.set(5.4, 0, 3.4); MER.model.rotation.y = 0.5; scene.add(MER.model); burst3(new THREE.Vector3(5.4, 1, 3.4), 24, '#f2b45a'); }
  const b = document.createElement('button'); b.type = 'button'; b.className = 'mtag'; b.innerHTML = '<i></i>Mercador'; b.setAttribute('aria-label', 'Mercador Viajante: ver ofertas');
  b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); openMerShop(); });
  $('view').appendChild(b); MER.tag = b;
  toast('Um Mercador Viajante chegou à entrada da torre! Toque nele para ver as ofertas.', 4500); SND.play('cometa');
}
function leaveMerchant(silent) {
  if (MER.model) { scene.remove(MER.model); disposeTree(MER.model); MER.model = null; }
  if (MER.tag) { MER.tag.remove(); MER.tag = null; } closeMerShop();
  MER.next = Date.now() + (240000 + Math.random() * 180000) * (has('fregues') ? 0.6 : 1);
  if (!silent) toast('O Mercador Viajante seguiu viagem.');
}
function closeMerShop() { if (MER.shop) { MER.shop.remove(); MER.shop = null; } }
// ícones das ofertas (desenho com contorno preto, como o resto do jogo)
const MER_ICO = {
  pocao: '<path d="M26 8h12v6l-2 2v6c8 3 13 10 13 18 0 11-8 17-17 17S15 51 15 40c0-8 5-15 13-18v-6l-2-2Z" fill="#c9e7ff" stroke="#05060c" stroke-width="2.5" stroke-linejoin="round"/><path d="M18 40c4-3 9-2 14 0s10 3 14 0c0 9-6 14-14 14s-14-5-14-14Z" fill="#b06cff" stroke="#05060c" stroke-width="2"/><circle cx="27" cy="44" r="2.5" fill="#e9d6ff"/><circle cx="36" cy="48" r="1.8" fill="#e9d6ff"/><path d="M24 6h16v5H24Z" fill="#8a5a3a" stroke="#05060c" stroke-width="2"/>',
  saco: '<path d="M22 16c-2-4 1-8 4-6l6 4 6-4c3-2 6 2 4 6l-4 4c10 4 16 14 16 24 0 9-7 14-22 14S10 53 10 44c0-10 6-20 16-24Z" fill="#a8774d" stroke="#05060c" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 20h16" stroke="#05060c" stroke-width="3" stroke-linecap="round"/><path d="M32 30l8 6-3 11-5 4-5-4-3-11Z" fill="#ff7a9c" stroke="#05060c" stroke-width="2" stroke-linejoin="round"/>',
  reliq: '<path d="M10 26h44v28H10Z" fill="#8a5a3a" stroke="#05060c" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 16h48v10H8Z" fill="#a8774d" stroke="#05060c" stroke-width="2.5" stroke-linejoin="round"/><path d="M28 16h8v38h-8Z" fill="#f2c45a" stroke="#05060c" stroke-width="2"/><text x="32" y="47" text-anchor="middle" font-size="16" font-weight="700" fill="#05060c">?</text>',
  ampulheta: '<path d="M14 6h36v6H14ZM14 52h36v6H14Z" fill="#8a5a3a" stroke="#05060c" stroke-width="2.5" stroke-linejoin="round"/><path d="M18 12h28c0 10-9 14-9 20s9 10 9 20H18c0-10 9-14 9-20s-9-10-9-20Z" fill="#d9f2ff" stroke="#05060c" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 18h16c-2 5-6 7-8 9-2-2-6-4-8-9ZM22 50c2-6 7-9 10-10 3 1 8 4 10 10Z" fill="#7fe3d4" stroke="#05060c" stroke-width="1.5"/>',
  pergaminho: '<path d="M14 12h32c4 0 6 3 6 6v30c0 4 2 6 4 6H22c-4 0-8-2-8-6Z" fill="#f1e6c8" stroke="#05060c" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 12a4 4 0 0 1 8 0v6h-8Z" fill="#e2d4ae" stroke="#05060c" stroke-width="2.5"/><path d="M22 24h22M22 30h18M22 36h22" stroke="#8a7a5a" stroke-width="2" stroke-linecap="round"/><circle cx="40" cy="46" r="6" fill="#ff4f6d" stroke="#05060c" stroke-width="2"/>',
  garrafa: '<path d="M26 6h12v10c8 4 12 12 12 20 0 13-8 22-18 22S14 49 14 36c0-8 4-16 12-20Z" fill="#d9f2ff" stroke="#05060c" stroke-width="2.5" stroke-linejoin="round"/><path d="M20 36c0-4 3-6 6-5 1-4 6-5 8-2 3-2 8 0 8 4 3 1 3 6-1 7H22c-3 0-4-3-2-4Z" fill="#fff" stroke="#05060c" stroke-width="2"/><path d="M26 46v4M32 45v5M38 46v4" stroke="#5fd0ff" stroke-width="2.5" stroke-linecap="round"/>',
  mapa: '<path d="M8 14l14-4 20 6 14-4v38l-14 4-20-6-14 4Z" fill="#f1e6c8" stroke="#05060c" stroke-width="2.5" stroke-linejoin="round"/><path d="M22 10v38M42 16v38" stroke="#05060c" stroke-width="1.5" opacity=".5"/><path d="M14 40c6-2 8-10 16-12s10 6 16 2" fill="none" stroke="#a8774d" stroke-width="2.5" stroke-dasharray="3 3"/><path d="M42 26l6 6m0-6-6 6" stroke="#ff4f6d" stroke-width="3" stroke-linecap="round"/>',
};
const curIco = k => { const el = document.querySelector(k === 'mana' ? '.chip.mana svg' : '.chip.shard svg'); return el ? el.outerHTML.replace('class="ic"', 'class="cur"') : ''; };
function openMerShop() {
  if (MER.shop) { closeMerShop(); return; }
  const d = document.createElement('div'); d.className = 'mshop'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Mercador Viajante');
  d.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === d) closeMerShop(); }); d.addEventListener('click', e => e.stopPropagation());
  d.innerHTML = '<div class="mbox"><div class="mhead"><div><h3>Mercador Viajante</h3><p>"Coisas raras, preços justos! Cada oferta só uma vez."</p></div><button class="cfgclose close" type="button" aria-label="Fechar">✕</button></div><div class="mwallet"></div><div class="mlist"></div><div class="mtime"></div></div>';
  d.querySelector('.close').addEventListener('click', closeMerShop);
  document.body.appendChild(d); MER.shop = d; renderMerShop(); d.querySelector('.close').focus();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && MER.shop) closeMerShop(); });
function renderMerShop() { // cria os botões uma vez e depois só atualiza (não recriar: o toque se perderia)
  if (!MER.shop) return; const list = MER.shop.querySelector('.mlist');
  MER.shop.querySelector('.mwallet').innerHTML = `<span class="mw mana">${curIco('mana')}${fmt(S.mana)}</span><span class="mw shard">${curIco('shard')}${fmt(S.shards)}</span>`;
  MER.shop.querySelector('.mtime').textContent = `O mercador vai embora em ${fmtTime((MER.until - Date.now()) / 1000)}`;
  merList().forEach(o => {
    let b = list.querySelector(`[data-o="${o.id}"]`);
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'moffer'; b.dataset.o = o.id;
      b.innerHTML = `<svg class="oico" viewBox="0 0 64 64" aria-hidden="true">${celInner(MER_ICO[o.id] || '', '0 0 64 64')}</svg><b></b><small></small><span class="price"></span>`; b.querySelector('b').textContent = o.name; if (o.rare) { b.classList.add('rare'); b.querySelector('b').insertAdjacentHTML('beforeend', ' <em>raro</em>'); }
      b.addEventListener('click', () => {
        const of = merOffers().find(x => x.id === o.id);
        if (MER.sold[of.id] || !of.ok()) return;
        if (of.mana) { if (S.mana < of.mana) return; S.mana -= of.mana; } else { if (S.shards < of.shards) return; S.shards -= of.shards; }
        MER.sold[of.id] = true; S.merBought = (S.merBought || 0) + 1; dailyAdd('mer'); of.buy(); SND.play('melhoria'); renderMerShop();
        if (Object.keys(MER.sold).length >= merList().length) setTimeout(() => leaveMerchant(), 1200);
      });
      list.appendChild(b);
    }
    const sold = MER.sold[o.id], na = !o.ok(), afford = o.mana ? S.mana >= o.mana : S.shards >= o.shards, key = sold ? 'sold' : na ? 'na' : (o.mana ? 'm' : 's') + fmt(o.mana || o.shards) + afford;
    b.querySelector('small').textContent = o.txt;
    const pr = b.querySelector('.price'); if (pr.dataset.k !== key) { pr.dataset.k = key; pr.innerHTML = sold ? 'Vendido' : na ? 'Indisponível' : `${curIco(o.mana ? 'mana' : 'shard')}<span>${fmt(o.mana || o.shards)}</span>`; pr.className = 'price ' + (o.mana ? 'mana' : 'shard') + (afford ? '' : ' cant'); }
    b.classList.toggle('sold', !!sold); b.disabled = !!sold || !afford || !o.ok();
  });
}
let merUi = 0;
function updateMerchant(dt, t) {
  const here = !!MER.tag;
  if (!here) { if (Date.now() > MER.next && merCanCome()) spawnMerchant(); return; }
  if (Date.now() > MER.until || H_.active || CYC.phase !== 'day') { leaveMerchant(); return; }
  if (MER.model) { MER.t += dt; MER.model.position.y = Math.abs(Math.sin(MER.t * 3)) * 0.06; }
  const p = MER.model ? toScreen(_mtv.set(5.4, 3.4, 3.4)) : { x: W / 2, y: H - 120 };
  const off = !MER.model || p.x < 0 || p.x > W || p.y < 30 || p.y > H; // fora da tela: etiqueta presa embaixo
  MER.tag.style.transform = `translate(${off ? W / 2 : p.x}px, ${off ? H - 90 : p.y}px) translate(-50%, -100%)`;
  if (MER.shop && (merUi += dt) > 0.5) { merUi = 0; renderMerShop(); }
}
const _mtv = THREEOK ? new THREE.Vector3() : null;

