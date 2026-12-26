/* ---------- Modelos dos familiares (fancy = melhoria especial de visual) ---------- */
const MODELS = {
  faisca(fancy) {
    const col = fancy ? '#ffd76b' : '#7fe3d4';
    const g = new THREE.Group(); const core = mesh(new THREE.IcosahedronGeometry(fancy ? 0.26 : 0.2, 0), glow(col, 2)); g.add(core);
    g.add(glowSprite(fancy ? 'rgba(255,240,190,1)' : 'rgba(180,255,245,1)', fancy ? 'rgba(255,200,90,.45)' : 'rgba(127,227,212,.4)', fancy ? 1.9 : 1.4));
    const sat = []; for (let i = 0; i < (fancy ? 5 : 3); i++) { const s = mesh(new THREE.TetrahedronGeometry(0.06), glow(fancy ? '#fff4c8' : '#e9fffb', 2)); g.add(s); sat.push(s); }
    let crown = null;
    if (fancy) { crown = new THREE.Group(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; const sp = mesh(new THREE.ConeGeometry(0.04, 0.16, 4), glow('#ffd76b', 2), Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17); crown.add(sp); } { const _o = mesh(new THREE.TorusGeometry(0.17, 0.02, 5, 18), glow('#ffd76b', 1.6), 0, 0.24, 0); _o.rotation.x = Math.PI / 2; crown.add(_o); } g.add(crown); }
    g.userData.anim = (t) => { core.rotation.set(t * 2, t * 3, 0); sat.forEach((s, i) => { const a = t * 4 + i * 6.28 / sat.length; s.position.set(Math.cos(a) * 0.4, Math.sin(a * 1.3) * 0.15, Math.sin(a) * 0.4); }); if (crown) crown.rotation.y = t; };
    return g;
  },
  vela(fancy) {
    const g = new THREE.Group();
    const robeC = fancy ? '#4a2a7a' : '#34428a', trimC = fancy ? '#f2c45a' : '#c9b38a', hatC = fancy ? '#3a1f63' : '#26306a';
    const body = new THREE.Group(); g.add(body);
    // manto com barra larga (lathe)
    const prof = [[0.46, 0], [0.42, 0.15], [0.33, 0.55], [0.26, 0.9], [0.2, 1.05], [0.0, 1.08]].map(p => new THREE.Vector2(p[0], p[1]));
    body.add(mesh(new THREE.LatheGeometry(prof, 14), std(robeC)));
    { const _o = mesh(new THREE.TorusGeometry(0.445, 0.035, 6, 24), std(trimC, { metalness: fancy ? 0.5 : 0.1 }), 0, 0.05, 0); _o.rotation.x = Math.PI / 2; body.add(_o); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; const r = mesh(new THREE.OctahedronGeometry(0.035, 0), glow(fancy ? '#f2c45a' : '#7fe3d4', 1.2), Math.sin(a) * 0.43, 0.13, Math.cos(a) * 0.43); body.add(r); }
    // capa
    const cape = mesh(new THREE.CylinderGeometry(0.24, 0.5, 1.0, 12, 1, true, Math.PI * 0.6, Math.PI * 0.8), std(fancy ? '#7a1f3a' : '#202a5c', { side: THREE.DoubleSide }), 0, 0.55, -0.02); body.add(cape);
    // cinto com fivela
    { const _o = mesh(new THREE.TorusGeometry(0.29, 0.035, 6, 20), std('#5a3a22'), 0, 0.7, 0); _o.rotation.x = Math.PI / 2; body.add(_o); }
    body.add(mesh(new THREE.BoxGeometry(0.1, 0.08, 0.03), std(trimC, { metalness: 0.6, roughness: 0.3 }), 0, 0.7, 0.29));
    body.add(mesh(new THREE.BoxGeometry(0.12, 0.14, 0.08), std('#6b4a2a'), 0.22, 0.6, 0.18)); // bolsinha
    // sapatos pontudos
    for (const s of [-1, 1]) { const sh = mesh(new THREE.ConeGeometry(0.07, 0.26, 6), std('#2a1d14'), s * 0.13, 0.05, 0.4); sh.rotation.x = Math.PI / 2; body.add(sh); }
    // cabeça
    const head = new THREE.Group(); head.position.y = 1.2; body.add(head);
    head.add(mesh(new THREE.SphereGeometry(0.2, 12, 10), std('#e8c4a0', { flatShading: false })));
    for (const s of [-1, 1]) {
      head.add(mesh(new THREE.SphereGeometry(0.03, 6, 4), std('#141414'), s * 0.075, 0.03, 0.18));
      const brow = mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), std('#e9e1cc'), s * 0.075, 0.09, 0.18); brow.rotation.z = s * 0.2; head.add(brow);
    }
    head.add(mesh(new THREE.SphereGeometry(0.035, 6, 4), std('#d9a882'), 0, -0.01, 0.2));
    const beard = mesh(new THREE.ConeGeometry(0.16, 0.42, 9), std('#ece6d8'), 0, -0.25, 0.1); beard.rotation.x = Math.PI - 0.25; head.add(beard);
    // chapéu com ponta dobrada
    head.add(mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 18), std(hatC), 0, 0.14, 0));
    { const _o = mesh(new THREE.TorusGeometry(0.205, 0.03, 6, 18), std(trimC, { metalness: 0.4 }), 0, 0.19, 0); _o.rotation.x = Math.PI / 2; head.add(_o); }
    const hat1 = mesh(new THREE.CylinderGeometry(0.12, 0.22, 0.38, 12), std(hatC), 0, 0.35, 0); head.add(hat1);
    const tip = new THREE.Group(); tip.position.set(0, 0.54, 0); tip.rotation.z = -0.5; head.add(tip);
    tip.add(mesh(new THREE.ConeGeometry(0.12, 0.42, 10), std(hatC), 0, 0.2, 0));
    tip.add(mesh(new THREE.OctahedronGeometry(0.05, 0), glow(fancy ? '#f2c45a' : '#fff1a8', 2), 0, 0.42, 0));
    const star = mesh(new THREE.OctahedronGeometry(0.05, 0), glow(trimC, 1.4), 0.1, 0.3, 0.17); head.add(star);
    // braço direito com castiçal
    const armR = new THREE.Group(); armR.position.set(0.24, 0.92, 0.02); body.add(armR);
    const slR = mesh(new THREE.ConeGeometry(0.1, 0.42, 8), std(robeC), 0, -0.15, 0.08); slR.rotation.x = -1.1; armR.add(slR);
    armR.add(mesh(new THREE.SphereGeometry(0.055, 8, 6), std('#e8c4a0'), 0, -0.22, 0.3));
    const holder = new THREE.Group(); holder.position.set(0, -0.15, 0.34); armR.add(holder);
    holder.add(mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.03, 12), std('#b8872e', { metalness: 0.7, roughness: 0.3 })));
    { const _o = mesh(new THREE.TorusGeometry(0.04, 0.012, 5, 10), std('#b8872e', { metalness: 0.7 }), 0.1, -0.01, 0); _o.rotation.y = Math.PI / 2; holder.add(_o); }
    holder.add(mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.2, 8), std('#f4eedc', { flatShading: false }), 0, 0.11, 0));
    holder.add(mesh(new THREE.SphereGeometry(0.02, 5, 4), std('#f4eedc'), 0.03, 0.18, 0.02)); // pingo de cera
    const flame = mesh(new THREE.ConeGeometry(0.035, 0.12, 8), glow('#ffcf6b', 3), 0, 0.27, 0); holder.add(flame);
    const fglow = glowSprite('rgba(255,220,140,1)', 'rgba(255,170,70,.35)', 0.8); fglow.position.y = 0.27; holder.add(fglow);
    // braço esquerdo: livro (ou cajado, no visual especial)
    const armL = new THREE.Group(); armL.position.set(-0.24, 0.92, 0.02); body.add(armL);
    const slL = mesh(new THREE.ConeGeometry(0.1, 0.42, 8), std(robeC), 0, -0.15, 0.08); slL.rotation.x = -1.1; armL.add(slL);
    armL.add(mesh(new THREE.SphereGeometry(0.055, 8, 6), std('#e8c4a0'), 0, -0.22, 0.3));
    let book = null, staffGem = null, runes = null;
    if (!fancy) {
      book = new THREE.Group(); book.position.set(0, -0.2, 0.34); book.rotation.set(-0.5, 0, 0); armL.add(book);
      book.add(mesh(new THREE.BoxGeometry(0.26, 0.04, 0.2), std('#7a2f3a')));
      book.add(mesh(new THREE.BoxGeometry(0.24, 0.03, 0.18), std('#efe6cf'), 0, 0.03, 0));
      book.add(mesh(new THREE.BoxGeometry(0.02, 0.05, 0.2), std('#c9b38a'), 0, 0.01, 0));
    } else {
      const staff = new THREE.Group(); staff.position.set(0, -0.22, 0.32); armL.add(staff);
      staff.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.5, 6), std('#5a3a22'), 0, 0.1, 0));
      staff.add(mesh(new THREE.TorusGeometry(0.08, 0.015, 5, 12), std('#f2c45a', { metalness: 0.6 }), 0, 0.88, 0));
      staffGem = mesh(new THREE.OctahedronGeometry(0.09, 0), glow('#b59cff', 2.4), 0, 0.92, 0); staff.add(staffGem);
      const sg = glowSprite('rgba(220,200,255,1)', 'rgba(181,156,255,.35)', 0.9); sg.position.y = 0.92; staff.add(sg);
      runes = new THREE.Group(); runes.position.y = 0.6; g.add(runes);
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; runes.add(mesh(new THREE.OctahedronGeometry(0.05, 0), glow('#f2c45a', 2), Math.cos(a) * 0.65, 0, Math.sin(a) * 0.65)); }
    }
    g.userData.anim = (t, k) => {
      flame.scale.set(1 + Math.sin(t * 23 + k) * 0.15, 0.8 + Math.sin(t * 17 + k) * 0.3, 1); fglow.material.opacity = 0.75 + Math.sin(t * 13 + k) * 0.25;
      head.rotation.y = Math.sin(t * 0.7 + k) * 0.45; head.rotation.x = book ? 0.15 + Math.sin(t * 0.5 + k) * 0.1 : 0;
      body.position.y = Math.abs(Math.sin(t * 2 + k)) * 0.02; body.scale.y = 1 + Math.sin(t * 2.2 + k) * 0.012;
      armR.rotation.x = Math.sin(t * 1.3 + k) * 0.08;
      if (book) book.rotation.z = Math.sin(t * 0.9 + k) * 0.1;
      if (staffGem) staffGem.rotation.y = t * 2;
      if (runes) runes.rotation.y = t * 0.8;
    };
    return g;
  },
  coruja(fancy) {
    const g = new THREE.Group(); const brown = std(fancy ? '#6d5a8a' : '#8a6a48'), light = std(fancy ? '#d8d0f0' : '#d8c3a0');
    const body = mesh(new THREE.SphereGeometry(0.32, 10, 8), brown, 0, 0, 0); body.scale.set(1, 1.2, 0.95); g.add(body);
    const belly = mesh(new THREE.SphereGeometry(0.24, 10, 8), light, 0, -0.04, 0.14); belly.scale.set(1, 1.2, 0.7); g.add(belly);
    const head = new THREE.Group(); head.position.y = 0.42; g.add(head);
    const hm = mesh(new THREE.SphereGeometry(0.26, 10, 8), brown); hm.scale.set(1.1, 0.9, 1); head.add(hm);
    for (const s of [-1, 1]) {
      head.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), std('#f4efe0'), s * 0.11, 0.02, 0.2));
      head.add(mesh(new THREE.SphereGeometry(0.055, 8, 6), glow(fancy ? '#7fe3d4' : '#f2b45a', 1), s * 0.11, 0.02, 0.28));
      if (!fancy) { const ear = mesh(new THREE.ConeGeometry(0.06, 0.2, 5), brown, s * 0.17, 0.24, 0); ear.rotation.z = -s * 0.4; head.add(ear); }
    }
    const beak = mesh(new THREE.ConeGeometry(0.04, 0.1, 5), std('#e0a040'), 0, -0.07, 0.27); beak.rotation.x = Math.PI / 2 + 0.4; head.add(beak);
    if (fancy) { // elmo dourado com crista
      const gold = std('#f2c45a', { metalness: 0.7, roughness: 0.3 });
      const helm = mesh(new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold, 0, 0.05, 0); helm.scale.set(1.1, 0.8, 1.05); head.add(helm);
      const crest = mesh(new THREE.ConeGeometry(0.05, 0.3, 4), std('#c8344a'), 0, 0.3, -0.05); head.add(crest);
      for (const s of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.05, 0.22, 4), gold, s * 0.26, 0.15, 0); w.rotation.z = -s * 1.1; head.add(w); }
    }
    const wings = [-1, 1].map(s => {
      const w = new THREE.Group(); w.position.set(s * 0.3, 0.05, -0.02); g.add(w);
      const wm = mesh(new THREE.SphereGeometry(0.28, 8, 6), std(fancy ? '#4f3f70' : '#6e5238')); wm.scale.set(0.3, 1, 0.8); wm.position.y = -0.03; w.add(wm);
      if (fancy) for (let i = 0; i < 3; i++) w.add(mesh(new THREE.BoxGeometry(0.02, 0.05, 0.12), glow('#7fe3d4', 2.2), s * 0.08, 0.12 - i * 0.1, 0.05));
      return w;
    });
    for (const s of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.04, 0.1, 4), std('#e0a040'), s * 0.1, -0.4, 0.08));
    g.userData.anim = (t, k) => { const f = Math.sin(t * 12 + k) * 0.7; wings[0].rotation.z = 0.2 + f; wings[1].rotation.z = -0.2 - f; head.rotation.y = Math.sin(t * 0.9 + k) * 0.5; };
    return g;
  },
  golem(fancy) {
    const g = new THREE.Group(); const rock = std(fancy ? '#6f7898' : '#7d869f'), dark = std('#5a6078'); const runeC = fancy ? '#b59cff' : '#7fe3d4';
    const torso = mesh(new THREE.BoxGeometry(0.9, 0.8, 0.6), rock, 0, 1.0, 0); torso.rotation.y = 0.05; g.add(torso);
    g.add(mesh(new THREE.BoxGeometry(0.5, 0.42, 0.45), rock, 0, 1.62, 0.04));
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.08, 0.06, 0.02), glow(runeC, 2.6), s * 0.12, 1.66, 0.27));
    const rune = mesh(new THREE.OctahedronGeometry(0.12, 0), glow(runeC, 2), 0, 1.05, 0.32); g.add(rune);
    g.add(mesh(new THREE.DodecahedronGeometry(0.25, 0), dark, -0.55, 1.35, 0)); g.add(mesh(new THREE.DodecahedronGeometry(0.25, 0), dark, 0.55, 1.35, 0));
    if (fancy) { // cristais brotando dos ombros e das costas
      const cm = toonMat({ color: '#c9b8ff', emissive: '#7a5fd6', emissiveIntensity: 1.1, roughness: 0.15, metalness: 0.2, flatShading: true });
      [[-0.55, 1.62, 0, -0.4], [-0.62, 1.55, 0.1, -0.9], [0.55, 1.62, 0, 0.4], [0.66, 1.5, -0.05, 0.9], [0, 1.25, -0.36, 0], [0.18, 1.1, -0.34, 0.3], [-0.2, 1.0, -0.33, -0.3]].forEach(([x, y, z, r]) => { const c = mesh(new THREE.OctahedronGeometry(0.12, 0), cm, x, y, z); c.scale.y = 2.2; c.rotation.z = r; g.add(c); });
    }
    const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.62, 1.3, 0); a.add(mesh(new THREE.BoxGeometry(0.28, 0.75, 0.3), rock, 0, -0.4, 0)); a.add(mesh(new THREE.BoxGeometry(0.34, 0.3, 0.36), dark, 0, -0.85, 0)); g.add(a); return a; });
    const legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * 0.25, 0.6, 0); l.add(mesh(new THREE.BoxGeometry(0.3, 0.6, 0.34), dark, 0, -0.3, 0)); g.add(l); return l; });
    g.userData.anim = (t, k) => { const w = Math.sin(t * 3 + k) * 0.45; legs[0].rotation.x = w; legs[1].rotation.x = -w; arms[0].rotation.x = -w * 0.7; arms[1].rotation.x = w * 0.7; rune.rotation.y = t * 2; };
    return g;
  },
  sala(fancy) {
    const g = new THREE.Group(); const skin = std(fancy ? '#3a4fb0' : '#e0603a'), skin2 = std(fancy ? '#2a3a8a' : '#c84a2e'), belly = std(fancy ? '#7fd0ff' : '#f2b45a');
    const fireC = fancy ? '#6fc8ff' : '#ffb347';
    const segs = [];
    for (let i = 0; i < 6; i++) { const r = 0.2 - i * 0.022; const s = mesh(new THREE.SphereGeometry(r, 8, 6), i % 2 ? skin : skin2); s.scale.set(1, 0.75, 1.25); g.add(s); segs.push(s); }
    const spots = segs.slice(0, 4).map((s, i) => { const sp = mesh(new THREE.SphereGeometry(0.05, 5, 4), glow(fireC, 1.6)); g.add(sp); return sp; });
    const head = mesh(new THREE.SphereGeometry(0.19, 8, 6), skin); head.scale.set(1, 0.7, 1.4); g.add(head);
    for (const s of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.045, 6, 4), glow('#fff1a8', 2), s * 0.1, 0.07, 0.12));
    const legs = []; for (let i = 0; i < 4; i++) { const l = mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.22, 5), belly); g.add(l); legs.push(l); }
    const fl = mesh(new THREE.ConeGeometry(0.1, 0.35, 6), glow(fireC, 2.4)); g.add(fl);
    const fs = glowSprite(fancy ? 'rgba(170,220,255,.95)' : 'rgba(255,170,90,.9)', fancy ? 'rgba(80,160,255,.3)' : 'rgba(255,120,60,.3)', 1.2); g.add(fs);
    g.userData.anim = (t, k) => {
      for (let i = 0; i < segs.length; i++) segs[i].position.set(Math.sin(t * 5 + i * 0.8 + k) * 0.08 * i * 0.6, 0.18, -i * 0.24);
      spots.forEach((sp, i) => sp.position.set(segs[i].position.x, 0.3, segs[i].position.z));
      head.position.set(Math.sin(t * 5 + k - 0.8) * 0.03, 0.2, 0.3);
      legs.forEach((l, i) => { const side = i % 2 ? 1 : -1, z = i < 2 ? 0.1 : -0.55; l.position.set(side * 0.2, 0.1, z + Math.sin(t * 10 + i * 1.6) * 0.06); l.rotation.z = side * 0.6; });
      const tail = segs[segs.length - 1].position; fl.position.set(tail.x, 0.38, tail.z - 0.05); fl.scale.y = 0.8 + Math.sin(t * 20) * 0.3; fs.position.copy(fl.position);
    };
    return g;
  },
  fantasma(fancy) {
    const g = new THREE.Group();
    const prof = []; for (let i = 0; i <= 12; i++) { const y = i / 12; prof.push(new THREE.Vector2(y < 0.6 ? 0.42 + Math.sin(y * 10) * 0.02 : Math.sqrt(Math.max(0, 1 - Math.pow((y - 0.6) / 0.4, 2))) * 0.42, y * 1.1)); }
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 14), toonMat({ color: fancy ? '#b8ffd8' : '#c9b8ff', emissive: fancy ? '#2fbf7a' : '#7a5fd6', emissiveIntensity: 0.7, transparent: true, opacity: 0.72, side: THREE.DoubleSide, flatShading: true }));
    g.add(body);
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), std('#1a1030'), s * 0.14, 0.78, 0.36));
    g.add(mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 10), std('#1a1030'), 0, 0.6, 0.39));
    const held = new THREE.Group(); held.position.set(0.55, 0.6, 0.2); g.add(held);
    if (!fancy) {
      held.add(mesh(new THREE.BoxGeometry(0.34, 0.05, 0.26), std('#6b2f3a'))); held.add(mesh(new THREE.BoxGeometry(0.3, 0.04, 0.24), std('#efe6cf'), 0, 0.04, 0));
    } else { // lanterna espectral
      const iron = std('#2a2a30', { metalness: 0.6 });
      held.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 6), iron, 0, -0.14, 0)); held.add(mesh(new THREE.ConeGeometry(0.13, 0.12, 6), iron, 0, 0.16, 0));
      held.add(mesh(new THREE.TorusGeometry(0.05, 0.012, 5, 10), iron, 0, 0.26, 0));
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; held.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 4), iron, Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1)); }
      held.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), glow('#8fffc0', 3)));
      held.add(glowSprite('rgba(170,255,210,1)', 'rgba(80,230,150,.35)', 1.3));
    }
    g.userData.anim = (t, k) => { body.scale.set(1 + Math.sin(t * 3 + k) * 0.04, 1, 1); held.position.y = 0.6 + Math.sin(t * 2 + k) * 0.08; held.rotation.y = fancy ? Math.sin(t + k) * 0.3 : t + k; };
    return g;
  },
  wyrm(fancy) {
    const g = new THREE.Group(); const blue = toonMat({ color: '#5fd0ff', emissive: '#1d6c9a', emissiveIntensity: 0.6, roughness: 0.2, metalness: 0.3, flatShading: true });
    const hornM = fancy ? std('#f2c45a', { metalness: 0.7, roughness: 0.3 }) : std('#e9fbff');
    const body = mesh(new THREE.SphereGeometry(0.55, 10, 8), blue); body.scale.set(0.8, 0.7, 1.6); g.add(body);
    const neck = mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.8, 7), blue, 0, 0.35, 0.95); neck.rotation.x = 1.0; g.add(neck);
    const head = mesh(new THREE.ConeGeometry(0.26, 0.7, 6), blue, 0, 0.62, 1.45); head.rotation.x = Math.PI / 2; g.add(head);
    for (const s of [-1, 1]) {
      const horn = mesh(new THREE.ConeGeometry(0.05, fancy ? 0.55 : 0.4, 5), hornM, s * 0.12, 0.85, 1.3); horn.rotation.x = -0.8; g.add(horn);
      g.add(mesh(new THREE.SphereGeometry(0.05, 6, 4), glow('#ffffff', 2.5), s * 0.13, 0.7, 1.55));
    }
    const tail = []; for (let i = 0; i < 4; i++) { const t = mesh(new THREE.ConeGeometry(0.22 - i * 0.04, 0.6, 6), blue); t.rotation.x = -Math.PI / 2; g.add(t); tail.push(t); }
    const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.lineTo(1.9, 0.5); wingShape.lineTo(1.5, -0.2); wingShape.lineTo(1.1, -0.1); wingShape.lineTo(0.8, -0.5); wingShape.lineTo(0.4, -0.2); wingShape.lineTo(0, -0.5);
    const wingMat = fancy
      ? toonMat({ color: '#ffb0f0', emissive: '#b04fd6', emissiveIntensity: 0.9, transparent: true, opacity: 0.8, side: THREE.DoubleSide, flatShading: true })
      : toonMat({ color: '#a8e8ff', emissive: '#3aa0d0', emissiveIntensity: 0.5, transparent: true, opacity: 0.75, side: THREE.DoubleSide, flatShading: true });
    const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(s * 0.3, 0.3, 0.2); const w = new THREE.Mesh(new THREE.ShapeGeometry(wingShape), wingMat); w.rotation.x = -Math.PI / 2; w.scale.x = s; pv.add(w); if (fancy) { const sp = glowSprite('rgba(255,200,250,.8)', 'rgba(180,120,255,.25)', 1.6); sp.position.set(s * 1.1, 0, 0); pv.add(sp); } g.add(pv); return pv; });
    for (let i = 0; i < 4; i++) { const sp = mesh(new THREE.OctahedronGeometry(0.12, 0), fancy ? hornM : std('#e9fbff'), 0, 0.42, 0.5 - i * 0.35); sp.scale.y = 1.6; g.add(sp); }
    g.userData.anim = (t, k) => { const f = Math.sin(t * 4 + k) * 0.6; wings[0].rotation.z = f; wings[1].rotation.z = -f; tail.forEach((s, i) => s.position.set(Math.sin(t * 3 + i * 0.7 + k) * 0.12 * (i + 1), 0, -0.9 - i * 0.45)); };
    return g;
  },
  estrela(fancy) {
    const g = new THREE.Group(); const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.26 : 0.62; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 1 }), glow(fancy ? '#ffc94a' : '#fff1a8', 1.6)); star.geometry.center(); g.add(star);
    for (const s of [-1, 1]) star.add(mesh(new THREE.SphereGeometry(0.05, 6, 4), std('#3a2a10'), s * 0.12, 0.05, 0.2));
    { const _o = mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 10, Math.PI), std('#3a2a10'), 0, -0.07, 0.2); _o.rotation.z = Math.PI; star.add(_o); }
    g.add(glowSprite('rgba(255,250,210,1)', 'rgba(255,241,168,.35)', fancy ? 4 : 3));
    let rays = null;
    if (fancy) { rays = new THREE.Group(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; const r = mesh(new THREE.ConeGeometry(0.05, 0.35, 4), glow('#ffb347', 2), Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0); r.rotation.z = a - Math.PI / 2; rays.add(r); } rays.add(mesh(new THREE.TorusGeometry(0.8, 0.025, 5, 40), glow('#ffd76b', 1.8))); g.add(rays); }
    g.userData.anim = (t, k) => { star.rotation.y = Math.sin(t * 1.5 + k) * 0.6; star.rotation.z = Math.sin(t + k) * 0.2; if (rays) rays.rotation.z = t * 0.7; };
    return g;
  },
};

MODELS.fenix = function (fancy) {
  const g = new THREE.Group();
  const c1 = fancy ? '#3a7fd6' : '#e2402a', c2 = fancy ? '#9fe6ff' : '#ffb347', em = fancy ? '#2a6fd0' : '#ff4a1a';
  const bodyM = std(c1, { emissive: em, emissiveIntensity: 0.35 }), featM = glow(c2, 0.7);
  const st = new THREE.Group(), eyeM = std('#1a1030'); // partes paradas: juntadas por material (menos draw calls)
  const body = mesh(new THREE.SphereGeometry(0.34, 10, 8), bodyM, 0, 0, 0); body.scale.set(0.85, 0.85, 1.35); st.add(body);
  st.add(mesh(new THREE.SphereGeometry(0.22, 10, 8), bodyM, 0, 0.3, 0.42));
  { const b = mesh(new THREE.ConeGeometry(0.07, 0.24, 5), std('#f2c45a'), 0, 0.27, 0.68); b.rotation.x = Math.PI / 2; st.add(b); }
  for (const s of [-1, 1]) st.add(mesh(new THREE.SphereGeometry(0.04, 6, 4), eyeM, s * 0.1, 0.36, 0.6));
  for (let i = 0; i < 3; i++) { const c = mesh(new THREE.ConeGeometry(0.06, 0.34, 5), featM, (i - 1) * 0.08, 0.55, 0.36 - i * 0.06); c.rotation.x = -0.5 - i * 0.2; st.add(c); } // crista
  const tl = [-0.25, 0, 0.25].map((r, i) => { const t = mesh(new THREE.ConeGeometry(0.07, 1.1, 5), i === 1 ? featM : bodyM, r * 0.6, -0.05, -0.85); t.rotation.x = -Math.PI / 2 - 0.15; t.rotation.z = r; st.add(t); return t; });
  const stm = mergeByMat(st, true); while (stm.children.length) g.add(stm.children[0]);
  const wShape = new THREE.Shape(); wShape.moveTo(0, 0.15); wShape.lineTo(1.1, 0.35); wShape.lineTo(1.4, 0.0); wShape.lineTo(1.0, -0.15); wShape.lineTo(0.7, -0.35); wShape.lineTo(0.35, -0.2); wShape.lineTo(0, -0.3);
  const wingM = toonMat({ color: fancy ? '#7fc8ff' : '#ff8a3d', emissive: em, emissiveIntensity: 0.45, side: THREE.DoubleSide, flatShading: true });
  const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(s * 0.22, 0.12, 0.05); const w = new THREE.Mesh(new THREE.ShapeGeometry(wShape), wingM); w.rotation.x = -Math.PI / 2; w.scale.set(s * 0.75, 0.75, 1); pv.add(w); g.add(pv); return pv; });
  const fs = glowSprite(fancy ? 'rgba(200,240,255,.7)' : 'rgba(255,190,110,.7)', fancy ? 'rgba(80,170,255,.2)' : 'rgba(255,110,50,.2)', fancy ? 2.4 : 1.8); g.add(fs);
  g.userData.anim = (t, k) => { const f = Math.sin(t * 6 + k) * 0.7; wings[0].rotation.z = f; wings[1].rotation.z = -f; fs.scale.setScalar((fancy ? 2.4 : 1.8) * (1 + Math.sin(t * 8 + k) * 0.08)); };
  g.scale.setScalar(1.3);
  return g;
};
MODELS.grifo = function (fancy) {
  const g = new THREE.Group(), st = new THREE.Group();
  const fur = std(fancy ? '#d8dcef' : '#d9a85e'), head = std('#f4f0e6'), beak = std('#f2c45a'), wingC = fancy ? '#9fc4ff' : '#8a5a3a';
  const body = mesh(new THREE.SphereGeometry(0.42, 10, 8), fur, 0, 0, -0.1); body.scale.set(0.85, 0.8, 1.45); st.add(body);
  st.add(mesh(new THREE.SphereGeometry(0.28, 10, 8), head, 0, 0.35, 0.55));
  { const b = mesh(new THREE.ConeGeometry(0.1, 0.32, 5), beak, 0, 0.3, 0.88); b.rotation.x = Math.PI / 2 + 0.35; st.add(b); }
  for (const s of [-1, 1]) {
    st.add(mesh(new THREE.SphereGeometry(0.045, 6, 4), std('#1a1030'), s * 0.12, 0.42, 0.78));
    const ear = mesh(new THREE.ConeGeometry(0.06, 0.22, 4), head, s * 0.14, 0.62, 0.45); ear.rotation.x = -0.4; st.add(ear);
    for (const z of [0.3, -0.5]) { const l = mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.4, 5), fur, s * 0.2, -0.38, z); st.add(l); }
  }
  { const t = mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.8, 5), fur, 0, 0.05, -0.95); t.rotation.x = -1.1; st.add(t); st.add(mesh(new THREE.SphereGeometry(0.09, 6, 5), std('#8a5a3a'), 0, 0.38, -1.25)); }
  if (fancy) { // armadura celeste: elmo e peitoral dourados
    const gold = std('#f2c45a', { metalness: 0.6, roughness: 0.3 });
    st.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 10), gold, 0, 0.55, 0.52));
    const pl = mesh(new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), gold, 0, 0.05, 0.3); pl.rotation.x = Math.PI / 2; st.add(pl);
  }
  const mm = mergeByMat(st, true); while (mm.children.length) g.add(mm.children[0]);
  const ws = new THREE.Shape(); ws.moveTo(0, 0.2); ws.lineTo(0.7, 0.45); ws.lineTo(1.4, 0.4); ws.lineTo(1.55, 0.1); ws.lineTo(1.2, -0.05); ws.lineTo(1.3, -0.25); ws.lineTo(0.9, -0.25); ws.lineTo(0.95, -0.45); ws.lineTo(0.5, -0.35); ws.lineTo(0, -0.3);
  const wm = toonMat({ color: wingC, emissive: fancy ? '#3a6ad0' : '#000000', emissiveIntensity: fancy ? 0.4 : 0, side: THREE.DoubleSide, flatShading: true });
  const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(s * 0.25, 0.2, 0.05); const w = new THREE.Mesh(new THREE.ShapeGeometry(ws), wm); w.rotation.x = -Math.PI / 2; w.scale.x = s; pv.add(w); g.add(pv); return pv; });
  g.userData.anim = (t, k) => { const f = Math.sin(t * 3.2 + k) * 0.55; wings[0].rotation.z = f; wings[1].rotation.z = -f; };
  g.scale.setScalar(1.25);
  return g;
};
MODELS.ent = function (fancy) {
  const g = new THREE.Group(), st = new THREE.Group();
  const bark = std('#7a5638'), dark = std('#4a3222'), leafA = std(fancy ? '#ffb3cf' : '#4f9a4a'), leafB = std(fancy ? '#ff8fb8' : '#3f8240');
  const trunk = mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.5, 8), bark, 0, 1.05, 0); st.add(trunk);
  for (const s of [-1, 1]) {
    st.add(mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.6, 6), dark, s * 0.25, 0.3, 0)); // pernas-raiz
    st.add(mesh(new THREE.SphereGeometry(0.09, 6, 5), std('#ffe9a8'), s * 0.15, 1.35, 0.4)); // olhos
    st.add(mesh(new THREE.BoxGeometry(0.2, 0.05, 0.05), dark, s * 0.16, 1.5, 0.42)); // sobrancelhas
  }
  { const m = mesh(new THREE.BoxGeometry(0.3, 0.06, 0.05), dark, 0, 1.08, 0.46); st.add(m); } // boca
  st.add(mesh(new THREE.IcosahedronGeometry(0.75, 0), leafA, 0, 2.15, 0));
  st.add(mesh(new THREE.IcosahedronGeometry(0.5, 0), leafB, 0.45, 1.95, 0.15));
  st.add(mesh(new THREE.IcosahedronGeometry(0.48, 0), leafB, -0.45, 2.0, -0.1));
  if (fancy) for (let k = 0; k < 5; k++) { const b = k / 5 * Math.PI * 2; st.add(mesh(new THREE.SphereGeometry(0.1, 6, 4), std('#fff4f8'), Math.sin(b) * 0.6, 2.4 + (k % 2) * 0.2, Math.cos(b) * 0.6)); }
  const mm = mergeByMat(st, true); while (mm.children.length) g.add(mm.children[0]);
  const arms = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(s * 0.42, 1.3, 0); const a = mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.9, 5), bark, s * 0.1, -0.4, 0); a.rotation.z = s * 0.35; pv.add(a); pv.add(mesh(new THREE.IcosahedronGeometry(0.2, 0), leafB, s * 0.25, -0.85, 0)); g.add(pv); return pv; });
  g.userData.anim = (t, k) => { const w = Math.sin(t * 1.6 + k); arms[0].rotation.x = w * 0.5; arms[1].rotation.x = -w * 0.5; g.rotation.z = w * 0.04; };
  g.scale.setScalar(1.15);
  return g;
};
MODELS.tita = function (fancy) {
  const g = new THREE.Group(), st = new THREE.Group();
  const rk = std('#5f6482'), rk2 = std('#4a4e6a'), rune = std(fancy ? '#ffd45a' : '#7fe3ff', { emissive: fancy ? '#a07010' : '#1f86b0', emissiveIntensity: 0.6 });
  st.add(mesh(new THREE.BoxGeometry(1.1, 1.0, 0.7), rk, 0, 1.55, 0)); // peito
  st.add(mesh(new THREE.BoxGeometry(0.8, 0.45, 0.55), rk2, 0, 0.85, 0)); // cintura
  st.add(mesh(new THREE.BoxGeometry(0.6, 0.5, 0.55), rk, 0, 2.35, 0.02)); // cabeça
  for (const s of [-1, 1]) {
    st.add(mesh(new THREE.BoxGeometry(0.34, 0.65, 0.4), rk2, s * 0.25, 0.32, 0)); // pernas
    st.add(mesh(new THREE.BoxGeometry(0.14, 0.08, 0.05), rune, s * 0.13, 2.4, 0.3)); // olhos
    st.add(mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), rk2, s * 0.75, 1.85, 0)); // ombros
  }
  st.add(mesh(new THREE.BoxGeometry(0.1, 0.55, 0.05), rune, 0, 1.52, 0.36)); for (const s2 of [-1, 1]) { const d = mesh(new THREE.BoxGeometry(0.09, 0.32, 0.05), rune, s2 * 0.1, 1.82, 0.36); d.rotation.z = -s2 * 0.6; st.add(d); } // runa do peito (ᛉ)
  if (fancy) { const cr = mesh(new THREE.TorusGeometry(0.3, 0.07, 6, 12), std('#f2c45a', { metalness: 0.6, roughness: 0.3 }), 0, 2.64, 0.02); cr.rotation.x = Math.PI / 2; st.add(cr); }
  const mm = mergeByMat(st, true); while (mm.children.length) g.add(mm.children[0]);
  const arms = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(s * 0.8, 1.85, 0); pv.add(mesh(new THREE.BoxGeometry(0.38, 1.4, 0.4), rk, 0, -0.75, 0)); g.add(pv); return pv; });
  const orb = mesh(new THREE.OctahedronGeometry(0.16, 0), rune, 0, 3.05, 0); g.add(orb); // pedra rúnica flutuando
  g.userData.anim = (t, k) => { const w = Math.sin(t * 1.2 + k); arms[0].rotation.x = w * 0.35; arms[1].rotation.x = -w * 0.35; orb.position.y = 3.05 + Math.sin(t * 2 + k) * 0.12; orb.rotation.y = t * 1.5; };
  g.scale.setScalar(1.2);
  return g;
};
MODELS.kraken = function (fancy) {
  const g = new THREE.Group(), st = new THREE.Group();
  const skin = std(fancy ? '#5a3ad0' : '#d94a88'), skin2 = std(fancy ? '#4428a8' : '#b8306c'), dot = std(fancy ? '#ffe9a8' : '#ffd0e4');
  const head = mesh(new THREE.SphereGeometry(0.55, 12, 10), skin, 0, 0.75, 0); head.scale.set(1, 1.2, 1); st.add(head);
  for (const s of [-1, 1]) {
    st.add(mesh(new THREE.SphereGeometry(0.14, 8, 6), std('#ffffff'), s * 0.22, 0.65, 0.45));
    st.add(mesh(new THREE.SphereGeometry(0.07, 6, 5), std('#1a1630'), s * 0.22, 0.65, 0.57));
  }
  for (const [x, y, z] of [[0.25, 1.15, 0.3], [-0.3, 1.05, 0.35], [0.05, 1.3, 0.15]]) st.add(mesh(new THREE.SphereGeometry(0.06, 6, 4), dot, x, y, z));
  if (fancy) for (let k = 0; k < 6; k++) { const b = k / 6 * Math.PI * 2; st.add(mesh(new THREE.OctahedronGeometry(0.06, 0), std('#fff7c0', { emissive: '#a08020', emissiveIntensity: 0.5 }), Math.sin(b) * 0.62, 0.95 + (k % 2) * 0.25, Math.cos(b) * 0.62)); }
  const mm = mergeByMat(st, true); while (mm.children.length) g.add(mm.children[0]);
  const tents = [], tg = new THREE.ConeGeometry(0.11, 0.85, 6); for (let k = 0; k < 6; k++) { const b = k / 6 * Math.PI * 2; const pv = new THREE.Group(); pv.position.set(Math.sin(b) * 0.32, 0.25, Math.cos(b) * 0.32); pv.rotation.y = b;
    const t = mesh(tg, skin2, 0, -0.38, 0); t.rotation.x = Math.PI; pv.add(t); g.add(pv); tents.push(pv); }
  g.userData.anim = (t, k) => tents.forEach((pv, i) => { pv.rotation.x = 0.35 + Math.sin(t * 3 + i + k) * 0.35; });
  g.scale.setScalar(1.1);
  return g;
};
MODELS.dragao = function (fancy) {
  const g = new THREE.Group(), st = new THREE.Group();
  const sk = std(fancy ? '#2b2440' : '#d2452f'), sk2 = std(fancy ? '#1c1730' : '#a8331f'), belly = std(fancy ? '#9a7cff' : '#f2c45a'), horn = std('#f1e6cf');
  const body = mesh(new THREE.SphereGeometry(0.55, 10, 8), sk, 0, 0, 0); body.scale.set(0.85, 0.8, 1.45); st.add(body);
  const bl = mesh(new THREE.SphereGeometry(0.42, 8, 6), belly, 0, -0.18, 0.05); bl.scale.set(0.8, 0.6, 1.4); st.add(bl);
  const neck = mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.7, 7), sk, 0, 0.35, 0.75); neck.rotation.x = 0.9; st.add(neck);
  const head = mesh(new THREE.BoxGeometry(0.42, 0.34, 0.6), sk, 0, 0.62, 1.15); st.add(head);
  st.add(mesh(new THREE.BoxGeometry(0.3, 0.16, 0.3), sk2, 0, 0.52, 1.5)); // focinho
  for (const s of [-1, 1]) {
    const h = mesh(new THREE.ConeGeometry(0.06, 0.35, 5), horn, s * 0.14, 0.9, 1.0); h.rotation.x = -0.7; st.add(h);
    st.add(mesh(new THREE.SphereGeometry(0.06, 6, 4), std('#fff4a8', { emissive: '#a08010', emissiveIntensity: 0.6 }), s * 0.16, 0.7, 1.42));
  }
  for (let k = 0; k < 4; k++) { const sp = mesh(new THREE.ConeGeometry(0.08, 0.22, 4), sk2, 0, 0.45 - k * 0.04, 0.35 - k * 0.32); st.add(sp); } // espinhos das costas
  const tail = mesh(new THREE.ConeGeometry(0.2, 1.3, 6), sk, 0, -0.05, -1.25); tail.rotation.x = -Math.PI / 2 - 0.15; st.add(tail);
  if (fancy) for (let k = 0; k < 5; k++) st.add(mesh(new THREE.OctahedronGeometry(0.07, 0), std('#c9b8ff', { emissive: '#6a50d0', emissiveIntensity: 0.6 }), 0, 0.5 - k * 0.04, 0.5 - k * 0.32));
  const mm = mergeByMat(st, true); while (mm.children.length) g.add(mm.children[0]);
  const ws = new THREE.Shape(); ws.moveTo(0, 0.35); ws.lineTo(0.7, 0.75); ws.lineTo(1.55, 0.55); ws.lineTo(1.25, 0.05); ws.lineTo(1.0, -0.3); ws.lineTo(0.65, -0.1); ws.lineTo(0.35, -0.45); ws.lineTo(0, -0.3); ws.lineTo(0, 0.35); // asa de morcego
  const wg = new THREE.ShapeGeometry(ws); wg.rotateX(-Math.PI / 2); const wm = std(fancy ? '#3d2f66' : '#8f2a1a'); wm.side = THREE.DoubleSide;
  const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(s * 0.32, 0.3, 0.1); const w = mesh(wg, wm); if (s < 0) w.scale.x = -1; pv.add(w); g.add(pv); return pv; });
  g.userData.anim = (t, k) => { const f = Math.sin(t * 4 + k) * 0.6; wings[0].rotation.z = -f; wings[1].rotation.z = f; };
  g.scale.setScalar(1.25);
  return g;
};
const SHOW_MAX = 2; // v231: no máximo 2 por local (pedido do Vander; antes 3)
function layoutFamiliars() {
  if (!THREEOK) return;
  layoutHouses(window.__booted);
  GENS.forEach(g => {
    const want = Math.min(S.gens[g.id], SHOW_MAX); const arr = famG[g.id]; const fancy = has('look_' + g.id);
    if (arr.length && arr[0].userData.fancy !== fancy) while (arr.length) { const m = arr.pop(); scene.remove(m); disposeTree(m); }
    while (arr.length < want) { const m = MODELS[g.id](fancy); m.userData.fancy = fancy; outline(m); bakeModel(m); m.visible = !famHidden; m.userData.bs = m.scale.x; if (window.__booted) { m.userData.spawn = -SUMMON_T; m.scale.setScalar(0.001); } scene.add(m); arr.push(m); }
    while (arr.length > want) { const m = arr.pop(); scene.remove(m); disposeTree(m); }
  });
}
// desempenho (v70): junta as peças paradas de cada familiar numa malha só, com a cor de cada peça guardada nos vértices.
// As partes que se mexem (asas, cabeça, braços, chamas) ficam separadas; o desenho na tela é o mesmo, com bem menos draw calls.
const _bakeM4 = THREEOK ? new THREE.Matrix4() : null, _bakeN3 = THREEOK ? new THREE.Matrix3() : null, _bakeV = THREEOK ? new THREE.Vector3() : null;
function bakeModel(root, sameMat) {
  if (!THREEOK) return root;
  const nodes = []; root.traverse(o => { if (o !== root && !o.userData.isHull) nodes.push(o); });
  const snap = () => nodes.map(o => { const m = o.material, p = o.position, q = o.quaternion, c = o.scale; let s = p.x + ',' + p.y + ',' + p.z + ',' + q.x + ',' + q.y + ',' + q.z + ',' + q.w + ',' + c.x + ',' + c.y + ',' + c.z + ',' + o.visible;
    if (m && !Array.isArray(m)) s += ',' + m.opacity + ',' + (m.color ? m.color.getHex() : '') + ',' + (m.emissive ? m.emissive.getHex() : '') + ',' + m.emissiveIntensity; return s; });
  const moving = new Set(), anim = root.userData.anim;
  if (anim) { const s0 = snap(); for (const t of [0.37, 1.91, 3.3, 5.3, 8.6, 11.7]) for (const k of [0, 2.3]) { anim(t, k); snap().forEach((v, i) => { if (v !== s0[i]) moving.add(nodes[i]); }); } }
  // peças guardadas em userData (por nome) ou com material compartilhado/animado ficam como estão
  const refd = new Set(); const addRef = v => { if (v && v.isObject3D) refd.add(v); else if (Array.isArray(v)) v.forEach(addRef); };
  [root, ...nodes].forEach(o => { for (const k in o.userData) addRef(o.userData[k]); });
  const matUse = new Map(); nodes.forEach(o => { if (o.isMesh) matUse.set(o.material, (matUse.get(o.material) || 0) + 1); });
  const groups = new Map();
  for (const m of nodes) {
    if (!m.isMesh || m.isInstancedMesh || moving.has(m) || refd.has(m) || !m.visible) continue;
    const mt = m.material; if (!mt || Array.isArray(mt) || !mt.isMeshToonMaterial || mt.transparent || mt.vertexColors || mt.alphaTest || mt.wireframe) continue;
    // cor nos vértices só para material próprio e simples; os demais (com textura, sombreado especial ou compartilhados) juntam só com o mesmo material
    const own = !sameMat && !mt.map && !mt.userData.keep && mt.opacity === 1 && mt.onBeforeCompile === THREE.Material.prototype.onBeforeCompile;
    if (m.children.some(c => !c.userData.isHull) || m.geometry.morphAttributes.position || !m.geometry.attributes.normal || m.geometry.userData.keep) continue;
    let a = m.parent; while (a !== root && !moving.has(a)) a = a.parent;
    let ok = true; for (let b = m.parent; b !== a; b = b.parent) if (!b.visible) ok = false; if (!ok) continue;
    const hull = m.children.find(c => c.userData.isHull) || null;
    const key = !own ? a.uuid + '|m' + mt.uuid + '|' + !!hull : a.uuid + '|' + mt.emissive.getHex() + '|' + mt.emissiveIntensity + '|' + mt.side + '|' + (mt.gradientMap ? mt.gradientMap.uuid : '') + '|' + mt.fog + '|' + !!hull;
    if (!groups.has(key)) groups.set(key, { a, own, list: [] }); groups.get(key).list.push(m);
  }
  root.updateMatrixWorld(true);
  for (const { a, own, list } of groups.values()) {
    if (list.length < 2) continue;
    let n = 0; for (const m of list) n += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), Cc = new Float32Array(n * 3), withHull = !!list[0].children.find(c => c.userData.isHull), O = withHull ? new Float32Array(n * 3) : null, U = list.every(m => m.geometry.attributes.uv) ? new Float32Array(n * 2) : null;
    const inv = new THREE.Matrix4().copy(a.matrixWorld).invert(); let o = 0;
    for (const m of list) {
      const g = m.geometry, ix = g.index ? g.index.array : null, cnt = ix ? ix.length : g.attributes.position.count, pos = g.attributes.position, nor = g.attributes.normal;
      const hl = withHull ? m.children.find(c => c.userData.isHull).geometry.attributes.onormal : null;
      _bakeM4.multiplyMatrices(inv, m.matrixWorld); _bakeN3.getNormalMatrix(_bakeM4); const col = m.material.color;
      for (let i = 0; i < cnt; i++, o++) {
        const j = ix ? ix[i] : i;
        _bakeV.fromBufferAttribute(pos, j).applyMatrix4(_bakeM4); P[o * 3] = _bakeV.x; P[o * 3 + 1] = _bakeV.y; P[o * 3 + 2] = _bakeV.z;
        _bakeV.fromBufferAttribute(nor, j).applyMatrix3(_bakeN3).normalize(); N[o * 3] = _bakeV.x; N[o * 3 + 1] = _bakeV.y; N[o * 3 + 2] = _bakeV.z;
        if (U) { const uv = g.attributes.uv; U[o * 2] = uv.getX(j); U[o * 2 + 1] = uv.getY(j); }
        Cc[o * 3] = col.r; Cc[o * 3 + 1] = col.g; Cc[o * 3 + 2] = col.b;
        if (O) { _bakeV.fromBufferAttribute(hl, j).applyMatrix3(_bakeN3); O[o * 3] = _bakeV.x; O[o * 3 + 1] = _bakeV.y; O[o * 3 + 2] = _bakeV.z; }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (U) geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    let mat = list[0].material; if (own) { geo.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); mat = mat.clone(); mat.color.setRGB(1, 1, 1); mat.vertexColors = true; }
    const bm = new THREE.Mesh(geo, mat); bm.userData.baked = list.length; a.add(bm);
    if (O) { const hg = new THREE.BufferGeometry(); hg.setAttribute('position', geo.attributes.position); hg.setAttribute('onormal', new THREE.BufferAttribute(O, 3)); const h = new THREE.Mesh(hg, outlineMat()); h.userData.isHull = true; h.raycast = () => {}; bm.add(h); }
    for (const m of list) {
      m.parent.remove(m);
      for (const c of m.children) if (c.userData.isHull && c.geometry !== m.geometry.userData.hull) c.geometry.dispose();
      if (m.geometry.userData.hull) { m.geometry.userData.hull.dispose(); m.geometry.userData.hull = null; }
      m.geometry.dispose(); if (own && (matUse.set(m.material, matUse.get(m.material) - 1), matUse.get(m.material)) === 0) m.material.dispose();
    }
  }
  return root;
}
let famHidden = false;
// v98 (pedido do Vander): no máximo 3 familiares por local, e cada um com uma rotina própria em vez de só girar em volta da casa.
// Cada passo da rotina: [f, s, y, ação, segundos, olhar]. f = metros da casa em direção à torre, s = para o lado, y = altura.
// Entre um passo e outro o familiar anda (pés no chão, com gingado) ou voa (em arco). olhar: 't' = para a torre, 'h' = para a casa.
const FAM_MOVE = {
  vela: { v: 1.6, step: 9, bob: 0.08 }, golem: { v: 1.1, step: 6, bob: 0.12 }, sala: { v: 1.9, step: 14, bob: 0.05, hop: 0.6 },
  ent: { v: 0.7, step: 3, bob: 0.06 }, tita: { v: 0.8, step: 3.5, bob: 0.14 },
  coruja: { v: 4, fly: 1, hop: 2.5 }, fantasma: { v: 1.6, fly: 1, hop: 1 }, wyrm: { v: 3.5, fly: 1, hop: 3 }, estrela: { v: 2.5, fly: 1, hop: 2 },
  fenix: { v: 4, fly: 1, hop: 3 }, grifo: { v: 4, fly: 1, hop: 2.5 }, kraken: { v: 1.8, fly: 1, hop: 1 }, dragao: { v: 5, fly: 1, hop: 4 },
};
const FAM_ROUT = {
  vela: [ [[4, -1.5, 0, 'ler', 8, 't'], [6.5, -3, 0, 'look', 3]], [[4, 1.5, 0, 'cast', 4, 't'], [8, 0.5, 0, 'cast', 3, 't'], [5, 3, 0, 'hop', 2]], [[3.2, 0, 0, 'idle', 2, 'h'], [6, 2.5, 0, 'ler', 6, 't'], [5.5, -0.5, 0, 'spin', 1.5]] ],
  coruja: [ [[0, 0, 6.95, 'look', 6], [7, -3, 5, 'hover', 2], [4.5, -2, 0.45, 'hop', 3, 't'], [0, 0, 6.95, 'sleep', 5]], [[5, 2.5, 0.45, 'hop', 4], [9, 1, 7, 'hover', 2.5], [3, 4, 3, 'hover', 1.5], [0.6, 0, 6.6, 'look', 4]], [[6, 0, 9, 'hover', 3], [2, -4, 8, 'hover', 2], [8, 3, 6, 'hover', 2], [4, 0, 0.45, 'hop', 3]] ],
  golem: [ [[3.8, -1, 0, 'work', 5, 'h'], [7, -3, 0, 'idle', 2], [7, -3, 0, 'work', 3]], [[4, 1.2, 0, 'work', 6, 'h'], [6.5, 2.5, 0, 'look', 2]], [[6, 0, 0, 'idle', 3, 't'], [4.5, -3.5, 0, 'work', 4], [5.5, 3.5, 0, 'work', 4]] ],
  sala: [ [[3.5, -1.5, 0.22, 'idle', 3, 'h'], [0, 0, 4.3, 'sleep', 6], [5, -3, 0.22, 'spin', 2]], [[4.5, 1.5, 0.22, 'work', 4, 'h'], [6.5, 0, 0.22, 'spin', 2], [4, 3, 0.22, 'sleep', 4]], [[5.5, -2, 0.22, 'hop', 3], [3.6, 2.5, 0.22, 'work', 4, 'h'], [6, 3, 0.22, 'look', 2]] ],
  fantasma: [ [[0, 0, 2, 'hover', 3], [0, 0, 5.2, 'spin', 2], [5, -2.5, 1.4, 'look', 4], [0, 0, 2, 'hover', 2]], [[4, 2, 1.3, 'ler', 5, 't'], [2, 0, 5, 'hover', 3], [6, 1, 2.6, 'spin', 2]], [[6, -1, 3, 'hover', 3], [-1, 2, 1.5, 'hover', 3], [4.5, 3, 1, 'look', 3]] ],
  wyrm: [ [[0, 0, 3.8, 'sleep', 7], [8, -3, 8, 'hover', 2], [5, 2.5, 7, 'hover', 2]], [[5.5, -2, 0.4, 'look', 4, 't'], [6, 2, 8.5, 'hover', 2.5], [4.5, 1.8, 0.4, 'sleep', 5]], [[9, 0, 9, 'hover', 3], [4, -3, 7.5, 'hover', 2], [6.5, 1.5, 0.4, 'hop', 2]] ],
  estrela: [ [[0, 0, 7, 'twinkle', 5], [5, -3, 10, 'spin', 2], [0, 0, 7, 'twinkle', 3]], [[4, 3, 9, 'twinkle', 4], [8, -1, 12, 'spin', 2], [2, -2, 8, 'hover', 3]], [[6, 0, 6, 'hover', 3], [0, 0, 9.5, 'spin', 3], [3, -4, 7, 'twinkle', 3]] ],
  fenix: [ [[0, 0, 4.6, 'sleep', 6], [7, -4, 11, 'hover', 2], [10, 2, 8, 'hover', 1.5]], [[6, 3, 10, 'hover', 2], [3, -4, 12, 'spin', 1.5], [0, 0, 4.6, 'look', 4]], [[9, -2, 6, 'hover', 2], [4, 4, 9, 'hover', 2], [6, 0, 1.2, 'hop', 2.5]] ],
  grifo: [ [[0, 0, 6.6, 'look', 6], [10, -4, 10, 'hover', 2.5], [6, 3, 0.9, 'hop', 3]], [[5.5, -3, 0.9, 'look', 4, 't'], [8, 3, 11, 'hover', 2.5], [0, 0, 6.6, 'sleep', 4]], [[11, 0, 12, 'hover', 3], [3, -5, 9, 'hover', 2], [4.5, 1, 0.9, 'idle', 3]] ],
  ent: [ [[4.5, -2.5, 0, 'look', 6], [5.5, 1, 0, 'work', 4, 'h']], [[6, 2.5, 0, 'idle', 6], [4, 3.5, 0, 'look', 4]], [[7, -0.5, 0, 'work', 5, 't'], [5, -4, 0, 'idle', 5]] ],
  tita: [ [[4.5, -3, 0, 'work', 5], [4.5, 3, 0, 'work', 5]], [[7, 0, 0, 'look', 5, 't'], [5, -4.5, 0, 'idle', 4]], [[6, 4.5, 0, 'idle', 4], [8, 1.5, 0, 'work', 3, 't']] ],
  kraken: [ [[0, 0, -2.5, 'sleep', 4], [0, 0, 3, 'hover', 3], [5, -3, 3, 'spin', 2], [0, 0, 3, 'hover', 2]], [[4, 2, 2.5, 'hover', 4], [6, -1, 4, 'spin', 2], [0, 0, -2.5, 'sleep', 3]], [[0.8, -0.8, 2.2, 'hover', 3], [5.5, 3.5, 3.5, 'hover', 3], [2, -3.5, 2.8, 'look', 3]] ],
  dragao: [ [[0, 0, 5.6, 'sleep', 8], [10, -6, 13, 'hover', 2], [12, 4, 11, 'hover', 2]], [[11, 0, 14, 'hover', 2.5], [4, -6, 12, 'hover', 2], [6, 2, 0.7, 'look', 4, 't']], [[6, -3, 0.7, 'sleep', 5], [9, 4, 12, 'hover', 2.5], [0, 0, 5.6, 'look', 4]] ],
};
const _famV = THREEOK ? new THREE.Vector3() : null;
function famPt(H, st, out) { const ca = Math.cos(H.a), sa = Math.sin(H.a); return out.set(H.x - sa * st[0] + ca * st[1], st[2], H.z - ca * st[0] - sa * st[1]); }
const angTo = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
function famRoutine(g, m, j, t, dt) {
  const H = HOMES[g.id], seqs = FAM_ROUT[g.id], mv = FAM_MOVE[g.id]; if (!H || !seqs) return;
  const seq = seqs[j % seqs.length]; let b = m.userData.rt;
  if (!b) { // começa já no primeiro passo, cada um num ponto diferente do tempo
    m.rotation.order = 'YXZ'; b = m.userData.rt = { i: 0, ph: 'act', tt: seq[0][4] * (0.35 + 0.3 * j), tau: 0, from: new THREE.Vector3(), to: famPt(H, seq[0], new THREE.Vector3()), k: 0, dist: 1, yaw: H.a + Math.PI, fired: false };
  }
  const st = seq[b.i % seq.length]; let x, y, z, yawT = b.yaw, pitch = 0, roll = 0, sc = 1;
  if (b.ph === 'move') {
    b.k = Math.min(1, b.k + dt * mv.v / b.dist); const e = mv.fly ? b.k * b.k * (3 - 2 * b.k) : b.k;
    x = b.from.x + (b.to.x - b.from.x) * e; z = b.from.z + (b.to.z - b.from.z) * e;
    y = b.from.y + (b.to.y - b.from.y) * e + Math.sin(b.k * Math.PI) * (mv.hop || 0) * Math.min(1, b.dist / 4);
    if (Math.hypot(b.to.x - b.from.x, b.to.z - b.from.z) > 0.2) yawT = Math.atan2(b.to.x - b.from.x, b.to.z - b.from.z);
    if (mv.fly) pitch = 0.12; else { y += Math.abs(Math.sin(t * mv.step)) * mv.bob; roll = Math.sin(t * mv.step) * 0.07; }
    if (b.k >= 1) { b.ph = 'act'; b.tt = st[4]; b.tau = 0; b.fired = false; }
  } else {
    b.tau += dt; b.tt -= dt; const tau = b.tau, k = j * 1.7;
    x = b.to.x; y = b.to.y; z = b.to.z;
    if (st[5] === 't') yawT = Math.atan2(-x, -z); else if (st[5] === 'h') yawT = Math.atan2(H.x - x, H.z - z);
    switch (st[3]) {
      case 'ler': pitch = 0.14 + Math.sin(tau * 1.2) * 0.05; yawT += Math.sin(tau * 0.4 + k) * 0.15; break; // lendo, cabeça baixa
      case 'work': pitch = Math.max(0, Math.sin(tau * 4)) * 0.4; y += Math.max(0, Math.sin(tau * 4 + 2)) * 0.06; break; // martelando, cavando
      case 'look': yawT += Math.sin(tau * 1.3) * 0.8; break; // olha em volta
      case 'hop': y += Math.abs(Math.sin(tau * 5)) * 0.45; break; // pulinhos
      case 'spin': yawT = b.yaw + dt * 6; break; // rodopio
      case 'cast': yawT = b.yaw + dt * (tau < 1 ? 7 : 0); y += Math.max(0, Math.sin(tau * 3)) * 0.2;
        if (!b.fired && tau > 0.9) { b.fired = true; burst3(_famV.set(x, y + 2.3, z), 8, g.id === 'vela' ? '#ffd76b' : g.color); } break; // pratica um feitiço: gira e solta faíscas
      case 'sleep': pitch = 0.08; y -= 0.04; sc = 1 + Math.sin(tau * 1.6) * 0.035; break; // dormindo, respirando
      case 'hover': y += Math.sin(tau * 2 + k) * 0.35; break;
      case 'twinkle': sc = 1 + Math.sin(tau * 5) * 0.14; yawT = b.yaw + dt * 1.2; y += Math.sin(tau * 1.5) * 0.25; break; // pisca e gira devagar
      default: sc = 1 + Math.sin(tau * 1.6) * 0.02; // parado, respirando
    }
    if (b.tt <= 0) { // próximo passo da rotina
      b.from.copy(b.to); b.i = (b.i + 1) % seq.length; famPt(H, seq[b.i], b.to);
      b.dist = Math.max(0.3, b.from.distanceTo(b.to)); b.k = 0; b.ph = 'move';
    }
  }
  b.yaw = st[3] === 'spin' || st[3] === 'cast' || st[3] === 'twinkle' ? yawT : angTo(b.yaw, yawT, Math.min(1, dt * 6));
  m.position.set(x, y, z); m.rotation.set(pitch, b.yaw, roll);
  if (m.userData.spawn === undefined) m.scale.setScalar(m.userData.bs * sc);
}
// as 3 Faíscas do cristal: uma faz um oito, outra sobe e desce em espiral, a terceira dá piques de um ponto a outro
function faiscaRoutine(m, j, t, dt, cy) {
  const b = m.userData.rt || (m.userData.rt = { p: new THREE.Vector3(0, cy, 2), from: new THREE.Vector3(0, cy, 2), to: new THREE.Vector3(0, cy, 2), k: 1, wait: 0.5 + j * 0.4 });
  let x, y, z;
  if (j % 3 === 0) { x = Math.sin(t * 0.9) * 2.6; z = Math.sin(t * 1.8) * 1.3; y = cy + Math.sin(t * 1.3) * 0.5; }
  else if (j % 3 === 1) { const a = t * 1.7, r = 1.6 + Math.sin(t * 0.5) * 0.7; x = Math.cos(a) * r; z = Math.sin(a) * r; y = cy + Math.sin(t * 0.6) * 1.6; }
  else {
    if (b.k >= 1) { b.wait -= dt; if (b.wait <= 0) { b.from.copy(b.p); const a = Math.random() * Math.PI * 2, r = 1.4 + Math.random() * 1.6; b.to.set(Math.cos(a) * r, cy + (Math.random() - 0.4) * 2, Math.sin(a) * r); b.k = 0; b.wait = 0.6 + Math.random() * 1.2; } }
    else b.k = Math.min(1, b.k + dt * 3.5);
    const e = 1 - Math.pow(1 - b.k, 3); b.p.lerpVectors(b.from, b.to, e);
    x = b.p.x + (b.k >= 1 ? Math.sin(t * 9) * 0.05 : 0); y = b.p.y + (b.k >= 1 ? Math.cos(t * 7) * 0.05 : 0); z = b.p.z;
  }
  const dx = x - m.position.x, dz = z - m.position.z; if (Math.abs(dx) + Math.abs(dz) > 1e-3) m.rotation.y = Math.atan2(dx, dz);
  m.position.set(x, y, z); b.p.set(x, y, z);
}
let famT = -1;
function animateFamiliars(t) {
  const hide = H_.active;
  if (hide !== famHidden) { famHidden = hide; GENS.forEach(g => famG[g.id].forEach(m => { m.visible = !hide; })); }
  const dt = famT < 0 ? 0 : Math.min(0.1, Math.max(0, t - famT)); famT = t;
  if (hide) return;
  const cy = TH + CRY_Y;
  GENS.forEach((g, gi) => {
    famG[g.id].forEach((m, j) => {
      const k = j * 1.7 + gi;
      if (g.id === 'faisca') faiscaRoutine(m, j, t, dt, cy); else famRoutine(g, m, j, t, dt);
      if (m.userData.spawn !== undefined) { // nascendo da mana: cresce girando
        m.userData.spawn += 1 / 60; const q = m.userData.spawn;
        if (q >= 0.7) { delete m.userData.spawn; m.scale.setScalar(m.userData.bs); }
        else if (q < 0) { m.scale.setScalar(0.001); if (q + 1 / 60 >= 0) burst3(m.position, 14, g.color || '#7fe3d4'); }
        else { const x = q / 0.7, e = 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2); m.scale.setScalar(m.userData.bs * Math.max(0.001, e)); m.rotation.y += (1 - x) * 0.5; }
      }
      if (m.userData.anim) m.userData.anim(t, k);
    });
  });
}

/* ---------- Miniaturas 3D para a loja ---------- */
let thumbR = null, thumbS = null, thumbCam = null;
// desempenho (v268): as fotos dos familiares ficam guardadas no aparelho (torre-fotos). Só são tiradas de novo quando o
// desenho do familiar muda no código (a chave leva uma soma do código do modelo) ou o visual novo é comprado.
// O 3D extra das fotos é desligado logo depois, para não ficar ocupando memória de vídeo.
const THUMB_KEY = 'torre-fotos';
const thumbSig = (g, look) => { const t = MODELS[g.id].toString(); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0; return 'i' + g.id + (look ? 'f' : '') + ':' + (h >>> 0).toString(36); };
function thumbShow(g, url) {
  THUMB[g.id] = url;
  const ico = famEls[g.id].querySelector('.ico'); ico.innerHTML = ''; const img = new Image(); img.src = url; img.alt = ''; img.width = 44; img.height = 44; ico.appendChild(img);
}
let _thumbT = 0;
function thumbInit() { // 3D pequeno só para tirar fotos (familiares e bestiário); desligado 3 s depois do último uso
  clearTimeout(_thumbT);
  if (!thumbR) {
    try { thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return false; }
    thumbR.setSize(96, 96); thumbR.setPixelRatio(1);
    if (!thumbS) { thumbS = new THREE.Scene(); thumbS.add(new THREE.HemisphereLight('#d8e4ff', '#303040', 0.9)); const dl = new THREE.DirectionalLight('#fff', 1.1); dl.position.set(2, 3, 4); thumbS.add(dl); }
    if (!thumbCam) thumbCam = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  }
  return true;
}
function thumbFree() { clearTimeout(_thumbT); _thumbT = setTimeout(() => { if (thumbR) { thumbR.dispose(); thumbR.forceContextLoss(); thumbR = null; } }, 3000); }
// v295 (pedido do Vander): o familiar enche o retrato (192×192) e ganha uma linha preta em volta, como os outros ícones do jogo.
// Ordem do desenho: brilho atrás, linha preta no meio, familiar na frente.
const THUMB_LINHA = 6, THUMB_POSE = { wyrm: 0.9, sala: 1.1, grifo: 0.9, estrela: -0.45, coruja: -0.2 }; // de que lado cada um aparece no retrato
function thumbRecorta(src) {
  const N = 192, n = src.width, tela = k => { const e = document.createElement('canvas'); e.width = e.height = k; return e; };
  const a = tela(n), c = a.getContext('2d', { willReadFrequently: true }); c.drawImage(src, 0, 0);
  const d = c.getImageData(0, 0, n, n).data; let x0 = n, y0 = n, x1 = 0, y1 = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 150) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0) return src.toDataURL();
  const w = Math.max(x1 - x0, y1 - y0) * N / (N - 2 * THUMB_LINHA - 6), o = tela(N), oc = o.getContext('2d', { willReadFrequently: true });
  oc.drawImage(a, (x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - w / 2, w, w, 0, 0, N, N);
  const corpo = oc.getImageData(0, 0, N, N), brilho = oc.createImageData(N, N), preto = oc.createImageData(N, N), C = corpo.data, B = brilho.data, P = preto.data;
  for (let i = 0; i < C.length; i += 4) {
    if (C[i + 3] > 150) { P[i] = 5; P[i + 1] = 6; P[i + 2] = 12; P[i + 3] = 255; continue; }
    const q = i >> 2, r = Math.hypot(q % N - 95.5, (q / N | 0) - 95.5) / 96; // o brilho some aos poucos na borda, para não aparecer um quadrado cortado
    B[i] = C[i]; B[i + 1] = C[i + 1]; B[i + 2] = C[i + 2]; B[i + 3] = C[i + 3] * Math.min(1, Math.max(0, (0.98 - r) / 0.4)); C[i + 3] = 0;
  }
  const s = tela(N); s.getContext('2d').putImageData(preto, 0, 0); a.width = a.height = N; c.putImageData(corpo, 0, 0);
  oc.putImageData(brilho, 0, 0); for (const l of [THUMB_LINHA / 2, THUMB_LINHA]) for (let k = 0; k < 24; k++) oc.drawImage(s, Math.cos(k * Math.PI / 12) * l, Math.sin(k * Math.PI / 12) * l);
  oc.drawImage(s, 0, 0); oc.drawImage(a, 0, 0); return o.toDataURL();
}
function makeThumbnails(only) {
  if (!THREEOK) return;
  let cache = {}; try { cache = JSON.parse(localStorage.getItem(THUMB_KEY) || '{}') || {}; } catch (e) { cache = {}; }
  const keep = {}, todo = [];
  GENS.forEach(g => { const k = thumbSig(g, has('look_' + g.id)); if (cache[k] && (!only || g.id !== only)) { keep[k] = cache[k]; thumbShow(g, cache[k]); } else if (!only || g.id === only || !cache[k]) todo.push([g, k]); });
  if (todo.length) {
    if (!thumbInit()) return; thumbR.setSize(384, 384); const lin = outlineMat().uniforms.thick, lin0 = lin.value; lin.value = 0.0085; // v295: retrato nítido, com as linhas de dentro mais grossas
    todo.forEach(([g, key]) => {
      const m = outline(MODELS[g.id](has('look_' + g.id))); if (m.userData.anim) m.userData.anim(1.3, 0);
      m.rotation.y = THUMB_POSE[g.id] === undefined ? 0.45 : THUMB_POSE[g.id];
      if (g.id === 'faisca' || g.id === 'estrela') m.traverse(o => { const q = o.material; if (q && q.emissiveIntensity) { o.material = q.clone(); o.material.emissiveIntensity *= 0.12; } }); // sem isto o brilho estoura e fica tudo branco
      thumbS.add(m); m.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(m); const c = box.getCenter(new THREE.Vector3()); const sz = box.getSize(new THREE.Vector3()).length();
      thumbCam.position.set(c.x, c.y + sz * 0.2, c.z + sz * 1.35); thumbCam.lookAt(c);
      thumbR.render(thumbS, thumbCam);
      const url = thumbRecorta(thumbR.domElement); keep[key] = url; thumbShow(g, url);
      thumbS.remove(m); disposeTree(m);
    });
    lin.value = lin0; thumbR.setSize(96, 96); thumbFree(); // libera o 3D das fotos logo depois
  }
  // guarda só as fotos atuais (as velhas saem); sem espaço no aparelho, segue sem guardar
  try { localStorage.setItem(THUMB_KEY, JSON.stringify(keep)); } catch (e) {}
}
function onLook(gen) { try { makeThumbnails(gen); } catch (e) {} layoutFamiliars(); try { renderShop(true); } catch (e) {} }

/* ---------- Modelos dos inimigos ---------- */
let TROLL_ROCK = null; // material das pedras nas costas (compartilhado)
const FOE_MODELS = {
  diabrete() {
    const g = new THREE.Group(); const red = std('#d8483a');
    g.add(mesh(new THREE.SphereGeometry(0.38, 9, 7), red, 0, 0.6, 0));
    for (const s of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(0.08, 0.3, 5), std('#2a1a1a'), s * 0.18, 0.98, 0); h.rotation.z = -s * 0.4; g.add(h); g.add(mesh(new THREE.SphereGeometry(0.06, 6, 4), glow('#ffe066', 2.5), s * 0.13, 0.7, 0.32)); const w = mesh(new THREE.ConeGeometry(0.25, 0.5, 3), std('#7a2020'), s * 0.42, 0.7, -0.1); w.rotation.z = s * 1.2; g.add(w); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 5), red, s * 0.15, 0.15, 0)); }
    return g;
  },
  lobo() {
    const g = new THREE.Group(); const fur = std('#4b3f7a');
    const body = mesh(new THREE.SphereGeometry(0.4, 9, 7), fur, 0, 0.7, 0); body.scale.set(0.8, 0.75, 1.6); g.add(body);
    const head = mesh(new THREE.SphereGeometry(0.28, 8, 6), fur, 0, 0.95, 0.65); g.add(head);
    const snout = mesh(new THREE.ConeGeometry(0.14, 0.4, 6), fur, 0, 0.88, 0.95); snout.rotation.x = Math.PI / 2; g.add(snout);
    for (const s of [-1, 1]) { g.add(mesh(new THREE.ConeGeometry(0.08, 0.22, 4), fur, s * 0.14, 1.22, 0.6)); g.add(mesh(new THREE.SphereGeometry(0.05, 6, 4), glow('#c9b8ff', 3), s * 0.12, 1.0, 0.88)); }
    const legs = []; for (let i = 0; i < 4; i++) { const l = mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.5, 5), fur, (i % 2 ? 1 : -1) * 0.2, 0.25, i < 2 ? 0.35 : -0.35); g.add(l); legs.push(l); }
    const tail = mesh(new THREE.ConeGeometry(0.1, 0.6, 5), fur, 0, 0.85, -0.75); tail.rotation.x = -2.2; g.add(tail);
    g.userData.walk = (t) => legs.forEach((l, i) => l.rotation.x = Math.sin(t * 14 + i * 1.6) * 0.6);
    return g;
  },
  esqueleto() {
    const g = new THREE.Group(); const bone = std('#e4ddc8');
    g.add(mesh(new THREE.SphereGeometry(0.24, 9, 7), bone, 0, 1.45, 0));
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.06, 6, 4), glow('#7fe3d4', 3), s * 0.09, 1.47, 0.2));
    g.add(mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.55, 7, 1, true), bone, 0, 1.0, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 5), bone, 0, 0.6, 0));
    const legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * 0.12, 0.4, 0); l.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 5), bone, 0, -0.2, 0)); g.add(l); return l; });
    for (const s of [-1, 1]) { const a = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 5), bone, s * 0.32, 1.0, 0.1); a.rotation.x = -0.6; g.add(a); }
    const bow = mesh(new THREE.TorusGeometry(0.4, 0.03, 4, 12, Math.PI), std('#6b4a2a'), 0.35, 1.05, 0.35); bow.rotation.y = Math.PI / 2; g.add(bow);
    g.userData.walk = (t) => { legs[0].rotation.x = Math.sin(t * 8) * 0.5; legs[1].rotation.x = -Math.sin(t * 8) * 0.5; };
    return g;
  },
  morcego() {
    const g = new THREE.Group(), fur = std('#4a2f6a'), dark = std('#2a1a3a');
    const body = mesh(new THREE.SphereGeometry(0.3, 9, 7), fur, 0, 0.6, 0); body.scale.set(0.9, 1, 1.1); g.add(body);
    g.add(mesh(new THREE.SphereGeometry(0.22, 9, 7), fur, 0, 0.88, 0.18));
    for (const s of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(0.08, 0.3, 4), dark, s * 0.12, 1.12, 0.14); ear.rotation.z = -s * 0.3; g.add(ear);
      g.add(mesh(new THREE.SphereGeometry(0.05, 6, 4), glow('#ff5a7a', 2.5), s * 0.08, 0.92, 0.37));
      const fang = mesh(new THREE.ConeGeometry(0.025, 0.09, 4), std('#f4f0e6'), s * 0.05, 0.75, 0.36); fang.rotation.x = Math.PI; g.add(fang);
    }
    const ws = new THREE.Shape(); ws.moveTo(0, 0.25); ws.lineTo(0.5, 0.45); ws.lineTo(1.0, 0.55); ws.lineTo(1.2, 0.1); ws.lineTo(0.95, -0.3); ws.lineTo(0.75, -0.05); ws.lineTo(0.5, -0.4); ws.lineTo(0.3, -0.1); ws.lineTo(0, -0.3);
    const wm = toonMat({ color: '#3a2252', side: THREE.DoubleSide, flatShading: true });
    const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(s * 0.2, 0.65, 0); const w = new THREE.Mesh(new THREE.ShapeGeometry(ws), wm); w.rotation.x = -Math.PI / 2; w.scale.x = s; pv.add(w); g.add(pv); return pv; });
    g.userData.walk = (t) => { const f = Math.sin(t * 16) * 0.8; wings[0].rotation.z = f; wings[1].rotation.z = -f; };
    return g;
  },
  gosma() { // v80: gosma de mana que pula; ao morrer vira 2 gosminhas
    const g = new THREE.Group(), goo = std('#a8e05f'), dark = std('#6fa83a'), white = std('#ffffff'), pup = std('#1a1a22');
    const body = new THREE.Group(); g.add(body);
    const blob = mesh(new THREE.SphereGeometry(0.62, 10, 8), goo, 0, 0.55, 0); blob.scale.set(1.1, 0.85, 1.1); body.add(blob);
    body.add(mesh(new THREE.SphereGeometry(0.3, 8, 6), goo, 0, 1.0, -0.05));
    for (const [x, z, r] of [[-0.45, 0.35, 0.16], [0.5, 0.2, 0.14], [0.1, -0.55, 0.18]]) body.add(mesh(new THREE.SphereGeometry(r, 7, 5), dark, x, 0.12, z)); // pingos no chão
    body.add(mesh(new THREE.OctahedronGeometry(0.16, 0), glow('#ff8ad8', 1.2), 0, 0.6, 0.05)); // runa de mana presa dentro
    for (const sx of [-1, 1]) { body.add(mesh(new THREE.SphereGeometry(0.15, 8, 6), white, sx * 0.2, 0.85, 0.5)); body.add(mesh(new THREE.SphereGeometry(0.07, 6, 4), pup, sx * 0.2, 0.86, 0.63)); }
    const mouth = mesh(new THREE.TorusGeometry(0.1, 0.03, 4, 8, Math.PI), pup, 0, 0.62, 0.62); mouth.rotation.z = Math.PI; body.add(mouth);
    g.userData.walk = (t) => { const k = Math.abs(Math.sin(t * 6)); body.position.y = k * 0.35; body.scale.set(1 + (1 - k) * 0.18, 0.82 + k * 0.3, 1 + (1 - k) * 0.18); };
    return g;
  },
  troll() { // troll corcunda de pedra: braços compridos, pedras com musgo nas costas, olhos acesos
    const g = new THREE.Group(), skin = std('#7d8aa0'), dark = std('#5a6478'), rock = TROLL_ROCK || (TROLL_ROCK = mossy(std("#8a90a2")), TROLL_ROCK.userData.keep = true, TROLL_ROCK), eye = glow('#ffd36a', 1.2);
    const body = mesh(new THREE.SphereGeometry(0.62, 9, 7), skin, 0, 1.05, 0); body.scale.set(1.1, 0.95, 0.9); g.add(body);
    const belly = mesh(new THREE.SphereGeometry(0.42, 8, 6), dark, 0, 0.85, 0.32); belly.scale.set(1, 0.9, 0.6); g.add(belly);
    const head = mesh(new THREE.SphereGeometry(0.3, 8, 6), skin, 0, 1.5, 0.45); head.scale.set(1.15, 0.85, 1); g.add(head);
    g.add(mesh(new THREE.BoxGeometry(0.5, 0.1, 0.12), dark, 0, 1.6, 0.68)); // sobrancelha de pedra
    for (const s of [-1, 1]) { g.add(mesh(new THREE.SphereGeometry(0.055, 6, 4), eye, s * 0.12, 1.52, 0.72)); g.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 4), std('#e8e0c8'), s * 0.1, 1.33, 0.7)); }
    for (const [x, y, z, r] of [[-0.3, 1.55, -0.35, 0.3], [0.28, 1.5, -0.3, 0.26], [0, 1.3, -0.55, 0.32]]) g.add(mesh(new THREE.DodecahedronGeometry(r, 0), rock, x, y, z));
    const arms = [], legs = [];
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * 0.68, 1.3, 0.05);
      arm.add(mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.9, 6), skin, 0, -0.45, 0), mesh(new THREE.DodecahedronGeometry(0.2, 0), dark, 0, -0.95, 0.05)); // braço e punho
      g.add(arm); arms.push(arm);
      const leg = mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.5, 6), dark, s * 0.3, 0.25, 0); g.add(leg); legs.push(leg);
    }
    g.scale.setScalar(1.15);
    g.userData.walk = (t) => { arms.forEach((a, i) => a.rotation.x = Math.sin(t * 5 + i * Math.PI) * 0.45); legs.forEach((l, i) => l.rotation.x = Math.sin(t * 5 + i * Math.PI) * 0.35); body.rotation.z = Math.sin(t * 5) * 0.06; };
    return g;
  },
  xama() { // xamã encapuzado, cajado com orbe verde
    const g = new THREE.Group(), robe = std('#2f5a4a'), robe2 = std('#244638'), bone = std('#e4ddc8'), orbM = std('#4fe09a', { emissive: '#1f7a50', emissiveIntensity: 0.35 });
    g.add(mesh(new THREE.ConeGeometry(0.42, 1.2, 9), robe, 0, 0.6, 0));
    g.add(mesh(new THREE.SphereGeometry(0.26, 9, 7), robe2, 0, 1.25, 0));
    { const h = mesh(new THREE.ConeGeometry(0.3, 0.55, 9), robe2, 0, 1.55, -0.05); h.rotation.x = -0.3; g.add(h); }
    g.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), bone, 0, 1.22, 0.14)); // máscara de osso
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.04, 6, 4), orbM, s * 0.06, 1.25, 0.29));
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.6, 5), std('#6b4a2a'), 0.42, 0.85, 0.15));
    const orb = mesh(new THREE.IcosahedronGeometry(0.14, 0), orbM, 0.42, 1.72, 0.15); g.add(orb);
    g.userData.walk = (t) => { orb.position.y = 1.72 + Math.sin(t * 4) * 0.05; orb.rotation.y = t * 2; };
    return g;
  },
  lich() { // feiticeiro morto-vivo flutuando: manto rasgado, crânio, coroa de gelo, cajado com orbe e névoa azul
    const g = new THREE.Group(), robe = std('#2b3350'), robe2 = std('#1d2238'), bone = std('#e8e4d4'), ice = std('#9fe8ff', { emissive: '#2a8aa8', emissiveIntensity: 0.6 }), eye = glow('#7fe3ff', 1.3);
    g.add(mesh(new THREE.ConeGeometry(0.75, 1.9, 8), robe, 0, 1.25, 0));
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; const r = mesh(new THREE.ConeGeometry(0.16, 0.55, 4), robe2, Math.cos(a) * 0.62, 0.35, Math.sin(a) * 0.62); r.rotation.x = Math.PI; g.add(r); } // barra rasgada
    g.add(mesh(new THREE.SphereGeometry(0.42, 9, 7), robe2, 0, 2.25, -0.05)); // capuz
    g.add(mesh(new THREE.SphereGeometry(0.3, 9, 7), bone, 0, 2.2, 0.12)); // crânio
    for (const s of [-1, 1]) { g.add(mesh(new THREE.SphereGeometry(0.065, 6, 4), eye, s * 0.11, 2.24, 0.38)); g.add(mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.8, 5), robe2, s * 0.62, 1.75, 0.15)); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; g.add(mesh(new THREE.ConeGeometry(0.06, 0.32, 4), ice, Math.cos(a) * 0.3, 2.62, Math.sin(a) * 0.3)); } // coroa de gelo
    const staff = new THREE.Group(); staff.position.set(0.75, 1.3, 0.3); staff.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 5), std('#4a3a5a'), 0, 0.5, 0)); const orb = mesh(new THREE.IcosahedronGeometry(0.2, 0), ice, 0, 1.8, 0); staff.add(orb); g.add(staff);
    { const _o = glowSprite('rgba(127,227,255,.55)', 'rgba(127,227,255,.15)', 4.5); _o.position.y = 1.4; g.add(_o); }
    g.scale.setScalar(1.6);
    g.userData.walk = (t) => { orb.rotation.y = t * 2; orb.position.y = 1.8 + Math.sin(t * 3) * 0.08; g.children[0].rotation.y = Math.sin(t) * 0.1; };
    return g;
  },
  arqueiro() { // v98: goblin de capuz com arco curto e aljava; para longe do escudo e atira flechas
    const g = new THREE.Group(), skin = std('#7fae3a'), hood = std('#5a3e2a'), cloth = std('#7a5a34'), wood = std('#6b4a2a'), eye = glow('#ffe066', 2.2);
    g.add(mesh(new THREE.ConeGeometry(0.4, 0.95, 8), cloth, 0, 0.62, 0)); // túnica
    const head = mesh(new THREE.SphereGeometry(0.3, 9, 7), skin, 0, 1.28, 0.04); head.scale.set(1.1, 0.95, 1); g.add(head);
    { const h = mesh(new THREE.ConeGeometry(0.34, 0.55, 8), hood, 0, 1.5, -0.08); h.rotation.x = -0.35; g.add(h); }
    for (const sx of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.08, 0.42, 4), skin, sx * 0.36, 1.32, 0); ear.rotation.z = -sx * 1.25; g.add(ear); g.add(mesh(new THREE.SphereGeometry(0.055, 6, 4), eye, sx * 0.11, 1.3, 0.3)); }
    { const n = mesh(new THREE.ConeGeometry(0.06, 0.2, 4), skin, 0, 1.2, 0.36); n.rotation.x = Math.PI / 2; g.add(n); } // nariz
    const quiver = mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.6, 6), hood, -0.12, 1.0, -0.3); quiver.rotation.z = 0.35; g.add(quiver);
    for (let i = 0; i < 3; i++) g.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 3), std('#d84a3a'), -0.22 + i * 0.06, 1.38, -0.34));
    const legs = [-1, 1].map(sx => { const l = mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.32, 5), skin, sx * 0.14, 0.14, 0); g.add(l); return l; });
    const arm = new THREE.Group(); arm.position.set(0.32, 0.95, 0.05); g.add(arm); // braço do arco (esquerdo do goblin)
    arm.add(mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.45, 5), skin, 0, -0.2, 0));
    const bow = new THREE.Group(); bow.position.set(0, -0.42, 0.08); arm.add(bow);
    { const b = mesh(new THREE.TorusGeometry(0.58, 0.055, 4, 12, Math.PI), wood); b.rotation.set(0, Math.PI / 2, Math.PI / 2); bow.add(b); }
    const nock = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 4), std('#d84a3a'), 0, 0, 0.1); nock.rotation.x = Math.PI / 2; bow.add(nock); // flecha pronta no arco
    g.userData.walk = (t) => { legs[0].rotation.x = Math.sin(t * 10) * 0.6; legs[1].rotation.x = -Math.sin(t * 10) * 0.6; arm.rotation.x = Math.sin(t * 10) * 0.25; };
    g.userData.shoot = (k, t) => { // ergue o arco, puxa e solta (a flecha some do arco quando sai)
      const up = k <= 0 ? 0.55 + Math.sin(t * 2) * 0.05 : k < 0.3 ? 0.55 + k / 0.3 * 0.45 : k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25 * 0.45; arm.rotation.x = -1.45 * up; nock.visible = k === 0 || k > 0.6;
      head.rotation.x = -0.15 * up; legs.forEach(l => l.rotation.x = 0);
    };
    return g;
  },
  bruxa() { // v98: bruxa corcunda de chapéu pontudo; ergue o cajado e lança um orbe de veneno
    const g = new THREE.Group(), robe = std('#4a2a6a'), robe2 = std('#33204a'), skin = std('#8fc27a'), hat = std('#2a1a3a'), wood = std('#5a3e2a'), orbM = glow('#c06aff', 1.4);
    g.add(mesh(new THREE.ConeGeometry(0.5, 1.3, 9), robe, 0, 0.65, 0));
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; const r = mesh(new THREE.ConeGeometry(0.12, 0.35, 4), robe2, Math.cos(a) * 0.44, 0.12, Math.sin(a) * 0.44); r.rotation.x = Math.PI; g.add(r); }
    const head = new THREE.Group(); head.position.set(0, 1.42, 0.08); g.add(head);
    head.add(mesh(new THREE.SphereGeometry(0.27, 9, 7), skin, 0, 0, 0));
    { const n = mesh(new THREE.ConeGeometry(0.07, 0.38, 5), skin, 0, -0.04, 0.38); n.rotation.x = Math.PI / 2 + 0.35; head.add(n); }
    for (const sx of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.05, 6, 4), glow('#ffe066', 2.4), sx * 0.1, 0.06, 0.24));
    head.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 14), hat, 0, 0.2, 0));
    { const c = mesh(new THREE.ConeGeometry(0.28, 0.85, 9), hat, 0, 0.6, -0.08); c.rotation.x = -0.3; head.add(c); head.add(mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.07, 9), std('#c06aff'), 0, 0.28, -0.02)); }
    const arm = new THREE.Group(); arm.position.set(0.42, 1.05, 0.1); g.add(arm);
    arm.add(mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.45, 5), robe2, 0, -0.18, 0));
    const staff = new THREE.Group(); staff.position.set(0, -0.35, 0.1); arm.add(staff);
    staff.add(mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.7, 5), wood, 0, 0.35, 0));
    const orb = mesh(new THREE.IcosahedronGeometry(0.17, 0), orbM, 0, 1.25, 0); staff.add(orb);
    const halo = glowSprite('rgba(230,170,255,.9)', 'rgba(170,90,255,.3)', 1.1); halo.position.y = 1.25; staff.add(halo);
    g.userData.walk = (t) => { g.children[0].rotation.y = Math.sin(t * 5) * 0.08; head.rotation.z = Math.sin(t * 5) * 0.08; orb.rotation.y = t * 2; };
    g.userData.shoot = (k, t) => { // gira o cajado para a frente; o orbe incha e solta
      const up = k > 0 ? Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) : 0; arm.rotation.x = -1.3 * up; orb.rotation.y = t * 3;
      const sw = k > 0 && k < 0.6 ? 1 + k * 1.6 : 1; orb.scale.setScalar(sw); halo.scale.setScalar(1.1 * sw); head.rotation.x = -0.2 * up;
    };
    return g;
  },
  ogro() { // v98: ogro grandalhão que arremessa pedras por cima da cabeça
    const g = new THREE.Group(), skin = std('#c08a52'), dark = std('#8a5e36'), cloth = std('#6a4a8a'), eye = glow('#ff5a3a', 2);
    const body = mesh(new THREE.SphereGeometry(0.7, 10, 8), skin, 0, 1.15, 0); body.scale.set(1.1, 1, 0.95); g.add(body);
    g.add(mesh(new THREE.SphereGeometry(0.5, 9, 7), dark, 0, 0.95, 0.3)); // barriga
    g.add(mesh(new THREE.CylinderGeometry(0.72, 0.66, 0.35, 9), cloth, 0, 0.62, 0)); // tanga
    const head = mesh(new THREE.SphereGeometry(0.34, 9, 7), skin, 0, 1.92, 0.15); g.add(head);
    for (const sx of [-1, 1]) { g.add(mesh(new THREE.SphereGeometry(0.06, 6, 4), eye, sx * 0.13, 1.98, 0.45)); const tusk = mesh(new THREE.ConeGeometry(0.05, 0.18, 4), std('#f4ecd8'), sx * 0.12, 1.78, 0.44); g.add(tusk); const ear = mesh(new THREE.SphereGeometry(0.1, 6, 4), skin, sx * 0.36, 1.98, 0.1); ear.scale.set(0.6, 1, 0.5); g.add(ear); }
    const legs = [-1, 1].map(sx => { const l = mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.55, 6), dark, sx * 0.34, 0.27, 0); g.add(l); return l; });
    const arms = [-1, 1].map(sx => { const a = new THREE.Group(); a.position.set(sx * 0.78, 1.55, 0.05); a.add(mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.95, 6), skin, 0, -0.45, 0), mesh(new THREE.SphereGeometry(0.2, 7, 5), dark, 0, -0.95, 0.04)); g.add(a); return a; });
    const rock = mesh(new THREE.DodecahedronGeometry(0.5, 0), mossy(std('#8a8478'), '#4a6a3a', 0.55), 0, 2.75, 0.1); g.add(rock); // a pedra que vai arremessar (o jogo aumenta o ogro em ×1,25: FOES big)
    g.userData.walk = (t) => { legs.forEach((l, i) => l.rotation.x = Math.sin(t * 5 + i * Math.PI) * 0.4); arms.forEach((a, i) => a.rotation.x = Math.sin(t * 5 + i * Math.PI) * 0.35); body.rotation.z = Math.sin(t * 5) * 0.05; rock.visible = false; };
    g.userData.shoot = (k, t) => { // pedra erguida sobre a cabeça; arremessa os dois braços para a frente
      legs.forEach(l => l.rotation.x = 0); body.rotation.z = 0;
      const sw = k <= 0 ? 0 : k < 0.3 ? k / 0.3 : k < 0.65 ? 1 : 1 - (k - 0.65) / 0.35, back = -2.9 + sw * 3.6 + (k > 0 ? 0 : Math.sin(t * 2) * 0.06);
      arms.forEach(a => { a.rotation.x = back; }); rock.visible = k === 0 || k > 0.8; // a pedra sai da mão e outra é erguida
    };
    return g;
  },
  chefe() {
    const g = new THREE.Group(); const armor = std('#2a2838', { metalness: 0.6, roughness: 0.4 }), trim = std('#8a2f45', { metalness: 0.4 });
    g.add(mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.3, 8), armor, 0, 1.25, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.72, 0.6, 0.15, 8), trim, 0, 0.65, 0));
    for (const s of [-1, 1]) { g.add(mesh(new THREE.SphereGeometry(0.32, 8, 6), armor, s * 0.7, 1.85, 0)); g.add(mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.7, 6), armor, s * 0.22, 0.35, 0)); }
    g.add(mesh(new THREE.CylinderGeometry(0.33, 0.38, 0.55, 8), armor, 0, 2.25, 0));
    g.add(mesh(new THREE.BoxGeometry(0.45, 0.06, 0.05), glow('#ff3355', 3), 0, 2.27, 0.36));
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; const sp = mesh(new THREE.ConeGeometry(0.06, 0.3, 4), trim, Math.cos(a) * 0.3, 2.62, Math.sin(a) * 0.3); g.add(sp); }
    const sword = new THREE.Group(); sword.position.set(0.85, 1.4, 0.3); sword.add(mesh(new THREE.BoxGeometry(0.1, 1.8, 0.04), std('#c9d0e0', { metalness: 0.8, roughness: 0.2 }), 0, 0.5, 0)); sword.add(mesh(new THREE.BoxGeometry(0.4, 0.07, 0.1), trim, 0, -0.4, 0)); g.add(sword);
    { const _o = glowSprite('rgba(255,60,90,.5)', 'rgba(255,60,90,.15)', 4); _o.position.y = 1.5; g.add(_o); }
    g.scale.setScalar(1.5); g.userData.swing = sword;
    return g;
  },
};
function hpBar() {
  const g = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.2), new THREE.MeshBasicMaterial({ color: '#0d1120', depthTest: false, transparent: true, opacity: 0.85, fog: false }));
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.14).translate(0.67, 0, 0), new THREE.MeshBasicMaterial({ color: '#8fe39a', depthTest: false, fog: false }));
  fg.position.set(-0.67, 0, 0.001); bg.renderOrder = 10; fg.renderOrder = 11; g.add(bg, fg); g.userData.fg = fg; return g;
}

/* ---------- Partículas ---------- */
// desempenho (v268): todas as faíscas moram numa InstancedMesh só, reaproveitada (1 desenho para todas).
// Antes cada explosão criava material e malha novos: ao invocar familiares eram ~400 por segundo e o pico de desenhos dobrava.
// As faíscas vivas ficam juntas no começo da lista (a que morre troca de lugar com a última), e a malha desenha só essas.
const PART_MAX = 1200;
const partGeo = THREEOK ? new THREE.SphereGeometry(0.07, 5, 4) : null;
const _pm = THREEOK ? new THREE.Matrix4() : null, _pq = THREEOK ? new THREE.Quaternion() : null, _ps = THREEOK ? new THREE.Vector3() : null, _pp = THREEOK ? new THREE.Vector3() : null, _pc = THREEOK ? new THREE.Color() : null;
const PART = { n: 0, mesh: null, P: new Float32Array(PART_MAX * 3), V: new Float32Array(PART_MAX * 3), T: new Float32Array(PART_MAX), L: new Float32Array(PART_MAX), C: new Float32Array(PART_MAX * 3), A: null };
function partMesh() {
  if (PART.mesh) return PART.mesh;
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }); mat.userData.burst = true; mat.userData.keep = true;
  mat.onBeforeCompile = sh => { // transparência de cada faísca (some aos poucos, como antes)
    sh.vertexShader = 'attribute float aA;\nvarying float vA;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vA = aA;');
    sh.fragmentShader = 'varying float vA;\n' + sh.fragmentShader.replace('#include <output_fragment>', '#include <output_fragment>\n  gl_FragColor.a *= vA;'); };
  const m = new THREE.InstancedMesh(partGeo, mat, PART_MAX); m.frustumCulled = false; m.count = 0; m.visible = false;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < PART_MAX; i++) m.setColorAt(i, _pc.set('#ffffff')); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  PART.A = new THREE.InstancedBufferAttribute(new Float32Array(PART_MAX), 1); PART.A.setUsage(THREE.DynamicDrawUsage); partGeo.setAttribute('aA', PART.A);
  partGeo.userData.keep = true; fxLayer.add(m); return (PART.mesh = m);
}
function burst3(pos, n, color) {
  if (!THREEOK) return;
  partMesh(); _pc.set(color);
  for (let k = 0; k < n; k++) {
    let i = PART.n; if (i >= PART_MAX) i = Math.floor(Math.random() * PART_MAX); else PART.n++; // cheio: troca uma faísca qualquer
    PART.P[i * 3] = pos.x; PART.P[i * 3 + 1] = pos.y; PART.P[i * 3 + 2] = pos.z;
    PART.V[i * 3] = (Math.random() - 0.5) * 6; PART.V[i * 3 + 1] = (Math.random() * 0.9 + 0.2) * 6; PART.V[i * 3 + 2] = (Math.random() - 0.5) * 6;
    PART.T[i] = 0; PART.L[i] = 0.6 + Math.random() * 0.5; PART.C[i * 3] = _pc.r; PART.C[i * 3 + 1] = _pc.g; PART.C[i * 3 + 2] = _pc.b;
  }
}
function updateParts(dt) {
  const m = PART.mesh; if (!m) return;
  const P = PART.P, V = PART.V, T = PART.T, L = PART.L, C = PART.C;
  for (let i = PART.n - 1; i >= 0; i--) {
    T[i] += dt;
    if (T[i] > L[i]) { const j = --PART.n; if (i !== j) { P[i * 3] = P[j * 3]; P[i * 3 + 1] = P[j * 3 + 1]; P[i * 3 + 2] = P[j * 3 + 2]; V[i * 3] = V[j * 3]; V[i * 3 + 1] = V[j * 3 + 1]; V[i * 3 + 2] = V[j * 3 + 2]; T[i] = T[j]; L[i] = L[j]; C[i * 3] = C[j * 3]; C[i * 3 + 1] = C[j * 3 + 1]; C[i * 3 + 2] = C[j * 3 + 2]; } continue; }
    V[i * 3 + 1] -= 9 * dt; P[i * 3] += V[i * 3] * dt; P[i * 3 + 1] += V[i * 3 + 1] * dt; P[i * 3 + 2] += V[i * 3 + 2] * dt;
  }
  const n = PART.n, A = PART.A.array, IC = m.instanceColor.array;
  for (let i = 0; i < n; i++) {
    const k = T[i] / L[i], s = 1 - k * 0.5;
    _pm.compose(_pp.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), _pq, _ps.set(s, s, s)); m.setMatrixAt(i, _pm);
    A[i] = 1 - k; IC[i * 3] = C[i * 3]; IC[i * 3 + 1] = C[i * 3 + 1]; IC[i * 3 + 2] = C[i * 3 + 2];
  }
  m.count = n; m.visible = n > 0;
  if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; PART.A.needsUpdate = true; }
}
const _v = THREEOK ? new THREE.Vector3() : null;
function toScreen(pos) { _v.copy(pos).project(camera); return { x: (_v.x + 1) / 2 * W, y: (1 - _v.y) / 2 * H }; }

function resize() {
  const r = sky.getBoundingClientRect(); W = r.width; H = r.height;
  if (renderer) {
    renderer.setSize(W, H, false); camera.aspect = W / H;
    const bk = document.querySelector('.book').getBoundingClientRect();
    if (window.innerWidth <= 860) camera.setViewOffset(W, H, 0, Math.max(0, (H - bk.top) / 2 - 30), W, H); // centro acima da gaveta
    else camera.setViewOffset(W, H, Math.max(0, (W - bk.left) / 2), 0, W, H); // centro à esquerda do painel
    camera.updateProjectionMatrix();
  }
}
window.addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(document.querySelector('.book'));

