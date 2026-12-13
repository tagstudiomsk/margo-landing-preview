// Блок «intro» — «Куда я попал» (tz/site_full.md, раздел 1). Тексты — CONTENT.intro, ручки — CONFIG.intro (по умолчанию — DEF ниже), вид — css/blocks/intro.css.
// Две половины 5 + 7: слева текст и 4 задачи на стекле, справа «пробоина» — окно в слой кода, где символы складываются в образ задачи.
// Наведение (фокус) на задачу → её образ собирается из символов; без наведения смена раз в swapMs; на телефоне — по прокрутке.
// Образы — карты плотности функциями (u, v, t) → 0..1 в квадрате 0..1, рисует Glyph.Field мелкой ячейкой.
(function () {
  const DEF = {
    swapMs: 4000,      // смена образа без наведения, мс
    buildMs: 1100,     // сборка образа из символов, мс
    fps: 30,           // обновлений кода в окне в секунду
    change: 1.6,       // смен символа в секунду на ячейку
    imgScale: 0.84,    // размер образа: доля меньшей стороны окна
    bg: 0.14,          // плотность фонового кода в окне (0 — пусто)
    edge: 0.16,        // доля края окна, где код уходит в чёрный
    mobileBelow: 900   // уже этого — телефон: половины одна под другой, смена образа прокруткой
  };

  // ── образы ──
  const cl = M2.clamp;
  const line = (d, w) => cl((w - d) / (w * 0.45));                       // 1 на линии (до 0,55 w), к w гаснет в 0
  const seg = (u, v, ax, ay, bx, by) => {                                   // расстояние до отрезка
    const dx = bx - ax, dy = by - ay, k = cl(((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy));
    return Math.hypot(u - ax - dx * k, v - ay - dy * k);
  };
  const box = (u, v, x0, y0, x1, y1) => Math.max(x0 - u, u - x1, y0 - v, v - y1); // <0 внутри прямоугольника
  const outline = (u, v, x0, y0, x1, y1, w) => line(Math.abs(box(u, v, x0, y0, x1, y1)), w);

  function gearAt(u, v, cx, cy, R, n, rot) {
    const dx = u - cx, dy = v - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + rot;
    const tooth = cl((Math.cos(a * n) - 0.15) * 3);
    const outer = R + R * 0.2 * tooth;
    if (r > outer || r < R * 0.3) return 0;
    if (outer - r < R * 0.09) return 1;                                     // контур — ярко
    if (r < R * 0.44) return 0.9;                                           // ступица
    const spoke = Math.abs(Math.sin(a * 3)) < 0.2 && r < R * 0.8;
    return r > R * 0.78 ? 0.6 : spoke ? 0.75 : 0.32;
  }
  const ICONS = {
    // шестерёнки: процесс
    gear: (u, v, t) => Math.max(
      gearAt(u, v, 0.4, 0.43, 0.29, 10, t * 0.0004),
      gearAt(u, v, 0.75, 0.76, 0.17, 7, -t * 0.0004 * 10 / 7 + 0.2)),
    // график: оси, столбцы, линия роста с точками
    chart(u, v, t) {
      let d = 0;
      d = Math.max(d, line(seg(u, v, 0.1, 0.88, 0.92, 0.88), 0.018), line(seg(u, v, 0.1, 0.1, 0.1, 0.88), 0.018));
      const H = [0.2, 0.32, 0.27, 0.46, 0.62];
      H.forEach((h, i) => {
        const x0 = 0.18 + i * 0.145, x1 = x0 + 0.09, y0 = 0.86 - h;
        if (box(u, v, x0, y0, x1, 0.86) < 0) d = Math.max(d, 0.22);
        d = Math.max(d, 0.55 * outline(u, v, x0, y0, x1, 0.86, 0.014));
      });
      const P = [[0.2, 0.62], [0.36, 0.5], [0.5, 0.55], [0.66, 0.33], [0.84, 0.16]];
      for (let i = 0; i < P.length - 1; i++) d = Math.max(d, line(seg(u, v, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]), 0.03));
      P.forEach(([x, y], i) => {
        const pulse = 0.5 + 0.5 * Math.sin(t * 0.004 - i * 0.9);
        d = Math.max(d, line(Math.hypot(u - x, v - y), 0.042 + 0.014 * pulse));
      });
      return d;
    },
    // окно браузера: рамка, панель с точками и адресом, блоки страницы
    browser(u, v) {
      let d = 0;
      if (box(u, v, 0.06, 0.12, 0.94, 0.88) > 0.02) return 0;
      d = Math.max(d, outline(u, v, 0.06, 0.12, 0.94, 0.88, 0.016));
      if (box(u, v, 0.06, 0.12, 0.94, 0.23) < 0) d = Math.max(d, 0.28);
      [0.12, 0.17, 0.22].forEach(x => { d = Math.max(d, line(Math.hypot(u - x, v - 0.175), 0.022)); });
      d = Math.max(d, 0.75 * outline(u, v, 0.32, 0.15, 0.86, 0.2, 0.01));
      if (box(u, v, 0.12, 0.3, 0.5, 0.58) < 0) d = Math.max(d, 0.45);
      d = Math.max(d, outline(u, v, 0.12, 0.3, 0.5, 0.58, 0.012));
      [0.33, 0.4, 0.47, 0.54].forEach((y, i) => { d = Math.max(d, 0.7 * line(seg(u, v, 0.57, y, i === 3 ? 0.76 : 0.88, y), 0.016)); });
      [[0.12, 0.38], [0.42, 0.68], [0.72, 0.88]].forEach(([x0, x1]) => {
        if (box(u, v, x0, 0.66, x1, 0.8) < 0) d = Math.max(d, 0.18);
        d = Math.max(d, 0.6 * outline(u, v, x0, 0.66, x1, 0.8, 0.01));
      });
      return d;
    },
    // «мозг»-сеть: два полушария, узлы и связи, по связям бегут импульсы
    brain(u, v, t) {
      let d = 0;
      // полушария сверху: два овала с щелью посередине
      const lobe = (cx) => { const q = Math.hypot((u - cx) / 0.215, (v - 0.5) / 0.36); return q < 1 ? 0.1 + 0.6 * cl((q - 0.86) / 0.14) : line((q - 1) * 0.22, 0.022); };
      d = Math.max(d, 0.6 * lobe(0.27), 0.6 * lobe(0.73));
      for (const [a, b] of EDGES) {
        const A = NODES[a], B = NODES[b], s = seg(u, v, A[0], A[1], B[0], B[1]);
        if (s > 0.05) continue;
        d = Math.max(d, 0.7 * line(s, 0.02));
        // импульс: точка, бегущая от A к B
        const k = ((t * 0.00035 + (a * 7 + b * 3) * 0.137) % 1);
        d = Math.max(d, line(Math.hypot(u - (A[0] + (B[0] - A[0]) * k), v - (A[1] + (B[1] - A[1]) * k)), 0.03));
      }
      for (const [x, y] of NODES) d = Math.max(d, line(Math.hypot(u - x, v - y), 0.05));
      return d;
    }
  };
  const NODES = [[0.14, 0.45], [0.2, 0.28], [0.19, 0.64], [0.32, 0.2], [0.31, 0.42], [0.3, 0.62], [0.38, 0.8], [0.4, 0.32], [0.42, 0.54],
    [0.86, 0.45], [0.8, 0.28], [0.81, 0.64], [0.68, 0.2], [0.69, 0.42], [0.7, 0.62], [0.62, 0.8], [0.6, 0.32], [0.58, 0.54]];
  const EDGES = [];
  NODES.forEach((A, i) => NODES.forEach((B, j) => { if (j > i && Math.hypot(A[0] - B[0], A[1] - B[1]) < 0.235) EDGES.push([i, j]); }));

  // маленькие значки на карточках задач (линии, цвет — currentColor)
  const SVG = {
    gear: '<circle cx="10" cy="10" r="3"/><path d="M10 2.5v2.2M10 15.3v2.2M2.5 10h2.2M15.3 10h2.2M4.7 4.7l1.6 1.6M13.7 13.7l1.6 1.6M4.7 15.3l1.6-1.6M13.7 6.3l1.6-1.6"/><circle cx="10" cy="10" r="5.6"/>',
    chart: '<path d="M3 3v14h14"/><path d="M6 13l3.5-3.5 2.5 2 4-5"/>',
    browser: '<rect x="2.5" y="3.5" width="15" height="13" rx="1.5"/><path d="M2.5 7.5h15M5 5.5h.01M7 5.5h.01"/>',
    brain: '<circle cx="5" cy="6" r="1.6"/><circle cx="15" cy="5" r="1.6"/><circle cx="10" cy="11" r="1.6"/><circle cx="5" cy="15" r="1.6"/><circle cx="15" cy="15" r="1.6"/><path d="M6.4 6.8l2.3 3M11.3 9.9l2.4-3.6M8.8 12l-2.5 2M11.3 12l2.4 2"/>'
  };
  const icon = k => `<svg class="intro-ico" viewBox="0 0 20 20" aria-hidden="true">${SVG[k] || ''}</svg>`;
  const two = n => String(n).padStart(2, '0');

  // подпись кнопки один раз пересобирается через символы (DESIGN_SYSTEM.md, «Кнопки»)
  function scramble(el, to, dur, done) {
    if (M2.reduced) { el.textContent = to; done && done(); return; }
    const t0 = performance.now(), len = to.length;
    (function tick() {
      const p = (performance.now() - t0) / dur;
      let s = '';
      for (let i = 0; i < len; i++) { const k = i / len; s += p > k * 0.6 + 0.4 ? to[i] : (to[i] === ' ' ? ' ' : T.chars[(Math.random() * T.chars.length) | 0]); }
      el.textContent = s;
      if (p < 1) requestAnimationFrame(tick); else { el.textContent = to; done && done(); }
    })();
  }

  Blocks.define('intro', {
    html: X => {
      const tasks = X.tasks || [];
      return `
  <section class="b-intro" id="intro" aria-label="${Blocks.esc(Blocks.plain(X.label))}">
    <div class="grid-lines" aria-hidden="true"><div>${'<span></span>'.repeat(12)}</div></div>
    <i class="rail-v" aria-hidden="true"></i>
    <p class="hud rail-mark">${Blocks.rich(X.mark)}</p>
    <div class="wrap grid intro-in">
      <div class="intro-head">
        <h2 class="t-h2 intro-title">${Blocks.rich(X.title)}</h2>
        <p class="t-body intro-text">${Blocks.rich(X.text)}</p>
      </div>
      <ul class="intro-tasks lit" role="list">
        ${tasks.map(([name, key], i) => `<li><button type="button" class="intro-task glass cut" data-i="${i}" data-mat data-mat-delay="${i * 110}" aria-pressed="${i === 0}">
          <span class="hud intro-task-n" aria-hidden="true">${two(i + 1)}</span>${icon(key)}<span class="intro-task-t">${Blocks.rich(name)}</span></button></li>`).join('')}
      </ul>
      <ul class="intro-promises" role="list">${(X.promises || []).map(p => `<li class="t-small">${Blocks.rich(p)}</li>`).join('')}</ul>
      <div class="intro-hole" aria-hidden="true">
        <canvas class="intro-code"></canvas>
        <span class="corners"></span>
        <p class="hud intro-hud"><span class="intro-hud-n">01 / ${two(tasks.length)}</span><i class="intro-bar"><i></i></i></p>
      </div>
      <div class="intro-cta"><a class="btn btn-request" href="#request"><span class="pilot"></span><span data-label>${Blocks.rich(X.button)}</span></a></div>
    </div>
  </section>`;
    },
    mount(host, X, C) {
      C = Object.assign({}, DEF, C);
      const sec = host.querySelector('.b-intro'), cv = host.querySelector('.intro-code'), hole = host.querySelector('.intro-hole');
      const btns = [...host.querySelectorAll('.intro-task')], hudN = host.querySelector('.intro-hud-n'), bar = host.querySelector('.intro-bar i');
      const keys = (X.tasks || []).map(t => t[1]);
      const N = keys.length;
      if (!N) return null;
      const mq = matchMedia(`(max-width:${C.mobileBelow}px)`);
      const scrollMode = () => mq.matches || !M2.finePointer;

      // состояние образа: cur — текущий, prev — уходящий, t0 — начало сборки
      const st = { cur: 0, prev: -1, t0: -1e9, seed: 1, held: false, next: 0, dirty: 4 };
      function show(i, now) {
        if (i === st.cur) return;
        st.prev = st.cur; st.cur = i; st.t0 = now; st.seed = (st.seed * 7 + 13) % 997; st.dirty = 4;
        btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
        hudN.textContent = two(i + 1) + ' / ' + two(N);
        st.next = now + C.swapMs;
      }

      // окно: образ в квадрате по центру, края уходят в чёрный, фоновый код — редкий шум
      let geo = null;
      function measure() {
        const r = cv.getBoundingClientRect();
        const s = Math.min(r.width, r.height) * C.imgScale;
        geo = { w: r.width, h: r.height, s, x0: (r.width - s) / 2, y0: (r.height - s) / 2 };
      }
      const imgAt = (k, x, y, t) => {
        if (k < 0) return 0;
        const u = (x - geo.x0) / geo.s, v = (y - geo.y0) / geo.s;
        if (u < -0.02 || v < -0.02 || u > 1.02 || v > 1.02) return 0;
        return ICONS[keys[k]] ? ICONS[keys[k]](u, v, t) : 0;
      };
      const field = Glyph.Field(cv, (x, y, t, c, r) => {
        if (!geo) return 0;
        const ex = Math.min(x, geo.w - x) / (geo.w * C.edge), ey = Math.min(y, geo.h - y) / (geo.h * C.edge);
        const vig = cl(Math.min(ex, ey));
        const n = Glyph.noise(x, y, t);
        const bgv = n > 0.6 ? (n - 0.6) * 1.4 * C.bg / 0.2 * vig : 0;
        const p = M2.reduced ? 2 : (performance.now() - st.t0) / C.buildMs;
        const h = M2.hash(c, r, st.seed);
        let img;
        if (p >= 1.2 || h < p - 0.2) img = imgAt(st.cur, x, y, t);
        else if (h < p) { // ячейка «оседает»: мерцает ярко там, где есть старый или новый образ
          const a = imgAt(st.cur, x, y, t), b = imgAt(st.prev, x, y, t);
          img = Math.max(a, b) > 0.05 ? 0.45 + 0.5 * Math.abs(Math.sin(p * 30 + h * 11)) : 0;
        } else img = imgAt(st.prev, x, y, t) * (1 - cl(p) * 0.5);
        return Math.max(bgv * 0.6, img);
      }, Object.assign({ change: C.change, fps: C.fps }, T.fine()));

      // наведение и фокус: держим образ задачи; ушли — смена продолжается через swapMs
      btns.forEach((b, i) => {
        const on = () => { if (!scrollMode() || b.matches(':focus-visible')) { st.held = true; show(i, performance.now()); } };
        b.addEventListener('pointerenter', on);
        b.addEventListener('focus', on);
        b.addEventListener('click', () => { st.held = !scrollMode(); show(i, performance.now()); });
        b.addEventListener('pointerleave', () => { st.held = false; st.next = performance.now() + C.swapMs; });
        b.addEventListener('blur', () => { st.held = false; st.next = performance.now() + C.swapMs; });
      });

      // телефон: образ меняется по прокрутке, пока окно проходит через экран
      function byScroll() {
        if (!scrollMode()) return;
        const r = hole.getBoundingClientRect(), vh = innerHeight;
        const f = cl((vh * 0.75 - r.top) / (vh * 0.5 + r.height));
        show(Math.min(N - 1, Math.floor(f * N)), performance.now());
      }
      addEventListener('scroll', byScroll, { passive: true });

      let sizeReq = true;
      addEventListener('resize', () => { sizeReq = true; st.dirty = 4; });
      M2.loop(sec, now => {
        if (sizeReq) { sizeReq = false; measure(); }
        if (!scrollMode() && !st.held && !M2.reduced) {
          if (st.next === 0) st.next = now + C.swapMs;
          if (now >= st.next) show((st.cur + 1) % N, now);
        }
        // полоска до следующей смены (только компьютер без наведения)
        const left = scrollMode() || st.held || M2.reduced ? 1 : cl(1 - (st.next - now) / C.swapMs);
        bar.style.transform = `scaleX(${left.toFixed(3)})`; /* пропорции-ок: полоска растёт по ширине */
        // «меньше движения»: кадр неподвижный, рисуем только при смене образа или размера
        if (M2.reduced) { if (st.dirty > 0) { st.dirty--; field.draw(now); } return; }
        field.draw(now);
      });

      // кнопка: подпись пересобирается через символы при наведении
      const lab = host.querySelector('.intro-cta [data-label]');
      const txt = Blocks.plain(X.button);
      let busy = false;
      document.fonts && document.fonts.ready.then(() => { lab.style.width = lab.offsetWidth + 'px'; });
      // только мышь: на касание подпись не пересобирается (жалоба ч.14)
      const mouse = matchMedia('(hover: hover) and (pointer: fine)');
      lab.parentElement.addEventListener('pointerenter', e => { if (busy || e.pointerType !== 'mouse' || !mouse.matches) return; busy = true; scramble(lab, txt, T.t2, () => { busy = false; }); });

      Mat.init(sec);
      return { show: i => show(i, performance.now()) };
    }
  });
})();
