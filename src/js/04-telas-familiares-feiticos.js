/* ================= UTILIDADES DE UI ================= */
const $ = id => document.getElementById(id);
// v256 (pedido do Vander): na abertura (jogo novo e depois de cada Despertar) não entra mana até a animação terminar; force = mana inicial do Despertar
const introBusy = () => INTRO.on || (!S.intro && THREEOK && !!towerG);
function gain(x, force) { if (!Number.isFinite(x) || (!force && introBusy())) return; S.mana += x; S.lifeMana += x; S.allTimeMana += x; }
// v284: comum = texto que se repete a cada toque; com muitos na tela ele não aparece (tocar com vários dedos não pesa no celular). Os prêmios aparecem sempre
const FLOAT_MAX = 22;
function floatText(txt, x, y, color, comum) {
  if (comum && $('floaters').childElementCount >= FLOAT_MAX) return;
  const el = document.createElement('div'); el.className = 'floater f2' + (txt.length <= 3 ? ' big' : ''); el.textContent = txt; el.style.setProperty('--dx', (Math.random() * 36 - 18).toFixed(0) + 'px'); el.style.setProperty('--rot', (Math.random() * 16 - 8).toFixed(0) + 'deg');
  // prêmio com nome ("Eco Rúnico! +12 mi") vira duas linhas: o nome na cor dele e o valor grande, com a gema quando é mana. Avisos ruins, da horda e da autocompra continuam simples
  const premio = !comum && txt.length > 3 && !H_.active && !/^(-|Auto:|Sequência|Sem |Enchendo|Mana insuf|\d+\/|★|[♥✦❄])/.test(txt); let meia = 44;
  if (premio) { const m = /^(.*?)\s*(\+\S.*)$/.exec(txt), u = m && !/[%◆]|xp|ragment|flecha|runa|refei|semente/i.test(m[2]) ? ICO3D_IMG.mana : ''; el.classList.add('premio'); el.classList.remove('big');
    if (m) { el.textContent = m[1]; const v = document.createElement('span'); v.className = 'pv'; v.textContent = u ? m[2].replace(' de mana', '') : m[2]; if (u) { const i = new Image(); i.alt = ''; i.src = u; v.prepend(i); } el.appendChild(v); }
    meia = Math.min(W / 2, 12 + Math.max((m ? m[1] : txt).length * 5, m ? m[2].length * 7 + 15 : 0)); }
  x = Math.min(W - meia, Math.max(meia, x)); // v232: número não sai pela borda da tela
  el.style.left = x + 'px'; el.style.top = y + 'px'; if (color) el.style.color = color;
  $('floaters').appendChild(el); setTimeout(() => el.remove(), premio ? 1700 : 1000);
}
// v238: notificações empilhadas (até 3), com o ícone do que você ganhou e um × para fechar; toque e arraste para o lado também fecha
const TOAST_ICO = [
  [/Relíquia/, () => null],
  [/[Cc]onquista/, ['crown', '#ffd36a']], [/Runa|runa|Despert/, ['gem', '#b59cff']], [/Fragmento/, ['gem', '#ff8ad0']],
  [/[Hh]orda|[Ii]nimig|[Cc]hefe|[Ee]scudo/, ['shield', '#7fe3d4']], [/[Ee]xpedição|[Rr]aposa/, ['paw', '#ff9a3a']],
  [/[Tt]reino/, ['target', '#ffd36a']], [/[Pp]oção|[Ee]lixir/, ['potion', '#c48cff']], [/[Cc]ometa|[Mm]eteoro/, ['comet', '#ffd36a']],
  [/[Mm]ercador|[Mm]oeda/, ['coin', '#f2c445']], [/[Ff]orja|[Cc]ajado/, ['wand', '#e6d2ff']], [/[Cc]onstela/, ['star', '#fff1a8']],
  [/[Pp]eix|[Pp]esca/, ['fish', '#9ad8ff']], [/[Jj]ardim|[Ss]emente|[Ff]lor/, ['sprout', '#8ad86a']], [/[Bb]aú|[Pp]resente|[Cc]ofre/, ['chest', '#c9a24a']],
  [/[Cc]írculo|[Tt]orre/, ['crown', '#7fe3d4']], [/[Ff]amiliar|[Ii]nvoc/, ['star', '#b59cff']], [/subiu|[Nn]ível|[Mm]elhoria/, ['arrow', '#8ad86a']],
  [/mana/, ['drop', '#7fe3d4']],
];
function toastIco(msg) {
  const m = /Relíquia [^:]*: ([^(]+?) \(/.exec(msg); if (m) { const r = RELICS.find(r => r.name === m[1].trim()); if (r) return [icoOf('RELICS', r), r.color]; }
  for (const [re, ic] of TOAST_ICO) if (re.test(msg) && Array.isArray(ic)) return ic;
  return ['spark', '#ffd36a'];
}
function toastClose(el) { if (!el || el._gone) return; el._gone = true; clearTimeout(el._t); el.classList.add('out'); setTimeout(() => el.remove(), 230); }
var AWAYN = { hold: false, notes: [] }; // v245: avisos que chegam junto com a volta vão para o resumo, não viram uma chuva de notificações
var TOASTQ = []; // v239: avisos que chegam durante a abertura esperam ela acabar
function toast(msg, ms = 3400, ico) {
  try { if (INTRO.on) { if (!TOASTQ.some(q => q[0] === msg)) TOASTQ.push([msg, ms, ico]); return; } } catch (e) {}
  try { if (TREEV.open && !TREEV.say) { if (!TREEV.q.some(q => q[0] === msg)) TREEV.q.push([msg, ms, ico]); return; } } catch (e) {} // v271: com a árvore aberta, os avisos esperam
  if (AWAYN.hold) { if (!AWAYN.notes.some(q => q[0] === msg)) { AWAYN.notes.push([msg, ico]); try { awayNotes(); } catch (e) {} } return; }
  try { if (H_.active) return; } catch (e) {} // pedido do Vander: durante a horda não aparece notificação (o aviso é descartado, não volta depois)
  const box = $('toast'); if (!box) return;
  for (const el of box.children) if (el._msg === msg && !el._gone) { clearTimeout(el._t); el._t = setTimeout(() => toastClose(el), ms); return; } // a mesma mensagem só renova o tempo
  const el = document.createElement('div'); el.className = 'tst'; el._msg = msg; el.setAttribute('role', 'status');
  el.innerHTML = '<span class="ti"><canvas></canvas></span><span class="tt"></span><button class="tx" type="button" aria-label="Fechar aviso">×</button>';
  el.querySelector('.tt').textContent = msg; const ic = ico || toastIco(msg);
  try { drawIcon(el.querySelector('canvas'), ic[0], ic[1]); setTimeout(() => icoPlay(el.querySelector('canvas')), 120); } catch (e) { el.querySelector('.ti').remove(); }
  el.querySelector('.tx').addEventListener('click', ev => { ev.stopPropagation(); toastClose(el); });
  let x0 = null; el.addEventListener('pointerdown', e => { x0 = e.clientX; }); el.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) toastClose(el); x0 = null; });
  box.appendChild(el); const live = [...box.children].filter(c => !c._gone); if (live.length > 3) toastClose(live[0]);
  el._t = setTimeout(() => toastClose(el), Math.max(ms, Math.min(9000, 2200 + msg.length * 45)));
}
// v191: ícones novos no estilo desenho animado: contorno preto, duas cores, brilho branco; 40+ formas
function icoShade(hex, k) { let r, g, b; if (hex[0] === '#') { const n = parseInt(hex.slice(1), 16); r = n >> 16; g = n >> 8 & 255; b = n & 255; } else { [r, g, b] = (hex.match(/[\d.]+/g) || [128, 128, 128]).map(Number); } if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; } return `rgb(${r | 0},${g | 0},${b | 0})`; }
const ICO_INK = '#0b0d1a'; let ICO_K = 1;
const ICONS = (() => {
  const P = Math.PI;
  // F: forma com gradiente e contorno; D: detalhe sem contorno; L: linha escura; H: brilho branco
  const mk = c => ({
    F(col, b, lw = 2.2) { c.beginPath(); b(); const g = c.createLinearGradient(-8, -14, 6, 14); g.addColorStop(0, icoShade(col, 0.3)); g.addColorStop(1, col); c.fillStyle = g; c.fill();
      c.save(); c.clip(); const band = (dx, fill) => { c.save(); c.translate(dx, dx); c.beginPath(); b(); c.rect(-80, -80, 160, 160); c.restore(); c.fillStyle = fill; c.fill('evenodd'); };
      band(-4.4 * ICO_K, icoShade(col, -0.28)); band(2.6 * ICO_K, icoShade(col, 0.45)); c.restore();
      c.beginPath(); b(); c.lineWidth = lw; c.strokeStyle = ICO_INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); },
    D(col, b) { c.beginPath(); const A = c.arc, E = c.ellipse; c.arc = function (x, y, r, a0, a1) { c.moveTo(x + r * Math.cos(a0), y + r * Math.sin(a0)); A.apply(c, arguments); }; c.ellipse = function (x, y, rx, ry, rt, a0) { c.moveTo(x + rx * Math.cos(rt), y + rx * Math.sin(rt)); E.apply(c, arguments); }; try { b(); } finally { c.arc = A; c.ellipse = E; } c.fillStyle = col; c.fill(); },
    L(b, w = 1.8, col = ICO_INK) { c.beginPath(); b(); c.lineWidth = col === ICO_INK ? w * 1.1 : w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); },
    H(x, y, rx, ry, a = -0.6) { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, P * 2); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill(); },
    star(cx, cy, n, r1, r2, rot = -P / 2) { for (let i = 0; i < n * 2; i++) { const a = rot + i * P / n, r = i % 2 ? r2 : r1; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.closePath(); },
    rr(x, y, w, h, r) { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); },
  });
  const S = {
    spark(c, k, col) { k.F(col, () => k.star(0, 0, 4, 13, 3.6, -P / 2)); k.F(col, () => k.star(9, -9, 4, 4.5, 1.4, -P / 2), 1.4); k.F(col, () => k.star(-9, 9, 4, 3.6, 1.2, -P / 2), 1.2); k.H(-2, -4, 1.6, 3.2, 0); },
    star(c, k, col) { k.F(col, () => k.star(0, 1, 5, 14, 6.2)); k.H(-3, -3, 2, 3.4); },
    gem(c, k, col) { k.F(col, () => { c.moveTo(-12, -4); c.lineTo(-7, -11); c.lineTo(7, -11); c.lineTo(12, -4); c.lineTo(0, 13); c.closePath(); }); k.L(() => { c.moveTo(-12, -4); c.lineTo(12, -4); c.moveTo(-4, -11); c.lineTo(-5, -4); c.lineTo(0, 13); c.moveTo(4, -11); c.lineTo(5, -4); c.lineTo(0, 13); }, 1.2); k.H(-6, -7, 1.6, 2.6, -0.8); },
    flame(c, k, col) { k.F(col, () => { c.moveTo(0, -14); c.bezierCurveTo(4, -6, 12, -3, 10, 5); c.bezierCurveTo(9, 11, 4, 13, 0, 13); c.bezierCurveTo(-5, 13, -10, 10, -10, 4); c.bezierCurveTo(-10, -2, -5, -3, -4, -9); c.bezierCurveTo(-2, -5, 0, -6, 0, -14); }); k.D('#fff4c2', () => { c.moveTo(0, -1); c.bezierCurveTo(3, 3, 6, 6, 4, 9); c.bezierCurveTo(2, 12, -3, 12, -4, 9); c.bezierCurveTo(-5, 5, -2, 3, 0, -1); }); },
    owl(c, k, col) { k.F(col, () => { c.moveTo(-10, -11); c.lineTo(-5, -7); c.lineTo(5, -7); c.lineTo(10, -11); c.bezierCurveTo(12, -2, 12, 6, 9, 10); c.bezierCurveTo(5, 14, -5, 14, -9, 10); c.bezierCurveTo(-12, 6, -12, -2, -10, -11); }); k.D(icoShade(col, 0.55), () => c.ellipse(0, 7, 5, 4.5, 0, 0, P * 2)); k.F('#fff6dc', () => { c.arc(-4.5, -1.5, 4, 0, P * 2); }, 1.4); k.F('#fff6dc', () => { c.arc(4.5, -1.5, 4, 0, P * 2); }, 1.4); k.D(ICO_INK, () => { c.arc(-4, -1.2, 1.8, 0, P * 2); c.arc(5, -1.2, 1.8, 0, P * 2); }); k.F('#f2b45a', () => { c.moveTo(-1.8, 2); c.lineTo(1.8, 2); c.lineTo(0, 5); c.closePath(); }, 1); },
    golem(c, k, col) { k.F(col, () => k.rr(-12, -7, 24, 18, 4)); k.F(col, () => k.rr(-7, -14, 14, 9, 3)); k.D('#7cf3ff', () => { c.rect(-4.5, -11, 3, 2.5); c.rect(1.5, -11, 3, 2.5); }); k.L(() => { c.moveTo(-6, -1); c.lineTo(-2, 3); c.lineTo(-4, 8); c.moveTo(5, 0); c.lineTo(8, 5); }, 1.2); k.H(-8, -3, 1.4, 2.4, 0); },
    ghost(c, k, col) { k.F(col, () => { c.moveTo(-10, 12); c.lineTo(-10, -3); c.bezierCurveTo(-10, -16, 10, -16, 10, -3); c.lineTo(10, 12); c.lineTo(6.5, 9); c.lineTo(3.3, 12); c.lineTo(0, 9); c.lineTo(-3.3, 12); c.lineTo(-6.5, 9); c.closePath(); }); k.D(ICO_INK, () => { c.ellipse(-3.8, -3, 2, 2.8, 0, 0, P * 2); c.ellipse(3.8, -3, 2, 2.8, 0, 0, P * 2); }); k.D(ICO_INK, () => c.ellipse(0, 3, 2, 2.4, 0, 0, P * 2)); k.H(-6, -8, 1.5, 2.6); },
    candle(c, k, col) { k.F('#f4ead2', () => k.rr(-5, -3, 10, 16, 2)); k.D('#d9c9a4', () => c.rect(-5, 8, 10, 2)); k.F('#ffd36a', () => { c.moveTo(0, -15); c.bezierCurveTo(5, -9, 4, -4, 0, -4); c.bezierCurveTo(-4, -4, -5, -9, 0, -15); }, 1.6); k.D('#fff', () => c.ellipse(0, -7, 1.2, 2.2, 0, 0, P * 2)); k.F(col, () => c.ellipse(0, 13, 9, 2.6, 0, 0, P * 2), 1.6); },
    fish(c, k, col) { k.F(col, () => { c.moveTo(-12, 0); c.bezierCurveTo(-6, -10, 6, -9, 9, 0); c.bezierCurveTo(6, 9, -6, 10, -12, 0); }); k.F(col, () => { c.moveTo(7, 0); c.lineTo(15, -7); c.lineTo(14, 0); c.lineTo(15, 7); c.closePath(); }, 1.8); k.D('#fff', () => c.arc(-6, -2, 2.4, 0, P * 2)); k.D(ICO_INK, () => c.arc(-6.4, -2, 1.2, 0, P * 2)); k.L(() => { c.moveTo(-1, -5); c.quadraticCurveTo(2, 0, -1, 5); }, 1.3); },
    jar(c, k, col) { k.F('#9fd8ff', () => { c.moveTo(-8, -7); c.lineTo(8, -7); c.bezierCurveTo(12, -2, 12, 9, 8, 13); c.lineTo(-8, 13); c.bezierCurveTo(-12, 9, -12, -2, -8, -7); }); k.F('#b07a46', () => k.rr(-8, -13, 16, 6, 2), 1.8); [[-3, 2], [4, 6], [2, -2], [-4, 8]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 3.2, 0, P * 2); c.fillStyle = 'rgba(216,255,122,.35)'; c.fill(); k.D(col, () => c.arc(x, y, 1.5, 0, P * 2)); }); k.H(-6, 1, 1.3, 4, 0); },
    key(c, k, col) { k.F(col, () => { c.arc(-6, -6, 6.5, 0, P * 2); }); k.D(ICO_INK, () => c.arc(-6, -6, 2.4, 0, P * 2)); k.F(col, () => { c.moveTo(-2, -1); c.lineTo(11, 12); c.lineTo(8, 14); c.lineTo(5.5, 11.5); c.lineTo(3.5, 13); c.lineTo(1.5, 11); c.lineTo(3.2, 9.4); c.lineTo(-5, 1.5); c.closePath(); }, 1.8); k.H(-9, -9, 1.2, 2); },
    chest(c, k, col) { k.F('#b5793f', () => k.rr(-13, -2, 26, 14, 2)); k.F('#c98b4b', () => { c.moveTo(-13, -2); c.lineTo(-13, -6); c.bezierCurveTo(-13, -13, 13, -13, 13, -6); c.lineTo(13, -2); c.closePath(); }); k.F(col, () => { c.rect(-3, -12, 6, 24); }, 1.4); k.F(col, () => k.rr(-3.5, -4, 7, 7, 1.5), 1.4); k.D(ICO_INK, () => c.rect(-0.8, -1.5, 1.6, 3)); },
    bolt(c, k, col) { k.F(col, () => { c.moveTo(3, -15); c.lineTo(-9, 2); c.lineTo(-1, 2); c.lineTo(-4, 15); c.lineTo(9, -3); c.lineTo(1, -3); c.closePath(); }); k.H(0, -8, 1, 3, 0.6); },
    sprout(c, k, col) { k.F('#8a5a32', () => { c.moveTo(-10, 9); c.bezierCurveTo(-8, 4, 8, 4, 10, 9); c.lineTo(10, 13); c.lineTo(-10, 13); c.closePath(); }); k.L(() => { c.moveTo(0, 7); c.quadraticCurveTo(-1, 0, 0, -4); }, 2.4, '#2f7a3a'); k.F(col, () => { c.moveTo(0, -3); c.bezierCurveTo(-3, -12, -12, -12, -13, -7); c.bezierCurveTo(-10, -2, -3, -1, 0, -3); }); k.F(col, () => { c.moveTo(0, -4); c.bezierCurveTo(3, -14, 12, -15, 13, -10); c.bezierCurveTo(10, -4, 3, -3, 0, -4); }); },
    coin(c, k, col) { k.F(icoShade(col, -0.25), () => c.ellipse(1.5, 1.5, 12, 12, 0, 0, P * 2)); k.F(col, () => c.ellipse(0, 0, 12, 12, 0, 0, P * 2)); k.L(() => c.arc(0, 0, 8, 0, P * 2), 1.2, icoShade(col, -0.4)); k.L(() => { c.moveTo(0, -5); c.lineTo(0, 5); c.moveTo(-4, -2); c.lineTo(0, -5); c.lineTo(4, -2); }, 1.8, icoShade(col, -0.5)); k.H(-5, -5, 1.6, 3); },
    tree(c, k, col) { k.F('#8a5a32', () => c.rect(-2.5, 8, 5, 6), 1.6); k.F(col, () => { c.moveTo(0, -12); c.lineTo(12, 10); c.lineTo(-12, 10); c.closePath(); }); k.L(() => { c.moveTo(-6, 0); c.quadraticCurveTo(0, 4, 7, 0); c.moveTo(-9, 6); c.quadraticCurveTo(0, 10, 9, 5); }, 1.4, '#ffd36a'); k.F('#ffd36a', () => k.star(0, -12, 5, 5, 2.2), 1.3); k.D('#ff5a6a', () => { c.arc(-4, 4, 1.6, 0, P * 2); c.arc(4, 7, 1.6, 0, P * 2); c.arc(2, -3, 1.4, 0, P * 2); }); },
    paw(c, k, col) { k.F(col, () => { c.moveTo(0, 0); c.bezierCurveTo(8, 0, 11, 9, 6, 12); c.bezierCurveTo(3, 13, -3, 13, -6, 12); c.bezierCurveTo(-11, 9, -8, 0, 0, 0); }); [[-9, -4, 3.2], [-3.5, -10, 3.4], [3.5, -10, 3.4], [9, -4, 3.2]].forEach(([x, y, r]) => k.F(col, () => c.ellipse(x, y, r, r * 1.2, x / 30, 0, P * 2), 1.8)); k.H(-2, 4, 1.4, 2.4); },
    map(c, k, col) { k.F('#f1dfae', () => { c.moveTo(-13, -9); c.lineTo(-5, -12); c.lineTo(4, -9); c.lineTo(13, -12); c.lineTo(13, 9); c.lineTo(4, 12); c.lineTo(-5, 9); c.lineTo(-13, 12); c.closePath(); }); k.L(() => { c.moveTo(-5, -12); c.lineTo(-5, 9); c.moveTo(4, -9); c.lineTo(4, 12); }, 1, '#b79d63'); k.L(() => { c.setLineDash([2, 2.5]); c.moveTo(-10, 6); c.quadraticCurveTo(-4, -6, 6, 0); }, 1.4, '#8a5a32'); c.setLineDash([]); k.L(() => { c.moveTo(6, -4); c.lineTo(11, 1); c.moveTo(11, -4); c.lineTo(6, 1); }, 2.2, col); },
    telescope(c, k, col) { c.save(); c.rotate(-0.5); k.F(col, () => k.rr(-13, -4, 15, 8, 2)); k.F(icoShade(col, 0.25), () => k.rr(1, -5.5, 11, 11, 2)); k.F('#cfe8ff', () => c.ellipse(12, 0, 2, 5, 0, 0, P * 2), 1.4); c.restore(); k.L(() => { c.moveTo(-2, 4); c.lineTo(-8, 14); c.moveTo(-2, 4); c.lineTo(3, 14); }, 2); k.F('#ffd36a', () => k.star(9, -11, 4, 4, 1.3), 1.2); },
    hand(c, k, col) { k.F(col, () => { c.moveTo(-8, 13); c.lineTo(-10, 0); c.bezierCurveTo(-11, -3, -7, -4, -6, -1); c.lineTo(-6, -10); c.bezierCurveTo(-6, -13, -2, -13, -2, -10); c.lineTo(-2, -12); c.bezierCurveTo(-2, -15, 2, -15, 2, -12); c.lineTo(2, -10); c.bezierCurveTo(2, -13, 6, -13, 6, -10); c.lineTo(6, -7); c.bezierCurveTo(6, -10, 10, -10, 10, -7); c.lineTo(10, 4); c.bezierCurveTo(10, 10, 7, 13, 5, 13); c.closePath(); }); k.L(() => { c.moveTo(-2, -10); c.lineTo(-2, -3); c.moveTo(2, -10); c.lineTo(2, -3); c.moveTo(6, -7); c.lineTo(6, -2); }, 1.1); k.F('#ffe68a', () => k.star(12, -13, 4, 4.5, 1.4), 1.2); },
    wand(c, k, col) { k.L(() => { c.moveTo(-11, 12); c.lineTo(5, -4); }, 5.5); k.L(() => { c.moveTo(-11, 12); c.lineTo(5, -4); }, 3, '#8a5a32'); k.F(col, () => k.star(7, -6, 5, 8, 3.4)); k.D('#fff', () => { c.arc(-2, -11, 1.3, 0, P * 2); c.arc(12, 5, 1.1, 0, P * 2); c.arc(13, -13, 1, 0, P * 2); }); },
    shield(c, k, col) { k.F(col, () => { c.moveTo(0, -14); c.bezierCurveTo(5, -11, 9, -11, 12, -11); c.bezierCurveTo(12, 2, 8, 10, 0, 14); c.bezierCurveTo(-8, 10, -12, 2, -12, -11); c.bezierCurveTo(-9, -11, -5, -11, 0, -14); }); k.F(icoShade(col, 0.45), () => { c.moveTo(0, -9); c.lineTo(0, 9); c.bezierCurveTo(-5, 6, -7, 1, -7, -7); c.bezierCurveTo(-4, -7, -2, -8, 0, -9); }, 1.2); k.H(-5, -6, 1.2, 2.4, 0); },
    note(c, k, col) { k.L(() => { c.moveTo(-3, 8); c.lineTo(-3, -11); c.lineTo(10, -14); c.lineTo(10, 5); }, 4.5); k.L(() => { c.moveTo(-3, 8); c.lineTo(-3, -11); c.lineTo(10, -14); c.lineTo(10, 5); }, 2, icoShade(col, -0.2)); k.F(col, () => c.ellipse(-7, 9, 5.5, 4.2, -0.4, 0, P * 2)); k.F(col, () => c.ellipse(6, 6, 5.5, 4.2, -0.4, 0, P * 2)); k.H(-9, 7.5, 1.1, 1.8, 0.9); },
    hourglass(c, k, col) { k.F('#cfe8ff', () => { c.moveTo(-8, -11); c.lineTo(8, -11); c.bezierCurveTo(8, -3, 2, -2, 2, 0); c.bezierCurveTo(2, 2, 8, 3, 8, 11); c.lineTo(-8, 11); c.bezierCurveTo(-8, 3, -2, 2, -2, 0); c.bezierCurveTo(-2, -2, -8, -3, -8, -11); }); k.D(col, () => { c.moveTo(-6, 10); c.lineTo(6, 10); c.bezierCurveTo(5, 5, 1, 4, 0, 3); c.bezierCurveTo(-1, 4, -5, 5, -6, 10); c.moveTo(-4, -6); c.lineTo(4, -6); c.lineTo(0, -2); c.closePath(); }); k.F('#b07a46', () => k.rr(-11, -15, 22, 4, 1.5), 1.6); k.F('#b07a46', () => k.rr(-11, 11, 22, 4, 1.5), 1.6); },
    target(c, k, col) { k.F('#f4ead2', () => c.arc(0, 0, 13, 0, P * 2)); k.F(col, () => c.arc(0, 0, 9, 0, P * 2), 1.4); k.F('#f4ead2', () => c.arc(0, 0, 5, 0, P * 2), 1.2); k.F(col, () => c.arc(0, 0, 2, 0, P * 2), 1); k.L(() => { c.moveTo(2, -2); c.lineTo(14, -14); }, 2.6); k.L(() => { c.moveTo(10, -14); c.lineTo(14, -14); c.lineTo(14, -10); }, 2.2, '#ff7a9c'); },
    banner(c, k, col) { k.L(() => { c.moveTo(-10, -14); c.lineTo(-10, 15); }, 4.4); k.L(() => { c.moveTo(-10, -14); c.lineTo(-10, 15); }, 2.2, '#c99a4b'); k.F(col, () => { c.moveTo(-9, -12); c.lineTo(12, -12); c.lineTo(12, 6); c.lineTo(1.5, 1); c.lineTo(-9, 6); c.closePath(); }); k.F('#ffd36a', () => k.star(1.5, -5, 5, 4.4, 1.9), 1.2); k.D('#ffd36a', () => c.arc(-10, -14.5, 2.2, 0, P * 2)); },
    wave(c, k, col) { k.F(col, () => { c.moveTo(-14, 13); c.lineTo(-14, 2); c.bezierCurveTo(-12, -8, -2, -14, 6, -10); c.bezierCurveTo(12, -7, 10, 1, 4, 0); c.bezierCurveTo(0, -1, 1, -6, 4, -5); c.bezierCurveTo(-4, -6, -6, 4, 2, 7); c.bezierCurveTo(7, 9, 11, 6, 14, 5); c.lineTo(14, 13); c.closePath(); }); k.L(() => { c.moveTo(-10, 9); c.quadraticCurveTo(-6, 6, -2, 9); }, 1.4, '#fff'); k.H(-8, -3, 1.3, 3, 0.7); },
    orb(c, k, col) { k.F('#b07a46', () => { c.moveTo(-8, 13); c.lineTo(-5, 7); c.lineTo(5, 7); c.lineTo(8, 13); c.closePath(); }, 1.8); k.F(col, () => c.arc(0, -2, 10, 0, P * 2)); k.D(icoShade(col, 0.6), () => { c.moveTo(-6, -2); c.bezierCurveTo(-3, -8, 3, 4, 6, -2); c.bezierCurveTo(3, 2, -3, -6, -6, -2); }); k.H(-4, -7, 2, 3.4); },
    eye(c, k, col) { k.F('#fff6dc', () => { c.moveTo(-14, 0); c.bezierCurveTo(-7, -10, 7, -10, 14, 0); c.bezierCurveTo(7, 10, -7, 10, -14, 0); }); k.F(col, () => c.arc(0, 0, 6, 0, P * 2), 1.6); k.D(ICO_INK, () => c.arc(0, 0, 2.6, 0, P * 2)); k.D('#fff', () => c.arc(-2, -2, 1.3, 0, P * 2)); k.L(() => { c.moveTo(-8, -9); c.lineTo(-10, -13); c.moveTo(0, -10); c.lineTo(0, -14); c.moveTo(8, -9); c.lineTo(10, -13); }, 1.6); },
    anvil(c, k, col) { k.F(col, () => { c.moveTo(-14, -6); c.lineTo(10, -6); c.bezierCurveTo(13, -6, 14, -3, 14, -2); c.lineTo(4, 0); c.lineTo(4, 5); c.lineTo(8, 10); c.lineTo(-8, 10); c.lineTo(-4, 5); c.lineTo(-4, 0); c.bezierCurveTo(-10, 0, -14, -2, -14, -6); }); k.F('#ffb24a', () => k.star(-3, -12, 4, 4, 1.2), 1); k.F('#ffd36a', () => k.star(5, -12, 4, 3, 1), 1); k.H(-6, -4, 1, 3, 1.57); },
    scroll(c, k, col) { k.F('#f1dfae', () => k.rr(-10, -12, 20, 22, 2)); k.F('#e3c98a', () => c.ellipse(0, -12, 11, 3, 0, 0, P * 2), 1.6); k.F('#e3c98a', () => c.ellipse(0, 10, 11, 3, 0, 0, P * 2), 1.6); k.L(() => { c.moveTo(-6, -6); c.lineTo(6, -6); c.moveTo(-6, -2); c.lineTo(4, -2); c.moveTo(-6, 2); c.lineTo(1, 2); }, 1.2, '#8a6a3a'); k.F(col, () => c.arc(6, 6, 4.5, 0, P * 2), 1.6); k.D(icoShade(col, -0.35), () => c.arc(6, 6, 2, 0, P * 2)); },
    book(c, k, col) { k.F('#f4ead2', () => { c.moveTo(-11, -9); c.lineTo(11, -9); c.lineTo(11, 11); c.lineTo(-11, 11); c.closePath(); }, 1.6); k.F(col, () => k.rr(-13, -13, 24, 23, 2.5)); k.F(icoShade(col, -0.3), () => c.rect(-13, -13, 4, 23), 1.6); k.F('#ffd36a', () => { c.moveTo(1, -9); c.lineTo(6, -2.5); c.lineTo(1, 4); c.lineTo(-4, -2.5); c.closePath(); }, 1.3); k.H(-4, -10, 1, 2.6, 1.57); },
    comet(c, k, col) { k.D(icoShade(col, 0.2), () => { c.moveTo(4, -4); c.lineTo(-15, 10); c.lineTo(-11, 4); c.lineTo(-14, 2); c.lineTo(-2, -2); c.lineTo(-10, -6); c.lineTo(-4, -8); c.lineTo(-1, -9); c.closePath(); }); k.F(col, () => c.arc(6, -6, 7.5, 0, P * 2)); k.H(4, -9, 1.6, 2.6); },
    bag(c, k, col) { k.F(col, () => { c.moveTo(-4, -8); c.bezierCurveTo(-14, -2, -14, 13, 0, 13); c.bezierCurveTo(14, 13, 14, -2, 4, -8); c.closePath(); }); k.F(icoShade(col, -0.15), () => { c.moveTo(-5, -8); c.lineTo(5, -8); c.lineTo(8, -14); c.lineTo(3, -12); c.lineTo(0, -15); c.lineTo(-3, -12); c.lineTo(-8, -14); c.closePath(); }, 1.6); k.L(() => { c.moveTo(-5, -8); c.lineTo(5, -8); }, 2.4, '#ffd36a'); k.F('#ffd36a', () => c.arc(0, 4, 4.5, 0, P * 2), 1.4); k.H(-6, 0, 1.4, 3, 0.3); },
    cloud(c, k, col) { k.F('#eef3ff', () => { c.moveTo(-11, 2); c.bezierCurveTo(-16, 2, -15, -7, -9, -6); c.bezierCurveTo(-8, -13, 2, -14, 3, -8); c.bezierCurveTo(8, -12, 14, -7, 12, -2); c.bezierCurveTo(16, -1, 15, 4, 11, 4); c.lineTo(-11, 4); c.closePath(); }); [[-7, 8], [0, 10], [7, 8]].forEach(([x, y]) => k.F(col, () => { c.moveTo(x, y - 3.5); c.bezierCurveTo(x + 2.5, y, x + 2, y + 3, x, y + 3); c.bezierCurveTo(x - 2, y + 3, x - 2.5, y, x, y - 3.5); }, 1.2)); },
    bell(c, k, col) { k.F(col, () => { c.moveTo(-11, 8); c.bezierCurveTo(-8, 5, -8, 2, -8, -3); c.bezierCurveTo(-8, -10, -4, -12, 0, -12); c.bezierCurveTo(4, -12, 8, -10, 8, -3); c.bezierCurveTo(8, 2, 8, 5, 11, 8); c.closePath(); }); k.F(icoShade(col, -0.2), () => c.arc(0, 11, 3, 0, P * 2), 1.4); k.L(() => { c.moveTo(-14, -6); c.quadraticCurveTo(-16, 0, -14, 5); c.moveTo(14, -6); c.quadraticCurveTo(16, 0, 14, 5); }, 1.6, col); k.H(-4, -5, 1.4, 3.4, 0.2); },
    sword(c, k, col) { c.save(); c.rotate(P / 4); k.F('#dfe8f4', () => { c.moveTo(-2.5, 3); c.lineTo(-2.5, -13); c.lineTo(0, -17); c.lineTo(2.5, -13); c.lineTo(2.5, 3); c.closePath(); }, 1.8); k.F(col, () => k.rr(-7, 3, 14, 3.5, 1.5), 1.6); k.F('#8a5a32', () => c.rect(-1.8, 6.5, 3.6, 7), 1.4); k.F(col, () => c.arc(0, 15, 2.4, 0, P * 2), 1.4); k.L(() => { c.moveTo(0, -12); c.lineTo(0, 1); }, 1, '#9fb0c8'); c.restore(); },
    skull(c, k, col) { k.F('#f1ead8', () => { c.moveTo(-6, 13); c.lineTo(-6, 8); c.bezierCurveTo(-13, 5, -13, -13, 0, -13); c.bezierCurveTo(13, -13, 13, 5, 6, 8); c.lineTo(6, 13); c.closePath(); }); k.D(col, () => { c.ellipse(-4.5, -2, 3, 3.6, 0, 0, P * 2); c.ellipse(4.5, -2, 3, 3.6, 0, 0, P * 2); }); k.D(ICO_INK, () => { c.moveTo(0, 3); c.lineTo(-1.8, 6); c.lineTo(1.8, 6); c.closePath(); }); k.L(() => { c.moveTo(-2, 10); c.lineTo(-2, 13); c.moveTo(2, 10); c.lineTo(2, 13); }, 1.2); },
    potion(c, k, col) { k.F('#cfe8ff', () => { c.moveTo(-3, -9); c.lineTo(3, -9); c.lineTo(3, -4); c.bezierCurveTo(10, -2, 12, 4, 10, 8); c.bezierCurveTo(8, 13, -8, 13, -10, 8); c.bezierCurveTo(-12, 4, -10, -2, -3, -4); c.closePath(); }); k.D(col, () => { c.moveTo(-10.5, 4); c.bezierCurveTo(-4, 2, 4, 6, 10.5, 4); c.bezierCurveTo(11, 8, 8, 12.5, 0, 12.5); c.bezierCurveTo(-8, 12.5, -11, 8, -10.5, 4); }); k.F('#b07a46', () => k.rr(-4, -14, 8, 5, 1.5), 1.6); k.D('#fff', () => { c.arc(-3, 7, 1.4, 0, P * 2); c.arc(3, 9, 1, 0, P * 2); c.arc(1, -16, 1.2, 0, P * 2); }); k.H(-6, 1, 1.2, 3, 0.4); },
    sun(c, k, col) { for (let i = 0; i < 8; i++) { const a = i * P / 4; k.F(col, () => { c.moveTo(Math.cos(a - 0.22) * 9, Math.sin(a - 0.22) * 9); c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); c.lineTo(Math.cos(a + 0.22) * 9, Math.sin(a + 0.22) * 9); c.closePath(); }, 1.4); } k.F(col, () => c.arc(0, 0, 8.5, 0, P * 2)); k.D(ICO_INK, () => { c.arc(-3, -1, 1.2, 0, P * 2); c.arc(3, -1, 1.2, 0, P * 2); }); k.L(() => c.arc(0, 1.5, 3, 0.3, P - 0.3), 1.2); },
    moon(c, k, col) { k.F(col, () => { c.arc(0, 0, 13, P * 0.32, P * 1.68); c.bezierCurveTo(-4, -9, -4, 9, 6.9, 11); }); k.D(icoShade(col, -0.2), () => { c.arc(-5, 4, 2.2, 0, P * 2); c.arc(-3, -6, 1.5, 0, P * 2); }); k.F('#fff6dc', () => k.star(9, -2, 4, 4, 1.3), 1.1); k.H(-8, -4, 1.3, 3, 0.4); },
    arrow(c, k, col) { c.save(); c.rotate(-P / 4); k.L(() => { c.moveTo(0, 14); c.lineTo(0, -8); }, 4.6); k.L(() => { c.moveTo(0, 14); c.lineTo(0, -8); }, 2.4, '#c99a4b'); k.F(col, () => { c.moveTo(0, -16); c.lineTo(5, -7); c.lineTo(-5, -7); c.closePath(); }, 1.6); k.F('#f4ead2', () => { c.moveTo(0, 8); c.lineTo(4, 14); c.lineTo(4, 17); c.lineTo(0, 12); c.lineTo(-4, 17); c.lineTo(-4, 14); c.closePath(); }, 1.3); c.restore(); },
    crown(c, k, col) { k.F(col, () => { c.moveTo(-12, 9); c.lineTo(-13, -6); c.lineTo(-6, 0); c.lineTo(0, -11); c.lineTo(6, 0); c.lineTo(13, -6); c.lineTo(12, 9); c.closePath(); }); k.F(icoShade(col, -0.15), () => k.rr(-12, 7, 24, 5, 1.5), 1.6); k.D('#ff5a8a', () => c.arc(0, 0, 2, 0, P * 2)); k.D('#7cf3ff', () => { c.arc(-7, 4, 1.5, 0, P * 2); c.arc(7, 4, 1.5, 0, P * 2); }); k.H(-8, 1, 1, 2.4, 0.3); },
    heart(c, k, col) { k.F(col, () => { c.moveTo(0, 12); c.bezierCurveTo(-16, 2, -12, -14, 0, -6); c.bezierCurveTo(12, -14, 16, 2, 0, 12); }); k.H(-6, -4, 1.6, 3, 0.6); },
    snow(c, k, col) { for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * P / 3); k.L(() => { c.moveTo(0, -13); c.lineTo(0, 13); c.moveTo(-4, -10); c.lineTo(0, -6); c.lineTo(4, -10); c.moveTo(-4, 10); c.lineTo(0, 6); c.lineTo(4, 10); }, 4.4); c.restore(); } for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * P / 3); k.L(() => { c.moveTo(0, -13); c.lineTo(0, 13); c.moveTo(-4, -10); c.lineTo(0, -6); c.lineTo(4, -10); c.moveTo(-4, 10); c.lineTo(0, 6); c.lineTo(4, 10); }, 2, col); c.restore(); } },
  };
  return { S, mk };
})();
// ícone por tipo de melhoria (as melhorias antigas só tinham 9 formas)
const KIND_ICO = { mem:'gem', fus:'gem', ley:'sprout', meteo:'comet', cofre:'coin', rift:'swirl', duel:'sword', alq:'potion', click:'hand', swarm:'spark', spellup:'wand', chain:'bolt', vigil:'shield', sinf:'note', carga:'hourglass', ritmo:'note', rajada:'arrow', serie:'banner', afin:'wand', trans:'wave', cent:'orb', foco:'eye', fervor:'flame', pet:'paw', exp:'map', cst:'telescope', gar:'sprout', fish:'fish', chest:'key', bal:'balloon', xmas:'tree', storm:'bolt', fly:'jar', well:'coin', forja:'anvil', contr:'scroll', eco:'bell', lib:'book', dailyx:'scroll', cometlen:'comet', cometpow:'comet', comet:'comet', merchant:'bag', loot:'bag', rain:'cloud', armorclick:'anvil', reso:'bell', dmg:'sword', bossdmg:'skull', combo:'target', wave:'wave', disc:'wave', gosma:'potion', pday:'sun', pchoir:'note', paegis:'shield', pnight:'moon', psouls:'skull', orbe:'orb', flecha:'arrow', global:'crown', awayloot:'hourglass', achx:'banner', trnesf:'orb', wallx:'shield', lootx:'potion', trndur:'hourglass', porb:'orb', pcomet:'comet', pfire:'flame', paway:'paw' };
const KIND_COL = { mem:'#9ff3e6', fus:'#b59cff', ley:'#3fd6a8', meteo:'#ff9a4a', cofre:'#ffd36a', rift:'#b070ff', duel:'#4ad8ff', alq:'#ff7a5a', pet:'#ff9a4a', exp:'#e3b26a', gar:'#6fd36a', fish:'#4aa8ff', chest:'#ffd36a', xmas:'#3fae5a', storm:'#ffe14a', fly:'#d8ff7a', well:'#c9d4ff', forja:'#9fb0c8', contr:'#d94a5a', lib:'#6a5acd', bell:'#ffd36a', eco:'#ffd36a', reso:'#ffd36a', merchant:'#c9864a', loot:'#c9864a', rain:'#4aa8ff', armorclick:'#9fb0c8', gosma:'#7dff9a', pday:'#ffd36a', pnight:'#ff5a6a', chain:'#ffe14a', cst:'#8fa8ff', dailyx:'#d94a5a', global:'#ffd36a', wave:'#4ad8ff', disc:'#4ad8ff', trans:'#4ad8ff', cent:'#b59cff', afin:'#f2b45a', carga:'#ffd36a', comet:'#9ff3e6', cometlen:'#9ff3e6', cometpow:'#9ff3e6', awayloot:'#c9b3ff', achx:'#ffd36a', trnesf:'#9ff3e6', wallx:'#7fe3d4', lootx:'#c9864a', trndur:'#9ff3e6', porb:'#ff9a4a', pcomet:'#ff9a4a', pfire:'#ff9a4a', paway:'#ff9a4a' };
const upgIcon = u => KIND_ICO[u.kind] || u.icon || 'star';
// v194: mais 16 ícones (relíquias, árvore, feitiços, expedições, arsenal e pactos)
Object.assign(ICONS.S, {
  amulet(c, k, col) { k.L(() => { c.moveTo(-9, -14); c.quadraticCurveTo(0, -2, 9, -14); }, 2.6, '#c99a4b'); k.F('#f2c45a', () => c.arc(0, 4, 9.5, 0, Math.PI * 2)); k.F(col, () => c.arc(0, 4, 6, 0, Math.PI * 2), 1.6); k.D('#fff', () => c.ellipse(-2, 2, 1.4, 2.2, -0.6, 0, Math.PI * 2)); k.F('#f2c45a', () => c.arc(0, -5.5, 2.2, 0, Math.PI * 2), 1.4); },
  feather(c, k, col) { c.save(); c.rotate(0.6); k.F(col, () => { c.moveTo(0, -15); c.bezierCurveTo(8, -8, 7, 6, 0, 11); c.bezierCurveTo(-7, 6, -8, -8, 0, -15); }); k.L(() => { c.moveTo(0, -12); c.lineTo(0, 16); }, 1.6); k.L(() => { c.moveTo(0, -6); c.lineTo(5, -9); c.moveTo(0, -1); c.lineTo(6, -4); c.moveTo(0, 4); c.lineTo(-6, 1); c.moveTo(0, -3); c.lineTo(-5, -6); }, 1, icoShade(col, -0.45)); c.restore(); },
  bow(c, k, col) { k.L(() => { c.moveTo(-6, -14); c.quadraticCurveTo(14, 0, -6, 14); }, 5); k.L(() => { c.moveTo(-6, -14); c.quadraticCurveTo(14, 0, -6, 14); }, 2.6, col); k.L(() => { c.moveTo(-6, -14); c.lineTo(-6, 14); }, 1, '#eef'); k.L(() => { c.moveTo(-13, 0); c.lineTo(9, 0); }, 1.8, '#8a5a32'); k.F('#dfe8f4', () => { c.moveTo(13, 0); c.lineTo(8, -3); c.lineTo(8, 3); c.closePath(); }, 1.2); },
  gauntlet(c, k, col) { k.F(col, () => { c.moveTo(-8, 14); c.lineTo(-9, 2); c.lineTo(-11, -4); c.lineTo(-7, -6); c.lineTo(-6, -12); c.lineTo(-2, -13); c.lineTo(2, -13); c.lineTo(6, -12); c.lineTo(9, -6); c.lineTo(9, 3); c.lineTo(8, 14); c.closePath(); }); k.L(() => { c.moveTo(-6, -6); c.lineTo(9, -6); c.moveTo(-2, -13); c.lineTo(-2, -6); c.moveTo(2, -13); c.lineTo(2, -6); c.moveTo(-8, 6); c.lineTo(8, 6); }, 1.2); k.F('#ff7a9c', () => c.arc(0, 10, 2.2, 0, Math.PI * 2), 1.2); k.H(-5, -1, 1.2, 3, 0); },
  fang(c, k, col) { k.F('#f4ecd8', () => { c.moveTo(-7, -12); c.bezierCurveTo(-8, 0, -4, 8, 1, 15); c.bezierCurveTo(3, 6, 7, 0, 7, -12); c.closePath(); }); k.D(col, () => { c.moveTo(1, 15); c.bezierCurveTo(2, 11, 3, 9, 4, 7); c.bezierCurveTo(5, 10, 3, 13, 1, 15); }); k.F(icoShade(col, -0.2), () => k.rr(-10, -15, 20, 6, 2), 1.6); k.H(-3, -3, 1, 4, 0.15); },
  scale(c, k, col) { for (const [x, y] of [[-6, -10], [6, -10], [0, -2], [-12, -2], [12, -2], [-6, 6], [6, 6]]) k.F(col, () => { c.moveTo(x - 6.5, y); c.lineTo(x + 6.5, y); c.bezierCurveTo(x + 6.5, y + 6, x + 2, y + 8.5, x, y + 9); c.bezierCurveTo(x - 2, y + 8.5, x - 6.5, y + 6, x - 6.5, y); }, 1.5); k.H(-8, -7, 1, 2, 0.6); k.H(-2, 1, 1, 2, 0.6); },
  pearl(c, k, col) { k.F('#c9a4e8', () => { c.moveTo(-14, 4); c.quadraticCurveTo(0, 16, 14, 4); c.lineTo(10, 2); c.quadraticCurveTo(0, 9, -10, 2); c.closePath(); }, 1.8); k.F(col, () => c.arc(0, -2, 8, 0, Math.PI * 2)); k.H(-3, -5, 2.2, 3); k.D('#fff', () => c.arc(4, 1, 1, 0, Math.PI * 2)); },
  drop(c, k, col) { k.F(col, () => { c.moveTo(0, -15); c.bezierCurveTo(5, -6, 11, 0, 11, 5); c.bezierCurveTo(11, 11, 6, 14, 0, 14); c.bezierCurveTo(-6, 14, -11, 11, -11, 5); c.bezierCurveTo(-11, 0, -5, -6, 0, -15); }); k.H(-4, 4, 1.8, 3.6, 0.3); k.D('rgba(255,255,255,.5)', () => c.arc(5, 8, 1.4, 0, Math.PI * 2)); },
  shell(c, k, col) { k.F(col, () => { c.moveTo(0, 12); c.lineTo(-13, -2); c.bezierCurveTo(-12, -12, 12, -12, 13, -2); c.closePath(); }); k.L(() => { for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) { c.moveTo(0, 11); c.lineTo(Math.sin(a) * 12, -Math.cos(a) * 9 + 1); } }, 1.2, icoShade(col, -0.4)); k.F(icoShade(col, -0.15), () => k.rr(-4, 9, 8, 5, 1.5), 1.4); },
  horn(c, k, col) { k.F('#efe2c4', () => { c.moveTo(-12, 12); c.bezierCurveTo(-14, -2, -4, -12, 12, -14); c.bezierCurveTo(2, -8, -3, 2, -3, 12); c.closePath(); }); k.L(() => { c.moveTo(-11, 4); c.lineTo(-4, 6); c.moveTo(-9, -3); c.lineTo(-2, 0); c.moveTo(-5, -8); c.lineTo(1, -5); }, 1.2, '#b79d63'); k.F(col, () => k.rr(-14, 8, 13, 6, 2), 1.6); },
  chalice(c, k, col) { k.F(col, () => { c.moveTo(-11, -12); c.lineTo(11, -12); c.bezierCurveTo(11, -2, 6, 3, 2, 3); c.lineTo(2, 8); c.lineTo(7, 12); c.lineTo(-7, 12); c.lineTo(-2, 8); c.lineTo(-2, 3); c.bezierCurveTo(-6, 3, -11, -2, -11, -12); }); k.D('#7cf3ff', () => c.ellipse(0, -11, 9, 2.2, 0, 0, Math.PI * 2)); k.D('#7cf3ff', () => { c.moveTo(8, -11); c.quadraticCurveTo(12, -6, 10, -3); c.quadraticCurveTo(8, -6, 6, -10); }); k.F('#ff5a8a', () => c.arc(0, -4, 2, 0, Math.PI * 2), 1); k.H(-7, -6, 1, 3, 0.2); },
  chain(c, k, col) { c.save(); c.rotate(-0.7); for (const [y, w] of [[-9, 1], [0, 0], [9, 1]]) { if (w) { k.L(() => k.rr(-4.5, y - 6, 9, 12, 4.5), 5); k.L(() => k.rr(-4.5, y - 6, 9, 12, 4.5), 2.6, col); } else { k.L(() => k.rr(-1.6, y - 6, 3.2, 12, 1.6), 5); k.L(() => k.rr(-1.6, y - 6, 3.2, 12, 1.6), 2.6, icoShade(col, 0.2)); } } c.restore(); },
  swirl(c, k, col) { k.L(() => { c.moveTo(-14, -4); c.bezierCurveTo(-4, -4, 8, -4, 8, -10); c.bezierCurveTo(8, -14, 2, -14, 2, -10); }, 5); k.L(() => { c.moveTo(-14, -4); c.bezierCurveTo(-4, -4, 8, -4, 8, -10); c.bezierCurveTo(8, -14, 2, -14, 2, -10); }, 2.6, col); k.L(() => { c.moveTo(-14, 3); c.lineTo(10, 3); c.bezierCurveTo(16, 3, 16, 11, 10, 11); c.bezierCurveTo(6, 11, 6, 7, 9, 7); }, 5); k.L(() => { c.moveTo(-14, 3); c.lineTo(10, 3); c.bezierCurveTo(16, 3, 16, 11, 10, 11); c.bezierCurveTo(6, 11, 6, 7, 9, 7); }, 2.6, col); k.L(() => { c.moveTo(-10, 10); c.lineTo(0, 10); }, 4.4); k.L(() => { c.moveTo(-10, 10); c.lineTo(0, 10); }, 2, col); },
  mushroom(c, k, col) { k.F('#f4ead2', () => { c.moveTo(-4, 1); c.lineTo(4, 1); c.bezierCurveTo(5, 8, 6, 12, 4, 13); c.lineTo(-4, 13); c.bezierCurveTo(-6, 12, -5, 8, -4, 1); }); k.F(col, () => { c.moveTo(-14, 3); c.bezierCurveTo(-14, -14, 14, -14, 14, 3); c.closePath(); }); k.D('#fff6dc', () => { c.arc(-6, -3, 2.4, 0, Math.PI * 2); c.arc(3, -7, 2, 0, Math.PI * 2); c.arc(8, -1, 1.6, 0, Math.PI * 2); }); },
  mountain(c, k, col) { k.F(icoShade(col, -0.2), () => { c.moveTo(-15, 12); c.lineTo(-5, -6); c.lineTo(3, 12); c.closePath(); }); k.F(col, () => { c.moveTo(-6, 12); c.lineTo(5, -13); c.lineTo(16, 12); c.closePath(); }); k.D('#f4f8ff', () => { c.moveTo(5, -13); c.lineTo(9.5, -3); c.lineTo(7, -5); c.lineTo(5, -2); c.lineTo(3, -5); c.lineTo(0.6, -3); c.closePath(); }); k.D('#f4f8ff', () => { c.moveTo(-5, -6); c.lineTo(-2.3, -1); c.lineTo(-5, -2.5); c.lineTo(-7.6, -1.4); c.closePath(); }); },
  ruins(c, k, col) { k.F(col, () => k.rr(-14, 9, 28, 5, 1)); k.F(col, () => c.rect(-11, -8, 6, 17)); k.F(col, () => { c.moveTo(5, 9); c.lineTo(5, -3); c.lineTo(8, -6); c.lineTo(11, -2); c.lineTo(11, 9); c.closePath(); }); k.F(icoShade(col, 0.15), () => k.rr(-13, -12, 10, 4, 1), 1.6); k.L(() => { c.moveTo(-9, -6); c.lineTo(-9, 7); c.moveTo(-7, -6); c.lineTo(-7, 7); }, 1, icoShade(col, -0.35)); k.D('#4f8a4a', () => { c.ellipse(-1, 8, 3, 1.6, 0, 0, Math.PI * 2); c.ellipse(12, 8, 2.4, 1.4, 0, 0, Math.PI * 2); }); },
});
ICONS.S.balloon = (c, k, col) => { k.L(() => { c.moveTo(-5, 4); c.lineTo(-3, 9); c.moveTo(5, 4); c.lineTo(3, 9); }, 1.4); k.F(col, () => { c.moveTo(0, 6); c.bezierCurveTo(-13, -2, -11, -15, 0, -15); c.bezierCurveTo(11, -15, 13, -2, 0, 6); }); k.D('#ffd34a', () => { c.moveTo(0, -15); c.bezierCurveTo(-4, -12, -4, 0, 0, 6); c.bezierCurveTo(4, 0, 4, -12, 0, -15); }); k.F('#a8743f', () => k.rr(-4, 9, 8, 5, 1.2), 1.6); k.H(-6, -8, 1.6, 3); };
// v242: ícones redesenhados no estilo do catálogo do Vander (contorno grosso, sombra em faixa, cores próprias de cada material)
(() => { const P = Math.PI, I = ICONS.S, GOLD = '#f2c14a';
Object.assign(I, {
  owl(c, k, col) { k.F(col, () => { c.moveTo(-12, -14); c.lineTo(-5, -9.5); c.quadraticCurveTo(0, -11, 5, -9.5); c.lineTo(12, -14); c.bezierCurveTo(15.5, -4, 14.5, 8, 8, 12); c.bezierCurveTo(4, 14.5, -4, 14.5, -8, 12); c.bezierCurveTo(-14.5, 8, -15.5, -4, -12, -14); });
    k.D('#f3dfb8', () => c.ellipse(0, 3, 10.5, 9.5, 0, 0, P * 2)); k.D('#fff', () => { c.arc(-5, -0.5, 4.8, 0, P * 2); c.arc(5, -0.5, 4.8, 0, P * 2); }); k.L(() => { c.moveTo(-0.2, -0.5); c.arc(-5, -0.5, 4.8, 0, P * 2); c.moveTo(9.8, -0.5); c.arc(5, -0.5, 4.8, 0, P * 2); }, 1.5);
    k.D(ICO_INK, () => { c.arc(-4.6, 0, 2.5, 0, P * 2); c.arc(4.6, 0, 2.5, 0, P * 2); }); k.D('#fff', () => { c.arc(-5.4, -0.9, 0.9, 0, P * 2); c.arc(3.8, -0.9, 0.9, 0, P * 2); });
    k.F('#f2a531', () => { c.moveTo(-2.2, 4.5); c.lineTo(2.2, 4.5); c.lineTo(0, 8.5); c.closePath(); }, 1.2); k.L(() => { c.moveTo(-7, 10); c.lineTo(-5, 11); c.moveTo(7, 10); c.lineTo(5, 11); }, 1, icoShade(col, -0.4)); },
  golem(c, k, col) { k.F(col, () => k.rr(-15, -3, 6, 13, 2.5), 1.8); k.F(col, () => k.rr(9, -3, 6, 13, 2.5), 1.8); k.F(col, () => k.rr(-11, -7, 22, 20, 5)); k.F('#8fc2ec', () => k.rr(-6.5, -15, 13, 9, 2.5), 1.8);
    k.D('#2a3156', () => { c.rect(-6, 0, 4, 2.6); c.rect(2, 0, 4, 2.6); }); k.D('#7cf3ff', () => { c.rect(-5.4, 0.4, 2, 1.6); c.rect(2.6, 0.4, 2, 1.6); }); k.D('#2a3156', () => k.rr(-3, 5.5, 6, 1.8, 0.8));
    k.L(() => { c.moveTo(-9, -4); c.lineTo(-6, -2); c.moveTo(8, 8); c.lineTo(5, 10); c.lineTo(6, 12); }, 1.1, icoShade(col, -0.45)); },
  jar(c, k, col) { k.F('#d6efff', () => { c.moveTo(-6, -8); c.lineTo(6, -8); c.bezierCurveTo(15, -4, 15, 12, 0, 13.5); c.bezierCurveTo(-15, 12, -15, -4, -6, -8); });
    k.D(col, () => { c.moveTo(-12.3, 2); c.quadraticCurveTo(-6, -1.5, 0, 1.5); c.quadraticCurveTo(6, 4.5, 12.3, 1); c.bezierCurveTo(12, 9, 7, 12.6, 0, 12.8); c.bezierCurveTo(-7, 12.6, -12, 9, -12.3, 2); });
    k.D('rgba(255,255,255,.55)', () => { c.moveTo(-12.3, 2); c.quadraticCurveTo(-6, -1.5, 0, 1.5); c.quadraticCurveTo(6, 4.5, 12.3, 1); c.lineTo(12.3, 2.6); c.quadraticCurveTo(6, 6, 0, 3); c.quadraticCurveTo(-6, 0, -12.3, 3.6); });
    k.L(() => { c.moveTo(-6, -8); c.lineTo(6, -8); c.bezierCurveTo(15, -4, 15, 12, 0, 13.5); c.bezierCurveTo(-15, 12, -15, -4, -6, -8); }, 2.2);
    k.F('#d9a85a', () => k.rr(-8, -14, 16, 6, 2), 1.8); k.D('#f2cf8a', () => c.rect(-6.5, -12.8, 13, 1.4)); k.H(-8, -1, 1.5, 3.6, 0.25); },
  key(c, k, col) { c.save(); c.rotate(-P / 4); k.F(GOLD, () => k.rr(-2.4, -3, 4.8, 18, 1.4), 1.8); k.F(GOLD, () => { c.rect(2, 8.5, 5, 2.8); c.moveTo(2, 12.8); c.rect(2, 12.8, 6, 2.8); }, 1.6);
    k.F(GOLD, () => c.arc(0, -8.5, 7, 0, P * 2)); k.D(ICO_INK, () => c.arc(0, -8.5, 3, 0, P * 2)); c.restore(); k.H(-10, -6, 1.2, 2.4, 0.8); },
  chest(c, k, col) { k.F('#9a5f2e', () => k.rr(-13.5, -3, 27, 15.5, 2.5)); k.F('#b97a3f', () => { c.moveTo(-13.5, -2); c.lineTo(-13.5, -7); c.bezierCurveTo(-13.5, -14, 13.5, -14, 13.5, -7); c.lineTo(13.5, -2); c.closePath(); });
    k.L(() => { c.moveTo(-13, 4); c.lineTo(13, 4); }, 1, '#6d3f1c'); k.F(GOLD, () => { c.rect(-11, -11.2, 3.6, 23.5); c.moveTo(7.4, -11.2); c.rect(7.4, -11.2, 3.6, 23.5); }, 1.4);
    k.F(GOLD, () => k.rr(-4, -6, 8, 9, 1.6), 1.6); k.D(ICO_INK, () => { c.arc(0, -2.8, 1.3, 0, P * 2); c.rect(-0.6, -2.8, 1.2, 3.4); }); k.H(-6, -9, 1, 2.4, 1.2); },
  telescope(c, k, col) { k.L(() => { c.moveTo(-1, 4); c.lineTo(-6, 14); c.moveTo(-1, 4); c.lineTo(4, 14); }, 2.4); k.L(() => { c.moveTo(-1, 4); c.lineTo(-6, 14); c.moveTo(-1, 4); c.lineTo(4, 14); }, 1.2, '#8a5a32');
    c.save(); c.rotate(-0.45); k.F('#a9b6d2', () => k.rr(-15, -3.8, 17, 7.6, 2)); k.F('#c3cde4', () => k.rr(1, -5.6, 12, 11.2, 2)); k.F(GOLD, () => { c.rect(-2.5, -4.6, 3, 9.2); c.moveTo(11, -6.6); c.rect(11, -6.6, 3, 13.2); }, 1.3);
    k.F('#bfe6ff', () => c.ellipse(14.5, 0, 1.6, 5.6, 0, 0, P * 2), 1.2); c.restore(); k.F('#ffd36a', () => k.star(-9, -11, 4, 3.6, 1.2), 1.1); },
  hourglass(c, k, col) { k.F('#d6efff', () => { c.moveTo(-8, -10); c.lineTo(8, -10); c.bezierCurveTo(8, -3, 2, -2, 2, 0); c.bezierCurveTo(2, 2, 8, 3, 8, 10); c.lineTo(-8, 10); c.bezierCurveTo(-8, 3, -2, 2, -2, 0); c.bezierCurveTo(-2, -2, -8, -3, -8, -10); });
    k.D(col, () => { c.moveTo(-6.6, 9.6); c.lineTo(6.6, 9.6); c.bezierCurveTo(6, 5.5, 1.5, 4.5, 0, 3.5); c.bezierCurveTo(-1.5, 4.5, -6, 5.5, -6.6, 9.6); c.moveTo(-4.5, -5); c.lineTo(4.5, -5); c.bezierCurveTo(3, -2.5, 1, -1.8, 0, -0.5); c.bezierCurveTo(-1, -1.8, -3, -2.5, -4.5, -5); c.moveTo(-0.5, 0); c.rect(-0.5, -0.5, 1, 5); });
    k.L(() => { c.moveTo(-10, -10); c.lineTo(-10, 10); c.moveTo(10, -10); c.lineTo(10, 10); }, 3.2); k.L(() => { c.moveTo(-10, -10); c.lineTo(-10, 10); c.moveTo(10, -10); c.lineTo(10, 10); }, 1.4, '#b07a3a');
    k.F('#d9a85a', () => k.rr(-12.5, -14.5, 25, 4.8, 1.6), 1.7); k.F('#d9a85a', () => k.rr(-12.5, 9.7, 25, 4.8, 1.6), 1.7); k.H(-5, -7, 0.9, 2, 0.4); },
  target(c, k, col) { k.F('#f4ead2', () => c.arc(-1, 1, 13, 0, P * 2)); k.F('#e8453c', () => c.arc(-1, 1, 9.6, 0, P * 2), 1.3); k.F('#f4ead2', () => c.arc(-1, 1, 6.2, 0, P * 2), 1.2); k.F('#e8453c', () => c.arc(-1, 1, 2.8, 0, P * 2), 1);
    k.L(() => { c.moveTo(-1, 1); c.lineTo(12, -12); }, 3.4); k.L(() => { c.moveTo(-1, 1); c.lineTo(12, -12); }, 1.6, '#c99a4b'); k.F(col, () => { c.moveTo(14.5, -14.5); c.lineTo(13.5, -7.5); c.lineTo(7.5, -13.5); c.closePath(); }, 1.3); },
  anvil(c, k, col) { k.F('#8794b4', () => { c.moveTo(-15, -7); c.lineTo(12, -7); c.bezierCurveTo(15, -7, 15.5, -4, 15, -3); c.lineTo(5, 0); c.lineTo(5, 5); c.lineTo(10, 11); c.lineTo(-10, 11); c.lineTo(-5, 5); c.lineTo(-5, 0); c.bezierCurveTo(-11, 0, -15, -2, -15, -7); });
    k.F(col, () => k.star(-4, -12.5, 4, 3.8, 1.2), 1); k.F('#ffd36a', () => k.star(5, -12.5, 4, 3, 1), 1); k.H(-8, -5, 0.9, 3, 1.57); },
  bag(c, k, col) { k.F('#b9844e', () => { c.moveTo(-4, -7); c.bezierCurveTo(-15, -1, -15, 13.5, 0, 13.5); c.bezierCurveTo(15, 13.5, 15, -1, 4, -7); c.closePath(); });
    k.F('#a0703f', () => { c.moveTo(-5, -7); c.lineTo(5, -7); c.lineTo(8.5, -13.5); c.lineTo(3, -11.5); c.lineTo(0, -14.5); c.lineTo(-3, -11.5); c.lineTo(-8.5, -13.5); c.closePath(); }, 1.6);
    k.L(() => { c.moveTo(-5.5, -7); c.lineTo(5.5, -7); }, 2.4, '#6d3f1c'); k.F(col, () => { c.moveTo(0, -1); c.lineTo(4.5, 4); c.lineTo(0, 9); c.lineTo(-4.5, 4); c.closePath(); }, 1.3); k.H(-7, 1, 1.3, 3, 0.3); },
  sun(c, k, col) { for (let i = 0; i < 8; i++) { const a = i * P / 4; k.F('#ffb02e', () => { c.moveTo(Math.cos(a - 0.26) * 9, Math.sin(a - 0.26) * 9); c.lineTo(Math.cos(a) * 15.5, Math.sin(a) * 15.5); c.lineTo(Math.cos(a + 0.26) * 9, Math.sin(a + 0.26) * 9); c.closePath(); }, 1.3); }
    k.F('#ffd84a', () => c.arc(0, 0, 9.5, 0, P * 2)); k.D(ICO_INK, () => { c.arc(-3.3, -1.5, 1.3, 0, P * 2); c.arc(3.3, -1.5, 1.3, 0, P * 2); }); k.L(() => c.arc(0, 1.5, 3.6, 0.3, P - 0.3), 1.4); k.D('#ff9a8a', () => { c.arc(-5.6, 2.4, 1.5, 0, P * 2); c.arc(5.6, 2.4, 1.5, 0, P * 2); }); },
  chalice(c, k, col) { k.F(GOLD, () => { c.moveTo(-11, -12); c.lineTo(11, -12); c.bezierCurveTo(11, -2, 6, 3, 2, 3); c.lineTo(2, 8); c.lineTo(7.5, 12.5); c.lineTo(-7.5, 12.5); c.lineTo(-2, 8); c.lineTo(-2, 3); c.bezierCurveTo(-6, 3, -11, -2, -11, -12); });
    k.F(col, () => c.arc(0, -4, 3.2, 0, P * 2), 1.3); k.D('#fff', () => c.arc(-1, -5, 1, 0, P * 2)); k.H(-7, -8, 1, 2.6, 0.2); },
  hand(c, k, col) { const fg = [[-10.5, -9, 4.2], [-5.6, -13.5, 4.4], [-0.6, -12.5, 4.4], [4.2, -9, 4]]; c.save(); c.translate(1, 1); c.save(); c.translate(-9, 5); c.rotate(-0.85); k.F(col, () => k.rr(-2.4, -11, 4.8, 12, 2.4), 1.8); c.restore();
    fg.forEach(([x, y, w]) => k.F(col, () => k.rr(x, y, w, 14, w / 2), 1.8)); k.F(col, () => { c.moveTo(-10.5, -1); c.lineTo(8.2, -1); c.lineTo(8.2, 6); c.bezierCurveTo(8.2, 12, 4, 14, -1, 14); c.bezierCurveTo(-7, 14, -10.5, 11, -10.5, 6); c.closePath(); });
    k.L(() => { c.moveTo(-6, 5); c.quadraticCurveTo(-1, 7, 4, 5); }, 1, icoShade(col, -0.4)); k.H(-6, -9, 0.9, 2.4, 0); c.restore(); },
  gauntlet(c, k, col) { const fg = [[-10, -8, 4.2], [-5.4, -12, 4.4], [-0.6, -11, 4.4], [4.2, -8, 4]]; fg.forEach(([x, y, w]) => k.F(col, () => k.rr(x, y, w, 12, 1.6), 1.8));
    k.F(col, () => { c.moveTo(-10.5, -1); c.lineTo(8.6, -1); c.lineTo(9, 7); c.lineTo(-11, 7); c.closePath(); }); k.F(icoShade(col, 0.25), () => k.rr(-11, -2.5, 20, 4.5, 1.5), 1.5);
    k.F(icoShade(col, -0.25), () => k.rr(-12, 6.5, 22, 8, 2)); k.D('#f2c14a', () => { c.arc(-7, 10.5, 1.4, 0, Math.PI * 2); c.arc(-1, 10.5, 1.4, 0, Math.PI * 2); c.arc(5, 10.5, 1.4, 0, Math.PI * 2); }); k.H(-7, -5, 0.8, 2, 0); },
  pearl(c, k, col) { k.F('#b48ad8', () => { c.moveTo(-15, 2); c.bezierCurveTo(-13, 14, 13, 14, 15, 2); c.bezierCurveTo(8, 7, -8, 7, -15, 2); }, 1.8); k.F(col, () => c.arc(0, -3, 8.5, 0, Math.PI * 2)); k.H(-3, -6.5, 2.2, 3.2); k.D('#fff', () => c.arc(4, -0.5, 1.1, 0, Math.PI * 2));
    k.F('#c9a4e8', () => { c.moveTo(-15, 2); c.bezierCurveTo(-8, 9, 8, 9, 15, 2); c.bezierCurveTo(13, 7, -13, 7, -15, 2); }, 1.4); },
  ruins(c, k, col) { const st = '#a9bfb2'; k.F(st, () => k.rr(-15, 9, 30, 5, 1)); k.F(st, () => c.rect(-11, -8, 7, 17)); k.F(st, () => { c.moveTo(5, 9); c.lineTo(5, -2); c.lineTo(8, -5); c.lineTo(12, -1); c.lineTo(12, 9); c.closePath(); });
    k.F('#c6d6cc', () => k.rr(-13.5, -13, 11, 5, 1), 1.6); k.L(() => { c.moveTo(-9, -6); c.lineTo(-9, 7); c.moveTo(-6.5, -6); c.lineTo(-6.5, 7); }, 1, '#6f8478'); k.D(col, () => { c.arc(-1, 11, 1.8, P, 0); c.arc(14, 11, 1.6, P, 0); }); },
});
const NAT = { owl:'#a8693a', golem:'#8f9bb3', key:GOLD, coin:'#f2c14a', bell:'#f2c14a', crown:'#f2c14a', chain:'#f2c14a', shield:'#f2c14a', tree:'#3fae5a', paw:'#ff9a3c', flame:'#ff6a2e', bolt:'#ffd23a', sprout:'#5ccf5a', heart:'#ff4a5a', snow:'#8fe0ff', candle:'#d9a85a' };
ICONS.nat = s => NAT[s];
})();
const ICO_BY = {
  RELICS: { amuleto:'amulet', pena:'feather', arco:'bow', manopla:'gauntlet', ampulheta:'hourglass', moeda:'coin', olho:'eye', presa:'fang', sino:'bell', grimorio:'book', escama:'scale', lasca:'comet', perola:'pearl', lagrima:'drop', concha:'shell', chifre:'horn', calice:'chalice', relogio:'hourglass', plumav:'feather', sentinela:'eye' },
  ENCH: { tregua:'moon', sentinela:'hourglass', atalaia:'eye', eternavig:'hourglass', raiz:'heart', memoria:'owl', toque:'wand', semente:'sprout', lacos:'chain', astros:'cloud', escudo:'shield', eco:'bell', saque:'bag', lua:'moon', pulso:'wand', coroa:'crown', bolsa:'bag', sangueant:'drop', chuva:'cloud', grimorio:'book', sonho:'moon', diario2:'scroll', onda:'wave', mare:'wave', folego:'swirl', reservatorio:'potion', vigilia:'eye', descarga:'bolt', eterna:'crown', rastro:'comet', pedra:'golem', l_halo:'sun', l_cura:'heart', l_santo:'sun', d_sombra:'ghost', d_sangue:'drop', d_alma:'skull', d_trono:'crown' },
  SPELLS: { fogo:'flame', raio:'bolt', gelo:'snow', cura:'heart', cadeia:'chain', vento:'swirl' },
  EXPS: { bosque:'mushroom', ruinas:'ruins', picos:'mountain', lago:'pearl' },
  ARSENAL: { dano:'arrow', cad:'orb', toque:'gauntlet', gelo:'snow', saque:'bag', muralha:'shield', altar:'chalice' },
  PACTS: { carne:'fang', furia:'flame', multidao:'skull', coroa:'crown' },
};
const icoOf = (list, d) => (ICO_BY[list] && ICO_BY[list][d.id]) || d.shape || d.icon || 'star';

const THUMB = {}; const ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV'];
// v191: melhoria de familiar mostra a miniatura 3D do próprio familiar (com selo do nível); de dupla mostra os dois
function upgThumb(b, u) {
  const ico = b.querySelector('.ico'); if (!ico) return;
  if ((u.kind === 'gen' || u.kind === 'look') && THUMB[u.gen]) { ico.innerHTML = `<img class="th" alt="" src="${THUMB[u.gen]}">` + (u.kind === 'gen' ? `<i class="tier">${ROMAN[+u.id.split('_').pop()] || ''}</i>` : '<i class="tier new">✦</i>'); ico.classList.add('thumb'); }
  else if (u.kind === 'pair' && u.gens && THUMB[u.gens[0]] && THUMB[u.gens[1]]) { ico.innerHTML = `<img class="th a" alt="" src="${THUMB[u.gens[0]]}"><img class="th b" alt="" src="${THUMB[u.gens[1]]}">`; ico.classList.add('thumb', 'pair'); }
  else if (ICO3D[upgIcon(u)]) ico3d(b, upgIcon(u));
}
// v242: sombreado em faixa nos ícones SVG (estilo do catálogo do Vander): cada forma com contorno ganha uma faixa escura embaixo à direita
const CEL = { n: 0, cx: document.createElement('canvas').getContext('2d'), cache: new Map(), NS: 'http://www.w3.org/2000/svg' };
function celCol(v) { const x = CEL.cx; x.fillStyle = '#000'; x.fillStyle = v; const h = x.fillStyle; if (h[0] !== '#') return null; const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
function celify(svg) {
  if (!svg || svg.dataset.cel) return svg; svg.dataset.cel = 1;
  const vb = (svg.getAttribute('viewBox') || '0 0 64 64').split(/[\s,]+/).map(Number), d = Math.max(vb[2], vb[3]) * 0.065, e = d * 0.4;
  svg.querySelectorAll('path,circle,ellipse,rect,polygon').forEach(E => {
    if (E.closest('clipPath,mask,defs,pattern') || E.getAttribute('class') || E.hasAttribute('opacity') || E.hasAttribute('transform')) return;
    const fa = E.getAttribute('fill'), st = E.getAttribute('stroke'); if (!fa || !st || st === 'none' || /url|none|currentColor/.test(fa)) return;
    const rgb = celCol(fa); if (!rgb || rgb[0] + rgb[1] + rgb[2] < 70) return;
    const id = 'cel' + (++CEL.n), sh = `rgb(${rgb.map(v => v * 0.6 | 0)})`, li = `rgb(${rgb.map(v => v + (255 - v) * 0.42 | 0)})`;
    const mk = (t, a) => { const n = document.createElementNS(CEL.NS, t); for (const k in a) n.setAttribute(k, a[k]); return n; };
    const cp = mk('clipPath', { id }); const c0 = E.cloneNode(); c0.removeAttribute('stroke'); cp.appendChild(c0);
    const g = mk('g', { 'clip-path': `url(#${id})`, 'pointer-events': 'none' });
    g.appendChild(mk('rect', { x: vb[0] - vb[2], y: vb[1] - vb[3], width: vb[2] * 3, height: vb[3] * 3, fill: li }));
    const sg = mk('g', { transform: `translate(${e} ${e})` }); const c1 = E.cloneNode(); c1.setAttribute('stroke', 'none'); sg.appendChild(c1); g.appendChild(sg);
    const sg2 = mk('g', { transform: `translate(${-d} ${-d})` }); const c2 = E.cloneNode(); c2.setAttribute('stroke', 'none'); c2.setAttribute('fill', sh); sg2.appendChild(c2);
    // a faixa escura é o que sobra da forma quando ela anda para cima e para a esquerda
    const m = mk('mask', { id: id + 'm' }); m.appendChild(mk('rect', { x: vb[0] - vb[2], y: vb[1] - vb[3], width: vb[2] * 3, height: vb[3] * 3, fill: '#fff' })); const c3 = E.cloneNode(); c3.setAttribute('stroke', 'none'); c3.setAttribute('fill', '#000'); const mg = mk('g', { transform: `translate(${-d} ${-d})` }); mg.appendChild(c3); m.appendChild(mg);
    const shg = mk('g', { mask: `url(#${id}m)` }); const c4 = E.cloneNode(); c4.setAttribute('stroke', 'none'); c4.setAttribute('fill', sh); shg.appendChild(c4); g.appendChild(shg);
    const o = E.cloneNode(); o.setAttribute('fill', 'none'); o.setAttribute('pointer-events', 'none');
    let defs = svg.querySelector(':scope > defs'); if (!defs) { defs = mk('defs', {}); svg.insertBefore(defs, svg.firstChild); } defs.appendChild(cp); defs.appendChild(m);
    E.after(g, o);
  });
  return svg;
}
function celStr(html) { let r = CEL.cache.get(html); if (r) return r; const t = document.createElement('template'); t.innerHTML = html.trim(); const sv = t.content.querySelector('svg'); if (sv) celify(sv); r = t.innerHTML; CEL.cache.set(html, r); return r; }
function celInner(inner, vb) { const r = celStr(`<svg viewBox="${vb}">${inner}</svg>`); return r.slice(r.indexOf('>') + 1, r.lastIndexOf('</svg>')); }
const ICO_OFF = document.createElement('canvas');
const IANIM = { spark:'iTwinkle', star:'iTwinkle', comet:'iDash', gem:'iFlip', coin:'iFlip', pearl:'iFlip', flame:'iFlick', candle:'iFlick', bell:'iSwing', amulet:'iSwing', key:'iTurn', banner:'iWave', heart:'iBeat', orb:'iBeat', drop:'iDrip', potion:'iSlosh', jar:'iSlosh', chalice:'iSlosh',
  paw:'iHop', mushroom:'iHop', golem:'iStomp', owl:'iTilt', bag:'iHop', chest:'iHop', ghost:'iFloat', balloon:'iFloat', cloud:'iFloat', feather:'iFloat', fish:'iSwim', wave:'iSwim', swirl:'iSpin', snow:'iSpin', sun:'iSpin', target:'iHit', telescope:'iTilt',
  sword:'iSlash', anvil:'iStomp', hand:'iTap', gauntlet:'iTap', wand:'iCast', arrow:'iShoot', bow:'iDraw', fang:'iChomp', horn:'iTilt', hourglass:'iTurnOver', bolt:'iZap', sprout:'iGrow', tree:'iGrow', mountain:'iGrow', ruins:'iShake', shell:'iGrow', scale:'iShimmer',
  book:'iRead', scroll:'iRead', map:'iRead', note:'iSing', moon:'iRock', crown:'iCrown', eye:'iBlink', skull:'iChatter', chain:'iShake', telescope2:'iTilt' };
function drawIcon(cv, shape, color, scale = 1) {
  cv.classList.add('ia'); cv.style.setProperty('--ia', IANIM[shape] || 'iBeat');
  const d = Math.min(window.devicePixelRatio || 1, 2) * scale; cv.width = 34 * d; cv.height = 34 * d;
  const c = cv.getContext('2d'); color = /^#[0-9a-f]{6}$/i.test(color) ? color : '#b59cff';
  // brilho suave atrás do ícone
  c.save(); c.scale(d, d); c.translate(17, 17); const hg = c.createRadialGradient(0, 0, 2, 0, 0, 17); hg.addColorStop(0, color + '50'); hg.addColorStop(1, color + '00'); c.fillStyle = hg; c.fillRect(-17, -17, 34, 34); c.restore();
  const o = ICO_OFF; o.width = cv.width; o.height = cv.height; const k = o.getContext('2d'); k.scale(d, d); k.translate(17, 16.2); k.scale(0.92, 0.92);
  const f = ICONS.S[shape] || ICONS.S.star; f(k, ICONS.mk(k), ICONS.nat(shape) || color);
  c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 1.2 * d; c.shadowOffsetY = 1.6 * d; c.drawImage(o, 0, 0); c.restore();
}

function makeItem(shape, color, withOwn) {
  const b = document.createElement('button'); b.className = 'item'; b.type = 'button';
  b.innerHTML = `<span class="ico"><canvas></canvas></span><span><span class="nm"></span><br><span class="ds"></span></span><span class="rt">${withOwn ? '<span class="own"></span><br>' : ''}<span class="cost">${curSvg('mana')}<span class="cq"></span><span class="cv"></span></span></span>`;
  drawIcon(b.querySelector('canvas'), shape, color); return b;
}
// v69: preço com o ícone da moeda (mana ou fragmentos), igual ao da barra de cima
function curSvg(k) { const el = document.querySelector(k === 'mana' ? '.chip.mana svg' : k === 'rune' ? '.chip.rune svg' : '.chip.shard svg'); return el ? el.outerHTML.replace('class="ic"', 'class="cur"') : ''; }
// v238: preço com ícone para botões montados em texto: "Ler" + ícone + valor
const priceH = (k, v) => `<span class="pz pz-${k}">${curSvg(k)}<span>${fmt(v)}</span></span>`;
function setCost(b, txt, q) { const c = b.querySelector('.cost'), v = c.querySelector('.cv'), cq = c.querySelector('.cq'); if (v.textContent !== txt) v.textContent = txt; if (cq && cq.textContent !== (q || '')) cq.textContent = q || ''; c.hidden = !txt; }
function shardBtn(b, txt) { if (b.dataset.k === txt) return; b.dataset.k = txt; const i = txt.indexOf('◆ '); if (i < 0) { b.textContent = txt; return; } b.innerHTML = (i ? `<span>${txt.slice(0, i).trim()}</span>` : '') + curSvg('shard') + `<span>${txt.slice(i + 2)}</span>`; }

/* ================= FAMILIARES ================= */
let buyQty = 1;
const famEls = {};
GENS.forEach(g => { const b = makeItem(g.shape, g.color, true); b.querySelector('.ds').innerHTML = '<span class="dtx"></span><span class="drate"></span>'; b.addEventListener('click', () => buyGen(g)); $('famList').appendChild(b); famEls[g.id] = b; });
// v165: animações de interface: cartão pula e brilha na compra, faíscas DOM, "+N" subindo, melhoria comprada voa e some, abas entram deslizando
// v231 (pedido do Vander): opções de desempenho. q = qualidade (alta/media/leve), calm = menos animações na tela, fps30 = limita a 30 quadros por segundo
const GFX = (() => { const d = { q: 'alta', calm: false, fps30: false, auto: true }; try { Object.assign(d, JSON.parse(localStorage.getItem('torre-gfx') || '{}')); } catch (e) {} if (!['alta', 'media', 'leve'].includes(d.q)) d.q = 'alta'; return d; })();
const FOREST_OUTL = [];
// v269: contorno preto só no que está perto. Dentro da muralha sempre tem contorno; fora dela, o que fica mais longe que o
// ponto que a câmera olha perde o contorno (de longe ele nem aparece, e cada contorno é um desenho a mais).
const HULLS = { list: [], t: 99, scan: 99, keepR: 50, v: null };
function hullTick(dt) {
  if ((HULLS.t += dt) < 0.25) return; HULLS.t = 0;
  if ((HULLS.scan += 0.25) >= 2) { HULLS.scan = 0; HULLS.list.length = 0; scene.traverse(o => { if (o.userData.isHull) HULLS.list.push(o); }); }
  const v = HULLS.v || (HULLS.v = new THREE.Vector3()), cam = camera.position, far = cam.distanceTo(_lookA) + 6, leve = GFX.q === 'leve';
  for (const h of HULLS.list) {
    if (h.userData.forest && leve) { h.visible = false; continue; }
    if (h.userData.sempre) { h.visible = true; continue; } // carroças do Reino Vivo: poucas e de tocar, com contorno em qualquer distância
    const g = h.geometry; let r;
    if (h.isInstancedMesh) { const bs = g.boundingSphere; if (!bs || bs.radius < 3) { h.visible = true; continue; } v.copy(bs.center); r = bs.radius; } // floresta: uma esfera por fatia, já no mundo
    else { if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere; v.copy(bs.center).applyMatrix4(h.matrixWorld); r = bs.radius * h.matrixWorld.getMaxScaleOnAxis(); }
    h.visible = Math.hypot(v.x, v.z) < HULLS.keepR || v.distanceTo(cam) - r * 0.5 < far;
  }
}
// v269: nitidez automática. Mede os quadros por segundo de verdade; se ficar abaixo de 50 (25 no limite de 30), baixa a
// nitidez um degrau (2,5 → 2 → 1,5 → 1; só as qualidades Média e Leve vão a 0,75). Se sobrar folga por um bom tempo, sobe de novo, mas
// não insiste num degrau que já pesou duas vezes. O degrau fica guardado para a próxima abertura. Desligável nas configurações.
const AUTOQ = { pr: 0, n: 0, t: 0, slow: 0, fast: 0, caiu: {} };
try { AUTOQ.pr = +localStorage.getItem('torre-nitidez') || 0; } catch (e) {}
function autoQMuda(pr) { AUTOQ.pr = pr; renderer.setPixelRatio(gfxPR()); resize(); try { localStorage.setItem('torre-nitidez', pr); } catch (e) {} }
function autoQTick(rawDt) {
  if (!GFX.auto || document.hidden || OPEN.on || (typeof coverOpen === 'function' && coverOpen()) || rawDt > 0.25) { AUTOQ.n = 0; AUTOQ.t = 0; return; }
  AUTOQ.n++; AUTOQ.t += rawDt; if (AUTOQ.t < 3) return;
  const fps = AUTOQ.n / AUTOQ.t, low = GFX.fps30 ? 25 : 50, hi = GFX.fps30 ? 29 : 58; AUTOQ.n = 0; AUTOQ.t = 0;
  const cur = renderer.getPixelRatio(), steps = (GFX.q === 'alta' ? [2.5, 2, 1.5, 1] : [1, 0.75]).filter(x => x <= gfxPRmax() + 1e-6);
  if (fps < low) { AUTOQ.fast = 0; if (++AUTOQ.slow >= 2) { AUTOQ.slow = 0; const nx = steps.find(x => x < cur - 1e-6); if (nx) { AUTOQ.caiu[cur] = (AUTOQ.caiu[cur] || 0) + 1; autoQMuda(nx); } } }
  else if (fps > hi && AUTOQ.pr) { AUTOQ.slow = 0; if (++AUTOQ.fast >= 10) { AUTOQ.fast = 0; const up = steps.slice().reverse().find(x => x > cur + 1e-6); const vai = up && up < gfxPRmax() - 1e-6 ? up : 0; if ((AUTOQ.caiu[vai || gfxPRmax()] || 0) < 2) autoQMuda(vai); } }
  else { AUTOQ.slow = 0; AUTOQ.fast = 0; }
}
// v295 (pedido do Vander: jogo bem nítido): na Alta, o celular desenha até 2,5 pontos por pixel (era 1,5) e a tela comum de PC desenha 1,5 vez maior e reduz, o que alisa as linhas
const gfxPRmax = () => { const r = window.devicePixelRatio || 1; return GFX.q === 'alta' ? Math.min(Math.max(r, 1.5), 2.5) : GFX.q === 'media' ? Math.min(r, 1) : Math.min(r, 0.75); };
// v269: com "Ajustar sozinho" ligado, a nitidez pode ter baixado (AUTOQ.pr) porque o aparelho estava lento
const gfxPR = () => GFX.auto && AUTOQ.pr ? Math.min(gfxPRmax(), AUTOQ.pr) : gfxPRmax();
function gfxApply(save) {
  document.body.classList.toggle('calm', !!GFX.calm); FOREST_OUTL.forEach(o => { o.userData.forest = true; o.visible = GFX.q !== 'leve'; }); HULLS.t = 99;
  document.body.classList.toggle('gq-media', GFX.q === 'media'); document.body.classList.toggle('gq-leve', GFX.q === 'leve'); // v269: sem desfoque atrás dos painéis
  if (!GFX.auto || save) { AUTOQ.pr = 0; AUTOQ.caiu = {}; try { localStorage.removeItem('torre-nitidez'); } catch (e) {} }
  if (typeof renderer !== 'undefined' && renderer) { renderer.setPixelRatio(gfxPR()); resize(); }
  if (save) try { localStorage.setItem('torre-gfx', JSON.stringify(GFX)); } catch (e) {}
  document.querySelectorAll('[data-gq]').forEach(b => b.setAttribute('aria-pressed', b.dataset.gq === GFX.q)); if ($('cfgCalm')) { $('cfgCalm').checked = !!GFX.calm; $('cfgFps').checked = !!GFX.fps30; if ($('cfgAuto')) $('cfgAuto').checked = !!GFX.auto; }
  if ($('gfxNote')) $('gfxNote').textContent = GFX.q === 'alta' ? 'Tudo ligado, imagem mais nítida.' : GFX.q === 'media' ? 'Imagem um pouco menos nítida e sem balões, dragão, moinhos e fumaça ao longe.' : 'O mais leve: imagem simples, sem enfeites ao longe, sem cachoeira e com árvores sem contorno. Ao abrir o jogo de novo ele também desliga a suavização das bordas.';
}
const reducedMo = () => GFX.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
function juice(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(el._jt); el._jt = setTimeout(() => el.classList.remove(cls), 800); }
function domBurst(el, color, n = 10) {
  if (reducedMo() || document.hidden) return; const r = el.getBoundingClientRect(); if (!r.width) return; const L = $('flyLayer'), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < n; i++) { const s = document.createElement('i'); s.className = 'dspark'; s.style.background = color; L.appendChild(s); const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * Math.max(60, r.width * 0.45);
    s.animate([{ transform: `translate(${cx}px, ${cy}px) scale(1)`, opacity: 1 }, { transform: `translate(${cx + Math.cos(a) * d}px, ${cy + Math.sin(a) * d * 0.6}px) scale(.2)`, opacity: 0 }], { duration: 500 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => s.remove(); }
}
function domPop(el, txt, color) {
  if (reducedMo()) return; const r = el.getBoundingClientRect(); if (!r.width) return; const s = document.createElement('b'); s.className = 'dpop'; s.textContent = txt; s.style.color = color; $('flyLayer').appendChild(s);
  const x = r.right - 60, y = r.top + 10; s.animate([{ transform: `translate(${x}px, ${y}px) scale(.6)`, opacity: 0 }, { transform: `translate(${x}px, ${y - 18}px) scale(1.15)`, opacity: 1, offset: 0.25 }, { transform: `translate(${x}px, ${y - 46}px) scale(1)`, opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => s.remove();
}
function ghostFly(el) { // cópia do cartão da melhoria encolhe e sobe brilhando
  if (reducedMo()) return; const r = el.getBoundingClientRect(); if (!r.width) return; const g = el.cloneNode(true); g.removeAttribute('id'); g.classList.add('ghostc'); g.style.width = r.width + 'px'; g.style.height = r.height + 'px'; $('flyLayer').appendChild(g);
  g.animate([{ transform: `translate(${r.left}px, ${r.top}px) scale(1)`, opacity: 1, filter: 'brightness(1)' }, { transform: `translate(${r.left}px, ${r.top - 10}px) scale(1.04)`, opacity: 1, filter: 'brightness(1.8)', offset: 0.25 }, { transform: `translate(${r.left + r.width * 0.3}px, ${r.top - 60}px) scale(.4)`, opacity: 0, filter: 'brightness(2)' }], { duration: 650, easing: 'cubic-bezier(.4,0,.6,1)' }).onfinish = () => g.remove();
}
function buyGen(g) {
  if (!castleOk(g.id)) return; const n = Math.min(famCap() - S.gens[g.id], buyQty === 'max' ? maxAfford(g) : buyQty); if (n <= 0) return;
  const c = costOf(g, n); if (c > S.mana + 1e-9) return;
  const first = S.gens[g.id] === 0;
  S.mana -= c; S.gens[g.id] += n; dailyAdd('buy', n); renderShop(true); SND.play('invocacao', first); if (THREEOK) summon(g, first);
  { const el = famEls[g.id]; if (el) { juice(el, 'buy'); domBurst(el, g.color, 8); domPop(el, `+${n}`, g.color); } }
}
$('buyAll').addEventListener('click', buyAll);
$('giftBtn').addEventListener('click', () => giftOpen()); 
$('awayTake').addEventListener('click', awayCollect); $('awayView').addEventListener('pointerdown', e => e.stopPropagation()); $('giftTake').addEventListener('click', giftTake);
$('giftClose').addEventListener('click', () => { $('giftView').hidden = true; giftCheck(); });
$('giftView').addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === $('giftView')) { $('giftView').hidden = true; giftCheck(); } });
// v147: Autocompra. Familiares: libera no Círculo Estelar 6 ou depois do 1º Despertar. Melhorias: Círculo Estelar 10 ou 2 Despertares
const autoGenOk = () => enchLvl('autofam') > 0, autoUpgOk = () => enchLvl('autoupg') > 0; // v238: só pela Árvore Rúnica
const AUTO = { t: 0, sum: 0, n: 0, shown: null };
function autoTick(dt) {
  AUTO.t += dt; if (AUTO.t < (enchLvl('pressa') ? 0.3 : 0.6)) return; AUTO.t = 0; if (booted && marcoReady() && !S.marcoTold) { S.marcoTold = 1; toast(`Você já tem runas para o Marco ${marco() + 1} da Árvore Rúnica! Desperte para abri-lo.`, 7000, ['crown', '#ffd36a']); }
  if (booted) ceuAvisa();
  const sig = (autoGenOk() ? 'g' : '') + (autoUpgOk() ? 'u' : '');
  if (sig !== AUTO.shown) { const old = AUTO.shown; AUTO.shown = sig; $('autoGen').hidden = !autoGenOk(); $('autoUpg').hidden = !autoUpgOk(); }
  $('autoGen').setAttribute('aria-pressed', !!S.auto.gen); $('autoUpg').setAttribute('aria-pressed', !!S.auto.upg);
  // v260: Jardineiro Rúnico colhe o jardim e o Balde Encantado joga a moeda no poço
  if (enchLvl('jardineiro') && S.garden && gardenReadyN() > 0) { for (let i = 0; i < gardenSlots(); i++) gardenHarvest(i, true); GARV.sig = ''; }
  if (enchLvl('balde') && S.well && WELL.g && WELL.g.visible && WELL.ct < 0 && wellReady()) wellThrow(true);
  let bought = false;
  if (S.auto.upg && autoUpgOk()) { const L = buyAllPlan(); if (L.length) { const u = L[0]; S.mana -= u.cost; upgSet(u.id); if (u.kind === 'look' && typeof onLook === 'function') onLook(u.gen); bought = true; floatText('Auto: ' + u.name, W / 2, 70, '#ffd36a'); } }
  if (S.auto.gen && autoGenOk()) {
    let best = null, bv = 0;
    if (castleAuto()) bought = true;
    GENS.forEach((g, gi) => { if (!genOpen(gi)) return; const c = costOf(g, 1); if (c > S.mana) return; const v = genRate(g) / c; if (v > bv) { bv = v; best = g; } });
    if (best) { const n = Math.max(1, Math.min(10, maxAfford(best))), c = costOf(best, n), first = S.gens[best.id] === 0; S.mana -= c; S.gens[best.id] += n; dailyAdd('buy', n); bought = true;
      if (THREEOK && (first || performance.now() - AUTO.sum > 2500)) { AUTO.sum = performance.now(); summon(best, first); SND.play('invocacao', first); } }
  }
  if (bought) renderShop(true);
}
$('autoGen').addEventListener('click', () => { S.auto.gen = !S.auto.gen; $('autoGen').setAttribute('aria-pressed', S.auto.gen); });
$('autoUpg').addEventListener('click', () => { S.auto.upg = !S.auto.upg; $('autoUpg').setAttribute('aria-pressed', S.auto.upg); });
$('petFeed').addEventListener('click', () => { petFeed(); renderPet(); });
function petSeg(md) { if (md === 'gar' || md === 'exp') cardOpen('lib', md); else if (md === true || md === 'wr') cardOpen('cos', 'mage'); }
$('garAll').addEventListener('click', () => gardenHarvestAll());
$('petPetBtn').addEventListener('click', () => { petPoke(); renderPet(); });
$('petNameIn').addEventListener('input', e => { S.pet.name = e.target.value.replace(/[<>]/g, '').trim().slice(0, 16); _petSig = ''; renderPet(); });
$('petNameIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); });
document.querySelectorAll('.qty button[data-q]').forEach(b => b.addEventListener('click', () => {
  buyQty = b.dataset.q === 'max' ? 'max' : +b.dataset.q;
  document.querySelectorAll('.qty button[data-q]').forEach(x => x.setAttribute('aria-pressed', x === b)); renderShop();
}));

/* ================= FEITIÇOS ================= */
function buyUpg(u) {
  if (has(u.id) || S.mana < u.cost || !u.req(S)) return;
  { const el = document.querySelector(`#upgList [data-id="${u.id}"], [data-id="${u.id}"]`); if (el) { domBurst(el, u.color || '#ffd36a', 14); ghostFly(el); } }
  S.mana -= u.cost; upgSet(u.id); renderShop(true); SND.play('melhoria'); upgFx(u); if (u.kind === 'look' && typeof onLook === 'function') onLook(u.gen); 
}
// v139: Comprar tudo — compra das mais baratas para as mais caras enquanto a mana der
function buyAllPlan(av) { let m = S.mana; const out = []; for (const u of av || UPGRADES.filter(u => !has(u.id) && u.req(S)).sort((a, b) => a.cost - b.cost)) { if (u.cost > m) break; m -= u.cost; out.push(u); } return out; }
function buyAll() {
  const L = buyAllPlan(); if (!L.length) return;
  for (const u of L) { S.mana -= u.cost; upgSet(u.id); if (u.kind === 'look' && typeof onLook === 'function') onLook(u.gen); }
  { const el = $('buyAll'); domBurst(el, '#ffd36a', 18); juice(el, 'buy'); }
  renderShop(true); SND.play('melhoria'); upgFx(L[L.length - 1]); 
}
const knownUnlocks = new Set();
function upgVisibleLocked(u) {
  if (u.vis) return u.vis(S); // v263: melhorias de Círculo, conquistas, treinos e raposa
  if (u.pack) return enchLvl(u.pack) > 0 && (u.kind !== 'gen' || S.gens[u.gen] >= 10) && (u.kind !== 'pair' || u.gens.every(id => S.gens[id] > 0)) && (u.kind === 'gen' || u.kind === 'pair' || hordesOpen()); // v250: pacotes da árvore
  if (u.path) return S.path === u.path;
  if (u.kind === 'gen') { const gi = GENS.findIndex(g => g.id === u.gen); return unlockedGen(gi) && S.gens[u.gen] >= u.n_prev; }
  if (u.kind === 'pair') return u.gens.every(id => unlockedGen(GENS.findIndex(g => g.id === id)));
  if (u.kind === 'dmg' || u.kind === 'bossdmg') return hordesOpen();
  if (u.kind === 'chain') return spellLvl('cadeia') > 0;
  if (u.kind === 'spellup') return spellLvl(u.spell) > 0;
  if (u.kind === 'look') return S.gens[u.gen] >= 5;
  if (u.kind === 'armorclick') return (S.trolls || 0) > 0;
  if (u.kind === 'sinf') return (S.sinfonias || 0) > 0;
  if (u.kind === 'carga') return (S.cargas || 0) > 0;
  if (u.kind === 'ritmo') return (S.compassos || 0) > 0;
  if (u.kind === 'rajada') return (S.rajadas || 0) > 0;
  if (u.kind === 'serie') return (S.serie || 0) > 0;
  if (u.kind === 'afin') return (S.afinidade || 0) > 0;
  if (u.kind === 'trans') return (S.transbordos || 0) > 0;
  if (u.kind === 'cent') return (S.centelhas || 0) > 0;
  if (u.kind === 'foco') return (S.focoMax || 0) > 0;
  if (u.kind === 'fervor') return (S.erupcoes || 0) > 0;
  if (u.kind === 'pet') return ((S.pet && S.pet.fed) || 0) > 0;
  if (u.kind === 'exp') return ((S.pet && S.pet.trips) || 0) > 0;
  if (u.kind === 'gar') return ((S.garden && S.garden.harv) || 0) > 0;
  if (u.kind === 'fish') return Object.values(S.fish || {}).some(n => n > 0);
  if (u.kind === 'fly') return (S.flies || 0) > 0;
  if (u.kind === 'storm') return (S.bolts || 0) > 0;
  if (u.kind === 'xmas') return (S.xmasTotal || 0) > 0;
  if (u.kind === 'chest') return ((S.chests && S.chests.n) || 0) > 0;
  if (u.kind === 'bal') return (S.balloons || 0) > 0;
  if (u.kind === 'well') return ((S.well && S.well.n) || 0) > 0;
  if (u.kind === 'forja') return (S.forja || 0) > 0;
  if (u.kind === 'duel') return (S.duels || 0) > 0;
  if (u.kind === 'fus') return ((S.fus && S.fus.n) || 0) > 0;
  if (u.kind === 'ley') return (S.leys || 0) > 0;
  if (u.kind === 'meteo') return (S.meteors || 0) + (S.craters || 0) > 0;
  if (u.kind === 'cofre') return ((S.cofre && S.cofre.n) || 0) > 0;
  if (u.kind === 'rift') return (S.rifts || 0) + (S.wisps || 0) > 0;
  if (u.kind === 'alq') return ((S.alq && S.alq.brews) || 0) > 0;
  if (u.kind === 'eco') return (S.ecos || 0) > 0;
  if (u.kind === 'contr') return ((S.contr && S.contr.done) || 0) > 0;
  if (u.kind === 'lib') return ((S.res && S.res.done) || 0) > 0;
  if (u.kind === 'cst') return (S.constTotal || 0) > 0;
  if (u.kind === 'vigil') return enchLvl('vigilia') > 0;
  if (u.kind === 'combo') return (S.bestCombo || 0) >= 25;
  if (u.kind === 'wave') return enchLvl('onda') > 0;
  if (u.kind === 'disc') return enchLvl('descarga') > 0;
  if (u.kind === 'gosma') return (S.gosmas || 0) > 0;
  return true;
}
// para os níveis de familiar, só mostrar o próximo nível selado
GENS.forEach(g => TIERS.forEach((t, ti) => { UPGRADES.find(u => u.id === `${g.id}_${ti}`).n_prev = ti === 0 ? 1 : TIERS[ti-1].n; }));
UPGRADES.forEach(u => { if (u.path) UPATH[u.id] = u.path; });

let _pathNoted = false;
let _upgById = null; // desempenho (v268): busca de melhoria por id sem percorrer a lista toda
function renderShop(force) {
  // familiares
  GENS.forEach((g, gi) => {
    const b = famEls[g.id]; const un = unlockedGen(gi);
    b.hidden = !un && !(gi > 0 && unlockedGen(gi - 1));
    // v295 (pedido do Vander): aparecem os que já são seus e o próximo a comprar (com o preço); os depois dele são segredo
    const ve = S.gens[g.id] > 0 || gi === GENS.findIndex(x => !(S.gens[x.id] > 0));
    b.classList.toggle('locked', !un); b.classList.toggle('segredo', !ve);
    if (ve) b.removeAttribute('aria-label'); else b.setAttribute('aria-label', 'Familiar ainda em segredo');
    const cheio = S.gens[g.id] >= famCap(), n = Math.max(1, Math.min(famCap() - S.gens[g.id], buyQty === 'max' ? Math.max(1, maxAfford(g)) : buyQty)); const c = costOf(g, n);
    b.querySelector('.nm').textContent = ve ? g.name : '???';
    b.querySelector('.dtx').textContent = ve ? g.desc : '';
    b.querySelector('.drate').textContent = ve ? `${fmt(genRate(g))} mana/s cada` : '';
    b.querySelector('.own').textContent = S.gens[g.id];
    const cw = ve && !castleOk(g.id); b.classList.toggle('cwall', cw); // v259: descoberto, mas a casa dele fica fora da muralha
    if (cw) { const t = `Precisa da Expansão ${GEN_CASTLE[g.id]}`; if (b.querySelector('.drate').textContent !== t) b.querySelector('.drate').textContent = t; }
    setCost(b, ve ? fmt(c) : '', ve && n > 1 ? `×${n}` : '');
    if (cheio && !cw) b.querySelector('.drate').textContent = `Limite do desafio: ${DES_FAM}`; // v289: Poucos Amigos
    b.disabled = !un || cw || cheio || c > S.mana; b.classList.toggle('cant', cw || cheio || c > S.mana);
  });
  // feitiços disponíveis
  const avail = UPGRADES.filter(u => !has(u.id) && u.req(S)).sort((a, b) => a.cost - b.cost);
  for (const u of avail) if (!knownUnlocks.has(u.id)) { knownUnlocks.add(u.id); }
  const locked = UPGRADES.filter(u => !has(u.id) && !u.req(S) && upgVisibleLocked(u)).sort((a, b) => a.cost - b.cost).slice(0, 6);
  const sig = avail.map(u => u.id).join(',') + '|' + locked.map(u => u.id).join(',') + '|' + fi(); // v263: o preço muda a cada Círculo
  const list = $('upgList');
  if (force || sig !== list.dataset.sig) {
    list.dataset.sig = sig; list.innerHTML = '';
    if (!avail.length) list.innerHTML = '<div class="empty">Nenhuma melhoria liberada agora. Veja abaixo o que falta para liberar as próximas.</div>';
    avail.forEach(u => {
      const b = makeItem(upgIcon(u), u.color || KIND_COL[u.kind] || (u.kind === 'click' || u.kind === 'swarm' ? '#f2b45a' : (u.kind === 'dmg' || u.kind === 'bossdmg') ? '#ff7a9c' : '#b59cff'), false); upgThumb(b, u);
      b.dataset.id = u.id; b.querySelector('.nm').textContent = u.name; b.querySelector('.ds').textContent = u.desc; setCost(b, fmt(u.cost));
      if (u.kind === 'look') { b.classList.add('special'); const tg = document.createElement('span'); tg.className = 'tag'; tg.textContent = 'Novo visual'; b.querySelector('.nm').after(tg); }
      if (u.pack) { b.classList.add('rpack'); const tg = document.createElement('span'); tg.className = 'tag rtag'; tg.textContent = 'Pacote rúnico'; b.querySelector('.nm').after(tg); }
      b.addEventListener('click', () => buyUpg(u)); list.appendChild(b);
    });
    // selados
    const ll = $('lockList'); ll.innerHTML = '';
    if (!locked.length) ll.innerHTML = '<div class="empty">Nada bloqueado à vista por enquanto.</div>';
    locked.forEach(u => {
      const b = makeItem(upgIcon(u), '#7a84b0', false); upgThumb(b, u); b.querySelector('.ico').insertAdjacentHTML('beforeend', '<i class="lock"></i>'); b.classList.add('sealed'); b.disabled = true; b.classList.add('static');
      b.querySelector('.nm').textContent = u.name + (u.kind === 'look' ? ' (novo visual)' : ''); b.querySelector('.ds').innerHTML = `<span class="req"></span>`; b.querySelector('.req').textContent = 'Para liberar: ' + u.reqText;
      setCost(b, fmt(u.cost)); ll.appendChild(b);
    });
  }
  let any = false;
  if (!_upgById) _upgById = new Map(UPGRADES.map(x => [x.id, x]));
  list.querySelectorAll('.item').forEach(b => { const u = _upgById.get(b.dataset.id); const c = u.cost, ok = S.mana >= c; setCost(b, fmt(c)); b.disabled = !ok; b.classList.toggle('cant', !ok); any = any || ok; });
  { const n = any ? buyAllPlan(avail).length : 0, ba = $('buyAll'); ba.hidden = !avail.length; ba.disabled = !n; $('buyAllN').textContent = n > 1 ? `(${n})` : ''; }
  $('upgDot').dataset.u = any ? '1' : ''; $('upgDot').hidden = !any;
  { const pn = pathOpen() && !S.path; if (pn) { $('upgDot').hidden = false; } if (pn && !_pathNoted) { _pathNoted = true; } renderPath(); }
  renderArsenal();
}

/* ================= ARSENAL & RELÍQUIAS ================= */
const armEls = {}, pactEls = {};
function makeArm(def, isPact) {
  const el = document.createElement('div'); el.className = 'arm' + (isPact ? ' pact' : '');
  // placa colorida com o desenho e o nível; ao lado, nome, o que faz, os números (agora e no próximo nível) e o botão
  el.dataset.k = def.id; el.innerHTML = `<div class="plc"><span class="ico"><canvas></canvas></span><span class="lv"></span><div class="seg"></div></div><div class="cx"><div class="nm"></div><div class="ds"></div><div class="nums"></div><div class="act">${isPact ? '<button type="button" class="minus" aria-label="Desfazer um nível">−</button>' : ''}<button type="button" class="buy"></button></div></div>`;
  drawIcon(el.querySelector('canvas'), icoOf(isPact ? 'PACTS' : 'ARSENAL', def), def.color);
  el.querySelector('.nm').textContent = def.name; el.querySelector('.ds').textContent = def.txt;
  const seg = el.querySelector('.seg'); if (def.max === Infinity) { seg.remove(); return el; }
  if (def.max > 10) { seg.classList.add('cheia'); seg.appendChild(document.createElement('i')); return el; } // muitos níveis: uma barra só que enche
  seg.style.gridTemplateColumns = `repeat(${def.max}, 1fr)`;
  for (let i = 0; i < def.max; i++) seg.appendChild(document.createElement('i'));
  return el;
}
/* números do item: [nome, agora, no próximo nível, tipo]. Sem "agora" (ainda não comprado) ou sem "próximo" (nível máximo) aparece um valor só */
const SETA_NUM = '<svg viewBox="0 0 16 12" aria-label="passa para"><path d="M1 4.2h7V1l7 5-7 5V7.8H1Z"/></svg>';
function armNums(el, linhas) {
  const curto = (a, b) => { const i = a.indexOf(' '); return i > 0 && b.endsWith(a.slice(i)) ? a.slice(0, i) : a; }; // mesma unidade dos dois lados: escreve uma vez só
  const h = linhas.map(([nome, a, b, tipo]) => `<p class="${tipo || ''}"><span>${nome}</span><b>${a && b && a !== b ? `${curto(a, b)}${SETA_NUM}<em>${b}</em>` : a || `<em>${b}</em>`}</b></p>`).join('');
  if (el._nums !== h) { el._nums = h; el.querySelector('.nums').innerHTML = h; }
}
const ARM_NUM = { dano: 'Dano', cad: 'Tiros e dano', toque: 'Dano', gelo: 'Lentidão', saque: 'Fragmentos', muralha: 'Vida do escudo', altar: 'Mana' };
// cada nível de dificuldade tem um lado ruim e um prêmio
const PACT_NUM = {
  carne: [['Vida deles', l => `+${fmtPct(0.4 * l)}`], ['Fragmentos', l => `+${fmtPct(0.35 * l)}`]],
  furia: [['Dano deles', l => `+${fmtPct(0.35 * l)}`], ['Fragmentos', l => `+${fmtPct(0.3 * l)}`]],
  multidao: [['Inimigos', l => `+${2 * l}`], ['Achar relíquia', l => `+${fmtPct(0.005 * l)}`]],
  coroa: [['Vida do chefe', l => `+${fmtPct(0.6 * l)}`], ['Relíquia lendária', l => fmtPct(0.08 + 0.04 * l)]],
};
ARSENAL.forEach(a => { const el = makeArm(a, false); el.querySelector('.buy').addEventListener('click', () => buyArm(a)); $('armList').appendChild(el); armEls[a.id] = el; });
PACTS.forEach(a => { const el = makeArm(a, true); el.querySelector('.buy').addEventListener('click', () => buyPact(a)); el.querySelector('.minus').addEventListener('click', () => dropPact(a)); $('pactList').appendChild(el); pactEls[a.id] = el; });
const armCost = a => Math.ceil(a.base * Math.pow(a.grow, armLvl(a.id)));
const pactLvl = id => (S.pacts && S.pacts[id]) || 0;
const pactPaid = id => (S.pacts && S.pacts['_' + id]) || 0;
const pactCost = a => Math.ceil(a.base * Math.pow(a.grow, pactPaid(a.id)));
function buyArm(a) {
  if (armLvl(a.id) >= a.max) return; const c = armCost(a); if (S.shards < c) return;
  S.shards -= c; S.arsenal[a.id] = armLvl(a.id) + 1; renderArsenal(); SND.play('compra');
}
function pactsLocked() { return typeof H_ !== 'undefined' && H_.active; }
function buyPact(a) {
  if (pactsLocked() || pactLvl(a.id) >= a.max) return;
  const free = pactPaid(a.id) > pactLvl(a.id); // nível já pago antes, refazer é grátis
  const c = free ? 0 : pactCost(a); if (S.shards < c) return;
  S.shards -= c; S.pacts[a.id] = pactLvl(a.id) + 1; if (!free) S.pacts['_' + a.id] = pactPaid(a.id) + 1; renderArsenal(); SND.play('compra');
}
function dropPact(a) { if (pactsLocked() || pactLvl(a.id) <= 0) return; S.pacts[a.id] = pactLvl(a.id) - 1; renderArsenal(); }
function paintArm(el, lv, max, costTxt, canBuy) {
  const nv = el.querySelector('.lv'), tx = `Nível ${lv}`; if (nv.textContent !== tx) nv.textContent = tx; el.classList.toggle('novo', !lv);
  const b = el.querySelector('.buy'); shardBtn(b, lv >= max ? 'Máximo' : costTxt); b.disabled = !canBuy || lv >= max; b.classList.toggle('selo', lv >= max);
  const ch = el.querySelector('.seg.cheia i'); if (ch) ch.style.width = lv / max * 100 + '%'; else el.querySelectorAll('.seg i').forEach((c, i) => c.classList.toggle('on', i < lv));
}
function renderArsenal() {
  const open = hordesOpen(); renderSpells();
  ARSENAL.forEach(a => { const lv = armLvl(a.id), c = armCost(a); paintArm(armEls[a.id], lv, a.max, `Melhorar ◆ ${fmt(c)}`, open && S.shards >= c);
    const v = l => (a.id === 'gelo' ? '' : '+') + fmtPct(armVal(a.id, l)); armNums(armEls[a.id], [[ARM_NUM[a.id], lv ? v(lv) : '', lv < a.max ? v(lv + 1) : '']]); });
  PACTS.forEach(a => {
    const lv = pactLvl(a.id), free = pactPaid(a.id) > lv, c = free ? 0 : pactCost(a);
    const el = pactEls[a.id]; paintArm(el, lv, a.max, free ? 'Refazer grátis' : `${lv ? 'Aumentar' : 'Aceitar'} ◆ ${fmt(c)}`, open && !pactsLocked() && S.shards >= c);
    armNums(el, PACT_NUM[a.id].map(([nome, f], i) => [nome, lv || a.id === 'coroa' && i ? f(lv) : '', lv < a.max ? f(lv + 1) : '', i ? 'bom' : 'mau']));
    el.querySelector('.minus').disabled = !open || pactsLocked() || lv <= 0;
  });
}
const enchEls = {}; let enchSel = 'raiz'; const TREEV = { open: false, last: null, z: 0, q: [], say: false, circ: null, br: '' };
function treeSay(fn) { TREEV.say = true; try { fn(); } finally { TREEV.say = false; } } // avisos da própria árvore passam // v102: árvore em tela cheia
/* v237 (pedido do Vander): árvore em CÍRCULO. O Coração Rúnico fica no centro e seis ramos de coisas parecidas abrem para fora.
   Cada nó fica no anel da sua profundidade; o ângulo vem das folhas do ramo (o pai fica no meio dos filhos). */
const TREE_BR = [
  { id: 'prod', name: 'Produção', root: 'lacos', bg: '#ffd36a' },
  { id: 'caj', name: 'Cajado', root: 'toque', bg: '#9ff3e6' },
  { id: 'bat', name: 'Batalha', root: 'furia', bg: '#ff9ab4' },
  { id: 'trevas', name: 'Eclipse', root: 'd_sombra', bg: '#d9b8ff' },
  { id: 'luz', name: 'Aurora', root: 'l_halo', bg: '#fff1b8' },
  { id: 'run', name: 'Runas e Vigílias', root: 'runico', bg: '#cdb8ff' },
  { id: 'auto', name: 'Automação', root: 'autofam', bg: '#9fd8ff' },
];
const TREE_SZ = 2140, TREE_GAP = 86, TREE_R = d => d ? 200 + 85 * (d - 1) : 0; // raio de cada anel (v247: 10 anéis = 10 marcos; v260: mais largos para caber os 30 nós novos)
// v271 (Fase 1 do plano da árvore): quem já escolheu um caminho não vê os nós do outro; a árvore mostra só até o anel do próximo marco
const enchShown = e => !e.path || !S.path || e.path === S.path;
const treeVis = () => Math.min(TREEV.maxD || MARCO_MAX, marco() + 1);
function treeLayout() {
  const L0 = ENCH.filter(enchShown), has = new Set(L0.map(e => e.id)), kids = {}; L0.forEach(e => { const p = [].concat(e.req || [])[0]; if (p && has.has(p)) (kids[p] = kids[p] || []).push(e.id); });
  const BR = TREE_BR.filter(b => has.has(b.root)), depth = {}, leaves = {}, br = {}; const dfs = (id, d, b) => { depth[id] = d; if (b) br[id] = b; const k = kids[id] || []; let n = 0; k.forEach(c => n += dfs(c, d + 1, b || (BR.find(x => x.root === c) || {}).id)); return leaves[id] = Math.max(1, n); };
  dfs('raiz', 0); const tot = BR.reduce((t, b) => t + leaves[b.root] + 0.6, 0), per = Math.PI * 2 / tot, pos = { raiz: { a: 0, d: 0 } }, sect = [];
  let a0 = -Math.PI / 2 - (leaves[BR[0].root] + 0.6) * per / 2;
  const place = (id, from) => { const k = kids[id] || []; if (!k.length) { pos[id] = { a: from + per / 2, d: depth[id] }; return; } let a = from; k.forEach(c => { place(c, a); a += leaves[c] * per; }); pos[id] = { a: k.reduce((t, c) => t + pos[c].a, 0) / k.length, d: depth[id] }; };
  BR.forEach(b => { const w = (leaves[b.root] + 0.6) * per; place(b.root, a0 + 0.3 * per); sect.push({ b, a0, a1: a0 + w }); a0 += w; });
  // v272: com mais nós, irmãos ficavam colados; em cada anel os nós se afastam até ter espaço (a ordem do anel não muda)
  const rings = {}; Object.keys(pos).forEach(id => { const d = pos[id].d; if (d) (rings[d] = rings[d] || []).push(pos[id]); });
  Object.keys(rings).forEach(d => { const R = rings[d].sort((x, y) => x.a - y.a), n = R.length; if (n < 2) return; const g = Math.min(TREE_GAP / TREE_R(+d), Math.PI * 2 / n * 0.96);
    for (let it = 0; it < 300; it++) { let moved = false; for (let i = 0; i < n; i++) { const A = R[i], B = R[(i + 1) % n], df = (B.a - A.a) + (i === n - 1 ? Math.PI * 2 : 0); if (df < g - 1e-4) { const m = (g - df) / 2; A.a -= m; B.a += m; moved = true; } } if (!moved) break; } });
  sect.forEach((S_, i) => { const ids = Object.keys(pos).filter(id => br[id] === S_.b.id); if (!ids.length) return; const c = (S_.a0 + S_.a1) / 2, rel = ids.map(id => pos[id].a - c); S_.lo = c + Math.min(...rel); S_.hi = c + Math.max(...rel); });
  sect.forEach((S_, i) => { const N = sect[(i + 1) % sect.length], hi = S_.hi, lo = N.lo + (i === sect.length - 1 ? Math.PI * 2 : 0); if (hi === undefined || N.lo === undefined) return; const m = (hi + lo) / 2; S_.a1 = m; N.a0 = m - (i === sect.length - 1 ? Math.PI * 2 : 0); });
  const xy = p => [TREE_SZ / 2 + Math.cos(p.a) * TREE_R(p.d), TREE_SZ / 2 + Math.sin(p.a) * TREE_R(p.d)];
  return { pos, sect, xy, br, list: L0, maxD: Math.max(...Object.values(depth)) };
}
function buildTree() {
  const T = $('enchTree'), L = treeLayout(), P = v => (v / TREE_SZ * 100).toFixed(2); T.classList.add('rad'); TREEV.L = L; TREEV.bp = S.path || null; TREEV.maxD = L.maxD;
  Object.keys(enchEls).forEach(k => delete enchEls[k]);
  let svg = '', lines = ''; const C = TREE_SZ / 2, RR = TREE_SZ / 2;
  L.sect.forEach(({ b, a0, a1 }) => { const p = (a, r) => `${(C + Math.cos(a) * r).toFixed(1)} ${(C + Math.sin(a) * r).toFixed(1)}`; svg += `<path data-br="${b.id}" d="M${C} ${C}L${p(a0, RR)}A${RR} ${RR} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1, RR)}Z" fill="${b.bg}" fill-opacity=".07"/>`; });
  let rings = ''; for (let d = 1; d <= L.maxD; d++) rings += `<circle class="tring" data-d="${d}" cx="${C}" cy="${C}" r="${TREE_R(d).toFixed(1)}"/>${d < 2 ? '' : `<text class="tmk" data-d="${d}" x="${(C + Math.cos(L.sect[0].a0) * TREE_R(d)).toFixed(1)}" y="${(C + Math.sin(L.sect[0].a0) * TREE_R(d) + 7).toFixed(1)}">Marco ${d}</text>`}`;
  L.list.forEach(e => [].concat(e.req || []).forEach(r => { if (!L.pos[r]) return; const a = L.xy(L.pos[r]), b = L.xy(L.pos[e.id]), c = `x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"`, w = `data-a="${r}" data-b="${e.id}" data-br="${L.br[e.id] || ''}"`; lines += `<line class="tb" ${w} ${c}/><line class="tp" pathLength="100" ${w} ${c}/>`; }));
  lines = lines.replace(/<line class="tb" /g, '<line class="tb" pathLength="100" ');
  T.innerHTML = treeRunes(L.maxD) + treeConst(L) + `<svg class="tlines" viewBox="0 0 ${TREE_SZ} ${TREE_SZ}" aria-hidden="true"><g class="tsect">${svg}</g>${rings}${lines}</svg>`
    + L.sect.map(({ b, a0, a1 }) => `<button type="button" class="tblab ${b.id}" data-br="${b.id}" data-a="${((a0 + a1) / 2).toFixed(4)}" style="background:${b.bg}">${b.name}</button>`).join('');
  T.querySelectorAll('.tblab').forEach(x => x.addEventListener('click', () => treeBranch(x.dataset.br)));
  L.list.forEach(e => {
    const [x, y] = L.xy(L.pos[e.id]);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tnode' + (e.id === 'coroa' || e.id === 'raiz' || e.big ? ' big' : '') + (e.path ? ' p-' + e.path : '') + (e.pack ? ' pack' : '') + (e.choice ? ' choice' : ''); b.style.left = P(x) + '%'; b.style.top = P(y) + '%'; b.dataset.br = L.br[e.id] || '';
    b.innerHTML = '<i class="tglow" aria-hidden="true"></i><canvas></canvas><span class="tl"></span><span class="tnm"></span>'; b.querySelector('.tnm').textContent = e.name; drawIcon(b.querySelector('canvas'), icoOf('ENCH', e), e.color); b.style.setProperty('--nc', e.color);
    b.addEventListener('click', () => { enchSel = e.id; TREEV.mk = 0; renderEnch(); });
    T.appendChild(b); enchEls[e.id] = b;
  });
  // filtro por ramo: os botões no alto da árvore
  const F = $('treeBr'); F.innerHTML = '<button type="button" class="tbf" data-br="">Tudo</button>' + L.sect.map(({ b }) => `<button type="button" class="tbf" data-br="${b.id}" style="--bc:${b.bg}">${b.name}</button>`).join('') + '<button type="button" class="tbf tsum" data-br="sum">O que a árvore me dá</button>';
  F.querySelectorAll('.tbf').forEach(x => x.addEventListener('click', () => x.dataset.br === 'sum' ? (TREEV.mk = TREEV.mk === 'sum' ? 0 : 'sum', enchKey = '', renderEnch()) : treeBranch(x.dataset.br)));
  TREEV.vis = -1; enchKey = '';
}
// v274 (Fase 4): fundo com círculos de runas que giram devagar (uma camada só, gira no compositor)
const TREE_GLY = ['M5 0V28M5 7L15 2M5 14L15 9', 'M5 0V28M5 0L14 7L5 13L15 28', 'M10 0V28M10 11L2 2M10 11L18 2', 'M10 0V28M10 0L2 9M10 0L18 9', 'M2 2L18 26M18 2L2 26', 'M10 1L17 10L10 19L3 10ZM10 19L3 28M10 19L17 28', 'M2 2V26M18 2V26M2 2L18 26M18 2L2 26', 'M4 0V28M4 4L16 12L4 20'];
function treeRunes(maxD) {
  const C = TREE_SZ / 2, ring = (r, k, cls) => { const n = Math.max(12, Math.round(2 * Math.PI * r / 64)); let u = `<circle class="trc" cx="${C}" cy="${C}" r="${(r - 22).toFixed(1)}"/><circle class="trc" cx="${C}" cy="${C}" r="${(r + 22).toFixed(1)}"/>`; for (let i = 0; i < n; i++) { const a = i / n * 360; u += `<use href="#trg${(i * 3 + k) % TREE_GLY.length}" transform="rotate(${a.toFixed(2)} ${C} ${C}) translate(${C - 15} ${(C - r - 21).toFixed(1)}) scale(1.5)"/>`; } return `<g class="${cls}">${u}</g>`; };
  const defs = TREE_GLY.map((d, i) => `<path id="trg${i}" d="${d}" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`).join(''), mid = d => (TREE_R(d) + TREE_R(d + 1)) / 2;
  return `<div class="truna" aria-hidden="true"><svg viewBox="0 0 ${TREE_SZ} ${TREE_SZ}"><defs>${defs}</defs>${ring(TREE_R(1) / 2 + 30, 1, 'a')}${ring(mid(4), 2, 'b')}${ring(mid(Math.min(8, maxD)), 3, 'a')}${maxD > 9 ? ring(TREE_R(maxD) + 46, 4, 'b') : ''}</svg></div>`;
}
// v274: cada anel completo de um ramo acende uma constelação no fundo do setor dele (estrelas fixas, a camada inteira pisca de leve)
function treeConst(L) {
  const C = TREE_SZ / 2; let h = ''; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const star = (x, y, s) => `<path class="tcs" d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z"/>`;
  L.sect.forEach(({ b, a0, a1 }) => { for (let r = 1; r <= L.maxD; r++) { const r0 = r === 1 ? 70 : TREE_R(r - 1) + 26, r1 = TREE_R(r) - 26, pts = []; for (let i = 0; i < 3; i++) { const a = a0 + (a1 - a0) * (0.15 + 0.7 * (i + rnd()) / 3), rr = r0 + (r1 - r0) * rnd(); pts.push([Math.round(C + Math.cos(a) * rr), Math.round(C + Math.sin(a) * rr)]); }
    h += `<g data-br="${b.id}" data-r="${r}" style="--sc:${b.bg}"><polyline class="tcl" points="${pts.map(p => p.join(',')).join(' ')}"/>${pts.map((p, i) => star(p[0], p[1], i === 1 ? 13 : 9)).join('')}</g>`; } });
  return `<div class="tconst" aria-hidden="true"><svg viewBox="0 0 ${TREE_SZ} ${TREE_SZ}">${h}</svg></div>`;
}
// v274: quando um Marco abre, os galhos do anel novo crescem do centro para fora com uma luz correndo
function treeGrow(d) {
  const T = $('enchTree'), sv = T.querySelector('svg.tlines'); if (!sv || TREE_RM.matches) return; let k = 0;
  T.querySelectorAll('svg.tlines line.tb').forEach(l => { if (enchRing(l.dataset.b) !== d) return; const dl = (0.5 + (k++ % 12) * 0.08).toFixed(2) + 's'; l.style.setProperty('--gd', dl); l.classList.remove('grow'); void l.getBoundingClientRect(); l.classList.add('grow');
    const g = l.cloneNode(); g.setAttribute('class', 'tgl'); g.style.setProperty('--gd', dl); sv.appendChild(g); setTimeout(() => g.remove(), 2600); setTimeout(() => l.classList.remove('grow'), 2600); });
  ENCH.filter(e => enchRing(e.id) === d).forEach((e, i) => { const n = enchEls[e.id]; if (!n) return; n.classList.remove('sprout'); n.style.setProperty('--gd', (1.3 + (i % 12) * 0.08).toFixed(2) + 's'); void n.offsetWidth; n.classList.add('sprout'); setTimeout(() => n.classList.remove('sprout'), 3200); });
}
function treeBranch(id) { TREEV.br = TREEV.br === id ? '' : id; enchKey = ''; renderEnch(); }
(function treeView() {
  const sz = $('treeSz'), box = sz.parentElement, T = $('enchTree');
  // tamanho: cabe o anel do próximo marco inteiro na tela; − e + (ou a roda do mouse, ou dois dedos) mudam o zoom
  TREEV.fit = () => { const w = box.clientWidth - 8, h = box.clientHeight - 8; return Math.max(0.4, Math.min(1.1, Math.min(w, h) / (2 * (TREE_R(treeVis()) + 62)))); };
  TREEV.zoom = (z, keep, at) => { const ax = at ? at[0] : box.clientWidth / 2, ay = at ? at[1] : box.clientHeight / 2, cx = (box.scrollLeft + ax) / (TREEV.z || 1), cy = (box.scrollTop + ay) / (TREEV.z || 1); TREEV.z = Math.max(0.3, Math.min(1.6, z)); sz.style.width = sz.style.height = TREE_SZ * TREEV.z + 'px'; T.style.transform = `scale(${TREEV.z})`; T.style.setProperty('--nk', Math.max(1, 0.55 / TREEV.z).toFixed(3)); T.style.setProperty('--lk', (1 / TREEV.z).toFixed(3)); T.classList.toggle('tiny', TREEV.z < 0.4);
    if (keep) { box.scrollLeft = cx * TREEV.z - ax; box.scrollTop = cy * TREEV.z - ay; } else { box.scrollLeft = (TREE_SZ * TREEV.z - box.clientWidth) / 2; box.scrollTop = (TREE_SZ * TREEV.z - box.clientHeight) / 2; } };
  TREEV.goTo = id => { const b = enchEls[id]; if (!b) return; const x = parseFloat(b.style.left) / 100 * TREE_SZ * TREEV.z, y = parseFloat(b.style.top) / 100 * TREE_SZ * TREEV.z; box.scrollTo({ left: x - box.clientWidth / 2, top: y - box.clientHeight / 2, behavior: TREE_RM.matches ? 'auto' : 'smooth' }); };
  $('tzIn').addEventListener('click', () => TREEV.zoom(TREEV.z * 1.25, true)); $('tzOut').addEventListener('click', () => TREEV.zoom(TREEV.z / 1.25, true)); $('tzFit').addEventListener('click', () => TREEV.zoom(TREEV.fit()));
  box.addEventListener('wheel', e => { if (!TREEV.open) return; e.preventDefault(); const r = box.getBoundingClientRect(); TREEV.zoom(TREEV.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12), true, [e.clientX - r.left, e.clientY - r.top]); }, { passive: false });
  let pin = null; const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  box.addEventListener('touchstart', e => { if (e.touches.length === 2) pin = { d: dist(e.touches), z: TREEV.z }; }, { passive: true });
  box.addEventListener('touchmove', e => { if (!pin || e.touches.length !== 2) return; e.preventDefault(); const r = box.getBoundingClientRect(), t = e.touches; TREEV.zoom(pin.z * dist(t) / pin.d, true, [(t[0].clientX + t[1].clientX) / 2 - r.left, (t[0].clientY + t[1].clientY) / 2 - r.top]); }, { passive: false });
  box.addEventListener('touchend', e => { if (e.touches.length < 2) pin = null; }, { passive: true });
  // v275: arrastar a árvore com o mouse (no celular o dedo já rola); se arrastou, o clique no nó não conta
  let drg = null; box.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.button !== 0) return; drg = { x: e.clientX, y: e.clientY, l: box.scrollLeft, t: box.scrollTop, mv: false, id: e.pointerId }; });
  box.addEventListener('pointermove', e => { if (!drg || e.pointerId !== drg.id) return; const dx = e.clientX - drg.x, dy = e.clientY - drg.y; if (!drg.mv && Math.hypot(dx, dy) < 6) return; if (!drg.mv) { drg.mv = true; box.classList.add('drag'); try { box.setPointerCapture(drg.id); } catch (_) {} } box.scrollLeft = drg.l - dx; box.scrollTop = drg.t - dy; });
  const drgEnd = () => { if (!drg) return; if (drg.mv) { TREEV.dragT = performance.now(); box.classList.remove('drag'); } drg = null; };
  box.addEventListener('pointerup', drgEnd); box.addEventListener('pointercancel', drgEnd); box.addEventListener('lostpointercapture', drgEnd);
  box.addEventListener('click', e => { if (TREEV.dragT && performance.now() - TREEV.dragT < 250) { e.stopPropagation(); e.preventDefault(); } }, true);
  box.addEventListener('dragstart', e => e.preventDefault());
  // "para aprender": passa pelos nós que dá para comprar agora, do mais barato ao mais caro
  $('tGo').addEventListener('click', () => { const c = treeCan(); if (!c.length) return; TREEV.gi = ((TREEV.gi || 0) + 1) % c.length; const e = c[TREEV.gi % c.length]; if (TREEV.br && (TREEV.L.br[e.id] || '') !== TREEV.br) TREEV.br = ''; enchSel = e.id; TREEV.mk = 0; enchKey = ''; renderEnch(); TREEV.goTo(e.id); });
})();
const treeCan = () => { const f = enchFree(); return ENCH.filter(e => enchShown(e) && enchLvl(e.id) < e.max && enchOpen(e) && enchCost(e) <= f).sort((a, b) => enchCost(a) - enchCost(b)); };
// "O que a árvore me dá": compara o jogo com e sem a árvore (mesmas contas do jogo)
function treeSum() {
  const keep = S.ench, f = () => { _mc.v = -1; return { prod: mps(), click: mpc(), dmg: towerDps(), wall: wallMax(), loot: lootMult(), rune: runeGainMult() }; };
  let a, b; try { a = f(); S.ench = {}; b = f(); } finally { S.ench = keep; _mc.v = -1; }
  const x = k => b[k] > 0 ? a[k] / b[k] : 1, l = id => enchLvl(id), away = (0.5 + 0.1 * l('eco') + 0.1 * l('eco2') + efA('away')) / 0.5 * efM('awayX');
  const auto = [['autofam', 'familiares'], ['autoupg', 'melhorias'], ['escriba', 'árvore'], ['jardineiro', 'jardim'], ['balde', 'poço']].filter(([id]) => l(id)).map(([, n]) => n);
  const row = (t, v) => `<div class="tsr"><span>${t}</span><b>${v}</b></div>`, mul = v => v >= 1.005 ? `×${fmt2(v)}` : '—';
  return `<div class="tin"><b>O que a árvore me dá</b><span class="lvl">${ENCH.filter(e => enchShown(e) && l(e.id) >= e.max).length}/${ENCH.filter(enchShown).length} nós completos</span></div><div class="tsg">`
    + row('Produção', mul(x('prod'))) + row('Toques', mul(x('click'))) + row('Dano da torre', mul(x('dmg'))) + row('Escudo', mul(x('wall')))
    + row('Fragmentos', mul(x('loot'))) + row('Runas do Despertar', mul(x('rune'))) + row('Fora do jogo', `${mul(away)} · ${fmt(8 + 2 * l('sonho') + efA('awayH'))} h`)
    + row('Autocompra', auto.length ? auto.join(', ') : '—') + '</div>'
    + `<div class="tin tbrh"><b>Ramos completos</b><span class="lvl">cada anel completo do ramo dá um prêmio</span></div><div class="tsg">` + BR_BONUS.filter(b => enchFxCalc().brk[b.id] !== undefined && (b.id !== 'luz' && b.id !== 'trevas' || S.path === b.id)).map(b => { const n = enchFxCalc().brk[b.id] || 0, nm = (TREE_BR.find(x => x.id === b.id) || {}).name || b.id; return row(`${nm} ★${n}`, n ? b.t.replace(/(\d+)%/, (m, v) => `${v * n}%`) : `${b.t} por anel`); }).join('') + '</div>';
}
function enchText(e) {
  const l = enchLvl(e.id), nx = l < e.max ? l + 1 : 0;
  switch (e.id) {
    case 'memoria': return `Cada Despertar começa com ${5 * l} Faíscas Errantes e ${3 * l} Aprendizes de Vela` + (nx ? ` (próximo: ${5 * nx} e ${3 * nx})` : '');
    case 'furia': return `Dano da torre nas hordas +${20 * l}%` + (nx ? ` (próximo: +${20 * nx}%)` : '');
    case 'semente': return `Cada Despertar começa com ${fmt(enchSeed() || 0)} de mana` + (nx ? ` (próximo: ${fmt(5 * Math.pow(100, nx))})` : '');
    case 'raiz': return `Toques e produção +${10 * l}%` + (nx ? ` (próximo: +${10 * nx}%)` : '');
    case 'toque': return `Toques no cristal +${50 * l}%` + (nx ? ` (próximo: +${50 * nx}%)` : '');
    case 'lacos': return `Familiares produzem +${15 * l}%` + (nx ? ` (próximo: +${15 * nx}%)` : '');
    case 'escudo': return `Escudo da torre +${25 * l}%` + (nx ? ` (próximo: +${25 * nx}%)` : '');
    case 'saque': return `Fragmentos dos inimigos +${15 * l}%` + (nx ? ` (próximo: +${15 * nx}%)` : '');
    case 'runico': return `Cada Runa Ancestral dá +${5 + l}% de produção` + (nx ? ` (próximo: +${5 + nx}%)` : '');
  }
  return e.txt;
}
function buyEnch(e, quiet) {
  const lv = enchLvl(e.id), c = enchCost(e); if (lv >= e.max || !enchOpen(e) || enchFree() < c) return;
  if (!S.ench) S.ench = {}; S.ench[e.id] = lv + 1; if (e.choice && !chcOf(e.choice)) { S.chc = S.chc || {}; S.chc[e.choice] = e.id; S.chcV = (S.chcV || 0) + 1; } if (e.id === 'tregua') S.truce = true; S.runeSpent = (S.runeSpent || 0) + c; _mc.v = -1; if (quiet) return;
  renderEnch(); renderShop(true); SND.play('melhoria'); enchFx(e); treeBuyFx(e, lv + 1);
  if (lv + 1 < e.max) { if (!TREEV.open) toast(`${e.name} subiu para o nível ${lv + 1}.`, 3400, [icoOf('ENCH', e), e.color]); return; }
  const kids = ENCH.filter(k => [].concat(k.req || []).includes(e.id) && enchOpen(k)), shut = ENCH.filter(k => [].concat(k.req || []).includes(e.id) && !enchOpen(k) && (!k.path || S.path === k.path));
  if (e.pack) { const n = UPGRADES.filter(u => u.pack === e.id).length; setTimeout(() => treeSay(() => toast(`Pacote aberto: ${n} melhorias rúnicas novas em Melhorias › Poderes Arcanos.`, 5200, [icoOf('ENCH', e), e.color])), 900); }
  treeSay(() => toast(`${e.name} completo!` + (kids.length ? ` Abriu: ${kids.map(k => k.name).join(', ')}.` : shut.length ? ` O próximo nó abre no Marco ${enchRing(shut[0].id)}.` : ''), 5200, [icoOf('ENCH', e), '#ffd36a']));
  if (enchEls[e.id]) { const b = enchEls[e.id]; b.classList.remove('done'); void b.offsetWidth; b.classList.add('done'); }
  kids.forEach((k, i) => { const b = enchEls[k.id]; if (!b) return; b.classList.remove('unl'); b.style.animationDelay = (0.35 + i * 0.12) + 's'; void b.offsetWidth; b.classList.add('unl'); });
}
// v251: animações da árvore: o nó pula, sobe um +1, uma onda sai dele e, ao completar, faíscas correm pelas linhas até os nós que abriram
const TREE_RM = matchMedia('(prefers-reduced-motion: reduce)');
function treeBuyFx(e, lv) {
  if (!TREEV.open) return; const b = enchEls[e.id]; if (!b) return; const T = $('enchTree'), full = lv >= e.max;
  b.classList.remove('lvup'); void b.offsetWidth; b.classList.add('lvup'); setTimeout(() => b.classList.remove('lvup'), 600);
  if (TREE_RM.matches) return;
  const pl = document.createElement('span'); pl.className = 'tplus' + (full ? ' full' : ''); pl.textContent = full ? 'Completo!' : `+1`; pl.style.left = b.style.left; pl.style.top = b.style.top; pl.style.setProperty('--c', e.color); T.appendChild(pl); setTimeout(() => pl.remove(), 1300);
  const w = document.createElement('span'); w.className = 'twave' + (full ? ' full' : ''); w.style.left = b.style.left; w.style.top = b.style.top; w.style.setProperty('--c', full ? '#ffd36a' : e.color); T.appendChild(w); setTimeout(() => w.remove(), 1000);
  if (!full) return;
  const svg = T.querySelector('svg.tlines'), L = TREEV.L;
  ENCH.filter(k => [].concat(k.req || []).includes(e.id) && (!k.path || S.path === k.path) && L.pos[k.id] && enchRing(k.id) <= treeVis()).forEach((k, i) => {
    const a = L.xy(L.pos[e.id]), z = L.xy(L.pos[k.id]);
    for (let j = 0; j < 3; j++) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', j ? 4 : 7); c.setAttribute('class', 'tspark'); svg.appendChild(c);
      c.animate([{ transform: `translate(${a[0]}px,${a[1]}px)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${z[0]}px,${z[1]}px)`, opacity: 1, offset: 0.9 }, { transform: `translate(${z[0]}px,${z[1]}px)`, opacity: 0 }],
        { duration: 750, delay: 150 + i * 90 + j * 70, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' }).finished.then(() => c.remove()); }
  });
}
// v81: ao subir um nó da Árvore Rúnica, o cajado grava a runa no chão: o círculo de runas gira forte e brilha na cor do nó
const RUNE_FLASH = { t: 0, col: null };
function enchFx(e) {
  if (!THREEOK) return; const c = e.color || '#b59cff'; RUNE_FLASH.t = 1.6; RUNE_FLASH.col = new THREE.Color(c);
  const at = new THREE.Vector3(0, 0.3, 0);
  manaShot(at.clone().setZ(R0 + 2.5), { color: c, size: 1.5, dur: 0.4, arc: 2, trail: 0.8, tc: c, pulse: 1.2, hit: () => {
    ringFx(at, R0 + 4, c); burst3(at.clone().setY(1).setZ(R0 + 2.5), 20, c); if (e.big) columnFx(at, c, 12); } });
}
// v249: trilha dos marcos (1 a 10). Toque num marco para ver o prêmio e quanto falta
TREEV.mk = 0;
(function buildTrail() {
  const T = $('mTrail'); let h = '';
  for (let i = 1; i <= MARCO_MAX; i++) h += (i > 1 ? '<i class="mtl"></i>' : '') + `<button type="button" class="mtm" data-m="${i}" aria-label="Marco ${i}"><span>${i}</span></button>`;
  T.innerHTML = h; T.querySelectorAll('.mtm').forEach(b => b.addEventListener('click', () => { TREEV.mk = +b.dataset.m; enchKey = ''; renderEnch(); }));
})();
function marcoInfo(i) {
  const m = marco(), need = MARCO_NEED[i], have = S.runes || 0, pz = MARCO_PRIZE[i];
  const st = i <= m ? 'Aberto' : i === m + 1 ? (have >= need ? 'Pronto: desperte para abrir' : `${fmt(have)}/${fmt(need)} runas ganhas`) : `Abre depois do Marco ${i - 1}`;
  const n = ENCH.filter(e => enchRing(e.id) === i && (!e.path || !S.path || e.path === S.path)).length;
  return `<div class="tin"><b>Marco ${i}</b><span class="lvl">${st}</span></div><p>${i === 1 ? 'O começo da árvore: o Coração Rúnico e o primeiro anel.' : `Pede ${fmt(need)} runas ganhas no total (gastas ou não) e um Despertar.`} Abre o anel ${i} da árvore (${n} nó${n === 1 ? '' : 's'}).</p>`
    + (pz ? `<p class="mprize"><span>Prêmio do marco</span> ${pz.t}</p>` : '')
    + (i === m + 1 && have < need ? `<div class="mbar"><i style="width:${Math.min(100, have / need * 100).toFixed(1)}%"></i></div>` : '');
}
function renderTrail() {
  const m = marco(), nx = m + 1, p = nx <= MARCO_MAX ? Math.min(1, (S.runes || 0) / MARCO_NEED[nx]) : 1;
  $('mTrail').querySelectorAll('.mtm').forEach(b => { const i = +b.dataset.m; b.classList.toggle('on', i <= m); b.classList.toggle('nx', i === nx); b.classList.toggle('rdy', i === nx && p >= 1); b.classList.toggle('sel', i === TREEV.mk); b.style.setProperty('--mp', i === nx ? p.toFixed(3) : i <= m ? 1 : 0); });
  $('mTrail').querySelectorAll('.mtl').forEach((l, j) => l.classList.toggle('on', j + 2 <= m));
  $('enchTree').classList.toggle('gold', m >= 10); $('enchTree').querySelectorAll('.tmk').forEach(t => t.classList.toggle('nx', +t.dataset.d === nx));
}
// cerimônia: o anel do marco novo acende na primeira vez que a árvore abre depois do Despertar
function marcoCeremony() {
  const m = marco(); if ((S.marcoSeen || 0) >= m) return; const first = !S.marcoSeen; S.marcoSeen = m; if (first && m < 2) return;
  const c = $('enchTree').querySelector(`.tring[data-d="${m}"]`), b = $('mTrail').querySelector(`.mtm[data-m="${m}"]`);
  if (c) { c.classList.remove('rop'); void c.getBoundingClientRect(); c.classList.add('rop'); setTimeout(() => c.classList.remove('rop'), 3200); }
  if (b) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  ENCH.filter(e => enchRing(e.id) === m).forEach((e, i) => { const n = enchEls[e.id]; if (!n) return; n.classList.remove('unl'); n.style.animationDelay = (0.9 + i * 0.15) + 's'; void n.offsetWidth; n.classList.add('unl'); });
  { const v = treeVis(); treeGrow(v > m ? v : m); } // v274
  TREEV.mk = m; enchKey = ''; SND.play('melhoria');
}
// v252: Escriba Rúnico. Escolhe o nó aberto mais barato; termina o nó que já começou antes de abrir outro
function escribaPick() {
  const f = enchFree(); let best = null, bc = Infinity;
  if (S.escBr) { for (const e of ENCH) { if (enchBr(e.id) !== S.escBr) continue; const lv = enchLvl(e.id); if (lv >= e.max || !enchOpen(e)) continue; const c = enchCost(e) / (lv > 0 ? 1e9 : 1); if (c < bc && enchCost(e) <= f) { bc = c; best = e; } } if (best) return best; } // v273: foco do Escriba
  for (const e of ENCH) { const lv = enchLvl(e.id); if (lv >= e.max || !enchOpen(e)) continue; const c = enchCost(e) / (lv > 0 ? 1e9 : 1); if (c < bc && enchCost(e) <= f) { bc = c; best = e; } } // começado vem primeiro
  return best;
}
let escT = 0;
function escribaTick() {
  if (!S.autoTree || !enchLvl('escriba') || (typeof AWK !== 'undefined' && AWK.busy)) return;
  const now = Date.now(); if (now - escT < (enchLvl('pressa') ? 1200 : 2400) / (enchLvl('escriba2') ? 2 : 1)) return; escT = now;
  const e = escribaPick(); if (!e) return; const lv = enchLvl(e.id);
  buyEnch(e, true); _mc.v = -1; renderShop(true); renderEnch(); if (typeof treeBuyFx === 'function') treeBuyFx(e, lv + 1);
  if (lv + 1 >= e.max && !TREEV.open) toast(`Escriba completou ${e.name}.`, 2600, [icoOf('ENCH', e), e.color]);
}
function renderEsc() { const b = $('escBtn'), on = !!S.autoTree, has = enchLvl('escriba') > 0; b.hidden = !has; $('escFoco').hidden = !has; if (has) { const B = TREE_BR.find(x => x.id === S.escBr); $('escFoco').querySelector('span').textContent = `Foco: ${B ? B.name : 'tudo'}`; } if (!has) return; b.setAttribute('aria-pressed', on); b.classList.toggle('on', on); b.querySelector('span').textContent = on ? 'Escriba ligado' : 'Escriba desligado'; }
$('escBtn').addEventListener('click', () => { S.autoTree = !S.autoTree; escT = 0; renderEsc(); save(); });
$('escFoco').addEventListener('click', () => { const L = ['', 'prod', 'caj', 'bat', 'run', 'auto'].concat(S.path ? [S.path] : []), i = L.indexOf(S.escBr || ''); S.escBr = L[(i + 1) % L.length]; escT = 0; renderEsc(); save(); });
// v273: Reembolso rúnico: devolve todas as runas gastas na árvore, de graça uma vez a cada Despertar (precisa confirmar)
const refundOk = () => S.refundAw !== (S.awakenings || 0) && (S.runeSpent || 0) > 0;
function treeRefund() {
  if (!refundOk()) return; if (!TREEV.rf || Date.now() - TREEV.rf > 5000) { TREEV.rf = Date.now(); renderRefund(); setTimeout(renderRefund, 5100); return; }
  const back = S.runeSpent || 0; TREEV.rf = 0; S.ench = {}; S.runeSpent = 0; S.chc = {}; S.chcV = (S.chcV || 0) + 1; S.refundAw = S.awakenings || 0; S.truce = false; S.autoTree = false; _mc.v = -1; enchKey = ''; enchSel = 'raiz';
  renderEnch(); renderShop(true); renderRefund(); SND.play('melhoria'); save(); treeSay(() => toast(`Reembolso rúnico: ${fmt(back)} runas voltaram. Monte a árvore de novo!`, 5200, ['gem', '#b59cff']));
}
function renderRefund() { const b = $('tRefund'), ok = refundOk(), arm = TREEV.rf && Date.now() - TREEV.rf <= 5000; b.disabled = !ok; b.classList.toggle('arm', !!arm); b.querySelector('span').textContent = arm ? `Confirmar: devolver ${fmt(S.runeSpent || 0)} runas` : ok ? 'Reembolsar runas' : (S.runeSpent || 0) > 0 ? 'Reembolso usado neste Despertar' : 'Reembolsar runas'; }
$('tRefund').addEventListener('click', treeRefund);
drawIcon($('escBtn').querySelector('canvas'), 'feather', '#ffe9a8');
setInterval(escribaTick, 400);
let enchKey = '';
function renderEnch() {
  const f = enchFree();
  { const t = $('treeOpenPts'), tx = `${fmt(f)} ${f === 1 ? 'runa' : 'runas'} para gastar`; if (t.textContent !== tx) t.textContent = tx; }
  { const k = f + '|' + marco() + '|' + S.path + '|' + (S.runeSpent || 0); if (k !== TREEV.ck) { TREEV.ck = k; TREEV.cn = treeCan().length; const c = $('treeOpenCan'); c.hidden = !TREEV.cn; c.textContent = `${TREEV.cn} ${TREEV.cn > 1 ? 'melhorias liberadas' : 'melhoria liberada'}`; } } // v271
  if (!TREEV.open || !TREEV.L) return;
  const key = f + '|' + marco() + '|' + enchSel + '|' + TREEV.mk + '|' + (S.runes || 0) + '|' + S.path + '|' + TREEV.br + '|' + (S.chcV || 0) + '|' + S.refundAw + '|' + ENCH.map(e => enchLvl(e.id)).join(); if (key === enchKey) return; enchKey = key;
  renderTrail(); renderEsc();
  $('enchPts').innerHTML = `<span class="rq" title="Runas para gastar / runas ganhas no total">${curSvg('rune')}${fmt(f)}<small>/${fmt(S.runes || 0)}</small></span>`;
  const T = $('enchTree'), vis = treeVis(), br = TREEV.br || '', far = id => enchRing(id) > vis;
  T.querySelectorAll('.tring').forEach(c => { c.classList.toggle('lockr', +c.dataset.d > marco()); c.classList.toggle('far', +c.dataset.d > vis); });
  if (TREEV.vis !== vis) { TREEV.vis = vis; const r = TREE_R(vis) + 98, C = TREE_SZ / 2; T.querySelectorAll('.tblab').forEach(x => { const a = +x.dataset.a; x.style.left = ((C + Math.cos(a) * r) / TREE_SZ * 100).toFixed(2) + '%'; x.style.top = ((C + Math.sin(a) * r) / TREE_SZ * 100).toFixed(2) + '%'; }); }
  renderRefund(); { const K = enchFxCalc().brk || {}; $('treeBr').querySelectorAll('.tbf').forEach(x => { const B = TREE_BR.find(y => y.id === x.dataset.br); if (B) x.textContent = K[B.id] ? `${B.name} ★${K[B.id]}` : B.name; }); T.querySelectorAll('.tsect path').forEach(x => x.classList.toggle('lit', !!K[x.dataset.br])); T.querySelectorAll('.tconst g').forEach(g => g.classList.toggle('on', +g.dataset.r <= (K[g.dataset.br] || 0))); }
  T.classList.toggle('filt', !!br); T.querySelectorAll('.tblab, .tsect path').forEach(x => x.classList.toggle('on', x.dataset.br === br));
  $('treeBr').querySelectorAll('.tbf').forEach(x => x.classList.toggle('on', x.dataset.br === 'sum' ? TREEV.mk === 'sum' : x.dataset.br === br));
  let can = 0;
  ENCH.forEach(e => {
    const b = enchEls[e.id]; if (!b) return; const lv = enchLvl(e.id), open = enchOpen(e), cn = open && lv < e.max && f >= enchCost(e); if (cn) can++;
    b.classList.toggle('lock', !open); b.classList.toggle('alien', !!e.path && S.path !== e.path); b.classList.toggle('max', lv >= e.max); b.classList.toggle('can', cn); b.classList.toggle('sel', e.id === enchSel); b.classList.toggle('has', lv > 0);
    b.classList.toggle('far', far(e.id)); if (e.choice) b.classList.toggle('off', lv > 0 && chcOf(e.choice) !== e.id); b.classList.toggle('dim', !!br && e.id !== 'raiz' && b.dataset.br !== br);
    b.querySelector('.tl').textContent = `${lv}/${e.max}`; b.setAttribute('aria-label', `${e.name}, nível ${lv} de ${e.max}`); b.style.setProperty('--lp', (lv / e.max).toFixed(3));
  });
  T.querySelectorAll('svg.tlines line').forEach(l => { l.classList.toggle('far', far(l.dataset.b)); l.classList.toggle('dim', !!br && l.dataset.br !== br); });
  T.querySelectorAll('line.tp').forEach(l => { const a = ENCH.find(x => x.id === l.dataset.a), p = Math.min(1, enchOn(a.id) / a.max); l.style.strokeDasharray = `${(p * 100).toFixed(1)} 100`; l.classList.toggle('full', p >= 1); l.classList.toggle('on', p >= 1 && enchOn(l.dataset.b) > 0); });
  T.classList.toggle('luz', S.path === 'luz'); T.classList.toggle('trevas', S.path === 'trevas');
  { const g = $('tGo'); g.disabled = !can; g.querySelector('span').textContent = can ? `${can} para aprender` : 'Nada para aprender'; }
  if (TREEV.mk === 'sum') { $('enchInfo').innerHTML = treeSum(); return; }
  if (TREEV.mk) { $('enchInfo').innerHTML = marcoInfo(TREEV.mk); return; }
  const e = ENCH.find(x => x.id === enchSel), lv = enchLvl(e.id), open = enchOpen(e), c = enchCost(e), I = $('enchInfo');
  const need = [].concat(e.req || []).filter(r => !enchFull(r)).map(r => { const x = ENCH.find(y => y.id === r); return `${x.name} (${enchLvl(r)}/${x.max})`; }).join(' e ');
  I.innerHTML = '<div class="tin"><b></b><span class="lvl"></span></div><p></p><div class="tbtns"><button class="btn rune" type="button"></button></div>';
  I.querySelector('b').textContent = e.name; I.querySelector('.lvl').textContent = `nível ${lv}/${e.max}`; I.querySelector('p').textContent = enchText(e);
  const bt = I.querySelector('button');
  const pn = e.path === 'luz' ? 'Aurora' : 'Eclipse'; let buyH = '';
  bt.textContent = lv >= e.max ? 'Nível máximo' : e.path && !S.path ? `Escolha ${pn === 'Aurora' ? 'a Aurora' : 'o Eclipse'} no Círculo Estelar ${PATH_CIRC}` : e.path && S.path !== e.path ? `Só no caminho ${pn === 'Aurora' ? 'da Aurora' : 'do Eclipse'}` : enchRing(e.id) > marco() ? `Precisa do Marco ${enchRing(e.id)}` : !open ? `Complete ${need}` : (buyH = `Aprender ${priceH('rune', c)}`, 'Aprender');
  if (buyH) bt.innerHTML = buyH;
  if (e.choice) { const pair = ENCH.filter(x => x.choice === e.choice && x.id !== e.id).map(x => x.name).join(' ou '), act = chcOf(e.choice) === e.id, n = document.createElement('p'); n.className = 'tchc'; n.textContent = act ? `Valendo agora. Nó de escolha: ele ou ${pair}, só um vale por vez.` : `Nó de escolha: ele ou ${pair}, só um vale por vez. Dá para trocar uma vez a cada Despertar.`; I.querySelector('p').after(n);
    if (lv > 0 && !act) { const sw = document.createElement('button'); sw.type = 'button'; sw.className = 'btn tall'; const can = chcCanSwap(e.choice); sw.textContent = can ? 'Usar este' : 'Troca já usada neste Despertar'; sw.disabled = !can; sw.addEventListener('click', () => { if (chcSet(e.id)) { enchKey = ''; renderEnch(); renderShop(true); SND.play('melhoria'); save(); } }); I.querySelector('.tbtns').appendChild(sw); } }
  if (e.path && S.path !== e.path && lv > 0) I.querySelector('p').textContent += ` (guardado: só vale no caminho ${pn === 'Aurora' ? 'da Aurora' : 'do Eclipse'})`;
  bt.disabled = lv >= e.max || !open || f < c; bt.classList.toggle('selo', lv >= e.max); bt.addEventListener('click', () => buyEnch(e));
  // v245: Aprender tudo (sobe quantos níveis as runas pagarem, até completar o nó)
  if (open && lv < e.max - 1) { let n = 0, t = 0; while (lv + n < e.max && t + enchCostAt(e, lv + n) <= f) { t += enchCostAt(e, lv + n); n++; }
    if (n > 1) { const ba = document.createElement('button'); ba.type = 'button'; ba.className = 'btn rune tall'; ba.innerHTML = `${lv + n >= e.max ? 'Completar' : `+${n} níveis`} ${priceH('rune', t)}`; ba.addEventListener('click', () => { for (let i = 0; i < n; i++) buyEnch(e, i < n - 1); }); I.querySelector('.tbtns').appendChild(ba); } }
}
/* ================= CAMINHO DO ARQUIMAGO (v69) ================= */
// Aurora (magia da luz) ou Eclipse (magia sombria): escolha a partir do Círculo Estelar 10; o Despertar zera a escolha (v280), os nós do ramo ficam guardados
const PATHS = {
  luz: { name: 'Aurora', full: 'Caminho da Aurora', txt: 'Magia da luz: produção constante, dia mais forte, escudo que se cura e bênçãos maiores.', btn: 'Seguir a Aurora',
    gem: '#ffe08a', emi: '#d99a1a', beam: '#ffe9a0',
    svg: '<svg viewBox="0 0 64 64" aria-hidden="true"><g class="pe-rays"><path d="M32 2v10M32 52v10M2 32h10M52 32h10M10.8 10.8l7 7M46.2 46.2l7 7M53.2 10.8l-7 7M17.8 46.2l-7 7" stroke="#05060c" stroke-width="6" stroke-linecap="round"/><path d="M32 2v10M32 52v10M2 32h10M52 32h10M10.8 10.8l7 7M46.2 46.2l7 7M53.2 10.8l-7 7M17.8 46.2l-7 7" stroke="#ffd36a" stroke-width="3" stroke-linecap="round"/></g><circle cx="32" cy="32" r="15" fill="#ffe08a" stroke="#05060c" stroke-width="2.5"/><circle cx="32" cy="32" r="9" fill="#fff6c8"/><path d="M27 29a6 6 0 0 1 6-5" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>' },
  trevas: { name: 'Eclipse', full: 'Caminho do Eclipse', txt: 'Magia sombria: toques fortes, noite mais forte, inimigos que rendem mana e combo dobrado.', btn: 'Seguir o Eclipse',
    gem: '#d48cff', emi: '#8a1f6a', beam: '#e0a0ff',
    svg: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="pe-corona" cx="32" cy="32" r="24" fill="none" stroke="#ff4f6d" stroke-width="3" stroke-dasharray="6 5" opacity=".9"/><circle cx="32" cy="32" r="17" fill="#c48cff" stroke="#05060c" stroke-width="2.5"/><circle cx="38" cy="27" r="15" fill="#1a1238" stroke="#05060c" stroke-width="2.5"/><path d="M22 40l2 2M18 30l3 0M27 47l1 3" stroke="#ff4f6d" stroke-width="2" stroke-linecap="round"/><circle cx="35" cy="24" r="1.6" fill="#ff4f6d"/><circle cx="42" cy="24" r="1.6" fill="#ff4f6d"/></svg>' },
};
const PATH_GANHA = { // o que cada caminho faz, em quatro selos (a explicação inteira fica no "?")
  luz: [['mana', 'Produção constante'], ['sun', 'Dia mais forte'], ['shield', 'Escudo se cura'], ['spark', 'Bênçãos maiores']],
  trevas: [['hand', 'Toques fortes'], ['moon', 'Noite mais forte'], ['skull', 'Inimigos dão mana'], ['bolt', 'Combo dobrado']],
};
const PATH_CIRC = 10, pathOpen = () => !!S.path || fi() >= PATH_CIRC - 1;
const pathSeen = () => pathOpen() || fi() >= 5 || (S.awakenings || 0) > 0; // o card aparece antes, dizendo quando abre
const pathSwapCost = () => Math.max(10, Math.ceil((S.runes || 0) * 0.1));
let pathArm = null, pathKey = '';
function choosePath(p) {
  if (!PATHS[p] || S.path === p || !pathOpen() || (typeof H_ !== 'undefined' && H_.active)) return;
  const swap = !!S.path, c = swap ? pathSwapCost() : 0;
  if (swap && enchFree() < c) return;
  if (pathArm !== p) { pathArm = p; pathKey = ''; renderPath(); return; } // pede confirmação
  pathArm = null; if (swap) S.runeSpent = (S.runeSpent || 0) + c;
  S.path = p; _mc.v = -1; enchKey = ''; pathKey = '';
  const firstNode = p === 'luz' ? 'l_halo' : 'd_sombra'; enchSel = firstNode;
  renderShop(true); renderEnch(); renderPath(); applyPathLook(); SND.play('melhoria'); save();
  if (THREEOK && typeof columnFx === 'function' && typeof crystal !== 'undefined' && crystal) columnFx(crystal.position.clone().setY(0), PATHS[p].gem, 14);
}
function renderPath() {
  const box = $('pathBox'); if (!box) return;
  // v258: o caminho fica só no próprio card (Poderes > Caminho do Arquimago), não dentro da lista de Poderes Arcanos
  { const sec = $('pathSec'); sec.hidden = !pathSeen(); }
  const open = pathOpen(), vis = !!box.offsetParent, key = [open, vis, S.path, pathArm, enchFree() >= pathSwapCost(), pathSwapCost(), H_ && H_.active, Object.keys(ICO3D_IMG).length, mageSig()].join('|'); if (key === pathKey) return; pathKey = key;
  const foto = p => { const u = vis ? caminhoFoto(p) : ''; return `<div class="pfoto">${u ? `<img alt="" src="${u}">` : ''}</div>`; };
  if (!open) { box.className = 'pathbox lockd'; box.innerHTML = ['luz', 'trevas'].map(p => `<div class="pcard ${p}">${foto(p)}<b>${PATHS[p].name}</b></div>`).join('') + `<p>Abre no <b>Círculo Estelar ${PATH_CIRC}</b></p>`; return; }
  const card = (p, cur) => { const P = PATHS[p], arm = pathArm === p, swap = !!S.path && !cur, c = pathSwapCost();
    const selos = PATH_GANHA[p].map(([ic, t]) => `<li>${ICO3D_IMG[ic] ? `<img alt="" src="${ICO3D_IMG[ic]}">` : ''}<span>${t}</span></li>`).join('');
    const lbl = cur ? '✓ Seu caminho' : arm ? (swap ? `Confirmar troca ${priceH('rune', c)}` : `Confirmar: ${P.btn}`) : swap ? `Trocar ${priceH('rune', c)}` : P.btn;
    const dis = cur || (swap && enchFree() < c) || (H_ && H_.active);
    return `<div class="pcard ${p}${cur ? ' cur' : ''}${S.path && !cur ? ' other' : ''}">${foto(p)}<b>${P.name}</b><ul class="pganha">${selos}</ul><button class="btn ${p === 'luz' ? '' : 'rune'} pbtn" type="button" data-path="${p}"${dis ? ' disabled' : ''}>${lbl}</button></div>`; };
  box.className = 'pathbox' + (S.path ? ' chosen ' + S.path : '');
  box.innerHTML = card('luz', S.path === 'luz') + card('trevas', S.path === 'trevas') + (pathArm ? '<button class="btn small pcancel" type="button">Cancelar</button>' : '');
  box.querySelectorAll('[data-path]').forEach(b => b.addEventListener('click', () => choosePath(b.dataset.path)));
  const cc = box.querySelector('.pcancel'); if (cc) cc.addEventListener('click', () => { pathArm = null; pathKey = ''; renderPath(); });
}
// a cor da mana do cajado mostra o caminho (gema, halo e raio)
function applyPathLook() {
  if (!THREEOK || !mage) return; const P = PATHS[S.path], u = mage.userData;
  const gc = P ? P.gem : '#5fdcff', ge = P ? P.emi : '#1590c8', bc = P ? P.beam : '#9ff3e6';
  u.gem.material.color.set(gc); u.gem.material.emissive.set(ge); u.halo.material.color.set(P ? P.beam : '#bff7ef'); u.halo.material.emissive.set(ge); if (beam) beam.material.color.set(bc); forgeLook();
}
// v102: a Árvore Rúnica abre em tela cheia por um botão no Despertar
function openTree() { if (TREEV.open) return; TREEV.open = true; TREEV.last = document.activeElement; $('treeView').hidden = false; if (!TREEV.L || TREEV.bp !== (S.path || null)) buildTree(); { const B = $('circBanner'); if (B && !B.hidden) { clearTimeout(B._t); B.hidden = true; } } TREEV.br = ''; TREEV.gi = -1; enchKey = ''; renderEnch(); TREEV.zoom(TREEV.fit()); enchKey = ''; TREEV.mk = 0; marcoCeremony(); renderEnch(); $('treeClose').focus(); }
function closeTree() { if (!TREEV.open) return; TREEV.open = false; $('treeView').hidden = true; if (TREEV.last && TREEV.last.focus) TREEV.last.focus();
  // v271: os avisos que chegaram com a árvore aberta aparecem agora (só os 3 últimos)
  if (TREEV.circ != null) { const f = TREEV.circ; TREEV.circ = null; circBanner(f); }
  TREEV.q.splice(0).slice(-3).forEach((q, i) => setTimeout(() => toast(q[0], q[1], q[2]), 400 + 1500 * i)); }
$('treeOpen').addEventListener('click', openTree); $('treeClose').addEventListener('click', closeTree);
$('treeView').addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === $('treeView')) closeTree(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && TREEV.open) closeTree(); });
const achEls = {};
// conquistas em grupos que abrem com um toque: [nome, ícone, cor, começos dos ids]
const ACH_GRUPOS = [
  ['Toques', 'hand', '#2f8f9a', 'toq cmb raj rit'], ['Cajado', 'wand', '#7a4ac8', 'ond car afi tra cen foc eru for tem vig'], ['Familiares', 'paw', '#c0702c', 'fam fenix ent tita kraken dragao'], ['Mana e Despertar', 'mana', '#2f7fc0', 'man awk pth arv'],
  ['Batalha', 'sword', '#b03a4a', 'kil tro gos lic hor ser blo bes sin spl ven due'], ['Céu', 'comet', '#3f50b8', 'com cst chu wx met bal'], ['Natureza', 'sprout', '#4a8f3a', 'pet gar fis vag wel nat'], ['Ofícios e tesouros', 'key', '#b8862a', ''],
].map(([nome, ico, cor, ids]) => ({ nome, ico, cor, ids: ids.split(' ').filter(Boolean), itens: [] }));
const achGrupo = id => ACH_GRUPOS.find(g => g.ids.includes(id) || g.ids.includes(id.replace(/\d+$/, ''))) || ACH_GRUPOS[ACH_GRUPOS.length - 1]; // o último junta o que sobrar
ACHS.forEach(([id, nm, tx]) => { const d = document.createElement('div'); d.className = 'ach'; d.innerHTML = `<i></i><b></b><span></span>`; d.querySelector('b').textContent = nm; d.querySelector('span').textContent = tx; achGrupo(id).itens.push(id); achEls[id] = d; });
ACH_GRUPOS.forEach(g => {
  const s = document.createElement('section'); s.className = 'agr'; s.style.setProperty('--p1', g.cor);
  s.innerHTML = `<button type="button" class="agh" aria-expanded="false"><span class="agi"></span><b>${g.nome}</b><em></em><span class="agb"><i></i></span></button><div class="agl" hidden></div>`;
  const b = s.firstChild, L = s.lastChild; g.itens.forEach(id => L.appendChild(achEls[id])); b.addEventListener('click', () => { L.hidden = !L.hidden; b.setAttribute('aria-expanded', String(!L.hidden)); });
  $('achList').appendChild(s); g.el = s;
});
let achBoot = true;
function checkAchs() {
  if (!S.ach) S.ach = {}; const got = [];
  for (const [id, nm, , ok] of ACHS) if (!S.ach[id]) { let r = false; try { r = ok(S); } catch (e) {} if (r) { S.ach[id] = 1; got.push(nm); } }
  if (got.length || achBoot) renderAchs();
  if (got.length && !achBoot) { SND.play('reliquia'); }
  achBoot = false;
}
function renderAchs() {
  $('achHead').firstChild.textContent = 'Conquistas';
  ACHS.forEach(([id]) => achEls[id].classList.toggle('on', !!S.ach[id]));
  ACH_GRUPOS.forEach(g => { const n = g.itens.filter(id => S.ach[id]).length, tot = g.itens.length, q = s => g.el.querySelector(s); q('em').textContent = `${n} de ${tot}`; q('.agb i').style.width = n / tot * 100 + '%'; g.el.classList.toggle('cheio', n === tot);
    if (ICO3D_IMG[g.ico] && !q('.agi img')) q('.agi').innerHTML = `<img alt="" src="${ICO3D_IMG[g.ico]}">`; });
}
const relEls = {};
RELICS.forEach(r => { const b = document.createElement('div'); b.className = 'relq'; b.style.setProperty('--p1', `color-mix(in srgb, ${r.color} 60%, #1c1238)`); b.innerHTML = '<div class="plc"><canvas></canvas><span class="lv"></span></div><b></b><strong></strong><span class="ds"></span>'; drawIcon(b.querySelector('canvas'), icoOf('RELICS', r), r.color); $('relList').appendChild(b); relEls[r.id] = b; });
function renderRelics() {
  RELICS.forEach(r => {
    const b = relEls[r.id]; const lv = relicLvl(r.id);
    const u = COL_IMG['r:' + r.id], cv = b.querySelector('canvas'); if (u && cv) { const im = document.createElement('img'); im.alt = ''; im.src = u; cv.replaceWith(im); }
    const [, antes, num, depois] = /^(.*?)([+]?[\d.,]+%)\s*(.*)$/.exec(r.txt(relicVal(r.stat))) || [0, '', '', '']; // o número vai em destaque; o resto da frase embaixo
    b.querySelector('b').textContent = lv ? r.name : '???'; b.querySelector('strong').textContent = lv ? num : '';
    b.querySelector('.ds').textContent = lv ? (antes.trim() + ' ' + depois).trim() : 'Ainda não encontrada';
    b.querySelector('.lv').textContent = lv ? `Nível ${lv}` : ''; b.querySelector('.lv').hidden = !lv;
    b.classList.toggle('oculta', !lv);
  });
}
let unseenRelic = false;
function grantRelic(boss) {
  const cr = (S.pacts && S.pacts.coroa) || 0; const w = boss ? [0, 60 - 8 * cr, 32 + 4 * cr, 8 + 4 * cr] : [70, 22, 7, 1];
  let roll = Math.random() * 100, ri = 0; while (roll >= w[ri]) { roll -= w[ri]; ri++; }
  const r = RELICS[Math.floor(Math.random() * RELICS.length)]; const rar = RARITY[ri];
  S.relics[r.id] = relicLvl(r.id) + rar.pts; unseenRelic = true; renderRelics(); SND.play('reliquia');
  return rar;
}

/* ================= DIFICULDADE, DIA E NOITE ================= */
const pactMul = { hp: () => desFoeHp() * (1 + 0.4 * pactLvl('carne')), dmg: () => 1 + 0.35 * pactLvl('furia'), loot: () => (1 + 0.35 * pactLvl('carne')) * (1 + 0.3 * pactLvl('furia')) };
const hordeFi = () => Math.min(fi(), HORDE_FI_MAX); // v253: o Círculo Estelar só pesa nas hordas até o Círculo 6; depois a horda depende só do número dela
const hordeLvl = () => S.wave + 2 * hordeFi(); // a horda cresce com a horda atual e com o andar da torre
const dropChance = () => 0.03 + Math.min(relicVal('drop'), 0.12) /* v282: tinha virado bola de neve (relíquia em todo abate) */ + 0.005 * pactLvl('multidao');
const wallMax = () => desWall() * ceuMul('wall') * upMul('wallx') * (1 + 0.04 * amz('azul')) * (1 + 0.25 * enchLvl('escudo')) * (1 + 0.4 * enchLvl('muralha2')) * (enchLvl('bastiao') ? 3 : 1) * (1 + 0.3 * enchOn('l_cura')) * (owns('luz4') ? 2 : 1) * (120 + 60 * fi()) * (1 + armVal('muralha')) * (1 + relicVal('wall')) * trnMul('equ') * efM('wall');
const foeAtk = (f) => 2 * Math.pow(1.22, hordeLvl() - 1) * (f.atk || 1) * pactMul.dmg();
const DAY_LEN = 90, QUIET_NIGHT = 25;
const CYC = { phase: 'day', left: 60, night: 0 };
let wall = 120;

