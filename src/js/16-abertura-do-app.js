/* ---------- v283 (pedido do Vander): abertura do app. As runas acendem enquanto o jogo carrega; depois a tampa ganha um buraco com o
   formato exato do cristal 3D do jogo (é ele mesmo que aparece, não um desenho) e o jogo se abre a partir dele. Um toque pula. ---------- */
const OPEN = { el: $('openView'), on: !$('openView').hidden, ready: false, n: 0, t: 0, skip: false, q: [], pop: 0.4, hold: 0.45, iris: 0.8 };
const opened = fn => { if (OPEN.on) OPEN.q.push(fn); else fn(); }; // avisos e resumo esperam a abertura acabar
OPEN.el.addEventListener('pointerdown', e => { e.preventDefault(); OPEN.skip = true; });
window.addEventListener('keydown', () => { OPEN.skip = true; }, { once: true });
function openEnd() { if (!OPEN.on) return; OPEN.on = false; OPEN.el.remove(); OPEN.q.splice(0).forEach(f => f()); }
// contorno do cristal na tela: pontos da casca preta dele, projetados pela câmera
function openHull() {
  const core = crystal.userData.core, h = core.children.find(o => o.userData.isHull) || core, a = h.geometry.attributes.position, pts = [], p = OPEN.p || (OPEN.p = new THREE.Vector3()), q = OPEN.qv || (OPEN.qv = new THREE.Vector3());
  h.updateWorldMatrix(true, false);
  for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(h.matrixWorld); const z = -q.copy(p).applyMatrix4(camera.matrixWorldInverse).z; if (z < 0.1) return null; p.add(q.copy(p).sub(crystal.position).normalize().multiplyScalar(0.0042 * Math.min(z, 60))); /* a mesma grossura do contorno preto (outlineMat) */ pts.push(toScreen(p)); }
  const c = toScreen(crystal.position); return c.x < 0 || c.y < 0 || c.x > W || c.y > H ? null : { c, pts };
}
function openTick(dt) {
  if (!OPEN.on) return; const O = OPEN; if (O.el.hidden) { openEnd(); return; }
  if (++O.n < 4) return; // espera os primeiros quadros do 3D
  if (!O.ready && performance.now() - (window.__openT || 0) < 45000) return; // e os desenhos das abas; depois de 45 s abre mesmo assim e o resto sai com o jogo andando
  if (O.skip || !THREEOK || reducedMo()) { if (!O.fade) { O.fade = true; O.el.classList.add('sai'); setTimeout(openEnd, 250); } return; }
  const hull = openHull(), c = hull ? hull.c : { x: parseFloat(O.el.style.getPropertyValue('--ox')), y: parseFloat(O.el.style.getPropertyValue('--oy')) };
  if (hull && !O.placed) { O.placed = true; O.el.style.setProperty('--ox', c.x.toFixed(1) + 'px'); O.el.style.setProperty('--oy', c.y.toFixed(1) + 'px'); if (!INTRO.on) try { localStorage.setItem(innerWidth <= 860 ? 'torre-cristal-c' : 'torre-cristal-p', (c.x / innerWidth).toFixed(4) + ',' + (c.y / innerHeight).toFixed(4)); } catch (e) {} }
  if (performance.now() - (window.__openT || 0) < 1500) return; // todas as runas acesas
  O.t += Math.min(dt, 0.1); const T = O.t, k1 = Math.min(1, T / O.pop), k2 = Math.max(0, Math.min(1, (T - O.pop - O.hold) / O.iris));
  if (k2 >= 1) { openEnd(); return; }
  const s = hull ? 1 + 2.4 * Math.pow(k1 - 1, 3) + 1.4 * Math.pow(k1 - 1, 2) : 0, e = Math.pow(k2, 2.4), N = 72; // cresce com um pulinho; depois o losango vira círculo
  const R = Math.hypot(Math.max(c.x, innerWidth - c.x), Math.max(c.y, innerHeight - c.y)) + 24; let d = '';
  const dirs = O.dirs || (O.dirs = Array.from({ length: N }, (_, i) => [Math.cos(i / N * 6.28318), Math.sin(i / N * 6.28318)]));
  const poly = hull ? openConvex(hull.pts) : null;
  for (let i = 0; i < N; i++) { const [x, y] = dirs[i], r = (poly ? openRay(poly, c, x, y) * Math.max(0, s) : 0) * (1 - e) + R * e; d += (i ? 'L' : 'M') + (c.x + x * r).toFixed(1) + ' ' + (c.y + y * r).toFixed(1); }
  d += 'Z'; $('openCover').style.clipPath = `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0Z${d}")`;
  if (k2 > 0) $('openEdge').setAttribute('d', d);
}
function openConvex(p) { // contorno convexo dos pontos
  p.sort((a, b) => a.x - b.x || a.y - b.y); const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = l => { const h = []; for (const q of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return half(p).concat(half(p.slice().reverse()));
}
function openRay(p, c, dx, dy) { // distância do centro até a borda do contorno nessa direção
  let best = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ex = b.x - a.x, ey = b.y - a.y, det = dx * ey - dy * ex; if (Math.abs(det) < 1e-9) continue;
    const ax = a.x - c.x, ay = a.y - c.y, r = (ax * ey - ay * ex) / det, u = (ax * dy - ay * dx) / det; if (r > best && u >= -1e-6 && u <= 1.000001) best = r; }
  return best;
}
