// Livro História da Torre: passa o texto (Resources/historia.json) e os seis desenhos (Resources/Historia/0 a 5.png) do jogo do navegador para o Unity.
// node exportar-historia.js <historia.js> <corpo.html>   (enquanto o livro não sai no navegador, os dois ficam no branch claude/project-thread-f3jfe7)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'); const [, , arq, corpo] = process.argv, R = path.join(__dirname, '../TorreDasRunas/Assets/Resources');
(async () => {
  const js = fs.readFileSync(arq, 'utf8'), html = fs.readFileSync(corpo, 'utf8'), defs = html.slice(html.indexOf('<defs>', html.indexOf('hdefs')) + 6, html.indexOf('</defs>', html.indexOf('hdefs')));
  const b = await chromium.launch(), p = await b.newPage(); await p.setContent('<canvas id=a width=800 height=600></canvas>');
  const r = await p.evaluate(async ([js, defs]) => {
    const corta = (a, b) => { const i = js.indexOf(a); return js.slice(i, js.indexOf(b, i)); };
    const livro = new Function('S', 'marco', corta('const HIST_NOME', 'const HIST_INI') + ';return HIST;')({}, () => 0);
    const svg = new Function(corta('const HK = ', 'const histCena') + ';return HIST_CENA.map((_, c) => histSvg(c));')();
    const capitulos = livro.map(C => ({ titulo: C.t, quem: C.quem, paginas: C.p.map(q => { const m = q[0][0].match(/horda (\d+)/), k = q[0][0].match(/Marco (\d+)/); return { horda: m ? +m[1] : 0, marco: k ? +k[1] : 0, texto: q[1], quem: q[2] || C.quem }; }) }));
    const fotos = []; for (const s of svg) {
      const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 400 300"><defs>${defs}</defs>${s}</svg>`); });
      const a = document.createElement('canvas'); a.width = 800; a.height = 600; const g = a.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#f2e3bc'; g.fillRect(0, 0, 800, 600); g.globalCompositeOperation = 'multiply'; g.drawImage(im, 0, 0); fotos.push(a.toDataURL('image/png').split(',')[1]);
    } return { capitulos, fotos };
  }, [js, defs]);
  await b.close(); fs.mkdirSync(path.join(R, 'Historia'), { recursive: true }); r.fotos.forEach((f, i) => fs.writeFileSync(path.join(R, 'Historia', i + '.png'), Buffer.from(f, 'base64')));
  fs.writeFileSync(path.join(R, 'historia.json'), JSON.stringify({ capitulos: r.capitulos }, null, 1)); console.log(r.capitulos.map(c => c.paginas.length), r.fotos.length);
})();
