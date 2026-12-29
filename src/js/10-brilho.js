/* ================= BRILHO E NÉVOA SUAVE (pedido do Vander, 2026-12-29) =================
   Brilho: só o que é magia brilha (cristal da torre, raio do cristal, raios do duelo e escudo). Essas peças são desenhadas de novo numa imagem
   pequena (metade da tela), borradas em 1/4 e 1/8 da tela e somadas por cima da cena. A cena em si não passa por borrão nenhum: os contornos continuam nítidos.
   As imagens pequenas são feitas ANTES da cena, e a soma é a última peça dela: assim o celular não precisa trocar de tela no meio do desenho.
   Qualidade Leve: sem brilho. Média, ou nitidez automática em 1: só o borrão de 1/4. */
const BRI = { s: null, pares: [], tampa: [], tampaT: 9, w: 0, h: 0, sig: '', on: false };
function brilhoPar(o, mat, nova) { // cópia que usa a mesma forma e a mesma posição da peça de verdade
  const m = o.isSprite ? new THREE.Sprite(mat || o.material) : o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, mat, 0) : new THREE.Mesh(o.geometry, mat || o.material);
  if (o.isInstancedMesh) { m.instanceMatrix = o.instanceMatrix; m.instanceColor = nova === 'tampa' ? null : o.instanceColor; m.count = o.count; }
  m.matrixAutoUpdate = false; m.matrixWorld = o.matrixWorld; m.frustumCulled = o.isMesh && !o.isInstancedMesh && o.frustumCulled; m.renderOrder = o.renderOrder; m.userData.de = o; BRI.s.add(m); return m;
}
function brilhoMonta() {
  const B = BRI, alvo = d => { const r = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: d, stencilBuffer: false, generateMipmaps: false }); r.texture.userData.keep = true; return r; };
  B.s = new THREE.Scene(); B.s.matrixWorldAutoUpdate = false; renderer.setClearAlpha(0); renderer.info.autoReset = false;
  B.r0 = alvo(true); B.a1 = alvo(false); B.b1 = alvo(false); B.a2 = alvo(false); B.b2 = alvo(false);
  const g = B.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.userData.keep = true;
  const vs = 'varying vec2 q; void main(){ q = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
  B.borra = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { m: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: vs,
    fragmentShader: `uniform sampler2D m; uniform vec2 d; varying vec2 q;
      void main(){ vec3 c = texture2D(m, q).rgb * .227027; c += (texture2D(m, q + d * 1.384615).rgb + texture2D(m, q - d * 1.384615).rgb) * .316216; c += (texture2D(m, q + d * 3.230769).rgb + texture2D(m, q - d * 3.230769).rgb) * .07027; gl_FragColor = vec4(c, 1.); }` });
  B.fs = new THREE.Scene(); B.fs.matrixWorldAutoUpdate = false; B.cam = new THREE.Camera(); const q = new THREE.Mesh(g, B.borra); q.frustumCulled = false; B.fs.add(q);
  // soma do tipo "tela": clareia sem estourar o que já é claro; em cima da própria peça o brilho é fraco, para o contorno preto dela continuar preto
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { peca: { value: B.r0.texture }, perto: { value: B.b1.texture }, longe: { value: B.b2.texture }, f: { value: new THREE.Vector2(1, 1) }, cl: { value: new THREE.Color(0, 0, 0) } }, vertexShader: vs, // cl: clarão dos golpes (10-vida.js)
    fragmentShader: `uniform sampler2D peca, perto, longe; uniform vec2 f; uniform vec3 cl; varying vec2 q;
      void main(){ vec3 c = texture2D(perto, q).rgb * f.x + texture2D(longe, q).rgb * f.y; gl_FragColor = vec4((1. - exp(-c)) * (1. - .8 * texture2D(peca, q).a) + cl * (.55 + .45 * length(q * 2. - 1.)), 1.); }` });
  B.soma = new THREE.Mesh(g, mat); B.soma.frustumCulled = false; B.soma.renderOrder = 1000; B.soma.raycast = () => {}; B.soma.visible = false; scene.add(B.soma);
  B.preto = new THREE.MeshBasicMaterial({ color: '#000000', opacity: 0, blending: THREE.NoBlending, side: THREE.DoubleSide, fog: false });
  // cristal da torre
  B.cor = new THREE.MeshBasicMaterial({ color: '#4fe0cf', fog: false }); B.pares.push(brilhoPar(crystal.userData.core, B.cor));
  // escudo: brilham as beiras dos favos, as runas do chão e as batidas; o vidro quase não
  const e = shieldMesh.material, em = e.clone(); em.uniforms = { ...e.uniforms, uBri: B.esc = { value: 1 } };
  em.fragmentShader = e.fragmentShader.replace('uniform float uTime', 'uniform float uBri; uniform float uTime').replace('gl_FragColor = vec4(fora > 0.01 ? cor : uColor, a); return;', 'gl_FragColor = vec4(cor * dentro * uBri, a * dentro); return;')
    .replace('gl_FragColor = vec4(cor, al', 'gl_FragColor = vec4(cor * uBri * max(0.12, max(beira * (1.0 - traco), pisca)), al');
  B.pares.push(brilhoPar(shieldMesh, em), B.cri = brilhoPar(ESC.cri, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
}
// o que pode ficar na frente do cristal e do escudo: torre, mago e castelo, em preto. Refeita quando a torre ou o castelo mudam
function brilhoTampa() {
  const B = BRI; B.tampa.forEach(m => { B.s.remove(m); if (m.isInstancedMesh) m.instanceMatrix = null; }); B.tampa.length = 0;
  for (const g of [towerG, mage, CASTLE.g]) if (g) g.traverse(o => { if (!o.isMesh || o.userData.isHull || (o.material && (o.material.transparent || o.material.visible === false))) return; B.tampa.push(brilhoPar(o, B.preto, 'tampa')); });
}
const naTela = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function brilhoTick() {
  const B = BRI, q = GFX.q; B.on = q !== 'leve' && !OPEN.on; if (!B.on) { if (B.soma) B.soma.visible = false; return; } if (!B.s) brilhoMonta();
  const dois = q === 'alta' && renderer.getPixelRatio() > 1, w = Math.max(2, Math.round(W / 2)), h = Math.max(2, Math.round(H / 2));
  if (w !== B.w || h !== B.h) { B.w = w; B.h = h; B.r0.setSize(w, h); for (const [r, k] of [[B.a1, 2], [B.b1, 2], [B.a2, 4], [B.b2, 4]]) r.setSize(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))); }
  // os raios só existem depois da primeira horda ou do primeiro duelo
  if (RAIO.g && !B.raio) { B.raio = true; for (const m of [RAIO.m, RAIO.c1, RAIO.c2, RAIO.hit]) B.pares.push(brilhoPar(m)); }
  if (DRAIO.m && !B.duelo) { B.duelo = true; B.pares.push(brilhoPar(DRAIO.m)); }
  const sig = (towerG ? towerG.uuid : '') + (mage ? mage.uuid : '') + (CASTLE.g ? CASTLE.g.uuid : ''); if (sig !== B.sig) { B.sig = sig; brilhoTampa(); }
  scene.updateMatrixWorld(); camera.updateMatrixWorld(); if (camera.parent === null) corteVista(camera);
  // com a câmera num vilarejo ou na fortaleza, nem o cristal nem o escudo aparecem: não há o que brilhar, e os borrões são pulados
  let algo = false; for (const m of B.pares) { const o = m.userData.de; m.visible = naTela(o); if (!algo && m.visible) { const e = o.matrixWorld.elements; algo = o === shieldMesh || o === ESC.cri ? corteDentro(e[12], e[13], e[14], SR * 1.25) : o === crystal.userData.core ? corteDentro(e[12], e[13], e[14], 6) : true; } }
  if (!algo) { const u = B.soma.material.uniforms, c = u.cl.value; u.f.value.set(0, 0); B.soma.visible = c.r + c.g + c.b > 0; return; } // só o clarão dos golpes, se houver
  const alto = warCam > 0.9; for (const m of B.tampa) { const o = m.userData.de; m.visible = !alto && naTela(o); if (o.isInstancedMesh) m.count = o.count; } // na horda a câmera olha do alto: nada tampa
  const n = CYC.night, w2 = warCam; B.cor.color.set('#4fe0cf').multiplyScalar(Math.min(1.6, 0.85 + pulse * 0.6)); B.esc.value = 0.16 + 0.24 * n + 0.3 * w2; B.cri.material.color.setScalar(0.45 + 0.35 * n + 0.2 * w2);
  B.soma.material.uniforms.f.value.set(1.3 + 0.4 * n, dois ? 1.9 + 0.5 * n : 0); B.soma.visible = true;
  const passa = (de, para) => { B.borra.uniforms.m.value = de.texture; renderer.setRenderTarget(para); renderer.render(B.fs, B.cam); }, d = B.borra.uniforms.d.value;
  renderer.setRenderTarget(B.r0); renderer.render(B.s, camera);
  d.set(1 / B.a1.width, 0); passa(B.r0, B.a1); d.set(0, 1 / B.a1.height); passa(B.a1, B.b1);
  if (dois) { d.set(1 / B.a2.width, 0); passa(B.b1, B.a2); d.set(0, 1 / B.a2.height); passa(B.a2, B.b2); }
  renderer.setRenderTarget(null);
}
function cenaPinta() {
  renderer.info.reset(); brilhoTick(); const j = scene.matrixWorldAutoUpdate; if (BRI.on) scene.matrixWorldAutoUpdate = false; // já foi calculado acima
  renderer.render(scene, camera); scene.matrixWorldAutoUpdate = j;
}
/* Névoa: além da névoa de distância que já existia, uma bruma clara e baixa que se junta no vale e no pé das montanhas.
   Começa depois do castelo, fica mais fraca conforme o terreno sobe e nunca apaga o desenho. Vale para tudo que já usa a névoa do three.js;
   segue fogNear, então recua junto no zoom e na horda. */
if (THREEOK) {
  const K = THREE.ShaderChunk;
  K.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying float vFogY;\n#endif';
  K.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogY = dot(viewMatrix[1].xyz, mvPosition.xyz) + cameraPosition.y;\n#endif';
  K.fog_pars_fragment = `#ifdef USE_FOG
    uniform vec3 fogColor; varying float vFogDepth; varying float vFogY; uniform float fogNear; uniform float fogFar;
    vec3 paleta(vec3 c) { // acabamento de cor igual para a cena toda: cores mais vivas, sombra puxando para o azul e luz para o dourado; o preto do contorno continua preto
      float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.1); c *= mix(vec3(.93, .96, 1.1), vec3(1.02, 1., .965), smoothstep(.12, .75, l)); c = clamp(c, 0., 1.); return mix(c, c * c * (3. - 2. * c), .16); }
    vec3 bruma(vec3 c) { c = paleta(c);
      float k = 1. - exp(-max(0., vFogDepth - mix(fogNear, fogFar, .07)) / (fogFar - fogNear) * 2.3);
      k *= .85 * exp(-max(0., vFogY - 34.) / 26.);
      return mix(c, fogColor + fogColor * (1. - fogColor) * .9, k); }
    #endif`;
  K.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb = bruma(mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth)));\n#endif';
}
