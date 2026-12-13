// Блок «process» — как работаем (tz/site_full.md, «Сквозное» и «4. process»; правки tz/site_r1.md Г14, Г16, В11).
// Тексты — CONTENT.process, ручки — CONFIG.process (по умолчанию — DEF ниже), вид — css/blocks/process.css.
// Компьютер: горизонтальный проход. Секция высотой «ширина дорожки + экран», внутри закреплённый экран,
// дорожка едет влево на столько же пикселей, на сколько прокрутили вниз (скорость руки).
// Рельса: верхний отрезок стоит на месте весь проход; от угла на --rail-x вправо идёт линия до спуска,
// спуск едет с дорожкой; всё левее рельсы обрезано. В конце линия втягивается в угол — снова одна вертикаль.
// Телефон (≤ mobileBelow) и «меньше движения»: обычный вертикальный список с той же линией слева.
// Иконки этапов (tz/site_r4.md п.10): вспышка кода при активации этапа; наведение — сборка в векторную иконку.
(function () {
  const DEF = {
    mobileBelow: 900, // уже этого — телефон: вертикальный список (как 900px в css/blocks/process.css)
    introVw: 0.34,    // ширина вступления с заголовком, доля экрана (не меньше, чем нужно заголовку)
    stepVw: 0.21,     // шаг между этапами по дорожке, доля экрана
    stepMin: 280,     // …и не меньше, px (и всегда не меньше ширины карточки + --s-5)
    appearAt: 0.84,   // этап появляется, когда его левый край левее этой доли экрана
    getAt: 0.6,       // «Что вы получаете» появляется, когда панель левее этой доли экрана
    // r6 п.3: свет по порядку — линия сначала спускается к углу, потом перо идёт вправо; этап загорается, когда перо дошло до его узла
    penRun: 1.5,      // перо по экрану: скорость вправо, доля скорости руки (дорожка едет влево — линия растёт на 1 + penRun)
    penAt: 0.5,       // …и правее этой доли экрана не уходит (там активный этап)
    listAt: 0.86,     // список (телефон): карточка появляется, когда её верх выше этой доли экрана
    follow: 0.24,     // догоняние прокрутки за кадр (1 — без сглаживания)
    codeDepth: 0.35,  // параллакс кода на фоне
    codeFps: 15,      // код на фоне: обновлений в секунду
    codeChange: 1.1,  // код на фоне: смен символа в секунду
    iconFps: 14,      // иконки этапов: обновлений в секунду
    iconChange: 1.6,  // иконки: смен символа в секунду
    // иконки этапов (r5 п.15): одна коробка iconBox×iconBox для всех пяти, поле iconField; холст — ячейки мелкой сетки (6×10)
    icon: [16, 10],   // холст иконки, ячеек по ширине и высоте: 96×100 px — коробка 96×96 целиком
    iconLow: [16, 9], // …на невысоком экране (ниже lowBelow): 96×90 — образ (≤ 84) влезает, карточка не выше прежнего
    iconBox: 96,      // коробка, px
    iconField: 8,     // поле внутри коробки, px: образ — в квадрате iconBox − 2×iconField
    iconFix: [1, 0.9, 0.95, 1.05, 1.05], // оптическая поправка по этапам: лупа, окно, </>, ракета, щит
    lowBelow: 820,    // высота экрана, ниже которой — мелкие иконки и карточки ближе к линии (как max-height:819px в css)
    dimIcon: 0.5,     // яркость иконки неактивного этапа (активный — 1)
    matDensity: 0.5,  // плотность символов в переходе появления (как data-mat-density)
    stagger: 240,     // строки «Что вы получаете»: задержка между появлениями, мс (по одной)
    flashMs: 900,     // вспышка иконки, когда этап становится активным (r4 п.10): длительность, мс
    flashGain: 1.4,   // …насколько ярче рабочей яркости в начале вспышки
    vecMs: 560,       // код ↔ вектор: за сколько символы гаснут или возвращаются, мс
    touchVecMs: 1500, // касание без наведения: вектор держится после активации этапа, мс
    // голова Эпикура из кода справа в «Что вы получаете» (r4 п.11): карта js/maps/epikouros.js
    bustMap: 'epikouros',
    bustVh: 0.7,      // высота головы на компьютере, доля экрана (r6 п.4: крупнее — больше ячеек, лицо читается)…
    bustMax: 660,     // …и не больше, px
    bustDy: 0,        // сдвиг по высоте от центра экрана, доля экрана (в проходе)
    bustUnder: '#request', // r6 п.4: компьютер — центр головы по x под этим пунктом меню шапки («Контакты»)…
    bustFocus: 0.41,  // доля ширины кадра, где центр черепа (по карте epikouros: 0,39–0,41); кадр шире головы из-за плеча
    bustX: 0.68,      // …а если пункта не видно — на этой доле ширины экрана
    bustPhoneVw: 0.56, // телефон: ширина головы, доля экрана (r5 п.13: не шире 56vw, справа, метка слева)…
    bustPhoneMax: 300, // …и не больше, px
    bustPad: 96,      // поле холста вокруг головы, px: туда долетают рассыпанные символы
    bustLo: 0.03,     // яркость кода: тёмные места…
    bustHi: 0.57,     // …плюс столько на светлых (максимум 0,6 — тише списка слева)
    bustGamma: 1.2,   // кривая яркости карты: больше 1 — тёмное темнее, светлое как было (лоб, нос, борода отделяются)
    bustCut: 0.05,    // ячейки карты темнее этого порога не рисуются
    // телефон (r5 п.13): своя кривая — голова мельче, без порога читается пятном; максимум тот же (0,6)
    bustLoPhone: 0.02, bustHiPhone: 0.58, bustGammaPhone: 2.4, bustCutPhone: 0.22,
    bustAvg: 2, bustAvgPhone: 3, // яркость ячейки — среднее по стольким точкам на сторону (1 — одна точка в центре)
    bustSharp: 2, bustSharpPhone: 0, // r6 п.4: местный контраст карты (0 — выкл.)…
    bustSharpR: 3,    // …по соседям в стольких ячейках вокруг
    bustFps: 12,      // код в покое: обновлений в секунду (пока символы летят — каждый кадр)
    bustChange: 0.9,  // смен символа в секунду
    // рассыпание под мышью — подход кода MARGO в кейсе (case.js), толчок сильнее: голова тише и крупнее, разлёт должен читаться
    scatterR: 64, scatterPush: 240, scatterDrift: 120, scatterSwirl: 160, scatterMaxV: 700,
    springK: 46, springDamp: 7, // возврат за ~1–1,2 с
    scatterCells: 3,  // r5 п.10: символ уходит от дома не дальше стольких ячеек; на лету стоит в ближайшей ячейке, одна ячейка — один символ
    heatMs: 1200,     // сдвинутый символ чуть ярче, пока гаснет за это время
    // сноска «Кто это?» (п.11а): точка отвода на голове (доли ширины и высоты), раскрытие
    // r5 п.13: на компьютере высоту метки ставит строка whoRow списка (метка точно на её линии), x — край головы на этой
    // высоте (по карте); whoAt — запасной вариант, если строка не попала на голову
    whoAt: [0.14, 0.66],      // компьютер: у подбородка, отвод влево к метке
    whoAtPhone: [0.14, 0.62], // телефон: голова справа, метка слева от неё на этой высоте (x — край головы по карте)
    whoRow: 1,        // строка «Что вы получаете», на линии которой стоит метка (с нуля: 1 — «02»)
    whoCloseMs: 300,  // мышь ушла с метки и выноски — выноска закрывается через столько мс (r5 п.8)
    whoTypeMs: 700,   // строка проявляется через код за столько мс
    whoStagger: 120   // задержка между строками, мс
  };

  // ── чистые векторные иконки (r4 п.10): те же 5 образов, в тех же коробках, что и код (viewBox = коробка).
  // Каждой линии — pathLength=1: прорисовка штрихом (stroke-dashoffset 1 → 0), --k — очередь в прорисовке.
  // Толщину (--hair × 1,5 на экране) в единицах коробки ставит js (--pr-sw)
  const k = (i, s) => s.replace('/>', ` pathLength="1" style="--k:${i}"/>`);
  const VEC = [
    // лупа над строками
    [k(0, '<circle cx="56" cy="52" r="34"/>'), k(1, '<line x1="81" y1="77" x2="120" y2="112"/>'),
     k(2, '<line x1="38" y1="42" x2="72" y2="42"/>'), k(3, '<line x1="38" y1="53" x2="64" y2="53"/>'), k(4, '<line x1="38" y1="64" x2="68" y2="64"/>')],
    // окно-макет
    [k(0, '<rect x="10" y="10" width="124" height="100"/>'), k(1, '<line x1="10" y1="34" x2="134" y2="34"/>'),
     k(2, '<circle cx="24" cy="22" r="3"/>'), k(2, '<circle cx="36" cy="22" r="3"/>'), k(2, '<circle cx="48" cy="22" r="3"/>'),
     k(3, '<line x1="26" y1="54" x2="118" y2="54"/>'), k(4, '<line x1="26" y1="68" x2="96" y2="68"/>'), k(5, '<rect x="26" y="84" width="36" height="14"/>')],
    // </> — скобки 90°, острые: стык и концы без скругления
    [k(0, '<polyline class="sharp" points="46,22 8,60 46,98"/>'), k(1, '<polyline class="sharp" points="122,22 160,60 122,98"/>'),
     k(2, '<line class="sharp" x1="98" y1="4" x2="70" y2="116"/>')],
    // ракета по диагонали, нос вправо-вверх: та же фигура и тот же поворот, что у кода
    [`<g transform="translate(60 60) rotate(-45) scale(1.12) translate(8 0)">` +
      k(0, '<polygon points="-30,-11 8,-13 28,-8 50,0 28,8 8,13 -30,11"/>') + k(1, '<circle cx="12" cy="0" r="6"/>') +
      k(2, '<line x1="-16" y1="-13" x2="-34" y2="-28"/>') + k(2, '<line x1="-16" y1="13" x2="-34" y2="28"/>') +
      k(3, '<line x1="-48" y1="0" x2="-66" y2="0"/>') + '</g>'],
    // щит с галочкой
    [k(0, '<polygon points="72,6 120,22 118,60 72,114 26,60 24,22"/>'), k(1, '<polyline points="48,60 66,78 98,42"/>')]
  ];

  // ── образы из кода: фигуру рисуем на скрытом холсте, яркость пикселей по ячейке → карта плотности ──
  // Фигуры нарисованы в своих исходных «коробках» (SRC_BOX); r5 п.15: на экране все пять приводятся к одной коробке
  // iconBox×iconBox — по габариту нарисованного (меряем по холсту), с полем и оптической поправкой iconFix.
  // Яркость: 1 — контур (ярко), меньше — заливка и детали (тише).
  const SRC_BOX = [[144, 120], [144, 120], [168, 120], [120, 120], [144, 120]];
  let LW = 1; // толщина линий кода: при уменьшении фигуры линии худеют медленнее (иначе на сетке 6×10 тонкое пропадает)
  const line = (c, pts, w, a) => { c.globalAlpha = a ?? 1; c.lineWidth = w * LW; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const ring = (c, x, y, r, w, a) => { c.globalAlpha = a ?? 1; c.lineWidth = w * LW; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); };
  const dot = (c, x, y, r, a) => { c.globalAlpha = a ?? 1; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const shape = (c, pts, a, close) => { c.globalAlpha = a; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close !== false) c.closePath(); c.fill(); };

  const ICONS = [
    // Разбор: лупа над строками кода
    c => {
      line(c, [[30, 40], [80, 40]], 5, 0.45); line(c, [[30, 52], [70, 52]], 5, 0.45); line(c, [[30, 64], [76, 64]], 5, 0.45);
      ring(c, 56, 52, 34, 10);
      line(c, [[82, 78], [120, 112]], 16);
    },
    // Прототип: окно-макет
    c => {
      c.globalAlpha = 1; c.lineWidth = 12 * LW; c.strokeRect(10, 10, 124, 100);
      line(c, [[10, 34], [134, 34]], 7);
      dot(c, 26, 22, 5); dot(c, 42, 22, 5); dot(c, 58, 22, 5);
            line(c, [[26, 56], [118, 56]], 7, 0.7); line(c, [[26, 72], [96, 72]], 7, 0.7);
      c.globalAlpha = 1; c.fillRect(26, 86, 36, 12);
    },
    // Разработка: </> — в широкой коробке (WIDE_BOX). Скобки с углом 90° (плечо 38 по x и по y), острые: стык и концы
    // без скругления, иначе на сетке 6×10 угол оплывает в «(». Скобки ~65 % высоты, черта — во всю высоту (r3 п.6)
    c => {
      c.lineJoin = 'miter'; c.miterLimit = 4; c.lineCap = 'butt';
      line(c, [[46, 22], [8, 60], [46, 98]], 14);
      line(c, [[122, 22], [160, 60], [122, 98]], 14);
      line(c, [[98, 2], [70, 118]], 13);
    },
    // Запуск: ракета по диагонали, носом вправо-вверх (r3, решение 3) — в квадратной коробке ROCKET_BOX.
    // Рисуем вдоль оси x и поворачиваем на −45°. Корпус — яркий контур с острым носом, иллюминатор, два маленьких
    // стабилизатора; пламя — короткая черта, отделённая от сопла промежутком (слитое пламя давало «рыбий хвост»)
    c => {
      c.save(); c.translate(60, 60); c.rotate(-Math.PI / 4); c.scale(1.12, 1.12); c.translate(8, 0); // фигура по центру коробки
      const body = [[-30, -11], [8, -13], [28, -8], [50, 0], [28, 8], [8, 13], [-30, 11]];
      line(c, [...body, body[0]], 9);
      dot(c, 12, 0, 6);
      line(c, [[-16, -13], [-34, -28]], 9); line(c, [[-16, 13], [-34, 28]], 9); // стабилизаторы — короткие черты назад
      c.lineCap = 'butt';
      line(c, [[-48, 0], [-66, 0]], 10);                 // пламя: промежуток 18 от сопла — на сетке видна щель
      c.restore();
    },
    // Поддержка: щит с галочкой
    c => {
      const S = [[72, 6], [120, 22], [118, 60], [72, 114], [26, 60], [24, 22]];
      c.lineJoin = 'round'; line(c, [...S, S[0]], 9);
      line(c, [[48, 60], [66, 78], [98, 42]], 12);
    }
  ];

  // фигура → GLYPH_MAPS[name] размером cols×rows мелких ячеек (mapSampler читает её как любую карту)
  const LEVELS = 8, SS = 3; // уровней яркости; во сколько раз холст подробнее ячейки
  // габарит нарисованного в исходной коробке — по альфе холста, один раз на фигуру
  const extent = [];
  function measure(i) {
    if (extent[i]) return extent[i];
    const b = SRC_BOX[i], c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    c.canvas.width = b[0]; c.canvas.height = b[1];
    c.fillStyle = c.strokeStyle = T.ink; c.lineCap = 'round'; c.lineJoin = 'round';
    LW = 1; ICONS[i](c);
    const px = c.getImageData(0, 0, b[0], b[1]).data;
    let x0 = b[0], y0 = b[1], x1 = 0, y1 = 0;
    for (let y = 0; y < b[1]; y++) for (let x = 0; x < b[0]; x++) if (px[(y * b[0] + x) * 4 + 3] > 40) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return (extent[i] = [x0, y0, x1 + 1, y1 + 1]);
  }
  // фигура i в холсте W×H: коробка C.iconBox по центру холста, образ (сторона коробки минус поля, × поправка) — по её центру
  function fit(i, W, H, C) {
    const e = measure(i), side = (C.iconBox - 2 * C.iconField) * (C.iconFix[i] ?? 1);
    const s = side / Math.max(e[2] - e[0], e[3] - e[1]);
    return { s, x: W / 2 - s * (e[0] + e[2]) / 2, y: H / 2 - s * (e[1] + e[3]) / 2 };
  }

  function bake(name, i, grid, C) {
    const f = T.fine(), cols = grid[0], rows = grid[1], W = cols * f.cellW, H = rows * f.cellH;
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    c.canvas.width = W * SS; c.canvas.height = H * SS;
    const q = fit(i, W, H, C);
    c.setTransform(q.s * SS, 0, 0, q.s * SS, q.x * SS, q.y * SS);
    c.fillStyle = c.strokeStyle = T.ink; c.lineCap = 'round'; c.lineJoin = 'round';
    LW = 1 / Math.sqrt(q.s); ICONS[i](c); LW = 1;     // на экране толщина = исходная × √масштаба
    const px = c.getImageData(0, 0, W * SS, H * SS).data, cw = f.cellW * SS, chh = f.cellH * SS;
    const lines = [];
    for (let r = 0; r < rows; r++) {
      let s = '';
      for (let q = 0; q < cols; q++) {
        let sum = 0;
        for (let y = r * chh; y < (r + 1) * chh; y++) for (let x = q * cw; x < (q + 1) * cw; x++) sum += px[(y * W * SS + x) * 4 + 3];
        const v = sum / (cw * chh * 255);                        // доля закрашенного в ячейке
        s += v < 0.18 ? 0 : Math.max(1, Math.min(LEVELS - 1, Math.round(Math.min(1, v * 1.3) * (LEVELS - 1))));
      }
      lines.push(s);
    }
    window.GLYPH_MAPS = window.GLYPH_MAPS || {};
    GLYPH_MAPS[name] = { cols, rows, aspect: f.cellW / f.cellH, mode: 'density', levels: LEVELS, data: lines.join('\n') };
  }

  const pad2 = n => String(n).padStart(2, '0');

  Blocks.define('process', {
    html: X => {
      const n = X.steps.length;
      // цифра этапа стоит в пустой половине напротив карточки — в промежутке между соседями
      const steps = X.steps.map((s, i) => `
        <li class="pr-step ${i % 2 ? 'is-up' : 'is-down'}">
          <i class="pr-node" aria-hidden="true"></i><i class="pr-lead" aria-hidden="true"></i>
          <span class="pr-num" aria-hidden="true">${pad2(i + 1)}</span>
          <article class="pr-card glass cut">
            <div class="pr-card-top"><span class="pr-ico-box" aria-hidden="true"><canvas class="pr-ico"></canvas><svg class="pr-vec" focusable="false"><g>${VEC[i] ? VEC[i].join('') : ''}</g></svg></span><span class="hud">${pad2(i + 1)} / ${pad2(n)}</span></div>
            <h3 class="t-h3">${Blocks.rich(s[0])}</h3>
            <p class="pr-text">${Blocks.rich(s[1])}</p>
          </article>
        </li>`).join('');
      // «Что вы получаете» — HUD-список на рельсе: номер, подпись, тонкий отвод от рельсы к строке (.pr-item::before).
      // Номер «01 —» — только для глаз (aria-hidden): порядок программе чтения даёт сам <ol> (role="list" — Safari без list-style теряет список), иначе читалось «01Работающий» (аа4)
      const get = X.get.map((g, i) => `<li class="pr-item"><span class="hud pr-item-n" aria-hidden="true">${pad2(i + 1)} —</span> <span class="pr-item-t">${Blocks.rich(g)}</span></li>`).join('');
      return `<section class="b-process" id="process" aria-label="${Blocks.esc(Blocks.plain(X.label))}">
  <div class="pr-pin">
    <div class="pr-haze lit" aria-hidden="true"></div>
    <div class="grid-lines" aria-hidden="true"><div>${'<span></span>'.repeat(12)}</div></div>
    <canvas class="pr-code" aria-hidden="true"></canvas>
    <i class="pr-probe" aria-hidden="true"></i>
    <i class="rail-v" aria-hidden="true"></i>
    <div class="pr-view">
      <div class="pr-track">
        <p class="hud rail-mark">${Blocks.rich(X.mark)}</p>
        <i class="pr-line" aria-hidden="true"></i>
        <i class="pr-drop" aria-hidden="true"></i>
        <h2 class="t-h2 pr-head">${Blocks.rich(X.title)}</h2>
        <ol class="pr-steps">${steps}</ol>
        <div class="pr-get">
          <div class="pr-get-in">
            <h3 class="t-h2 pr-get-title">${Blocks.rich(X.getTitle)}</h3>
            <div class="pr-get-list">
              <ol class="pr-items" role="list">${get}</ol>
              <a class="btn btn-request" href="#request"><span class="pilot"></span><span data-label>${Blocks.rich(X.button)}</span></a>
            </div>
            ${X.who ? `<div class="pr-bust">
              <canvas class="pr-bust-cv" aria-hidden="true"></canvas>
              <div class="pr-who">
                <i class="pr-who-lead" aria-hidden="true"><i class="pr-who-dot"></i></i>
                <button class="hud pr-who-btn" type="button" aria-expanded="false" aria-controls="prWho">${Blocks.rich(X.who)} <span aria-hidden="true">+</span></button>
                <div class="frame cut pr-who-card" id="prWho" hidden>${(X.whoLines || []).map((s, i) =>
                  `<p class="pr-who-l pr-who-l${i}${i === 0 || i === 3 ? ' hud' : ''}"><span class="pr-who-t">${Blocks.rich(s)}</span><span class="pr-who-fx" aria-hidden="true"></span></p>`).join('')}</div>
              </div>
            </div>` : ''}
          </div>
        </div>
      </div>
    </div>
    <div class="pr-hud hud" aria-hidden="true"><span class="pr-hud-n">01 / ${pad2(n)}</span><i class="pr-bar"><i></i></i></div>
  </div>
</section>`;
    },

    mount(host, X, C) {
      C = Object.assign({}, DEF, C);
      const $ = s => host.querySelector(s), $$ = s => [...host.querySelectorAll(s)];
      const sec = $('.b-process'), pin = $('.pr-pin'), view = $('.pr-view'), track = $('.pr-track'), probe = $('.pr-probe');
      const head = $('.pr-head'), line = $('.pr-line'), drop = $('.pr-drop'), getBox = $('.pr-get');
      const steps = $$('.pr-step'), cards = $$('.pr-card'), icos = $$('.pr-ico'), nums = $$('.pr-num');
      const items = $$('.pr-item'), list = $('.pr-items'), rail = $('.rail-v');
      const hudN = $('.pr-hud-n'), hudBar = $('.pr-bar i'), codeCv = $('.pr-code'), btn = $('.btn-request');
      const N = steps.length;
      const tok = n => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0;
      const phone = matchMedia(`(max-width: ${C.mobileBelow}px)`);
      const mouse = matchMedia('(hover: hover) and (pointer: fine)');

      const fine = T.fine();
      let low = innerHeight < C.lowBelow;
      const iconGrid = () => (low ? C.iconLow : C.icon);   // r5 п.15: у всех пяти одна коробка и один холст
      function bakeAll() {
        ICONS.forEach((fn, i) => bake('procStep' + i, i, iconGrid(), C));
      }
      bakeAll();

      // ── код из символов: иконки этапов ──
      // до появления пусто; при появлении символы вспыхивают по одному и оседают в образ; потом тихо мерцают.
      // gain — яркость (активный этап ярче), догоняет цель плавно.
      // flash — время начала вспышки (этап стал активным); vp — переход в вектор: 0 — код, 1 — чистая иконка
      // (символы гаснут вразнобой, каждый перед уходом коротко вспыхивает; обратно — в обратном порядке)
      function codeImage(cv, svg, idx, grid, seed) {
        const st = { t0: null, cv, gain: C.dimIcon, aim: C.dimIcon, flash: -1e9, vp: 0, vec: 0 }, name = 'procStep' + idx, g0 = svg.firstElementChild;
        st.size = g => {
          const w = g[0] * fine.cellW, h = g[1] * fine.cellH, q = fit(idx, w, h, C);
          cv.style.width = w + 'px'; cv.style.height = h + 'px';
          st.samp = Glyph.mapSampler(name, { x: 0, y: 0, w, h });
          // вектор — в том же холсте, тем же масштабом и сдвигом, что код; линия на экране --hair × 1,5
          svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
          if (g0) g0.setAttribute('transform', `translate(${q.x.toFixed(2)} ${q.y.toFixed(2)}) scale(${q.s.toFixed(4)})`);
          svg.style.setProperty('--pr-sw', (tok('--hair') * 1.5 / q.s).toFixed(3));
        };
        st.size(grid);
        st.field = Glyph.Field(cv, (x, y, t, c, r) => {
          const v = st.samp(x, y), now = performance.now();
          if (v <= 0) {
            // вспышка: вокруг образа на миг загорается ореол из символов (контур и так на полной яркости — ярче
            // ему некуда, поэтому вспышку видно по ореолу и подъёму заливки)
            const f = (now - st.flash) / C.flashMs;
            if (M2.reduced || st.vp > 0 || !(f >= 0 && f < 0.6)) return 0;
            const cw = fine.cellW, ch = fine.cellH;
            if (st.samp(x - cw, y) + st.samp(x + cw, y) + st.samp(x, y - ch) + st.samp(x, y + ch) <= 0) return 0;
            return (1 - f / 0.6) * (0.35 + 0.4 * M2.hash(c, r, seed + 5));
          }
          const base = 0.16 + v * 0.84;
          if (M2.reduced) return base * st.gain;           // «меньше движения»: неподвижный кадр, текущий этап ярче
          if (st.t0 == null) return 0;
          const p = (now - st.t0) / (T.t3 * 1.3), hs = M2.hash(c, r, seed), d = hs * 0.55;
          if (p < d) return 0;
          if (p < d + 0.3) return (0.55 + 0.45 * Math.abs(Math.sin(p * 30 + hs * 9))) * st.gain;
          if (st.vp > 0) {                                 // код ↔ вектор: ячейка уходит на своём пороге
            const g = 0.12 + M2.hash(c, r, seed + 17) * 0.72;
            if (st.vp >= g) return 0;
            if (st.vp > g - 0.14) return 0.7 + 0.3 * Math.abs(Math.sin(now * 0.03 + hs * 9));
          }
          let lv = base * st.gain * (0.86 + 0.14 * Math.sin(t * 0.0016 + hs * 6.3));
          const f = (now - st.flash) / C.flashMs;          // вспышка: резко ярче, затем спад к рабочей яркости
          if (f >= 0 && f < 1) {
            const e = (1 - f) * (1 - f), sweep = Math.max(0, 1 - Math.abs(x / cv.clientWidth - f * 1.6) * 3);
            lv = lv * (1 + C.flashGain * e) + 0.3 * e + 0.35 * sweep * (1 - f);
          }
          return lv;
        }, Object.assign({ change: C.iconChange, fps: C.iconFps }, fine));
        return st;
      }
      const vecs = $$('.pr-vec');
      const icoSt = icos.map((cv, i) => codeImage(cv, vecs[i], i, iconGrid(), 40 + i));

      // ── переход появления системы; символы внутри предмета: предмет едет с дорожкой, символы — с ним ──
      function materialize(el, done) { Mat.play(el, done, { inside: true, density: C.matDensity }); }
      const shown = new Array(N).fill(false), shownGet = new Array(items.length).fill(false);
      let getOn = false;
      function showStep(i) {
        if (shown[i]) return; shown[i] = true;
        steps[i].classList.add('is-on');                 // пунктир дорисовывается к этапу
        icoSt[i].t0 = performance.now() + (M2.reduced ? 0 : T.t2);
        materialize(cards[i]);
        if (i === act) flash(i);                         // r5 п.15: этап стал активным раньше, чем показался (01 на компьютере)
      }
      function showItem(i, delay) {
        if (shownGet[i]) return; shownGet[i] = true;
        setTimeout(() => materialize(items[i]), delay || 0);
      }
      function showGet() {
        if (getOn) return; getOn = true;
        items.forEach((_, i) => showItem(i, i * C.stagger));
        if (bust) bust.show(M2.reduced ? 0 : items.length * C.stagger);   // голова собирается из кода после списка
      }

      // активный этап: ярче остальных (класс + яркость иконки)
      // r4 п.10: этап стал активным — его иконка из кода вспыхивает; на касании без наведения после вспышки
      // иконка на touchVecMs собирается в вектор и снова уходит в код.
      // r5 п.5: «меньше движения» — этап тоже становится текущим по прокрутке, без вспышки; без мыши вектор
      // держится, пока этап текущий (смена мгновенная)
      let act = null;                                     // null — ещё не считали: первый вызов (и -1) применится
      function setActive(i) {
        if (i === act) return;
        if (act != null && act >= 0 && !M2.reduced) {                // прежний этап: отложенная вспышка ещё не началась — не нужна
          const st = icoSt[act]; if (st.flash > performance.now()) { st.flash = -1e9; clearTimeout(touchT[act]); }
        }
        act = i;
        steps.forEach((li, k) => li.classList.toggle('is-act', k === i));
        icoSt.forEach((st, k) => { st.aim = k === i ? 1 : C.dimIcon; });
        if (M2.reduced) {
          icoSt.forEach(st => { st.gain = st.aim; });
          if (!mouse.matches) steps.forEach((_, k) => setVec(k, 'act', k === i));
          icoSt.forEach(st => st.field.draw(0));
          return;
        }
        if (i >= 0 && shown[i]) flash(i);
      }
      // вспышка этапа i: сразу или, если иконка ещё собирается из символов, — как только соберётся
      function flash(i) {
        const st = icoSt[i], now = performance.now();
        st.flash = Math.max(now, st.t0 + T.t3 * 1.3 * 0.85);   // 0,85 — конец появления в codeImage (d ≤ 0,55 + 0,3)
        if (!mouse.matches) {
          clearTimeout(touchT[i]);
          touchT[i] = setTimeout(() => {
            setVec(i, 'touch', true);
            touchT[i] = setTimeout(() => setVec(i, 'touch', false), C.touchVecMs);
          }, st.flash - now + C.flashMs * 0.5);
        }
      }

      // ── код ↔ чистая векторная иконка: наведение мышью на карточку (или касание — выше) ──
      const vecBy = steps.map(() => ({ hover: false, touch: false, act: false })), touchT = [];
      function setVec(i, why, on) {
        vecBy[i][why] = on;
        const v = vecBy[i].hover || vecBy[i].touch || vecBy[i].act;
        steps[i].classList.toggle('is-vec', v);
        icoSt[i].vec = v ? 1 : 0;
        if (M2.reduced) icoSt[i].vp = icoSt[i].vec;      // «меньше движения»: мгновенная смена (код прячет css)
      }
      cards.forEach((el, i) => {
        el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && shown[i]) setVec(i, 'hover', true); });
        el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') setVec(i, 'hover', false); });
      });
      let lastT = 0;
      function stepVec(t) {                              // vp догоняет vec равномерно за vecMs
        const dt = Math.min(100, Math.max(0, t - lastT)); lastT = t;
        icoSt.forEach(st => { if (st.vp !== st.vec) st.vp = st.vec > st.vp ? Math.min(1, st.vp + dt / C.vecMs) : Math.max(0, st.vp - dt / C.vecMs); });
      }

      // ── «Что вы получаете», справа: голова Эпикура из кода (tz/site_r4.md п.11) и сноска «Кто это?» (п.11а) ──
      const bust = $('.pr-bust') ? Bust($('.pr-bust')) : null;
      function Bust(box) {
        const cv = box.querySelector('.pr-bust-cv'), who = box.querySelector('.pr-who'), wbtn = box.querySelector('.pr-who-btn');
        const card = box.querySelector('.pr-who-card'), lines = [...card.querySelectorAll('.pr-who-l')];
        const m = (window.GLYPH_MAPS || {})[C.bustMap];
        const ar = m ? m.cols * m.aspect / m.rows : 0.69;  // ширина/высота картинки
        const cw = fine.cellW, chh = fine.cellH, R = C.scatterR;
        let pad = C.bustPad;
        let W = 0, H = 0, samp = () => 0, t0 = null, last = -1e9, side = false;
        let tone = { lo: C.bustLo, hi: C.bustHi, gamma: C.bustGamma, cut: C.bustCut };

        // раскладка: компьютер — справа, по центру экрана (в проходе) или у верха панели (список); телефон — под списком
        function place(horizNow, vwNow, vhNow) {
          side = !phone.matches;
          tone = side ? { lo: C.bustLo, hi: C.bustHi, gamma: C.bustGamma, cut: C.bustCut }
            : { lo: C.bustLoPhone, hi: C.bustHiPhone, gamma: C.bustGammaPhone, cut: C.bustCutPhone };
          H = side ? Math.min(C.bustMax, C.bustVh * vhNow) : Math.min(C.bustPhoneMax, C.bustPhoneVw * vwNow) / ar;
          W = Math.round(H * ar); H = Math.round(H);
          pad = horizNow ? C.bustPad : 0;                  // поле под разлёт — только в проходе (экран обрезан, вбок не вылезет)
          box.style.setProperty('--bw', W + 'px'); box.style.setProperty('--bh', H + 'px');
          box.style.top = horizNow ? Math.round((vhNow - H) / 2 + C.bustDy * vhNow) + 'px' : '';
          // r6 п.4: компьютер — центр головы под пунктом меню bustUnder (в проходе — в конце дорожки, где панель стоит)
          if (side) {
            const inEl = box.parentElement, a = document.querySelector(`.top-nav a[href="${C.bustUnder}"]`);
            const ar_ = a && a.getBoundingClientRect(), cx = ar_ && ar_.width > 0 ? (ar_.left + ar_.right) / 2 : C.bustX * vwNow;
            const inLeft = horizNow ? inEl.offsetLeft : inEl.getBoundingClientRect().left;
            const x = Math.min(inEl.clientWidth - W, Math.round(cx - inLeft - W * C.bustFocus)); // под пунктом — центр массы головы, не центр кадра (плечо справа)
            box.style.left = x + 'px'; box.style.right = 'auto';
          } else { box.style.left = ''; box.style.right = ''; }
          box.style.setProperty('--pr-pad', pad + 'px');
          // список на компьютере без прохода: панель не ниже головы
          box.parentElement.style.minHeight = side && !horizNow ? H + 'px' : '';
          samp = Glyph.mapSampler(C.bustMap, { x: pad, y: pad, w: W, h: H });
          bakeVals();
          placeWho();
          last = -1e9;
          if (M2.reduced && t0 != null) draw(0);
        }

        // значения карты по ячейкам холста — один раз на раскладку. Телефон (r5 п.13): ячейка — среднее по avg×avg точкам
        // внутри неё (голова мельче карты; без усреднения мелкие пятна карты дают шум, и лицо читается пятном)
        let vals = new Float32Array(0), vc = 0, vr = 0;
        function bakeVals() {
          const k = Math.max(1, side ? C.bustAvg : C.bustAvgPhone);
          vc = Math.ceil((W + 2 * pad) / cw); vr = Math.ceil((H + 2 * pad) / chh); vals = new Float32Array(vc * vr);
          for (let r = 0; r < vr; r++) for (let c = 0; c < vc; c++) {
            let sum = 0;
            for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) sum += samp(c * cw + (i + 0.5) * cw / k, r * chh + (j + 0.5) * chh / k);
            vals[r * vc + c] = sum / (k * k);
          }
          // r6 п.4: местный контраст (нерезкая маска): ячейка отходит от среднего по соседям — лоб, нос, глаз и борода
          // отделяются друг от друга, а не сливаются в ровное пятно. Пустые ячейки (фон) остаются пустыми
          const sh = side ? C.bustSharp : C.bustSharpPhone, sr = C.bustSharpR;
          if (sh > 0 && sr > 0) {
            const src = vals.slice();
            for (let r = 0; r < vr; r++) for (let c = 0; c < vc; c++) {
              const v = src[r * vc + c];
              if (v <= 0) continue;
              let s = 0, n = 0;
              for (let j = -sr; j <= sr; j++) for (let i = -sr; i <= sr; i++) {
                const cc = c + i, rr = r + j;
                if (cc < 0 || rr < 0 || cc >= vc || rr >= vr) continue;
                s += src[rr * vc + cc]; n++;
              }
              vals[r * vc + c] = Math.max(0.001, Math.min(1, v + sh * (v - s / n)));
            }
          }
        }
        const val = (c, r) => (c < 0 || r < 0 || c >= vc || r >= vr ? 0 : vals[r * vc + c]);

        // r5 п.13: метка «Кто это?» — по высоте точно на линии строки whoRow (компьютер) или на whoAtPhone (телефон),
        // по x — у левого края головы на этой высоте: точка отвода всегда на голове, а не в пустоте
        const textBox = el => { const rg = document.createRange(); rg.selectNodeContents(el); return rg.getBoundingClientRect(); };
        const mid = r => (r.top + r.bottom) / 2;
        function placeWho() {
          const at = side ? C.whoAt : C.whoAtPhone;
          let wy = at[1] * H;
          const row = side && items[C.whoRow] && items[C.whoRow].querySelector('.pr-item-n');
          if (row) {
            const y = mid(textBox(row)) - box.getBoundingClientRect().top;
            if (y > H * 0.3 && y < H * 0.92) wy = y;     // строка не на голове — остаётся запасная высота
          }
          // край головы: первая слева ячейка карты ярче порога на этой высоте (смотрим полосу ±1 ячейка)
          let wx = at[0] * W;
          for (let x = cw / 2; x < W * 0.6; x += cw) {
            if (Math.max(samp(pad + x, pad + wy - chh), samp(pad + x, pad + wy), samp(pad + x, pad + wy + chh)) > 0.25) { wx = x + cw; break; }
          }
          box.style.setProperty('--who-x', Math.round(wx) + 'px');
          box.style.setProperty('--who-y', Math.round(wy) + 'px');
          if (row) {                                      // поправка: середина текста метки = середина номера строки (один шрифт HUD)
            const d = mid(textBox(row)) - mid(textBox(wbtn));
            if (Math.abs(d) > 0.25) box.style.setProperty('--who-y', Math.round(wy + d) + 'px');
          }
          // телефон: выноска раскрывается от левого поля колонки, а не от метки (иначе уходит за левый край)
          box.style.setProperty('--who-cl', side ? '' : Math.round(box.parentElement.getBoundingClientRect().left - who.getBoundingClientRect().left) + 'px');
        }

        // рассыпание под мышью — тот же подход, что у кода MARGO в кейсе (case.js, xrPhys): толчок от курсора, снос по ходу
        // мыши, завихрение, пружина назад; жёсткость и затухание — возврат за ~1–1,2 с
        const parts = new Map();
        let mx = -1e4, my = -1e4, pmx = null, pmy = null, mIn = false;
        function phys(dt) {
          const s = Math.min(0.05, dt / 1000);
          if (mIn && pmx != null && s > 0) {
            const ddx = mx - pmx, ddy = my - pmy, dl = Math.hypot(ddx, ddy), sp = dl / s;
            if (sp > 40) {
              const ux = ddx / dl, uy = ddy / dl, gain = M2.clamp(sp / 700) * s * 60;
              const c0 = Math.floor((mx - R) / cw), c1 = Math.ceil((mx + R) / cw), r0 = Math.floor((my - R) / chh), r1 = Math.ceil((my + R) / chh);
              for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
                const key = c * 8192 + r;
                let p = parts.get(key);
                if (!p && val(c, r) <= tone.cut) continue;   // пустые ячейки не летают
                const X_ = c * cw + cw / 2 + (p ? p.dx : 0), Y_ = r * chh + chh / 2 + (p ? p.dy : 0);
                const ex = X_ - mx, ey = Y_ - my, d = Math.hypot(ex, ey);
                if (d >= R) continue;
                const f = (1 - d / R) * (1 - d / R);
                if (!p) { p = { c, r, dx: 0, dy: 0, vx: 0, vy: 0, heat: 0 }; parts.set(key, p); }
                const rx = d > 0.5 ? ex / d : ux, ry = d > 0.5 ? ey / d : uy;
                const sd = (ex * uy - ey * ux) >= 0 ? 1 : -1;
                p.vx += f * gain * (rx * C.scatterPush + ux * C.scatterDrift - sd * uy * C.scatterSwirl);
                p.vy += f * gain * (ry * C.scatterPush + uy * C.scatterDrift + sd * ux * C.scatterSwirl);
                const vv = Math.hypot(p.vx, p.vy);
                if (vv > C.scatterMaxV) { p.vx *= C.scatterMaxV / vv; p.vy *= C.scatterMaxV / vv; }
                p.heat = Math.max(p.heat, Math.min(1, f * 2.5));
              }
            }
          }
          pmx = mIn ? mx : null; pmy = mIn ? my : null;
          parts.forEach((p, key) => {
            p.vx += (-C.springK * p.dx - C.springDamp * p.vx) * s;
            p.vy += (-C.springK * p.dy - C.springDamp * p.vy) * s;
            p.dx += p.vx * s; p.dy += p.vy * s;
            const e = Math.hypot(p.dx / cw, p.dy / chh);  // r5 п.10: не дальше scatterCells ячеек от дома
            if (e > C.scatterCells) { const q = C.scatterCells / e; p.dx *= q; p.dy *= q; p.vx *= q; p.vy *= q; }
            p.heat = Math.max(0, p.heat - dt / C.heatMs);
            if (p.heat <= 0 && Math.abs(p.dx) + Math.abs(p.dy) < 0.6 && Math.abs(p.vx) + Math.abs(p.vy) < 6) parts.delete(key);
          });
        }
        addEventListener('pointermove', e => {
          if (e.pointerType !== 'mouse' || M2.reduced || t0 == null) return;
          const b = cv.getBoundingClientRect();
          mx = e.clientX - b.left; my = e.clientY - b.top;
          mIn = mx > -R && my > -R && mx < b.width + R && my < b.height + R;
        }, { passive: true });
        document.addEventListener('pointerleave', () => { mIn = false; });

        // кадр: символы по сетке мелких ячеек; яркость — фон-образ, не выше списка слева (bustLo + bustHi ≤ 0,6)
        function draw(now) {
          const { ctx, w, h, dpr } = M2.fit(cv);
          ctx.clearRect(0, 0, w, h);
          if (t0 == null) return;
          const A = Glyph.atlas(cw, chh, fine.fs, dpr), NC = T.chars.length, LV = T.levels;
          const put = (c, r, x, y, lv) => {
            if (lv <= 0.03) return;
            const li = Math.min(LV - 1, Math.round(Math.min(1, lv) * (LV - 1)));
            const hs = M2.hash(c, r, 11);
            const ci = Math.floor(hs * NC + now * 0.001 * C.bustChange * (0.5 + hs)) % NC;
            ctx.drawImage(A.cv, ci * A.sw, li * A.sh, A.sw, A.sh, x - cw / 2, y - chh / 2, cw, chh); /* пропорции-ок: 12/20 = 6/10 (ячейка атласа × dpr 2 → ячейка в CSS, соотношение то же) */
          };
          const level = (c, r, v) => {
            const hs = M2.hash(c, r, 23);
            let lv = tone.lo + tone.hi * Math.pow(Math.max(0, (v - tone.cut) / (1 - tone.cut)), tone.gamma);
            if (M2.reduced) return lv;
            const p = (now - t0) / (T.t3 * 1.6) - hs * 0.6;   // появление: символы зажигаются вразнобой
            if (p < 0) return 0;
            if (p < 0.3) return lv * (1.2 + 0.4 * Math.abs(Math.sin(now * 0.03 + hs * 9)));
            return lv * (0.85 + 0.15 * Math.sin(now * 0.0013 + hs * 6.3));
          };
          const cols = Math.ceil(w / cw), rows = Math.ceil(h / chh);
          // r5 п.10: сдвинутые символы на лету стоят в ближайшей ячейке сетки; одна ячейка — один символ:
          // сначала летящие (занимают ячейку, символ «дома» в ней не рисуется), в занятую второй не встаёт
          const occ = parts.size ? new Set() : null;
          parts.forEach(p => {   // на лету чуть ярче, долетая домой — на своей яркости
            const v = val(p.c, p.r);
            if (v <= tone.cut) return;
            const c = p.c + Math.round(p.dx / cw), r = p.r + Math.round(p.dy / chh), key = c * 8192 + r;
            if (occ.has(key)) return;
            occ.add(key);
            put(p.c, p.r, c * cw + cw / 2, r * chh + chh / 2, level(p.c, p.r, v) * (1 + 0.35 * p.heat));
          });
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            if (occ && (parts.has(c * 8192 + r) || occ.has(c * 8192 + r))) continue;
            const X_ = c * cw + cw / 2, Y_ = r * chh + chh / 2, v = val(c, r);
            if (v <= tone.cut) continue;
            put(c, r, X_, Y_, level(c, r, v));
          }
        }
        let lastF = 0, tucked = false;
        const isle = document.querySelector('.top-in');
        function frame(t) {
          if (t0 == null || M2.reduced) return;
          const dt = Math.min(100, Math.max(0, t - lastF)); lastF = t;
          const b = cv.getBoundingClientRect();
          if (b.right < 0 || b.left > innerWidth || b.bottom < 0 || b.top > innerHeight) { parts.clear(); return; }
          // метка уходит вверх под остров шапки — прячем её (и выноску), чтобы кнопка не оказалась под меню
          const hb = isle ? isle.getBoundingClientRect().bottom : 0, tuck = wbtn.getBoundingClientRect().top < hb + tok('--s-3');
          if (tuck !== tucked) { tucked = tuck; who.classList.toggle('is-tuck', tuck); if (tuck) setOpen(false); }
          phys(dt);
          // в покое код тихо меняется (bustFps); пока символы летят — каждый кадр
          if (!parts.size && t - last < 1000 / C.bustFps - 1) return;
          last = t; draw(t);
        }
        function show(delay) {
          if (t0 != null) return;
          t0 = performance.now() + delay;
          box.classList.add('is-on');
          if (M2.reduced) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => draw(0));
        }

        // ── сноска «Кто это?»: кнопка с aria-expanded; наведение мышью, фокус с клавиатуры или касание раскрывают выноску ──
        // текст всё время в DOM; при раскрытии строки проявляются через код (видимая копия поверх, aria-hidden)
        let open = false;
        function scramble(l, delay) {
          const tEl = l.querySelector('.pr-who-t'), fx = l.querySelector('.pr-who-fx'), to = tEl.textContent, len = to.length;
          const start = performance.now() + delay, dur = C.whoTypeMs;
          l.classList.add('is-typing'); fx.textContent = '';
          (function tick() {
            if (!open) { l.classList.remove('is-typing'); return; }
            const p = (performance.now() - start) / dur;
            let s = '';
            for (let i = 0; i < len; i++) {
              const k = i / len, ch = to[i];
              s += ch === ' ' || ch === ' ' || p > k * 0.6 + 0.4 ? ch : p > k * 0.6 ? T.chars[(Math.random() * T.chars.length) | 0] : ' ';
            }
            fx.textContent = s;
            if (p < 1) requestAnimationFrame(tick); else l.classList.remove('is-typing');
          })();
        }
        function setOpen(on) {
          if (!on) clearTimeout(closeT);
          if (on === open) return; open = on;
          wbtn.setAttribute('aria-expanded', on ? 'true' : 'false');
          card.hidden = !on; who.classList.toggle('is-open', on);
          if (on && !M2.reduced) lines.forEach((l, i) => scramble(l, i * C.whoStagger));
        }
        // r5 п.8: метка, отвод и выноска — одна зона наведения (выноска — внутри .pr-who, мостик над ней — css);
        // ушла мышь — закрываем через whoCloseMs: вернулась за это время — выноска остаётся
        let closeT = 0;
        who.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; clearTimeout(closeT); setOpen(true); });
        who.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; clearTimeout(closeT); closeT = setTimeout(() => setOpen(false), C.whoCloseMs); });
        wbtn.addEventListener('focus', () => { if (wbtn.matches(':focus-visible')) setOpen(true); });
        who.addEventListener('focusout', e => { if (!who.contains(e.relatedTarget)) setOpen(false); });
        wbtn.addEventListener('click', e => { if (e.pointerType === 'mouse') return; setOpen(!open); }); // касание и клавиша: второе — сворачивает
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) setOpen(false); });

        return { el: box, place, frame, show, draw };
      }

      // ── раскладка ──
      let horiz = false, nodeX = 0, lineX = 0, vw = 0, vh = 0, end = 0, cardW = 0, xs = [], getX = 0, stops = [0], cur = 0, codeH = 0;
      function layout() {
        const lowNow = innerHeight < C.lowBelow;
        if (lowNow !== low) { low = lowNow; bakeAll(); icoSt.forEach((st, i) => st.size(iconGrid())); }
        horiz = !M2.reduced && !phone.matches;
        sec.classList.toggle('is-h', horiz);
        sec.classList.toggle('is-anim', !M2.reduced);
        nums.forEach(el => { el.style.fontSize = ''; });
        if (!horiz) {
          sec.style.height = ''; track.style.transform = '';
          view.style.removeProperty('--rail-x'); track.style.width = '';
          [line, drop, getBox].forEach(el => el.removeAttribute('style'));
          steps.forEach(li => li.style.left = '');
          // отвод строк «Что вы получаете» — от рельсы до строки: в списке рельса стоит по полю секции
          list.style.setProperty('--pr-lead', Math.max(0, Math.round(list.getBoundingClientRect().left - rail.getBoundingClientRect().left)) + 'px');
          if (bust) bust.place(false, innerWidth, innerHeight);
          return;
        }
        list.style.removeProperty('--pr-lead');            // в проходе отвод — от спуска рельсы: --s-7 (css)
        vw = pin.clientWidth; vh = pin.clientHeight;
        const railX = probe.offsetLeft, s5 = tok('--s-5'), s7 = tok('--s-7'), s8 = tok('--s-8');
        view.style.setProperty('--rail-x', railX + 'px'); // в дорожке «100 %» — её ширина: рельсу ставим числом
        const intro = Math.max(C.introVw * vw, railX + s7 + head.offsetWidth + s8);
        cardW = cards[0].offsetWidth;
        const step = Math.max(C.stepMin, C.stepVw * vw, cardW + s5); // соседние карточки не заходят друг на друга
        xs = steps.map((li, i) => { const x = Math.round(intro + i * step); li.style.left = x + 'px'; return x; });
        // спуск рельсы (getX + railX) — на --s-8 правее последней карточки: «Что вы получаете» входит сразу за ней,
        // и в конце прохода последняя карточка уже целиком за рельсой. Сцена «только список» короче (r3 п.5)
        getX = Math.round(xs[N - 1] + cardW + s8 - railX);
        end = getX;                                        // в конце спуск рельсы на своём месте слева
        track.style.width = (getX + vw) + 'px';
        getBox.style.left = getX + 'px'; getBox.style.width = vw + 'px';
        line.style.width = getX + 'px';                    // от угла до спуска; левее рельсы обрезает .pr-view
        drop.style.left = (getX + railX) + 'px';
        sec.style.height = (end + vh) + 'px';
        // цифра — в промежутке между соседними карточками своей половины: не шире промежутка за вычетом полей
        const room = 2 * step - cardW - 2 * s5;
        nums.forEach(el => { const w = el.offsetWidth; if (w > room) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * room / w).toFixed(1) + 'px'; });
        // остановки для стрелок: каждый этап по центру экрана, затем конец
        const cl = v => Math.max(0, Math.min(end, Math.round(v)));
        stops = [...new Set([0, ...xs.map(x => cl(x + cardW / 2 - vw / 2)), end])].sort((a, b) => a - b);
        codeH = codeCv.clientHeight;
        lineX = railX;
        nodeX = tok('--s-6');                             // узел этапа — на --s-6 от левого края этапа (css .is-h .pr-node)
        if (bust) bust.place(true, vw, vh);
      }

      // ── код на фоне: тихая полоса вдоль центральной линии, едет медленнее дорожки ──
      const codeField = Glyph.Field(codeCv, (x, y, t) => {
        const band = 1 - Math.abs(y - codeH / 2) / (codeH * 0.42);
        if (band <= 0) return 0;
        const n = Glyph.noise(x, y, t);
        return n > 0.6 ? (n - 0.6) * 1.7 * band : 0;
      }, { change: C.codeChange, fps: C.codeFps, shiftX: () => cur * C.codeDepth });

      const ease = st => { st.gain += (st.aim - st.gain) * 0.12; if (Math.abs(st.aim - st.gain) < 0.01) st.gain = st.aim; };

      // ── кадр ──
      let lineFill = -1, dropFill = -1;
      const lit = new Array(N).fill(false);
      function frame(t) {
        const r = sec.getBoundingClientRect();
        stepVec(t);
        if (bust) bust.frame(t);
        if (horiz) {
          const want = -r.top, target = Math.max(0, Math.min(end, want));
          cur += (target - cur) * C.follow;
          // за пределами прохода — сразу на месте: стыки с соседними блоками без втягивания на глазах
          if (Math.abs(target - cur) < 0.5 || want <= 0 || want >= end) cur = target;
          track.style.transform = `translate3d(${-cur.toFixed(1)}px,0,0)`;
          if (r.top < vh * 0.35) {
            xs.forEach((x, i) => { if (!shown[i] && x - cur < vw * C.appearAt) showStep(i); });
            if (getX - cur < vw * C.getAt) showGet();
          }
          // r6 п.3: перо линии. Пока общая рельса не дошла до угла (середина закреплённого экрана) — горизонталь тёмная;
          // дальше перо идёт вправо от угла до penAt. Узел и иконка этапа загораются, только когда перо дошло до узла
          const pinTop = Math.min(Math.max(r.top, 0), r.bottom - vh), tip = window.Rail ? Rail.tip : vh;
          const down = tip >= pinTop + vh / 2 - 0.5;
          const pen = down ? lineX + Math.max(0, Math.min(vw * C.penAt - lineX, cur * C.penRun)) : lineX;
          let lastLit = -1;
          xs.forEach((x, i) => {
            const on = down && pen >= x + nodeX - cur;
            if (on) lastLit = i;
            if (on !== lit[i]) { lit[i] = on; steps[i].classList.toggle('is-lit', on); }
          });
          // HUD и активный этап: ближайший к центру экрана, но только из тех, до кого дошла линия
          let best = 0, bd = 1e9;
          xs.forEach((x, i) => { const d = Math.abs(x + cardW / 2 - cur - vw / 2); if (d < bd) { bd = d; best = i; } });
          setActive(getX - cur < vw * 0.5 ? -2 : lit[best] ? best : lastLit);    // на «Что вы получаете» этапы гаснут ровно
          const txt = pad2((lit[best] ? best : Math.max(0, lastLit)) + 1) + ' / ' + pad2(N);   // счётчик — за светом линии
          if (hudN.textContent !== txt) hudN.textContent = txt;
          hudBar.style.transform = `scaleX(${end ? (cur / end).toFixed(3) : 0})`; /* пропорции-ок: полоса прогресса */
          codeField.draw(t);
          icoSt.forEach((st, i) => { ease(st); const x = xs[i] - cur; if (st.t0 != null && x > -cardW && x < vw) st.field.draw(t); });
          // рельса прохода (r4): линия от угла заливается до середины экрана (там активный этап); спуск — когда линия
          // пройдена целиком, до пера общей рельсы (Rail.tip из js/rail.js), дальше его ведёт рельса блока «Команда»
          const lf = getX ? M2.clamp((pen + cur - lineX) / getX) : 1;
          const cur1 = getX + lineX - vw / 2, g = cur > cur1 && end > cur1 ? M2.clamp((cur - cur1) / (end - cur1)) : 0;
          const df = g * M2.clamp((tip - pinTop - vh / 2) / (vh / 2));
          if (lf !== lineFill) { lineFill = lf; line.style.setProperty('--pr-fill', lf.toFixed(4)); }
          if (Math.abs(df - dropFill) > 0.0005) { dropFill = df; drop.style.setProperty('--pr-fill', df.toFixed(4)); }
        } else {
          const h = innerHeight;
          cards.forEach((el, i) => { if (!shown[i] && el.getBoundingClientRect().top < h * C.listAt) showStep(i); });
          items.forEach((el, i) => { if (!shownGet[i] && el.getBoundingClientRect().top < h * C.listAt) showItem(i); });
          setActive(listActive());
          if (bust && bust.el.getBoundingClientRect().top < h * C.listAt) bust.show(0);
          icoSt.forEach(st => {
            ease(st);
            if (st.t0 == null) return;
            const b = st.cv.getBoundingClientRect();
            if (b.bottom > 0 && b.top < h) st.field.draw(t);
          });
        }
      }

      // активный этап в списке — карточка, ближайшая к середине экрана (не дальше полуэкрана)
      function listActive() {
        const h = innerHeight;
        let best = -1, bd = h * 0.5;
        cards.forEach((el, i) => { const b = el.getBoundingClientRect(), d = Math.abs((b.top + b.bottom) / 2 - h / 2); if (d < bd) { bd = d; best = i; } });
        return best;
      }

      layout();
      if (M2.reduced) {
        // r5 п.5: этап становится текущим по прокрутке и здесь (кадр не крутится — считаем на прокрутке)
        let sq = 0;
        const onScroll = () => setActive(listActive());
        addEventListener('scroll', () => { cancelAnimationFrame(sq); sq = requestAnimationFrame(onScroll); }, { passive: true });
        (document.fonts ? document.fonts.ready : Promise.resolve()).then(onScroll);
        // «меньше движения»: всё видно сразу, код — неподвижный кадр
        steps.forEach((_, i) => showStep(i)); items.forEach((_, i) => showItem(i));
        if (bust) bust.show(0);
        const still = () => icoSt.forEach(st => st.field.draw(0));
        (document.fonts ? document.fonts.ready : Promise.resolve()).then(still);
      } else {
        M2.loop(sec, frame);
      }
      let rq = 0;
      addEventListener('resize', () => {
        cancelAnimationFrame(rq);
        rq = requestAnimationFrame(() => { layout(); if (M2.reduced) icoSt.forEach(st => st.field.draw(0)); });
      });
      if (document.fonts) document.fonts.ready.then(layout); // ширина заголовка и цифр меняется со шрифтом

      // ── клавиши: пробел — как обычно (листает вниз, дорожка едет); ← → — к соседнему этапу ──
      function active() { const r = sec.getBoundingClientRect(); return r.top <= vh * 0.5 && r.bottom >= vh * 0.5; }
      document.addEventListener('keydown', e => {
        if (!horiz || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const tg = e.target;
        if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
        if (!active()) return;
        const top0 = scrollY + sec.getBoundingClientRect().top;
        const now = Math.max(0, Math.min(end, scrollY - top0));
        const to = e.key === 'ArrowRight' ? stops.find(s => s > now + 2) : [...stops].reverse().find(s => s < now - 2);
        if (to == null) return;
        e.preventDefault();
        scrollTo({ top: Math.round(top0 + to), behavior: 'smooth' });
      });

      // фокус с клавиатуры на кнопке в конце дорожки: прокрутка страницы приводит дорожку к ней
      sec.addEventListener('focusin', e => {
        if (!horiz) return;
        const tr = track.getBoundingClientRect(), er = e.target.getBoundingClientRect();
        const x = er.left - tr.left;
        const want = Math.max(0, Math.min(end, x - vw * 0.3));
        const top0 = scrollY + sec.getBoundingClientRect().top;
        if (er.left < 0 || er.right > vw) scrollTo({ top: Math.round(top0 + want) });
      });

      // кнопка заявки: подпись один раз пересобирается через символы — только при наведении мышью, на касание нет
      const lab = btn.querySelector('[data-label]');
      let busy = false;
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { lab.style.width = lab.offsetWidth + 'px'; });
      btn.addEventListener('pointerenter', e => {
        if (busy || M2.reduced || !mouse.matches || e.pointerType !== 'mouse') return; busy = true;
        const to = lab.textContent, t0 = performance.now(), len = to.length;
        (function tick() {
          const p = (performance.now() - t0) / T.t2;
          let s = '';
          for (let i = 0; i < len; i++) { const k = i / len; s += p > k * 0.6 + 0.4 || to[i] === ' ' || to[i] === '\u00a0' ? to[i] : p > k * 0.6 ? T.chars[(Math.random() * T.chars.length) | 0] : to[i]; }
          lab.textContent = s;
          if (p < 1) requestAnimationFrame(tick); else { lab.textContent = to; busy = false; }
        })();
      });

      return { layout, stops: () => stops.slice() };
    }
  });
})();
