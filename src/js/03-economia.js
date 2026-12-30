/* ================= CÁLCULOS ================= */
function fi(s) { s = s || S; let n = 0; while (s.lifeMana >= floorReq(n + 1)) n++; return n; }
const pct = v => nfmt(v * 100, 1) + '%';
const relicLvl = id => S.relics[id] || 0;
// v282: até o nível 25 cada nível vale inteiro; depois rende cada vez menos (nível 100 vale 60, nível 1.000 vale 117). Antes, com centenas de níveis, as relíquias passavam de ×30 na produção
const RELIC_SOFT = 25, relicEff = l => l <= RELIC_SOFT ? l : RELIC_SOFT * (1 + Math.log(l / RELIC_SOFT));
const relicVal = stat => { let t = 0; for (const r of RELICS) if (r.stat === stat) t += r.per * relicEff(relicLvl(r.id)); return t; };
const armLvl = id => S.arsenal[id] || 0;
const armVal = (id, l = armLvl(id)) => { const a = ARSENAL.find(x => x.id === id); return a.soft && l > a.soft ? a.per * a.soft + a.per2 * (l - a.soft) : a.per * l; };
const floorMult = () => 1 + 0.1 * fi();
// Árvore Rúnica (v62): as runas ganhas no Despertar são gastas aqui; o bônus de produção das runas conta todas as runas já ganhas
// col/row: posição no desenho da árvore; req: nó que precisa estar COMPLETO (v245); base/grow: custo em runas
const ENCH = [
  { id:'raiz',   name:'Coração Rúnico',  txt:'Toques e produção +10% por nível', max:5, shape:'gem', color:'#b59cff', col:3, row:0, base:1, grow:2 },
  { id:'runico', name:'Runas Vivas',     txt:'Cada Runa Ancestral dá +1% a mais de produção', max:5, shape:'star',  color:'#f2c45a', col:1, row:1, req:'raiz', base:3, grow:2.5 },
  { id:'memoria',name:'Memória dos Familiares', txt:'Cada Despertar já começa com +5 Faíscas Errantes e +3 Aprendizes de Vela', max:5, shape:'owl', color:'#c9b38a', col:2, row:1, req:'lacos', base:10, grow:3 },
  { id:'toque',  name:'Cajado Rúnico',   txt:'Toques no cristal +50% por nível', max:5, shape:'spark', color:'#7fe3d4', col:4, row:1, req:'raiz', base:3, grow:2.5 },
  { id:'furia',  name:'Fúria Arcana',    txt:'+20% de dano da torre nas hordas', max:5, shape:'flame', color:'#ff7a9c', col:5, row:1, req:'raiz', base:3, grow:2.5 },
  { id:'semente',name:'Semente de Mana', txt:'Cada Despertar já começa com mana guardada', max:5, shape:'gem', color:'#7fe3d4', col:1, row:2, req:'runico', base:10, grow:3 },
  { id:'lacos',  name:'Laços Antigos',   txt:'Familiares produzem +15% por nível', max:5, shape:'candle', color:'#f2b45a', col:2, row:2, req:'raiz', base:3, grow:2.5 },
  { id:'astros', name:'Céu Generoso',    txt:'Cometas 8% mais frequentes e Chuva de Mana +4 s', max:5, shape:'spark', color:'#5fd0ff', col:4, row:2, req:'toque', base:10, grow:3 },
  { id:'escudo', name:'Muralha Rúnica',  txt:'Escudo da torre +25% por nível', max:5, shape:'golem', color:'#9aa3c8', col:5, row:2, req:'furia', base:10, grow:3 },
  { id:'eco',    name:'Eco da Torre',    txt:'+10% da produção enquanto você está fora', max:5, shape:'ghost', color:'#b9a3ff', col:1, row:3, req:'semente', base:30, grow:3 },
  { id:'saque',  name:'Saque Rúnico',    txt:'+15% de Fragmentos dos inimigos por nível', max:5, shape:'gem', color:'#ff7a9c', col:5, row:3, req:'furia', base:30, grow:3 },
  { id:'lua',    name:'Lua Cheia',       txt:'À noite toda a produção +20% por nível', max:5, shape:'owl', color:'#c9d4ff', col:2, row:3, req:'lacos', base:30, grow:3 },
  { id:'pulso',  name:'Pulso do Cajado', txt:'O combo de toques espera +0,15 s a mais por nível antes de zerar', max:3, shape:'spark', color:'#ffd36a', col:4, row:3, req:'toque', base:30, grow:3 },
  { id:'coroa',  name:'Coroa do Arquimago', txt:'Toda a produção ×2', max:1, shape:'star', color:'#ffe08a', col:3, row:3, req:['lua', 'sangueant'], base:500, grow:1 },
  // v69: árvore maior (7 colunas × 9 linhas)
  { id:'bolsa',   name:'Bolsa Rúnica',     txt:'+10% de runas a cada Despertar por nível', max:5, shape:'gem', color:'#b59cff', col:0, row:4, req:'eco', base:80, grow:3 },
  { id:'sangueant', name:'Sangue Antigo',  txt:'Familiares custam 2% menos por nível', max:5, shape:'candle', color:'#ff9f6b', col:2, row:4, req:'lacos', base:80, grow:3 },
  { id:'chuva',   name:'Chuva Farta',      txt:'Na Chuva de Mana, toques valem +2× por nível', max:3, shape:'spark', color:'#5fd0ff', col:4, row:4, req:'astros', base:80, grow:3 },
  { id:'grimorio',name:'Grimório Rúnico',  txt:'Feitiços recarregam 3% mais rápido por nível', max:5, shape:'flame', color:'#ff8a5b', col:6, row:4, req:'furia', base:80, grow:3 },
  { id:'sonho',   name:'Sono do Arquimago', txt:'Fora do jogo, os familiares trabalham até 2 horas a mais por nível', max:4, shape:'owl', color:'#c9d4ff', col:0, row:5, req:'eco', base:200, grow:3 },
  { id:'diario2', name:'Diário Rúnico',    txt:'Tarefas do dia rendem +50% de mana por nível', max:4, shape:'star', color:'#f2c45a', col:2, row:5, req:'memoria', base:200, grow:3 },
  { id:'onda',    name:'Onda do Cajado',   txt:'A cada 25 toques seguidos, o cajado solta uma onda de mana: 5 s de produção por nível', max:5, shape:'spark', color:'#7fe3d4', col:5, row:4, req:'pulso', base:80, grow:3 },
  { id:'mare',    name:'Maré Arcana',      txt:'Cada Onda do Cajado também rende 1 Fragmento por nível', max:3, shape:'gem', color:'#ff7a9c', col:5, row:5, req:'onda', base:200, grow:3 },
  { id:'folego',  name:'Fôlego Arcano',    txt:'Depois de cada Descarga do Cajado, por 8 s seus toques valem +50% por nível', max:4, shape:'spark', color:'#c9b3ff', col:1, row:5, req:'descarga', base:200, grow:3 },
  { id:'reservatorio', name:'Reservatório Noturno', txt:'Ao vencer a horda, você recebe 20% por nível da mana que deixou de entrar durante a luta', max:5, shape:'gem', color:'#7fb8ff', col:3, row:7, req:'saque', base:400, grow:3 }, // v87
  { id:'vigilia', name:'Vigília do Cajado', txt:'Cada inimigo derrotado adianta 0,1 s por nível a recarga dos feitiços (chefes: 5 vezes mais; mínimo de 4 s por feitiço)', max:3, shape:'star', color:'#9fd8ff', col:3, row:8, req:'grimorio', base:600, grow:3 }, // v91
  { id:'descarga', name:'Descarga do Cajado', txt:'Quando um combo de 10+ toques termina, o cajado solta 0,2 s de produção por toque do combo, por nível', max:5, shape:'flame', color:'#b9a3ff', col:1, row:4, req:'pulso', base:80, grow:3 },
  { id:'eterna',  name:'Coroa Eterna',     txt:'Toda a produção ×2', max:1, shape:'star', color:'#ffe08a', col:3, row:5, req:'coroa', base:3000, grow:1, big:true },
  { id:'rastro',  name:'Rastro de Cometa', txt:'A Fúria Arcana dos cometas dura +20% por nível', max:5, shape:'spark', color:'#ffd36a', col:4, row:5, req:'chuva', base:200, grow:3 },
  { id:'tregua',  name:'Trégua da Lua',    txt:'Libera a Trégua: na aba Batalha você desliga as hordas da noite (também com o jogo fechado) e chama a horda quando quiser', max:1, shape:'owl', color:'#c9d4ff', req:'escudo', base:40, grow:1 }, // v237
  { id:'pedra',   name:'Pedra Viva',       txt:'Na horda, o escudo se recupera 0,5% por segundo por nível', max:4, shape:'golem', color:'#9aa3c8', col:6, row:5, req:'escudo', base:200, grow:3 },
  // v231 (pedido do Vander): Vigílias — com o jogo fechado a torre continua enfrentando hordas por mais tempo, até sem limite
  { id:'sentinela', name:'Sentinela Incansável', txt:'Com o jogo fechado, a torre continua enfrentando hordas por +2 horas por nível', max:5, shape:'hourglass', color:'#9fd8ff', col:2, row:9, req:'runico', base:300, grow:2.5 },
  { id:'atalaia', name:'Atalaia Arcana', txt:'Com o jogo fechado, a torre continua enfrentando hordas por +6 horas por nível', max:3, shape:'eye', color:'#b9a3ff', col:4, row:9, req:'sentinela', base:1500, grow:3 },
  { id:'eternavig', name:'Vigília Eterna', txt:'Com o jogo fechado, a torre luta sem limite de tempo, até a primeira horda que não vencer', max:1, shape:'hourglass', color:'#ffe08a', col:3, row:10, req:'atalaia', base:8000, grow:1, big:true },
  // v238 (pedido do Vander): Automação (autocompra só pela árvore) e nós dos marcos 4 a 6
  { id:'autofam', name:'Mãos Invisíveis', txt:'Libera a autocompra de familiares: o botão Auto na aba Familiares compra sozinho o que rende mais', max:1, shape:'hand', color:'#9fd8ff', req:'raiz', base:2, grow:1 },
  { id:'autoupg', name:'Pena Encantada', txt:'Libera a autocompra de melhorias: o botão Auto na aba Melhorias compra sozinho as mais baratas', max:1, shape:'feather', color:'#c9d4ff', req:'autofam', base:8, grow:1 },
  { id:'pressa', name:'Pressa Arcana', txt:'A autocompra fica 2 vezes mais rápida', max:1, shape:'hourglass', color:'#9ff3e6', req:'autoupg', base:60, grow:1 },
  { id:'pedramarco', name:'Pedra dos Marcos', txt:'Toda a produção +10% por marco aberto', max:1, shape:'crown', color:'#ffd36a', req:'pressa', base:500, grow:1 },
  { id:'raizes', name:'Raízes Profundas', txt:'Toda a produção +25% e as plantas do jardim +10%, por nível', max:5, shape:'tree', color:'#8ad86a', req:'eterna', base:2500, grow:2.5, fx:[['garden',0.1]] },
  { id:'primordial', name:'Coroa Primordial', txt:'Toda a produção ×2', max:1, shape:'crown', color:'#ffe08a', req:'raizes', base:20000, grow:1, big:true },
  { id:'maocristal', name:'Mão de Cristal', txt:'Toques +100% e o combo espera +0,05 s, por nível', max:5, shape:'hand', color:'#7fe3d4', req:'folego', base:1200, grow:2.5, fx:[['combo',50,'a']] },
  { id:'furiaant', name:'Fúria Antiga', txt:'Dano da torre nas hordas +30% por nível', max:5, shape:'sword', color:'#ff7a9c', req:'pedra', base:600, grow:2.5 },
  { id:'muralha2', name:'Muralha Antiga', txt:'Escudo da torre +40% por nível', max:5, shape:'shield', color:'#9aa3c8', req:'furiaant', base:3000, grow:2.5 },
  { id:'fortuna', name:'Fortuna Rúnica', txt:'+10% de runas a cada Despertar e +100 Fragmentos no começo, por nível', max:5, shape:'gem', color:'#b59cff', req:'bolsa', base:2500, grow:2.5, fx:[['shards0',100,'a']] },
  { id:'fragini', name:'Cofre de Fragmentos', txt:'Cada Despertar começa com 50 Fragmentos por nível', max:5, shape:'chest', color:'#ff8ad0', req:'sonho', base:2000, grow:2.5 },
  { id:'mestretrn', name:'Mestre dos Treinos', txt:'Os treinos dão +25% de experiência por nível', max:4, shape:'target', color:'#ffd36a', req:'fortuna', base:12000, grow:2.5 },
  // v247: nós de fim de jogo (Marcos 6 a 10), um por anel no fim de cada ramo
  { id:'astral',   name:'Coroa Astral',      txt:'Toda a produção +20% e o bônus das Constelações +15%, por nível', max:5, shape:'star', color:'#9fd8ff', req:'primordial', base:60000, grow:2.5, fx:[['const',0.15]] },
  { id:'cosmos',   name:'Coroa Cósmica',     txt:'Toda a produção ×2', max:1, shape:'crown', color:'#c9b3ff', req:'astral', base:400000, grow:1, big:true },
  { id:'estelar',  name:'Raízes Estelares',  txt:'Toda a produção +20% e cometas 4% mais frequentes, por nível', max:5, shape:'tree', color:'#9ff3e6', req:'cosmos', base:1.2e6, grow:2.5, fx:[['cometF',0.04]] },
  { id:'infinito', name:'Coroa do Infinito', txt:'Toda a produção ×3. O último nó da árvore.', max:1, shape:'crown', color:'#fff1a8', req:'estelar', base:1e7, grow:1, big:true },
  { id:'tempest',  name:'Tempestade no Cajado', txt:'Toques +100% por nível', max:5, shape:'bolt', color:'#9ff3e6', req:'maocristal', base:8000, grow:2.5 },
  { id:'cajastral',name:'Cajado Astral',     txt:'Toques ×2', max:1, shape:'wand', color:'#c9d4ff', req:'tempest', base:80000, grow:1, big:true },
  { id:'cometoque',name:'Toque Cometa',      txt:'Toques +100% por nível', max:5, shape:'comet', color:'#ffd36a', req:'cajastral', base:400000, grow:2.5 },
  { id:'colosso',  name:'Colosso Rúnico',    txt:'Dano da torre nas hordas ×2', max:1, shape:'sword', color:'#ff9ab4', req:'muralha2', base:15000, grow:1 },
  { id:'avatar',   name:'Avatar da Guerra',  txt:'Dano da torre nas hordas +100% e chefes +20%, por nível', max:5, shape:'flame', color:'#ff7a9c', req:'colosso', base:60000, grow:2.5, fx:[['boss',0.2]] },
  { id:'bastiao',  name:'Bastião Eterno',    txt:'Escudo da torre ×3', max:1, shape:'shield', color:'#c9d4ff', req:'avatar', base:600000, grow:1, big:true },
  { id:'heranca',  name:'Herança Rúnica',    txt:'+20% de runas a cada Despertar por nível', max:5, shape:'gem', color:'#cdb8ff', req:'mestretrn', base:50000, grow:2.5 },
  { id:'runamestra',name:'Runas Mestras',    txt:'Cada Runa Ancestral dá +1% a mais de produção por nível', max:5, shape:'star', color:'#f2c45a', req:'heranca', base:400000, grow:2.5 },
  { id:'ciclo',    name:'Ciclo Eterno',      txt:'Runas ganhas no Despertar ×2', max:1, shape:'hourglass', color:'#ffe08a', req:'runamestra', base:3000000, grow:1, big:true },
  { id:'coracmarco',name:'Coração dos Marcos', txt:'Toda a produção +25% por marco aberto', max:1, shape:'heart', color:'#ffd36a', req:'pedramarco', base:6000, grow:1 },
  { id:'l_sol',    name:'Sol Eterno',        txt:'Toda a produção +20% por nível', max:5, shape:'sun', color:'#ffe08a', req:'l_santo', path:'luz', base:4000, grow:2.5 },
  { id:'l_aurora', name:'Coroa da Aurora',   txt:'Toda a produção ×2', max:1, shape:'crown', color:'#fff6c8', req:'l_sol', path:'luz', base:40000, grow:1, big:true },
  { id:'d_lua',    name:'Lua de Sangue',     txt:'Toques +100% por nível', max:5, shape:'moon', color:'#ff4f6d', req:'d_trono', path:'trevas', base:4000, grow:2.5 },
  { id:'d_coroa',  name:'Coroa do Eclipse',  txt:'Toda a produção ×2', max:1, shape:'crown', color:'#e0a0ff', req:'d_lua', path:'trevas', base:40000, grow:1, big:true },
  // v250 (pedido do Vander): pacotes de poderes rúnicos. Cada nó libera melhorias novas na aba Melhorias (elas zeram no Despertar, o pacote fica)
  { id:'pk_fam1', name:'Pacto dos Familiares', txt:'Pacote: libera 7 Runas Gravadas na aba Melhorias. Faísca, Vela, Coruja, Golem, Salamandra, Bibliotecário e Wyrm produzem ×3 cada (com 30 de cada).', max:1, shape:'book', color:'#f2b45a', req:'lacos', base:40, grow:1, pack:true },
  { id:'pk_fam2', name:'Pacto dos Antigos', txt:'Pacote: libera 7 Runas Gravadas para os familiares grandes (Estrela até Dragão): ×3 cada, com 30 de cada.', max:1, shape:'scroll', color:'#ffd36a', req:'pk_fam1', base:400, grow:1, pack:true },
  { id:'pk_fam3', name:'Elo Rúnico', txt:'Pacote: libera 7 Elos Rúnicos que ligam familiares em dupla: os dois produzem ×2 (com 60 de cada).', max:1, shape:'chain', color:'#9ff3e6', req:'pk_fam2', base:3000, grow:1, pack:true },
  { id:'pk_bat1', name:'Arsenal Rúnico', txt:'Pacote: libera 4 poderes de batalha na aba Melhorias: dano da torre ×2, ×2 e ×3 e toques ×2 (ao vencer as hordas 8, 12, 15 e 25).', max:1, shape:'sword', color:'#ff9ab4', req:'furia', base:40, grow:1, pack:true },
  { id:'pk_bat2', name:'Arsenal dos Titãs', txt:'Pacote: libera 4 poderes de batalha: dano da torre ×3, ×4 e ×5 e toques ×3 (ao vencer as hordas 35, 40, 50 e 70).', max:1, shape:'anvil', color:'#ff7a9c', req:'pk_bat1', base:400, grow:1, pack:true },
  // v252: Escriba Rúnico — autocompra da própria árvore
  { id:'escriba', name:'Escriba Rúnico', txt:'Libera o Escriba: um botão no alto da árvore liga a autocompra da Árvore Rúnica. Ele sobe sozinho o nó aberto mais barato, completando um por vez (com a Pressa Arcana, 2 vezes mais rápido).', max:1, shape:'feather', color:'#ffe9a8', req:'pedramarco', base:3000, grow:1 },
  // v260 (pedido do Vander): 30 nós novos espalhados pelos 7 ramos, do Marco 3 ao Marco 10
  { id:'pechincha', name:'Barganha Arcana',   txt:'Familiares custam 2% menos por nível', max:5, shape:'coin', color:'#ff9f6b', req:'sangueant', base:300, grow:2.5 },
  { id:'memoria2',  name:'Memória Ancestral', txt:'Cada Despertar já começa com +2 Corujas Rúnicas por nível', max:5, shape:'owl', color:'#c9b38a', req:'memoria', base:300, grow:2.5 },
  { id:'diario3',   name:'Crônica Rúnica',    txt:'Tarefas do dia rendem +100% de mana por nível', max:3, shape:'scroll', color:'#f2c45a', req:'diario2', base:1500, grow:2.5 },
  { id:'coro',      name:'Coro dos Familiares', txt:'Toda a produção +1% por nível para cada 200 familiares que você tem (até +6% por nível)', max:5, shape:'note', color:'#ffd36a', req:'pk_fam3', base:40000, grow:2.5 },
  { id:'galaxia',   name:'Via Láctea',        txt:'Toda a produção +10% e a Chuva de Mana dura +2 s, por nível', max:5, shape:'swirl', color:'#c9d4ff', req:'cosmos', base:1.5e6, grow:2.5, fx:[['rainS',2,'a']] },
  { id:'garoa',     name:'Chuva Longa',       txt:'A Chuva de Mana dura +3 s por nível', max:5, shape:'cloud', color:'#5fd0ff', req:'chuva', base:250, grow:2.5 },
  { id:'cauda',     name:'Cauda de Estrelas', txt:'Cometas que dão mana rendem +30% por nível', max:5, shape:'comet', color:'#ffe08a', req:'rastro', base:3000, grow:2.5 },
  { id:'maremoto',  name:'Maremoto',          txt:'A Onda do Cajado rende +50% de mana por nível', max:4, shape:'wave', color:'#7fe3d4', req:'mare', base:3000, grow:2.5 },
  { id:'sopro',     name:'Sopro Rúnico',      txt:'O Fôlego Arcano dura +4 s por nível', max:4, shape:'swirl', color:'#c9b3ff', req:'folego', base:2500, grow:2.5 },
  { id:'supernova', name:'Supernova',         txt:'Toques +40% por nível', max:5, shape:'star', color:'#fff1a8', req:'cometoque', base:1.5e6, grow:2.5 },
  { id:'cajinf',    name:'Cajado do Infinito', txt:'Toques ×2', max:1, shape:'wand', color:'#9ff3e6', req:'supernova', base:1.5e7, grow:1, big:true },
  { id:'pilhagem',  name:'Pilhagem Rúnica',   txt:'Fragmentos dos inimigos +20% por nível', max:5, shape:'bag', color:'#ff8ad0', req:'reservatorio', base:1200, grow:2.5 },
  { id:'mestrefeit',name:'Mestre dos Feitiços', txt:'Feitiços recarregam 3% mais rápido por nível', max:4, shape:'book', color:'#ff8a5b', req:'vigilia', base:2000, grow:2.5 },
  { id:'ardente',   name:'Feitiços Ardentes', txt:'Dano dos feitiços +25% por nível', max:5, shape:'flame', color:'#ff7a5b', req:'mestrefeit', base:6000, grow:2.5 },
  { id:'canhao',    name:'Torre Canhão',      txt:'Dano da torre nas hordas +25% por nível', max:5, shape:'target', color:'#ff9ab4', req:'pk_bat2', base:1500, grow:2.5 },
  { id:'golpe',     name:'Golpe Final',       txt:'Chefes das hordas recebem +50% de dano por nível', max:3, shape:'sword', color:'#ff7a9c', req:'canhao', base:6000, grow:2.5 },
  { id:'egide',     name:'Égide Celestial',   txt:'Na horda, o escudo se recupera mais 1% por segundo por nível', max:3, shape:'shield', color:'#bfe6ff', req:'bastiao', base:1000000, grow:2.5 },
  { id:'titas',     name:'Fúria dos Titãs',   txt:'Dano da torre nas hordas ×3', max:1, shape:'anvil', color:'#ff7a9c', req:'egide', base:1.5e7, grow:1, big:true },
  { id:'fragini2',  name:'Baú Ancestral',     txt:'Cada Despertar começa com +200 Fragmentos por nível', max:5, shape:'chest', color:'#ff8ad0', req:'fragini', base:20000, grow:2.5 },
  { id:'raposaluz', name:'Laço da Raposa',    txt:'A raposa ganha +25% de experiência por nível', max:4, shape:'paw', color:'#f08a3a', req:'sonho', base:3000, grow:2.5 },
  { id:'eco2',      name:'Eco Profundo',      txt:'Fora do jogo, a torre junta +10% a mais da produção por nível', max:5, shape:'bell', color:'#b9a3ff', req:'eternavig', base:15000, grow:2.5 },
  { id:'disciplina',name:'Disciplina Rúnica', txt:'Os treinos dão +25% de experiência por nível', max:4, shape:'target', color:'#ffd36a', req:'mestretrn', base:80000, grow:2.5 },
  { id:'runaprimeva', name:'Runa Primeva',    txt:'Cada Runa Ancestral dá +2% a mais de produção', max:1, shape:'gem', color:'#fff1a8', req:'ciclo', base:2e7, grow:1, big:true },
  { id:'jardineiro',name:'Jardineiro Rúnico', txt:'O jardim colhe sozinho as plantas que ficarem prontas', max:1, shape:'sprout', color:'#8ad86a', req:'pressa', base:400, grow:1 },
  { id:'balde',     name:'Balde Encantado',   txt:'Quando o poço enche, o cajado joga a moeda sozinho (se houver mana)', max:1, shape:'coin', color:'#9fd8ff', req:'jardineiro', base:3000, grow:1 },
  { id:'escriba2',  name:'Escriba Veloz',     txt:'O Escriba Rúnico compra 2 vezes mais rápido', max:1, shape:'feather', color:'#ffe9a8', req:'escriba', base:15000, grow:1 },
  { id:'selomarco', name:'Selo dos Marcos',   txt:'Toques +10% por marco aberto', max:1, shape:'key', color:'#ffd36a', req:'coracmarco', base:40000, grow:1 },
  { id:'tesouro',   name:'Tesouro dos Marcos', txt:'Fragmentos dos inimigos +10% por marco aberto', max:1, shape:'chest', color:'#ffe08a', req:'selomarco', base:150000, grow:1 },
  { id:'l_luz',     name:'Luz Matinal',       txt:'De dia, toques +20% por nível', max:4, shape:'sun', color:'#ffe08a', req:'l_ben', path:'luz', base:300, grow:2.5 },
  { id:'d_ceifa',   name:'Ceifador Noturno',  txt:'À noite, toques +20% por nível', max:4, shape:'moon', color:'#c48cff', req:'d_alma', path:'trevas', base:300, grow:2.5 },
  // v272 (pedido do Vander, Fase 2): 44 nós novos na árvore toda, com mais nós nos anéis 6 a 10. Os efeitos ficam em fx: [tipo, valor por nível, modo] (modo 'a' soma, 'x' multiplica uma vez, sem modo = +valor por nível)
  { id:'cantiga',   name:'Cantiga da Lua',     txt:'À noite toda a produção +2% por nível', max:5, shape:'moon', color:'#c9d4ff', req:'lua', base:500, grow:2.5, fx:[['night',0.02]] },
  { id:'colheita',  name:'Colheita Rúnica',    txt:'As plantas do jardim rendem +25% por nível', max:4, shape:'sprout', color:'#8ad86a', req:'diario2', base:2500, grow:2.5, fx:[['garden',0.25]] },
  { id:'guarda',    name:'Muralha Viva',       txt:'Na horda, o escudo se recupera mais 0,3% por segundo por nível', max:5, shape:'shield', color:'#9aa3c8', req:'pedra', base:2500, grow:2.5, fx:[['regen',0.003,'a']] },
  { id:'fio',       name:'Fio do Combo',       txt:'O combo de toques espera +0,1 s a mais por nível antes de zerar', max:3, shape:'swirl', color:'#ffd36a', req:'onda', base:2000, grow:2.5, fx:[['combo',100,'a']] },
  { id:'luzdia',    name:'Sol do Meio-Dia',    txt:'De dia toda a produção +2% por nível', max:5, shape:'sun', color:'#ffe08a', req:'eterna', base:5000, grow:2.5, fx:[['day',0.02]] },
  { id:'farol',     name:'Farol Arcano',       txt:'Cometas aparecem 6% mais vezes por nível', max:5, shape:'comet', color:'#ffd36a', req:'rastro', base:5000, grow:2.5, fx:[['cometF',0.06]] },
  { id:'poco2',     name:'Fundo do Poço',      txt:'Os prêmios de mana do poço rendem +30% por nível', max:4, shape:'coin', color:'#9fd8ff', req:'jardineiro', base:5000, grow:2.5, fx:[['well',0.3]] },
  { id:'mapa',      name:'Mapa da Raposa',     txt:'As expedições da raposa trazem +25% de mana por nível', max:4, shape:'paw', color:'#f08a3a', req:'sonho', base:5000, grow:2.5, fx:[['exp',0.25]] },
  { id:'anzol',     name:'Anzol Rúnico',       txt:'O bônus da Pesca fica 20% maior por nível', max:5, shape:'drop', color:'#7fb8ff', req:'coro', base:25000, grow:2.5, fx:[['fish',0.2]] },
  { id:'rajada',    name:'Rajada Estelar',     txt:'Cometas de mana rendem +30% por nível', max:5, shape:'spark', color:'#c9b3ff', req:'sopro', base:25000, grow:2.5, fx:[['comet',0.3]] },
  { id:'cacador',   name:'Caçador de Chefes',  txt:'Chefes das hordas recebem +40% de dano por nível', max:4, shape:'skull', color:'#ff7a9c', req:'golpe', base:25000, grow:2.5, fx:[['boss',0.4]] },
  { id:'sorte',     name:'Runa da Sorte',      txt:'Cada Despertar começa com +200 Fragmentos e os inimigos dão +10% de Fragmentos, por nível', max:5, shape:'gem', color:'#cdb8ff', req:'fortuna', base:25000, grow:2.5, fx:[['shards0',200,'a'],['loot',0.1]] },
  { id:'vigia',     name:'Vigia Noturno',      txt:'Fora do jogo, a torre junta +5% da produção e trabalha +1 hora por nível', max:5, shape:'eye', color:'#b9a3ff', req:'eco2', base:25000, grow:2.5, fx:[['away',0.05,'a'],['awayH',1,'a']] },
  { id:'raposa7',   name:'Raposa Estelar',     txt:'A raposa ganha +15% de experiência por nível', max:4, shape:'paw', color:'#ffdf9a', req:'mestretrn', base:100000, grow:2.5, fx:[['petxp',0.15]] },
  { id:'canhoes',   name:'Canhões Rúnicos',    txt:'Dano da torre nas hordas +30% por nível', max:5, shape:'target', color:'#ff9ab4', req:'colosso', base:100000, grow:2.5, fx:[['dmg',0.3]] },
  { id:'diario4',   name:'Diário Estelar',     txt:'Tarefas do dia rendem +100% de mana por nível', max:3, shape:'scroll', color:'#f2c45a', req:'primordial', base:100000, grow:2.5, fx:[['daily',1]] },
  { id:'centelha',  name:'Centelha do Céu',    txt:'A Chuva de Mana dura +3 s e os cometas aparecem 5% mais vezes por nível', max:5, shape:'cloud', color:'#5fd0ff', req:'tempest', base:100000, grow:2.5, fx:[['rainS',3,'a'],['cometF',0.05]] },
  { id:'arca',      name:'Arca do Escriba',    txt:'Cada Despertar começa com +300 Fragmentos por nível', max:4, shape:'chest', color:'#ff8ad0', req:'escriba2', base:100000, grow:2.5, fx:[['shards0',300,'a']] },
  { id:'nebulosa',  name:'Nebulosa',           txt:'O bônus das Constelações fica 30% maior por nível', max:5, shape:'swirl', color:'#c9d4ff', req:'astral', base:200000, grow:2.5, fx:[['const',0.3]] },
  { id:'relampago', name:'Cajado Relâmpago',   txt:'Toques +10% por nível', max:5, shape:'bolt', color:'#9ff3e6', req:'cajastral', base:200000, grow:2.5, fx:[['click',0.1]] },
  { id:'espelho',   name:'Escudo Espelhado',   txt:'Escudo da torre +50% e, na horda, recupera mais 0,3% por segundo por nível', max:4, shape:'shield', color:'#bfe6ff', req:'avatar', base:200000, grow:2.5, fx:[['wall',0.5],['regen',0.003,'a']] },
  { id:'livro',     name:'Livro Antigo',       txt:'Feitiços recarregam 3% mais rápido e dão +20% de dano por nível', max:4, shape:'book', color:'#ff8a5b', req:'avatar', base:200000, grow:2.5, fx:[['cd',0.03],['spow',0.2]] },
  { id:'herdeiro',  name:'Herdeiro Rúnico',    txt:'As expedições da raposa e os prêmios do poço rendem +25% por nível', max:5, shape:'gem', color:'#b59cff', req:'heranca', base:2e5, grow:2.5, fx:[['exp',0.25],['well',0.25]] },
  { id:'arcamarco', name:'Arca dos Marcos',    txt:'Fragmentos dos inimigos +30% por nível', max:4, shape:'chest', color:'#ffe08a', req:'tesouro', base:200000, grow:2.5, fx:[['loot',0.3]] },
  { id:'treinoast', name:'Treino Estelar',     txt:'Os treinos dão +15% de experiência por nível', max:4, shape:'target', color:'#ffd36a', req:'disciplina', base:200000, grow:2.5, fx:[['trnxp',0.15]] },
  { id:'boreal',    name:'Aurora Boreal',      txt:'Toda a produção +2% de dia e +4% à noite, por nível', max:5, shape:'sun', color:'#9ff3e6', req:'cosmos', base:600000, grow:2.5, fx:[['day',0.02],['night',0.04]] },
  { id:'ruina',     name:'Ruína dos Chefes',   txt:'Chefes das hordas recebem +60% de dano por nível', max:4, shape:'skull', color:'#ff4f6d', req:'bastiao', base:600000, grow:2.5, fx:[['boss',0.6]] },
  { id:'caudainf',  name:'Cauda Infinita',     txt:'Cometas de mana rendem +50% e aparecem 5% mais vezes, por nível', max:5, shape:'comet', color:'#fff1a8', req:'cometoque', base:600000, grow:2.5, fx:[['comet',0.5],['cometF',0.05]] },
  { id:'sonhofundo',name:'Sonho Profundo',     txt:'Fora do jogo, a torre junta +10% da produção e trabalha +2 horas por nível', max:4, shape:'owl', color:'#c9d4ff', req:'runamestra', base:600000, grow:2.5, fx:[['away',0.1,'a'],['awayH',2,'a']] },
  { id:'heranmarco',name:'Herança dos Marcos', txt:'Cada Despertar começa com +1.000 Fragmentos e os inimigos dão +20% de Fragmentos, por nível', max:4, shape:'chest', color:'#ffd36a', req:'arcamarco', base:600000, grow:2.5, fx:[['shards0',1000,'a'],['loot',0.2]] },
  { id:'galcor',    name:'Coração da Galáxia', txt:'Toda a produção ×2', max:1, shape:'heart', color:'#c9b3ff', req:'galaxia', base:3e7, grow:1, big:true, fx:[['prod',2,'x']] },
  { id:'mundo',     name:'Árvore do Mundo',    txt:'Toda a produção +5% e as plantas do jardim +50%, por nível', max:5, shape:'tree', color:'#8ad86a', req:'estelar', base:3e+06, grow:2.5, fx:[['prod',0.05],['garden',0.5]] },
  { id:'novaet',    name:'Nova Eterna',        txt:'Toques +50% por nível', max:5, shape:'star', color:'#fff1a8', req:'supernova', base:3e+06, grow:2.5, fx:[['click',0.5]] },
  { id:'egidet',    name:'Égide Eterna',       txt:'Escudo da torre ×2 e, na horda, recupera mais 1% por segundo', max:1, shape:'shield', color:'#e8f4ff', req:'egide', base:3e7, grow:1, big:true, fx:[['wall',2,'x'],['regen',0.01,'a']] },
  { id:'eras',      name:'Roda das Eras',      txt:'+15% de runas a cada Despertar por nível', max:5, shape:'hourglass', color:'#ffe08a', req:'ciclo', base:3e+06, grow:2.5, fx:[['rune',0.15]] },
  { id:'cofreet',   name:'Cofre Eterno',       txt:'Fragmentos dos inimigos ×2 e cada Despertar começa com +5.000 Fragmentos', max:1, shape:'chest', color:'#ffe08a', req:'heranmarco', base:3e7, grow:1, big:true, fx:[['loot',2,'x'],['shards0',5000,'a']] },
  { id:'l_farol',   name:'Farol da Aurora',    txt:'De dia toda a produção +3% por nível', max:5, shape:'sun', color:'#ffe08a', req:'l_aurora', path:'luz', base:25000, grow:2.5, fx:[['day',0.03]] },
  { id:'l_coro',    name:'Coro da Aurora',     txt:'Escudo da torre +20% e, na horda, recupera mais 0,4% por segundo, por nível', max:4, shape:'heart', color:'#fff1a8', req:'l_farol', path:'luz', base:100000, grow:2.5, fx:[['wall',0.2],['regen',0.004,'a']] },
  { id:'l_estrela', name:"Estrela d'Alva",     txt:'Toda a produção +5% por nível', max:5, shape:'star', color:'#fff6c8', req:'l_coro', path:'luz', base:200000, grow:2.5, fx:[['prod',0.05]] },
  { id:'d_noite',   name:'Noite Eterna',       txt:'À noite toda a produção +3% por nível', max:5, shape:'moon', color:'#c48cff', req:'d_coroa', path:'trevas', base:25000, grow:2.5, fx:[['night',0.03]] },
  { id:'d_fome',    name:'Fome das Sombras',   txt:'Fragmentos dos inimigos +20% e chefes recebem +20% de dano, por nível', max:4, shape:'ghost', color:'#9f7bff', req:'d_noite', path:'trevas', base:100000, grow:2.5, fx:[['loot',0.2],['boss',0.2]] },
  { id:'d_vazio',   name:'Coroa do Vazio',     txt:'Toques +15% por nível', max:5, shape:'crown', color:'#e0a0ff', req:'d_fome', path:'trevas', base:200000, grow:2.5, fx:[['click',0.15]] },
  // v273 (Fase 3): nós de escolha. Cada par fica no fim de um ramo: dá para aprender os dois, mas só um vale de cada vez; a troca é livre uma vez a cada Despertar
  { id:'ch_sol',   name:'Pacto do Sol',      txt:'Escolha: de dia toda a produção ×3', max:1, shape:'sun', color:'#ffe08a', req:'estelar', base:2e7, grow:1, choice:'prod', fx:[['day',3,'x']] },
  { id:'ch_lua',   name:'Pacto da Lua',      txt:'Escolha: à noite toda a produção ×3', max:1, shape:'moon', color:'#c9d4ff', req:'estelar', base:2e7, grow:1, choice:'prod', fx:[['night',3,'x']] },
  { id:'ch_forca', name:'Toque Colossal',    txt:'Escolha: toques ×3', max:1, shape:'hand', color:'#9ff3e6', req:'supernova', base:2e7, grow:1, choice:'caj', fx:[['click',3,'x']] },
  { id:'ch_ceu',   name:'Céu em Festa',      txt:'Escolha: cometas de mana rendem ×3 e aparecem 30% mais vezes', max:1, shape:'comet', color:'#ffd36a', req:'supernova', base:2e7, grow:1, choice:'caj', fx:[['comet',3,'x'],['cometF',1.3,'x']] },
  { id:'ch_atq',   name:'Ataque Total',      txt:'Escolha: dano da torre nas hordas ×3', max:1, shape:'sword', color:'#ff7a9c', req:'egide', base:2e7, grow:1, choice:'bat', fx:[['dmg',3,'x']] },
  { id:'ch_def',   name:'Defesa Total',      txt:'Escolha: escudo da torre ×3 e, na horda, recupera mais 2% por segundo', max:1, shape:'shield', color:'#bfe6ff', req:'egide', base:2e7, grow:1, choice:'bat', fx:[['wall',3,'x'],['regen',0.02,'a']] },
  { id:'ch_ouro',  name:'Herança Dourada',   txt:'Escolha: runas ganhas no Despertar ×1,5', max:1, shape:'gem', color:'#ffe08a', req:'ciclo', base:2e7, grow:1, choice:'run', fx:[['rune',1.5,'x']] },
  { id:'ch_sonho', name:'Mundo dos Sonhos',  txt:'Escolha: fora do jogo a torre junta o dobro e trabalha +8 horas', max:1, shape:'owl', color:'#c9b3ff', req:'ciclo', base:2e7, grow:1, choice:'run', fx:[['awayX',2,'x'],['awayH',8,'a']] },
  { id:'ch_saque', name:'Saque Real',        txt:'Escolha: Fragmentos dos inimigos ×3', max:1, shape:'bag', color:'#ff8ad0', req:'heranmarco', base:2e7, grow:1, choice:'auto', fx:[['loot',3,'x']] },
  { id:'ch_vila',  name:'Mestre da Vila',    txt:'Escolha: jardim, poço, pesca e expedições da raposa rendem ×2', max:1, shape:'sprout', color:'#8ad86a', req:'heranmarco', base:2e7, grow:1, choice:'auto', fx:[['garden',2,'x'],['well',2,'x'],['fish',2,'x'],['exp',2,'x']] },
  { id:'l_ch_cura',name:'Luz que Cura',      txt:'Escolha: na horda, o escudo recupera mais 2% por segundo', max:1, shape:'heart', color:'#fff1a8', req:'l_estrela', path:'luz', base:3e6, grow:1, choice:'luz', fx:[['regen',0.02,'a']] },
  { id:'l_ch_lanca',name:'Lança de Luz',     txt:'Escolha: chefes das hordas recebem dano ×2', max:1, shape:'sun', color:'#ffe08a', req:'l_estrela', path:'luz', base:3e6, grow:1, choice:'luz', fx:[['boss',2,'x']] },
  { id:'d_ch_fome',name:'Sombra Voraz',      txt:'Escolha: Fragmentos dos inimigos ×2', max:1, shape:'ghost', color:'#9f7bff', req:'d_vazio', path:'trevas', base:3e6, grow:1, choice:'trevas', fx:[['loot',2,'x']] },
  { id:'d_ch_vel', name:'Sombra Veloz',      txt:'Escolha: feitiços recarregam 15% mais rápido', max:1, shape:'swirl', color:'#c48cff', req:'d_vazio', path:'trevas', base:3e6, grow:1, choice:'trevas', fx:[['cd',1.18,'x']] },
  // Caminho da Aurora (só para quem escolheu a Aurora)
  { id:'l_halo',  name:'Halo Dourado',     txt:'Toda a produção +25% por nível', max:5, shape:'star', color:'#ffd36a', col:1, row:6, req:'raiz', path:'luz', base:20, grow:2.5 },
  { id:'l_cura',  name:'Mãos Curadoras',   txt:'Escudo +30% por nível e, na horda, recupera 0,5% por segundo por nível', max:4, shape:'gem', color:'#fff1a8', col:0, row:7, req:'l_halo', path:'luz', base:60, grow:3 },
  { id:'l_ben',   name:'Bênção Radiante',  txt:'A Bênção do Dia fica 25% mais forte por nível', max:4, shape:'spark', color:'#ffe08a', col:2, row:7, req:'l_halo', path:'luz', base:60, grow:3 },
  { id:'l_santo', name:'Santuário da Aurora', txt:'Toda a produção ×2', max:1, shape:'star', color:'#fff6c8', col:1, row:8, req:['l_cura', 'l_ben'], path:'luz', base:800, grow:1, big:true },
  // Caminho do Eclipse (só para quem escolheu o Eclipse)
  { id:'d_sombra',name:'Sombra Faminta',   txt:'Toques +40% por nível', max:5, shape:'ghost', color:'#c48cff', col:5, row:6, req:'raiz', path:'trevas', base:20, grow:2.5 },
  { id:'d_sangue',name:'Pacto de Sangue',  txt:'Dano da torre e dos toques nas hordas +30% por nível', max:4, shape:'flame', color:'#ff4f6d', col:4, row:7, req:'d_sombra', path:'trevas', base:60, grow:3 },
  { id:'d_alma',  name:'Almas Presas',     txt:'+20% de Fragmentos e cada inimigo derrotado rende 5 s de produção por nível', max:4, shape:'ghost', color:'#9f7bff', col:6, row:7, req:'d_sombra', path:'trevas', base:60, grow:3 },
  { id:'d_trono', name:'Trono do Eclipse', txt:'Toda a produção ×2', max:1, shape:'star', color:'#e0a0ff', col:5, row:8, req:['d_sangue', 'd_alma'], path:'trevas', base:800, grow:1, big:true },
];
const enchLvl = id => (S.ench && S.ench[id]) || 0;
// v272: efeitos dos nós com fx (somados uma vez e guardados até mudar a árvore)
const _ef = { o: null, k: '', m: {}, a: {} };
function enchFxCalc() {
  const k = (S.runeSpent || 0) + (S.chcV || 0) * 1e-6, mk = marco(); if (_ef.o === S.ench && _ef.k === k && _ef.p === S.path && _ef.mk === mk) return _ef;
  _ef.o = S.ench; _ef.k = k; _ef.p = S.path; _ef.mk = mk; _ef.m = {}; _ef.a = {};
  for (const e of ENCH) { if (!e.fx) continue; const l = enchOn(e.id); if (!l) continue;
    for (const [t, v, md] of e.fx) { if (md === 'a') _ef.a[t] = (_ef.a[t] || 0) + v * l; else _ef.m[t] = (_ef.m[t] || 1) * (md === 'x' ? v : 1 + v * l); } }
  // v273: bônus de ramo completo: cada anel em que o ramo inteiro está completo dá um prêmio do ramo
  _ef.brk = {}; for (const b of BR_BONUS) { const n = branchRings(b.id); _ef.brk[b.id] = n; if (!n) continue; for (const [t, v] of b.fx) _ef.m[t] = (_ef.m[t] || 1) * (1 + v * n); }
  return _ef;
}
const BR_BONUS = [
  { id: 'prod', fx: [['prod', 0.01]], t: 'toda a produção +1%' }, { id: 'caj', fx: [['click', 0.02]], t: 'toques +2%' }, { id: 'bat', fx: [['dmg', 0.1]], t: 'dano da torre +10%' },
  { id: 'run', fx: [['loot', 0.1]], t: 'Fragmentos dos inimigos +10%' }, { id: 'auto', fx: [['garden', 0.1], ['well', 0.1]], t: 'jardim e poço +10%' },
  { id: 'luz', fx: [['wall', 0.1]], t: 'escudo +10%' }, { id: 'trevas', fx: [['boss', 0.1]], t: 'chefes recebem +10% de dano' }];
const BR_ROOT = { lacos: 'prod', toque: 'caj', furia: 'bat', runico: 'run', autofam: 'auto', l_halo: 'luz', d_sombra: 'trevas' };
const enchBr = (() => { const m = {}; const f = id => { if (id in m) return m[id]; if (BR_ROOT[id]) return m[id] = BR_ROOT[id]; const e = ENCH.find(x => x.id === id), p = e && [].concat(e.req || [])[0]; return m[id] = p ? f(p) : ''; }; return f; })();
function branchRings(b) { // quantos anéis seguidos (do 1º em diante) o ramo tem completos; nós de escolha não contam
  if ((b === 'luz' || b === 'trevas') && S.path !== b) return 0; let n = 0;
  for (let r = 1; r <= marco(); r++) { const L = ENCH.filter(e => !e.choice && enchRing(e.id) === r && enchBr(e.id) === b); if (!L.length) continue; if (!L.every(e => enchLvl(e.id) >= e.max)) break; n++; }
  return n;
}
const efM = t => enchFxCalc().m[t] || 1, efA = t => enchFxCalc().a[t] || 0;
// v245 (pedido do Vander): para aprender um nó, o nó de antes tem que estar completo; por isso cada nível ficou um pouco mais barato
const enchGrow = e => e.grow > 1 ? 1 + (e.grow - 1) * 0.55 : 1;
const enchCostAt = (e, lv) => Math.ceil(e.base * Math.pow(enchGrow(e), lv));
const enchCost = e => enchCostAt(e, enchLvl(e.id));
const enchFull = id => { const e = ENCH.find(x => x.id === id); return !!e && enchLvl(id) >= e.max; };
const enchFree = () => Math.max(0, (S.runes || 0) - (S.runeSpent || 0)); // runas que ainda dá para gastar
// v238 (pedido do Vander): marcos. Cada anel da árvore é um marco; abrir o marco pede um total de runas ganhas (gastas ou não) e cada Despertar sobe no máximo 1 marco
// v247 (pedido do Vander): marcos de fim de jogo 7 a 10
/* v253: recalibrado no simulador (Marco 10 em ~260 h de jogo contínuo) */ const MARCO_NEED = [0, 0, 30, 3000, 40000, 300000, 1.5e6, 5e6, 1.5e7, 4e7, 1e8], MARCO_MAX = MARCO_NEED.length - 1;
const marco = () => Math.max(1, Math.min(MARCO_MAX, (S && S.marco) || 1));
// v249: cada marco aberto dá um prêmio para sempre (vale também para quem já tinha aberto)
const MARCO_PRIZE = [null, null,
  { k: 'click', v: 1.25, t: 'Toques +25%' }, { k: 'prod', v: 1.25, t: 'Toda a produção +25%' }, { k: 'rune', v: 1.1, t: 'Runas do Despertar +10%' },
  { k: 'loot', v: 1.25, t: 'Fragmentos dos inimigos +25%' }, { k: 'prod', v: 1.5, t: 'Toda a produção +50%' }, { k: 'dmg', v: 2, t: 'Dano da torre nas hordas ×2' },
  { k: 'rune', v: 1.25, t: 'Runas do Despertar +25%' }, { k: 'prod', v: 2, t: 'Toda a produção ×2' }, { k: 'prod', v: 3, t: 'Toda a produção ×3 e a árvore fica dourada' }];
const marcoMul = k => { let m = 1; for (let i = 2; i <= marco(); i++) if (MARCO_PRIZE[i] && MARCO_PRIZE[i].k === k) m *= MARCO_PRIZE[i].v; return m; };
const enchRing = (() => { const m = {}; const d = id => { if (id in m) return m[id]; const e = ENCH.find(x => x.id === id), p = e && [].concat(e.req || [])[0]; return m[id] = p ? d(p) + 1 : 0; }; return id => d(id); })();
const marcoReady = () => marco() < MARCO_MAX && (S.runes || 0) + awakeGain() >= MARCO_NEED[marco() + 1];
const enchOpen = e => (!e.path || S.path === e.path) && enchRing(e.id) <= marco() && (!e.req || [].concat(e.req).every(enchFull));
const enchOn = id => { const e = ENCH.find(x => x.id === id); if (!e || (e.path && S.path !== e.path)) return 0; if (e.choice && chcOf(e.choice) !== id) return 0; return enchLvl(id); };
// v273: escolhas (qual nó do par está valendo) e troca uma vez por Despertar
const chcOf = g => (S.chc && S.chc[g]) || null;
const chcCanSwap = g => !S.chcAw || S.chcAw[g] !== (S.awakenings || 0);
function chcSet(id) { const e = ENCH.find(x => x.id === id); if (!e || !e.choice || !enchLvl(id) || chcOf(e.choice) === id) return false; const had = !!chcOf(e.choice); if (had && !chcCanSwap(e.choice)) return false;
  S.chc = S.chc || {}; S.chcAw = S.chcAw || {}; S.chc[e.choice] = id; if (had) S.chcAw[e.choice] = S.awakenings || 0; S.chcV = (S.chcV || 0) + 1; _mc.v = -1; return true; } // nós de um caminho só valem nesse caminho
const treeMult = () => (1 + 0.1 * enchLvl('raiz')) * (1 + 0.15 * enchLvl('lacos')) * (enchLvl('coroa') ? 2 : 1) * (enchLvl('eterna') ? 2 : 1) * (1 + 0.25 * enchLvl('raizes')) * (enchLvl('primordial') ? 2 : 1) * (enchLvl('pedramarco') ? 1 + 0.1 * marco() : 1)
  * (1 + 0.2 * enchLvl('astral')) * (enchLvl('cosmos') ? 2 : 1) * (1 + 0.2 * enchLvl('estelar')) * (enchLvl('infinito') ? 3 : 1) * (enchLvl('coracmarco') ? 1 + 0.25 * marco() : 1) * marcoMul('prod') * ceuMul('prod') // v247, v249, v291
  * (enchLvl('coro') ? 1 + 0.01 * enchLvl('coro') * Math.min(6, Math.floor(famTotal() / 200)) : 1) * (1 + 0.1 * enchLvl('galaxia')) * efM('prod'); // v260, v272
const runePct = () => 5 + enchLvl('runico') + enchLvl('runamestra') + 2 * enchLvl('runaprimeva');
// v253: runas que contam no bônus (todas; o freio da bola de neve agora está em runesFor)
const runeEffOf = r => r;
const runeEff = () => runeEffOf(S.runes || 0);
const runeMult = () => 1 + runePct() / 100 * runeEff();
const runeDmg = () => Math.sqrt(runeMult()); // v253: as runas também fortalecem a torre nas hordas (raiz do bônus de produção)
// Bênção do Dia: cada dia da semana (relógio do aparelho) tem um bônus; fim de semana é o Festival das Runas
const BLESS = [
  { name:'Festival das Runas', txt:'toda a produção ×2', kind:'prod', v:2 },        // domingo
  { name:'Lua das Faíscas', txt:'toques ×3', kind:'click', v:3 },                   // segunda
  { name:'Dia da Forja', txt:'dano da torre ×2 nas hordas', kind:'dmg', v:2 },      // terça
  { name:'Céu Aberto', txt:'cometas 50% mais frequentes', kind:'comet', v:1.5 },    // quarta
  { name:'Saque Farto', txt:'+50% de Fragmentos dos inimigos', kind:'loot', v:1.5 },// quinta
  { name:'Coro dos Familiares', txt:'familiares produzem ×1,5', kind:'prod', v:1.5 },// sexta
  { name:'Festival das Runas', txt:'toda a produção ×2', kind:'prod', v:2 },        // sábado
];
const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
let blessDay = new Date().getDay(), blessForce = null; // blessForce: só para testes
const blessMul = kind => { const b = BLESS[blessDay]; return b.kind === kind ? 1 + (b.v - 1) * (1 + 0.25 * enchOn('l_ben')) : 1; }; // Bênção Radiante (Aurora)
function renderBless() { const b = BLESS[blessDay]; $('blessChip').textContent = `✦ ${b.name}`; $('blessChip').title = `Bênção de hoje: ${b.txt}`; }
// Conquistas: cada uma dá +2% de produção para sempre
const famTotal = () => Object.values(S.gens).reduce((a, b) => a + b, 0);
const PET_ST = [
  { lv: 0,  name: 'Ovo Rúnico',       sc: 0.85, tails: 0, fur: '#efe6cf', txt: '' },
  { lv: 3,  name: 'Filhote de Raposa', sc: 0.8,  tails: 1, fur: '#f08a3a', txt: 'Faro de Mana: de tempos em tempos acha uma bolha de mana. Toque nela para pegar.' },
  { lv: 10, name: 'Raposa Jovem',     sc: 0.98, tails: 2, fur: '#ee7330', txt: 'Pega os cometas que você deixar escapar (metade do prêmio).' },
  { lv: 25, name: 'Raposa Rúnica',    sc: 1.15, tails: 4, fur: '#e2582a', txt: 'Luta nas hordas: lança fogo-raposa no inimigo mais perto do escudo.' },
  { lv: 50, name: 'Raposa Anciã',     sc: 1.32, tails: 6, fur: '#9fb6e8', txt: 'Guarda a torre enquanto você está fora: +25% do que os familiares juntam.' },
  { lv: 80, name: 'Raposa Celestial', sc: 1.48, tails: 9, fur: '#ffdf9a', txt: 'Toda a produção ×2.' },
];
const PET = { MAXLV: 100, MEALS: 5, MEAL_MS: 30 * 60000, PET_CD: 15000, orb: false, next: Date.now() + 90000, fire: 0, hop: 0, happy: 0, evo: 0, wob: 0, tt: 2, tgt: null, shown: -1, fx: null, pos: null, yaw: 0 };
const petLvOf = s => Math.min(PET.MAXLV, Math.floor(Math.sqrt(((s.pet && s.pet.xp) || 0) / 25)));
const petLv = () => petLvOf(S);
const petNextXp = l => 25 * (l + 1) * (l + 1);
const petStageOf = l => { let s = 0; PET_ST.forEach((p, i) => { if (l >= p.lv) s = i; }); return s; };
const petStage = () => petStageOf(petLv());
const petProdMult = () => (1 + 0.01 * petLv()) * (petStage() >= 5 ? 2 : 1);
const petClickMult = () => 1 + 0.02 * petLv();
// v144: Expedições da raposa: ela sai por um tempo (conta mesmo com o jogo fechado) e volta com mana, xp e outros achados
const EXPS = [
  { id: 'bosque', name: 'Bosque dos Cogumelos', min: 15,  lv: 3,  icon: 'flame', txt: '10 minutos de produção e xp' },
  { id: 'ruinas', name: 'Ruínas Esquecidas',    min: 60,  lv: 10, icon: 'golem', txt: '30 minutos de produção, Fragmentos e xp' },
  { id: 'picos',  name: 'Picos Nevados',        min: 240, lv: 25, icon: 'star',  txt: '2 horas de produção, muitos Fragmentos e muito xp' },
  { id: 'lago',   name: 'Lago das Estrelas',    min: 480, lv: 50, icon: 'gem',   txt: '4 horas de produção, Runas Ancestrais e xp enorme' },
];
// v145: Constelações: de tempos em tempos estrelas aparecem no céu; toque nelas na ordem para desenhar a figura
const CONSTS = [
  { id: 'cajado',   name: 'O Cajado',    p: [[0.5, 1], [0.5, 0.62], [0.5, 0.3], [0.32, 0.14], [0.5, 0], [0.68, 0.14]] },
  { id: 'coroa',    name: 'A Coroa',     p: [[0, 0.85], [0.12, 0.2], [0.32, 0.6], [0.5, 0], [0.68, 0.6], [0.88, 0.2], [1, 0.85]] },
  { id: 'raposa',   name: 'A Raposa',    p: [[0, 0.62], [0.14, 0.12], [0.3, 0.5], [0.62, 0.56], [0.86, 0.3], [1, 0]] },
  { id: 'dragao',   name: 'O Dragão',    p: [[0, 0.5], [0.2, 0.15], [0.4, 0.62], [0.6, 0.15], [0.8, 0.62], [1, 0.3]] },
  { id: 'torre',    name: 'A Torre',     p: [[0.28, 1], [0.28, 0.42], [0.5, 0.06], [0.72, 0.42], [0.72, 1]] },
  { id: 'cristal',  name: 'O Cristal',   p: [[0.5, 0], [0.86, 0.45], [0.5, 1], [0.14, 0.45]], close: true },
  { id: 'coruja',   name: 'A Coruja',    p: [[0.18, 0], [0.34, 0.32], [0.5, 0.16], [0.66, 0.32], [0.82, 0], [0.5, 0.95]], close: true },
  { id: 'escudo',   name: 'O Escudo',    p: [[0.1, 0.1], [0.5, 0], [0.9, 0.1], [0.8, 0.62], [0.5, 1], [0.2, 0.62]], close: true },
  { id: 'ampulheta',name: 'A Ampulheta', p: [[0.1, 0], [0.9, 0], [0.1, 1], [0.9, 1]], close: true },
];
const constFound = s => Object.keys((s || S).consts || {}).length;
const constMult = () => 1 + 0.02 * constFound() * efM('const');
// v146: Clima: sol → nublado → chuva → arco-íris → sol (de dia). Chuva: familiares +10%; arco-íris: +25%
const WX = { st: 'sol', left: 150, k: 0, rb: 0, cl: 0, rain: null, bow: null };
const WX_DUR = { sol: [150, 260], nublado: [50, 80], chuva: [60, 100], arcoiris: [60, 60], neve: [110, 160] }, WX_NEXT = { sol: 'nublado', nublado: 'chuva', chuva: 'arcoiris', arcoiris: 'sol', neve: 'sol' };
const WX_NAME = { sol: '', nublado: 'Nublado', chuva: 'Chuva', arcoiris: 'Arco-íris', neve: 'Neve' };
// v153: no inverno do jogo (dezembro e janeiro) as nuvens trazem neve em vez de chuva
const isWinter = () => { const m = new Date().getMonth(); return m === 11 || m === 0; };
const SNOW = { k: { value: 0 }, fall: 0, pts: null, man: null, mk: 0, gift: false, hop: 0, built: false };
const weatherMult = () => (WX.st === 'chuva' ? 1.1 : WX.st === 'arcoiris' ? 1.25 : WX.st === 'neve' ? 1.15 : 1);
const petMax = () => 5 + (has('ninho') ? 2 : 0), expSpeed = () => has('mochila') ? 0.75 : 1, cstGap = () => has('luneta') ? 0.5 : 1;
const petAway = () => !!(S.pet && S.pet.exp);
const petAwayMult = () => petStage() >= 4 ? 1.25 + upAdd('paway') : 1;
// v141: Guarda-roupa — mantos do arquimago e pelagens da raposa (só visual); liberados por metas e ficam para sempre
const SKINS = {
  mage: [
    { id: 'classico',  name: 'Arquimago Azul',     c: ['#2a3cb0', '#1d2878', '#121a4a', '#f2c45a'] },
    { id: 'rubi',      name: 'Manto Rubi',         c: ['#a32c40', '#7f1f31', '#5c1626', '#f2c45a'], req: s => (s.awakenings || 0) >= 1, rt: 'Faça 1 Despertar' },
    { id: 'druida',    name: 'Druida Esmeralda',   c: ['#2f7f4c', '#24623b', '#1a4a2c', '#e3cf86'], req: s => (s.afinidade || 0) >= 10000, rt: 'Chegue ao nível 10 da Afinidade do Cajado' },
    { id: 'fervor',    name: 'Manto do Fervor',    c: ['#c8461c', '#9c3414', '#71240d', '#ffc15a'], req: s => (s.erupcoes || 0) >= 25, rt: 'Provoque 25 Erupções do Cajado' },
    { id: 'meianoite', name: 'Mago da Meia-Noite', c: ['#2a2f4a', '#1c2036', '#121526', '#9fd8ff'], req: s => (s.bestWave || 0) >= 20, rt: 'Vença a horda 20' },
    { id: 'aurora',    name: 'Manto da Aurora',    c: ['#efe2bd', '#d9c58f', '#c9a85c', '#ffd36a'], req: s => s.path === 'luz', rt: 'Siga o caminho da Aurora' },
    { id: 'eclipse',   name: 'Manto do Eclipse',   c: ['#4d2c80', '#3b1f66', '#2a154f', '#c48cff'], req: s => s.path === 'trevas', rt: 'Siga o caminho do Eclipse' },
    { id: 'estelar',   name: 'Manto Estelar',      c: ['#18285e', '#101c48', '#0b1436', '#fff1a8'], req: s => Object.values(s.ach || {}).filter(Boolean).length >= 60, rt: 'Ganhe 60 conquistas' },
    { id: 'mestre',    name: 'Grão-Mestre',        c: ['#f4f4f8', '#d8d8e6', '#9a3040', '#f2c45a'], req: s => (s.awakenings || 0) >= 10, rt: 'Faça 10 Despertares' },
    // v286: mantos das festas do ano (o enfeite do manto vem de FESTA_ARTE)
    { id: 'foliao',    name: 'Manto Folião',       c: ['#7a2fd8', '#4a1a94', '#12a04e', '#ffd23a'], fest: 'carnaval', req: s => festaMax(s, 'carnaval') >= 30, rt: 'Carnaval: pegue 30 máscaras' },
    { id: 'primavera', name: 'Manto Primavera',    c: ['#ff9ccb', '#e070a8', '#fff2cc', '#8fd6a0'], fest: 'pascoa', req: s => festaMax(s, 'pascoa') >= 30, rt: 'Páscoa: ache 30 ovos' },
    { id: 'arraial',   name: 'Manto Arraial',      c: ['#d8302f', '#8a1f24', '#2f6ab0', '#ffd23a'], fest: 'saojoao', req: s => festaMax(s, 'saojoao') >= 15, rt: 'São João: solte 15 balões' },
    { id: 'abobora',   name: 'Manto Bruxo Abóbora', c: ['#4a3486', '#1c1236', '#f07a1c', '#ff9a2a'], fest: 'bruxas', req: s => festaMax(s, 'bruxas') >= 30, rt: 'Dia das Bruxas: pegue 30 doces' },
    { id: 'velhinho',  name: 'Manto Bom Velhinho', c: ['#d0202c', '#8f1420', '#1f7a3c', '#f4c95a'], fest: 'natal', req: s => festaMax(s, 'natal') >= 30, rt: 'Natal: pendure 30 bolas' },
    { id: 'alvorada',  name: 'Manto da Alvorada',  c: ['#f4f0ff', '#cdbcf2', '#6a3fc0', '#ffd36a'], fest: 'alvorada', req: s => ((s.reino && s.reino.fort) || 0) >= 5, rt: 'Vença a Fortaleza Sombria' },
    { id: 'provas',    name: 'Manto das Provações', c: ['#3b3f58', '#262a40', '#8f2a30', '#ff9a4a'], fest: 'provas', req: s => desN(s) >= DES.length, rt: 'Vença os seis Desafios do Despertar' }, // v289
    { id: 'aldren',    name: 'Manto de Aldren',   c: ['#4a5470', '#343c54', '#8a2230', '#c9d0e2'], req: s => histLidas(s) >= HIST_PG.length, rt: 'Leia o livro inteiro da História da Torre' }, // v296
    { id: 'celeste',   name: 'Manto Celeste',     c: ['#1f2f86', '#121c56', '#3a1f6e', '#ffe08a'], fest: 'celeste', req: s => ceuN(s) >= CEU_FIM, rt: 'Acenda as 12 estrelas do Céu do Arquimago' }, // v291
  ],
  hat: [
    { id: 'none',     name: 'Sem acessório',     col: ['#3a4060'] },
    { id: 'laco',     name: 'Laço de Fita',      col: ['#ff7aa8', '#ffd6e6'], req: s => ((s.pet && s.pet.fed) || 0) >= 10, rt: 'Alimente a raposa 10 vezes' },
    { id: 'gorro',    name: 'Gorro de Inverno',  col: ['#d83a3a', '#ffffff'], req: s => (s.snowmen || 0) >= 1 || new Date().getMonth() === 11, rt: 'Em dezembro, ou ganhe o presente de um boneco de neve' },
    { id: 'flores',   name: 'Coroa de Flores',   col: ['#ff9ccf', '#ffe066', '#5fc05a'], req: s => ((s.garden && s.garden.harv) || 0) >= 20, rt: 'Colha 20 plantas do jardim' },
    { id: 'cachecol', name: 'Cachecol Listrado', col: ['#3a8adf', '#ffffff'], req: s => Object.values(s.fish || {}).reduce((a, b) => a + b, 0) >= 20, rt: 'Pesque 20 peixes' },
    { id: 'chapeu',   name: 'Chapéu de Aprendiz', col: ['#5a4ed8', '#ffd36a'], req: s => petLvOf(s) >= 25, rt: 'Leve a raposa ao nível 25' },
    { id: 'coroa',    name: 'Coroa Real',        col: ['#f2c45a', '#e0404a'], req: s => (s.bestWave || 0) >= 25 || (s.awakenings || 0) >= 3, rt: 'Vença a horda 25 ou faça 3 Despertares' },
    { id: 'penas',    name: 'Tiara de Penas',    col: ['#ffd23a', '#2fbf5a', '#ff4f9a'], fest: 'carnaval', req: s => festaMax(s, 'carnaval') >= 15, rt: 'Carnaval: pegue 15 máscaras' },
    { id: 'coelho',   name: 'Orelhas de Coelho', col: ['#ffffff', '#ff9ccb'], fest: 'pascoa', req: s => festaMax(s, 'pascoa') >= 15, rt: 'Páscoa: ache 15 ovos' },
    { id: 'palha',    name: 'Chapéu de Palha',   col: ['#efcf74', '#d8343a'], fest: 'saojoao', req: s => festaMax(s, 'saojoao') >= 8, rt: 'São João: solte 8 balões' },
    { id: 'morcego',  name: 'Abóbora e Asas',    col: ['#f08a28', '#7a4ad0'], fest: 'bruxas', req: s => festaMax(s, 'bruxas') >= 15, rt: 'Dia das Bruxas: pegue 15 doces' },
    { id: 'rena',     name: 'Chifres de Rena',   col: ['#7a4a2a', '#ff2a3a'], fest: 'natal', req: s => festaMax(s, 'natal') >= 15, rt: 'Natal: pendure 15 bolas' },
    { id: 'alvorada', name: 'Coroa da Alvorada', col: ['#ffd36a', '#a06af0'], fest: 'alvorada', req: s => ((s.reino && s.reino.fort) || 0) >= 5, rt: 'Vença a Fortaleza Sombria' },
  ],
  pet: [
    { id: 'natural', name: 'Pelagem Natural', c: null },
    { id: 'neve',    name: 'Raposa da Neve',   c: { fur: '#e9efff', cream: '#ffffff', dark: '#3e4c7a', sock: '#8a9ac8', glow: '#9fd8ff' }, req: s => (s.bestWave || 0) >= 10, rt: 'Vença a horda 10' },
    { id: 'cristal', name: 'Raposa de Cristal', c: { fur: '#6fd8c8', cream: '#e0fff8', dark: '#1e5a5a', sock: '#2f8f80', glow: '#ffffff' }, req: s => ((s.pet && s.pet.fed) || 0) >= 30, rt: 'Alimente a raposa 30 vezes' },
    { id: 'brasa',   name: 'Raposa de Brasa',  c: { fur: '#ff5a2a', cream: '#ffd36a', dark: '#4a1206', sock: '#7a220c', glow: '#ffb347' }, req: s => (s.erupcoes || 0) >= 50, rt: 'Provoque 50 Erupções do Cajado' },
    { id: 'sombra',  name: 'Raposa Sombria',   c: { fur: '#3c3454', cream: '#8f7fb8', dark: '#120e1c', sock: '#241e34', glow: '#c48cff' }, req: s => (s.kills || 0) >= 2000, rt: 'Derrote 2.000 inimigos' },
    { id: 'flor',    name: 'Raposa Cerejeira', c: { fur: '#ff9ccf', cream: '#fff1fa', dark: '#6a2a5a', sock: '#b05a90', glow: '#ffd6ee' }, req: s => ((s.pet && s.pet.finds) || 0) >= 40, rt: 'Pegue 40 bolhas de mana da raposa' },
    { id: 'dourada', name: 'Raposa Dourada',   c: { fur: '#f2c45a', cream: '#fff4cf', dark: '#6a4a10', sock: '#a8782a', glow: '#fff1a8' }, req: s => petLvOf(s) >= 50, rt: 'Leve a raposa ao nível 50' },
    { id: 'provas',  name: 'Raposa das Provações', c: { fur: '#5a6288', cream: '#e6ebff', dark: '#1a1e30', sock: '#8f2a30', glow: '#ff7a4a' }, req: s => desN(s) >= DES.length, rt: 'Vença os seis Desafios do Despertar' }, // v289
    { id: 'celeste', name: 'Raposa Celeste',   c: { fur: '#3a4fc0', cream: '#fff1c0', dark: '#141c4e', sock: '#7a4fd0', glow: '#ffe08a' }, req: s => ceuN(s) >= 6, rt: 'Acenda 6 estrelas do Céu do Arquimago' }, // v291
  ],
};
const ACHS = [
  ['toq1', 'Dedo Curioso', '100 toques numa torre', s => s.totalClicks >= 100],
  ['toq2', 'Mão Incansável', '2.000 toques numa torre', s => s.totalClicks >= 2000],
  ['toq3', 'Pulso de Ferro', '20.000 toques numa torre', s => s.totalClicks >= 20000],
  ['fam1', 'Primeiro Chamado', '10 familiares', s => famTotal() >= 10],
  ['fam2', 'Pequeno Bando', '100 familiares', s => famTotal() >= 100],
  ['fam3', 'Legião Arcana', '500 familiares', s => famTotal() >= 500],
  ['fam4', 'Exército Encantado', '1.500 familiares', s => famTotal() >= 1500],
  ['fenix', 'Das Cinzas', 'Invoque uma Fênix', s => (s.gens.fenix || 0) > 0],
  ['ent', 'Raízes Antigas', 'Invoque um Ent Ancião', s => (s.gens.ent || 0) > 0],
  ['tita', 'Pedra Viva', 'Invoque um Titã de Runas', s => (s.gens.tita || 0) > 0],
  ['kraken', 'Do Fundo do Poço', 'Invoque um Kraken do Poço', s => (s.gens.kraken || 0) > 0],
  ['dragao', 'Asas Antigas', 'Invoque um Dragão Ancestral', s => (s.gens.dragao || 0) > 0],
  ['man1', 'Milionário', '1 milhão de mana em todas as eras', s => s.allTimeMana >= 1e6],
  ['man2', 'Trilionário', '1 trilhão de mana em todas as eras', s => s.allTimeMana >= 1e12],
  ['man3', 'Mar de Mana', '1 quintilhão de mana em todas as eras', s => s.allTimeMana >= 1e18],
  ['man4', 'Oceano Astral', '1 septilhão de mana em todas as eras', s => s.allTimeMana >= 1e24],
  ['man5', 'Além das Estrelas', '1 nonilhão de mana em todas as eras', s => s.allTimeMana >= 1e30],
  ['com1', 'Olhos no Céu', 'Pegue 10 cometas', s => s.cometsCaught >= 10],
  ['com2', 'Caçador de Cometas', 'Pegue 75 cometas', s => s.cometsCaught >= 75],
  ['com3', 'Mestre dos Astros', 'Pegue 300 cometas', s => s.cometsCaught >= 300],
  ['kil1', 'Guardião', 'Derrote 100 inimigos', s => s.kills >= 100],
  ['kil2', 'Sentinela', 'Derrote 2.000 inimigos', s => s.kills >= 2000],
  ['kil3', 'Muralha Viva', 'Derrote 20.000 inimigos', s => s.kills >= 20000],
  ['tro1', 'Quebra-Pedras', 'Derrote 50 Trolls de Pedra', s => (s.trolls || 0) >= 50],
  ['gos1', 'Pegajoso', 'Derrote 50 Gosmas Arcanas', s => (s.gosmas || 0) >= 50],
  ['tro2', 'Britadeira Arcana', 'Derrote 500 Trolls de Pedra', s => (s.trolls || 0) >= 500],
  ['cmb1', 'Dedos Velozes', 'Chegue ao combo de toques ×2 (50 toques seguidos)', s => (s.bestCombo || 0) >= 50],
  ['cmb2', 'Mãos de Relâmpago', 'Chegue ao combo de toques ×3 (100 toques seguidos)', s => (s.bestCombo || 0) >= 100],
  ['lic1', 'Exorcista', 'Derrote o Lich da Névoa Eterna', s => (s.lichs || 0) >= 1],
  ['lic2', 'Caçador de Lichs', 'Derrote o Lich da Névoa Eterna 10 vezes', s => (s.lichs || 0) >= 10],
  ['hor1', 'Noite Longa', 'Vença a horda 10', s => s.bestWave >= 10],
  ['hor2', 'Lua de Sangue', 'Vença a horda 25', s => s.bestWave >= 25],
  ['hor3', 'Fim das Trevas', 'Vença a horda 50', s => s.bestWave >= 50],
  ['awk1', 'Despertado', 'Desperte a torre', s => s.awakenings >= 1],
  ['awk2', 'Ciclo das Eras', 'Desperte 5 vezes', s => s.awakenings >= 5],
  ['awk3', 'Eterno Retorno', 'Desperte 20 vezes', s => s.awakenings >= 20],
  ['mer1', 'Bom Freguês', 'Compre 5 ofertas do mercador', s => (s.merBought || 0) >= 5],
  ['mer2', 'Sócio do Mercador', 'Compre 30 ofertas do mercador', s => (s.merBought || 0) >= 30],
  ['chu', 'Dança da Chuva', 'Veja 10 Chuvas de Mana', s => (s.rains || 0) >= 10],
  ['dia1', 'Rotina Mágica', 'Complete as tarefas de um dia', s => (s.dailySets || 0) >= 1],
  ['dia2', 'Semana de Estudos', 'Complete as tarefas de 7 dias', s => (s.dailySets || 0) >= 7],
  ['rel1', 'Colecionador', '5 relíquias diferentes', s => Object.keys(s.relics).filter(k => s.relics[k] > 0).length >= 5],
  ['rel2', 'Museu Arcano', 'Todas as relíquias', s => RELICS.every(r => (s.relics[r.id] || 0) > 0)],
  // rodada 48
  ['toq4', 'Toque Lendário', '200.000 toques numa torre', s => s.totalClicks >= 200000],
  ['ond1', 'Maré Rúnica', 'Solte 10 Ondas do Cajado', s => (s.waves || 0) >= 10],
  ['ond2', 'Tsunami Arcano', 'Solte 200 Ondas do Cajado', s => (s.waves || 0) >= 200],
  ['pth1', 'Escolha do Arquimago', 'Escolha o caminho da Aurora ou do Eclipse', s => !!s.path],
  ['arv1', 'Jardineiro Rúnico', 'Tenha 15 nós da Árvore Rúnica', s => Object.values(s.ench || {}).filter(v => v > 0).length >= 15],
  ['fam5', 'Mil Vozes', 'Tenha 1.000 de um mesmo familiar', s => Object.values(s.gens || {}).some(v => v >= 1000)],
  ['man6', 'Infinito Arcano', '1 quatuordecilhão de mana em todas as eras', s => s.allTimeMana >= 1e45],
  ['hor4', 'Alvorada Eterna', 'Vença a horda 100', s => s.bestWave >= 100],
  ['sin1', 'Primeiro Acorde', 'Faça uma Sinfonia Arcana', s => (s.sinfonias || 0) >= 1], // v96
  ['sin2', 'Maestro do Cajado', 'Faça 50 Sinfonias Arcanas', s => (s.sinfonias || 0) >= 50],
  ['sin3', 'Orquestra Celeste', 'Faça 500 Sinfonias Arcanas', s => (s.sinfonias || 0) >= 500],
  ['ven1', 'Senhor dos Ventos', 'Deixe o Vendaval Arcano no nível 10', s => ((s.spells && s.spells.vento) || 0) >= 10],
  ['vig1', 'Olhos Sempre Abertos', 'Deixe a Vigília do Cajado no nível máximo', s => ((s.ench && s.ench.vigilia) || 0) >= 3],
  ['car1', 'Mão Paciente', 'Solte a carga do Cajado em Repouso', s => (s.cargas || 0) >= 1],
  ['car2', 'Gema Cheia', 'Solte 100 cargas do Cajado em Repouso', s => (s.cargas || 0) >= 100],
  ['car3', 'Silêncio que Rende', 'Solte 1.000 cargas do Cajado em Repouso', s => (s.cargas || 0) >= 1000],
  ['rit1', 'Primeira Batida', 'Toque no cristal no compasso da gema', s => (s.compassos || 0) >= 1],
  ['rit2', 'Mão Ritmada', 'Acerte 250 toques no compasso', s => (s.compassos || 0) >= 250],
  ['rit3', 'Maestro do Cajado', 'Acerte 2.500 toques no compasso', s => (s.compassos || 0) >= 2500],
  ['raj1', 'Primeira Rajada', 'Solte uma Rajada Rúnica (100 toques no cristal)', s => (s.rajadas || 0) >= 1],
  ['raj2', 'Dedos de Trovão', 'Solte 50 Rajadas Rúnicas', s => (s.rajadas || 0) >= 50],
  ['raj3', 'Tempestade de Toques', 'Solte 500 Rajadas Rúnicas', s => (s.rajadas || 0) >= 500],
  ['ser1', 'Três Noites Seguras', 'Vença 3 hordas seguidas sem o escudo cair', s => (s.serie || 0) >= 3],
  ['ser2', 'Muralha Invicta', 'Vença 10 hordas seguidas sem o escudo cair', s => (s.serie || 0) >= 10],
  ['ser3', 'Lenda da Torre', 'Vença 25 hordas seguidas sem o escudo cair', s => (s.serie || 0) >= 25],
  ['afi1', 'Mão Firme', 'Chegue ao nível 5 da Afinidade do Cajado', s => (s.afinidade || 0) >= 2500],
  ['afi2', 'Cajado Companheiro', 'Chegue ao nível 20 da Afinidade do Cajado', s => (s.afinidade || 0) >= 40000],
  ['afi3', 'Um Só com o Cajado', 'Chegue ao nível 50 da Afinidade do Cajado', s => (s.afinidade || 0) >= 250000],
  ['tra1', 'Comporta Aberta', 'Libere 1 Transbordo do Cajado', s => (s.transbordos || 0) >= 1],
  ['tra2', 'Mãos Ligeiras', 'Libere 25 Transbordos do Cajado', s => (s.transbordos || 0) >= 25],
  ['tra3', 'Senhor das Cheias', 'Libere 150 Transbordos do Cajado', s => (s.transbordos || 0) >= 150],
  ['cen1', 'Faísca de Sorte', 'Solte 1 Centelha Rara', s => (s.centelhas || 0) >= 1],
  ['cen2', 'Mão Abençoada', 'Solte 100 Centelhas Raras', s => (s.centelhas || 0) >= 100],
  ['cen3', 'Chuva de Centelhas', 'Solte 1.000 Centelhas Raras', s => (s.centelhas || 0) >= 1000],
  ['foc1', 'Mente Quieta', 'Fique 5 minutos seguidos em Concentração Arcana', s => (s.focoMax || 0) >= 5],
  ['foc2', 'Olhar Fixo', 'Fique 15 minutos seguidos em Concentração Arcana', s => (s.focoMax || 0) >= 15],
  ['foc3', 'Transe do Arquimago', 'Chegue à Concentração Arcana máxima (30 minutos)', s => (s.focoMax || 0) >= 30],
  ['eru1', 'Cajado em Brasa', 'Provoque 1 Erupção do Cajado', s => (s.erupcoes || 0) >= 1],
  ['eru2', 'Mãos de Fogo', 'Provoque 25 Erupções do Cajado', s => (s.erupcoes || 0) >= 25],
  ['eru3', 'Coração de Vulcão', 'Provoque 250 Erupções do Cajado', s => (s.erupcoes || 0) >= 250],
  ['pet1', 'Casca Quebrada', 'Choque o Ovo Rúnico', s => petLvOf(s) >= 3],
  ['pet2', 'Fogo-Raposa', 'Leve sua raposa até Raposa Rúnica (nível 25)', s => petLvOf(s) >= 25],
  ['pet3', 'Nove Caudas', 'Leve sua raposa até Raposa Celestial (nível 80)', s => petLvOf(s) >= 80],
  ['pet4', 'Exploradora', 'Mande a raposa em 10 expedições', s => ((s.pet && s.pet.trips) || 0) >= 10],
  ['cst1', 'Olhos no Céu', 'Desenhe sua primeira constelação', s => (s.constTotal || 0) >= 1],
  ['cst2', 'Atlas Completo', 'Descubra as 9 constelações', s => constFound(s) >= 9],
  ['cst3', 'Astrônomo da Torre', 'Desenhe 150 constelações', s => (s.constTotal || 0) >= 150],
  ['wx2', 'Amigo Gelado', 'Ganhe o presente de um boneco de neve', s => (s.snowmen || 0) >= 1],
  ['wx1', 'Depois da Tempestade', 'Veja um arco-íris sobre a torre', s => (s.rainbows || 0) >= 1],
  ['gif1', 'Freguês da Torre', 'Abra presentes em 7 dias seguidos', s => ((s.gift && s.gift.best) || 0) >= 7],
  ['bes1', 'Caçador da Névoa', 'Enfrente todas as criaturas do Bestiário', s => FOES.every(f => (s.best || {})[f.id] > 0)],
  ['bes2', 'Mestre do Bestiário', 'Junte 30 estrelas no Bestiário', s => FOES.reduce((t, f) => t + bestStars(f, s), 0) >= 30],
  ['gar1', 'Mão Verde', 'Colha sua primeira planta do jardim', s => ((s.garden && s.garden.harv) || 0) >= 1],
  ['gar2', 'Jardineiro Arcano', 'Colha 100 plantas', s => ((s.garden && s.garden.harv) || 0) >= 100],
  ['gar3', 'Flor da Meia-Noite', 'Colha um Lírio-lunar', s => ((s.garden && s.garden.kinds && s.garden.kinds.lirio) || 0) >= 1],
  ['fis1', 'Primeira Fisgada', 'Pesque um peixe no lago', s => Object.values(s.fish || {}).reduce((a, b) => a + b, 0) >= 1],
  ['fis2', 'Pescador de Estrelas', 'Pesque um Peixe-estrela', s => ((s.fish || {}).estrela || 0) >= 1],
  ['fis3', 'Mestre do Lago', 'Pesque 150 peixes', s => Object.values(s.fish || {}).reduce((a, b) => a + b, 0) >= 150],
  ['wel1', 'Moeda da Sorte', 'Jogue uma moeda no Poço dos Desejos', s => ((s.well && s.well.n) || 0) >= 1],
  ['wel2', 'Freguês do Poço', 'Jogue 50 moedas no poço', s => ((s.well && s.well.n) || 0) >= 50],
  ['wel3', 'Desejo Realizado', 'Tenha um desejo realizado no poço', s => ((s.well && s.well.wish) || 0) >= 1],
  ['blo1', 'Sob a Lua Vermelha', 'Vença uma horda de Lua de Sangue', s => (s.bloodWins || 0) >= 1],
  ['blo2', 'Caçador da Lua de Sangue', 'Vença 10 hordas de Lua de Sangue', s => (s.bloodWins || 0) >= 10],
  ['vag1', 'Luz na Palma', 'Pegue um vagalume à noite', s => (s.flies || 0) >= 1],
  ['vag2', 'Pote Cheio', 'Encha um pote de vagalumes numa noite', s => (s.jars || 0) >= 1],
  ['vag3', 'Guardião das Luzinhas', 'Pegue 500 vagalumes', s => (s.flies || 0) >= 500],
  ['tem1', 'Para-raios Vivo', 'Guarde a energia de um raio no cajado', s => (s.bolts || 0) >= 1],
  ['tem2', 'Filho da Tempestade', 'Guarde 25 raios no cajado', s => (s.bolts || 0) >= 25],
  ['tem3', 'Senhor dos Trovões', 'Guarde 150 raios no cajado', s => (s.bolts || 0) >= 150],
  ['nat1', 'Espírito Natalino', 'Pendure uma bola na árvore de Natal', s => (s.xmasTotal || 0) >= 1],
  ['nat2', 'Estrela no Topo', 'Complete a árvore de Natal com 30 bolas', s => ((s.xmas && s.xmas.orn) || 0) >= 30],
  ['bau1', 'Caçador de Tesouros', 'Abra um baú encantado', s => ((s.chests && s.chests.n) || 0) >= 1],
  ['bau2', 'Arrombador Arcano', 'Abra 50 baús', s => ((s.chests && s.chests.n) || 0) >= 50],
  ['bau3', 'Sorte Dourada', 'Abra um Baú de Ouro', s => ((s.chests && s.chests.gold) || 0) >= 1],
  ['con1', 'A Serviço do Conselho', 'Cumpra um Contrato do Conselho', s => ((s.contr && s.contr.done) || 0) >= 1],
  ['con2', 'Mago de Confiança', 'Cumpra 10 Contratos do Conselho', s => ((s.contr && s.contr.done) || 0) >= 10],
  ['con3', 'Cadeira no Conselho', 'Cumpra 50 Contratos do Conselho', s => ((s.contr && s.contr.done) || 0) >= 50],
  ['eco1', 'Primeiro Eco', 'Complete um Eco Rúnico', s => (s.ecos || 0) >= 1],
  ['eco2', 'Memória de Runas', 'Complete 25 Ecos Rúnicos', s => (s.ecos || 0) >= 25],
  ['eco3', 'Eco Perfeito', 'Complete um Eco Rúnico de 6 runas', s => (s.ecoBest || 0) >= 6],
  ['for1', 'Primeira Forja', 'Forje o cajado pela primeira vez', s => (s.forja || 0) >= 1],
  ['for2', 'Cajado de Ouro', 'Forje o cajado em Ouro Solar', s => (s.forja || 0) >= 3],
  ['for3', 'Luz Astral', 'Forje o cajado até a Luz Astral', s => (s.forja || 0) >= 6],
  ['lib1', 'Primeira Lição', 'Conclua um estudo na Biblioteca Arcana', s => ((s.res && s.res.done) || 0) >= 1],
  ['lib2', 'Leitor Assíduo', 'Conclua 15 estudos na Biblioteca Arcana', s => ((s.res && s.res.done) || 0) >= 15],
  ['lib3', 'Sábio da Torre', 'Conclua os 60 estudos da Biblioteca Arcana', s => ((s.res && s.res.done) || 0) >= 60],
  ['bal1', 'Carona nas Nuvens', 'Pegue um Balão da Sorte', s => (s.balloons || 0) >= 1],
  ['bal2', 'Colecionador de Balões', 'Pegue 10 Balões da Sorte', s => (s.balloons || 0) >= 10],
  ['bal3', 'Rei dos Céus', 'Pegue 50 Balões da Sorte', s => (s.balloons || 0) >= 50],
  ['alq1', 'Aprendiz de Alquimia', 'Prepare um elixir no Caldeirão', s => ((s.alq && s.alq.brews) || 0) >= 1],
  ['alq2', 'Mestre Alquimista', 'Prepare 50 elixires no Caldeirão', s => ((s.alq && s.alq.brews) || 0) >= 50],
  ['alq3', 'Banquete de Elixires', 'Tenha os 4 elixires ativos ao mesmo tempo', s => !!(s.alq && ALQ.every(k => (s.alq.act[k.id] || 0) > Date.now()))],
  ['mem1', 'Mente Desperta', 'Termine um treino de Runas de Memória', s => ((s.mem && s.mem.n) || 0) >= 1],
  ['mem2', 'Memória Arcana', 'Acerte 6 sequências num treino de Runas de Memória', s => ((s.mem && s.mem.best) || 0) >= 6],
  ['mem3', 'Mente de Arquimago', 'Repita uma sequência de 10 runas nas Runas de Memória', s => ((s.mem && s.mem.best) || 0) >= 8],
  ['due1', 'Primeiro Duelo', 'Vença um Duelo Arcano', s => (s.duels || 0) >= 1],
  ['due2', 'Duelista', 'Vença 25 Duelos Arcanos', s => (s.duels || 0) >= 25],
  ['due3', 'Arquimago Invicto', 'Vença o mago rival no nível 20', s => (s.duelLv || 0) >= 20],
  ['fen1', 'Selador de Fendas', 'Sele uma Fenda das Sombras sem deixar nenhuma sombra escapar', s => (s.rifts || 0) >= 1],
  ['fen2', 'Caçador de Sombras', 'Desfaça 100 sombras', s => (s.wisps || 0) >= 100],
  ['fen3', 'Guardião da Clareira', 'Sele 25 Fendas das Sombras', s => (s.rifts || 0) >= 25],
  ['met1', 'Quebra-Estrelas', 'Quebre um Meteoro Rúnico no ar', s => (s.meteors || 0) >= 1],
  ['met2', 'Céu Limpo', 'Quebre 25 Meteoros Rúnicos no ar', s => (s.meteors || 0) >= 25],
  ['met3', 'Guardião do Firmamento', 'Quebre 100 Meteoros Rúnicos no ar', s => (s.meteors || 0) >= 100],
  ['ley1', 'Ancorador', 'Ancore um Nó de Ley ao cajado', s => (s.leys || 0) >= 1],
  ['ley2', 'Trama de Ley', 'Mantenha 3 Nós de Ley ancorados ao mesmo tempo', s => (s.leyMax || 0) >= 3],
  ['ley3', 'Senhor das Linhas', 'Ancore 100 Nós de Ley', s => (s.leys || 0) >= 100],
  ['fus1', 'Primeira Liga', 'Funda duas Pedras Rúnicas', s => ((s.fus && s.fus.n) || 0) >= 1],
  ['fus2', 'Pedra Perfeita', 'Crie uma Pedra Rúnica nível VIII', s => ((s.fus && s.fus.best) || 0) >= 8],
  ['fus3', 'Mestre Fundidor', 'Faça 250 fusões de Pedras Rúnicas', s => ((s.fus && s.fus.n) || 0) >= 250],
  ['spl1', 'Grimório Completo', 'Aprenda os 6 feitiços de batalha', s => ['fogo', 'raio', 'gelo', 'cura', 'cadeia', 'vento'].every(id => ((s.spells && s.spells[id]) || 0) > 0)],
];
const achN = () => { let n = 0; for (const k in S.ach) if (S.ach[k]) n++; return n; };
const _ac = { S: null, n: -1, m: 1 };
function achMult() { const n = (S.ach ? Object.keys(S.ach).length : 0) + 1000 * _mc.n; if (_ac.S !== S || _ac.n !== n) { _ac.S = S; _ac.n = n; _ac.m = 1 + (0.02 + upAdd('achx')) * achN(); } return _ac.m; } // v263: Selos das Conquistas
const enchSeed = () => { const l = enchLvl('semente'); return l ? 5 * Math.pow(100, l) : 0; };
// v115: Série de Vitórias — cada horda vencida seguida dá +5% de produção (até +50%); perder zera
// Afinidade do Cajado: cada toque conta para sempre (fica no Despertar); nível = raiz(toques/100), máx. 50; +3% de mana por toque por nível
const AFIN_MAX = 50, afinLv = () => Math.min(AFIN_MAX, Math.floor(Math.sqrt((S.afinidade || 0) / 100))), afinPer = () => has('veio') ? 5 : 3, afinMult = () => 1 + afinPer() / 100 * afinLv(), afinNext = l => 100 * (l + 1) * (l + 1);
// Concentração Arcana: com o jogo aberto, o mago se concentra: +1% de produção por minuto (máx. +30%); sair por mais de 1 min recomeça
const FOCO = { t0: Date.now(), hid: 0, last: 0, max: 30 }, focoCap = () => has('meditacao') ? 45 : FOCO.max, focoPer = () => has('clareza') ? 2 : 1, focoMin = () => Math.min(focoCap(), Math.max(0, Math.floor((Date.now() - FOCO.t0) / 60000))), focoMult = () => 1 + focoPer() / 100 * focoMin();
function focoTick() {
  const m = focoMin(); if (m === FOCO.last) return; FOCO.last = m;
  if (m > (S.focoMax || 0)) S.focoMax = m;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) FOCO.hid = Date.now(); else if (FOCO.hid && Date.now() - FOCO.hid > 60000) { FOCO.t0 = Date.now(); FOCO.last = 0; } });
const serieMult = () => 1 + (has('estandarte') ? 0.08 : 0.05) * Math.min(10, S.serie || 0);
const buffMult = () => (S.buff && S.buff.until > Date.now()) ? S.buff.mult : 1;
const has = id => !!S.upgrades[id];
const UPATH = {}; // id da melhoria → caminho (preenchido depois de criar UPGRADES)
const owns = id => !!S.upgrades[id] && (!UPATH[id] || UPATH[id] === S.path); // melhoria de outro caminho fica guardada, mas sem efeito
// multiplicadores das melhorias guardados em cache: só recalcula quando muda o save (S) ou a quantidade de melhorias compradas
const _mc = { S: null, n: -1, g: 1, gen: {} };
let UPV = 0; const upgSet = id => { S.upgrades[id] = true; UPV++; }; // v263: toda compra de melhoria passa aqui (o cache não precisa contar as chaves a cada conta)
function multCache() {
  if (_mc.S === S && _mc.u === S.upgrades && _mc.v === UPV && _mc.p === S.path) return _mc;
  const n = Object.keys(S.upgrades).length; _mc.S = S; _mc.u = S.upgrades; _mc.v = UPV; _mc.n = n; _mc.p = S.path; _mc.g = 1; _mc.gen = {}; _mc.mul = {}; _mc.add = {}; GENS.forEach(g => _mc.gen[g.id] = 1);
  for (const u of UPGRADES) if (owns(u.id)) {
    if (u.kind === 'global') _mc.g *= u.mult;
    if (u.mult) _mc.mul[u.kind] = (_mc.mul[u.kind] || 1) * u.mult; if (u.add) _mc.add[u.kind] = (_mc.add[u.kind] || 0) + u.add;
    if ((u.kind === 'gen' || u.kind === 'look') && _mc.gen[u.gen] !== undefined) _mc.gen[u.gen] *= u.mult;
    if (u.kind === 'pair') u.gens.forEach(id => { if (_mc.gen[id] !== undefined) _mc.gen[id] *= u.mult; });
  }
  return _mc;
}
function globalMult() { return multCache().g; }
const upMul = k => multCache().mul[k] || 1, upAdd = k => multCache().add[k] || 0; // v263
function genMult(id) { const v = multCache().gen[id]; return v === undefined ? 1 : v; }
const moonMult = () => CYC.phase === 'night' ? (1 + 0.2 * enchLvl('lua')) * (1 + relicVal('night')) * efM('night') : efM('day'); // Lua Cheia (Árvore Rúnica)
// v69: bônus do caminho escolhido (melhorias e nós da árvore)
function pathMult() {
  if (S.path === 'luz') { let m = (1 + 0.25 * enchLvl('l_halo')) * (enchLvl('l_santo') ? 2 : 1) * (1 + 0.2 * enchLvl('l_sol')) * (enchLvl('l_aurora') ? 2 : 1); if (owns('luz2') && CYC.phase === 'day') m *= 2; if (owns('luz3')) m *= Math.min(4, 1 + 0.01 * Math.floor(famTotal() / 10)); return m; }
  if (S.path === 'trevas') { let m = (enchLvl('d_trono') ? 2 : 1) * (enchLvl('d_coroa') ? 2 : 1); if (owns('tre2') && CYC.phase === 'night') m *= 3; return m; }
  return 1;
}
// v182: Contratos do Conselho: objetivo com prazo (toques, cometas, mana, erupções); cumprir rende minutos de produção
const CONTR = [
  { id: 'toques', txt: g => `Toque o cristal ${g.toLocaleString('pt-BR')} vezes`, goal: () => 250, val: () => S.totalClicks, min: 5, rw: 180 },
  { id: 'cometas', txt: g => `Pegue ${g} cometas`, goal: () => 2, val: () => S.cometsCaught, min: 20, rw: 420 },
  { id: 'mana', txt: g => `Junte ${fmt(g)} de mana`, goal: () => Math.max(1000, mps() * 900), val: () => S.lifeMana, min: 10, rw: 300 },
  { id: 'erupcoes', txt: g => `Provoque ${g} Erupções do cajado`, goal: () => 3, val: () => S.erupcoes || 0, min: 8, rw: 360 },
  { id: 'compassos', txt: g => `Toque ${g} vezes no compasso da gema`, goal: () => 15, val: () => S.compassos || 0, min: 6, rw: 300 },
  { id: 'rajadas', txt: g => `Solte ${g} Rajadas Rúnicas`, goal: () => 4, val: () => S.rajadas || 0, min: 10, rw: 360 },
], CONTRV = { sig: '' };
const contrMin = k => k.min * (has('lacre') ? 1.5 : 1), contrRw = k => k.rw * (has('conselheiro') ? 2 : 1), contrWait = m => m * 60000 * (has('lacre') ? 0.5 : 1);
function contrTick() {
  const C = S.contr; if (!C) return; const now = Date.now();
  if (!C.cur && C.offer < 0 && now >= C.next && S.totalClicks >= 30) { C.offer = Math.floor(Math.random() * CONTR.length); CONTRV.sig = ''; toast('O Conselho dos Magos tem um contrato para você! Veja na aba Atividades.', 4000); }
  if (C.cur) { const k = CONTR.find(q => q.id === C.cur.id); if (!k) { C.cur = null; return; }
    if (k.val() - C.cur.base >= C.cur.goal) { const v = (mps() + mpc()) * contrRw(k); if (v > 0 && Number.isFinite(v)) gain(v); C.done = (C.done || 0) + 1; C.cur = null; C.next = now + contrWait(10); CONTRV.sig = ''; SND.play('reliquia'); toast(`Contrato cumprido! O Conselho pagou +${fmt(v)} de mana.`, 4500); if (THREEOK) burst3(crystal.position, 40, '#ffd36a'); checkAchs(); }
    else if (now >= C.cur.end) { C.fail = (C.fail || 0) + 1; C.cur = null; C.next = now + contrWait(10); CONTRV.sig = ''; toast(`O prazo do contrato acabou. Outro chega em ${has('lacre') ? 5 : 10} minutos.`, 3500); } }
}
function contrAccept() { const C = S.contr; if (C.offer < 0 || C.cur) return false; const k = CONTR[C.offer]; C.cur = { id: k.id, base: k.val(), goal: k.goal(), end: Date.now() + contrMin(k) * 60000, t: contrMin(k) * 60000 }; C.offer = -1; CONTRV.sig = ''; SND.play('melhoria'); renderContr(); return true; }
function contrDecline() { const C = S.contr; if (C.offer < 0) return false; C.offer = -1; C.next = Date.now() + contrWait(5); CONTRV.sig = ''; renderContr(); return true; }
function renderContr() {
  if (curTab !== 'lib' || !S.contr) return; const C = S.contr, now = Date.now(), box = $('contrBox');
  const sig = (C.cur ? 'c' + C.cur.id : C.offer >= 0 ? 'o' + C.offer : 'n') + '|' + (C.done || 0) + (has('lacre') ? 'L' : '') + (has('conselheiro') ? 'K' : '');
  const quadro = (sel, h, meio) => `<div class="trcard${sel ? ' avselo' : ''}"><div class="plc">${atImg('contr')}${sel}</div><div class="cx"><h3>${h}</h3>${meio}</div></div>${trnPares([[fmt(C.done || 0), (C.done || 0) === 1 ? 'contrato cumprido' : 'contratos cumpridos'], [fmt(C.fail || 0), (C.fail || 0) === 1 ? 'prazo perdido' : 'prazos perdidos']])}`;
  if (sig !== CONTRV.sig) { CONTRV.sig = sig; const paga = k => [fmt((mps() + mpc()) * contrRw(k)), 'de mana de prêmio'];
    if (C.cur) { const k = CONTR.find(q => q.id === C.cur.id); box.innerHTML = quadro('<span class="lv">Em andamento</span>', k.txt(C.cur.goal), `<span class="runeBar"><i id="contrBar"></i></span>${trnPares([['<span id="contrProg"></span>', 'já feito'], ['<span id="contrLeft"></span>', 'para acabar']])}${trnPares([paga(k)])}`); }
    else if (C.offer >= 0) { const k = CONTR[C.offer]; box.innerHTML = quadro('<span class="lv">Proposta nova</span>', k.txt(k.goal()), `${trnPares([[atTempo(contrMin(k) * 60), 'de prazo'], [paga(k)[0], 'de mana de prêmio']])}<div class="avb"><button class="btn sec" type="button" id="contrNo">Recusar</button><button class="btn" type="button" id="contrOk">Aceitar</button></div>`); $('contrOk').addEventListener('click', contrAccept); $('contrNo').addEventListener('click', contrDecline); }
    else box.innerHTML = quadro('', 'Nenhum contrato agora', '<p id="contrWait"></p>');
  }
  if (C.cur) { const k = CONTR.find(q => q.id === C.cur.id), got = Math.max(0, k.val() - C.cur.base), f = Math.min(1, got / C.cur.goal), n = v => k.id === 'mana' ? fmt(v) : String(Math.floor(v));
    $('contrBar').style.width = (f * 100).toFixed(1) + '%'; atTexto($('contrProg'), k.id === 'mana' ? n(got) : `${n(got)} de ${n(C.cur.goal)}`); atTexto($('contrLeft'), atTempo((C.cur.end - now) / 1000)); }
  else if (C.offer < 0) atTexto($('contrWait'), S.totalClicks < 30 ? 'Toque mais no cristal para chamar a atenção do Conselho.' : `O Conselho manda outro em ${atTempo(Math.max(0, C.next - now) / 1000)}.`);
}
// R139 (v214): Cofre Rúnico: guarde metade da mana (até 1 h de produção) num cristal selado; ela rende 1% por minuto (até +60%, também com o jogo fechado); retire quando quiser
const COFRE = { get rate() { return has('juros') ? 0.015 : 0.01; }, get max() { return has('tesouraria') ? 1 : 0.6; }, get hrs() { return has('tesouraria') ? 2 : 1; } }, COFREV = { sig: '', ripe: false };
/* ===== FUSÃO DE RUNAS (R151): a cada FUS.every toques cai uma pedra rúnica; duas iguais fundem na seguinte ===== */
const FUS = { get slots() { return has('bancada') ? 16 : 12; } /* v262: +1 fileira de 4 (pedido do Vander) */, get every() { return has('cinzel') ? 80 : 120; }, max: 8, sel: -1, pop: -1, COR: ['', '#a9b4c4', '#7fe3d4', '#7fb6ff', '#b59cff', '#ff9ad5', '#ffb86b', '#ffd36a', '#fff6d8'], ROM: ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'] }, FUSV = { sig: '', bound: false };
// v294: cada nível vale mais que o dobro do anterior, então fundir sempre aumenta o bônus (antes era 0,5% × nível², e duas pedras III, 9%, viravam uma IV de 8%). Nenhum nível vale menos que antes
const FUS_VAL = [0, 0.005, 0.02, 0.045, 0.1, 0.21, 0.43, 0.87, 1.75], fusVal = lv => FUS_VAL[lv] || 0;
const fusSum = () => { const g = S.fus && S.fus.g; if (!g) return 0; let t = 0; for (const lv of g) t += fusVal(lv); return t; };
const fusMult = () => 1 + fusSum();
function fusFit() { const g = S.fus && S.fus.g; if (!g) return; while (g.length < FUS.slots) g.push(0); while (g.length > FUS.slots && g[g.length - 1] === 0) g.pop(); }
function fusDrop() { fusFit(); const F = S.fus; let i = -1; for (let j = 0; j < FUS.slots; j++) if (!F.g[j]) { i = j; break; } if (i < 0) return false; F.g[i] = 1; F.drops = (F.drops || 0) + 1; F.c = 0; FUS.pop = i; FUSV.sig = '';
  if (curTab !== 'upg') $('upgDot').hidden = false; return true; }
function fusTap(x, y) { const F = S.fus; if (!F) return; F.c = (F.c || 0) + 1; if (F.c >= FUS.every) { if (fusDrop()) { floatText('Pedra Rúnica!', (x || W / 2), (y || H / 3) - 86, '#b59cff'); if (THREEOK) burst3(crystal.position, 14, '#b59cff'); } else F.c = FUS.every; } }
function fusMerge(a, b) { const F = S.fus, lv = F.g[a]; if (a === b || !lv || F.g[b] !== lv || lv >= FUS.max) return false;
  F.g[b] = lv + 1; F.g[a] = 0; F.n = (F.n || 0) + 1; F.best = Math.max(F.best || 0, lv + 1); FUS.pop = b; FUS.sel = -1; FUSV.sig = ''; FUSFX.fx = 1; FUSFX.fi = b; FUSFX.burst = true; SND.play(lv + 1 >= 6 ? 'reliquia' : 'melhoria');
  if (typeof checkAchs === 'function') checkAchs(); return true; }
function fusPick(i) { const F = S.fus; if (!F || i < 0 || i >= F.g.length) return; const s0 = FUS.sel;
  if (s0 < 0) { if (F.g[i]) FUS.sel = i; }
  else if (s0 === i) FUS.sel = -1;
  else if (F.g[i] && F.g[i] === F.g[s0] && F.g[i] < FUS.max) fusMerge(s0, i);
  else if (F.g[i]) FUS.sel = i;
  else { F.g[i] = F.g[s0]; F.g[s0] = 0; FUS.sel = -1; }
  FUSV.sig = ''; renderFus(); }
function fusAll() { const F = S.fus; let k = 0, go = true; while (go) { go = false; for (let lv = 1; lv < FUS.max && !go; lv++) { const a = F.g.indexOf(lv), b = a < 0 ? -1 : F.g.indexOf(lv, a + 1); if (b >= 0) { fusMerge(b, a); k++; go = true; } } }
  FUS.sel = -1; FUSV.sig = ''; renderFus(); return k; }
const fusCanAll = () => { const g = S.fus ? S.fus.g : []; for (let lv = 1; lv < FUS.max; lv++) if (g.filter(v => v === lv).length >= 2) return true; return false; };
// o desenho do botão Fundir tudo: o menor par que dá para fundir e a pedra que sai dele
function fusPar(pedra) { const g = S.fus.g; let l = 1; for (let i = 1; i < FUS.max; i++) if (g.filter(v => v === i).length >= 2) { l = i; break; } return `<em aria-hidden="true">${pedra(l)}${pedra(l)}<s>➜</s>${pedra(l + 1)}</em>`; }
function renderFus() {
  if (curTab !== 'upg' || !S.fus) return; fusFit(); const F = S.fus, box = $('fusBox'); if (!box) return;
  if (!FUSV.bound) { FUSV.bound = true; box.addEventListener('click', e => { const b = e.target.closest('.fslot'); if (b) fusPick(+b.dataset.i); else if (e.target.closest('#fusAll')) fusAll(); }); }
  const sig = F.g.join(',') + '|' + FUS.sel + '|' + FUS.pop + '|' + !!ICO3D_IMG.r1;
  const pedra = lv => ICO3D_IMG['r' + lv] ? `<img alt="" src="${ICO3D_IMG['r' + lv]}">` : '<i></i>';
  if (sig !== FUSV.sig) { FUSV.sig = sig; const sl = FUS.sel >= 0 ? F.g[FUS.sel] : 0;
    box.innerHTML = `<div class="fusgrid">${F.g.map((lv, i) => `<button type="button" class="fslot${i === FUS.sel ? ' sel' : ''}${sl && i !== FUS.sel && F.g[i] === sl && sl < FUS.max ? ' can' : ''}${i === FUS.pop ? ' pop' : ''}" data-i="${i}" aria-label="${lv ? 'Pedra nível ' + lv : 'Espaço vazio'}"${lv ? ` style="--c:${FUS.COR[lv]}"` : ''}>${lv ? `${pedra(lv)}<b>${FUS.ROM[lv]}</b>` : ''}</button>`).join('')}</div><div class="fusinfo"><div class="fusprod"><b id="fusProd"></b><span>de produção</span></div><div class="fusprox">${pedra(1)}<div><span id="fusProx"></span><i><u id="fusBar"></u></i></div></div></div><button class="btn" id="fusAll" type="button"${fusCanAll() ? '' : ' disabled'}>${fusPar(pedra)}<span>Fundir tudo</span></button><div class="fusesc" aria-label="Quanto vale cada pedra">${FUS_VAL.slice(1).map((v, i) => `<div${F.best && F.best > i ? '' : ' class="no"'} style="--c:${FUS.COR[i + 1]}">${pedra(i + 1)}+${nfmt(v * 100, 1)}%</div>`).join('')}</div>`;
    FUS.pop = -1; }
  const bar = $('fusBar'); if (bar) { const cheio = F.g.slice(0, FUS.slots).indexOf(0) < 0; $('fusProd').textContent = `+${nfmt(fusSum() * 100, 1)}%`;
    $('fusProx').innerHTML = cheio ? '<b>Mesa cheia</b>funda pedras' : `<b>${FUS.every - (F.c || 0)} toques</b>próxima pedra`; bar.style.width = (cheio ? 100 : 100 * (F.c || 0) / FUS.every) + '%'; } }
const cofreCap = () => Math.max(1000, mps() * 3600 * COFRE.hrs), cofreMin = () => S.cofre && S.cofre.amt > 0 ? Math.max(0, (Date.now() - S.cofre.t0) / 60000) : 0;
const cofreBonus = () => Math.min(COFRE.max, cofreMin() * COFRE.rate), cofreVal = () => S.cofre && S.cofre.amt > 0 ? S.cofre.amt * (1 + cofreBonus()) : 0;
function cofrePut() { const K = S.cofre; if (!K || K.amt > 0) return false; const v = Math.min(S.mana * 0.5, cofreCap()); if (!(v >= 100)) return false;
  S.mana -= v; K.amt = v; K.t0 = Date.now(); COFREV.sig = ''; COFREV.ripe = false; SND.play('escudo'); toast(`${fmt(v)} de mana no Cofre Rúnico. Rende ${+(COFRE.rate * 100).toFixed(1)}% por minuto, até +${Math.round(COFRE.max * 100)}%.`, 4000); renderCofre(); return true; }
function cofreTake() { const K = S.cofre; if (!K || !(K.amt > 0)) return false; const v = cofreVal(), lucro = v - K.amt;
  S.mana += K.amt; if (lucro > 0) gain(lucro); K.gain = (K.gain || 0) + lucro; K.n = (K.n || 0) + 1; K.best = Math.max(K.best || 0, cofreBonus()); K.amt = 0; K.t0 = 0; COFREV.sig = '';
  SND.play('reliquia'); toast(`Cofre aberto: +${fmt(v)} de mana (${fmt(lucro)} de rendimento).`, 4000); if (THREEOK) burst3(crystal.position, 30, '#7fe3ff'); if (typeof checkAchs === 'function') checkAchs(); renderCofre(); return true; }
function cofreTick() { if (!S.cofre || !(S.cofre.amt > 0) || COFREV.ripe) return; if (cofreBonus() >= COFRE.max) { COFREV.ripe = true; toast('O Cofre Rúnico chegou ao rendimento máximo. Retire na aba Atividades.', 4000); if (curTab !== 'lib') $('libDot').hidden = false; } }
function renderCofre() {
  if (curTab !== 'lib' || !S.cofre) return; const K = S.cofre, box = $('cofreBox'), on = K.amt > 0;
  const sig = (on ? 'on' : 'off') + '|' + (K.n || 0) + (has('juros') ? 'J' : '') + (has('tesouraria') ? 'T' : '');
  const taxa = `+${nfmt(COFRE.rate * 100, 1)}%`, teto = `+${Math.round(COFRE.max * 100)}%`;
  if (sig !== COFREV.sig) { COFREV.sig = sig;
    box.innerHTML = `<div class="trcard"><div class="plc">${atImg('cofre')}${on ? '<span class="lv">Rendendo</span>' : ''}</div><div class="cx"><h3>${on ? 'Mana guardada' : 'Cofre vazio'}</h3>`
      + (on ? `${trnPares([[fmt(K.amt), 'você guardou'], ['<span id="cofreVal"></span>', 'vale agora']])}<span class="runeBar"><i id="cofreBar"></i></span><p id="cofreInfo"></p><button class="btn" type="button" id="cofreTake">Retirar</button>`
        : `${trnPares([[taxa, 'por minuto'], [teto, 'no máximo']])}<p>Guarda metade da sua mana, até ${COFRE.hrs} h de produção.</p><button class="btn" type="button" id="cofrePut">Guardar <span id="cofreInfo"></span></button>`)
      + `</div></div>${K.n ? trnPares([[fmt(K.n), K.n === 1 ? 'retirada' : 'retiradas'], [`+${fmt(K.gain || 0)}`, 'de mana rendida']]) : ''}`;
    const b = $(on ? 'cofreTake' : 'cofrePut'); b.addEventListener('click', on ? cofreTake : cofrePut); }
  const inf = $('cofreInfo'); if (!inf) return;
  if (on) { const f = cofreBonus() / COFRE.max; $('cofreBar').style.width = (f * 100).toFixed(1) + '%'; atTexto($('cofreVal'), fmt(cofreVal())); atTexto(inf, `Rendeu +${Math.floor(cofreBonus() * 100)}%. ` + (f < 1 ? `Chega ao máximo de ${teto} em ${atTempo((COFRE.max - cofreBonus()) / COFRE.rate * 60)}.` : 'É o máximo, já pode retirar!')); }
  else { const v = Math.min(S.mana * 0.5, cofreCap()), h = priceH('mana', v); if (inf.dataset.k !== h) { inf.dataset.k = h; inf.innerHTML = h; } const b = $('cofrePut'); if (b) b.disabled = !(v >= 100); }
}
// v178: Forja do Cajado: a mana forja o cajado em materiais mais raros (v280: as três trilhas zeram no Despertar); cada forja = toques ×1,3 e muda a cor
// v265 (pedido do Vander): a forja ganhou 3 trilhas, cada uma com um efeito diferente: Material (toques), Luz (dano na horda) e Runas (produção)
const FORGE = [
  { name: 'Madeira Velha', c: '#6b4a32', e: '#000000' }, { name: 'Carvalho Rúnico', c: '#9a5f2a', e: '#3a1a00' }, { name: 'Prata Lunar', c: '#d4dde8', e: '#334455' },
  { name: 'Ouro Solar', c: '#f2c445', e: '#5a3a00' }, { name: 'Cristal Vivo', c: '#8fe8ff', e: '#1f6a80' }, { name: 'Obsidiana Estelar', c: '#3b2c55', e: '#2a1050' }, { name: 'Luz Astral', c: '#e6d2ff', e: '#7a4ad0' },
], FORGE_MAX = FORGE.length - 1, FORGEV = { sig: '', fx: 0, aba: 'mat' };
const FLUZ = [ // a luz que nasce na ponta do cajado
  { name: 'Faísca Apagada', c: '#7fe3d4' }, { name: 'Brasa Viva', c: '#ff8a3d' }, { name: 'Luar Prateado', c: '#c9d4ff' }, { name: 'Aurora Verde', c: '#7dff9a' },
  { name: 'Sol do Meio-Dia', c: '#ffd36a' }, { name: 'Estrela Rosa', c: '#ff8ad0' }, { name: 'Supernova', c: '#fff6d8' },
];
const FRUN = [ // runas gravadas na haste, uma por nível
  { name: 'Haste Lisa' }, { name: 'Runa do Fluxo' }, { name: 'Runa da Fonte' }, { name: 'Runa do Eco' }, { name: 'Runa da Maré' }, { name: 'Runa do Astro' }, { name: 'Runa Primordial' },
];
const FLUZ_K = 0.25, FRUN_K = 0.08; // Luz: +25% de dano na horda por nível; Runas: +8% de produção por nível
const forgeLv = () => Math.min(FORGE_MAX, (S && S.forja) || 0), forgeMult = () => 1 + 0.3 * forgeLv(), forgeCost = l => 5e4 * Math.pow(100, l) * (has('bigorna') ? 0.5 : 1);
const fluzLv = () => Math.min(FLUZ.length - 1, (S && S.fLuz) || 0), fluzMult = () => 1 + FLUZ_K * fluzLv();
const frunLv = () => Math.min(FRUN.length - 1, (S && S.fRun) || 0), frunMult = () => 1 + FRUN_K * frunLv();
const fpct = v => '+' + Math.round((v - 1) * 100) + '%', xv = v => '×' + nfmt(v, 1);
const FTRACK = {
  mat: { t: 'Material', lv: forgeLv, max: FORGE_MAX, list: FORGE, key: 'forja', base: 5e4, verb: 'Forjar', eff: 'Toques', val: l => xv(1 + 0.3 * l), c: l => FORGE[l].c,
    tip: 'Toques mais fortes, também na horda' },
  luz: { t: 'Luz', lv: fluzLv, max: FLUZ.length - 1, list: FLUZ, key: 'fLuz', base: 2e5, verb: 'Acender', eff: 'Dano na horda', val: l => xv(1 + FLUZ_K * l), c: l => FLUZ[l].c,
    tip: 'A luz queima os monstros: torre e cajado batem mais forte' },
  run: { t: 'Runas', lv: frunLv, max: FRUN.length - 1, list: FRUN, key: 'fRun', base: 1e6, verb: 'Gravar', eff: 'Produção', val: l => fpct(1 + FRUN_K * l), c: () => '#b59cff',
    tip: 'As runas puxam mana do ar para todos os familiares' },
};
const ftCost = (k, l) => FTRACK[k].base * Math.pow(100, l) * (has('bigorna') ? 0.5 : 1);
const forgeTotal = () => forgeLv() + fluzLv() + frunLv(), FORGE_ALL = FORGE_MAX + FLUZ.length - 1 + FRUN.length - 1;
/* skin do cajado (pedido do Vander): pode usar o desenho de qualquer nível já alcançado de Material, Luz e Runas; muda só a aparência, os bônus
   continuam os do nível atual. O Despertar zera a forja e a escolha junto. Sem escolha, o desenho acompanha o nível atual */
const skinLv = k => { const v = S && S.cajSkin ? S.cajSkin[k] : undefined; return v >= 0 && v <= FTRACK[k].lv() ? v : FTRACK[k].lv(); };
function escolheSkin(k, l) {
  if (!FTRACK[k] || !(l >= 0 && l <= FTRACK[k].lv())) return false; S.cajSkin = Object.assign({}, S.cajSkin); if (l === FTRACK[k].lv()) delete S.cajSkin[k]; else S.cajSkin[k] = l;
  forgeLook(); FORGEV.sig = ''; SND.play('melhoria'); save(); renderForge(); return true;
}
// a escolha: um quadro grande por desenho, com o próprio cajado em 3D (ponta no Material e na Luz, haste gravada nas Runas)
function skinPicker(k) {
  const T = FTRACK[k], top = T.lv(), sel = skinLv(k), m = skinLv('mat'), r = skinLv('run');
  return `<div class="fskins fsk-${k}" role="group" aria-label="Aparência: ${T.t}">` + T.list.map((x, i) => {
    if (i > top) return `<button type="button" class="trancada" disabled title="${x.name}: ainda não alcançado" aria-label="${x.name}, trancado"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#d9ccf2" stroke-width="2.6"/><rect x="4.5" y="10.5" width="15" height="11" rx="2.5" fill="#d9ccf2"/></svg></button>`;
    const foto = cajadoFoto(k === 'mat' ? i : m, k === 'run' ? i : 0);
    return `<button type="button" data-skin="${k}:${i}" aria-pressed="${i === sel}" title="${x.name}" aria-label="${x.name}">${k === 'luz' && i ? `<i class="fsluz" style="--c:${x.c}"></i>` : ''}<span class="fsfoto" style="background-image:url(${foto})"></span></button>`;
  }).join('') + '</div>';
}
function forgeLook() {
  if (!THREEOK || !mage) return; const A = mage.userData.arm; if (!A || !A.userData.cj) return; cajadoVeste(A.userData.cj); // material e runas
  // Luz: brilho em volta da gema (um sprite) e o anel da gema na cor da luz; nível 0 = cor do caminho (applyPathLook)
  const ll = skinLv('luz'), u = mage.userData; let G = A.userData.lglow;
  if (ll && !G) { G = A.userData.lglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex('rgba(255,255,255,.95)', 'rgba(255,255,255,.45)'), depthWrite: false, transparent: true })); G.position.copy(u.gem.position); G.renderOrder = 3; A.add(G); }
  if (G) { G.visible = ll > 0; if (ll) { G.material.color.set(FLUZ[ll].c); G.userData.s = 1.4 + 0.2 * ll; u.halo.material.color.set(FLUZ[ll].c); u.halo.material.emissive.set(FLUZ[ll].c); } }

}
function forgeUp(k) {
  k = FTRACK[k] ? k : 'mat'; const T = FTRACK[k], l = T.lv(); if (l >= T.max) return false; const c = ftCost(k, l); if (S.mana < c) return false;
  S.mana -= c; S[T.key] = l + 1; forgeLook(); FORGEV.sig = ''; FORGEV.fx = 1; FORGEV.hit = k; SND.play('reliquia'); _mc.v = -1;
  if (THREEOK && mage) { const p = staffTip(), cc = T.c(l + 1); burst3(p, 36, cc); ringFx(p, 1.2, cc); }
  checkAchs(); renderForge(); return true;
}
// o cajado na tela da Forja: a foto do mesmo modelo 3D que o mago segura, com a luz atrás
function staffSvg() {
  const f = FORGE[skinLv('mat')], ll = skinLv('luz'), L = FLUZ[ll], rl = skinLv('run'), foto = cajadoFoto();
  let s = `<svg class="fstaff" viewBox="0 0 120 300" aria-label="Cajado de ${f.name}, luz ${L.name}, ${rl} runa${rl === 1 ? '' : 's'}">`;
  // a Luz é só luz (pedido do Vander): um clarão macio em volta do cristal, maior a cada nível, sem riscos
  if (ll) s += `<defs><radialGradient id="fsLuz"><stop offset="0" stop-color="#ffffff" stop-opacity=".7"/><stop offset=".3" stop-color="${L.c}" stop-opacity=".75"/><stop offset="1" stop-color="${L.c}" stop-opacity="0"/></radialGradient></defs><g class="fs-aura"><circle cx="60" cy="61" r="${31 + ll * 6.5}" fill="url(#fsLuz)"/></g>`;
  if (foto) s += `<image href="${foto}" width="120" height="300"/>`;
  return s + '</svg>';
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }
function renderForge() {
  if (curTab !== 'upg') return; const box = $('forgeBox'); if (!box) return;
  const st = Object.keys(FTRACK).map(k => { const T = FTRACK[k], l = T.lv(), mx = l >= T.max, c = mx ? 0 : ftCost(k, l); return { k, T, l, mx, c, ok: !mx && S.mana >= c }; });
  const aba = FTRACK[FORGEV.aba] ? FORGEV.aba : 'mat';
  const sig = aba + '|' + st.map(x => x.l + ':' + x.ok + ':' + x.c + ':' + skinLv(x.k)).join('|') + '|' + (S.path || ''); if (sig === FORGEV.sig) return; FORGEV.sig = sig; const hit = FORGEV.hit; FORGEV.hit = '';
  const { T, l, mx, c, ok } = st.find(x => x.k === aba);
  if (!box.dataset.on) { box.dataset.on = 1; box.addEventListener('click', e => { const a = e.target.closest('[data-aba]'); if (a) { FORGEV.aba = a.dataset.aba; FORGEV.sig = ''; renderForge(); return; } const s = e.target.closest('[data-skin]'); if (s) { const [k, n] = s.dataset.skin.split(':'); escolheSkin(k, +n); return; } const b = e.target.closest('[data-ft]'); if (b && !b.disabled) forgeUp(b.dataset.ft); }); }
  box.innerHTML = `<div class="forgewrap"><div class="fart${hit ? ' hit' : ''}">${staffSvg()}<b>${T.list[skinLv(aba)].name}</b></div>`
    + `<div class="fabas" role="tablist">${st.map(x => `<button type="button" role="tab" data-aba="${x.k}" aria-selected="${x.k === aba}">${x.T.t}<small>${x.l}/${x.T.max}</small>${x.ok ? '<i class="fpode"></i>' : ''}</button>`).join('')}</div>`
    + `<div class="ftrack ft-${aba}${mx ? ' max' : ''}${hit === aba ? ' hit' : ''}">${skinPicker(aba)}`
    + `<div class="fte"><span>${T.eff}</span><b>${T.val(l)}</b>${mx ? '' : `<i class="fseta">➜</i><b class="fnx">${T.val(l + 1)}</b>`}</div>`
    + (mx ? '<span class="selo">Completo</span>' : `<button class="btn" type="button" data-ft="${aba}"${ok ? '' : ' disabled'} title="${T.tip}">${T.verb} ${priceH('mana', c)}</button>`)
    + `</div></div>`;
}
/* ---------- v259 (pedido do Vander): Expansão do Castelo ----------
   O castelo começa pequeno (só o pátio e 3 casas). Cada expansão, feita com o cajado, afasta a muralha e o escudo e libera familiares e lugares
   que ficam mais longe da torre. Zera no Despertar, junto com os familiares (escolha do Vander). O preço é 1,5× o preço base do 1º familiar que o nível libera. */
const CASTLE_LV = [null,
  { n: 'Pátio de Pedra', R: 28, gen: null, it: ['torre', 'patio', 'vela', 'coruja', 'golem'] },
  { n: 'Campo de Ervas', R: 33, gen: 'sala', it: ['sala', 'fantasma', 'jardim'] },
  { n: 'Muro do Poço', R: 37, gen: 'wyrm', it: ['wyrm', 'estrela', 'fenix', 'poco'] },
  { n: 'Muro do Lago', R: 41, gen: 'grifo', it: ['grifo', 'ent', 'lago'] },
  { n: 'Grande Muralha', R: 46, gen: 'tita', it: ['tita', 'kraken', 'dragao'] }];
const CASTLE_MAX = CASTLE_LV.length - 1;
const GEN_CASTLE = { faisca: 1, vela: 1, coruja: 1, golem: 1, sala: 2, fantasma: 2, wyrm: 3, estrela: 3, fenix: 3, grifo: 4, ent: 4, tita: 5, kraken: 5, dragao: 5 };
const castleLv = () => Math.max(1, Math.min(CASTLE_MAX, S.castle || 1));
const castleOk = id => castleLv() >= (GEN_CASTLE[id] || 1);
const genOpen = gi => unlockedGen(gi) && castleOk(GENS[gi].id) && S.gens[GENS[gi].id] < famCap(); // pode comprar: descoberto e cabe no castelo
const gardenOpen = () => castleLv() >= 2, wellOpen = () => castleLv() >= 3, pondOpen = () => castleLv() >= 4;
const castleCost = l => 1.5 * G[CASTLE_LV[l].gen].base;
const castleNeedFor = () => { const l = castleLv(); return l < CASTLE_MAX && GENS.some((g, gi) => unlockedGen(gi) && !castleOk(g.id)); }; // algum familiar já descoberto espera a muralha
const CASTLEV = { sig: '' };
const castBatalha = () => H_.active ? 'Termine a horda primeiro' : DUEL.st ? 'Termine o duelo primeiro' : ''; // v295 (pedido do Vander): não dá para expandir no meio da luta
function castleUp() {
  const l = castleLv(); if (l >= CASTLE_MAX || castBatalha()) return false; const c = castleCost(l + 1); if (!(S.mana >= c)) return false;
  S.mana -= c; S.castle = l + 1; CASTLEV.sig = ''; if (typeof SND !== 'undefined' && booted) SND.play('reliquia'); return true;
}
// autocompra de familiares: quando um familiar já descoberto não cabe no castelo, ela também paga a expansão
const castleAuto = () => castleNeedFor() && castleUp();
function renderCastle() {
  if (curTab !== 'upg' || !$('castleBox')) return; const l = castleLv(), mx = l >= CASTLE_MAX, c = mx ? 0 : castleCost(l + 1), luta = castBatalha(), ok = !mx && !luta && S.mana >= c, sig = l + '|' + ok + '|' + c + '|' + luta;
  if (sig === CASTLEV.sig) return; CASTLEV.sig = sig;
  // v295 (pedido do Vander): o desenho do castelo de agora, o que o próximo nível libera e o que já é seu; o resto é segredo
  const NOME = { torre: 'Torre', patio: 'Pátio', vela: 'Aprendiz', coruja: 'Coruja', golem: 'Golem', sala: 'Salamandra', fantasma: 'Fantasma', jardim: 'Jardim', wyrm: 'Wyrm', estrela: 'Estrela', fenix: 'Fênix', poco: 'Poço', grifo: 'Grifo', ent: 'Ent', lago: 'Lago', tita: 'Titã', kraken: 'Kraken', dragao: 'Dragão' };
  const ret = id => { const u = G[id] ? THUMB[id] : castFoto(id); return `<figure>${u ? `<img alt="" src="${u}">` : '<i></i>'}<figcaption>${NOME[id]}</figcaption></figure>`; };
  const passos = CASTLE_LV.slice(1).map((L, i) => `<i class="${i + 1 <= l ? 'ok' : i === l ? 'next' : ''}">${i + 1 <= l ? '✓' : i + 1}</i>`).join('');
  const foto = castFoto(l);
  $('castleBox').innerHTML = `<div class="csthero">${foto ? `<img alt="" src="${foto}">` : ''}<b>${CASTLE_LV[l].n}</b><div class="cstpassos">${passos}</div></div>`
    + (mx ? '<span class="selo cstfim">Castelo completo</span>' : `<button class="btn" id="castleBtn" ${ok ? '' : 'disabled'}><b>Expandir o castelo</b>${priceH('mana', c)}</button>${luta ? `<p class="cstluta">${luta}</p>` : ''}<div class="cstbox next"><h5>Você vai ganhar</h5><div class="cstfigs">${CASTLE_LV[l + 1].it.map(ret).join('')}</div></div>`);
  const b = $('castleBtn'); if (b) b.addEventListener('click', () => { if (castleUp()) { renderShop(true); renderCastle(); } });
}
// v174: Biblioteca Arcana: estudos em tempo real (um por vez), pagos com mana; os níveis ficam até depois do Despertar
const RES = [
  { id: 'tratado', name: 'Tratado da Mana', d: 'Toda a mana que você produz aumenta.', txt: l => `+${5 * l}% de produção`, base: 2e3, t: 300 },
  { id: 'toque', name: 'Arte do Toque', d: 'Cada toque no cristal rende mais mana.', txt: l => `+${10 * l}% de mana por toque`, base: 5e3, t: 300 },
  { id: 'economia', name: 'Economia Arcana', d: 'Invocar familiares fica mais barato.', txt: l => `familiares ${l}% mais baratos`, base: 2e4, t: 600 },
  { id: 'cronos', name: 'Cronomancia', d: 'Os próximos estudos terminam mais rápido.', txt: l => `estudos ${5 * l}% mais rápidos`, base: 1e5, t: 900 },
  { id: 'cerco', name: 'Táticas de Cerco', d: 'A torre bate mais forte nas hordas.', txt: l => `+${10 * l}% de dano na horda`, base: 5e5, t: 1200 },
  { id: 'fauna', name: 'Zoologia Mágica', d: 'A raposa sobe de nível mais rápido.', txt: l => `+${10 * l}% de experiência da raposa`, base: 2e6, t: 1200 },
], RES_MAX = 10, RESV = { sig: '' };
const resLv = id => (S && S.res && S.res.lv && S.res.lv[id]) || 0;
const resCost = (r, l) => r.base * Math.pow(12, l), resTime = (r, l) => Math.round(r.t * Math.pow(1.7, l) * (1 - 0.05 * resLv('cronos')) * (has('escriba') ? 0.75 : 1));
const resMult = () => 1 + 0.05 * resLv('tratado') + (has('arquivista') ? 0.01 * ((S.res && S.res.done) || 0) : 0);
function resStart(id) {
  const r = RES.find(q => q.id === id), l = resLv(id); if (!r || S.res.cur || l >= RES_MAX) return false;
  const c = resCost(r, l); if (S.mana < c) return false;
  S.mana -= c; const t = resTime(r, l) * 1000; S.res.cur = id; S.res.t = t; S.res.end = Date.now() + t; RESV.sig = ''; SND.play('melhoria'); renderLib(); return true;
}
function resTick() {
  if (!S.res || !S.res.cur || Date.now() < S.res.end) return;
  const id = S.res.cur, r = RES.find(q => q.id === id); S.res.cur = null; if (!r) return;
  const l = (S.res.lv[id] || 0) + 1; S.res.lv[id] = l; S.res.done = (S.res.done || 0) + 1; RESV.sig = '';
  toast(`Livro lido: ${r.name} chegou ao nível ${l}. Agora: ${r.txt(l)}.`, 5000, ['book', '#b59cff']); SND.play('reliquia');
  renderLib();
}
// v190: Caldeirão de Elixires (aba Atividades): prepara um elixir por vez (custa 10 min de produção, leva 3 min, corre com o jogo fechado); fica na prateleira (até 3 de cada) e o jogador bebe quando quiser: efeito temporário que soma tempo
const ALQ = [
  { id: 'vigor', name: 'Elixir do Vigor', txt: 'toques ×3', min: 10, c: '#ff7a5a' },
  { id: 'fartura', name: 'Elixir da Fartura', txt: 'produção ×1,5', min: 15, c: '#ffd24a' },
  { id: 'raposa', name: 'Elixir da Raposa', txt: 'experiência da raposa ×2', min: 15, c: '#ff9a3a' },
  { id: 'estelar', name: 'Elixir Estelar', txt: 'chance de Centelha ×2', min: 10, c: '#9ad8ff' },
], ALQV = { sig: '', brewS: 180, cap: 3 };
const alqOn = id => !!(S && S.alq && (S.alq.act[id] || 0) > Date.now());
const alqCost = () => 1, // v239: cada elixir custa 1 runa (sai das runas para gastar, como na árvore)
   alqCap = () => has('alambique') ? 5 : ALQV.cap, alqBrewS = () => has('alambique') ? 120 : ALQV.brewS, alqDur = k => k.min * (has('destilaria') ? 1.5 : 1);
function alqBrew(id) { const A = S.alq, k = ALQ.find(q => q.id === id), c = alqCost(); if (!k || A.cur || (A.inv[id] || 0) >= alqCap() || enchFree() < c) return false;
  S.runeSpent = (S.runeSpent || 0) + c; A.cur = id; A.t = alqBrewS() * 1000; A.end = Date.now() + A.t; ALQV.sig = ''; SND.play('melhoria'); renderAlq(); return true; }
function alqDrink(id) { const A = S.alq, k = ALQ.find(q => q.id === id); if (!k || !(A.inv[id] > 0)) return false;
  A.inv[id]--; A.act[id] = Math.max(Date.now(), A.act[id] || 0) + alqDur(k) * 60000; A.drinks = (A.drinks || 0) + 1; ALQV.sig = ''; checkAchs(); SND.play('feitico');
  toast(`${k.name}: ${k.txt} por ${fmtTime((A.act[id] - Date.now()) / 1000)}.`, 3500); if (THREEOK) burst3(staffTip(), 24, k.c); renderAlq(); return true; }
function alqTick() {
  const A = S.alq; if (!A || !A.cur || Date.now() < A.end) return; const k = ALQ.find(q => q.id === A.cur); const id = A.cur; A.cur = null; if (!k) return;
  A.inv[id] = Math.min(alqCap(), (A.inv[id] || 0) + 1); A.brews = (A.brews || 0) + 1; ALQV.sig = ''; SND.play('reliquia'); checkAchs();
  toast(`${k.name} pronto! Está na prateleira do caldeirão (aba Atividades).`, 4000); 
}
function renderAlq() {
  if (curTab !== 'lib' || !S.alq) return; const A = S.alq, now = Date.now(), c = alqCost();
  const sig = A.cur + '|' + ALQ.map(k => (A.inv[k.id] || 0) + (alqOn(k.id) ? 'a' : '')).join() + '|' + (enchFree() >= c ? 1 : 0) + '|' + fmt(c) + (has('alambique') ? 'A' : '') + (has('destilaria') ? 'D' : '');
  if (sig !== ALQV.sig) { ALQV.sig = sig;
    $('alqList').innerHTML = ALQ.map(k => { const n = A.inv[k.id] || 0, on = A.cur === k.id, cap = alqCap(), full = n >= cap;
      const brew = on ? '' : A.cur ? '<button class="btn" type="button" disabled>Caldeirão ocupado</button>' : full ? '<button class="btn" type="button" disabled>Prateleira cheia</button>' : `<button class="btn" type="button" data-brew="${k.id}" ${enchFree() >= c ? '' : 'disabled'}>Preparar ${priceH('rune', c)}</button>`;
      const vidros = `<span class="avv" role="img" aria-label="${n} de ${cap} prontos">${Array.from({ length: cap }, (_, i) => atImg('fr_' + k.id, i < n ? '' : 'no')).join('')}</span>`;
      return `<div class="avl alto${on ? ' on' : ''}${alqOn(k.id) ? ' ok' : ''}" style="--p1:${ALQ_COR[k.id]}"><div class="plc">${atImg('fr_' + k.id)}</div><div class="cx"><h3>${k.name}</h3><p class="efe"><b>${k.txt[0].toUpperCase() + k.txt.slice(1)}</b> por ${nfmt(alqDur(k), 1)} min</p><div class="ave">${vidros}<span class="avm">${n} de ${cap}</span></div>`
        + (alqOn(k.id) ? `<p class="avon">Faz efeito por <b data-aa="${k.id}"></b></p>` : '') + (on ? `<span class="runeBar"><i data-ap="${k.id}"></i></span><p class="avon">Fica pronto em <b data-at="${k.id}"></b></p>` : '')
        + `${brew || n ? `<div class="avb">${n ? `<button class="btn" type="button" data-drink="${k.id}">Beber</button>` : ''}${brew}</div>` : ''}</div></div>`; }).join('');
    $('alqList').querySelectorAll('[data-brew]').forEach(b => b.addEventListener('click', () => alqBrew(b.dataset.brew)));
    $('alqList').querySelectorAll('[data-drink]').forEach(b => b.addEventListener('click', () => alqDrink(b.dataset.drink)));
  }
  for (const k of ALQ) if (alqOn(k.id)) atTexto($('alqList').querySelector(`[data-aa="${k.id}"]`), atTempo((A.act[k.id] - now) / 1000));
  if (A.cur) { const f = Math.min(1, 1 - (A.end - now) / A.t), bar = $('alqList').querySelector(`[data-ap="${A.cur}"]`); if (bar) bar.style.width = (f * 100).toFixed(1) + '%'; atTexto($('alqList').querySelector(`[data-at="${A.cur}"]`), atTempo((A.end - now) / 1000)); }
}
const ALQ_COR = { vigor: '#7a3a48', fartura: '#7a5c1c', raposa: '#7a4424', estelar: '#34589a' }, RES_ART = { tratado: ['mana', '#22606c'], toque: ['hand', '#5c3494'], economia: ['coin', '#2c6236'], cronos: ['hourglass', '#2c4488'], cerco: ['sword', '#80282e'], fauna: ['paw', '#884a1c'] };
function renderLib() {
  if (curTab !== 'lib' || !S.res) return; const now = Date.now();
  const sig = RES.map(r => resLv(r.id)).join() + '|' + S.res.cur + '|' + RES.map(r => S.mana >= resCost(r, resLv(r.id)) ? 1 : 0).join('');
  if (sig !== RESV.sig) {
    RESV.sig = sig;
    const val = (r, l) => l ? r.txt(l).match(/\+?\d+%/)[0] : '0%';
    $('libList').innerHTML = RES.map(r => { const l = resLv(r.id), mx = l >= RES_MAX, on = S.res.cur === r.id, [ic, cor] = RES_ART[r.id];
      const btn = mx ? '<span class="selo">Completo</span>' : on ? `<span class="runeBar"><i data-rp="${r.id}"></i></span><p class="avon">Termina em <b data-rt="${r.id}"></b></p>` : S.res.cur ? '<button class="btn" type="button" disabled>Outro livro aberto</button>' : `<button class="btn" type="button" data-res="${r.id}" ${S.mana >= resCost(r, l) ? '' : 'disabled'}>Ler ${priceH('mana', resCost(r, l))}</button>`;
      return `<div class="avl alto${on ? ' on' : ''}" style="--p1:${cor}"><div class="plc livro">${atImg('lv_' + r.id)}${trIco(ic)}<span class="lv">Nível ${l} de ${RES_MAX}</span></div><div class="cx"><h3>${r.name}</h3><p>${r.d}</p><div class="avn"><b>${val(r, l)}</b>${mx ? '' : `${SETA_NUM}<b class="mais">${val(r, l + 1)}</b>`}</div>${mx || on ? '' : `<span class="avm">Leva ${atTempo(resTime(r, l))} de leitura</span>`}${btn}</div></div>`; }).join('');
    $('libList').querySelectorAll('[data-res]').forEach(b => b.addEventListener('click', () => resStart(b.dataset.res)));
  }
  if (S.res.cur) { const k = Math.min(1, 1 - (S.res.end - now) / S.res.t), bar = $('libList').querySelector(`[data-rp="${S.res.cur}"]`); if (bar) bar.style.width = (k * 100).toFixed(1) + '%'; atTexto($('libList').querySelector(`[data-rt="${S.res.cur}"]`), atTempo((S.res.end - now) / 1000)); }
}
const manaMult = () => fusMult() * leyMult() * pathMult() * treeMult() * moonMult() * floorMult() * runeMult() * achMult() * blessMul('prod') * buffMult() * serieMult() * focoMult() * globalMult() * (1 + relicVal('mana')) * (1 + armVal('altar')) * villageMult() * charmMult() * memMult();
// v254 (pedido do Vander): bônus pequenos juntos em dois grupos. Bônus da Vila (permanentes) e Encantos do dia (que passam)
const VILLAGE_PARTS = () => [['Pesca', fishMult()], ['Constelações', constMult()], ['Natal', xmasMult()], ['Festa do Ano', festaMult()], ['Mascote', petProdMult()], ['Biblioteca', resMult()], ['Têmpera da Forja', has('tempera') ? 1 + 0.05 * forgeLv() : 1], ['Runas do Cajado', frunMult()], ['Treinos', trnProd()]];
const CHARM_PARTS = () => [['Jardim', gardenMult()], ['Poço', wellMult()], ['Fartura', alqOn('fartura') ? 1.5 : 1], ['Clima', weatherMult()]];
const partsMul = L => L.reduce((m, p) => m * p[1], 1);
const villageMult = () => partsMul(VILLAGE_PARTS());
const charmMult = () => partsMul(CHARM_PARTS());
const partsTxt = L => L.filter(p => Math.abs(p[1] - 1) > 1e-6).map(p => `${p[0]} ${p[1] < 2 ? '+' + Math.round((p[1] - 1) * 100) + '%' : '×' + fmt2(p[1])}`).join(', ');
function genRate(g) { return g.rate * genMult(g.id) * manaMult(); }
function mps() { let t = 0; for (const g of GENS) t += (S.gens[g.id] || 0) * genRate(g); return t; }
function mpc() {
  if (desOn('maos')) return 1; let c = 1, reso = 0, mult = 1; // v289: desafio Mãos Atadas
  for (const u of UPGRADES) if (owns(u.id)) { if (u.kind === 'click') mult *= u.mult; if (u.kind === 'reso') reso += u.add; }
  mult *= (1 + 0.4 * enchOn('d_sombra')) * (1 + enchOn('d_lua')) * (1 + enchLvl('tempest')) * (enchLvl('cajastral') ? 2 : 1) * (1 + enchLvl('cometoque')) * marcoMul('click')
    * (1 + 0.4 * enchLvl('supernova')) * (enchLvl('cajinf') ? 2 : 1) * (enchLvl('selomarco') ? 1 + 0.1 * marco() : 1) * (1 + 0.2 * (CYC.phase === 'night' ? enchOn('d_ceifa') : enchOn('l_luz'))) * efM('click'); // v260, v272
  if (has('enxame')) c += S.gens.faisca;
  return ceuMul('click') * (c * mult * (1 + 0.1 * enchLvl('raiz')) * (1 + 0.5 * enchLvl('toque')) * (1 + enchLvl('maocristal')) * runeMult() * buffMult() * rainMult() * blessMul('click') * (1 + relicVal('click')) * afinMult() * petClickMult() * (1 + 0.1 * resLv('toque')) * forgeMult() * (alqOn('vigor') ? 3 : 1) * memMult() * trnMul('selo') + mps() * reso); // v291: a estrela dobra o toque inteiro, também a parte que vem da produção
}
const famDisc = () => (1 - 0.02 * enchLvl('sangueant') - 0.02 * enchLvl('pechincha')) * (1 - 0.01 * resLv('economia')); // Sangue Antigo
function costOf(g, n) { const o = S.gens[g.id]; return famDisc() * g.base * Math.pow(GROW, o) * (Math.pow(GROW, n) - 1) / (GROW - 1); }
function maxAfford(g) { const c0 = famDisc() * g.base * Math.pow(GROW, S.gens[g.id]); return Math.max(0, Math.min(famCap() - S.gens[g.id], Math.floor(Math.log(S.mana * (GROW - 1) / c0 + 1) / Math.log(GROW)))); }
const runeGainMult = () => (1 + 0.1 * enchLvl('bolsa') + 0.1 * enchLvl('fortuna') + 0.2 * enchLvl('heranca')) * (enchLvl('ciclo') ? 2 : 1) * marcoMul('rune') * ceuMul('rune') * efM('rune'); // v247: Herança e Ciclo Eterno; v249: prêmios dos marcos
// v253: as runas do Despertar crescem com o NÚMERO DE DÍGITOS da mana (log), não com a raiz: assim um bônus grande não vira uma avalanche de runas
const runeBaseOf = life => { const x = Math.log10(Math.max(1, life)) - RUNE_LOG0; return x <= 0 ? 0 : Math.pow(x, RUNE_POW); };
const runesFor = life => Math.floor(runeBaseOf(life) * runeGainMult());
// v253: o 1º Despertar garante pelo menos 3 runas
const awakeGain = () => { const g = runesFor(S.lifeMana); return g > 0 && !(S.awakenings > 0) ? Math.max(3, g) : g; };
// mana nesta torre que dá a runa número n
const runeManaFor = n => Math.pow(10, RUNE_LOG0 + Math.pow(n / runeGainMult(), 1 / RUNE_POW)); // Bolsa Rúnica + Fortuna Rúnica
const unlockedGen = gi => gi === 0 || S.gens[GENS[gi-1].id] > 0 || S.lifeMana >= GENS[gi].base * 0.5;
// batalha
function towerDps() {
  let d = 3; for (const g of GENS) d += S.gens[g.id] * g.atk;
  let m = 1; for (const u of UPGRADES) if (u.kind === 'dmg' && owns(u.id)) m *= u.mult;
  return d * m * (1 + 0.1 * resLv('cerco')) * bestMult() * (1 + 0.3 * enchOn('d_sangue')) * blessMul('dmg') * (1 + armVal('dano')) * (1 + relicVal('dmg')) * (1 + 0.2 * enchLvl('furia')) * (1 + 0.3 * enchLvl('furiaant')) * trnMul('esp') * (enchLvl('colosso') ? 2 : 1) * (1 + enchLvl('avatar')) * (1 + 0.25 * enchLvl('canhao')) * (enchLvl('titas') ? 3 : 1) * marcoMul('dmg') * runeDmg() * fluzMult() * efM('dmg') * desDmg() * ceuMul('dmg');
}
const cadMul = () => (1 + armVal('cad')) * (1 + relicVal('rate')), fireRate = () => Math.min(8, 1.2 * cadMul()); // v282: no máximo 8 disparos por segundo; o que passa disso vira dano em cada disparo (antes, acima de 1 disparo por quadro, o dano se perdia)
const shotDps = () => towerDps() * cadMul(); // v281 (pedido do Vander): atirar mais rápido também dá mais dano por segundo (antes cada tiro enfraquecia na mesma medida)
const spellDps = () => towerDps() * Math.sqrt(cadMul()); // pedido do Vander (2026-12-26): a cadência também fortalece os feitiços (raiz, para não apagarem a horda inteira); antes, no fim do jogo, um Raio no máximo valia só 4 s de tiros
const clickDmg = () => (5 + towerDps() * 0.4) * forgeMult() * (1 + armVal('toque')) * (1 + relicVal('cdmg')) * (owns('tre4') ? 2 : 1);
const slowMult = () => Math.max(0.5, 1 - armVal('gelo') - Math.min(relicVal('slow'), 0.15)); // v282 (pedido do Vander): com tudo no máximo os inimigos andam na metade da velocidade (antes, a um quarto)
const COLD_SPD = 0.35; // Nevasca e Furacão: velocidade de quem está congelado; não soma com o Fosso e o Sino (antes chegava a 9%)
const lootMult = () => upMul('awayloot') * (fortN() >= 5 ? 1.1 : 1) * upMul('lootx') * marcoMul('loot') * ceuMul('loot') * bestMult() * (1 + 0.15 * enchLvl('saque')) * (1 + 0.2 * enchLvl('pilhagem')) * (enchLvl('tesouro') ? 1 + 0.1 * marco() : 1) * (1 + 0.2 * enchOn('d_alma')) * blessMul('loot') * (1 + armVal('saque')) * (1 + relicVal('loot')) * trnMul('alqr') * efM('loot');
const waveHp = n => 15 * Math.pow(1.28, n - 1);
const waveCount = n => Math.min(6 + Math.floor(n * 0.8), 30);
const shardPer = n => Math.ceil(1 + n * 0.5);
const hordesOpen = () => fi() >= HORDE_FLOOR || (S.wave || 1) > 1; // v238: depois do Despertar a horda recomeça e só volta no Círculo 3

/* ================= NÚMEROS ================= */
const SUF = ['', ' mil', ' mi', ' bi', ' tri', ' quatri', ' quinti', ' sexti', ' septi', ' octi', ' noni', ' deci', ' undeci', ' duodeci', ' tredeci', ' quatuordeci', ' quindeci', ' sexdeci', ' septendeci', ' octodeci', ' novendeci', ' viginti', ' unviginti', ' duoviginti', ' treviginti', ' quatuorviginti', ' quinviginti', ' sexviginti', ' septenviginti', ' octoviginti'];
function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return n < 10 && n % 1 ? nfmt(n, 1) : nfmt(Math.floor(n));
  const i = Math.floor(Math.log10(n) / 3); if (i >= SUF.length) return n.toExponential(2).replace('.', ',');
  const v = n / Math.pow(1000, i);
  return nfmt(v, v < 100 ? 2 : 1) + SUF[i];
}
const fmt2 = n => n < 1000 ? nfmt(n, n < 10 ? 2 : 1) : fmt(n);
function fmtTime(sec) { sec = Math.max(0, Math.floor(sec)); const h = Math.floor(sec/3600), m = Math.floor(sec%3600/60), s = sec%60; return h ? `${h}h ${m}min` : m ? `${m}min ${s}s` : `${s}s`; }

