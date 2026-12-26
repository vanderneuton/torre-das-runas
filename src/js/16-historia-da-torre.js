/* ================= HISTÓRIA DA TORRE (v296, ideia escolhida pelo Vander) ================= */
// Um livro de 5 capítulos com 4 páginas cada. As páginas caem em ordem, uma por horda vencida ou Despertar, quando a condição da próxima já foi cumprida.
// Quem já joga há muito tempo também recebe uma por vez. Ler um capítulo inteiro dá Fragmentos, e o livro todo dá o Manto de Aldren.
// Estado em S.hist, guardado no Despertar: n = páginas achadas, v = páginas lidas { índice: 1 }
// {N} no texto é o nome que o cristal levou: aparece borrado em todas as páginas até a pessoa ler a página HIST_NOME.
const HIST_CAP = 4, HIST_NOME = 15;
const hH = n => [`Vença a horda ${n}`, () => (S.bestWave || 0) >= n], hM = n => [`Abra o Marco ${n} da Árvore Rúnica`, () => marco() >= n];
const HIST = [
  { t: 'A Primeira Torre', quem: 'Ilvara', p: [
    [hH(1), 'Meu nome é Ilvara. Cheguei a este morro com um cristal do tamanho de uma noz e nenhum juízo. Plantei o cristal na terra, e de manhã havia uma torre em volta dele, com uma porta, três degraus e uma goteira. Escrevo para o caso de alguém, um dia, achar esta torre e querer saber de onde ela veio.'],
    [hH(3), 'Não vim sozinha. Meu irmão Morvan sabe mais feitiços do que eu e lembra disso em toda conversa. {N} não sabe nenhum. Ele carrega a espada, conserta a goteira e dá metade do jantar para uma raposinha que apareceu na porta. Somos três e meio. Acho que basta para fundar um reino.'],
    [hH(5), 'O cristal cresce quando tocamos nele. Morvan quer saber quanto ele aguenta. Eu quero saber o que ele é. Ontem encostei o ouvido e escutei a voz da minha mãe, que morreu há anos, cantando uma música que eu tinha esquecido. O cristal não guarda só mana. Guarda lembranças.'],
    [hH(8), 'Contei a Morvan sobre as lembranças. Ele ficou quieto, e Morvan nunca fica quieto. Depois perguntou: “Se ele guarda o que foi esquecido, será que devolve quem foi perdido?” {N} riu, achando que era brincadeira. Eu conheço meu irmão. Não era.'] ] },
  { t: 'O Guarda da Porta', quem: 'Ilvara', p: [
    [hM(2), 'Morvan abriu o cristal numa noite sem lua. Queria trazer nossa mãe de volta. O que saiu foi uma fumaça fria, sem forma, com fome. Passou pela sala, e a vela esqueceu como se acende. Passou pelo jardim, e as flores esqueceram a cor. Nós a chamamos de Névoa, porque ninguém achou um nome pior.'],
    [hH(12), 'A Névoa come lembranças. Os lobos que ela tocou não sabem mais que são lobos, só que têm fome. Os soldados que mandamos à floresta voltaram à noite, puro osso, e atacaram a torre em que moravam. Agora eu sei o que são os monstros. São todos os que se esqueceram.'],
    [hH(15), 'Só há um jeito de fechar o cristal: dar a ele uma lembrança grande o bastante para tapar o buraco. A maior que alguém tem é a de si mesmo, o rosto e o nome. Eu ia dar a minha. {N} segurou minha mão. “Você sabe consertar o mundo”, ele disse. “Eu só sei guardar a porta.”'],
    [hM(3), 'Ele encostou a testa no cristal, e a luz levou tudo: o rosto, o riso, o nome. O buraco fechou. O homem que se levantou não me conhecia. Pegou a espada e foi andando para dentro da Névoa. A raposinha chorou até de manhã. Tento escrever como ele se chamava, e no papel só aparece um borrão.'] ] },
  { t: 'O Rei da Névoa', quem: 'Morvan', p: [
    [hH(20), 'Esta página é minha, irmã. Você me mandou embora, e com razão. Entrei na Névoa para desfazer o que fiz. Já são três dias andando dentro dela. Para não esquecer quem sou, escrevo meu nome na manga. Morvan. Morvan. Morvan.'],
    [hH(25), 'Descobri um segredo: a Névoa obedece a quem não tem mais nada que ela queira comer. Dei a ela o medo, depois o sono, depois o calor das mãos. Meus dedos ficaram só osso. Escrevem até melhor assim. Não me lembro por que comecei a escrever.'],
    [hM(4), 'Há aqui um cavaleiro sem rosto. Ele anda em círculos e sempre para virado para a torre. A cada cinco noites tenta voltar para lá, e os monstros vão atrás. Da muralha, devem achar que é um ataque. Deixo que achem.'],
    [hH(30), 'Há uma coroa na minha cabeça. Não sei quem a pôs. Os mortos me chamam de Lich, e a palavra serve. Na manga da minha roupa há um nome escrito muitas vezes. Deve ser de alguém que eu venci.'] ] },
  { t: 'O Que o Cristal Lembra', quem: 'Ilvara', p: [
    [hM(5), 'Estou velha, e a torre também. Quando ela não aguenta mais, o cristal a desfaz e começa outra, do primeiro degrau. Chamei isso de Despertar. Da torre que some ficam umas pedrinhas gravadas, as Runas Ancestrais. Elas são tudo o que a torre viveu e não quis esquecer.'],
    [hH(40), 'Vou deixar o cristal dormindo até que chegue alguém de mão leve e muita paciência. Você, que está lendo: se a torre acordou com o seu toque, ela escolheu você. Perdoe a goteira. Ela volta em toda torre, e nunca descobri por quê.'],
    [hM(6), 'Agora quem escreve sou eu, o mago que acordou a torre. Achei o livro de Ilvara folha por folha, caído entre os monstros. Esta noite o Cavaleiro Sem Rosto chegou perto da muralha, e a minha raposa correu até ele, abanando o rabo. Ele baixou a espada, só por um instante. Quantos anos tem esta raposa?', 'O mago'],
    [hH(45), 'Encostei o ouvido no cristal, como Ilvara ensinou, e esperei a noite inteira. Perto do amanhecer escutei alguém rindo e martelando uma goteira. Depois a voz dela, longe, chamando todo mundo para jantar. Chamando pelo nome. Aldren. O nome dele é Aldren.', 'O mago'] ] },
  { t: 'A Porta Aberta', quem: 'O mago', p: [
    [hH(50), 'Folheei o livro desde o começo. Os borrões sumiram, e em cada mancha agora está escrito Aldren. A Névoa só consegue guardar o que ninguém lembra. Tanto fogo, tanto raio, e o que ela mais teme é que alguém diga um nome.'],
    [hM(7), 'Ele veio com a horda, e desci até a porta com a raposa na frente. O Cavaleiro ergueu a espada. Eu disse: “Aldren, o jantar está na mesa.” A espada caiu no chão. Dentro do elmo vazio apareceram, devagar, dois olhos muito cansados. “Ilvara?”, ele perguntou.'],
    [hH(55), 'Contei tudo a ele no terceiro degrau, com a raposa no colo. A Névoa perdeu o homem, mas ficou com a armadura, e vai mandá-la de volta noite após noite. Agora ela vem vazia, então pode bater sem dó. Aldren diz que ela sempre apertou nos ombros.'],
    [hH(60), 'Falta Morvan. Aldren acha que ainda dá tempo: no fundo da Névoa, numa manga rasgada, há um nome escrito muitas vezes. Até lá, a torre fica acesa. Aldren consertou a goteira, e ela já voltou. Deixo o resto do livro em branco, porque daqui em diante a história é nossa.'] ] },
];
const HIST_PG = HIST.flatMap((C, c) => C.p.map((p, i) => ({ c, i, req: p[0], tx: p[1], quem: p[2] || C.quem })));
const histS = () => S.hist || (S.hist = { n: 0, v: {} });
const histN = (s = S) => (s.hist && s.hist.n) || 0;
const histLidas = (s = S) => Object.keys((s.hist && s.hist.v) || {}).length;
const histCapLido = c => { const v = histS().v; for (let i = 0; i < HIST_CAP; i++) if (!v[c * HIST_CAP + i]) return false; return true; };
const histPremio = () => Math.ceil(shardPer(hordeLvl()) * 15 * lootMult());
const HISTV = { sig: '', i: -1, pop: null, novo: -1, fim: 0, foco: null };

/* ---------- achar uma página: chamado ao vencer a horda e ao despertar ---------- */
function histChega() {
  const H = histS(), P = HIST_PG[H.n]; if (!P || !P.req[1]()) return false;
  HISTV.novo = H.n++; HISTV.sig = '';
  if (THREEOK) manaShot(staffTip(), { from: new THREE.Vector3(0, 1.5, SR), color: '#ffe7a0', tc: '#ffd36a', size: 2.4, dur: 1.1, arc: 7, trail: 1, hit: () => ringFx(staffTip(), 2.4, '#ffd36a', 0.6) });
  return true;
}
function histTick() { // o aviso é um pergaminho, um por vez, e espera a horda, a abertura e as telas cheias. Não trava o jogo
  const V = HISTV, agora = performance.now();
  if (V.pop) { ABAV.prox = Math.max(ABAV.prox, agora + 3000); if (H_.active || agora > V.fim || V.i >= 0) histPopFecha(); return; }
  if (V.novo < 0 || H_.active || INTRO.on || OPEN.on || AWK.busy || AWAYN.hold || ABAV.el || coverOpen() || REI.foc) return;
  const i = V.novo, P = HIST_PG[i]; V.novo = -1; if (!P || histS().v[i]) return;
  const e = V.pop = document.createElement('div'); V.fim = agora + 15000; e.className = 'abahist'; e.setAttribute('role', 'status');
  e.innerHTML = `<small>Página perdida</small><b>${HIST[P.c].t}</b><p>${P.i ? 'Mais uma folha do livro da torre voltou com o vento.' : 'Uma folha antiga caiu aos pés da torre. Começa um capítulo novo.'}</p><div class="btnrow"><button class="btn small" type="button" data-hp="${i}">Ler</button><button class="btn small ghost" type="button" data-hp="">Depois</button></div>`;
  e.addEventListener('pointerdown', v => v.stopPropagation());
  e.addEventListener('click', v => { const b = v.target.closest('[data-hp]'); if (!b) return; histPopFecha(); if (b.dataset.hp) histLe(+b.dataset.hp); });
  $('view').appendChild(e); SND.play('reliquia');
}
function histPopFecha() { if (HISTV.pop) HISTV.pop.remove(); HISTV.pop = null; }

/* ---------- desenhos dos capítulos: SVG parado de 400×150, montado só quando aparece ---------- */
const HK = '#05060c', hP = (d, f, w = 3, c = HK) => `<path d="${d}" fill="${f}"${w ? ` stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''}/>`;
const hC = (x, y, r, f, w = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${w ? ` stroke="${HK}" stroke-width="${w}"` : ''}/>`;
const hEst = [[28, 30], [78, 18], [128, 44], [176, 16], [262, 22], [318, 40], [366, 18]].map(([x, y]) => hP(`M${x} ${y - 5}l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5Z`, '#fff1c8', 0)).join('');
const hTorre = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${hP('M-17 0-14-62H14L17 0Z', '#9aa3c8')}${hP('M-20-62h40v-9h-8v5h-8v-5h-8v5h-8v-5h-8Z', '#7d86ad')}${hP('M0-110 11-92 0-74-11-92Z', '#7fe3d4')}${hP('M-7 0v-13a7 7 0 0 1 14 0V0Z', '#5a3418', 2.5)}${hP('M-4-42a4 4 0 0 1 8 0v8h-8Z', '#ffe08a', 2)}</g>`;
const hRaposa = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s} ${Math.abs(s)})">${hP('M-14 0c-22 2-24-20-12-26 0 10 6 14 14 14Z', '#f08a3c', 2.5)}${hP('M-26-26c-5 4-7 9-6 14l9-6Z', '#fff1dc', 2)}${hP('M-14 0c-4-18 6-24 14-24 10 0 12 12 10 24Z', '#f08a3c', 2.5)}${hP('M-3-22-5-40 4-34h6l9-6-2 16c-4 8-16 9-20 2Z', '#f08a3c', 2.5)}${hC(4, -27, 1.6, HK, 0)}${hC(12, -27, 1.6, HK, 0)}</g>`;
const hCav = (x, y, s, olhos) => `<g transform="translate(${x} ${y}) scale(${s})">${hP('M-15-44C-34-28-32-10-30 0h20Z', '#9a2632')}${hP('M-14 0-16-44h32L14 0H4V-14h-8V0Z', '#6d7690')}${hP('M-22-46h44l-5 13h-34Z', '#8f9ab8')}${hP('M-12-48v-14a12 13 0 0 1 24 0v14Z', '#8f9ab8')}${hP('M-8-62H8v8H-8Z', '#0b0d1a', 2)}${olhos ? hC(-3.5, -58, 2, '#ffe9a8', 0) + hC(3.5, -58, 2, '#ffe9a8', 0) : ''}${hP('M0-75c8-12 18-8 20 0-7-3-13 0-16 6Z', '#c9303f', 2.5)}</g>`;
const hMaga = (x, y, s, m = '#7a4fc0', cab = '#c9562f') => `<g transform="translate(${x} ${y}) scale(${s})">${hP('M-16 0C-14-22-10-36 0-36S14-22 16 0Z', m)}${hC(0, -42, 10, '#f2c9a8')}${hP('M-11-40c-3-18 25-18 22 0-2-6-6-8-11-8s-9 2-11 8Z', cab, 2.5)}${hC(-3.5, -41, 1.4, HK, 0)}${hC(3.5, -41, 1.4, HK, 0)}</g>`;
const HIST_CENA = [
  () => `<rect width="400" height="150" fill="#27306e"/>${hEst}${hC(334, 40, 18, '#ffe9a8')}${hP('M-4 118C60 92 110 124 180 96S330 78 404 110V154H-4Z', '#3a5a86', 0)}${hP('M-4 134C80 120 120 104 206 104S330 122 404 134V154H-4Z', '#4f8a4c')}${hTorre(206, 108, .82)}${hMaga(148, 122, .72)}${hMaga(118, 126, .72, '#2f6f86', '#2a2438')}${hCav(272, 122, .56, 1)}${hRaposa(306, 128, .62)}`,
  () => `<rect width="400" height="150" fill="#3a2452"/>${hP('M200-10 40 160H360Z', '#5b3a86', 0)}${hP('M200 0 112 160h176Z', '#8a5cc0', 0)}${hP('M200 6 236 58 200 118 164 58Z', '#7fe3d4')}${hP('M200 6 210 58 200 118M164 58h72', 'none', 2.5)}${hP('M176 46l12-10M182 78l8 12', 'none', 4, '#e9fffb')}${hP('M-4 126H404V154H-4Z', '#241536')}${hCav(268, 130, .92, 0)}${hMaga(112, 132, .95)}${hRaposa(326, 134, -.85)}`,
  () => `<rect width="400" height="150" fill="#16323a"/>${hP('M-4 66C40 44 70 76 120 58S210 40 262 62 350 42 404 60V154H-4Z', '#245058', 0)}${hP('M160 154c-6-60 8-94 40-94s46 34 40 94Z', '#2b1f4a')}${hP('M180 62c0-32 40-32 40 0 0 12-6 14-6 24h-28c0-10-6-12-6-24Z', '#e9e1cc')}${hC(191, 62, 5.5, '#0b0d1a', 0)}${hC(209, 62, 5.5, '#0b0d1a', 0)}${hC(191, 62, 2.4, '#7fe3ff', 0)}${hC(209, 62, 2.4, '#7fe3ff', 0)}${hP('M194 78v8M200 78v8M206 78v8', 'none', 2)}${hP('M178 44l-3-22 13 10 12-16 12 16 13-10-3 22Z', '#e0b13c')}${hP('M-4 112C40 92 82 122 134 108S250 100 300 112 360 98 404 108V154H-4Z', '#4d8a90', 0)}${hCav(76, 134, .66, 0)}${[[118, 126], [290, 120], [324, 128], [356, 118]].map(([x, y]) => hP(`M${x - 13} ${y + 20}c-2-20 2-28 13-28s15 8 13 28Z`, '#0f2228', 2.5) + hC(x - 4, y + 2, 2, '#ff7a6b', 0) + hC(x + 4, y + 2, 2, '#ff7a6b', 0)).join('')}${hP('M-4 138C60 124 120 144 190 134S330 142 404 130V154H-4Z', '#7fb8ba', 0)}`,
  () => `<rect width="400" height="150" fill="#1c4d63"/>${hP('M200-30 60 170H340Z', '#26667f', 0)}${hP('M200 4 250 70 200 146 150 70Z', '#7fe3d4')}${hP('M150 70h100M200 4l-16 66 16 76 16-76Z', 'none', 2.5)}<g transform="translate(200 116)">${hCav(0, 0, .62, 1)}</g>${[[62, 40, 'M-8-10v20M-8-10l14 7-14 7'], [104, 98, 'M-7-10v20M7-10v20M-7-4l14 8'], [298, 36, 'M0-10v20M0-10l8 7M0-3l8 7'], [342, 92, 'M-7 10V-10L7 10V-10'], [42, 104, 'M0-10-8 0 0 10 8 0Z'], [284, 120, 'M-6-9 6 9M6-9-6 9']].map(([x, y, d]) => `<g transform="translate(${x} ${y})">${hP('M-16-18h32l5 8-4 28h-34l-4-28Z', '#9a86d8')}${hP(d, 'none', 3.5, '#fff1c8')}</g>`).join('')}`,
  () => `<rect width="400" height="150" fill="#33406e"/>${hP('M-4-4H404V126H-4Z', '#7d86ad', 0)}${[[20, 14], [92, 40], [32, 74], [300, 20], [352, 58], [290, 84]].map(([x, y]) => `<rect x="${x}" y="${y}" width="48" height="22" rx="5" fill="#8f98c0"/>`).join('')}${hP('M146 126V56a54 54 0 0 1 108 0v70Z', '#5a3418')}${hP('M156 126V58a44 44 0 0 1 88 0v68Z', '#ffe08a')}${hP('M156 126 96 154H304L244 126Z', '#ffd36a', 0)}${hP('M-4 126H404', 'none', 3)}${hP('M156 58 122 46v92l34-12Z', '#8a5a2a')}${hP('M244 58l34-12v92l-34-12Z', '#8a5a2a')}${hC(134, 92, 3, '#ffd36a', 2)}${hC(266, 92, 3, '#ffd36a', 2)}${hMaga(180, 134, .82, '#2a3cb0', '#eef0ff')}${hP('M180 119c-9 0-9-14-8-16h16c1 2 1 16-8 16Z', '#eef0ff', 2.5)}${hCav(222, 136, .82, 1)}${hRaposa(262, 144, -.8)}`,
];
const histCena = c => `<svg class="hcena" viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${HIST_CENA[c]()}</svg>`;
const histTexto = i => HIST_PG[i].tx.replace(/\{N\}/g, histS().v[HIST_NOME] ? '<b class="hnome">Aldren</b>' : '<span class="hborrao" role="img" aria-label="nome borrado"></span>');

/* ---------- ler uma página em tela cheia ---------- */
function histLe(i) {
  if (!(i >= 0 && i < histN())) return; const V = HISTV, B = $('histView'), abriu = B.hidden, P = HIST_PG[i], H = histS(); if (abriu) V.foco = document.activeElement;
  const nova = !H.v[i]; V.i = i; V.sig = ''; H.v[i] = 1; let pr = '';
  if (nova && histCapLido(P.c)) { // cada página só é lida pela primeira vez uma vez, então o prêmio do capítulo também só sai uma vez
    const v = histPremio(); S.shards += v; pr = `Capítulo completo: +${fmt(v)} Fragmentos`; if (histLidas() >= HIST_PG.length) { skinCheck(); pr += '. O Manto de Aldren está em Cosméticos'; } SND.play('melhoria'); }
  else SND.play('toque');
  if (nova) save();
  $('histArte').innerHTML = histCena(P.c); $('histCap').textContent = `Capítulo ${P.c + 1}`; $('histTit').textContent = HIST[P.c].t; $('histTx').innerHTML = histTexto(i); $('histQuem').textContent = P.quem;
  $('histPr').textContent = pr; $('histPr').hidden = !pr; $('histPos').textContent = `Página ${i + 1} de ${HIST_PG.length}`; $('histAnt').disabled = i === 0; $('histProx').disabled = i + 1 >= histN();
  B.hidden = false; $('histBox').scrollTop = 0; const t = $('histTx'); t.classList.remove('vira'); void t.offsetWidth; t.classList.add('vira'); if (abriu) $('histFecha').focus({ preventScroll: true }); renderHist();
}
function histFecha() { if ($('histView').hidden) return; $('histView').hidden = true; HISTV.i = -1; const f = HISTV.foco; HISTV.foco = null; if (f && f.isConnected && f !== document.body) f.focus({ preventScroll: true }); }
$('histAnt').addEventListener('click', () => histLe(HISTV.i - 1)); $('histProx').addEventListener('click', () => histLe(HISTV.i + 1)); $('histFecha').addEventListener('click', histFecha);
$('histView').addEventListener('click', e => { if (e.target === $('histView')) histFecha(); });
document.addEventListener('keydown', e => { if ($('histView').hidden) return; if (e.key === 'Escape') histFecha(); else if (e.key === 'ArrowLeft') histLe(HISTV.i - 1); else if (e.key === 'ArrowRight') histLe(HISTV.i + 1); });

/* ---------- cartão em Colecionáveis: os capítulos e o que falta para a próxima página ---------- */
function renderHist() {
  if (curTab !== 'rel' || CV.rel !== 'hist') return; const n = histN(), H = histS(), pr = HIST_PG[n], ok = pr && pr.req[1](), sig = [n, histLidas(), ok].join('|'); if (sig === HISTV.sig) return; HISTV.sig = sig;
  $('histList').innerHTML = HIST.map((C, c) => { const a = c * HIST_CAP; if (n <= a) return n < a - HIST_CAP + 1 && c ? '' : `<div class="hcap fechado"><h3>Capítulo ${c + 1}</h3><p>Ainda perdido na névoa.</p></div>`;
    return `<div class="hcap">${histCena(c)}<h3>${c + 1}. ${C.t}</h3><div class="hpgs">${C.p.map((p, i) => { const k = a + i; return k < n ? `<button class="btn small${H.v[k] ? ' ghost' : ''}" type="button" data-hl="${k}" aria-label="Página ${i + 1}${H.v[k] ? '' : ', ainda não lida'}">${H.v[k] ? i + 1 : 'Nova'}</button>` : '<span class="hfalta" aria-label="Página perdida">?</span>'; }).join('')}</div></div>`; }).join('');
  $('histDica').innerHTML = pr ? `<b>Próxima página:</b> ${ok ? 'cai na próxima horda vencida ou no Despertar.' : pr.req[0] + '.'}` : 'O livro está completo. O resto das folhas está em branco, por enquanto.';
}
$('histList').addEventListener('click', e => { const b = e.target.closest('[data-hl]'); if (b) histLe(+b.dataset.hl); });
