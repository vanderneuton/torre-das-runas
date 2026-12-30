// Gigante visitante (teste): aparece, conta os pedidos, chega, espera a troca e vai embora. Prints em testes/gigante/.
// ESPERA=500000 quando a máquina for lenta; SO=pc roda só no PC.
const { palco } = require('./palco');
palco('gigante', 'Gigante visitante', Object.assign({ pc: x => roda('pc', x) }, process.env.SO ? {} : { celular: x => roda('celular', x) }));
async function roda(tela, { abrir, foto, ok }) {
  const m = await abrir(tela, { gig: null }), { p, sim } = m;
  await sim('() => __anda(60)'); ok(await sim('() => gigVivo() && GIG.g.visible && S.gig.ped.length === 3 && /chega em/.test(GIG.bar.textContent)'), tela + ': o gigante não apareceu'); await sim('() => { gigOlha(60); __anda(40); }'); await foto(p, tela + '-longe');
  await sim('() => { S.gig.t0 -= 26 * 3600000; S.gig.fim -= 26 * 3600000; gigOlha(60); __anda(40); }'); await foto(p, tela + '-meio');
  ok(await sim('() => { gigFeito("horda"); gigFeito("horda"); gigFeito("horda"); gigFeito("peixe"); __anda(5); return S.gig.ped[0].n === 2 && S.gig.ped[1].n === 1 && gigProntos() === 1; }'), tela + ': pedidos contados errado'); await foto(p, tela + '-pedido');
  ok(await sim('() => { S.gig.fim = Date.now() - 100; __anda(40); return GIG.st === "espera" && /chegou/.test(GIG.bar.textContent); }'), tela + ': não chegou'); await foto(p, tela + '-chegou');
  ok(await sim('() => { gigTroca(); return GIG.tela.querySelectorAll("[data-of]:not([disabled])").length === 2; }'), tela + ': ofertas erradas'); await foto(p, tela + '-troca');
  ok(await sim('() => { const s = S.shards; gigAceita(3); const a = gigVivo(); gigAceita(1); __anda(2); return a && !gigVivo() && S.shards > s && S.gigantes === 1; }'), tela + ': troca errada');
  ok(await sim('() => { __anda(260); return !GIG.st && !GIG.g.visible && GIG.bar.hidden; }'), tela + ': não foi embora');
  ok(await sim('() => { gigChama(); gigOlha(600); const vistos = new Set(); for (let i = 0; i < 700; i++) { __anda(1); vistos.add(GIG_ROTEIRO[GIG.i % GIG_ROTEIRO.length]); } return vistos.size === new Set(GIG_ROTEIRO).size; }'), tela + ': não fez todos os movimentos');
  ok(!m.erros.length, tela + ': erro no jogo: ' + m.erros[0]); await m.ctx.close();
}
