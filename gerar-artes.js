// Desenha todas as artes 3D do jogo uma vez e guarda em artes-prontas.js, para o jogador não precisar desenhar ao abrir.
// Rodar sempre que o código de arte mudar (o build.py --conferir avisa):  node gerar-artes.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const RAIZ = __dirname, CACHE = path.join(RAIZ, 'testes/.cache');

function three() {
  const f = path.join(CACHE, 'package/build/three.min.js');
  if (!fs.existsSync(f)) { fs.mkdirSync(CACHE, { recursive: true }); execFileSync('npm', ['pack', 'three@0.149.0', '--silent'], { cwd: CACHE }); execFileSync('tar', ['xzf', 'three-0.149.0.tgz'], { cwd: CACHE }); }
  return fs.readFileSync(f, 'utf8');
}

// roda dentro do jogo
const COLHER = `async () => {
  window.__fotosJa = true;
  const espera = async () => { await atFila; await COSF.fila; };
  VILAS.forEach(V => { for (let n = 0; n <= VILA_MAX; n++) atFoto('vila.' + V.id + '.' + n); });
  REINOS.forEach(k => { for (let n = 0; n <= AMZ_MAX; n++) atFoto('praca.' + k.id + '.' + n); });
  for (let n = 0; n <= 5; n++) atFoto('fort.x.' + n);
  FESTAS.filter(f => f.id !== 'natal').forEach(f => atFoto('festa.' + f.id));
  const skins = S.skins, caminho = S.path;
  const padrao = Object.fromEntries(Object.keys(SKINS).map(t => [t, SKINS[t][0].id]));
  for (const veste of [{}, padrao]) {
    S.skins = { ...veste };
    PET_ST.forEach((_, i) => { petFoto(i); petDeitado(i); });
    ['luz', 'trevas'].forEach(p => caminhoFoto(p));
  }
  S.skins = { ...padrao };
  Object.keys(SKINS).forEach(t => SKINS[t].forEach(s => cosFoto(t + ':' + s.id)));
  await espera(); S.skins = skins;
  for (let l = 1; l <= CASTLE_MAX; l++) castFoto(l);
  ['torre', 'patio', 'jardim', 'poco', 'lago'].forEach(k => castFoto(k));
  FISH.forEach(f => castFoto('peixe:' + f.id));
  for (const p of ['', 'luz', 'trevas']) { S.path = p; for (let i = 0; i < FORGE.length; i++) cajadoFoto(i, 0); }
  S.path = caminho; bauFoto();
  FOES.forEach(f => foeThumb(f));
  await espera();

  // retratos dos familiares com o visual comprado também
  const retratos = await jogoBancoCru(null, THUMB_KEY) || {};
  const tinha = { ...S.upgrades }; GENS.forEach(g => { S.upgrades['look_' + g.id] = true; });
  GENS.forEach(g => galeriaFoto(g.id)); await makeThumbnails(); await new Promise(r => setTimeout(r, 500)); Object.assign(retratos, await jogoBancoCru(null, THUMB_KEY)); GENS.forEach(g => { delete S.upgrades['look_' + g.id]; }); GENS.forEach(g => galeriaFoto(g.id)); S.upgrades = tinha;

  const banco = { [THUMB_KEY]: retratos, 'torre-monstros': { sig: BESTV.sig, pics: { ...BESTV.pics } } };
  for (const k of ['torre-icones-3d', ARTE_KEY, GUERRA_KEY, HORDA_KEY, ESCUDO_KEY, MER_KEY, BONUS_KEY, COLECAO_KEY, DESPERTAR_KEY, 'torre-toca', GALERIA_KEY, TREINO_KEY, JOGO_KEY]) banco[k] = await jogoBancoCru(null, k);
  banco[ATIV_KEY] = atPac; banco[COS_KEY] = COSF.c;
  const memoria = { cast: CASTF, caminho: CAMF, cajado: [...CAJADO_IMG], raposa: [...PETF], galeria: [...GALF], bau: BAU_IMG };

  // as imagens em PNG viram WebP, que pesa bem menos
  const feitas = new Map();
  const leve = async u => {
    if (feitas.has(u)) return feitas.get(u);
    const i = new Image(); i.src = u; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0);
    const w = c.toDataURL('image/webp', 0.9), r = w.length < u.length ? w : u; feitas.set(u, r); return r;
  };
  const anda = async o => {
    if (typeof o === 'string') {
      if (o.startsWith('data:image/png')) return leve(o);
      const m = o.match(/data:image\\/png;base64,[A-Za-z0-9+\\/=]+/g); let s = o; if (m) for (const u of m) s = s.replace(u, await leve(u)); return s;
    }
    if (Array.isArray(o)) { const a = []; for (const x of o) a.push(await anda(x)); return a; }
    if (o && typeof o === 'object') { const r = {}; for (const k in o) r[k] = await anda(o[k]); return r; }
    return o;
  };
  return JSON.stringify({ selo: ARTE_SELO, banco: await anda(banco), memoria: await anda(memoria) });
}`;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'artes-')), html = path.join(dir, 'jogo.html');
  execFileSync('python3', [path.join(RAIZ, 'build.py'), '--teste', html]);
  const THREE = three(), browser = await chromium.launch(), p = await browser.newPage({ viewport: { width: 390, height: 844 } }), erros = [];
  p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (/arte fora|3D falhou/.test(m.text())) erros.push(m.text()); });
  await p.addInitScript(() => { window.__fotosJa = true; });
  await p.route('**/three.min.js', r => r.fulfill({ body: THREE, contentType: 'application/javascript' }));
  await p.route('**/artes-prontas.js*', r => r.fulfill({ body: '', contentType: 'application/javascript' })); // desenha tudo de novo, sem aproveitar as antigas
  await p.goto('file://' + html, { timeout: 200000 });
  await p.waitForFunction(() => window.__artes === 1, null, { timeout: 600000, polling: 500 });
  const json = await p.evaluate(c => window.__sim(c), COLHER);
  await browser.close(); fs.rmSync(dir, { recursive: true, force: true });
  if (erros.length) { console.error('erros ao desenhar:', erros.slice(0, 8)); process.exit(1); }
  const d = JSON.parse(json);
  fs.writeFileSync(path.join(RAIZ, 'artes-prontas.js'), `/* feito por gerar-artes.js, não editar. selo ${d.selo} */\nwindow.PRONTAS = ${json};\n`);
  console.log('artes-prontas.js: %d KB', Math.round(fs.statSync(path.join(RAIZ, 'artes-prontas.js')).size / 1024));
  const tam = o => Math.round(JSON.stringify(o).length / 1024);
  for (const [k, v] of Object.entries(d.banco).concat(Object.entries(d.memoria))) console.log('  %s: %d KB', k, tam(v || ''));
})();
