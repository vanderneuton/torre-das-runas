/* ================= GIGANTE VISITANTE (teste, pedido do Vander) ================= */
// Um gigante amigo sai das montanhas e anda até a torre ao longo de GIG.DUR horas (relógio de verdade, vale com o jogo fechado).
// Enquanto vem, há 3 pedidos. Quando chega, abre uma troca: cada pedido cumprido libera uma oferta melhor e o jogador escolhe uma.
// Não é inimigo e nada se perde; chegando, ele espera a escolha. Estado em S.gig {t0, fim, ped, prox}.
// Arte e movimentos: Colosso da Montanha (08-gigante-montar.js), escolhido pelo Vander.
const GIG = { DUR: 48, VOLTA: 72, R0: 262, R1: 72, ESC: 17, AZ: 3.72, g: null, st: '', t: 0, alegre: 0, i: 0, ta: 0, d: 11, sent: 1, giro: 0, te: 0, bar: null, tela: null, sig: '', olhou: false, ate: 0, k: 0 };
const gigVivo = () => !!(S.gig && S.gig.fim);
const gigAnda = () => Math.max(0, Math.min(1, (Date.now() - S.gig.t0) / (S.gig.fim - S.gig.t0))); // 0 nas montanhas, 1 na torre
const gigChegou = () => gigVivo() && Date.now() >= S.gig.fim;
const GIG_PEDE = { horda: ['Hordas', 2, 'vencer hordas'], peixe: ['Peixes', 3, 'pescar peixes'], treino: ['Treinos', 2, 'fazer treinos'], duelo: ['Duelo', 1, 'vencer um duelo'] };
const gigProntos = () => S.gig.ped.filter(q => q.n >= GIG_PEDE[q.id][1]).length;
function gigTempo(ms) { const m = Math.max(1, Math.ceil(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? `${d} d ${h} h` : h ? `${h} h ${m % 60} min` : `${m} min`; }
function gigChama() {
  const agora = Date.now(), ids = ['horda', 'peixe', abaAberta('tre') ? 'treino' : 'duelo'];
  S.gig = { t0: agora, fim: agora + GIG.DUR * 3600000, ped: ids.map(id => ({ id, n: 0 })), prox: 0 }; GIG.st = 'anda'; GIG.olhou = false; save();
}
function gigOlha(seg = 4) { // vira e afasta a câmera para caber o gigante inteiro
  if (!GIG.st) return; const alvo = GIG.AZ + Math.PI - (W < H ? 0.08 : 0.12), d = alvo - camYaw;
  camLook = { yaw: camYaw + Math.atan2(Math.sin(d), Math.cos(d)), until: performance.now() + seg * 1000 }; lastDrag = Date.now(); GIG.ate = performance.now() + seg * 1000;
  if (SHEET.mob() && !SHEET.min) { GIG.gaveta = true; SHEET.set(true); } // no celular o painel desce para ele aparecer
}
function gigCamera(dt, pos, olha) { // chamado de updateWorld, depois da câmera normal
  if (GIG.gaveta && (H_.active || performance.now() >= GIG.ate)) { GIG.gaveta = false; if (SHEET.min) SHEET.set(false); }
  GIG.k += ((GIG.st && !H_.active && performance.now() < GIG.ate ? 1 : 0) - GIG.k) * Math.min(1, dt * 2.2); const perto = 0.5 + 40 * GIG.k * GIG.k; if (Math.abs(camera.near - perto) > 0.05) { camera.near = perto; camera.updateProjectionMatrix(); } // afastada, a câmera não pode entrar no Balão da Sorte
  if (GIG.k < 0.002) return;
  const k = GIG.k * GIG.k * (3 - 2 * GIG.k), f = 1 + (W < H ? 1.15 : 0.75) * k; pos.x *= f; pos.z *= f; pos.y += 14 * k; olha.y += (58 + 20 * (GIG.st === 'anda' ? 1 - gigAnda() : 0) - olha.y) * k; // em pé precisa ir mais longe
}
function gigFeito(que) { // chamado por quem faz alguma coisa no jogo
  if (!gigVivo() || gigChegou()) return; const q = S.gig.ped.find(x => x.id === que); if (!q || q.n >= GIG_PEDE[que][1]) return; q.n++;
  if (q.n >= GIG_PEDE[que][1]) { GIG.alegre = 1; SND.play('reliquia'); toast(`Pedido do gigante cumprido: ${GIG_PEDE[que][2]}!`, 4000); gigOlha(3); }
  save();
}
function gigOfertas() {
  const n = gigProntos(), p = mps() + mpc(), fr = Math.ceil((hordesOpen() ? shardPer(hordeLvl()) : 2) * 25);
  return [
    { pede: 0, nome: 'Lembrança da montanha', txt: `${fmt(Math.max(50, p * 600))} de mana`, da: () => gain(Math.max(50, p * 600)) },
    { pede: 1, nome: 'Saco de pedras brilhantes', txt: `${fmt(fr)} Fragmentos`, da: () => { S.shards += fr; } },
    { pede: 2, nome: 'Barril de mana antiga', txt: `${fmt(Math.max(200, p * 10800))} de mana`, da: () => gain(Math.max(200, p * 10800)) },
    { pede: 3, nome: 'Runas da montanha', txt: '5 Runas', da: () => { S.runes += 5; } },
  ].map(o => Object.assign(o, { livre: n >= o.pede }));
}
function gigTroca() {
  let T = GIG.tela;
  if (!T) { T = GIG.tela = document.createElement('div'); T.id = 'gigTroca'; document.body.appendChild(T); T.addEventListener('click', e => { const b = e.target.closest('[data-of]'); if (b) gigAceita(+b.dataset.of); else if (e.target === T || e.target.closest('.gfecha')) T.hidden = true; }); }
  const n = gigProntos(); T.innerHTML = `<div><h2>O gigante chegou!</h2><p>Você cumpriu ${n} de 3 pedidos. Escolha <b>uma</b> troca.</p>${gigOfertas().map((o, i) => `<button type="button" data-of="${i}" ${o.livre ? '' : 'disabled'}><b>${o.nome}</b><span>${o.livre ? o.txt : `pede ${o.pede} pedido${o.pede > 1 ? 's' : ''}`}</span></button>`).join('')}<button type="button" class="gfecha">Depois</button></div>`; T.hidden = false;
}
function gigAceita(i) {
  if (!gigChegou()) return; const o = gigOfertas()[i]; if (!o || !o.livre) return; o.da(); S.gigantes = (S.gigantes || 0) + 1;
  S.gig.fim = 0; S.gig.prox = Date.now() + GIG.VOLTA * 3600000; GIG.tela.hidden = true; GIG.st = 'volta'; GIG.t = 0; SND.play('vitoria'); toast(`Troca feita: ${o.txt}. O gigante volta outro dia.`, 5000); flyGems(W / 2, H / 3, 'mana', 14); gigOlha(5); save();
}
// o que ele faz pelo caminho, em roda. 'andar' é um passeio de lado (de perfil), sem escorregar; o resto é parado, de frente para a torre
const GIG_ROTEIRO = ['andar', 'arvore', 'andarArvore', 'plantar', 'andar', 'rocha', 'andar', 'espreguicar', 'andar', 'acenar'];
const GIG_PASSEIO = 22; // largura do passeio de um lado para o outro
function gigModelo() {
  const C = COLOSSO(); C.g.scale.setScalar(GIG.ESC); C.g.visible = false; C.g.traverse(o => { o.frustumCulled = false; }); scene.add(C.g); C.g.userData.c = C; return C.g;
}
function gigBarra() {
  const on = gigVivo() && !H_.active && !OPEN.on && !introBusy(); let B = GIG.bar;
  if (!on) { if (B) B.hidden = true; if (GIG.tela && H_.active) GIG.tela.hidden = true; return; }
  if (!B) { B = GIG.bar = document.createElement('button'); B.type = 'button'; B.id = 'gigBar'; B.addEventListener('click', () => { if (gigChegou()) gigTroca(); gigOlha(5); }); document.body.appendChild(B); }
  B.hidden = false; const chegou = gigChegou(), tit = chegou ? 'O gigante chegou! Toque para trocar' : 'O gigante chega em ' + gigTempo(S.gig.fim - Date.now()), sig = tit + JSON.stringify(S.gig.ped);
  if (sig === GIG.sig) return; GIG.sig = sig;
  B.innerHTML = `<span>${tit}</span><em>${S.gig.ped.map(q => { const [nome, meta] = GIG_PEDE[q.id]; return `<i class="${q.n >= meta ? 'ok' : ''}">${nome} ${q.n}/${meta}</i>`; }).join('')}</em>`;
}
function gigTick(dt, t) {
  if (!gigVivo() && !GIG.st && hordesOpen() && !introBusy() && !OPEN.on && Date.now() >= ((S.gig && S.gig.prox) || 0)) gigChama();
  if (gigVivo() && !GIG.st) GIG.st = 'anda';
  if (GIG.st === 'anda' && gigChegou()) { GIG.st = 'espera'; GIG.te = 0; SND.play('reliquia'); gigOlha(5); }
  gigBarra(); if (!THREEOK) return;
  if (!GIG.st) { if (GIG.g) GIG.g.visible = false; return; }
  const g = GIG.g || (GIG.g = gigModelo()), u = g.userData; g.visible = true;
  if (!GIG.olhou && !H_.active && !OPEN.on && !introBusy()) { GIG.olhou = true; gigOlha(6); }
  const C = u.c, vel = C.avanco * GIG.ESC; let r = GIG.R1, ato = 'andar', ta = 0, giro = 0;
  if (GIG.st === 'volta') { GIG.t += dt; r = GIG.R1 + vel * GIG.t; giro = Math.PI; ta = GIG.t; if (r >= GIG.R1 + 150) { GIG.st = ''; g.visible = false; return; } } // já longe, some
  else if (GIG.st === 'espera') { GIG.te = (GIG.te || 0) + dt; ato = 'troca'; ta = Math.min(COLOSSO_T.troca, GIG.te); }
  else {
    GIG.te = 0; GIG.ta += dt; let n = GIG_ROTEIRO[GIG.i % GIG_ROTEIRO.length];
    if (GIG.alegre > 0 && n !== 'acenar') { GIG.i = GIG_ROTEIRO.indexOf('acenar'); GIG.ta = 0; n = 'acenar'; } // pedido cumprido: ele acena
    const anda = n.startsWith('andar'), acabou = anda ? (GIG.sent > 0 ? GIG.d >= GIG_PASSEIO : GIG.d <= 0) : GIG.ta >= COLOSSO_T[n] * 1.15;
    if (acabou) { if (anda) GIG.sent *= -1; GIG.ta = 0; GIG.alegre = 0; n = GIG_ROTEIRO[++GIG.i % GIG_ROTEIRO.length]; }
    ato = n; ta = GIG.ta; r = GIG.R0 + (GIG.R1 - GIG.R0) * gigAnda();
    if (n.startsWith('andar')) { giro = -GIG.sent * Math.PI / 2 + 0.1; if (Math.abs(giro - GIG.giro) < 0.5) GIG.d = Math.max(0, Math.min(GIG_PASSEIO, GIG.d + vel * dt * GIG.sent)); } // só sai do lugar depois de virar
  }
  GIG.giro += (giro - GIG.giro) * Math.min(1, dt * 2.5); // vira devagar
  const o = GIG.d - GIG_PASSEIO / 2, x = Math.sin(GIG.AZ) * r + Math.cos(GIG.AZ) * o, z = Math.cos(GIG.AZ) * r - Math.sin(GIG.AZ) * o; g.position.set(x, terrY(x, z) - 1, z); g.rotation.set(0, GIG.AZ + Math.PI - 0.1 + GIG.giro, 0);
  C.pose(ato, ta, dt);
}
