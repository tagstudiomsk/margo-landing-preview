// Блок «case» — кейс MARGO (tz/site_full.md, «3. case»; круг правок tz/site_r1.md, Б7–Б10). Тексты — CONTENT.case, ручки — CONFIG.case (по умолчанию — DEF), вид — css/blocks/case.css.
// Закреплённая сцена: секция высотой heightVh, внутри липкий экран (.case-pin). Шкала сцены g — прокрутка в долях закреплённого хода:
//   g < 0 — подход: секция въезжает под нижнюю ленту (case.css тянет её вверх), силуэт проявляется; как только голова целиком в экране —
//           первая выноска (tz/site_r6.md, 2);
//   шаг 1 — выноски HUD дорисовываются линией к словам M·A·R·G·O строго по одной (порядок — coOrder), потом робот стоит ещё прокрутку;
//   метка «примеры, не клиенты» (.case-note) — в закреплённом слое: стоит, пока длится сцена робота, гаснет вместе с выносками на распаде;
//   шаг 2 — MARGO рассыпается в код: символы с сетки силуэта (карта margoC) летят с завихрением и собираются в HUD-панель (Mat.play);
//   шаг 3 — панель уходит вверх (телефон: уходит совсем), из её нижнего края выноски тянутся к трём карточкам разной ширины,
//           карточки собираются переходом системы (Mat.play) по одной на прокрутку, потом ссылка. В конце — одна пауза чтения.
// Рентген (компьютер, pointer: fine; tz/site_r4.md, 8–9): курсор — маленькое пятно меняющихся символов; вокруг него с мягким краем
//   код MARGO (глаза и «М» ярче); символы под мышью разлетаются со сносом и завихрением и пружиной возвращаются за ~1–1,5 с.
// Прогресс рельсы ведёт общий js/rail.js (здесь только разметка .rail-v / .rail-mark).
// «Меньше движения»: сцена не закрепляется, три состояния стоят друг под другом, всё видно сразу, без разлёта.
(function () {
  const DEF = {
    heightVh: 300, heightVhMobile: 300,            // высота секции: закреплённых прокруток = heightVh/100 − 1 (робот с выносками — на прокрутку дольше)
    mobileBelow: 900,                              // ширина «телефона» (как в css/blocks/*.css)
    stageMaxPx: 760, stageVh: 0.84, stageVw: 0.52, // размер кадра MARGO на компьютере
    stageVhMobile: 0.5, stageVwMobile: 0.94,       // и на телефоне
    liftMobile: 0.2,                               // телефон: кадр приподнят над низом экрана, доля высоты
    glow: 0.26, glowOpacity: 0.55,                  // подсветка места выноски на MARGO: размер (доля кадра) и сила
    bright: 0.55,                                  // яркость силуэта (контровой свет — тёмный кадр)
    // выноски по порядку CONTENT.case.callouts: [u, v] точки на кадре (доли), сторона, высота подписи (доля кадра) компьютер / телефон
    co: [
      [0.5, 0.755, 'L', 0.74, 0.95],    // Market — знак «М» на груди
      [0.578, 0.41, 'R', 0.36, 0.3],    // AI — правый глаз
      [0.34, 0.29, 'L', 0.24, 0.16],    // Reasoning — купол
      [0.8, 0.68, 'R', 0.66, 0.95],     // Grounded — плечо
      [0.418, 0.405, 'L', 0.46, 0.4]    // Outlook — левый глаз
    ],
    labelIn: 0.04,              // подписи слева/справа: край не дальше этой доли кадра внутрь
    coSafe: 0.8,                // все выноски (точка и подпись) не ниже этой доли высоты экрана
    approach: 0.6,              // подход: силуэт проявляется за эту долю экрана до закрепления
    approachFrom: 0.35,         // …начиная с такой яркости
    // шкала g: 0…1 — весь закреплённый ход (2 прокрутки при heightVh 300; одна прокрутка = 0,5)
    coDraw: [0.03, 0.33],       // шаг 1: выноски по одной (следующая — когда предыдущая почти дорисована); к coDraw[1] дорисованы все
    // tz/site_r6.md, 2: первая выноска — как только голова целиком в экране, ещё на подходе (до закрепления); остальные — ровным шагом до coDraw
    headV: 0.6,                 // низ головы (подбородок) на кадре m_c, доля
    coOrder: [1, 4, 2, 0, 3],   // порядок появления (индексы CONTENT.case.callouts): сначала голова — AI, Outlook, Reasoning, потом Market, Grounded
    coPad: 0.03,                // выноска (точка и подпись) включается, только когда она выше низа экрана на эту долю его высоты
    dissolve: [0.52, 0.66],     // шаг 2: робот рассыпается в код и код летит в панель (до 0,52 — робот с выносками стоит)
    codeOut: [0.62, 0.67],      // шаг 2: долетевший код гаснет, пока панель собирается
    gatherDelay: 0.4,           // разброс старта символов (доля хода распада)
    gatherSwirl: 56,            // завихрение на лету, px (наибольший изгиб пути)
    haze: 0.6,                  // дымка MARGO остаётся за панелью и карточками с такой силой
    panelAt: 0.62,              // шаг 2: HUD-панель собирается (Mat.play), когда почти весь код долетел
    lift: [0.7, 0.77],          // шаг 3: панель уходит вверх (телефон — уходит и гаснет за --t-2 вместе с выходом первой карточки)
    cardsAt: [0.75, 0.82, 0.89], // шаг 3: выноска и карточка — по одной; первая — пока панель ещё уходит; после последней — пауза чтения
    drift: 72,                  // шаг 3: панель и карточки медленно всплывают за прокруткой на столько px (не выше шапки) — сцена не стоит мёртвой
    // пауза шага 1 (от coDraw[1] до dissolve[0], tz/site_r5.md, 9): робот с выносками медленно поднимается на holdDrift px,
    // растёт до holdScale, дымка за ним (--hf) разгорается от holdHf до 1 — каждый щелчок паузы меняет кадр, длина паузы та же
    holdDrift: 24, holdScale: 1.03, holdHf: 0.6,
    wireMs: 360,                // выноска к карточке рисуется за столько мс, карточка собирается сразу за ней
    dots: [0.2, 0.5, 0.8],      // точки выносок на нижнем крае панели, доли ширины (компьютер)
    codeFps: 30, codeChange: 1.6,
    smoothMs: 110,              // сцена догоняет прокрутку плавно
    xrayR: 52,                  // радиус рентгена, px (край — плавная прозрачность, без кольца)
    xrayShift: 0.06,            // силуэт под рентгеном смещается от курсора на эту долю расстояния до центра MARGO
    xraySmoothMs: 220,          // и догоняет с такой задержкой
    xrayFps: 60,
    // под рентгеном ярче: [u, v, радиус] на кадре m_c — глаза и знак «М» на груди
    xrayFeat: [[0.417, 0.415, 0.05], [0.582, 0.415, 0.05], [0.495, 0.765, 0.1]],
    xrayGlow: 0.5,              // сила тёплого свечения (T.amber) глаз и знака под рентгеном (tz/site_r5.md, 11)
    xrayFeatCode: 0.3,          // код на глазах и знаке тише (доля): глаз остаётся глазом, а не пятном кода
    cursorFeat: 0.5,            // цифровой курсор над глазом или знаком — такая непрозрачность (свет виден сквозь код)
    cursorPx: 30,               // цифровой курсор: пятно символов такого размера
    // рассыпание под мышью (пружина): толчок от курсора, снос по ходу мыши, завихрение; жёсткость и затухание — возврат за ~1–1,5 с
    scatterPush: 160, scatterDrift: 90, scatterSwirl: 120, scatterMaxV: 600,
    springK: 46, springDamp: 7,
    scatterCells: 3,            // символ уходит от своей ячейки не дальше стольких ячеек; на лету встаёт в ближайшую, одна ячейка — один символ
    heatMs: 1200,               // разлетевшийся символ виден и вне рентгена, пока гаснет за это время
    staticQ: 0.55               // «меньше движения»: застывший кадр распада
  };

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const easeIO = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const tok = n => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0;

  Blocks.define('case', {
    html: X => {
      // слова через дефис не рвём («ИИ-ассистент»); &nbsp; из «~» — тоже граница слова
      const nbHyph = h => h.replace(/(^|\s|&nbsp;)([^\s<>&]+-[^\s<>&]+)/g, '$1<span class="nb">$2</span>');
      const word = w => { const s = Blocks.plain(w); return `<b>${Blocks.esc(s.slice(0, 1))}</b>${Blocks.esc(s.slice(1))}`; };
      const cos = (X.callouts || []).map(w => `<li class="case-co-i"><i class="case-glow" aria-hidden="true"></i><i class="case-dot" aria-hidden="true"></i><i class="case-ln case-ln-a" aria-hidden="true"></i><i class="case-ln case-ln-b" aria-hidden="true"></i><span class="hud case-lab">${word(w)}</span></li>`).join('');
      const list = X.cards || [];
      const cards = list.map((c, i) => `<li class="case-card frame cut"><span class="corners" aria-hidden="true"></span><p class="hud case-card-n" aria-hidden="true">0${i + 1}</p><h3 class="t-h3">${Blocks.rich(c[0])}</h3><p class="case-card-t">${Blocks.rich(c[1])}</p></li>`).join('');
      const wires = list.map(() => `<span class="case-w"><i class="case-w-dot"></i><i class="case-ln"></i><i class="case-ln"></i><i class="case-ln"></i></span>`).join('');
      const href = X.linkHref || '#';
      const stub = href === '#' ? ' title="заглушка" data-stub' : '';
      return `
  <section class="b-case" id="case" aria-label="${Blocks.esc(Blocks.plain(X.label))}">
    <i class="rail-v" aria-hidden="true"></i>
    <div class="case-pin">
      <p class="hud rail-mark">${Blocks.rich(X.mark)}</p>
      ${X.note ? `<p class="hud case-note"><span class="corners" aria-hidden="true"></span>${Blocks.rich(X.note)}</p>` : ''}
      <div class="case-s1">
        <div class="case-haze" aria-hidden="true"></div>
        <div class="case-stage" aria-hidden="true"><img src="assets/margo2/m_c.webp" alt="" decoding="async" draggable="false"></div>
        <ul class="case-co" aria-label="${Blocks.esc(Blocks.plain(X.label))}">${cos}</ul>
      </div>
      <div class="case-s2">
        <canvas class="case-code" aria-hidden="true"></canvas>
        <div class="case-panel-wrap">
          <div class="case-panel glass cut">
            <span class="corners" aria-hidden="true"></span>
            <p class="hud case-panel-h"><span>${Blocks.rich(X.label)}</span><span class="case-panel-id" aria-hidden="true">MRG_01</span></p>
            <h2 class="t-h2 case-title">${nbHyph(Blocks.rich(X.title))}</h2>
            <p class="case-status"><i class="case-st-dot" aria-hidden="true"></i>${Blocks.rich(X.status)}</p>
          </div>
        </div>
      </div>
      <div class="case-s3">
        <div class="case-wires" aria-hidden="true"><i class="case-hub"></i>${wires}</div>
        <div class="case-s3-in">
          <ul class="case-cards">${cards}</ul>
          <p class="case-more"><a class="link" href="${Blocks.esc(href)}"${stub}>${Blocks.rich(X.link)}</a></p>
        </div>
      </div>
      <div class="case-xray-bg" aria-hidden="true"></div>
      <canvas class="case-xray" aria-hidden="true"></canvas>
      <canvas class="case-cur" aria-hidden="true"></canvas>
    </div>
  </section>`;
    },

    mount(host, X, C) {
      C = Object.assign({}, DEF, C);
      const $ = s => host.querySelector(s);
      const sec = $('.b-case'), pin = $('.case-pin'), s1 = $('.case-s1'), s2 = $('.case-s2'), s3 = $('.case-s3');
      const stage = $('.case-stage'), img = stage.querySelector('img'), haze = $('.case-haze'), coList = $('.case-co');
      const mark = $('.rail-mark'), codeCv = $('.case-code'), wrap = $('.case-panel-wrap'), panel = $('.case-panel');
      const s3in = $('.case-s3-in'), cardsEl = $('.case-cards'), cards = [...host.querySelectorAll('.case-card')], more = $('.case-more'), link = more.querySelector('a');
      const hub = $('.case-hub'), note = $('.case-note');
      const xrCv = $('.case-xray'), xrBg = $('.case-xray-bg'), curCv = $('.case-cur');
      const items = [...host.querySelectorAll('.case-co-i')].map((li, i) => ({
        li, glow: li.querySelector('.case-glow'), dot: li.querySelector('.case-dot'), a: li.querySelector('.case-ln-a'), b: li.querySelector('.case-ln-b'), lab: li.querySelector('.case-lab'),
        spec: C.co[i] || C.co[C.co.length - 1]
      }));
      // выноски шага 3: точка → до трёх отрезков → карточка
      const wires = [...host.querySelectorAll('.case-w')].map(el => ({ el, dot: el.querySelector('.case-w-dot'), segs: [...el.querySelectorAll('.case-ln')].map(e => ({ e })), k: 0, last: -1 }));
      // порядок появления выносок (C.coOrder; недостающие — в конец по порядку)
      const seq = (C.coOrder || []).filter((i, j, a) => items[i] && a.indexOf(i) === j);
      items.forEach((_, i) => { if (!seq.includes(i)) seq.push(i); });
      const ord = seq.map(i => items[i]);
      const STATIC = M2.reduced;
      const mq = matchMedia(`(max-width: ${C.mobileBelow}px)`);
      sec.style.setProperty('--cs-bright', C.bright);
      if (STATIC) sec.classList.add('is-static');

      // ссылка-заглушка не уносит в начало страницы (tz/site_r1.md, А5)
      if (link.hasAttribute('data-stub')) link.addEventListener('click', e => e.preventDefault());

      // ── выноска-ломаная: точки → отрезки с поворотом; рисуется долей k от начала ──
      function wirePath(w, pts) {
        let acc = 0;
        w.segs.forEach((s, j) => {
          const p0 = pts[j], p1 = pts[j + 1];
          if (!p1) { s.len = 0; s.e.style.display = 'none'; return; }
          const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
          s.e.style.display = len < 0.5 ? 'none' : '';
          s.e.style.left = p0[0].toFixed(1) + 'px'; s.e.style.top = p0[1].toFixed(1) + 'px'; s.e.style.width = len.toFixed(1) + 'px';
          s.rot = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
          s.start = acc; s.len = len; acc += len;
        });
        w.total = acc || 1;
        w.dot.style.left = pts[0][0].toFixed(1) + 'px'; w.dot.style.top = pts[0][1].toFixed(1) + 'px';
        w.last = -1;
      }
      function wireDraw(w, k) {
        if (Math.abs(k - w.last) < 0.001) return;
        w.last = k;
        const kd = clamp(k / 0.15), run = clamp((k - 0.1) / 0.9) * w.total;
        w.dot.style.transform = `translate(-50%,-50%) scale(${kd.toFixed(3)})`;
        w.segs.forEach(s => {
          if (!s.len) return;
          const f = clamp((run - s.start) / s.len);
          s.e.style.transform = `rotate(${s.rot.toFixed(4)}rad) scaleX(${f.toFixed(3)})`; /* пропорции-ок: линия дорисовывается */
        });
      }

      // ── пауза шага 1: весь слой робота (кадр, дымка, выноски) поднимается и растёт вокруг центра кадра, выноски остаются на своих местах робота ──
      let hk = 0;   // доля паузы 0…1
      const hT = k => ({ sc: 1 + (C.holdScale - 1) * k, dy: -C.holdDrift * k });
      // экран → кадр без паузы (для карты силуэта) и обратно
      function toFrame(X_, Y_, k) { const t = hT(k), c = L.hc; return [c[0] + (X_ - c[0]) / t.sc, c[1] + (Y_ - t.dy - c[1]) / t.sc]; }
      function fromFrame(X_, Y_, k) { const t = hT(k), c = L.hc; return [c[0] + (X_ - c[0]) * t.sc, c[1] + (Y_ - c[1]) * t.sc + t.dy]; }
      function setHold(k) {
        if (k === hk && s1.dataset.hk) return;
        hk = k; s1.dataset.hk = '1';
        const t = hT(k);
        s1.style.transform = k > 0 ? `translate3d(0,${t.dy.toFixed(2)}px,0) scale(${t.sc.toFixed(4)})` : '';
      }

      // ── раскладка ──
      let L = null;
      function layout() {
        const mobile = mq.matches;
        sec.classList.toggle('is-mobile', mobile);
        sec.style.height = STATIC ? '' : (mobile ? C.heightVhMobile : C.heightVh) + 'vh';
        const W = pin.clientWidth;
        const vh = innerHeight;
        const S = Math.round(mobile ? Math.min(W * C.stageVwMobile, vh * C.stageVhMobile) : Math.min(C.stageMaxPx, vh * C.stageVh, W * C.stageVw));
        const H = STATIC ? S : pin.clientHeight;
        const sx = Math.round((W - S) / 2);
        let sy = STATIC ? 0 : Math.round(H - S - (mobile ? H * C.liftMobile : 0));
        // точки выносок — не ниже безопасной зоны (tz/site_r4.md, 7): если самая нижняя точка ниже, кадр приподнимается
        const safeY = C.coSafe * H - tok('--s-2');
        if (!STATIC) { const vmax = Math.max(...items.map(it => it.spec[1])); if (sy + vmax * S > safeY) sy = Math.round(safeY - vmax * S); }
        s1.style.height = STATIC ? S + 'px' : '';
        stage.style.cssText = `left:${sx}px;top:${sy}px;width:${S}px;height:${S}px`;
        haze.style.cssText = `left:${sx + S / 2}px;top:${sy + S * 0.4}px;width:${Math.round(S * 1.5)}px`;

        // выноски: точка на кадре → диагональ 45° → горизонталь → подпись
        const margin = tok('--margin') || 20, s1px = tok('--s-1'), s2px = tok('--s-2'), s5 = tok('--s-5');
        const railX = mobile ? margin / 2 : Math.max(margin, (W - tok('--wrap')) / 2) + s1px;
        let minL = mobile ? margin : railX + s5 * 2, maxR = W - (mobile ? margin : margin + s5);
        // пауза шага 1 растит слой робота до holdScale вокруг центра кадра: поле подписей сужается заранее, чтобы
        // в конце паузы подпись не вышла за поле (tz/site_r6.md, 8 — м1: GROUNDED на 390 выходил на ~5 px)
        if (!STATIC) { const hx = sx + S / 2, hs = Math.max(1, C.holdScale); minL = hx - (hx - minL) / hs; maxR = hx + (maxR - hx) / hs; }
        items.forEach(it => {
          const [u, v, side, lv, lvM] = it.spec;
          const w = it.lab.offsetWidth, hh = it.lab.offsetHeight;
          const ax = sx + u * S, ay = sy + v * S;
          let ly = sy + (mobile ? lvM : lv) * S;
          if (!STATIC) ly = Math.min(ly, C.coSafe * H - hh / 2);   // подпись целиком выше 80 % экрана
          const L_ = side === 'L';
          const edge = L_ ? Math.max(sx + S * C.labelIn, minL + w) : Math.min(sx + S * (1 - C.labelIn), maxR - w);
          const e0 = L_ ? edge + s2px : edge - s2px;           // конец горизонтали у подписи
          let ex = L_ ? ax - Math.abs(ay - ly) : ax + Math.abs(ay - ly);
          ex = L_ ? Math.max(ex, e0 + s2px) : Math.min(ex, e0 - s2px);
          if (L_ ? ex > ax : ex < ax) ex = ax;
          const da = Math.hypot(ex - ax, ly - ay), aa = Math.atan2(ly - ay, ex - ax);
          const db = Math.abs(e0 - ex), ab = L_ ? Math.PI : 0;
          it.dot.style.cssText = `left:${ax}px;top:${ay}px`;
          it.glow.style.left = ax + 'px'; it.glow.style.top = ay + 'px';   // подсветка места на MARGO, куда указывает выноска
          it.a.style.cssText = `left:${ax}px;top:${ay}px;width:${da.toFixed(1)}px`;
          it.b.style.cssText = `left:${ex}px;top:${ly}px;width:${db.toFixed(1)}px`;
          it.lab.style.cssText = L_ ? `left:${edge - w}px;top:${ly - hh / 2}px` : `left:${edge}px;top:${ly - hh / 2}px`;
          it.ra = aa; it.rb = ab; it.dir = L_ ? 1 : -1;
          it.yb = Math.max(ay, ly + hh / 2);   // низ выноски в сцене: точка или подпись
          it.last = -1;
        });
        // когда включается каждая выноска (шкала g; до закрепления g < 0, верх сцены на экране = −g·run):
        // первая — как только голова целиком в экране, последняя — как раньше (к coDraw[1] дорисована), между ними ровный шаг;
        // ни одна — раньше, чем она сама целиком выше низа экрана
        if (!STATIC) {
          const run = Math.max(1, sec.offsetHeight - H), n = ord.length, pad = C.coPad * vh;
          const gIn = y => (y - vh + pad) / run;
          const a = Math.min(C.coDraw[0], gIn(sy + C.headV * S));
          const z = C.coDraw[0] + (C.coDraw[1] - C.coDraw[0]) * (n - 1) / Math.max(1, n);
          ord.forEach((it, j) => { it.at = Math.max(n > 1 ? a + (z - a) * j / (n - 1) : a, gIn(it.yb)); });
        }

        // код перехода — на весь экран сцены: символы летят от силуэта к панели
        codeCv.style.cssText = `left:0;top:0;width:${W}px;height:${H}px`;
        if (STATIC) s2.style.minHeight = '';   // «меньше движения»: кода нет, панель стоит без пустого кадра вокруг
        gP = null;
        let panelY = 0;

        // панель и карточки: шаг 2 — панель на месте MARGO; шаг 3 — компьютер: панель сверху, под ней карточки;
        // телефон: панель уходит совсем, карточки встают одни под тонкой линией-«следом» панели (.case-hub)
        const s3w = tok('--s-3'), s4 = tok('--s-4'), s6 = tok('--s-6'), s8 = tok('--s-8');
        cardsEl.style.gap = ''; more.style.marginTop = '';   // замер с промежутками из css; лесенка телефона — ниже
        const ch = s3in.offsetHeight;
        let y3 = 0, dy2 = 0, hubY = 0;
        if (!STATIC) {
          // сверху — шапка-остров и метка блока: колонка начинается ниже метки
          const top0 = Math.max(s8 + s5, mark.offsetTop + mark.offsetHeight + s4);
          const pad = mobile ? s5 : s6;
          const ph = wrap.offsetHeight;
          const y2 = Math.round(clamp(sy + S * (mobile ? 0.45 : 0.42) - ph / 2, top0, H - ph - pad));
          panelY = y2;
          if (mobile) {
            // карточки лесенкой на весь экран (tz/site_r3.md, 1): лишняя высота уходит в промежутки между карточками (до --s-8),
            // остаток — поровну сверху и снизу
            const hubGap = s5;
            const n = cards.length, room = H - top0 - hubGap - pad - ch;
            const add = n > 0 ? Math.max(0, Math.min(s8 - s3w, room / (n + 1))) : 0;
            cardsEl.style.gap = add ? (s3w + add).toFixed(1) + 'px' : '';
            more.style.marginTop = add ? (s3w + add).toFixed(1) + 'px' : '';
            const ch2 = s3in.offsetHeight;
            const top = Math.round(top0 + hubGap + Math.max(0, (H - top0 - hubGap - pad - ch2) / 2));
            s3in.style.top = top + 'px';
            hubY = top - hubGap;
            y3 = y2;
          } else {
            const free = H - top0 - pad - ph - ch;
            const gap = Math.round(clamp(free, s5, s8));   // промежуток под выноски: сколько есть, от --s-5 до --s-8
            y3 = Math.round(top0 + Math.max(0, (free - gap) / 2));
            s3in.style.top = (y3 + ph + gap) + 'px';
            hubY = y3 + ph;
          }
          wrap.style.top = y3 + 'px';
          dy2 = y2 - y3;
        } else {
          wrap.style.top = ''; s3in.style.top = '';
          hubY = s3in.offsetTop - s5;
        }

        // выноски к карточкам
        const colL = s3in.offsetLeft, colW = s3in.offsetWidth, top3 = s3in.offsetTop;
        const pw = panel.offsetWidth, pl = Math.round((W - pw) / 2);
        const fromPanel = !STATIC && !mobile;   // компьютер: из нижнего края панели; иначе — из линии-следа
        hub.style.cssText = `left:${colL}px;top:${hubY}px;width:${colW}px`;
        sec.classList.toggle('has-hub', !fromPanel);
        cards.forEach((card, i) => {
          const w = wires[i]; if (!w) return;
          const cx = colL + card.offsetLeft, cy = top3 + card.offsetTop;
          let pts;
          if (mobile) {
            // ствол слева от карточек: вниз, затем ветка вправо к краю карточки
            const bx = colL + s2px, ty = cy + s5;   // общий ствол: одна точка, ветки к карточкам
            pts = [[bx, hubY], [bx, ty], [cx, ty]];
          } else {
            const px = fromPanel ? pl + pw * (C.dots[i] != null ? C.dots[i] : (i + 0.5) / cards.length) : colL + colW * (C.dots[i] != null ? C.dots[i] : 0.5);
            const ax = cx + s5, room = Math.max(0, cy - hubY - s3w);
            const dy = Math.min(Math.abs(ax - px), room), mx = px + Math.sign(ax - px) * dy, my = hubY + dy;
            pts = [[px, hubY], [mx, my], [ax, my], [ax, cy]];
          }
          wirePath(w, pts);
        });

        const drift = STATIC ? 0 : Math.max(0, Math.min(C.drift, mobile ? hubY - (s8 + s5) : y3 - s8));
        L = { W, H, S, sx, sy, mobile, dy2, drift, lift: s8, top0: Math.max(s8 + s5, mark.offsetTop + mark.offsetHeight + s4), cx: sx + S / 2, cy: sy + S * 0.42,
          pbox: { x: pl, y: panelY, w: pw, h: wrap.offsetHeight },   // панель на шаге 2: туда собирается код робота
          hc: [sx + S / 2, sy + S / 2] };                            // центр паузы шага 1 (подъём и рост)
        s1.style.transformOrigin = STATIC ? '' : `${L.hc[0]}px ${L.hc[1]}px`;
        if (STATIC) { s1.style.transform = ''; hk = 0; } else { delete s1.dataset.hk; setHold(hk); }
        sec.style.setProperty('--cg', Math.round(S * C.glow) + 'px');
        xrSamp = null; parts.clear();
        xrCv.style.width = W + 'px'; xrCv.style.height = H + 'px';
        xrayOn = !STATIC && !mobile && M2.finePointer;
        pin.classList.toggle('is-xray', xrayOn);
        if (!xrayOn) showX(false);
        last = -1e9;
      }

      // ── переход (tz/site_r4.md, 9): робот рассыпается в код, код летит с завихрением и собирается в панель ──
      // символы стоят на мелкой сетке силуэта (карта margoC 1:1 с кадром m_c); цель — ячейка панели в том же порядке (верх к верху)
      const fine = T.fine(), cw = fine.cellW, chh = fine.cellH;
      let gP = null, q = 0, gLast = -1e9;
      function gatherBuild() {
        const S = L.S, P = L.pbox;
        const samp = Glyph.mapSampler('margoC', { x: L.sx, y: L.sy, w: S, h: S, ax: 0.5, ay: 0.5, scale: 1 });
        // к распаду пауза шага 1 пройдена: робот поднят и увеличен — сетка кода берётся с него таким
        const a0 = fromFrame(L.sx, L.sy, 1), a1 = fromFrame(L.sx + S, L.sy + S, 1);
        const c0 = Math.floor(a0[0] / cw), c1 = Math.ceil(a1[0] / cw), r0 = Math.max(0, Math.floor(a0[1] / chh)), r1 = Math.ceil(a1[1] / chh);
        const arr = [];
        for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
          const X_ = c * cw + cw / 2, Y_ = r * chh + chh / 2;
          const fr = toFrame(X_, Y_, 1);
          const v = samp(fr[0], fr[1]);
          if (v <= 0.1) continue;
          const h1 = M2.hash(c, r, 17), h2 = M2.hash(r, c, 23), h3 = M2.hash(c + r, r, 29);
          const u = (fr[0] - L.sx) / S, w = (fr[1] - L.sy) / S;
          // в панель — с небольшим разбросом, на ячейку сетки
          let tx = P.x + (0.06 + 0.88 * clamp((u - 0.15) / 0.7)) * P.w + (h2 - 0.5) * cw * 6;
          let ty = P.y + (0.08 + 0.84 * clamp((w - 0.18) / 0.8)) * P.h + (h3 - 0.5) * chh * 2;
          tx = Math.floor(tx / cw) * cw + cw / 2; ty = Math.floor(ty / chh) * chh + chh / 2;
          const dx = tx - X_, dy = ty - Y_, len = Math.hypot(dx, dy) || 1;
          const sw = (h3 < 0.5 ? -1 : 1) * C.gatherSwirl * (0.4 + 0.6 * h1);
          arr.push({ hx: X_, hy: Y_, dx, dy, px: -dy / len * sw, py: dx / len * sw,
            lv: 0.18 + 0.74 * v, fade: 1 - clamp((w - 0.7) / 0.27),   // низ кадра у фото уходит в прозрачное — у кода тоже
            d: C.gatherDelay * h1, h: h2 });
        }
        gP = arr;
      }
      function gatherDraw(now) {
        if (now - gLast < 1000 / C.codeFps - 1) return;
        gLast = now;
        if (!gP) gatherBuild();
        const { ctx, w, h, dpr } = M2.fit(codeCv);
        ctx.clearRect(0, 0, w, h);
        const A = Glyph.atlas(cw, chh, fine.fs, dpr), N = T.chars.length, LV = T.levels;
        const span = 1 - C.gatherDelay;
        const busyCell = new Set();   // один символ на ячейку (tz/site_r5.md, 10): на лету символ встаёт в ближайшую ячейку, в занятую не рисуется
        for (let i = 0; i < gP.length; i++) {
          const p = gP[i];
          const k = clamp((q - p.d) / span), e = easeIO(k), fly = Math.sin(Math.PI * e);
          const gc = Math.round((p.hx + p.dx * e + p.px * fly - cw / 2) / cw), gr = Math.round((p.hy + p.dy * e + p.py * fly - chh / 2) / chh);
          const lv = Math.min(1, p.lv * (p.fade + (1 - p.fade) * e) * (1 - 0.2 * e) + 0.22 * fly);
          if (lv <= 0.03) continue;
          const key = gc * 8192 + gr;
          if (busyCell.has(key)) continue;
          busyCell.add(key);
          const x = gc * cw + cw / 2, y = gr * chh + chh / 2;
          const li = Math.min(LV - 1, Math.round(lv * (LV - 1)));
          const ci = Math.floor(p.h * N + now * 0.001 * C.codeChange * (1 + 5 * fly) * (0.5 + p.h)) % N;   // на лету символы меняются быстрее
          ctx.drawImage(A.cv, ci * A.sw, li * A.sh, A.sw, A.sh, x - cw / 2, y - chh / 2, cw, chh); /* пропорции-ок: 12/20 = 6/10 (ячейка атласа × dpr 2 → ячейка в CSS, соотношение то же) */
        }
      }

      // ── рентген (tz/site_r4.md, 8–9): код MARGO под курсором, край — плавная прозрачность; символы разлетаются и возвращаются ──
      let isOver = false, onFeat = false;
      let xrayOn = false, xrSamp = null, cx = -1e4, cy = -1e4, inside = false, ox = 0, oy = 0, xShown = false, onLink = false;
      const R = C.xrayR;
      sec.style.setProperty('--xr', 2 * R + 'px');
      sec.style.setProperty('--cur-feat', C.cursorFeat);
      let mx = 0, my = 0, pmx = null, pmy = null, holes = [], xrDirty = false, xrLast = -1e9;
      const parts = new Map();   // разлетевшиеся символы: ячейка → смещение, скорость, «нагрев» (виден вне рентгена, пока гаснет)
      const soft = d => { const u = d / R; if (u >= 1) return 0; const a = 1 - u * u; return a * a; };
      function xLevel(X_, Y_, t) {
        if (!xrSamp) xrSamp = Glyph.mapSampler('margoC', { x: L.sx, y: L.sy, w: L.S, h: L.S, ax: 0.5, ay: 0.5, scale: 1 });
        const fr = toFrame(X_ - ox, Y_ - oy, hk);   // силуэт идёт за паузой шага 1
        const s = xrSamp(fr[0], fr[1]);
        let v = s > 0.1 ? 0.24 + 0.56 * s : (Glyph.noise(X_, Y_, t) > 0.6 ? 0.18 : 0.06);
        // глаза и знак «М» на груди: код тише, сквозь него видно сам глаз и тёплый свет (tz/site_r5.md, 11)
        const u = (fr[0] - L.sx) / L.S, w = (fr[1] - L.sy) / L.S;
        for (let i = 0; i < C.xrayFeat.length; i++) {
          const f = C.xrayFeat[i], d2 = ((u - f[0]) * (u - f[0]) + (w - f[1]) * (w - f[1])) / (f[2] * f[2]);
          if (d2 < 1) v *= C.xrayFeatCode + (1 - C.xrayFeatCode) * d2;   // мягко: к краю зоны — обычный код
        }
        return v;
      }
      function holeK(X_, Y_) {   // под текстом карточек и ссылки кода нет: край выреза мягкий, в одну ячейку
        let dm = cw;
        for (let i = 0; i < holes.length; i++) {
          const h = holes[i];
          const out = Math.max(h[0] - X_, X_ - h[2], h[1] - Y_, Y_ - h[3]);
          if (out <= 0) return 0;
          if (out < dm) dm = out;
        }
        return dm / cw;
      }
      // пружина: толчок от курсора, снос по ходу мыши, завихрение — и возврат на место
      function xrPhys(dt, mouseIn) {
        const s = Math.min(0.05, dt / 1000);
        if (mouseIn && pmx != null && s > 0) {
          const ddx = mx - pmx, ddy = my - pmy, dl = Math.hypot(ddx, ddy), sp = dl / s;
          if (sp > 40) {
            const ux = ddx / dl, uy = ddy / dl, gain = clamp(sp / 700) * s * 60;
            const c0 = Math.floor((mx - R) / cw), c1 = Math.ceil((mx + R) / cw), r0 = Math.floor((my - R) / chh), r1 = Math.ceil((my + R) / chh);
            for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
              const key = c * 8192 + r;
              let p = parts.get(key);
              const X_ = c * cw + cw / 2 + (p ? p.dx : 0), Y_ = r * chh + chh / 2 + (p ? p.dy : 0);
              const ex = X_ - mx, ey = Y_ - my, d = Math.hypot(ex, ey);
              if (d >= R) continue;
              const f = (1 - d / R) * (1 - d / R);
              if (!p) { p = { c, r, dx: 0, dy: 0, vx: 0, vy: 0, heat: 0 }; parts.set(key, p); }
              const rx = d > 0.5 ? ex / d : ux, ry = d > 0.5 ? ey / d : uy;
              const side = (ex * uy - ey * ux) >= 0 ? 1 : -1;   // завихрение: по разные стороны пути — в разные стороны
              p.vx += f * gain * (rx * C.scatterPush + ux * C.scatterDrift - side * uy * C.scatterSwirl);
              p.vy += f * gain * (ry * C.scatterPush + uy * C.scatterDrift + side * ux * C.scatterSwirl);
              const vv = Math.hypot(p.vx, p.vy);
              if (vv > C.scatterMaxV) { p.vx *= C.scatterMaxV / vv; p.vy *= C.scatterMaxV / vv; }
              p.heat = Math.max(p.heat, Math.min(1, f * 2.5));
            }
          }
        }
        parts.forEach((p, key) => {
          p.vx += (-C.springK * p.dx - C.springDamp * p.vx) * s;
          p.vy += (-C.springK * p.dy - C.springDamp * p.vy) * s;
          p.dx += p.vx * s; p.dy += p.vy * s;
          // не дальше scatterCells ячеек от дома: упёрся — скорость наружу гасится, пружина возвращает
          const nc = Math.hypot(p.dx / cw, p.dy / chh);
          if (nc > C.scatterCells) {
            const kk = C.scatterCells / nc, ux_ = p.dx / (nc * cw), uy_ = p.dy / (nc * chh), vo = p.vx * ux_ + p.vy * uy_;
            p.dx *= kk; p.dy *= kk;
            if (vo > 0) { const n2 = ux_ * ux_ + uy_ * uy_; p.vx -= vo * ux_ / n2; p.vy -= vo * uy_ / n2; }
          }
          p.heat = Math.max(0, p.heat - dt / C.heatMs);
          if (p.heat <= 0 && Math.abs(p.dx) + Math.abs(p.dy) < 0.6 && Math.abs(p.vx) + Math.abs(p.vy) < 6) parts.delete(key);
        });
      }
      function xrDraw(now, mouseIn) {
        const { ctx, w, h, dpr } = M2.fit(xrCv);
        ctx.clearRect(0, 0, w, h);
        xrDirty = true;
        const A = Glyph.atlas(cw, chh, fine.fs, dpr), N = T.chars.length, LV = T.levels;
        const put = (c, r, x, y, lv) => {
          if (lv <= 0.03) return;
          const li = Math.min(LV - 1, Math.round(Math.min(1, lv) * (LV - 1)));
          const hs = M2.hash(c, r, 7);
          const ci = Math.floor(hs * N + now * 0.001 * 3 * (0.5 + hs)) % N;
          ctx.drawImage(A.cv, ci * A.sw, li * A.sh, A.sw, A.sh, x - cw / 2, y - chh / 2, cw, chh); /* пропорции-ок: 12/20 = 6/10 (ячейка атласа × dpr 2 → ячейка в CSS, соотношение то же) */
        };
        // один символ на ячейку (tz/site_r5.md, 10): разлетевшийся символ встаёт в ближайшую ячейку, в занятую второй не рисуется.
        // Сначала летящие (их видно поверх поля), потом поле в свободных ячейках
        const busyCell = new Set();
        parts.forEach(p => {
          const X_ = p.c * cw + cw / 2, Y_ = p.r * chh + chh / 2;
          const gc = Math.round(p.c + p.dx / cw), gr = Math.round(p.r + p.dy / chh), key = gc * 8192 + gr;
          if (busyCell.has(key)) return;
          const x = gc * cw + cw / 2, y = gr * chh + chh / 2;
          const m = mouseIn ? soft(Math.hypot(x - mx, y - my)) : 0;
          // вне рентгена виден только сдвинутый символ: долетая домой, он гаснет — код «собирается обратно»
          const vis = Math.max(m, p.heat * clamp(Math.hypot(p.dx, p.dy) / (cw * 1.5)));
          if (vis <= 0.02) return;
          busyCell.add(key);
          put(p.c, p.r, x, y, xLevel(X_, Y_, now) * vis * Math.min(1, holeK(x, y)) * (1 + 0.25 * p.heat));
        });
        if (mouseIn) {
          const c0 = Math.floor((mx - R) / cw), c1 = Math.ceil((mx + R) / cw), r0 = Math.floor((my - R) / chh), r1 = Math.ceil((my + R) / chh);
          for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
            if (parts.has(c * 8192 + r) || busyCell.has(c * 8192 + r)) continue;
            const X_ = c * cw + cw / 2, Y_ = r * chh + chh / 2;
            const m = soft(Math.hypot(X_ - mx, Y_ - my));
            if (m <= 0.02) continue;
            put(c, r, X_, Y_, xLevel(X_, Y_, now) * m * Math.min(1, holeK(X_, Y_)));
          }
          // свечение глаз и знака — только там, куда смотрит рентген
          ctx.globalCompositeOperation = 'lighter';
          C.xrayFeat.forEach(f => {
            const [fx, fy] = featXY(f);
            const m = soft(Math.hypot(fx - mx, fy - my) * 0.8);
            if (m <= 0.02) return;
            const rr = f[2] * L.S * hT(hk).sc * 1.4;
            const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, rr);
            // тёплый свет глаз и знака (tz/site_r5.md, 11). Край — прозрачный, не чёрный: в режиме lighter непрозрачный чёрный
            // делал квадрат холста непрозрачным и закрывал глаз тёмной плашкой
            g.addColorStop(0, T.amber); g.addColorStop(0.45, T.amber); g.addColorStop(1, 'transparent');   // ровный свет на весь глаз, мягкий край
            ctx.globalAlpha = C.xrayGlow * m * Math.min(1, holeK(fx, fy));
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, rr, 0, Math.PI * 2); ctx.fill();
          });
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        }
      }
      // центр глаза или знака на экране (с паузой шага 1 и сдвигом рентгена)
      function featXY(f) { const p = fromFrame(L.sx + f[0] * L.S, L.sy + f[1] * L.S, hk); return [p[0] + ox, p[1] + oy]; }
      function overFeat() { const sc = hT(hk).sc; return C.xrayFeat.some(f => { const p = featXY(f); return Math.hypot(p[0] - mx, p[1] - my) < f[2] * L.S * sc; }); }
      function xrClear() { if (!xrDirty) return; const { ctx, w, h } = M2.fit(xrCv); ctx.clearRect(0, 0, w, h); xrDirty = false; }
      // цифровой курсор: маленькое пятно символов, которые всё время меняются
      const CP = C.cursorPx;
      curCv.style.width = CP + 'px'; curCv.style.height = CP + 'px';
      const cur = Glyph.Field(curCv, (x, y, t, c, r) => {
        const d = Math.hypot(x - CP / 2, y - CP / 2);
        if (d > CP / 2 + 1) return 0;
        const fl = M2.hash(c, r, Math.floor(t / 70));
        return (1.05 - d / (CP * 0.6)) * (0.35 + 0.65 * fl);
      }, { change: 16, fps: 30, cellW: cw, cellH: chh, fs: fine.fs });
      function showX(on) {
        if (on === xShown) return;
        xShown = on;
        pin.classList.toggle('is-x', on);
        if (!on) { xrClear(); parts.clear(); pmx = pmy = null; }
      }
      pin.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return; cx = e.clientX; cy = e.clientY; inside = true; });
      pin.addEventListener('pointerleave', () => { inside = false; });
      pin.addEventListener('pointerover', e => { onLink = !!e.target.closest('a,button'); pin.classList.toggle('is-link', onLink); });

      // ── панель и карточки: переход системы (Mat), символы внутри предмета ──
      function matPlay(el) {
        el.setAttribute('data-mat', '');
        el.classList.add('is-show');
        Mat.play(el, () => el.removeAttribute('data-mat'), { inside: true }); // символы внутри предмета: сцена закреплена
      }
      function hide(el) { el.classList.remove('is-show'); }
      let panelOn = false;
      function setPanel(on) {
        if (on === panelOn) return; panelOn = on;
        if (on) matPlay(panel); else hide(panel);
      }
      const cardOn = cards.map(() => false);
      function setCard(i, on) {
        if (on === cardOn[i]) return; cardOn[i] = on;
        if (on) matPlay(cards[i]); else hide(cards[i]);
      }
      let linkOn = false, linkUnder = false;
      function setLink(on) {
        if (on === linkOn) return; linkOn = on;
        more.classList.toggle('is-show', on);
        linkInert();
      }
      // невидимая ссылка не ловит фокус клавишей Tab (находка ы4): inert, пока не показана или ушла под шапку
      function linkInert() { more.inert = !linkOn || linkUnder; }

      // ── кадр сцены по шкале g ──
      let sp = 0, last = -1e9, lastT0 = 0, busy = false, pv = 1;   // pv — видимость панели на телефоне (0…1, во времени)
      const CO_MS = (window.T && T.t2) || 420;
      const hyst = (on, at) => (on ? at - 0.03 : at);
      function render(g, now) {
        const p = clamp(g);
        const dtc = now == null ? 1e9 : Math.min(64, now - (lastT0 || now)); lastT0 = now;
        busy = false;
        // подход: силуэт и дымка проявляются, пока уходит нижняя лента
        const run = Math.max(1, sec.offsetHeight - pin.clientHeight);
        const ap = clamp(1 + g * run / (L.H * C.approach));
        const appear = C.approachFrom + (1 - C.approachFrom) * ap;

        // выноски шага 1: только после закрепления; прокрутка включает следующую, рисуется она во времени (--t-2).
        // Строго по одной (tz/site_r4.md, 7): следующая ждёт, пока предыдущая почти дорисована; назад — гаснут в обратном порядке
        // Первая — уже на подходе, когда голова целиком в экране (it.at из layout, tz/site_r6.md, 2); порядок — C.coOrder
        ord.forEach((it, i) => {
          let want = STATIC ? 1 : (g > it.at ? 1 : 0);
          if (!STATIC && want && i > 0 && ord[i - 1].k < 0.7) want = 0;
          if (!STATIC && !want && ord[i + 1] && ord[i + 1].k > 0.3) want = 1;
          it.k = it.k == null ? want : it.k + Math.sign(want - it.k) * Math.min(Math.abs(want - it.k), dtc / CO_MS);
          if (it.k !== want) busy = true;
          const k = it.k;
          if (Math.abs(k - it.last) < 0.001) return;
          it.last = k;
          const kd = clamp(k / 0.15), ka = clamp((k - 0.1) / 0.35), kb = clamp((k - 0.42) / 0.33), kl = clamp((k - 0.7) / 0.3);
          it.dot.style.transform = `translate(-50%,-50%) scale(${kd.toFixed(3)})`;
          it.glow.style.opacity = (kd * C.glowOpacity).toFixed(3);
          it.a.style.transform = `rotate(${it.ra.toFixed(4)}rad) scaleX(${ka.toFixed(3)})`; /* пропорции-ок: линия дорисовывается */
          it.b.style.transform = `rotate(${it.rb}rad) scaleX(${kb.toFixed(3)})`; /* пропорции-ок: линия дорисовывается */
          it.lab.style.opacity = kl.toFixed(3);
          it.lab.style.transform = `translateX(${(it.dir * (1 - kl) * 8).toFixed(1)}px)`;
        });

        // шаг 2: выноски уходят, кадр гаснет, код силуэта летит в панель и гаснет, пока она собирается
        q = clamp((p - C.dissolve[0]) / (C.dissolve[1] - C.dissolve[0]));
        const out = clamp((p - C.codeOut[0]) / (C.codeOut[1] - C.codeOut[0]));
        const coOp = (1 - clamp((p - C.dissolve[0] + 0.02) / 0.08)).toFixed(3);
        coList.style.opacity = coOp;
        if (note) { note.style.opacity = coOp; note.style.visibility = +coOp > 0 ? '' : 'hidden'; }   // метка уходит вместе со сценой робота
        stage.style.opacity = (appear * (1 - clamp(q / 0.3))).toFixed(3);
        haze.style.opacity = (appear * (1 - (1 - C.haze) * clamp(q / 0.6))).toFixed(3);
        // пауза шага 1 (tz/site_r5.md, 9): с последней выноски до распада робот поднимается, растёт, дымка разгорается
        const hp = clamp((p - C.coDraw[1]) / (C.dissolve[0] - C.coDraw[1]));
        setHold(hp);
        // MARGO растворился: середина ободка заполняется светом, без чёрной дыры
        // пока выноски дорисовываются, дымка за роботом разгорается до holdHf, в паузе — до 1
        const hf = p < C.coDraw[1] ? C.holdHf * clamp(p / C.coDraw[1]) : C.holdHf + (1 - C.holdHf) * hp;
        haze.style.setProperty('--hf', Math.max(clamp(q / 0.6), hf).toFixed(3));
        const codeOp = clamp(q / 0.08) * (1 - out);
        codeCv.style.opacity = codeOp.toFixed(3);
        if (codeOp > 0 && now != null) { gatherDraw(now); codeCv.dataset.clean = ''; }
        else if (codeCv.width > 1 && codeCv.dataset.clean !== '1') { const { ctx, w, h } = M2.fit(codeCv); ctx.clearRect(0, 0, w, h); codeCv.dataset.clean = '1'; }
        setPanel(p >= hyst(panelOn, C.panelAt));

        // шаг 3: панель уходит вверх (телефон — совсем, до первой карточки: текст на текст не ложится)
        const lift0 = clamp((p - C.lift[0]) / (C.lift[1] - C.lift[0])), lift = easeIO(lift0);
        const dr = clamp((p - C.lift[1]) / (1 - C.lift[1])) * L.drift;
        wrap.style.transform = `translate3d(0,${(L.dy2 * (1 - lift) - (L.mobile ? lift * L.lift : dr)).toFixed(1)}px,0)`;
        s3.style.transform = dr ? `translate3d(0,${(-dr).toFixed(1)}px,0)` : '';
        // телефон: панель гаснет во времени, не быстрее --t-2, и начинает гаснуть вместе с выходом первой карточки — перехлёст,
        // без чёрного провала (tz/site_r3.md, 1). Прокрутка задаёт только «гаснуть или нет», скорость — время
        if (L.mobile) {
          const pOff = p >= hyst(pv < 1, C.cardsAt[0] != null ? C.cardsAt[0] : 1) ? 0 : 1;
          pv += Math.sign(pOff - pv) * Math.min(Math.abs(pOff - pv), dtc / CO_MS);
          if (pv !== pOff) busy = true;
          wrap.style.opacity = pv.toFixed(3);
          wrap.style.visibility = pv <= 0 ? 'hidden' : '';
        } else { pv = 1; wrap.style.opacity = ''; wrap.style.visibility = ''; }
        hub.style.transform = `scaleX(${(L.mobile ? clamp((lift - 0.5) / 0.5) : 0).toFixed(3)})`; /* пропорции-ок: линия дорисовывается */

        // выноска к карточке рисуется во времени, карточка собирается, когда линия дошла до середины
        let nCard = 0;
        cards.forEach((el, i) => {
          const w = wires[i];
          const want = p >= hyst(cardOn[i] || (w && w.k > 0), C.cardsAt[i] != null ? C.cardsAt[i] : 1) ? 1 : 0;
          if (w) {
            w.k = w.k + Math.sign(want - w.k) * Math.min(Math.abs(want - w.k), dtc / C.wireMs);
            if (w.k !== want) busy = true;
            wireDraw(w, w.k);
            setCard(i, want === 1 && w.k >= 0.2);
            if (!want) setCard(i, false);
          } else setCard(i, !!want);
          if (cardOn[i]) nCard++;
        });
        s3in.style.setProperty('--lit', (nCard / Math.max(1, cards.length)).toFixed(3));   // дымка за карточками разгорается с каждой карточкой
        const anyCard = nCard > 0;
        setLink(cardOn[cards.length - 1]);   // ссылка — вместе с последней карточкой; дальше одна пауза чтения
        s3.inert = !anyCard;
      }

      // шкала сцены: 0 — сцена закрепилась, 1 — конец хода; до закрепления — отрицательная
      function scale() {
        const r = sec.getBoundingClientRect();
        const run = r.height - pin.clientHeight;
        return run > 0 ? Math.min(1.5, -r.top / run) : 0;
      }

      let resizeReq = false;
      addEventListener('resize', () => { resizeReq = true; });
      mq.addEventListener && mq.addEventListener('change', () => { resizeReq = true; });
      document.fonts && document.fonts.ready.then(() => { resizeReq = true; if (STATIC) still(); });

      // «меньше движения»: три состояния друг под другом, всё нарисовано сразу и стоит
      function still() {
        layout();
        items.forEach(it => {
          it.dot.style.transform = 'translate(-50%,-50%)'; it.glow.style.opacity = C.glowOpacity;
          it.a.style.transform = `rotate(${it.ra}rad)`;
          it.b.style.transform = `rotate(${it.rb}rad)`;
          it.lab.style.opacity = 1; it.lab.style.transform = '';
        });
        q = C.staticQ;
        haze.style.setProperty('--hf', 1);
        codeCv.style.opacity = 0;   // код распада не рисуется: под панелью нет неподвижной россыпи символов (tz/site_r2.md, 2)
        hub.style.transform = 'none';
        wires.forEach(w => { w.last = -1; wireDraw(w, 1); });
        [panel, ...cards, more].forEach(el => el.classList.add('is-show'));
        s3in.style.setProperty('--lit', 1);
        s3.inert = false;
      }
      if (STATIC) {
        still();
        addEventListener('resize', still);
        return { layout: still };
      }

      layout();
      s3.inert = true;
      linkInert();
      sp = scale();
      let lastT = performance.now();
      M2.loop(sec, now => {
        if (resizeReq) { resizeReq = false; layout(); }
        const dt = Math.min(64, now - lastT); lastT = now;
        const target = scale();
        sp += (target - sp) * (1 - Math.exp(-dt / C.smoothMs));
        if (Math.abs(target - sp) < 0.0004) sp = target;
        const codeLive = q > 0 && clamp(sp) < C.codeOut[1];
        if (sp !== last || busy || codeLive) { render(sp, now); last = sp; }
        // сцена уезжает: ссылка, заходящая под шапку, гаснет и не ловит нажатие
        const under = target > 1 && link.getBoundingClientRect().top < L.top0;
        if (under !== linkUnder) { linkUnder = under; more.classList.toggle('is-under', under); linkInert(); }

        // рентген: пятно-курсор, код с мягким краем, рассыпание под мышью
        if (xrayOn) {
          const pr = pin.getBoundingClientRect();
          mx = cx - pr.left; my = cy - pr.top;
          const ok = inside && mx >= 0 && my >= 0 && mx < pr.width && my < pr.height;
          showX(ok);
          if (ok) {
            const k = 1 - Math.exp(-dt / C.xraySmoothMs);
            ox += (-(mx - L.cx) * C.xrayShift - ox) * k;
            oy += (-(my - L.cy) * C.xrayShift - oy) * k;
            xrBg.style.transform = `translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0) translate(-50%,-50%)`;
            curCv.style.transform = `translate3d(${(mx - CP / 2).toFixed(1)}px,${(my - CP / 2).toFixed(1)}px,0)`;
            if (!onLink) cur.draw(now);
            const of = overFeat();   // над глазом или знаком курсор прозрачнее (case.css .is-feat)
            if (of !== onFeat) { onFeat = of; pin.classList.toggle('is-feat', of); }
            textHoles(pr);
            setOver(overText(pr));
          } else setOver(false);
          if (ok || parts.size) {
            if (now - xrLast >= 1000 / C.xrayFps - 1) {
              xrPhys(now - xrLast > 200 ? dt : now - xrLast, ok); xrDraw(now, ok); xrLast = now;
              if (ok) { pmx = mx; pmy = my; } else pmx = pmy = null;
            }
          } else { xrClear(); pmx = pmy = null; }
        }
      });
      return { layout };

      // рентген над текстом (панель, карточки, ссылка, выноски, метка) → код тише (tz/site_r2.md, 1)
      function overText(pr) {
        const box = [mx - R, my - R, mx + R, my + R];
        const els = [mark];
        if (note && note.style.visibility !== 'hidden') els.push(note);
        if (panelOn && wrap.style.visibility !== 'hidden') els.push(panel);
        cards.forEach((c, i) => { if (cardOn[i]) els.push(c); });
        if (linkOn && !linkUnder) els.push(link);
        if (!(parseFloat(coList.style.opacity) < 0.05)) items.forEach(it => { if (it.last > 0.7) els.push(it.lab); });
        return els.some(el => {
          const r = el.getBoundingClientRect();
          const a = [r.left - pr.left, r.top - pr.top, r.right - pr.left, r.bottom - pr.top];
          return box[0] < a[2] && box[2] > a[0] && box[1] < a[3] && box[3] > a[1];
        });
      }
      // под текстовой частью карточек и ссылкой кода рентгена нет (tz/site_r3.md, 8): вырез в поле (holeK)
      function textHoles(pr) {
        const pad = tok('--s-2');
        const els = [];
        cards.forEach((c, i) => { if (cardOn[i]) els.push(...c.querySelectorAll('.case-card-n,.t-h3,.case-card-t')); });
        if (linkOn && !linkUnder) els.push(link);
        holes = [];
        const RR = R + C.scatterMaxV / C.springDamp;   // и для разлетевшихся символов рядом
        els.forEach(el => {
          const r = el.getBoundingClientRect();
          const h = [r.left - pr.left - pad, r.top - pr.top - pad, r.right - pr.left + pad, r.bottom - pr.top + pad];
          if (h[0] < mx + RR && h[2] > mx - RR && h[1] < my + RR && h[3] > my - RR) holes.push(h);
        });
      }
      function setOver(on) { if (on !== isOver) { isOver = on; pin.classList.toggle('is-over', on); } }
    }
  });
})();
