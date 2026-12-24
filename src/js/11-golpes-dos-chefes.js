/* ================= GOLPES DOS CHEFES (v290, pedido do Vander) ================= */
// Cada chefe tem dois golpes, sempre com aviso antes. Quem reage tocando na tela defende e deixa o chefe tonto; quem não reage perde um pedaço do escudo.
// Cavaleiro Sem Rosto: Investida (ergue a espada: toque nele) e Espada Voadora (toque na espada no ar). Lich: Caveiras (três, toque em cada) e Ritual (toque nele, senão ele se cura).
// Os avisos são da tela (HTML), não da cena: não gastam modelo 3D e, com o chefe atrás da torre, ficam presos na borda, sempre ao alcance do dedo.
const GOLPES = {
  investida: { nome: 'Investida', dica: 'Toque no chefe!', dur: 3, toques: 4, dano: 0.1 },
  espada:    { nome: 'Espada Voadora', dica: 'Toque na espada!', dur: 2.8, voa: 1, dano: 0.1 },
  caveiras:  { nome: 'Caveiras do Lich', dica: 'Toque nas caveiras!', dur: 3.2, voa: 3, dano: 0.05 },
  ritual:    { nome: 'Ritual Sombrio', dica: 'Toque no Lich!', dur: 4, toques: 6, dano: 0.04, cura: 0.12 },
};
const GOLPE_DE = { chefe: ['investida', 'espada'], lich: ['caveiras', 'ritual'] };
const GOLPE_1 = 4, GOLPE_CADA = 6.5, GOLPE_MAX = 3, TONTO = 3; // primeiro golpe, intervalo, golpes por chefe e segundos tonto (recebe +50% de dano)
const GOLPE_SVG = {
  espada: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#05060c" stroke-width="3.4" stroke-linejoin="round"><path d="M32 3 39 12v28H25V12Z" fill="#e6ecff"/><path d="M32 6v33" stroke-width="2.4"/><path d="M15 39h34v7H15Z" fill="#ff4f6d"/><path d="M28 46h8v11h-8Z" fill="#6b3d22"/><circle cx="32" cy="59" r="4" fill="#ffd36a"/></g></svg>',
  caveiras: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 2c5 7 3 9 8 11s7-2 9-4c1 7 9 11 9 23 0 14-11 26-26 26S6 46 6 32c0-10 6-14 8-22 4 2 5 5 8 4 5-2 6-7 10-12Z" fill="#4fd0ff" stroke="#05060c" stroke-width="3.4" stroke-linejoin="round"/><path d="M15 34c0-10 7-16 17-16s17 6 17 16c0 6-3 8-6 10v7H21v-7c-3-2-6-4-6-10Z" fill="#f4fbff" stroke="#05060c" stroke-width="3"/><circle cx="25" cy="34" r="4.6" fill="#05060c"/><circle cx="39" cy="34" r="4.6" fill="#05060c"/><path d="M28 45v6M32 45v6M36 45v6" stroke="#05060c" stroke-width="2.4"/></svg>',
};
const GP = { e: null, id: '', t: 0, n: 0, voa: [], el: null };
const _gv = THREEOK ? new THREE.Vector3() : null;
const golpeAtivo = e => GP.e === e && !!GP.id;
// posição na tela do chefe ou do escudo, presa na área livre (fora do painel e das barras)
function golpeTela(p) {
  const s = toScreen(p), atras = _v.z > 1, m = 46, topo = SHEET.mob() ? 262 : 215, r = $('foeBars').getBoundingClientRect(), pn = document.querySelector('.book').getBoundingClientRect();
  const dir = SHEET.mob() ? W : Math.min(W, pn.left - r.left), base = SHEET.mob() ? Math.min(H, pn.top - r.top) : H; let x = atras ? W - s.x : s.x, y = atras ? base : s.y;
  return { x: Math.max(m, Math.min(dir - m, x)), y: Math.max(topo, Math.min(base - 112, y)), l: Math.max(0, 100 - Math.max(m, x)) + Math.min(0, dir - 100 - Math.min(dir - m, x)) }; // l: quanto o letreiro anda para o lado para não ser cortado
}
function golpeComeca(e, id) {
  const G = GOLPES[id]; Object.assign(GP, { e, id, t: 0, n: G.toques || G.voa, voa: [] }); e.golpes = (e.golpes || 0) + 1; SND.play('chefe');
  const el = GP.el = document.createElement('div'); el.className = 'golpe'; el.innerHTML = `<b>${G.nome}</b>${G.toques ? '<i class="gring"></i><em></em>' : ''}<span>${TOQUE_TXT === 'Clique' ? G.dica.replace('Toque', 'Clique') : G.dica}</span>`; $('foeBars').appendChild(el);
  for (let i = 0; i < (G.voa || 0); i++) { const d = document.createElement('div'); d.className = 'gvoa ' + id; d.innerHTML = GOLPE_SVG[id]; d.hidden = true; $('foeBars').appendChild(d); GP.voa.push({ el: d, t: -0.6 - i * 0.55, lado: (i - (G.voa - 1) / 2) * 0.5, x: -999, y: -999, vivo: true }); }
  if (THREEOK) ringFx(foePos(e), 6, e.f.color, 0.8);
  if (!S.golpeViu) { S.golpeViu = 1; toast('Os chefes agora têm golpes próprios. Quando o aviso aparecer, reaja tocando no chefe ou no que ele lançou. Defender deixa o chefe tonto e ele recebe mais dano.', 8000); }
}
function golpeLimpa() { if (GP.el) GP.el.remove(); GP.voa.forEach(v => v.el.remove()); Object.assign(GP, { e: null, id: '', t: 0, n: 0, voa: [], el: null }); }
function golpeFim(defendeu) {
  const e = GP.e, G = GOLPES[GP.id], p = golpeTela(foePos(e).setY(5)); golpeLimpa(); e.golpeT = GOLPE_CADA;
  if (defendeu) { e.tonto = TONTO; S.golpes = (S.golpes || 0) + 1; SND.play('escudo'); floatText('Defendido! Chefe tonto', p.x, p.y - 30, '#7fe3d4'); if (THREEOK) { burst3(foePos(e).setY(4), 26, '#ffd36a'); ringFx(foePos(e), 5, '#7fe3d4'); } return; }
  if (G.cura && e.hp > 0) { e.hp = Math.min(e.max, e.hp + e.max * G.cura); floatText('O Lich se curou', p.x, p.y - 30, '#7fe3ff'); if (THREEOK) columnFx(foePos(e), '#7fe3ff', 9); }
}
function golpeAcerta(parte) { // o golpe chegou ao escudo
  const d = wallMax() * parte; wall -= d; shieldHit = 1; SND.play('escudo'); const c = $('cercoFx'); c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
  const s = golpeTela(_gv.set(0, SR * 0.7, 0)); floatText(`-${fmt(d)} de escudo`, s.x, s.y, '#ff8f87'); if (THREEOK) { fxShake(0.6); ringFx(new THREE.Vector3(), SR + 1, '#ff4f6d', 0.6); }
}
function golpeTick(dt) {
  if (!H_.active) { if (GP.id) golpeLimpa(); return; }
  if (GP.id && GP.e.hp <= 0) golpeLimpa();
  for (const e of H_.enemies) if (e.f.boss && e.hp > 0) {
    if (e.tonto > 0) e.tonto = Math.max(0, e.tonto - dt);
    if (GP.id || !GOLPE_DE[e.f.id]) continue;
    e.golpeT = (e.golpeT === undefined ? GOLPE_1 : e.golpeT) - dt; if (e.golpeT <= 0 && (e.golpes || 0) < GOLPE_MAX) golpeComeca(e, GOLPE_DE[e.f.id][(e.golpes || 0) % 2]);
  }
  if (!GP.id) return; const G = GOLPES[GP.id], e = GP.e; GP.t += dt;
  const s = golpeTela(foePos(e).setY(G.toques ? 4 : 10)); GP.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`; GP.x = s.x; GP.y = s.y; GP.el.style.setProperty('--l', s.l.toFixed(0) + 'px');
  if (G.toques) {
    GP.el.style.setProperty('--k', (1 - GP.t / G.dur).toFixed(3)); const em = GP.el.querySelector('em'), tx = String(GP.n); if (em.textContent !== tx) em.textContent = tx;
    if (GP.t >= G.dur) { golpeAcerta(G.dano); golpeFim(false); } return;
  }
  const a = golpeTela(foePos(e).setY(5)), b = golpeTela(_gv.set(0, SR * 0.55, 0)); let vivos = 0;
  for (const v of GP.voa) { if (!v.vivo) continue; vivos++; v.t += dt; if (v.t < 0) continue; v.el.hidden = false; const k = Math.min(1, v.t / (G.dur - 0.6)), q = k * k * (3 - 2 * k), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, arco = Math.sin(k * Math.PI);
    // com o chefe e o escudo perto um do outro na tela, a curva abre mais para dar tempo e espaço de tocar
    v.x = a.x + dx * q - dy / L * arco * v.lado * 180; v.y = a.y + dy * q + dx / L * arco * v.lado * 180 - arco * Math.max(30, 150 - L * 0.5); v.y = Math.max(SHEET.mob() ? 150 : 100, v.y); v.x = Math.max(34, Math.min(W - 34, v.x));
    v.el.style.transform = `translate(${v.x.toFixed(1)}px, ${v.y.toFixed(1)}px) rotate(${GP.id === 'espada' ? (v.t * 700).toFixed(0) : (Math.sin(v.t * 9) * 12).toFixed(0)}deg) scale(${(0.7 + 0.4 * k).toFixed(2)})`;
    if (k >= 1) { v.vivo = false; v.el.remove(); golpeAcerta(G.dano); GP.falhou = true; } }
  if (!vivos) { const f = GP.falhou; GP.falhou = false; golpeFim(!f); }
}
function golpeHit(x, y) { // toque na tela durante a horda; vem antes do golpe comum
  if (!GP.id) return false; const G = GOLPES[GP.id];
  if (G.toques) {
    if (Math.hypot(GP.x - x, GP.y - y) > 80) return false; GP.n--; GP.e.hit = 0.12; SND.play('golpe'); GP.el.classList.remove('bate'); void GP.el.offsetWidth; GP.el.classList.add('bate');
    damage(GP.e, clickDmg()); if (!GP.id || GP.e.hp <= 0) { golpeLimpa(); return true; } if (GP.n <= 0) golpeFim(true); return true;
  }
  let v = null, bd = 56; for (const o of GP.voa) { if (!o.vivo || o.t < 0) continue; const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; v = o; } }
  if (!v) return false; v.vivo = false; SND.play('golpe'); v.el.classList.add('fim'); v.el.style.transform += ' scale(1.5)'; const el = v.el; setTimeout(() => el.remove(), 260); floatText('Defendeu!', x, y - 24, '#7fe3d4', true); return true;
}
