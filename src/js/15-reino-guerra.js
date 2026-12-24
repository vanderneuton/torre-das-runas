/* ================= REINO VIVO, PARTE 2 (v288): amizade com os 3 reinos e a luta contra a Fortaleza Sombria =================
   Amizade: 5 corações por reino, cada um com um presente de mana, um de Fragmentos e uma missão. Cada reino ajuda na batalha ou no jardim.
   Fortaleza: 5 torres, uma por batalha. É de habilidade (tocar os orbes a tempo), não de mana. Vencida, ela vira a Fortaleza da Alvorada. */
const REINOS = [
  { id: 'rubro', nome: 'Reino Rubro', cor: ['#a83244', '#4a1420'], glow: '#ff8a9a', ped: 'horda', q: 40, txt: n => `Derrote ${n} inimigos nas hordas`, ajuda: c => `Cavaleiros atacam uma vez por horda, quando o escudo cai abaixo de 40%${c ? ` (${2 + c} cavaleiros)` : ''}.` },
  { id: 'azul', nome: 'Reino Azul', cor: ['#2f5fb8', '#12254e'], glow: '#8fc4ff', ped: 'peixe', q: 4, txt: n => `Pesque ${n} peixes no lago`, ajuda: c => `Escudo mágico mais forte: ${c ? `+${c * 4}%` : '+4% por coração'}.` },
  { id: 'elfica', nome: 'Cidade Élfica', cor: ['#3a8a62', '#123a2a'], glow: '#a8f0c0', ped: 'planta', q: 3, txt: n => `Colha ${n} plantas do jardim`, ajuda: c => `Plantas do jardim crescem mais rápido: ${c ? `${c * 4}% menos tempo` : '4% menos tempo por coração'}.` },
];
const AMZ_MAX = 5, AMZ_SEG = [3600, 7200, 14400, 21600, 36000], AMZ_FRAG = [30, 60, 100, 150, 220];
const reinoDe = id => REINOS.find(k => k.id === id);
function amzS(id) { const R = reinoS(); if (!R.k) R.k = {}; const v = R.k[id] || (R.k[id] = { c: 0, m: false, f: false, b: null }), D = reinoDe(id), P = PEDIDOS.find(p => p.id === D.ped); if (v.b === null && reinosOpen()) v.b = P.val(); if (v.b !== null && P.val() < v.b) v.b = P.val(); return v; }
const amz = id => { const k = S.reino && S.reino.k && S.reino.k[id]; return k ? k.c : 0; };
const amzTot = () => REINOS.reduce((a, k) => a + amz(k.id), 0);
const reinosOpen = () => amzTot() > 0 || VILAS.every(V => vilaS(V.id).lv >= 3);
const fortN = () => (S.reino && S.reino.fort) || 0;
const fortOpen = () => fortN() > 0 || REINOS.every(k => amz(k.id) >= 3);
const amzMana = id => Math.max(1000, (mps() + mpc()) * (AMZ_SEG[amzS(id).c] || 0));
const amzFrag = id => Math.ceil(shardPer(hordesOpen() ? hordeLvl() : 1) * (AMZ_FRAG[amzS(id).c] || 0));
function amzMissao(id) { const v = amzS(id), D = reinoDe(id), P = PEDIDOS.find(p => p.id === D.ped), q = D.q * (v.c + 1), n = v.b === null ? 0 : Math.min(q, P.val() - v.b); return { q, n, ok: n >= q, pode: P.ok(), txt: D.txt(q) }; }
function amzDa(id, tipo) {
  const v = amzS(id); if (v.c >= AMZ_MAX || v[tipo] || !reinosOpen() || fi() + 1 < REINO_CIRC) return;
  if (tipo === 'm') { const c = amzMana(id); if (S.mana < c) return; S.mana -= c; } else { const c = amzFrag(id); if (S.shards < c) return; S.shards -= c; }
  v[tipo] = true; SND.play('compra'); REI.sig = ''; amzVe(id); renderReino();
}
function amzVe(id) { // os três cumpridos: mais um coração
  const v = amzS(id), D = reinoDe(id); if (v.c >= AMZ_MAX || !v.m || !v.f || !amzMissao(id).ok) return false;
  v.c++; v.m = v.f = false; v.b = PEDIDOS.find(p => p.id === D.ped).val(); REI.sig = ''; SND.play('reliquia'); toast(`${D.nome}: ${v.c} coraç${v.c > 1 ? 'ões' : 'ão'} de amizade! ${D.ajuda(v.c)}`, 6000);
  if (id === 'azul') wall = Math.min(wallMax(), wall + wallMax() * 0.04); if (THREEOK && !H_.active) { REI.fogos = { id, n: 6, t: 0 }; if (reinoVendo()) reinoFoca(id); } save(); return true;
}

/* ================= CENA ================= */
const GUE = { g: null, sig: '', cai: null, cav: null, cavOk: false, ver: 0 };
const CERCO = { on: false, s: 0, hp: 0, max: 1, vid: 0, vmax: 3, next: 0, orbs: [], fim: 0, raio: null, dano: 0 };
const CERCO_N = [10, 14, 18, 22, 28], CERCO_GAP = [1.25, 1.12, 1, 0.9, 0.8], CERCO_VIDA = [3.2, 2.9, 2.6, 2.35, 2.1];
function reinoLote(raw, n) { // um grupo de malhas em lote: o mesmo boneco desenhado n vezes
  const j = festaJunta(raw), g = new THREE.Group(); j.children.forEach(m => { const im = new THREE.InstancedMesh(m.geometry, m.material, n); im.frustumCulled = false; g.add(im); const h = m.children[0]; if (h) { const ih = new THREE.InstancedMesh(h.geometry, h.material, n); ih.instanceMatrix = im.instanceMatrix; ih.frustumCulled = false; ih.userData.isHull = true; g.add(ih); } }); return g;
}
const lotePoe = (g, i, m) => g.children.forEach(x => { if (!x.userData.isHull) x.setMatrixAt(i, m); }), lotePronto = g => g.children.forEach(x => { x.instanceMatrix.needsUpdate = true; });
const guerraSigCena = () => fortN() + '|' + (reinosOpen() ? REINOS.map(k => amz(k.id)).join() : '');
function guerraMonta() { // as 3 praças e a fortaleza ficam numa malha só (menos peças na memória de vídeo); refeita quando um coração ou uma torre muda
  const g = new THREE.Group(), poe = (q, id) => { vilaPos(id, 0, 0, 0, q.position); q.rotation.y = VILA_A[id]; g.add(q); }; GUE.sig = guerraSigCena();
  poe(REINO_ARTE.fortaleza(fortN()), 'fortaleza'); if (reinosOpen()) for (const k of REINOS) poe(REINO_ARTE.praca(k.id, amz(k.id)), k.id);
  reinoTira(GUE.g); GUE.g = festaJunta(g); scene.add(GUE.g);
}
function guerraTick(dt, t, n, war) {
  if ((GUE.ver += dt) > 1) { GUE.ver = 0; if (reinosOpen()) { for (const k of REINOS) amzVe(k.id); } guerraApresenta(); }
  if (GUE.sig !== guerraSigCena()) guerraMonta(); if (GUE.g) GUE.g.visible = !war;
  if (GUE.cai) { const C = GUE.cai; C.t += dt; const k = Math.min(1, C.t / 2.2); C.g.rotation.set(k * k * 0.5, VILA_A.fortaleza, k * k * 0.35, 'YXZ'); C.g.position.y = C.y - k * k * C.h; C.g.visible = !war; if (Math.random() < dt * 20) burst3(vilaPos('fortaleza', C.x + (Math.random() - 0.5) * 8, 2 + Math.random() * 14, C.z - 4, _rq), 8, ['#c98aff', '#fff1a8', '#7fe3d4'][Math.floor(Math.random() * 3)]); if (k >= 1) { GUE.cai = null; reinoTira(C.g); } }
  cercoTick(dt, t, war); cavTick(dt, t, war);
}
function guerraApresenta() { const R = reinoS(); if (!booted || INTRO.on || !S.intro || OPEN.on || coverOpen() || H_.active || CERCO.on) return;
  if (!R.avk && reinosOpen()) { R.avk = 1; toast('Os três reinos viram os vilarejos renascer e querem ser amigos da torre! Veja em Reino Vivo.', 8000); } else if (!R.avf && fortOpen()) { R.avf = 1; toast('Com a ajuda dos reinos, o mago já pode atacar a Fortaleza Sombria, de onde vem a névoa!', 8000); } }

/* ---------- cavaleiros do Reino Rubro: uma volta em torno da muralha, uma vez por horda, quando o escudo está em perigo ---------- */
function cavTick(dt, t, war) {
  const c = amz('rubro'); if (!H_.active) { GUE.cavOk = false; if (GUE.cav) { reinoTira(GUE.cav.g); GUE.cav = null; } return; }
  if (c > 0 && !GUE.cavOk && !GUE.cav && wall > 0 && wall < wallMax() * 0.4 && H_.enemies.length) { GUE.cavOk = true; const n = 2 + c, g = reinoLote(REINO_ARTE.cavaleiro(), n); scene.add(g); GUE.cav = { g, n, t: 0, c, feito: new Set() }; SND.play('invocacao'); toast('Os cavaleiros do Reino Rubro chegaram para ajudar!', 3000); }
  const C = GUE.cav; if (!C) return; C.t += dt; const vel = 1.25, ang = C.t * vel, r = SR + 5;
  for (let i = 0; i < C.n; i++) { const a = VILA_A.rubro + ang - i * 0.13, ent = Math.max(0, 1 - C.t / 0.8), sai = Math.max(0, C.t - 5.2) * 14, rr = r + (i % 2) * 3 + ent * 26 + sai; _rd.position.set(Math.sin(a) * rr, Math.abs(Math.sin(t * 11 + i)) * 0.5, Math.cos(a) * rr); _rd.rotation.set(Math.sin(t * 11 + i) * 0.08, a - Math.PI / 2, 0); _rd.scale.setScalar(1.9); _rd.updateMatrix(); lotePoe(C.g, i, _rd.matrix); }
  lotePronto(C.g);
  for (const e of [...H_.enemies]) { if (C.feito.has(e) || e.hp <= 0) continue; const d = (((e.ang - VILA_A.rubro) % 6.2832) + 6.2832) % 6.2832; if (d <= ang) { C.feito.add(e); const p = foePos(e); if (Math.hypot(p.x, p.z) < SR + 24) { burst3(p.setY(1.5), 8, '#ff8a9a'); damage(e, shotDps() * 0.2 * C.c); } } }
  if (C.t > 6.6) { reinoTira(C.g); GUE.cav = null; }
}

/* ---------- batalha da Fortaleza Sombria: o raio do cajado acerta a torre; toque nos orbes antes que eles disparem ---------- */
const cercoVidas = () => 3 + Math.floor(amzTot() / 5);
function cercoComeca() {
  if (!THREEOK || CERCO.on || !fortOpen() || fortN() >= 5 || H_.active || GUE.cai) return; if (CYC.phase !== 'day') { toast('Espere amanhecer para atacar a fortaleza.', 2500); return; }
  const C = CERCO, s = fortN(); C.on = true; C.s = s; C.max = CERCO_N[s]; C.hp = 0; C.vmax = C.vid = cercoVidas(); C.next = 1.6; C.fim = 0; C.dano = 0; C.n = 0; REI.sig = ''; reinoFoca('fortaleza'); document.body.classList.add('cerco'); SND.play('invocacao'); renderReino(); cercoHud();
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#a04aff' }), o = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), m), an = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 6, 28), new THREE.MeshBasicMaterial({ color: '#ffffff' })), mi = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: '#1a0f2a' })); outline(o); mi.position.z = 0.85; g.add(o, an, mi); g.visible = false; scene.add(g); C.orbs.push({ g, o, an, mi, m, on: false }); }
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.22, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#7fe3d4', transparent: true, opacity: 0.9, depthWrite: false })), i = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.1, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff' })); m.add(i); m.frustumCulled = i.frustumCulled = false; scene.add(m); C.raio = m;
}
function cercoLimpa() { const C = CERCO; C.on = false; C.orbs.forEach(o => reinoTira(o.g)); C.orbs = []; C.raio = reinoTira(C.raio); document.body.classList.remove('cerco'); REI.sig = ''; cercoHud(); if (reinoVendo()) renderReino(); }
function cercoHud() { const e = $('cercoHud'), C = CERCO; e.hidden = !C.on; if (!C.on) return; const h = `${C.hp}|${C.vid}`; if (e.dataset.h === h) return; e.dataset.h = h; e.innerHTML = `<b>Torre ${C.s + 1} de 5</b><span>Proteção: ${Array.from({ length: C.vmax }, (_, i) => `<i class="cv${i < C.vid ? ' on' : ''}"></i>`).join('')}</span><div class="festbar"><i style="width:${C.hp / C.max * 100}%"></i></div><small>Toque nos orbes antes que disparem</small>`; }
function cercoTick(dt, t, war) {
  const C = CERCO; if (!C.on) return; if (war || REI.foc !== 'fortaleza') { cercoLimpa(); return; }
  const T = REINO_ARTE.TORRES[C.s], alvo = vilaPos('fortaleza', T[0], T[2] * 0.55, T[1] - T[3], _rq).clone(), a = staffTip(), L = a.distanceTo(alvo); C.raio.position.copy(a).lerp(alvo, 0.5); _rq.copy(alvo).sub(a).normalize(); C.raio.quaternion.setFromUnitVectors(_rd.up, _rq); C.pul = Math.max(0, (C.pul || 0) - dt * 3); const w = 0.8 + Math.sin(t * 34) * 0.12 + C.pul * 1.3; C.raio.scale.set(w, L, w); if (Math.random() < dt * 9) burst3(alvo, 5, '#7fe3d4');
  if (C.fim) { C.fim -= dt; if (C.fim <= 0) cercoLimpa(); return; }
  if ((C.next -= dt) <= 0) { const o = C.orbs.find(o => !o.on); C.next = CERCO_GAP[C.s] * (0.8 + Math.random() * 0.4); if (o) { C.n++; o.on = true; o.t = 0; o.ouro = C.vid < C.vmax && C.n % 9 === 0; o.duro = !o.ouro && C.s >= 1 && C.n % 5 === 0 ? 2 : 1; o.vida = CERCO_VIDA[C.s] * (o.duro > 1 ? 1.35 : 1); o.anda = C.s >= 3 && C.n % 3 === 0 ? (Math.random() < 0.5 ? -1 : 1) : 0;
      let x, y, k = 0; do { x = (Math.random() - 0.5) * 34; y = 16 + Math.random() * 19; } while (++k < 12 && C.orbs.some(q => q !== o && q.on && Math.hypot(q.x - x, q.y - y) < 9)); o.x = x; o.y = y; } }
  for (const o of C.orbs) { o.g.visible = o.on; if (!o.on) continue; o.t += dt; const k = o.t / o.vida; if (o.anda) o.x = Math.max(-18, Math.min(18, o.x + o.anda * dt * 5)); vilaPos('fortaleza', o.x, o.y + Math.sin(t * 2 + o.x) * 0.5, -21, o.g.position); o.g.lookAt(camera.position); const s = (o.duro > 1 ? 2.5 : 1.9) * Math.min(1, o.t * 6); o.o.scale.setScalar(s * (1 + (k > 0.7 ? Math.sin(t * 30) * 0.07 : 0))); o.mi.scale.setScalar(s * (o.ouro ? 0.01 : 1)); o.mi.position.z = s * 0.8; o.an.scale.setScalar(Math.max(s * 1.02, s * (2.4 - 1.4 * k))); o.m.color.set(o.ouro ? '#ffd23a' : k > 0.7 ? '#ff3a5a' : o.duro > 1 ? '#6a2ad8' : '#a04aff');
    if (k >= 1) { o.on = false; if (o.ouro) continue; C.vid--; SND.play('toque'); burst3(o.g.position, 26, '#ff3a5a'); C.dano = 1; const f = $('cercoFx'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); if (C.vid <= 0) { C.fim = 0.8; C.orbs.forEach(q => { q.on = q.g.visible = false; }); toast(`A torre resistiu. Tente de novo quando quiser!${amzTot() < 15 ? ' Mais corações de amizade dão mais proteção.' : ''}`, 5000); } } }
  cercoHud();
}
function cercoToca(x, y) { // o dedo acerta o orbe mais perto
  const C = CERCO; if (!C.on || C.fim) return; let m = null, md = 1e9; for (const o of C.orbs) { if (!o.on) continue; const p = _rq.copy(o.g.position), s = toScreen(p), sx = s.x, sy = s.y, h = Math.abs(toScreen(p.setY(p.y + 2.6)).y - sy), d = Math.hypot(sx - x, sy - y); if (d < Math.max(36, h * 1.25) && d < md) { m = o; md = d; } }
  if (!m) return; burst3(m.g.position, 14, m.ouro ? '#ffd23a' : '#c98aff'); SND.play('toque'); C.pul = 1; if (--m.duro > 0) { m.t = Math.max(0, m.t - 0.5); return; } m.on = m.g.visible = false;
  if (m.ouro) { C.vid = Math.min(C.vmax, C.vid + 1); return; } C.hp++; if (C.hp >= C.max) cercoVence(); cercoHud();
}
function cercoVence() {
  const C = CERCO, R = reinoS(), s = C.s, T = REINO_ARTE.TORRES[s]; C.fim = 2.6; C.orbs.forEach(q => { q.on = q.g.visible = false; }); R.fort = s + 1; const sh = Math.ceil(shardPer(hordesOpen() ? hordeLvl() : 1) * 30 * (s + 1)); S.shards += sh; REI.sig = '';
  const g = vilaPoe(festaJunta(REINO_ARTE.torreCaindo(s)), 'fortaleza'); vilaPos('fortaleza', T[0], 0, T[1], g.position); GUE.cai = { g, t: 0, y: g.position.y, h: T[2] + 6, x: T[0], z: T[1] }; guerraMonta();
  SND.play('vitoria'); flyGems(W / 2, H * 0.4, 'shard', 10); ringFx(vilaPos('fortaleza', 0, 2, 0), 26, s === 4 ? '#ffd36a' : '#c98aff');
  if (s === 4) { REI.fogos = { id: 'fortaleza', n: 14, t: 0 }; toast(`A Fortaleza Sombria virou a Fortaleza da Alvorada! +${fmt(sh)} Fragmentos. Prêmios em Cosméticos: Manto da Alvorada e Coroa da Alvorada. As hordas dão 10% mais Fragmentos para sempre.`, 12000); } else toast(`Torre ${s + 1} caiu! +${fmt(sh)} Fragmentos.`, 4500);
  skinCheck(); save();
}

/* ================= CARTÃO: abas Reinos e Fortaleza ================= */
const CORACAO = on => `<svg class="cor${on ? ' on' : ''}" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20C5 15 2 11 2 7a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 8-10 13Z"/></svg>`;
const verB = id => `<button class="btn small" type="button" data-rv="ver" data-id="${id}">${REI.foc === id ? 'Voltar' : 'Ver'}</button>`;
function guerraSig() { const pode = fi() + 1 >= REINO_CIRC; return REI.aba + '|' + pode + reinosOpen() + fortOpen() + fortN() + CERCO.on + (CYC.phase === 'day') + '|' + (REI.aba === 'k' ? REINOS.map(k => { const v = amzS(k.id), q = amzMissao(k.id); return [v.c, v.m, v.f, q.n, q.pode, S.mana >= amzMana(k.id), S.shards >= amzFrag(k.id)].join(); }).join('|') : ''); }
function reinosHtml() {
  if (!reinosOpen()) return `<div class="rescard"><h4>Os reinos ainda observam de longe</h4><div class="rd">Leve os três vilarejos ao <b>nível 3</b> para fazer amizade com eles.</div></div>`;
  const cir = fi() + 1 >= REINO_CIRC;
  return REINOS.map(k => { const v = amzS(k.id), q = amzMissao(k.id), cheio = v.c >= AMZ_MAX, cel = (t, ok, bt) => `<div class="amz${ok ? ' ok' : ''}"><span>${t}</span>${ok ? '<b>Feito</b>' : bt}</div>`;
    return `<div class="vila${REI.foc === k.id ? ' foco' : ''}" style="--f1:${k.cor[0]};--f2:${k.cor[1]}"><div class="vtop"><h3>${k.nome}</h3><div class="vlv" role="img" aria-label="${v.c} de ${AMZ_MAX} corações">${Array.from({ length: AMZ_MAX }, (_, i) => CORACAO(i < v.c)).join('')}</div>${verB(k.id)}</div><p>${k.ajuda(v.c)}</p>`
      + (cheio ? '<div class="vmax">Amizade completa</div>' : cel('Presente de mana', v.m, `<button class="btn small" type="button" data-rv="am" data-id="${k.id}" ${cir && S.mana >= amzMana(k.id) ? '' : 'disabled'}><span data-am="${k.id}">${cir ? priceH('mana', amzMana(k.id)) : `Círculo ${REINO_CIRC}`}</span></button>`)
        + cel('Presente de Fragmentos', v.f, `<button class="btn small" type="button" data-rv="af" data-id="${k.id}" ${cir && S.shards >= amzFrag(k.id) ? '' : 'disabled'}>${cir ? priceH('shard', amzFrag(k.id)) : `Círculo ${REINO_CIRC}`}</button>`) + cel(q.txt + (q.pode || q.ok ? '' : '<small>Ainda fechado neste Despertar</small>'), q.ok, `<b>${q.n} de ${q.q}</b>`)) + '</div>'; }).join('');
}
function fortHtml() {
  const s = fortN(), ab = fortOpen(); if (s >= 5) return `<div class="vila" style="--f1:#c99a3a;--f2:#5a3f12"><div class="vtop"><h3>Fortaleza da Alvorada</h3><div class="vlv"></div>${verB('fortaleza')}</div><p>A névoa acabou! As hordas dão 10% mais Fragmentos para sempre. O Manto da Alvorada e a Coroa da Alvorada estão em Cosméticos.</p><div class="vmax">As 5 torres foram vencidas</div></div>`;
  return `<div class="vila${REI.foc === 'fortaleza' ? ' foco' : ''}" style="--f1:#5b2f7a;--f2:#1e1230"><div class="vtop"><h3>Fortaleza Sombria</h3><div class="vlv" role="img" aria-label="${s} de 5 torres vencidas">${Array.from({ length: 5 }, (_, i) => `<i class="${i < s ? 'on' : ''}"></i>`).join('')}</div>${verB('fortaleza')}</div><p>É de onde vem a névoa. São 5 torres, uma batalha para cada.</p>`
    + (ab ? `<p>O raio do cajado ataca a torre. <b>Toque nos orbes antes que disparem</b>: cada orbe tocado enfraquece a torre, cada disparo gasta uma proteção. O orbe dourado devolve uma.</p><div class="vlin"><span>Proteções: <b>${cercoVidas()}</b> (mais 1 a cada 5 corações dos reinos)</span></div><button class="btn vbuy" type="button" data-rv="at" ${CERCO.on || CYC.phase !== 'day' ? 'disabled' : ''}>${CERCO.on ? 'Batalha em andamento' : CYC.phase !== 'day' ? 'Espere amanhecer' : `Atacar a torre ${s + 1}`}</button>` : '<div class="vped"><span>Tenha <b>3 corações com cada reino</b> para eles ajudarem no ataque.</span></div>') + '</div>';
}
