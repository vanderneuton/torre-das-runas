/* ================= ABAS QUE ABREM AOS POUCOS (v292, pedido do Vander) ================= */
// Quem começa do zero vê só Familiares; as outras abas e os cartões aparecem conforme a mana juntada em todas as eras (por isso nada some no Despertar).
// Cada um tem uma história curta: a da aba aparece num pergaminho sobre a torre, a do cartão no alto da tela dele, na primeira visita.
// Estado em S.abas: tudo = tudo aberto (progressos de antes da v292 e o botão das Configurações), a = já abertos, v = já visitados.
// m: dígitos da mana de todas as eras (3,6 = uns 4 mil). ou: outra condição que também abre
const ABAS = {
  upg: { m: 2.2, nome: 'Melhorias', h: 'O mago achou um livro de poderes embaixo da cama. Gaste mana aqui para fortalecer os toques e os familiares.' },
  pet: { m: 2.7, nome: 'Mascote', h: 'Uma raposinha seguiu o brilho do cristal até a porta da torre. Cuide dela e ela ajuda você.' },
  war: { m: 3.6, nome: 'Batalha', h: 'O brilho da torre acordou coisas na floresta. À noite elas vêm, e é aqui que você prepara a defesa.', ou: () => hordesOpen() },
  rel: { m: 4.1, nome: 'Colecionáveis', h: 'O mago esvaziou um baú para guardar os tesouros que você achar pelo caminho.', ou: () => RELICS.some(r => relicLvl(r.id) > 0) },
  tre: { m: 4.7, nome: 'Treinos', h: 'Um arquimago também precisa de exercício. Cada treino bem feito fortalece a torre por um tempo.' },
  lib: { m: 5.3, nome: 'Atividades', h: 'A notícia da torre correu o reino. Tarefas, livros e visitas vão se juntar aqui.' },
  awk: { m: 6.2, nome: 'Despertar', h: 'O cristal começou a sonhar com outras torres. Recomeçar dá Runas Ancestrais, que ficam para sempre.', ou: () => (S.awakenings || 0) > 0 },
  cos: { m: 6.9, nome: 'Cosméticos', h: 'O alfaiate do reino deixou um guarda-roupa na torre. Troque o manto do mago e o visual da raposa.' },
};
const CARDS_AOS = {
  'upg:castelo': [3.7, 'O pátio ficou pequeno. O mago pode empurrar a muralha com magia e abrir lugar para mais familiares.'],
  'upg:forja': [5, 'O cajado aguenta mais poder do que parece. Na forja ele ganha material, luz e runas novas.'],
  'upg:fus': [5.8, 'Alguns toques soltam lascas do cristal. Duas lascas iguais viram uma pedra mais forte.'],
  'upg:path': [8.2, 'O caminho da torre se divide em dois, um de luz e um de sombra. O mago vai ter que escolher.', () => pathOpen()],
  'war:pact': [5.9, 'Um mensageiro da névoa propôs um trato: monstros mais fortes em troca de recompensas maiores.'],
  'rel:atlas': [6.4, 'O mago desempoeirou um mapa do céu. As estrelas que você ligar ficam desenhadas nele.', () => (S.constTotal || 0) > 0],
  'rel:fish': [7.2, 'Um caderno molhado apareceu na beira do lago. Alguém começou a anotar os peixes, e parou no primeiro.', () => Object.keys(S.fish || {}).length > 0],
  'rel:hist': [6.6, 'Alguém escreveu um livro sobre esta torre, e o vento espalhou as folhas pela floresta.', () => histN() > 0],
  'tre:mem': [4.9, 'O cristal repete luzes como quem conta um segredo. Decore a ordem.'],
  'tre:up': [5.1, 'O mago pendurou um quadro com metas de treino. As mais difíceis valem mais.'],
  'tre:selo': [5.6, 'Todo feitiço começa com um traço firme. Desenhe o selo sem sair da linha.'],
  'tre:esf': [6.5, 'Esferas de mana escaparam do cristal. Pegue as boas e fuja das ruins.'],
  'tre:equ': [7, 'O cajado ficou tão forte que balança sozinho. Segure firme.'],
  'tre:alqr': [7.5, 'O caldeirão está com pressa. Ponha o ingrediente certo na hora certa.'],
  'tre:esp': [8, 'No espelho mora um mago igual a você, só que de mau humor.'],
  'lib:lib': [5.5, 'A Biblioteca abriu uma sala para o mago. Cada livro lido ensina algo para sempre.'],
  'lib:fest': [6, 'O reino tem festa o ano inteiro, e a torre foi convidada para todas.', () => !!festaAgora()],
  'lib:alq': [6.1, 'Um caldeirão antigo ainda está morno. Dá para preparar elixires nele.'],
  'lib:contr': [6.7, 'O Conselho dos Magos mandou uma carta com selo e prazo. Eles adoram prazos.'],
  'lib:exp': [7.1, 'A raposa arrumou uma mochila. Ela quer explorar e promete trazer lembranças.'],
  'lib:cofre': [7.4, 'Um cofre com runas na porta. A mana guardada lá dentro cresce sozinha.'],
  'lib:reino': [8.6, 'Do alto da torre dá para ver vilarejos escondidos na névoa. Eles precisam de ajuda.', () => reinoOpen()],
};
const abasS = () => S.abas || (S.abas = { a: {}, v: {} });
const abaMana = () => Math.log10(Math.max(1, S.allTimeMana || 0, S.lifeMana || 0));
const abaAberta = k => abasS().tudo || !!abasS().a[k];
const ABAV = { t: 0, el: null, fila: [], prox: 0, sig: '' };
const abaBt = k => document.querySelector(`.tabs [data-tab="${k}"]`);
const abaCd = k => k.startsWith('war:') ? document.querySelector(`[data-wv="${k.slice(4)}"]`) : document.querySelector(`[data-cv="${k}"]`);
function abaPinta() { // mostra e esconde pela classe, porque alguns cartões já usam o hidden por conta própria
  const A = abasS(), sig = A.tudo ? 'tudo' : Object.keys(A.a).join() + '|' + Object.keys(A.v).join(); if (sig === ABAV.sig) return; ABAV.sig = sig;
  let segunda = false;
  for (const k in ABAS) { const b = abaBt(k), on = abaAberta(k); b.classList.toggle('abafora', !on); b.classList.toggle('abanova', on && !A.tudo && !A.v[k]); if (on && b.previousElementSibling && ['pet', 'tre', 'lib', 'cos'].includes(k)) segunda = true; }
  document.querySelector('.tabs .tbrk').classList.toggle('abafora', !segunda || Object.keys(ABAS).filter(abaAberta).length < 5);
  for (const k in CARDS_AOS) { const c = abaCd(k), on = abaAberta(k); c.classList.toggle('abafora', !on); c.classList.toggle('cdnovo', on && !A.tudo && !A.v[k]); }
  document.querySelectorAll('[data-cards]').forEach(g => { let p = g.querySelector('.abamais'); const falta = Object.keys(CARDS_AOS).some(k => k.startsWith(g.dataset.cards + ':') && !abaAberta(k)); // avisa que ainda vem mais
    if (falta && !p) { p = document.createElement('p'); p.className = 'abamais'; p.textContent = 'Mais coisas aparecem aqui conforme a torre cresce.'; g.appendChild(p); } if (p) p.hidden = !falta; });
}
function abaTick(dt) {
  if ((ABAV.t += dt) < 0.5) return; ABAV.t = 0; const A = abasS(); if (!A.tudo) {
    const m = abaMana(); let falta = false;
    for (const k in ABAS) if (!A.a[k]) { const q = ABAS[k]; if (m >= q.m || (q.ou && q.ou())) { A.a[k] = 1; ABAV.fila.push(k); } else falta = true; }
    for (const k in CARDS_AOS) if (!A.a[k]) { const q = CARDS_AOS[k]; if (abaAberta(k.split(':')[0]) && (m >= q[0] || (q[2] && q[2]()))) A.a[k] = 1; else falta = true; }
    if (curTab !== 'fam' && ABAS[curTab] && A.a[curTab] && !A.v[curTab]) A.v[curTab] = 1;
  }
  abaPinta(); abaHistoria();
}
function abaHistoria() { // um pergaminho por vez, nunca por cima da abertura, da horda ou de uma tela cheia. Não trava o jogo
  const agora = performance.now();
  if (ABAV.el) { if (H_.active || abasS().v[ABAV.k] || agora > ABAV.fim) abaFecha(); return; }
  if (!ABAV.fila.length || agora < ABAV.prox || H_.active || INTRO.on || OPEN.on || AWK.busy || coverOpen() || REI.foc) return;
  const k = ABAV.fila.shift(); if (abasS().v[k]) return; const q = ABAS[k], e = ABAV.el = document.createElement('div'); ABAV.k = k; ABAV.fim = agora + 20000; e.className = 'abahist'; e.setAttribute('role', 'status');
  e.innerHTML = `<small>Aba nova</small><b>${q.nome}</b><p>${q.h}</p><div class="btnrow"><button class="btn small" type="button" data-ab="${k}">Ver</button><button class="btn small ghost" type="button" data-ab="">Depois</button></div>`;
  e.addEventListener('pointerdown', v => v.stopPropagation()); e.addEventListener('click', v => { const b = v.target.closest('[data-ab]'); if (!b) return; abaFecha(); if (b.dataset.ab) { if (SHEET.mob() && SHEET.min) SHEET.set(false); if (curTab !== b.dataset.ab) abaBt(b.dataset.ab).click(); } });
  $('view').appendChild(e); SND.play('reliquia');
}
function abaFecha() { if (ABAV.el) ABAV.el.remove(); ABAV.el = null; ABAV.prox = performance.now() + 6000; }
// primeira visita a um cartão: a história dele fica no alto da tela até a pessoa sair
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cv], [data-wv]'); if (!b) return; const k = b.dataset.cv || 'war:' + b.dataset.wv, q = CARDS_AOS[k], A = abasS(); document.querySelectorAll('.cardhist').forEach(x => x.remove());
  if (!q || A.tudo || A.v[k]) return; A.v[k] = 1; const v = b.dataset.cv ? document.querySelector(`[data-view="${k}"]`) : $('wv-' + b.dataset.wv); const p = document.createElement('p'); p.className = 'cardhist'; p.textContent = q[1]; const hd = v.querySelector('.wvhead'); hd ? hd.after(p) : v.prepend(p);
});
function abaZera() { ABAV.fila = []; ABAV.prox = 0; if (ABAV.el) abaFecha(); ABAV.prox = 0; if (!abaAberta(curTab) && curTab !== 'fam') abaBt('fam').click(); abaPinta(); $('abasBox').hidden = !!abasS().tudo; }
$('abasTudo').addEventListener('click', () => { S.abas = { tudo: 1, a: {}, v: {} }; abaZera(); save(); toast('Todas as abas e cartões estão abertos.', 3000); });
