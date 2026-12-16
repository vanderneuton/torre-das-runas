/* ================= SOM E MÚSICA ================= */
// o áudio só é criado no primeiro toque/tecla (regra dos navegadores) e fica pausado com a aba escondida ou com o som desligado
const SND = (() => {
  const KEY = 'torre-som', cfg = { on: true, vol: 80, music: 50, sfx: 80 };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  let eng = null, mood = 'dia', failed = false;
  const can = () => !failed && typeof TorreSom !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
  const running = () => eng && eng.core.context.state === 'running';
  function apply() { if (!eng) return; eng.mesa.params.volume.value = cfg.vol / 100; eng.musica.params.volume.value = cfg.music / 100; eng.efeitos.params.volume.value = cfg.sfx / 100; }
  function wake() { // liga ou retoma o áudio (precisa vir de um gesto do jogador)
    if (!cfg.on || document.hidden || !can()) return;
    try {
      if (!eng) { eng = TorreSom.criar(); apply(); eng.musica.setMood(mood); }
      if (!running()) eng.core.start().then(() => { if (cfg.on && !document.hidden) eng.musica.tocar(); }).catch(() => {});
      else eng.musica.tocar();
    } catch (e) { failed = true; eng = null; }
  }
  function sleep() { if (!eng) return; eng.musica.parar(); eng.core.suspend().catch(() => {}); }
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { if (!running()) wake(); }, true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); else if (eng) wake(); });
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };
  // painel
  const btn = $('sndBtn'), panel = $('sndPanel'); document.body.appendChild(panel); // fora da barra do topo, para ficar por cima de tudo
  const paint = () => { btn.classList.toggle('off', !cfg.on); btn.setAttribute('aria-label', cfg.on ? 'Configurações (som ligado)' : 'Configurações (som desligado)'); panel.classList.toggle('muted', !cfg.on);
    $('sndOn').checked = cfg.on; $('sndVol').value = cfg.vol; $('sndMus').value = cfg.music; $('sndSfx').value = cfg.sfx; };
  const open = v => { panel.hidden = !v; btn.setAttribute('aria-expanded', v); };
  btn.addEventListener('click', e => { e.stopPropagation(); open(panel.hidden); });
  document.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); } });
  function setOn(v) { cfg.on = v; store(); paint(); if (v) wake(); else sleep(); }
  $('sndOn').addEventListener('change', e => setOn(e.target.checked));
  [['sndVol', 'vol'], ['sndMus', 'music'], ['sndSfx', 'sfx']].forEach(([id, k]) => $(id).addEventListener('input', e => { cfg[k] = +e.target.value; apply(); store(); }));
  $('sndSfx').addEventListener('change', () => play('toque')); // amostra ao soltar o controle
  $('cfgClose').addEventListener('click', () => { open(false); btn.focus(); });
  document.querySelectorAll('[data-gq]').forEach(b => b.addEventListener('click', () => { GFX.q = b.dataset.gq; gfxApply(true); }));
  $('cfgCalm').addEventListener('change', () => { GFX.calm = $('cfgCalm').checked; gfxApply(true); }); $('cfgFps').addEventListener('change', () => { GFX.fps30 = $('cfgFps').checked; gfxApply(true); }); if ($('cfgAuto')) $('cfgAuto').addEventListener('change', () => { GFX.auto = $('cfgAuto').checked; gfxApply(true); });
  { let dbg = true; try { dbg = localStorage.getItem('torre-dbg') !== '0'; } catch (e) {} const d = document.querySelector('.debug'), cb = $('cfgDbg');
    const setDbg = v => { d.hidden = !v; cb.checked = v; try { localStorage.setItem('torre-dbg', v ? '1' : '0'); } catch (e) {} }; setDbg(dbg); cb.addEventListener('change', () => setDbg(cb.checked)); }
  window.addEventListener('keydown', e => { if ((e.key === 'm' || e.key === 'M') && !(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) setOn(!cfg.on); });
  paint();
  function play(name, a) { if (!cfg.on || !running()) return; try { eng.efeitos[name](a); } catch (e) {} }
  return { play, mood(m) { mood = m; if (eng) eng.musica.setMood(m); }, get on() { return cfg.on; }, get eng() { return eng; } };
})();
window.__som = SND; // para os testes

