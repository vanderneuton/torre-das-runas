/* ---------- Câmera, luz e ciclo ---------- */
const lerp = (a, b, k) => a + (b - a) * k;
const SKY_DAY = THREEOK ? C('#7fb3dd') : null, SKY_NIGHT = THREEOK ? C('#0b0f22') : null, SKY_WAR = THREEOK ? C('#1e0f24') : null, SKY_DUSK = THREEOK ? C('#d98a6a') : null;
const tmpC = THREEOK ? new THREE.Color() : null;
const WARN = THREEOK ? { hc: C('#d6dcff'), gc: C('#4a5266'), sc: C('#e4e8ff') } : null; // v264: luar da horda à noite
const SKYD = { mesh: null, deep: THREEOK ? C('#2f6fc6') : null, deepN: THREEOK ? C('#03050f') : null, white: THREEOK ? C('#e8f4ff') : null, warm: THREEOK ? C('#ffb070') : null, sun: THREEOK ? C('#fff0c8') : null };
function skyDome(n, dusk, war) { // chamado depois do clima, que já acinzentou scene.background
  const M = SKYD.mesh; if (!M) return; const u = M.material.uniforms, bg = scene.background;
  M.position.copy(camera.position);
  u.hz.value.copy(bg).lerp(SKYD.white, 0.22 * (1 - n) * (1 - WX.cl * 0.6)).lerp(SKYD.warm, dusk * 0.35);
  u.top.value.copy(bg).lerp(SKYD.deep, 0.55 * (1 - n) * (1 - WX.cl * 0.7)).lerp(SKYD.deepN, 0.5 * n); if (war) u.top.value.lerp(SKY_WAR, 0.4);
  u.glow.value.copy(SKYD.sun).lerp(SKYD.warm, dusk); u.sk.value = (1 - n) * (1 - 0.7 * WX.cl);
  u.sunD.value.copy(sunSpr.position).normalize(); u.moonD.value.copy(moonSpr.position).normalize(); u.mk.value = n; u.t.value = (performance.now() / 1000) % 5000;
  { let g = Math.atan2(camera.position.x, camera.position.z) - (SKYD.g || 0); g -= Math.round(g / 6.2832) * 6.2832; SKYD.g = (SKYD.g || 0) + g; u.giro.value = SKYD.g; } // giro sem salto na volta completa
}
const _corF = {}, corFixa = h => _corF[h] || (_corF[h] = C(h)); // cores que o céu consulta todo quadro: criadas uma vez só (não mudar o valor)
const _solP = THREEOK ? new THREE.Vector3() : null;
function updateWorld(dt, t) {
  const stg = stageOf(fi() + 1); if (stg !== builtFloors) { buildTower(stg); }
  { const gy = towerGrow(fi() + 1); TOWER_GY += (gy - TOWER_GY) * Math.min(1, dt * 1.5); if (towerG && !INTRO.on) { towerG.scale.set(TS, TS * TOWER_GY, TS); TH = towerG.userData.fl * FH * TS * TOWER_GY; } }
  // noite: 0 dia, 1 noite
  const target = CYC.phase === 'night' ? 1 : (CYC.phase === 'day' && CYC.left < 6 ? 0.5 * (1 - CYC.left / 6) : 0);
  CYC.night += (target - CYC.night) * Math.min(1, dt * 1.2);
  const n = CYC.night, war = H_.active;
  const dusk = Math.max(0, 1 - Math.abs(n - 0.45) * 3.2);
  tmpC.copy(SKY_DAY).lerp(SKY_NIGHT, n); tmpC.lerp(SKY_DUSK, dusk * 0.45); if (BLOOD.k > 0.01) tmpC.lerp(BLOOD.sky, 0.45 * BLOOD.k); if (war) tmpC.lerp(SKY_WAR, 0.5);
  scene.background.copy(tmpC); if (scene.fog) scene.fog.color.copy(tmpC);
  if (cloudWall) cloudWall.material.color.setRGB(1 - n * 0.6, 1 - n * 0.58, 1 - n * 0.45);
  stars.material.opacity = Math.max(0, n * 1.2 - 0.2);
  MAT.runa.emissiveIntensity = 0.55 + 0.35 * Math.sin(t * 1.4) + n * 0.4; // cristais da torre e da muralha pulsam (mais fortes à noite)
  updateFlies(t, n, war); updateShoot(dt, n, war); updateAurora(t, n, war); updatePond(dt, t, n, war); updateGarden(dt, t, war); updateWell(dt, t, war); updateCastle(dt, t);
  // sol e lua em arco
  const pDay = CYC.phase === 'day' ? 1 - CYC.left / DAY_LEN : 1;
  const sa = lerp(0.25, 2.9, pDay); const sunPos = _solP.set(Math.cos(sa) * 330, Math.sin(sa) * 400 * (1 - n) + 60, -330);
  sunSpr.position.copy(sunPos); sunSpr.material.opacity = 1 - n;
  moonSpr.position.set(-260, 330 * n + 40, -330); moonSpr.material.opacity = n;
  if (n > 0.5) sunLight.position.copy(moonSpr.position).multiplyScalar(0.4); else sunLight.position.set(Math.cos(sa) * 30, 34 + Math.sin(sa) * 16, 22);
  sunLight.target.position.set(0, TH / 2, 0);
  sunLight.color.set(n > 0.5 ? '#9fb0ff' : '#ffe9c4').lerp(corFixa('#ffa070'), dusk * 0.6);
  { const pw = CYC.phase === 'day' ? Math.min(1, Math.max(0, (pDay - 0.62) / 0.3)) : 0, dk = war ? 0 : Math.max(dusk, pw * pw * (3 - 2 * pw) * 0.9); if (MT_MAT) MT_MAT.color.set('#ffffff').lerp(corFixa('#ffb0a8'), dk * 0.75); // montanhas ficam rosadas no fim da tarde
    if (sunSpr.material.color) sunSpr.material.color.set('#ffffff').lerp(corFixa('#ff9a5a'), dk);
    const q = Math.round(dk * 50) / 50; if (q !== DUSKV.k) { DUSKV.k = q; document.body.style.setProperty('--dusk', q); document.body.classList.toggle('dusk', q > 0); } }
  sunLight.intensity = lerp(1.2, 0.45, n); BLOOD.k += ((BLOOD.on && war ? 1 : 0) - BLOOD.k) * Math.min(1, dt * 0.8); document.body.classList.toggle('blood', BLOOD.k > 0.05); if (BLOOD.k > 0.05) document.body.style.setProperty('--bk', BLOOD.k.toFixed(2)); if (BLOOD.k > 0.01) { sunLight.color.lerp(BLOOD.light, 0.9 * BLOOD.k); hemi.color.lerp(BLOOD.light, 0.8 * BLOOD.k); hemi.groundColor.lerp(BLOOD.sky, 0.6 * BLOOD.k); sunLight.intensity += 0.45 * BLOOD.k; moonSpr.material.color.setRGB(1, 1 - 0.7 * BLOOD.k, 1 - 0.75 * BLOOD.k); moonSpr.scale.setScalar(70 * (1 + 0.6 * BLOOD.k)); }
  hemi.color.set('#e6ecff').lerp(corFixa('#9fb6ff'), n); hemi.groundColor.set('#4a5a3a').lerp(corFixa('#1a2030'), n);
  hemi.intensity = lerp(0.5, 0.42, n);
  MAT.win.emissiveIntensity = lerp(0.25, 1.6, n) + Math.sin(t * 2) * 0.05;
  if (IM) IM.flat.emissiveIntensity = lerp(0.1, 0.5, n); // salas de dentro acendem à noite
  if (CASA_M) CASA_M.dentro.emissiveIntensity = lerp(0.12, 0.6, n);
  // cristal
  pulse = Math.max(0, pulse - dt * 3);
  crystal.position.set(0, TH + CRY_Y + Math.sin(t * 1.4) * 0.25, 0);
  updateMage(dt, t);
  crystal.userData.core.rotation.y = t * 0.6; crystal.userData.core.scale.set(1 + pulse * 0.25, 1.7 + pulse * 0.4, 1 + pulse * 0.25);
  crystalLight.intensity = 1.6 + n * 1.6 + pulse * 3; halo.scale.setScalar(6 + pulse * 3 + Math.sin(t * 2) * 0.4);
  crystalLight.color.set(war ? '#ff9fb8' : '#7fe3d4');
  updateAwaken(dt); updateSkyFx(dt, t, n, war); worldLifeTick(dt, t, n, war || GFX.q !== 'alta'); waterfallTick(dt, t, n, war || GFX.q === 'leve'); weatherTick(dt, t, n, war); skyDome(n, dusk, war);
  SWAY.t.value = t; SWAY.p.value = Math.min(1.5, pulse); updateGust(dt, t, n, war);
  crystal.userData.core.material.emissiveIntensity = 0.95 + Math.sin(t * 2.3) * 0.25 + pulse * 0.35; // o cristal respira luz
  for (const sp of crystal.userData.stars) { sp.userData.t += dt; const k = sp.userData.t % 1.65; if (k < dt) { const a = Math.random() * 6.28, r = 0.9 + Math.random() * 0.7; sp.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 3, Math.sin(a) * r); } const v = k < 0.6 ? Math.sin(k / 0.6 * Math.PI) : 0; sp.scale.setScalar(0.01 + v * (1.3 + pulse)); sp.material.rotation = sp.userData.t * 1.5; }
  if (mage) { const cf = H_.active ? 0 : cargaFrac(), gm = mage.userData.gem; const rf = H_.active ? 0 : ritmoFlash(), sc = 1 + cf * 0.6 + rf * 0.35; gm.material.emissiveIntensity = 0.7 + Math.sin(t * (3.1 + cf * 4)) * 0.3 + cf * 1.6 + rf * 2.2; if (RAJ_C.p !== S.path) { RAJ_C.p = S.path; RAJ_C.base = HEAT.c0 = null; } /* v280: trocou de caminho, a gema guarda a cor nova */ if (!RAJ_C.base) { RAJ_C.base = gm.material.emissive.clone(); RAJ_C.pink = new THREE.Color('#ff4fa8'); } { const rp = H_.active ? 0 : rajadaProx(); gm.material.emissive.copy(RAJ_C.base).lerp(RAJ_C.pink, rp); if (rp) gm.material.emissiveIntensity += rp * (0.8 + 0.6 * Math.sin(t * 10)); if (!HEAT.c0) { HEAT.c0 = gm.material.color.clone(); HEAT.cr = new THREE.Color('#e8200a'); } gm.material.color.copy(HEAT.c0); if (TRANS.on) { if (!TRANS.or) TRANS.or = new THREE.Color('#ff7a1a'); gm.material.emissive.copy(TRANS.or); gm.material.emissiveIntensity += 1.2 + 0.8 * Math.sin(t * 14); } else if (HEAT.h > 0.05 && !H_.active) { if (!HEAT.red) HEAT.red = new THREE.Color('#ff3a1a'); const hk = Math.min(1, HEAT.h / HEAT.hot); gm.material.emissive.lerp(HEAT.red, hk); gm.material.color.lerp(HEAT.cr, hk); gm.material.emissiveIntensity = Math.min(gm.material.emissiveIntensity, 0.5) + hk * 0.15 + (HEAT.h >= HEAT.hot ? 0.12 * Math.sin(t * 22) : 0); } } { const hw = !H_.active && HEAT.h >= HEAT.hot ? 1 + 0.08 * Math.sin(t * 30) : 1; gm.scale.set(sc * hw, 1.4 * sc * hw, sc * hw); } } // a gema do cajado pulsa e cresce com a carga
  // câmera
  const h = TH + 7; const aspect = W / Math.max(H, 1);
  let dist = Math.max(40, h * 1.8 + 18); // v238: torre maior, câmera um pouco mais longe if (aspect < 1) dist /= Math.max(0.55, aspect);
  camZoom += (camZoomT - camZoom) * Math.min(1, dt * 6); dist *= camZoom; DUEL.zk += ((DUEL.st && !H_.active ? DUEL.cz : 1) - DUEL.zk) * Math.min(1, dt * 1.5); dist *= DUEL.zk; DUEL.pk += ((DUEL.st && !H_.active ? DUEL.cp : 0) - DUEL.pk) * Math.min(1, dt * 1.5); // v279: afasta só durante o duelo
  if (camLook) { if (dragState || performance.now() > camLook.until) camLook = null; else camYaw += (camLook.yaw - camYaw) * Math.min(1, dt * 3); }
  if (!dragState && !DUEL.st && Date.now() - lastDrag > 6000) camYaw += dt * 0.02; // gira bem devagar quando ninguém mexe
  const pit = DUEL.pk > 0.001 ? Math.max(camPitch, Math.min(DUEL_PMAX, camPitch + DUEL.pk)) : camPitch, cp = Math.cos(pit), sp = Math.sin(pit);
  // v256 (pedido do Vander): a câmera gira e se aproxima/afasta sempre em volta do mago no terraço, mesmo quando a torre cresce
  const my = TH + 0.4 * TS + 1.6;
  _camA.set(Math.sin(camYaw) * dist * cp, my + dist * sp, Math.cos(camYaw) * dist * cp); _lookA.set(0, my, 0);
  // batalha: câmera sobe e olha de cima da torre, mostrando todo o campo até a floresta
  warCam += ((H_.active ? 1 : 0) - warCam) * Math.min(1, dt * 1.6);
  let warD = 0; // distância da câmera da batalha até o chão (para a névoa não cobrir o campo)
  if (warCam > 0.001) {
    const view = FOREST_R - 6; /* v259: mundo maior, a câmera da batalha enquadra até a beira da mata */ let td = view / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.02; if (aspect < 1) td /= Math.max(0.55, aspect);
    td *= Math.min(1.15, Math.max(0.7, camZoom / 0.62));
    const tp = 1.5; // quase na vertical (um fiozinho de inclinação mantém o norte estável)
    _camB.set(Math.sin(camYaw) * td * Math.cos(tp), td * Math.sin(tp), Math.cos(camYaw) * td * Math.cos(tp)); _lookB.set(0, 0, 0);
    const k = warCam * warCam * (3 - 2 * warCam); _camA.lerp(_camB, k); _lookA.lerp(_lookB, k);
    warD = td * k;
  }
  reinoCamera(dt, _camA, _lookA, aspect); // v287: câmera perto de um vilarejo
  lagoCamera(dt, _camA, _lookA, aspect);
  gigCamera(dt, _camA, _lookA);
  if (INTRO.on && INTRO.cam) { _camA.copy(INTRO.cam); _lookA.copy(INTRO.look); }
  camera.position.copy(_camA); { const sh = Math.max(AWK.shake, FXK.shake); if (sh > 0) { const k = sh * 0.35; camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k; } } camera.lookAt(_lookA);
  // v262 (pedido do Vander): ao afastar o zoom a névoa recua junto com a câmera, então a vila não some no branco
  if (scene.fog) { const fa = dist / camZoom / DUEL.zk * Math.max(0, camZoom * DUEL.zk - 0.62) * (1 - warCam); scene.fog.near = 150 + fa + warD; scene.fog.far = 430 + fa * 1.3 + warD; } // v264: na horda a névoa começa depois do chão (no celular a câmera fica a ~370 e a noite escurecia tudo)
  hemi.intensity += warCam * (0.45 + 0.3 * n); sunLight.intensity += warCam * (0.5 + 0.35 * n); // mais luz na batalha para ver os inimigos (v264: mais ainda à noite)
  if (warCam > 0.01 && n > 0.01) { const wk = warCam * n; hemi.color.lerp(WARN.hc, 0.5 * wk); hemi.groundColor.lerp(WARN.gc, 0.6 * wk); sunLight.color.lerp(WARN.sc, 0.5 * wk); } // luar mais claro e menos azul no campo da horda
  sunLight.shadow.camera.top = TH + 10; sunLight.shadow.camera.updateProjectionMatrix();
  shelter += ((H_.active ? 1 : 0) - shelter) * Math.min(1, dt * 1.5);
  updateShield(dt, t, n);
  animateFamiliars(t);
}

