/* ================= HISTÓRIA DA TORRE (v296, ideia escolhida pelo Vander) ================= */
// Um livro de 5 capítulos com 4 páginas cada, que a Névoa apagou. A tinta volta em ordem, uma página por horda vencida ou Despertar, quando a condição da próxima já foi cumprida.
// Páginas apagadas aparecem no livro com a escrita desbotada e sem sentido; na próxima da fila, algumas palavras vão voltando conforme a pessoa chega perto (ideia do Vander).
// Quem já joga há muito tempo também recebe uma por vez. Ler um capítulo inteiro dá Fragmentos, e o livro todo dá o Manto de Aldren.
// Estado em S.hist, guardado no Despertar: n = páginas achadas, v = páginas lidas { índice: 1 }
// {N} no texto é o nome que o cristal levou: aparece borrado em todas as páginas até a pessoa ler a página HIST_NOME.
const HIST_NOME = 16; // a página em que o mago escuta o nome do cavaleiro
const hH = n => [`Vença a horda ${n}`, () => (S.bestWave || 0) >= n, () => (S.bestWave || 0) / n], hM = n => [`Abra o Marco ${n} da Árvore Rúnica`, () => marco() >= n, () => marco() / n];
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
    [hM(6), 'Agora quem escreve sou eu, o mago que acordou a torre. Achei o livro de Ilvara com a tinta apagada, e ela volta um pouco a cada horda que a torre vence. Esta noite o Cavaleiro Sem Rosto chegou perto da muralha, e a minha raposa correu até ele, abanando o rabo. Ele baixou a espada, só por um instante. Quantos anos tem esta raposa?', 'O mago'],
    [hH(42), 'Não sei quem sou. A moça deste livro parece que me conhecia. Guardo a porta porque a minha mão lembra. Quando a raposa chega, me dá vontade de dividir o jantar, e eu nem janto. Se alguém ler isto, me diga o meu nome.', 'O cavaleiro'],
    [hH(45), 'Encostei o ouvido no cristal, como Ilvara ensinou, e esperei a noite inteira. Perto do amanhecer escutei alguém rindo e martelando uma goteira. Depois a voz dela, longe, chamando todo mundo para jantar. Chamando pelo nome. Aldren. O nome dele é Aldren.', 'O mago'] ] },
  { t: 'A Porta Aberta', quem: 'O mago', p: [
    [hH(50), 'Folheei o livro desde o começo. Os borrões sumiram, e em cada mancha agora está escrito Aldren. A Névoa só consegue guardar o que ninguém lembra. Tanto fogo, tanto raio, e o que ela mais teme é que alguém diga um nome.'],
    [hM(7), 'Ele veio com a horda, e desci até a porta com a raposa na frente. O Cavaleiro ergueu a espada. Eu disse: “Aldren, o jantar está na mesa.” A espada caiu no chão. Dentro do elmo vazio apareceram, devagar, dois olhos muito cansados. “Ilvara?”, ele perguntou.'],
    [hH(55), 'Contei tudo a ele no terceiro degrau, com a raposa no colo. A Névoa perdeu o homem, mas ficou com a armadura, e vai mandá-la de volta noite após noite. Agora ela vem vazia, então pode bater sem dó. Aldren diz que ela sempre apertou nos ombros.'],
    [hH(60), 'Falta Morvan. Aldren acha que ainda dá tempo: no fundo da Névoa, numa manga rasgada, há um nome escrito muitas vezes. Até lá, a torre fica acesa. Aldren consertou a goteira, e ela já voltou. Deixo o resto do livro em branco, porque daqui em diante a história é nossa.'] ] },
];
const HIST_INI = HIST.map((_, c) => HIST.slice(0, c).reduce((t, C) => t + C.p.length, 0)); // primeira página de cada capítulo
const HIST_PG = HIST.flatMap((C, c) => C.p.map((p, i) => ({ c, i, req: p[0], tx: p[1], quem: p[2] || C.quem })));
const histS = () => S.hist || (S.hist = { n: 0, v: {} });
const histN = (s = S) => (s.hist && s.hist.n) || 0;
const histLidas = (s = S) => Object.keys((s.hist && s.hist.v) || {}).length;
const histCapLido = c => { const v = histS().v; return HIST[c].p.every((_, i) => v[HIST_INI[c] + i]); };
const histPremio = () => Math.ceil(shardPer(hordeLvl()) * 15 * lootMult());
const HISTV = { termina: null, capa: 0, sig: '', f: -1, pop: null, novo: -1, fim: 0, foco: null, vira: 0 };

/* ---------- achar uma página: chamado ao vencer a horda e ao despertar ---------- */
function histChega() {
  const H = histS(), P = HIST_PG[H.n]; if (!P || !P.req[1]()) return false;
  HISTV.novo = H.n++; HISTV.sig = '';
  if (THREEOK) manaShot(staffTip(), { from: new THREE.Vector3(0, 1.5, SR), color: '#ffe7a0', tc: '#ffd36a', size: 2.4, dur: 1.1, arc: 7, trail: 1, hit: () => ringFx(staffTip(), 2.4, '#ffd36a', 0.6) });
  return true;
}
function histTick() { // o aviso é um pergaminho, um por vez, e espera a horda, a abertura e as telas cheias. Não trava o jogo
  const V = HISTV, agora = performance.now();
  if (V.pop) { ABAV.prox = Math.max(ABAV.prox, agora + 3000); if (H_.active || agora > V.fim || V.f >= 0) histPopFecha(); return; }
  if (V.novo < 0 || H_.active || INTRO.on || OPEN.on || AWK.busy || AWAYN.hold || ABAV.el || coverOpen() || REI.foc) return;
  const i = V.novo, P = HIST_PG[i]; V.novo = -1; if (!P || histS().v[i]) return;
  const e = V.pop = document.createElement('div'); V.fim = agora + 15000; e.className = 'abahist'; e.setAttribute('role', 'status');
  e.innerHTML = `<small>A tinta voltou</small><b>${HIST[P.c].t}</b><p>${P.i ? 'Mais uma página do livro da torre pode ser lida.' : 'Um capítulo novo apareceu no livro da torre.'}</p><div class="btnrow"><button class="btn small" type="button" data-hp="${i}">Ler</button><button class="btn small ghost" type="button" data-hp="">Depois</button></div>`;
  e.addEventListener('pointerdown', v => v.stopPropagation());
  e.addEventListener('click', v => { const b = v.target.closest('[data-hp]'); if (!b) return; histPopFecha(); if (b.dataset.hp) histLe(+b.dataset.hp); });
  $('view').appendChild(e); SND.play('reliquia');
}
function histPopFecha() { if (HISTV.pop) HISTV.pop.remove(); HISTV.pop = null; }

/* ---------- desenhos dos capítulos: parecem feitos à mão, com nanquim e aquarela, direto no papel (pedido do Vander) ---------- */
// SVG parado de 400×300. O traço tremido e a mancha de tinta vêm do filtro #hMao, e as sombras riscadas do padrão #hRisco (os dois em corpo.html)
const HK = '#2b1a0e', hP = (d, f = 'none', w = 2, c = HK) => `<path d="${d}" fill="${f}"${w ? ` stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''}/>`;
const hC = (x, y, r, f, w = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${w ? ` stroke="${HK}" stroke-width="${w}"` : ''}/>`;
const hS = d => `<path d="${d}" fill="url(#hRisco)"/>`, hG = (x, y, s, t) => `<g transform="translate(${x} ${y}) scale(${s} ${Math.abs(s)})">${t}</g>`; // sombra riscada; figura no lugar (s negativo vira para a esquerda)
const hTraco = (ds, w = 1.2, o = .7) => `<g opacity="${o}">${ds.map(d => hP(d, 'none', w)).join('')}</g>`;
const hRaios = (x, y, a, b, n, i0 = 0, i1 = 1) => hTraco([...Array(n)].map((_, i) => { const t = Math.PI * 2 * (i0 + (i1 - i0) * i / n), k = i % 2 ? .8 : 1; return `M${(x + Math.cos(t) * a).toFixed(1)} ${(y + Math.sin(t) * a).toFixed(1)}L${(x + Math.cos(t) * b * k).toFixed(1)} ${(y + Math.sin(t) * b * k).toFixed(1)}`; }), 1.4, .6);
const hMancha = (c, d = 'M22 60C60 8 130 26 196 14S344 20 376 66 392 176 372 236 270 286 190 280 40 288 22 232 2 108 22 60Z') => hP(d, c, 0); // aguada de fundo, com a borda solta
const hEst = l => l.map(([x, y]) => hP(`M${x} ${y - 5}v10M${x - 5} ${y}h10M${x - 3} ${y - 3}l6 6M${x + 3} ${y - 3}l-6 6`, 'none', 1.1)).join('');
const hArv = (x, y, s) => hG(x, y, s, hP('M-3 0v-12h6V0Z', '#a88660', 1.8) + hP('M-17-10 0-34 17-10ZM-13-26 0-48 13-26ZM-9-41 0-60 9-41Z', '#8fae84', 1.8) + hS('M2-12h14L5-28h7L4-46h4L0-60Z'));
const hCristal = (x, y, s) => hG(x, y, s, hP('M0-60 34-16 0 60-34-16Z', '#a9dcd2') + hP('M-34-16h68M0-60-12-16 0 60 12-16Z', 'none', 1.5) + hS('M12-16h22L0 60Z') + hP('M-22-22-8-42', 'none', 1.5, '#fff8e4'));
const hTorre = (x, y, s) => hG(x, y, s, hP('M-24 0-19-92h38L24 0Z', '#c9c2b4') + hP('M-26-92h52v-14h-10v7h-10v-7H-6v7h-10v-7h-10Z', '#b8b0a2') + hS('M4 0 6-92h13L24 0Z') + hTraco(['M-17-74h9M-4-80h8M-18-56h7M-6-62h9M-20-34h10M-20-18h8M8-46h8M-4-30h7M10-22h9']) + hP('M-9 0v-19a9 9 0 0 1 18 0V0Z', '#94653c') + hTraco(['M-3 0v-26M3 0v-26'], 1) + hP('M-6-54v-9a6 6 0 0 1 12 0v9Z', '#f3cf7c', 1.6)) + hCristal(x, y - 128 * s, .42 * s);
const hRaposa = (x, y, s = 1) => hG(x, y, s, hP('M-12 0c-26 3-30-22-15-34 0 14 9 16 17 17Z', '#e2975c') + hP('M-27-34c-7 6-8 12-6 18l11-8Z', '#f7e8cc', 1.6) + hP('M-14 0c-5-20 6-28 15-28 11 0 14 14 12 28Z', '#e2975c') + hP('M-4-24-7-46 5-38h7l10-8-1 20c-4 11-19 12-25 2Z', '#e2975c') + hP('M4-24c4 6 9 6 13 0-3 9-10 9-13 0Z', '#f7e8cc', 1) + hC(3, -30, 1.5, HK, 0) + hC(14, -30, 1.5, HK, 0) + hTraco(['M-9-3l3-10M-4-2l2-12M-24-12l8 5M-26-18l8 6M8-4v-7']));
// gente: manto, cabeça e cabelo; o: { m manto, h cabelo, b barba, olho 'x' fechado }
const hGente = (x, y, s, o) => hG(x, y, s, hP('M-19 0C-18-30-13-46 0-46S18-30 19 0Z', o.m) + hS('M4 0C7-20 6-36 2-46 14-44 18-26 19 0Z') + hP(o.br || 'M-12-34c-7 8-9 14-7 20M12-34c7 8 9 14 7 20') + hC(0, -56, 12, '#f0cfa8') + hP(o.h[1], o.h[0]) + (o.olho ? hP('M-7-55q2.5 3 5 0M3-55q2.5 3 5 0', 'none', 1.5) : hC(-4, -55, 1.5, HK, 0) + hC(5, -55, 1.5, HK, 0)) + (o.b ? hP('M-11-53c0 18 3 28 11 34 8-6 11-16 11-34-5 5-17 5-22 0Z', '#f4efe0', 1.7) + hTraco(['M-4-44l2 16M3-44l-1 18']) : hP('M-2-49q3 2 5 0', 'none', 1.3)));
const HCAB = { ilvara: ['#c9754a', 'M-12-50c-6-24 4-22 12-22s19 0 13 24c4 8 3 14 1 18-6-6-3-20-5-27-7 0-12-3-14-6-2 4-6 6-8 8 1 8-1 18-6 23-1-6 4-10 7-18Z'], morvan: ['#5a5360', 'M-13-52c-3-22 8-21 13-20 8-2 17 4 13 20-3-7-7-10-11-10-4 4-11 3-15 10Z'], aldren: ['#9a6b3c', 'M-13-54c-2-20 8-18 13-18 9-1 16 5 13 18-3-5-6-8-8-8-6 3-14 1-18 8Z'], mago: ['#5f73b5', 'M-19-58C-8-66-4-86 10-96c-2 12 4 26 9 38-10 5-28 5-38 0Z'] };
const hCav = (x, y, s, o = {}) => hG(x, y, s, hP('M-14-50C-36-34-36-14-32 0h22Z', '#c2675c') + hTraco(['M-28-4l5-26M-22-3l4-28']) + hP('M-14 0-15-48h30L14 0H4v-18h-8V0Z', '#a9adb2') + hP('M-22-52h44l-5 15h-34Z', '#c0c4c6') + hS('M2-52h20l-5 15-2 37H5v-18L2-20Z') + (o.nu ? hC(0, -64, 12, '#f0cfa8') + hP('M-13-62c-2-20 8-18 13-18 9-1 16 5 13 18-3-5-6-8-8-8-6 3-14 1-18 8Z', '#9a6b3c') + (o.nu === 1 ? hC(-4, -63, 1.5, HK, 0) + hC(5, -63, 1.5, HK, 0) + hP('M-4-57q4 4 8 0', 'none', 1.4) : hP('M-7-63q2.5 3 5 0M3-63q2.5 3 5 0', 'none', 1.5)) : hP('M-13-52v-17a13 14 0 0 1 26 0v17Z', '#c0c4c6') + hP('M-9-68H9v9H-9Z', '#2b1a0e', 1.5) + hP('M0-82c9-14 21-9 23 1-8-4-15 0-19 7Z', '#c2675c')) + (o.esp ? hP('M24-44 29-100l5 56-5 6Z', '#dcdcd6', 1.7) + hP('M20-42h18M29-42v12', 'none', 3) + hP('M16-46c4 6 8 8 12 8') : ''));
const hVulto = (x, y, s) => hG(x, y, s, hP('M-18 0c-6-34 2-46 18-46S24-34 18 0c-6-6-9-6-12 0-4-6-8-6-12 0-3-6-7-6-12 0Z', '#5f6a6c') + hS('M-18 0c-6-34 2-46 18-46S24-34 18 0Z') + hC(-6, -28, 2.6, '#e8b45c', 1) + hC(7, -28, 2.6, '#e8b45c', 1));
const HIST_CENA = [
  // Ilvara, Morvan e o guarda na primeira noite da torre
  () => hMancha('#cfd3c6') + hC(324, 66, 21, '#f6e6b4') + hS('M324 45a21 21 0 0 1 0 42 26 26 0 0 0 0-42Z') + hEst([[62, 62], [112, 38], [152, 84], [262, 40], [286, 108], [90, 112]]) + hP('M8 206C70 160 116 186 164 162S300 150 392 204L380 250H20Z', '#b9c6ae', 1.4) + hTraco(['M60 186l16-8M86 184l14-4M300 172l18 8M330 184l14 8'])
    + hArv(56, 226, .9) + hArv(88, 216, .66) + hArv(352, 226, 1) + hArv(318, 214, .62) + hP('M12 246C90 214 150 206 204 206S320 216 390 248C330 284 90 288 12 246Z', '#a9bd8a') + hTorre(204, 212, 1.08) + hRaios(204, 74, 34, 56, 16) + hP('M196 212c-10 18-34 30-22 60M214 212c0 20-6 34 8 58', 'none', 1.5)
    + hGente(134, 262, .8, { m: '#a58cc0', h: HCAB.ilvara }) + hGente(98, 258, .8, { m: '#7f9fa8', h: HCAB.morvan }) + hCav(276, 262, .8, { nu: 1, esp: 1 }) + hRaposa(318, 266, .72) + hTraco(['M30 252l4-8M36 253l1-9M160 270l4-8M166 271l1-9M236 272l3-9M356 256l4-8M362 255l1-8']),
  // o guarda encosta a testa no cristal
  () => hMancha('#d5c6cc') + hRaios(214, 120, 84, 158, 34) + hP('M36 248C110 232 300 230 368 250 300 282 110 284 36 248Z', '#c0ad98') + hTraco(['M80 252h40M140 262h46M230 264h40M290 250h34']) + hCristal(214, 146, 1.72) + hP('M198 30l-8 20M236 34l6 18', 'none', 1.6) + hG(284, 264, -1.22, hCav(0, 0, 1, { nu: 2 }) + hP('M14-46C24-50 32-52 42-54l4 7c-10 2-20 6-30 12Z', '#c0c4c6'))
    + hGente(104, 262, 1.05, { m: '#a58cc0', h: HCAB.ilvara, br: 'M-14-32c4 6 10 6 15-10M14-32c-3 6-8 6-12-10' }) + hRaposa(344, 270, -.86) + hG(166, 270, .9, hP('M-13 0v-17a13 14 0 0 1 26 0V0Z', '#c0c4c6') + hP('M-9-16H9v8H-9Z', '#2b1a0e', 1.5) + hP('M0-30c9-13 20-8 22 1-8-4-14 0-18 6Z', '#c2675c')) + [[150, 74], [286, 84], [128, 128], [304, 146], [262, 40]].map(([x, y]) => hP(`M${x} ${y - 7}l3 7-3 7-3-7Z`, '#f6e6b4', 1.3)).join(''),
  // Morvan virou o Lich, e o cavaleiro anda dentro da Névoa
  () => hMancha('#b9cbc8') + hP('M104 262c-8-84 24-120 96-120s104 36 96 120Z', '#8a7f9c') + hS('M200 142c72 0 104 36 96 120h-76c10-40 4-90-20-120Z') + hTraco(['M130 250c0-50 14-76 36-92M152 254c0-46 8-70 24-90M250 252c0-44-8-68-22-88']) + hP('M156 126c-6-62 94-62 88 0 0 18-12 22-14 42h-60c-2-20-14-24-14-42Z', '#f1e8d2') + hC(181, 122, 13, '#3a2a22') + hC(219, 122, 13, '#3a2a22') + hC(181, 122, 4.5, '#8fd6dc', 0) + hC(219, 122, 4.5, '#8fd6dc', 0) + hP('M200 136l-6 12h12Z', '#3a2a22', 1.4) + hP('M182 158v10M191 157v11M200 157v11M209 157v11M218 158v10', 'none', 1.6) + hTraco(['M164 104l8-14M168 138l6 6M232 138l-6 6', 'M226 84l-8 10 6 6'])
    + hP('M150 82l-8-46 26 20 32-34 32 34 26-20-8 46c-30-10-70-10-100 0Z', '#e2bd62') + hS('M200 22l32 34 26-20-8 46c-16-6-32-8-50-8Z') + hC(200, 62, 6, '#c2675c', 1.6) + hP('M108 214c-20-14-34-12-44 0 10-2 14 0 18 4-10 0-16 4-18 12 8-4 14-4 20-2-4 4-6 8-4 14 10-12 22-12 34-10ZM292 214c20-14 34-12 44 0-10-2-14 0-18 4 10 0 16 4 18 12-8-4-14-4-20-2 4 4 6 8 4 14-10-12-22-12-34-10Z', '#f1e8d2', 1.8)
    + hP('M8 236c40-22 70 6 112-8s80 8 124-4 90 4 148 4c-2 26-14 44-36 50H44C20 272 8 256 8 236Z', '#a7c2c0', 1.6) + hTraco(['M30 250c30-12 44 6 74-4M130 262c34-10 60 6 96-4M260 248c30-8 60 6 96-2M170 246c12-6 26-4 24 4s-16 4-12-2M318 266c10-6 24-4 22 3s-14 4-10-2'], 1.5) + hCav(70, 270, .8) + [[124, 272, .62], [276, 276, .66], [314, 266, .56], [350, 270, .66]].map(a => hVulto(...a)).join('') + hTraco(['M40 276c40-8 70 6 120-2s90 6 170-2'], 1.6),
  // o mago encosta o ouvido e o cristal lembra
  () => hMancha('#bfd2d2') + hRaios(214, 128, 96, 160, 32) + hCristal(214, 138, 2.05) + `<g opacity=".78">${hG(214, 172, .95, hCav(0, 0, 1, { nu: 1 }) + hP('M16-46c10-4 14-14 16-24') + hP('M22-72h20v9H22Z', '#a88660', 1.7))}</g>` + [[64, 74, 'M-7-10v20M-7-10l13 7-13 7'], [112, 40, 'M-7-10v20M7-10v20M-7-4l14 8'], [334, 62, 'M0-10v20M0-10l8 7M0-3l8 7'], [356, 132, 'M-7 10V-10L7 10V-10'], [46, 142, 'M0-10-8 0 0 10 8 0Z'], [300, 36, 'M-6-9 6 9M6-9-6 9']].map(([x, y, d], i) => `<g transform="translate(${x} ${y}) rotate(${i * 37 % 26 - 13})">${hP('M-17-19h32l6 9-4 29h-34l-4-29Z', '#c3b6d6')}${hS('M4-19h11l6 9-4 29H8Z')}${hP(d, 'none', 2.6)}</g>`).join('')
    + hP('M40 256C120 238 300 238 364 256 300 284 110 286 40 256Z', '#c0ad98') + hTraco(['M80 262h36M230 270h44M300 262h30']) + hG(142, 270, 1.22, hGente(0, 0, 1, { m: '#7f92cc', h: HCAB.mago, b: 1, olho: 1, br: 'M12-34c10-2 18-10 22-20M-12-34c-7 8-9 14-7 20' })) + hRaposa(292, 272, -.9) + hP('M178 82c-8-4-8-14 0-18M170 88c-14-8-14-24 0-32', 'none', 1.5),
  // a porta aberta e a goteira
  () => hMancha('#cdc6b8') + hTraco(['M48 70h34v18H48ZM70 124h34v18H70ZM40 172h32v18H40ZM306 60h36v18h-36ZM322 116h36v18h-36ZM300 170h34v18h-34ZM92 36h30v16H92Z'], 1.5) + hP('M122 236V112a78 78 0 0 1 156 0v124Z', '#a88660') + hTraco(['M130 230V112a70 70 0 0 1 140 0v118', 'M122 150h12M122 190h12M266 150h12M266 190h12M146 62l8 10M254 62l-8 10M200 34v12']) + hP('M138 236V114a62 62 0 0 1 124 0v122Z', '#f8e3a2') + hRaios(200, 130, 30, 58, 20, .5, 1) + hP('M138 114 88 92v158l50-14ZM262 114l50-22v158l-50-14Z', '#b98d5e') + hS('M138 114 116 104v138l22-6ZM262 114l22-10v138l-22-6Z') + hTraco(['M104 100v144M120 107v132M296 100v144M280 107v132']) + hC(128, 178, 3.5, '#e2bd62', 1.5) + hC(272, 178, 3.5, '#e2bd62', 1.5)
    + hP('M126 236h148v13H126ZM110 249h180v14H110ZM94 263h212v15H94Z', '#c9c2b4') + hTraco(['M150 252l10 8M240 252l12 8M120 266l10 9M270 267l12 8M196 266l8 8']) + hGente(166, 250, .98, { m: '#7f92cc', h: HCAB.mago, b: 1 }) + hCav(222, 252, 1, { nu: 1 }) + hRaposa(268, 266, -.78) + hP('M334 146c-7 11-8 18 0 19 8-1 7-8 0-19ZM334 196c-5 8-6 13 0 14 6-1 5-6 0-14Z', '#9cc4d0', 1.6) + hP('M314 262c8-5 32-5 40 0-8 5-32 5-40 0Z', '#9cc4d0', 1.6) + hTraco(['M322 252l-6-8M346 252l7-8M334 248v-9'], 1.4),
  // primeira página: o cristal, rascunhado por Ilvara (linhas de esboço, riscos de sombra, brilho)
  () => hMancha('#c4d8cc', 'M120 70C160 20 260 34 288 92S300 210 244 240 132 250 112 196 92 106 120 70Z')
    + hP('M201 24 270 112 199 252 131 114Z', '#a9dcd2', 2.6) + hTraco(['M198 18 274 114 200 258M204 26 134 111 197 248', 'M128 114h146', 'M201 14v12M199 250v16'], 1.2, .55)
    + hP('M131 114 176 100 201 24 228 101 270 112 225 128 199 252 175 127Z', 'none', 1.7) + hP('M176 100 225 128M228 101 175 127', 'none', 1.1) + hS('M228 101 270 112 199 252 225 128Z') + hS('M201 24 228 101 270 112Z')
    + hTraco(['M140 118l30 48M146 116l30 56M156 118l24 46', 'M182 140l8 62M190 148l5 40'], 1.1, .65) + hP('M162 96 191 50', 'none', 3, '#fff8e4') + hP('M156 108l5-8', 'none', 3, '#fff8e4')
    + hRaios(201, 134, 92, 130, 22) + hEst([[78, 58], [330, 76], [92, 214], [318, 206], [58, 134], [348, 146]])
    + hP('M128 276c30-9 118-9 148 0', 'none', 2) + hTraco(['M140 282h40M192 284h52M254 280h16M150 270l6 5M240 269l-7 6'], 1.3)
];
// O desenho vira uma imagem pronta uma vez só: assim ele é o mesmo com a folha parada ou virando (o filtro recalculado em cada tira mudava a arte)
const HIST_ART = [], histSvg = c => `<g filter="url(#hMao)">${HIST_CENA[c]()}</g>`;
const histCena = c => HIST_ART[c] ? `<img class="hcena" src="${HIST_ART[c]}" width="800" height="600" alt="" aria-hidden="true" decoding="sync">` : `<svg class="hcena" data-c="${c}" viewBox="0 0 400 300" aria-hidden="true">${histSvg(c)}</svg>`;
function histArtes() {
  HIST_CENA.forEach((_, c) => {
    if (HIST_ART[c] !== undefined) return; HIST_ART[c] = '';
    const defs = [...document.querySelector('.hdefs').children].map(e => new XMLSerializer().serializeToString(e)).join(''), im = new Image();
    im.onload = () => {
      const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = 800; a.height = b.height = 600;
      a.getContext('2d').drawImage(im, 0, 0);
      const g = b.getContext('2d'); g.drawImage(a, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#f2e3bc'; g.fillRect(0, 0, 800, 600); g.globalCompositeOperation = 'multiply'; g.drawImage(a, 0, 0); // a tinta já misturada com o papel
      b.toBlob(f => { if (!f) return; HIST_ART[c] = URL.createObjectURL(f); new Image().src = HIST_ART[c]; document.querySelectorAll(`svg.hcena[data-c="${c}"]`).forEach(e => { e.outerHTML = histCena(c); }); });
    };
    im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 400 300">${defs}${histSvg(c)}</svg>`);
  });
}

/* ---------- o livro: frente, e em cada capítulo uma folha com o desenho e quatro de texto (26 folhas) ---------- */
const HIST_FOLHAS = [{ k: 'frente' }]; HIST.forEach((C, c) => { HIST_FOLHAS.push({ k: 'cap', c }); C.p.forEach((_, i) => HIST_FOLHAS.push({ k: 'pg', c, n: HIST_INI[c] + i })); });
const histFolhaDe = n => HIST_FOLHAS.findIndex(f => f.n === n), histDupla = () => innerWidth > 860 && innerHeight > 480;
const HV = 'aeiou', HA = 'áéíóúâêôãõà', HCS = 'bcdfglmnprstvz';
// troca as letras sempre do mesmo jeito: parece escrita, mas não dá para ler (e não entrega a história)
const histEmbaralha = (w, k) => [...w].map((ch, i) => { const l = ch.toLowerCase(), q = k * 5 + i * 3 + l.charCodeAt(0); const r = HV.includes(l) || HA.includes(l) ? HV[q % 5] : /[a-zç]/.test(l) ? HCS[q % HCS.length] : l; return l === ch ? r : r.toUpperCase(); }).join('');
function histTexto(n) {
  const P = HIST_PG[n], lida = n < histN(), prox = n === histN(), perto = prox ? Math.min(1, P.req[2]()) * 0.55 : 0, nome = !!histS().v[HIST_NOME];
  return P.tx.split(' ').map((w, i) => {
    const d = ` style="--i:${i};--r:${((i * 53 + n * 7) % 7 - 3) * .4}deg;--y:${((i * 29 + n) % 5 - 2) * .6}px;--o:${1 - (i * 31 + n * 3) % 6 * .035}"`; // mão de gente: cada palavra sai um pouco diferente
    if (w.includes('{N}')) return nome ? `<b class="hnome"${d}>${w.replace('{N}', 'Aldren')}</b>` : `<span class="hborrao"${d}${lida ? ' role="img" aria-label="nome borrado"' : ''}></span>`;
    if (P.quem === 'O cavaleiro' && lida) return `<span${d}>${[...w].map((l, k) => `<i style="--a:${((i * 13 + k * 29) % 9 - 4) * 1.6}deg;--b:${((i * 7 + k * 17) % 5 - 2) * .8}px;--c:${1 - (i + k * 3) % 5 * .06}">${l}</i>`).join('')}</span>`;
    if (lida) return `<span${d}>${i ? w : `<em class="hcapit">${w[0]}</em>${w.slice(1)}`}</span>`;
    return (i * 37 + n * 11) % 100 < perto * 100 ? `<span class="hvolta">${w}</span>` : `<span class="hapag">${histEmbaralha(w, i + n)}</span>`;
  }).join(' ');
}
const HORN = '<svg class="horn" viewBox="0 0 200 16" aria-hidden="true"><path d="M4 8h72M124 8h72" stroke="#8a5a2a" stroke-width="2" stroke-linecap="round"/><path d="M100 1l7 7-7 7-7-7ZM84 5l3 3-3 3-3-3ZM116 5l3 3-3 3-3-3Z" fill="#8a5a2a"/></svg>';
function histFolha(f, nova) { // o miolo de uma folha
  const F = HIST_FOLHAS[f]; if (!F) return '';
  if (F.k === 'frente') return `<div class="hfrente"><small>O livro de Ilvara</small><h3>História da Torre</h3>${histCena(HIST_CENA.length - 1)}<p>${histN() >= HIST_PG.length ? 'Toda a tinta voltou. O livro está completo.' : 'A Névoa apagou estas páginas. Cada horda vencida faz a tinta voltar.'}</p></div>`;
  const C = HIST[F.c];
  if (F.k === 'cap') { const on = histN() > HIST_INI[F.c]; return `<div class="hplaca${on ? '' : ' apagada'}"><small>Capítulo ${F.c + 1}</small><h3>${on ? C.t : `<span aria-label="título apagado">${C.t.split(' ').map((w, i) => histEmbaralha(w, i + F.c)).join(' ')}</span>`}</h3>${HORN}${histCena(F.c)}${on ? `<cite>${C.quem === 'O mago' ? 'pelo mago' : 'por ' + C.quem}</cite>` : ''}</div>`; }
  const P = HIST_PG[F.n], lida = F.n < histN(), nota = lida ? '' : F.n > histN() ? 'A Névoa apagou esta página.' : P.req[1]() ? 'A tinta volta na próxima horda vencida ou no Despertar.' : `${P.req[0]} para a tinta voltar.`;
  return `<div class="hpg${lida ? '' : ' apagada'}${nova && lida && !reducedMo() ? ' molhada' : ''}${P.quem === 'Morvan' ? ' morvan' : P.quem === 'Ilvara' ? '' : P.quem === 'O cavaleiro' ? ' cavaleiro' : ' mago'}"><p class="htx"${lida ? '' : ' aria-hidden="true"'}>${histTexto(F.n)}</p>${lida ? (P.quem === 'O cavaleiro' ? '' : `<cite>${P.quem}</cite>`) : `<p class="hnota">${nota}</p>`}</div><i class="hnum">${F.n + 1}</i>`;
}
/* ---------- o livro que se mexe: capa que abre e folha que curva. Tudo em quadros prontos (animate), sem conta a cada quadro ---------- */
const HIST_GEMA = '<svg class="hselo" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4 50 26 32 60 14 26Z" fill="#7fe3d4" stroke="#05060c" stroke-width="3" stroke-linejoin="round"/><path d="M14 26h36M32 4l-7 22 7 34 7-34Z" fill="none" stroke="#05060c" stroke-width="2.4" stroke-linejoin="round"/></svg>';
const histSuave = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, histDiv = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
// abre = true: o livro fechado aparece, a capa gira na lombada e mostra as páginas; false: o caminho de volta
function histCapa(abre, fim) {
  const L = $('histLivro'), D = histDupla(), dur = abre ? 1500 : 620, t = ++HISTV.capa;
  L.querySelectorAll('.hcapav, .hvira, .hsombra').forEach(x => x.remove()); L.getAnimations().forEach(a => a.cancel()); L.classList.add('fechado');
  const c = histDiv('hcapav', `<div class="face frente"><span>História da Torre</span>${HIST_GEMA}<small>O livro de Ilvara</small></div><div class="face dentro">${D ? `<div class="hfolha esq">${$('histE').innerHTML}</div>` : ''}</div>`);
  c.setAttribute('aria-hidden', 'true'); L.appendChild(c);
  const ks = abre ? [{ t: 0, a: 0 }, { t: .3, a: 0 }, { t: 1, a: -180 }] : [{ t: 0, a: -180 }, { t: .8, a: 0 }, { t: 1, a: 0 }], op = { duration: dur, fill: 'both' };
  c.animate(ks.map(k => ({ offset: k.t, transform: `rotateY(${k.a}deg)`, easing: 'cubic-bezier(.55, 0, .3, 1)' })), op);
  if (D) L.animate(ks.map(k => ({ offset: k.t, transform: `translateX(${k.a ? 0 : -25}%)`, easing: 'cubic-bezier(.55, 0, .3, 1)' })), op); // fechado, o livro fica no meio da tela
  setTimeout(() => { if (HISTV.capa !== t) return; c.remove(); L.getAnimations().forEach(a => a.cancel()); L.classList.remove('fechado'); if (fim) fim(); }, dur + 30);
}
// a folha é cortada em tiras encaixadas uma na outra: cada uma gira um pouco mais, e o papel curva enquanto passa
const HIST_TIRAS = 6, HIST_DUR = 850;
function histCurva(L, R, frente, verso, vai) {
  const w = R.offsetWidth, sw = w / HIST_TIRAS, x = histDiv('hvira'), sombra = histDiv('hsombra'), tiras = [], N = 24; let pai = x;
  x.setAttribute('aria-hidden', 'true'); Object.assign(x.style, { left: R.offsetLeft + 'px', top: R.offsetTop + 'px', width: w + 'px', height: R.offsetHeight + 'px' });
  Object.assign(sombra.style, { left: R.offsetLeft + 'px', top: R.offsetTop + 'px', height: R.offsetHeight + 'px' });
  for (let i = 0; i < HIST_TIRAS; i++) {
    const s = histDiv('htira'); s.style.width = sw + 1 + 'px'; s.style.left = (i ? sw : 0) + 'px';
    for (const [cls, html, pos] of [['dir', frente, -i * sw], ['esq verso', verso, -(HIST_TIRAS - 1 - i) * sw]]) {
      const f = histDiv('face' + (cls === 'dir' ? '' : ' verso'), `<div class="hfolha ${cls.split(' ')[0]}">${html}</div><i></i><b></b>`);
      f.firstChild.style.width = w + 'px'; f.firstChild.style.left = pos + 'px'; s.appendChild(f);
    }
    pai.appendChild(s); pai = s; tiras.push(s);
  }
  const quadros = tiras.map(() => []), luz = tiras.map(() => [[], []]), chao = [];
  for (let k = 0; k <= N; k++) {
    const u = vai ? k / N : 1 - k / N, e = histSuave(u), dobra = 34 * Math.sin(Math.PI * e); // a ponta solta chega por último
    let ang = -180 * e - dobra, tipo = 0;
    for (let i = 0; i < HIST_TIRAS; i++) {
      if (i) ang += 2 * dobra / (HIST_TIRAS - 1);
      quadros[i].push({ transform: `rotateY(${i ? 2 * dobra / (HIST_TIRAS - 1) : -180 * e - dobra}deg)` });
      for (const lado of [0, 1]) luz[i][lado].push({ opacity: .36 * Math.abs(Math.sin((ang + (lado ? 1 : -1) * dobra / (HIST_TIRAS - 1)) * Math.PI / 180)) * (1 - (i + lado) / HIST_TIRAS * .4) }); // sombra em cada beirada, para não aparecer a emenda
      tipo += sw * Math.cos(ang * Math.PI / 180);
    }
    chao.push({ transform: `translateX(${tipo}px) scaleX(${tipo < 0 ? -1 : 1})`, opacity: Math.sin(Math.PI * e) * .8 });
  }
  const op = { duration: HIST_DUR, fill: 'both' };
  L.append(sombra, x); tiras.forEach((s, i) => { s.animate(quadros[i], op); s.querySelectorAll(':scope > .face').forEach((face, verso) => face.querySelectorAll(':scope > i, :scope > b').forEach((v, lado) => v.animate(luz[i][verso ? 1 - lado : lado], op))); }); sombra.animate(chao, op);
  return () => { x.remove(); sombra.remove(); };
}

const HIST_PENA = '<svg viewBox="0 0 80 100" aria-hidden="true"><path d="M22 70C18 40 40 12 76 2 78 24 70 42 58 52L66 53C58 64 46 70 34 70Z" fill="#f6efe0" stroke="#05060c" stroke-width="3" stroke-linejoin="round"/><path d="M34 70C46 70 58 64 66 53L58 52C70 42 78 24 76 2 62 30 46 52 28 70Z" fill="#cfc3a6"/><path d="M76 2C52 24 32 52 4 96" fill="none" stroke="#05060c" stroke-width="3.4" stroke-linecap="round"/><path d="M38 47l-13-4M47 35l-12-8M57 24l-8-11M42 52l18 0M52 39l19-4" fill="none" stroke="#05060c" stroke-width="1.8" stroke-linecap="round"/><path d="M4 96l5-17 9 8Z" fill="#2b1a0e" stroke="#05060c" stroke-width="2" stroke-linejoin="round"/></svg>';
function histAjusta(folha) { // a letra à mão é larga: diminui até a página caber sem rolar
  const p = folha.querySelector('.htx'); if (!p) return; let z = histDupla() ? 19 : 17; p.style.setProperty('--hz', z + 'px');
  while (z > 11 && folha.scrollHeight > folha.clientHeight + 1) p.style.setProperty('--hz', --z + 'px');
}
function histEscreve() { // as páginas recém-chegadas são escritas pela pena, uma depois da outra
  let espera = .15;
  for (const folha of [$('histE'), $('histD')]) {
    const q = folha.querySelector('.hpg.molhada'); if (!q) continue;
    // a tinta aparece da esquerda para a direita, sem parar, e o bico da pena vai junto, subindo e descendo como quem escreve
    const ws = [...q.querySelectorAll('.htx > *')], vel = folha.clientWidth * 1.15, pena = histDiv('hpena', HIST_PENA), marcas = []; let t = 0, linha = null;
    const marca = (quando, x, y, giro = 0) => marcas.push([quando, x, y, giro]);
    ws.forEach((w, i) => {
      const x = w.offsetLeft, alt = w.offsetHeight, base = w.offsetTop + alt * .68, larg = w.offsetWidth, dur = Math.max(.07, larg / vel) + (i ? 0 : .8), n = Math.max(2, Math.round(larg / 8) + (i ? 0 : 6));
      if (linha !== null && base - linha > alt * .5) { marca(t + .09, x + 30, base - alt * .8, 8); t += .2; } // levanta a pena para mudar de linha
      linha = base; w.style.setProperty('--t', espera + t + 's'); w.style.setProperty('--u', dur + 's');
      for (let k = 0; k <= n; k++) marca(t + dur * k / n, x + larg * k / n, base - (k % 2 ? (i ? 6 : 16) : 0), k % 2 ? -5 : 3);
      t += dur + 7 / vel;
    });
    const ass = q.querySelector('cite');
    if (ass) { // a assinatura é a última coisa que a pena escreve, devagar
      const alt = ass.offsetHeight, base = ass.offsetTop + alt * .68, x = ass.offsetLeft, larg = ass.offsetWidth, dur = 1.1, n = 16;
      marca(t + .2, x - 10, base - alt, 8); t += .45; ass.style.setProperty('--t', espera + t + 's'); ass.style.setProperty('--u', dur + 's');
      for (let k = 0; k <= n; k++) marca(t + dur * k / n, x + larg * k / n, base - (k % 2 ? 10 : 0), k % 2 ? -6 : 4);
      t += dur;
    }
    const total = t + .35, fim = marcas[marcas.length - 1];
    marca(total, fim[1] + 40, fim[2] - 50, 14); // no fim ela sai da folha
    const ks = marcas.map(([quando, x, y, giro]) => ({ offset: Math.min(1, quando / total), transform: `translate(${x}px, ${y}px) rotate(${giro}deg)`, opacity: quando >= total ? 0 : 1 }));
    q.classList.replace('molhada', 'nova'); folha.appendChild(pena);
    pena.animate(ks, { duration: total * 1000, delay: espera * 1000, fill: 'forwards' }).onfinish = () => pena.remove();
    pena.style.opacity = 0; // a pena da segunda folha só aparece na vez dela
    espera += total + .15;
  }
}
function histSeca() { document.querySelectorAll('#histLivro .hpena').forEach(x => x.remove()); document.querySelectorAll('#histLivro .hpg.nova, #histLivro .hpg.molhada').forEach(x => x.classList.remove('nova', 'molhada')); } // um toque: a página aparece toda de uma vez

function histMostra(f, vira = 0) { // abre o livro na folha f; vira = 1 ou -1 anima a folha passando
  histArtes(); if (HISTV.termina) HISTV.termina(); // um toque no meio da virada: assenta a folha anterior antes, senão a próxima leva a página velha
  const V = HISTV, H = histS(), B = $('histView'), D = histDupla(), abriu = B.hidden; f = Math.max(0, Math.min(HIST_FOLHAS.length - 1, f)); if (D) f -= f % 2;
  if (abriu) V.foco = document.activeElement; const de = V.f, vis = D ? [f, f + 1] : [f], novas = new Set(); let pr = '';
  for (const x of vis) { const F = HIST_FOLHAS[x]; if (!F || F.k !== 'pg' || F.n >= histN() || H.v[F.n]) continue; H.v[F.n] = 1; novas.add(x);
    if (histCapLido(F.c)) { const v = histPremio(); S.shards += v; pr = `Capítulo ${F.c + 1} completo: +${fmt(v)} Fragmentos.`; if (histLidas() >= HIST_PG.length) { skinCheck(); pr += ' O Manto de Aldren está em Cosméticos.'; } } } // cada página só é lida pela primeira vez uma vez, então o prêmio também
  SND.play(pr ? 'melhoria' : 'toque'); V.f = f; V.sig = '';
  const E = $('histE'), R = $('histD'), L = $('histLivro'), velhaE = E.innerHTML.replace(/ nova\b/, ''), velhaD = R.innerHTML.replace(/ nova\b/, ''); L.classList.toggle('uma', !D); L.querySelectorAll('.hvira, .hsombra, .hpena').forEach(x => x.remove()); B.hidden = false;
  E.innerHTML = D ? histFolha(f, novas.has(f)) : ''; R.innerHTML = histFolha(D ? f + 1 : f, novas.has(D ? f + 1 : f)); B.hidden = false; histAjusta(E); histAjusta(R); E.scrollTop = R.scrollTop = 0;
  if (vira && !abriu && de !== f && !reducedMo()) { // a folha que passa: frente com o que estava, verso com o que chega; por baixo já fica o novo, menos o lado que ela ainda cobre
    const t = ++V.vira, novaE = E.innerHTML, novaD = R.innerHTML, vai = vira > 0;
    if (D) { if (vai) E.innerHTML = velhaE; else R.innerHTML = velhaD; } else if (!vai) R.innerHTML = velhaD;
    const tira = histCurva(L, R, vai ? velhaD : novaD, D ? (vai ? novaE : velhaE) : '', vai);
    const assenta = V.termina = () => { if (V.termina !== assenta) return; V.termina = null; if (vai) E.innerHTML = novaE; else R.innerHTML = novaD; tira(); histEscreve(); };
    setTimeout(() => { if (V.vira === t) assenta(); }, HIST_DUR + 20);
  } else V.vira++;
  if (!$('histLivro').querySelector('.hvira') && !(abriu && !reducedMo())) histEscreve();
  $('histPr').textContent = pr; $('histPr').hidden = !pr; $('histAnt').disabled = f === 0; $('histProx').disabled = f + (D ? 2 : 1) >= HIST_FOLHAS.length;
  $('histPos').textContent = `${histN()} de ${HIST_PG.length} páginas com tinta`; B.hidden = false; const volta = B.classList.contains('fechando'); B.classList.remove('fechando'); if (abriu || volta) { $('histFecha').focus({ preventScroll: true }); if (!reducedMo()) histCapa(true, histEscreve); } if (novas.size) save(); renderHist();
}
const histLe = n => histMostra(histFolhaDe(n)), histPassa = d => { const p = histDupla() ? 2 : 1, f = HISTV.f + d * p; if (f >= 0 && f < HIST_FOLHAS.length) histMostra(f, d); };
function histFecha() { // fecha a capa e só então some
  const B = $('histView'); if (B.hidden || B.classList.contains('fechando')) return; HISTV.f = Math.max(0, HISTV.f); HISTV.vira++;
  const some = () => { B.hidden = true; B.classList.remove('fechando'); HISTV.f = -1; const f = HISTV.foco; HISTV.foco = null; if (f && f.isConnected && f !== document.body) f.focus({ preventScroll: true }); };
  if (reducedMo()) return some(); B.classList.add('fechando'); histCapa(false, some);
}
$('histLivro').addEventListener('click', histSeca); document.fonts.addEventListener('loadingdone', () => { if (!$('histView').hidden) { histAjusta($('histE')); histAjusta($('histD')); } });
$('histAnt').addEventListener('click', () => histPassa(-1)); $('histProx').addEventListener('click', () => histPassa(1)); $('histFecha').addEventListener('click', histFecha);
$('histView').addEventListener('click', e => { if (e.target === $('histView')) histFecha(); });
{ let x0 = null, y0 = 0; const L = $('histLivro'); L.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; }); // arrastar o dedo de lado também vira a página
  L.addEventListener('touchend', e => { const t = e.changedTouches[0]; if (x0 !== null && Math.abs(t.clientX - x0) > 45 && Math.abs(t.clientX - x0) > 1.5 * Math.abs(t.clientY - y0)) histPassa(t.clientX < x0 ? 1 : -1); x0 = null; }, { passive: true }); }
document.addEventListener('keydown', e => { if ($('histView').hidden || $('histView').classList.contains('fechando')) return; if (e.key === 'Escape') histFecha(); else if (e.key === 'ArrowLeft') histPassa(-1); else if (e.key === 'ArrowRight') histPassa(1); });
addEventListener('resize', () => { if (!$('histView').hidden && $('histLivro').classList.contains('uma') === histDupla()) histMostra(HISTV.f); });

/* ---------- cartão em Colecionáveis: o livro fechado, o que falta para a próxima página e o índice ---------- */
function renderHist() {
  if (curTab !== 'rel' || CV.rel !== 'hist') return; histArtes(); const n = histN(), H = histS(), pr = HIST_PG[n], ok = pr && pr.req[1](), sig = [n, histLidas(), ok].join('|'); if (sig === HISTV.sig) return; HISTV.sig = sig;
  const nl = HIST_PG.findIndex((_, k) => k < n && !H.v[k]);
  $('histList').innerHTML = `<button class="hcapa" type="button" data-hf="${nl >= 0 ? histFolhaDe(nl) : 0}"><span class="hcapat">História da Torre</span><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4 50 26 32 60 14 26Z" fill="#7fe3d4" stroke="#05060c" stroke-width="3" stroke-linejoin="round"/><path d="M14 26h36M32 4l-7 22 7 34 7-34Z" fill="none" stroke="#05060c" stroke-width="2.4" stroke-linejoin="round"/></svg><span class="btn">${nl >= 0 ? 'Ler a página nova' : 'Abrir o livro'}</span></button><div class="hindice">${HIST.map((C, c) => { const a = HIST_INI[c], tam = C.p.length, on = n > a; let p = ''; for (let i = a; i < a + tam; i++) p += `<i class="${i >= n ? '' : H.v[i] ? 'on' : 'nv'}"></i>`; return `<button type="button" data-hf="${HIST_FOLHAS.findIndex(f => f.k === 'cap' && f.c === c)}" class="${on ? '' : 'apagada'}"><b>${c + 1}. ${on ? C.t : 'Capítulo apagado'}</b><span aria-label="${Math.max(0, Math.min(tam, n - a))} de ${tam} páginas">${p}</span></button>`; }).join('')}</div>`;
  $('histDica').innerHTML = pr ? `<b>Próxima página:</b> ${ok ? 'a tinta volta na próxima horda vencida ou no Despertar.' : pr.req[0] + '.'}` : 'Toda a tinta voltou. O livro está completo.';
}
$('histList').addEventListener('click', e => { const b = e.target.closest('[data-hf]'); if (b) histMostra(+b.dataset.hf); });
