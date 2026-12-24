/* ================= CÓPIA DE SEGURANÇA (v285, pedido do Vander) =================
   O progresso fica guardado só no navegador do aparelho. Aqui ele vira um código (ou um arquivo de texto com o mesmo código) que dá para guardar
   e usar em qualquer aparelho. Formato: TORRE1.<conferência>.<progresso em base64>. A conferência descobre código cortado ou trocado. */
const BKP = { PRE: 'TORRE1', ANTES: 'torre-das-runas-antes', DATA: 'torre-copia-data', pend: null, view: $('bkView') };
function bkpHash(bytes) { let h = 0x811c9dc5; for (const b of bytes) h = Math.imul(h ^ b, 0x01000193) >>> 0; return h.toString(16).padStart(8, '0'); }
function bkpCode(json) { const u = new TextEncoder().encode(json); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return `${BKP.PRE}.${bkpHash(u)}.${btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`; }
// tira do texto o que poderia virar HTML nas telas: um código pode vir de outra pessoa
function bkpClean(v) {
  if (typeof v === 'string') return v.replace(/[<>"`&]/g, '');
  if (Array.isArray(v)) return v.map(bkpClean);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) if (/^[\w-]+$/.test(k) && k !== '__proto__') o[k] = bkpClean(v[k]); return o; }
  return v;
}
function bkpCheck(d) { // tem que parecer um progresso da Torre: os campos básicos no tipo certo, e os outros no mesmo tipo de um jogo novo
  if (!d || typeof d !== 'object' || Array.isArray(d) || !d.gens || typeof d.gens !== 'object' || !Number.isFinite(d.lifeMana) || !Number.isFinite(d.mana)) return null;
  const c = bkpClean(d), base = fresh();
  for (const k of Object.keys(base)) if (k in c && base[k] !== null && c[k] !== null && (typeof c[k] !== typeof base[k] || Array.isArray(c[k]) !== Array.isArray(base[k]))) delete c[k];
  return c;
}
function bkpRead(txt) { // devolve { d } ou { err }
  const t = String(txt || '').replace(/[\s\u200b\ufeff]+/g, ''), m = t.match(/TORRE1\.([0-9a-f]{8})\.([\w-]+)/);
  if (!m) return { err: t.includes('TORRE1') ? 'O código está incompleto. Copie de novo, do começo ao fim.' : 'Isso não é um código da Torre das Runas. Ele começa com TORRE1.' };
  try {
    const s = atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), u = Uint8Array.from(s, x => x.charCodeAt(0));
    if (bkpHash(u) !== m[1]) throw 0;
    const d = bkpCheck(JSON.parse(new TextDecoder().decode(u))); return d ? { d } : { err: 'O código não tem um progresso válido.' };
  } catch (e) { return { err: 'O código está incompleto ou foi alterado. Copie de novo, do começo ao fim.' }; }
}
const bkpGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const bkpWhen = t => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
function bkpMsg(id, txt, bad) { const e = $(id); e.textContent = txt; e.classList.toggle('bad', !!bad); }
function bkpLast() { const t = +bkpGet(BKP.DATA); $('bkLast').textContent = t ? `Última cópia: ${bkpWhen(t)}` : 'Você ainda não fez nenhuma cópia.'; }
function bkpDone(txt) { try { localStorage.setItem(BKP.DATA, Date.now()); } catch (e) {} bkpLast(); bkpMsg('bkOut', txt); }
function bkpOpen() {
  BKP.pend = null; $('bkIn').value = ''; $('bkCode').hidden = true; $('bkPrev').hidden = true; bkpMsg('bkOut', ''); bkpMsg('bkErr', '');
  $('bkUndo').hidden = !bkpGet(BKP.ANTES); BKP.view.hidden = false; $('bkFile').focus();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {} // pede ao navegador para não apagar o progresso sozinho
}
function bkpClose() { BKP.view.hidden = true; BKP.pend = null; $('sndBtn').focus(); }
async function bkpCopy() {
  save(); const code = bkpCode(JSON.stringify(S));
  try { await navigator.clipboard.writeText(code); $('bkCode').hidden = true; bkpDone('Código copiado! Cole em um lugar seguro, como uma nota ou uma mensagem para você.'); }
  catch (e) { const c = $('bkCode'); c.value = code; c.hidden = false; c.focus(); c.select(); bkpMsg('bkOut', 'Selecione o código abaixo e copie.'); }
}
async function bkpFile() {
  save(); const n = new Date(), p = x => String(x).padStart(2, '0'), name = `torre-das-runas-${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}.txt`, code = bkpCode(JSON.stringify(S));
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare) { // no celular, abre a tela de compartilhar (o app instalado no iPhone não baixa arquivos direito)
    try { const f = new File([code], name, { type: 'text/plain' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return bkpDone('Arquivo pronto! Guarde em um lugar seguro.'); } }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([code], { type: 'text/plain' })); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  bkpDone(`O arquivo ${name} foi para os seus downloads.`);
}
function bkpRow(d) { let c = 1; try { c = fi(d) + 1; } catch (e) {} return [`Círculo Estelar ${c}`, `${fmt(d.awakenings || 0)} despertares`, `${fmt(d.runes || 0)} runas`]; }
function bkpPreview(d) {
  BKP.pend = d; $('bkPrev').hidden = !d; if (!d) return;
  const box = $('bkCmp'); box.textContent = '';
  [['Agora', S, Date.now()], ['Cópia', d, d.lastSave]].forEach(([nm, x, t]) => { const c = document.createElement('div'); [nm, ...bkpRow(x), Number.isFinite(t) ? bkpWhen(t) : ''].forEach((s, i) => { const l = document.createElement(i ? 'span' : 'b'); l.textContent = s; c.appendChild(l); }); box.appendChild(c); });
  $('bkGo').scrollIntoView({ block: 'nearest' });
}
function bkpTry(txt) { if (!String(txt || '').trim()) { bkpMsg('bkErr', ''); return bkpPreview(null); } const r = bkpRead(txt); bkpMsg('bkErr', r.err || '', true); bkpPreview(r.d || null); }
function bkpRestore() {
  if (!BKP.pend) return; const d = BKP.pend; save();
  d.lastSave = Date.now(); // volta como estava na hora da cópia, sem ganho de tempo fora
  const a = JSON.stringify(S), n = JSON.stringify(d);
  try { localStorage.setItem(BKP.ANTES, a); localStorage.setItem(SAVE_KEY, n); }
  catch (e) { save(); return bkpMsg('bkErr', 'O aparelho está sem espaço para restaurar. Seu progresso de agora continua igual.', true); }
  SAVE_LOCK = true; // o jogo não pode gravar o progresso de agora por cima enquanto a página recarrega
  // o Chrome pode perder o que foi gravado no localStorage logo antes de recarregar: as duas versões vão também pelo sessionStorage, e a página espera um instante
  try { sessionStorage.setItem('torre-restaurou', JSON.stringify({ a, n })); } catch (e) {}
  $('bkGo').disabled = true; $('bkGo').textContent = 'Restaurando...'; setTimeout(() => location.reload(), 700);
}
$('bkOpen').addEventListener('click', bkpOpen); $('bkClose').addEventListener('click', bkpClose);
BKP.view.addEventListener('click', e => { if (e.target === BKP.view) bkpClose(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !BKP.view.hidden) bkpClose(); });
$('bkCopy').addEventListener('click', bkpCopy); $('bkFile').addEventListener('click', bkpFile);
$('bkIn').addEventListener('input', e => bkpTry(e.target.value));
$('bkPick').addEventListener('click', () => $('bkUp').click());
$('bkUp').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('bkIn').value = ''; if (f.size > 2e6) { bkpPreview(null); return bkpMsg('bkErr', 'Esse arquivo é grande demais para ser uma cópia da Torre.', true); } try { bkpTry(await f.text() || '?'); } catch (x) { bkpPreview(null); bkpMsg('bkErr', 'Não consegui ler esse arquivo.', true); } });
$('bkUndo').addEventListener('click', () => { $('bkIn').value = ''; let d = null; try { d = bkpCheck(JSON.parse(bkpGet(BKP.ANTES))); } catch (e) {} bkpMsg('bkErr', d ? '' : 'Não achei o progresso anterior.', true); bkpPreview(d); });
$('bkGo').addEventListener('click', bkpRestore);
bkpLast();
try { // página recarregada por uma restauração (isto roda antes do start(), que lê o progresso)
  const h = sessionStorage.getItem('torre-restaurou');
  if (h) { sessionStorage.removeItem('torre-restaurou'); const o = JSON.parse(h); localStorage.setItem(SAVE_KEY, o.n); localStorage.setItem(BKP.ANTES, o.a);
    setTimeout(() => opened(() => toast('Progresso restaurado! O anterior ficou guardado em Configurações, Cópia de segurança.', 7000)), 600); }
} catch (e) { console.warn('restaurar', e); }
