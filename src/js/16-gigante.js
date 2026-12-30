/* ================= GIGANTE VISITANTE (teste, pedido do Vander) ================= */
// Um gigante amigo sai das montanhas e anda até a torre ao longo de GIG.DUR horas (relógio de verdade, vale com o jogo fechado).
// Enquanto vem, há 3 pedidos. Quando chega, abre uma troca: cada pedido cumprido libera uma oferta melhor e o jogador escolhe uma.
// Não é inimigo e nada se perde; chegando, ele espera a escolha. Estado em S.gig {t0, fim, ped, prox}.
// Arte: Colosso da Montanha, escolhido pelo Vander. Animações novas vêm da tarefa de arte.
const GIG = { DUR: 48, VOLTA: 72, R0: 262, R1: 72, ESC: 17, AZ: 3.72, g: null, st: '', t: 0, alegre: 0, bar: null, tela: null, sig: '', olhou: false, ate: 0, k: 0 };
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
  if (!GIG.st) return; const alvo = GIG.AZ + Math.PI - (W < H ? 0.08 : 0.3), d = alvo - camYaw;
  camLook = { yaw: camYaw + Math.atan2(Math.sin(d), Math.cos(d)), until: performance.now() + seg * 1000 }; lastDrag = Date.now(); GIG.ate = performance.now() + seg * 1000;
  if (SHEET.mob() && !SHEET.min) { GIG.gaveta = true; SHEET.set(true); } // no celular o painel desce para ele aparecer
}
function gigCamera(dt, pos, olha) { // chamado de updateWorld, depois da câmera normal
  if (GIG.gaveta && (H_.active || performance.now() >= GIG.ate)) { GIG.gaveta = false; if (SHEET.min) SHEET.set(false); }
  GIG.k += ((GIG.st && !H_.active && performance.now() < GIG.ate ? 1 : 0) - GIG.k) * Math.min(1, dt * 2.2); if (GIG.k < 0.002) return;
  const k = GIG.k * GIG.k * (3 - 2 * GIG.k), f = 1 + 0.75 * k; pos.x *= f; pos.z *= f; pos.y += 14 * k; olha.y += (58 + 20 * (GIG.st === 'anda' ? 1 - gigAnda() : 0) - olha.y) * k;
}
function gigFeito(que) { // chamado por quem faz alguma coisa no jogo
  if (!gigVivo() || gigChegou()) return; const q = S.gig.ped.find(x => x.id === que); if (!q || q.n >= GIG_PEDE[que][1]) return; q.n++;
  if (q.n >= GIG_PEDE[que][1]) { GIG.alegre = 2.4; SND.play('reliquia'); toast(`Pedido do gigante cumprido: ${GIG_PEDE[que][2]}!`, 4000); gigOlha(3); }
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
const GIG_COR = ['#7a7896', '#bab8d4', '#56546f', '#8482a0', '#2f9434', '#62bf38', '#ffffff', '#bcd8f5', '#7a4a2a', '#1f8a5b', '#36b56e', '#1b1a2c', '#c9bb9a', '#2f57cf', '#ffd75a', '#f0463c'];
const GIG_LUZ = ['#5df2ff', '#ffffff'];
function gigModelo() { // Colosso da Montanha (escolha do Vander), de modelos/gigantes.py; cada junta é um grupo, para andar
  const g = new THREE.Group(), u = g.userData, corpo = new THREE.Group(); corpo.position.y = 1.62; g.add(corpo); u.corpo = corpo;
  const mat = foeMats().pele.clone(), rosto = foeMats().rosto.clone(); for (const m of [mat, rosto]) { m.userData.keep = true; m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * 0.4);'); }; m.customProgramCacheKey = () => 'gigante'; } // só 40% da névoa: senão ele some nas montanhas
  const pc = (n, pai, x, y, z, esp) => { const o = new THREE.Group(); o.position.set(x, y, z); pai.add(o); o.add(mesh(blenderGeo('g_montanha_' + n, GIG_COR, esp), mat));
    if (BLENDER['g_montanha_' + n + '_luz']) { const l = mesh(blenderGeo('g_montanha_' + n + '_luz', GIG_LUZ, esp), rosto); l.userData.noOutline = true; o.add(l); } return o; };
  pc('corpo', corpo, 0, -1.62, 0); u.cabeca = pc('cabeca', corpo, 0, 1.7, 0.52);
  u.bracos = [-1, 1].map(s => { const a = pc('braco', corpo, s * 1.5, 1.5, 0.05, s < 0); return [a, pc('antebraco', a, s * 0.03, -0.9, 0, s < 0)]; });
  u.pernas = [-1, 1].map(s => { const a = pc('coxa', g, s * 0.56, 1.62, 0, s < 0); return [a, pc('canela', a, 0, -0.76, 0, s < 0)]; });
  outline(g); g.scale.setScalar(GIG.ESC); g.visible = false; g.traverse(o => { o.frustumCulled = false; }); scene.add(g); return g;
}
function gigPose(u, f, anda, alegre) { // f: fase do passo
  u.pernas.forEach(([a, b], i) => { const q = f + i * Math.PI; a.rotation.x = -Math.sin(q) * 0.5 * anda; b.rotation.x = Math.max(0, Math.cos(q)) * 0.8 * anda + 0.08; });
  const h = Math.max(...u.pernas.map(([a, b]) => Math.cos(a.rotation.x) * 0.76 + Math.cos(a.rotation.x + b.rotation.x) * 0.86)) - 1.62;
  u.pernas.forEach(([a]) => { a.position.y = 1.62 + h; }); u.corpo.position.y = 1.62 + h;
  u.bracos.forEach(([a, b], i) => { const s = Math.sin(f + i * Math.PI) * anda; a.rotation.x = s * 0.5 - alegre * 2.4; a.rotation.z = (i ? 1 : -1) * (0.16 + alegre * 0.35); b.rotation.x = -0.35 - Math.max(0, -s) * 0.5 - alegre * 0.3; }); // festeja com os braços para cima
  u.corpo.rotation.set(0.09 - alegre * 0.2, -Math.sin(f) * 0.14 * anda, Math.sin(f) * 0.05 * anda);
  u.cabeca.rotation.set(-0.05 + Math.cos(2 * f) * 0.03 - alegre * 0.25, Math.sin(f) * 0.1 * anda, -Math.sin(f) * 0.04 * anda);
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
  if (GIG.st === 'anda' && gigChegou()) { GIG.st = 'espera'; GIG.alegre = 3; SND.play('reliquia'); gigOlha(5); }
  gigBarra(); if (!THREEOK) return;
  if (!GIG.st) { if (GIG.g) GIG.g.visible = false; return; }
  const g = GIG.g || (GIG.g = gigModelo()), u = g.userData; g.visible = true;
  if (!GIG.olhou && !H_.active && !OPEN.on && !introBusy()) { GIG.olhou = true; gigOlha(6); }
  let r = GIG.R1, passo = t * 1.5, anda = 0, vira = 0; // passos lentos: ele é enorme
  if (GIG.st === 'anda') { r = GIG.R0 + (GIG.R1 - GIG.R0) * gigAnda(); anda = 1; }
  else if (GIG.st === 'volta') { GIG.t += dt; const k = Math.min(1, GIG.t / 9); r = GIG.R1 + (GIG.R0 - GIG.R1) * k; anda = 1; vira = Math.PI; passo = t * 3; if (k >= 1) { GIG.st = ''; g.visible = false; return; } }
  GIG.alegre = Math.max(0, GIG.alegre - dt); const al = Math.min(1, GIG.alegre), x = Math.sin(GIG.AZ) * r, z = Math.cos(GIG.AZ) * r;
  g.position.set(x, terrY(x, z) - 1 + Math.abs(Math.sin(t * 6)) * 2.5 * al, z); g.rotation.set(0, GIG.AZ + Math.PI + vira, 0);
  gigPose(u, passo, anda, al);
}
