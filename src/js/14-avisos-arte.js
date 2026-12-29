/* ================= BALÕES DE AVISO (pedido do Vander: arte nova) =================
   Cada aviso tem um medalhão de ouro com um desenho 3D, um título curto e a explicação embaixo, na cor do assunto.
   Os desenhos vêm de ICO3D (16-artes-melhorias.js); os que só os avisos usam estão em modelos/avisos.py. Aparência em css/16-avisos.css. */
// [o que o texto diz, desenho, cor]: vale a primeira linha que combinar, então o assunto mais específico vem antes
const AVISO_ARTE = [
  [/^Progresso restaurado/, 'scroll', '#2f8f7c'], [/^Progresso apagado|^Enquanto você estava fora/, 'hourglass', '#3f5fb8'], [/^Economia reequilibrada|Reembolso|^Pacote aberto|^Escriba/, 'rune', '#7a4fd0'], [/^Todas as abas/, 'key', '#b07a1e'],
  [/[Cc]ontrato/, 'scroll', '#a8622e'], [/Cofre|[Bb]aú/, 'av_bau', '#1f8a86'], [/^Livro lido/, 'book', '#7a4fd0'], [/Elixir|Poção/, 'potion', '#b83f8a'],
  [/Marco/, 'crown', '#b07a1e'], [/Desafio|desafio/, 'sword', '#b83a48'],
  [/Fortaleza|fortaleza|^Torre \d+ caiu|^A torre resistiu/, 'av_forte', '#8a2f4e'], [/^Os cavaleiros/, 'ab_war', '#b83a48'], [/reinos|amizade/, 'heart', '#c03f6a'],
  [/vilarejo|vilarejos|agradece:|carroças|está completa! .* de pé/, 'av_casa', '#3f8a44'],
  [/^Tempestade|^Começou a chover|^Um raio caiu/, 'av_chuva', '#3f5fb8'], [/neva|boneco de neve/, 'av_neve', '#3a86c0'], [/arco-íris/, 'av_arco', '#3f7fd0'],
  [/vagalume/i, 'jar', '#5a8a2a'], [/Natal|^Bola |^A árvore está completa/, 'tree', '#2f8a4e'], [/^Um Balão|^Balão/, 'balloon', '#c0562e'],
  [/chegou ao castelo!|Vista em Cosméticos/, 'gift', '#b83f8a'],
  [/Eco Rúnico|sequência se quebrou|Chuva de Runas/, 'rune', '#7a4fd0'], [/rival/, 'av_rival', '#a83248'], [/[Ff]enda/, 'av_fenda', '#6a3ab8'], [/[Mm]eteoro/, 'av_meteoro', '#b8502a'], [/Nó de Ley/, 'swirl', '#7a4fd0'],
  [/^O escudo caiu/, 'av_quebrado', '#a83248'], [/Lua de Sangue|Trégua|^A noite caiu|^Espere amanhecer/, 'moon', '#5a48b0'], [/^Série de vitórias|[Tt]arefa/, 'cup', '#b07a1e'], [/ampulheta/, 'hourglass', '#b07a1e'],
  [/[Mm]ercador/, 'av_merc', '#a8622e'], [/constelação|desenhada!|^Estrelas|estrela: /, 'av_constel', '#3f4fb0'], [/[Bb]estiário|[Hh]orda|[Ii]nimig/, 'skull', '#a83248'], [/escudo/, 'shield', '#3a63c8'],
  [/colhida|colheu|jardim|[Ss]emente/, 'sprout', '#3f8a44'], [/^Expedição|partiu para/, 'map', '#2f8f7c'], [/raposa|Ovo Rúnico|evoluiu:/, 'paw', '#b8622a'], [/[Pp]oço|moeda/, 'coin', '#b07a1e'],
  [/[Rr]unas/, 'rune', '#7a4fd0'], [/Fragmento/, 'shard', '#b83f62'], [/[Ff]amiliar/, 'ab_fam', '#2f7fb0'], [/mana/, 'mana', '#1f8a86'],
];
const AVISO_NOME = { star: 'av_constel', chest: 'av_bau', drop: 'mana', owl: 'ab_fam', ghost: 'ab_fam', golem: 'ab_fam' }; // desenhos antigos que têm outro nome entre os 3D
// ico = [desenho antigo, cor], quando quem avisa já escolheu
function avisoArte(msg, ico) {
  if (ico) { const n = ico[0] === 'gem' ? (/runa/i.test(msg) ? 'rune' : 'mana') : AVISO_NOME[ico[0]] || ico[0]; return [ICO3D[n] ? n : 'rune', `color-mix(in srgb, ${ico[1]} 62%, #1c1450)`]; }
  const a = AVISO_ARTE.find(q => q[0].test(msg)); return a ? a.slice(1) : ['spark', '#7a4fd0'];
}
// medalhão: raios na cor do assunto, desenho no meio e aro de ouro por cima; sem as fotos prontas, fica só o desenho antigo
function medalhao(n, cor) {
  const e = document.createElement('span'); e.className = 'medal'; e.style.setProperty('--p1', cor); e.setAttribute('aria-hidden', 'true');
  const foto = (k, c) => { if (!ICO3D_IMG[k]) return; const i = document.createElement('img'); i.className = c; i.alt = ''; i.src = ICO3D_IMG[k]; e.append(i); };
  foto(n, 'md'); foto('av_moldura', 'mm');
  if (!ICO3D_IMG[n]) { const c = document.createElement('canvas'); e.prepend(c); try { drawIcon(c, 'spark', '#ffd36a'); } catch (x) { c.remove(); } }
  return e;
}
window.__medalhao = medalhao; // o aviso de versão nova fica fora do código do jogo (pagina.html)
// a primeira frase, se for curta, vira o título; nada é cortado
function avisoPartes(msg) {
  const m = /^(.{3,58}?)([!:.])\s+(\S[\s\S]*)$/.exec(msg);
  if (!m) return msg.length <= 58 ? [msg.replace(/\.$/, ''), ''] : ['', msg];
  return [m[1] + (m[2] === '!' ? '!' : ''), m[3][0].toUpperCase() + m[3].slice(1)];
}
function avisoBalao(msg, ico) {
  const el = document.createElement('div'), [n, cor] = avisoArte(msg, ico), [t, d] = avisoPartes(msg), tx = document.createElement('span');
  el.className = 'tst'; el.style.setProperty('--p1', cor); el.setAttribute('role', 'status'); tx.className = 'tt';
  if (t) { const b = document.createElement('b'); b.textContent = t; tx.append(b, d ? ' ' : ''); } if (d) { const s = document.createElement('span'); s.textContent = d; tx.append(s); }
  const x = document.createElement('button'); x.className = 'tx'; x.type = 'button'; x.setAttribute('aria-label', 'Fechar aviso'); x.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
  el.append(medalhao(n, cor), tx, x); return el;
}
