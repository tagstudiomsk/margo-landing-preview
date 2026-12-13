// Блок «team» — команда (tz/site_full.md, раздел 5). Тексты — CONTENT.team, ручки — CONFIG.team (по умолчанию — DEF), вид — css/blocks/team.css.
// 4 бейджа: 'glass' — стеклянный на ленточке, 'code' — цифровой: рамка-линия, код только в окне фото.
// Без среза угла (обычный радиус --r). Появление одно — общий переход системы Mat.play, бейджи по очереди.
// Вместо фото — силуэт человека из кода (карта teamBust ниже, мелкая ячейка); силуэты не близнецы: зеркало, масштаб и посадка по очереди (VARIANTS), все четыре попарно разные.
// HUD на экране — не больше трёх: метка рельсы и «n = 04»; должность — обычный мелкий текст, не HUD. О заглушках скажет README.
(function () {
  const DEF = {
    stagger: 160,     // мс между бейджами при появлении
    threshold: 0.2,   // доля блока в кадре, когда бейджи начинают появляться
    photoFps: 15,     // код в «фото»: обновлений в секунду
    photoChange: 1.1, // код в «фото»: смен символа в секунду на ячейку
    photoGain: 1.15,  // яркость силуэта
    assembleMs: 1400, // за сколько силуэт собирается из кода после появления бейджа
    hoverGain: 0.25,  // наведение: силуэт плотнее на эту долю
    bgFps: 12,        // тихий код за стеклом (стеклу нужно, что размывать)
    bgLevel: 0.55     // порог шума фона: выше — код реже
  };

  // силуэт «голова + плечи», контровой свет справа (нарисован скриптом по формуле: эллипс головы, шея, плечи; яркость края — от расстояния до контура)
  window.GLYPH_MAPS = window.GLYPH_MAPS || {};
  window.GLYPH_MAPS.teamBust = { cols: 32, rows: 30, aspect: 0.75, mode: 'density', levels: 10, src: 'нарисовано (team.js)',
    data: "00000000000000000000000000000000\n00000000000000000000000000000000\n00000000000000000000000000000000\n00000000000000000000000000000000\n00000000000001244210000000000000\n00000000000134434454100000000000\n00000000001332222233520000000000\n00000000014322222223451000000000\n00000000023222222222353000000000\n00000000033222222222344000000000\n00000000033222212222344000000000\n00000000023222222222354000000000\n00000000014322222222362000000000\n00000000002332222223530000000000\n00000000000143222345200000000000\n00000000000013433431000000000000\n00000000000002433420000000000000\n00000000000002433420000000000000\n00000000000002433420000000000000\n00000000000002433420000000000000\n00000000001233322344420000000000\n00000000233222222223345410000000\n00000012222222222222223443000000\n00000122222222211222222234410000\n00002222111111111111122222451000\n00012111111111111111111112244000\n00111111111111111111111111224200\n00111111111111111111111111122410\n00111111111111111111111111112320\n01111111111111111111111111111220" };

  // варианты силуэта по бейджам: m — зеркало (свет слева), s — масштаб карты (больше 1 — ближе, макушка у края кадра),
  // ax/ay — посадка в кадре (0 — к левому/верхнему краю, 1 — к правому/нижнему). Масштабы все разные; четвёртый — крупный план, сдвинут вбок
  const VARIANTS = [{ m: 0, s: 1 }, { m: 1, s: 1.18 }, { m: 1, s: 0.88 }, { m: 0, s: 1.4, ax: 0.08, ay: 0.45 }];

  const pad2 = n => String(n).padStart(2, '0');

  function badge(p, i, X) {
    const [name, role, kind] = p;
    const code = kind === 'code';
    return `<li class="tm-slot ${code ? 'is-code' : 'is-glass'}" style="--i:${i}">
      ${code ? '' : '<span class="tm-strap" aria-hidden="true"><i></i></span>'}
      <article class="tm-badge ${code ? 'tm-code frame' : 'glass'}" data-mat data-mat-density="0.4">
        ${code ? '<span class="corners" aria-hidden="true"></span>' : '<span class="tm-hole" aria-hidden="true"></span>'}
        <div class="tm-photo" aria-hidden="true"><canvas></canvas></div>
        <h3 class="t-h3 tm-name"><span class="tm-ph">${Blocks.rich(name)}</span></h3>
        <p class="tm-role"><span class="tm-ph">${Blocks.rich(role)}</span></p>
        <p class="tm-line"><span class="tm-ph">${Blocks.rich(X.line)}</span></p>
      </article>
    </li>`;
  }

  Blocks.define('team', {
    html: X => `<section class="b-team" id="team" aria-label="${Blocks.esc(Blocks.plain(X.label))}">
      <canvas class="tm-bg" aria-hidden="true"></canvas>
      <i class="rail-v" aria-hidden="true"></i>
      <p class="hud rail-mark">${Blocks.rich(X.mark)}</p>
      <div class="wrap tm-wrap">
        <div class="tm-head">
          <h2 class="t-h2">${Blocks.rich(X.title)}</h2>
          <p class="hud tm-count" aria-hidden="true">n = ${pad2(X.people.length)}</p>
        </div>
        <ul class="tm-grid lit">${X.people.map((p, i) => badge(p, i, X)).join('')}</ul>
      </div>
    </section>`,

    mount(host, X, C) {
      C = Object.assign({}, DEF, C);
      const sec = host.querySelector('.b-team');
      const slots = [...sec.querySelectorAll('.tm-slot')];
      const draws = [];

      // тихий код за стеклом: редкие символы, гаснут к краям блока (маска в CSS)
      const bg = Glyph.Field(sec.querySelector('.tm-bg'), (x, y, t) => {
        const n = Glyph.noise(x, y * 0.7 - t * 0.02, t);
        return n > C.bgLevel ? (n - C.bgLevel) * 1.3 : 0;
      }, { change: 0.8, fps: C.bgFps });
      draws.push(t => bg.draw(t));

      slots.forEach((slot, i) => {
        const vr = VARIANTS[i % VARIANTS.length];
        const card = slot.querySelector('.tm-badge');
        const pcv = slot.querySelector('.tm-photo canvas');
        const st = { born: M2.reduced ? -1e9 : null, hover: 0, aim: 0, samp: null, w: 0, h: 0 };
        slot._st = st;
        card.addEventListener('pointerenter', () => { st.aim = 1; });
        card.addEventListener('pointerleave', () => { st.aim = 0; });
        const seed = (Math.random() * 1000) | 0;
        const photo = Glyph.Field(pcv, (x, y, t, c, r) => {
          let v = st.samp ? st.samp(x, y) : 0;
          if (v <= 0) return 0;
          // сборка: ячейки проявляются по очереди, сверху вниз с разбросом
          if (st.born == null) return 0;
          const p = (performance.now() - st.born) / C.assembleMs;
          if (p < 1) { const k = 0.55 * (st.h ? y / st.h : 0) + 0.45 * M2.hash(c, r, seed); if (p < k) return 0; }
          return v * C.photoGain * (1 + C.hoverGain * st.hover);
        }, Object.assign({ change: C.photoChange, fps: C.photoFps }, T.fine()));
        draws.push(t => {
          const r = pcv.getBoundingClientRect();
          if (r.width !== st.w || r.height !== st.h) { st.w = r.width; st.h = r.height; const W = r.width, base = Glyph.mapSampler('teamBust', { x: 0, y: 0, w: W, h: r.height, ax: vr.ax ?? 0.5, ay: vr.ay ?? 1, scale: vr.s });
            st.samp = vr.m ? (x, y) => base(W - x, y) : base; }
          st.hover = M2.lerp(st.hover, st.aim, 0.12);
          photo.draw(t);
        });
      });

      // появление: одно — общий переход системы (срез → символы → предмет), без своего сдвига и прозрачности
      function show() {
        slots.forEach((slot, i) => setTimeout(() => {
          Mat.play(slot.querySelector('.tm-badge'));
          slot._st.born = performance.now();
        }, i * C.stagger));
      }
      if (M2.reduced) { slots.forEach(s => { s._st.born = -1e9; s.querySelector('.tm-badge').classList.add('is-in'); }); }
      else M2.inView(sec.querySelector('.tm-grid'), show, C.threshold);

      // кадры: один цикл на блок; «меньше движения» — один неподвижный кадр (и при смене размера)
      if (M2.reduced) {
        const once = () => draws.forEach(d => d(0));
        requestAnimationFrame(once);
        addEventListener('resize', once);
        document.fonts && document.fonts.ready.then(once);
      } else M2.loop(sec, t => draws.forEach(d => d(t)));
    }
  });
})();
