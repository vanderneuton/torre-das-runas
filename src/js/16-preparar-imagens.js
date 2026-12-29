/* ---------- pedido do Vander: o jogo abre com todos os desenhos prontos. A abertura espera aqui, para nenhuma aba
   mostrar um desenho provisório nem travar no primeiro clique. ---------- */
const PREP = { guarda: [], vistas: new Set() }; // as imagens já abertas ficam guardadas para não serem abertas de novo na hora do clique
/* desenhos que já vêm prontos com o jogo (artes-prontas.js, feito por gerar-artes.js). Só valem se foram feitos com este mesmo
   código de arte (o selo, posto pelo build.py); senão o aparelho desenha como antes. O que o aparelho desenhou depois se soma a eles. */
const ARTE_SELO = '__ARTE_SELO__';
const PRONTAS = window.PRONTAS && window.PRONTAS.selo === ARTE_SELO ? window.PRONTAS : null;
function juntaPronta(nome, v) {
  const p = PRONTAS && PRONTAS.banco[nome]; if (!p) return v;
  if (nome === THUMB_KEY) return { ...p, ...v };
  const s = p.h !== undefined ? 'h' : 'sig'; if (!v || v[s] !== p[s]) return structuredClone(p);
  const o = { ...p, ...v }; for (const k of ['f', 'pics']) if (p[k]) o[k] = { ...p[k], ...v[k] }; return o;
}
// os que só ficam na memória enquanto o jogo está aberto
function prontasNaMemoria() {
  const m = PRONTAS && PRONTAS.memoria; if (!m) return;
  Object.assign(CASTF, m.cast); Object.assign(CAMF, m.caminho); m.cajado.forEach(([k, u]) => CAJADO_IMG.set(k, u)); m.raposa.forEach(([k, u]) => PETF.set(k, u)); m.galeria.forEach(([k, u]) => GALF.set(k, u)); BAU_IMG = m.bau;
}
// desenhos que antes só eram feitos quando a tela pedia: um por vez, com um respiro entre eles
function prepExtras() {
  const L = [], um = f => L.push(async () => { await atRespira(); await f(); });
  um(artesJogos);
  um(bauFoto);
  VILAS.forEach(V => um(() => { atFoto(`vila.${V.id}.${vilaS(V.id).lv}`); return atFila; }));
  REINOS.forEach(k => um(() => { atFoto(`praca.${k.id}.${amzS(k.id).c}`); return atFila; }));
  um(() => { atFoto(`fort.x.${fortN()}`); return atFila; });
  FESTAS.filter(f => f.id !== 'natal').forEach(f => um(() => { atFoto('festa.' + f.id); return atFila; }));
  Object.keys(SKINS).forEach(t => SKINS[t].forEach(s => um(() => { cosFoto(t + ':' + s.id); return COSF.fila; })));
  // castelo: o de agora, os lugares que aparecem nos quadrinhos e os peixes
  um(() => castFoto(castleLv()));
  ['torre', 'patio', 'jardim', 'poco', 'lago'].forEach(k => um(() => castFoto(k)));
  FISH.forEach(f => um(() => castFoto('peixe:' + f.id)));
  ['luz', 'trevas'].forEach(p => um(() => caminhoFoto(p)));
  Object.keys(FTRACK).forEach(k => { for (let i = 0; i <= FTRACK[k].lv(); i++) um(() => cajadoFoto(k === 'mat' ? i : skinLv('mat'), k === 'run' ? i : k === 'mat' ? 0 : skinLv('run'))); });
  um(() => cajadoFoto(skinLv('mat'), 0)); um(() => cajadoFoto());
  PET_ST.forEach((_, i) => um(() => petFoto(i)));
  um(() => petDeitado(petStage()));
  galeriaQuem().forEach(id => um(() => galeriaFoto(id)));
  FOES.forEach(f => um(() => foeThumb(f)));
  return L;
}
// abre (decodifica) cada desenho antes da primeira vez que ele aparece
async function prepAbre() {
  const todas = [THUMB, BONUSF, ICO3D_IMG, COL_IMG, AW_IMG, TR_IMG, AT_IMG, MER_IMG, BESTV.pics, CASTF, CAMF, Object.fromEntries(CAJADO_IMG), [BAU_IMG, ARTE_MUSEU, ARTE_DESPERTAR, ARTE_SALAO, ARTE_ATELIE, ARTE_TOCA, ARTE_GALERIA], [...GALF.values()].map(f => f[0]), Object.values(COSF.c ? COSF.c.f : {}).map(f => f[1])]
    .flatMap(o => Object.values(o)).filter(u => typeof u === 'string' && u.startsWith('data:image') && !PREP.vistas.has(u));
  await Promise.all(todas.map(u => { PREP.vistas.add(u); const i = new Image(); i.src = u; PREP.guarda.push(i); return i.decode ? i.decode().catch(() => {}) : null; }));
}
// a barrinha da abertura
function prepBarra(k) { const b = $('openBar'); if (b) b.style.width = Math.round(k * 100) + '%'; }
