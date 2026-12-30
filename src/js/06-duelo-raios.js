/* ================= RAIOS DO DUELO DE MAGOS ================= */
// Raios de desenho animado: relâmpago em zigue-zague com pontas, que corre do cajado até o choque, com contorno preto e três tons chapados,
// bola de energia em cada cajado e uma explosão de quadrinhos no meio, metade da cor de cada mago.
// Tudo é desenhado em pontos da tela (o traço fica igual de grosso no celular e no computador) e sai num desenho só.
const DRAIO_COR = { // [tom escuro, cor, tom claro]; o do mago segue o Caminho, como os raios da torre
  nenhum: ['#0b5be0', '#22b4ff', '#dcf8ff'], luz: ['#e87a00', '#ffc61f', '#fffbd6'], trevas: ['#5b16cc', '#a64dff', '#f3e2ff'], rival: ['#b0061f', '#ff3a2c', '#ffe6cf'],
  tinta: '#0a0912', branco: '#ffffff', creme: '#fff0a8' };
const DRAIO = { m: null, pos: null, cor: null, n: 0, MAX: 9000, rgb: {}, ea: [], eb: [], tx: new Float32Array(64), ty: new Float32Array(64), tw: new Float32Array(64), nx: new Float32Array(64), ny: new Float32Array(64) };
const raioMago = () => DRAIO_COR[S.path] || DRAIO_COR.nenhum;
const raioHash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }; // sorteio fixo: o mesmo pedaço do raio guarda a mesma forma enquanto corre
function raioRgb(c) { return DRAIO.rgb[c] || (DRAIO.rgb[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)); }
function raioNovo() {
  const g = new THREE.BufferGeometry(); DRAIO.pos = new Float32Array(DRAIO.MAX * 3); DRAIO.cor = new Float32Array(DRAIO.MAX * 3);
  g.setAttribute('position', new THREE.BufferAttribute(DRAIO.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('cor', new THREE.BufferAttribute(DRAIO.cor, 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, forceSinglePass: true /* senão o three desenha em duas vezes e troca a ordem das camadas */, uniforms: { tela: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'attribute vec3 cor; varying vec3 vC; uniform vec2 tela; void main() { vC = cor; gl_Position = vec4(position.x / tela.x * 2. - 1., 1. - position.y / tela.y * 2., 0., 1.); }',
    fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.); }' });
  DRAIO.m = new THREE.Mesh(g, mat); DRAIO.m.frustumCulled = false; DRAIO.m.renderOrder = 20; DRAIO.m.visible = false; scene.add(DRAIO.m);
}
function raioTri(ax, ay, bx, by, cx, cy, c) {
  let n = DRAIO.n; if (n + 3 > DRAIO.MAX) return; const P = DRAIO.pos, C = DRAIO.cor; DRAIO.n = n + 3; n *= 3;
  P[n] = ax; P[n + 1] = ay; P[n + 3] = bx; P[n + 4] = by; P[n + 6] = cx; P[n + 7] = cy;
  for (let i = 0; i < 9; i += 3) { C[n + i] = c[0]; C[n + i + 1] = c[1]; C[n + i + 2] = c[2]; }
}
// fita pelos n pontos de tx/ty com meia grossura tw * k + mais; as dobras ficam em ponta, como no desenho
function raioFita(n, k, mais, cor) {
  const { tx, ty, tw, nx, ny } = DRAIO, c = raioRgb(cor);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let ux = tx[i] - tx[a], uy = ty[i] - ty[a], vx = tx[b] - tx[i], vy = ty[b] - ty[i];
    const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); if (lu > 0) { ux /= lu; uy /= lu; } if (lv > 0) { vx /= lv; vy /= lv; } if (!lu) { ux = vx; uy = vy; } if (!lv) { vx = ux; vy = uy; }
    let mx = -(uy + vy), my = ux + vx; const l = Math.hypot(mx, my) || 1; mx /= l; my /= l; const e = Math.min(1.7, 1 / Math.max(0.3, mx * -uy + my * ux)), h = (tw[i] * k + mais) * e; nx[i] = mx * h; ny[i] = my * h;
  }
  for (let i = 0; i < n - 1; i++) { const j = i + 1;
    raioTri(tx[i] - nx[i], ty[i] - ny[i], tx[i] + nx[i], ty[i] + ny[i], tx[j] - nx[j], ty[j] - ny[j], c); raioTri(tx[i] + nx[i], ty[i] + ny[i], tx[j] + nx[j], ty[j] + ny[j], tx[j] - nx[j], ty[j] - ny[j], c); }
}
// estrela de quadrinhos com pontas desiguais; cor2 pinta a metade virada para o lado (dx, dy)
function raioEstrela(x, y, R, r, pontas, giro, tick, cor, cor2, dx, dy) {
  const c = raioRgb(cor), d = cor2 ? raioRgb(cor2) : c, N = pontas * 2; let px = 0, py = 0;
  for (let i = 0; i <= N; i++) { const k = i % N, a = giro + k / N * Math.PI * 2, q = k % 2 ? r : R * (0.74 + 0.4 * raioHash(k, tick)), qx = Math.cos(a) * q, qy = Math.sin(a) * q;
    if (i) raioTri(x, y, x + px, y + py, x + qx, y + qy, cor2 && (px + qx) * dx + (py + qy) * dy > 0 ? d : c); px = qx; py = qy; }
}
function raioDisco(x, y, r, cor) { const c = raioRgb(cor), N = 20; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; raioTri(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(b) * r, y + Math.sin(b) * r, c); } }
function raioAnel(x, y, r, g, cor) { const c = raioRgb(cor), N = 32, q = Math.max(0, r - g), R = r + g; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  raioTri(x + ca * q, y + sa * q, x + ca * R, y + sa * R, x + cb * q, y + sb * q, c); raioTri(x + ca * R, y + sa * R, x + cb * R, y + sb * R, x + cb * q, y + sb * q, c); } }
function raioLasca(x, y, ux, uy, l, w, cor) { const c = raioRgb(cor); raioTri(x + ux * l, y + uy * l, x - uy * w, y + ux * w, x + uy * w, y - ux * w, c); raioTri(x - ux * l * 0.6, y - uy * l * 0.6, x - uy * w, y + ux * w, x + uy * w, y - ux * w, c); }
// um raio de (ax, ay) até (bx, by): camada 0 = contorno, 1 = tom escuro, 2 = cor, 3 = miolo claro
function raioFeixe(ax, ay, bx, by, hw, t, lado, camada, C, forca, ponta) {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy); if (L < 4) return; const ux = dx / L, uy = dy / L, px = -uy, py = ux, passo = Math.max(L / 26, hw * 2.6), anda = t * (reducedMo() ? 1.2 : 4.5), f = anda % 1, id0 = Math.floor(anda), tick = Math.floor(t * 11);
  const K = [[1, 2.4, DRAIO_COR.tinta], [1, 0, C[0]], [0.7, 0, C[1]], [0.28, 0, C[2]]][camada], { tx, ty, tw } = DRAIO; let n = 0;
  // cada dobra tem um número que anda junto com ela: a forma corre pelo raio em vez de só tremer
  const dobra = (s, id) => { const borda = Math.min(1, s / (passo * 0.9), (L - s) / (passo * 0.9)); return ((id % 2 ? 1 : -1) * (0.55 + 0.75 * raioHash(id, lado)) + (raioHash(id, tick + lado * 9) - 0.5) * 0.5) * hw * 1.15 * Math.max(0, borda); };
  const larg = s => hw * (0.72 + 0.38 * s / L) * (1 + 0.42 * Math.max(0, 1 - Math.abs(((s / L - t * 1.7) % 1 + 1) % 1 - 0.5) * 7)) * forca * (ponta ? Math.min(1, (L - s) / (hw * 5) + 0.02) : 1); // engrossa perto do choque, com um pulso de força que viaja
  const poe = (s, o, w) => { tx[n] = ax + ux * s + px * o; ty[n] = ay + uy * s + py * o; tw[n++] = w; };
  const Q = Math.min(34, Math.floor(L / passo) + 1);
  // galhos de relâmpago, presos nas dobras; ficam por baixo do raio
  for (let i = 0; i <= Q; i++) { const s = (i + f) * passo, id = i - id0; if (s < passo * 0.6 || s > L - passo * 1.1 || raioHash(id, 5 + lado) < 0.42) continue;
    const o = dobra(s, id), sg = o < 0 ? -1 : 1, g = hw * (1.9 + 2.2 * raioHash(id, tick * 0.5 | 0)) * forca, w = larg(s) * 0.62; n = 0;
    poe(s - hw * 0.3, o * 0.4, w); poe(s + g * 0.34, o + sg * g * 0.52, w * 0.72); poe(s + g * 0.5, o + sg * g * 0.42, w * 0.6); poe(s + g * 1.15, o + sg * g * 1.05, 0.01); raioFita(4, K[0], K[1], K[2]); }
  n = 0; poe(0, 0, larg(0)); for (let i = 0; i <= Q; i++) { const s = (i + f) * passo; if (s > hw * 0.6 && s < L - hw * 0.6) poe(s, dobra(s, i - id0), larg(s)); } poe(L, 0, larg(L)); raioFita(n, K[0], K[1], K[2]);
}
function raioBola(x, y, R, t, lado, C) { // energia no cajado: estrela que gira, miolo claro
  if (R < 1) return; const tick = Math.floor(t * 9) + lado * 50, g = t * (lado ? -2.2 : 2.2);
  raioEstrela(x, y, R + 3.4, R * 0.62 + 2.6, 9, g, tick, DRAIO_COR.tinta); raioEstrela(x, y, R, R * 0.62, 9, g, tick, C[0]); raioEstrela(x, y, R * 0.8, R * 0.54, 9, g, tick, C[1]); raioDisco(x, y, R * 0.46, C[2]); raioDisco(x, y, R * 0.27, DRAIO_COR.branco);
}
function raioChoque(x, y, R, t, ux, uy, A, B, toque) { // (ux, uy) aponta para o rival: metade da explosão é de cada cor
  if (R < 2) return; const T = DRAIO_COR, tick = Math.floor(t * 12), calmo = reducedMo(), g = Math.atan2(uy, ux) + (calmo ? 0 : (raioHash(tick, 3) - 0.5) * 0.35);
  const o = (t * 1.5) % 1, r = R * (0.9 + 1.15 * o), e = (1 - o) * R * 0.13; raioAnel(x, y, r, e + 2.2 * (1 - o), T.tinta); raioAnel(x, y, r, e, T.creme); // onda de choque
  for (let i = 0; i < 12; i++) { // lascas de luz voando para os lados
    const v = t * (1.4 + 0.8 * raioHash(i, 1)) + raioHash(i, 2), k = Math.floor(v), p = v - k, a = Math.atan2(uy, ux) + (i % 2 ? 1 : -1) * (0.5 + 2.1 * raioHash(i, k)), q = R * (0.75 + 1.35 * p + 0.4 * toque), l = R * 0.34 * (1 - p), cx = Math.cos(a), cy = Math.sin(a), c = cx * ux + cy * uy > 0 ? B : A;
    if (l < 1.5) continue; raioLasca(x + cx * q, y + cy * q, cx, cy, l + 3.2, l * 0.34 + 2, T.tinta); raioLasca(x + cx * q, y + cy * q, cx, cy, l, l * 0.34, c[1]); }
  raioEstrela(x, y, R * 1.12 + 4, R * 0.64 + 3, 12, g, tick, T.tinta); raioEstrela(x, y, R * 1.12, R * 0.64, 12, g, tick, A[1], B[1], ux, uy);
  raioEstrela(x, y, R * 0.76, R * 0.46, 12, g + 0.13, tick + 7, T.creme); raioEstrela(x, y, R * 0.52, R * 0.32, 10, g, tick + 3, T.branco);
}
// ponto na tela; se ficar atrás da câmera (o jogador pode girar), corta o raio antes dela
function raioTela(p, q, S_) { const v = DRAIO.v || (DRAIO.v = new THREE.Vector3()), M = camera.matrixWorldInverse; v.copy(p).applyMatrix4(M);
  if (v.z > -2) { const z = v.z, w = DRAIO.w || (DRAIO.w = new THREE.Vector3()); w.copy(q).applyMatrix4(M); if (w.z > -2) return false; v.lerp(w, (z + 2) / (z - w.z)); }
  v.applyMatrix4(camera.projectionMatrix); S_[0] = (v.x + 1) / 2 * W; S_[1] = (1 - v.y) / 2 * H; return true; }
function raioSome() { if (DRAIO.m) DRAIO.m.visible = false; }
// a = cajado do mago, b = cajado do rival, c = choque; carga = tamanho das bolas nos cajados; k = força dos raios (0 a 1): no começo eles saem dos cajados até o choque; no fim o do vencedor continua inteiro e afina até sumir
function raioDuelo(a, b, c, carga, k, toque, t, fim) {
  if (!DRAIO.m) raioNovo(); const A = DRAIO.ea, B = DRAIO.eb, X = DRAIO.ec || (DRAIO.ec = []); camera.updateMatrixWorld();
  if (!raioTela(a, b, A) || !raioTela(b, a, B)) { raioSome(); return; } if (!raioTela(c, a, X)) { X[0] = B[0]; X[1] = B[1]; }
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, hw = Math.max(5, Math.min(13, 3 + L * 0.024)), M = raioMago(), R = DRAIO_COR.rival; DRAIO.n = 0;
  const curto = Math.max(0.72, Math.min(1, L / 230)); // no celular o raio é curto: bolas e explosão menores, para não cobrir as cores
  if (k > 0.01) { const q = fim ? 1 : k, g = fim ? k : 0.35 + 0.65 * k, f = g * (1 + 0.3 * toque), ex = A[0] + (X[0] - A[0]) * q, ey = A[1] + (X[1] - A[1]) * q, fx = B[0] + (X[0] - B[0]) * q, fy = B[1] + (X[1] - B[1]) * q, sai = q < 1;
    for (let n = 0; n < 4; n++) { raioFeixe(B[0], B[1], fx, fy, hw, t + 3.7, 1, n, R, g, sai); raioFeixe(A[0], A[1], ex, ey, hw, t, 0, n, M, f, sai); } }
  raioBola(B[0], B[1], hw * 1.75 * curto * carga, t, 1, R); raioBola(A[0], A[1], hw * 1.75 * curto * carga * (1 + 0.25 * toque), t, 0, M);
  const e = fim ? k : Math.max(0, (k - 0.75) * 4); // a explosão só nasce quando os raios se encontram
  if (e > 0) raioChoque(X[0], X[1], hw * 2.5 * curto * (fim ? 1.35 : 1) * e * (1 + 0.3 * toque), t, ux, uy, M, R, toque);
  const g = DRAIO.m.geometry; g.setDrawRange(0, DRAIO.n); for (const q of [g.attributes.position, g.attributes.cor]) { q.updateRange.count = DRAIO.n * 3; q.needsUpdate = true; }
  DRAIO.m.material.uniforms.tela.value.set(W, H); DRAIO.m.visible = true;
}
// nuvem que ficaria na frente do rival ou dos raios encolhe enquanto o duelo dura (dk volta a 1 depois)
function dueloNuvem(c, x, y, z, dt) {
  let tapa = false; if (DUEL.st && DUEL.g) { const o = camera.position; for (let i = 0; i < 3 && !tapa; i++) { const a = i / 2, g = DUEL.g.position, dx = g.x * a - o.x, dy = (g.y + 4) * a + TH * (1 - a) - o.y, dz = g.z * a - o.z, L2 = dx * dx + dy * dy + dz * dz, u = Math.max(0, Math.min(1, ((x - o.x) * dx + (y - o.y) * dy + (z - o.z) * dz) / L2)); tapa = Math.hypot(o.x + dx * u - x, o.y + dy * u - y, o.z + dz * u - z) < c.sc * 5 + 4; } }
  const k = c.dk === undefined ? 1 : c.dk; return c.dk = Math.max(0, Math.min(1, k + (tapa ? -1.5 : 0.7) * dt));
}
