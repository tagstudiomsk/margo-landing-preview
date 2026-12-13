// Живая рельса (tz/site_r4.md, п.2): один обработчик на всю страницу (по прокрутке, размеру окна и раз в 0,5 с).
// Есть «перо» — точка на экране, до которой прорисована линия. Оно идёт от метки «00 · MARGO Team» (hero)
// до точки в подвале: в начале прокрутки стоит на метке 00, за первый экран прокрутки уходит на долю экрана tipAt и держится там,
// к концу прокрутки догоняет точку подвала. Обратная прокрутка ведёт его назад.
// Пишет только две вещи (вид — css/page.css):
//   .rail-v (и .hero-rail)    → --rail-fill: 0..1, доля прорисованной линии внутри этого отрезка;
//   .rail-mark (и .hero-idx)  → класс is-past (перо прошло квадратик) или is-now (последний пройденный); не пройденные — без класса.
// Блоки могут прочитать перо: Rail.tip — его y на экране в px, Rail.p — доля пути 0..1.
// «Меньше движения»: состояние то же, переходов нет (css).
(function () {
  const tipAt = 0.62;   // доля высоты экрана, где держится перо на середине страницы
  const segSel = '.rail-v, .hero-rail', markSel = '.rail-mark, .hero-idx';
  const Rail = window.Rail = { tip: 0, p: 0 };
  const page = document.getElementById('page');
  if (!page) return;

  let segs = [], marks = [], end = null, start = null;
  function collect() {
    segs = [...document.querySelectorAll(segSel)].map(el => ({ el, v: -1 }));
    marks = [...document.querySelectorAll(markSel)].map(el => ({ el, st: '' }));
    start = document.querySelector('.hero-idx') || (marks[0] && marks[0].el);
    end = document.querySelector('.ft-rail') || (segs.length && segs[segs.length - 1].el);
  }
  // центр квадратика метки — по вертикали середина строки (как ::before в css: top 50%)
  const mid = el => { const r = el.getBoundingClientRect(); return (r.top + r.bottom) / 2; };
  const smooth = x => x * x * (3 - 2 * x);

  let key = '';
  function frame() {
    const s = scrollY, vh = innerHeight, dh = document.documentElement.scrollHeight;
    // пересчёт — только когда что-то сдвинулось
    const k = s + '|' + vh + '|' + innerWidth + '|' + dh;
    if (k === key) return;
    key = k;
    if (!segs.length || !segs[0].el.isConnected) collect();
    if (!segs.length) return;

    const maxS = Math.max(0, dh - vh);
    const a = start ? mid(start) + s : 0;                          // метка 00, в координатах страницы
    const b = end ? end.getBoundingClientRect().bottom + s : dh;   // точка подвала (низ отрезка .ft-rail)
    // первый экран прокрутки: перо плавно уходит от метки 00 к своей доле экрана (на телефоне метка у верха — линия не появляется сразу на пол-экрана)
    let t = s + M2.lerp(a, tipAt * vh, smooth(M2.clamp(s / vh)));
    const tail = b - (maxS + tipAt * vh);                          // точка ниже, чем перо дошло бы само: догоняем в последний экран
    if (tail > 0) t += tail * smooth(M2.clamp((s - (maxS - vh)) / vh));
    if (s >= maxS - 1) t = Math.max(t, b);
    t = M2.clamp(t, a, Math.max(a, b));
    const tip = t - s;
    Rail.tip = tip; Rail.p = b > a ? (t - a) / (b - a) : 1;

    segs.forEach(g => {
      const r = g.el.getBoundingClientRect();
      const v = r.height > 0 ? Math.round(M2.clamp((tip - r.top) / r.height) * 1000) / 1000 : (tip >= r.top ? 1 : 0);
      if (v !== g.v) { g.v = v; g.el.style.setProperty('--rail-fill', v); }
    });
    // пройдена — квадратик не ниже пера (полпикселя запаса на округление); текущая — последняя пройденная по порядку страницы
    let now = -1;
    const lit = marks.map((m, i) => { const on = m.el.getClientRects().length > 0 && mid(m.el) <= tip + 0.5; if (on) now = i; return on; });
    marks.forEach((m, i) => {
      const st = i === now ? 'is-now' : lit[i] ? 'is-past' : '';
      if (st === m.st) return;
      if (m.st) m.el.classList.remove(m.st);
      if (st) m.el.classList.add(st);
      m.st = st;
    });
  }

  // считаем по событию прокрутки, а не в цикле кадров: событие приходит до кадровых задач блоков, раскладка ещё чистая,
  // и замеры не заставляют браузер пересчитывать её посреди кадра (с M2.loop было вдвое больше долгих кадров)
  collect();
  frame();
  addEventListener('scroll', frame, { passive: true });
  addEventListener('resize', () => { key = ''; frame(); });
  setInterval(() => { key = ''; frame(); }, 500); // сдвиги раскладки без прокрутки: шрифты, раскрытие блоков
})();
