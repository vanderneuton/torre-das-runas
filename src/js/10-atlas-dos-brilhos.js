/* ================= ATLAS DOS BRILHOS (pedido do Vander, 2026-12-29) =================
   Cada brilho solto (tiros do mago, rastro das flechas, clarões, estrelas em volta do mago, luz dos familiares) tinha a sua imagem e virava um desenho
   à parte. Aqui todas essas imagens de 128×128 moram juntas numa imagem grande, sem perder nenhum ponto, e os brilhos do quadro saem num desenho só.
   Os sprites do jogo continuam existindo: só na hora de desenhar eles são trocados pelo lote. O resto do mundo não usa imagens (a cor vem nos
   vértices), por isso não há o que juntar fora daqui. */
const ATLAS = { tex: null, L: 128, NX: 8, NY: 4, cel: new Map(), n: 0, lotes: new Map(), MAX: 512, troca: [], pos: THREEOK ? new THREE.Vector2() : null };
const _atK = [];
function atlasCelula(t) { // lugar da imagem no atlas; -1 = não cabe ou não serve
  let c = ATLAS.cel.get(t); if (c !== undefined) return c; const A = ATLAS, im = t.image; c = -1;
  if (t.isCanvasTexture && im && im.width === A.L && im.height === A.L && t.generateMipmaps && t.flipY && !t.premultiplyAlpha && t.repeat.x === 1 && t.repeat.y === 1 && !t.offset.x && !t.offset.y && A.n < A.NX * A.NY) {
    if (!A.tex) { A.tex = new THREE.DataTexture(new Uint8Array(A.NX * A.NY * A.L * A.L * 4), A.NX * A.L, A.NY * A.L, THREE.RGBAFormat); A.tex.flipY = true; A.tex.generateMipmaps = true; A.tex.minFilter = THREE.LinearMipmapLinearFilter; A.tex.magFilter = THREE.LinearFilter; A.tex.unpackAlignment = 4; A.tex.userData.keep = true; A.tex.needsUpdate = true; renderer.initTexture(A.tex); }
    c = A.n++; renderer.copyTextureToTexture(A.pos.set(c % A.NX * A.L, Math.floor(c / A.NX) * A.L), t, A.tex);
  }
  A.cel.set(t, c); return c;
}
function atlasLote(ordem) {
  let B = ATLAS.lotes.get(ordem); if (B) return B; const g = new THREE.InstancedBufferGeometry(); g.userData.keep = true; g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(ATLAS.MAX * 16), 16); ib.setUsage(THREE.DynamicDrawUsage); ['iP', 'iS', 'iC', 'iX'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, 4, i * 4)));
  if (!ATLAS.mat) { // a mesma conta do SpriteMaterial; a soma (clarão) e a mistura normal cabem no mesmo desenho: na soma o alfa que apaga o fundo é zero
    ATLAS.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, cel: { value: new THREE.Vector2(1 / ATLAS.NX, 1 / ATLAS.NY) } }]),
      vertexShader: `attribute vec4 iP, iS, iC, iX; uniform vec2 cel; varying vec2 vQ; varying vec4 vC; varying vec2 vF;
        #include <fog_pars_vertex>
        void main(){ vec4 mvPosition = viewMatrix * vec4(iP.xyz, 1.); vec2 a = position.xy * iS.xy; float c = cos(iP.w), s = sin(iP.w); mvPosition.xy += vec2(c * a.x - s * a.y, s * a.x + c * a.y);
          gl_Position = projectionMatrix * mvPosition; vQ = (iS.zw + position.xy + .5) * cel; vC = iC; vF = iX.xy;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vQ; varying vec4 vC; varying vec2 vF;
        #include <common>
        #include <fog_pars_fragment>
        void main(){ gl_FragColor = vC * texture2D(map, vQ);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
          #ifdef USE_FOG
            vec3 semNevoa = gl_FragColor.rgb;
          #endif
          #include <fog_fragment>
          #ifdef USE_FOG
            gl_FragColor.rgb = mix(semNevoa, gl_FragColor.rgb, vF.y);
          #endif
          gl_FragColor = vec4(clamp(gl_FragColor.rgb, 0., 1.) * gl_FragColor.a, gl_FragColor.a * vF.x);
        }` });
    ATLAS.mat.uniforms.map.value = ATLAS.tex; ATLAS.mat.userData.keep = true; }
  const m = new THREE.Mesh(g, ATLAS.mat); m.frustumCulled = false; m.renderOrder = ordem; m.matrixAutoUpdate = false; m.visible = false; m.raycast = () => {}; m.userData.semCorte = true; scene.add(m);
  ATLAS.lotes.set(ordem, B = { m, ib, L: [] }); return B;
}
function atlasAnota(o, go) {
  const m = o.material; if (go || !m.isSpriteMaterial || !m.map || !m.transparent || m.depthWrite || !m.depthTest || m.alphaTest || m.alphaMap || !m.sizeAttenuation || !(m.blending === THREE.AdditiveBlending || m.blending === THREE.NormalBlending) || o.center.x !== 0.5 || o.center.y !== 0.5) return;
  const e = o.matrixWorld.elements, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]);
  if (!corteDentro(e[12], e[13], e[14], Math.hypot(sx, sy) * 0.5 + 0.01)) return; // fora da tela: o three.js já pula sozinho
  if (atlasCelula(m.map) < 0) return; const B = atlasLote(o.renderOrder); if (B.L.length < ATLAS.MAX) { o._sx = sx; o._sy = sy; B.L.push(o); }
}
function atlasJunta(cam) {
  const v = cam.matrixWorldInverse.elements;
  for (const B of ATLAS.lotes.values()) {
    const L = B.L, n = L.length; B.m.visible = n > 1; if (n < 2) { L.length = 0; continue; } const A = B.ib.array; let i = 0, x = 0, y = 0, z = 0;
    for (const o of L) { const e = o.matrixWorld.elements; o._z = v[2] * e[12] + v[6] * e[13] + v[10] * e[14]; } L.sort((a, b) => a._z - b._z || a.id - b.id); // de trás para a frente, como o three.js faz
    for (const o of L) { const e = o.matrixWorld.elements, m = o.material, c = ATLAS.cel.get(m.map); x += e[12]; y += e[13]; z += e[14];
      A[i++] = e[12]; A[i++] = e[13]; A[i++] = e[14]; A[i++] = m.rotation; A[i++] = o._sx; A[i++] = o._sy; A[i++] = c % ATLAS.NX; A[i++] = Math.floor(c / ATLAS.NX);
      A[i++] = m.color.r; A[i++] = m.color.g; A[i++] = m.color.b; A[i++] = m.opacity; A[i++] = m.blending === THREE.NormalBlending ? 1 : 0; A[i++] = m.fog ? 1 : 0; A[i++] = 0; A[i++] = 0;
      ATLAS.troca.push(o, o.layers.mask); o.layers.mask = 0; }
    B.m.matrixWorld.makeTranslation(x / n, y / n, z / n); B.m.geometry.instanceCount = n; B.ib.updateRange.count = n * 16; B.ib.needsUpdate = true; L.length = 0;
  }
}
function atlasVolta() { const T = ATLAS.troca; for (let i = 0; i < T.length; i += 2) T[i].layers.mask = T[i + 1]; T.length = 0; }
