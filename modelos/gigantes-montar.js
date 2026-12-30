// Gigantes de modelos/gigantes.py: cores, juntas e o andar. Só arte: ainda NÃO entra no jogo (a escolha do Vander foi 'montanha').
// Uso no escopo do jogo: const g = GIG('montanha'); g.userData.anda(fase). O pé no y = 0, frente em +z.
// Tamanho sugerido (falta o Vander aprovar): escala 17 (uns 95 de altura; a torre tem uns 40), de r = 262 até r = 72 no azimute 3,72, y = terrY(x, z) - 1.
// De longe, usar só 40% da névoa no material (como em buildMountains), senão ele some. A câmera precisa recuar e subir para caber a cabeça.
(() => {
const COR = {
 montanha: ['#7a7896','#bab8d4','#56546f','#8482a0','#2f9434','#62bf38','#ffffff','#bcd8f5','#7a4a2a','#1f8a5b','#36b56e','#1b1a2c','#c9bb9a','#2f57cf','#ffd75a','#f0463c'],
 ciclope: ['#e2543c','#a83232','#f7a772','#263a80','#3d5cb0','#fff0cf','#c9a878','#24121c','#ffffff','#ffc928','#7a4526','#f4bb3a','#9a6236','#6e4022','#3c9c3e','#74cf4c'],
 vulcao: ['#3d3350','#9a5a78','#2c233c','#6e4260','#e9dcc4','#c9a56a','#6f7c94','#120d1c'] };
const LUZ = { montanha: ['#5df2ff','#ffffff'], vulcao: ['#ff8a1c','#ffe14a','#ff4a1c'], ciclope: COR.ciclope };
const J = { // juntas: ombro, cotovelo, quadril, joelho, pescoço
 montanha: { om:[1.5,3.12,0.05], co:-0.9, qu:[0.56,1.62,0], jo:-0.76, pe:[0,3.32,0.52], ab:.16 },
 ciclope: { om:[1.28,3.12,0], co:-0.95, qu:[0.5,1.62,0], jo:-0.72, pe:[0,3.5,0.22], ab:.2 },
 vulcao: { om:[1.38,2.92,0.02], co:-0.86, qu:[0.53,1.6,0], jo:-0.74, pe:[0,3.42,0.24], ab:.2 } };
window.GIG = id => {
  const g = new THREE.Group(), j = J[id], corpo = new THREE.Group(); corpo.position.y = 1.62; g.add(corpo);
  const pc = (n, pai, x, y, z, esp) => { const o = new THREE.Group(); o.position.set(x, y, z); pai.add(o);
    if (BLENDER['g_'+id+'_'+n]) o.add(mesh(blenderGeo('g_'+id+'_'+n, COR[id], esp), foeMats().pele));
    for (const s of ['_luz','_rosto']) if (BLENDER['g_'+id+'_'+n+s]) { const m = mesh(blenderGeo('g_'+id+'_'+n+s, LUZ[id], esp), foeMats().rosto); m.userData.noOutline = true; if (id === 'vulcao') { const h = new THREE.Mesh(hullGeo(m.geometry), outlineMat()); h.userData.isHull = true; m.add(h); } o.add(m); } return o; };
  pc('corpo', corpo, 0, -1.62, 0); const cab = pc('cabeca', corpo, j.pe[0], j.pe[1]-1.62, j.pe[2]);
  const B = [-1,1].map(s => { const a = pc('braco', corpo, s*j.om[0], j.om[1]-1.62, j.om[2], s<0), b = pc('antebraco', a, s*0.03, j.co, 0, s<0); return [a,b]; });
  const P = [-1,1].map(s => { const a = pc('coxa', g, s*j.qu[0], j.qu[1], 0, s<0), b = pc('canela', a, 0, j.jo, 0, s<0); return [a,b]; });
  if (id === 'ciclope') { g.userData.clava = pc('clava', B[1][1], 0, -1.1, 0.1); }
  outline(g);
  g.userData.anda = f => { // f: fase do passo em radianos
    P.forEach(([a,b], i) => { const q = f + i*Math.PI, s = Math.sin(q); a.rotation.x = -s*0.52; b.rotation.x = Math.max(0, Math.cos(q))*0.85 + 0.08; });
    const pe = P.map(([a,b]) => { const x = a.rotation.x, y = x + b.rotation.x; return Math.cos(x)*-j.jo + Math.cos(y)*0.86 - 0.0; }), h = Math.max(...pe) - 1.62; P.forEach(([a]) => a.position.y = 1.62 + h); corpo.position.y = 1.62 + h;
    B.forEach(([a,b], i) => { const s = Math.sin(f + i*Math.PI); a.rotation.x = s*0.5; a.rotation.z = (i?1:-1)*j.ab; b.rotation.x = -0.35 - Math.max(0,-s)*0.5; });
    if (id === 'ciclope') { const [a,b] = B[1]; a.rotation.x = -0.25 + Math.sin(f+Math.PI)*0.12; a.rotation.z = 0.62; b.rotation.x = -2.0; }
    corpo.rotation.x = 0.09; corpo.rotation.z = Math.sin(f)*0.05; corpo.rotation.y = -Math.sin(f)*0.14; cab.rotation.y = Math.sin(f)*0.1; cab.rotation.x = -0.05 + Math.cos(2*f)*0.03; cab.rotation.z = -Math.sin(f)*0.04;
  if (id === 'ciclope') { const c = g.userData.clava, r0 = g.rotation.y; g.rotation.y = 0; g.updateMatrixWorld(true); const q = new THREE.Quaternion(), alvo = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1), new THREE.Vector3(0.42, 0.9, -0.22 + Math.sin(f)*0.06).normalize()); c.parent.getWorldQuaternion(q); c.quaternion.copy(q.invert().multiply(alvo)); g.rotation.y = r0; }
  }; g.userData.anda(1); return g; };
let R, S;
window.FOTO = (id, f, ry, W, H, o={}) => {
  if (!R) { R = new THREE.WebGLRenderer({ antialias:true, alpha:true, preserveDrawingBuffer:true }); S = new THREE.Scene(); S.add(new THREE.HemisphereLight('#e4ecff','#4a4860',.62)); const d = new THREE.DirectionalLight('#fff',.8); d.position.set(2.5,4,4); S.add(d); }
  const g = (window._G ||= {})[id] ||= GIG(id); g.userData.anda(f); g.rotation.y = ry; S.add(g);
  const c = new THREE.PerspectiveCamera(24, W/H, .1, 100), z = o.z || 17; c.position.set(o.x||0, (o.y||3)+1.2, z); c.lookAt(o.x||0, o.y||3, 0);
  const t = outlineMat().uniforms.thick, t0 = t.value; t.value = 0.0026; R.setSize(W,H); R.render(S,c); t.value = t0; S.remove(g); return R.domElement.toDataURL(); };
}
)();
