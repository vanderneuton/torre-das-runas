// Roda todos os testes, vários ao mesmo tempo, e mostra um resumo curto com o tempo de cada um.
// Uso: node testes/tudo.js                     todos (é o que o antes-de-publicar.sh chama)
//      node testes/tudo.js --igual             versão de arrumação: nenhuma tela pode mudar
//      node testes/tudo.js reino chefes        só esses (para refazer só o que falhou)
// O registro completo de cada teste fica em testes/registros/NOME.txt. No resumo só aparece inteiro o do que falhou.
const fs = require('fs'), os = require('os'), path = require('path'), { spawn, execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '..'), REG = path.join(__dirname, 'registros');
// os mais demorados primeiro, para não sobrar um comprido no fim. peso = quantos lugares da fila o teste ocupa
const TESTES = [
  ['ritmo', 'ritmo da economia (12 dias de robô)', 1],
  ['desempenho', 'peso de cada tela no PC e no celular, e checagem de memória', 2],
  ['copia', 'cópia de segurança do progresso', 1],
  ['prints', 'prints fixos, comparados com a versão da main', 2],
  ['reino', 'Reino Vivo: vilarejos, reinos e Fortaleza Sombria', 2],
  ['festas', 'festas do ano, cada uma na sua data', 2],
  ['desafios', 'Desafios do Despertar: regras, metas e prêmios', 1],
  ['abas', 'abas que abrem aos poucos, num jogo novo', 1],
  ['chefes', 'golpes dos chefes: defender, deixar passar e avisos na tela', 1],
  ['ceu', 'Céu do Arquimago: estrelas, missões e prêmios', 1],
  ['avisos', 'feitiços e duelo sem avisos, e o moinho do ícone do Reino Vivo', 1],
  ['toques', 'toques com vários dedos, zoom e limite por segundo', 1],
  ['fusao', 'Fusão de Runas: fundir sempre aumenta o bônus', 1],
  ['hordas', 'pulo das hordas fracas, Colheita da Noite e feitiços', 1],
  ['historia', 'História da Torre: páginas, leitura e prêmios', 1],
];
// arquivos de testes/ que não são testes
const PECAS = ['tudo', 'palco'];

(async () => {
  const args = process.argv.slice(2), igual = args.includes('--igual'), so = args.filter(a => !a.startsWith('--')), t0 = Date.now(), seg = t => Math.round((Date.now() - t) / 1000);
  const estranhos = [...so.filter(n => !TESTES.some(t => t[0] === n)).map(n => `não existe o teste "${n}"`),
    ...fs.readdirSync(__dirname).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3)).filter(n => !PECAS.includes(n) && !TESTES.some(t => t[0] === n)).map(n => `testes/${n}.js não está na lista de testes/tudo.js e nunca rodaria`)];
  if (estranhos.length) { console.log('ERRO: ' + estranhos.join('\nERRO: ')); process.exit(1); }
  try { execFileSync('python3', ['build.py', '--conferir'], { cwd: RAIZ, stdio: 'inherit' }); } catch (e) { process.exit(1); }
  fs.mkdirSync(REG, { recursive: true }); require('./palco').three(); // baixa o three.js uma vez só, antes de os testes começarem juntos
  const lugares = Math.max(2, os.cpus().length), fila = TESTES.filter(t => !so.length || so.includes(t[0])), falhou = []; let livres = lugares;
  await new Promise(fim => {
    let rodando = 0;
    const roda = ([nome, sobre, peso]) => {
      const t = Date.now(), L = []; livres -= peso; rodando++;
      const f = spawn('node', [path.join(__dirname, nome + '.js'), ...(igual && nome === 'prints' ? ['--igual'] : [])], { cwd: RAIZ });
      f.stdout.on('data', d => L.push(d)); f.stderr.on('data', d => L.push(d));
      f.on('close', c => {
        const txt = Buffer.concat(L).toString(); fs.writeFileSync(path.join(REG, nome + '.txt'), txt); livres += peso; rodando--;
        console.log(`${c === 0 ? 'ok    ' : 'FALHOU'} ${nome.padEnd(11)} ${String(seg(t)).padStart(4)} s  ${sobre}`);
        if (c !== 0) { falhou.push(nome); console.log(txt.trim().split('\n').slice(-40).map(l => '       | ' + l.slice(0, 600)).join('\n')); }
        else if (nome === 'prints') console.log('       | ' + txt.trim().split('\n').filter(l => /^MUDOU|telas,/.test(l)).join('\n       | '));
        else if (nome === 'desempenho') console.log('       | ' + txt.split('\n').filter(l => /^(PC|Celular|resumo|memória)/.test(l)).join('\n       | '));
        proximo();
      });
    };
    const proximo = () => {
      while (fila.length && fila[0][2] <= livres) roda(fila.shift()); // sempre na ordem: um pequeno não passa na frente e deixa um grande por último
      if (!fila.length && !rodando) fim();
    };
    proximo();
  });
  if (falhou.length) { console.log(`\nFALHOU em ${seg(t0)} s: ${falhou.join(', ')}. A versão não deve sair.\nDepois de consertar, refaça só o que falhou: node testes/tudo.js ${falhou.join(' ')}`); process.exit(1); }
  console.log(so.length ? `\nPassou: ${so.join(', ')} (${seg(t0)} s). Faltam os outros para publicar.` : `\nTudo certo para publicar (${seg(t0)} s).`);
})();
