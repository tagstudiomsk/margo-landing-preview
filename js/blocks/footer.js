// Блок «footer» — подвал (tz/site_full.md, раздел 7). Тексты — CONTENT.footer, ручки — CONFIG.footer (по умолчанию — DEF), вид — css/blocks/footer.css.
// Последний экран страницы целиком (подвал не ниже экрана: кнопка заявки над ним уходит из-под шапки).
// Круг 4 (tz/site_r4.md п.14, SLOVA ч.28): группа «знак + текст» по центру экрана — пустоты слева и справа поровну;
// знак «М» из кода (плотная карта logoMFine ниже, мелкая ячейка), рельса сайта кончается точкой у знака;
// справа от знака — название компании текстом (заглушка), тихий слоган, HUD «07 / 07»; внизу строка © и политика. Большого логотипа нет.
// Круг 6 (tz/site_r6.md п.6): соцсети вернули — значки (свои SVG) в группе под названием и слоганом, цель 48×48, ссылки-заглушки.
// Наведение мыши: код знака сначала доходит до полной яркости (волна снизу вверх), потом под символами проявляется
// настоящий логотип (assets/brand/logo_m_white.png), а символы гаснут; мышь ушла — тот же путь назад.
// Круг 5 (tz/site_r5.md п.12): логотип не #FFF, а маска цветом --ink-1 с прозрачностью logoAlpha; показ не больше
// половины исходника (692×846 → ≤346×423 CSS px, высоту знака держит footer.css), на экране 2× край ровный.
// Касание: логотип на holdMs после нажатия. «Меньше движения» — смена мгновенная.
// Холодная дымка .lit — за знаком «М» (финал рифмуется с MARGO в начале кейса).
(function () {
  const DEF = {
    pulseMs: 4200,  // период «дыхания» знака «М», мс (медленно)
    low: 0.35,      // яркость знака на выдохе (доля)
    wave: 0.35,     // насколько волна бежит по знаку снизу вверх (0 — дышит целиком)
    fps: 15,        // обновлений кода в секунду
    change: 0.9,    // смен символа в секунду на ячейку
    buildMs: 750,   // сборка кода в логотип (и обратно), мс
    holdMs: 1500,   // на касании логотип держится после нажатия, мс
    bright: 0.45,   // доля сборки, за которую символы доходят до полной яркости; остаток — проявление логотипа под ними
    logoAlpha: 0.85 // прозрачность логотипа (цвет --ink-1): на шаг тише белого текста
  };

  // знак «М» плотнее, чем logoM (40×27, маска): 72×53, 10 уровней — край сглажен, внутри полная плотность.
  // Снято со своего файла assets/brand/logo_m_white.png (уменьшение с усреднением), сетка под мелкую ячейку (6×10 → aspect .6)
  window.GLYPH_MAPS = window.GLYPH_MAPS || {};
  window.GLYPH_MAPS.logoMFine = { cols: 72, rows: 53, aspect: 0.6, mode: 'density', levels: 10, src: 'logo_m_white.png (footer.js)',
    data: "000000000000000000000000000000000000000000000000000000000000000000000143\n000000000000000000000000000000000000000000000000000000000000000000036960\n000000000000000000000000000000000000000000000000000000000000000014899710\n000000000000000000000000000000000000000000000000000000000000002699998100\n000000000000000000000000000000000000000000000000000000000000379999982000\n000000000000000000000000000000000000000000000000000000000038999999930000\n000000000000000000000000000000000000000000000000000000004899999999400000\n000000000000000000000000000000000000000000000000000000489999999995000000\n000000000000000000000000000000000000000000000000000048999999999950000000\n000000000000000000000000000000000000000000000000004899999999999600000000\n000000000000000000000000000000000000000000000000389999999999996000000000\n000000000000000000000000000000000000000000000027999999999999960000000000\n000000000000000000000000000000000000000000002799999999999999600000000000\n000000000000000000000000000000000000000000159999999999999997000000000000\n000000000000000000000000000000000000000004899999999999999971000000000000\n000788888888888610000000000000000000000279999999999999999712000000000000\n000899999999999982000000000000000000016999999999999999997137000000000000\n000899999999999998300000000000000000499999999999999999971597000000000000\n000899999999999999940000000000000038999999999999999999616998000000000000\n000899999999999999995000000000001699999999999999999995279998000000000000\n000899999999999999999610000000049999999999999999999942899998000000000000\n000899999999999999999971000002799999999999999999999339999998000000000000\n000899999999899999999998200169999999999999999999982499999998000000000000\n000899999997189999999999943899999999999999999999614999999998000000000000\n000899999997017999999999999999999999999999999994006999999998000000000000\n000899999997001699999999999999999999999999999820006999999998000000000000\n000899999998000059999999999999999999999999996100006999999998000000000000\n000899999998000005999999999999999999999999950000006999999998000000000000\n000899999998000000499999999999999999999998200000006999999998000000000000\n000899999998000000039999999999999999999971000000006999999998000000000000\n000899999998000000003899999999999999999500000000006999999998000000000000\n000899999998000000000289999999999999983000000000006999999998000000000000\n000899999998000000000017999999999999610000000000006999999998000000000000\n000899999998000000002101799999999994000000000000006999999998000000000000\n000899999998000000049820069999999820000000000000006999999998000000000000\n000899999998000000599982006999996100000000000000006999999998000000000000\n000899999998000006999999300599830000000000000000006999999997000000000000\n000899999998000179999996200047100000000000000000006999999997000000000000\n000899999997001799999720000000000000000000000000006999999997000000000000\n000899999997028999984000000000000000000000000000006999999997000000000000\n000899999997289999610000000000000000000000000000006999999997000000000000\n000899999999999983000000000000000000000000000000006999999997000000000000\n000899999999999500000000000000000000000000000000006999999998000000000000\n000899999999961000000000000000000000000000000000006999999998000000000000\n000565566998300000000000000000000000000000000000003555555565000000000000\n000000017961000000000000000000000000000000000000000000000000000000000000\n000000289300000000000000000000000000000000000000000000000000000000000000\n000002871000000000000000000000000000000000000000000000000000000000000000\n000028400000000000000000000000000000000000000000000000000000000000000000\n000372000000000000000000000000000000000000000000000000000000000000000000\n003510000000000000000000000000000000000000000000000000000000000000000000\n033000000000000000000000000000000000000000000000000000000000000000000000\n220000000000000000000000000000000000000000000000000000000000000000000000" };

  // соцсети (круг 6 п.6, возврат из 3c2da13): свои простые монохромные значки 24×24, линия currentColor (нарисованы для сайта, не фирменные файлы)
  const ICONS = {
    Telegram: '<path d="M3.5 11.6 20 5l-2.8 14-5-3.7-2.7 2.6.3-4.1 6.9-6.3-8.6 5.2z"/>',
    LinkedIn: '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M8 10.5V17M8 7.4v.1M11.5 17v-6.5M11.5 13.2c0-1.6 1.1-2.7 2.5-2.7s2.4 1 2.4 2.7V17"/>',
    X: '<path d="M5 4.5h3.6L19 19.5h-3.6zM18.6 4.5 13.6 10M10.4 13.9 5.4 19.5"/>',
    GitHub: '<path d="M6.6 9.4 6.2 4.8l3.4 2.1a8.3 8.3 0 0 1 4.8 0l3.4-2.1-.4 4.6c.7.9 1.1 2 1.1 3.2 0 3.7-2.9 6.4-6.5 6.4s-6.5-2.7-6.5-6.4c0-1.2.4-2.3 1.1-3.2z"/><path d="M10 13.2v.1M14 13.2v.1"/>'
  };
  const icon = n => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[n] || '<circle cx="12" cy="12" r="7"/>'}</svg>`;
  // ссылка-заглушка (#): с подсказкой, нажатие не уносит в начало (mount)
  const stub = href => href === '#' ? ' title="заглушка" data-stub' : '';

  // клетки сборки: порядок — снизу вверх с разбросом (рифма с волной дыхания), без случайности между кадрами
  const order = (c, r, rows) => 0.55 * M2.hash(c, r, 31) + 0.45 * (1 - r / Math.max(1, rows - 1));

  Blocks.define('footer', {
    html: X => {
      const n = ((window.CONFIG && CONFIG.order) || []).filter(b => b !== 'hero').length || 7;
      const pad = k => String(k).padStart(2, '0');
      const ticks = Array.from({ length: n }, () => '<i></i>').join('');
      return `<footer class="b-footer" id="footer" aria-label="${Blocks.esc(Blocks.plain(X.label))}">
      <i class="rail-v ft-rail" aria-hidden="true"></i>
      <p class="hud rail-mark">${Blocks.rich(X.mark)}</p>
      <div class="wrap ft-wrap">
        <div class="ft-main">
          <div class="ft-m lit" aria-hidden="true"><canvas></canvas><span class="corners"></span></div>
          <div class="ft-side">
            <p class="ft-name">${Blocks.rich(X.company)}</p>
            ${X.slogan ? `<p class="ft-slogan">${Blocks.rich(X.slogan)}</p>` : ''}
            ${(X.social || []).length ? `<ul class="ft-social">${X.social.map(([name, href]) => `<li><a class="ft-icon" href="${Blocks.esc(href)}" aria-label="${Blocks.esc(Blocks.plain(name))}"${stub(href)}>${icon(Blocks.plain(name))}</a></li>`).join('')}</ul>` : ''}
            <p class="hud ft-scale" aria-hidden="true"><span>${pad(n)} / ${pad(n)}</span><span class="ft-ticks">${ticks}</span></p>
          </div>
        </div>
        <div class="ft-bottom">
          <div class="ft-legal">
            <p class="ft-copy">${Blocks.rich(X.copy)}</p>
            <a class="link ft-policy" href="${Blocks.esc(X.policyHref)}"${stub(X.policyHref)}>${Blocks.rich(X.policy)}</a>
          </div>
        </div>
      </div>
    </footer>`;
    },

    mount(host, X, C) {
      C = Object.assign({}, DEF, C);
      const foot = host.querySelector('.b-footer');
      const mBox = foot.querySelector('.ft-m'), cv = mBox.querySelector('canvas');

      // заглушки не уносят страницу в начало
      foot.querySelectorAll('a[data-stub]').forEach(a => a.addEventListener('click', e => e.preventDefault()));

      // рельса кончается точкой у знака «М» — на середине его высоты
      function railEnd() {
        const fr = foot.getBoundingClientRect(), mr = mBox.getBoundingClientRect();
        foot.style.setProperty('--ft-end', Math.round(mr.top - fr.top + mr.height / 2) + 'px');
      }
      railEnd();
      addEventListener('resize', () => { railEnd(); dirty = true; });
      document.fonts && document.fonts.ready.then(railEnd);

      // настоящий логотип: тот же файл, с которого снята карта logoMFine (обрезан по знаку)
      const img = new Image();
      let imgOk = false;
      img.decoding = 'async';
      img.onload = () => { imgOk = true; };
      img.src = 'assets/brand/logo_m_white.png';

      // p — доля собранного логотипа (0 — код, 1 — логотип), goal — куда идём
      let p = 0, goal = 0, prevT = 0, last = -1e9, dirty = true, holdTimer = 0;
      function want(g) { if (goal !== g) { goal = g; dirty = true; if (M2.reduced) { p = g; draw(performance.now()); } } }
      mBox.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') want(1); });
      mBox.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') want(0); });
      mBox.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'touch') return;
        want(1);
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => want(0), C.holdMs);
      });

      // знак «М» из кода: плотный, медленно дышит, волна идёт снизу вверх; при сборке клетки по очереди становятся логотипом
      let samp = null, sw = 0, sh = 0, box = null;
      const fine = T.fine();
      const field = Glyph.Field(cv, (x, y, t, c, r) => {
        const v = samp ? samp(x, y) : 0;
        if (v <= 0) return 0;
        const ph = (t / C.pulseMs) * Math.PI * 2 + (sh ? (1 - y / sh) * C.wave * Math.PI * 2 : 0);
        const k = M2.reduced ? 1 : C.low + (1 - C.low) * (0.5 + 0.5 * Math.cos(ph));
        let out = v * (0.7 + 0.3 * k);
        if (p > 0) {
          const o = order(c, r, rows), a = Math.min(1, p / C.bright), b = M2.clamp((p - C.bright) / (1 - C.bright));
          out += (v - out) * M2.clamp((a - 0.5 * o) / 0.5);  // 1) фронт снизу вверх доводит клетку до полной яркости (v — пик дыхания)
          out *= 1 - M2.clamp((b - 0.5 * o) / 0.5);          // 2) под символами проявляется логотип, символы гаснут тем же порядком
        }
        return out;
      }, Object.assign({ change: C.change }, fine));
      let rows = 1;

      // прямоугольник знака — как у mapSampler (вписан по пропорции карты, по центру)
      function fitBox(w, h) {
        const m = window.GLYPH_MAPS.logoMFine, ar = (m.cols * m.aspect) / m.rows;
        let bw = w, bh = w / ar;
        if (bh > h) { bh = h; bw = h * ar; }
        return { x: (w - bw) / 2, y: (h - bh) / 2, w: bw, h: bh };
      }

      // логотип-маска: PNG → отдельный холст размера показа × dpr, залит --ink-1 (source-in); строится один раз на размер
      const tint = document.createElement('canvas');
      let tintKey = '';
      function tinted(dpr) {
        const tw = Math.round(box.w * dpr), th = Math.round(box.h * dpr), key = tw + 'x' + th;
        if (key !== tintKey) {
          tint.width = tw; tint.height = th;
          const t = tint.getContext('2d');
          t.imageSmoothingQuality = 'high';
          t.drawImage(img, 0, 0, tw, th); /* пропорции-ок: 43.2/53 = 692/846 (место — box знака × dpr, карта 72×0.6 / 53 снята с этого PNG) */
          t.globalCompositeOperation = 'source-in';
          t.fillStyle = T.ink;
          t.fillRect(0, 0, tw, th);
          tintKey = key;
        }
        return tint;
      }

      function draw(t) {
        const busy = p !== goal;
        if (!M2.reduced) {
          const dt = Math.min(100, t - (prevT || t)); prevT = t;
          if (busy) p = goal > p ? Math.min(goal, p + dt / C.buildMs) : Math.max(goal, p - dt / C.buildMs);
          // в покое код обновляется fps раз в секунду; во время сборки — каждый кадр
          if (!busy && !dirty && t - last < 1000 / C.fps - 1) return;
          if (p === 1 && !dirty && !busy) return; // логотип собран и стоит — перерисовывать нечего
        }
        last = t; dirty = false;
        const r = cv.getBoundingClientRect();
        if (!samp || r.width !== sw || r.height !== sh) {
          sw = r.width; sh = r.height;
          samp = Glyph.mapSampler('logoMFine', { x: 0, y: 0, w: sw, h: sh });
          box = fitBox(sw, sh);
          rows = Math.max(1, Math.floor(sh / fine.cellH));
        }
        field.draw(t); // чистит холст и рисует код (на второй фазе символы гаснут)
        const b = M2.clamp((p - C.bright) / (1 - C.bright));
        if (b <= 0 || !imgOk) return;
        const { ctx, dpr } = M2.fit(cv);
        ctx.save();
        ctx.globalCompositeOperation = 'destination-over'; // логотип ПОД символами: код светлее знака, «негатива» нет
        ctx.globalAlpha = C.logoAlpha * b * b * (3 - 2 * b);
        ctx.drawImage(tinted(dpr), box.x, box.y, box.w, box.h); /* пропорции-ок: 43.2/53 = 692/846 (холст-маска снят с этого PNG в размер box × dpr) */
        ctx.restore();
      }
      if (M2.reduced) {
        const once = () => { samp = null; draw(0); railEnd(); };
        requestAnimationFrame(once);
        img.addEventListener('load', () => { if (p > 0) draw(0); });
        addEventListener('resize', once);
      } else M2.loop(mBox, draw);
    }
  });
})();
