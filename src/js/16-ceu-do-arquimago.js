/* ================= CÉU DO ARQUIMAGO (v291, pedido do Vander): a fase depois do Marco 10 ================= */
// Com a Árvore Rúnica no Marco 10, o cajado passa a acender estrelas. Cada uma pede um total de runas (nada é gasto) e uma missão, e dá um prêmio para sempre.
// São 12 com nome, que formam a constelação do Arquimago; depois vêm as Estrelas Eternas, sem fim. Estado em S.ceu.n (quantas acesas), guardado no Despertar.
const CEU_FIM = 12, CEU_PASSO = 1.3; // cada Estrela Eterna pede 30% mais runas que a anterior
const CEU = [
  { nome: 'Primeira Luz',         need: 1.1e8,  k: 'prod',  v: 1.5,  t: 'Toda a produção +50%', x: 50, y: 88 },
  { nome: 'Barra do Manto',       need: 1.25e8, k: 'rune',  v: 1.25, t: 'Runas do Despertar +25%', x: 24, y: 80, m: ['Vença a horda 60', () => S.bestWave || 0, 60] },
  { nome: 'Mão Esquerda',         need: 1.45e8, k: 'click', v: 2,    t: 'Toques ×2', x: 18, y: 54, m: ['Vença 3 Desafios do Despertar', () => desN(), 3] },
  { nome: 'Ombro da Coragem',     need: 1.7e8,  k: 'dmg',   v: 2,    t: 'Dano da torre nas hordas ×2', x: 34, y: 42, m: ['Defenda 20 golpes de chefe', () => S.golpes || 0, 20] },
  { nome: 'Capuz da Noite',       need: 2e8,    k: 'rune',  v: 1.25, t: 'Runas do Despertar +25%', x: 38, y: 20, m: ['Vença a horda 80', () => S.bestWave || 0, 80] },
  { nome: 'Olho do Arquimago',    need: 2.4e8,  k: 'prod',  v: 2,    t: 'Toda a produção ×2 e a Raposa Celeste', x: 50, y: 10, m: ['Deixe os 3 vilarejos no nível 5', () => Object.values((S.reino && S.reino.v) || {}).filter(v => v.lv >= 5).length, 3] },
  { nome: 'Capuz da Aurora',      need: 2.9e8,  k: 'loot',  v: 2,    t: 'Fragmentos dos inimigos ×2', x: 62, y: 20, m: ['Vença os 6 Desafios do Despertar', () => desN(), 6] },
  { nome: 'Ombro da Paciência',   need: 3.4e8,  k: 'wall',  v: 2,    t: 'Escudo da torre ×2', x: 66, y: 42, m: ['Vença a horda 100', () => S.bestWave || 0, 100] },
  { nome: 'Mão do Cajado',        need: 4e8,  k: 'rune',  v: 1.25, t: 'Runas do Despertar +25%', x: 82, y: 54, m: ['Vença a Fortaleza Sombria', () => fortN(), 5] },
  { nome: 'Coroa do Cajado',      need: 4.7e8,  k: 'away',  v: 1.5,  t: 'Fora do jogo a torre junta +50%', x: 84, y: 24, m: ['Defenda 60 golpes de chefe', () => S.golpes || 0, 60] },
  { nome: 'Cinto das Eras',       need: 5.6e8,  k: 'prod',  v: 2,    t: 'Toda a produção ×2', x: 76, y: 80, m: ['Vença a horda 120', () => S.bestWave || 0, 120] },
  { nome: 'Coração do Arquimago', need: 6.8e8,    k: 'prod',  v: 3,    t: 'Toda a produção ×3 e o Manto Celeste', x: 50, y: 52, m: ['Derrote 25.000 inimigos', () => S.kills || 0, 25000] },
];
const CEU_LIN = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [7, 10], [10, 0], [3, 11], [7, 11], [0, 11]];
const ceuN = (s = S) => (s.ceu && s.ceu.n) || 0;
const ceuOpen = () => marco() >= MARCO_MAX;
const ceuNeed = i => i <= CEU_FIM ? CEU[i - 1].need : CEU[CEU_FIM - 1].need * Math.pow(CEU_PASSO, i - CEU_FIM); // runas no total para a estrela i (1, 2, ...)
const ceuProx = () => { const i = ceuN() + 1; return i <= CEU_FIM ? CEU[i - 1] : { nome: `Estrela Eterna ${i - CEU_FIM}`, t: 'Toda a produção +20%', k: 'prod', v: 1.2 }; };
const _ceuM = { n: -1, k: {} };
function ceuMul(k) { const n = ceuN(); if (!n) return 1; if (_ceuM.n !== n) { const o = _ceuM.k = {}; CEU.slice(0, n).forEach(c => { o[c.k] = (o[c.k] || 1) * c.v; }); if (n > CEU_FIM) o.prod = (o.prod || 1) * Math.pow(1.2, n - CEU_FIM); _ceuM.n = n; } return _ceuM.k[k] || 1; }
const ceuMissao = C => !C.m || C.m[1]() >= C.m[2];
const ceuReady = () => ceuOpen() && (S.runes || 0) >= ceuNeed(ceuN() + 1) && ceuMissao(ceuProx());
function ceuAcende() {
  if (!ceuReady() || H_.active || AWK.busy) return false; const C = ceuProx(); S.ceu = { n: ceuN() + 1, avi: ceuN() + 1 }; const n = ceuN(); CEUV.sig = ''; _mc.v = -1; skinCheck();
  SND.play('reliquia'); if (THREEOK) { const p = ceuPos(Math.min(n, CEU_FIM) - 1, new THREE.Vector3()); CEUG.novo = 0; // a estrela sai do cajado e estoura no céu
    manaShot(p, { color: '#ffe7a0', tc: '#ffd36a', size: 3.4, dur: 0.9, arc: 2, trail: 1.2, pulse: 2.4, hit: () => { CEUG.novo = 1; burst3(p, 50, '#ffe08a'); ringFx(p.clone(), 4, '#ffd36a', 0.8); flashFx(p, 9, '#fff1a8', 0.5); } }); columnFx(new THREE.Vector3(), '#ffe7a0', TH + 16); } else CEUG.novo = 1;
  toast(n === CEU_FIM ? 'A constelação do Arquimago está completa! O Manto Celeste é seu, e agora o céu recebe Estrelas Eternas, sem fim.' : `${C.nome} acesa! ${C.t}.`, n === CEU_FIM ? 9000 : 5000, ['star', '#ffd36a']);
  save(); renderCeu(); return true;
}
/* ---------- estrelas em volta do cristal: uma malha só para as acesas e outra para o contorno ---------- */
const CEUG = { g: null, m: null, c: null, novo: 1, n: -1 }; const _cp = THREEOK ? new THREE.Vector3() : null, _co = THREEOK ? new THREE.Object3D() : null;
function ceuPos(i, out, a = performance.now() / 1000 * 0.12) { const b = a + i / CEU_FIM * Math.PI * 2; return out.set(Math.sin(b) * 8.2, TH + CRY_Y + 2.4 + Math.sin(b * 2 + 0.6) * 0.9, Math.cos(b) * 8.2); }
function ceuTick(dt, t) {
  if (!THREEOK) return; const n = Math.min(CEU_FIM, ceuN()), G = CEUG;
  if (!G.g) { if (!n) return; const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.27 : 0.62; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }); geo.translate(0, 0, -0.08); G.g = new THREE.Group();
    G.m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#ffdf7a' }), CEU_FIM); G.c = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#05060c', side: THREE.BackSide }), CEU_FIM);
    G.g.add(G.c, G.m); [G.m, G.c].forEach(x => { x.frustumCulled = false; }); scene.add(G.g); }
  G.g.visible = n > 0 && !H_.active && !INTRO.on && !(REI.fk > 0.2); if (!G.g.visible) return; G.m.count = G.c.count = n; if (G.novo < 1) G.novo = Math.max(0, G.novo);
  const nova = Math.min(1, (G.pop = G.novo >= 1 ? Math.min(1, (G.pop || 0) + dt * 2.5) : 0));
  for (let i = 0; i < n; i++) { ceuPos(i, _co.position, t * 0.12); _co.rotation.set(0, t * 0.9 + i, 0); const k = (i === n - 1 && ceuN() <= CEU_FIM ? nova * (1 + 0.5 * Math.sin(nova * Math.PI)) : 1) * (1 + 0.06 * Math.sin(t * 2 + i * 1.7)); _co.scale.setScalar(Math.max(0.001, k)); _co.updateMatrix(); G.m.setMatrixAt(i, _co.matrix); _co.scale.setScalar(Math.max(0.001, k * 1.24)); _co.updateMatrix(); G.c.setMatrixAt(i, _co.matrix); }
  G.m.instanceMatrix.needsUpdate = G.c.instanceMatrix.needsUpdate = true;
}
/* ---------- cartão na aba Despertar ---------- */
const CEUV = { sig: '' };
function renderCeu() {
  const B = $('ceuBox'), ab = ceuOpen(), perto = marco() >= 7; if ($('ceuHead').hidden === perto) $('ceuHead').hidden = B.hidden = !perto; if (!perto) return;
  const n = ceuN(), C = ceuProx(), nd = ceuNeed(n + 1), rn = S.runes || 0, mp = C.m ? Math.min(C.m[2], C.m[1]()) : 0, ok = ceuReady(), sig = [ab, n, fmt(rn), mp, ok, H_.active].join('|'); if (sig === CEUV.sig) return; CEUV.sig = sig;
  $('ceuCount').textContent = ab ? (n > CEU_FIM ? `${CEU_FIM} e ${n - CEU_FIM} ${n - CEU_FIM > 1 ? 'eternas' : 'eterna'}` : `${n} de ${CEU_FIM}`) : '';
  const ponta = (x, y, R) => { let p = ''; for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5, r = j % 2 ? R * 0.48 : R; p += `${j ? 'L' : 'M'}${(x + Math.sin(a) * r).toFixed(1)} ${(y - Math.cos(a) * r).toFixed(1)}`; } return p + 'Z'; };
  const lin = CEU_LIN.map(([a, b]) => [`x1="${CEU[a].x}" y1="${CEU[a].y}" x2="${CEU[b].x}" y2="${CEU[b].y}"`, ab && a < n && b < n]);
  const mapa = `<svg class="ceumap" viewBox="-45 -4 190 112" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Constelação do Arquimago: ${Math.min(n, CEU_FIM)} de ${CEU_FIM} estrelas acesas"><rect x="-90" y="-40" width="280" height="200" fill="#22318c"/><circle cx="50" cy="48" r="62" fill="#2d40a8"/><circle cx="50" cy="48" r="42" fill="#3850c4"/>
    ${[[-32, 12], [-18, 44], [-36, 70], [128, 14], [112, 44], [134, 66], [4, 8], [104, 4]].map(([x, y], i) => `<path d="M${x} ${y - 2 - i % 3}l1 ${1.4 + i % 3} ${1.4 + i % 3} 1-${1.4 + i % 3} 1-1 ${1.4 + i % 3}-1-${1.4 + i % 3}-${1.4 + i % 3}-1 ${1.4 + i % 3}-1Z" fill="#a8bcff"/>`).join('')}<path d="M-60 100Q-20 88 20 97T90 95T160 90V130H-60Z" fill="#141c5c"/>
    ${lin.map(([l]) => `<line ${l} stroke="#05060c" stroke-width="3.6"/>`).join('')}${lin.map(([l, on]) => `<line ${l} class="${on ? 'on' : ''}"/>`).join('')}${CEU.map((c, i) => { const on = ab && i < n, nx = ab && i === n; return `<path d="${ponta(c.x, c.y, on ? 6.8 : nx ? 7.4 : 4.6)}" class="${on ? 'on' : nx ? 'nx' : ''}"/>`; }).join('')}</svg>`;
  if (!ab) { B.innerHTML = `<div class="ceucard">${mapa}<div class="ceunext"><p>Abre no <b>Marco 10</b> da Árvore Rúnica. O cajado acende estrelas, e cada uma dá um prêmio para sempre.</p></div></div>`; return; }
  const bar = (r, p, q, tx) => `<div class="awmeta" style="--p:${Math.min(1, p / q).toFixed(3)}"><span>${r}</span><b>${tx}</b><div class="runeBar" role="progressbar" aria-label="${r}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.floor(100 * p / q))}"><i></i></div></div>`;
  B.innerHTML = `<div class="ceucard">${mapa}
    <div class="ceunext"><h3>${C.nome}</h3>${awPremio('Prêmio', C.t)}${bar('Runas no total', rn, nd, `${fmt(Math.min(rn, nd))} de ${fmt(nd)}`)}${C.m ? bar(C.m[0], mp, C.m[2], `${mp.toLocaleString('pt-BR')} de ${C.m[2].toLocaleString('pt-BR')}`) : ''}<button class="btn" type="button" id="ceuBtn" ${ok && !H_.active ? '' : 'disabled'}>Acender a estrela</button>
    ${n ? `<details class="ceulist"><summary>Prêmios já ganhos (${n})</summary>${CEU.slice(0, n).map(c => `<div><b>${c.nome}</b><span>${c.t}</span></div>`).join('')}${n > CEU_FIM ? `<div><b>Estrelas Eternas</b><span>Toda a produção ×${fmt2(Math.pow(1.2, n - CEU_FIM))}</span></div>` : ''}</details>` : ''}</div></div>`;
}
$('ceuBox').addEventListener('click', e => { if (e.target.closest('#ceuBtn')) ceuAcende(); });
function ceuAvisa() { // uma vez por estrela, quando ela pode ser acesa
  if (!ceuReady() || (S.ceu && S.ceu.avi > ceuN())) return; S.ceu = { n: ceuN(), avi: ceuN() + 1 }; toast(`O cajado já pode acender uma estrela: ${ceuProx().nome}. Veja na aba Despertar.`, 7000, ['star', '#ffd36a']);
}
// manto completo: lua dourada na testa e estrelas nos ombros
if (THREEOK) FESTA_ARTE.celeste = {
  manto(hat, body) { const T = THREE, ouro = std('#ffd36a'), luz = glow('#fff1a8', 0.8); const est = (R, d) => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? R * 0.45 : R; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
    const lua = new T.Shape(); lua.absarc(0, 0, 0.36, Math.PI * 1.08, Math.PI * 1.92, false); lua.absarc(0, 0.13, 0.34, Math.PI * 1.86, Math.PI * 1.14, true); lua.closePath(); const lg = new T.ExtrudeGeometry(lua, { depth: 0.1, bevelEnabled: false }); lg.translate(0, 0, -0.05); const l = mesh(lg, ouro, 0, 1.02, 0.42); l.scale.setScalar(1.25); hat.add(l); hat.add(mesh(est(0.2, 0.1), luz, 0, 0.98, 0.44));
    for (const s of [-1, 1]) { const e = mesh(est(0.3, 0.12), luz, s * 0.72, 1.66, 0.1); e.rotation.z = -s * 0.3; body.add(e); const o = mesh(new T.SphereGeometry(0.28, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), ouro, s * 0.62, 1.4, 0.02); o.rotation.z = -s * 0.45; body.add(o); } },
};
