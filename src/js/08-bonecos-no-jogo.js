/* ================= BONECOS E OBJETOS DO BLENDER NA CENA (2026-12-29, pedido do Vander: trocar tudo o que ainda tinha arte antiga) =================
   As formas e cores vêm de 08-bonecos-blender.js e 08-objetos-blender.js. Os bonecos olham para +z. */
let _bonM = null;
function boneMats() { if (!_bonM) { _bonM = { fosco: std('#ffffff', { vertexColors: true }), luz: new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true }) }; for (const k in _bonM) _bonM[k].userData.keep = true; _bonM.luz.userData.luz = true; } return _bonM; }
// uma peça na cor da paleta; o que termina em _rosto (desenhos rentes) e o que brilha não levam contorno
function peca3(nome, pal = nome, luz) { const m = new THREE.Mesh(blenderGeo(nome, BONECO_PAL[pal] || OBJETO_PAL[pal]), boneMats()[luz ? 'luz' : 'fosco']); if (luz || nome.endsWith('_rosto')) m.userData.noOutline = true; return m; }
function boneco(nome, pal = nome) { const g = new THREE.Group(); g.add(peca3(nome, pal)); if (BLENDER[nome + '_rosto']) g.add(peca3(nome + '_rosto', pal)); return g; }
// bicho com asas que batem, n de uma vez: o corpo e cada asa são um lote; ombro = onde a asa prende no corpo
function bandoNovo(bicho, palC, palA, n, ombro) {
  const g = new THREE.Group(), lote = (geo) => { const m = new THREE.InstancedMesh(geo, std('#ffffff', { vertexColors: true }), n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; g.add(m); return m; };
  g.userData = { corpo: lote(blenderGeo(bicho + '_corpo', BONECO_PAL[palC])), asas: [lote(blenderGeo(bicho + '_asa', BONECO_PAL[palA])), lote(blenderGeo(bicho + '_asa', BONECO_PAL[palA], true))], ombro }; return outlineFino(g);
}
const _bandoM = THREEOK ? new THREE.Matrix4() : null;
function bandoPoe(g, i, m, ang) { const U = g.userData, [x, y, z] = U.ombro; U.corpo.setMatrixAt(i, m); U.asas.forEach((a, k) => { const s = k ? -1 : 1; a.setMatrixAt(i, _bandoM.makeRotationZ(s * ang).setPosition(s * x, y, z).premultiply(m)); }); }
function bandoPronto(g) { const U = g.userData; for (const m of [U.corpo, ...U.asas]) m.instanceMatrix.needsUpdate = true; }
