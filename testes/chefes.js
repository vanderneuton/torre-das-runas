// Golpes dos chefes (v290): defende e deixa passar cada golpe do Cavaleiro e do Lich, com toques na tela, e confere que o aviso fica sempre ao alcance do dedo.
// Uso: node testes/chefes.js     Prints em testes/chefes/ (celular e PC).
const { palco } = require('./palco');
// horda só com o chefe, que não morre e fica parado a meia distância; a torre não atira
const CHEFE = (id, ang) => `() => { if (H_.active) endHorde(false); __anda(2); S.wave = 3; S.lifeMana = Math.max(S.lifeMana, 1e6); S.golpeViu = 1; S.des && (S.des.w = {}); startHorde(); H_.toSpawn = [FOES.find(f => f.id === '${id}')]; H_.total = 1; H_.a0 = ${ang}; __anda(3); const e = H_.enemies[0]; e.f.summon && (e.sumN = 9); e.max = e.hp = 1e300; e.d = 0.5; H_.shotT = 1e9; wall = wallMax(); lastDrag = Date.now(); window.__e = 1; }`;
const espera = (golpe, max = 200) => `() => { let k = 0; while (GP.id !== '${golpe}' && k++ < ${max}) { __anda(1); H_.shotT = 1e9; H_.enemies[0].d = 0.5; } return GP.id === '${golpe}'; }`;
const defende = '() => { let k = 0; const e = GP.e, w = wall, f = wallMax(); while (GP.id && k++ < 60) { __pula(120); if (GOLPES[GP.id].toques) handleClick(GP.x, GP.y); else { const v = GP.voa.find(v => v.vivo && v.t > 0.5); if (v) handleClick(v.x, v.y); } __anda(1); } return { tonto: e.tonto || 0, perdeu: (w - wall) / f, fim: !GP.id, sobra: document.querySelectorAll(".golpe").length }; }';
const deixa = '() => { let k = 0; const e = GP.e, rg = wallRegen(), h = e.hp = e.max / 2; let w = wall = wallMax() * 0.6; while (GP.id && k++ < 80) { __anda(1); w += wallMax() * rg * 0.1; } /* desconta a cura do escudo */ return { tonto: e.tonto || 0, perdeu: (w - wall) / wallMax(), cura: (e.hp - h) / e.max, sobra: document.querySelectorAll(".golpe, .gvoa").length }; }';
async function golpes(m, foto, ok, pre) {
  const { p, sim } = m, perto = (a, b) => Math.abs(a - b) < 0.02;
  for (const [id, ang, g1, g2, d1, d2] of [['chefe', 0.5, 'investida', 'espada', 0.1, 0.1], ['lich', -0.5, 'caveiras', 'ritual', 0.15, 0.04]]) {
    await sim(`() => { camYaw = ${ang}; camPitch = 0.45; camZoom = camZoomT = 1; }`); await sim(CHEFE(id, ang));
    ok(await sim(espera(g1)), `${pre} ${g1}: o golpe não veio`); await sim('() => __anda(11)'); await foto(p, `${pre}-${g1}`);
    let r = await sim(defende); ok(r.tonto > 2 && Math.abs(r.perdeu) < 0.02 && r.fim && !r.sobra, `${pre} ${g1}: defesa errada ${JSON.stringify(r)}`); await sim('() => __anda(3)'); if (pre === 'pc') await foto(p, `${pre}-${id}-tonto`);
    ok(await sim('() => { const e = H_.enemies[0]; e.tonto = 1; const a = e.hp = 1e6; damage(e, 100); const x = a - e.hp; e.tonto = 0; e.hp = a; damage(e, 100); return Math.abs(x / (a - e.hp) - 1.5) < 1e-6; }'), 'o chefe tonto não recebe mais dano'); await sim('() => { H_.enemies[0].hp = H_.enemies[0].max; }');
    ok(await sim(espera(g2)), `${pre} ${g2}: o golpe não veio`); await sim('() => __anda(12)'); await foto(p, `${pre}-${g2}`);
    r = await sim(deixa); ok(!r.tonto && perto(r.perdeu, d2) && !r.sobra && (g2 !== 'ritual' || perto(r.cura, 0.12)), `${pre} ${g2}: sem defender deu errado ${JSON.stringify(r)}`);
    // terceiro golpe sem defesa e nada de quarto
    ok(await sim(espera(g1)), `${pre} ${g1}: a segunda vez não veio`); r = await sim(deixa); ok(perto(r.perdeu, d1), `${pre} ${g1}: dano errado ${JSON.stringify(r)}`); ok(!(await sim(espera(g2, 90))), 'golpes demais no mesmo chefe');
  }
}
palco('chefes', 'golpes dos chefes', {
  async pc({ abrir, foto, ok }) {
    const m = await abrir('pc'); await golpes(m, foto, ok, 'pc');
    // chefe morto no meio do golpe não deixa aviso na tela; fim da horda também não
    ok(await m.sim(`() => { (${CHEFE('chefe', 0)})(); (${espera('investida')})(); H_.enemies[0].hp = 1; damage(H_.enemies[0], 1e9); __anda(2); return !GP.id && !document.querySelector('.golpe'); }`), 'aviso ficou depois do chefe morrer');
    ok(await m.sim(`() => { (${CHEFE('lich', 0)})(); (${espera('caveiras')})(); __anda(8); endHorde(true); __anda(2); return !GP.id && !document.querySelector('.golpe, .gvoa'); }`), 'aviso ficou depois da horda acabar');
    ok(!m.erros.length, 'erro no jogo: ' + m.erros[0]); await m.ctx.close();
  },
  async celular({ abrir, foto, ok }) {
    const m = await abrir('celular'); await golpes(m, foto, ok, 'celular');
    // de qualquer lado da torre, o aviso e as caveiras ficam na área livre
    const r = await m.sim(`() => { const fora = []; const bk = document.querySelector('.book').getBoundingClientRect(), fb = document.getElementById('foeBars').getBoundingClientRect(), base = bk.top - fb.top; for (const id of ['chefe', 'lich']) for (let a = 0; a < 6.2; a += 1.04) { camYaw = 0; (eval(id === 'chefe' ? ${JSON.stringify(CHEFE('chefe', 'window.__a'))} : ${JSON.stringify(CHEFE('lich', 'window.__a'))}).toString().length); window.__a = a; eval('(' + (id === 'chefe' ? ${JSON.stringify(CHEFE('chefe', 'window.__a'))} : ${JSON.stringify(CHEFE('lich', 'window.__a'))}) + ')')(); let k = 0; while (!GP.id && k++ < 90) { __anda(1); H_.enemies[0].d = 0.5; } for (let i = 0; i < 26 && GP.id; i++) { __anda(1); const P = GOLPES[GP.id] && GOLPES[GP.id].toques ? [GP] : GP.voa.filter(v => v.vivo && v.t > 0); for (const o of P) if (o.x < 20 || o.x > W - 20 || o.y < 100 || o.y > base - 10) fora.push([id, a.toFixed(1), Math.round(o.x), Math.round(o.y)].join()); } } return fora; }`);
    ok(!r.length, 'aviso fora da área livre: ' + r.slice(0, 4).join(' | ')); ok(!m.erros.length, 'celular: erro no jogo: ' + m.erros[0]); await m.ctx.close();
  },
});
