// Abre o jogo atual (montado de src/) num navegador sem tela, com o relógio parado, para tirar dele os modelos e as contas.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '../..'), CACHE = path.join(RAIZ, 'testes/.cache');
const HORA = new Date('2026-12-15T15:00:00Z').getTime(); // terça-feira, de dia, sem festa nem Bênção do Dia
module.exports = async function abrir(save) {
  const f = path.join(CACHE, 'package/build/three.min.js');
  if (!fs.existsSync(f)) { fs.mkdirSync(CACHE, { recursive: true }); execFileSync('npm', ['pack', 'three@0.149.0', '--silent'], { cwd: CACHE }); execFileSync('tar', ['xzf', 'three-0.149.0.tgz'], { cwd: CACHE }); }
  const html = path.join(CACHE, 'unity.html'); execFileSync('python3', [path.join(RAIZ, 'build.py'), '--teste', html], { stdio: 'ignore' });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
  const p = await ctx.newPage(); p.on('pageerror', e => console.error('erro na página:', e.message));
  await p.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(f, 'utf8'), contentType: 'application/javascript' }));
  await p.clock.install({ time: HORA - 1000 }); await p.clock.pauseAt(HORA);
  await p.addInitScript(([save, hora]) => {
    window.__fotosJa = true; const G = WebGL2RenderingContext.prototype;
    for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { const o = G[f]; G[f] = function (...a) { if (!window.__semPintar || !this.canvas.isConnected) o.apply(this, a); }; }
    window.__semPintar = true; let a = 20261215; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    save.lastSave = save.started = hora; save.gift = { last: '2026-12-15', streak: 1, total: 1 };
    localStorage.setItem('torre-das-runas-v1', JSON.stringify(save)); localStorage.setItem('torre-som', '0'); localStorage.setItem('torre-gfx', JSON.stringify({ auto: false }));
  }, [save, HORA]);
  await p.goto('file://' + html, { timeout: 120000 });
  for (let i = 0; i < 900 && !(await p.evaluate(() => window.__booted && window.__artes !== 0)); i++) await new Promise(r => setTimeout(r, 100));
  await p.evaluate(() => document.querySelectorAll('#openView,#introUi,#giftView,#awayView').forEach(v => v.hidden = true));
  await p.clock.fastForward(17); await p.clock.fastForward(4000); await p.clock.fastForward(17);
  return { browser, p, sim: (fn, arg) => p.evaluate(([s, a]) => { window.__arg = a; return window.__sim(s); }, [String(fn), arg]) };
};
