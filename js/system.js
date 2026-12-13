// Страница-образец: собирает детали системы вместе.
(function () {
  const $ = s => document.querySelector(s);

  // 01 MARGO
  const stage = $('#margoStage');
  const mg = Margo.mount(stage, { base: 'assets/margo2/', eyeY: 0.42 });
  const fn = $('#frameName');
  M2.loop(stage, () => { if (fn.textContent !== mg.frame) fn.textContent = mg.frame; });

  // сменяющиеся уточнения: пересборка через символы, без кнопки паузы
  const phrases = ['под вашу задачу', 'от идеи до запуска', 'с поддержкой после релиза', 'код и права ваши'];
  const rot = $('#rot');
  function scramble(el, to, dur, done) {
    if (M2.reduced) { el.textContent = to; done && done(); return; }
    const from = el.textContent, len = Math.max(from.length, to.length), t0 = performance.now();
    (function tick() {
      const p = (performance.now() - t0) / dur;
      let s = '';
      for (let i = 0; i < len; i++) {
        const k = i / len;
        if (p > k * 0.6 + 0.4) s += to[i] || '';
        else if (p > k * 0.6) s += T.chars[(Math.random() * T.chars.length) | 0];
        else s += from[i] || '';
      }
      el.textContent = s;
      if (p < 1) requestAnimationFrame(tick); else { el.textContent = to; done && done(); }
    })();
  }
  let pi = 0;
  setInterval(() => { if (document.hidden) return; pi = (pi + 1) % phrases.length; scramble(rot, phrases[pi], T.t3); }, 3600);

  // 03 фон под стеклом: тихий поток
  const gcv = $('#glassCode');
  const gField = Glyph.Field(gcv, (x, y, t) => {
    const n = Glyph.noise(x, y, t);
    return n > 0.62 ? (n - 0.62) * 1.6 : 0;
  }, { change: 1.2, fps: 15 });
  M2.loop(gcv, t => gField.draw(t));

  // кнопка заявки: подпись один раз пересобирается через символы
  const req = $('#reqBtn'), lab = req.querySelector('[data-label]');
  document.fonts.ready.then(() => { lab.style.width = lab.offsetWidth + 'px'; }); // кнопка не «дышит» при пересборке
  let busy = false;
  req.addEventListener('pointerenter', () => { if (busy) return; busy = true; const txt = lab.textContent; scramble(lab, txt, T.t2, () => { busy = false; }); });

  // сетка
  const gb = $('#gridBtn');
  gb.addEventListener('click', () => { const on = document.body.classList.toggle('show-grid'); gb.textContent = on ? 'Скрыть сетку' : 'Показать сетку'; });

  // 04 MARGO из символов, курсор «проявляет» плотнее
  const cm = $('#codeMargo');
  let mx = -1e4, my = -1e4;
  cm.addEventListener('pointermove', e => { const r = cm.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
  cm.addEventListener('pointerleave', () => { mx = my = -1e4; });
  let samp = null, sw = 0;
  const mField = Glyph.Field(cm, (x, y) => {
    let v = samp ? samp(x, y) : 0;
    const d = Math.hypot(x - mx, y - my);
    if (d < 120) v = v > 0 ? Math.min(1, v + 0.35 * (1 - d / 120)) : 0.12 * (1 - d / 120);
    return v * 0.92;
  }, Object.assign({ change: 1.6, fps: 30 }, T.fine()));
  M2.loop(cm, t => {
    const r = cm.getBoundingClientRect();
    if (r.width !== sw) { sw = r.width; samp = Glyph.mapSampler('margo', { x: 0, y: 0, w: r.width, h: r.height, ay: 1, scale: 1 }); }
    mField.draw(t);
  });

  // поток
  const cf = $('#codeFlow');
  const fField = Glyph.Field(cf, (x, y, t) => {
    const n = Glyph.noise(x, y * 0.6 - t * 0.05, t);
    return n > 0.5 ? (n - 0.5) * 1.9 : 0;
  }, { change: 2.4, fps: 20 });
  M2.loop(cf, t => fField.draw(t));

  // 04 лента: код везде, логотипы — пустоты
  const tape = $('#codeTape');
  const marks = [['NORDLINE', 'cross'], ['ORBITA', 'ring'], ['KAVEN', null], ['LUMEX', 'cross'], ['VERTA', 'ring'], ['HALCYON', null]];
  function buildStrip(h) {
    const size = Math.round(h * (innerWidth < 768 ? 0.72 : 0.64));
    const parts = marks.map(([n, m]) => Glyph.textMask(n, { size, weight: 700, mark: m, pad: 1.1, track: size * 0.04 }));
    const total = parts.reduce((a, p) => a + p.w, 0);
    return { total, h: parts[0].h, at(x, y) { x = ((x % total) + total) % total; for (const p of parts) { if (x < p.w) return p.at(x, y); x -= p.w; } return 0; } };
  }
  const tTape = Glyph.Tape(tape, Object.assign({
    speed: 0.04, change: 1.4,
    mask: h => buildStrip(h),
    density: (x, y, t, m, h) => {
      if (m.at(x, y - (h - m.h) / 2) > 0.35) return 0; // логотип — пустота
      return 0.5 + Glyph.noise(x, y, t) * 0.36;
    }
  }, T.fine()));
  M2.loop(tape, t => tTape.draw(t));
  document.fonts.ready.then(() => tTape.reset());

  // 05 движение
  Mat.init();
  $('#replay').addEventListener('click', () => document.querySelectorAll('.sys-mbox').forEach((el, i) => { el.classList.remove('is-in'); setTimeout(() => Mat.play(el), i * 140); }));
})();
