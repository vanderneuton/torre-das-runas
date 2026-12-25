// Fusão de Runas (v294): fundir duas pedras iguais sempre aumenta o bônus, em todos os níveis e no botão "Fundir tudo".
// Uso: node testes/fusao.js     Print em testes/fusao/.
const { palco } = require('./palco');
palco('fusao', 'Fusão de Runas', {
  async mesa({ abrir, foto, ok }) {
    const m = await abrir('celular', {}), { p, sim } = m;
    const L = await sim('() => { const o = []; for (let lv = 1; lv < FUS.max; lv++) { S.fus.g = [lv, lv]; fusFit(); const a = fusSum(); fusMerge(0, 1); o.push([lv, a, fusSum()]); } return o; }');
    ok(L.length === 7 && L.every(([, a, d]) => d > a), 'fundir não aumentou o bônus: ' + JSON.stringify(L));
    ok(await sim('() => FUS_VAL.every((v, i) => v >= 0.005 * i * i - 1e-9)'), 'algum nível vale menos que na versão antiga');
    const t = await sim('() => { S.fus.g = [1, 1, 1, 2, 2, 3, 3, 4, 5, 5, 0, 0]; const a = fusSum(), n = fusAll(); return [a, fusSum(), n]; }'); ok(t[2] > 0 && t[1] > t[0], 'Fundir tudo não aumentou o bônus: ' + t);
    await sim('() => { document.querySelector(\'.tabs [data-tab="upg"]\').click(); cardOpen("upg", "fus"); __anda(3); }'); await foto(p, 'mesa');
    ok(!m.erros.length, 'erro no jogo: ' + m.erros[0]); await m.ctx.close();
  },
});
