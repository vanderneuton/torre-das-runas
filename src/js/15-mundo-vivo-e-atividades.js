/* ================= CONSTELAÇÕES 3D (v232) ================= */
// v232: as estrelas aparecem no mundo 3D, num arco em volta da torre, na faixa livre da tela (entre o HUD de cima e o de baixo).
// O desenho balança devagar em volta da torre e a câmera pode girar: nenhuma estrela fica presa atrás de um botão.
const CST = { next: Date.now() + 100000, cur: null };
let _cstTex = null;
function cstTex() {
  if (_cstTex) return _cstTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const star = (r1, r2) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? r2 : r1; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); };
  star(46, 15); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#05060c'; g.stroke(); g.fillStyle = '#ffffff'; g.fill();
  star(22, 8); g.fillStyle = 'rgba(255,255,255,1)'; g.fill();
  _cstTex = new THREE.CanvasTexture(c); _cstTex.userData.keep = true; return _cstTex;
}
let _cstSeg = null;
function cstSegGeo() { if (!_cstSeg) { _cstSeg = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true); _cstSeg.translate(0, 0.5, 0); } return _cstSeg; }
// faixa livre da tela: abaixo de tudo que fica em cima e acima de tudo que fica embaixo
function cstSafe() {
  const vr = $('view').getBoundingClientRect(); let top = 0, bot = H;
  const vis = el => { if (!el || el.hidden) return null; const r = el.getBoundingClientRect(); return r.width && r.height ? r : null; };
  ['header.top', '.topbar', '#wallBox'].forEach(s => document.querySelectorAll(s).forEach(el => { const r = vis(el); if (r && r.top - vr.top < H * 0.45) top = Math.max(top, r.bottom - vr.top); }));
  const cston = document.body.classList.contains('cston');
  (cston && W < 861 ? ['.book', '#spellBar'] : ['.floorbar', '.book', '#spellBar', '#hint']).forEach(s => { const r = vis(document.querySelector(s)); if (r && r.top - vr.top > H * 0.3) bot = Math.min(bot, r.top - vr.top); });
  let right = W; { const bk = vis(document.querySelector('.book')); if (bk && bk.left - vr.left > W * 0.4) { right = bk.left - vr.left; bot = H; const fb = vis(document.querySelector('.floorbar')); if (fb) bot = fb.top - vr.top; } }
  { const tr = vis(document.querySelector('.topbar .tright')); if (tr && tr.top - vr.top < H * 0.45 && tr.left - vr.left > W * 0.6) right = Math.min(right, tr.left - vr.left - 4); }
  return { l: 34, r: right - 34, t: top + 44, b: bot - 54 };
}
function cstPos(K, u, v, out) { const a = K.yaw + (u - 0.5) * K.span; return out.set(Math.sin(a) * K.R, K.yb + (1 - v) * K.hs, Math.cos(a) * K.R); }
function cstFit(C) {
  const sf = cstSafe(), K = { yaw: camYaw, span: 1, R: 20, yb: 4, hs: 10 }, P = new THREE.Vector3(); let best = null;
  camera.updateMatrixWorld(); const my = TH + 0.4 * TS + 1.8; // v259 (pedido do Vander): o meio do desenho fica na altura do mago
  for (const R of [20, 16, 24, 12]) for (const span of [1.7, 1.4, 1.15, 0.9, 0.7, 0.55, 0.42]) for (const hs of [14, 11, 8, 6, 4.5, 3.2]) for (const dy of [0, -1, 1]) {
    const yb = my - hs / 2 + dy; if (yb < 0.5) continue;
    K.R = R; K.span = span; K.hs = hs; K.yb = yb; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const sw of [-0.12, 0, 0.12]) { K.yaw = camYaw + sw; for (const [u, v] of C.p) { const s = toScreen(cstPos(K, u, v, P)); x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); } } K.yaw = camYaw;
    const out = Math.max(0, sf.l - x0) + Math.max(0, x1 - sf.r) + Math.max(0, sf.t - y0) + Math.max(0, y1 - sf.b); // quanto sai da faixa livre
    const area = Math.min(x1 - x0, 300) * Math.min(y1 - y0, 220), cen = Math.abs((y0 + y1) / 2 - (sf.t + sf.b) / 2);
    const sc = area - cen * 40 - out * 4000 - (x1 - x0 < 110 ? 20000 : 0) - (y1 - y0 < 44 ? 20000 : 0); if (!best || sc > best.sc) best = { sc, R, span, hs, yb, w: x1 - x0, h: y1 - y0, out };
  }
  return best; // se a gaveta estiver aberta e não couber inteira, fica o mais perto possível (o balanço e a câmera mostram o resto)
}
function constSpawn() {
  if (!THREEOK) { CST.next = Date.now() + 30000; return; }
  document.body.classList.add('cston'); // no celular a barra do círculo some enquanto há estrelas, para abrir espaço
  const C = CONSTS[Math.floor(Math.random() * CONSTS.length)], fit = cstFit(C);
  if (!fit) { document.body.classList.remove('cston'); CST.next = Date.now() + 20000; return; }
  const G = new THREE.Group(); G.name = 'constelacao'; const tex = cstTex(), stars = [];
  const K = { C, G, stars, segs: [], i: 0, t: 0, dur: has('sextante') ? 40 : 25, yaw: camYaw, yaw0: camYaw, born: Date.now(), R: fit.R, span: fit.span, hs: fit.hs, yb: fit.yb, done: 0, op: 0, bad: [] };
  C.p.forEach(([u, v], i) => { const m = new THREE.SpriteMaterial({ map: tex, color: '#cfe0ff', transparent: true, depthWrite: false, opacity: 0 }); const s = new THREE.Sprite(m); s.renderOrder = 20; cstPos(K, u, v, s.position); s.userData = { i, ph: Math.random() * 6.28 }; G.add(s); stars.push(s); });
  scene.add(G); CST.cur = K;
  const lab = document.createElement('div'); lab.className = 'cst3lab'; lab.textContent = S.consts[C.id] ? C.name : 'Constelação desconhecida'; $('view').appendChild(lab); K.lab = lab;
  if (!(S.constTotal > 0)) toast('Estrelas apareceram em volta da torre! Toque nelas na ordem, começando pela que pisca dourada.', 5500);
}
function constLine(a, b) {
  const K = CST.cur; if (!K) return; const geo = cstSegGeo();
  const mk = (col, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, opacity: op })); m.renderOrder = col === '#05060c' ? 18 : 19; m.frustumCulled = false; K.G.add(m); return m; };
  K.segs.push({ a, b, g: 0, o: mk('#05060c', 0.85), m: mk('#ffe07a', 1) });
}
function cstPx(p) { const d = camera.position.distanceTo(p); return 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.max(H, 1); }
const _cA = THREEOK ? new THREE.Vector3() : null, _cB = THREEOK ? new THREE.Vector3() : null, _cUp = THREEOK ? new THREE.Vector3(0, 1, 0) : null;
function cstHit(x, y) {
  const K = CST.cur; if (!K || K.done || !THREEOK) return false; let best = -1, bd = 40;
  K.stars.forEach((s, i) => { const p = toScreen(s.getWorldPosition(_cA)), d = Math.hypot(p.x - x, p.y - y) - (i === K.i ? 8 : 0); if (d < bd) { bd = d; best = i; } });
  if (best < 0) return false; constTap(best); return true;
}
function constTap(i) {
  const K = CST.cur; if (!K || K.done) return;
  if (i !== K.i) { K.stars[i].userData.bad = 0.35; return; }
  K.stars[i].userData.lit = 1; SND.play('toque'); if (i > 0) constLine(i - 1, i);
  { const p = toScreen(K.stars[i].getWorldPosition(_cA)); tapRing(p.x, p.y, '#ffd36a'); }
  K.i++; if (K.i < K.stars.length) return;
  if (K.C.close) constLine(K.stars.length - 1, 0);
  const first = !S.consts[K.C.id]; S.consts[K.C.id] = (S.consts[K.C.id] || 0) + 1; S.constTotal = (S.constTotal || 0) + 1;
  const v = (mps() + mpc()) * 60 * (1 + 0.1 * constFound()) * (has('sextante') ? 3 : 1); gain(v); SND.play('reliquia'); K.done = 0.001; K.lab.textContent = K.C.name; K.lab.classList.add('done');
  const c = new THREE.Vector3(); K.stars.forEach(s => c.add(s.getWorldPosition(_cA))); c.multiplyScalar(1 / K.stars.length); const sc = toScreen(c);
  floatText('+' + fmt(v), sc.x, sc.y, '#fff1a8');
  toast(first ? `Nova constelação: ${K.C.name}! +2% de produção para sempre (${constFound()}/${CONSTS.length}).` : `${K.C.name} desenhada! +${fmt(v)} de mana.`, 5000);
  K.stars.forEach(s => burst3(s.getWorldPosition(new THREE.Vector3()), 8, '#fff1a8')); burst3(crystal.position, 30, '#fff1a8');
  CST.next = Date.now() + (180 + Math.random() * 180) * 1000 * cstGap(); renderAtlas();
}
function cstKill(K) { document.body.classList.remove('cston'); scene.remove(K.G); K.G.traverse(o => { if (o.material) o.material.dispose(); }); if (K.lab) K.lab.remove(); if (CST.cur === K) CST.cur = null; }
function constTick(dt) {
  const K = CST.cur;
  if (!K) { if (!H_.active && Date.now() > CST.next) constSpawn(); return; }
  K.t += dt;
  if (K.done) { K.done += dt; if (K.done > 2.2) { cstKill(K); return; } }
  else if (H_.active || K.t > K.dur) { K.gone = (K.gone || 0) + dt; if (K.gone > 0.9) { cstKill(K); CST.next = Date.now() + (150 + Math.random() * 150) * 1000 * cstGap(); return; } }
  // aparece, balança em volta da torre (±20°) e some no fim
  const fin = K.done ? Math.max(0, 1 - Math.max(0, K.done - 1.2) / 1) : K.gone ? 1 - K.gone / 0.9 : K.t > K.dur - 5 ? 0.55 : 1;
  K.op += (Math.min(1, K.t / 0.8) * fin - K.op) * Math.min(1, dt * 8); const op = K.done ? fin : K.op;
  if (lastDrag < K.born) K.yaw = camYaw; // acompanha o giro lento automático da câmera; se o jogador girar, as estrelas ficam paradas no mundo
  K.G.rotation.y = Math.sin(K.t * 0.32) * 0.12; K.G.position.y = Math.sin(K.t * 0.9) * 0.4;
  K.G.updateMatrixWorld(true); const px = cstPx(K.G.localToWorld(_cA.set(0, K.yb + K.hs / 2, 0)));
  const grow = K.done ? 1 + Math.min(1, K.done / 0.4) * 0.35 : 1;
  K.stars.forEach((s, i) => { const u = s.userData, m = s.material; let sz = 40, col = '#cfe0ff';
    if (u.lit) { col = K.done ? '#fff6c8' : '#ffd36a'; sz = 46 * grow; u.lit = Math.max(0, u.lit - dt * 3); sz *= 1 + u.lit * 0.5; }
    else if (i === K.i) { col = '#fff1a8'; sz = 52 + Math.sin(K.t * 9) * 10; }
    else sz = 36 + Math.sin(K.t * 3.5 + u.ph) * 5;
    cstPos(K, ...K.C.p[i], s.position); if (u.bad > 0) { u.bad -= dt; col = '#ff7a7a'; s.position.y += Math.sin(u.bad * 50) * px * 6; }
    m.color.set(col); m.opacity = op; s.scale.setScalar(sz * px); });
  const lw = 2.6 * px; K.segs.forEach(sg => { sg.g = Math.min(1, sg.g + dt / 0.35); const a = K.stars[sg.a].position, b = K.stars[sg.b].position; _cB.subVectors(b, a); const len = _cB.length() * sg.g; _cB.normalize();
    [[sg.o, lw * 1.9], [sg.m, lw]].forEach(([m, w]) => { m.position.copy(a); m.quaternion.setFromUnitVectors(_cUp, _cB); m.scale.set(w, len, w); m.material.opacity = op * (m === sg.o ? 0.85 : 1); }); });
  // nome em cima da constelação, preso dentro da tela
  let x0 = 1e9, x1 = -1e9, y0 = 1e9; K.stars.forEach(s => { const p = toScreen(s.getWorldPosition(_cA)); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); });
  const lw2 = K.lab.offsetWidth || 160; K.lab.style.transform = `translate(${Math.round(Math.min(W - lw2 - 8, Math.max(8, (x0 + x1) / 2 - lw2 / 2)))}px, ${Math.round(Math.max(4, y0 - 52))}px)`; K.lab.style.opacity = op;
}
function renderAtlas() {
  const L = $('atlasList'); if (!L) return; L.innerHTML = '';
  CONSTS.forEach(C => { const n = S.consts[C.id] || 0, d = document.createElement('div'); d.className = 'atl' + (n ? ' on' : '');
    const X = u => 26 + u * 68, Y = v => 17 + v * 48, pts = C.p.map(([u, v]) => `${X(u)},${Y(v)}`).join(' ');
    const linha = pts + (C.close ? ' ' + X(C.p[0][0]) + ',' + Y(C.p[0][1]) : ''), ponta = (x, y, r, cor, s) => `<path d="M${x} ${y - r}l${r * .3} ${r * .7} ${r * .7} ${r * .3}-${r * .7} ${r * .3}-${r * .3} ${r * .7}-${r * .3}-${r * .7}-${r * .7}-${r * .3} ${r * .7}-${r * .3}Z" fill="${cor}"${s ? ' stroke="#05060c" stroke-width="2" stroke-linejoin="round" paint-order="stroke"' : ''}/>`;
    // céu com morros embaixo; a constelação achada acende em ouro
    d.innerHTML = `<svg viewBox="0 0 120 92" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="120" height="92" fill="${n ? '#2b3fae' : '#1a2358'}"/><circle cx="60" cy="40" r="44" fill="${n ? '#3a54cc' : '#202b68'}"/>${[[10, 14], [108, 20], [16, 58], [104, 60], [52, 6], [90, 8]].map(([x, y], i) => ponta(x, y, 2 + i % 3, n ? '#cfe0ff' : '#4a5796')).join('')}
      <path d="M-4 84Q18 70 40 80T84 78T124 74V96H-4Z" fill="${n ? '#1a2468' : '#121840'}"/><polyline points="${linha}" fill="none" stroke="#05060c" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${linha}" fill="none" stroke="${n ? '#ffd36a' : '#46528e'}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${C.p.map(([u, v]) => ponta(X(u), Y(v), n ? 8 : 6, n ? '#fff6c8' : '#6a78b8', 1)).join('')}</svg><b></b><small></small>`;
    d.querySelector('b').textContent = n ? C.name : '???'; d.querySelector('small').textContent = n ? `Desenhada ${n} ${n > 1 ? 'vezes' : 'vez'}` : 'Ainda não vista'; L.appendChild(d); });
  $('atlasBonus').textContent = `+${2 * constFound()}% de produção`; renderFishLog();
}
/* ================= BESTIÁRIO (v152) ================= */
// abates por tipo de criatura; estrelas a 25/250/2.500/25.000 (chefes 3/15/60/250): +1% de dano e de Fragmentos cada
const BEST_N = [25, 250, 2500, 25000], BEST_B = [3, 15, 60, 250];
function bestStars(f, s = S) { const n = (s.best || {})[f.id] || 0, T = f.boss ? BEST_B : BEST_N; let k = 0; while (k < 4 && n >= T[k]) k++; return k; }
let _bestM = 1, _bestK = '';
function bestMult() { const k = S.best ? Object.values(S.best).join(',') : ''; if (k !== _bestK) { _bestK = k; _bestM = 1 + 0.01 * FOES.reduce((t, f) => t + bestStars(f), 0); } return _bestM; }
function bestAdd(f, sc) {
  const s0 = bestStars(f), first = !S.best[f.id]; S.best[f.id] = (S.best[f.id] || 0) + 1; const s1 = bestStars(f);
  if (first) { toast(`Nova criatura no Bestiário: ${f.name}!`, 2600); BESTV.pop = f.id; }
  else if (s1 > s0) { toast(`${f.name} ganhou ${s1}ª estrela no Bestiário: +1% de dano e Fragmentos.`, 3000); BESTV.pop = f.id; if (sc) floatText('★'.repeat(s1), sc.x, sc.y - 52, '#ffd36a'); }
  BESTV.dirty = true;
}
const BESTV = { pics: {}, dirty: true, pop: '' };
const FOE_POSE = { lobo: 0.7, morcego: 0.3, gosma: 0.3, ogro: 0.3, arqueiro: 0.35 }; // de que lado cada monstro aparece no retrato
function foeFotos() { // retratos guardados no aparelho, para o 3D não refazer os 12 toda vez que o jogo abre
  if (BESTV.sig) return; let h = 5381; for (const k in BLENDER) if (k.startsWith('m_')) for (const x of BLENDER[k]) { const t = String(x); for (let i = 0; i < t.length; i += 7) h = (h * 33 + t.charCodeAt(i)) | 0; }
  for (const f of FOES) { const t = FOE_MODELS[f.id].toString(); for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0; }
  BESTV.sig = (h >>> 0).toString(36); try { const c = JSON.parse(localStorage.getItem('torre-monstros') || '{}'); if (c.sig === BESTV.sig) BESTV.pics = c.pics; } catch (e) {}
}
function foeThumb(f) { // igual ao retrato dos familiares: grande, com a linha preta em volta
  if (!THREEOK) return ''; foeFotos(); if (BESTV.pics[f.id] !== undefined) return BESTV.pics[f.id];
  try { if (!thumbInit()) return ''; thumbR.setSize(384, 384); const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.0085;
    const m = outline(FOE_MODELS[f.id]()), u = m.userData; if (u.shoot) u.shoot(0, 0.3); else if (u.walk) u.walk(0.3); m.rotation.y = FOE_POSE[f.id] === undefined ? 0.45 : FOE_POSE[f.id]; thumbS.add(m); m.updateMatrixWorld(true);
    const box = new THREE.Box3(), q = new THREE.Box3(); m.traverse(n => { if (n.isMesh && !n.userData.isHull && n.visible) { if (!n.geometry.boundingBox) n.geometry.computeBoundingBox(); box.union(q.copy(n.geometry.boundingBox).applyMatrix4(n.matrixWorld)); } });
    const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()).length();
    thumbCam.position.set(c.x, c.y + sz * 0.2, c.z + sz * 1.45); thumbCam.lookAt(c); thumbR.render(thumbS, thumbCam);
    BESTV.pics[f.id] = thumbRecorta(thumbR.domElement); thumbS.remove(m); disposeTree(m); lin.value = lin0; thumbR.setSize(96, 96); thumbFree();
    if (FOES.every(x => BESTV.pics[x.id])) localStorage.setItem('torre-monstros', JSON.stringify({ sig: BESTV.sig, pics: BESTV.pics }));
  } catch (e) { BESTV.pics[f.id] = BESTV.pics[f.id] || ''; }
  return BESTV.pics[f.id];
}
function renderBestiary() {
  const C = $('bestCard'); C.hidden = !hordesOpen(); if (C.hidden || !BESTV.dirty) return; BESTV.dirty = false;
  const L = $('bestList'); L.innerHTML = '';
  FOES.forEach(f => { const n = S.best[f.id] || 0, k = bestStars(f), T = f.boss ? BEST_B : BEST_N, d = document.createElement('div');
    d.className = 'bst' + (n ? ' on' : '') + (f.boss ? ' boss' : '') + (BESTV.pop === f.id ? ' pop' : ''); d.style.setProperty('--fc', f.color);
    const url = foeThumb(f); d.innerHTML = `<div class="bpic">${url ? `<img alt="" src="${url}">` : ''}</div><b></b><span class="bstars">${[0, 1, 2, 3].map(i => `<i class="${i < k ? 'on' : ''}">★</i>`).join('')}</span><small></small><div class="bbar"><i style="width:${k >= 4 ? 100 : Math.min(100, 100 * n / T[k])}%"></i></div>`;
    d.querySelector('b').textContent = n ? f.name : '???'; d.querySelector('small').textContent = n ? (k >= 4 ? `${n.toLocaleString('pt-BR')} abates · completo` : `${n.toLocaleString('pt-BR')} / ${T[k].toLocaleString('pt-BR')}`) : 'Ainda não enfrentado';
    L.appendChild(d); });
  BESTV.pop = ''; $('bestBonus').textContent = `+${Math.round((bestMult() - 1) * 100)}% dano e Fragmentos`;
}
/* ================= GEMAS VOANDO ATÉ OS CONTADORES (v154) ================= */
// cada ganho grande solta gemas que voam em curva até o chip certo, que pula quando elas chegam
const FLY = { live: 0 };
function flyGems(x, y, kind = 'mana', n = 8, rel = true) {
  if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const tgt = kind === 'shard' ? $('shardLine') : kind === 'rune' ? $('runeLine') : document.querySelector('.chip.mana'); if (!tgt || tgt.hidden) return;
  const ic = tgt.querySelector('.ic'), tr = (ic || tgt).getBoundingClientRect(); if (!tr.width) return;
  if (rel) { const vr = $('view').getBoundingClientRect(); x += vr.left; y += vr.top; }
  const L = $('flyLayer'); n = Math.min(n, 16 - FLY.live); if (n <= 0) return;
  for (let i = 0; i < n; i++) {
    const g = (ic ? ic.cloneNode(true) : document.createElement('i')); g.removeAttribute('class'); g.setAttribute('class', 'flyg'); L.appendChild(g); FLY.live++;
    const sx = x + (Math.random() - 0.5) * 40, sy = y + (Math.random() - 0.5) * 30, ex = tr.left + tr.width / 2 - 15, ey = tr.top + tr.height / 2 - 15;
    const mx = sx + (Math.random() - 0.5) * 220, my = sy - 60 - Math.random() * 120, d = 650 + Math.random() * 350;
    const an = g.animate([
      { transform: `translate(${sx - 15}px, ${sy - 15}px) scale(0.2) rotate(0deg)`, opacity: 0 },
      { transform: `translate(${mx}px, ${my}px) scale(1.25) rotate(${(Math.random() - 0.5) * 300}deg)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${ex}px, ${ey}px) scale(0.8) rotate(0deg)`, opacity: 0.9 }],
      { duration: d, delay: i * 45, easing: 'cubic-bezier(.45,0,.6,1)', fill: 'both' });
    an.onfinish = () => { g.remove(); FLY.live--; tgt.classList.remove('bump'); void tgt.offsetWidth; tgt.classList.add('bump'); };
  }
}
function flyFrom(el, kind, n) { if (!el) return; const r = el.getBoundingClientRect(); flyGems(r.left + r.width / 2, r.top + r.height / 2, kind, n, false); }
/* ================= CARTÕES DAS ABAS (v231, pedido do Vander): Melhorias, Relíquias, Mascote e Biblioteca divididas em cartões animados, como a Batalha ================= */
const CV = { upg: null, rel: null, lib: null, tre: null, cos: null };
function cardOpen(tab, v) {
  const P = $('panel-' + tab); if (!P) return; CV[tab] = v || null;
  const view = !v ? '' : tab + ':' + v;
  P.querySelector('[data-cards]').hidden = !!v; P.querySelectorAll('.cview').forEach(e => e.hidden = e.dataset.view !== view); P.scrollTop = 0; queueMicrotask(salaPinta);
  if (!v) { playCards(tab); return; }
  if (tab === 'upg') { FORGEV.sig = ''; FUSV.sig = ''; CASTLEV.sig = ''; renderShop(true); }
  GARV.on = tab === 'lib' && v === 'gar';
  if (tab === 'lib') { RESV.sig = ''; CONTRV.sig = ''; COFREV.sig = ''; dailyKey = ''; renderLib(); renderAlq(); renderDaily(); renderContr(); renderCofre(); if (v === 'exp') { $('expList').dataset.sig = ''; renderExps(); } if (v === 'gar') { GARV.sig = ''; renderGarden(); } }
  if (tab === 'tre') { MEMV.sig = ''; TRNV.sig = {}; CPSV.sig = ''; TRNUPV.sig = ''; renderMem(); renderTrn(); renderCps(); renderTrnUp(); }
  if (tab === 'lib' && v === 'fest') { FESTV.sig = ''; renderFest(); }
  if (tab === 'lib' && v === 'reino') { REI.sig = ''; reinoConta(); renderReino(); }
  if (tab === 'cos') renderWardrobe();
  if (tab === 'rel') renderAtlas();
}
document.querySelectorAll('[data-cv]').forEach(b => b.addEventListener('click', () => { const [t, v] = b.dataset.cv.split(':'); cardOpen(t, v); }));
document.querySelectorAll('[data-cback]').forEach(b => b.addEventListener('click', () => cardOpen(b.closest('.panel').id.slice(6), null)));
// sem mouse (celular), os desenhos dos cartões tocam a animação uma vez ao abrir a aba
const _ccT = {};
function playCards(tab) { if (matchMedia('(hover: hover) and (pointer: fine)').matches || reducedMo()) return; const cs = document.querySelectorAll(`[data-cards="${tab}"] .wcard`); cs.forEach(c => c.classList.add('play')); clearTimeout(_ccT[tab]); _ccT[tab] = setTimeout(() => cs.forEach(c => animSettle(c, 'play')), 2400); }
const _cc = {};
function ccSet(id, tx, dot) { if (_cc[id] !== tx) { _cc[id] = tx; const e = $(id); if (e) e.textContent = tx; } const d = $(id + 'D'); if (d && d.hidden === !!dot) d.hidden = !dot; }
function renderCards() {
  const tab = curTab; if (!(tab in CV)) return; // v295: também com uma tela de dentro aberta, porque a etiqueta da sala usa o mesmo texto do cartão
  try {
    if (tab === 'upg') {
      const bn = $('buyAll').hidden ? '' : $('buyAllN').textContent; ccSet('ccUpg', bn ? `Dá para comprar ${bn.replace(/[()]/g, '')}` : 'Comprar melhorias', !!bn);
      ccSet('ccForja', `${FORGE[forgeLv()].name} · ${forgeTotal()}/${FORGE_ALL}`, false);
      const g = (S.fus && S.fus.g) || []; ccSet('ccFus', `${g.filter(x => x > 0).length} pedras · +${fmtPct(fusSum())}`, false);
      { const l = castleLv(); ccSet('ccCastle', l >= CASTLE_MAX ? 'Castelo completo' : `Expansão ${l}/${CASTLE_MAX}`, l < CASTLE_MAX && S.mana >= castleCost(l + 1) && castleNeedFor()); }
      const pc = document.querySelector('[data-cv="upg:path"]'), ph = $('pathSec').hidden; if (pc.hidden !== ph) pc.hidden = ph; if (!ph) ccSet('ccPath', S.path ? PATHS[S.path].full : pathOpen() ? 'Escolha seu caminho' : `Abre no Círculo Estelar ${PATH_CIRC}`, pathOpen() && !S.path);
    } else if (tab === 'rel') {
      const nr = RELICS.filter(r => relicLvl(r.id) > 0).length; ccSet('ccRelic', `${nr} de ${RELICS.length} encontradas`, false);
      ccSet('ccAchs', `${ACHS.filter(([id]) => S.ach[id]).length} de ${ACHS.length}`, false);
      ccSet('ccAtlas', `${CONSTS.filter(c => S.consts && S.consts[c.id]).length} de ${CONSTS.length} descobertas`, false);
      ccSet('ccFish', `${FISH.filter(f => S.fish && S.fish[f.id]).length} de ${FISH.length} espécies`, false);
    } else if (tab === 'tre') {
      ccSet('ccCps', `Máximo ${ritmoMax()} · recorde ${S.ritmoBest || 0}`, CPS_UP.some(u => cpsLv(u.id) < u.max && S.mana >= cpsCost(u)));
      for (const id of TRN_IDS) { const t = trnS(id), on = trnOn(id), rd = trnReady(id); ccSet('cc' + id[0].toUpperCase() + id.slice(1), `Nível ${t.lv} · ${on ? `+${on}% · ${fmtTime((t.until - Date.now()) / 1000)}` : rd ? 'Pronto!' : 'Descansando'}`, !on && rd && false); }
      const M = S.mem || {}, mon = memMult() > 1, mr = memReady(); ccSet('ccMem', `Nível ${trnS('mem').lv} · ${mon ? `+${Math.round((M.mult - 1) * 100)}% · ${fmtTime((M.until - Date.now()) / 1000)}` : mr ? 'Pronto!' : 'Descansando'}`, false);
    } else if (tab === 'cos') {
      const own = k => SKINS[k].filter(sk => skinOwned(k, sk)).length + ' de ' + SKINS[k].length; ccSet('ccCMage', own('mage'), false); ccSet('ccCPet', own('pet'), false); ccSet('ccCHat', own('hat'), false);
    } else if (tab === 'lib') {
      const D = ensureDaily(), done = D.list.filter(t => t.got).length, ready = D.list.some(t => !t.got && t.prog >= t.goal); ccSet('ccDaily', ready ? 'Prêmio para receber!' : `${done} de ${D.list.length} feitas`, ready);
      const C = S.contr || {}; ccSet('ccContr', C.cur ? 'Contrato em andamento' : C.offer >= 0 ? 'Proposta nova!' : 'Aguardando o Conselho', !C.cur && C.offer >= 0);
      { const f = festaAgora(), F = festaDe(f || festaProx().id); ccSet('ccFest', f ? `${F.nome} · ${festaN(f)}/${F.meta}` : `${F.nome} ${festaFalta(festaProx().dias)}`, !!f && !festaN(f)); }
      { const nv = VILAS.reduce((a, V) => a + vilaS(V.id).lv, 0), nc = VILAS.reduce((a, V) => a + vilaS(V.id).n, 0); ccSet('ccReino', !reinoOpen() ? `Círculo Estelar ${REINO_CIRC}` : nc ? `${nc} carroça${nc > 1 ? 's' : ''} esperando` : nv ? `Vilarejos ${nv}/${VILAS.length * VILA_MAX}` : 'Vilarejos na névoa', reinoAviso() || (reinoOpen() && !nv)); }
      const K = S.cofre || {}; ccSet('ccCofre', K.amt > 0 ? `Rendendo +${Math.round(cofreBonus() * 100)}%` : 'Cofre vazio', !!COFREV.ripe);
      ccSet('ccExp', expDone() ? 'Voltou com uma bolsa!' : petAway() ? `Volta em ${fmtTime(Math.max(0, (S.pet.exp.end - Date.now()) / 1000))}` : 'Pronta para explorar', expDone());
      { const gc = document.querySelector('[data-cv="lib:gar"]'); if (gc && gc.hidden === gardenOpen()) gc.hidden = !gardenOpen(); } // v259: o jardim só aparece com a Expansão 2
      const gr = gardenReadyN(); ccSet('ccGar', gr ? `${gr} planta${gr > 1 ? 's' : ''} para colher!` : 'Plantas crescendo', gr > 0);
      const R_ = S.res && S.res.cur; ccSet('ccLib', R_ ? (Date.now() >= S.res.end ? 'Livro pronto!' : 'Lendo um livro…') : 'Escolha um livro para ler', !!R_ && Date.now() >= S.res.end);
      const A = S.alq || {}; ccSet('ccAlq', A.cur ? (Date.now() >= A.end ? 'Elixir pronto!' : 'Preparando...') : 'Prepare um elixir', !!A.cur && Date.now() >= A.end);
    }
  } catch (e) {}
}
const fmtPct = v => nfmt(v * 100, 1) + '%';
/* ================= HORDAS COM O JOGO FECHADO (v231, pedido do Vander) ================= */
// Com o jogo fechado a torre continua lutando sozinha (sem toques nem feitiços), uma horda por noite, até a primeira que ela não vence:
// ali ela para e espera você. As Vigílias da Árvore Rúnica aumentam o tempo (Vigília Eterna: sem limite).
const offWaveHrs = () => enchLvl('eternavig') ? Infinity : 1 + 2 * enchLvl('sentinela') + 6 * enchLvl('atalaia');
function offPool(n) { const p = n < 3 ? [0] : n < 6 ? [0, 1] : n < 9 ? [0, 1, 2] : n < 14 ? [0, 1, 2, 4, 4] : n < 19 ? [0, 1, 2, 4, 4, 5] : n < 30 ? [0, 1, 2, 4, 4, 5, 6] : [0, 1, 2, 4, 4, 5, 6, 8]; if (n >= 7) p.push(9); if (n >= 12) p.push(10); if (n >= 24) p.push(11); return p; }
function simWave(n) { // devolve os segundos que a torre levou para vencer a horda n sozinha, ou 0 se ela perde
  const lvl = n + 2 * hordeFi(), pool = offPool(n), cnt = waveCount(n) + 2 * pactLvl('multidao'), q = [];
  for (let i = 0; i < cnt; i++) q.push(FOES[pool[(i * 7 + n) % pool.length]]); if (n % 5 === 0) q.push(n % 25 === 0 ? FOES[7] : FOES[3]);
  const hp0 = waveHp(lvl) * pactMul.hp(), atk0 = 2 * Math.pow(1.22, lvl - 1) * pactMul.dmg(), dps = shotDps(), sm = slowMult();
  const life = f => hp0 * f.hp * (f.boss ? 1 + 0.6 * pactLvl('coroa') : 1) * (f.split ? 1.6 : 1) * (f.summon ? 1.5 : 1);
  let tot = 0; for (const f of q) tot += life(f) / (f.armor ? 1 - f.armor : 1);
  if (tot <= dps * 12) return 12 + q.length * 0.25; // fácil demais: vence antes de alguém chegar perto
  if (tot > dps * 900) return 0; // impossível
  const W0 = wallMax(), rg = wallRegen() * W0; let wall = W0, t = 0, folego = desWon('vidro'); const E = q.map(f => ({ f, hp: life(f), d: 1, k: 0 })), dt = 0.25; // v279: todos vêm de uma vez
  while (t < 900) {
    t += dt;
    let tg = null; for (const e of E) if (e.hp > 0 && (!tg || e.d < tg.d)) tg = e;
    if (tg) tg.hp -= dps * dt * (tg.f.armor ? 1 - tg.f.armor : 1);
    let alive = 0;
    for (const e of E) { if (e.hp <= 0) continue; alive++; const R = e.f.ranged, stop = R ? R.stop : 0;
      if (e.d > stop) e.d = Math.max(stop, e.d - dt / 30 * e.f.speed * sm * desFoeSpd());
      else { e.k -= dt; if (e.k <= 0) { e.k = R ? R.cd : 1; wall -= atk0 * (e.f.atk || 1); } } }
    wall = Math.min(W0, wall + rg * dt); if (wall <= 0) { if (!folego) return 0; folego = false; wall = W0 * 0.35; for (const e of E) e.d = Math.min(1, e.d + (e.f.boss ? 0.08 : 0.2)); }
    if (!alive) return t;
  }
  return 0;
}
// v282: com relíquias e lentidão reequilibradas, a horda em que a pessoa parou podia ficar impossível (e cada derrota leva 10% da mana).
// Uma vez só, ao abrir a versão nova: volta para perto da última horda que a torre vence sozinha.
function hordaAjuste() {
  if (S.bal282) return; S.bal282 = 1; if (!hordesOpen() || S.wave < 2) return;
  let n = S.wave; while (n > 1 && !simWave(n)) n--;
  if (n + 3 < S.wave) { const de = S.wave; S.wave = n + 3; setTimeout(() => toast(`Batalha reequilibrada: a horda voltou da ${de} para a ${S.wave}. Seu recorde continua guardado.`, 9000), 5000); }
}
function offlineWaves(sec) {
  const out = { won: 0, from: S.wave, sh: 0, stop: '' }; if (!hordesOpen() || !(sec > 0) || truceOn()) return out;
  let left = Math.min(sec, offWaveHrs() * 3600), guard = 0;
  while (guard++ < 5000) {
    const n = S.wave, need = desDia() + QUIET_NIGHT * 0.3; if (left < need) { out.stop = 'tempo'; break; }
    const tw = simWave(n); if (!tw) { out.stop = 'forte'; break; }
    left -= need + tw + 8; const lvl = n + 2 * hordeFi(), cnt = waveCount(n) + 2 * pactLvl('multidao') + (n % 5 === 0 ? 1 : 0), lm = lootMult() * pactMul.loot();
    const sh = Math.ceil(shardPer(lvl) * lm) * cnt + (n % 5 === 0 ? Math.ceil(shardPer(lvl) * 7 * lm) : 0) + Math.ceil(shardPer(lvl) * 3 * lm);
    S.shards += sh; out.sh += sh; S.kills = (S.kills || 0) + cnt; S.bestWave = Math.max(S.bestWave, n); S.wave = n + 1; desVence(n); S.serie = (S.serie || 0) + 1; out.won++;
  }
  out.to = S.wave; return out;
}
function offWaveTxt(ow) {
  const st = ow.stop === 'forte' ? ` Ela parou na horda ${ow.to}, que é forte demais para ela sozinha.` : ow.stop === 'tempo' ? ` Ela parou porque o tempo de vigília acabou (${offWaveHrs()} h; a Árvore Rúnica aumenta).` : '';
  return ow.won ? `A torre venceu ${ow.won} horda${ow.won > 1 ? 's' : ''} sozinha (até a horda ${ow.to - 1}) e juntou ${fmt(ow.sh)} Fragmentos.${st}` : `A torre não conseguiu vencer a horda ${ow.to} sozinha. Volte para ajudá-la com toques e feitiços!`;
}
/* ================= BEM-VINDO DE VOLTA (v154) ================= */
const AWAY = { v: 0, done: true, sum: null };
// v245: a mana do tempo fora entra aos poucos (40 partes) e a autocompra gasta como gastaria se o jogo estivesse aberto
function awaySim(earned) {
  const g0 = { ...S.gens }, f0 = fi(), m0 = S.mana, ups = [], gens = {};
  let upOn = !!(S.auto && S.auto.upg && autoUpgOk()), genOn = !!(S.auto && S.auto.gen && autoGenOk()); const N = upOn || genOn ? 40 : 1;
  for (let i = 0; i < N; i++) {
    gain(earned / N); if (!upOn && !genOn) continue;
    try { for (let k = 0; k < 6; k++) { let any = false;
      if (upOn) { const L = buyAllPlan(); for (const u of L) { S.mana -= u.cost; upgSet(u.id); ups.push(u); if (u.kind === 'look' && typeof onLook === 'function') try { onLook(u.gen); } catch (e) {} } if (L.length) any = true; }
      if (genOn) for (let j = 0; j < 60; j++) { let best = null, bv = 0; if (castleAuto()) any = true;
        GENS.forEach((g, gi) => { if (!genOpen(gi)) return; const c = costOf(g, 1); if (c > S.mana) return; const v = genRate(g) / c; if (v > bv) { bv = v; best = g; } });
        if (!best) break; const n = Math.max(1, maxAfford(best)), c = costOf(best, n); if (!(c <= S.mana)) break; S.mana -= c; S.gens[best.id] += n; dailyAdd('buy', n); gens[best.id] = (gens[best.id] || 0) + n; any = true; }
      if (!any) break; } } catch (e) { console.warn('autocompra fora', e); upOn = genOn = false; }
  }
  return { ups, gens, spent: Math.max(0, m0 + earned - S.mana), f0, f1: fi(), g0 };
}
function awayNotes() {
  const L = AWAYN.notes, ul = $('awayNotes'); if (!ul) return; $('awayNoteSec').hidden = !L.length; $('awayNoteN').textContent = L.length > 1 ? `(${L.length})` : '';
  for (let i = ul.children.length; i < L.length; i++) { const [msg, ico] = L[i], li = document.createElement('li'); li.innerHTML = '<canvas></canvas><span></span>'; li.lastChild.textContent = msg; try { const ic = ico || toastIco(msg); drawIcon(li.firstChild, ic[0], ic[1]); } catch (e) { li.firstChild.remove(); } ul.appendChild(li); }
}
// v253 (pedido do Vander): painel "De onde vem sua mana": todos os bônus de produção ativos, do maior para o menor
function manaSources() {
  const L = [], add = (n, v, ic, col, tip) => { if (Number.isFinite(v) && Math.abs(v - 1) > 1e-6) L.push({ n, v, ic, col, tip }); }, f = fn => { try { return fn(); } catch (e) { return 1; } };
  { let base = 0, full = 0; for (const g of GENS) { const k = S.gens[g.id] || 0; base += k * g.rate; full += k * g.rate * genMult(g.id); } if (base > 0) add('Melhorias dos familiares', full / base, 'star', '#ffd36a', 'Níveis, aparências, duplas e Runas Gravadas'); }
  add('Melhorias de toda a produção', f(globalMult), 'scroll', '#f2c45a');
  add('Runas Ancestrais', f(runeMult), 'gem', '#b59cff', `${fmt(S.runes || 0)} runas`);
  add('Árvore Rúnica e Marcos', f(treeMult), 'tree', '#8ad86a', `Marco ${marco()}`);
  add(S.path === 'trevas' ? 'Caminho do Eclipse' : 'Caminho da Aurora', f(pathMult), S.path === 'trevas' ? 'moon' : 'sun', S.path === 'trevas' ? '#e0a0ff' : '#ffe08a');
  add('Círculo Estelar', f(floorMult), 'star', '#9fd8ff', `Círculo ${fi() + 1}`);
  add('Conquistas', f(achMult), 'crown', '#ffd36a');
  add('Bênção do Dia', f(() => blessMul('prod')), 'sun', '#ffe08a', BLESS[blessDay].name);
  add('Lua Cheia (noite)', f(moonMult), 'moon', '#c9d4ff');
  add('Fusão Rúnica', f(fusMult), 'orb', '#9ff3e6');
  add('Nós de Ley', f(leyMult), 'swirl', '#7fe3d4');
  add('Série de hordas', f(serieMult), 'shield', '#7fe3d4');
  if (typeof focoMult === 'function') add('Foco', f(focoMult), 'target', '#ffd36a');
  add('Relíquias', f(() => 1 + relicVal('mana')), 'amulet', '#7fe3d4');
  add('Altar de Fragmentos', f(() => 1 + armVal('altar')), 'flame', '#f2b45a');
  add('Bônus da Vila', f(villageMult), 'banner', '#ffd36a', f(() => partsTxt(VILLAGE_PARTS())) || 'pesca, constelações, Natal, mascote, biblioteca, forja, treinos');
  add('Encantos do dia', f(charmMult), 'swirl', '#8ff0cf', f(() => partsTxt(CHARM_PARTS())) || 'jardim, poço, Fartura, clima');
  add('Poções e Fúria dos cometas', f(buffMult), 'comet', '#ffd36a');
  add('Runas de Memória (treino)', f(memMult), 'book', '#cdb8ff');
  return L.sort((a, b) => b.v - a.v);
}
const MBV = { t: 0 };
function renderManaSources() {
  if ($('mbView').hidden) return; const L = manaSources(), mx = Math.max(...L.map(x => Math.log10(Math.max(1.0001, x.v))), 0.01);
  $('mbTot').textContent = `${fmt(mps())}/s`;
  const sig = L.map(x => x.n + x.v.toPrecision(3)).join('|'); if (sig === MBV.sig) return; MBV.sig = sig;
  const ul = $('mbList'); ul.textContent = '';
  L.forEach((x, i) => { const li = document.createElement('li'); li.style.setProperty('--d', (i * 0.03).toFixed(2) + 's'); li.style.setProperty('--c', x.col);
    li.style.setProperty('--w', (Math.max(0.04, Math.log10(Math.max(1.0001, x.v)) / mx) * 100).toFixed(1) + '%');
    li.innerHTML = '<canvas></canvas><span class="mbn"></span><b class="mbv"></b><i class="mbb"></i>'; li.children[1].textContent = x.n + (x.tip ? ` · ${x.tip}` : '');
    li.children[2].textContent = x.v < 1 ? `−${Math.round((1 - x.v) * 100)}%` : x.v < 2 ? `+${fmt(Math.round((x.v - 1) * 100))}%` : `×${fmt2(x.v)}`;
    try { drawIcon(li.firstChild, x.ic, x.col); } catch (e) { li.firstChild.remove(); } ul.appendChild(li); });
  $('mbNote').textContent = `${L.length} bônus ativos. Todos se multiplicam entre si.`;
}
function openManaSources() { $('mbView').hidden = false; MBV.sig = ''; renderManaSources(); SND.play('melhoria'); }
$('mbClose').addEventListener('click', () => { $('mbView').hidden = true; });
$('mbView').addEventListener('click', e => { if (e.target === $('mbView')) $('mbView').hidden = true; });
{ const ch = document.querySelector('.chip.mana'); if (ch) { ch.classList.add('tapme'); ch.setAttribute('role', 'button'); ch.tabIndex = 0; ch.title = 'De onde vem sua mana'; ch.addEventListener('click', openManaSources); ch.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openManaSources(); } }); } }
setInterval(() => { if (!$('mbView').hidden) renderManaSources(); }, 2000);
function awayShow(away, earned, ow) {
  AWAY.v = earned; AWAY.done = false; $('awayTime').textContent = fmtTime(away); $('awayView').hidden = false;
  { const R_ = AWAY.sum || { ups: [], gens: {}, spent: 0, f0: fi(), f1: fi() }, st = []; let d = 0;
    const stat = (v, t, c) => st.push(`<div class="awst" style="--c:${c};animation-delay:${0.35 + 0.08 * d++}s"><b>${v}</b><span>${t}</span></div>`);
    if (R_.spent > 0) stat(fmt(R_.spent), 'mana gasta', '#ffd36a');
    const nf = Object.values(R_.gens).reduce((a, b) => a + b, 0); if (nf) stat('+' + nf, nf > 1 ? 'familiares' : 'familiar', '#b59cff');
    if (R_.ups.length) stat('+' + R_.ups.length, R_.ups.length > 1 ? 'melhorias' : 'melhoria', '#8ad86a');
    if (R_.f1 > R_.f0) stat(`${R_.f0 + 1} → ${R_.f1 + 1}`, 'Círculo Estelar', '#7fe3d4');
    if (ow && ow.won) { stat('+' + ow.won, ow.won > 1 ? 'hordas vencidas' : 'horda vencida', '#ff7a9c'); if (ow.sh > 0) stat('+' + fmt(ow.sh), 'Fragmentos', '#c48cff'); }
    $('awayStats').innerHTML = st.join('');
    const box = $('awayBuy'); box.innerHTML = ''; let k = 0; const MAX = 14, items = [];
    GENS.forEach(g => { if (R_.gens[g.id]) items.push(['g', g, R_.gens[g.id]]); }); R_.ups.forEach(u => items.push(['u', u]));
    items.slice(0, MAX).forEach(([t, d_, n]) => { const el = document.createElement('div'); el.className = 'awit'; el.style.animationDelay = (0.5 + 0.05 * k++) + 's';
      if (t === 'g' && THUMB[d_.id]) { el.innerHTML = '<img alt=""><span></span>'; el.firstChild.src = THUMB[d_.id]; } else { el.innerHTML = '<canvas></canvas><span></span>'; try { if (t === 'g') drawIcon(el.firstChild, icoOf('GENS', d_), d_.color); else drawIcon(el.firstChild, upgIcon(d_), d_.color || KIND_COL[d_.kind] || '#b59cff'); } catch (e) {} }
      el.lastChild.textContent = d_.name; if (t === 'g') el.lastChild.insertAdjacentHTML('beforeend', ` <b>×${n}</b>`); box.appendChild(el); });
    if (items.length > MAX) { const el = document.createElement('div'); el.className = 'awit more'; el.textContent = `e mais ${items.length - MAX}`; box.appendChild(el); }
    $('awayBuySec').hidden = !items.length; AWAY.sum = null; }
  awayNotes();
  const extra = []; if (S.pet && S.pet.exp && expDone()) extra.push(`${S.pet.name || 'A raposa'} voltou da expedição com uma bolsa.`);
  if (ow && (ow.won || ow.stop === 'forte')) extra.push(offWaveTxt(ow));
  if (giftReady()) extra.push('Há um presente do dia esperando por você.');
  try { const now_ = Date.now(), gr = gardenReadyN(); if (gr > 0) extra.push(`${gr} planta${gr > 1 ? 's' : ''} do jardim pronta${gr > 1 ? 's' : ''} para colher.`); if (S.alq && S.alq.cur && now_ >= S.alq.end) extra.push('O caldeirão terminou um elixir.'); reinoConta(); { const nc = VILAS.reduce((a, V) => a + vilaS(V.id).n, 0); if (nc) extra.push(`${nc} carroça${nc > 1 ? 's' : ''} dos vilarejos esperando você.`); } if (S.res && S.res.cur && now_ >= S.res.end) extra.push('A pesquisa da Biblioteca terminou.'); if (COFREV.ripe) extra.push('O Cofre Rúnico está pronto para abrir.'); } catch (e) {}
  if (!(S.auto && ((S.auto.upg && autoUpgOk()) || (S.auto.gen && autoGenOk())))) { const n = buyAllPlan().length; if (n) extra.push(`Dá para comprar ${n} melhoria${n > 1 ? 's' : ''} agora na aba Melhorias.`); } if (petAwayMult() > 1) extra.push(`A raposa ajudou: +${Math.round((petAwayMult() - 1) * 100)}% no ganho fora.`);
  $('awayExtra').innerHTML = ''; extra.forEach(t => { const li = document.createElement('li'); li.textContent = t; $('awayExtra').appendChild(li); });
  const t0 = performance.now(), dur = 1400; const step = () => { const k = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - k, 3); $('awayAmt').textContent = '+' + fmt(earned * e); if (k < 1 && !AWAY.done) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
function awayCollect() {
  if (AWAY.done) return; AWAY.done = true; $('awayAmt').textContent = '+' + fmt(AWAY.v); flyFrom($('awayAmt'), 'mana', 14); SND.play('reliquia');
  $('awayView').classList.add('out'); setTimeout(() => { AWAYN.hold = false; AWAYN.notes = []; $('awayNotes').innerHTML = ''; $('awayView').hidden = true; $('awayView').classList.remove('out'); renderShop(true); if (giftCheck() && giftReady()) setTimeout(() => giftOpen(true), 700); }, 450);
}
/* ================= JARDIM DE ERVAS MÁGICAS (v155) ================= */
// canteiros perto do lago; sementes custam mana (minutos da produção atual) e crescem em tempo real
const SEEDS = [
  { id: 'luz', name: 'Erva-luz', dur: 300, cost: 120, txt: '8 min de produção', ok: () => true, need: '' },
  { id: 'cogu', name: 'Cogumelo-runa', dur: 1800, cost: 600, txt: '30 min de produção e Fragmentos', ok: () => fi() >= 5, need: 'Círculo Estelar 6' },
  { id: 'estrela', name: 'Flor-estrela', dur: 7200, cost: 1200, txt: '×1,5 na produção por 20 min', ok: () => fi() >= 10, need: 'Círculo Estelar 11' },
  { id: 'lirio', name: 'Lírio-lunar', dur: 28800, cost: 3600, txt: '3 h de produção e xp para a raposa', ok: () => S.awakenings >= 1, need: '1 Despertar' },
];
const SEED_ICO = {
  luz: '<svg viewBox="0 0 40 40"><path d="M20 36V18M20 26l-7-6M20 24l7-7" stroke="#2f8a4a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="20" cy="14" r="6" fill="#fff3a0" stroke="#05060c" stroke-width="2"/><circle cx="12" cy="19" r="4" fill="#ffe066" stroke="#05060c" stroke-width="2"/><circle cx="28" cy="16" r="4" fill="#ffe066" stroke="#05060c" stroke-width="2"/></svg>',
  cogu: '<svg viewBox="0 0 40 40"><path d="M16 36v-12h8v12Z" fill="#f2ead8" stroke="#05060c" stroke-width="2"/><path d="M6 25c0-10 6-16 14-16s14 6 14 16Z" fill="#9a5ae0" stroke="#05060c" stroke-width="2.4"/><circle cx="14" cy="19" r="2.4" fill="#e8dcff"/><circle cx="24" cy="15" r="2" fill="#e8dcff"/><circle cx="27" cy="21" r="2.2" fill="#e8dcff"/></svg>',
  estrela: '<svg viewBox="0 0 40 40"><path d="M20 38V22" stroke="#2f8a4a" stroke-width="3"/><path d="M20 4l4.5 9.5 10 1.3-7.3 7 1.9 10L20 27l-9.1 4.8 1.9-10-7.3-7 10-1.3Z" fill="#ffd36a" stroke="#05060c" stroke-width="2.2" stroke-linejoin="round"/><circle cx="20" cy="17" r="3.5" fill="#ff8a3a"/></svg>',
  lirio: '<svg viewBox="0 0 40 40"><path d="M20 38V24" stroke="#2f8a4a" stroke-width="3"/><path d="M20 26c-9-2-13-10-12-18 5 3 9 8 12 18Zm0 0c9-2 13-10 12-18-5 3-9 8-12 18Zm0 0c-3-8-3-16 0-22 3 6 3 14 0 22Z" fill="#dfe8ff" stroke="#05060c" stroke-width="2.2" stroke-linejoin="round"/><circle cx="20" cy="20" r="2" fill="#9fd8ff"/></svg>',
};
const GARV = { on: false, sig: '', g: null, plots: [], built: [] , spark: null };
const GARDEN_POS = { a: 0.9, r: 26 }, GARDEN_X = Math.sin(0.9) * 26, GARDEN_Z = Math.cos(0.9) * 26; // v259: dentro da muralha
const gardenMult = () => S.garden && S.garden.buff > Date.now() ? 1.5 : 1;
const gardenSlots = () => 3 + (fi() >= 7 ? 1 : 0) + (fi() >= 14 ? 1 : 0) + (S.awakenings >= 1 ? 1 : 0);
function gardenPlot(i) { const P = S.garden.plots; while (P.length <= i) P.push(null); return P[i]; }
function plotGrowth(p, now = Date.now()) { return p ? Math.max(0, Math.min(1, (now - p.t0) / (p.dur * 1000))) : 0; }
function gardenReadyN() { if (!S.garden) return 0; let n = 0; const k = gardenSlots(); for (let i = 0; i < k; i++) { const p = S.garden.plots[i]; if (p && plotGrowth(p) >= 1) n++; } return n; }
const seedCost = sd => Math.max(50, (mps() + mpc()) * sd.cost);
function gardenPlant(i, id) {
  const sd = SEEDS.find(s => s.id === id); if (!sd || !sd.ok() || i >= gardenSlots() || gardenPlot(i)) return; const gr = reinoS().sem > 0, c = gr ? 0 : seedCost(sd); if (S.mana < c) return;
  S.mana -= c; if (gr) S.reino.sem--; /* v287: semente da Vila do Moinho */ S.garden.plots[i] = { s: id, t0: Date.now(), dur: Math.round(sd.dur * (1 - 0.04 * amz('elfica')) * (has('regador') ? 0.75 : 1)) }; SND.play('melhoria'); GARV.sig = ''; renderGarden();
  if (THREEOK) { const P = GARV.plots[i]; if (P) burst3(P.clone().setY(0.8), 14, '#8adf6a'); }
}
function gardenHarvest(i, quiet) {
  const p = gardenPlot(i); if (!p || plotGrowth(p) < 1) return null; const P = (mps() + mpc()) * (has('adubo') ? 2 : 1) * efM('garden'), parts = [], G = S.garden;
  if (p.s === 'luz') { const v = P * 480; gain(v); parts.push(`+${fmt(v)} de mana`); }
  if (p.s === 'cogu') { const v = P * 1800; gain(v); parts.push(`+${fmt(v)} de mana`); const sh = Math.ceil((hordesOpen() ? shardPer(hordeLvl()) : 2) * 15 * (has('adubo') ? 2 : 1)); S.shards += sh; parts.push(`+${fmt(sh)} Fragmentos`); }
  if (p.s === 'estrela') { G.buff = Math.max(G.buff || 0, Date.now()) + 1200 * 1000; const v = P * 600; gain(v); parts.push(`×1,5 na produção por 20 min`, `+${fmt(v)} de mana`); }
  if (p.s === 'lirio') { const v = P * 10800; gain(v); parts.push(`+${fmt(v)} de mana`); petXp(400 + 20 * petLv()); parts.push('xp para a raposa'); }
  G.plots[i] = null; G.harv = (G.harv || 0) + 1; G.kinds = G.kinds || {}; G.kinds[p.s] = (G.kinds[p.s] || 0) + 1; GARV.sig = '';
  if (THREEOK && GARV.plots[i]) { const w = GARV.plots[i].clone().setY(1); burst3(w, 22, p.s === 'cogu' ? '#c48cff' : p.s === 'lirio' ? '#bfe6ff' : '#ffe066'); if (!quiet) { const sc = toScreen(w); const vr = $('view').getBoundingClientRect(); flyGems(sc.x, sc.y, 'mana', 7); } }
  if (!quiet) { SND.play('reliquia'); toast(`${SEEDS.find(s => s.id === p.s).name} colhida: ${parts.join(', ')}.`, 3500); }
  return parts;
}
function gardenHarvestAll() { let n = 0; for (let i = 0; i < gardenSlots(); i++) if (gardenHarvest(i, true)) n++; if (n) { SND.play('reliquia'); toast(`Você colheu ${n} planta${n > 1 ? 's' : ''} do jardim.`, 3000); flyFrom($('garAll'), 'mana', 12); } renderGarden(); }
function gardenHit(x, y) {
  if (!GARV.g || !GARV.g.visible) return false;
  for (let i = 0; i < GARV.plots.length; i++) { const p = S.garden.plots[i]; if (!p || plotGrowth(p) < 1) continue; const s = toScreen(_pv.copy(GARV.plots[i]).setY(0.9));
    if (Math.hypot(s.x - x, s.y - y) < 36) { gardenHarvest(i); return true; } }
  return false;
}
function renderGarden() {
  if (!GARV.on) return; const k = gardenSlots(), now = Date.now(), L = $('garPlots');
  const sig = k + '|' + SEEDS.map(s => s.ok() ? 1 : 0).join('') + '|' + S.garden.plots.slice(0, k).map(p => p ? p.s + (plotGrowth(p, now) >= 1 ? 'r' : 'g') : '-').join(',') + '|' + Math.floor(now / 1000);
  if (sig.split('|').slice(0, 3).join('|') !== GARV.sig.split('|').slice(0, 3).join('|')) {
    L.innerHTML = '';
    for (let i = 0; i < 6; i++) { const d = document.createElement('div'); d.className = 'gplot'; L.appendChild(d);
      if (i >= k) { const miss = [[fi() >= 7, 'Abre no Círculo Estelar 8'], [fi() >= 14, 'Abre no Círculo Estelar 15'], [S.awakenings >= 1, 'Abre com 1 Despertar']].filter(c => !c[0]); d.classList.add('lock'); d.innerHTML = `<div class="gico">🔒</div><b>Canteiro fechado</b><small>${(miss[i - k] || [0, ''])[1]}</small>`; continue; }
      const p = gardenPlot(i);
      if (!p) { d.classList.add('empty'); d.innerHTML = '<b>Canteiro vazio</b><small>Escolha uma semente:</small><div class="gseeds"></div>'; const R = d.querySelector('.gseeds');
        SEEDS.forEach(sd => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gseed'; b.dataset.seed = sd.id; b.dataset.i = i;
          b.innerHTML = `${SEED_ICO[sd.id]}<span></span><em></em>`; b.querySelector('span').textContent = sd.name; b.querySelector('em').textContent = sd.ok() ? `${fmtTime(sd.dur * (1 - 0.04 * amz('elfica')) * (has('regador') ? 0.75 : 1))}` : sd.need; b.title = sd.ok() ? `${sd.name}: ${sd.txt}` : `Abre com ${sd.need}`;
          if (!sd.ok()) b.disabled = true; b.addEventListener('click', () => gardenPlant(i, sd.id)); R.appendChild(b); });
        continue; }
      const sd = SEEDS.find(s => s.id === p.s), rd = plotGrowth(p, now) >= 1; d.classList.add(rd ? 'ready' : 'grow');
      d.innerHTML = `<div class="gico">${celStr(SEED_ICO[p.s])}</div><b></b><small class="gtxt"></small><div class="meter"><i></i></div>${rd ? '<button class="btn small" type="button">Colher</button>' : ''}`;
      d.querySelector('b').textContent = sd.name; if (rd) d.querySelector('button').addEventListener('click', () => { gardenHarvest(i); renderGarden(); });
    }
  }
  GARV.sig = sig;
  [...L.children].forEach((d, i) => { const p = S.garden.plots[i]; if (!p || i >= k) { d.querySelectorAll('.gseed').forEach(b => { const sd = SEEDS.find(s => s.id === b.dataset.seed); if (sd.ok()) { const gr = reinoS().sem > 0, c = gr ? 0 : seedCost(sd); b.classList.toggle('poor', S.mana < c); { const h = `${gr ? 'Grátis' : priceH('mana', c)} · ${fmtTime(Math.round(sd.dur * (1 - 0.04 * amz('elfica')) * (has('regador') ? 0.75 : 1)))}`, em = b.querySelector('em'); if (em.dataset.h !== h) { em.dataset.h = h; em.innerHTML = h; } } } }); return; }
    const g = plotGrowth(p, now), m = d.querySelector('.meter > i'), t = d.querySelector('.gtxt'); if (m) m.style.width = (g * 100).toFixed(1) + '%';
    if (t) t.textContent = g >= 1 ? SEEDS.find(s => s.id === p.s).txt : `Pronta em ${fmtTime(Math.ceil((p.t0 + p.dur * 1000 - now) / 1000))}`; });
  const rn = gardenReadyN(); $('garAll').hidden = rn < 2;
  const bf = (S.garden.buff || 0) - now; $('garBuff').hidden = !(bf > 0); if (bf > 0) $('garBuff').textContent = `Flor-estrela: produção ×1,5 por mais ${fmtTime(Math.ceil(bf / 1000))}`;
}
// ---- 3D: canteiros de terra com borda de madeira e plantas que crescem ----
function soilCanvas() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#6a4a32'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 5; i++) { const y = 12 + i * 26; g.fillStyle = '#7d5a3c'; g.fillRect(0, y, 128, 12); g.fillStyle = '#54381f'; g.fillRect(0, y + 12, 128, 3); }
  for (let i = 0; i < 90; i++) { g.fillStyle = Math.random() < 0.5 ? '#8a6848' : '#4a3020'; g.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 3, 2); } return c; }
function buildGarden() {
  const G = new THREE.Group(), x0 = Math.sin(GARDEN_POS.a) * GARDEN_POS.r, z0 = Math.cos(GARDEN_POS.a) * GARDEN_POS.r; G.position.set(x0, Math.max(0, landH(GARDEN_POS.r)), z0); G.rotation.y = Math.atan2(-x0, -z0); G.scale.setScalar(1.3);
  const parts = new THREE.Group(), soil = std('#ffffff', { map: _tex(soilCanvas(), 1, 1) }), wood = std('#9a6a3a', { map: _tex(barkCanvas(), 1, 1) });
  GARV.local = [];
  for (let i = 0; i < 6; i++) { const cx = (i % 3 - 1) * 2.3, cz = (Math.floor(i / 3) - 0.5) * 2.3; GARV.local.push([cx, cz]);
    parts.add(mesh(new THREE.BoxGeometry(1.8, 0.28, 1.8), soil, cx, 0.14, cz));
    [[0, 0.96, 2.04, 0.14], [0, -0.96, 2.04, 0.14], [0.96, 0, 0.14, 1.78], [-0.96, 0, 0.14, 1.78]].forEach(([dx, dz, w, d]) => parts.add(mesh(new THREE.BoxGeometry(w, 0.36, d), wood, cx + dx, 0.18, cz + dz))); }
  // cerquinha baixa nos cantos e uma placa
  [[-3.7, -2.6], [3.7, -2.6], [-3.7, 2.6], [3.7, 2.6]].forEach(([x, z]) => parts.add(mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.9, 6), wood, x, 0.45, z)));
  const sign = mesh(new THREE.BoxGeometry(1.2, 0.6, 0.1), wood, 0, 0.95, 2.95); parts.add(sign); parts.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 5), wood, 0, 0.45, 2.95));
  G.add(mergeByMat(parts)); scene.add(G); G.updateMatrixWorld(true);
  GARV.plots = GARV.local.map(([cx, cz]) => new THREE.Vector3(cx, 0, cz).applyMatrix4(G.matrixWorld));
  GARV.g = G; GARV.built = []; GARV.sparkM = new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,230,1)', 'rgba(255,220,120,.5)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
}
const PLANT_MATS = {};
function plantMat(k) { if (!PLANT_MATS[k]) { const M = { stem: () => std('#3f9a4a'), leaf: () => std('#5fc05a'), bulb: () => glow('#ffe066', 0.9), cap: () => std('#9a5ae0'), capS: () => std('#f2ead8'), petal: () => std('#ffd36a'), core: () => glow('#ff8a3a', 0.6), lily: () => toonMat({ color: '#e6eeff', emissive: '#9fc8ff', emissiveIntensity: 0.35 }), seed: () => std('#5a3a22') }; PLANT_MATS[k] = M[k](); PLANT_MATS[k].userData.keep = true; } return PLANT_MATS[k]; }
function plantModel(id) {
  const g = new THREE.Group(), m = plantMat;
  if (id === 'luz') { [[0, 0], [-0.3, 0.2], [0.3, 0.15]].forEach(([x, z], k) => { const h = 0.8 + k * 0.15; const st = mesh(new THREE.CylinderGeometry(0.035, 0.05, h, 5), m('stem'), x, h / 2, z); st.rotation.z = x * 0.6; g.add(st); g.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), m('bulb'), x * 1.5, h, z)); });
    [-1, 1].forEach(s => { const l = mesh(new THREE.SphereGeometry(0.2, 6, 4), m('leaf'), s * 0.18, 0.25, 0); l.scale.set(1.4, 0.35, 0.6); l.rotation.z = s * 0.5; g.add(l); }); }
  if (id === 'cogu') { [[0, 0, 1], [0.4, 0.25, 0.7], [-0.35, -0.2, 0.6]].forEach(([x, z, s]) => { g.add(mesh(new THREE.CylinderGeometry(0.1 * s, 0.13 * s, 0.6 * s, 7), m('capS'), x, 0.3 * s, z)); const c = mesh(new THREE.SphereGeometry(0.36 * s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m('cap'), x, 0.58 * s, z); g.add(c);
    [[0.15, 0.2], [-0.18, 0.12], [0.02, -0.2]].forEach(([a, b]) => g.add(mesh(new THREE.SphereGeometry(0.05 * s, 5, 4), m('capS'), x + a * s, 0.58 * s + 0.26 * s, z + b * s))); }); }
  if (id === 'estrela') { g.add(mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.1, 5), m('stem'), 0, 0.55, 0)); const st = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 5), m('petal'), 0, 1.15, 0.05); st.rotation.x = Math.PI / 2 - 0.35; g.add(st); g.add(mesh(new THREE.SphereGeometry(0.14, 8, 6), m('core'), 0, 1.17, 0.12));
    [-1, 1].forEach(s => { const l = mesh(new THREE.SphereGeometry(0.22, 6, 4), m('leaf'), s * 0.2, 0.45, 0); l.scale.set(1.4, 0.3, 0.6); l.rotation.z = s * 0.45; g.add(l); }); }
  if (id === 'lirio') { g.add(mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.9, 5), m('stem'), 0, 0.45, 0)); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, p = mesh(new THREE.SphereGeometry(0.2, 7, 5), m('lily'), Math.sin(a) * 0.2, 1.05, Math.cos(a) * 0.2); p.scale.set(0.6, 1.5, 0.35); p.rotation.set(Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6); g.add(p); }
    g.add(mesh(new THREE.SphereGeometry(0.08, 6, 5), m('bulb'), 0, 1.0, 0)); [-1, 1].forEach(s => { const l = mesh(new THREE.SphereGeometry(0.26, 6, 4), m('leaf'), s * 0.25, 0.12, 0.1); l.scale.set(1.5, 0.25, 0.7); g.add(l); }); }
  return mergeByMat(g);
}
/* ================= POÇO DOS DESEJOS (v160) ================= */
// um poço na clareira: tocar nele joga uma moeda de mana (1 min de produção); a cada 10 min ele enche de novo; o prêmio é sorteado
const WELL_X = Math.sin(-0.9) * 29, WELL_Z = Math.cos(-0.9) * 29; // v259: dentro da muralha
const WELL = { a: -0.9, r: 29, g: null, water: null, spark: null, coin: null, ct: -1, cx: null, pend: null, wish: 0 };
const wellMult = () => S.well && S.well.wishUntil > Date.now() ? 2 : 1;
const wellReady = () => Date.now() >= ((S.well && S.well.next) || 0);
function buildWell() {
  const G = new THREE.Group(), x0 = Math.sin(WELL.a) * WELL.r, z0 = Math.cos(WELL.a) * WELL.r; G.position.set(x0, Math.max(0, landH(WELL.r)), z0); G.rotation.y = Math.atan2(-x0, -z0) + 0.6; G.scale.setScalar(1.25);
  const parts = new THREE.Group(), stone = std('#9aa0b5', { map: _tex(cobbleCanvas(), 2, 0.6) }), wood = std('#8a5a32', { map: _tex(barkCanvas(), 1, 1) }), roof = std('#c4384a');
  parts.add(mesh(new THREE.CylinderGeometry(1.5, 1.6, 1.2, 16, 1, true), stone, 0, 0.6, 0)); parts.add(mesh(new THREE.TorusGeometry(1.52, 0.18, 6, 18), stone, 0, 1.2, 0)); parts.children[1].rotation.x = Math.PI / 2;
  parts.add(mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.2, 16), stone, 0, 0.1, 0));
  [-1, 1].forEach(s => parts.add(mesh(new THREE.BoxGeometry(0.2, 2.6, 0.2), wood, s * 1.45, 1.6, 0)));
  const ax = mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 8), wood, 0, 2.55, 0); ax.rotation.z = Math.PI / 2; parts.add(ax);
  parts.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 4), wood, 0, 1.9, 0)); parts.add(mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.4, 10), wood, 0, 1.2 + 0.05, 0));
  const cr = mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), wood, 1.7, 2.35, 0); parts.add(cr);
  [-1, 1].forEach(s => { const r = mesh(new THREE.BoxGeometry(3.5, 0.12, 1.5), roof, 0, 3.25, s * 0.62); r.rotation.x = s * 0.62; parts.add(r); });
  G.add(mergeByMat(parts));
  WELL.water = new THREE.Mesh(new THREE.CircleGeometry(1.38, 20), new THREE.MeshBasicMaterial({ color: '#3fa0d8' })); WELL.water.rotation.x = -Math.PI / 2; WELL.water.position.y = 0.95; G.add(WELL.water);
  WELL.spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,230,1)', 'rgba(127,227,212,.55)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); WELL.spark.position.y = 1.4; G.add(WELL.spark);
  WELL.coin = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14), glow('#ffd36a', 0.6)); WELL.coin.visible = false; scene.add(WELL.coin);
  scene.add(G); WELL.g = G; G.updateMatrixWorld(true); WELL.top = new THREE.Vector3(0, 1.1, 0).applyMatrix4(G.matrixWorld);
}
function updateWell(dt, t, war) {
  if (!WELL.g) { if (!THREEOK) return; buildWell(); }
  WELL.g.visible = !war && wellOpen(); if (!WELL.g.visible) { WELL.coin.visible = false; return; }
  const rd = wellReady(), wm = WELL.water.material; wm.color.setRGB(0.25 + (rd ? 0.15 * Math.sin(t * 3) + 0.15 : 0), 0.62 + (rd ? 0.12 * Math.sin(t * 3) + 0.12 : 0), 0.85);
  WELL.spark.visible = rd; if (rd) { WELL.spark.position.y = 1.7 + 0.2 * Math.sin(t * 2.4); WELL.spark.scale.setScalar(1.1 + 0.35 * Math.sin(t * 5)); }
  if (WELL.ct >= 0) { WELL.ct += dt / 0.8; const k = Math.min(1, WELL.ct), C = WELL.coin, a = WELL.cx, b = WELL.top; C.visible = k < 1;
    C.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * 6, a.z + (b.z - a.z) * k); C.rotation.set(t * 12, t * 7, 0);
    if (k >= 1) { WELL.ct = -1; ringFx(b.clone().setY(b.y - 0.1), 1.3, '#bfe6ff'); burst3(b.clone().setY(b.y + 0.3), 18, '#bfe6ff'); wellPrize(); } }
}
function wellHit(x, y) {
  if (!WELL.g || !WELL.g.visible || WELL.ct >= 0) return false; const s = toScreen(_pv.copy(WELL.top).setY(WELL.top.y + 0.6)); if (Math.hypot(s.x - x, s.y - y) > 46) return false;
  if (!wellReady()) { floatText(`Enchendo: ${fmtTime(Math.ceil((S.well.next - Date.now()) / 1000))}`, x, y - 20, '#9fd8ff'); return true; }
  if (!wellThrow()) floatText('Mana insuficiente', x, y - 20, '#ff9a9a'); return true;
}
function wellThrow(auto) { // v260: separado do toque para o Balde Encantado jogar a moeda sozinho (sem aviso)
  WELL.quiet = !!auto;
  const cost = Math.max(10, (mps() + mpc()) * 60); if (S.mana < cost) return false; const s = toScreen(_pv.copy(WELL.top).setY(WELL.top.y + 0.6)), x = s.x, y = s.y;
  S.mana -= cost; S.well.next = Date.now() + (has('moedaprata') ? 360e3 : 600e3); S.well.n = (S.well.n || 0) + 1; floatText(`-${fmt(cost)}`, x, y - 20, '#ffd36a');
  WELL.cx = (mage ? mage.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, TH, 0)).setY(TH + 2.2); WELL.ct = 0; WELL.coin.visible = true; SND.play('compra');
  if (mage && !MIDLE.kind) { MIDLE.kind = 'stomp'; MIDLE.k = 0; MIDLE.dur = 1.0; MIDLE.fired = false; }
  return true;
}
function wellPrize() {
  const P = (mps() + mpc()) * (has('fonte') ? 1.5 : 1) * efM('well'), r = Math.random(), sc = toScreen(_pv.copy(WELL.top).setY(WELL.top.y + 1.5)); let msg;
  if (r < (has('fonte') ? 0.05 : 0.02)) { S.well.wish = (S.well.wish || 0) + 1; S.well.wishUntil = Math.max(S.well.wishUntil || 0, Date.now()) + 300e3; msg = 'Desejo realizado! Toda a produção ×2 por 5 minutos.'; SND.play('reliquia');
    for (let i = 0; i < 3; i++) setTimeout(() => ringFx(WELL.top.clone(), 3 + i * 2.5, ['#ffd36a', '#ff9ab4', '#7fe3d4'][i]), i * 200); flyGems(sc.x, sc.y, 'mana', 14); }
  else if (r < 0.12 && hordesOpen()) { const sh = Math.ceil(shardPer(hordeLvl()) * 6 * (has('fonte') ? 1.5 : 1)); S.shards += sh; msg = `O poço devolveu ${fmt(sh)} Fragmentos!`; flyGems(sc.x, sc.y, 'shard', 8); SND.play('cometa'); }
  else if (r < 0.18) { petXp(60 + 6 * petLv()); msg = 'Uma bolha de sorte foi direto para a raposa: xp extra!'; if (typeof PET !== 'undefined') PET.hop = 0.45; SND.play('cometa'); }
  else { const m = 2 + Math.floor(Math.random() * 9), v = P * 60 * m; gain(v); msg = `O poço devolveu ${m} min de produção: +${fmt(v)} de mana.`; flyGems(sc.x, sc.y, 'mana', 4 + m); SND.play('cometa'); }
  floatText('✦', sc.x, sc.y, '#fff1c8'); if (!WELL.quiet) toast(msg, 3500); WELL.quiet = false;
}
function updateGarden(dt, t, war) {
  if (!GARV.g) { if (!THREEOK) return; buildGarden(); }
  const G = GARV.g; G.visible = !war && gardenOpen(); if (!G.visible) return; const k = gardenSlots(), now = Date.now();
  for (let i = 0; i < 6; i++) { const p = i < k ? S.garden.plots[i] : null, id = p ? p.s : (i < k ? '' : 'x'), B = GARV.built[i] || (GARV.built[i] = { id: null, o: null, sp: null, seed: null });
    if (B.id !== id) { if (B.o) { G.remove(B.o); disposeTree(B.o); B.o = null; } if (B.seed) { G.remove(B.seed); B.seed.geometry.dispose(); B.seed = null; }
      if (p) { B.o = plantModel(p.s); B.o.position.set(GARV.local[i][0], 0.28, GARV.local[i][1]); G.add(B.o); const sd = mesh(new THREE.SphereGeometry(0.22, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), plantMat('seed'), GARV.local[i][0], 0.28, GARV.local[i][1]); sd.scale.y = 0.6; B.seed = sd; G.add(sd); }
      B.id = id; }
    if (!p) { if (B.sp) B.sp.visible = false; continue; }
    const g = plotGrowth(p, now), ready = g >= 1, s = 0.12 + 0.88 * Math.pow(g, 0.7);
    B.o.scale.set(s, s * (ready ? 1 + 0.06 * Math.sin(t * 3 + i) : 1), s); B.o.rotation.y = ready ? Math.sin(t * 1.3 + i) * 0.25 : i * 1.3; B.o.visible = g > 0.03; B.seed.visible = g < 0.5;
    if (ready) { if (!B.sp) { B.sp = new THREE.Sprite(GARV.sparkM); G.add(B.sp); } B.sp.visible = true; B.sp.position.set(GARV.local[i][0], 1.9 + 0.15 * Math.sin(t * 2.5 + i), GARV.local[i][1]); B.sp.scale.setScalar(0.9 + 0.3 * Math.sin(t * 4 + i)); }
    else if (B.sp) B.sp.visible = false; }
}
/* ================= PESCARIA (v156; v265: raridade, metas 10/25/50/100 e melhorias de cada peixe) ================= */
// o peixe que pula no lago tem espécie; tocar nele no ar pesca. Ordem = do mais comum ao mais raro.
// pm = produção que cada meta alcançada dá (os mais raros valem mais); min = minutos de produção que cada pesca rende
const FISH = [
  { id: 'lume', name: 'Peixinho-lume', rar: 'Comum', st: 1, col: '#ff8a3a', p: 0.55, min: 1, sc: 1, pm: 0.01 },
  { id: 'azul', name: 'Truta-azul', rar: 'Incomum', st: 2, col: '#4aa8ff', p: 0.24, min: 3, sc: 1.1, pm: 0.015 },
  { id: 'runa', name: 'Carpa-runa', rar: 'Raro', st: 3, col: '#b06aff', p: 0.13, min: 6, sc: 1.25, xp: 40, pm: 0.02 },
  { id: 'ouro', name: 'Peixe-dourado', rar: 'Muito raro', st: 4, col: '#ffd23a', p: 0.06, min: 15, sc: 1.3, sh: 10, em: 0.35, pm: 0.03 },
  { id: 'estrela', name: 'Peixe-estrela', rar: 'Lendário', st: 5, col: '#7fffe8', p: 0.02, min: 45, sc: 1.5, xp: 300, em: 0.6, pm: 0.05 },
];
const FISH_MARKS = [10, 25, 50, 100];
const FISH_ESC = 1.1; // tamanho no lago: o peixe tem de um terço a metade da altura do mago (pedido do Vander)
const fishMarks = id => { const n = (S.fish && S.fish[id]) || 0; let k = 0; for (const m of FISH_MARKS) if (n >= m) k++; return k; };
const fishMult = () => 1 + FISH.reduce((a, f) => a + f.pm * fishMarks(f.id), 0) * efM('fish');
// chance de cada espécie: Isca Rúnica e as melhorias do Peixinho-lume (fr = multiplicador por espécie)
function fishWeights() { return FISH.map((F, i) => { let w = F.p * (has('isca') && F.min >= 6 ? 2 : 1); for (const u of FISH_UPS) if (u.fr && has(u.id)) w *= u.fr[i]; return w; }); }
const fishGap = () => (has('vara') ? 0.6 : 1) * upMul('fishfreq'), fishAir = () => 1.25 * upMul('fishair');
function fishPick() { const w = fishWeights(), tot = w.reduce((a, b) => a + b, 0); let r = Math.random() * tot, f = FISH[0]; for (let i = 0; i < FISH.length; i++) { if (r < w[i]) { f = FISH[i]; break; } r -= w[i]; } POND.sp = f; POND.caught = false;
  if (POND.especie) for (const id in POND.especie) POND.especie[id].visible = id === f.id; if (POND.fish) POND.fish.scale.setScalar(f.sc * FISH_ESC); }
// lago de perto (pedido do Vander): tocar na água aproxima a câmera para ver os peixes e pescar; "Voltar para a torre" sai
const LAGO = { on: false, k: 0, yaw0: 0, zoom0: 1, v: null };
function lagoHit(x, y) {
  if (LAGO.on || !THREEOK || !pondOpen() || DUEL.st || REI.foc) return false;
  const V = LAGO.v || (LAGO.v = { rc: new THREE.Raycaster(), n: new THREE.Vector2(), pl: new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.22), p: new THREE.Vector3(), cam: new THREE.Vector3(), look: new THREE.Vector3() });
  V.rc.setFromCamera(V.n.set(x / W * 2 - 1, 1 - y / H * 2), camera);
  if (!V.rc.ray.intersectPlane(V.pl, V.p) || Math.hypot(V.p.x - POND.x, V.p.z - POND.z) > POND.r * 1.15) return false;
  LAGO.on = true; LAGO.yaw0 = camYaw; LAGO.zoom0 = camZoomT; document.documentElement.classList.add('lago'); $('lagoVoltar').hidden = false; POND.next = Math.min(POND.next, 1.2); SND.play('toque');
  return true;
}
function lagoSolta() { if (!LAGO.on) return; LAGO.on = false; camYaw = LAGO.yaw0; camZoomT = LAGO.zoom0; document.documentElement.classList.remove('lago'); $('lagoVoltar').hidden = true; }
function lagoCamera(dt, A, L, aspect) {
  if (LAGO.on && (H_.active || DUEL.st || INTRO.on || REI.foc || !pondOpen())) lagoSolta();
  LAGO.k += ((LAGO.on ? 1 : 0) - LAGO.k) * Math.min(1, dt * 3); if (LAGO.k < 0.002 || !LAGO.v) return;
  // olha de fora para dentro, por cima da muralha, com a torre ao fundo
  const d = 8.2 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.min(1, aspect)), el = 1.05, r = Math.hypot(POND.x, POND.z), V = LAGO.v;
  V.cam.set(POND.x + POND.x / r * d * Math.cos(el), d * Math.sin(el), POND.z + POND.z / r * d * Math.cos(el)); V.look.set(POND.x, 0.6, POND.z);
  const k = LAGO.k * LAGO.k * (3 - 2 * LAGO.k); A.lerp(V.cam, k); L.lerp(V.look, k);
}
$('lagoVoltar').addEventListener('click', lagoSolta);
function fishHit(x, y) {
  if (!THREEOK || !POND.fish || !POND.fish.visible || POND.jump <= 0 || POND.caught) return false;
  const s = toScreen(POND.fish.position); if (Math.hypot(s.x - x, s.y - y) > (LAGO.on ? 80 : 48) * (has('pf_azul1') ? 1.35 : 1)) return false; // de perto o toque vale numa área maior que o peixe
  const f = POND.sp || FISH[0], two = has('pf_azul3') && Math.random() < 0.25, q = two ? 2 : 1;
  const P = (mps() + mpc()) * (has('vara') ? 2 : 1) * upMul('fishmana'), v = Math.max(20, P * 60 * f.min) * q; POND.caught = true; POND.jump = Math.min(POND.jump, 0.02);
  const m0 = fishMarks(f.id); gain(v); S.fish[f.id] = (S.fish[f.id] || 0) + q; const m1 = fishMarks(f.id);
  if (f.xp) { const xp = f.xp * q * (f.id === 'runa' ? upMul('fishxp') : 1); petXp(xp); }
  if (f.sh) { const sh = Math.ceil((hordesOpen() ? shardPer(hordeLvl()) : 2) * f.sh * q * upMul('fishsh')); S.shards += sh; }
  floatText(two ? `2× ${f.name}!` : `${f.name}!`, x, y - 30, f.col); flyGems(x, y, 'mana', f.min >= 15 ? 12 : 6); burst3(POND.fish.position.clone(), f.min >= 15 ? 30 : 14, f.col); SND.play(f.min >= 15 || m1 > m0 ? 'reliquia' : 'cometa');
  if (typeof PET !== 'undefined' && PET.hop <= 0) PET.hop = 0.45;
  // v284: sem aviso rápido ao pescar (pedido do Vander): o ganho sobe da água e o resto fica no Diário de Pesca
  floatText('+' + fmt(v), x, y - 6, '#7fe3d4');
  renderFishLog(true); // v265: o diário aberto acompanha na hora (antes ficava parado no número velho, como "9/10")
  POND.rt = 0; POND.rx = POND.fish.position.x; POND.rz = POND.fish.position.z; return true;
}
// retrato do peixe no Diário (o mesmo modelo do lago); sem 3D, o desenho antigo
function fishIco(f, n) { const u = castFoto('peixe:' + f.id); return u ? `<img class="fpic${n ? '' : ' no'}" src="${u}" alt="">` : fishSvg(f.col, n); }
function fishSvg(col, on) { return `<svg viewBox="0 0 60 44"><path d="M8 22c8-12 26-14 36-4l10-8v24l-10-8C34 36 16 34 8 22Z" fill="${on ? col : '#2a3050'}" stroke="${on ? '#05060c' : '#4a5278'}" stroke-width="2.5" stroke-linejoin="round"/>${on ? '<circle cx="17" cy="20" r="2.6" fill="#05060c"/><path d="M26 14q4 8 0 16" fill="none" stroke="#05060c" stroke-width="1.6" opacity=".5"/>' : ''}</svg>`; }
const fishOpen = () => { const L = $('fishList'); const v = L && L.closest('.cview'); return !!(v && !v.hidden && !document.hidden); };
const FLOG = { sig: '' };
function renderFishLog(live) {
  const L = $('fishList'); if (!L) return; if (live && !fishOpen()) return;
  // só remonta quando algo muda (contagem, compra ou se a mana dá para comprar)
  const sig = FISH.map(f => (S.fish[f.id] || 0) + FISH_UPS.filter(u => u.fish === f.id).map(u => has(u.id) ? 'b' : u.req(S) ? (S.mana >= u.cost ? 'y' : 'n') : '-').join('')).join('|');
  $('fishBonus').textContent = `+${pct(fishMult() - 1)} de produção`;
  if (sig === FLOG.sig && L.children.length) { L.querySelectorAll('[data-fup]').forEach(b => { const u = FISH_UPS.find(x => x.id === b.dataset.fup); if (u) { const t = b.querySelector('.pz span'); if (t) t.textContent = fmt(u.cost); } }); return; }
  FLOG.sig = sig; L.innerHTML = '';
  FISH.forEach((f, i) => { const n = S.fish[f.id] || 0, mk = fishMarks(f.id), nx = FISH_MARKS[mk], prev = mk ? FISH_MARKS[mk - 1] : 0;
    const d = document.createElement('div'); d.className = 'frow' + (n ? ' on' : '') + (mk >= 4 ? ' done' : ''); d.style.setProperty('--fc', f.col);
    const bar = FISH_MARKS.map((m, j) => `<i class="${n >= m ? 'ok' : ''}" style="left:${25 * (j + 1)}%"><span>${m}</span></i>`).join(''), fw = mk >= 4 ? 100 : 25 * (mk + (n - prev) / (nx - prev)); // metas com o mesmo espaço entre si
    // aparecem os prêmios já liberados e só o próximo; os outros continuam em segredo
    const meus = FISH_UPS.filter(u => u.fish === f.id).filter(u => has(u.id) || u.req(S) || u.mark === nx);
    const ups = meus.map(u => { const own = has(u.id), ok = u.req(S);
      if (own) return `<div class="fup own"><b>${u.mark}</b><span class="fn"></span><span class="fd">Ativo</span></div>`;
      if (ok) return `<button class="fup buy" type="button" data-fup="${u.id}"${S.mana < u.cost ? ' aria-disabled="true"' : ''}><b>${u.mark}</b><span class="fn"></span>${priceH('mana', u.cost)}</button>`;
      return `<div class="fup lock"><b>${u.mark}</b><span class="fn"></span></div>`; }).join('');
    d.innerHTML = `<div class="plc">${fishIco(f, n)}<span class="lv">${n ? fmt(n) + (n > 1 ? ' pescados' : ' pescado') : 'Nenhum'}</span></div><div class="cx"><b class="fnm"></b><small class="frar">${'★'.repeat(f.st)}<i>${'★'.repeat(5 - f.st)}</i><span>${f.rar}</span></small>
      <div class="nums"></div><div class="fmeta"><div class="fmfill" style="width:${fw}%"></div>${bar}</div></div>${n ? `<div class="fups">${ups}</div>` : ''}`;
    armNums(d, [['Cada pesca', `${f.min} min de mana`, ''], ['Produção', mk ? `+${pct(f.pm * mk)}` : '', mk < 4 ? `+${pct(f.pm * (mk + 1))}` : '']]);
    d.querySelector('.fnm').textContent = n ? f.name : '???';
    d.querySelectorAll('.fup').forEach((el, k) => { const u = meus[k]; el.querySelector('.fn').textContent = n >= u.mark || has(u.id) ? u.name : `Pesque ${u.mark} para abrir o prêmio`; el.title = n >= u.mark || has(u.id) ? `${u.name}: ${u.desc}` : `Pesque ${u.mark} ${f.name} para liberar`;
      if (n >= u.mark) { const s = document.createElement('small'); s.className = 'fdesc'; s.textContent = u.desc; el.appendChild(s); } });
    L.appendChild(d); });
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fup]'); if (!b) return; const u = FISH_UPS.find(x => x.id === b.dataset.fup); if (!u) return;
  if (S.mana < u.cost) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return; } buyUpg(u); FLOG.sig = ''; renderFishLog(); });
setInterval(() => renderFishLog(true), 1000);
/* ================= PRESENTE DO DIA (v151) ================= */
// um presente por dia; cada dia em que se abre um presente avança a sequência. São 30 dias (pedido do Vander): nos dias comuns um prêmio pequeno
// e nos dias 7, 14, 21 e 30 um baú maior; depois do 30 recomeça, e os presentes ficam mais fortes a cada semana completa.
const giftMana = seg => w => ({ mana: (mps() + mpc()) * seg * w });
const giftFrag = n => w => ({ shards: Math.ceil((hordesOpen() ? shardPer(hordeLvl()) : 2) * n * w) });
const giftBau = (horas, runes) => ({ t: `Baú: ${horas} horas de produção e ${runes} Runas`, ic: ['mana', 'rune'], bau: true, f: w => ({ mana: (mps() + mpc()) * horas * 3600 * w, runes }) });
const GIFT_COMUNS = [
  { t: '10 min de produção', ic: ['mana'], f: giftMana(600) },
  { t: 'Fragmentos', ic: ['shard'], f: giftFrag(12) },
  { t: '30 min de produção', ic: ['mana'], f: giftMana(1800) },
  { t: 'Xp da raposa e refeições cheias', ic: ['paw', 'fish'], f: w => ({ xp: Math.round((300 + 30 * petLv()) * w), meals: 1 }) },
  { t: '1 hora de produção', ic: ['mana'], f: giftMana(3600) },
  { t: 'Muitos Fragmentos', ic: ['shard'], f: giftFrag(36) },
];
const GIFT_BAUS = { 7: giftBau(2, 3), 14: giftBau(3, 4), 21: giftBau(4, 5), 30: giftBau(8, 8) };
const GIFTS = []; { let c = 0; for (let d = 1; d <= 30; d++) GIFTS.push(GIFT_BAUS[d] || GIFT_COMUNS[c++ % GIFT_COMUNS.length]); }
const dayStr = (off = 0) => { const d = new Date(Date.now() + off * 86400000); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const giftReady = () => S.gift.last !== dayStr();
const giftNextStreak = () => (S.gift.streak || 0) + 1; // conta dias jogados, não seguidos: perder um dia não zera (pedido do Vander)
function giftOpen(auto) {
  const v = $('giftView'), st = giftNextStreak(), idx = (st - 1) % 30, week = Math.floor((st - 1) / 7), w = 1 + Math.min(0.5, 0.1 * week);
  const u = bauFoto(), L = $('giftDays'); L.innerHTML = '';
  if (u) v.style.setProperty('--bau', `url(${u})`);
  GIFTS.forEach((G, i) => {
    const d = document.createElement('div'); d.className = 'gday' + (G.bau ? ' grande' : '') + (i < idx ? ' got' : i === idx ? ' now' : ''); d.title = G.t; d.setAttribute('aria-label', `Dia ${i + 1}: ${G.t}`);
    d.innerHTML = `<b>${i + 1}</b>` + (G.bau && u ? '<i class="mini"></i>' : ICO3D_IMG[G.ic[0]] ? `<img alt="" src="${ICO3D_IMG[G.ic[0]]}">` : ''); L.appendChild(d);
  });
  $('giftHoje').textContent = `Dia ${idx + 1}: ${GIFTS[idx].t}`;
  $('giftChest').querySelector('.premios')?.remove();
  $('giftStreak').textContent = st > 1 ? `${st}º dia de presente${week ? ` · presentes +${Math.round((w - 1) * 100)}%` : ''}` : 'Cada dia jogado conta. Não precisa ser seguido!';
  $('giftChest').className = BAU_IMG ? 'chest tres' : 'chest'; $('giftRes').textContent = ''; $('giftTake').hidden = false; $('giftTake').disabled = !giftReady(); $('giftClose').hidden = false; $('giftClose').textContent = giftReady() ? 'Abrir depois' : 'Fechar';
  v.hidden = false; GIFT.idx = idx; GIFT.w = w; GIFT.st = st;
}
const GIFT = { idx: 0, w: 1, st: 1 };
function giftTake() {
  if (!giftReady()) return; const G = GIFTS[GIFT.idx], r = G.f(GIFT.w), parts = [];
  S.gift.last = dayStr(); S.gift.streak = GIFT.st; S.gift.total = (S.gift.total || 0) + 1; S.gift.best = Math.max(S.gift.best || 0, GIFT.st);
  if (r.mana) { gain(r.mana); parts.push(`+${fmt(r.mana)} de mana`); flyFrom($('giftChest'), 'mana', 12); }
  if (r.shards) { S.shards += r.shards; parts.push(`+${fmt(r.shards)} Fragmentos`); flyFrom($('giftChest'), 'shard', 10); }
  if (r.xp) { petXp(r.xp); parts.push(`+${fmt(r.xp)} xp para a raposa`); }
  if (r.meals) { S.pet.meals = petMax(); parts.push('refeições cheias'); }
  if (r.runes) { S.runes += r.runes; parts.push(`+${r.runes} Runas Ancestrais`); $('runeLine').hidden = false; flyFrom($('giftChest'), 'rune', 4); }
  $('giftChest').className = BAU_IMG ? 'chest tres open' : 'chest open'; $('giftRes').textContent = parts.join(' · '); $('giftTake').hidden = true; $('giftClose').textContent = 'Fechar'; SND.play('reliquia');
  giftSai(G.ic);
  document.querySelectorAll('#giftDays .gday.now').forEach(d => d.classList.add('got')); save();
  if (THREEOK) burst3(crystal.position, 40, '#ff9ab4');
}
// o prêmio sai voando de dentro do baú, com um clarão de magia atrás e faíscas
function giftSai(ic) {
  const c = $('giftChest'); c.querySelector('.premios')?.remove();
  const img = (cls, n, st) => ICO3D_IMG[n] ? `<img class="${cls}" alt="" src="${ICO3D_IMG[n]}" style="${st}">` : '';
  let h = '<i class="raios"></i>';
  ic.forEach((n, i) => { h += img('grande', n, `--x:${ic.length > 1 ? (i ? 40 : -40) : 0}px;animation-delay:${0.3 + i * 0.15}s`); });
  for (let i = 0; i < 8; i++) h += img('solto', ic[i % ic.length], `--x:${Math.round((i - 3.5) * 27)}px;--y:${-40 - (i * 37) % 70}px;animation-delay:${0.35 + (i % 4) * 0.09}s`);
  for (let i = 0; i < 10; i++) h += `<b style="--x:${Math.round(Math.cos(i * 0.63) * (70 + (i % 3) * 18))}px;--y:${Math.round(Math.sin(i * 0.63) * 62) - 40}px;animation-delay:${0.45 + (i % 5) * 0.12}s"></b>`;
  c.insertAdjacentHTML('beforeend', `<div class="premios" aria-hidden="true">${h}</div>`);
}
// v232: mede o HUD e posiciona as linhas de baixo para nada ficar por cima de nada
function hudFit() {
  const de = document.documentElement, hd = document.querySelector('header.top'), tb = document.querySelector('.topbar'), fb = document.querySelector('.floorbar'); if (!hd) return;
  const top = Math.round(hd.getBoundingClientRect().bottom + 6); de.style.setProperty('--hudTop', top + 'px');
  if (tb) { let h = 0; [...tb.children].forEach(c => { if (c.classList.contains('tright') || c.hidden) return; const r = c.getBoundingClientRect(); if (r.height) h = Math.max(h, r.bottom - tb.getBoundingClientRect().top); }); de.style.setProperty('--hudWall', Math.round(top + Math.max(30, h) + 8) + 'px'); }
  if (fb && fb.offsetHeight) de.style.setProperty('--fbH', fb.offsetHeight + 'px');
}
if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => hudFit()); ['header.top', '.topbar', '.floorbar', '#clock', '#blessChip'].forEach(s => { const el = document.querySelector(s); if (el) ro.observe(el); }); }
window.addEventListener('resize', hudFit);
function chipsFit() { hudFit(); const c = document.querySelector('header.top'); if (!c) return; const r = c.getBoundingClientRect().right; document.documentElement.style.setProperty('--chipsR', Math.round(r + 10) + 'px'); }
function wheelCheck() { return false; } // v231: Roda da Fortuna removida (pedido do Vander)
function giftCheck() { wheelCheck(); chipsFit(); const ok = giftReady(); $('giftBtn').hidden = !ok; return ok; }
/* ================= EXPEDIÇÕES (v144) ================= */
function expReward(E) {
  const l = petLv(), m = mps(), k = (1 + l / 25) * efM('exp'), o = { mana: 0, xp: 0, shards: 0, runes: 0 }, sh = hordesOpen() ? shardPer(hordeLvl()) : 0;
  if (E.id === 'bosque') { o.mana = (m + mpc()) * 600 * k; o.xp = 150 + 10 * l; }
  if (E.id === 'ruinas') { o.mana = m * 1800 * k; o.xp = 500 + 20 * l; o.shards = sh * 15; }
  if (E.id === 'picos')  { o.mana = m * 7200 * k; o.xp = 2000 + 40 * l; o.shards = sh * 40; }
  if (E.id === 'lago')   { o.mana = m * 14400 * k; o.xp = 5000 + 60 * l; o.shards = sh * 60; o.runes = 1 + Math.floor(l / 25); }
  if (has('mapa')) o.mana *= 2; o.mana = Math.max(o.mana, 100); return o;
}
function expStart(id) {
  const E = EXPS.find(e => e.id === id); if (!E || petAway() || petStage() < 1 || petLv() < E.lv) return;
  PET.orb = false; S.pet.exp = { id, end: Date.now() + E.min * 60000 * expSpeed(), dur: E.min * 60000 * expSpeed(), rew: expReward(E) }; PET.leave = 1.2; SND.play('invocacao');
  toast(`${S.pet.name || 'Sua raposa'} partiu para ${E.name}! Volta em ${fmtTime(E.min * 60 * expSpeed())}.`, 5000); _petSig = ''; renderPet();
}
const expDone = () => petAway() && Date.now() >= S.pet.exp.end;
function expClaim() {
  if (!expDone()) return; const X = S.pet.exp, E = EXPS.find(e => e.id === X.id), r = X.rew || expReward(E);
  S.pet.exp = null; S.pet.trips = (S.pet.trips || 0) + 1; gain(r.mana); if (r.shards) S.shards += r.shards; if (r.runes) S.runes += r.runes; petXp(r.xp); SND.play('reliquia');
  const parts = [`+${fmt(r.mana)} de mana`, `+${fmt(r.xp)} xp`]; if (r.shards) parts.push(`+${fmt(r.shards)} Fragmentos`); if (r.runes) parts.push(`+${r.runes} Runa${r.runes > 1 ? 's' : ''} Ancestral${r.runes > 1 ? 'is' : ''}`);
  toast(`Expedição ${E.name}: ${parts.join(', ')}!`, 6000); { const b = document.querySelector('#expList .btn') || $('expList'); flyFrom(b, 'mana', 10); if (r.shards) flyFrom(b, 'shard', 6); }
  if (THREEOK && petG) { burst3(petG.position.clone().setY(petG.position.y + 1), 36, '#ffd36a'); ringFx(petG.position.clone(), 2.4, '#f2c45a'); }
  _petSig = ''; renderPet();
}
function renderExps() {
  const L = $('expList'), l = petLv(), X = S.pet.exp, now = Date.now();
  const sig = (X ? X.id + (expDone() ? 'd' : '') : '-') + '|' + l;
  if (L.dataset.sig !== sig) { L.dataset.sig = sig; L.innerHTML = '';
    EXPS.forEach(E => { const d = document.createElement('div'); d.className = 'exp'; d.dataset.id = E.id;
      d.innerHTML = `<span class="ico"><canvas></canvas></span><div class="ein"><b></b><small></small><div class="meter" hidden><i></i></div></div><button class="btn small" type="button"></button>`;
      drawIcon(d.querySelector('canvas'), icoOf('EXPS', E), { bosque: '#e8453c', ruinas: '#c9a46a', picos: '#7a9ad8', lago: '#9ff3e6' }[E.id] || '#f2b45a'); d.querySelector('b').textContent = `${E.name} · ${E.min < 60 ? E.min + ' min' : E.min / 60 + ' h'}`; d.querySelector('small').textContent = E.txt;
      d.querySelector('button').addEventListener('click', () => { if (S.pet.exp && S.pet.exp.id === E.id) expClaim(); else expStart(E.id); }); L.appendChild(d); });
  }
  L.querySelectorAll('.exp').forEach(d => { const E = EXPS.find(e => e.id === d.dataset.id), b = d.querySelector('button'), mt = d.querySelector('.meter'), mine = X && X.id === E.id;
    d.classList.toggle('on', !!mine); mt.hidden = !mine;
    if (mine) { const left = Math.max(0, X.end - now); mt.firstChild.style.width = (100 - left / ((X.dur || E.min * 60000) / 100)) + '%'; b.disabled = left > 0; b.textContent = left > 0 ? `Volta em ${fmtTime(left / 1000)}` : 'Receber'; }
    else { const lock = l < E.lv || petStage() < 1; b.disabled = lock || !!X; b.textContent = lock ? `Nível ${E.lv}` : X ? 'Ocupada' : 'Enviar'; } });
}
/* ================= GUARDA-ROUPA (v141) ================= */
const skinOwned = (kind, sk) => !sk.req || !!(S.skins.own && S.skins.own[kind + ':' + sk.id]);
function skinCheck() { // libera de vez o que já cumpriu a meta
  const o = S.skins.own || (S.skins.own = {}); let nw = null;
  for (const kind of ['mage', 'pet', 'hat']) for (const sk of SKINS[kind]) if (sk.req && !o[kind + ':' + sk.id] && sk.req(S)) { o[kind + ':' + sk.id] = 1; nw = sk; }
  if (nw && booted) { $('cosDot').dataset.sk = '1'; }
}
const skinSig = () => S.skins.mage + '|' + S.skins.pet + '|' + (S.skins.hat || '') + '|' + Object.keys(S.skins.own || {}).length;
function skinPetPal(st) { if (!st) return null; const sk = SKINS.pet.find(k => k.id === S.skins.pet); return sk && sk.c ? sk.c : null; }
function applyMageSkin() {
  if (!THREEOK || !mage || !mage.userData.mats) return; const sk = SKINS.mage.find(k => k.id === S.skins.mage) || SKINS.mage[0], M = mage.userData.mats;
  M.robeM.color.set(sk.c[0]); M.robe2.color.set(sk.c[1]); M.forro.color.set(sk.c[1]); M.capeM.color.set(sk.c[2]); if (M.robeM.map) [M.robeM, M.robe2, M.forro, M.capeM].forEach(m => m.color.multiplyScalar(ROBE_K)); M.gold.color.set(sk.c[3]); if (M.goldD) M.goldD.color.set(sk.c[3]);
  festaManto(sk.fest || '');
}
function wearSkin(kind, id) {
  const sk = SKINS[kind].find(k => k.id === id); if (!sk || !skinOwned(kind, sk)) return;
  S.skins[kind] = id; SND.play('compra');
  if (kind === 'mage') { applyMageSkin(); if (THREEOK && mage) burst3(mage.position.clone().setY(mage.position.y + 1.5), 30, sk.c[3]); }
  else { PET.skinDirty = true; if (THREEOK && petG) burst3(petG.position.clone().setY(petG.position.y + 0.7), 24, kind === 'hat' ? sk.col[0] : (sk.c && sk.c.fur) || '#f08a3a'); if (kind === 'hat' && PET.hop <= 0) PET.hop = 0.45; }
  _petSig = ''; renderWardrobe();
}
function renderWardrobe() {
  for (const kind of ['mage', 'pet', 'hat']) {
    const L = $(kind === 'mage' ? 'wrMage' : kind === 'hat' ? 'wrHat' : 'wrPet'); L.innerHTML = ''; const cur = S.skins[kind] || (kind === 'hat' ? 'none' : '');
    for (const sk of SKINS[kind]) {
      const own = skinOwned(kind, sk), on = cur === sk.id, b = document.createElement('button');
      b.type = 'button'; b.className = 'wr' + (on ? ' on' : '') + (own ? '' : ' lock'); b.disabled = !own;
      const cols = kind === 'hat' ? sk.col : kind === 'mage' ? sk.c : sk.c ? [sk.c.fur, sk.c.cream, sk.c.dark] : ['#f08a3a', '#fff1dc', '#3a2418'];
      b.innerHTML = `<span class="sw">${cols.map(c => `<i style="background:${c}"></i>`).join('')}</span><b></b><small></small>`;
      b.querySelector('b').textContent = sk.name; b.querySelector('small').textContent = on ? 'Usando' : own ? 'Vestir' : sk.rt;
      b.addEventListener('click', () => wearSkin(kind, sk.id)); L.appendChild(b);
    }
  }
}
