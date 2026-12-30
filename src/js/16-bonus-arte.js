/* ================= COMETA E PLACAS DOS BÔNUS (pedido do Vander) =================
   O cometa e a placa que aparece quando um bônus começa (Fúria Arcana, Poção Borbulhante, Chuva de Mana e Novo círculo) são modelos do
   Blender (modelos/bonus.py) fotografados uma vez e guardados no aparelho. As letras, o valor e a barra do tempo são do jogo (css/16-bonus.css).
   A placa nasce grande no meio da torre e voa para o lugar dela, onde fica até o tempo acabar. Nada aparece durante a horda. */
const BONUS_KEY = 'torre-bonus', BONUSF = {};
const BONUS_PAL = {
  furia: ['#5b2394', '#a558e0', '#f2b838', '#ffe08a', '#2c0f52', '#ff5aa8', '#ffc4e6', '#e0489a'],
  chuva: ['#1c5f9c', '#4fb0e8', '#f2b838', '#ffe08a', '#0f3560', '#5fe0d0', '#d8fffa', '#2fa8c8'],
  pocao: ['#24744e', '#5cc487', '#f2b838', '#ffe08a', '#0f4030', '#ff6a9c', '#ffd0e0', '#e0527f'],
  circulo: ['#34409c', '#7488ec', '#f2b838', '#ffe08a', '#1a2060', '#b59cff', '#efe6ff', '#8a5ae0'],
};
const COMETA_PAL = [['#6fd6f2', '#e6fcff', '#3a9fd8', '#ffc62e', '#fff0a0'], ['#7a36d8', '#ff6ab8', '#ffe27a']];
async function artesBonus() {
  if (!THREEOK) return;
  const t = artesBonus.toString() + arteLinha.toString() + JSON.stringify([BONUS_PAL, COMETA_PAL]) + ['bonus_placa', 'cometa_cabeca', 'cometa_cauda_a', 'cometa_cauda_b'].map(n => BLENDER[n].join()).join();
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0;
  let c = await jogoBanco(null, BONUS_KEY) || {};
  if (c.h !== h) {
    if (!thumbInit()) return; const lin = outlineMat().uniforms.thick, lin0 = lin.value; c = { h };
    const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight('#e4e8ff', '#2a2440', 0.6)); const sol = new THREE.DirectionalLight('#fff', 0.72); sol.position.set(-2, 3, 4); cena.add(sol);
    const mat = toonMat({ color: '#ffffff', vertexColors: true, flatShading: true }), liso = new THREE.MeshBasicMaterial({ vertexColors: true });
    const foto = (peca, cor, [x0, x1, y1], L, giro, m, linha) => {
      const A = Math.round(L * y1 * 2 / (x1 - x0)), cam = new THREE.OrthographicCamera(x0, x1, y1, -y1, 0.1, 30), g = new THREE.Group(); cam.position.set(0, 0, 8); thumbR.setSize(L, A); lin.value = 0.004;
      g.add(new THREE.Mesh(blenderGeo(peca, cor), m)); g.rotation.x = giro; if (m === mat) outline(g); cena.add(g); g.updateMatrixWorld(true); thumbR.render(cena, cam);
      const u = arteLinha(thumbR.domElement, L, linha, A); cena.remove(g); return u;
    };
    for (const n in BONUS_PAL) c[n] = foto('bonus_placa', BONUS_PAL[n], [-2.95, 3.05, 1.15], 720, 0, mat, 7);
    const V = [-2.95, 1.05, 1.1]; c.cabeca = foto('cometa_cabeca', COMETA_PAL[0], V, 480, 0, mat, 7);
    c.caudaA = foto('cometa_cauda_a', COMETA_PAL[1], V, 480, 0, liso, 7); c.caudaB = foto('cometa_cauda_b', COMETA_PAL[1], V, 480, 0, liso, 7);
    mat.dispose(); liso.dispose(); lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); jogoBanco(c, BONUS_KEY);
  }
  const e = $('view'), B = $('circBanner'); for (const n of ['cabeca', 'caudaA', 'caudaB', ...Object.keys(BONUS_PAL)]) for (const q of [e, B, $('bonusBox')]) q.style.setProperty('--b-' + n, `url(${c[n]})`);
  Object.assign(BONUSF, c); e.classList.add('artebonus'); B.classList.add('arte');
}

/* ---------- as placas do tempo ---------- */
const BONUSV = { el: {}, visto: {} };
const BONUS_INFO = {
  furia: { nome: 'Fúria Arcana', icone: 'bo_furia', faz: 'Produção' }, pocao: { nome: 'Poção Borbulhante', icone: 'potion', faz: 'Produção' }, chuva: { nome: 'Chuva de Mana', icone: 'bo_chuva', faz: 'Toques' },
};
function bonusAgora() { // [qual, multiplicador, até quando, duração]
  if (H_.active) return [];
  const L = []; if (buffMult() > 1) L.push([S.buff.name ? 'pocao' : 'furia', S.buff.mult, S.buff.until, S.buff.dur]);
  if (rainMult() > 1) L.push(['chuva', rainMult(), RAIN.until, RAIN.dur]); return L;
}
function bonusUi() {
  const L = bonusAgora(), V = BONUSV, box = $('bonusBox'), agora = Date.now(); if (!L.length && !Object.keys(V.el).length) return;
  for (const k in V.el) if (!L.some(b => b[0] === k)) { const e = V.el[k]; delete V.el[k]; if (H_.active || reducedMo()) e.remove(); else { e.classList.add('sai'); setTimeout(() => e.remove(), 320); } }
  for (const [k, mult, ate, dur] of L) {
    let e = V.el[k]; const I = BONUS_INFO[k];
    if (!e) {
      e = V.el[k] = document.createElement('div'); e.className = 'bplaca ' + k; e.innerHTML = `<i class="braio"></i><i class="bfundo"></i><i class="bico"></i><b class="bnome">${I.nome}</b><span class="bfaz"><small>${I.faz} </small><em></em></span><span class="bseg"></span><i class="btempo"><u></u></i>`;
      e.querySelector('.bico').style.backgroundImage = `url(${ICO3D_IMG[I.icone] || ''})`; box.appendChild(e); box.classList.toggle('dois', L.length > 1); bonusLugar();
      if (V.visto[k] !== ate) bonusEntra(e); V.visto[k] = ate; e._ate = ate;
    } else if (e._ate !== ate) { e._ate = V.visto[k] = ate; juice(e, 'mais'); } // pegou outro com o primeiro ainda valendo
    const falta = Math.max(0, ate - agora), s = Math.ceil(falta / 1000), tx = s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : s + 's';
    if (e._s !== tx) { e._s = tx; e.querySelector('.bseg').textContent = tx; e.classList.toggle('fim', s <= 5); }
    if (e._m !== mult) { e._m = mult; e.querySelector('em').textContent = '×' + mult; }
    e.querySelector('u').style.transform = `scaleX(${Math.min(1, falta / (dur || falta || 1)).toFixed(3)})`;
  }
  box.classList.toggle('dois', L.length > 1);
}
// no celular elas ficam logo abaixo do relógio, longe do mago e da barra do compasso
function bonusLugar() {
  const box = $('bonusBox'); if (innerWidth > 860) { box.style.top = box.style.left = ''; return; }
  let y = 0, x = 0; document.querySelectorAll('.topbar > .clock').forEach(c => { const r = c.getBoundingClientRect(); if (r.width) { y = Math.max(y, r.bottom); x = Math.max(x, r.right); } }); if (!y) return;
  const deitado = innerHeight <= 520; box.style.top = Math.round(deitado ? y - 36 : y + 6) + 'px'; box.style.left = deitado ? Math.round(x + 6) + 'px' : ''; // deitado sobra pouca altura: vão ao lado do relógio
}
function bonusEntra(e) {
  if (reducedMo() || document.hidden) return; const r = e.getBoundingClientRect(), v = $('view').getBoundingClientRect(); if (!r.width) return;
  const larg = innerWidth > 860 ? $('bonusBox').getBoundingClientRect() : v, dx = larg.left + larg.width / 2 - r.left - r.width / 2, dy = v.top + Math.min(v.height, innerHeight) * (innerWidth > 860 ? 0.36 : 0.3) - r.top - r.height / 2, g = Math.min(1.7, innerWidth * 0.86 / r.width);
  const la = (s, giro = 0) => `translate(${dx}px, ${dy}px) scale(${s}) rotate(${giro}deg)`;
  e.classList.add('entra'); const an = e.animate([
    { transform: la(0.1, -14), opacity: 0, easing: 'cubic-bezier(.2,1.5,.4,1)' }, { transform: la(g), opacity: 1, offset: 0.2 },
    { transform: la(g * 1.03), offset: 0.62, easing: 'cubic-bezier(.5,0,.2,1)' }, { transform: 'translate(0px, 0px) scale(1) rotate(0deg)', opacity: 1 }], { duration: 1900 });
  an.onfinish = () => e.classList.remove('entra');
}
// o cometa estoura quando é pego: estrela de desenho e pedacinhos de luz
function cometaEstoura(x, y) {
  if (reducedMo()) return; const e = document.createElement('div'); e.className = 'estouro'; e.style.left = x + 'px'; e.style.top = y + 'px';
  e.innerHTML = '<i class="e1"></i><i class="e2"></i><i class="e3"></i>' + Array.from({ length: 8 }, (_, i) => { const a = i * 0.785 + 0.3, d = 62 + i % 3 * 16; return `<s style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d).toFixed(0)}px"></s>`; }).join('');
  $('floaters').appendChild(e); setTimeout(() => e.remove(), 800);
}
