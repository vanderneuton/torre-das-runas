/* ================= v236: TREINO DO MAGO — RUNAS DE MEMÓRIA (pedido do Vander) =================
   O cristal acende uma sequência de runas; o jogador repete na mesma ordem. A cada sequência certa ela cresce uma runa,
   até completar o número de sequências do nível (v277).
   Prêmio: bônus de mana (produção e toques) por um tempo, maior quanto mais rodadas acertar. Depois, 10 min de descanso. */
const MEM = { st: '', seq: [], i: 0, ok: 0, life: 0, tm: [], rnd: Math.random, wait: 6, need: 6, fx: null, flash: 0, fc: '#7fe3d4' };
const MEMV = { sig: '' };
const MEM_COL = ['#ffd36a', '#7fe3d4', '#ff8ad0', '#9fd8ff', '#b59cff', '#8ff07a', '#ff5a6a', '#f4f1ff'], MEM_NOTE = [72, 74, 76, 79, 81, 84, 86, 88];
// v277: o que muda com a dificuldade d (0 no nível 1, 1 no nível 6; a Mente Calma diminui): runas diferentes, velocidade das piscadas e nº de sequências
const memVars = d => ({ kinds: Math.max(4, Math.min(8, Math.round(5 + 3 * d))), spd: Math.max(1, 1.15 + 0.75 * d), need: Math.round(6 + 4 * d), wait: 5.5 - 2 * d });
const memPares = d => { const v = memVars(d); return [[v.kinds, 'runas diferentes'], [trnNum(v.spd) + '×', 'de velocidade'], [v.need, 'sequências']]; };
const memPct = (ok, need) => ok < 1 ? 0 : Math.round(10 + 90 * Math.min(1, ok / need));
const memMin = (ok, need) => ok < 1 ? 0 : (10 + 20 * Math.min(1, ok / need)) * (has('mnemos') ? 1.5 : 1);
// só as runas do nível aparecem, espalhadas por igual em volta do cristal
function memPlace(n) { document.querySelectorAll('#memRing [data-mr]').forEach((b, k) => { b.hidden = k >= n; const a = k / n * Math.PI * 2; b.style.setProperty('--x', Math.sin(a).toFixed(3)); b.style.setProperty('--y', (-Math.cos(a)).toFixed(3)); }); }
const memMult = () => (S.mem && S.mem.until > Date.now()) ? S.mem.mult : 1;
const memReady = () => !!S.mem && Date.now() >= (S.mem.next || 0);
function memNote(i, bad) { if (!SND.on) return; try { const E = SND.eng.efeitos, t = E.t; if (bad) { E.v.tone(t, 220, 140, 'triangle', 0.12, 0.45, 0.3, 1400); return; } E.v.bell(t, MEM_NOTE[i], 0.15, 0.7, 0.45, 'triangle'); } catch (e) {} }
function memClear() { MEM.tm.forEach(clearTimeout); MEM.tm = []; clearTimeout(MEM.to); }
function memLater(f, ms) { MEM.tm.push(setTimeout(f, ms)); }
function memLight(i, on) { const b = document.querySelector(`#memRing [data-mr="${i}"]`); if (b) b.classList.toggle('on', on); const r = $('memRing'); r.classList.toggle('lit', on); if (on) r.style.setProperty('--mc', MEM_COL[i]); }
function memMsg(t, c) { const m = $('memMsg'); m.textContent = t; m.className = 'memmsg' + (c ? ' ' + c : ''); }
function memDots() { const n = MEM.seq.length, d = $('memDots'); if (d.children.length !== n) d.innerHTML = '<i></i>'.repeat(n); [...d.children].forEach((e, k) => e.classList.toggle('d', MEM.st === 'in' && k < MEM.i)); }
function memStat() { $('memRnd').textContent = `${Math.min(MEM.need, MEM.ok + 1)} de ${MEM.need}`; $('memPrz').textContent = MEM.ok ? `+${Math.round(memPct(MEM.ok, MEM.need) * trnLvMul('mem'))}% · ${Math.round(memMin(MEM.ok, MEM.need))} min` : '—'; }
function memOpen() {
  if (MEM.st || TRNG.cur) return false;
  if (H_.active) { return false; }
  if (!memReady()) { return false; }
  if (TRNG.cur) return false; MEM.seq = []; MEM.ok = 0; MEM.life = has('lembranca') ? 1 : 0; const d = trnD('mem'); Object.assign(MEM, memVars(d)); memPlace(MEM.kinds); $('memDf').innerHTML = trnPares(memPares(d)); $('memView').style.setProperty('--tr', SALAS['tre:mem'].c); for (let k = 0; k < 3; k++) MEM.seq.push(Math.floor(MEM.rnd() * MEM.kinds));
  $('memView').hidden = false; memStat(); SND.play('invocacao'); memShow(900); return true;
}
function memShow(delay) {
  memClear(); MEM.st = 'show'; MEM.i = 0; $('memView').classList.add('wait'); memMsg('Observe o cristal'); memDots(); memStat();
  const on = 560 / MEM.spd, gap = 200 / MEM.spd;
  MEM.seq.forEach((r, k) => { const at = delay + k * (on + gap); memLater(() => { memLight(r, true); memNote(r); MEM.flash = 1; MEM.fc = MEM_COL[r]; }, at); memLater(() => memLight(r, false), at + on); });
  memLater(() => { MEM.st = 'in'; $('memView').classList.remove('wait'); memMsg('Sua vez!', 'go'); memArm(); }, delay + MEM.seq.length * (on + gap));
}
function memArm() { clearTimeout(MEM.to); MEM.to = setTimeout(() => memMiss(-1), MEM.wait * 1000); }
function memTap(r) {
  if (MEM.st !== 'in') return;
  if (MEM.seq[MEM.i] !== r) { memMiss(r); return; }
  memLight(r, true); setTimeout(() => { if (MEM.st === 'in' || MEM.st === 'wait') memLight(r, false); }, 220);
  memNote(r); MEM.i++; memDots(); MEM.flash = 1; MEM.fc = MEM_COL[r];
  if (THREEOK) burst3(staffTip(), 8, MEM_COL[r]);
  if (MEM.i >= MEM.seq.length) { MEM.ok++; MEM.st = 'wait'; $('memView').classList.add('wait'); memClear(); memStat(); SND.play('melhoria');
    if (MEM.ok >= MEM.need) { memMsg('Treino completo! Prêmio máximo', 'ok'); memLater(() => memEnd(), 1500); return; }
    memMsg(`Isso! +${Math.round(memPct(MEM.ok, MEM.need) * trnLvMul('mem'))}% garantido`, 'ok');
    MEM.seq.push(Math.floor(MEM.rnd() * MEM.kinds)); memLater(() => memShow(500), 1100); }
  else memArm();
}
function memMiss(r) {
  memClear(); if (r >= 0) { const b = document.querySelector(`#memRing [data-mr="${r}"]`); if (b) { b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); } }
  memNote(0, true);
  if (MEM.life > 0) { MEM.life--; MEM.st = 'wait'; $('memView').classList.add('wait'); memMsg(r < 0 ? 'Tempo! O cristal mostra de novo' : 'Quase! O cristal mostra de novo', 'bad'); memLater(() => memShow(400), 1200); return; }
  MEM.st = 'wait'; $('memView').classList.add('wait'); memMsg(r < 0 ? 'O tempo acabou!' : 'Ops, runa errada!', 'bad'); memLater(() => memEnd(), 1300);
}
function memEnd() {
  memClear(); const ok = MEM.ok, M = S.mem, now = Date.now(); MEM.st = ''; $('memView').hidden = true; for (let k = 0; k < MEM_COL.length; k++) memLight(k, false);
  M.next = now + trnRest() * 1000; MEMV.sig = ''; const lm = trnLvMul('mem'), xp = trnXp('mem', ok / MEM.need);
  if (ok < 1) { return 0; }
  M.n = (M.n || 0) + 1; M.best = Math.max(M.best || 0, ok);
  const pc = Math.round(memPct(ok, MEM.need) * lm), mult = 1 + pc / 100, dur = memMin(ok, MEM.need) * 60000, cur = memMult();
  if (mult >= cur) { M.mult = mult; M.until = Math.max(mult === cur ? M.until : 0, now + dur); }
  SND.play('reliquia'); if (THREEOK) burst3(staffTip(), 36, '#9ff3e6');
  const r = $('memRing').getBoundingClientRect(); flyGems(innerWidth / 2, r.top + r.height / 2, 'mana', 8);
  checkAchs(); return ok;
}
document.querySelectorAll('#memRing [data-mr]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); memTap(+b.dataset.mr); }));
$('memStop').addEventListener('click', () => { if (!MEM.st) return; memEnd(); });
function renderMem() {
  if (curTab !== 'tre' || CV.tre !== 'mem' || !S.mem) return; const M = S.mem, now = Date.now(), on = memMult() > 1, rd = memReady();
  const T_ = trnS('mem'), lm = trnLvMul('mem'), sig = (on ? 'a' + M.mult : '') + '|' + rd + '|' + (H_.active ? 1 : 0) + '|' + M.best + '|' + has('mnemos') + has('lembranca') + '|' + T_.lv + '|' + T_.xp + '|' + trnProd();
  if (sig !== MEMV.sig) { MEMV.sig = sig;
    const d = trnD('mem'), nd = memVars(d).need;
    $('memList').innerHTML = trnFicha('mem', { txt: 'O cristal acende as runas. Toque nelas na mesma ordem. A cada acerto vem uma runa a mais.', on, pares: memPares(d), ic: 'mana', faixa: `+${Math.round(memPct(1, nd) * lm)}% a +${Math.round(100 * lm)}%`, oq: `de mana, por ${Math.round(memMin(1, nd))} a ${Math.round(memMin(nd, nd))} min`,
      rec: M.best ? `${M.best} sequência${M.best > 1 ? 's' : ''}` : 'Nenhum', feitos: M.n || 0, extra: has('lembranca') ? 'Você tem 1 chance extra por treino.' : '', bt: `id="memGo" ${rd && !H_.active ? '' : 'disabled'}`, btx: H_.active ? 'Termine a horda primeiro' : rd ? 'Começar treino' : 'Descansando' });
    $('memGo').addEventListener('click', () => memOpen()); }
  const mo = $('memList').querySelector('[data-on]'); if (on && mo) mo.innerHTML = `<b>+${Math.round((M.mult - 1) * 100)}% de mana</b> por mais ${fmtTime((M.until - now) / 1000)}`;
  const g = $('memGo'); if (g && !rd && !H_.active) g.textContent = 'Descansando · ' + fmtTime((M.next - now) / 1000);
}
/* ================= v237: TREINOS DO MAGO COM NÍVEIS (pedido do Vander) =================
   Cada treino é um minijogo. Toda vez que você joga, ganha XP daquele treino (1 a 3, conforme foi bem).
   Ao subir de nível o treino fica mais difícil, o prêmio cresce e a produção ganha um bônus, até o nível 6. Depois de cada treino o mago
   descansa 10 minutos daquele treino (os outros continuam livres). */
const TRN_MAX = 6, TRN_REST = 600; // v238: 6 níveis, XP mais difícil e tudo zera ao despertar
// v238: Melhorias dos Treinos (zeram no Despertar): umas com mana, outras com Fragmentos
const TRN_UP = [ // num: o que o cartão mostra no nível l
  { id: 'calma', name: 'Mente Calma', cur: 'mana', max: 3, sec: 600, grow: 8, ic: 'orb', cor: '#3f6fc8', txt: 'Todos os treinos ficam mais fáceis.', num: ['Dificuldade', l => l ? `−${15 * l}%` : 'Normal'] },
  { id: 'descanso', name: 'Descanso Curto', cur: 'mana', max: 2, sec: 1200, grow: 10, ic: 'hourglass', cor: '#2f8a68', txt: 'O mago volta a treinar mais cedo.', num: ['Descanso', l => `${10 - 3 * l} min`] },
  { id: 'foco', name: 'Foco Total', cur: 'shard', max: 2, base: 20, grow: 3, ic: 'target', cor: '#8a5ac8', txt: 'Os treinos sobem de nível mais rápido.', num: ['Experiência extra', l => `+${l}`] },
  { id: 'premio', name: 'Prêmio Maior', cur: 'shard', max: 3, base: 30, grow: 3, ic: 'gift', cor: '#b0436c', txt: 'O bônus de todos os treinos cresce.', num: ['Bônus', l => `+${25 * l}%`] },
];
const trnUpLv = k => (S.trnUp && S.trnUp[k]) || 0;
const trnUpCost = u => u.cur === 'mana' ? Math.max(1e4, Math.ceil(Math.max(mps(), 1) * u.sec * Math.pow(u.grow, trnUpLv(u.id)) / 100) * 100) : Math.ceil(u.base * Math.pow(u.grow, trnUpLv(u.id)));
const trnRest = () => TRN_REST - 180 * trnUpLv('descanso');
function trnUpBuy(k) { const u = TRN_UP.find(x => x.id === k), l = trnUpLv(k); if (!u || l >= u.max) return; const c = trnUpCost(u), have = u.cur === 'mana' ? S.mana : S.shards; if (have < c) return;
  if (u.cur === 'mana') S.mana -= c; else S.shards -= c; if (!S.trnUp) S.trnUp = {}; S.trnUp[k] = l + 1; TRNUPV.sig = ''; TRNV.sig = {}; MEMV.sig = ''; SND.play('melhoria'); renderTrnUp(); }
const TRNUPV = { sig: '' };
function renderTrnUp() {
  if (curTab !== 'tre' || CV.tre !== 'up') return; const box = $('trnUpBox'); if (!box) return;
  const sig = TRN_UP.map(u => trnUpLv(u.id) + ':' + fmt(trnUpCost(u)) + ((u.cur === 'mana' ? S.mana : S.shards) >= trnUpCost(u) ? 1 : 0)).join('|'); if (sig === TRNUPV.sig) return; TRNUPV.sig = sig;
  box.innerHTML = `<p class="trnota">Valem para todos os treinos. Voltam ao zero quando você desperta.</p>` + TRN_UP.map(u => { const c = trnUpCost(u); return trnMelhoria(u, trnUpLv(u.id), `data-tup="${u.id}" ${(u.cur === 'mana' ? S.mana : S.shards) >= c ? '' : 'disabled'}`, priceH(u.cur, c)); }).join('');
  box.querySelectorAll('[data-tup]').forEach(b => b.addEventListener('click', () => trnUpBuy(b.dataset.tup)));
}
const trnS = id => { const T = S.trn || (S.trn = {}); return T[id] || (T[id] = { xp: 0, lv: 1, until: 0, pct: 0, next: 0, best: 0, n: 0 }); };
const trnNeed = lv => 9 + 6 * lv; // XP para sair do nível lv (v277: 135 no total, antes 90)
const trnD = id => (trnS(id).lv - 1) / (TRN_MAX - 1) - 0.15 * trnUpLv('calma'); // dificuldade: 0 no nível 1, 1 no nível 6; a Mente Calma alivia (até −0,45, mais fácil que o nível 1)
const trnNum = (x, n = 1) => x.toFixed(n).replace('.', ',');
// v277 (pedido do Vander): cada nível ganho em qualquer treino aumenta a produção; zera no Despertar, junto com os níveis
const TRN_PROD = 0.02;
const trnProd = () => { let n = 0; const T = S.trn; if (T) for (const k in T) n += Math.max(0, (T[k].lv || 1) - 1); return 1 + TRN_PROD * n; };
const trnLvMul = (id, lv) => (1 + 0.2 * ((lv || trnS(id).lv) - 1)) * (1 + 0.25 * trnUpLv('premio')); // prêmio: +20% por nível
const trnOn = id => { const s = S.trn && S.trn[id]; return s && s.until > Date.now() ? s.pct : 0; };
const trnMul = id => 1 + trnOn(id) / 100;
const trnReady = id => Date.now() >= (trnS(id).next || 0);
function trnXp(id, q) {
  const s = trnS(id); if (s.lv >= TRN_MAX) return 0;
  const g = Math.round((1 + Math.round(2 * Math.max(0, Math.min(1, q))) + trnUpLv('foco')) * (1 + 0.25 * enchLvl('mestretrn') + 0.25 * enchLvl('disciplina')) * efM('trnxp')); s.xp += g;
  while (s.lv < TRN_MAX && s.xp >= trnNeed(s.lv)) { s.xp -= trnNeed(s.lv); s.lv++; }
  if (s.lv >= TRN_MAX) s.xp = 0;
  return g;
}
function trnXpHtml(id) {
  const s = trnS(id), mx = s.lv >= TRN_MAX, k = mx ? 100 : s.xp / trnNeed(s.lv) * 100;
  return `<div class="awmeta"><span>Experiência</span><b>${mx ? 'Nível máximo' : `${s.xp} de ${trnNeed(s.lv)}`}</b><div class="runeBar"><i style="width:${k.toFixed(0)}%"></i></div></div>`;
}
const trIco = n => ICO3D_IMG[n] ? `<img alt="" src="${ICO3D_IMG[n]}">` : '';
const trnPares = L => `<div class="trq">${L.map(([v, t]) => `<div><b>${v}</b>${t}</div>`).join('')}</div>`;
// a tela de um treino: retrato, como se joga, botão, prêmio, desafio do nível e o que cada nível dá
function trnFicha(id, o) {
  return `<section class="trcard"><div class="plc"><svg viewBox="0 0 64 64" aria-hidden="true">${trArte(id)}</svg><span class="lv">Nível ${trnS(id).lv} de ${TRN_MAX}</span></div><div class="cx"><p>${o.txt}</p>${trnXpHtml(id)}${o.on ? '<div class="tron"><span>Bônus ativo</span><p data-on></p></div>' : ''}<button class="btn" type="button" ${o.bt}>${o.btx}</button></div></section>`
    + `<div class="sub">Prêmio do treino</div><div class="trpremio">${trIco(o.ic)}<p><b>${o.faixa}</b>${o.oq}</p></div>${o.extra ? `<p class="trnota">${o.extra}</p>` : ''}`
    + `<div class="sub">Desafio deste nível</div>${trnPares(o.pares)}`
    + `<div class="sub">Cada nível dá</div><div class="trq verde"><div><b>+20%</b>de prêmio</div><div><b>+${Math.round(TRN_PROD * 100)}%</b>de produção</div></div>`
    + `<div class="trplacar"><p><span>Produção que seus treinos já dão</span><b>+${Math.round((trnProd() - 1) * 100)}%</b></p><p><span>Seu recorde</span><b>${o.rec}</b></p><p><span>Treinos feitos</span><b>${o.feitos}</b></p></div>`;
}
// cartão de melhoria: placa com desenho e nível, o que muda e o botão
function trnMelhoria(u, l, bt, preco) {
  const mx = l >= u.max, a = u.num[1](l);
  return `<section class="awcard trup" style="--p1:${u.cor}"><div class="plc">${trIco(u.ic)}<span class="lv">${l} de ${u.max}</span></div><div class="cx"><h3>${u.name}</h3><p>${u.txt}</p><div class="nums"><p><span>${u.num[0]}</span><b>${mx ? `<em>${a}</em>` : `${a}${SETA_NUM}<em>${u.num[1](l + 1)}</em>`}</b></p></div>${mx ? '<span class="selo">Máximo</span>' : `<button class="btn" type="button" ${bt}>${preco}</button>`}</div></section>`;
}
const TRNV = { sig: {} };
const TCOL = { ink: '#05060c', gold: '#ffd36a', mana: '#7fe3d4', rune: '#b59cff', pink: '#ff8ad0', sky: '#9fd8ff', red: '#ff5a6a', green: '#8ff07a' };
// desenho em estilo desenho animado: preenchimento chapado + contorno preto
function tDot(c, x, y, r, fill, lw) { c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = fill; c.fill(); c.lineWidth = lw || 3; c.strokeStyle = TCOL.ink; c.stroke(); }
function tTxt(c, t, x, y, sz, col) { c.font = `${sz}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4; c.strokeStyle = TCOL.ink; c.strokeText(t, x, y); c.fillStyle = col || '#fff'; c.fillText(t, x, y); }
function tBg(c, top, bot) { const g = c.createRadialGradient(180, 150, 20, 180, 180, 260); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, 360, 360); }
const TRN = {
  // 1. DESENHAR O SELO: ligue os pontos do selo em ordem sem soltar o dedo
  selo: { name: 'Desenhar o Selo', ico: 'selo', rw: 'toques', what: 'de mana por toque',
    ic: 'hand', txt: 'Passe o dedo pelas runas na ordem dos números, sem soltar. São 4 selos.',
    vars: d => ({ N: Math.max(4, Math.round(5 + 3 * d)), tol: 27 - 11 * d, T: 8.2 - 2.8 * d }),
    pares(d) { const v = this.vars(d); return [[v.N, 'runas por selo'], [`${Math.round(100 - v.tol / 0.9)}%`, 'de precisão'], [`${trnNum(v.T)} s`, 'por selo']]; },
    pct: q => 20 + 80 * q,
    start(G, d) { Object.assign(G, this.vars(d)); G.R = 4; G.k = 0; G.ok = 0; this.make(G); G.msg = 'Ligue as runas em ordem, sem soltar'; },
    make(G) { const P = []; let guard = 0, gap = 82; while (P.length < G.N) { if (++guard % 60 === 0) gap -= 4; const x = 50 + Math.random() * 260, y = 60 + Math.random() * 240; if (P.every(p => Math.hypot(p.x - x, p.y - y) > gap)) P.push({ x, y }); } G.P = P; G.i = 0; G.tl = G.T; G.trail = []; G.down = false; },
    next(G, ok) { if (ok) { G.ok++; G.pop = 1; trnFx(ok); } else trnFx(false); G.k++; if (G.k >= G.R) return trnFinish(); this.make(G); G.wait = 0.6; },
    tick(G, dt) { if (G.wait > 0) { G.wait -= dt; return; } G.tl -= dt; if (G.tl <= 0) { G.msg = 'O tempo do selo acabou!'; this.next(G, false); } },
    down(G, x, y) { if (G.wait > 0) return; G.down = true; G.i = 0; G.trail = [[x, y]]; this.move(G, x, y); },
    move(G, x, y) { if (!G.down) return; G.trail.push([x, y]); if (G.trail.length > 40) G.trail.shift(); const p = G.P[G.i]; if (p && Math.hypot(p.x - x, p.y - y) <= G.tol) { G.i++; trnNote(G.i); if (G.i >= G.P.length) { G.down = false; G.msg = 'Selo completo!'; this.next(G, true); } } },
    up(G) { if (G.down && G.i > 0 && G.i < G.P.length) G.msg = 'Soltou! Comece da runa 1'; G.down = false; G.i = 0; G.trail = []; },
    q: G => G.ok / G.R, stat: G => [`Selo ${Math.min(G.k + 1, G.R)} de ${G.R}`, `Feitos ${G.ok}`],
    draw(c, G) {
      tBg(c, '#2a2f66', '#0d1026'); c.lineWidth = 2; c.strokeStyle = 'rgba(159,216,255,.25)'; c.setLineDash([5, 6]); c.beginPath(); c.arc(180, 180, 165, 0, 6.2832); c.stroke(); c.setLineDash([]);
      const P = G.P || []; { c.strokeStyle = 'rgba(255,211,106,.28)'; c.lineWidth = 3; c.setLineDash([6, 7]); c.beginPath(); P.forEach((p, k) => k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); c.setLineDash([]); }
      if (G.i > 0) { c.strokeStyle = TCOL.ink; c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); for (let k = 0; k < G.i; k++) k ? c.lineTo(P[k].x, P[k].y) : c.moveTo(P[k].x, P[k].y); c.stroke(); c.strokeStyle = TCOL.gold; c.lineWidth = 5; c.stroke(); }
      if (G.trail && G.trail.length > 1) { c.strokeStyle = 'rgba(159,243,230,.85)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); G.trail.forEach((t, k) => k ? c.lineTo(t[0], t[1]) : c.moveTo(t[0], t[1])); c.stroke(); }
      P.forEach((p, k) => { const done = k < G.i, nx = k === G.i; if (nx) { c.beginPath(); c.arc(p.x, p.y, G.tol, 0, 6.2832); c.fillStyle = 'rgba(255,211,106,.16)'; c.fill(); }
        tDot(c, p.x, p.y, nx ? 17 : 14, done ? TCOL.gold : nx ? '#fff6c8' : '#3a4478', 3); tTxt(c, String(k + 1), p.x, p.y + 1, 18, done ? '#3a2606' : nx ? '#3a2606' : '#cfd8ff'); });
      const k = Math.max(0, G.tl / G.T); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(30, 342, 300, 8); c.fillStyle = k > 0.3 ? TCOL.mana : TCOL.red; c.fillRect(30, 342, 300 * k, 8);
    } },
  // 2. ESFERAS DE MANA: toque nas esferas antes que escapem; evite as esferas sombrias
  esf: { name: 'Esferas de Mana', ico: 'esf', rw: 'mana', what: 'de mana na hora',
    ic: 'mana', txt: 'Toque nas esferas antes que escapem pelo alto. As sombrias roubam 2 esferas suas.',
    vars: d => { const tot = Math.round(29 + 27 * d); return { v: Math.max(70, 84 + 112 * d), tot, nd: Math.round(tot * (0.15 + 0.2 * d)) }; },
    pares(d) { const v = this.vars(d); return [[v.tot, 'esferas'], [`${trnNum(v.v / 70)}×`, 'de velocidade'], [v.nd, v.nd > 1 ? 'são sombrias' : 'é sombria']]; },
    secs: q => 3, // s de produção por esfera pega (×nível)
    start(G, d) { Object.assign(G, this.vars(d)); G.bag = Array.from({ length: G.tot }, (_, k) => k < G.nd); for (let k = G.tot - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [G.bag[k], G.bag[j]] = [G.bag[j], G.bag[k]]; } G.O = []; G.sp = 0.3; G.every = 18 / G.tot; G.r = 23; G.got = 0; G.miss = 0; G.good = 0; G.bad = 0; G.msg = 'Toque nas esferas de mana!'; },
    tick(G, dt) { G.sp -= dt; if (!G.bag.length && !G.O.some(o => !o.hit)) return trnFinish(); if (G.sp <= 0 && G.bag.length) { G.sp = G.every * (0.7 + Math.random() * 0.6); const dk = G.bag.pop(); G.O.push({ x: 40 + Math.random() * 280, y: 380, ph: Math.random() * 6, dk, v: G.v * (0.85 + Math.random() * 0.3), c: dk ? '#4a2a6a' : [TCOL.mana, TCOL.sky, TCOL.rune, TCOL.pink][Math.floor(Math.random() * 4)] }); if (!dk) G.good++; }
      for (const o of G.O) { o.y -= o.v * dt; o.ph += dt * 2; o.x += Math.sin(o.ph) * 30 * dt; if (o.y < -30 && !o.gone) { o.gone = true; if (!o.dk) G.miss++; } }
      if (G.O.length > 30 || G.O.some(o => o.gone || o.hit)) G.O = G.O.filter(o => !o.gone && !(o.hit > 0.35)); for (const o of G.O) if (o.hit) o.hit += dt; },
    down(G, x, y) { let best = null, bd = 1e9; for (const o of G.O) { if (o.hit) continue; const d = Math.hypot(o.x - x, o.y - y); if (d < G.r + 14 && d < bd) { bd = d; best = o; } } if (!best) return; best.hit = 0.001;
      if (best.dk) { G.got = Math.max(0, G.got - 2); G.bad++; G.msg = 'Esfera sombria! −2'; trnFx(false); } else { G.got++; trnNote(G.got % 6 + 1); G.msg = `${G.got} esferas`; } },
    q: G => G.good ? Math.min(1, G.got / Math.max(6, G.good * 0.9)) : 0, stat: G => [`Faltam ${G.bag.length + G.O.filter(o => !o.hit && !o.gone).length} esferas`, `Pegas ${G.got}`],
    draw(c, G) {
      tBg(c, '#1e3a5e', '#08101e'); c.fillStyle = 'rgba(255,90,106,.12)'; c.fillRect(0, 0, 360, 26); c.strokeStyle = 'rgba(255,90,106,.5)'; c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(0, 26); c.lineTo(360, 26); c.stroke(); c.setLineDash([]);
      for (const o of G.O) { const s = o.hit ? 1 + o.hit * 3 : 1; c.globalAlpha = o.hit ? Math.max(0, 1 - o.hit * 3) : 1;
        if (o.dk) { c.save(); c.translate(o.x, o.y); c.rotate(o.ph); c.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832, rr = (k % 2 ? G.r * 0.8 : G.r * 1.15) * s; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fillStyle = o.c; c.fill(); c.lineWidth = 3; c.strokeStyle = TCOL.ink; c.stroke(); tDot(c, -5, -3, 3, '#ff4f6d', 1.5); tDot(c, 5, -3, 3, '#ff4f6d', 1.5); c.restore(); }
        else { tDot(c, o.x, o.y, G.r * s, o.c, 3); c.beginPath(); c.arc(o.x - G.r * 0.3, o.y - G.r * 0.3, G.r * 0.28, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); }
        c.globalAlpha = 1; }
      const k = G.bag.length / G.tot; c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(30, 342, 300, 8); c.fillStyle = TCOL.mana; c.fillRect(30, 342, 300 * k, 8);
    } },
  // 3. EQUILÍBRIO DO CAJADO: mantenha o cajado em pé na faixa verde, segurando o lado para onde quer empurrar
  equ: { name: 'Equilíbrio do Cajado', ico: 'equ', rw: 'escudo', what: 'de escudo da torre',
    ic: 'shield', txt: 'O vento empurra o cajado. Segure de um lado ou do outro para ele ficar na faixa verde por 20 segundos.',
    vars: d => ({ wk: Math.max(0.2, 0.7 + 1.3 * d), zg: 15 - 6 * d, zv: Math.max(1, 4 + 8 * d) }),
    pares(d) { const v = this.vars(d); return [[Math.round(v.wk * 5), 'força do vento'], [`${Math.round(2 * v.zg)}°`, 'de faixa verde'], [`${Math.round(v.zv)}°`, 'anda por segundo']]; },
    pct: q => 20 + 80 * q,
    start(G, d) { const v = this.vars(d), g = Math.PI / 180; G.dur = 20; G.left = 20; G.a = (Math.random() < 0.5 ? -1 : 1) * 0.03; G.w = 0; G.g = 1.6; G.wind = 0; G.wt = 0; G.wk = v.wk; G.zone = v.zg * g; G.zs = v.zv * g; G.zc = 0; G.zv = 0; G.zd = Math.random() < 0.5 ? -1 : 1; G.zt = 3; G.inz = 0; G.push = 0; G.msg = 'Siga a faixa: segure à esquerda ou à direita'; },
    tick(G, dt) { G.left -= dt; G.wt -= dt; if (G.wt <= 0) { G.wt = 0.8 + Math.random() * 1.2; G.wtar = (Math.random() * 2 - 1) * G.wk; } G.wind += ((G.wtar || 0) - G.wind) * Math.min(1, dt * 2);
      const acc = G.g * Math.sin(G.a) + G.wind + G.push * 4.2 - 1.6 * G.w; G.w += acc * dt; G.a += G.w * dt;
      G.zt -= dt; if (G.zt <= 0) { G.zt = 2 + Math.random() * 3; G.zd = -G.zd; } if (Math.abs(G.zc) > 0.26) G.zd = -Math.sign(G.zc); G.zv += (G.zd * G.zs - G.zv) * Math.min(1, dt * 5); G.zc += G.zv * dt;
      if (Math.abs(G.a - G.zc) < G.zone) G.inz += dt; if (Math.abs(G.a) > 1.0) { G.msg = 'O cajado caiu!'; trnFx(false); return trnFinish(); } if (G.left <= 0) return trnFinish(); },
    down(G, x) { G.push = x < 180 ? -1 : 1; G.px = x; }, move(G, x) { if (G.push) G.push = x < 180 ? -1 : 1; }, up(G) { G.push = 0; },
    q: G => Math.min(1, G.inz / G.dur), stat: G => [`Faltam ${Math.ceil(Math.max(0, G.left))} s`, `Na faixa ${Math.round(G.inz)} s`],
    draw(c, G) {
      tBg(c, '#2e4a3a', '#0c1610'); const cx = 180, cy = 300, L = 200;
      c.lineWidth = 26; c.lineCap = 'butt'; c.strokeStyle = 'rgba(255,90,106,.35)'; c.beginPath(); c.arc(cx, cy, L * 0.62, -Math.PI / 2 - 1.0, -Math.PI / 2 + 1.0); c.stroke();
      c.strokeStyle = 'rgba(143,240,122,.6)'; c.beginPath(); c.arc(cx, cy, L * 0.62, -Math.PI / 2 + G.zc - G.zone, -Math.PI / 2 + G.zc + G.zone); c.stroke();
      if (G.push) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(G.push < 0 ? 0 : 180, 0, 180, 360); }
      tTxt(c, '‹', 34, 180, 54, G.push < 0 ? TCOL.gold : 'rgba(255,255,255,.4)'); tTxt(c, '›', 326, 180, 54, G.push > 0 ? TCOL.gold : 'rgba(255,255,255,.4)');
      c.save(); c.translate(cx, cy); c.rotate(G.a); c.lineCap = 'round'; c.strokeStyle = TCOL.ink; c.lineWidth = 16; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L); c.stroke(); c.strokeStyle = '#a8703f'; c.lineWidth = 10; c.stroke();
      c.strokeStyle = TCOL.ink; c.lineWidth = 4; c.beginPath(); c.arc(0, -L - 4, 15, Math.PI * 0.15, Math.PI * 0.85, true); c.stroke(); tDot(c, 0, -L - 10, 13, Math.abs(G.a - G.zc) < G.zone ? TCOL.mana : '#ff9a8a', 3); c.restore();
      tDot(c, cx, cy + 6, 14, '#6b7290', 3); c.fillStyle = '#3a4060'; c.fillRect(cx - 60, cy + 18, 120, 14); c.strokeStyle = TCOL.ink; c.lineWidth = 3; c.strokeRect(cx - 60, cy + 18, 120, 14);
      const wx = Math.max(-1, Math.min(1, G.wind / 1.8)); tTxt(c, wx > 0.1 ? 'vento →' : wx < -0.1 ? '← vento' : 'vento calmo', 180, 30, 20, '#d8f0ff');
      const k = Math.max(0, G.left / G.dur); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(30, 342, 300, 8); c.fillStyle = TCOL.green; c.fillRect(30, 342, 300 * k, 8);
    } },
  // 4. ALQUIMIA RÁPIDA: ponha os ingredientes da receita no caldeirão na ordem certa, o mais rápido possível
  alqr: { name: 'Alquimia Rápida', ico: 'alqr', rw: 'fragmentos', what: 'de Fragmentos dos inimigos',
    ic: 'shard', txt: 'Toque nos 4 ingredientes na ordem da receita, antes que o tempo acabe.',
    vars: d => ({ V: Math.max(4, Math.round(6 + 3 * d)), T: 5.5 - 2.4 * d }),
    pares(d) { const v = this.vars(d); return [[v.V, 'ingredientes'], [6, 'receitas'], [`${trnNum(v.T)} s`, 'por receita']]; },
    pct: q => 15 + 60 * q,
    ING: [['cogumelo', '#ff6a5a'], ['pena', '#9fd8ff'], ['cristal', '#b59cff'], ['flor', '#ff8ad0'], ['osso', '#f1e6c8'], ['estrela', '#ffd36a'], ['folha', '#7fe37a'], ['gota', '#4a8aff'], ['lua', '#f4f1ff']],
    start(G, d) { Object.assign(G, this.vars(d)); G.R = 6; G.k = 0; G.done = 0; G.slot = Array.from({ length: G.V }, (_, k) => k); for (let k = G.V - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [G.slot[k], G.slot[j]] = [G.slot[j], G.slot[k]]; } this.recipe(G); G.msg = 'Siga a receita!'; },
    recipe(G) { G.rec = []; for (let k = 0; k < 4; k++) G.rec.push(Math.floor(Math.random() * G.V)); G.i = 0; G.tl = G.T; },
    next(G, ok) { if (ok) { G.done++; G.msg = `Poção ${G.done} pronta!`; } else G.bad = 0.5; trnFx(ok); G.k++; if (G.k >= G.R) return trnFinish(); this.recipe(G); },
    // centro e meia altura de cada pote; a última fileira fica centralizada
    pos(k, V) { const r = Math.floor(k / 3), n = Math.min(3, V - r * 3), x = 180 + (k % 3 - (n - 1) / 2) * 110; return V > 6 ? [x, 219 + r * 46, 20] : [x, 238 + r * 74, 30]; },
    tick(G, dt) { if (G.bub > 0) G.bub -= dt; if (G.bad > 0) G.bad -= dt; G.tl -= dt; if (G.tl <= 0) { G.msg = 'O tempo da receita acabou!'; this.next(G, false); } },
    down(G, x, y) { for (let k = 0; k < G.V; k++) { const [px, py, hh] = this.pos(k, G.V); if (Math.abs(x - px) < 50 && Math.abs(y - py) <= hh + 3) { const ing = G.slot[k];
      if (ing === G.rec[G.i]) { G.i++; G.bub = 0.3; trnNote(G.i + 1); if (G.i >= G.rec.length) this.next(G, true); }
      else { G.msg = 'Ingrediente errado! A poção estragou'; this.next(G, false); } return; } } },
    q: G => G.done / G.R, stat: G => [`Receita ${Math.min(G.k + 1, G.R)} de ${G.R}`, `Poções ${G.done}`],
    icon(c, i, x, y, s) { const [n, col] = this.ING[i]; c.save(); c.translate(x, y); c.scale(s, s); c.lineWidth = 3; c.strokeStyle = TCOL.ink; c.fillStyle = col; c.lineJoin = 'round';
      if (n === 'cogumelo') { c.fillStyle = '#f1e6c8'; c.fillRect(-5, -2, 10, 14); c.strokeRect(-5, -2, 10, 14); c.fillStyle = col; c.beginPath(); c.arc(0, -2, 15, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); tDot(c, -6, -8, 2.6, '#fff', 1.2); tDot(c, 5, -6, 2.2, '#fff', 1.2); }
      else if (n === 'pena') { c.beginPath(); c.moveTo(-10, 14); c.quadraticCurveTo(-12, -6, 10, -16); c.quadraticCurveTo(8, 6, -10, 14); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-10, 14); c.lineTo(6, -10); c.stroke(); }
      else if (n === 'cristal') { c.beginPath(); c.moveTo(0, -16); c.lineTo(11, -2); c.lineTo(0, 16); c.lineTo(-11, -2); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-11, -2); c.lineTo(11, -2); c.stroke(); }
      else if (n === 'flor') { for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832; tDot(c, Math.cos(a) * 8, Math.sin(a) * 8, 6.5, col, 2.4); } tDot(c, 0, 0, 5, TCOL.gold, 2.4); }
      else if (n === 'osso') { c.beginPath(); c.moveTo(-11, -4); c.lineTo(11, -4); c.lineTo(11, 4); c.lineTo(-11, 4); c.closePath(); c.fill(); c.stroke(); for (const [a, b] of [[-12, -5], [-12, 5], [12, -5], [12, 5]]) tDot(c, a, b, 4.5, col, 2.4); }
      else if (n === 'folha') { c.beginPath(); c.moveTo(0, -16); c.quadraticCurveTo(17, -2, 0, 14); c.quadraticCurveTo(-17, -2, 0, -16); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 18); c.stroke(); }
      else if (n === 'gota') { c.beginPath(); c.moveTo(0, -16); c.bezierCurveTo(4, -7, 12, -2, 12, 5); c.arc(0, 5, 12, 0, Math.PI); c.bezierCurveTo(-12, -2, -4, -7, 0, -16); c.closePath(); c.fill(); c.stroke(); tDot(c, -4, 6, 2.6, '#fff', 0.1); }
      else if (n === 'lua') { c.beginPath(); c.arc(0, 0, 14, 0.9, 5.4); c.quadraticCurveTo(-7, 0, Math.cos(0.9) * 14, Math.sin(0.9) * 14); c.closePath(); c.fill(); c.stroke(); }
      else { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k / 10 * 6.2832, r = k % 2 ? 6.5 : 15; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); }
      c.restore(); },
    draw(c, G) {
      tBg(c, '#3a2a4a', '#120c18');
      // caldeirão e receita
      c.fillStyle = '#3a3446'; c.strokeStyle = TCOL.ink; c.lineWidth = 4; c.beginPath(); c.moveTo(118, 120); c.quadraticCurveTo(116, 190, 180, 192); c.quadraticCurveTo(244, 190, 242, 120); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = G.bad > 0 ? '#8a3a3a' : '#7fe37a'; c.beginPath(); c.ellipse(180, 120, 64, 12, 0, 0, 6.2832); c.fill(); c.stroke();
      if (G.bub > 0) for (let k = 0; k < 3; k++) tDot(c, 160 + k * 20, 104 - (0.3 - G.bub) * 80 - k * 6, 6, '#9ff3a0', 2);
      const n = G.rec.length, w = 48; G.rec.forEach((r, k) => { const x = 180 - (n - 1) * w / 2 + k * w, y = 52; c.globalAlpha = k < G.i ? 0.3 : 1; c.fillStyle = k === G.i ? 'rgba(255,211,106,.25)' : 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(x, y, 21, 0, 6.2832); c.fill(); if (k === G.i) { c.lineWidth = 3; c.strokeStyle = TCOL.gold; c.stroke(); } this.icon(c, r, x, y, 0.9); c.globalAlpha = 1; });
      // prateleira
      for (let k = 0; k < G.V; k++) { const [px, py, hh] = this.pos(k, G.V); c.fillStyle = '#5a3a2a'; c.strokeStyle = TCOL.ink; c.lineWidth = 3; c.beginPath(); c.roundRect ? c.roundRect(px - 46, py - hh, 92, 2 * hh, 12) : c.rect(px - 46, py - hh, 92, 2 * hh); c.fill(); c.stroke(); this.icon(c, G.slot[k], px, py, G.V > 6 ? 0.95 : 1.25); }
      const k = Math.max(0, G.tl / G.T); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(30, 342, 300, 8); c.fillStyle = TCOL.rune; c.fillRect(30, 342, 300 * k, 8);
    } },
  // 5. DUELO DE ESPELHO: o reflexo do mago lança magias; toque no escudo da mesma cor antes que cheguem
  esp: { name: 'Duelo de Espelho', ico: 'esp', rw: 'dano', what: 'de dano da torre nas hordas',
    ic: 'sword', txt: 'Toque no escudo da mesma cor antes que a magia chegue. São 14 magias.',
    vars: d => ({ nE: Math.max(3, Math.min(6, Math.round(3.4 + 2.6 * d))), tt: 2 - 0.95 * d, gap: 1.2 - 0.6 * d }),
    pares(d) { const v = this.vars(d); return [[v.nE, 'cores'], [`${trnNum(v.tt)} s`, 'para bloquear'], [`${trnNum(v.gap)} s`, 'entre as magias']]; },
    pct: q => 20 + 80 * q,
    EL: [['Fogo', '#ff6a3d'], ['Gelo', '#7fd8ff'], ['Raio', '#ffe04a'], ['Sombra', '#b46aff'], ['Folha', '#6fdc6a'], ['Flor', '#ff8ad0']],
    start(G, d) { Object.assign(G, this.vars(d)); G.tot = 14; G.shot = 0; G.blk = 0; G.hit = 0; G.B = []; G.sp = 0.6; G.fl = 0; G.msg = 'Bloqueie com a cor certa!'; },
    tick(G, dt) { G.sp -= dt; if (G.sp <= 0 && G.shot < G.tot) { G.shot++; G.sp = G.gap * (0.8 + Math.random() * 0.4); G.B.push({ e: Math.floor(Math.random() * G.nE), k: 0, x: 90 + Math.random() * 180 }); G.cast = 0.3; }
      if (G.cast > 0) G.cast -= dt; if (G.fl > 0) G.fl -= dt;
      for (const b of G.B) { if (b.out) { b.out += dt; continue; } b.k += dt / G.tt; if (b.k >= 1) { b.out = 0.001; b.miss = true; G.hit++; G.fl = 0.4; G.msg = 'Ai! Uma magia passou'; trnFx(false); } }
      G.B = G.B.filter(b => !(b.out > 0.4)); if (G.shot >= G.tot && !G.B.some(b => !b.out)) trnFinish(); },
    down(G, x, y) { if (y < 290) return; const w = 360 / G.nE, e = Math.max(0, Math.min(G.nE - 1, Math.floor(x / w))); G.press = e; G.pt = 0.15;
      const b = G.B.filter(b => !b.out).sort((a, c) => c.k - a.k)[0]; if (!b) return;
      if (b.e === e) { b.out = 0.001; G.blk++; trnNote(e + 2); G.msg = `Bloqueou ${this.EL[e][0]}!`; } else { G.msg = `Esse era ${this.EL[b.e][0]}!`; b.k = Math.min(0.99, b.k + 0.25); trnFx(false); } },
    q: G => G.blk / G.tot, stat: G => [`Magia ${Math.min(G.shot, G.tot)} de ${G.tot}`, `Bloqueios ${G.blk}`],
    draw(c, G) {
      tBg(c, '#30284e', '#0c0a1a');
      // espelho com o reflexo
      c.fillStyle = '#c9a24a'; c.strokeStyle = TCOL.ink; c.lineWidth = 4; c.beginPath(); c.ellipse(180, 58, 50, 50, 0, 0, 6.2832); c.fill(); c.stroke();
      c.fillStyle = '#4a5a8a'; c.beginPath(); c.ellipse(180, 58, 39, 39, 0, 0, 6.2832); c.fill(); c.stroke();
      c.fillStyle = '#5a4ed8'; c.beginPath(); c.moveTo(180, 28); c.lineTo(164, 60); c.lineTo(196, 60); c.closePath(); c.fill(); c.lineWidth = 3; c.stroke(); tDot(c, 180, 68, 9, '#ffd8b0', 2.4); c.fillStyle = '#e9e1cc'; c.beginPath(); c.moveTo(172, 72); c.lineTo(180, 92); c.lineTo(188, 72); c.closePath(); c.fill(); c.stroke();
      if (G.cast > 0) tDot(c, 180, 104, 10 + G.cast * 20, 'rgba(255,255,255,.5)', 2);
      for (const b of G.B) { const y = 110 + b.k * 180, x = 180 + (b.x - 180) * b.k, col = this.EL[b.e][1]; if (b.out) { c.globalAlpha = Math.max(0, 1 - b.out * 2.5); tDot(c, x, y, 16 + b.out * 40, b.miss ? '#ff5a6a' : col, 3); c.globalAlpha = 1; continue; }
        c.strokeStyle = col; c.globalAlpha = 0.4; c.lineWidth = 8; c.beginPath(); c.moveTo(180 + (b.x - 180) * Math.max(0, b.k - 0.12), 110 + Math.max(0, b.k - 0.12) * 180); c.lineTo(x, y); c.stroke(); c.globalAlpha = 1; tDot(c, x, y, 15, col, 3); tDot(c, x - 4, y - 4, 4, '#fff', 0.1); }
      if (G.fl > 0) { c.fillStyle = `rgba(255,60,80,${G.fl * 0.6})`; c.fillRect(0, 0, 360, 360); }
      const w = 360 / G.nE; for (let e = 0; e < G.nE; e++) { const x = w * e + w / 2, pr = G.press === e && G.pt > 0; c.save(); c.translate(x, 322 + (pr ? 3 : 0)); c.fillStyle = this.EL[e][1]; c.strokeStyle = TCOL.ink; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -26); c.lineTo(26, -18); c.lineTo(22, 10); c.lineTo(0, 26); c.lineTo(-22, 10); c.lineTo(-26, -18); c.closePath(); c.fill(); c.stroke(); c.restore(); tTxt(c, this.EL[e][0], x, 322 + (pr ? 3 : 0), 16, '#fff'); }
      if (G.pt > 0) G.pt -= 1 / 60;
    } },
};
const TRN_IDS = Object.keys(TRN);
const TRNG = { cur: null, G: null, cv: null, cx: null, t: 0 };
function trnNote(i) { if (!SND.on) return; try { const E = SND.eng.efeitos; E.v.bell(E.t, MEM_NOTE[(i - 1 + 60) % 6], 0.12, 0.6, 0.4, 'triangle'); } catch (e) {} }
function trnFx(ok) { if (!ok) memNote(0, true); else { SND.play('melhoria'); if (THREEOK && mage) burst3(staffTip(), 10, '#ffd36a'); } }
function trnOpen(id) {
  if (TRNG.cur || MEM.st) return false; const D = TRN[id]; if (!D) return false;
  if (H_.active) { return false; }
  if (!trnReady(id)) { return false; }
  const cv = $('trnCv'), dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== 360 * dpr) { cv.width = cv.height = 360 * dpr; } TRNG.cx = cv.getContext('2d'); TRNG.cx.setTransform(dpr, 0, 0, dpr, 0, 0); TRNG.cv = cv;
  const G = { id, msg: '' }; D.start(G, trnD(id)); G.ready = 1.3; TRNG.cur = id; TRNG.G = G;
  $('trnT').textContent = D.name; $('trnLv').innerHTML = trnPares(D.pares(trnD(id))); $('trnView').style.setProperty('--tr', SALAS['tre:' + id].c); $('trnView').hidden = false; SND.play('invocacao'); trnTick(0); return true;
}
function trnTick(dt) {
  const G = TRNG.G, D = TRN[TRNG.cur]; if (!G || !D) return; dt = Math.min(dt, 0.05);
  if (G.ready > 0) { G.ready -= dt; } else if (!G.end) D.tick(G, dt);
  if (!TRNG.cur) return; const c = TRNG.cx; D.draw(c, G);
  if (G.ready > 0) { c.fillStyle = 'rgba(5,6,12,.55)'; c.fillRect(0, 0, 360, 360); tTxt(c, G.ready > 0.9 ? 'Prepare-se!' : 'Já!', 180, 180, 46, TCOL.gold); }
  const m = $('trnMsg'); if (m.textContent !== G.msg) m.textContent = G.msg; const st = D.stat(G); if ($('trnS1').textContent !== st[0]) $('trnS1').textContent = st[0]; if ($('trnS2').textContent !== st[1]) $('trnS2').textContent = st[1];
}
function trnXY(e) { const r = TRNG.cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 360, (e.clientY - r.top) / r.height * 360]; }
{ const cv = $('trnCv');
  cv.addEventListener('pointerdown', e => { e.preventDefault(); const G = TRNG.G, D = TRN[TRNG.cur]; if (!G || G.ready > 0 || G.end) return; try { cv.setPointerCapture(e.pointerId); } catch (er) {} const [x, y] = trnXY(e); D.down && D.down(G, x, y); });
  cv.addEventListener('pointermove', e => { const G = TRNG.G, D = TRN[TRNG.cur]; if (!G || G.ready > 0 || G.end) return; const [x, y] = trnXY(e); D.move && D.move(G, x, y); });
  const up = () => { const G = TRNG.G, D = TRN[TRNG.cur]; if (G && D && D.up) D.up(G); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  $('trnStop').addEventListener('click', () => { if (TRNG.cur) trnFinish(); }); }
function trnFinish() {
  const id = TRNG.cur, G = TRNG.G, D = TRN[id]; if (!id || !G || G.end) return; G.end = true;
  const q = Math.max(0, Math.min(1, D.q(G))), s = trnS(id), now = Date.now(), lv = s.lv, lm = trnLvMul(id);
  TRNG.cur = null; TRNG.G = null; $('trnView').hidden = true;
  s.next = now + trnRest() * 1000; s.n = (s.n || 0) + 1; s.best = Math.max(s.best || 0, Math.round(q * 100)); TRNV.sig[id] = '';
  const xp = trnXp(id, q);
  if (q < 0.05) { return q; }
  if (D.rw === 'mana') { const n = G.got || 0, v = (mps() * D.secs(q) + mpc()) * n * lm * upMul('trnesf'); gain(v); flyGems(innerWidth / 2, innerHeight / 2, 'mana', 10); }
  else { const pct = Math.round(D.pct(q) * lm), dur = (10 + 10 * q) * 60000 * (owns('tr_' + id + '6') ? 1.5 : 1), cur = trnOn(id);
    if (pct >= cur) { s.pct = pct; s.until = Math.max(pct === cur ? s.until : 0, now + dur); }
  }
  SND.play('reliquia'); if (THREEOK && mage) burst3(staffTip(), 36, '#ffd36a'); checkAchs(); return q;
}
function trnRw(id) { const D = TRN[id], lm = trnLvMul(id), k = owns('tr_' + id + '6') ? 1.5 : 1; // [quanto, o quê]
  if (D.rw === 'mana') return [fmtTime(D.secs(1) * lm * upMul('trnesf')), 'de produção por esfera que você pega'];
  return [`+${Math.round(D.pct(0.25) * lm)}% a +${Math.round(D.pct(1) * lm)}%`, `${D.what}, por ${Math.round(12 * k)} a ${Math.round(20 * k)} min`]; }
function renderTrn() {
  if (curTab !== 'tre') return; const v = CV.tre; if (!TRN[v]) return; const id = v, D = TRN[id], s = trnS(id), now = Date.now(), on = trnOn(id), rd = trnReady(id), box = $('trnBox-' + id); if (!box) return;
  const sig = s.lv + '|' + s.xp + '|' + on + '|' + rd + '|' + (H_.active ? 1 : 0) + '|' + s.best + '|' + trnProd();
  if (sig !== TRNV.sig[id]) { TRNV.sig[id] = sig;
    const [faixa, oq] = trnRw(id);
    box.innerHTML = trnFicha(id, { txt: D.txt, on, pares: D.pares(trnD(id)), ic: D.ic, faixa, oq, rec: s.best ? s.best + '%' : 'Nenhum', feitos: s.n || 0, bt: `data-tgo="${id}" ${rd && !H_.active ? '' : 'disabled'}`, btx: H_.active ? 'Termine a horda primeiro' : rd ? 'Começar treino' : 'Descansando' });
    box.querySelector('[data-tgo]').addEventListener('click', () => trnOpen(id)); }
  const mo = box.querySelector('[data-on]'); if (on && mo) mo.innerHTML = `<b>+${on}% ${D.what}</b> por mais ${fmtTime((s.until - now) / 1000)}`;
  const g = box.querySelector('[data-tgo]'); if (g && !rd && !H_.active) g.textContent = 'Descansando · ' + fmtTime((s.next - now) / 1000);
}
/* ================= v237: GRANDE COMPASSO (pedido do Vander) =================
   A sequência do Toque no Compasso tem um máximo. Ao chegar nele: prêmio grande (minutos de produção + Fragmentos) e a sequência recomeça.
   Melhorias na aba Treinos: Pêndulo Rúnico (+5 batidas no máximo) e Coro do Compasso (prêmio maior). */
const CPS_UP = [
  { id: 'max', name: 'Pêndulo Rúnico', max: 6, base: 2e6, grow: 25, ic: 'note', cor: '#8a5ac8', txt: 'A sequência fica mais longa e o prêmio cresce junto.', num: ['Batidas', l => 20 + 5 * l] },
  { id: 'prize', name: 'Coro do Compasso', max: 6, base: 5e6, grow: 25, ic: 'bell', cor: '#b0436c', txt: 'O Grande Compasso dá mais mana e mais Fragmentos.', num: ['Prêmio', l => `+${75 * l}%`] },
];
const cpsLv = k => (S.cps && S.cps[k]) || 0;
const ritmoMax = () => RITMO_MAX + 5 * cpsLv('max');
const cpsSecs = () => 6 * ritmoMax() * (1 + 0.75 * cpsLv('prize')); // segundos de produção do prêmio
const cpsShards = () => hordesOpen() ? Math.ceil((5 + 3 * cpsLv('prize')) * (1 + (S.bestWave || 0) * 0.05)) : 0;
const cpsCost = u => Math.ceil(u.base * Math.pow(u.grow, cpsLv(u.id)));
const CPSV = { sig: '' };
function cpsBuy(k) { const u = CPS_UP.find(x => x.id === k), l = cpsLv(k); if (!u || l >= u.max) return; const c = cpsCost(u); if (S.mana < c) return; S.mana -= c; if (!S.cps) S.cps = {}; S.cps[k] = l + 1; CPSV.sig = ''; SND.play('melhoria'); renderCps(); }
function cpsPrize(x, y) {
  const v = mps() * cpsSecs() + mpc() * 60, sh = cpsShards(); gain(v); if (sh) S.shards += sh; if (!S.cps) S.cps = {}; S.cps.n = (S.cps.n || 0) + 1; CPSV.sig = '';
  const mx = RITMO.stk; RITMO.stk = 0; RITMO.last = -9; RITMO.big = 1;
  floatText('GRANDE COMPASSO! +' + fmt(v), (x || W / 2), (y || H / 3) - 96, '#ffe08a');
  SND.play('reliquia'); flyGems(x || W / 2, y || H / 3, 'mana', 12); if (sh) flyGems(x || W / 2, y || H / 3, 'shard', 6);
  if (THREEOK && mage) { const p = staffTip(); burst3(p, 60, '#ffe08a'); burst3(p, 30, '#9ff3e6'); ringFx(new THREE.Vector3(0, 0.3, 0), R0 + 5, '#9ff3e6'); }
}
function renderCps() {
  if (curTab !== 'tre' || CV.tre !== 'cps') return; const box = $('cpsBox'); if (!box) return;
  const sig = cpsLv('max') + '|' + cpsLv('prize') + '|' + ((S.cps && S.cps.n) || 0) + '|' + (S.ritmoBest || 0) + '|' + CPS_UP.map(u => S.mana >= cpsCost(u) ? 1 : 0).join('') + '|' + fmt(mps() * cpsSecs());
  if (sig === CPSV.sig) return; CPSV.sig = sig;
  box.innerHTML = `<section class="trcard"><div class="plc"><svg viewBox="0 0 64 64" aria-hidden="true">${trArte('cps')}</svg><span class="lv">Recorde ${S.ritmoBest || 0}</span></div><div class="cx"><p>Toque no cristal quando a barra embaixo do mago acender. Se errar ou pular uma batida, a sequência volta ao zero.</p>`
    + `<div class="trq verde"><div><b>+10%</b>no toque a cada batida</div><div><b>+${ritmoMax() * 10}%</b>com ${ritmoMax()} batidas seguidas</div></div></div></section>`
    + `<div class="sub">Grande Compasso</div><p class="trnota">Chegue a ${ritmoMax()} batidas seguidas para ganhar:</p><div class="trpremio">${trIco('mana')}<p><b>+${fmt(mps() * cpsSecs())}</b>de mana, igual a ${fmtTime(cpsSecs())} de produção</p></div>${hordesOpen() ? `<div class="trpremio">${trIco('shard')}<p><b>+${cpsShards()}</b>Fragmentos</p></div>` : ''}<div class="trplacar"><p><span>Grandes Compassos feitos</span><b>${(S.cps && S.cps.n) || 0}</b></p></div>`
    + `<div class="sub">Melhorias</div>` + CPS_UP.map(u => { const c = cpsCost(u); return trnMelhoria(u, cpsLv(u.id), `data-cps="${u.id}" ${S.mana < c ? 'disabled' : ''}`, priceH('mana', c)); }).join('');
  box.querySelectorAll('[data-cps]').forEach(b => b.addEventListener('click', () => cpsBuy(b.dataset.cps)));
}
/* ================= v237: TRÉGUA DA LUA (Árvore Rúnica) =================
   Com o nó comprado, você escolhe na aba Batalha se as hordas vêm sozinhas à noite. Com a trégua ligada, as noites ficam calmas
   (nem com o jogo fechado vem horda); para lutar, toque em "Chamar a horda". */
const truceOn = () => enchLvl('tregua') > 0 && !!S.truce;
function truceSet(v) { S.truce = !!v; CYC.call = false; renderTruce(); toast(S.truce ? 'Trégua da Lua ligada: as hordas não vêm sozinhas à noite. Chame quando quiser na aba Batalha.' : 'Trégua desligada: as hordas voltam a vir toda noite.', 4500); }
function renderTruce() {
  const b = $('truceBtn'), has_ = enchLvl('tregua') > 0; if (b.hidden === has_) b.hidden = !has_; if (!has_) return;
  const tx = S.truce ? 'Trégua da Lua: ligada' : 'Trégua da Lua: desligada'; if (b.textContent !== tx) { b.textContent = tx; b.setAttribute('aria-pressed', String(!!S.truce)); }
}

// visual: enquanto o bônus vale, um círculo de runas gira aos pés do mago (1 malha, some na horda)
function memFx(dt, t, war) {
  if (!mage) return; let F = MEM.fx; const on = !war && memMult() > 1; MEM.flash = Math.max(0, MEM.flash - dt * 4);
  if (!F) { if (!on && !MEM.st) return;
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); g.lineCap = g.lineJoin = 'round';
    const ring = (r, w, col) => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    ring(112, 12, '#05060c'); ring(112, 6, '#9ff3e6'); ring(84, 7, '#05060c'); ring(84, 3, '#5fd0c0');
    const RP = [[[14, 6], [14, 34], 0, [14, 14], [26, 6], 0, [14, 22], [26, 14]], [[12, 34], [12, 6], [28, 14], [28, 34]], [[14, 6], [14, 34], 0, [14, 12], [26, 20], [14, 28]], [[14, 6], [14, 34], 0, [14, 6], [26, 14], 0, [14, 15], [26, 23]], [[13, 6], [13, 34], 0, [13, 6], [25, 12], [13, 19], [26, 34]], [[26, 6], [13, 20], [26, 34]]];
    for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * Math.PI / 3); g.translate(0, -98); g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fillStyle = MEM_COL[k]; g.fill(); g.lineWidth = 4; g.strokeStyle = '#05060c'; g.stroke();
      g.scale(0.62, 0.62); g.translate(-20, -20); g.beginPath(); let mv = true; for (const p of RP[k]) { if (!p) { mv = true; continue; } if (mv) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); mv = false; } g.lineWidth = 5; g.strokeStyle = '#05060c'; g.stroke(); g.restore(); }
    const tx = new THREE.CanvasTexture(c); tx.anisotropy = 4;
    F = MEM.fx = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    F.rotation.x = -Math.PI / 2; F.position.y = 0.06; F.renderOrder = 3; F.userData.k = 0; mage.add(F); }
  const want = on || MEM.st ? 1 : 0; F.userData.k += Math.sign(want - F.userData.k) * Math.min(Math.abs(want - F.userData.k), dt * 2.5);
  const k = F.userData.k; F.visible = k > 0.01; if (!F.visible) return;
  const e = k * k * (3 - 2 * k), s = 4.2 * (0.3 + 0.7 * e) * (1 + 0.08 * MEM.flash);
  F.scale.set(s, s, 1); F.rotation.z = t * 0.35; F.material.opacity = e; F.material.color.set('#ffffff').lerp((_memC = _memC || new THREE.Color()).set(MEM.fc), 0.5 * MEM.flash);
}
let _memC = null;
function alqFx(dt, t, war) {
  const A = S.alq, cur = A && A.cur ? ALQ.find(q => q.id === A.cur) : null, on = !war && !!cur;
  ALQFX.k = Math.max(0, Math.min(1, ALQFX.k + (on ? 2 : -3) * dt)); let C = mage.userData.cald;
  if (!C && on) { const iron = std('#3a3448'), rim = std('#5a5070'), tmp = new THREE.Group();
    const pot = mesh(new THREE.SphereGeometry(0.3, 14, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), iron, 0, 0, 0); tmp.add(pot);
    const ri = mesh(new THREE.TorusGeometry(0.27, 0.045, 8, 18), rim, 0, 0.13, 0); ri.rotation.x = Math.PI / 2; tmp.add(ri);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; tmp.add(mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.16, 6), iron, Math.cos(a) * 0.19, -0.3, Math.sin(a) * 0.19)); }
    C = mage.userData.cald = new THREE.Group(); C.add(mergeByMat(tmp));
    const liq = new THREE.Mesh(new THREE.CircleGeometry(0.25, 18), new THREE.MeshBasicMaterial({ color: '#ffffff' })); liq.rotation.x = -Math.PI / 2; liq.position.y = 0.1; C.add(liq); C.userData.liq = liq;
    const bm = new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,255,1)', 'rgba(255,255,255,.6)'), color: '#ffffff', depthWrite: false, transparent: true, opacity: 0.9 }); C.userData.bm = bm; C.userData.bub = [];
    for (let i = 0; i < 6; i++) { const b = new THREE.Sprite(bm); b.userData.ph = i / 6; b.userData.x = (Math.random() - 0.5) * 0.3; b.userData.z = (Math.random() - 0.5) * 0.3; C.add(b); C.userData.bub.push(b); }
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,255,1)', 'rgba(255,255,255,.5)'), color: '#ffffff', depthWrite: false, transparent: true, opacity: 0.6 })); gl.position.y = 0.2; gl.scale.setScalar(1.0); C.add(gl); C.userData.gl = gl;
    C.position.set(1.25, 1.45, 0.95); C.rotation.x = 0.4; mage.add(C); }
  if (C) { C.visible = ALQFX.k > 0.01; if (C.visible) { const k = ALQFX.k, e = k * k * (3 - 2 * k), col = cur ? cur.c : '#ffffff';
    C.scale.setScalar(1.6 * (0.2 + 0.8 * e)); C.position.y = 1.45 + 0.07 * Math.sin(t * 1.9); C.rotation.y = 0.3 * Math.sin(t * 0.7); C.rotation.z = 0.05 * Math.sin(t * 2.3);
    C.userData.liq.material.color.set(col); C.userData.bm.color.set(col); C.userData.gl.material.color.set(col); C.userData.gl.material.opacity = (0.45 + 0.2 * Math.sin(t * 4)) * e;
    for (const b of C.userData.bub) { const u = (t * 0.7 + b.userData.ph) % 1; b.position.set(b.userData.x * (1 - u * 0.5), 0.12 + u * 0.7, b.userData.z * (1 - u * 0.5)); b.scale.setScalar((0.09 + 0.16 * u) * (u > 0.9 ? (1 - u) * 10 : 1)); } } }
  let O = mage.userData.alqOrbs; const act = war || !A ? [] : ALQ.filter(q => alqOn(q.id));
  if (!O) { if (!act.length) return; O = mage.userData.alqOrbs = new THREE.Group();
    for (const q of ALQ) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,255,1)', q.c), color: q.c, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending })); sp.userData.id = q.id; O.add(sp); }
    O.position.y = 1.75; mage.add(O); }
  O.visible = act.length > 0; if (!O.visible) return;
  O.children.forEach(sp => { const i = act.findIndex(q => q.id === sp.userData.id); sp.visible = i >= 0; if (i < 0) return;
    const a = t * 1.3 + i / act.length * Math.PI * 2; sp.position.set(Math.cos(a) * 1.15, 0.18 * Math.sin(t * 2.2 + i * 1.7), Math.sin(a) * 1.0); sp.scale.setScalar(0.55 + 0.1 * Math.sin(t * 5 + i)); });
}
// v206: Duelo Arcano: de tempos em tempos um mago rival aparece do lado de fora do castelo e lança um raio contra o cajado; os dois raios se chocam no meio e cada toque empurra o choque na direção do rival. Levar o choque até ele vence (mana e o rival sobe de nível); deixar chegar ao mago, ou o tempo acabar do lado dele, perde.
const DUEL_PMAX = 1.25, DUEL_S = 3; // tamanho do rival (v279: o dobro, porque agora ele fica longe, fora da muralha)
const DUEL = { st: '', next: 60, pa: new Float32Array(39), pb: new Float32Array(39), oa: null, ob: null, cz: 1, zk: 1, cp: 0, pk: 0, t: 0, pos: 0.5, g: null, at: null, bm: null, clash: null, push: 0.06, dur: 25, k: 0, bar: null, _a: null, _b: null, _c: null, force: false, kick: 0, win: false, gy: 0 };
const duelPush = () => DUEL.push * (has('esgrima') ? 1.5 : 1);
const duelRate = () => Math.min(0.55, 0.2 + 0.01 * (S.duelLv || 0));
function duelBuild() {
  const robe = std('#b8324a'), trim = std('#f2c45a'), skin = std('#f1c9a5'), wood = std('#6b4a2e'), tmp = new THREE.Group();
  tmp.add(mesh(new THREE.ConeGeometry(0.55, 1.5, 10), robe, 0, 0.75, 0)); { const tr = mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 14), trim, 0, 0.32, 0); tr.rotation.x = Math.PI / 2; tmp.add(tr); }
  tmp.add(mesh(new THREE.SphereGeometry(0.26, 12, 10), skin, 0, 1.6, 0)); tmp.add(mesh(new THREE.ConeGeometry(0.42, 0.85, 10), robe, 0, 2.15, 0)); tmp.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 14), robe, 0, 1.78, 0));
  { const bd = mesh(new THREE.ConeGeometry(0.16, 0.5, 8), std('#e8e2d8'), 0, 1.35, 0.18); bd.rotation.x = Math.PI; tmp.add(bd); }
  const st = mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.0, 6), wood, 0.55, 1.1, 0.1); tmp.add(st); tmp.add(mesh(new THREE.OctahedronGeometry(0.16), std('#ff5a4a'), 0.55, 2.2, 0.1));
  const G = new THREE.Group(); G.add(mergeByMat(tmp)); G.userData.tip = new THREE.Vector3(0.55, 2.2, 0.1); G.scale.setScalar(DUEL_S); scene.add(G); return G;
}
function duelUI(on) {
  if (!DUEL.bar) { const d = document.createElement('div'); d.id = 'duelBar'; d.style.cssText = 'position:absolute;left:50%;top:84px;transform:translateX(-50%);margin-top:40px;width:min(360px,70%);z-index:6;pointer-events:none;font-family:var(--f-fantasy);color:#fff;text-align:center;text-shadow:0 2px 0 #000';
    d.innerHTML = '<div id="duelTxt" style="font-size:18px;margin-bottom:4px">Duelo Arcano!</div><div style="height:14px;border:2px solid #0d0b1a;border-radius:8px;background:#e0404a;overflow:hidden;box-shadow:0 2px 0 #0d0b1a"><i id="duelFill" style="display:block;height:100%;width:50%;background:linear-gradient(90deg,#4ad8ff,#9ff3e6)"></i></div>';
    $('view').appendChild(d); DUEL.bar = d; }
  DUEL.bar.hidden = !on;
}
const duelNext = () => (70 + Math.random() * 60) * (has('campeao') ? 0.7 : 1); // v279 (pedido do Vander): segundos de dia entre um duelo e outro (era de 8 a 12 minutos)
const duelBusy = () => coverOpen() || !!REI.foc || !!TRNG.cur || !!MEM.st || dragState || CYC.phase !== 'day' || CYC.left < 36; // não aparece no meio de um treino, com uma tela por cima, nem quando a noite vai chegar antes do fim
// v279 (pedido do Vander): o rival fica sempre do lado de fora do castelo, entre o escudo (que acompanha a muralha) e a mata
// Procura um lugar que apareça inteiro na tela: longe dos painéis e sem a torre nem um torreão na frente. Se não couber (celular em pé, zoom perto),
// a câmera se afasta e sobe um pouco só durante o duelo (DUEL.cz e DUEL.cp) e volta sozinha depois
function duelSpot() {
  const bk = document.querySelector('.book'), br = bk ? bk.getBoundingClientRect() : null, vr = $('view').getBoundingClientRect(), r = Math.min(SR + 6, FOREST_R - 8), side = Math.random() < 0.5 ? -1 : 1;
  const lado = br && br.width > 0 && br.left - vr.left > W * 0.4, x1 = lado ? br.left - vr.left : W, y1 = br && br.width > 0 && !lado ? Math.min(H, br.top - vr.top) : H;
  const cam = camera.clone(), v = new THREE.Vector3(), foot = new THREE.Vector3(), solid = [CASTLE.g, towerG].filter(Boolean), rc = new THREE.Raycaster();
  const scr = p => { v.copy(p).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z]; };
  const d0 = cam.position.distanceTo(_lookA), p0 = Math.asin((cam.position.y - _lookA.y) / d0) - DUEL.pk;
  for (const gap of [0.24, 0.14]) for (const [cz, cp] of [[1, 0], [1.2, 0], [1.2, 0.2], [1.4, 0.2], [1.4, 0.35], [1.6, 0.1], [1.6, 0.35], [1.6, 0.5], [2, 0.1], [2, 0.25], [1.8, 0.5], [2, 0.5], [2.4, 0.1], [2.4, 0.3], [2.4, 0.5]]) { // afastar e subir a câmera, do menor para o maior
    { const p = Math.min(DUEL_PMAX, p0 + cp), d = d0 / DUEL.zk * cz; cam.position.set(Math.sin(camYaw) * Math.cos(p), Math.sin(p), Math.cos(camYaw) * Math.cos(p)).multiplyScalar(d).add(_lookA); cam.lookAt(_lookA); cam.updateMatrixWorld(true); } const tx = scr(v.set(0, TH, 0))[0];
    for (const off of [2.35, 2.1, 2.5, 1.85, 2.65, 2.75, 2.85, 2.95]) for (const sd of [side, -side]) { // do fundo para os lados
      const a = camYaw + sd * off; foot.set(Math.sin(a) * r, 0, Math.cos(a) * r);
      const [x, y, z] = scr(foot.clone().setY(4)), top = scr(foot.clone().setY(9)); if (z > 1 || x < 45 || x > x1 - 45 || top[1] < H * 0.2 || y > y1 - 110 || Math.abs(x - tx) < Math.min(100, W * gap)) continue;
      const lx = Math.cos(camYaw) * 2.2, lz = -Math.sin(camYaw) * 2.2; // corpo, pés, chapéu e os dois lados precisam estar à vista
      if ([[0, 2], [0, 7.5], [1, 4], [-1, 4]].some(([k, h]) => { v.set(foot.x + lx * k, h, foot.z + lz * k); rc.far = cam.position.distanceTo(v) - 3; rc.set(cam.position, v.clone().sub(cam.position).normalize()); return rc.intersectObjects(solid, true).length > 0; })) continue;
      return { p: foot.clone(), cz, cp }; } }
  return null;
}
function duelStart() {
  let q = duelSpot(); if (!q) { const a = camYaw + 2.5 * (Math.random() < 0.5 ? -1 : 1), r = Math.min(SR + 6, FOREST_R - 8); q = { p: new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r), cz: 1.8, cp: 0.5 }; }
  const p = q.p; DUEL.cz = q.cz; DUEL.cp = q.cp;
  if (!DUEL.g) { DUEL.g = duelBuild(); DUEL._a = new THREE.Vector3(); DUEL._b = new THREE.Vector3(); DUEL._c = new THREE.Vector3(); DUEL._d = new THREE.Vector3(); }
  // v238: o rival sai da floresta andando; o aviso só aparece quando ele começa a atacar a torre
  const r = Math.hypot(p.x, p.z) || 1; DUEL.to = p.clone(); DUEL.from = new THREE.Vector3(p.x / r * (FOREST_R + 1), 0, p.z / r * (FOREST_R + 1));
  DUEL.g.position.copy(DUEL.from); DUEL.g.visible = true; DUEL.st = 'walk'; DUEL.t = 0; DUEL.pos = 0.5; DUEL.k = 0; return true;
}
function duelArrive() {
  DUEL.st = 'ready'; DUEL.t = 1.2; SND.play('chefe');
  toast(S.duels || S.duelLoss ? `O mago rival voltou (nível ${(S.duelLv || 0) + 1}) e está atacando a torre! Toque sem parar para empurrar o raio até ele.` : 'Um mago rival está atacando a torre do lado de fora do castelo! Toque sem parar para empurrar o raio até ele.', 4500, ['wand', '#ff5a4a']);
  duelUI(true); $('duelTxt').textContent = 'Duelo Arcano · prepare-se!';
}
function duelEnd(win) {
  DUEL.st = 'end'; DUEL.t = 1.6; DUEL.win = !!win; DUEL.gy = DUEL.g.position.y; DUEL.next = duelNext(); duelUI(false);
  const at = DUEL._c, s = toScreen(at);
  if (win) { const lv = S.duelLv || 0, v = Math.max(50, (mps() + mpc()) * 25 * (1 + 0.05 * lv) * (has('campeao') ? 2 : 1)); gain(v); S.duels = (S.duels || 0) + 1; S.duelLv = lv + 1;
    SND.play('reliquia'); burst3(DUEL.g.position.clone().setY(DUEL.g.position.y + 2), 50, '#ffd36a'); floatText(`Duelo vencido! +${fmt(v)}`, s.x, s.y - 30, '#ffe9a8'); flyGems(s.x, s.y, 'mana', 12); } // v293 (pedido do Vander): sem aviso depois do duelo; o prêmio sobe na tela
  else { S.duelLoss = (S.duelLoss || 0) + 1; SND.play('golpe'); burst3(staffTip(), 20, '#ff5a4a'); }
  if (typeof checkAchs === 'function') checkAchs();
}
function duelTap() { if (DUEL.st !== 'fight') return; DUEL.kick = 1; DUEL.pos = Math.min(1, DUEL.pos + duelPush()); if (DUEL.pos >= 1) duelEnd(true); }
function duelTick(dt, t, war) {
  if (war && DUEL.st && DUEL.st !== 'end') { DUEL.st = 'end'; DUEL.t = 0.01; DUEL.next = duelNext(); duelUI(false); }
  if (!DUEL.st) { if (DUEL.g) DUEL.g.visible = false; if (DUEL.bm) { DUEL.bm.forEach(m => m.visible = false); DUEL.clash.visible = DUEL.oa.visible = DUEL.ob.visible = false; }
    if (!war && (S.totalClicks >= 300 || DUEL.force)) { if (CYC.phase === 'day' && DUEL.next > 0) DUEL.next -= dt; if (DUEL.next <= 0 && (DUEL.force || !duelBusy())) duelStart(); } return; }
  const G = DUEL.g;
  if (DUEL.st === 'walk') { DUEL.t += dt; const W = 5, u = Math.min(1, DUEL.t / W), e = u < 0.85 ? u / 0.85 * 0.92 : 0.92 + (u - 0.85) / 0.15 * 0.08;
    G.position.lerpVectors(DUEL.from, DUEL.to, e); const st = Math.sin(DUEL.t * 7.5); G.position.y = Math.max(0, terrY(G.position.x, G.position.z)) + Math.abs(st) * 0.16;
    G.lookAt(DUEL._a.copy(DUEL.to).setY(G.position.y)); G.rotateZ(st * 0.07); G.rotateX(0.06); G.scale.setScalar(DUEL_S);
    if (DUEL.bm) { DUEL.bm.forEach(m => m.visible = false); DUEL.clash.visible = DUEL.oa.visible = DUEL.ob.visible = false; }
    if (u >= 1) duelArrive(); return; }
  G.lookAt(mage.getWorldPosition(DUEL._a).setY(G.position.y));
  if (DUEL.st === 'ready') { DUEL.t -= dt; G.position.y = Math.max(0, terrY(G.position.x, G.position.z)) + Math.max(0, DUEL.t - 1.5) * 4; if (DUEL.t <= 0) { DUEL.st = 'fight'; DUEL.t = DUEL.dur; } }
  else if (DUEL.st === 'fight') { DUEL.t -= dt; DUEL.pos = Math.max(0, DUEL.pos - duelRate() * dt); $('duelTxt').textContent = `Duelo Arcano · ${Math.ceil(DUEL.t)} s`; $('duelFill').style.width = (DUEL.pos * 100).toFixed(1) + '%';
    if (DUEL.pos <= 0) duelEnd(false); else if (DUEL.t <= 0) duelEnd(DUEL.pos > 0.5); }
  else if (DUEL.st === 'end') { DUEL.t -= dt; if (DUEL.t <= 0) { DUEL.st = ''; G.visible = false; G.scale.setScalar(DUEL_S); } }
  // v208: animação do rival: desce girando, recua inclinado quando o choque se aproxima, treme a cada toque; derrotado sobe girando e some num puf; vencedor pula de alegria e afunda
  DUEL.kick = Math.max(0, DUEL.kick - dt * 6);
  if (DUEL.st === 'ready') { G.rotateY(Math.max(0, DUEL.t - 1.5) * 6.3); G.scale.setScalar(DUEL_S); }
  else if (DUEL.st === 'fight') { G.rotateX(-0.45 * Math.max(0, DUEL.pos - 0.35) - 0.12 * DUEL.kick); G.rotateZ(0.05 * Math.sin(t * 30) * DUEL.kick); G.scale.set(DUEL_S * (1 + 0.06 * DUEL.kick), DUEL_S * (1 - 0.06 * DUEL.kick + 0.03 * Math.sin(t * 6)), DUEL_S * (1 + 0.06 * DUEL.kick)); }
  else if (DUEL.st === 'end' && G.visible) { const u = 1 - Math.max(0, DUEL.t) / 1.6;
    if (DUEL.win) { G.rotateY(u * u * 25); G.position.y = DUEL.gy + u * u * 6; G.scale.setScalar(DUEL_S * Math.max(0.01, 1 - u * u)); if (u > 0.92 && !G.userData.puf) { G.userData.puf = 1; burst3(G.position.clone().setY(G.position.y + 1), 30, '#d8d2e8'); } }
    else { G.position.y = DUEL.gy + Math.abs(Math.sin(u * Math.PI * 3)) * 0.8 * (1 - u) - Math.max(0, u - 0.6) * 6; G.scale.setScalar(DUEL_S * (u > 0.6 ? Math.max(0.01, 1 - (u - 0.6) * 2.5) : 1)); } }
  if (DUEL.st !== 'end') G.userData.puf = 0;
  // raios: do cajado (azul) e do rival (vermelho) até o ponto de choque. v279 (pedido do Vander): grossos, de cor chapada com contorno preto,
  // porque o brilho somado de antes sumia no céu claro do dia. Cada raio são 3 fitas (contorno, cor, miolo branco) e a grossura acompanha a distância da câmera
  const fight = DUEL.st === 'fight'; DUEL.k = Math.max(0, Math.min(1, DUEL.k + (fight ? 3 : -3) * dt));
  if (!DUEL.bm) { DUEL.bm = [];
    DUEL_BEAMS.forEach(([c], n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 18), 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.renderOrder = 20 + n; scene.add(m); DUEL.bm.push(m); });
    const orb = (cor, o) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: duelOrbTex(cor), depthWrite: false, depthTest: false, transparent: true, fog: false })); s.renderOrder = o; scene.add(s); return s; };
    DUEL.clash = orb('#ffe9a0', 28); DUEL.oa = orb('#2fb4ff', 27); DUEL.ob = orb('#ff3b2f', 27); }
  // na preparação a bola de energia vermelha cresce no cajado do rival e a azul no do mago
  const ch = DUEL.st === 'ready' ? 1 - Math.max(0, DUEL.t) / 1.2 : DUEL.k, on = DUEL.k > 0.01, orbs = ch > 0.01 && DUEL.st !== 'end' || on;
  DUEL.bm.forEach(m => m.visible = on); DUEL.clash.visible = on; DUEL.oa.visible = DUEL.ob.visible = orbs; if (!orbs) return;
  const a = staffTip(DUEL._a); G.updateMatrixWorld(true); const b = G.localToWorld(DUEL._b.copy(G.userData.tip)), c = DUEL._c.copy(a).lerp(b, DUEL.pos);
  const w = Math.min(1.5, Math.max(0.45, camera.position.distanceTo(c) / 85)), pu = 1 + 0.12 * Math.sin(t * 22);
  const sa = toScreen(a), sb = toScreen(b), ow = w * Math.min(1, Math.max(0.42, Math.hypot(sa.x - sb.x, sa.y - sb.y) / 380)); // raio curto na tela (celular): bolas menores, para não cobrir as cores
  DUEL.oa.position.copy(a); DUEL.ob.position.copy(b); DUEL.oa.scale.setScalar(3.4 * ow * ch * pu); DUEL.ob.scale.setScalar(3.4 * ow * ch * pu);
  if (!on) return;
  DUEL_BEAMS.forEach(([, W0, q], n) => { const p = q ? b : a; if (n % 3 === 0) duelPath(q ? DUEL.pb : DUEL.pa, p, DUEL._d.copy(p).lerp(c, DUEL.k), 0.9 * w); duelStrip(DUEL.bm[n], q ? DUEL.pb : DUEL.pa, W0 * w * (0.4 + 0.6 * DUEL.k) * pu); });
  DUEL.clash.position.copy(c); DUEL.clash.scale.setScalar((5 + 1 * Math.sin(t * 18) + 1.6 * DUEL.kick) * ow * DUEL.k); DUEL.clash.material.rotation = t * 3;
  if (fight && Math.random() < dt * 10) burst3(c, 3, Math.random() < 0.5 ? '#2fb4ff' : '#ff3b2f');
}
// [cor, meia grossura, 0 = raio do mago (azul) ou 1 = raio do rival (vermelho)]
const DUEL_BEAMS = [['#0a0912', 0.95, 0], ['#1f9dff', 0.68, 0], ['#d6f3ff', 0.24, 0], ['#0a0912', 0.95, 1], ['#f5261d', 0.68, 1], ['#ffe0d6', 0.24, 1]];
function duelOrbTex(cor) { // bola de energia de desenho: miolo branco, cor chapada, pontas e contorno preto
  const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d');
  const star = (R, r, c) => { g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, q = i % 2 ? r : R; g[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); };
  star(62, 47, '#0a0912'); star(54, 40, cor); g.beginPath(); g.arc(64, 64, 26, 0, 7); g.fillStyle = '#ffffff'; g.fill();
  const tx = new THREE.CanvasTexture(k); tx.userData.keep = true; return tx;
}
function duelPath(P, a, b, jit) { // zigue-zague de um raio: os mesmos pontos servem para o contorno, a cor e o miolo
  for (let i = 0; i <= 12; i++) { const u = i / 12, j = i === 0 || i === 12 ? 0 : jit * Math.sin(u * Math.PI); P[i * 3] = a.x + (b.x - a.x) * u + (Math.random() - 0.5) * j; P[i * 3 + 1] = a.y + (b.y - a.y) * u + (Math.random() - 0.5) * j; P[i * 3 + 2] = a.z + (b.z - a.z) * u + (Math.random() - 0.5) * j; }
}
function duelStrip(m, P, hw) { // fita virada para a câmera, com as emendas juntas (senão o contorno apareceria cortado nas dobras)
  const O = m.geometry.attributes.position.array, cp = camera.position, dx = P[36] - P[0], dy = P[37] - P[1], dz = P[38] - P[2], S_ = duelStrip.s || (duelStrip.s = new Float32Array(13 * 6));
  for (let i = 0; i <= 12; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], fx = x - cp.x, fy = y - cp.y, fz = z - cp.z;
    let sx = dy * fz - dz * fy, sy = dz * fx - dx * fz, sz = dx * fy - dy * fx; const l = hw / (Math.hypot(sx, sy, sz) || 1); sx *= l; sy *= l; sz *= l;
    S_[i * 6] = x - sx; S_[i * 6 + 1] = y - sy; S_[i * 6 + 2] = z - sz; S_[i * 6 + 3] = x + sx; S_[i * 6 + 4] = y + sy; S_[i * 6 + 5] = z + sz; }
  for (let i = 0, o = 0; i < 12; i++) for (const k of [0, 1, 2, 1, 3, 2]) { const s = (i * 2 + k) * 3; O[o++] = S_[s]; O[o++] = S_[s + 1]; O[o++] = S_[s + 2]; }
  m.geometry.attributes.position.needsUpdate = true;
}
function duelRibbon(m, a, b, W, jit) {
  const N = 12, P = m.geometry.attributes.position.array, cam = camera.matrixWorld.elements, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, fx = cam[8], fy = cam[9], fz = cam[10];
  let px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl; const pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N, j = i === 0 || i === N ? 0 : jit * Math.sin(u * Math.PI); pts.push([a.x + dx * u + (Math.random() - 0.5) * j, a.y + dy * u + (Math.random() - 0.5) * j, a.z + dz * u + (Math.random() - 0.5) * j]); }
  for (let i = 0; i < N; i++) { const p = pts[i], q = pts[i + 1], o = i * 18, v = [[p[0] - px * W, p[1] - py * W, p[2] - pz * W], [p[0] + px * W, p[1] + py * W, p[2] + pz * W], [q[0] - px * W, q[1] - py * W, q[2] - pz * W], [q[0] + px * W, q[1] + py * W, q[2] + pz * W]];
    [v[0], v[1], v[2], v[1], v[3], v[2]].forEach((z, n) => { P[o + n * 3] = z[0]; P[o + n * 3 + 1] = z[1]; P[o + n * 3 + 2] = z[2]; }); }
  m.geometry.attributes.position.needsUpdate = true;
}
// v210: Fenda das Sombras: de vez em quando uma fenda roxa se abre na clareira e solta 8 sombrinhas que flutuam até a torre; cada toque numa sombra a desfaz com um raio do cajado (5 s de produção). Sombra que chega à torre rouba um pouco de mana; desfazer todas sela a fenda (+60 s de produção).
const RIFT = { st: '', next: 360, p: null, g: null, wm: null, ws: [], N: 8, spawned: 0, st0: 0, t: 0, k: 0, esc: 0, spd: 1.6, every: 1.3, _v: null, force: false };
function riftTex(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  if (kind === 'rift') { for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(64, 64, 40 - i * 6, 58 - i * 9, 0, 0, 7); g.fillStyle = ['#1a0f2e', '#3a1c63', '#6a2fb0', '#9a5af0', '#c9a0ff', '#f0e0ff'][i]; g.fill(); }
    g.lineWidth = 5; g.strokeStyle = '#0d0b1a'; g.beginPath(); g.ellipse(64, 64, 42, 60, 0, 0, 7); g.stroke(); }
  else { g.beginPath(); g.moveTo(64, 14); g.bezierCurveTo(108, 14, 112, 70, 104, 96); g.lineTo(92, 84); g.lineTo(80, 104); g.lineTo(64, 88); g.lineTo(48, 104); g.lineTo(36, 84); g.lineTo(24, 96); g.bezierCurveTo(16, 70, 20, 14, 64, 14); g.closePath();
    g.fillStyle = '#2a1844'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#0d0b1a'; g.stroke();
    for (const x of [48, 80]) { g.beginPath(); g.ellipse(x, 52, 9, 12, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(x + 2, 55, 4.5, 0, 7); g.fillStyle = '#c050ff'; g.fill(); } }
  const tx = new THREE.CanvasTexture(c); tx.userData.keep = true; return tx;
}
function riftSpd() { return RIFT.spd * (owns('espantalho') ? 0.65 : 1); }
function riftX() { return owns('exorcista') ? 2 : 1; }
function riftStart() {
  let p = null; const tx = toScreen(new THREE.Vector3(0, 4, 0)).x; for (let i = 0; i < 8 && !p; i++) { const q = chestSpot(); if (q && Math.abs(toScreen(q).x - tx) > 210) p = q; }
  if (!p) { RIFT.next = 30; return false; }
  if (!RIFT.g) { RIFT._v = new THREE.Vector3(); RIFT.g = new THREE.Sprite(new THREE.SpriteMaterial({ map: riftTex('rift'), transparent: true, depthWrite: false })); RIFT.g.center.set(0.5, 0.15); scene.add(RIFT.g);
    RIFT.wm = new THREE.SpriteMaterial({ map: riftTex('wisp'), transparent: true, depthWrite: false });
    for (let i = 0; i < RIFT.N; i++) { const s = new THREE.Sprite(RIFT.wm); s.visible = false; s.renderOrder = 5; scene.add(s); RIFT.ws.push({ s, on: false, u: 0, ph: 0, side: 0 }); } }
  RIFT.p = p; RIFT.g.position.copy(p); RIFT.st = 'open'; RIFT.spawned = 0; RIFT.t = 0.8; RIFT.esc = 0; RIFT.kills = 0; RIFT.ws.forEach(w => { w.on = false; w.s.visible = false; }); SND.play('chefe');
  toast(S.rifts || S.wisps ? 'Uma Fenda das Sombras se abriu! Toque nas sombras antes que cheguem à torre.' : 'Uma Fenda das Sombras se abriu na clareira! Toque nas sombrinhas antes que cheguem à torre e roubem mana. Desfaça todas para selar a fenda.', 5000);
  return true;
}
function riftEnd() {
  RIFT.st = 'close'; RIFT.next = 420 + Math.random() * 300;
  if (!RIFT.esc) { const v = Math.max(50, (mps() + mpc()) * 60 * riftX()); gain(v); S.rifts = (S.rifts || 0) + 1; SND.play('reliquia'); const s = toScreen(RIFT.p); floatText(`Fenda selada! +${fmt(v)}`, s.x, s.y - 40, '#e0c8ff'); burst3(RIFT.p.clone().setY(RIFT.p.y + 1.5), 40, '#c9a0ff'); toast(`Fenda selada! Nenhuma sombra escapou: +${fmt(v)} de mana.`, 4000); }
  else toast(`A fenda se fechou. ${RIFT.esc} sombra${RIFT.esc > 1 ? 's' : ''} chegou à torre.`, 3500);
  if (typeof checkAchs === 'function') checkAchs();
}
function riftTick(dt, t, war) {
  if (war && (RIFT.st === 'open')) { RIFT.st = 'close'; RIFT.next = 240; RIFT.ws.forEach(w => { w.on = false; w.s.visible = false; }); }
  if (!RIFT.st) { if (!war && (S.totalClicks >= 500 || RIFT.force)) { RIFT.next -= dt; if (RIFT.next <= 0) riftStart(); } return; }
  if (!RIFT.g) { RIFT.st = ''; return; }
  RIFT.k = Math.max(0, Math.min(1, RIFT.k + (RIFT.st === 'open' ? 1.5 : -1.2) * dt)); const G = RIFT.g;
  G.visible = RIFT.k > 0.01; G.scale.set((3.4 + 0.25 * Math.sin(t * 5)) * RIFT.k, 5.0 * RIFT.k, 1); G.material.rotation = 0.08 * Math.sin(t * 2);
  if (RIFT.st === 'close') { if (RIFT.k <= 0 && !RIFT.ws.some(w => w.on)) { RIFT.st = ''; G.visible = false; } }
  else { RIFT.t -= dt; if (RIFT.spawned < RIFT.N && RIFT.t <= 0) { const w = RIFT.ws[RIFT.spawned++]; w.on = true; w.u = 0; w.ph = Math.random() * 6; w.side = (Math.random() - 0.5) * 2; w.s.visible = true; RIFT.t = RIFT.every; burst3(RIFT.p.clone().setY(RIFT.p.y + 1.2), 6, '#9a5af0'); }
    if (RIFT.spawned >= RIFT.N && !RIFT.ws.some(w => w.on)) riftEnd(); }
  const P = RIFT.p, d = Math.hypot(P.x, P.z) || 1;
  for (const w of RIFT.ws) { if (!w.on) continue; w.u += dt * riftSpd() / d * 1.0;
    const u = Math.min(1, w.u), x = P.x * (1 - u) + (-P.z / d) * w.side * 2.5 * Math.sin(u * Math.PI), z = P.z * (1 - u) + (P.x / d) * w.side * 2.5 * Math.sin(u * Math.PI);
    const y = P.y + 1.8 + u * 6.5 + 0.35 * Math.sin(t * 4 + w.ph); w.s.position.set(x * (1 - u * 0.15), y, z * (1 - u * 0.15)); w.s.scale.set(1.8 + 0.15 * Math.sin(t * 7 + w.ph), 1.8 - 0.15 * Math.sin(t * 7 + w.ph), 1); w.s.material.rotation = 0;
    if (u >= 1) { w.on = false; w.s.visible = false; RIFT.esc++; const steal = Math.min(S.mana * 0.02, (mps() + mpc()) * 30); if (steal > 0) { S.mana -= steal; const s = toScreen(w.s.position); floatText(`-${fmt(steal)}`, s.x, s.y, '#ff8f87'); } SND.play('golpe'); burst3(w.s.position, 8, '#2a1844'); } }
}
// R143 (v218): Meteoro Rúnico: de vez em quando um meteoro de cristal cai do céu rumo à clareira; toques disparam mana do cajado e o racham; quebrado antes de cair = chuva de mana (45 s de produção); se cair, fica uma cratera com cristal para colher (10 s)
const METEO = { st: '', next: 420, p: null, g: null, rock: null, glow: null, tr: [], ring: null, a: null, hp: 0, max: 0, t: 0, T: 14, k: 0, shake: 0, force: false };
const meteoT = () => METEO.T * (has('gravidade') ? 1.4 : 1), meteoX = () => has('chuvaestelar') ? 2 : 1, meteoNx = () => has('chuvaestelar') ? 0.7 : 1;
function meteoFireTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 50 : 58; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fillStyle = '#ff7a2a'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#2a140a'; g.stroke();
  g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fillStyle = '#ffc23a'; g.fill(); g.beginPath(); g.arc(64, 64, 16, 0, 7); g.fillStyle = '#fff6d0'; g.fill();
  const tx = new THREE.CanvasTexture(c); tx.userData.keep = true; return tx;
}
function meteoBuild() {
  const tmp = new THREE.Group(), rock = METEO.rm = std('#5a4a6a'), cry = std('#7fe3ff'); cry.emissive && cry.emissive.set('#1f6a80');
  tmp.add(mesh(new THREE.IcosahedronGeometry(0.95, 0), rock, 0, 0, 0));
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, c = mesh(new THREE.OctahedronGeometry(0.32, 0), cry, Math.cos(a) * 0.75, (i % 2 ? 0.4 : -0.3), Math.sin(a) * 0.75); c.scale.set(0.8, 1.5, 0.8); c.lookAt(0, 0, 0); c.rotateX(Math.PI / 2); tmp.add(c); }
  const G = new THREE.Group(); G.add(mergeByMat(tmp)); METEO.rock = G.children[0];
  const fm = new THREE.SpriteMaterial({ map: spriteTex('rgba(255,250,220,1)', 'rgba(255,140,40,.55)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  METEO.glow = new THREE.Sprite(fm); METEO.glow.scale.setScalar(3.2); G.add(METEO.glow);
  const ft = meteoFireTex(); METEO.fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, transparent: true, depthWrite: false })); METEO.fire.scale.setScalar(2.4); G.add(METEO.fire);
  const c0 = new THREE.Color('#ffffff'), c1 = new THREE.Color('#6a6070');
  for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, transparent: true, depthWrite: false, color: c0.clone().lerp(c1, i / 6), opacity: 1 - i * 0.1 })); s.renderOrder = 3; scene.add(s); METEO.tr.push(s); }
  METEO.wave = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.25, 36), new THREE.MeshBasicMaterial({ color: '#ffd07a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); METEO.wave.rotation.x = -Math.PI / 2; METEO.wave.visible = false; METEO.wave.renderOrder = 4; scene.add(METEO.wave); METEO.wt = 0;
  METEO.ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.9, 32), new THREE.MeshBasicMaterial({ color: '#ff7a3a', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide })); METEO.ring.rotation.x = -Math.PI / 2; METEO.ring.renderOrder = 2; scene.add(METEO.ring);
  G.scale.setScalar(1.3); scene.add(G); METEO.g = G;
}
function meteoStart() {
  const p = chestSpot(); if (!p) { METEO.next = 30; return false; } if (!METEO.g) meteoBuild();
  const e = camera.matrixWorld.elements, sg = toScreen(p).x < toScreen(new THREE.Vector3(0, 4, 0)).x ? 1 : -1; METEO.p = p; (METEO.a || (METEO.a = new THREE.Vector3())).set(p.x + e[0] * 9 * sg, p.y + 15, p.z + e[2] * 9 * sg);
  METEO.st = 'fall'; METEO.t = 0; METEO.fire.material.opacity = 1; METEO.fire.visible = true; if (METEO.rm.emissive) METEO.rm.emissive.setRGB(0, 0, 0); METEO.max = METEO.hp = 12 + Math.min(18, S.meteors || 0); METEO.g.visible = true; METEO.ring.visible = true; METEO.ring.position.set(p.x, p.y + 0.08, p.z); METEO.tr.forEach(s => s.visible = true);
  SND.play('cometa'); toast(S.meteors || S.craters ? 'Um Meteoro Rúnico está caindo! Toque nele para quebrá-lo no ar.' : 'Um Meteoro Rúnico está caindo na clareira! Toque nele várias vezes para quebrá-lo no ar com mana do cajado e ganhar uma chuva de mana.', 5000);
  return true;
}
function meteoHide() { METEO.st = ''; if (!METEO.g) return; METEO.g.visible = false; METEO.ring.visible = false; METEO.tr.forEach(s => s.visible = false); }
function meteoBreak() {
  const P = METEO.g.position.clone(), v = Math.max(100, (mps() + mpc()) * 45 * meteoX()); meteoWave(P, '#9ff3ff'); gain(v); S.meteors = (S.meteors || 0) + 1; METEO.next = (420 + Math.random() * 300) * meteoNx();
  burst3(P, 60, '#7fe3ff'); burst3(P, 30, '#ffb04a'); SND.play('reliquia'); const s = toScreen(P); floatText(`Meteoro quebrado! +${fmt(v)}`, s.x, s.y - 30, '#9ff3ff'); if (typeof flyGems === 'function') flyGems(s.x, s.y, 8);
  meteoHide(); /* v284: sem aviso rápido */ if (typeof checkAchs === 'function') checkAchs();
}
function meteoWave(P, c) { if (!METEO.wave) return; METEO.wave.position.copy(P); METEO.wave.material.color.set(c); METEO.wt = 1; METEO.wave.visible = true; }
