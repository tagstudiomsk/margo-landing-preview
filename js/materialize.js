// Один переход появления на весь сайт: срез → символы → предмет (DESIGN_SYSTEM.md).
// Элементы с data-mat появляются, когда попадают в кадр. Срез делает CSS (.is-mat), символы — этот холст поверх.
(function () {
  function overlay(el, inside) {
    if (inside) {
      // символы внутри предмета: едут вместе с ним (закреплённые сцены, дорожки)
      const cv = document.createElement('canvas');
      cv.className = 'mat-overlay mat-inside';
      cv.setAttribute('aria-hidden', 'true');
      el.appendChild(cv);
      return cv;
    }
    const r = el.getBoundingClientRect();
    const cv = document.createElement('canvas');
    cv.className = 'mat-overlay';
    cv.style.left = (r.left + scrollX) + 'px';
    cv.style.top = (r.top + scrollY) + 'px';
    cv.style.width = r.width + 'px';
    cv.style.height = r.height + 'px';
    document.body.appendChild(cv);
    return cv;
  }

  // play(el, done, { inside, density }): inside — холст символов внутри предмета, а не на странице (по умолчанию — на странице, как раньше)
  function play(el, done, opt = {}) {
    if (M2.reduced) { el.classList.add('is-in'); done && done(); return; }
    el.classList.remove('is-in');
    void el.offsetWidth;
    el.classList.add('is-mat');
    const cv = overlay(el, opt.inside);
    const D = T.t3, seed = (Math.random() * 1000) | 0;
    const t0 = performance.now();
    const density = opt.density != null ? opt.density : el.dataset.matDensity ? +el.dataset.matDensity : 0.5;
    const field = Glyph.Field(cv, (x, y, t, c, r) => {
      const p = (performance.now() - t0) / D;
      const h1 = M2.hash(c, r, seed), h2 = M2.hash(r, c, seed + 3);
      if (h1 < 1 - density) return 0;
      const s = 0.04 + 0.3 * h2, e = s + 0.14 + 0.22 * h1; // всё гаснет к 0.85: символы не висят над готовым предметом
      if (p < s) return 0;
      if (p < e) return 0.55 + 0.4 * Math.abs(Math.sin((p * 40 + h1 * 9)));
      return Math.max(0, 0.9 - (p - e) / 0.12);
    }, { change: 12 });
    function step() {
      const p = (performance.now() - t0) / D;
      if (p >= 1) { cv.remove(); el.classList.remove('is-mat'); el.classList.add('is-in'); done && done(); return; }
      field.draw(performance.now());
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function init(root = document) {
    root.querySelectorAll('[data-mat]').forEach(el => {
      const delay = +(el.dataset.matDelay || 0);
      M2.inView(el, () => setTimeout(() => play(el), delay), 0.3);
    });
  }

  window.Mat = { play, init };
})();
