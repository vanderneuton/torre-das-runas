/* ===== CHUVA DE RUNAS (R155): por 20 s runas douradas caem do céu na clareira; cada uma tocada vale 4 s de produção ===== */
const RUNC = { st: '', next: 300, t: 0, dur: 20, every: 0.3, sp: 0, n: 0, v: 0, max: 16, drops: [], pts: null, force: false, rnd: Math.random };
function runcTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.translate(32, 32); g.beginPath(); g.moveTo(0, -27); g.lineTo(20, 0); g.lineTo(0, 27); g.lineTo(-20, 0); g.closePath(); g.fillStyle = '#ffd24a'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#3a2208'; g.stroke();
  g.beginPath(); g.moveTo(0, -18); g.lineTo(12, 0); g.lineTo(0, 18); g.lineTo(-12, 0); g.closePath(); g.fillStyle = '#fff3b0'; g.fill();
  g.strokeStyle = '#a2580c'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 10); g.moveTo(0, -4); g.lineTo(6, -9); g.moveTo(0, 3); g.lineTo(-6, -2); g.stroke();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
function runcBuild() { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RUNC.max * 3), 3).setUsage(THREE.DynamicDrawUsage)); geo.setDrawRange(0, 0);
  RUNC.pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: runcTex(), size: 3.6, sizeAttenuation: true, transparent: true, alphaTest: 0.35, depthWrite: false })); RUNC.pts.frustumCulled = false; RUNC.pts.renderOrder = 5; scene.add(RUNC.pts); }
function runcStart() { if (!RUNC.pts) runcBuild(); RUNC.st = 'on'; RUNC.t = 0; RUNC.sp = 0; RUNC.n = 0; RUNC.v = 0; RUNC.drops.length = 0; RUNC.pts.visible = true; SND.play('cometa');
  toast((S.runcs || 0) ? 'Chuva de Runas! Toque nas runas douradas antes que caiam no chão.' : 'Chuva de Runas! Por 20 segundos, runas douradas caem do céu. Toque nelas antes que cheguem ao chão: cada uma vale 4 segundos de produção.', 5000); }
function runcEnd() { RUNC.st = ''; RUNC.drops.length = 0; if (RUNC.pts) { RUNC.pts.visible = false; RUNC.pts.geometry.setDrawRange(0, 0); } RUNC.next = 480 + RUNC.rnd() * 300;
  S.runcs = (S.runcs || 0) + 1; S.runcBest = Math.max(S.runcBest || 0, RUNC.n); toast(RUNC.n ? `Chuva de Runas acabou: você pegou ${RUNC.n} runas (+${fmt(RUNC.v)} de mana).` : 'A Chuva de Runas passou sem nenhuma runa pega.', 4000); if (typeof checkAchs === 'function') checkAchs(); }
function runcTick(dt, t, war) {
  if (!RUNC.st) { if (!war && (S.totalClicks >= 500 || RUNC.force)) { RUNC.next -= dt; if (RUNC.next <= 0 || RUNC.force) { RUNC.force = false; runcStart(); } } return; }
  if (war) { runcEnd(); return; } RUNC.t += dt;
  if (RUNC.t < RUNC.dur) { RUNC.sp -= dt; if (RUNC.sp <= 0 && RUNC.drops.length < RUNC.max) { RUNC.sp = RUNC.every; const p = chestSpot(); if (p) { const sp = 2.6 + RUNC.rnd() * 1.4; RUNC.drops.push({ x: p.x + (RUNC.rnd() - 0.5) * 3, y: 11 + RUNC.rnd() * 3, z: p.z + (RUNC.rnd() - 0.5) * 3, vy: sp, ph: RUNC.rnd() * 6.28 }); } } }
  else if (!RUNC.drops.length) { runcEnd(); return; }
  const a = RUNC.pts.geometry.attributes.position, arr = a.array; let k = 0;
  for (let i = 0; i < RUNC.drops.length; i++) { const d = RUNC.drops[i]; d.y -= d.vy * dt; if (d.y <= 0.6) { burst3(_runcV.set(d.x, 0.6, d.z), 5, '#c9a24a'); continue; } RUNC.drops[k++] = d;
    arr[(k - 1) * 3] = d.x + Math.sin(t * 2.2 + d.ph) * 0.35; arr[(k - 1) * 3 + 1] = d.y; arr[(k - 1) * 3 + 2] = d.z + Math.cos(t * 1.7 + d.ph) * 0.25; }
  RUNC.drops.length = k; a.needsUpdate = true; RUNC.pts.geometry.setDrawRange(0, k); }
const _runcV = THREEOK ? new THREE.Vector3() : null;
function runcHit(x, y) { if (!THREEOK || RUNC.st !== 'on' || !RUNC.drops.length) return false; const arr = RUNC.pts.geometry.attributes.position.array; let best = -1, bd = 52;
  for (let i = 0; i < RUNC.drops.length; i++) { const s = toScreen(_runcV.set(arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2])), dd = Math.hypot(s.x - x, s.y - y); if (dd < bd) { bd = dd; best = i; } }
  if (best < 0) return false; _runcV.set(arr[best * 3], arr[best * 3 + 1], arr[best * 3 + 2]); RUNC.drops.splice(best, 1);
  const v = Math.max(10, (mps() + mpc()) * 4); gain(v); RUNC.n++; RUNC.v += v; S.runcDrops = (S.runcDrops || 0) + 1;
  floatText(`+${fmt(v)}`, x, y - 18, '#ffd24a'); burst3(_runcV, 14, '#ffd24a'); manaShot(_runcV, { size: 0.8, dur: 0.2, arc: 0.4 }); SND.play('toque'); return true; }
function meteoTick(dt, t, war) {
  if (METEO.wt > 0) { METEO.wt = Math.max(0, METEO.wt - dt * 1.7); const w = METEO.wave; w.visible = METEO.wt > 0; w.scale.setScalar(1 + (1 - METEO.wt) * 6); w.material.opacity = METEO.wt * 0.9; }
  if (war && METEO.st) { meteoHide(); METEO.next = 240; return; }
  if (!METEO.st) { if (!war && (S.totalClicks >= 400 || METEO.force)) { METEO.next -= dt; if (METEO.next <= 0) { METEO.force = false; meteoStart(); } } return; }
  const G = METEO.g, P = METEO.p; METEO.t += dt; METEO.shake = Math.max(0, METEO.shake - dt * 4);
  if (METEO.st === 'fall') { const u = Math.min(1, METEO.t / meteoT()), e = u * u * (0.6 + 0.4 * u);
    G.position.lerpVectors(METEO.a, P, e).y += 1.2; G.rotation.x += dt * 1.6; G.rotation.z += dt * 1.1;
    if (METEO.shake > 0) { G.position.x += (Math.random() - 0.5) * METEO.shake * 0.6; G.position.y += (Math.random() - 0.5) * METEO.shake * 0.6; }
    const hpF = METEO.hp / METEO.max; G.scale.setScalar(1.3 * (0.65 + 0.35 * hpF)); METEO.glow.scale.setScalar(3.2 + 0.4 * Math.sin(t * 12));
    METEO.fire.scale.setScalar(2.3 + 0.25 * Math.sin(t * 15)); METEO.fire.material.rotation = t * 3; if (METEO.rm.emissive) METEO.rm.emissive.setRGB(1, 0.35, 0.1).multiplyScalar((1 - hpF) * (0.55 + 0.25 * Math.sin(t * 20)) + METEO.shake * 0.3);
    const dx = METEO.a.x - P.x, dy = METEO.a.y - P.y, dz = METEO.a.z - P.z, dl = Math.hypot(dx, dy, dz) || 1;
    METEO.tr.forEach((s, i) => { s.material.rotation = t * 2 + i; const d = 1.1 + i * 0.95 + 0.2 * Math.sin(t * 9 + i); s.position.set(G.position.x + dx / dl * d, G.position.y + dy / dl * d, G.position.z + dz / dl * d); s.scale.setScalar(Math.max(0.4, 2.1 - i * 0.24) * (1 + 0.1 * Math.sin(t * 11 + i))); });
    METEO.ring.scale.setScalar(0.6 + 0.6 * u + 0.08 * Math.sin(t * 8)); METEO.ring.material.opacity = 0.35 + 0.5 * u;
    if (u >= 1) { METEO.st = 'crater'; METEO.t = 0; S.craters = (S.craters || 0) + 1; METEO.tr.forEach(s => s.visible = false); G.position.set(P.x, P.y + 0.3, P.z); G.rotation.set(0.3, 0, 0.2); G.scale.setScalar(1.1); METEO.glow.scale.setScalar(1.8); METEO.fire.scale.setScalar(1.2); meteoWave(P.clone().setY(P.y + 0.15), '#ffb04a'); if (METEO.rm.emissive) METEO.rm.emissive.setRGB(0.5, 0.15, 0.05);
      burst3(P.clone().setY(P.y + 0.5), 50, '#a08060'); burst3(P.clone().setY(P.y + 0.8), 20, '#ff8a3a'); SND.play('golpe');
      METEO.ring.material.color.set('#3a2a20'); METEO.ring.material.opacity = 0.55; METEO.ring.scale.setScalar(1.3); METEO.next = (420 + Math.random() * 300) * meteoNx();
      toast('O meteoro caiu e abriu uma cratera! Toque no cristal dele para colher um pouco de mana antes que ele apague.', 4500); } }
  else if (METEO.st === 'crater') { const fo = Math.max(0, 1 - METEO.t / 20); METEO.glow.material.opacity = fo; METEO.fire.material.opacity = fo * fo; METEO.fire.scale.setScalar(1.2 * fo + 0.2 * Math.sin(t * 9) * fo); if (METEO.t > 20) { METEO.ring.material.color.set('#ff7a3a'); METEO.glow.material.opacity = 1; meteoHide(); } }
}
function meteoHit(x, y) {
  if (!THREEOK || !METEO.st || !METEO.g) return false; const P = METEO.g.position, s = toScreen(P); if (Math.hypot(s.x - x, s.y - y) > 70) return false;
  if (METEO.st === 'crater') { const v = Math.max(20, (mps() + mpc()) * 10 * meteoX()); gain(v); floatText(`+${fmt(v)}`, x, y - 20, '#9ff3ff'); burst3(P, 24, '#7fe3ff'); SND.play('cometa'); METEO.ring.material.color.set('#ff7a3a'); METEO.glow.material.opacity = 1; meteoHide(); return true; }
  METEO.hp--; METEO.shake = 1; manaShot(P, { size: 1.0, dur: 0.22, arc: 0.6 }); burst3(P, 8, '#ffb04a'); SND.play('golpe');
  const v = Math.max(1, (mps() + mpc()) * 0.5 * meteoX()); gain(v); floatText(`+${fmt(v)}`, x + (Math.random() - 0.5) * 30, y - 24, '#ffd6a0');
  if (METEO.hp <= 0) meteoBreak(); return true;
}
// R147 (v222): Nós de Ley: de vez em quando um nó de energia brota no chão da clareira; toque nele para ancorá-lo ao cajado: cada nó ancorado dá +10% de produção por 3 min (até 3 nós)
var LEY = { nodes: [], next: 200, on: 0, get wait() { return has('raizley') ? 75 : 45; }, get dur() { return has('raizley') ? 300 : 180; }, get max() { return has('tramaley') ? 4 : 3; }, get per() { return has('tramaley') ? 0.15 : 0.1; }, tex: null, force: false };
function leyMult() { return LEY && LEY.on ? 1 + LEY.per * LEY.on : 1; }
function leyTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 - Math.PI / 2; g.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54); } g.closePath(); g.fillStyle = '#3fd6a8'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#0d2a22'; g.stroke();
  g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 - Math.PI / 2; g.lineTo(64 + Math.cos(a) * 36, 64 + Math.sin(a) * 36); } g.closePath(); g.fillStyle = '#b8fff0'; g.fill();
  g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = '#0d5a46'; g.beginPath(); g.moveTo(64, 40); g.lineTo(64, 88); g.moveTo(64, 52); g.lineTo(82, 40); g.moveTo(64, 64); g.lineTo(46, 52); g.moveTo(64, 76); g.lineTo(80, 88); g.stroke();
  const tx = new THREE.CanvasTexture(c); tx.userData.keep = true; return tx;
}
function leySparkTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.beginPath(); g.moveTo(32, 4); g.lineTo(54, 32); g.lineTo(32, 60); g.lineTo(10, 32); g.closePath(); g.fillStyle = '#7ff5d0'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#0d3a2e'; g.stroke();
  g.beginPath(); g.moveTo(32, 18); g.lineTo(42, 32); g.lineTo(32, 46); g.lineTo(22, 32); g.closePath(); g.fillStyle = '#f0fffa'; g.fill();
  const tx = new THREE.CanvasTexture(c); tx.userData.keep = true; return tx;
}
// R149: visual dos Nós de Ley: fita de mana ondulante do cajado até cada nó ancorado e losangos que sobem do nó
function leyFx(n, t, war) {
  const u = n.g.userData; if (!u.bm) { u.bm = [];
    for (const [c, op] of [['#3fd6a8', 0.6], ['#f0fffa', 0.95]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 18), 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m); u.bm.push(m); }
    if (!LEY.sp) LEY.sp = leySparkTex(); u.sp = [];
    for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: LEY.sp, transparent: true, depthWrite: false })); s.userData.ph = i / 4; n.g.add(s); u.sp.push(s); }
    u.a = new THREE.Vector3(); u.b = new THREE.Vector3(); }
  const on = n.st === 'on' && !war; u.bm.forEach(m => m.visible = on); u.sp.forEach(s => s.visible = on); if (!on) return;
  staffTip(u.a); u.rune.getWorldPosition(u.b); const k = Math.min(1, n.t / 3);
  u.bm.forEach((m, i) => { duelRibbon(m, u.a, u.b, (i ? 0.05 : 0.16) * (0.7 + 0.3 * Math.sin(t * 6 + n.ph)) * k, 0.12); m.material.opacity = (i ? 0.95 : 0.6) * k; });
  u.sp.forEach(s => { const f = (t * 0.5 + s.userData.ph) % 1, a = s.userData.ph * 6.283 + t; s.position.set(Math.cos(a) * 0.9 * (1 - f), 0.3 + f * 3.2, Math.sin(a) * 0.9 * (1 - f)); s.scale.setScalar(0.5 * (1 - f * 0.7)); s.material.opacity = 1 - f * f; });
}
function leyNode() {
  if (!LEY.tex) LEY.tex = leyTex(); const G = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.9, 6), new THREE.MeshBasicMaterial({ color: '#3fd6a8', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; ring.renderOrder = 2; G.add(ring);
  const rune = new THREE.Sprite(new THREE.SpriteMaterial({ map: LEY.tex, transparent: true, depthWrite: false })); rune.position.y = 1.8; rune.scale.setScalar(2.1); G.add(rune);
  G.userData = { ring, rune }; scene.add(G); return { g: G, st: '', t: 0, p: null, ph: Math.random() * 6 };
}
function leySpawn() {
  let n = LEY.nodes.find(q => !q.st); if (!n) { if (LEY.nodes.length >= LEY.max) return false; n = leyNode(); LEY.nodes.push(n); }
  let p = null; for (let i = 0; i < 6 && !p; i++) { const q = chestSpot(); if (q && !LEY.nodes.some(o => o.st && o.p && o.p.distanceTo(q) < 4)) p = q; } if (!p) return false;
  n.p = p; n.st = 'wait'; n.t = LEY.wait; n.g.position.copy(p); n.g.visible = true; n.g.userData.ring.material.color.set('#3fd6a8'); n.g.scale.setScalar(0.01); SND.play('toque');
  if (!S.leys) toast(`Um Nó de Ley brotou na clareira! Toque nele para ancorá-lo ao cajado: +${Math.round(LEY.per * 100)}% de produção por ${fmtTime(LEY.dur)}.`, 5000);
  return true;
}
function leyTick(dt, t, war) {
  if (!LEY.nodes.length && !(S.totalClicks >= 300 || LEY.force)) return; let on = 0;
  if (!war && (S.totalClicks >= 300 || LEY.force)) { LEY.next -= dt; if (LEY.next <= 0) { LEY.next = 150 + Math.random() * 120; LEY.force = false; leySpawn(); } }
  for (const n of LEY.nodes) { if (!n.st) continue; n.t -= dt; const G = n.g, u = G.userData;
    if (n.st === 'wait') { G.scale.setScalar(Math.min(1, G.scale.x + dt * 2)); u.rune.position.y = 1.8 + 0.25 * Math.sin(t * 2.5 + n.ph); u.rune.material.rotation = 0.15 * Math.sin(t * 2 + n.ph); u.ring.material.opacity = 0.5 + 0.35 * Math.sin(t * 4 + n.ph); if (n.t <= 0) n.st = 'fade'; }
    else if (n.st === 'on') { on++; u.rune.position.y = 2.3 + 0.15 * Math.sin(t * 3 + n.ph); u.rune.material.rotation += dt * 1.5; u.ring.material.opacity = 0.9; u.ring.rotation.z += dt * 0.8; if (n.t <= 0) { n.st = 'fade'; toast('Um Nó de Ley se desfez.', 2500); } }
    else if (n.st === 'fade') { if (G.userData.bm) G.userData.bm.forEach(m => m.visible = false); G.scale.setScalar(Math.max(0, G.scale.x - dt * 2)); if (G.scale.x <= 0.01) { n.st = ''; G.visible = false; } }
    G.visible = !!n.st && !war; leyFx(n, t, war); }
  if (on !== LEY.on) { LEY.on = on; if (typeof _mc === 'object' && _mc) _mc.v = -1; if (on > (S.leyMax || 0)) { S.leyMax = on; if (typeof checkAchs === 'function') checkAchs(); } }
}
function leyHit(x, y) {
  if (!THREEOK) return false; let best = null, bd = 60;
  for (const n of LEY.nodes) { if (n.st !== 'wait') continue; const s = toScreen(n.g.userData.rune.getWorldPosition(new THREE.Vector3())), d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = n; } }
  if (!best) return false; best.st = 'on'; best.t = LEY.dur; S.leys = (S.leys || 0) + 1; best.g.userData.ring.material.color.set('#ffd24a');
  const P = best.g.userData.rune.getWorldPosition(new THREE.Vector3()); manaShot(P, { size: 1.2, dur: 0.35, color: '#b8fff0' }); burst3(P, 20, '#3fd6a8'); SND.play('melhoria');
  floatText(`Nó ancorado! +${Math.round(LEY.per * 100)}% por ${fmtTime(LEY.dur)}`, x, y - 30, '#b8fff0'); if (typeof checkAchs === 'function') checkAchs(); return true;
}
function riftHit(x, y) {
  if (!THREEOK || RIFT.st !== 'open' && !RIFT.ws.some(w => w.on)) return false; let bw = null, bd = 46;
  for (const w of RIFT.ws) { if (!w.on) continue; const s = toScreen(w.s.position), dd = Math.hypot(s.x - x, s.y - y); if (dd < bd) { bd = dd; bw = w; } }
  if (!bw) return false; bw.on = false; bw.pop = 1; (RIFT.bt || (RIFT.bt = new THREE.Vector3())).copy(bw.s.position); RIFT.ba = 1; S.wisps = (S.wisps || 0) + 1; RIFT.kills = (RIFT.kills || 0) + 1;
  const v = Math.max(5, (mps() + mpc()) * 5 * riftX()); gain(v); floatText(`+${fmt(v)}`, x, y - 20, '#e0c8ff'); burst3(bw.s.position, 14, '#c9a0ff'); SND.play('cometa'); return true;
}
// R137: visual da Fenda: raio do cajado até a sombra tocada, sombra que estoura girando, faíscas em espiral entrando na fenda e poça escura no chão
function riftFx(dt, t) {
  const G = RIFT.g; if (!G) return; let F = RIFT.fx;
  if (!F) { F = RIFT.fx = { bm: [], mo: [], q: new THREE.Vector3(), c: new THREE.Vector3() };
    for (const [c, op] of [['#ffffff', 1], ['#b070ff', 0.8]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 18), 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
      m.frustumCulled = false; m.renderOrder = 7; m.visible = false; m.userData.op = op; scene.add(m); F.bm.push(m); }
    const mm = new THREE.SpriteMaterial({ map: spriteTex('rgba(245,230,255,1)', 'rgba(150,80,240,.55)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(mm); s.visible = false; s.renderOrder = 4; scene.add(s); F.mo.push({ s, a: i / 14 * 6.283, r: (i * 0.37) % 1 }); }
    F.pud = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: '#1a0f2e', transparent: true, opacity: 0.5, depthWrite: false }));
    F.pud.rotation.x = -Math.PI / 2; F.pud.renderOrder = 1; F.pud.visible = false; scene.add(F.pud); }
  const k = RIFT.k, on = G.visible && k > 0.01, cam = camera.matrixWorld.elements;
  F.pud.visible = on; F.mo.forEach(m => m.s.visible = on);
  if (on) { const P = RIFT.p; F.pud.position.set(P.x, P.y + 0.06, P.z); F.pud.scale.setScalar((2.2 + 0.15 * Math.sin(t * 3)) * k); F.pud.material.opacity = 0.5 * k;
    F.c.set(P.x + cam[4] * 2.3 * k, P.y + cam[5] * 2.3 * k, P.z + cam[6] * 2.3 * k);
    for (const m of F.mo) { m.r -= dt * 0.45; if (m.r <= 0) m.r += 1; m.a += dt * (1.5 + 3 * (1 - m.r));
      const cx = Math.cos(m.a) * 2.1 * m.r * k, cy = Math.sin(m.a) * 2.9 * m.r * k;
      m.s.position.set(F.c.x + cam[0] * cx + cam[4] * cy, F.c.y + cam[1] * cx + cam[5] * cy, F.c.z + cam[2] * cx + cam[6] * cy); m.s.scale.setScalar((0.2 + 0.5 * m.r) * k); } }
  for (const w of RIFT.ws) { if (!(w.pop > 0)) continue; w.pop -= dt * 3.5;
    if (w.pop <= 0 || w.on) { w.pop = 0; if (!w.on) w.s.visible = false; continue; }
    w.s.visible = true; const e = 1 - w.pop; w.s.position.y += dt * 2.5; w.s.scale.set(1.8 * (1 + e * 0.9) * w.pop, 1.8 * (1 - e * 0.5) * w.pop + 0.05, 1); }
  RIFT.ba = Math.max(0, (RIFT.ba || 0) - dt / 0.3); const bon = RIFT.ba > 0 && RIFT.bt; F.bm.forEach(m => m.visible = !!bon);
  if (bon) { const a = staffTip(F.q); F.bm.forEach((m, i) => { duelRibbon(m, a, RIFT.bt, (i ? 0.24 : 0.07) * (0.4 + 0.6 * RIFT.ba), 0.5); m.material.opacity = m.userData.op * Math.min(1, RIFT.ba * 1.6); }); }
}
function serieCrown(t, war) {
  const n = war ? 0 : Math.min(10, S.serie || 0); let C = mage.userData.crown;
  if (!C) { if (!n) return;
    const mat = new THREE.SpriteMaterial({ map: spriteTex('rgba(255,250,200,1)', 'rgba(255,190,40,.85)'), color: '#ffd24a', depthWrite: false, transparent: true });
    C = mage.userData.crown = new THREE.Group(); C.position.y = 2.45; mage.add(C);
    for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(mat); s.scale.setScalar(0.26); C.add(s); }
  }
  C.visible = n > 0; if (!n) return;
  C.children.forEach((s, i) => { s.visible = i < n; if (i < n) { const a = i / n * Math.PI * 2 + t * 0.9; s.position.set(Math.cos(a) * 0.85, Math.sin(t * 3 + i) * 0.05, Math.sin(a) * 0.85); s.scale.setScalar(0.4 + 0.08 * Math.sin(t * 4 + i * 1.7)); } });
}
const RH = { el: null, gem: null, fill: null, stk: null, sb: null, sm: null, on: -1, n: -1, rh: 0 }, _rv = new THREE.Vector3();
function ritmoHud(war) {
  if (!RH.el) { RH.el = $('ritmoHud'); RH.gem = $('ritmoGem'); if (!RH.el) return; RH.fill = RH.el.querySelector('.rfill'); RH.stk = RH.el.querySelector('.rstk'); RH.sb = RH.stk.querySelector('b'); RH.sm = RH.stk.querySelector('small'); }
  const show = !war && REI.fk < 0.1 && !H_.active && mage && mage.visible;
  // batida que passou sem acerto: a sequência zera
  if (RITMO.stk > 0 && performance.now() / RITMO.P - RITMO.last > 1 + ritmoWin() / RITMO.P) ritmoLose(null, null);
  if (!show) { RH.el.hidden = true; RH.gem.hidden = true; return; }
  mage.updateMatrixWorld(); const p0 = toScreen(_rv.setFromMatrixPosition(mage.matrixWorld)), p1 = toScreen(_rv.set(0, 2.3, 0).applyMatrix4(mage.matrixWorld));
  const h = Math.abs(p0.y - p1.y), rh = Math.round(Math.max(64, Math.min(100, h * 0.9)));
  if (p0.x < -40 || p0.x > W + 40 || p0.y < -40 || p0.y > H + 80) { RH.el.hidden = true; RH.gem.hidden = true; return; }
  RH.el.hidden = false; RH.gem.hidden = false;
  if (rh !== RH.rh) { RH.rh = rh; RH.el.style.setProperty('--rh', rh + 'px'); }
  const win = ritmoWin(); RH.el.style.setProperty('--rz', (win / RITMO.P * 100).toFixed(1) + '%');
  // barra deitada logo abaixo dos pés do mago (fica longe dos botões do topo); a sequência aparece à direita
  const bx = p0.x - rh / 2, by = Math.max(H * 0.2, p0.y + 10);
  RH.el.style.transform = `translate(${Math.round(Math.max(6, Math.min(W - rh - 70, bx)))}px,${Math.round(by)}px)`;
  const ph = performance.now() % RITMO.P, on = ritmoDist() <= win ? 1 : 0;
  RH.fill.style.transform = `scaleX(${(ph / RITMO.P).toFixed(3)})`;
  if (on !== RH.on) { RH.on = on; RH.el.classList.toggle('on', !!on); }
  if (RITMO.lost > 0) { RITMO.lost = Math.max(0, RITMO.lost - 0.04); RH.el.classList.toggle('lost', RITMO.lost > 0); }
  if (RITMO.stk !== RH.n) { RH.n = RITMO.stk; RH.sb.textContent = RITMO.stk ? RITMO.stk + '/' + ritmoMax() : '0'; RH.sm.textContent = RITMO.stk ? '+' + Math.round(ritmoBonus() * 100) + '%' : 'compasso'; RH.stk.classList.toggle('hot', RITMO.stk >= ritmoMax() - 3); }
  if (RITMO.bump) { RITMO.bump = 0; RH.stk.classList.remove('bump'); void RH.stk.offsetWidth; if (!reducedMo()) RH.stk.classList.add('bump'); }
  // brilho grande na ponta do cajado: acende na batida
  const g = toScreen(staffTip(_rv)), f = ritmoFlash();
  RH.gem.style.opacity = f.toFixed(2); RH.gem.style.transform = `translate(${Math.round(g.x)}px,${Math.round(g.y)}px) scale(${(0.45 + f * 0.75).toFixed(2)})`;
}
function ritmoRing(dt) {
  if (!(RITMO.ring > 0)) { if (mage.userData.rRing) mage.userData.rRing.visible = false; return; }
  let r = mage.userData.rRing;
  if (!r) { r = mage.userData.rRing = new THREE.Mesh(new THREE.RingGeometry(0.72, 1.2, 40, 1), new THREE.MeshBasicMaterial({ color: '#7ffff0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); r.renderOrder = 5; r.rotation.x = -Math.PI / 2; r.position.y = 0.12; mage.add(r); }
  RITMO.ring = Math.max(0, RITMO.ring - Math.min(dt, 0.1) * 1.2); const k = 1 - RITMO.ring;
  r.visible = true; r.scale.setScalar(0.6 + k * 2.2); r.material.opacity = Math.min(1, RITMO.ring * 1.8);
}
function cargaAura(dt, t, war) {
  const cf = war || H_.active ? 0 : cargaFrac(), want = cf > 0.35 ? (cf - 0.35) / 0.65 : 0;
  let C = mage.userData.carga;
  if (!C) { if (want <= 0) return;
    const mat = new THREE.SpriteMaterial({ map: spriteTex('rgba(255,250,220,1)', 'rgba(255,205,90,.45)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
    const glow = new THREE.Sprite(mat); glow.position.copy(mage.userData.gem.position); mage.userData.arm.add(glow);
    const motes = new THREE.Group(); motes.position.copy(glow.position); mage.userData.arm.add(motes);
    for (let i = 0; i < 4; i++) { const d = new THREE.Sprite(mat); d.scale.setScalar(0.16); d.userData.a = i / 4 * Math.PI * 2; motes.add(d); }
    C = mage.userData.carga = { glow, motes, mat, k: 0 };
  }
  C.k += (want - C.k) * Math.min(1, dt * 3); const vis = C.k > 0.02; C.glow.visible = C.motes.visible = vis; if (!vis) return;
  const full = cf >= 0.999; C.mat.opacity = Math.min(1, 0.25 + C.k * 0.75);
  C.glow.scale.setScalar(0.5 + C.k * 0.9 + (full ? 0.15 * Math.sin(t * 8) : 0));
  const r = 0.28 + C.k * 0.12;
  for (const d of C.motes.children) { const a = d.userData.a + t * (1.5 + C.k * 2); const up = full ? ((t * 0.8 + d.userData.a / 6.28) % 1) : 0;
    d.position.set(Math.cos(a) * r * (1 - up * 0.6), Math.sin(t * 2 + d.userData.a) * 0.06 + up * 0.9, Math.sin(a) * r * (1 - up * 0.6)); d.scale.setScalar(0.12 + C.k * 0.08 * (1 - up)); }
}
function folegoAura(dt, t) {
  const left = (FOLEGO.until - performance.now()) / 1000, on = left > 0;
  let A = mage.userData.aura;
  if (!A) { if (!on) return;
    const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex('rgba(240,225,255,1)', 'rgba(185,150,255,.45)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    glowS.position.copy(mage.userData.gem.position); mage.userData.arm.add(glowS);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.3, 32, 1), new THREE.MeshBasicMaterial({ color: '#8a4dff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; mage.add(ring);
    const dots = new THREE.Group(); for (let i = 0; i < 6; i++) { const d = new THREE.Sprite(glowS.material); d.scale.setScalar(0.28); const a = i / 6 * Math.PI * 2; d.position.set(Math.cos(a) * 1.18, 0.12, Math.sin(a) * 1.18); dots.add(d); } mage.add(dots);
    A = mage.userData.aura = { glowS, ring, dots, k: 0 };
  }
  A.k += ((on ? 1 : 0) - A.k) * Math.min(1, dt * 5); const blink = on && left < 1.5 ? 0.55 + 0.45 * Math.sin(t * 18) : 1, v = A.k * blink;
  const vis = A.k > 0.02; A.glowS.visible = A.ring.visible = A.dots.visible = vis; if (!vis) return;
  A.glowS.scale.setScalar((0.9 + 0.25 * Math.sin(t * 7)) * v * 1.4); A.glowS.material.opacity = v;
  A.ring.material.opacity = 0.6 * v; A.ring.scale.setScalar(1 + 0.06 * Math.sin(t * 5)); A.dots.rotation.y = t * 1.8;
}
const _mv = THREEOK ? new THREE.Vector3() : null, _mu = THREEOK ? new THREE.Vector3(0, 1, 0) : null;
// v142: o arquimago não fica parado: de tempos em tempos gira o cajado, bate o cajado no chão, olha em volta, se espreguiça ou faz carinho na raposa
const MIDLE = { next: 6, kind: null, k: 0, dur: 1, fired: false };
function mageIdle(dt, t, war) {
  const M = MIDLE, u = mage.userData; let yaw = 0;
  if (war || pulse > 0.3) { M.kind = null; M.next = Math.max(M.next, 4); }
  if (!M.kind) { M.next -= dt; if (M.next <= 0) { const L = ['twirl', 'stomp', 'look', 'stretch', 'twirl', 'look']; if (petG && PET.shown > 0) L.push('pet', 'pet'); M.kind = L[Math.floor(Math.random() * L.length)]; M.k = 0; M.fired = false; M.dur = { twirl: 1.3, stomp: 1.1, look: 3.2, stretch: 2, pet: 2.6 }[M.kind]; } }
  u.arm.rotation.y = 0; u.body.rotation.x = 0; u.body.scale.y = 1;
  if (!M.kind) return 0;
  M.k += dt / M.dur; const k = Math.min(1, M.k), e = Math.sin(Math.PI * k);
  if (M.kind === 'twirl') { u.arm.rotation.y = k * Math.PI * 2 * (k < 1 ? 1 : 0); u.arm.rotation.x -= e * 0.5; if (!M.fired && k > 0.5) { M.fired = true; mage.updateMatrixWorld(true); burst3(u.gem.getWorldPosition(_mv), 10, '#9ff3e6'); } }
  else if (M.kind === 'stomp') { const up = k < 0.55 ? Math.sin(Math.PI * k / 0.55) : 0; u.arm.rotation.x -= up * 0.55; if (!M.fired && k > 0.55) { M.fired = true; ringFx(mage.position.clone(), 2.4, '#7fe3d4'); burst3(mage.position.clone().setY(mage.position.y + 0.2), 12, '#9ff3e6'); } }
  else if (M.kind === 'look') yaw = Math.sin(k * Math.PI * 2) * 0.75 * e;
  else if (M.kind === 'stretch') { u.body.scale.y = 1 + e * 0.07; u.arm.rotation.x -= e * 0.9; u.body.rotation.x = -e * 0.08; }
  else if (M.kind === 'pet') { if (petG) { const want = Math.atan2(petG.position.x, petG.position.z) - camYaw; yaw = Math.atan2(Math.sin(want), Math.cos(want)) * e; } u.body.rotation.x = e * 0.12; u.arm.rotation.x += e * 0.35;
    if (!M.fired && k > 0.4 && PET.happy <= 0 && PET.evo <= 0) { M.fired = true; PET.happy = 0.9; if (petG) { const s = toScreen(_mv.copy(petG.position).setY(petG.position.y + 1.1 * PET_ST[PET.shown].sc)); floatText('♥', s.x, s.y - 6, '#ff7ab0'); } } }
  if (M.k >= 1) { M.kind = null; M.next = 7 + Math.random() * 9; }
  return yaw;
}
const _fpM = THREEOK ? new THREE.Vector3() : null;
function updateMage(dt, t) {
  if (!mage) return;
  if (INTRO.on || (!S.intro && THREEOK && towerG)) { introTick(dt, t); return; }
  mage.position.set(0, TH + 0.4 * TS, 0);
  const war = H_.active, aim = war && H_.aim && H_.aim.hp > 0 ? H_.aim : null;
  // olha para o inimigo que está atacando; fora da horda, para a câmera
  const duel = !war && (DUEL.st === 'ready' || DUEL.st === 'fight'); // v279: no duelo o mago vira para o rival e ergue o cajado
  const want = aim ? Math.atan2(foePos(aim, _fpM).x, _fpM.z) : duel ? Math.atan2(DUEL.g.position.x, DUEL.g.position.z) : camYaw + (MIDLE.yaw || 0);
  let d = want - mage.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); mage.rotation.y += d * Math.min(1, dt * 4);
  const raise = war || duel ? 1 : pulse, A = MANI, h = Math.min(dt, 0.05);
  A.av += ((raise - mageAim) * 160 - A.av * 13) * h; mageAim += A.av * h; // mola: o cajado sobe rápido, passa um pouco e volta
  if (pulse > A.lp + 0.25) { A.sv -= 2.2; A.hvx += 7; } A.lp = pulse; // toque: o mago se agacha e o chapéu pula
  mage.userData.arm.rotation.x = -0.15 - mageAim * 0.35; mage.userData.arm.rotation.z = Math.sin(t * 1.2) * 0.04 - mageAim * 0.25;
  MIDLE.yaw = mageIdle(dt, t, war); mage.userData.body.rotation.z = Math.sin(t * 0.8) * 0.025;
  mage.userData.body.scale.x = mage.userData.body.scale.z = 1 + Math.sin(t * 1.6) * 0.02;
  { const u = mage.userData, A = MANI, h = Math.min(dt, 0.05);
    A.sv += (-A.sq * 220 - A.sv * 14) * h; A.sq += A.sv * h; const q = Math.max(-0.25, Math.min(0.25, A.sq));
    u.body.scale.y *= 1 + q; u.body.scale.x *= 1 - q * 0.5; u.body.scale.z *= 1 - q * 0.5;
    if (u.hat) { const yv = (mage.rotation.y - A.ly) / Math.max(h, 1e-3); A.ly = mage.rotation.y; const wind = (SWAY.g.value || 0) * 0.12 + Math.sin(t * 1.3) * 0.02;
      A.hvz += (-A.hz * 70 - A.hvz * 6 + Math.max(-3, Math.min(3, yv)) * 4 + wind * 70) * h; A.hz += A.hvz * h;
      A.hvx += (-A.hx * 70 - A.hvx * 6 + mageAim * 6) * h; A.hx += A.hvx * h;
      u.hat.rotation.set(Math.max(-0.35, Math.min(0.35, A.hx * 0.6)), 0, Math.max(-0.3, Math.min(0.3, A.hz * 0.5))); }
    if (A.cast) { A.ct += dt; const k = Math.min(1, A.ct / 0.75), e = Math.sin(Math.PI * Math.min(1, k * 1.3)) * (k < 1 ? 1 : 0), ar = u.arm.rotation;
      if (A.cast === 'fogo') { ar.x -= 1.1 * e; u.body.rotation.x += 0.14 * e; }
      else if (A.cast === 'raio') { ar.x -= 1.7 * e; ar.z += 0.3 * e; u.body.scale.y *= 1 + 0.06 * e; }
      else if (A.cast === 'gelo') { ar.x += 0.5 * e; u.body.rotation.x += 0.1 * e; }
      else if (A.cast === 'cura') { ar.z -= 0.7 * e; ar.x -= 0.6 * e; u.body.scale.y *= 1 + 0.05 * e; }
      else if (A.cast === 'cadeia') { ar.y = k * Math.PI * 2 * (k < 1 ? 1 : 0); ar.x -= 0.6 * e; }
      else if (A.cast === 'vento') { u.body.rotation.z += Math.sin(k * Math.PI * 4) * 0.12 * e; ar.y = -k * Math.PI * 2 * (k < 1 ? 1 : 0); }
      if (k >= 1) A.cast = null; }
    if (u.eyes) { A.bl -= dt; if (A.bl <= 0) { A.bt = 0.14; A.bl = Math.random() < 0.2 ? 0.25 : 2 + Math.random() * 3.5; } A.bt = Math.max(0, A.bt - dt); u.eyes.scale.y = A.bt > 0 ? 0.15 : 1; } }
  mage.userData.halo.rotation.x = t * 2.2; mage.userData.halo.rotation.y = t * 1.3; mage.userData.halo.scale.setScalar(1 + mageAim * 0.5);
  folegoAura(dt, t); cargaAura(dt, t, war); ritmoRing(dt); ritmoHud(war); serieCrown(t, war); afinBands(dt); transDrops(t); centFx(dt); focoRunes(t, war); studyBook(dt, t, war); memFx(dt, t, war); alqFx(dt, t, war); fusFx(dt, t, war); forgeFx(dt, t, war); contrScroll(dt, t, war); ecoTick(dt, t, war); duelTick(dt, t, war); riftTick(dt, t, war); riftFx(dt, t); cofreFx(dt, t, war); meteoTick(dt, t, war); leyTick(dt, t, war); updatePet(dt, t, war);
  // raio de mana do cajado até o cristal (ao clicar e durante a horda)
  const k = Math.max(war ? 0.55 + Math.sin(t * 9) * 0.25 : 0, pulse);
  beam.visible = k > 0.02; beam.material.opacity = k * 0.8;
  if (beam.visible) {
    mage.updateMatrixWorld(true); mage.userData.gem.getWorldPosition(beam.position);
    _mv.copy(crystal.position).sub(beam.position); const L = _mv.length();
    beam.quaternion.setFromUnitVectors(_mu, _mv.normalize()); beam.scale.set(1 + k, L, 1 + k);
  }
}

