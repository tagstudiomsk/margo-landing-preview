// MARGO следит за курсором (круг 2).
// Корпус всегда из мастер-кадра (m_c), меняется только голова: у кадров маска по шее (CSS, --neck-a/--neck-b).
// Кадры — точки в сетке взгляда (смещение глаз от мастера, tools/frame_check.py → js/margo_frames.js); любое число кадров,
// под будущие видео-развёртки. Взгляд плавно догоняет курсор; кадр головы — ближайший к взгляду (с запасом, чтобы не дёргался),
// смена кадра — смешиванием во времени. Кадр показывается только после decode(): пока его нет, стоит ближайший готовый.
// Картинки уменьшает сам браузер (резче, чем холст), слои складываются так, что в сумме всегда ровно один кадр — без провала.
// Использование: Margo.mount(stageEl, { base, eyeY, alt, gazeMs, hold, fadeMs, blink: [длит., пауза от, пауза до], blinkFrame: 'm_blink', master: 'm_c' })
// Возвращает { frame — главный кадр, gaze — [x, y] взгляда (доли кадра), mix — видимые кадры с долями, blink — доля моргания }.
(function () {
  function mount(stage, o = {}) {
    const base = o.base || 'assets/margo2/';
    const master = o.master || 'm_c', blinkName = o.blinkFrame || 'm_blink';
    const offs = window.MARGO_FRAMES || { [master]: [0, 0] };
    const names = Object.keys(offs);
    const imgs = {}, ready = {};
    const box = document.createElement('div');
    box.className = 'margo-frames';
    const pic = (n, cls) => {
      const im = new Image();
      im.src = base + n + '.webp';
      im.alt = '';
      im.decoding = 'async';
      im.draggable = false;
      im.className = cls;
      im.setAttribute('aria-hidden', 'true');
      box.appendChild(im);
      return im;
    };
    [...names, blinkName].forEach(n => { imgs[n] = pic(n, 'mg-head'); });
    const body = pic(master, 'mg-body');                       // корпус: мастер ниже шеи, виден всегда
    body.alt = o.alt || 'MARGO, ассистент команды';
    body.removeAttribute('aria-hidden');
    stage.appendChild(box);

    let dirty = true;
    function prepare(n) {
      const im = imgs[n];
      const go = () => (im.decode ? im.decode() : Promise.resolve()).then(() => { if (im.naturalWidth) { ready[n] = true; dirty = true; } }, () => {});
      // hero.js может придержать src (порядок загрузки): ждём, пока его вернут
      if (im.getAttribute('src') && im.complete) go();
      else im.addEventListener('load', go, { once: true });
    }
    [...names, blinkName].forEach(prepare);

    // предел смещения глаз в кадрах
    let maxX = 0, maxUp = 0, maxDown = 0;
    names.forEach(n => { maxX = Math.max(maxX, Math.abs(offs[n][0])); maxUp = Math.min(maxUp, offs[n][1]); maxDown = Math.max(maxDown, offs[n][1]); });

    let px = null, py = null, lastMove = 0, wander = { x: 0, y: -0.4, until: 0 };
    // круг 5 (site_r5 п.3): без мыши (телефон, планшет) в покое смотрит прямо — блуждание взгляда вверх только при мыши
    const fineMq = matchMedia('(hover: hover) and (pointer: fine)');
    const look = e => { px = e.clientX; py = e.clientY; lastMove = performance.now(); };
    addEventListener('pointermove', look, { passive: true });
    addEventListener('pointerdown', look, { passive: true }); // на телефоне: смотрит туда, где коснулись

    function target(t) {
      const r = stage.getBoundingClientRect();
      const ex = r.left + r.width * 0.5, ey = r.top + r.height * (o.eyeY || 0.4);
      let nx, ny;
      if (px !== null && t - lastMove < 4000) {
        nx = Math.tanh((px - ex) / (innerWidth * 0.32));
        ny = Math.tanh((py - ey) / (innerHeight * 0.38));
      } else if (!fineMq.matches) {
        return [0, 0];                                           // покой без мыши: прямо (кадр m_c)
      } else {
        if (t > wander.until) wander = { x: (Math.random() * 2 - 1) * 0.7, y: -0.2 - Math.random() * 0.8, until: t + 1800 + Math.random() * 2600 };
        nx = wander.x; ny = wander.y;
      }
      return [nx * maxX, ny < 0 ? -ny * maxUp : ny * maxDown];
    }

    // кадр головы: ближайший готовый к взгляду; другой берём, только если он ближе текущего хотя бы на 20 %
    let cur = master;
    const HOLD = o.hold || 0.8;
    function pick(gx, gy) {
      const d = n => Math.hypot(offs[n][0] - gx, (offs[n][1] - gy) * 1.4);
      const list = names.filter(n => ready[n]);
      if (!list.length) return null;
      if (!ready[cur]) cur = list[0];
      let best = cur, bd = d(cur);
      list.forEach(n => { const v = d(n); if (v < bd * HOLD) { best = n; bd = v; } });
      return (cur = best);
    }

    const FADE = o.fadeMs || (window.T && T.t1 ? T.t1 : 160) / 3;          // смена кадра — смешиванием за ~--t-1
    const alpha = {};                                            // текущая доля каждого кадра головы
    const set = {};                                              // что уже стоит в style: DOM зря не трогаем
    let gaze = [0, 0], shown = master, blinkA = 0, blinkUntil = 0, nextBlink = performance.now() + 2500, lastT = performance.now();

    function draw() {
      // слои по убыванию доли; слой k с прозрачностью a_k / (a_1 + … + a_k): в сумме ровно один кадр
      const list = Object.keys(alpha).filter(n => alpha[n] > 0.004).sort((a, b) => alpha[b] - alpha[a]);
      const want = {};
      let sum = 0;
      list.forEach((n, i) => { sum += alpha[n]; want[n] = [i === 0 ? 1 : alpha[n] / sum, 10 + i]; });
      if (blinkA > 0.004) want[blinkName] = [blinkA, 30];
      [...names, blinkName].forEach(n => {
        const w = want[n] || [0, 1], k = w[0].toFixed(3) + '/' + w[1];
        if (set[n] === k) return;
        set[n] = k;
        imgs[n].style.opacity = w[0].toFixed(3);
        imgs[n].style.zIndex = w[1];
      });
    }

    function step(t) {
      const dt = Math.min(64, t - lastT); lastT = t;
      const tg = M2.reduced ? [0, 0] : target(t);
      const k = 1 - Math.exp(-dt / (o.gazeMs || 120));           // взгляд догоняет плавно
      gaze = [gaze[0] + (tg[0] - gaze[0]) * k, gaze[1] + (tg[1] - gaze[1]) * k];
      const best = pick(gaze[0], gaze[1]);
      const ka = 1 - Math.exp(-dt / FADE);
      let moved = false;
      new Set([...Object.keys(alpha), best].filter(Boolean)).forEach(n => {
        const a = alpha[n] || 0, b = n === best ? 1 : 0, v = Math.abs(b - a) < 0.003 ? b : a + (b - a) * ka;
        if (v !== a) moved = true;
        if (v <= 0) delete alpha[n]; else alpha[n] = v;
      });
      shown = best || master;
      // моргание: только когда смотрит почти прямо; тоже смешиванием
      if (!M2.reduced && t > nextBlink) { const bk = o.blink || [160, 2800, 7000]; blinkUntil = t + bk[0]; nextBlink = t + bk[1] + Math.random() * (bk[2] - bk[1]); }
      const on = Math.hypot(gaze[0], gaze[1]) < 0.03 && t < blinkUntil && ready[blinkName];
      const nb = on ? Math.min(1, blinkA + dt / 60) : Math.max(0, blinkA - dt / 60);
      if (nb !== blinkA) { blinkA = nb; moved = true; }
      box.dataset.frame = blinkA > 0.5 ? blinkName : shown;
      box.dataset.gaze = gaze[0].toFixed(4) + ',' + gaze[1].toFixed(4);
      if (moved || dirty) { dirty = false; draw(); }
    }
    M2.loop(stage, step);
    // mix — что видно сейчас: [[кадр, доля], …] (в сумме 1), blink — доля моргания поверх; по ним луч меняется вместе с кадром
    const mix = () => { const t = Object.values(alpha).reduce((x, y) => x + y, 0) || 1; return Object.keys(alpha).map(n => [n, alpha[n] / t]); };
    return { get frame() { return shown; }, get gaze() { return gaze.slice(); }, get mix() { return mix(); }, get blink() { return blinkA; } };
  }
  window.Margo = { mount };
})();
