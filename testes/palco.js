// Peças comuns dos testes que abrem o jogo com o relógio na mão (desafios.js, chefes.js...). Não é um teste.
// O relógio e os quadros só andam com __anda(n) (n quadros de 0,1 s); __pula(ms) só adianta a hora; __des(false) pula o desenho, que é lento sem placa de vídeo.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '..'), CACHE = path.join(__dirname, '.cache');
const TELA = { pc: { viewport: { width: 1366, height: 768 } }, celular: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };
function three() {
  const f = path.join(CACHE, 'package/build/three.min.js');
  if (!fs.existsSync(f)) { fs.mkdirSync(CACHE, { recursive: true }); execFileSync('npm', ['pack', 'three@0.149.0', '--silent'], { cwd: CACHE }); execFileSync('tar', ['xzf', 'three-0.149.0.tgz'], { cwd: CACHE }); }
  return fs.readFileSync(f, 'utf8');
}
// palco(nome, titulo, { parte: async ({ abrir, foto, ok }) => ... }): monta o jogo, roda as partes juntas e sai com erro se algo falhar
async function palco(nome, titulo, partes) {
  const OUT = path.join(__dirname, nome), arquivo = path.join(CACHE, `jogo-${nome}.html`), falhas = [];
  fs.mkdirSync(OUT, { recursive: true }); const T3 = three(); execFileSync('python3', [path.join(RAIZ, 'build.py'), '--teste', arquivo], { stdio: 'ignore' });
  const ok = (c, m) => { if (!c) { falhas.push(m); console.log('  ERRO ' + m); } };
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  // muda: objeto juntado ao save de teste, ou null para começar um jogo novo
  async function abrir(tela, muda = {}) {
    const ctx = await browser.newContext({ ...TELA[tela], deviceScaleFactor: 1, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) erros.push(m.text().slice(0, 300)); });
    await p.route('**/three.min.js', r => r.fulfill({ body: T3, contentType: 'application/javascript' })); if (!process.env.FONTES) await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    const hora = Date.parse('2027-08-10T15:00:00Z'); let s = null;
    if (muda) { s = JSON.parse(fs.readFileSync(path.join(__dirname, 'save-prints.json'), 'utf8')); s.lastSave = s.lastGift = s.started = hora; s.castle = 5; Object.assign(s, muda); }
    await p.addInitScript(() => { window.__fotosJa = true; }); // as fotos das abas saem de uma vez, sem pausas
    await p.addInitScript(([s, hora]) => {
      if (s) localStorage.setItem('torre-das-runas-v1', s); localStorage.setItem('torre-som', '0'); localStorage.setItem('torre-gfx', JSON.stringify({ auto: false }));
      let T = 1000, q = []; const RD = Date; window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(hora + T); } static now() { return hora + T; } }; performance.now = () => T;
      window.requestAnimationFrame = f => { q.push(f); return q.length; }; window.__pula = ms => { T += ms; };
      window.__anda = n => { for (let i = 0; i < n; i++) { T += 100; const c = q; q = []; c.forEach(f => f(T)); } };
    }, [s && JSON.stringify(s), hora]);
    await p.goto('file://' + arquivo, { timeout: +process.env.ESPERA || 120000 }); await p.waitForFunction(() => window.__booted && window.__artes !== 0 && window.__sim, null, { timeout: +process.env.ESPERA || 120000, polling: 200 });
    await p.evaluate(() => { const r = __t3.renderer(); r.__r = r.render; window.__des = on => { r.render = on ? r.__r : () => {}; }; __des(false); __sim('() => { DUEL.next = 1e6; INTRO.on = false; OPEN.on = false; S.intro = 1; S.gift.last = dayStr(); CYC.phase = "day"; CYC.left = 1e6; }'); ['openView', 'giftView', 'awayView', 'introUi'].forEach(i => { const e = document.getElementById(i); if (e) e.hidden = true; }); __anda(12); });
    return { p, ctx, erros, sim: f => p.evaluate(f => __sim(f), typeof f === 'function' ? f.toString() : f) };
  }
  const foto = async (p, n) => { await p.evaluate(() => { document.getElementById('toast').innerHTML = ''; __des(true); __anda(1); __des(false); }); await p.screenshot({ path: path.join(OUT, n + '.png'), animations: 'disabled' }); };
  await Promise.all(Object.entries(partes).map(([n, f]) => f({ abrir, foto, ok }).catch(e => { falhas.push(`${n}: ${e.message.slice(0, 500)}`); })));
  await browser.close(); if (falhas.length) { console.log('\nFALHOU:\n- ' + falhas.join('\n- ')); process.exit(1); } console.log('\nPASSOU: ' + titulo + '.');
}
module.exports = { palco, three };
