// Блок «загрузка». Тексты — CONTENT.loader, ручки — CONFIG.loader, вид — css/blocks/loader.css.
// Файл подключается в <head> (после content.js, config.js, blocks.js): до первой отрисовки решает, показывать ли загрузку, и сразу просит шрифты.
// Разметку ставит page.js первым блоком, в том же такте, что и остальные: щели без загрузки нет.
Blocks.define('loader', {
  html: X => `
  <div class="ld" id="loader" aria-hidden="true">
    <div class="ld-half ld-half-top"></div>
    <div class="ld-half ld-half-bot"></div>
    <canvas class="ld-noise" id="ldNoise"></canvas>
    <div class="grid-lines ld-grid"><div><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div></div>
    <span class="corners ld-corners"></span>
    <div class="wrap ld-ui" id="ldBox">
      <div class="ld-row ld-above">
        <span class="ld-num" id="ldNum">0%</span>
        <p class="hud ld-log" id="ldLog"><span></span><span></span><span></span><span></span><span></span><span class="ld-run"></span></p>
      </div>
      <div class="ld-bar"><i id="ldBar"></i></div>
      <div class="ld-row ld-below">
        <span class="hud ld-tag">${Blocks.rich(X.tagLeft)}</span>
        <span class="hud ld-tag ld-tag-r">${Blocks.rich(X.tagRight)}</span>
      </div>
    </div>
    <div class="ld-line" id="ldLine"></div>
  </div>`
});

// Загрузка (ТЗ блока 1, правки круг 1): лог и счётчик по сетке → полоса на 100 % становится линией среза →
// линия раскрывается щелью, в ней оседают символы → первый экран. Тот же жест, что у перехода появления: срез → символы → предмет.
// Подключается в <head> обычным скриптом: решает до первой отрисовки, показывать ли загрузку, и сразу просит шрифты.
// Проценты — доля реально загруженного (кадры MARGO и шрифты), а не таймер.
// Раскрытие: всё готово → коротко (~0,9 с); готовы центр MARGO (m_c) и шрифты → не позже 1,8 с;
// центра нет → ждём до 3,5 с, потом раскрываем (на месте MARGO его силуэт из кода, см. hero.js).
// Пропуск (круг 5, п.6): клик, касание, Esc, пробел, Enter (и Tab) сразу завершают загрузку — остаток идёт быстрым выходом за --t-1.
// «Меньше движения»: короткая загрузка ~0,6 с без бегущих символов и печати, уход — растворением за --t-1.
// Страховка: если что-то сломалось, страница всё равно показывается по таймеру (hardMs + safetyMs).
// Загрузка не берёт фокус (в ней нет фокусируемого, aria-hidden): после неё фокус на странице, Tab работает как обычно.
(function () {
  const DEF = {
    on: true, oncePerDay: false, minMs: 2000, softMs: 2400, hardMs: 3500, typeMs: 14, lineGapMs: 120, fonts: 'auto',
    reducedMs: 600,   // «меньше движения»: вся загрузка, мс
    skip: true,       // клик / касание / клавиша завершают загрузку
    safetyMs: 1500    // страховка: через hardMs + safetyMs страница показывается при любом сбое
  };
  const C = Object.assign({}, DEF, window.CONFIG.loader), X = window.CONTENT.loader;
  const KEY = 'margo.loader.day';
  const html = document.documentElement;
  const T0 = performance.now();
  const d = new Date();
  const today = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  if (C.oncePerDay) try { seen = localStorage.getItem(KEY) === today; } catch (e) { /* file:// без хранилища: покажем */ }

  // шрифты просим сразу: стили выше уже разобраны, кадры MARGO ждут их (hero.js)
  // шрифты берутся из токенов (tokens.css: --font, --font-hud, --font-pixel): сменили шрифт там — загрузка ждёт уже новый
  const tokFont = n => getComputedStyle(html).getPropertyValue(n).trim() || 'sans-serif';
  const FONTS = C.fonts === 'auto' ? ['500 60px ' + tokFont('--font'), '600 11px ' + tokFont('--font-hud'), '400 18px ' + tokFont('--font-pixel')] : C.fonts;
  const fontOk = FONTS.map(() => false);
  const fontsReady = Promise.all(FONTS.map((f, i) => {
    const p = document.fonts && document.fonts.load ? document.fonts.load(f) : Promise.resolve();
    return p.then(() => { fontOk[i] = true; }, () => { fontOk[i] = true; }); // ошибка — тоже «завершено», иначе зависнем
  }));
  const fontsDone = () => fontOk.filter(Boolean).length;

  // кадры MARGO: hero.js придерживает все, кроме m_c, в data-src, пока не пришли m_c и шрифты
  const srcOf = im => im.getAttribute('src') || im.dataset.src || '';
  const imgDone = im => !!im.getAttribute('src') && im.complete; // ошибка тоже «завершено»
  const imgsAll = () => [...document.querySelectorAll('.margo-frames img')];
  const centerImg = () => imgsAll().find(im => /m_c\.webp$/.test(srcOf(im)));

  const L = window.Loader = {
    active: false, done: Promise.resolve(), fontsReady,
    fontsOk: () => fontsDone() === FONTS.length,
    centerImg, imgDone
  };
  if (!C.on || seen) {
    document.addEventListener('DOMContentLoaded', () => { const el = document.getElementById('loader'); if (el) el.remove(); });
    return;
  }

  html.classList.add('is-loading');
  if (reduced) html.classList.add('is-loading-calm');
  L.active = true;
  let finish;
  L.done = new Promise(r => { finish = r; });

  // общий конец: снять загрузку, вернуть прокрутку, отпустить hero.js. Вызывается один раз — из хода, пропуска или страховки.
  let ended = false, job = null, root = null, mcRef = null, realRef = () => 1;
  const tNow = () => performance.now();
  function end(how) {
    if (ended) return;
    ended = true;
    clearTimeout(safety);
    off();
    if (job) job.stop();
    html.classList.remove('is-loading', 'is-loading-calm', 'is-revealing');
    const el = root || document.getElementById('loader');
    if (el) el.remove();
    try { localStorage.setItem(KEY, today); } catch (e) { /* без хранилища — покажем и в следующий раз */ }
    L.active = false;
    L.timing = { total: Math.round(tNow() - T0), loaded: realRef(), center: !mcRef || imgDone(mcRef), how };
    finish();
  }
  // страховка по таймеру: ошибка в коде загрузки или кадров не держит страницу закрытой
  const safety = setTimeout(() => end('safety'), (reduced ? C.reducedMs : C.hardMs) + C.safetyMs);

  // пропуск: до DOMContentLoaded запоминаем, после — сразу быстрый выход
  let skipAt = 0, quick = null, swallowUntil = 0;
  const KEYS = { Escape: 1, Esc: 1, ' ': 1, Spacebar: 1, Enter: 1 };
  function skip(e) {
    if (ended) return;
    if (e.type === 'keydown') {
      if (e.key === 'Tab') { /* фокус идёт своим ходом, загрузка уходит */ }
      else if (KEYS[e.key]) e.preventDefault(); // пробел и Enter не листают и не жмут то, что под загрузкой
      else return;
    } else {
      swallowUntil = tNow() + 700; // клик после касания / отпускания мыши не должен попасть в ссылку под загрузкой
    }
    if (skipAt) return;
    skipAt = tNow();
    if (quick) quick();
  }
  function swallow(e) { if (tNow() < swallowUntil) { e.preventDefault(); e.stopPropagation(); } }
  function off() {
    removeEventListener('keydown', skip, true);
    removeEventListener('pointerdown', skip, true);
    removeEventListener('touchstart', skip, true);
    setTimeout(() => removeEventListener('click', swallow, true), 800);
  }
  if (C.skip) {
    addEventListener('keydown', skip, true);
    addEventListener('pointerdown', skip, true);
    addEventListener('touchstart', skip, { capture: true, passive: true });
    addEventListener('click', swallow, true);
  }

  // бюджет, мс от начала разбора страницы
  const TOTAL_MIN = C.minMs, TOTAL_SOFT = C.softMs, TOTAL_HARD = C.hardMs;
  const TYPE_MS = C.typeMs, LINE_GAP = C.lineGapMs; // печать строк лога: мс на знак, пауза между строками

  document.addEventListener('DOMContentLoaded', () => { try { run(); } catch (e) { end('error'); throw e; } });

  function run() {
    root = document.getElementById('loader');
    if (!root) { end('error'); return; }
    const logEl = [...document.querySelectorAll('#ldLog span')];
    const num = document.getElementById('ldNum');
    const bar = document.getElementById('ldBar');
    const barBox = bar.parentElement;
    const line = document.getElementById('ldLine');
    const noiseCv = document.getElementById('ldNoise');
    const CUT = T.t1, OPEN = T.t2;                    // 160 + 420 мс
    const A_MIN = TOTAL_MIN - CUT - OPEN;             // 320 мс
    const A_SOFT = TOTAL_SOFT - CUT - OPEN;           // 1220 мс
    const A_HARD = TOTAL_HARD - CUT - OPEN;           // 2920 мс

    const imgs = imgsAll();
    const mc = mcRef = centerImg();
    const framesDone = () => imgs.filter(imgDone).length;
    const total = imgs.length + FONTS.length;
    const real = () => total ? (framesDone() + fontsDone()) / total : 1;
    const critical = () => (!mc || imgDone(mc)) && L.fontsOk();
    const pct = v => Math.floor(v * 100) + '%';
    realRef = real;

    // лог: реальные строки по событиям, печатаются по очереди; видно последние строки
    const entries = [];
    let lastFonts = -1, lastFrames = -1, linked = false;
    function push(s, now) {
      const prev = entries[entries.length - 1];
      const t0 = Math.max(now, prev ? prev.t0 + prev.s.length * TYPE_MS + LINE_GAP : now);
      entries.push({ s, t0 });
    }
    function feed(now) {
      if (!entries.length) push(X.logInit, now);
      const f = fontsDone(), n = framesDone();
      if (f !== lastFonts) { lastFonts = f; push(Blocks.fill(X.logFonts, { n: f, all: FONTS.length }), now); }
      if (n !== lastFrames) { lastFrames = n; push(Blocks.fill(X.logFrames, { n: n, all: imgs.length }), now); }
      if (!linked && critical()) { linked = true; push(X.logLink, now); }
    }
    const typed = now => { const e = entries[entries.length - 1]; return !e || now >= e.t0 + e.s.length * TYPE_MS; };
    const tWait0 = performance.now();
    const run_ = (now, waiting) => {
      // последняя строка: бегут символы, пока что-то ещё грузится
      let s = '';
      if (waiting) {
        for (let i = 0; i < 8; i++) s += T.chars[(M2.hash(i, (now / 80) | 0, 4) * T.chars.length) | 0];
        // честно: проценты стоят, пока сеть ничего не отдала, но видно, что ждём, и сколько
        if (now - tWait0 > 700) s = Blocks.fill(X.logWait, { s: ((now - tWait0) / 1000).toFixed(1) }) + ' ' + s;
      }
      return s;
    };
    function drawLog(now, waiting) {
      const rows = logEl.length - 1;
      const vis = entries.filter(e => now >= e.t0).slice(-rows);
      for (let i = 0; i < rows; i++) {
        const e = vis[i];
        const txt = e ? e.s.slice(0, Math.max(0, Math.floor((now - e.t0) / TYPE_MS))) : '';
        if (logEl[i].textContent !== txt) logEl[i].textContent = txt;
      }
      const tail = run_(now, waiting);
      if (logEl[rows].textContent !== tail) logEl[rows].textContent = tail;
    }

    // символы в щели: оседают к линии и гаснут, пока щель раскрывается
    const easeIO = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2); // близко к --ease-io
    let openP = 0;
    const noise = Glyph.Field(noiseCv, (x, y, tt, c, r) => {
      const vh = innerHeight, gap = easeIO(openP) * vh / 2;
      const band = Math.min(gap, T.cellH() * 5);     // символы только в узкой полосе у линии среза
      const dy = Math.abs(y - vh / 2);
      if (dy > band || band < 1) return 0;
      const h = M2.hash(c, r, ((tt / 90) | 0)); // не чаще ~11 смен в секунду на ячейку
      if (h < 0.62) return 0;
      const settle = 1 - dy / band;              // гуще у линии: оседают в неё
      return (0.4 + 1.2 * (h - 0.62)) * settle * Math.pow(1 - openP, 1.6) * 1.4;
    }, { change: 12 });

    // быстрый выход (пропуск): всё, что осталось, — за --t-1; щель без символов
    quick = () => {
      if (ended || root.classList.contains('is-skip')) return;
      root.classList.add('is-skip', 'is-cut', 'is-open');
      html.classList.add('is-revealing');
      setTimeout(() => end('skip'), CUT);
    };
    if (skipAt) { quick(); return; }

    // «меньше движения»: лог целиком, без печати и бегущих символов, счётчик сразу по доле; через reducedMs − t1 — растворение
    if (reduced) {
      feed(T0);
      const calm = () => {
        if (ended) return;
        const r = real();
        num.textContent = pct(r);
        bar.style.transform = 'scaleX(' + r.toFixed(3) + ')'; /* пропорции-ок: полоса прогресса */
        const vis = entries.slice(-(logEl.length - 1));
        logEl.forEach((el, i) => { const s = vis[i] ? vis[i].s : ''; if (el.textContent !== s) el.textContent = s; });
      };
      calm();
      const tick = setInterval(calm, 100);
      setTimeout(() => {
        if (ended) return;
        clearInterval(tick);
        root.classList.add('is-fade');
        html.classList.add('is-revealing');
        setTimeout(() => end('calm'), CUT);
      }, Math.max(0, C.reducedMs - CUT - (tNow() - T0)));
      quick = () => { clearInterval(tick); if (!ended && !root.classList.contains('is-fade')) { root.classList.add('is-fade'); setTimeout(() => end('skip'), CUT); } };
      return;
    }

    let shown = 0, lastT = performance.now(), phase = 'boot', phaseAt = 0;
    function set(cls) { root.classList.add(cls); }

    job = M2.loop(root, now => {
      if (ended || root.classList.contains('is-skip')) return;
      const t = now - T0, dt = now - lastT; lastT = now;
      if (phase === 'boot') {
        feed(now);
        const r = real();
        // счётчик догоняет реальную долю, но никогда её не обгоняет
        shown = Math.min(r, shown + dt / Math.max(260, A_MIN * 0.9)); // плавно: к 100 % ближе к концу минимальной загрузки
        num.textContent = pct(shown);
        bar.style.transform = 'scaleX(' + shown.toFixed(3) + ')'; /* пропорции-ок: полоса прогресса */
        drawLog(now, r < 1);
        const go = (shown >= 1 && t >= A_MIN) || (t >= A_SOFT && critical()) || t >= A_HARD;
        if (go) {
          phase = 'cut'; phaseAt = now;
          // полоса становится линией среза: та же длина и место, дальше вытягивается на весь экран
          const br = barBox.getBoundingClientRect(), vw = innerWidth || 1;
          line.style.transformOrigin = br.left + 'px 50%';
          line.style.transform = 'scaleX(' + (br.width * shown / vw).toFixed(4) + ')'; /* пропорции-ок: линия среза */
          void line.offsetWidth;
          set('is-cut');
          line.style.transform = 'scaleX(1)'; /* пропорции-ок: линия среза */
          drawLog(now, false);
        }
      } else if (phase === 'cut') {
        if (now - phaseAt >= CUT) { phase = 'open'; phaseAt = now; set('is-open'); html.classList.add('is-revealing'); }
      } else if (phase === 'open') {
        openP = Math.min(1, (now - phaseAt) / OPEN);
        noise.draw(now);
        if (openP >= 1) { phase = 'done'; end('run'); }
      }
    });
  }
})();
