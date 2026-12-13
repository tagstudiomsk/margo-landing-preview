// Блок «tapes» — ленты (tz/site_full.md, раздел 2). Тексты — CONTENT.tapes, ручки — CONFIG.tapes (по умолчанию — DEF ниже), вид — css/blocks/tapes.css.
// Две широкие ленты из мелкого кода (Glyph.Tape, приём из js/system.js), бегут навстречу. Схема — tz/site_r6.md, п.1 (геометрия в tapes.css):
// А (стек) — передняя, сверху-слева вниз-вправо, полная яркость; Б (логотипы) — задняя, снизу-слева вверх-вправо, тусклее, код мельче (backCell), уходит под А.
// Слова — пустоты в коде (Glyph.textMask): лента А — стек, лента Б — выдуманные логотипы («примеры, не клиенты»).
// Метка «примеры, не клиенты» с круга 6 — в закреплённом слое кейса (case.js, CONTENT.case.note); здесь её нет, чтобы не было двух.
// Наведение на ленту — она замедляется. «Меньше движения» — лента стоит, слова читаются.
(function () {
  const DEF = {
    speed: 0.04,       // скорость лент, px за мс (40 px/с); лента Б бежит навстречу
    hoverSlow: 0.2,    // при наведении скорость падает до этой доли
    easeMs: 260,       // как быстро лента разгоняется и тормозит
    change: 1.4,       // смен символа в секунду на ячейку
    wordSize: 0.8,     // кегль слова — доля высоты ленты (телефон — wordSizeMobile)
    wordSizeMobile: 0.72, // телефон: лента 20vw, слово крупнее 0,6 круга 5, иначе в мелкой ячейке не читается; буквы в ленте (tz/site_r6.md, п.1)
    codeBase: 0.62,    // плотность кода в ленте
    codeVar: 0.22,     // разброс плотности (шум)
    hole: 0.35,        // порог маски: где буква плотнее — пустота
    bold: 3,           // пустота шире буквы на столько px с каждой стороны: слово читается мелкой ячейкой
    track: 0.08,       // разрядка слов, доля кегля
    backCell: 0.85,    // задняя лента: ячейка кода — доля передней (символы мельче на 15 %); толщина лент одна (схема продюсера)
    mobileBelow: 900
  };
  const LOGO_MARKS = ['cross', 'ring', null, 'cross', 'ring', null]; // знаки выдуманных логотипов, как в образце

  // Glyph.Tape меряет холст через getBoundingClientRect, а он у повёрнутой ленты — описанный прямоугольник.
  // Подаём движку «холст» с размером без поворота (offsetWidth/offsetHeight); рисование — в настоящий холст.
  Blocks.define('tapes', {
    html: X => `
  <section class="b-tapes" id="tapes" aria-label="${Blocks.esc(Blocks.plain(X.label))}">
    <i class="rail-v" aria-hidden="true"></i>
    <p class="hud rail-mark">${Blocks.rich(X.mark)}</p>
    <div class="tapes-cross">
      <div class="tape tape-b"><canvas aria-hidden="true"></canvas></div>
      <div class="tape tape-a"><canvas aria-hidden="true"></canvas></div>
    </div>
    <ul class="tapes-sr">${(X.stack || []).map(s => `<li>${Blocks.rich(s)}</li>`).join('')}</ul>
    <ul class="tapes-sr">${(X.logos || []).map(s => `<li>${Blocks.rich(s)}</li>`).join('')}</ul>
  </section>`,
    mount(host, X, C) {
      C = Object.assign({}, DEF, C);
      const sec = host.querySelector('.b-tapes');
      const mobile = () => innerWidth <= C.mobileBelow;
      // замедление — только мышью (компьютер): касание на телефоне ленту не трогает (tz/site_r1.md, А3)
      const mouse = matchMedia('(hover: hover) and (pointer: fine)');
      const slow = (s, on) => e => { if (e.pointerType === 'mouse' && mouse.matches) s.goal = on ? C.hoverSlow : 1; };

      // полоса слов-пустот: слова подряд, ширина полосы = период ленты
      function strip(words, marks, h) {
        const size = Math.round(h * (mobile() ? C.wordSizeMobile : C.wordSize));
        const parts = words.map((w, i) => Glyph.textMask(Blocks.plain(w), { size, weight: 700, mark: marks ? marks[i % marks.length] : null, pad: 1.1, track: size * C.track }));
        const total = parts.reduce((a, p) => a + p.w, 0);
        return { total, h: parts[0].h, at(x, y) { x = ((x % total) + total) % total; for (const p of parts) { if (x < p.w) return p.at(x, y); x -= p.w; } return 0; } };
      }

      const tapes = [
        [host.querySelector('.tape-a'), X.stack || [], null, 1, 1],
        [host.querySelector('.tape-b'), X.logos || [], LOGO_MARKS, -1, C.backCell]
      ].map(([el, words, marks, dir, k]) => {
        const f = T.fine(), cell = { cellW: f.cellW * k, cellH: f.cellH * k, fs: f.fs * k }; // задняя: вся сетка мельче, пропорции ячейки те же
        const cv = el.querySelector('canvas');
        const tape = Glyph.Tape(cv, Object.assign({
          unrotated: true,                      // холст повёрнут (+12° / −6,6°)
          speed: C.speed * dir, change: C.change,
          mask: h => strip(words, marks, h),
          density: (x, y, t, m, h) => {
            const yy = y - (h - m.h) / 2, b = C.bold;
            if (m.at(x, yy) > C.hole || m.at(x - b, yy) > C.hole || m.at(x + b, yy) > C.hole || m.at(x, yy - b) > C.hole) return 0; // слово — пустота
            return C.codeBase + Glyph.noise(x, y, t) * C.codeVar;
          }
        }, cell));
        const s = { el, cv, tape, k: 1, goal: 1, vt: 0 };
        el.addEventListener('pointerenter', slow(s, true));
        el.addEventListener('pointerleave', slow(s, false));
        return s;
      });
      // переплетения больше нет (tz/site_r4.md, п.6): порядок слоёв жёсткий, Б всегда под А (tapes.css)

      // своё «время» ленты: скорость меняется плавно, сдвиг не прыгает
      let last = 0, w0 = innerWidth;
      M2.loop(sec, now => {
        const dt = last ? Math.min(64, now - last) : 16; last = now;
        tapes.forEach(s => {
          s.k += (s.goal - s.k) * (1 - Math.exp(-dt / C.easeMs));
          s.vt += dt * s.k;
          s.tape.draw(s.vt);
        });
      });
      // слова мерятся шрифтом сайта: пересобрать, когда он пришёл, и при смене ширины (телефон ↔ компьютер)
      document.fonts && document.fonts.ready.then(() => tapes.forEach(s => s.tape.reset()));
      addEventListener('resize', () => { if (Math.abs(innerWidth - w0) > 40) { w0 = innerWidth; tapes.forEach(s => s.tape.reset()); } });
      return null;
    }
  });
})();
