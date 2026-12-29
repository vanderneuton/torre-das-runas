/* ================= REINO VIVO (v287, pedido do Vander) =================
   Os três vilarejos do fundo fazem parte do jogo: começam na névoa, o mago os restaura com mana, eles crescem em 5 níveis,
   mandam carroças com ajuda e fazem pedidos. A ajuda é em itens e batalha, nunca em produção de mana, para não acelerar a economia.
   Nada volta atrás no Despertar. Modelos em 15-reino-modelos.js. */
const VILAS = [
  { id: 'moinho', nome: 'Vila do Moinho', cor: ['#a8642a', '#4a260e'], glow: '#ffd36a', manda: 'Refeições para a raposa e sementes para o jardim', traz: 'refeições para a raposa e sementes para o jardim', obra: 'Moinho gigante' },
  { id: 'forja', nome: 'Vila da Forja', cor: ['#3f5a94', '#1a2748'], glow: '#7fd4ff', manda: 'Fragmentos', traz: 'Fragmentos', obra: 'Grande forja' },
  { id: 'arqueiros', nome: 'Vila dos Arqueiros', cor: ['#2f7a48', '#123a22'], glow: '#9fe87a', manda: 'Flechas: os arqueiros atiram nas hordas', traz: 'flechas para os arqueiros atirarem nas hordas', obra: 'Torre de vigia' },
];
const REINO_CIRC = 8, VILA_MAX = 5;
const VILA_SEG = [300, 1800, 5400, 10800, 21600]; // preço de cada nível, em segundos de produção
const VILA_PED = [0, 0, 1, 3, 5]; // pedidos atendidos que cada nível exige
const VILA_MIN = [0, 28, 24, 20, 16, 12]; // minutos entre as carroças em cada nível
const FLECHA_MAX = 60, FLECHA_CD = 5;
const PEDIDOS = [
  { id: 'peixe', n: 3, txt: 'Pesque 3 peixes no lago', val: () => Object.values(S.fish || {}).reduce((a, b) => a + (b || 0), 0), ok: () => pondOpen() },
  { id: 'planta', n: 3, txt: 'Colha 3 plantas do jardim', val: () => (S.garden && S.garden.harv) || 0, ok: () => gardenOpen() },
  { id: 'horda', n: 25, txt: 'Derrote 25 inimigos nas hordas', val: () => S.kills || 0, ok: () => hordesOpen() },
  { id: 'cometa', n: 2, txt: 'Pegue 2 cometas', val: () => S.cometsCaught || 0, ok: () => true },
  { id: 'raposa', n: 3, txt: 'Dê 3 refeições para a raposa', val: () => (S.pet && S.pet.fed) || 0, ok: () => true },
  { id: 'bau', n: 1, txt: 'Abra 1 baú que aparecer no castelo', val: () => (S.chests && S.chests.n) || 0, ok: () => true },
];
const vilaDe = id => VILAS.find(v => v.id === id);
function reinoS() { const R = S.reino || (S.reino = {}); if (!R.v) R.v = {}; for (const V of VILAS) if (!R.v[V.id]) R.v[V.id] = { lv: 0, n: 0, t: 0, ped: null, pn: 0, pc: 0 }; if (!Number.isFinite(R.fl)) R.fl = 0; if (!Number.isFinite(R.sem)) R.sem = 0; return R; }
const vilaS = id => reinoS().v[id];
const reinoOpen = () => fi() + 1 >= REINO_CIRC || VILAS.some(v => vilaS(v.id).lv > 0);
const cargaMax = lv => lv >= VILA_MAX ? 4 : 3;
const vilaCusto = id => Math.max(1000, (mps() + mpc()) * (VILA_SEG[vilaS(id).lv] || 0));
// o que falta para melhorar: '' = pode comprar (se tiver mana)
function vilaFalta(id) { const v = vilaS(id); if (v.lv >= VILA_MAX) return 'max'; if (fi() + 1 < REINO_CIRC) return `Abre no Círculo Estelar ${REINO_CIRC}`; const f = VILA_PED[v.lv] - v.pc; return f > 0 ? `Atenda mais ${f} pedido${f > 1 ? 's' : ''}` : ''; }

/* ---------- carroças e pedidos (contam também com o jogo fechado) ---------- */
function reinoConta() {
  const now = Date.now();
  for (const V of VILAS) { const v = vilaS(V.id); if (v.lv < 1) continue;
    const ms = VILA_MIN[v.lv] * 60000, mx = cargaMax(v.lv); if (!v.t || v.t > now) v.t = now;
    if (v.n >= mx) v.t = now; else { const k = Math.floor((now - v.t) / ms); if (k > 0) { v.n = Math.min(mx, v.n + k); v.t = v.n >= mx ? now : v.t + k * ms; } }
    if (!v.ped && now >= (v.pn || 0)) vilaPede(V.id);
    if (v.ped) { const P = PEDIDOS.find(p => p.id === v.ped.id); if (!P) v.ped = null; else if (P.val() < v.ped.b) v.ped.b = P.val(); } }
}
function vilaPede(id, menos) { const v = vilaS(id), usados = VILAS.map(o => (vilaS(o.id).ped || {}).id), L = PEDIDOS.filter(p => p.ok() && p.id !== menos), l2 = L.filter(p => !usados.includes(p.id)), P = (l2.length ? l2 : L)[Math.floor(Math.random() * (l2.length || L.length))]; if (P) v.ped = { id: P.id, b: P.val() }; }
function pedidoProg(id) { const v = vilaS(id); if (!v.ped) return null; const P = PEDIDOS.find(p => p.id === v.ped.id); if (!P) return null; const n = Math.max(0, Math.min(P.n, P.val() - v.ped.b)); return { P, n, ok: n >= P.n, pode: P.ok() }; }
const reinoAviso = () => reinoOpen() && VILAS.some(V => { const v = vilaS(V.id), p = pedidoProg(V.id); return v.n > 0 || (p && p.ok); });

/* ---------- receber a carga ---------- */
function vilaCarga(id, q) { // devolve os textos do que chegou
  const v = vilaS(id), R = reinoS(), out = [];
  if (id === 'moinho') { const quer = q * (1 + Math.floor(v.lv / 3)), P = S.pet, cabe = Math.max(0, petMax() - (P.meals || 0)), m = Math.min(quer, cabe); P.meals = (P.meals || 0) + m; if (m) out.push(`+${m} ${m > 1 ? 'refeições' : 'refeição'}`); if (quer > m) { const x = (quer - m) * (12 + 2 * petLv()); petXp(x); out.push(`+${fmt(x)} xp para a raposa`); }
    if (gardenOpen()) { const mx = 3 + v.lv, s = Math.min(q, Math.max(0, mx - R.sem)); R.sem += s; if (s) out.push(`+${s} semente${s > 1 ? 's' : ''} grátis`); GARV.sig = ''; } }
  if (id === 'forja') { const sh = Math.ceil((hordesOpen() ? shardPer(hordeLvl()) : 2) * (3 + 2 * v.lv) * q); S.shards += sh; out.push(`+${fmt(sh)} Fragmentos`); }
  if (id === 'arqueiros') { const f = Math.min((8 + 2 * v.lv) * q, FLECHA_MAX - R.fl); R.fl += Math.max(0, f); out.push(f > 0 ? `+${f} flechas` : 'Aljava cheia'); }
  R.tot = (R.tot || 0) + q; return out;
}
function vilaRecebe(id, x, y) {
  const v = vilaS(id); if (v.n < 1) return false; const q = v.n; v.n = 0; if (q >= cargaMax(v.lv)) v.t = Date.now(); const L = vilaCarga(id, q), V = vilaDe(id); SND.play('compra'); REI.sig = '';
  const C = REI.car[id]; if (C && C.g && THREEOK) { const p = C.g.position.clone().setY(C.g.position.y + 2.5); burst3(p, 24, V.glow); for (let i = 0; i < 3; i++) setTimeout(() => manaShot(staffTip(), { from: p, color: V.glow, size: 1.6, dur: 0.7, arc: 6 }), i * 120); if (C.g.visible) C.st = 'sai', C.t = 0; if (x === undefined) { const s = toScreen(p); x = s.x; y = s.y; if (_v.z > 1 || x < 0 || x > W || y < 0 || y > H) { x = W / 2; y = H * 0.4; } } }
  L.forEach((t, i) => floatText(t, x || W / 2, (y || H * 0.4) - 20 - i * 24, i ? '#ffffff' : V.glow)); if (id === 'forja') flyGems(x || W / 2, y || H * 0.4, 'shard', 8); return true;
}
function vilaEntrega(id) { // pedido cumprido: carga dupla e um passo a mais para o próximo nível
  const p = pedidoProg(id); if (!p || !p.ok) return; const v = vilaS(id), V = vilaDe(id); v.ped = null; v.pn = Date.now() + 15 * 60000; v.pc++; const L = vilaCarga(id, 2); SND.play('reliquia'); REI.sig = ''; renderReino();
  toast(`${V.nome} agradece: ${L.join(' e ')}.`, 4500); if (THREEOK) REI.fogos = { id, n: 5, t: 0 };
}
function vilaTroca(id) { const v = vilaS(id); if (!v.ped || (v.tr || 0) > Date.now()) return; v.tr = Date.now() + 10 * 60000; vilaPede(id, v.ped.id); REI.sig = ''; renderReino(); }

/* ---------- restaurar e crescer ---------- */
function vilaMelhora(id) {
  const v = vilaS(id), c = vilaCusto(id); if (vilaFalta(id) || S.mana < c || H_.active) return; S.mana -= c; v.lv++; const lv = v.lv, V = vilaDe(id);
  if (lv === 1) { v.t = Date.now(); v.n = 1; v.pn = Date.now() + 20000; } REI.sig = ''; SND.play('melhoria'); reinoFoca(id); reinoObra(id, lv); renderReino(); save();
  if (lv === 1) toast(`${V.nome} voltou à vida! As carroças vão trazer: ${V.manda.toLowerCase()}.`, 6500); else if (lv === VILA_MAX) toast(`${V.nome} está completa! ${V.obra} de pé.`, 6000);
}

/* ================= CENA ================= */
const REI = { sig: '', aba: 'v', v: {}, car: {}, foc: '', fk: 0, yaw0: 0, pit0: 0, zoom0: 1, look: null, cam: null, raio: null, puf: null, gen: {}, fl: [], flT: 0, fogos: null, acc: 0, pronto: false };
const _rq = THREEOK ? new THREE.Vector3() : null, _rd = THREEOK ? new THREE.Object3D() : null;
const VILA_A = { moinho: 1.6, forja: 3.75, arqueiros: 4.9, rubro: 0.7, azul: 2.55, elfica: 4.15, fortaleza: 5.45 }, VILA_R = { rubro: 136, azul: 150, elfica: 135, fortaleza: 200 };
const LUG_Y = { rubro: landH(165) + 0.9, azul: landH(190) + 10.7, elfica: landH(178) + 0.9 }; // as praças ficam num terraço na altura do castelo
function vilaPos(id, x = 0, y = 0, z = 0, out = new THREE.Vector3()) { const a = VILA_A[id], c = Math.cos(a), s = Math.sin(a); const R = VILA_R[id] || 128, h = LUG_Y[id] ?? (LUG_Y[id] = terrY(s * R, c * R) + (id === 'fortaleza' ? 9.8 : 0.9)); return out.set(s * R + x * c + z * s, h + y, c * R - x * s + z * c); }
function reinoTira(o) { if (o) { scene.remove(o); disposeTree(o); } return null; }
function vilaPoe(g, id) { vilaPos(id, 0, 0, 0, g.position); g.rotation.y = VILA_A[id]; scene.add(g); return g; }
function vilaMonta(id) { // desenha o vilarejo no nível de agora
  const lv = vilaS(id).lv, X = REI.v[id] || (REI.v[id] = {}); reinoTira(X.g); (X.mov || []).forEach(m => reinoTira(m.g)); X.lv = lv; X.g = vilaPoe(festaJunta(REINO_ARTE.vila(id, 0, lv)), id); X.mov = [];
  for (const m of REINO_ARTE.partes(id, lv)) { const g = festaJunta(m.raw); g.scale.setScalar(m.k); vilaPos(id, ...m.p, g.position); g.rotation.set(0, VILA_A[id], 0, 'YXZ'); scene.add(g); X.mov.push({ g, tipo: m.tipo, sp: m.sp, ph: 0 }); }
}
function reinoObra(id, lv) { // o raio sai do cajado, a névoa some e as peças novas surgem por magia
  if (!THREEOK || !REI.pronto) return; const X = REI.v[id];
  if (X.novo) { reinoTira(X.novo); X.novo = null; vilaMonta(id); X.lv = lv - 1; }
  REI.raio = reinoTira(REI.raio); const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: vilaDe(id).glow, transparent: true, opacity: 0.9, depthWrite: false })), i = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff' })); m.add(i); m.frustumCulled = i.frustumCulled = false; scene.add(m); REI.raio = m; m.userData = { id, t: 0, lv };
  if (!MIDLE.kind) { MIDLE.kind = 'twirl'; MIDLE.k = 0; MIDLE.dur = 1.6; MIDLE.fired = false; }
}
function reinoSurge(id, lv) {
  const X = REI.v[id], p = vilaPos(id, 0, 2, 0); burst3(p, 60, vilaDe(id).glow); ringFx(vilaPos(id, 0, 0.6, 0), 16, vilaDe(id).glow); SND.play('invocacao', true); X.k0 = X.lv === 0 ? 0 : 1;
  if (lv === 1) { vilaMonta(id); X.sobe = { g: X.g, t: 0 }; X.g.scale.y = 0.01; } // do apagado ao vivo: o vilarejo inteiro surge
  else { const g = X.novo = vilaPoe(festaJunta(REINO_ARTE.vila(id, lv - 1, lv)), id); g.scale.y = 0.01; X.sobe = { g, t: 0, junta: true }; }
}
function reinoIcone(id) { // balão com o desenho da carga, em cima da carroça
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#05060c'; g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(48, 42, 36, 0.9, Math.PI * 2 + 0.6 - 0.35 + 0.9 - 0.9); g.lineTo(48, 92); g.closePath(); g.fill(); g.stroke();
  const pt = (L, cor) => { g.beginPath(); L.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.fillStyle = cor; g.fill(); g.lineWidth = 4; g.stroke(); };
  if (id === 'moinho') { pt([[40, 34], [58, 34], [49, 66]], '#f08a2a'); pt([[38, 32], [34, 16], [46, 24], [49, 12], [53, 24], [64, 16], [60, 32]], '#5fbf4a'); }
  if (id === 'forja') { pt([[48, 14], [66, 38], [48, 66], [30, 38]], '#ff6f9a'); pt([[48, 14], [56, 38], [48, 66], [40, 38]], '#ffb0c8'); }
  if (id === 'arqueiros') { g.lineWidth = 12; g.beginPath(); g.moveTo(30, 60); g.lineTo(58, 30); g.stroke(); g.lineWidth = 5; g.strokeStyle = '#c89a62'; g.stroke(); g.strokeStyle = '#05060c'; pt([[68, 18], [64, 40], [46, 22]], '#b8c2d4'); pt([[36, 54], [24, 52], [22, 68], [38, 66]], '#e8453c'); }
  const t = new THREE.CanvasTexture(c); t.userData.keep = true; const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }); m.userData.keep = true; const s = new THREE.Sprite(m); s.renderOrder = 6; return s;
}
function reinoInicia() {
  REI.look = new THREE.Vector3(); REI.cam = new THREE.Vector3();
  for (const V of VILAS) vilaMonta(V.id);
  const fm = std('#7a6f92'); fm.userData.keep = true; const P = REI.puf = new THREE.InstancedMesh(blenderGeo('nuv_b', ['#ffffff']), fm, 42); P.frustumCulled = false; outline(P); scene.add(P); // nuvens de névoa sobre os vilarejos apagados
  REI.pronto = true;
}
function reinoGente(id) { // moradores andando: só existem quando a câmera está perto
  if (REI.gen.id === id) return; if (REI.gen.g) reinoTira(REI.gen.g); REI.gen = { id }; if (!id || vilaS(id).lv < 1) return;
  const n = 2 + vilaS(id).lv * 2, g = reinoLote(REINO_ARTE.morador(id), n);
  scene.add(g); REI.gen = { id, g, n, lv: vilaS(id).lv, p: Array.from({ length: n }, (_, i) => ({ a: i * 2.4, r: 3.2 + (i * 1.7) % 5.5, s: (i % 2 ? 1 : -1) * (0.12 + (i % 3) * 0.05) })) };
}
function reinoFoca(id) { if (!THREEOK || H_.active) return; if (!REI.foc) { REI.yaw0 = camYaw; REI.pit0 = camPitch; REI.zoom0 = camZoomT; } REI.foc = id; REI.sig = ''; renderReino(); }
function reinoSolta() { if (!REI.foc) return; REI.foc = ''; camYaw = REI.yaw0; camPitch = REI.pit0; camZoomT = REI.zoom0; REI.sig = ''; const b = $('reinoVoltar'); if (b) b.hidden = true; if (CV.lib === 'reino') renderReino(); }
const reinoVendo = () => curTab === 'lib' && CV.lib === 'reino';
// câmera perto do vilarejo escolhido (chamado de updateWorld, depois da câmera normal)
function reinoCamera(dt, A, L, aspect) {
  const alvo = REI.foc && !H_.active ? 1 : 0; REI.fk += (alvo - REI.fk) * Math.min(1, dt * 2.6); if (REI.fk < 0.002 || !REI.cam) { REI.fk = Math.max(0, alvo ? REI.fk : 0); return; }
  if (REI.foc) { const id = REI.foc, vi = VILAS.some(v => v.id === id), fo = id === 'fortaleza', dy = CERCO.on ? 0 : Math.max(-1, Math.min(1, camYaw - REI.yaw0)), dp = Math.max(-0.25, Math.min(0.4, camPitch - REI.pit0)); let d = Math.max(47, fo ? 36 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) : 0, Math.min(fo ? 150 : 92, (fo ? 44 : vi && vilaS(id).lv >= 5 ? 33 : vi ? 28 : 24) / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect))) * Math.min(1.25, Math.max(0.6, camZoom / REI.zoom0)); const el = (fo ? 0.24 : vi ? 0.5 : 0.36) + dp; lastDrag = Date.now();
    vilaPos(id, -Math.sin(dy) * d * Math.cos(el), 5 + d * Math.sin(el), -Math.cos(dy) * d * Math.cos(el) + 1, REI.cam); vilaPos(id, 0, fo ? 21 : !vi ? 8 : vilaS(id).lv >= 5 ? 6.5 : 3, 1, REI.look); }
  const k = REI.fk * REI.fk * (3 - 2 * REI.fk); A.lerp(REI.cam, k); L.lerp(REI.look, k);
}
function reinoTick(dt, t, n, war) {
  if (!THREEOK) return; const R = REI; if (!R.pronto) reinoInicia(); if ((R.acc += dt) > 1) { R.acc = 0; reinoConta(); reinoApresenta(); }
  if (R.foc && (war || !reinoVendo() || INTRO.on)) reinoSolta();
  { const b = $('reinoVoltar'); if (b && b.hidden === !!R.foc) b.hidden = !R.foc; }
  for (const V of VILAS) { const X = R.v[V.id]; if (!X.sobe && !R.raio && X.lv !== vilaS(V.id).lv) vilaMonta(V.id); // save trocado (cópia de segurança)
    X.g.visible = !war; for (const m of X.mov) { m.g.visible = !war && !(X.sobe && !X.sobe.junta); m.ph += dt * (m.sp || 1); if (m.tipo === 'pas') m.g.rotation.z = m.ph; else if (m.tipo === 'martelo') { const c = (t * 0.55) % 1, a = c < 0.7 ? c / 0.7 : 1 - (c - 0.7) / 0.12; m.g.rotation.z = c > 0.82 ? 1.5 : 1.5 - 1.35 * Math.max(0, a); if (c > 0.82 && !m.b) { m.b = 1; if (R.foc === V.id) burst3(vilaPos(V.id, 0, 3.4, 1.6, _rq), 10, '#ffd36a'); } if (c < 0.5) m.b = 0; } else m.g.rotation.y = VILA_A[V.id] + Math.sin(t * 2.2) * 0.25; }
    if (X.sobe) { const s = X.sobe; s.t += dt; const k = Math.min(1, s.t / 1.3); s.g.scale.y = Math.max(0.01, 1 - Math.pow(1 - k, 3) * Math.cos(k * 9)); if (Math.random() < dt * 14) burst3(vilaPos(V.id, (Math.random() - 0.5) * 28, 1 + Math.random() * 4, (Math.random() - 0.5) * 22, _rq), 5, V.glow); if (k >= 1) { X.sobe = null; s.g.scale.y = 1; if (s.junta) { X.novo = reinoTira(X.novo); vilaMonta(V.id); } REI.gen.lv = -1; } } }
  if (R.raio) { const m = R.raio, u = m.userData; u.t += dt; const a = staffTip(), b = vilaPos(u.id, 0, 3, 0), k = Math.min(1, u.t / 0.35), L = a.distanceTo(b) * k; m.position.copy(a).lerp(b, k / 2); _rq.copy(b).sub(a).normalize(); m.quaternion.setFromUnitVectors(_rd.up, _rq); const w = 1.1 * (1 + Math.sin(t * 40) * 0.2) * (u.t > 1.1 ? Math.max(0.01, 1 - (u.t - 1.1) / 0.4) : 1); m.scale.set(w, L, w); m.visible = !war; if (u.t > 0.35 && !u.ok) { u.ok = true; reinoSurge(u.id, u.lv); } if (u.t > 1.5) R.raio = reinoTira(m); }
  { let i = 0; for (const V of VILAS) { const X = R.v[V.id], ap = X.lv === 0; X.nev = X.nev === undefined ? (ap ? 1 : 0) : X.nev + ((ap ? 1 : 0) - X.nev) * Math.min(1, dt * 2.2); // névoa
      if (X.nev > 0.02) for (let j = 0; j < 14; j++) { const a = j * 2.399 + t * 0.03, r = 5 + (j * 3.7) % 15; vilaPos(V.id, Math.sin(a) * r, 1.4 + (j % 3) * 1.5 + Math.sin(t * 0.5 + j) * 0.5, Math.cos(a) * r, _rd.position); _rd.rotation.set(0, j, 0); const s = (1.7 + (j % 4) * 0.7) * X.nev; _rd.scale.set(s * 1.7, s * 1.3, s * 1.7); _rd.updateMatrix(); R.puf.setMatrixAt(i++, _rd.matrix); } }
    R.puf.count = i; R.puf.children.forEach(h => h.count = i); R.puf.visible = i > 0 && !war; if (i) R.puf.instanceMatrix.needsUpdate = true; }
  { const id = R.foc && !war && VILAS.some(v => v.id === R.foc) ? R.foc : R.fk > 0.05 && !R.foc ? R.gen.id || '' : ''; if (R.gen.lv === -1) R.gen.id = '?'; reinoGente(id); const G = R.gen; if (G.g) { G.p.forEach((q, i) => { const a = q.a + t * q.s, r = q.r * (1 + 0.15 * Math.sin(t * 0.4 + i)); vilaPos(id, Math.sin(a) * r * 1.1, 0.15 + Math.abs(Math.sin(t * 6 + i)) * 0.18, -4 - Math.cos(a) * r * 0.75, _rd.position); _rd.rotation.set(0, VILA_A[id] - a - (q.s > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI, 0); _rd.scale.setScalar(0.95); _rd.updateMatrix(); lotePoe(G.g, i, _rd.matrix); }); lotePronto(G.g); } }
  if (R.fogos) { const f = R.fogos; if ((f.t -= dt) <= 0) { f.t = 0.22; const p = R.foc === f.id ? vilaPos(f.id, (Math.random() - 0.5) * 18, 12 + Math.random() * 6, 2, _rq) : _rq.set((Math.random() - 0.5) * 8, TH + 6 + Math.random() * 4, (Math.random() - 0.5) * 8); burst3(p, 26, ['#ffd36a', '#ff7ab0', '#7fe3d4', '#8fe39a'][f.n % 4]); if (--f.n <= 0) R.fogos = null; } }
  carroTick(dt, t, n, war); guerraTick(dt, t, n, war);
}
// onde a carroça para: no vão entre as duas torres da muralha mais perto da estrada do vilarejo, para nenhuma torre tampar o cavalo
function carroVaga(a) {
  const D = CASTLE.torres.map(b => Math.atan2(Math.sin(b - a), Math.cos(b - a))), dir = Math.min(...D.filter(d => d > 0)), esq = Math.max(...D.filter(d => d <= 0));
  return isFinite(dir) && isFinite(esq) ? (dir + esq) / 2 : 0;
}
/* carroça: sai da floresta, vem até a muralha do lado do seu vilarejo e espera o toque; depois volta para casa */
function carroTick(dt, t, n, war) {
  for (const V of VILAS) { const v = vilaS(V.id), C = REI.car[V.id] || (REI.car[V.id] = { g: null, st: 'fora', t: 0 }), a = VILA_A[V.id];
    if (C.st === 'fora') { if (v.n > 0 && !war && !REI.raio) { if (!C.g) { const s = reinoIcone(V.id); C.g = REINO_ARTE.puxa(V.id); C.d = C.v = C.vira = 0; C.ic = s; C.g.add(s); scene.add(C.g); } C.st = 'vem'; C.t = 0; } else { if (C.g) C.g.visible = false; continue; } }
    if (C.tor !== CASTLE.torres) { C.tor = CASTLE.torres; C.vao = carroVaga(a); } // só refaz a conta quando a muralha muda
    C.t += dt; if (v.n < 1 && C.st !== 'sai') { C.st = 'sai'; C.t = 0; } const r0 = FOREST_R - 1, r1 = CASTLE.R + 11.5, dur = 11;
    let k = C.st === 'vem' ? Math.min(1, C.t / dur) : C.st === 'sai' ? 1 - Math.min(1, C.t / dur) : 1; if (C.st === 'vem' && k >= 1) C.st = 'para'; if (C.st === 'sai' && k <= 0) { C.st = 'fora'; C.g.visible = false; continue; }
    const e = k * k * (3 - 2 * k), r = r0 + (r1 - r0) * e, w = a + Math.sin(e * 5) * 0.05 * (1 - e) + C.vao * e, anda = C.st !== 'para'; C.g.visible = !war;
    C.v += ((anda ? 1 : 0) - C.v) * Math.min(1, dt * 5); if (anda) C.d += Math.abs(r - (C.r ?? r)) / 1.8; C.r = r; C.g.userData.anda(C.d, t, C.v);
    C.g.position.set(Math.sin(w) * r, 0.1 + C.v * Math.abs(Math.sin(C.d * 2.1)) * 0.1, Math.cos(w) * r); if (C.st === 'vem' && C.t <= dt) C.vira = 0; const alvo = C.st === 'sai' ? Math.PI : C.st === 'para' ? 1.05 : 0; C.vira += Math.max(-dt * 2, Math.min(dt * 2, alvo - C.vira)); // parada, fica meio de lado: da torre dá para ver o cavalo e a carga
    C.g.rotation.set(0, w + C.vira, C.v * Math.sin(C.d * 2.1) * 0.02); C.g.scale.setScalar(1.8 * Math.min(1, 0.05 + k * 12));
    C.ic.visible = C.st === 'para' || C.st === 'vem'; C.ic.position.set(0, 5.9 + Math.sin(t * 2.6) * 0.3, 0.5); C.ic.scale.setScalar(2.9); }
}
function reinoHit(x, y) {
  if (!THREEOK || !REI.pronto) return false;
  if (REI.foc) { if (REI.foc === 'fortaleza') { cercoToca(x, y); return true; } const v = vilaS(REI.foc); if (v && v.lv > 0) burst3(vilaPos(REI.foc, (Math.random() - 0.5) * 12, 4, -4), 10, vilaDe(REI.foc).glow); return true; } // perto do vilarejo, o toque não canaliza mana na torre
  for (const V of VILAS) { const C = REI.car[V.id]; if (!C || !C.g || !C.g.visible || C.st === 'sai' || vilaS(V.id).n < 1) continue; const p = _rq.copy(C.g.position), s = toScreen(p.setY(p.y + 4)); if (_v.z > 1) continue; const h = Math.abs(toScreen(p.setY(p.y + 6)).y - s.y);
    if (Math.hypot(s.x - x, s.y - y) < Math.max(34, h) && festaVe(C.g.position)) return vilaRecebe(V.id, x, y); }
  if (!reinoOpen()) return false;
  if (FEST.itens.some(i => { if (!i.on || !i.g.visible) return false; const s = toScreen(i.g.position); return _v.z <= 1 && Math.hypot(s.x - x, s.y - y) < 130; })) return false; // errou por pouco o enfeite da festa: não leva a câmera para o vilarejo
  { const ag = performance.now(), u = REI.tap || 0; REI.tap = ag; if (ag - u < 1500) return false; } // no meio de uma sequência de toques na torre, a câmera não sai do lugar
  for (const V of [...VILAS, ...REINOS, { id: 'fortaleza' }]) { const fo = V.id === 'fortaleza', p = vilaPos(V.id, 0, fo ? 18 : 4, 0), s = toScreen(p); if (_v.z > 1) continue; const h = Math.abs(toScreen(vilaPos(V.id, 13, 4, 0)).x - s.x) + 8, ht = Math.abs(toScreen(vilaPos(V.id, 0, fo ? 40 : 14, 0)).y - s.y); if (Math.abs(s.x - x) < Math.max(26, h) && Math.abs(s.y - y) < Math.max(18, ht) && festaVe(p)) { reinoAbre(V.id); return true; } }
  return false;
}
function reinoAbre(id) { REI.aba = id === 'fortaleza' ? 'f' : REINOS.some(k => k.id === id) ? 'k' : 'v'; const b = document.querySelector('.tabs button[data-tab="lib"]'); if (curTab !== 'lib' && b) b.click(); cardOpen('lib', 'reino'); reinoFoca(id); const f = $('reinoBox').querySelector('.foco'); if (f) f.scrollIntoView({ block: 'nearest' }); }
function reinoApresenta() { const R = reinoS(); if (R.av || !booted || INTRO.on || !S.intro || OPEN.on || coverOpen() || H_.active || fi() + 1 < REINO_CIRC) return; R.av = 1; toast('Três vilarejos sumiram na névoa em volta da torre. O mago já pode restaurá-los! Veja em Atividades, no cartão Reino Vivo.', 9000); }

/* ---------- arqueiros na horda: rajadas de flechas por cima da floresta, enquanto houver flecha guardada ---------- */
const _rf = THREEOK ? new THREE.Vector3() : null;
function reinoHorda(dt) {
  const R = reinoS(), lv = vilaS('arqueiros').lv, F = REI.fl;
  if (H_.active && lv > 0 && R.fl > 0 && H_.enemies.length && (REI.flT -= dt) <= 0) { REI.flT = FLECHA_CD; const L = H_.enemies.filter(e => e.hp > 0).sort((a, b) => a.d - b.d), q = Math.min(2 + lv, R.fl), dmg = shotDps() * 0.03 * lv * FLECHA_CD / q; R.fl -= q;
    for (let i = 0; i < q && L.length; i++) { const e = L[i % L.length], a = VILA_A.arqueiros + (i - q / 2) * 0.06, b = { e, dmg, t: -0.09 * i, dur: 1.1 }; if (THREEOK) { b.de = new THREE.Vector3(Math.sin(a) * 88, 16, Math.cos(a) * 88); b.m = projMesh('flecha'); b.m.scale.setScalar(2.1); b.m.visible = false; boltLayer.add(b.m); } F.push(b); } }
  if (!H_.active) { if (F.length) { F.forEach(b => b.m && projSolta(b.m)); F.length = 0; } REI.flT = 2; return; }
  for (let i = F.length - 1; i >= 0; i--) { const b = F[i]; b.t += dt; const k = Math.max(0, Math.min(1, b.t / b.dur)); if (b.e.hp <= 0 && k < 0.8) { const o = H_.enemies.find(e => e.hp > 0); if (o) b.e = o; }
    if (b.m) { b.m.visible = b.t > 0; const p = foePos(b.e, _rf).setY(1.2); b.m.position.lerpVectors(b.de, p, k); b.m.position.y += Math.sin(k * Math.PI) * 14; const k2 = Math.min(1, k + 0.03); _rq.lerpVectors(b.de, p, k2); _rq.y += Math.sin(k2 * Math.PI) * 14; if (k < 0.97) b.m.lookAt(_rq); }
    if (k >= 1) { if (b.m) { projSolta(b.m); burst3(foePos(b.e).setY(1.2), 6, '#d8ff9a'); } F.splice(i, 1); if (b.e.hp > 0) damage(b.e, b.dmg); } }
}

/* ================= CARTÃO EM ATIVIDADES ================= */
const RSEG = s => s < 3600 ? `${Math.round(s / 60)} min` : `${nfmt(s / 3600, 1)} h`;
function renderReino() {
  const B = $('reinoBox'); if (!B) return; const R = reinoS(), aberto = reinoOpen(), now = Date.now();
  const sig = guerraSig() + REI.foc + aberto + R.fl + '|' + R.sem + '|' + H_.active + '|' + VILAS.map(V => { const v = vilaS(V.id), p = pedidoProg(V.id); return [v.lv, v.n, v.pc, p && p.P.id + p.n + p.pode, vilaFalta(V.id), S.mana >= vilaCusto(V.id), (v.tr || 0) > now].join(); }).join('|');
  if (sig !== REI.sig) { REI.sig = sig;
    const abas = `<div class="avabas" role="tablist">${[['v', 'Vilarejos'], ['k', 'Reinos'], ['f', 'Fortaleza']].map(([k, n]) => `<button class="btn${REI.aba === k ? ' on' : ''}" type="button" role="tab" aria-selected="${REI.aba === k}" data-rv="aba" data-id="${k}">${n}</button>`).join('')}</div>`;
    B.innerHTML = abas + (REI.aba === 'k' ? reinosHtml() : REI.aba === 'f' ? fortHtml() : (aberto ? '' : `<div class="avaviso"><h3>Vilarejos na névoa</h3><p>O mago aprende a restaurá-los no Círculo Estelar ${REINO_CIRC}.</p></div>`) + VILAS.map(V => vilaHtml(V, now)).join('')); }
  for (const k of REINOS) { const e = B.querySelector(`[data-am="${k.id}"]`); if (e && fi() + 1 >= REINO_CIRC) { const h = fmt(amzMana(k.id)); if (e.dataset.k !== h) { e.dataset.k = h; e.innerHTML = priceH('mana', amzMana(k.id)); } } }
  for (const V of VILAS) { const v = vilaS(V.id), e = B.querySelector(`[data-vt="${V.id}"]`), q = B.querySelector(`[data-vp="${V.id}"]`), c = B.querySelector(`[data-vc="${V.id}"]`);
    atTexto(e, v.n >= cargaMax(v.lv) ? 'A estrada está cheia' : `Próxima carroça em ${atTempo(Math.max(1, (v.t + VILA_MIN[v.lv] * 60000 - now) / 1000))}`); atTexto(q, `Próximo pedido em ${atTempo(Math.max(1, ((v.pn || 0) - now) / 1000))}`);
    if (c) { const k = fmt(vilaCusto(V.id)); if (c.dataset.k !== k) { c.dataset.k = k; c.innerHTML = priceH('mana', vilaCusto(V.id)); } } }
}
// cartão grande do Reino Vivo: foto do lugar como ele está no mapa, nome, medidor e o botão Ver
const reinoCarta = (id, foto, cor, nome, medidor, meio, cinza) => `<div class="trcard avilha${REI.foc === id ? ' foco' : ''}${cinza ? ' cinza' : ''}" style="--p1:${cor}"><div class="plc">${atFoto(foto)}<button class="btn sec" type="button" data-rv="ver" data-id="${id}">${REI.foc === id ? 'Voltar' : 'Ver no mapa'}</button></div><div class="cx"><div class="ave"><h3>${nome}</h3>${medidor}</div>${meio}</div></div>`;
const reinoNivel = (n, max, fala) => `<span class="avniv" role="img" aria-label="${fala}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
function vilaHtml(V, now) {
  const R = reinoS(), v = vilaS(V.id), p = pedidoProg(V.id), f = vilaFalta(V.id), pode = !f && S.mana >= vilaCusto(V.id) && !H_.active;
  const guarda = V.id === 'arqueiros' && v.lv ? `<p class="avlin"><span>Flechas guardadas</span><b>${R.fl} de ${FLECHA_MAX}</b></p>` : V.id === 'moinho' && R.sem ? `<p class="avlin"><span>Sementes grátis</span><b>${R.sem}</b></p>` : '';
  return reinoCarta(V.id, `vila.${V.id}.${v.lv}`, V.cor[0], V.nome, reinoNivel(v.lv, VILA_MAX, `Nível ${v.lv} de ${VILA_MAX}`), `<p>${v.lv ? 'Manda' : 'Está na névoa. Restaurada, manda'} ${V.traz}.</p>`
    + (v.lv ? `<div class="avlin${v.n ? ' ok' : ''}"><span>${v.n ? `<b>${v.n} carroça${v.n > 1 ? 's' : ''} na porta</b>` : ''}<small data-vt="${V.id}"></small></span>${v.n ? `<button class="btn" type="button" data-rv="rec" data-id="${V.id}">Receber</button>` : ''}</div>${guarda}`
      + (p ? `<div class="avlin${p.ok ? ' ok' : ''}"><span><b>Pedido: ${p.P.txt[0].toLowerCase() + p.P.txt.slice(1)}</b><small>${p.pode || p.ok ? `${p.n} de ${p.P.n}` : 'Ainda fechado neste Despertar'}, paga 2 cargas</small></span>${p.ok ? `<button class="btn" type="button" data-rv="ent" data-id="${V.id}">Entregar</button>` : `<button class="btn sec" type="button" data-rv="tro" data-id="${V.id}" ${(v.tr || 0) > now ? 'disabled' : ''}>Trocar</button>`}</div>` : `<div class="avlin"><small data-vp="${V.id}"></small></div>`) : '')
    + (v.lv >= VILA_MAX ? `<span class="selo">Completa: ${V.obra.toLowerCase()} de pé</span>` : `<button class="btn" type="button" data-rv="up" data-id="${V.id}" ${pode ? '' : 'disabled'}>${f ? f : `${v.lv ? `Crescer ao nível ${v.lv + 1}` : 'Restaurar'} <span data-vc="${V.id}">${priceH('mana', vilaCusto(V.id))}</span>`}</button>`), !v.lv);
}
$('reinoBox').addEventListener('click', e => { const b = e.target.closest('[data-rv]'); if (!b || b.disabled) return; const id = b.dataset.id, a = b.dataset.rv;
  if (a === 'ver') { if (REI.foc === id) reinoSolta(); else if (H_.active) toast('Termine a horda primeiro.', 2500); else reinoFoca(id); }
  if (a === 'aba') { REI.aba = id; REI.sig = ''; if (REI.foc) reinoSolta(); renderReino(); } if (a === 'am') amzDa(id, 'm'); if (a === 'af') amzDa(id, 'f'); if (a === 'at') cercoComeca();
  if (a === 'up') vilaMelhora(id); if (a === 'ent') vilaEntrega(id); if (a === 'tro') vilaTroca(id);
  if (a === 'rec') { const r = b.getBoundingClientRect(), s = sky.getBoundingClientRect(); vilaRecebe(id, Math.min(W - 60, Math.max(60, r.left + r.width / 2 - s.left)), Math.min(H - 40, Math.max(80, r.top - s.top))); renderReino(); } });
$('reinoVoltar').addEventListener('click', () => reinoSolta());
