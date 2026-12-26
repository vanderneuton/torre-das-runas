'use strict';
// desempenho (v268): formatadores de número guardados (toLocaleString com opções cria um formatador novo a cada chamada, e é chamado centenas de vezes por segundo)
const _NF = {}; const nfmt = (n, d) => (_NF[d] || (_NF[d] = new Intl.NumberFormat('pt-BR', d === undefined ? undefined : { maximumFractionDigits: d }))).format(n);
const SAVE_KEY = 'torre-das-runas-v1';

/* ================= DADOS ================= */
const GENS = [
  { id:'faisca',  name:'Faísca Errante',        desc:'Uma centelha curiosa que orbita o cristal.', base:15,     rate:0.1,   atk:0.3,  color:'#7fe3d4', shape:'spark' },
  { id:'vela',    name:'Aprendiz de Vela',      desc:'Lê pergaminhos à luz de velas a noite toda.', base:100,   rate:1,     atk:1.5,  color:'#f2b45a', shape:'candle' },
  { id:'coruja',  name:'Coruja Rúnica',         desc:'Traz runas perdidas das florestas.',          base:1100,  rate:8,     atk:6,    color:'#c9b38a', shape:'owl' },
  { id:'golem',   name:'Golem de Ardósia',      desc:'Carrega pedras de mana das minas.',           base:12000, rate:47,    atk:25,   color:'#8f9ab8', shape:'golem' },
  { id:'sala',    name:'Salamandra da Forja',   desc:'Funde metais e cristais no fogo vivo.',       base:1.3e5, rate:260,   atk:100,  color:'#ff8a5b', shape:'flame' },
  { id:'fantasma',name:'Bibliotecário Fantasma',desc:'Copia grimórios que ninguém lembra.',         base:1.4e6, rate:1400,  atk:400,  color:'#b59cff', shape:'ghost' },
  { id:'wyrm',    name:'Wyrm de Cristal',       desc:'Um dragão jovem que dorme sobre mana pura.',  base:2e7,   rate:7800,  atk:1600, color:'#5fd0ff', shape:'gem' },
  { id:'estrela', name:'Estrela Cativa',        desc:'Uma estrela convencida a morar no telhado.',  base:3.3e8, rate:44000, atk:6000, color:'#fff1a8', shape:'star' },
  { id:'fenix',   name:'Fênix Rúnica',          desc:'Renasce das cinzas a cada amanhecer, mais brilhante.', base:5.5e9, rate:250000, atk:22000, color:'#ff6b3d', shape:'flame' },
  { id:'grifo',   name:'Grifo das Alturas',     desc:'Meio águia, meio leão; patrulha os céus e traz mana das nuvens.', base:9e10, rate:1.4e6, atk:1.2e5, color:'#e2b46a', shape:'owl' },
  { id:'ent',     name:'Ent Ancião',            desc:'Uma árvore velha como a torre; suas raízes bebem a mana do chão.', base:1.45e12, rate:7.8e6, atk:6.5e5, color:'#6fbf5a', shape:'golem' },
  { id:'tita',    name:'Titã de Runas',         desc:'Um gigante de pedra acordado por runas antigas; cada passo faz a mana brotar.', base:2.3e13, rate:4.4e7, atk:3.6e6, color:'#9fb6ff', shape:'golem' },
  { id:'kraken',  name:'Kraken do Poço',        desc:'Um polvo arcano que nada no ar como se fosse água e puxa mana das profundezas.', base:3.7e14, rate:2.5e8, atk:2e7, color:'#ff7ab0', shape:'ghost' },
  { id:'dragao',  name:'Dragão Ancestral',      desc:'O mais velho dos dragões; dorme sobre um tesouro de runas e voa trazendo mana do sol.', base:5.9e15, rate:1.4e9, atk:1.1e8, color:'#e0503a', shape:'flame' },
];
const G = Object.fromEntries(GENS.map(g => [g.id, g]));
const FLOORS = ['Fundação','Sala das Velas','Biblioteca Esquecida','Viveiro das Corujas','Forja Rúnica','Galeria dos Ecos','Jardim Suspenso','Observatório','Câmara dos Cristais','Ninho do Wyrm','Sala do Tempo','Coroa Estelar'];
const floorReq = n => n <= 0 ? 0 : 400 * Math.pow(10, n - 1);   // mana total nesta torre para chegar ao andar n+1
const GROW = 1.17;
const RUNE_BASE = 1e7, RUNE_LOG0 = 6, RUNE_POW = 3; // v253: runas do Despertar = (dígitos da mana − 6)³
const HORDE_FLOOR = 2, HORDE_FI_MAX = 6; // índice do andar (Andar 3) que libera as hordas

/* Feitiços: req = condição para liberar; reqText = o que aparece enquanto está selado */
const UPGRADES = [];
const U = (id, name, desc, cost, req, reqText, fx) => UPGRADES.push(Object.assign({ id, name, desc, cost, req, reqText }, fx));
// por toques
U('toq1','Luvas de Seda Rúnica','Toques valem o dobro.', 200,   s=>s.totalClicks>=50,    'Toque a torre 50 vezes', {kind:'click', mult:2, icon:'spark'});
U('toq2','Dedos Faiscantes','Toques valem o dobro.',     8000,  s=>s.totalClicks>=500,   'Toque a torre 500 vezes', {kind:'click', mult:2, icon:'spark'});
U('toq3','Toque Gélido','Toques valem o dobro.',         4e5,   s=>s.totalClicks>=2000,  'Toque a torre 2.000 vezes', {kind:'click', mult:2, icon:'spark'});
U('toq4','Mão do Arquimago','Toques valem o triplo.',    5e7,   s=>s.totalClicks>=8000,  'Toque a torre 8.000 vezes', {kind:'click', mult:3, icon:'spark'});
U('toq5','Palma Estelar','Toques valem o triplo.',       2e10,  s=>s.totalClicks>=25000, 'Toque a torre 25.000 vezes', {kind:'click', mult:3, icon:'spark'});
U('toq6','Toque do Infinito','Toques valem o triplo.',   1e14,  s=>s.totalClicks>=60000, 'Toque a torre 60.000 vezes', {kind:'click', mult:3, icon:'spark'});
U('toq7','Toque Primordial','Toques valem o triplo.',    1e18,  s=>s.totalClicks>=150000, 'Toque a torre 150.000 vezes', {kind:'click', mult:3, icon:'spark'});
// combinações de familiares
U('enxame','Enxame de Faíscas','Cada Faísca Errante soma +1 mana a cada toque.', 1500, s=>s.gens.faisca>=10, 'Tenha 10 Faíscas Errantes', {kind:'swarm', icon:'spark'});
U('vigilia','Vigília Noturna','Aprendizes de Vela e Corujas Rúnicas produzem ×2.', 3e5, s=>s.gens.vela>=25&&s.gens.coruja>=10, 'Tenha 25 Aprendizes de Vela e 10 Corujas Rúnicas', {kind:'pair', gens:['vela','coruja'], mult:2, icon:'owl'});
U('forjados','Golems Forjados','Golems e Salamandras produzem ×2.', 5e7, s=>s.gens.golem>=25&&s.gens.sala>=10, 'Tenha 25 Golems e 10 Salamandras', {kind:'pair', gens:['golem','sala'], mult:2, icon:'golem'});
U('biblio','Biblioteca Viva','Fantasmas e Wyrms produzem ×2.', 2e10, s=>s.gens.fantasma>=25&&s.gens.wyrm>=10, 'Tenha 25 Fantasmas e 10 Wyrms', {kind:'pair', gens:['fantasma','wyrm'], mult:2, icon:'ghost'});
U('ceu','Céu em Chamas','Estrelas Cativas e Fênix Rúnicas produzem ×2.', 5e13, s=>s.gens.estrela>=25&&s.gens.fenix>=10, 'Tenha 25 Estrelas Cativas e 10 Fênix Rúnicas', {kind:'pair', gens:['estrela','fenix'], mult:2, icon:'flame'});
U('centelha','Golems Centelhados','Faíscas Errantes e Golems produzem ×2.', 3e7, s=>s.gens.faisca>=25&&s.gens.golem>=25, 'Tenha 25 Faíscas Errantes e 25 Golems', {kind:'pair', gens:['faisca','golem'], mult:2, icon:'golem'});
U('astros','Mapa dos Astros','Corujas Rúnicas e Estrelas Cativas produzem ×2.', 8e11, s=>s.gens.coruja>=50&&s.gens.estrela>=10, 'Tenha 50 Corujas Rúnicas e 10 Estrelas Cativas', {kind:'pair', gens:['coruja','estrela'], mult:2, icon:'owl'});
U('fornalha','Fornalha Renascida','Salamandras e Fênix Rúnicas produzem ×2.', 2e14, s=>s.gens.sala>=50&&s.gens.fenix>=10, 'Tenha 50 Salamandras e 10 Fênix Rúnicas', {kind:'pair', gens:['sala','fenix'], mult:2, icon:'flame'});
U('raizes','Raízes Profundas','Golens de Ardósia e Ents Anciões produzem ×2.', 1.3e16, s=>s.gens.golem>=150&&s.gens.ent>=10, 'Tenha 150 Golens de Ardósia e 10 Ents Anciões', {kind:'pair', gens:['golem','ent'], mult:2, icon:'golem'});
U('astral','Coroa Astral','Estrelas Cativas e Grifos produzem ×2.', 3e16, s=>s.gens.estrela>=100&&s.gens.grifo>=25, 'Tenha 100 Estrelas Cativas e 25 Grifos', {kind:'pair', gens:['estrela','grifo'], mult:2, icon:'star'});
U('ninhos','Ninhos nas Nuvens','Fênix Rúnicas e Grifos produzem ×2.', 2e15, s=>s.gens.fenix>=75&&s.gens.grifo>=25, 'Tenha 75 Fênix Rúnicas e 25 Grifos', {kind:'pair', gens:['fenix','grifo'], mult:2, icon:'flame'});
U('runasvivas','Runas Vivas','Corujas Rúnicas e Titãs de Runas produzem ×2.', 2e17, s=>s.gens.coruja>=150&&s.gens.tita>=10, 'Tenha 150 Corujas Rúnicas e 10 Titãs de Runas', {kind:'pair', gens:['coruja','tita'], mult:2, icon:'golem'});
U('gigantes','Passos de Gigante','Ents Anciões e Titãs de Runas produzem ×2.', 3e18, s=>s.gens.ent>=50&&s.gens.tita>=25, 'Tenha 50 Ents Anciões e 25 Titãs de Runas', {kind:'pair', gens:['ent','tita'], mult:2, icon:'golem'});
U('forjarunas','Forja de Runas','Salamandras e Titãs de Runas produzem ×2.', 1e18, s=>s.gens.sala>=200&&s.gens.tita>=10, 'Tenha 200 Salamandras e 10 Titãs de Runas', {kind:'pair', gens:['sala','tita'], mult:2, icon:'flame'});
U('fogo2','Chamas Vivas','A Bola de Fogo explode numa área 50% maior.', 3e8, s=>(s.spells&&s.spells.fogo||0)>=5, 'Deixe a Bola de Fogo no nível 5', {kind:'spellup', spell:'fogo', icon:'flame', color:'#ff8a5b'});
U('raio2','Raio Bifurcado','O Raio Arcano também cai no segundo inimigo mais forte.', 8e8, s=>(s.spells&&s.spells.raio||0)>=5, 'Deixe o Raio Arcano no nível 5', {kind:'spellup', spell:'raio', icon:'spark', color:'#b59cff'});
U('gelo2','Inverno Eterno','A Nevasca congela por 10 segundos em vez de 6.', 1.5e9, s=>(s.spells&&s.spells.gelo||0)>=5, 'Deixe a Nevasca no nível 5', {kind:'spellup', spell:'gelo', icon:'ghost', color:'#5fd0ff'});
U('cura2','Selo Duplo','O Selo Restaurador recupera 50% do escudo em vez de 30%.', 2.5e9, s=>(s.spells&&s.spells.cura||0)>=5, 'Deixe o Selo Restaurador no nível 5', {kind:'spellup', spell:'cura', icon:'gem', color:'#7fe3d4'});
U('tempestade','Tempestade Viva','A Corrente Trovejante salta em mais 3 inimigos.', 2e9, s=>(s.spells&&s.spells.cadeia||0)>=5, 'Deixe a Corrente Trovejante no nível 5', {kind:'chain', icon:'spark', color:'#f2d35a'});
U('furacao','Furacão Arcano','O Vendaval Arcano também deixa os inimigos 65% mais lentos por 4 segundos.', 4e9, s=>(s.spells&&s.spells.vento||0)>=5, 'Deixe o Vendaval Arcano no nível 5', {kind:'spellup', spell:'vento', icon:'star', color:'#8ff0cf'});
U('ciclone','Ciclone Eterno','O Vendaval Arcano empurra 50% mais longe e causa o triplo de dano.', 3e12, s=>(s.spells&&s.spells.vento||0)>=10, 'Deixe o Vendaval Arcano no nível 10', {kind:'spellup', spell:'vento', icon:'star', color:'#bff7e3'});
U('vigia','Vigia Noturno','A Vigília do Cajado adianta o dobro da recarga dos feitiços.', 8e10, s=>(s.kills||0)>=3000, 'Derrote 3.000 inimigos', {kind:'vigil', icon:'star', color:'#9fd8ff'});
U('guardiao','Guardião das Eras','Com a Vigília do Cajado, cada inimigo derrotado recupera 1% do escudo (chefes: 5%).', 5e14, s=>(s.kills||0)>=25000, 'Derrote 25.000 inimigos', {kind:'vigil', icon:'gem', color:'#7fe3d4'});
U('acorde','Acorde Perfeito','A Sinfonia Arcana causa o triplo de dano e dá o dobro de fragmentos.', 3e10, s=>(s.sinfonias||0)>=20, 'Faça 20 Sinfonias Arcanas', {kind:'sinf', icon:'star', color:'#f2b45a'});
U('regente','Regente Arcano','A Sinfonia Arcana aceita os 3 feitiços em até 10 segundos (antes 6).', 2e14, s=>(s.sinfonias||0)>=150, 'Faça 150 Sinfonias Arcanas', {kind:'sinf', icon:'spark', color:'#b59cff'});
U('paciente','Gema Paciente','O Cajado em Repouso começa a carregar com 15 segundos parado (antes 30).', 3e9, s=>(s.cargas||0)>=10, 'Solte 10 cargas do Cajado em Repouso', {kind:'carga', icon:'star', color:'#ffd36a'});
U('cisterna','Cisterna da Gema','O Cajado em Repouso guarda até 10 min (antes 5) e solta 15% da produção (antes 10%).', 1e13, s=>(s.cargas||0)>=75, 'Solte 75 cargas do Cajado em Repouso', {kind:'carga', icon:'spark', color:'#f2b45a'});
U('metronomo','Metrônomo Rúnico','O Toque no Compasso aceita toques um pouco fora da piscada (janela 60% maior).', 5e9, s=>(s.compassos||0)>=50, 'Acerte 50 toques no compasso', {kind:'ritmo', icon:'star', color:'#7ffff0'});
U('batuta','Batuta do Arquimago','O Toque no Compasso rende ×5 em vez de ×3.', 2e13, s=>(s.compassos||0)>=400, 'Acerte 400 toques no compasso', {kind:'ritmo', icon:'spark', color:'#5fe8d6'});
U('ressoar','Eco da Rajada','A Rajada Rúnica solta 60 segundos de produção (antes 30).', 8e9, s=>(s.rajadas||0)>=10, 'Solte 10 Rajadas Rúnicas', {kind:'rajada', icon:'star', color:'#ff9ad5'});
U('cadencia','Cadência Rúnica','A Rajada Rúnica sai a cada 75 toques (antes 100).', 3e13, s=>(s.rajadas||0)>=100, 'Solte 100 Rajadas Rúnicas', {kind:'rajada', icon:'spark', color:'#ff4fa8'});
U('estandarte','Estandarte da Torre','Cada vitória da Série de Vitórias vale +8% de produção (antes +5%, máximo +80%).', 1e10, s=>(s.serie||0)>=5, 'Tenha uma série de 5 hordas vencidas seguidas', {kind:'serie', icon:'star', color:'#ffd24a'});
U('baluarte','Baluarte Inabalável','Se o escudo cair, a Série de Vitórias só perde metade (antes zerava).', 5e13, s=>(s.serie||0)>=15, 'Tenha uma série de 15 hordas vencidas seguidas', {kind:'serie', icon:'spark', color:'#f2b45a'});
U('empunhadura','Empunhadura Gasta','Cada toque conta em dobro para a Afinidade do Cajado.', 6e9, s=>(s.afinidade||0)>=10000, 'Chegue ao nível 10 da Afinidade do Cajado', {kind:'afin', icon:'spark', color:'#c8834a'});
U('veio','Veio Rúnico','Cada nível da Afinidade do Cajado vale +5% de mana por toque (antes +3%, máximo +250%).', 4e13, s=>(s.afinidade||0)>=90000, 'Chegue ao nível 30 da Afinidade do Cajado', {kind:'afin', icon:'star', color:'#a46bff'});
U('comporta','Comporta Larga','O Transbordo do Cajado dura 12 segundos em vez de 8.', 1e10, s=>(s.transbordos||0)>=5, 'Libere 5 Transbordos do Cajado', {kind:'trans', icon:'spark', color:'#ff9f5a'});
U('enxurrada','Enxurrada Arcana','O Transbordo do Cajado libera 2 minutos de produção em vez de 1.', 6e13, s=>(s.transbordos||0)>=50, 'Libere 50 Transbordos do Cajado', {kind:'trans', icon:'star', color:'#ff7a1a'});
U('lapidada','Gema Lapidada','A Centelha Rara sai em 5% dos toques (antes 3%).', 8e9, s=>(s.centelhas||0)>=25, 'Solte 25 Centelhas Raras', {kind:'cent', icon:'spark', color:'#fff38a'});
U('estelar','Centelha Estelar','A Centelha Rara vale ×20 em vez de ×10.', 5e13, s=>(s.centelhas||0)>=250, 'Solte 250 Centelhas Raras', {kind:'cent', icon:'star', color:'#ffd24a'});
U('meditacao','Meditação Profunda','A Concentração Arcana continua subindo até 45 minutos (antes 30).', 1e10, s=>(s.focoMax||0)>=15, 'Fique 15 minutos seguidos em Concentração Arcana', {kind:'foco', icon:'spark', color:'#b59cff'});
U('clareza','Clareza Absoluta','Cada minuto de Concentração Arcana vale +2% de produção (antes +1%).', 6e13, s=>(s.focoMax||0)>=30, 'Chegue à Concentração Arcana máxima', {kind:'foco', icon:'star', color:'#e0d4ff'});
U('brasa','Brasa Eterna','O Fervor do cajado esfria na metade da velocidade: fica mais fácil manter o calor.', 1e10, s=>(s.erupcoes||0)>=10, 'Provoque 10 Erupções do Cajado', {kind:'fervor', icon:'spark', color:'#ff7a4a'});
U('vulcao','Alma de Magma','Cada Erupção do Cajado vale 40 s de produção (antes 20 s).', 6e13, s=>(s.erupcoes||0)>=100, 'Provoque 100 Erupções do Cajado', {kind:'fervor', icon:'star', color:'#ff3a1a'});
U('petisco','Petiscos Rúnicos','Cada refeição da raposa dá o dobro de experiência.', 5e5, s=>((s.pet&&s.pet.fed)||0)>=10, 'Alimente a raposa 10 vezes', {kind:'pet', icon:'flame', color:'#f08a3a'});
U('ninho','Ninho Quentinho','A raposa guarda até 7 refeições (antes 5).', 5e8, s=>((s.pet&&s.pet.fed)||0)>=40, 'Alimente a raposa 40 vezes', {kind:'pet', icon:'star', color:'#ffd36a'});
U('mochila','Mochila de Viagem','As expedições da raposa ficam 25% mais curtas.', 2e8, s=>((s.pet&&s.pet.trips)||0)>=5, 'Termine 5 expedições', {kind:'exp', icon:'golem', color:'#c8834a'});
U('mapa','Mapa do Tesouro','As expedições trazem o dobro de mana.', 5e11, s=>((s.pet&&s.pet.trips)||0)>=25, 'Termine 25 expedições', {kind:'exp', icon:'star', color:'#f2c45a'});
U('luneta','Luneta Arcana','As constelações aparecem com o dobro da frequência.', 1e8, s=>(s.constTotal||0)>=10, 'Desenhe 10 constelações', {kind:'cst', icon:'star', color:'#fff1a8'});
U('regador','Regador Encantado','As plantas do jardim crescem 25% mais rápido.', 2e8, s=>((s.garden&&s.garden.harv)||0)>=10, 'Colha 10 plantas', {kind:'gar', icon:'spark', color:'#5fc05a'});
U('adubo','Adubo de Pó de Estrela','As colheitas do jardim rendem o dobro.', 5e11, s=>((s.garden&&s.garden.harv)||0)>=60, 'Colha 60 plantas', {kind:'gar', icon:'star', color:'#ffe066'});
U('isca','Isca Rúnica','Peixes raros (Carpa-runa, Dourado e Estrela) aparecem com o dobro da frequência.', 5e7, s=>Object.values(s.fish||{}).reduce((a,b)=>a+b,0)>=10, 'Pesque 10 peixes', {kind:'fish', icon:'gem', color:'#b06aff'});
U('ancora','Âncora Rúnica','Os Balões da Sorte passam devagar (o dobro do tempo) e rendem o dobro.', 5e9, s=>(s.balloons||0)>=5, 'Pegue 5 Balões da Sorte', {kind:'bal', color:'#ff9ad5'});
U('chavemestra','Chave-mestra Rúnica','Os baús abrem com 5 toques em vez de 10.', 2e8, s=>((s.chests&&s.chests.n)||0)>=5, 'Abra 5 baús', {kind:'chest', icon:'star', color:'#f2c45a'});
U('faro','Faro de Tesouro','Os baús caem do céu com mais frequência.', 5e11, s=>((s.chests&&s.chests.n)||0)>=25, 'Abra 25 baús', {kind:'chest', icon:'star', color:'#f2c45a'});
U('festao','Festão Dourado','As bolas de Natal aparecem mais vezes e cada uma rende o dobro.', 1e9, s=>(s.xmasTotal||0)>=5, 'Pendure 5 bolas na árvore de Natal', {kind:'xmas', icon:'star', color:'#e0404a'});
U('pararaios','Ponta de Cobre Rúnico','Na tempestade, metade dos raios cai no cajado (em vez de 1 em 4).', 6e9, s=>(s.bolts||0)>=10, 'Guarde 10 raios no cajado', {kind:'storm', icon:'gem', color:'#bcd4ff'});
U('tempestuoso','Chamado da Tempestade','Chuvas viram tempestade com mais frequência (60% em vez de 35%).', 4e12, s=>(s.bolts||0)>=40, 'Guarde 40 raios no cajado', {kind:'storm', icon:'gem', color:'#bcd4ff'});
U('lanterna','Lanterna de Vagalumes','Cada vagalume rende 16 s de produção e o pote cheio rende o dobro.', 4e9, s=>(s.flies||0)>=30, 'Pegue 30 vagalumes', {kind:'fly', icon:'owl', color:'#d8ff7a'});
U('potevidro','Pote de Vidro Rúnico','O pote enche com 7 vagalumes em vez de 10.', 3e12, s=>(s.jars||0)>=5, 'Encha 5 potes de vagalumes', {kind:'fly', icon:'owl', color:'#d8ff7a'});
U('vara','Vara de Salgueiro Lunar','Os peixes pulam com mais frequência e cada pesca rende o dobro.', 2e10, s=>Object.values(s.fish||{}).reduce((a,b)=>a+b,0)>=50, 'Pesque 50 peixes', {kind:'fish', icon:'owl', color:'#4aa8ff'});
U('moedaprata','Moeda de Prata Lunar','O Poço dos Desejos enche em 6 minutos (antes 10).', 1e8, s=>((s.well&&s.well.n)||0)>=10, 'Jogue 10 moedas no poço', {kind:'well', icon:'gem', color:'#cfe0ff'});
U('bigorna','Bigorna Rúnica','Uma bigorna de runas ajuda a moldar o cajado: as forjas custam metade da mana.', 5e9, s=>(s.forja||0)>=2, 'Forje o cajado em Prata Lunar', {kind:'forja', icon:'spark', color:'#f2c445'});
U('lacre','Lacre do Conselho','Contratos têm prazo 50% maior e o próximo chega na metade do tempo.', 5e9, s=>((s.contr&&s.contr.done)||0)>=5, 'Cumpra 5 contratos do Conselho', {kind:'contr', icon:'gem', color:'#ffd36a'});
U('conselheiro','Assento no Conselho','Você ganha uma cadeira no Conselho dos Magos: o prêmio dos contratos dobra.', 5e13, s=>((s.contr&&s.contr.done)||0)>=30, 'Cumpra 30 contratos do Conselho', {kind:'contr', icon:'star', color:'#7fe8ff'});
U('alambique','Alambique de Cristal','Elixires ficam prontos em 2 minutos e a prateleira guarda 5 de cada.', 5e9, s=>((s.alq&&s.alq.brews)||0)>=10, 'Prepare 10 elixires no Caldeirão', {kind:'alq', icon:'potion', color:'#ff7a5a'});
U('destilaria','Destilaria Arcana','Elixires destilados duram 50% mais.', 5e13, s=>((s.alq&&s.alq.brews)||0)>=60, 'Prepare 60 elixires no Caldeirão', {kind:'alq', icon:'potion', color:'#9ad8ff'});
U('esgrima','Esgrima Arcana','No duelo, cada toque empurra o raio 50% mais longe.', 5e9, s=>(s.duels||0)>=5, 'Vença 5 Duelos Arcanos', {kind:'duel', icon:'sword', color:'#4ad8ff'});
U('campeao','Cinturão de Campeão','Cada duelo vencido dá o dobro de mana, e o rival volta 30% mais cedo.', 5e13, s=>(s.duels||0)>=25, 'Vença 25 Duelos Arcanos', {kind:'duel', icon:'crown', color:'#ffd36a'});
U('espantalho','Lanterna Exorcista','As sombras da fenda andam 35% mais devagar até a torre.', 5e9, s=>(s.rifts||0)>=3, 'Sele 3 Fendas das Sombras', {kind:'rift', icon:'candle', color:'#c9a0ff'});
U('exorcista','Selo do Exorcista','Cada sombra desfeita e cada fenda selada dão o dobro de mana.', 5e13, s=>(s.wisps||0)>=100, 'Desfaça 100 sombras', {kind:'rift', icon:'swirl', color:'#9a5af0'});
U('gravidade','Âncora Gravitacional','Os Meteoros Rúnicos caem 40% mais devagar: mais tempo para quebrá-los.', 5e9, s=>(s.meteors||0)>=5, 'Quebre 5 Meteoros Rúnicos', {kind:'meteo', icon:'comet', color:'#ff9a4a'});
U('chuvaestelar','Chuva de Estrelas','Meteoros quebrados dão o dobro de mana e voltam 30% mais cedo.', 5e13, s=>(s.meteors||0)>=25, 'Quebre 25 Meteoros Rúnicos', {kind:'meteo', icon:'star', color:'#ffd36a'});
U('raizley','Raízes de Ley','Cada Nó de Ley dura 5 minutos (antes 3) e espera 75 s pelo seu toque.', 5e9, s=>(s.leys||0)>=10, 'Ancore 10 Nós de Ley', {kind:'ley', icon:'sprout', color:'#3fd6a8'});
U('tramaley','Grande Trama','Até 4 Nós de Ley ao mesmo tempo, e cada um dá +15% de produção (antes +10%).', 5e13, s=>(s.leys||0)>=50, 'Ancore 50 Nós de Ley', {kind:'ley', icon:'chain', color:'#7ff5d0'});
U('cinzel','Cinzel Rúnico','Uma Pedra Rúnica cai a cada 80 toques (antes 120).', 5e9, s=>((s.fus&&s.fus.n)||0)>=10, 'Faça 10 fusões de Pedras Rúnicas', {kind:'fus', icon:'gem', color:'#b59cff'});
U('bancada','Bancada Ampliada','A mesa de fusão cresce: 16 espaços para Pedras Rúnicas (em vez de 12).', 5e13, s=>((s.fus&&s.fus.n)||0)>=100, 'Faça 100 fusões de Pedras Rúnicas', {kind:'fus', icon:'anvil', color:'#ffd36a'});
U('diapasao','Diapasão Rúnico','O Eco Rúnico dá 20 s para repetir (antes 12) e volta 30% mais cedo.', 5e9, s=>(s.ecos||0)>=5, 'Complete 5 Ecos Rúnicos', {kind:'eco', icon:'spark', color:'#7fe3ff'});
U('mnemos','Pedra Mnemônica','Uma pedra que guarda lembranças: o bônus das Runas de Memória dura 50% mais.', 5e9, s=>((s.mem&&s.mem.n)||0)>=3, 'Termine 3 treinos de Runas de Memória', {kind:'mem', icon:'gem', color:'#9ff3e6'});
U('lembranca','Lembrança Persistente','Errou? O cristal mostra a sequência mais uma vez (1 chance por treino).', 5e13, s=>((s.mem&&s.mem.best)||0)>=5, 'Acerte 5 sequências num treino de Runas de Memória', {kind:'mem', icon:'star', color:'#b59cff'});
U('coro','Coro das Runas','As runas cantam juntas: o prêmio do Eco Rúnico dobra.', 5e13, s=>(s.ecos||0)>=25, 'Complete 25 Ecos Rúnicos', {kind:'eco', icon:'star', color:'#ff8ad0'});
U('tempera','Têmpera Estelar','Cada forja do cajado também dá +5% de produção.', 5e13, s=>(s.forja||0)>=5, 'Forje o cajado em Obsidiana Estelar', {kind:'forja', icon:'star', color:'#e6d2ff'});
U('escriba','Pena do Escriba','Uma pena encantada copia os tomos para você: estudos da Biblioteca 25% mais rápidos.', 5e9, s=>((s.res&&s.res.done)||0)>=5, 'Conclua 5 estudos na Biblioteca', {kind:'lib', icon:'spark', color:'#9ff3e6'});
U('arquivista','Grande Arquivista','Cada estudo já concluído na Biblioteca dá +1% de produção.', 4e13, s=>((s.res&&s.res.done)||0)>=30, 'Conclua 30 estudos na Biblioteca', {kind:'lib', icon:'star', color:'#b59cff'});
U('fonte','Fonte dos Desejos','Desejos realizados ficam 2,5× mais comuns e os prêmios do poço rendem 50% a mais.', 3e11, s=>((s.well&&s.well.n)||0)>=40, 'Jogue 40 moedas no poço', {kind:'well', icon:'star', color:'#ffd36a'});
U('sextante','Sextante Estelar','As constelações ficam 40 segundos no céu (antes 25) e rendem o triplo.', 1e12, s=>(s.constTotal||0)>=50, 'Desenhe 50 constelações', {kind:'cst', icon:'spark', color:'#cfe0ff'});
U('diario','Diário do Arquimago','As Tarefas do dia rendem o triplo de mana.', 2e8, s=>(s.dailySets||0)>=5, 'Complete todas as tarefas do dia 5 vezes', {kind:'dailyx', icon:'star'});
U('fogoancestral','Fogo Ancestral','Fênix Rúnicas e Dragões Ancestrais produzem ×2.', 5e19, s=>s.gens.fenix>=200&&s.gens.dragao>=10, 'Tenha 200 Fênix Rúnicas e 10 Dragões Ancestrais', {kind:'pair', gens:['fenix','dragao'], mult:2, icon:'flame'});
U('ninhodraco','Ninho Dracônico','Wyrms de Cristal e Dragões Ancestrais produzem ×2.', 1e21, s=>s.gens.wyrm>=300&&s.gens.dragao>=25, 'Tenha 300 Wyrms de Cristal e 25 Dragões Ancestrais', {kind:'pair', gens:['wyrm','dragao'], mult:2, icon:'gem'});
U('mares','Marés Arcanas','Wyrms de Cristal e Krakens produzem ×2.', 3e18, s=>s.gens.wyrm>=200&&s.gens.kraken>=10, 'Tenha 200 Wyrms de Cristal e 10 Krakens', {kind:'pair', gens:['wyrm','kraken'], mult:2, icon:'ghost'});
U('ventos','Ventos Altos','Corujas Rúnicas e Grifos produzem ×2.', 8e14, s=>s.gens.coruja>=100&&s.gens.grifo>=10, 'Tenha 100 Corujas Rúnicas e 10 Grifos', {kind:'pair', gens:['coruja','grifo'], mult:2, icon:'owl'});
U('estudos','Estudos Noturnos','Aprendizes de Vela e Bibliotecários Fantasma produzem ×2.', 5e12, s=>s.gens.vela>=200&&s.gens.fantasma>=50, 'Tenha 200 Aprendizes de Vela e 50 Fantasmas', {kind:'pair', gens:['vela','fantasma'], mult:2, icon:'ghost'});
U('dragoes','Pacto dos Dragões','Wyrms de Cristal e Fênix Rúnicas produzem ×2.', 3e15, s=>s.gens.wyrm>=50&&s.gens.fenix>=25, 'Tenha 50 Wyrms e 25 Fênix Rúnicas', {kind:'pair', gens:['wyrm','fenix'], mult:2, icon:'gem'});
U('cauda','Cauda de Cometa','A Fúria Arcana dos cometas dura 40 segundos em vez de 25.', 2e6, s=>s.cometsCaught>=10, 'Pegue 10 cometas de mana', {kind:'cometlen', icon:'star'});
U('cauda2','Coração de Cometa','A Fúria Arcana dos cometas vale ×10 em vez de ×7.', 5e10, s=>s.cometsCaught>=40, 'Pegue 40 cometas de mana', {kind:'cometpow', icon:'star'});
U('rotina','Rotina do Arquimago','Toda a produção ×1,25.', 5e5, s=>(s.dailySets||0)>=3, 'Complete todas as tarefas do dia 3 vezes', {kind:'global', mult:1.25, icon:'star'});
U('rotina2','Disciplina Arcana','Toda a produção ×1,5.', 5e10, s=>(s.dailySets||0)>=10, 'Complete todas as tarefas do dia 10 vezes', {kind:'global', mult:1.5, icon:'star'});
U('fregues','Freguês Fiel','O Mercador Viajante aparece com mais frequência.', 5e7, s=>(s.merBought||0)>=5, 'Compre 5 ofertas do Mercador Viajante', {kind:'merchant', icon:'star'});
U('ceugen','Céu Generoso','Na Chuva de Mana, toques valem ×8 em vez de ×5.', 3e6, s=>(s.rains||0)>=5, 'Veja 5 Chuvas de Mana', {kind:'rain', icon:'spark'});
U('concilio','Concílio dos Familiares','Toda a produção ×1,5.', 1e11, s=>GENS.every(g=>s.gens[g.id]>0), 'Tenha pelo menos 1 de cada familiar', {kind:'global', mult:1.5, icon:'star'});
U('concilio3','Concílio Eterno','Toda a produção ×3.', 1e24, s=>GENS.every(g=>s.gens[g.id]>=100), 'Tenha pelo menos 100 de cada familiar', {kind:'global', mult:3, icon:'star'});
U('concilio4','Concílio Supremo','Toda a produção ×4.', 1e34, s=>GENS.every(g=>s.gens[g.id]>=250), 'Tenha pelo menos 250 de cada familiar', {kind:'global', mult:4, icon:'star'});
U('concilio5','Concílio Ancestral','Toda a produção ×5.', 1e50, s=>GENS.every(g=>s.gens[g.id]>=400), 'Tenha pelo menos 400 de cada familiar', {kind:'global', mult:5, icon:'star'});
U('concilio6','Concílio das Eras','Toda a produção ×6.', 1e64, s=>GENS.every(g=>s.gens[g.id]>=600), 'Tenha pelo menos 600 de cada familiar', {kind:'global', mult:6, icon:'star'});
U('martelo','Martelo Rúnico','Seus toques causam o triplo de dano nos Trolls de Pedra.', 1e15, s=>(s.trolls||0)>=25, 'Derrote 25 Trolls de Pedra', {kind:'armorclick', icon:'golem', color:'#9fb0c8'});
U('concilio2','Grande Concílio','Toda a produção ×2.', 5e16, s=>GENS.every(g=>s.gens[g.id]>=50), 'Tenha pelo menos 50 de cada familiar', {kind:'global', mult:2, icon:'star'});
// por andar
U('and3','Pedra Fundamental','Toda a produção ×1,25.',            3000,  s=>fi(s)>=2,  'Chegue ao Círculo Estelar 3', {kind:'global', mult:1.25, icon:'star'});
U('and5','Bênção da Biblioteca','Toda a produção ×1,5.',          4e5,   s=>fi(s)>=4,  'Chegue ao Círculo Estelar 5', {kind:'global', mult:1.5, icon:'star'});
U('and6','Eco da Galeria','Cada toque também gera 3% da sua mana por segundo.', 4e6, s=>fi(s)>=5, 'Chegue ao Círculo Estelar 6', {kind:'reso', add:0.03, icon:'star'});
U('and8','Lente do Observatório','Cometas aparecem com mais frequência.', 4e8, s=>fi(s)>=7, 'Chegue ao Círculo Estelar 8', {kind:'comet', icon:'star'});
U('and10','Coração do Wyrm','Toda a produção ×2.',               4e10,  s=>fi(s)>=9,  'Chegue ao Círculo Estelar 10', {kind:'global', mult:2, icon:'gem'});
U('and12','Coroa Estelar','Toda a produção ×3.',                 4e12,  s=>fi(s)>=11, 'Chegue ao Círculo Estelar 12', {kind:'global', mult:3, icon:'gem'});
// outros
U('reso1','Ressonância','Cada toque também gera 2% da sua mana por segundo.', 8e4, s=>s.lifeMana>=3e5, 'Junte 300 mil de mana nesta torre', {kind:'reso', add:0.02, icon:'star'});
U('cometa1','Mapa Celeste','Cometas aparecem com mais frequência.', 4e4, s=>s.cometsCaught>=1, 'Pegue um cometa de mana', {kind:'comet', icon:'star'});
U('sangue','Runa de Batalha','A torre causa o dobro de dano nas hordas.', 5e4, s=>s.bestWave>=5, 'Vença a horda 5', {kind:'dmg', mult:2, icon:'flame'});
U('sangue2','Runa de Guerra','A torre causa o triplo de dano nas hordas.', 5e8, s=>s.bestWave>=15, 'Vença a horda 15', {kind:'dmg', mult:3, icon:'flame'});
U('sangue3','Runa do Massacre','A torre causa o triplo de dano nas hordas.', 5e13, s=>s.bestWave>=30, 'Vença a horda 30', {kind:'dmg', mult:3, icon:'flame'});
U('sangue4','Runa do Fim dos Tempos','A torre causa 4 vezes mais dano nas hordas.', 5e19, s=>s.bestWave>=50, 'Vença a horda 50', {kind:'dmg', mult:4, icon:'flame'});
U('selo','Selo Sagrado','Chefes (Cavaleiro e Lich) recebem o dobro de dano de tudo.', 2e12, s=>s.bestWave>=25, 'Vença a horda 25', {kind:'bossdmg', icon:'star', color:'#7fe3ff'});
U('ritmo','Ritmo Arcano','O combo de toques vai até 75 toques seguidos (até ×2,5 por toque).', 5e6, s=>(s.bestCombo||0)>=50, 'Chegue ao combo ×2 (50 toques seguidos)', {kind:'combo', icon:'spark', color:'#ffd36a'});
U('transe','Transe Rúnico','O combo vai até 100 toques (até ×3) e espera um pouco mais entre um toque e outro.', 5e9, s=>(s.bestCombo||0)>=75, 'Chegue ao combo de 75 toques', {kind:'combo', icon:'spark', color:'#ffd36a'});
// v78: melhorias da Onda do Cajado (só aparecem com o encantamento Onda na Árvore Rúnica)
U('ressaca','Ressaca Arcana','Cada Onda do Cajado rende o triplo de mana.', 5e10, s=>(s.waves||0)>=25, 'Solte 25 Ondas do Cajado', {kind:'wave', mult:3, icon:'spark', color:'#7fe3d4'});
U('maremoto','Maremoto Rúnico','A Onda do Cajado sai a cada 20 toques (antes 25) e rende o dobro.', 5e15, s=>(s.waves||0)>=150, 'Solte 150 Ondas do Cajado', {kind:'wave', mult:2, every:20, icon:'spark', color:'#7fe3d4'});
// v82: melhorias da Descarga do Cajado (só aparecem com o nó Descarga na Árvore Rúnica)
U('represa','Represa Arcana','A Descarga do Cajado rende o triplo de mana.', 2e10, s=>(s.discharges||0)>=20, 'Solte 20 Descargas do Cajado', {kind:'disc', mult:3, icon:'flame', color:'#b9a3ff'});
U('cachoeira','Cachoeira de Mana','A Descarga do Cajado já sai com combos de 6 toques (antes 10) e rende o dobro.', 2e14, s=>(s.discharges||0)>=150, 'Solte 150 Descargas do Cajado', {kind:'disc', mult:2, icon:'flame', color:'#b9a3ff'});
// v86: melhorias contra a Gosma Arcana (só aparecem depois de derrotar a primeira)
U('dissolver','Toque Dissolvente','Seu toque derrete as gosminhas na hora: qualquer toque derrota uma gosminha.', 1e16, s=>(s.gosmas||0)>=25, 'Derrote 25 Gosmas Arcanas', {kind:'gosma', icon:'golem', color:'#a8e05f'});
U('geleia','Geleia de Mana','Cada Gosma Arcana derrotada (a grande) rende 30 s de produção em mana.', 1e18, s=>(s.gosmas||0)>=100, 'Derrote 100 Gosmas Arcanas', {kind:'gosma', icon:'gem', color:'#a8e05f'});
const discMult = () => { let m = 1; for (const u of UPGRADES) if (u.kind === 'disc' && owns(u.id)) m *= u.mult; return m; };
const discMin = () => owns('cachoeira') ? 6 : 10;
const waveMult = () => { let m = 1; for (const u of UPGRADES) if (u.kind === 'wave' && owns(u.id)) m *= u.mult; return m; };
const waveEvery = () => owns('maremoto') ? 20 : 25;
// v250: poderes rúnicos dos pacotes da Árvore Rúnica (só aparecem com o nó do pacote)
const RU = (id, pack, name, desc, cost, req, reqText, fx) => U(id, name, desc, cost, s => enchLvl(pack) > 0 && req(s), reqText, Object.assign({ pack }, fx));
[['faisca', 'vela', 'coruja', 'golem', 'sala', 'fantasma', 'wyrm'], ['estrela', 'fenix', 'grifo', 'ent', 'tita', 'kraken', 'dragao']].forEach((L, i) => L.forEach(id => { const g = GENS.find(x => x.id === id); if (!g) return;
  RU('rg_' + id, i ? 'pk_fam2' : 'pk_fam1', `Runa Gravada: ${g.name}`, `${g.name} produz ×3.`, g.base * 3000, s => s.gens[id] >= 30, `Tenha 30 ${g.name}`, { kind:'gen', gen:id, mult:3, n_prev:10, icon:g.shape, color:'#ffd36a' }); }));
[['faisca', 'dragao'], ['vela', 'kraken'], ['coruja', 'tita'], ['golem', 'ent'], ['sala', 'grifo'], ['fantasma', 'fenix'], ['wyrm', 'estrela']].forEach(([a, b]) => { const A = GENS.find(x => x.id === a), B = GENS.find(x => x.id === b); if (!A || !B) return;
  RU(`elo_${a}_${b}`, 'pk_fam3', `Elo Rúnico: ${A.name} e ${B.name}`, `${A.name} e ${B.name} produzem ×2.`, Math.max(A.base, B.base) * 2e5, s => s.gens[a] >= 60 && s.gens[b] >= 60, `Tenha 60 de cada um`, { kind:'pair', gens:[a, b], mult:2, icon:'chain', color:'#9ff3e6' }); });
RU('ra_corte', 'pk_bat1', 'Runa Cortante', 'A torre causa o dobro de dano nas hordas.', 1e8, s => s.bestWave >= 8, 'Vença a horda 8', { kind:'dmg', mult:2, icon:'sword', color:'#ff9ab4' });
RU('ra_punho', 'pk_bat1', 'Punho Rúnico', 'Toques valem o dobro.', 5e9, s => s.bestWave >= 12, 'Vença a horda 12', { kind:'click', mult:2, icon:'gauntlet', color:'#ff9ab4' });
RU('ra_perfura', 'pk_bat1', 'Runa Perfurante', 'A torre causa o dobro de dano nas hordas.', 1e10, s => s.bestWave >= 15, 'Vença a horda 15', { kind:'dmg', mult:2, icon:'bow', color:'#ff9ab4' });
RU('ra_explode', 'pk_bat1', 'Runa Explosiva', 'A torre causa o triplo de dano nas hordas.', 1e13, s => s.bestWave >= 25, 'Vença a horda 25', { kind:'dmg', mult:3, icon:'flame', color:'#ff9ab4' });
RU('ra_tita', 'pk_bat2', 'Runa do Titã', 'A torre causa o triplo de dano nas hordas.', 1e16, s => s.bestWave >= 35, 'Vença a horda 35', { kind:'dmg', mult:3, icon:'anvil', color:'#ff7a9c' });
RU('ra_martelo', 'pk_bat2', 'Martelo Rúnico', 'Toques valem o triplo.', 1e18, s => s.bestWave >= 40, 'Vença a horda 40', { kind:'click', mult:3, icon:'gauntlet', color:'#ff7a9c' });
RU('ra_tempest', 'pk_bat2', 'Runa da Tempestade', 'A torre causa 4 vezes mais dano nas hordas.', 1e20, s => s.bestWave >= 50, 'Vença a horda 50', { kind:'dmg', mult:4, icon:'bolt', color:'#ff7a9c' });
RU('ra_ruina', 'pk_bat2', 'Runa da Ruína', 'A torre causa 5 vezes mais dano nas hordas.', 1e24, s => s.bestWave >= 70, 'Vença a horda 70', { kind:'dmg', mult:5, icon:'skull', color:'#ff7a9c' });
// v69: Caminho do Arquimago — melhorias que só aparecem para quem seguiu a Aurora (luz) ou o Eclipse (trevas)
const PU = (id, path, name, desc, cost, circ, fx) => U(id, name, desc, cost, s => s.path === path && fi(s) >= circ - 1, circ > 1 ? `Chegue ao Círculo Estelar ${circ}` : 'Escolha este caminho', Object.assign({ path, color: path === 'luz' ? '#ffd36a' : '#c48cff' }, fx));
PU('luz1', 'luz', 'Juramento da Aurora', 'Toda a produção ×1,5.', 1e6, 1, { kind:'global', mult:1.5, icon:'star' });
PU('luz2', 'luz', 'Sol do Meio-Dia', 'De dia, toda a produção ×2.', 2e7, 7, { kind:'pday', icon:'star' });
PU('luz3', 'luz', 'Coro Celeste', 'Toda a produção +1% para cada 10 familiares que você tem (até ×4).', 2e9, 9, { kind:'pchoir', icon:'owl' });
PU('luz4', 'luz', 'Égide Radiante', 'O escudo da torre fica 2× mais forte e, na horda, recupera 2% por segundo.', 2e10, 10, { kind:'paegis', icon:'gem' });
PU('luz5', 'luz', 'Graça Contínua', 'Toda a produção ×2 e o que os familiares juntam enquanto você está fora +25%.', 2e12, 12, { kind:'global', mult:2, icon:'star' });
PU('luz6', 'luz', 'Alvorada Eterna', 'Toda a produção ×4.', 2e15, 15, { kind:'global', mult:4, icon:'star' });
PU('tre1', 'trevas', 'Juramento do Eclipse', 'Toques valem ×4.', 1e6, 1, { kind:'click', mult:4, icon:'spark' });
PU('tre2', 'trevas', 'Lua de Sangue', 'À noite, toda a produção ×3.', 2e7, 7, { kind:'pnight', icon:'owl' });
PU('tre3', 'trevas', 'Colheita de Almas', 'Cada inimigo derrotado rende 20 segundos da sua produção (chefes, 200).', 2e9, 9, { kind:'psouls', icon:'ghost' });
PU('tre4', 'trevas', 'Fúria do Abismo', 'A torre causa o triplo de dano nas hordas e seus toques, o dobro.', 2e10, 10, { kind:'dmg', mult:3, icon:'flame' });
PU('tre5', 'trevas', 'Fome Sombria', 'Toda a produção ×1,5 e o combo de toques rende o dobro.', 2e12, 12, { kind:'global', mult:1.5, icon:'spark' });
PU('tre6', 'trevas', 'Eclipse Total', 'Toda a produção ×4.', 2e15, 15, { kind:'global', mult:4, icon:'star' });
// níveis de cada familiar
const TIERS = [ {n:10, mult:2, costX:12, label:'Treino'}, {n:25, mult:2, costX:150, label:'Maestria'}, {n:50, mult:3, costX:6000, label:'Lenda'}, {n:100, mult:4, costX:4e5, label:'Mito'}, {n:150, mult:5, costX:5e7, label:'Divindade'}, {n:200, mult:6, costX:8e9, label:'Eternidade'}, {n:300, mult:8, costX:6e16, label:'Ascensão'}, {n:400, mult:10, costX:4e23, label:'Primordial'}, {n:500, mult:12, costX:2.5e30, label:'Infinito'}, {n:600, mult:15, costX:1.6e37, label:'Absoluto'}, {n:700, mult:18, costX:1e44, label:'Supremo'}, {n:800, mult:22, costX:6.5e50, label:'Transcendente'}, {n:900, mult:26, costX:4e57, label:'Eterno'}, {n:1000, mult:30, costX:2.5e64, label:'Divino'} ];
const LOOKS = { faisca:'Coroa de Fogo-Fátuo', vela:'Manto do Arquimago', coruja:'Elmo de Penas Rúnicas', golem:'Geodo Vivo', sala:'Chama Azul', fantasma:'Lanterna Espectral', wyrm:'Asas de Aurora', estrela:'Coroa Solar', fenix:'Chama Renascida', grifo:'Armadura Celeste', ent:'Copa de Cerejeira', tita:'Runas Douradas', kraken:'Abismo Estelar', dragao:'Escamas de Ônix' };
GENS.forEach(g => U(`look_${g.id}`, LOOKS[g.id], `${g.name} ganha uma nova aparência e produz ×1,5.`, g.base * 300, s => s.gens[g.id] >= 15, `Tenha 15 ${g.name}`, { kind:'look', gen:g.id, mult:1.5, icon:g.shape, color:'#f2b45a' }));
GENS.forEach(g => TIERS.forEach((t, ti) => U(`${g.id}_${ti}`, `${g.name}: ${t.label}`, `${g.name} produz ×${t.mult}.`, g.base * t.costX, s => s.gens[g.id] >= t.n, `Tenha ${t.n} ${g.name}`, { kind:'gen', gen:g.id, mult:t.mult, icon:g.shape, color:g.color })));
// v263: melhorias que acompanham o jogo — uma por Círculo, a cada 5 conquistas, por nível de treino e por evolução da raposa
const CIRC_UP = [
  [2, 'Faísca no Cajado', 'Toques +25%.', { kind:'click', mult:1.25, icon:'hand' }],
  [4, 'Vela Eterna', 'Faíscas Errantes e Aprendizes de Vela produzem ×1,25.', { kind:'pair', gens:['faisca','vela'], mult:1.25, icon:'spark' }],
  [7, 'Jardim Suspenso', 'Toda a produção ×1,25.', 'A'],
  [9, 'Câmara dos Cristais', 'Cometas aparecem com mais frequência.', { kind:'comet', icon:'comet' }],
  [11, 'Sala do Tempo', 'Enquanto você está fora, os familiares juntam +10%.', { kind:'awayloot', add:0.1, mult:1, icon:'hourglass', color:'#c9b3ff' }],
  [13, 'Estrela de Prata', '', 'A'], [14, 'Mão de Nebulosa', '', 'B'], [15, 'Selo do Círculo 15', '', 'E'], [16, 'Runa de Cometa', '', 'C'],
  [17, 'Estrela de Ouro', '', 'A'], [18, 'Mão de Aurora', '', 'B'], [19, 'Runa de Trovão', '', 'C'], [20, 'Selo do Círculo 20', '', 'E'],
  [21, 'Estrela de Cristal', '', 'A'], [22, 'Mão de Eclipse', '', 'B'], [23, 'Runa de Brasa', '', 'C'], [24, 'Vela da Madrugada', '', 'D'],
  [25, 'Selo do Círculo 25', '', 'E'], [26, 'Mão de Cometa', '', 'B'], [27, 'Runa de Gelo Eterno', '', 'C'], [28, 'Vela do Crepúsculo', '', 'D'],
  [29, 'Estrela Rubi', '', 'A'], [30, 'Selo do Círculo 30', '', 'E'], [31, 'Runa da Tempestade', '', 'C'], [32, 'Vela das Marés', '', 'D'],
  [33, 'Estrela Safira', '', 'A'], [34, 'Mão de Galáxia', '', 'B'], [35, 'Selo do Círculo 35', '', 'E'], [36, 'Vela do Infinito', '', 'D'],
  [37, 'Estrela Esmeralda', '', 'A'], [38, 'Mão do Cosmos', '', 'B'], [39, 'Runa do Fim das Eras', '', 'C'], [40, 'Selo do Círculo 40', '', 'E'],
];
const CIRC_FX = {
  A: ['Escudo da torre +25%.', { kind:'wallx', mult:1.25, icon:'shield' }],
  B: ['Toques valem ×1,25.', { kind:'click', mult:1.25, icon:'hand' }],
  C: ['A torre causa o dobro de dano nas hordas.', { kind:'dmg', mult:2, icon:'sword' }],
  D: ['Enquanto você está fora, os familiares juntam +10%, e os inimigos dão +20% de Fragmentos.', { kind:'awayloot', add:0.1, mult:1.2, icon:'hourglass', color:'#c9b3ff' }],
  E: ['Toda a produção ×1,2.', { kind:'global', mult:1.2, icon:'crown' }],
};
CIRC_UP.forEach(([c, name, desc, fx]) => { const f = typeof fx === 'string' ? CIRC_FX[fx] : [desc, fx];
  U(`cir${c}`, name, desc || f[0], 0.3 * floorReq(c - 1), s => fi(s) >= c - 1, `Chegue ao Círculo Estelar ${c}`, Object.assign({ circ: c, vis: s => fi(s) >= c - 2 }, f[1])); });
// Selos das Conquistas: um a cada 5 conquistas (decisão do Vander, 2026-12-16)
const achCount = s => { let n = 0; for (const k in (s.ach || {})) if (s.ach[k]) n++; return n; };
const romano = n => { const R = [[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]; let o = ''; for (const [v, t] of R) while (n >= v) { o += t; n -= v; } return o; };
for (let k = 1; k <= 30; k++) { const need = 5 * k, odd = k % 2 === 1;
  U(`selo${k}`, `Selo das Conquistas ${romano(k)}`, odd ? 'Cada conquista vale +0,1% a mais de produção.' : 'Toques +10%.', 1e4 * Math.pow(3, k), s => achCount(s) >= need, `Ganhe ${need} conquistas`,
    Object.assign({ vis: s => achCount(s) >= need - 5, color:'#ffd36a' }, odd ? { kind:'achx', add:0.001, icon:'medal' } : { kind:'click', mult:1.1, icon:'medal' })); }
// Uma melhoria por nível de cada treino (zeram no Despertar, junto com os treinos)
const TRN_UPS = {
  selo: ['Desenhar o Selo', ['Pena de Grafite', 'Tinta Rúnica', 'Compasso de Prata', 'Selo Gravado', 'Mestre dos Selos'], 'Toques +25%.', { kind:'click', mult:1.25, icon:'hand' }],
  esf: ['Esferas de Mana', ['Rede de Mana', 'Esfera Dupla', 'Mãos Rápidas', 'Chuva de Esferas', 'Mestre das Esferas'], 'O prêmio das Esferas de Mana fica 25% maior.', { kind:'trnesf', mult:1.25, icon:'orb' }],
  equ: ['Equilíbrio do Cajado', ['Pés Firmes', 'Cajado Leve', 'Postura do Monge', 'Equilíbrio Perfeito', 'Mestre do Equilíbrio'], 'Escudo da torre +15%.', { kind:'wallx', mult:1.15, icon:'shield' }],
  alqr: ['Alquimia Rápida', ['Pilão de Prata', 'Frascos Extras', 'Receita Secreta', 'Destilação Rápida', 'Mestre Alquimista'], 'Fragmentos dos inimigos +15%.', { kind:'lootx', mult:1.15, icon:'potion' }],
  esp: ['Duelo de Espelho', ['Reflexo Rápido', 'Espelho Polido', 'Guarda Alta', 'Contra-ataque', 'Mestre do Espelho'], 'A torre causa +25% de dano nas hordas.', { kind:'dmg', mult:1.25, icon:'sword' }],
};
const trnLvOf = (s, id) => (s.trn && s.trn[id] && s.trn[id].lv) || 1;
Object.entries(TRN_UPS).forEach(([id, [tn, names, desc, fx]]) => names.forEach((nm, i) => { const L = i + 2;
  U(`tr_${id}${L}`, nm, L === 6 ? `O bônus do treino ${tn} dura 50% mais.` : desc, 5e4 * Math.pow(10, L), s => trnLvOf(s, id) >= L, `Leve o treino ${tn} ao nível ${L}`,
    Object.assign({ vis: s => trnLvOf(s, id) >= L - 1, color:'#9ff3e6' }, L === 6 ? { kind:'trndur', trn:id, icon:'hourglass' } : fx)); }));
// Uma melhoria por evolução da raposa
[[3, 'pet_faro', 'Faro Aguçado', 'As bolhas de mana que a raposa acha valem o dobro.', { kind:'porb', mult:2, icon:'orb' }],
 [10, 'pet_patas', 'Patas Ligeiras', 'Os cometas que a raposa pega valem o dobro.', { kind:'pcomet', mult:2, icon:'comet' }],
 [25, 'pet_fogo', 'Fogo-raposa Azul', 'O fogo-raposa causa o triplo de dano.', { kind:'pfire', mult:3, icon:'flame' }],
 [50, 'pet_vigilia', 'Vigília da Anciã', 'A raposa guarda melhor a torre: fora do jogo, +25% a mais (total +50%).', { kind:'paway', add:0.25, icon:'paw' }],
 [80, 'pet_caudas', 'Nove Caudas', 'Toda a produção ×1,5.', { kind:'global', mult:1.5, icon:'paw' }],
].forEach(([lv, id, nm, desc, fx]) => U(id, nm, desc, 1e3 * Math.pow(100, Math.log10(lv) * 2), s => petLvOf(s) >= lv, `Leve a raposa ao nível ${lv}`, Object.assign({ vis: s => petLvOf(s) >= lv * 0.6, color:'#ff9a4a' }, fx)));
// v265: Diário de Pesca — metas 10/25/50/100 de cada peixe liberam uma melhoria (pedido do Vander, 2026-12-16)
// o mais comum deixa os raros mais fáceis; o mais raro dá produção; os do meio, velocidade, toques e batalha
const FISH_UPS = [];
[['lume', 'Peixinho-lume', '#ff8a3a', [
   ['Anzol de Cobre', 'Peixes mais raros que o Peixinho-lume aparecem 25% mais.', { kind:'fishrare', fr:[1,1.25,1.25,1.25,1.25] }],
   ['Linha de Seda Lunar', 'Carpa-runa, Peixe-dourado e Peixe-estrela aparecem 50% mais.', { kind:'fishrare', fr:[1,1,1.5,1.5,1.5] }],
   ['Boia de Luar', 'Peixe-dourado e Peixe-estrela aparecem o dobro.', { kind:'fishrare', fr:[1,1,1,2,2] }],
   ['Rede Estelar', 'O Peixe-estrela aparece o triplo.', { kind:'fishrare', fr:[1,1,1,1,3] }]]],
 ['azul', 'Truta-azul', '#4aa8ff', [
   ['Escamas Ligeiras', 'Os peixes pulam 25% mais vezes.', { kind:'fishfreq', mult:0.8 }],
   ['Salto Lento', 'O peixe fica 50% mais tempo no ar e fica mais fácil de tocar.', { kind:'fishair', mult:1.5 }],
   ['Maré Farta', 'Cada pesca rende o dobro de mana.', { kind:'fishmana', mult:2 }],
   ['Cardume', 'Uma pesca em cada 4 traz dois peixes de uma vez (contam 2 no diário).', { kind:'fishduo' }]]],
 ['runa', 'Carpa-runa', '#b06aff', [
   ['Escama Rúnica', 'A Carpa-runa dá o triplo de xp para a raposa.', { kind:'fishxp', mult:3 }],
   ['Runa da Correnteza', 'Toques +15%.', { kind:'click', mult:1.15 }],
   ['Carpa Anciã', 'Toques +25%.', { kind:'click', mult:1.25 }],
   ['Senhora do Lago', 'Toques ×1,5.', { kind:'click', mult:1.5 }]]],
 ['ouro', 'Peixe-dourado', '#ffd23a', [
   ['Escama de Ouro', 'O Peixe-dourado dá o dobro de Fragmentos.', { kind:'fishsh', mult:2 }],
   ['Barbatana Dourada', 'Escudo da torre +20%.', { kind:'wallx', mult:1.2 }],
   ['Coroa do Lago', 'A torre causa +50% de dano nas hordas.', { kind:'dmg', mult:1.5 }],
   ['Tesouro Submerso', 'Fragmentos dos inimigos +25%.', { kind:'lootx', mult:1.25 }]]],
 ['estrela', 'Peixe-estrela', '#7fffe8', [
   ['Brilho de Estrela', 'Toda a produção ×1,1.', { kind:'global', mult:1.1 }],
   ['Poeira Estelar', 'Toda a produção ×1,15.', { kind:'global', mult:1.15 }],
   ['Constelação do Lago', 'Toda a produção ×1,2.', { kind:'global', mult:1.2 }],
   ['Coração do Peixe-estrela', 'Toda a produção ×1,3.', { kind:'global', mult:1.3 }]]],
].forEach(([fid, fname, col, list], i) => list.forEach(([nm, desc, fx], k) => { const mark = [10, 25, 50, 100][k], prev = [5, 10, 25, 50][k];
  U(`pf_${fid}${k}`, nm, desc, 2e6 * Math.pow(10, i) * Math.pow(40, k), s => ((s.fish || {})[fid] || 0) >= mark, `Pesque ${mark} ${fname}`,
    Object.assign({ fish: fid, mark, vis: s => ((s.fish || {})[fid] || 0) >= prev, icon: 'fish', color: col }, fx));
  FISH_UPS.push(UPGRADES[UPGRADES.length - 1]); }));
// v263: preço que acompanha o Círculo (decisão do Vander, 2026-12-16): melhorias que podem aparecer em qualquer Círculo
// custam o maior entre o preço de sempre e uma parte da mana do Círculo atual (grandes 30%, as outras PRICE_K)
const PRICE_K = 0.05, PRICE_KG = 0.3, _fc = { S: null, l: -1, v: 0 };
const fiNow = () => { if (_fc.S !== S || _fc.l !== S.lifeMana) { _fc.S = S; _fc.l = S.lifeMana; _fc.v = fi(S); } return _fc.v; };
UPGRADES.forEach(u => { if (u.kind === 'gen' || u.kind === 'look' || u.circ || u.pack || u.path || /^and\d/.test(u.id)) return;
  const b = u.cost, k = u.kind === 'global' ? PRICE_KG : PRICE_K; u.base = b;
  Object.defineProperty(u, 'cost', { get() { return Math.max(b, k * floorReq(fiNow())); }, enumerable: true }); });

/* Inimigos, relíquias, arsenal */
const FOES = [
  { id:'diabrete', name:'Diabrete',            hp:1,   speed:1.0,  color:'#ff7a6b', size:9 },
  { id:'lobo',     name:'Lobo das Sombras',    hp:1.6, speed:1.5,  color:'#9a8cff', size:11 },
  { id:'esqueleto',name:'Esqueleto da Névoa',  hp:2.6, speed:0.75, color:'#d9d2bf', size:11 },
  { id:'chefe',    name:'Cavaleiro Sem Rosto', hp:14,  speed:0.55, color:'#ff4f6d', size:18, boss:true },
  { id:'morcego',  name:'Morcego Vampiro',     hp:0.8, speed:2.0,  color:'#c27aff', size:9, fly:true }, // da horda 9 em diante; voa, rápido e frágil
  { id:'xama',     name:'Xamã da Névoa',       hp:1.8, speed:0.8,  color:'#5fe0a0', size:11, heal:true }, // da horda 14 em diante; cura os vizinhos
  { id:'troll',    name:'Troll de Pedra',      hp:5,   speed:0.45, color:'#9fb0c8', size:13, armor:0.5 }, // da horda 19 em diante; casca de pedra: disparos automáticos fazem metade do dano
  { id:'lich',     name:'Lich da Névoa Eterna', hp:40, speed:0.4, color:'#7fe3ff', size:20, boss:true, summon:true }, // a cada 25 hordas no lugar do Cavaleiro; chama esqueletos com 66% e 33% da vida
  { id:'gosma',    name:'Gosma Arcana',        hp:3,   speed:0.6,  color:'#a8e05f', size:12, split:true }, // v80: da horda 30 em diante; ao morrer se divide em 2 gosminhas
  // v98: monstros de longe. Param antes do escudo (ranged.stop) e lançam projéteis nele a cada ranged.cd segundos
  { id:'arqueiro', name:'Goblin Arqueiro',     hp:1.2, speed:1.1,  color:'#c8e05a', size:10, atk:0.9, ranged:{ stop:0.3,  cd:2.2, dur:1.0,  arc:3,   kind:'flecha', hand:2.4 } }, // da horda 7 em diante
  { id:'bruxa',    name:'Bruxa do Pântano',    hp:2.2, speed:0.7,  color:'#d07aff', size:12, atk:1.8, ranged:{ stop:0.42, cd:3.4, dur:1.5,  arc:4,   kind:'orbe',   hand:4.2 } }, // da horda 12 em diante
  { id:'ogro',     name:'Ogro Arremessador',   hp:6,   speed:0.45, color:'#e0a060', size:14, atk:4,   big:1.25, ranged:{ stop:0.52, cd:4.8, dur:2.0,  arc:10,  kind:'pedra',  hand:7.5 } }, // da horda 24 em diante
];
const PACTS = [
  { id:'carne',    name:'Pacto da Carne',    txt:'Inimigos com +40% de vida · +35% de fragmentos', base:15, grow:1.6, max:20, shape:'ghost', color:'#b59cff' },
  { id:'furia',    name:'Pacto da Fúria',    txt:'Inimigos com +35% de dano · +30% de fragmentos', base:15, grow:1.6, max:20, shape:'flame', color:'#ff7a9c' },
  { id:'multidao', name:'Pacto da Multidão', txt:'+2 inimigos por horda · +0,5% de chance de relíquia', base:25, grow:1.7, max:10, shape:'owl', color:'#c9b38a' },
  { id:'coroa',    name:'Pacto da Coroa',    txt:'Chefes com +60% de vida · relíquias de chefe mais raras', base:60, grow:1.9, max:5, shape:'star', color:'#f2b45a' },
];
const RELICS = [
  { id:'amuleto',  name:'Amuleto do Luar',      per:0.03,  stat:'mana', txt:v=>`+${pct(v)} de mana por segundo`, shape:'gem',   color:'#7fe3d4' },
  { id:'pena',     name:'Pena de Fênix',        per:0.05,  stat:'click',txt:v=>`+${pct(v)} de mana por toque`,   shape:'flame', color:'#ff8a5b' },
  { id:'arco',     name:'Arco de Osso Antigo',  per:0.06,  stat:'dmg',  txt:v=>`+${pct(v)} de dano da torre`,    shape:'spark', color:'#d9d2bf' },
  { id:'manopla',  name:'Manopla do Caçador',   per:0.08,  stat:'cdmg', txt:v=>`+${pct(v)} de dano do seu toque nos inimigos`, shape:'golem', color:'#c9b38a' },
  { id:'ampulheta',name:'Ampulheta Rachada',    per:0.03,  stat:'rate', txt:v=>`+${pct(v)} de cadência de disparo`, shape:'candle', color:'#f2b45a' },
  { id:'moeda',    name:'Moeda do Barqueiro',   per:0.05,  stat:'loot', txt:v=>`+${pct(v)} de Fragmentos`,      shape:'star',  color:'#fff1a8' },
  { id:'olho',     name:'Olho de Corvo',        per:0.004, stat:'drop', txt:v=>`+${pct(Math.min(v,.12))} de chance de relíquia (máximo 12%)`, shape:'owl', color:'#b59cff' },
  { id:'presa',    name:'Presa do Vampiro',     per:0.004, stat:'leech',txt:v=>`Cada inimigo derrotado recupera ${pct(Math.min(v,.05))} do escudo`, shape:'ghost', color:'#c27aff' },
  { id:'sino',     name:'Sino de Gelo',         per:0.02,  stat:'slow', txt:v=>`Inimigos ${pct(Math.min(v,.15))} mais lentos (máximo 15%)`, shape:'ghost', color:'#5fd0ff' },
  { id:'grimorio', name:'Grimório Chamuscado',  per:0.02,  stat:'spell',txt:v=>`Feitiços recarregam ${pct(Math.min(v,.2))} mais rápido (máximo 20%)`, shape:'candle', color:'#ff8a5b' },
  { id:'escama',   name:'Escama de Wyrm',       per:0.05,  stat:'wall', txt:v=>`+${pct(v)} de escudo mágico`, shape:'gem', color:'#5fd0ff' },
  { id:'lasca',    name:'Lasca de Cometa',      per:0.06,  stat:'fury', txt:v=>`A Fúria Arcana dos cometas dura ${pct(Math.min(v,1))} a mais`, shape:'star', color:'#f2d35a' },
  { id:'perola',   name:'Pérola da Lua Cheia',  per:0.04,  stat:'night',txt:v=>`+${pct(v)} de produção à noite`, shape:'gem', color:'#c9d4ff' },
  { id:'lagrima',  name:'Lágrima de Cristal',   per:0.03,  stat:'combo',txt:v=>`Cada toque do combo vale ${pct(Math.min(v,1))} a mais`, shape:'spark', color:'#ffd36a' },
  { id:'concha',   name:'Concha do Abismo',     per:0.1,   stat:'wave', txt:v=>`A Onda do Cajado vale ${pct(v)} a mais`, shape:'gem', color:'#7fe3d4' },
  { id:'chifre',   name:'Chifre do Cavaleiro',  per:0.06,  stat:'boss', txt:v=>`+${pct(v)} de dano em chefes`, shape:'golem', color:'#ff4f6d' },
  { id:'calice',   name:'Cálice Transbordante', per:0.1,   stat:'disc', txt:v=>`A Descarga do Cajado vale ${pct(v)} a mais`, shape:'candle', color:'#b9a3ff' }, // v84
  { id:'relogio',  name:'Relógio de Areia Lunar', per:0.1, stat:'folego', txt:v=>`O Fôlego Arcano dura ${pct(Math.min(v,1))} a mais`, shape:'star', color:'#c9b3ff' }, // v84
  { id:'plumav', name:'Pluma do Vendaval',  per:0.08,  stat:'gust', txt:v=>`O Vendaval Arcano empurra ${pct(v)} mais longe`, shape:'ghost', color:'#8ff0cf' }, // v92
  { id:'sentinela', name:'Olho da Sentinela',  per:0.1,   stat:'vigil', txt:v=>`A Vigília do Cajado adianta ${pct(Math.min(v,1))} a mais`, shape:'gem', color:'#9fd8ff' }, // v92
];
const SPELLS = [
  { id:'fogo',  key:'1', name:'Bola de Fogo',   txt:'Explode onde você clicar e queima todos por perto', base:40,  grow:1.55, max:10, cd:12, shape:'flame', color:'#ff8a5b', aim:true },
  { id:'raio',  key:'2', name:'Raio Arcano',    txt:'Cai no inimigo mais forte com dano enorme',        base:90,  grow:1.6,  max:10, cd:18, shape:'spark', color:'#b59cff' },
  { id:'gelo',  key:'3', name:'Nevasca',        txt:'Congela todos: 65% mais lentos por 6 s e um pouco de dano', base:150, grow:1.65, max:10, cd:28, shape:'ghost', color:'#5fd0ff' },
  { id:'cura',  key:'4', name:'Selo Restaurador', txt:'Recupera 30% do escudo mágico',                   base:220, grow:1.7,  max:10, cd:40, shape:'gem', color:'#7fe3d4' },
  { id:'cadeia', key:'5', name:'Corrente Trovejante', txt:'Um trovão salta de inimigo em inimigo, começando pelo mais perto do escudo (5 saltos, +1 a cada 2 níveis)', base:400, grow:1.75, max:10, cd:32, shape:'spark', color:'#f2d35a' },
  { id:'vento', key:'6', name:'Vendaval Arcano', txt:'Um sopro de mana empurra todos os inimigos de volta para a floresta (chefes resistem) e causa um pouco de dano', base:600, grow:1.8, max:10, cd:45, shape:'star', color:'#8ff0cf' },
];
const RARITY = [ { name:'comum', pts:1, color:'#c9c3b0' }, { name:'rara', pts:2, color:'#5fd0ff' }, { name:'épica', pts:4, color:'#b59cff' }, { name:'lendária', pts:8, color:'#f2b45a' } ];
// v280 (pedido do Vander): todas vão até o nível 25 e o Altar não tem limite. soft/per2: depois do nível soft, cada nível vale per2
const ARSENAL = [
  { id:'dano',  name:'Pontas de Runa',      txt:'+25% de dano da torre',            base:10, grow:1.45, per:0.25, max:25, shape:'spark', color:'#ff7a9c' },
  { id:'cad',   name:'Cristal Veloz',       txt:'+10% de velocidade de tiro e de dano da torre; os feitiços também ficam mais fortes', base:25, grow:1.6,  per:0.10, max:25, shape:'gem', color:'#7fe3d4' },
  { id:'toque', name:'Punho Arcano',        txt:'+30% de dano do seu toque nos inimigos', base:15, grow:1.45, per:0.30, max:25, shape:'golem', color:'#c9b38a' },
  { id:'gelo',  name:'Fosso de Geada',      txt:'Inimigos 2% mais lentos (1% depois do nível 10)', base:40, grow:1.7, per:0.02, soft:10, per2:0.01, max:25, shape:'ghost', color:'#5fd0ff' },
  { id:'saque', name:'Bolsa Sem Fundo',     txt:'+15% de Fragmentos por inimigo',   base:30, grow:1.55, per:0.15, max:25, shape:'star', color:'#fff1a8' },
  { id:'muralha', name:'Runas do Escudo', txt:'+30% de vida do escudo mágico', base:20, grow:1.5, per:0.30, max:25, shape:'gem', color:'#7fe3d4' },
  { id:'altar', name:'Altar de Fragmentos', txt:'+10% de mana por segundo',         base:50, grow:1.8,  per:0.10, max:Infinity, shape:'flame', color:'#f2b45a' }, // v280: sem limite, para sempre ter onde gastar Fragmentos
];

