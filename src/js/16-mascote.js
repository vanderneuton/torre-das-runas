/* ================= MASCOTE (v140) ================= */
// Raposa Rúnica: companheira do arquimago no terraço. Nasce de um ovo e evolui com toques, carinho e comida (mana).
// Nível = raiz(xp/25), até 100. Cada estágio muda o modelo (mais caudas) e libera um poder. Fica com você no Despertar.
let petG = null;
const _pv = THREEOK ? new THREE.Vector3() : null, _pd = THREEOK ? new THREE.Object3D() : null;
function petPal(st) {
  const p = PET_ST[st], sk = typeof skinPetPal === 'function' ? skinPetPal(st) : null;
  return Object.assign({ fur: p.fur, cream: st >= 4 ? '#ffffff' : '#fff1dc', dark: st >= 5 ? '#b8862a' : '#3a2418', glow: st >= 4 ? '#7fe3ff' : '#7fe3d4', sock: st >= 4 ? '#55638f' : '#4a2a1e' }, sk || {});
}
function buildPet(st) {
  const P = PET_ST[st], pal = petPal(st), g = new THREE.Group(), ud = g.userData;
  const glowM = std(pal.glow, { emissive: pal.glow, emissiveIntensity: 0.6 });
  if (st === 0) {
    const body = new THREE.Group(); body.add(new THREE.Mesh(blenderGeo('pet_ovo', [pal.fur, '#fffaf0', pal.glow]), std('#ffffff', { vertexColors: true }))); outline(body); body.add(new THREE.Mesh(blenderGeo('pet_ovo_runas', [pal.fur, '#c9b88a', pal.glow]), std('#ffffff', { vertexColors: true }))); g.add(body); ud.body = body;
    const cr = new THREE.Group(), dk = std('#2a1a10');
    for (let i = 0; i < 6; i++) { const a = i * 1.05; const b = mesh(new THREE.BoxGeometry(0.045, 0.17, 0.03), dk, Math.sin(a) * 0.37, 0.78 + (i % 2) * 0.07, Math.cos(a) * 0.37); b.rotation.set(0, a, i % 2 ? 0.75 : -0.75); cr.add(b); }
    const crack = mergeByMat(cr, true); crack.visible = false; g.add(crack); ud.crack = crack; ud.egg = true;
  } else {
    // peças do Blender (raposa() em modelos/familiares.py): giram nos mesmos pontos, então poses e acessórios não mudam
    const pele = std('#ffffff', { vertexColors: true }), claro = '#' + new THREE.Color(pal.fur).lerp(new THREE.Color(pal.cream), 0.4).getHexString();
    const body = new THREE.Group(); body.add(new THREE.Mesh(blenderGeo('pet_corpo', [pal.fur, pal.cream, claro]), pele)); if (st >= 3) body.add(new THREE.Mesh(blenderGeo('pet_runas', [pal.glow]), std('#ffffff', { vertexColors: true, emissive: pal.glow, emissiveIntensity: 0.5 }))); outline(body); body.add(new THREE.Mesh(blenderGeo('pet_peito', [pal.cream]), pele)); g.add(body); ud.body = body;
    const cor = [pal.fur, pal.cream, pal.dark, '#170f1e', '#ffffff', claro], head = new THREE.Group(); head.add(new THREE.Mesh(blenderGeo('pet_cabeca', cor), pele)); if (st >= 3) head.add(new THREE.Mesh(blenderGeo('pet_testa', [pal.glow]), std('#ffffff', { vertexColors: true, emissive: pal.glow, emissiveIntensity: 0.5 })));
    outline(head); head.add(new THREE.Mesh(blenderGeo('pet_rosto', cor), pele)); head.position.set(0, 1.0, 0.42); g.add(head); ud.head = head;
    const n = P.tails, tmp = new THREE.Group(), legs = new THREE.InstancedMesh(blenderGeo('pet_pata', [pal.fur, pal.sock]), pele, 4), tA = new THREE.InstancedMesh(blenderGeo('pet_cauda', [pal.fur, pal.cream]), pele, n);
    tmp.add(legs, tA); outline(tmp); [legs, tA].forEach(m => { m.frustumCulled = false; g.add(m); });
    ud.legs = legs; ud.tails = tA; ud.n = n; ud.legP = [[0.17, 0.46, 0.28], [-0.17, 0.46, 0.28], [0.17, 0.46, -0.3], [-0.17, 0.46, -0.3]];
    petHat(g, head);
  }
  g.scale.setScalar(P.sc); return outlineFino(g);
}
// v195: a raposa faz coisas sozinha quando está parada: senta e coça a orelha, se espreguiça, fareja o chão, persegue o rabo, dá um bote
const PIDLE = { kind: null, k: 0, dur: 1, next: 5 };
function petIdle(dt, t, ud, sc, free) {
  const I = PIDLE; petG.rotation.x = 0;
  if (!free) { I.kind = null; I.next = Math.max(I.next, 3); return; }
  if (!I.kind) { I.next -= dt; if (I.next > 0) return; const L = ['sit', 'bow', 'sniff', 'chase', 'scratch', 'pounce', 'sit', 'sniff']; I.kind = L[Math.floor(Math.random() * L.length)]; I.k = 0; I.dur = { sit: 4, bow: 1.8, sniff: 2.6, chase: 1.7, scratch: 2.4, pounce: 1.3 }[I.kind]; PET.tt = Math.max(PET.tt, I.dur + 0.5); }
  I.k += dt / I.dur; const k = Math.min(1, I.k), e = Math.min(1, Math.sin(Math.PI * k) * 2.2); // e: entra rápido, fica, sai rápido
  const d = _pd; d.scale.setScalar(1); const leg = (i, rx) => { const p = ud.legP[i]; d.position.set(p[0], p[1], p[2]); d.rotation.set(rx, 0, 0); d.updateMatrix(); ud.legs.setMatrixAt(i, d.matrix); };
  if (I.kind === 'sit' || I.kind === 'scratch') {
    petG.rotation.x = -0.42 * e; petG.position.y -= 0.1 * sc * e; leg(0, 0.42 * e); leg(1, 0.42 * e);
    if (I.kind === 'scratch' && k > 0.2 && k < 0.85) { leg(2, -1.2 - 0.35 * Math.abs(Math.sin(t * 22))); ud.head.rotation.z = 0.35; ud.head.rotation.y = -0.2; } else leg(2, -1.1 * e);
    leg(3, -1.1 * e); ud.head.rotation.x = -0.25 * e; ud.legs.instanceMatrix.needsUpdate = true;
  } else if (I.kind === 'bow') {
    petG.rotation.x = 0.3 * e; petG.position.y -= 0.06 * sc * e; leg(0, -1.15 * e); leg(1, -1.15 * e); leg(2, -0.3 * e); leg(3, -0.3 * e); ud.legs.instanceMatrix.needsUpdate = true; ud.head.rotation.x = -0.35 * e;
  } else if (I.kind === 'sniff') {
    petG.rotation.x = 0.16 * e; ud.head.rotation.x = 0.55 * e + Math.sin(t * 24) * 0.05 * e; ud.head.rotation.y = Math.sin(t * 2.2) * 0.4 * e; ud.head.position.y -= 0.1 * e;
  } else if (I.kind === 'chase') {
    petG.rotation.y += k * k * (3 - 2 * k) * Math.PI * 4; petG.position.y += Math.abs(Math.sin(k * Math.PI * 4)) * 0.18 * sc; ud.head.rotation.y = -0.5 * e;
  } else if (I.kind === 'pounce') {
    if (k < 0.45) { const c = Math.sin(Math.PI * k / 0.45); petG.rotation.x = 0.18 * c; petG.position.y -= 0.12 * sc * c; leg(0, -0.4 * c); leg(1, -0.4 * c); leg(2, -0.5 * c); leg(3, -0.5 * c); ud.legs.instanceMatrix.needsUpdate = true; }
    else { const j = (k - 0.45) / 0.55, h = Math.sin(Math.PI * Math.min(1, j * 1.4)); petG.position.y += h * 0.55 * sc; petG.rotation.x = -0.35 * h + (j > 0.7 ? 0.2 * Math.sin(Math.PI * (j - 0.7) / 0.3) : 0);
      if (!I.fired && j > 0.72) { I.fired = true; burst3(_pv.set(petG.position.x, petG.position.y, petG.position.z), 10, '#ffe7a0'); } }
  }
  if (I.k >= 1) { I.kind = null; I.fired = false; I.next = 6 + Math.random() * 10; }
}
function petPose(ud, t, walk, sleep, wagK) {
  const d = _pd; d.scale.setScalar(1);
  ud.legP.forEach((p, i) => { d.position.set(p[0], p[1], p[2]); const sw = walk ? Math.sin(t * 14 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 : 0; d.rotation.set(sleep ? (i < 2 ? -1.35 : 1.35) : sw, 0, 0); d.updateMatrix(); ud.legs.setMatrixAt(i, d.matrix); });
  ud.legs.instanceMatrix.needsUpdate = true;
  const n = ud.n, half = (n - 1) / 2;
  for (let i = 0; i < n; i++) {
    const sp = n > 1 ? (i - half) / half : 0; d.position.set(0, 0.66, -0.4);
    if (sleep) d.rotation.set(0.12, 1.5 + sp * 0.35 + Math.sin(t * 1.3 + i) * 0.05, 0);
    else d.rotation.set(0.75 + (n > 1 ? 0.25 * (1 - Math.abs(sp)) : 0), sp * Math.min(1.25, 0.3 * n) + Math.sin(t * 4 + i * 0.7) * 0.3 * wagK, 0);
    d.updateMatrix(); ud.tails.setMatrixAt(i, d.matrix);
  }
  ud.tails.instanceMatrix.needsUpdate = true;
}
function petFx() {
  if (PET.fx) return PET.fx;
  const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex('rgba(240,255,252,1)', 'rgba(127,227,212,.85)'), color: '#9ff3e6', depthWrite: false, transparent: true }));
  const glo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,240,1)', 'rgba(255,214,110,.7)'), color: '#ffe7a0', depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  orb.visible = glo.visible = false; scene.add(orb, glo); return PET.fx = { orb, glo };
}
// v161: acessórios da raposa (presos na cabeça; o cachecol vai no pescoço)
function petHat(g, head) {
  const id = S.skins && S.skins.hat; if (!id || id === 'none') return; const h = new THREE.Group();
  { const sk = SKINS.hat.find(k => k.id === id); if (sk && sk.fest) { const a = new THREE.Group(), b = new THREE.Group(); FESTA_ARTE[sk.fest].raposa(a, b); head.add(festaJunta(a)); g.add(festaJunta(b)); return; } } // v286: acessórios das festas
  // peças do Blender (acessorios() em modelos/familiares.py)
  const p = CHAPEU_PAL[id] && new THREE.Mesh(blenderGeo('ch_' + id, CHAPEU_PAL[id]), std('#ffffff', { vertexColors: true })); if (!p) return; h.add(p);
  if (id === 'cachecol') { h.position.set(0, 0.84, 0.36); h.rotation.x = 0.35; g.add(outline(h)); return; }
  const [x, y, z, rx, rz] = { gorro: [0, 0.27, -0.03, -0.35, 0], coroa: [0, 0.3, -0.02, 0, 0], flores: [0, 0.22, 0, -0.2, 0], laco: [0.17, 0.3, 0.06, 0, -0.4], chapeu: [0, 0.3, -0.02, 0, 0] }[id]; h.position.set(x, y, z); h.rotation.set(rx, 0, rz);
  h.scale.multiplyScalar(1.25); head.add(outline(h));
}
function petRebuild(st) {
  if (petG) { scene.remove(petG); disposeTree(petG); }
  petG = buildPet(st); scene.add(petG); PET.shown = st;
}
const _fpP = THREEOK ? new THREE.Vector3() : null;
function updatePet(dt, t, war) {
  if (!mage) return; const P = PET, st = petStage();
  if (!petG) petRebuild(st);
  if (P.shown !== st && !(P.evo > 1.2)) { if (P.evo <= 0) P.evo = 2.4; else { petRebuild(st); burst3(petG.position.clone().setY(petG.position.y + 0.6), 40, '#ffe7a0'); ringFx(petG.position.clone(), 2.6, '#f2c45a'); } }
  if (P.skinDirty) { P.skinDirty = false; petRebuild(P.shown); }
  const ST = PET_ST[P.shown], sc = ST.sc, ud = petG.userData, base = TH + 0.4 * TS, fx = petFx(); petG.visible = !INTRO.on;
  { const away = petAway() && !expDone();
    if (P.leave > 0) { P.leave = Math.max(0, P.leave - dt); const k = 1 - P.leave / 1.2; petG.scale.setScalar(sc * Math.max(0.01, 1 - k * k)); petG.position.y += dt * 3; petG.rotation.y += dt * 12; if (P.leave === 0) { burst3(petG.position.clone().setY(petG.position.y + 0.5), 30, '#ffe7a0'); petG.visible = false; } fx.orb.visible = false; return; }
    if (away) { petG.visible = false; fx.orb.visible = false; fx.glo.visible = false; P.wasAway = true; return; }
    if (!petG.visible || P.wasAway) { P.wasAway = false; petG.visible = true; petG.scale.setScalar(sc); P.hop = 0.45; if (P.pos) burst3(_pv.set(P.pos.x, base + 0.8, P.pos.z), 30, '#ffe7a0'); if (expDone()) toast(`${S.pet.name || 'Sua raposa'} voltou da expedição! Toque nela para ver o que trouxe.`, 5000); }
  }
  if (!P.pos) { P.pos = new THREE.Vector3(Math.sin(camYaw + 0.9) * 1.9, 0, Math.cos(camYaw + 0.9) * 1.9); P.yaw = camYaw; }
  const night = CYC.phase !== 'day';
  const sleep = !war && night && !ud.egg && P.happy <= 0 && P.evo <= 0 && P.hop <= 0 && !P.orb;
  let walk = false, want = camYaw, y = 0, spin = 0;
  if (war) {
    P.tgt = null; const aim = H_.aim && H_.aim.hp > 0 ? H_.aim : null; if (aim) { const f = foePos(aim, _fpP); want = Math.atan2(f.x - P.pos.x, f.z - P.pos.z); }
    if (st >= 3 && !petAway()) { P.fire -= dt; if (P.fire <= 0) { P.fire = 2.6; petFire(); } }
  } else if (!sleep && !ud.egg && P.evo <= 0) {
    P.tt -= dt;
    if (!P.tgt && P.tt <= 0) { const a = camYaw + (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.9), r = 1.6 + Math.random() * 0.8; P.tgt = new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r); }
    if (P.tgt) { _pv.copy(P.tgt).sub(P.pos); const L = _pv.length(); if (L < 0.05) { P.tgt = null; P.tt = 4 + Math.random() * 8; } else { walk = true; P.pos.addScaledVector(_pv.normalize(), Math.min(L, dt * 1.4)); want = Math.atan2(_pv.x, _pv.z); } }
    if (P.pos.length() < 1.35) P.pos.setLength(1.35);
  }
  let d = want - P.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); P.yaw += d * Math.min(1, dt * (walk ? 8 : 3));
  if (P.hop > 0) { P.hop = Math.max(0, P.hop - dt); y += Math.sin(Math.PI * (1 - P.hop / 0.45)) * 0.45; }
  if (P.happy > 0) { P.happy = Math.max(0, P.happy - dt); const k = 1 - P.happy / 0.9; y += Math.sin(Math.PI * k) * 0.7; spin = k * Math.PI * 2; }
  if (P.evo > 0) { const k0 = 1 - P.evo / 2.4; P.evo = Math.max(0, P.evo - dt); const k = 1 - P.evo / 2.4; y += Math.sin(Math.PI * k) * 1.6; spin = k * k * Math.PI * 8;
    if (k0 < 0.5 && k >= 0.5) { petRebuild(st); burst3(_pv.set(P.pos.x, base + 1.4, P.pos.z), 46, '#ffe7a0'); ringFx(_pv.set(P.pos.x, base, P.pos.z), 3, '#f2c45a'); SND.play('invocacao'); }
    fx.glo.visible = true; fx.glo.position.set(P.pos.x, base + y + 0.6 * sc, P.pos.z); fx.glo.scale.setScalar(3.2 * Math.sin(Math.PI * k) + 0.3); fx.glo.material.opacity = Math.sin(Math.PI * k);
  } else fx.glo.visible = false;
  if (sleep) y -= 0.2 * sc;
  petG.position.set(P.pos.x, base + y, P.pos.z); petG.rotation.y = P.yaw + spin;
  if (ud.egg) {
    const prog = Math.min(1, ((S.pet && S.pet.xp) || 0) / 225); P.wob = Math.max(0, (P.wob || 0) - dt);
    petG.rotation.z = Math.sin(t * (4 + 8 * P.wob)) * (0.04 + 0.08 * prog + 0.2 * P.wob); ud.crack.visible = prog > 0.45;
  } else {
    petG.rotation.z = 0;
    ud.body.scale.y = 1 + Math.sin(t * (sleep ? 1.4 : 2.6)) * (sleep ? 0.04 : 0.025);
    ud.head.position.y = sleep ? 0.72 : 1.0 + (walk ? Math.abs(Math.sin(t * 14)) * 0.03 : 0);
    ud.head.rotation.x = sleep ? 0.45 : war ? -0.1 : Math.sin(t * 0.9) * 0.08;
    ud.head.rotation.z = sleep ? 0.25 : walk ? 0 : Math.sin(t * 0.7) * 0.14;
    ud.head.rotation.y = walk || war ? 0 : Math.sin(t * 0.45) * 0.35;
    petPose(ud, t, walk, sleep, P.happy > 0 ? 2 : war ? 1.4 : 1);
    petIdle(dt, t, ud, sc, !walk && !sleep && !war && P.evo <= 0 && P.happy <= 0 && P.hop <= 0 && !P.tgt);
    if (sleep) { P.zz = (P.zz || 0) - dt; if (P.zz <= 0) { P.zz = 2.2; const s = toScreen(_pv.set(P.pos.x, base + 1.2 * sc, P.pos.z)); if (s.x > 0 && s.x < W) floatText('z', s.x + 12, s.y - 6, '#c9d4ff'); } }
  }
  // bolha de mana que a raposa achou
  fx.orb.visible = (!!P.orb || expDone()) && !war && !sleep; if (fx.orb.visible) fx.orb.material.color.set(expDone() ? '#ffd36a' : '#9ff3e6');
  if (fx.orb.visible) { fx.orb.position.set(P.pos.x, base + y + 1.55 * sc + 0.25 + Math.sin(t * 3) * 0.12, P.pos.z); fx.orb.scale.setScalar(0.55 + Math.sin(t * 6) * 0.06); }
  // ganhos com o tempo
  P.acc = (P.acc || 0) + dt; if (P.acc >= 20) { P.acc = 0; petXp(1); }
  if (!war && st >= 1 && !P.orb && !petAway() && Date.now() > P.next) { P.orb = true; if (!(S.pet.finds > 0)) toast('Sua raposa achou uma bolha de mana! Toque nela para pegar.', 5000); }
}
function petFire() {
  const live = H_.enemies.filter(e => e.hp > 0); if (!live.length || !petG) return;
  const en = live.reduce((a, b) => (a.d < b.d ? a : b)), from = petG.position.clone().setY(petG.position.y + 1 * PET_ST[PET.shown].sc);
  manaShot(foePos(en).setY(1), { from, color: '#ff9a3a', size: 1.4, dur: 0.55, arc: 2.5, trail: 0.8, tc: '#ffc07a', pulse: 0.2, hit: () => { if (en.hp > 0) damage(en, towerDps() * 3 * (1 + petLv() / 40) * upMul('pfire')); burst3(foePos(en).setY(1), 12, '#ff9a3a'); } });
  PET.hop = 0.3;
}
function petXp(n) {
  const P = S.pet, l0 = petLv(), s0 = petStage(); P.xp += n * (1 + 0.1 * resLv('fauna')) * (alqOn('raposa') ? 2 : 1) * (1 + 0.25 * enchLvl('raposaluz')) * efM('petxp'); const l1 = petLv(), s1 = petStage();
  if (l1 <= l0) return;
  const nm = P.name || 'Sua raposa';
  if (s1 > s0) { toast(s1 === 1 ? `O Ovo Rúnico chocou! Nasceu um filhote de raposa. Dê um nome para ela na aba Mascote.` : `${nm} evoluiu: ${PET_ST[s1].name}! ${PET_ST[s1].txt}`, 6500); }
  else if (THREEOK && petG) { const s = toScreen(_pv.copy(petG.position).setY(petG.position.y + 1.3 * PET_ST[PET.shown].sc)); floatText(`Mascote nível ${l1}`, s.x, s.y - 10, '#ffd36a'); }
  _petSig = '';
}
function petMeals() {
  const P = S.pet, now = Date.now();
  if (P.meals >= petMax()) { P.mealT = now; return P.meals; }
  const k = Math.floor((now - (P.mealT || now)) / PET.MEAL_MS); if (k > 0) { P.meals = Math.min(petMax(), P.meals + k); P.mealT += k * PET.MEAL_MS; }
  return P.meals;
}
const petMealCost = () => Math.max(50, (mps() + mpc()) * 90);
const petMealXp = () => (40 + 6 * petLv()) * (has('petisco') ? 2 : 1);
function petFeed() {
  if (petMeals() <= 0) return; const c = petMealCost(); if (S.mana < c) return;
  S.mana -= c; S.pet.meals--; if (S.pet.meals === petMax() - 1) S.pet.mealT = Date.now(); S.pet.fed = (S.pet.fed || 0) + 1;
  petXp(petMealXp()); PET.hop = 0.45; SND.play('melhoria');
  if (THREEOK && petG) { manaShot(petG.position.clone().setY(petG.position.y + 0.8), { color: '#ffd36a', size: 1.3, dur: 0.45, arc: 2, hit: () => burst3(petG.position.clone().setY(petG.position.y + 0.8), 18, '#ffd36a') }); }
  _petSig = '';
}
function petPoke() {
  const P = S.pet, now = Date.now();
  if (expDone()) { expClaim(); return; }
  if (PET.orb) { PET.orb = false; PET.next = now + (120 + Math.random() * 120) * 1000; P.finds = (P.finds || 0) + 1;
    const v = (mps() + mpc()) * 30 * (1 + petLv() / 25) * upMul('porb'); gain(v); SND.play('cometa');
    if (THREEOK) { const p = PET.fx.orb.position.clone(); burst3(p, 26, '#9ff3e6'); const s = toScreen(p); floatText('+' + fmt(v), s.x, s.y - 10, '#9ff3e6'); }
    return; }
  if (petStage() === 0) { PET.wob = 0.6; if (now - (P.lastPet || 0) > 3000) { P.lastPet = now; petXp(2); } return; }
  if (now - (P.lastPet || 0) < PET.PET_CD) { PET.hop = 0.45; return; }
  P.lastPet = now; PET.happy = 0.9; petXp(10); SND.play('toque');
  if (THREEOK && petG) { const s = toScreen(_pv.copy(petG.position).setY(petG.position.y + 1.2 * PET_ST[PET.shown].sc)); for (let i = 0; i < 3; i++) setTimeout(() => floatText('♥', s.x + (i - 1) * 16, s.y - 6 - i * 4, '#ff7ab0'), i * 120); }
}
function petHit(x, y) {
  if (!petG || !THREEOK) return false; const sc = PET_ST[PET.shown].sc;
  const s = toScreen(_pv.copy(petG.position).setY(petG.position.y + 0.65 * sc)); const r = Math.max(26, 60 * sc);
  if (Math.hypot(s.x - x, s.y - y) <= r) { petPoke(); return true; }
  if (PET.orb && PET.fx) { const o = toScreen(PET.fx.orb.position); if (Math.hypot(o.x - x, o.y - y) <= 34) { petPoke(); return true; } }
  return false;
}
function petTap() { petXp(1); if (petStage() === 0) PET.wob = Math.max(PET.wob || 0, 0.25); else if (PET.hop <= 0 && PET.happy <= 0 && Math.random() < 0.12) PET.hop = 0.45; }
function petCatchComet(c) {
  const v = Math.max(mps() * 45, mpc() * 20, 12) * upMul('pcomet'); gain(v); S.cometsCaught++; dailyAdd('comet'); SND.play('cometa');
  floatText('+' + fmt(v), Math.min(W - 40, Math.max(40, c.x || W / 2)), Math.max(40, c.y || 60), '#f2b45a'); /* v262: sem aviso rápido */ PET.hop = 0.45;
}
// painel
let _petSig = '', skinAcc = 0;
function petSvg(st) {
  const pal = petPal(st);
  if (st === 0) return `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="56" rx="30" ry="38" fill="${pal.fur}" stroke="#05060c" stroke-width="4"/><circle cx="62" cy="44" r="6" fill="${pal.glow}"/><circle cx="38" cy="66" r="5" fill="${pal.glow}"/><circle cx="52" cy="78" r="4" fill="${pal.glow}"/><circle cx="40" cy="36" r="4" fill="${pal.glow}"/></svg>`;
  const tails = PET_ST[st].tails; let tl = '';
  for (let i = 0; i < tails; i++) { const a = tails > 1 ? -60 + 120 * i / (tails - 1) : 0; tl += `<g transform="rotate(${a} 50 78)"><ellipse cx="50" cy="52" rx="9" ry="24" fill="${pal.fur}" stroke="#05060c" stroke-width="3"/><ellipse cx="50" cy="32" rx="6" ry="8" fill="${pal.cream}"/></g>`; }
  const mark = st >= 3 ? `<path d="M50 30l4 6-4 6-4-6z" fill="${pal.glow}" stroke="#05060c" stroke-width="1.5"/>` : '';
  return `<svg viewBox="0 0 100 100">${tl}<path d="M24 20L36 44H20z" fill="${pal.fur}" stroke="#05060c" stroke-width="3.5" stroke-linejoin="round"/><path d="M76 20L64 44H80z" fill="${pal.fur}" stroke="#05060c" stroke-width="3.5" stroke-linejoin="round"/><path d="M26 27l6 13h-9z" fill="${pal.dark}"/><path d="M74 27l-6 13h9z" fill="${pal.dark}"/><path d="M18 44Q50 26 82 44Q80 70 50 86Q20 70 18 44z" fill="${pal.fur}" stroke="#05060c" stroke-width="4" stroke-linejoin="round"/><path d="M24 56Q38 58 50 86Q62 58 76 56Q72 74 50 86Q28 74 24 56z" fill="${pal.cream}"/><ellipse cx="38" cy="52" rx="4.5" ry="5.5" fill="#05060c"/><ellipse cx="62" cy="52" rx="4.5" ry="5.5" fill="#05060c"/><circle cx="39.5" cy="50" r="1.6" fill="#fff"/><circle cx="63.5" cy="50" r="1.6" fill="#fff"/><ellipse cx="50" cy="76" rx="5" ry="3.5" fill="${pal.dark}"/>${mark}</svg>`;
}
function renderPet() {
  const P = S.pet, l = petLv(), st = petStage(), ST = PET_ST[st], meals = petMeals();
  const sig = st + '|' + l + '|' + (P.name || '') + '|' + (typeof skinSig === 'function' ? skinSig() : '') + Object.keys(ICO3D_IMG).length;
  if (sig !== _petSig) {
    _petSig = sig; $('petPic').innerHTML = petFoto(st);
    $('petName').textContent = P.name || ST.name; $('petStage').textContent = (P.name ? ST.name + ' · ' : '') + (st ? `${ST.tails} cauda${ST.tails > 1 ? 's' : ''}` : 'Ainda no ovo');
    // evoluções: as que já vieram e a próxima; as outras continuam em segredo
    $('petStages').innerHTML = PET_ST.map((p, i) => { const oculta = i > st + 1; return `<div class="petstg ${i === st ? 'agora' : i < st ? 'on' : oculta ? 'oculta' : 'prox'}"><div class="plc">${petFoto(i)}<span class="lv">${i === st ? 'Agora' : `Nível ${p.lv}`}</span></div><div class="cx"><b>${oculta ? '???' : p.name}</b><span>${oculta ? 'Ainda é segredo' : i === 0 ? 'Toque na torre e aqueça o ovo para chocar.' : p.txt}</span></div></div>`; }).join('');
    const ic = n => ICO3D_IMG[n] ? `<img alt="" src="${ICO3D_IMG[n]}">` : '';
    $('petBonus').innerHTML = [['mana', `+${l}%`, 'de produção'], ['hand', `+${2 * l}%`, 'de mana por toque']].concat(st >= 5 ? [['spark', '×2', 'em toda a produção']] : []).map(([n, v, t]) => `<div>${ic(n)}<p><b>${v}</b>${t}</p></div>`).join('');
    document.querySelectorAll('[data-pic]').forEach(e => { e.innerHTML = ic(e.dataset.pic); });
  }
  renderExps();
  const x0 = 25 * l * l, x1 = petNextXp(l), xp = P.xp;
  $('petLv').textContent = l; $('petXp').textContent = l >= PET.MAXLV ? 'Nível máximo' : `${fmt(xp - x0)} de ${fmt(x1 - x0)}`;
  $('petMeter').style.width = (l >= PET.MAXLV ? 100 : Math.min(100, (xp - x0) / (x1 - x0) * 100)) + '%';
  const c = petMealCost(), fb = $('petFeed'); fb.disabled = meals <= 0 || S.mana < c; $('petFeedXp').textContent = `+${petMealXp()} de experiência`; { const h = `<span>Alimentar</span>${priceH('mana', c)}`; if (fb.dataset.h !== h) { fb.dataset.h = h; fb.innerHTML = h; } }
  const mp = $('petMeals'); if (mp.dataset.n !== String(meals)) { mp.dataset.n = meals; mp.innerHTML = ''; for (let i = 0; i < petMax(); i++) { const s = document.createElement('i'); if (i < meals) s.className = 'on'; mp.appendChild(s); } }
  $('petMealNext').textContent = meals >= petMax() ? 'Refeições cheias' : `Mais uma em ${fmtTime(Math.max(1, (PET.MEAL_MS - (Date.now() - P.mealT)) / 1000))}`;
  const cd = Math.max(0, PET.PET_CD - (Date.now() - (P.lastPet || 0))); $('petPetBtn').disabled = (cd > 0 && !PET.orb) || (petAway() && !expDone()); const vol = expDone(), fora = petAway() && !vol; $('petPetBtn').textContent = vol ? 'Receber os achados' : fora ? 'Em expedição' : PET.orb ? 'Pegar a bolha' : st === 0 ? 'Aquecer' : cd > 0 ? `Espere ${Math.ceil(cd / 1000)} s` : 'Fazer carinho';
  $('petPoT').textContent = vol ? 'Voltou da expedição!' : PET.orb ? 'Bolha de mana' : st === 0 ? 'Aquecer o ovo' : 'Carinho'; $('petPoX').textContent = vol ? 'Veja o que a raposa trouxe.' : fora ? 'A raposa está fora da torre.' : PET.orb ? 'A raposa achou mana para você.' : `+${st === 0 ? 2 : 10} de experiência`;
  $('petBox').classList.toggle('fora', fora);
}
// retrato da raposa de verdade (o mesmo modelo que anda na torre, com a pelagem e o acessório escolhidos)
const PETF = new Map();
function petFoto(st) {
  const k = [st, S.skins && S.skins.pet, S.skins && S.skins.hat].join('|'); if (PETF.has(k)) return PETF.get(k);
  if (!THREEOK || !thumbInit()) return celStr(petSvg(st));
  const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.008; thumbR.setSize(512, 512);
  const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#d8e4ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 2.6, 3); cena.add(sol);
  const g = buildPet(st), ud = g.userData, R = st === 0 ? 0.72 : st < 3 ? 1.06 : 1.2, cx = st === 0 ? 0 : 0.1, cy = st === 0 ? 0.56 : st < 3 ? 0.86 : 0.94; g.scale.setScalar(1); g.rotation.y = st === 0 ? 0.2 : -0.5;
  g.traverse(n => { if (n.userData.isHull) n.material = outlineMat(); }); if (!ud.egg) { petPose(ud, 0, false, false, 1); ud.head.rotation.set(0.02, 0.22, 0.05); }
  cena.add(g); const cam = new THREE.OrthographicCamera(-R, R, R, -R, 0.1, 30); cam.position.set(cx, cy + 1.1, 8); cam.lookAt(cx, cy, 0); thumbR.render(cena, cam);
  const h = `<img alt="" src="${arteLinha(thumbR.domElement, 320)}">`; lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); disposeTree(g);
  if (PETF.size > 40) PETF.clear(); PETF.set(k, h); return h;
}
// a raposa enrolada na caminha, para o alto da aba (raposa_deitada() em modelos/familiares.py): mesma pelagem, caudas e acessório da raposa que anda na torre
function buildPetDeitado(st) {
  const g = new THREE.Group(); if (st === 0) { const o = buildPet(0); o.scale.setScalar(0.92); o.rotation.z = -0.12; g.add(o); return g; }
  const pal = petPal(st), pele = std('#ffffff', { vertexColors: true }), aceso = std('#ffffff', { vertexColors: true, emissive: pal.glow, emissiveIntensity: 0.5 }), claro = '#' + new THREE.Color(pal.fur).lerp(new THREE.Color(pal.cream), 0.4).getHexString();
  const peca = (n, cor, onde = g, mat = pele) => { const m = new THREE.Mesh(blenderGeo(n, cor), mat); onde.add(m); return m; }, cor = [pal.fur, pal.cream, pal.dark, '#170f1e', '#ffffff', claro];
  peca('pet_deita_corpo', [pal.fur, pal.cream, claro, pal.sock]); peca('pet_deita_cauda', [pal.fur, pal.cream]); if (st >= 3) peca('pet_deita_runas', [pal.glow], g, aceso);
  for (let i = 0, n = PET_ST[st].tails - 1; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0.5, m = peca('pet_deita_leque', [pal.fur, pal.cream]); m.position.set(0.62, 0.3, -0.26 - (i % 2) * 0.14); m.rotation.z = -1.0 + u * Math.min(1.75, 0.45 * n); }
  const head = new THREE.Group(); peca('pet_cabeca', cor, head); if (st >= 3) peca('pet_testa', [pal.glow], head, aceso); outline(g); outline(head); peca('pet_rosto_dorme', cor, head);
  head.position.set(-0.46, 0.46, 0.44); head.rotation.set(0.06, -0.12, 0.1); g.add(head);
  // o que não vai na cabeça: asas atrás da cabeça; cachecol e lenço mais largos, para aparecer em volta do rosto deitado
  const solto = new THREE.Group(), asas = S.skins && S.skins.hat === 'morcego'; petHat(solto, head); if (asas) solto.position.set(-0.42, -0.42, -0.08); else { solto.scale.set(1.75, 1.5, 1.5); solto.position.set(-0.3, -0.8, -0.32); } g.add(solto);
  g.scale.setScalar(st === 1 ? 0.9 : 1); return g;
}
// sai com a mesma câmera da toca e já com a caminha, para a borda passar na frente da raposa
function petDeitado(st) {
  const k = ['deita', st, S.skins && S.skins.pet, S.skins && S.skins.hat].join('|'); if (PETF.has(k)) return PETF.get(k); if (!thumbInit()) return '';
  const lin = outlineMat().uniforms.thick, lin0 = lin.value, cena = salaCena(), g = new THREE.Group(), cama = new THREE.Group(), r = buildPetDeitado(st); lin.value = 0.0055;
  cama.add(new THREE.Mesh(blenderGeo('sala_pe_almofada', TOCA_PAL.sala_pe_almofada), toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }))); r.position.set(1.23, 0.23, -0.04); if (st) r.scale.x *= -1; /* virada para a direita: o nome da raposa, embaixo à esquerda, não cobre o rosto */ g.add(outline(cama), r);
  g.traverse(n => { if (n.userData.isHull) n.material = outlineMat(); }); cena.add(g); g.updateMatrixWorld(true); thumbR.setSize(1242, 390); thumbR.render(cena, salaCam());
  const u = arteLinha(thumbR.domElement, 1242, 3, 390); lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); disposeTree(g); PETF.set(k, u); return u;
}
/* a toca da raposa em 3D no alto da aba */
const TOCA_PAL = {
  sala_pe_parede: ['#b56a34', '#c67c42', '#6b3718', '#e8b84a'], sala_pe_janela: ['#e8b84a', '#ffb45e', '#fff1a8', '#8a5aa8', '#5f3f88'], sala_pe_chao: ['#8a4c26', '#a4602f', '#c8404a', '#e8b84a'], sala_pe_almofada: ['#c23648', '#ec6a6e', '#f2c04a', '#ffe3c2'],
  sala_pe_tigela: ['#3a7fd8', '#a8d4ff', '#3fc0c8', '#a8f0ec', '#141024'], sala_pe_novelo: ['#4fb86a', '#a4ecae'], sala_pe_torre: ['#d9b27a', '#f0d6a4', '#7a4320', '#6a58c8'], sala_pe_lanterna: ['#e8b84a', '#fff1a8'],
};
let ARTE_TOCA = '';
async function artesMascote() {
  if (!THREEOK) return; const t = artesMascote.toString() + pintaSala3d.toString() + JSON.stringify(TOCA_PAL) + Object.keys(TOCA_PAL).map(n => BLENDER[n].join()).join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = await jogoBanco(null, 'torre-toca') || {};
  if (c.h !== h) { if (!thumbInit()) return; const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.0042; c = { h, sala: pintaSala3d(TOCA_PAL) }; lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); jogoBanco(c, 'torre-toca'); }
  ARTE_TOCA = c.sala; _petSig = '';
}
// a raposa dorme na caminha; em expedição, a caminha fica vazia
const tocaCena = () => `<image href="${ARTE_TOCA}" width="414" height="130"/>${petAway() && !expDone() ? '' : `<image href="${petDeitado(petStage())}" width="414" height="130"/>`}`;
