/* ================= FESTAS DO ANO (v286, pedido do Vander) =================
   Carnaval, Páscoa, São João e Dia das Bruxas, no molde do Natal (que continua em 05-cena-3d-torre.js). Só uma festa fica montada por vez.
   Cada festa tem um enfeite no lugar do pinheiro, bandeirolas na muralha, uma brincadeira própria, um bônus pequeno enquanto dura
   e dois prêmios para sempre: um acessório da raposa na metade da meta e um manto do mago na meta completa. */
const FESTAS = [
  { id: 'carnaval', nome: 'Carnaval', um: 'O Carnaval', meta: 30, metade: 15, item: 'máscaras', cor: ['#6a2fb8', '#2e1258'], glow: '#ffd23a',
    como: 'De tempos em tempos, três máscaras passam voando na frente da torre. Toque nelas antes que o bloco vá embora.' },
  { id: 'pascoa', nome: 'Páscoa', um: 'A Páscoa', meta: 30, metade: 15, item: 'ovos', cor: ['#3f8f78', '#17443a'], glow: '#ff9ccf',
    como: 'Três ovos ficam escondidos pelo castelo, cada um de um lado. Gire a câmera, procure o brilho e toque neles.' },
  { id: 'saojoao', nome: 'São João', um: 'O São João', meta: 15, metade: 8, item: 'balões', cor: ['#9a4a1c', '#451c0a'], glow: '#ffb02a',
    como: 'Toque várias vezes na fogueira para acendê-la com a magia do cajado. Quando o fogo sobe, um balão vai para o céu.' },
  { id: 'bruxas', nome: 'Dia das Bruxas', um: 'O Dia das Bruxas', meta: 30, metade: 15, item: 'doces', cor: ['#5a2f8a', '#221038'], glow: '#ff9a2a',
    como: 'A abóbora gigante cospe três doces de tempos em tempos e depois de cada horda. Pegue antes que sumam. Alguns monstros vêm fantasiados!' },
  { id: 'natal', nome: 'Natal', um: 'O Natal', meta: 30, metade: 15, item: 'bolas', cor: ['#1f7a4a', '#0d3a24'], glow: '#ff5a6a',
    como: 'Uma bola aparece perto do pinheiro a cada 2 ou 3 minutos. Toque nela para pendurar na árvore.' },
];
const FESTA_BONUS = 0.10; // produção com a meta completa, só durante a festa
const festaDe = id => FESTAS.find(f => f.id === id);
function pascoaDia(y) { // domingo de Páscoa (conta de Meeus)
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114; return new Date(y, Math.floor(n / 31) - 1, n % 31 + 1);
}
function festaDatas(id, y) { // [primeiro dia, último dia]
  const P = pascoaDia(y), d = k => new Date(y, P.getMonth(), P.getDate() + k);
  return id === 'carnaval' ? [d(-57), d(-46)] : id === 'pascoa' ? [d(-7), d(3)] : id === 'saojoao' ? [new Date(y, 5, 12), new Date(y, 5, 30)] : id === 'bruxas' ? [new Date(y, 9, 20), new Date(y, 10, 2)] : [new Date(y, 11, 1), new Date(y + 1, 0, 6)];
}
const FEST = { id: '', force: '', g: null, wall: null, wallR: 0, fogo: null, luz: null, bats: null, conf: null, baloes: null, sobe: null, itens: [], next: 25, shake: 0, calor: 0, arde: 0, war: false, c: { t: 0, v: '' } };
function festaAgora() { // qual festa está acontecendo (guardado por 5 s, porque a economia pergunta toda hora)
  if (FEST.force) return FEST.force; if (XMAS.force) return 'natal';
  const now = Date.now(), c = FEST.c; if (now >= c.t && now - c.t < 5000) return c.v; c.t = now; c.v = '';
  const D = new Date(now), hoje = new Date(D.getFullYear(), D.getMonth(), D.getDate());
  if (isFestive()) c.v = 'natal'; else for (const f of FESTAS) { if (f.id === 'natal') continue; const [a, b] = festaDatas(f.id, D.getFullYear()); if (hoje >= a && hoje <= b) c.v = f.id; }
  return c.v;
}
function festaProx(id) { // próxima vez da festa id, ou a próxima de todas; dias que faltam
  const D = new Date(), hoje = new Date(D.getFullYear(), D.getMonth(), D.getDate()); let best = null;
  for (const f of FESTAS) { if (id && f.id !== id) continue; for (const y of [D.getFullYear(), D.getFullYear() + 1]) { const [a, b] = festaDatas(f.id, y); if (a > hoje) { if (!best || a < best.a) best = { id: f.id, a, b }; break; } } }
  best.dias = Math.round((best.a - hoje) / 864e5); return best;
}
const festaFalta = d => d <= 1 ? 'amanhã' : `em ${d} dias`;
const festaTemp = id => id === 'natal' ? xmasSeason() : new Date().getFullYear();
function festaS(id) { // contagem desta temporada; max guarda o recorde, que libera os prêmios
  const F = S.fest || (S.fest = {}), y = festaTemp(id); let f = F[id]; if (!f) f = F[id] = { yr: y, n: 0, max: 0 }; if (f.yr !== y) { f.yr = y; f.n = 0; f.av = 0; } return f;
}
const festaN = id => id === 'natal' ? xmasOrn() : id ? festaS(id).n : 0;
const festaMax = (s, id) => id === 'natal' ? (s.xmas && s.xmas.orn) || 0 : ((s.fest && s.fest[id]) || {}).max || 0;
function festaMult() { const id = festaAgora(); return id && id !== 'natal' ? 1 + FESTA_BONUS * Math.min(1, festaN(id) / festaDe(id).meta) : 1; }

/* ---------- montar e desmontar ---------- */
const _fq = THREEOK ? new THREE.Vector3() : null, _fd = THREEOK ? new THREE.Object3D() : null;
function festaTira(o) { if (o) { scene.remove(o); disposeTree(o); } return null; }
function festaDesmonta() {
  for (const k of ['g', 'wall', 'fogo', 'luz', 'bats', 'conf', 'baloes', 'sobe']) FEST[k] = festaTira(FEST[k]);
  FEST.itens.forEach(i => festaTira(i.g)); FEST.itens = []; FEST.id = ''; FEST.wallR = 0; FEST.calor = FEST.arde = 0;
}
function festaMonta(id) {
  const A = FESTA_ARTE[id], raw = new THREE.Group(), a = XMAS_POS.a, r = XMAS_POS.r; A.enfeite(raw);
  const g = FEST.g = festaJunta(raw); g.position.set(Math.sin(a) * r, Math.max(0, landH(r)), Math.cos(a) * r); g.rotation.y = a; scene.add(g); g.updateMatrixWorld(true);
  if (A.fogo) { const f = FEST.fogo = festaJunta(A.fogo()); f.position.copy(g.position); f.rotation.y = a; f.position.y += 1.5; f.children.forEach(m => m.position.y = -1.5); scene.add(f);
    const l = FEST.luz = glowSprite('rgba(255,200,90,.55)', 'rgba(255,120,30,.12)', 12); l.position.copy(g.position).add(_fq.set(0, 3, 0)); scene.add(l); }
  if (A.morcegos) { const b = FEST.bats = festaJunta(A.morcegos()); b.position.copy(g.position); scene.add(b); }
  if (A.balao) { // os balões soltos ficam todos numa malha só; ela mostra os primeiros N
    const M = festaDe(id).meta, q = new THREE.Group(); for (let i = 0; i < M; i++) A.balao(q, festaCeu(i), 1.5, i);
    FEST.baloes = festaJunta(q, true); FEST.baloes.userData.por = FEST.baloes.children[0].geometry.attributes.position.count / M; scene.add(FEST.baloes); }
  if (id === 'carnaval') { const N = 90, cc = new THREE.Color(), im = FEST.conf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.03, 0.17), std('#ffffff'), N); im.frustumCulled = false; im.userData.s = [];
    for (let i = 0; i < N; i++) { const b = Math.random() * 6.283, d = Math.sqrt(Math.random()) * 8; im.userData.s.push([Math.sin(b) * d, Math.random() * 9, Math.cos(b) * d, Math.random() * 6]); im.setColorAt(i, cc.set(A.cores[i % A.cores.length])); } im.position.copy(g.position); scene.add(im); }
  if (A.peca) for (let i = 0; i < 3; i++) { const q = new THREE.Group(); A.peca(q, i); const m = festaJunta(q); m.visible = false; scene.add(m); FEST.itens.push({ g: m, on: false, t: 0, sp: 0, p: new THREE.Vector3(), de: new THREE.Vector3() }); }
  FEST.id = id; FEST.next = 20;
}
const festaCeu = i => { const a = XMAS_POS.a + (i * 2.4), r = 15 + (i * 5) % 13; return [Math.sin(a) * r, 19 + (i * 7) % 17, Math.cos(a) * r]; }; // lugar de cada balão no céu
function festaChao(a, ra, rb) { // ponto livre no chão do castelo, longe das casas, do lago, do poço e do jardim
  for (let k = 0; k < 40; k++) { const an = a + (Math.random() - 0.5) * (0.5 + k * 0.05), r = ra + Math.random() * (Math.min(rb, CASTLE.R - 4.5) - ra), x = Math.sin(an) * r, z = Math.cos(an) * r, perto = (px, pz, d) => Math.hypot(x - px, z - pz) < d;
    if (perto(POND.x, POND.z, POND.r + 2.5) || perto(GARDEN_X, GARDEN_Z, 5.5) || perto(WELL_X, WELL_Z, 4) || perto(Math.sin(XMAS_POS.a) * XMAS_POS.r, Math.cos(XMAS_POS.a) * XMAS_POS.r, 6)) continue;
    if (Object.values(HOMES).some(h => perto(h.x, h.z, 4.6))) continue; return new THREE.Vector3(x, Math.max(0, landH(r)), z); }
  return null;
}
function festaVe(p) { // a torre não está na frente? (ovo atrás dela não pode ser tocado)
  const c = camera.position, dx = p.x - c.x, dz = p.z - c.z, L = dx * dx + dz * dz || 1, u = -(c.x * dx + c.z * dz) / L; if (u <= 0 || u >= 1) return true;
  return Math.hypot(c.x + dx * u, c.z + dz * u) > RT * 1.05 || c.y + (p.y - c.y) * u > TH + 3;
}

/* ---------- a cada quadro ---------- */
function festaTick(dt, t, n, war) {
  const now = festaAgora(), id = now === 'natal' ? '' : now, E = FEST; if (!THREEOK) return;
  if (FBAT.fant !== (id === 'bruxas') && !war && !H_.enemies.length && !DYING.length) { if (Object.keys(FBAT.kits).length) foeReset(id === 'bruxas'); else FBAT.fant = id === 'bruxas'; }
  if (now) festaAviso(now);
  if (E.id !== id) { if (E.id) festaDesmonta(); if (id) festaMonta(id); GRAMA.festa = !!id; }
  if (!id) return;
  if (id === 'bruxas' && n > 0.01) { scene.background.lerp(tmpC.set('#4a1a86'), 0.45 * n); if (scene.fog) scene.fog.color.lerp(tmpC, 0.4 * n); hemi.color.lerp(tmpC.set('#c08aff'), 0.45 * n); } // noite roxa
  if (E.wallR !== CASTLE.R && CASTLE.R && !(CASTLE.k < 1)) { festaTira(E.wall); const w = FESTA_ARTE.muralha(FESTA_ARTE[id].cores, FESTA_ARTE[id].tipo); scene.add(E.wall = festaJunta(w)); E.wallR = CASTLE.R; }
  if (E.war && !war && id === 'bruxas') E.next = Math.min(E.next, 3); E.war = war;
  for (const o of [E.g, E.fogo, E.luz, E.bats, E.conf, E.baloes]) if (o) o.visible = !war;
  if (war) { E.itens.forEach(i => { i.on = false; i.g.visible = false; }); if (E.sobe) E.sobe = festaTira(E.sobe); return; }
  if (E.shake > 0) { E.shake = Math.max(0, E.shake - dt); const k = E.shake / 0.6; E.g.scale.set(1 + 0.05 * k * Math.sin(t * 26), 1 - 0.06 * k * Math.sin(t * 26), 1 + 0.05 * k * Math.sin(t * 26)); } else E.g.scale.setScalar(1);
  if (E.bats) { E.bats.rotation.y = t * 0.45; E.bats.position.y = E.g.position.y + Math.sin(t * 1.7) * 0.5; }
  if (E.conf) { const on = GFX.q !== 'leve' && !GFX.calm; E.conf.visible = on; if (on) { const s = E.conf.userData.s; s.forEach((c, i) => { c[1] -= dt * (0.9 + (i % 4) * 0.2); if (c[1] < 0.1) c[1] += 9; _fd.position.set(c[0] + Math.sin(t + c[3]) * 0.4, c[1], c[2] + Math.cos(t * 0.8 + c[3]) * 0.4); _fd.rotation.set(t * 2 + c[3], t + c[3], t * 1.6); _fd.scale.setScalar(1); _fd.updateMatrix(); E.conf.setMatrixAt(i, _fd.matrix); }); E.conf.instanceMatrix.needsUpdate = true; } }
  if (id === 'saojoao') return fogueiraTick(dt, t, n);
  if (E.itens.every(i => !i.on)) { E.next -= dt; if (E.next <= 0 && !document.hidden) festaSolta(id); }
  for (const I of E.itens) { if (!I.on) continue; I.t += dt; const g = I.g;
    if (id === 'carnaval') { const s = (I.t - I.at) / 13; if (s < 0) { g.visible = false; continue; } if (s >= 1) { I.on = false; g.visible = false; continue; } g.visible = true;
      g.position.copy(E.dir).multiplyScalar(-17 + 34 * s).addScaledVector(E.tow, 7.5).setY(TH + 5.5 + Math.sin(t * 2 + I.at) * 0.8 + I.at * 0.35); g.rotation.set(0, camYaw + Math.sin(t * 1.8 + I.at) * 0.35, Math.sin(t * 2.4 + I.at) * 0.18); g.scale.setScalar(1.35); }
    if (id === 'pascoa') { const k = Math.min(1, I.t / 0.5); g.position.copy(I.p).setY(I.p.y + 1.55); g.scale.setScalar(Math.max(0.01, k * 1.6)); g.rotation.set(0, I.at + Math.sin(t * 0.6 + I.at) * 0.2, Math.sin(t * 3 + I.at) * 0.06); }
    if (id === 'bruxas') { const k = Math.min(1, (I.t - I.at) / 1.1); if (k < 0) { g.visible = false; continue; } g.visible = true; g.position.lerpVectors(I.de, I.p, k); g.position.y += Math.sin(Math.PI * k) * 5 + (k >= 1 ? 1.4 + Math.sin(t * 2.4 + I.at) * 0.2 : 0.4); g.rotation.set(0, t * 1.2 + I.at, k < 1 ? I.t * 9 : 0);
      const fim = 60 - I.t; g.scale.setScalar(Math.max(0.01, 1.5 * Math.min(1, fim / 1.5))); if (fim <= 0) { I.on = false; g.visible = false; continue; } }
    I.sp -= dt; if (I.sp <= 0) { I.sp = id === 'pascoa' ? 3.5 : 0.8; burst3(_fq.copy(g.position), id === 'pascoa' ? 7 : 3, festaDe(id).glow); }
  }
}
function festaSolta(id) {
  const E = FEST; E.next = 160 + Math.random() * 80; // espera até a próxima leva, contada depois que esta acaba
  if (id === 'carnaval') { E.tow = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw)); E.dir = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw)).multiplyScalar(Math.random() < 0.5 ? -1 : 1); }
  const a0 = Math.random() * 6.283;
  E.itens.forEach((I, i) => { I.t = 0; I.sp = 1; I.on = true; I.at = id === 'pascoa' ? i * 2.1 : i * (id === 'carnaval' ? 1.7 : 0.35);
    if (id === 'pascoa') { const p = festaChao(a0 + i * 2.094, 14.5, 40); if (!p) { I.on = false; return; } I.p.copy(p); I.g.visible = true; }
    if (id === 'bruxas') { const p = festaChao(XMAS_POS.a + (i - 1) * 0.45, 16, 34); if (!p) { I.on = false; return; } I.p.copy(p); E.g.localToWorld(I.de.set(0, 1.6, 2.6)); } });
  if (id === 'bruxas') { E.shake = 0.6; SND.play('compra'); }
}
/* São João: a fogueira apaga devagar; cada toque manda magia do cajado. Cheia, ela arde por um tempo e solta um balão */
function fogueiraTick(dt, t, n) {
  const E = FEST, F = festaDe('saojoao');
  if (E.arde > 0) { E.arde = Math.max(0, E.arde - dt); E.calor = E.arde > 8 ? 1 : E.arde / 8; } else E.calor = Math.max(0, E.calor - dt * 0.05);
  const k = 0.22 + 0.78 * E.calor, w = Math.sin(t * 9) * 0.05 + Math.sin(t * 14.3) * 0.03;
  E.fogo.scale.set(k * (1 - w * 0.6), k * (1 + w), k * (1 - w * 0.6)); E.luz.scale.setScalar(4 + 12 * E.calor * (1 + w)); E.luz.material.opacity = 0.35 + 0.5 * n;
  E.sp = (E.sp || 0) - dt; if (E.sp <= 0) { E.sp = 0.35 + (1 - E.calor) * 1.6; burst3(_fq.copy(E.g.position).setY(E.g.position.y + 1.8 + 3 * k), 3, '#ffb02a'); }
  const soltos = Math.max(0, Math.min(F.meta, festaN('saojoao')) - (E.sobe && E.sobe.userData.conta ? 1 : 0)), B = E.baloes.children[0], v = soltos * E.baloes.userData.por;
  B.visible = v > 0; B.geometry.setDrawRange(0, v); B.children.forEach(h => h.geometry.setDrawRange(0, v)); E.baloes.position.set(Math.sin(t * 0.3) * 0.6, Math.sin(t * 0.5) * 0.5, Math.cos(t * 0.27) * 0.6);
  if (E.sobe) { const b = E.sobe, u = b.userData; u.t += dt; const q = Math.min(1, u.t / 7), e = q * q * (3 - 2 * q); b.position.lerpVectors(u.a, u.b, e); b.position.x += Math.sin(q * 9) * (1 - q); b.scale.setScalar(Math.min(1, 0.3 + q * 2)); if (q >= 1) E.sobe = festaTira(b); }
}
function fogueiraToque(x, y) {
  const E = FEST, F = festaDe('saojoao'), p = E.g.localToWorld(new THREE.Vector3(0, 2.2, 0));
  if (E.arde > 0) { burst3(p.setY(p.y + 2), 10, '#ffd23a'); return; }
  E.calor = Math.min(1, E.calor + 0.13); SND.play('toque'); manaShot(p, { color: '#ffb02a', dur: 0.35, hit: () => burst3(p, 8, '#ff9a2a') });
  if (E.calor < 1) { floatText(`${Math.floor(E.calor * 100)}%`, x, y - 20, '#ffd36a', true); return; }
  E.arde = 150; burst3(p, 40, '#ffb02a'); const n0 = festaN('saojoao'); festaPega('saojoao', x, y, 30);
  if (E.sobe) festaTira(E.sobe); const i = n0 % F.meta, q = new THREE.Group(); FESTA_ARTE.saojoao.balao(q, [0, 0, 0], 1.5, i); q.children[0].rotation.y = festaCeu(i)[0];
  const b = E.sobe = festaJunta(q, true); b.userData = { t: 0, conta: n0 < F.meta, a: E.g.localToWorld(new THREE.Vector3(0, 6, 0)), b: n0 < F.meta ? new THREE.Vector3(...festaCeu(i)) : new THREE.Vector3(0, 90, 40) }; b.position.copy(b.userData.a); scene.add(b);
}

/* ---------- toques e prêmios ---------- */
function festaPega(id, x, y, seg) {
  const F = festaDe(id), f = festaS(id), antes = f.n; f.n = Math.min(F.meta, f.n + 1); f.max = Math.max(f.max || 0, f.n); f.tot = (f.tot || 0) + 1; _mc.v = -1;
  const v = Math.max(10, (mps() + mpc()) * seg); gain(v); floatText(`+${fmt(v)}`, x, y - 24, '#ffd36a'); flyGems(x, y, 'mana', 6); SND.play('cometa');
  if (f.n === antes) return; floatText(`${f.n}/${F.meta}`, x, y - 50, '#ffffff'); skinCheck(); FESTV.sig = '';
  const pr = festaPremios(id);
  if (f.n === F.metade) { SND.play('reliquia'); toast(`${F.metade} ${F.item}! A raposa ganhou: ${pr.hat.name}. Vista em Cosméticos.`, 6500); }
  if (f.n === F.meta) { SND.play('reliquia'); burst3(FEST.g.position.clone().setY(FEST.g.position.y + 5), 60, F.glow); toast(`${F.nome} completo! O ${pr.mage.name} é seu para sempre. Vista em Cosméticos.`, 7500); }
}
const festaPremios = id => ({ mage: SKINS.mage.find(k => k.fest === id), hat: SKINS.hat.find(k => k.fest === id) });
function festaHit(x, y) {
  const E = FEST; if (!THREEOK || !E.id || !E.g || !E.g.visible) return false;
  for (const I of E.itens) { if (!I.on || !I.g.visible) continue; const p = I.g.position, s = toScreen(p); if (_v.z > 1) continue;
    const R = Math.max(38, Math.abs(toScreen(_fq.copy(p).setY(p.y + 1.6)).y - s.y)); if (Math.hypot(s.x - x, s.y - y) > R || (E.id !== 'carnaval' && !festaVe(p))) continue;
    I.on = false; I.g.visible = false; burst3(p.clone(), 20, festaDe(E.id).glow); manaShot(staffTip(), { from: p, color: festaDe(E.id).glow, dur: 0.5, arc: 3 }); festaPega(E.id, x, y, 10); return true; }
  if (!festaVe(E.g.position)) return false;
  const c = toScreen(_fq.copy(E.g.position).setY(E.g.position.y + 3)), z = _v.z, h = Math.abs(toScreen(_fq.copy(E.g.position).setY(E.g.position.y + 6)).y - c.y); if (z > 1) return false;
  if (Math.abs(x - c.x) < Math.max(26, h * 0.9) && Math.abs(y - c.y) < Math.max(30, h * 1.15)) { if (E.id === 'saojoao') fogueiraToque(x, y); else { E.shake = 0.6; burst3(_fq.copy(E.g.position).setY(E.g.position.y + 4), 14, festaDe(E.id).glow); } return true; }
  return false;
}
function festaAviso(id) { // uma vez por temporada
  if (!booted || INTRO.on || !S.intro || OPEN.on || coverOpen()) return; const f = festaS(id); if (f.av) return; f.av = 1; const F = festaDe(id);
  toast(`${F.um} chegou ao castelo! ${F.como} Veja os prêmios em Atividades, no cartão Festas do Ano.`, 9000);
}

/* ---------- manto de festa: peças a mais sobre o mago ---------- */
const MANTO = { id: '', pos: [], add: [], olho: null, map: null };
function festaManto(id) {
  if (!THREEOK || !mage || !mage.userData.mats) return; const u = mage.userData, M = u.mats, O = MANTO, A = id && FESTA_ARTE[id];
  if (!O.map) O.map = M.robeM.map;
  if (O.id !== id) {
    O.add.forEach(o => { o.parent.remove(o); disposeTree(o); }); O.pos.forEach(([a, c]) => { a.array.set(c); a.needsUpdate = true; }); O.add = []; O.pos = []; if (O.capuz) { O.capuz.visible = true; u.hat.remove(O.liso); O.liso.geometry.dispose(); O.capuz = O.liso = null; } if (O.olho) { O.olho.forEach(([m, mt]) => { m.material = mt; }); O.olho = null; }
    O.id = id;
    if (A) { const h = new THREE.Group(), b = new THREE.Group(); A.manto(h, b);
      if (A.chapeu) { // chapéu por cima: o capuz troca pelo liso, sem a ponta, e o que sobra dela (forro e pingente) encolhe para dentro
        u.hat.children.forEach(m => { if (!m.isMesh) return; if (m.material === M.robeM) { O.capuz = m; m.visible = false; return; } const P = m.geometry.attributes.position; O.pos.push([P, P.array.slice()]);
          for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = Math.hypot(x / 0.58, y / 0.638, z / 0.615); if (z < -0.12 && n > 1) P.setXYZ(i, x * 0.88 / n, y * 0.88 / n, z * 0.88 / n); } P.needsUpdate = true; });
        const c = outline(u.hat.userData.liso()); u.hat.add(c); O.liso = c; }
      if (A.olhos) { O.olho = []; const mt = glow(A.olhos, 0.9); u.eyes.traverse(m => { if (m.isMesh && !m.userData.isHull) { O.olho.push([m, m.material]); m.material = mt; } }); }
      const H = festaJunta(h), B = festaJunta(b); u.hat.add(H); u.body.add(B); O.add.push(H, B); }
  }
  M.robeM.map = A && A.tecido ? A.tecido() : O.map; if (A && A.tecido) M.robeM.color.set('#ffffff');
}

/* ---------- cartão em Atividades ---------- */
const FESTV = { sig: '' };
function renderFest() {
  const B = $('festBox'); if (!B) return; const id = festaAgora(), n = festaN(id), sig = id + n + new Date().getDate() + skinSig() + !!ICO3D_IMG.paw; if (sig === FESTV.sig) return; FESTV.sig = sig;
  const dm = d => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }).replace(/^1 /, '1º '), tem = (k, s) => skinOwned(k, s);
  const foto = f => f.id === 'natal' ? atImg('fe_natal') : atFoto('festa.' + f.id), premio = (s, k, q, x) => `<div class="avpz${tem(k, s) ? ' ok' : ''}">${trIco(k === 'hat' ? 'paw' : 'wand')}<p><b>${s.name}</b>${q}${tem(k, s) ? ', já é seu' : x}</p></div>`;
  let h = '';
  if (id) { const F = festaDe(id), p = festaPremios(id), y = festaTemp(id), fim = festaDatas(id, y)[1], b = id === 'natal' ? n : Math.round(FESTA_BONUS * 1000 * Math.min(1, n / F.meta)) / 10;
    h += `<div class="trcard avilha" style="--p1:${F.cor[0]}"><div class="plc">${foto(F)}<span class="lv">Até ${dm(fim)}</span></div><div class="cx"><h3>${F.nome}</h3><p>${F.como}</p>${trnPares([[`${n} de ${F.meta}`, F.item], [`+${nfmt(b, 1)}%`, 'de produção']])}<div class="runeBar" role="progressbar" aria-label="${F.item}" aria-valuemin="0" aria-valuemax="${F.meta}" aria-valuenow="${n}"><i style="width:${Math.min(100, n / F.meta * 100)}%"></i></div>${premio(p.hat, 'hat', 'Para a raposa', `, com ${F.metade} ${F.item}`)}${premio(p.mage, 'mage', 'Para o mago', `, com ${F.meta} ${F.item}`)}</div></div>`; }
  const L = FESTAS.filter(f => f.id !== id).map(f => ({ f, q: festaProx(f.id) })).sort((a, b) => a.q.a - b.q.a), falta = d => { const t = festaFalta(d); return t[0].toUpperCase() + t.slice(1); };
  h += `<h3 class="avt">${id ? 'Próximas festas' : 'Nenhuma festa agora'}</h3>` + L.map(({ f, q }) => { const p = festaPremios(f.id); return `<div class="festrow avl alto" style="--p1:${f.cor[0]}"><div class="plc">${foto(f)}</div><div class="cx"><h3>${f.nome}</h3><p class="efe"><b>${falta(q.dias)}</b><br>${dm(q.a)} a ${dm(q.b)}</p>${premio(p.hat, 'hat', 'Para a raposa', '')}${premio(p.mage, 'mage', 'Para o mago', '')}</div></div>`; }).join('');
  B.innerHTML = h;
}
