/* ================= DESAFIOS DO DESPERTAR (v289, pedido do Vander) ================= */
// A pessoa escolhe um desafio e desperta: a torre nova segue uma regra diferente até a meta. Cumpriu, a regra some na hora e o prêmio fica para sempre.
// Os prêmios são de automação e de batalha, nunca de produção (o ritmo dos Marcos já está no limite do teste). Estado em S.des, guardado no Despertar:
// on = desafio desta torre, next = escolhido para o próximo Despertar, b = maior horda vencida nesta torre, w = vencidos, off = prêmios automáticos desligados
const DES_MIN = 2, DES_FAM = 25, DES_DIA = 25;
const DES = [
  { id: 'silencio', nome: 'Torre Silenciosa', regra: 'Os feitiços de batalha não funcionam.', meta: 10, auto: true, premio: 'Voz do Cajado', ptx: 'o cajado lança os feitiços sozinho nas hordas', cor: ['#4a5a9a', '#232b52'],
    ic: '<path d="M14 40V24l8-10h20l8 10v16l-8 10H22Z" fill="#8f9ae0"/><path d="M22 26h20M22 34h20" /><path d="M10 54 54 10" stroke="#ff7a6b" stroke-width="6"/>' },
  { id: 'maos', nome: 'Mãos Atadas', regra: 'Cada toque no cristal dá só 1 de mana.', meta: 12, premio: 'Toque Contínuo', ptx: 'segure o dedo parado no cristal e ele conta 6 toques por segundo', cor: ['#2f7f86', '#163c42'],
    ic: '<path d="M20 34V16a4 4 0 0 1 8 0v12V12a4 4 0 0 1 8 0v16V15a4 4 0 0 1 8 0v23c0 10-5 16-13 16S18 48 14 40l-3-6c-1-4 4-6 6-3Z" fill="#f2c9a0"/><path d="M12 44c12 6 24 6 34-2" stroke="#b5793a" stroke-width="5"/>' },
  { id: 'poucos', nome: 'Poucos Amigos', regra: `No máximo ${DES_FAM} familiares de cada tipo.`, meta: 15, auto: true, premio: 'Mestre de Armas', ptx: 'os Fragmentos compram sozinhos feitiços e Melhorias da Torre', cor: ['#8a5a2a', '#442a12'],
    ic: '<circle cx="24" cy="26" r="10" fill="#ffd36a"/><path d="M10 52c0-12 6-16 14-16s14 4 14 16Z" fill="#ffd36a"/><circle cx="46" cy="30" r="7" fill="none" stroke-dasharray="4 4"/><path d="M42 52c0-9 1-12 5-12s9 3 9 12" fill="none" stroke-dasharray="4 4"/>' },
  { id: 'vidro', nome: 'Muralha de Vidro', regra: 'O escudo da torre tem só um terço da força.', meta: 18, premio: 'Segundo Fôlego', ptx: 'uma vez por horda, o escudo que caiu volta com 35%', cor: ['#3a86b8', '#1a3f5c'],
    ic: '<path d="M32 8 52 15v15c0 13-8 21-20 26C20 51 12 43 12 30V15Z" fill="#a8e4ff"/><path d="m33 9-6 15 9 6-8 11 4 14" stroke="#fff" stroke-width="3"/>' },
  { id: 'furia', nome: 'Horda Furiosa', regra: 'Os inimigos têm o dobro de vida e andam 40% mais rápido.', meta: 22, premio: 'Fúria Herdada', ptx: 'dano da torre nas hordas +25%', cor: ['#a5383c', '#521a22'],
    ic: '<path d="M10 14c4 8 8 10 12 10M54 14c-4 8-8 10-12 10" stroke="#fff1c8" stroke-width="5"/><path d="M14 32c0-10 8-14 18-14s18 4 18 14-6 22-18 22-18-12-18-22Z" fill="#ff6a5a"/><path d="m21 30 8 5M43 30l-8 5M24 45l4-4 4 4 4-4 4 4"/>' },
  { id: 'noite', nome: 'Noite Sem Fim', regra: `O dia dura só ${DES_DIA} segundos: as hordas vêm uma atrás da outra.`, meta: 30, premio: 'Escudo Vivo', ptx: 'na horda, o escudo se recupera mais 1% por segundo', cor: ['#5a3f9a', '#261a4c'],
    ic: '<path d="M42 10a23 23 0 1 0 12 32A19 19 0 0 1 42 10Z" fill="#e8dcff"/><path d="M48 14v10M43 19h10" stroke="#ffd36a" stroke-width="4"/>' },
];
const desS = () => S.des || (S.des = { on: null, next: null, b: 0, w: {}, off: {} });
const desOn = id => !!(S.des && S.des.on === id);
const desWon = id => !!(S.des && S.des.w && S.des.w[id]);
const desAuto = id => desWon(id) && !(S.des.off && S.des.off[id]);
const desDe = id => DES.find(d => d.id === id);
const desOpen = () => (S.awakenings || 0) >= DES_MIN;
const desN = (s = S) => Object.keys((s.des && s.des.w) || {}).length;
// a meta é uma horda desta torre. Para quem já venceu hordas altas ela sobe até um quarto do recorde, e fica travada quando o desafio começa (d.m)
const desAlvo = D => S.des && S.des.on === D.id && S.des.m ? S.des.m : Math.max(D.meta, Math.floor((S.bestWave || 0) / 4));
const desProg = () => Math.min((S.des && S.des.b) || 0, S.des && S.des.m || 0);
// regras e prêmios lidos pelo resto do jogo
const famCap = () => desOn('poucos') ? DES_FAM : Infinity;
const desWall = () => desOn('vidro') ? 1 / 3 : 1;
const desFoeHp = () => desOn('furia') ? 2 : 1, desFoeSpd = () => desOn('furia') ? 1.4 : 1;
const desDia = () => desOn('noite') ? DES_DIA : DAY_LEN;
const desDmg = () => desWon('furia') ? 1.25 : 1;
const desRegen = () => desWon('noite') ? 0.01 : 0;
// o que passa para a torre nova no Despertar
function desDesperta() { const d = desS(), n = d.next && !d.w[d.next] ? d.next : null; return { on: n, m: n ? desAlvo(desDe(n)) : 0, next: null, b: 0, w: d.w, off: d.off || {} }; }
function desComecou() {
  const D = desDe(S.des && S.des.on); if (!D) return;
  setTimeout(() => toast(`Desafio ${D.nome}: ${D.regra} Meta: vencer a horda ${desAlvo(D)}.`, 7000), 2600);
}
function desVence(n) { if (S.des && n > (S.des.b || 0)) S.des.b = n; } // horda n vencida nesta torre
function desConfere() {
  const D = desDe(S.des && S.des.on); if (!D || S.des.b < desAlvo(D)) return;
  S.des.on = null; S.des.w[D.id] = 1; DESV.sig = ''; SND.play('reliquia'); skinCheck();
  const tudo = desN() === DES.length;
  toast(`Desafio ${D.nome} vencido! ${D.premio}: ${D.ptx}.${tudo ? ' Você venceu os seis: o Manto das Provações e a Raposa das Provações são seus.' : ''}`, 9000);
  if (THREEOK) { ringFx(new THREE.Vector3(), SR + 2, D.cor[0]); burst3(crystal.position, 60, '#ffd36a'); columnFx(new THREE.Vector3(), '#ffd36a', TH + 14); }
  save();
}
/* ---------- prêmios que agem sozinhos ---------- */
// Segundo Fôlego: devolve false quando o escudo volta em vez de cair
function desCaiu() {
  if (!desWon('vidro') || H_.folego) return true; H_.folego = true; wall = wallMax() * 0.35; shieldHit = 1;
  for (const e of H_.enemies) e.d = Math.min(1, e.d + (e.f.boss ? 0.08 : 0.2));
  if (THREEOK) { ringFx(new THREE.Vector3(), SR + 2, '#a8e4ff', 0.8); ringFx(new THREE.Vector3(), FOREST_R, '#7fe3d4', 0.8); columnFx(new THREE.Vector3(), '#a8e4ff', TH + 12); }
  floatText('Segundo Fôlego!', W / 2, H * 0.35, '#a8e4ff'); SND.play('feitico', 'cura'); return false;
}
// Voz do Cajado: um feitiço pronto a cada 0,8 s. A Bola de Fogo cai no inimigo com mais vizinhos; a cura espera o escudo baixar de 65%
function desFeitico() {
  const vivos = H_.enemies.filter(e => e.hp > 0); if (!vivos.length || spellAim) return;
  for (const sp of SPELLS) {
    if (!spellLvl(sp.id) || spellLeft(sp) > 0) continue;
    if (sp.id === 'cura') { if (wall < wallMax() * 0.65) return castSpell(sp, null); continue; }
    if (sp.id === 'vento' && !vivos.some(e => e.d < 0.35)) continue;
    if (!sp.aim) return castSpell(sp, null);
    const P = vivos.map(e => foePos(e)); let bi = 0, bn = -1;
    P.forEach((p, i) => { let n = 0; for (const q of P) if (p.distanceToSquared(q) < 36) n++; if (n > bn) { bn = n; bi = i; } }); return castSpell(sp, P[bi]);
  }
}
// Mestre de Armas: compra a mais barata entre feitiços e Melhorias da Torre
function desCompra() {
  if (!hordesOpen()) return; let c = S.shards, f = null;
  for (const a of ARSENAL) if (armLvl(a.id) < a.max && armCost(a) <= c) { c = armCost(a); f = () => { S.arsenal[a.id] = armLvl(a.id) + 1; }; }
  for (const sp of SPELLS) if (spellLvl(sp.id) < sp.max && spellCost(sp) <= c) { c = spellCost(sp); f = () => { S.spells[sp.id] = spellLvl(sp.id) + 1; }; }
  if (!f) return; S.shards -= c; f(); if (curTab === 'war') { renderSpells(); renderArsenal(); }
}
const DEST = { t: 0, c: 0, f: 0, h: 0 };
function desTick(dt) {
  if (!S.des) return;
  if ((DEST.t += dt) >= 0.5) { DEST.t = 0; if (S.des.on) desConfere(); desChip(); }
  if (H_.active && desAuto('silencio') && !desOn('silencio') && (DEST.f += dt) >= 0.8) { DEST.f = 0; desFeitico(); }
  if (desAuto('poucos') && (DEST.c += dt) >= 0.6) { DEST.c = 0; desCompra(); }
  if (desWon('maos') && touches.size && !pinch) { // Toque Contínuo
    DEST.h += dt; const now = performance.now(), r = sky.getBoundingClientRect(), bate = DEST.h >= 1 / 6; if (bate) DEST.h %= 1 / 6;
    if (bate) for (const t of touches.values()) if (!t.moved && now - t.t0 > 400) { t.seguro = true; const x = t.x - r.left, y = t.y - r.top; if (H_.active) handleClick(x, y); else if (tapOk()) channel(x, y); } // fora da horda conta sempre como toque no cristal
  }
}
/* ---------- etiqueta na tela e lista na aba Despertar ---------- */
function desChip() {
  const D = desDe(S.des && S.des.on), c = $('desChip'); if (c.hidden === !!D) c.hidden = !D; if (!D) return;
  const tx = `${D.nome} ${desProg()}/${desAlvo(D)}`; if (c.textContent !== tx) { c.textContent = tx; c.setAttribute('aria-label', `Desafio ${tx}. Abrir a aba Despertar`); }
}
const DESV = { sig: '' };
// quadro do prêmio, usado nos desafios e no Céu do Arquimago
const awPremio = (nome, tx) => `<div class="awpremio">${ICO3D_IMG.gift ? `<img alt="" src="${ICO3D_IMG.gift}">` : ''}<div><b>${nome}</b><span>${tx.charAt(0).toUpperCase() + tx.slice(1)}</span></div></div>`;
function renderDes() {
  const B = $('desBox'); if (!B) return; const d = desS(), ab = desOpen(), sig = [ab, d.on, d.next, S.awakenings, Object.keys(d.w).join(), Object.keys(d.off || {}).filter(k => d.off[k]).join(), S.bestWave, d.b].join('|');
  if (sig === DESV.sig) return; DESV.sig = sig; $('desCount').textContent = `${desN()} de ${DES.length}`;
  const card = D => { const w = d.w[D.id], on = d.on === D.id, nx = d.next === D.id, p = desProg(), m = desAlvo(D);
    const bt = w ? (D.auto ? `<button class="btn small ${d.off[D.id] ? 'ghost' : ''}" type="button" data-dv="${D.id}" aria-pressed="${!d.off[D.id]}">${d.off[D.id] ? 'Desligado' : 'Ligado'}</button>` : '')
      : on ? `<button class="btn small ghost" type="button" data-dx="1">Desistir</button>` : `<button class="btn small ${nx ? 'sim' : ''}" type="button" data-dn="${D.id}" aria-pressed="${nx}" ${ab ? '' : 'disabled'}>${nx ? 'Escolhido' : 'Escolher'}</button>`;
    return `<div class="descard ${w ? 'won' : ''} ${on ? 'now' : ''} ${nx ? 'next' : ''}" style="--p1:${D.cor[0]}"><div class="plc">${AW_IMG[D.id] ? `<img alt="" src="${AW_IMG[D.id]}">` : `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#05060c" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${D.ic}</svg>`}<span class="lv">${w ? 'Vencido' : `Horda ${m}`}</span></div>
      <div class="cx"><h3>${D.nome}</h3>${w ? '' : `<p>${D.regra} <b>${on ? '' : `Vença até a horda ${m}.`}</b></p>`}${on ? `<div class="awmeta" style="--p:${p / m}"><span>Hordas vencidas</span><b>${p} de ${m}</b><div class="runeBar" role="progressbar" aria-valuemin="0" aria-valuemax="${m}" aria-valuenow="${p}" aria-label="${D.nome}"><i></i></div></div>` : ''}${awPremio(D.premio, D.ptx)}${bt}</div></div>`; };
  const n = desN(), tudo = n === DES.length;
  B.innerHTML = (ab ? '' : `<p>Abrem no ${DES_MIN}º Despertar.</p>`) + DES.map(card).join('') + `<div class="descard desfim ${tudo ? 'ok' : ''}" style="--p1:#b8862a"><div class="plc">${COL_IMG.trofeu ? `<img alt="" src="${COL_IMG.trofeu}">` : ''}<span class="lv">${n} de ${DES.length}</span></div><div class="cx"><h3>${tudo ? 'Você venceu os seis!' : 'Vença os seis'}</h3><p>Manto das Provações e Raposa das Provações.</p><div class="despips">${DES.map(D => `<i class="${d.w[D.id] ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
}
$('desBox').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = desS();
  if (b.dataset.dn) { d.next = d.next === b.dataset.dn ? null : b.dataset.dn; disarm(); }
  if (b.dataset.dv) d.off[b.dataset.dv] = d.off[b.dataset.dv] ? 0 : 1;
  if (b.dataset.dx) { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Desistir mesmo?'; return; } d.on = null; toast('Você desistiu do desafio. A torre continua sem a regra dele.', 4000); }
  DESV.sig = ''; renderDes(); desChip(); save();
});
$('desChip').addEventListener('click', () => { if (SHEET.mob() && SHEET.min) SHEET.set(false); if (curTab !== 'awk') document.querySelector('.tabs [data-tab="awk"]').click(); renderDes(); $('desHead').scrollIntoView({ block: 'start', behavior: reducedMo() ? 'auto' : 'smooth' }); });
// prêmio dos seis desafios: gola de aço com duas tochas azuis e a runa das provações na testa
if (THREEOK) FESTA_ARTE.provas = {
  manto(hat, body) { const T = THREE, aco = std('#8c97c4'), ouro = std('#f2c45a'), fogo = glow('#ff7a4a', 0.8);
    const losango = mesh(new T.OctahedronGeometry(0.2, 0), fogo, 0, 0.62, 0.56); losango.scale.set(0.8, 1.3, 0.5); hat.add(losango);
    for (const s of [-1, 1]) { const o = mesh(new T.SphereGeometry(0.34, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), aco, s * 0.62, 1.42, 0.02); o.rotation.z = -s * 0.45; body.add(o);
      const aro = mesh(new T.TorusGeometry(0.34, 0.05, 6, 20).rotateX(Math.PI / 2), ouro, s * 0.62, 1.42, 0.02); aro.rotation.z = -s * 0.45; body.add(aro);
      for (let i = 0; i < 2; i++) { const p = mesh(new T.ConeGeometry(0.07, 0.3, 6), ouro, s * (0.76 + i * 0.14), 1.76 - i * 0.16, 0.02); p.rotation.z = -s * (0.35 + i * 0.5); body.add(p); } } },
};
