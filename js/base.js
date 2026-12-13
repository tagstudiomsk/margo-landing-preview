// Общая основа 0.2: один цикл кадров, «меньше движения», плавное догоняние, появление в кадре.
(function () {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const tasks = new Set();
  let running = false;

  function frame(t) {
    running = tasks.size > 0;
    if (!running) return;
    // сбой одного блока не останавливает движение остальных (ы3 Инспектора): задача со сбоем снимается, причина — в консоли
    tasks.forEach(task => {
      if (!task.on) return;
      try { task.fn(t); }
      catch (e) { console.error('Цикл кадров: задача снята после сбоя', e); tasks.delete(task); }
    });
    requestAnimationFrame(frame);
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(frame); } }

  // loop(el, fn): fn(t) каждый кадр, пока el на экране
  function loop(el, fn) {
    const task = { fn, on: false };
    tasks.add(task);
    const io = new IntersectionObserver(es => es.forEach(e => { task.on = e.isIntersecting; if (task.on) wake(); }), { rootMargin: '120px' });
    io.observe(el);
    return { stop() { io.disconnect(); tasks.delete(task); } };
  }

  // fit(canvas): размер по CSS × плотность экрана, возвращает контекст и размер в CSS-пикселях
  function fit(cv) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = cv.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, dpr };
  }

  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  // детерминированный «случай» для ячейки
  const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

  // inView(el, cb, threshold): один раз при появлении
  // Пока идёт загрузка, одноразовые появления ждут её конца (Дизайнер, r5 П1: обновил страницу на заявке —
  // самолётик и печать прошли под загрузкой). Касается всех data-mat, самолётика заявки и прочих inView.
  function inView(el, cb, threshold = 0.25) {
    const gate = (window.Loader && Loader.active && Loader.done) || Promise.resolve();
    gate.then(() => {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); cb(el); } }), { threshold });
      io.observe(el);
    });
  }

  window.M2 = { reduced, finePointer, loop, fit, lerp, clamp, hash, inView };
})();
