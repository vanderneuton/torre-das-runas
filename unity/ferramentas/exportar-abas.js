// Leva para a versão em Unity as artes das abas do jogo: a sala em 3D do alto de cada aba, os desenhos dos cartões e os ícones das melhorias.
// Uso: node unity/ferramentas/exportar-abas.js      (grava em unity/TorreDasRunas/Assets/Resources/Icones e abas.json)
const fs = require('fs'), path = require('path'), abrir = require('./abrir-jogo.js');
const RES = path.resolve(__dirname, '../TorreDasRunas/Assets/Resources');
const GENS = 'faisca vela coruja golem sala fantasma wyrm estrela fenix grifo ent tita kraken dragao'.split(' ');

const naPagina = async () => {
  const ico = {}, J = { fotos: [], melhorias: [] };
  const tela = async src => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c; };
  const png = async src => (await tela(src)).toDataURL('image/png');
  await artesFamiliares(); await artesMelhorias(); await artesGuerra(); await artesColecao(); await artesDespertar(); await artesMascote(); await artesTreinos(); await artesAtividades(); await artesCosmeticos();
  for (const [k, v] of Object.entries({ fam: ARTE_GALERIA, upg: ARTE_SALA, war: ARTE_GUERRA, rel: ARTE_MUSEU, awk: ARTE_DESPERTAR, pet: ARTE_TOCA, tre: ARTE_SALAO, lib: AT_IMG.sala, cos: ARTE_ATELIE })) { if (!v) throw new Error('sem sala: ' + k); ico['b_sala_' + k] = await png(v); }
  // só o pedaço pintado da foto, com o lugar dele na cena de 414×130
  const corta = (c, nome) => { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 3) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (x1 < 0) return;
    x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(w - 1, x1 + 2); y1 = Math.min(h - 1, y1 + 2); const q = document.createElement('canvas'); q.width = x1 - x0 + 1; q.height = y1 - y0 + 1; q.getContext('2d').drawImage(c, -x0, -y0); ico[nome] = q.toDataURL('image/png'); const e = 414 / w; J.fotos.push({ nome, grupo: -1, x: +(x0 * e).toFixed(2), y: +(y0 * e).toFixed(2), w: +(q.width * e).toFixed(2), h: +(q.height * e).toFixed(2) }); };
  // os familiares da galeria, com e sem o visual novo
  const ups = { ...S.upgrades }; GALERIA_LUGAR.forEach((L, g) => { L._g = g; });
  for (const f of ['', '_f']) for (const L of GALERIA_LUGAR) for (const id of Object.keys(L)) { if (id === '_g') continue; if (f) S.upgrades['look_' + id] = true; else delete S.upgrades['look_' + id]; UPV++; const r = galeriaFoto(id); ico['b_gal_' + id + f] = await png(r[0]); J.fotos.push({ nome: 'b_gal_' + id + f, grupo: L._g, x: r[1], y: r[2], w: r[3], h: r[4] }); }
  S.upgrades = ups; GALERIA_LUGAR.forEach(L => { delete L._g; });
  // a raposa deitada, de cada idade e pelagem; o acessório vai numa imagem por cima (o que muda na foto quando ela o veste)
  const skins = S.skins; for (let st = 0; st < PET_ST.length; st++) {
    const de = async (p, h) => { S.skins = { mage: 'classico', pet: p, hat: h, own: {} }; return tela(petDeitado(st)); };
    for (const s of SKINS.pet) corta(await de(s.id, 'none'), `b_toca_${st}_${s.id}`); if (!st) continue;
    const base = await de('natural', 'none'), A = base.getContext('2d').getImageData(0, 0, base.width, base.height).data;
    for (const s of SKINS.hat) { if (s.id === 'none') continue; const c = await de('natural', s.id), x = c.getContext('2d'), I = x.getImageData(0, 0, c.width, c.height), B = I.data; for (let i = 0; i < B.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) + Math.abs(A[i + 3] - B[i + 3]) < 12) B[i + 3] = 0; x.putImageData(I, 0, 0); corta(c, `b_tocac_${st}_${s.id}`); } }
  S.skins = skins;
  for (const k in ICO3D_IMG) ico['i_' + k] = await png(ICO3D_IMG[k]);
  // os ícones desenhados da árvore saem grandes, para não ficarem borrados
  { const dpr = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio'); Object.defineProperty(window, 'devicePixelRatio', { value: 4, configurable: true }); for (const e of ENCH) { const k = 'n_' + icoOf('ENCH', e) + e.color.slice(1); if (ico[k]) continue; const c = document.createElement('canvas'); c.width = c.height = 136; drawIcon(c, icoOf('ENCH', e), e.color); ico[k] = c.toDataURL('image/png'); } console.log('ícone da árvore', (await tela(Object.values(ico).pop())).width); if (dpr) Object.defineProperty(window, 'devicePixelRatio', dpr); }
  // o ícone de cada melhoria, como na lista de Poderes Arcanos
  for (const u of UPGRADES) { const m = { id: u.id, icone: '', dois: '', selo: '' }; if (u.kind === 'gen' || u.kind === 'look') { m.icone = 'fam_' + u.gen; m.selo = u.kind === 'gen' ? ROMAN[+u.id.split('_').pop()] || '' : '*'; } else if (u.kind === 'pair') { m.icone = 'fam_' + u.gens[0]; m.dois = 'fam_' + u.gens[1]; } else { const k = upgIcon(u); if (ico['i_' + k]) m.icone = 'i_' + k; else { m.icone = 'i_star'; console.log('sem ícone', u.id, k); } } J.melhorias.push(m); }
  return { ico, J };
};
(async () => {
  const save = { v: 3, eco253: 1, bal282: 1, castle: 5, intro: 1, lifeMana: 1e15, allTimeMana: 1e15, mana: 1e15, wave: 9, gens: Object.fromEntries(GENS.map(k => [k, 2])), upgrades: {}, path: '', abas: { tudo: 1, a: {}, v: {} } };
  const { browser, p, sim } = await abrir(save); p.on('console', m => m.text().startsWith('Canvas2D') || console.log(m.text())); const r = await sim(naPagina);
  // o desenho grande de cada cartão, como aparece no jogo, sem fundo
  const cartoes = await p.evaluate(() => { const L = []; document.querySelectorAll('[data-cv], [data-wv]').forEach(b => { const s = b.querySelector('svg'); if (s) { L.push(b.dataset.cv ? b.dataset.cv.replace(':', '_') : 'war_' + b.dataset.wv); s.dataset.foto = L[L.length - 1]; } });
    const e = document.createElement('div'); e.id = 'fotoC'; e.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;place-items:center'; document.body.append(e); const st = document.createElement('style'); st.textContent = 'html,body{background:none!important}body>*:not(#fotoC){display:none!important}#fotoC svg{width:256px!important;height:256px!important;overflow:visible!important;filter:none!important}'; document.head.append(st); return L; });
  for (const k of cartoes) { await p.evaluate(k => { const e = document.getElementById('fotoC'); e.replaceChildren(document.querySelector(`[data-foto="${k}"]`)); }, k); r.ico['b_cv_' + k] = 'data:image/png;base64,' + (await p.screenshot({ omitBackground: true, animations: 'disabled', clip: { x: 480, y: 200, width: 320, height: 320 } })).toString('base64'); }
  console.log(cartoes.join(' ')); await browser.close();
  for (const k in r.ico) fs.writeFileSync(path.join(RES, 'Icones', k + '.png'), Buffer.from(r.ico[k].split(',')[1], 'base64'));
  fs.writeFileSync(path.join(RES, 'abas.json'), JSON.stringify(r.J)); console.log(Object.keys(r.ico).length + ' imagens');
})();
