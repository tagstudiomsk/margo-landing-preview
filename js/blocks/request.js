// Блок «request» — заявка (tz/site_full.md, раздел 6). Тексты — CONTENT.request, ручки — CONFIG.request (по умолчанию — DEF), вид — css/blocks/request.css.
// Фон — живой код на всю секцию (основная ячейка), в центре цельная стеклянная панель: слева форма, справа 4 ответа.
// Форма НИКУДА не отправляет: отправка — имитация (слово failWord в задаче → «сбой», иначе через sendMs → «отправлено»).
// Когда фокус в поле, код фона затихает.
(function () {
  const DEF = {
    sendMs: 1200,      // имитация отправки, мс
    failWord: 'сбой',  // это слово в поле «задача» показывает состояние «сбой»
    fps: 20,           // код фона: обновлений в секунду
    change: 1.6,       // код фона: смен символа в секунду на ячейку
    level: 0.5,        // порог шума: выше — код реже
    gain: 1.7,         // яркость кода фона
    flow: 0.05,        // скорость течения кода вверх
    calm: 0.75,        // фокус в поле: код тише на эту долю (яркость и скорость)
    calmK: 0.06,       // как быстро код затихает и оживает (доля за кадр)
    sendBoost: 0.5,    // во время отправки код ярче на эту долю
    btnR: 420,         // код гуще к кнопке: радиус влияния, px
    btnDense: 0.14,    // у кнопки порог шума ниже на столько (код гуще)
    btnGain: 0.6,      // у кнопки код ярче на эту долю
    fieldPad: 48,      // код тише у полей: мягкий край вокруг поля, px
    fieldQuiet: 0.7,   // под полями код тише на эту долю
    panelQuiet: 0.8,   // под панелью код тише на эту долю (у краёв панели и за ответами; стекло прозрачное, а не плита)
    panelEdge: 56,     // …плавно: от края панели внутрь на столько px код стихает
    panelBtn: 0.5,     // под стеклом у кнопки код слегка пускаем: panelQuiet × (1 − panelBtn·k) — стеклу есть что искажать
    edgeQuiet: 0.35,   // код вне панели и вдали от кнопки тише на эту долю: по краям экрана громче тепла не спорит
    // круг 4, п.13: при первом полном открытии блока по правой панели пролетает бумажный самолётик, за ним печатаются ответы (один раз за заход)
    flyMs: 1500,       // самолётик: полёт через правую панель, мс (круг 6: путь длиннее — влетает из-за разделителя и уходит за край)
    trailMs: 900,      // след-пунктир гаснет за столько мс после пролёта точки
    typeDelay: 140,    // ответ начинает печататься через столько мс после того, как самолётик пролетел над ним
    qaGap: 220,        // …но не раньше, чем через столько мс после предыдущего ответа
    charMs: 14,        // печать: мс на знак
    codeMs: 220,       // знак идёт кодом столько мс, потом становится буквой
    openRatio: 0.95,   // «блок полностью открыт»: такая доля правой панели в кадре (высокая панель — доля экрана)
    // круг 5, п.14: самолётик — бумага, а не курсор; вылетает сразу при открытии блока (без пустого стекла)
    flyAfter: 300,     // самолётик вылетает через столько мс после начала появления панели (срез уже раскрыл стекло)
    // круг 6, п.5: самолётик крупный — доля ширины правого окна (панель ответов); живёт только в нём (обрезка по окну)
    planeW: 0.36,      // длина самолётика (нос — хвост) в долях ширины правого окна
    planeLine: 1.5     // контур самолётика: столько --hair (линия сгиба — 1 --hair), при любом размере
  };

  // контакт: e-mail, @ник / t.me/ник (Telegram: 5–32 знака, с буквы; косая черта в конце ссылки — можно)
  // или телефон от 10 до 15 цифр (WhatsApp — тоже номер); номер, где последние 10 цифр — одна повторяющаяся (0000000000), — мусор
  // половина знаков и больше — не буквы и не цифры (----------1234567890: 10 из 20) — тоже мусор; у живого номера их треть и меньше
  const okContact = s => {
    if (s.replace(/[\p{L}\p{N}]/gu, '').length * 2 >= s.length) return false;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return true;
    if (/^@[a-z][a-z0-9_]{4,31}$/i.test(s)) return true;
    if (/^(?:https?:\/\/)?t\.me\/[a-z][a-z0-9_]{4,31}\/?$/i.test(s)) return true;
    const d = s.replace(/\D/g, '');
    if (d.length < 10 || d.length > 15 || /^(\d)\1{9}$/.test(d.slice(-10))) return false;   // 0000000000, +7 000 000 00 00
    return /^\+?[\d\s().-]+$/.test(s) || /^(?:https?:\/\/)?wa\.me\/\+?\d+\/?$/i.test(s);
  };

  Blocks.define('request', {
    html: X => {
      const P = Blocks.plain, E = Blocks.esc;
      const field = (id, name, label, kind, auto) => `
          <div class="field rq-field">
            <label class="rq-label" for="rq-${id}">${Blocks.rich(label)}</label>
            ${kind === 'area'
              ? `<textarea id="rq-${id}" name="${name}" rows="2" autocomplete="off"></textarea>`
              : `<input id="rq-${id}" name="${name}" type="text" autocomplete="${auto}" aria-describedby="rq-${id}-err">
            <p class="rq-err" id="rq-${id}-err" hidden></p>`}
          </div>`;
      return `<section class="b-request" id="request" aria-label="${E(P(X.label))}">
      <canvas class="rq-code" aria-hidden="true"></canvas>
      <i class="rail-v" aria-hidden="true"></i>
      <p class="hud rail-mark">${Blocks.rich(X.mark)}</p>
      <div class="wrap rq-wrap lit">
        <div class="rq-panel glass cut" data-mat data-mat-density="0.35">
          <div class="rq-left">
            <h2 class="t-h2 rq-title">${Blocks.rich(X.title)}</h2>
            <form class="rq-form" novalidate data-state="idle">
              ${field('name', 'name', X.name, 'input', 'name')}
              ${field('contact', 'contact', X.contact, 'input', 'on')}
              ${field('task', 'task', X.task, 'area')}
              <div class="rq-actions">
                <button class="btn btn-request rq-btn" type="submit"><span class="pilot" aria-hidden="true"></span><span data-label>${Blocks.rich(X.button)}</span></button>
                <p class="rq-consent">${Blocks.rich(X.consent)}</p>
              </div>
              <p class="rq-status" role="status" aria-live="polite"><span class="rq-dot" aria-hidden="true"></span><span class="rq-msg"></span></p>
            </form>
            <div class="rq-done" role="status" tabindex="-1" hidden><span class="rq-done-mark" aria-hidden="true"></span><p class="t-h3 rq-done-msg"></p></div>
            <span class="rq-rim" aria-hidden="true"></span>
          </div>
          <dl class="rq-faq">
            ${X.faq.map((q, i) => `<div class="rq-qa"><dt><span class="hud" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${Blocks.rich(q[0])}</dt><dd>${Blocks.rich(q[1])}</dd></div>`).join('')}
          </dl>
          <canvas class="rq-fly" aria-hidden="true"></canvas>
          <span class="corners rq-corners" aria-hidden="true"></span>
        </div>
      </div>
    </section>`;
    },

    mount(host, X, C) {
      C = Object.assign({}, DEF, C);
      const sec = host.querySelector('.b-request');
      const form = sec.querySelector('.rq-form');
      const btn = form.querySelector('.rq-btn');
      const lab = btn.querySelector('[data-label]');
      const msg = form.querySelector('.rq-msg');
      const inName = form.querySelector('#rq-name'), inContact = form.querySelector('#rq-contact'), inTask = form.querySelector('#rq-task');
      const P = Blocks.plain;
      let state = 'idle', timer = 0;

      // ── код фона: течёт вверх; фокус в поле — затихает, отправка — ярче ──
      let calm = 0, calmAim = 0, boost = 0, vt = 0, lastT = 0;
      // где кнопка, поля и панель относительно секции (холст — во всю секцию): код гуще к кнопке, тише у полей и под панелью.
      // Те же координаты — свету: центр тёплого свечения и контровой край панели стоят у кнопки (--rq-* на .rq-wrap).
      const wrap = sec.querySelector('.rq-wrap'), left = sec.querySelector('.rq-left'), panel = sec.querySelector('.rq-panel');
      const doneBox = sec.querySelector('.rq-done');
      let geo = { bx: -1e9, by: -1e9, fields: [], panel: null, re2: 1 };
      function measure() {
        const s = sec.getBoundingClientRect(), w = wrap.getBoundingClientRect(), l = left.getBoundingClientRect(), p = panel.getBoundingClientRect();
        let b = btn.getBoundingClientRect();
        if (!b.width) b = doneBox.getBoundingClientRect();    // после «отправлено» кнопки нет — свет за итогом
        geo = {
          bx: b.width ? b.left - s.left + b.width / 2 : -1e9,
          by: b.height ? b.top - s.top + b.height / 2 : -1e9,
          fields: [inName, inContact, inTask].map(i => i.getBoundingClientRect()).filter(r => r.width)
            .map(r => [r.left - s.left, r.top - s.top, r.right - s.left, r.bottom - s.top]),
          panel: p.width ? [p.left - s.left, p.top - s.top, p.right - s.left, p.bottom - s.top] : null,
          re2: Math.pow(Math.min(C.btnR, s.width / 2), 2)   // радиус «у кнопки» для edgeQuiet: на телефоне не шире полуэкрана, иначе края экрана считаются «у кнопки»
        };
        if (!b.width) return;
        const st = wrap.style, px = v => Math.round(v) + 'px';
        st.setProperty('--rq-gx', px(b.left - w.left + b.width / 2));   // центр свечения — центр кнопки, от .rq-wrap
        st.setProperty('--rq-gy', px(b.top - w.top + b.height / 2));
        st.setProperty('--rq-l', px(s.left - w.left));                  // слой света — во всю секцию, не выходит за неё
        st.setProperty('--rq-t', px(s.top - w.top));
        st.setProperty('--rq-w', px(s.width));
        st.setProperty('--rq-h', px(s.height));
        st.setProperty('--rq-rx', px(b.left - l.left + b.width / 2));   // контровой край — под кнопкой, от .rq-left
      }
      const R2 = C.btnR * C.btnR;
      const field = Glyph.Field(sec.querySelector('.rq-code'), (x, y) => {
        const dx = x - geo.bx, dy = y - geo.by;
        const k = Math.exp(-(dx * dx + dy * dy) / R2);   // 1 у кнопки → 0 вдали
        const ke = Math.exp(-2 * (dx * dx + dy * dy) / geo.re2);   // то же для edgeQuiet, уже: края экрана — «вне радиуса кнопки»
        const lv = C.level - C.btnDense * k;
        const n = Glyph.noise(x, y + vt * C.flow, vt);
        if (n <= lv) return 0;
        let q = 0;                                         // 1 под полем → 0 за мягким краем
        for (const f of geo.fields) {
          const ex = Math.max(f[0] - x, 0, x - f[2]), ey = Math.max(f[1] - y, 0, y - f[3]);
          const d = Math.hypot(ex, ey);
          if (d < C.fieldPad) q = Math.max(q, 1 - d / C.fieldPad);
        }
        let pq = 0;                                        // 0 снаружи панели → 1 в глубине (от края — плавно, за panelEdge)
        const p = geo.panel;
        if (p && x > p[0] && x < p[2] && y > p[1] && y < p[3]) pq = Math.min(1, Math.min(x - p[0], p[2] - x, y - p[1], p[3] - y) / C.panelEdge);
        // под стеклом: у кнопки гасим меньше (код слегка пущен), у краёв панели и за ответами — panelQuiet; снаружи вдали от кнопки — edgeQuiet
        return (n - lv) * C.gain * (1 + C.btnGain * k) * (1 - C.fieldQuiet * q) * (1 - C.panelQuiet * (1 - C.panelBtn * k) * pq) * (1 - C.edgeQuiet * (1 - ke) * (1 - pq)) * (1 - C.calm * calm) * (1 + C.sendBoost * boost);
      }, { change: C.change, fps: C.fps });
      measure();
      if (window.ResizeObserver) new ResizeObserver(measure).observe(sec);
      addEventListener('resize', measure);
      if (M2.reduced) {
        const once = () => { measure(); field.draw(0); };
        requestAnimationFrame(once);
        addEventListener('resize', once);
      } else {
        let lastM = 0;
        M2.loop(sec, t => {
          if (t - lastM > 400) { lastM = t; measure(); }   // панель ещё проявляется (Mat) — координаты догоняют
          const dt = lastT ? Math.min(64, t - lastT) : 16; lastT = t;
          calm = M2.lerp(calm, calmAim, C.calmK);
          boost = M2.lerp(boost, state === 'sending' ? 1 : 0, C.calmK);
          vt += dt * (1 - C.calm * calm);   // время кода тоже замедляется: символы меняются реже
          field.draw(vt);
        });
      }
      form.addEventListener('focusin', e => { if (e.target.matches('input,textarea')) calmAim = 1; });
      form.addEventListener('focusout', () => { setTimeout(() => { if (!form.contains(document.activeElement) || !document.activeElement.matches('input,textarea')) calmAim = 0; }, 0); });

      // ── ошибки в полях ──
      function setErr(input, text) {
        const box = form.querySelector('#' + input.id + '-err');
        const wrap = input.closest('.rq-field');
        if (text) { box.textContent = P(text); box.hidden = false; input.setAttribute('aria-invalid', 'true'); wrap.classList.add('is-err'); }
        else { box.textContent = ''; box.hidden = true; input.removeAttribute('aria-invalid'); wrap.classList.remove('is-err'); }
      }
      function check(input) {
        const v = input.value.trim();
        if (input === inName) return v.length >= 2 ? '' : X.errName;
        if (input === inContact) return !v ? X.errContact : okContact(v) ? '' : (X.errContactBad || X.errContact);
        return '';
      }
      // ошибка снимается, как только поле поправили; новую показываем только при отправке
      [inName, inContact].forEach(inp => inp.addEventListener('input', () => { if (inp.hasAttribute('aria-invalid') && !check(inp)) setErr(inp, ''); }));

      // ── состояния: idle → sending → sent | failed ──
      function setState(s, text) {
        state = s;
        form.dataset.state = s;
        msg.textContent = text ? P(text) : '';
        const busy = s === 'sending';
        btn.setAttribute('aria-disabled', busy ? 'true' : 'false');
        form.setAttribute('aria-busy', busy ? 'true' : 'false');
        [inName, inContact, inTask].forEach(i => { i.readOnly = busy; });
      }

      form.addEventListener('submit', e => {
        e.preventDefault();                 // никуда не отправляем
        if (state === 'sending') return;
        const errs = [inName, inContact].map(i => { const t = check(i); setErr(i, t); return t ? i : null; }).filter(Boolean);
        if (errs.length) { setState('error', ''); errs[0].focus(); return; }
        setState('sending', X.sending);
        const fail = inTask.value.toLowerCase().includes(String(C.failWord).toLowerCase());
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (fail) { setState('failed', X.failed); return; }
          setState('sent', '');
          showDone();
        }, C.sendMs);
      });

      // «отправлено»: форма уходит насовсем, на её месте — состояние успеха (а не пустые поля под надписью)
      const done = sec.querySelector('.rq-done');
      function showDone() {
        done.querySelector('.rq-done-msg').textContent = P(X.sent);
        form.hidden = true;
        done.hidden = false;
        done.focus({ preventScroll: true });   // чтобы чтец прочёл итог, а фокус не остался в спрятанной форме
        measure();
        if (M2.reduced) field.draw(0);
      }
      // после «сбоя» новая правка возвращает форму в обычный вид
      form.addEventListener('input', () => { if (state === 'failed') setState('idle', ''); });

      // кнопка: подпись один раз пересобирается через символы (приём образца системы) — только мышь; на касание нет
      const hoverMq = matchMedia('(hover: hover) and (pointer: fine)');
      if (!M2.reduced) {
        const word = lab.textContent;
        let busy = false;
        (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { lab.style.width = lab.offsetWidth + 'px'; });
        btn.addEventListener('pointerenter', e => {
          if (!hoverMq.matches || e.pointerType !== 'mouse') return;
          if (busy || state === 'sending') return; busy = true;
          const t0 = performance.now(), D = T.t2, len = word.length;
          (function tick() {
            const p = (performance.now() - t0) / D;
            let s = '';
            for (let i = 0; i < len; i++) { const k = i / len; s += p > k * 0.6 + 0.4 || word[i] === ' ' || word[i] === ' ' ? word[i] : T.chars[(Math.random() * T.chars.length) | 0]; }
            lab.textContent = s;
            if (p < 1) requestAnimationFrame(tick); else { lab.textContent = word; busy = false; }
          })();
        });
      }

      // ── круг 4, п.13: письмо улетело — самолётик по правой панели, за ним печатаются ответы ──
      // Текст ответов всё время в DOM (читалки и дерево доступности видят его сразу): пока идёт печать, он только прозрачный,
      // а знаки рисует холст .rq-fly поверх — каждый на своём месте из Range, сначала кодом, потом буквой. Один раз за заход.
      // «Меньше движения» — ничего этого нет, текст сразу.
      if (!M2.reduced) typeIn();
      function typeIn() {
        const faq = sec.querySelector('.rq-faq'), cv = sec.querySelector('.rq-fly');
        if (!faq || !cv || !window.IntersectionObserver) return;
        faq.classList.add('is-typing');
        faq.dataset.typed = 'wait';
        const root = getComputedStyle(document.documentElement);
        const LINE3 = root.getPropertyValue('--line-3').trim() || T.code;
        const HAIR = parseFloat(root.getPropertyValue('--hair')) || 1;
        let ratio = 0, started = false;

        // знаки ответов: где стоят (относительно .rq-faq), каким шрифтом и цветом, когда печатаются
        // круг 6, п.5: холст — ровно правое окно без разделителя (рамка .rq-faq слева / сверху на телефоне): самолётик выходит из-за линии и обрезается окном, форму не трогает
        let glyphs = [], W = 0, H = 0, L = 0;
        function layout() {
          const f0 = faq.getBoundingClientRect(), pr = panel.getBoundingClientRect(), bx = faq.clientLeft, by = faq.clientTop;
          const f = { left: f0.left + bx, top: f0.top + by };
          W = f0.width - bx; H = f0.height - by;
          L = C.planeW * W;                                  // длина самолётика, px
          cv.style.left = (f.left - pr.left) + 'px'; cv.style.top = (f.top - pr.top) + 'px';
          cv.style.width = W + 'px'; cv.style.height = H + 'px';
          faq.classList.remove('is-typing');               // цвета читаем у видимого текста; кадр между снятием и возвратом не рисуется
          const ctx = cv.getContext('2d'), rng = document.createRange(), out = [];
          let prev = -1e9;
          faq.querySelectorAll('.rq-qa').forEach(qa => {
            // ответ печатается, когда над ним прошёл не нос, а весь самолётик (крупный — почти пол-окна): берём высоту + полкорпуса
            const qr = qa.getBoundingClientRect(), start = prev = Math.max(passY(qr.top - f.top + qr.height * 0.4 + L * 0.5) + C.typeDelay, prev + C.qaGap);
            const tw = document.createTreeWalker(qa, NodeFilter.SHOW_TEXT);
            let j = 0, n;
            while ((n = tw.nextNode())) {
              const cs = getComputedStyle(n.parentElement);
              const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
              const size = cs.fontSize, color = cs.color;
              ctx.font = font;
              for (let i = 0; i < n.data.length; i++) {
                const ch = n.data[i];
                if (/\s/.test(ch)) { j++; continue; }
                rng.setStart(n, i); rng.setEnd(n, i + 1);
                const r = rng.getBoundingClientRect();
                if (!r.width) continue;
                out.push({ ch, font, size, color, x: r.left - f.left, y: r.top - f.top + ctx.measureText(ch).fontBoundingBoxAscent,
                  at: start + j * C.charMs, seed: out.length });
                j++;
              }
            }
          });
          faq.classList.add('is-typing');
          glyphs = out;
        }

        // путь самолётика: влетает из-за разделителя (со стороны формы) у верха окна — дугой ныряет вниз через ответы (они печатаются за ним)
        // и уходит за правый край целиком (круг 6: конец пути — дальше полукорпуса за краем)
        const PX = [-0.3, 0.55, 0.45, 1.4], PY = [0.06, -0.04, 1.45, 0.7];   // доли ширины и высоты правого окна
        const bez = (a, b, c, d, u) => { const v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d; };
        const dbez = (a, b, c, d, u) => { const v = 1 - u; return 3 * v * v * (b - a) + 6 * v * u * (c - b) + 3 * u * u * (d - c); };
        const pt = u => [bez(PX[0], PX[1], PX[2], PX[3], u) * W, bez(PY[0], PY[1], PY[2], PY[3], u) * H];
        const ang = u => Math.atan2(dbez(PY[0], PY[1], PY[2], PY[3], u) * H, dbez(PX[0], PX[1], PX[2], PX[3], u) * W);
        const uAt = t => 0.5 - 0.5 * Math.cos(Math.PI * M2.clamp(t / C.flyMs));       // плавный разгон и уход
        const tAt = u => C.flyMs * Math.acos(1 - 2 * u) / Math.PI;                      // когда самолётик был в точке u
        // когда самолётик впервые опустился до высоты y (не опустился — конец полёта)
        const passY = y => { for (let k = 0; k <= 200; k++) if (pt(k / 200)[1] >= y) return tAt(k / 200); return C.flyMs; };
        const TRAIL = Array.from({ length: 90 }, (_, k) => k / 89);

        // круг 5, п.14: бумага, а не стрелка курсора — крылья залиты стеклом --glass-2, от носа к хвосту линия сгиба --ink-2, контур --ink-1
        const INK2 = root.getPropertyValue('--ink-2').trim() || T.ink, GLASS2 = root.getPropertyValue('--glass-2').trim() || 'transparent';
        // круг 6, п.5: размер — доля окна (s = L / 22 единицы корпуса), линии не растут с размером: сгиб 1 --hair, контур planeLine × --hair
        function plane(ctx, x, y, a, s) {
          const path = pts => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); };
          const N = [12, 0], WING = [...N, -10, -8, -5, 0], KEEL = [...N, -5, 0, -8, 6.5];   // крыло сверху, киль (второе крыло, подогнутое) снизу
          ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
          ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.fillStyle = GLASS2;
          path(KEEL); ctx.fill(); path(WING); ctx.fill();
          ctx.lineWidth = HAIR / s; ctx.strokeStyle = INK2;                             // линия сгиба: нос → хвост между крылом и килем
          ctx.beginPath(); ctx.moveTo(N[0], N[1]); ctx.lineTo(-7, 3.2); ctx.stroke();
          ctx.lineWidth = HAIR * C.planeLine / s; ctx.strokeStyle = T.ink;              // контур
          path(WING); ctx.stroke(); path(KEEL); ctx.stroke();
          ctx.restore();
        }

        function run() {
          started = true;
          layout();
          cv.classList.add('is-on');
          const t0 = performance.now();
          faq.dataset.typed = 'run'; faq.dataset.t0 = String(t0);    // для кадров проверки: старт отсчёта
          let end = Math.max(C.flyMs + C.trailMs, ...glyphs.map(g => g.at + C.codeMs)), dirty = false;
          const re = () => { dirty = true; };
          addEventListener('resize', re);
          (function frame(now) {
            const t = now - t0;
            if (dirty) { dirty = false; layout(); }
            const { ctx } = M2.fit(cv);
            ctx.clearRect(0, 0, W, H);
            if (t >= end) {                                // готово: холст убираем, текст снова виден сам
              cv.classList.remove('is-on'); faq.classList.remove('is-typing');
              faq.dataset.typed = 'done'; removeEventListener('resize', re);
              return;
            }
            // след: пунктир --line-3 по пройденному пути, каждая точка гаснет за trailMs после пролёта
            ctx.lineWidth = HAIR; ctx.strokeStyle = LINE3; ctx.setLineDash([3, 5]);
            let len = 0;
            for (let k = 1; k < TRAIL.length; k++) {
              const pass = tAt(TRAIL[k]);
              if (pass > t) break;
              const [x0, y0] = pt(TRAIL[k - 1]), [x1, y1] = pt(TRAIL[k]);
              const al = 1 - (t - pass) / C.trailMs;
              if (al > 0) {
                ctx.globalAlpha = al; ctx.lineDashOffset = -len;
                ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
              }
              len += Math.hypot(x1 - x0, y1 - y0);
            }
            ctx.setLineDash([]); ctx.globalAlpha = 1;
            // знаки: до своего времени — пусто, потом codeMs кодом (символ меняется), потом буква своим шрифтом и цветом
            ctx.textBaseline = 'alphabetic';
            for (const g of glyphs) {
              const dt = t - g.at;
              if (dt < 0) continue;
              if (dt < C.codeMs) {
                const k = dt / C.codeMs, step = (dt / 45) | 0;
                ctx.font = `${g.size} ${T.fontCode}`; ctx.fillStyle = T.code;
                ctx.globalAlpha = 0.8 - 0.4 * k;
                ctx.fillText(T.chars[(M2.hash(g.seed, step, 7) * T.chars.length) | 0], g.x, g.y);
                ctx.globalAlpha = 1;
              } else {
                ctx.font = g.font; ctx.fillStyle = g.color;
                ctx.fillText(g.ch, g.x, g.y);
              }
            }
            // самолётик поверх напечатанного: крупное стекло проходит над текстом, а не под ним
            if (t < C.flyMs) { const u = uAt(t), [x, y] = pt(u); plane(ctx, x, y, ang(u), L / 22); }
            requestAnimationFrame(frame);
          })(t0);
        }

        // «полностью открыт»: правая панель в кадре (≥ openRatio; если она выше экрана — такая доля экрана) и панель начала проявляться.
        // Круг 5, п.14: не ждём конца появления (t-3) — самолётик вылетает через flyAfter после начала среза, стекло без пустой паузы.
        let matAt = 0, wait = 0;
        function check() {
          if (started || wait) return;
          const cl = panel.classList;
          if (!cl.contains('is-in') && !cl.contains('is-mat')) return;
          if (!matAt) matAt = cl.contains('is-in') ? -1e9 : performance.now();   // уже проявилась — ждать нечего
          const h = faq.getBoundingClientRect().height || 1;
          if (ratio < Math.min(C.openRatio, C.openRatio * innerHeight / h)) return;
          io.disconnect(); mo.disconnect();
          wait = setTimeout(run, Math.max(0, matAt + C.flyAfter - performance.now()));
        }
        const io = new IntersectionObserver(es => es.forEach(e => { ratio = e.intersectionRatio; check(); }),
          { threshold: Array.from({ length: 101 }, (_, i) => i / 100) });
        const mo = new MutationObserver(check);
        // r5 П1: самолётик ждёт конца загрузки (обновление страницы, стоя на заявке, или заход по якорю)
        ((window.Loader && Loader.active && Loader.done) || Promise.resolve()).then(() => {
          io.observe(faq);
          mo.observe(panel, { attributes: true, attributeFilter: ['class'] });
        });
      }

      // панель появляется общим переходом системы
      Mat.init(sec);
    }
  });
})();
