// Prints fixos: fotografa a mesma lista de telas em tamanho de celular e de PC, na versão anterior e na nova,
// e compara pixel a pixel. Tudo parado no mesmo instante (relógio falso, sorteios fixos, animações de CSS paradas),
// então duas versões que desenham igual dão diferença zero.
//
// Uso: node testes/prints.js                  compara o index.html da main (versão anterior) com o que src/ monta
//      node testes/prints.js --igual          igual, mas FALHA se qualquer tela mudar (versões de arrumação)
//      node testes/prints.js --antes A.html --depois B.html
// Resultado: testes/prints/<antes|depois|diferenca>/*.png e testes/prints/folha.png (telas que mudaram, lado a lado).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '..'), CACHE = path.join(__dirname, '.cache'), OUT = path.join(__dirname, 'prints');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const exigeIgual = process.argv.includes('--igual');
const LIMITE = 40; // até 40 pixels soltos diferentes contam como igual (a faísca na ponta do cajado muda uns 23 pixels entre duas fotos da mesma versão)

const TAMANHOS = {
  celular: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  pc: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
};
const ABAS = ['fam', 'upg', 'war', 'rel', 'pet', 'tre', 'lib', 'cos', 'awk'];
// a lista fixa de telas: nome -> o que fazer no jogo antes da foto
const TELAS = [
  ['01-topo', null],
  ...ABAS.map((t, i) => [`${String(i + 2).padStart(2, '0')}-aba-${t}`, `abrirAba('${t}')`]),
  ['11-arvore-runica', `abrirAba('awk'); document.getElementById('treeOpen').click()`],
  ['12-configuracoes', `document.getElementById('sndBtn').click()`],
  ['13-horda', `__sim('() => { startHorde(); }')`, 30], // 30 passos: a câmera sobe e os monstros saem da floresta
];
const GANCHO = 'window.__sim = s => eval(s)();\n';
const HORA = new Date('2026-12-15T15:00:00Z').getTime(); // de dia

function three() {
  const f = path.join(CACHE, 'package/build/three.min.js');
  if (!fs.existsSync(f)) { fs.mkdirSync(CACHE, { recursive: true }); execFileSync('npm', ['pack', 'three@0.149.0', '--silent'], { cwd: CACHE }); execFileSync('tar', ['xzf', 'three-0.149.0.tgz'], { cwd: CACHE }); }
  return fs.readFileSync(f, 'utf8');
}
function comGancho(html, destino) { // põe o gancho de teste logo antes de window.__t3 (o mesmo lugar do build.py --teste)
  if (!html.includes('window.__sim')) { const i = html.indexOf('\nwindow.__t3 = {'); if (i < 0) throw new Error('não achei window.__t3'); html = html.slice(0, i + 1) + GANCHO + html.slice(i + 1); }
  fs.writeFileSync(destino, html); return destino;
}

async function fotografar(browser, arquivo, pasta, THREE, save) {
  fs.mkdirSync(pasta, { recursive: true }); const erros = [];
  await Promise.all(Object.entries(TAMANHOS).map(async ([tam, opts]) => { // uma página por tamanho, as duas ao mesmo tempo; as telas são abertas em sequência
    const ctx = await browser.newContext({ ...opts, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
    const p = await ctx.newPage();
    await p.route('**/three.min.js', r => r.fulfill({ body: THREE, contentType: 'application/javascript' }));
    p.on('pageerror', e => erros.push(`${tam}: ${e.message}`));
    await p.clock.install({ time: HORA - 1000 }); await p.clock.pauseAt(HORA); // relógio parado: só anda quando o teste manda
    await p.addInitScript(() => { window.__fotosJa = true; }); // as fotos das abas saem de uma vez, sem pausas
    await p.addInitScript(([save, hora]) => {
      // __semPintar: o jogo anda e monta cada quadro, mas a torre só é pintada na hora da foto (sem placa de vídeo, pintar é o que demora). As miniaturas, fora da página, são sempre pintadas
      const G = WebGL2RenderingContext.prototype; for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { const o = G[f]; G[f] = function (...a) { if (!window.__semPintar || !this.canvas.isConnected) o.apply(this, a); }; }
      const p0 = Date.now(); performance.now = () => Date.now() - p0; // mesmo ponto de partida em toda foto
      const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => raf(() => cb(performance.now()));
      let a = 20261215; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      const s = JSON.parse(save); s.lastSave = hora; s.lastGift = hora; s.started = hora; localStorage.setItem('torre-das-runas-v1', JSON.stringify(s));
      localStorage.setItem('torre-som', '0'); localStorage.setItem('torre-gfx', JSON.stringify({ auto: false })); // o robô não tem placa de vídeo: sem a nitidez automática, que baixaria a imagem
      // transições e animações de CSS correm no relógio de verdade: aqui elas pulam direto para o fim
      document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important}'; document.head.appendChild(st); });
      window.abrirAba = t => { const b = document.querySelector(`.tabs button[data-tab="${t}"]`); const p = document.getElementById('panel-' + t); b.click(); if (p.hidden || document.querySelector('.book.min, body.sheetmin')) b.click(); };
      window.fecharTudo = () => { const ts = document.getElementById('toast'); if (ts) ts.innerHTML = ''; document.querySelectorAll('#treeView,#giftView,#awayView,#introUi,#openView').forEach(v => v.hidden = true); const sp = document.getElementById('sndPanel'); if (sp && !sp.hidden) document.getElementById('sndBtn').click(); };
    }, [save, HORA]);
    await p.goto('file://' + arquivo, { timeout: 120000 });
    for (let i = 0; i < 1200 && !(await p.evaluate(() => window.__booted && window.__artes !== 0)); i++) await new Promise(r => setTimeout(r, 100)); // espera sem andar o relógio do jogo
    await p.evaluate(() => { window.__semPintar = true; return document.fonts.ready; });
    // sempre o mesmo instante, não importa quanto o jogo demorou para abrir
    await p.evaluate(() => fecharTudo()); await p.clock.fastForward(17); // a abertura do app (v283) sai antes de contar o tempo
    await p.clock.fastForward(8000); await p.clock.fastForward(17); // pular o tempo sem desenhar cada quadro (o 3D no robô é lento)
    for (const [nome, acao, passos = 1] of TELAS) {
      await p.evaluate(() => fecharTudo());
      if (acao) await p.evaluate(acao);
      for (let k = 0; k < passos; k++) await p.clock.fastForward(passos > 1 ? 150 : 400);
      await p.clock.fastForward(17);
      await p.evaluate(() => { window.__semPintar = false; __t3.renderer().render(__t3.scene(), __t3.camera()); window.__semPintar = true; });
      await p.screenshot({ path: path.join(pasta, `${tam}-${nome}.png`), animations: 'disabled', caret: 'hide' });
    }
    await ctx.close();
  }));
  return erros;
}

// compara dentro do navegador (sem instalar nada): conta pixels diferentes e desenha a diferença em vermelho
async function comparar(browser, nomes) {
  const p = await browser.newPage(); const res = [];
  for (const n of nomes) {
    const a = 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, 'antes', n)).toString('base64');
    const b = 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, 'depois', n)).toString('base64');
    const r = await p.evaluate(async ([a, b]) => {
      const load = s => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = s; });
      const [A, B] = await Promise.all([load(a), load(b)]); const w = Math.max(A.width, B.width), h = Math.max(A.height, B.height);
      const px = im => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, w, h).data; };
      const da = px(A), db = px(B), c = new OffscreenCanvas(w, h), x = c.getContext('2d'), out = x.createImageData(w, h); let dif = 0;
      for (let i = 0; i < da.length; i += 4) {
        const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
        const g = (db[i] + db[i + 1] + db[i + 2]) / 12;
        if (d > 16) { dif++; out.data[i] = 255; out.data[i + 1] = 0; out.data[i + 2] = 0; } else { out.data[i] = out.data[i + 1] = out.data[i + 2] = g; }
        out.data[i + 3] = 255;
      }
      x.putImageData(out, 0, 0); const blob = await c.convertToBlob(); const buf = new Uint8Array(await blob.arrayBuffer());
      let s = ''; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode(...buf.subarray(i, i + 32768));
      return { dif, total: w * h, png: btoa(s) };
    }, [a, b]);
    fs.mkdirSync(path.join(OUT, 'diferenca'), { recursive: true });
    if (r.dif) fs.writeFileSync(path.join(OUT, 'diferenca', n), Buffer.from(r.png, 'base64'));
    res.push({ n, dif: r.dif, pct: r.dif / r.total * 100 });
  }
  await p.close(); return res;
}

async function folha(browser, mudaram) { // antes | depois | diferença, uma linha por tela que mudou
  const p = await browser.newPage({ viewport: { width: 1500, height: 800 } });
  const img = (d, n) => `<img src="data:image/png;base64,${fs.readFileSync(path.join(OUT, d, n)).toString('base64')}">`;
  await p.setContent(`<style>body{margin:0;background:#15182a;color:#fff;font:16px sans-serif}div{display:flex;gap:8px;padding:8px;align-items:flex-start}h3{margin:8px}img{width:32%;border:1px solid #444}</style>` +
    mudaram.map(m => `<h3>${m.n} (${m.pct.toFixed(2)}% mudou)</h3><div>${img('antes', m.n)}${img('depois', m.n)}${img('diferenca', m.n)}</div>`).join(''));
  await p.screenshot({ path: path.join(OUT, 'folha.png'), fullPage: true }); await p.close();
}

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(CACHE, { recursive: true });
  let antes = arg('--antes'), depois = arg('--depois');
  if (!antes) { // versão anterior = index.html da main
    try { execFileSync('git', ['fetch', '-q', 'origin', 'main'], { cwd: RAIZ }); } catch (e) {}
    antes = path.join(CACHE, 'antes-main.html'); fs.writeFileSync(antes, execFileSync('git', ['show', 'origin/main:index.html'], { cwd: RAIZ, maxBuffer: 1 << 26 }));
  }
  if (!depois) { depois = path.join(CACHE, 'depois.html'); execFileSync('python3', [path.join(RAIZ, 'build.py'), '--teste', depois], { stdio: 'ignore' }); }
  antes = comGancho(fs.readFileSync(antes, 'utf8'), path.join(CACHE, 'p-antes.html'));
  depois = comGancho(fs.readFileSync(depois, 'utf8'), path.join(CACHE, 'p-depois.html'));
  const THREE = three(), save = fs.readFileSync(path.join(__dirname, 'save-prints.json'), 'utf8');
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  // as fotos da versão anterior só mudam quando a main ou este teste mudam: ficam guardadas para a próxima vez
  const guarda = path.join(CACHE, 'prints-antes-' + crypto.createHash('sha1').update(fs.readFileSync(antes)).update(save).update(THREE).update(fs.readFileSync(__filename)).digest('hex').slice(0, 12));
  const anterior = async () => {
    const d = path.join(OUT, 'antes');
    if (fs.existsSync(path.join(guarda, 'erros.json'))) { fs.cpSync(guarda, d, { recursive: true }); fs.rmSync(path.join(d, 'erros.json')); return JSON.parse(fs.readFileSync(path.join(guarda, 'erros.json'), 'utf8')); }
    const e = await fotografar(browser, antes, d, THREE, save); fs.cpSync(d, guarda, { recursive: true }); fs.writeFileSync(path.join(guarda, 'erros.json'), JSON.stringify(e)); return e;
  };
  const [e1, e2] = await Promise.all([anterior(), fotografar(browser, depois, path.join(OUT, 'depois'), THREE, save)]);
  const nomes = fs.readdirSync(path.join(OUT, 'depois')).sort();
  const res = await comparar(browser, nomes), mudaram = res.filter(r => r.dif > LIMITE);
  if (mudaram.length) await folha(browser, mudaram);
  await browser.close();
  res.forEach(r => console.log(`${r.dif > LIMITE ? 'MUDOU' : 'igual'}  ${r.n}${r.dif ? `  (${r.dif} pixels, ${r.pct.toFixed(3)}%)` : ''}`));
  if (e2.length) console.log('Erros na versão nova:', e2.slice(0, 5));
  console.log(`${nomes.length} telas, ${mudaram.length} mudaram.${mudaram.length ? ' Veja testes/prints/folha.png' : ''}`);
  process.exit((exigeIgual && mudaram.length > 0) || e2.length > e1.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
