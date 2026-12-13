// Блок «первый экран». Тексты — CONTENT.hero, ручки — CONFIG.hero, вид — css/blocks/hero.css.
// (ТЗ блока 1, правки круг 1): тезис + сменяющиеся уточнения, MARGO в тени снизу,
// купол шлема ниже строки уточнений (круг 4: зазор --s-6), луч из глаз с белым кодом внутри (на шлеме кода нет).
// Первый такт после загрузки: глаза загораются → луч растёт за --t-3 → только потом первая смена уточнения.
// Всё движение — в одном цикле M2.loop на первом экране: вне экрана стоит.
(function () {
  // геометрия кадров MARGO, доли стороны кадра (замер по assets/margo2: work/b1_tools/head_geo.py, visor_all.py)
  // headTop — верх купола; visorTop — верх тёмного стекла у m_c (у взгляда вверх до 0.233); дом — эллипс головы
  // круг 5 (п.16): headTop 0.21 → 0.203 — самая высокая макушка по всем кадрам (m_d 0.204, m_c 0.209, m_uu 0.212; порог яркости 25, как у замера Дизайнера)
  const G = { visorCy: 0.39, visorRx: 0.2, visorRy: 0.135, headTop: 0.203, visorTop: 0.261, visorUp: 0.233, eyeY: 0.413, eyeHalfW: 0.116, mBottom: 0.885, domeCy: 0.40, domeRx: 0.235, domeRy: 0.19 };

  function init(o, X, C) {
    // круг 5 (п.16): строка уточнений в одну строку (nowrap); фраза шире строки — её короткий вариант X.rotShort[i]
    const FULL = X.rot.map(Blocks.plain), SHORT = FULL.map((p, i) => (X.rotShort && X.rotShort[i]) ? Blocks.plain(X.rotShort[i]) : p);
    let PHRASES = FULL.slice();
    const SWAP = C.swapMs, SWAP_REDUCED = C.swapReducedMs; // мс между уточнениями
    const MG = C.margo, B = C.beam;
    const hero = o.hero, title = o.title, rotEl = o.rot, header = o.header;
    const stage = o.stage, beams = o.beams, warm = o.warm, codeCv = o.code, ghostCv = o.ghost;
    const tag = o.tag, tagVal = o.tagVal, lead = o.lead, rail = o.rail;
    const rootCss = () => getComputedStyle(document.documentElement);
    const tok = n => parseFloat(rootCss().getPropertyValue(n)) || 0;

    const mg = Margo.mount(stage, { base: MG.base, eyeY: G.eyeY, alt: X.margoAlt, gazeMs: MG.gazeMs, hold: MG.hold, fadeMs: MG.fadeMs, blink: MG.blink });
    const offs = window.MARGO_FRAMES || { m_c: [0, 0] };
    const box = stage.querySelector('.margo-frames');
    const imgs = [...box.querySelectorAll('img')];
    const mc = imgs.find(im => /m_c\.webp$/.test(im.getAttribute('src') || '')) || imgs[0];
    const okImg = im => !!im && !!im.getAttribute('src') && im.complete && im.naturalWidth > 0;
    const byName = {};
    imgs.forEach(im => { const m = (im.getAttribute('src') || '').match(/(m_[a-z0-9_]+)\.webp$/); if (m) byName[m[1]] = im; });

    // ── порядок загрузки: сначала m_c и шрифты, потом остальные кадры ──
    // src остальных снимаем в том же такте, что и Margo.mount: запрос ещё не ушёл
    imgs.forEach(im => { if (im !== mc && !im.complete) { im.dataset.src = im.getAttribute('src'); im.removeAttribute('src'); } });
    let released = false;
    function release() {
      if (released) return; released = true;
      imgs.forEach(im => { if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } });
    }
    const mcSettled = new Promise(r => { if (mc.complete) r(); else { mc.addEventListener('load', r, { once: true }); mc.addEventListener('error', r, { once: true }); } });
    const fontsReady = (window.Loader && Loader.fontsReady) || Promise.resolve();
    Promise.all([mcSettled, fontsReady]).then(release);
    setTimeout(release, window.CONFIG.loader.hardMs); // центр так и не пришёл — не держим остальные дольше предела загрузки

    // ── раскладка: текст сверху, купол головы ниже строки уточнений на --s-6, визор и глаза чистые ──
    let L = null;
    let rotHalfW = 200;
    function measureRot() {
      // ширина самого длинного уточнения: дыра в коде под ним одна на все фразы
      const c = document.createElement('canvas').getContext('2d');
      rotEl.parentElement.style.removeProperty('--rot-fs'); // мерим от размера по токену
      const cs = getComputedStyle(rotEl);
      c.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      const ls = parseFloat(cs.letterSpacing) || 0;
      const wOf = p => c.measureText(p).width + ls * p.length;
      // место строки за вычетом каретки: длинная фраза не влезает — берём короткую (перенос по одной каретке исключён)
      const rp = rotEl.parentElement, caret = rp.querySelector('.hero-caret');
      const cw = caret ? caret.offsetWidth + (parseFloat(getComputedStyle(caret).marginLeft) || 0) : 0;
      const avail = rp.clientWidth - cw;
      const prev = PHRASES[pi];
      PHRASES = FULL.map((p, i) => wOf(p) <= avail ? p : SHORT[i]);
      if (!scr && rotEl.textContent === prev && prev !== PHRASES[pi]) rotEl.textContent = PHRASES[pi];
      // круг 6 (м4): поле строки — от рельсы + --s-4 (hero.css); не влезает и короткая (320) — строка чуть мельче, а не за поле
      let fs = parseFloat(cs.fontSize), maxW = Math.max(...PHRASES.map(wOf));
      if (maxW > avail && maxW > 0) {
        const k = Math.floor(avail / maxW * 1000) / 1000;
        fs = Math.floor(fs * k * 10) / 10;
        rp.style.setProperty('--rot-fs', fs + 'px');
        maxW *= k;
      }
      rotHalfW = maxW / 2 + fs * 2.2;
    }
    function layout() {
      const vw = hero.clientWidth, vh = hero.clientHeight;
      const mobile = vw < MG.mobileBelow;
      const headH = header ? header.offsetHeight : tok('--s-8');
      const s3 = tok('--s-3'), s6 = tok('--s-6'), s7 = tok('--s-7');
      const minTop = headH + (mobile ? s6 : s7);
      hero.style.setProperty('--hero-top', minTop + 'px');
      measureRot();
      const hr = hero.getBoundingClientRect();
      const rg = document.createRange(); rg.selectNodeContents(title);
      const rects = [...rg.getClientRects()].filter(r => r.width > 1);
      // строка уточнений: низ прямоугольника текста (с кареткой) — от него до макушки --s-6 (круг 5, п.16)
      const rp = rotEl.parentElement, rb = rp.getBoundingClientRect();
      const rr = document.createRange(); rr.selectNodeContents(rp);
      const rpRects = [...rr.getClientRects()].filter(r => r.width > 1);
      const textBottom = rpRects.length ? Math.max(...rpRects.map(r => r.bottom)) : rb.bottom;
      const toRotBottom = Math.ceil(textBottom - hr.top - minTop); // от верха текста до низа прямоугольника строки уточнений
      const S0 = Math.min(MG.maxPx, vh * MG.maxVh, mobile ? vw * MG.maxVwMobile : vw * MG.maxVw);
      const bottom = vh * (mobile ? MG.bottomMobile : MG.bottom);             // ниже начинается уход в чёрный
      // круг 4 (site_r4 п.4): купол больше не заходит под строку — от букв строки до макушки не меньше --s-6
      let S = S0, headTop = 0, textTop = minTop;
      for (let i = 0; i < 2; i++) {
        const k = toRotBottom + s6;
        const want = bottom - (G.mBottom - G.headTop) * S0;
        const extra = want - (minTop + k);
        textTop = Math.round(minTop + (extra > 0 ? extra * (mobile ? MG.textLiftMobile : MG.textLift) : 0));
        headTop = textTop + k;
        S = Math.round(Math.max(MG.minPx, Math.min(S0, (bottom - headTop) / (G.mBottom - G.headTop))));
      }
      const top = Math.ceil(headTop - G.headTop * S);         // вверх не округляем: зазор не меньше --s-6
      hero.style.setProperty('--hero-top', textTop + 'px');
      hero.style.setProperty('--mg-s', S + 'px');
      hero.style.setProperty('--mg-y', top + 'px');
      const eyeY = top + G.eyeY * S;
      hero.style.setProperty('--eye-y', Math.round(eyeY) + 'px');

      // луч (круг 3): два мягких свечения, по одному из каждого глаза; длина — доля высоты головы (по кадру: beam.byFrame)
      const half = (mobile ? B.halfDegMobile : B.halfDeg) * Math.PI / 180;
      const headPx = 2 * G.domeRy * S;
      const H = Math.max(B.minReachPx, B.reachHead * headPx);     // длина при len = reachHead; по кадру — масштаб
      const W = 2 * H * Math.tan(half) * B.spread;
      hero.style.setProperty('--beam-w', Math.round(W) + 'px');
      hero.style.setProperty('--beam-h', Math.round(H) + 'px');
      // холст кода — квадрат вокруг глаз, луч может смотреть в любую сторону
      const cs_ = Math.round(2 * (H * 1.5 + 0.12 * S));
      const cx0 = Math.round(vw / 2 - cs_ / 2), cy0 = Math.round(eyeY - cs_ / 2);
      hero.style.setProperty('--code-x', cx0 + 'px');
      hero.style.setProperty('--code-y', cy0 + 'px');
      hero.style.setProperty('--code-s', cs_ + 'px');
      hero.style.setProperty('--warm-s', Math.round(S * B.warmSize) + 'px');

      // текст: в строках заголовка код реже; строка уточнений и HUD — дыры (кода нет)
      const boxes = rects.map(r => [r.left - hr.left - 6, r.top - hr.top, r.right - hr.left + 6, r.bottom - hr.top]);
      const holes = [[vw / 2 - rotHalfW, rb.top - hr.top - s3, vw / 2 + rotHalfW, rb.bottom - hr.top + s3]];
      L = { S, top, eyeY, cx: vw / 2, half, tanH: Math.tan(half), H, W, headPx, boxes, holes, mobile, vw, s3, cx0, cy0 };
      placeTag();
      [...hero.querySelectorAll('.hero-hud')].map(el => el.getBoundingClientRect()).filter(r => r.width > 0)
        .forEach(r => holes.push([r.left - hr.left - 12, r.top - hr.top - 8, r.right - hr.left + 12, r.bottom - hr.top + 8]));
      ghostSampler = null;
    }

    // метка луча справа от головы, выноска к краю купола; не помещается — прячем
    let tagFits = false;
    function placeTag() {
      if (!tag) return;
      const s8 = tok('--s-8'), s2 = tok('--s-2');
      const edge = L.cx + G.domeRx * L.S + s2;                // край купола справа
      const x = edge + s8;
      const y = L.top + (G.domeCy - G.domeRy * 0.55) * L.S;   // на уровне верха визора
      tag.style.left = Math.round(x) + 'px';
      tag.style.top = Math.round(y) + 'px';
      tag.style.setProperty('--lead-w', Math.round(x - edge) + 'px');
      tag.style.transform = 'translateY(-50%)';
      tag.style.display = '';
      const w = tag.offsetWidth;
      tagFits = !L.mobile && x + w <= L.vw - tok('--s-5');
      tag.style.display = tagFits ? '' : 'none';
    }

    // ── силуэт MARGO из кода (мелкая ячейка): на месте m_c, пока тот не пришёл ──
    let ghostOn = false, ghostSampler = null;
    const fine = T.fine();
    const ghost = Glyph.Field(ghostCv, (x, y, tt, c, r) => {
      if (!ghostSampler) { const s = ghostCv.getBoundingClientRect(); ghostSampler = Glyph.mapSampler('margoC', { x: 0, y: 0, w: s.width, h: s.height, ax: 0.5, ay: 0.5, scale: 1 }); /* карта из m_c без обрезки: силуэт 1:1 с кадром */ }
      const v = ghostSampler(x, y);
      return v > 0.1 ? 0.15 + v * 0.75 : 0;
    }, Object.assign({ change: C.ghostChange }, fine));
    function showGhost(on) {
      ghostOn = on;
      ghostCv.classList.toggle('is-on', on);
      if (on) { box.setAttribute('data-mat', ''); ghost.draw(performance.now()); }
    }
    function swapGhost() {
      // кадр пришёл: силуэт гаснет, MARGO появляется переходом системы (срез → символы → предмет)
      showGhost(false);
      if (window.Mat && !M2.reduced) Mat.play(box, () => box.removeAttribute('data-mat'));
      else box.removeAttribute('data-mat');
    }

    // ── луч по кадру MARGO: параметры из таблицы beam.byFrame, смешиваются с теми же долями, что и кадры ──
    const st = { g: 0, e: 0, a: 0, I: 1, len: B.reachHead, eyes: [[0.416, 0.415], [0.581, 0.415]], ox: 0, oy: 0 }; // g — рост 0..1, e — глаза 0..1
    const BF = B.byFrame || {};
    function beamOf(mix, blink) {
      let vx = 0, vy = 0, I = 0, len = 0, wsum = 0;
      const eyes = [[0, 0], [0, 0]];
      const add = (n, w) => {
        const f = BF[n] || BF.m_c; if (!f || w <= 0) return;
        const a = f.deg * Math.PI / 180;
        vx += Math.sin(a) * f.len * w; vy += Math.cos(a) * f.len * w; // круг 4: вес направления — длина луча кадра
        I += f.power * w; len += f.len * w; wsum += w;
        for (let k = 0; k < 2; k++) { eyes[k][0] += f.eyes[k][0] * w; eyes[k][1] += f.eyes[k][1] * w; }
      };
      (mix && mix.length ? mix : [['m_c', 1]]).forEach(([n, w]) => add(n, w * (1 - blink)));
      if (blink > 0) add('m_blink', blink);
      if (!wsum) return null;
      eyes.forEach(e => { e[0] /= wsum; e[1] /= wsum; });
      // кадры гасят друг друга (вектор ~0) — луч вниз, а не atan2(0,0) = 0° вверх
      const a = Math.hypot(vx, vy) < 1e-4 ? Math.PI : Math.atan2(vx, vy);
      return { a, I: I / wsum, len: len / wsum, eyes };
    }

    // ── код внутри луча: мелкая ячейка, гуще у глаз, мерцает; на визоре кода нет ──
    const field = Glyph.Field(codeCv, (x, y, tt, c, r) => {
      const Lc = L; if (!Lc || st.g <= 0 || st.I <= 0.01) return 0;
      x += Lc.cx0; y += Lc.cy0;                              // холст — квадрат вокруг глаз
      // визор: дыра — символы не на глазах и не на стекле
      const hx = (x - st.hcx) / st.hrx, hy = (y - st.hcy) / st.hry;
      if (hx * hx + hy * hy < 1) return 0;
      const ux = Math.sin(st.a), uy = -Math.cos(st.a);
      const Hn = Lc.H * st.len / B.reachHead * st.g, Wn = Lc.W / 2;
      if (Hn < 1) return 0;                                  // круг 5: взгляд прямо (len 0) — кода нет совсем
      let best = 0;
      for (const p of st.px) {                               // два глаза: берём ближе к оси
        const dx = x - p[0], dy = y - p[1];
        const along = dx * ux + dy * uy;
        if (along < 0 || along > Hn) continue;
        const cross = Math.abs(dx * uy - dy * ux);
        const u = along / Hn, w = cross / (Wn * (0.35 + 0.65 * u)); // ширина растёт от глаза
        const rr = u * u + w * w;                            // эллипс: мягко гаснет и по длине, и по ширине
        if (rr < 1) best = Math.max(best, (1 - rr) * (1 - u * 0.5));
      }
      if (best <= 0) return 0;
      const h = M2.hash(c, r, 3);
      let ph = tt * 0.00032 * (0.7 + 0.6 * h) + h * 5.3;
      ph -= Math.floor(ph);
      if (ph > 0.55) return 0;
      const life = Math.sin(Math.PI * ph / 0.55);
      const flick = 1 - B.flicker + B.flicker * M2.hash(c, r, (tt / 110) | 0); // мерцание
      let v = st.I * best * life * flick * B.codeGain;
      for (const b of Lc.holes) if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return 0;
      for (const b of Lc.boxes) if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) { v *= 0.4; break; }
      return v;
    }, Object.assign({ change: B.codeChange }, fine));

    // ── сменяющиеся уточнения (пересборка через символы, в том же цикле) ──
    let pi = 0, nextSwap = Infinity, scr = null;
    function scrambleStep(now) {
      const p = (now - scr.t0) / T.t3;
      let s = '';
      for (let i = 0; i < scr.len; i++) {
        const k = i / scr.len;
        if (p > k * 0.6 + 0.4) s += scr.to[i] || '';
        else if (p > k * 0.6) s += T.chars[(M2.hash(i, (now / 70) | 0, 9) * T.chars.length) | 0];
        else s += scr.from[i] || '';
      }
      rotEl.textContent = p >= 1 ? scr.to : s;
      if (p >= 1) scr = null;
    }

    // замер стоимости луча и кода (для отчёта): window.__heroPerf
    const perf = window.__heroPerf = { codeN: 0, codeSum: 0, codeMax: 0, frameN: 0, frameSum: 0, frameMax: 0 };
    const CODE_EVERY = 1000 / B.codeFps;
    let lastCode = -1e9, lastT = performance.now(), lastTag = 0, tagTxt = '';

    function place() {
      const x0 = L.cx - L.S / 2;
      const eyePx = st.eyes.map(e => [x0 + e[0] * L.S, L.top + e[1] * L.S]);
      const ex = (eyePx[0][0] + eyePx[1][0]) / 2, ey = (eyePx[0][1] + eyePx[1][1]) / 2;
      // свет начинается чуть впереди глаза (beam.fromEye): на самом глазу пелены нет
      const off = B.fromEye * L.S, ux = Math.sin(st.a), uy = -Math.cos(st.a);
      st.px = eyePx.map(p => [p[0] + ux * off, p[1] + uy * off]);
      // визор сдвигается с головой: центр — середина глаз
      st.hcx = ex; st.hcy = ey - (G.eyeY - G.visorCy) * L.S;
      st.hrx = G.visorRx * L.S; st.hry = G.visorRy * L.S;
      const k = st.len / B.reachHead * st.g;                // длина по кадру и рост при первом такте
      const op = (B.opacity * st.I * Math.min(1, st.g * 4)).toFixed(3);
      beams.forEach((el, i) => {
        const p = st.px[i];
        el.style.transform = `translate3d(${(p[0] - L.W / 2).toFixed(1)}px,${(p[1] - L.H).toFixed(1)}px,0) rotate(${st.a.toFixed(4)}rad) scaleY(${k.toFixed(3)})`; /* пропорции-ок: длина луча */
        el.style.opacity = op;
      });
      const ws = L.S * B.warmSize;
      warm.style.transform = `translate3d(${(ex - ws / 2).toFixed(1)}px,${(ey - ws / 1.6 / 2).toFixed(1)}px,0)`;
      warm.style.opacity = (B.warmOpacity * st.e * Math.max(0.3, st.I)).toFixed(3);
    }
    function tagText(now, force) {
      if (!tagFits || (!force && now - lastTag < 120)) return;
      lastTag = now;
      const deg = Math.round(st.a * 180 / Math.PI);
      const t = Blocks.plain(X.beamLabel) + ' · ' + (deg < 0 ? '−' : '') + Math.abs(deg) + '° · ' + Math.round(st.I * st.g * 100) + ' %';
      if (t !== tagTxt) { tagTxt = t; tagVal.textContent = t; }
    }

    measureRot();
    layout();
    place();

    // первый такт: ждём конец загрузки (или сразу, если её не было)
    const done = (window.Loader && Loader.done) || Promise.resolve();
    function arrive() {
      if (!okImg(mc)) {
        showGhost(true);
        const back = () => { if (okImg(mc)) swapGhost(); };
        mc.addEventListener('load', back, { once: true });
      }
    }

    if (M2.reduced) {
      // неподвижный кадр: MARGO смотрит прямо, луч стоит, код нарисован один раз; уточнения сменяются раз в 5 с без пересборки
      hero.classList.remove('is-dark');
      st.g = 1; st.e = 1;
      tag && tag.classList.add('is-on');
      rail && rail.classList.add('is-on');
      const still = () => { layout(); place(); field.draw(0); tagText(0, true); if (ghostOn) ghost.draw(0); };
      arrive();
      still();
      document.fonts && document.fonts.ready.then(still);
      addEventListener('resize', still);
      setInterval(() => {
        if (document.hidden) return;
        const r = hero.getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= innerHeight) return;
        pi = (pi + 1) % PHRASES.length; rotEl.textContent = PHRASES[pi];
      }, SWAP_REDUCED);
      return { layout, ghost: showGhost };
    }

    let introAt = Infinity;
    done.then(() => {
      arrive();
      introAt = performance.now();
      hero.classList.remove('is-dark');           // глаза загораются (--t-2)
      tag && tag.classList.add('is-on');
      rail && rail.classList.add('is-on');
      nextSwap = introAt + T.t2 + T.t3 + SWAP / 2; // первая смена — после того, как луч вырос
    });

    let resizeReq = false;
    addEventListener('resize', () => { resizeReq = true; });
    document.fonts && document.fonts.ready.then(() => { resizeReq = true; });

    const easeOut = p => 1 - Math.pow(1 - p, 3);
    M2.loop(hero, now => {
      const f0 = performance.now();
      if (resizeReq) { resizeReq = false; layout(); }
      const dt = Math.min(64, now - lastT); lastT = now;
      // такт: глаза 0→1 за --t-2, потом луч растёт 0→1 за --t-3
      const it = now - introAt;
      st.e = it <= 0 ? 0 : Math.min(1, it / T.t2);
      st.g = it <= T.t2 ? 0 : easeOut(Math.min(1, (it - T.t2) / T.t3));
      // луч — тот же кадр, что и MARGO, в тот же такт (без догоняния)
      const bp = beamOf(mg.mix, mg.blink || 0);
      if (bp) Object.assign(st, bp);
      place();
      tagText(now);
      if (now - lastCode >= CODE_EVERY - 1) {
        lastCode = now;
        const c0 = performance.now();
        field.draw(now);
        if (ghostOn) ghost.draw(now);
        const c1 = performance.now() - c0;
        perf.codeN++; perf.codeSum += c1; perf.codeMax = Math.max(perf.codeMax, c1);
      }
      // уточнения
      if (scr) scrambleStep(now);
      else if (now >= nextSwap && !document.hidden) {
        pi = (pi + 1) % PHRASES.length;
        const from = rotEl.textContent, to = PHRASES[pi];
        scr = { from, to, len: Math.max(from.length, to.length), t0: now };
        nextSwap = now + SWAP;
      }
      const f1 = performance.now() - f0;
      perf.frameN++; perf.frameSum += f1; perf.frameMax = Math.max(perf.frameMax, f1);
    });
    return { layout, ghost: showGhost };
  }

  window.Hero = { init };

  Blocks.define('hero', {
    html: X => `
  <section class="hero is-dark" id="hero" aria-label="${Blocks.esc(Blocks.plain(X.label))}">
    <div class="hero-haze" aria-hidden="true"></div>
    <div class="margo-stage" id="margoStage"><canvas class="margo-ghost" id="margoGhost" aria-hidden="true"></canvas><div class="margo-shade" aria-hidden="true"></div></div>
    <div class="margo-beam" id="beamL" aria-hidden="true"><div class="margo-beam-cone"></div></div>
    <div class="margo-beam" id="beamR" aria-hidden="true"><div class="margo-beam-cone"></div></div>
    <div class="margo-beam-warm" id="beamWarm" aria-hidden="true"></div>
    <canvas class="margo-beam-code" id="beamCode" aria-hidden="true"></canvas>

    <div class="hero-text wrap" id="heroText">
      <h1 class="t-display hero-title" id="heroTitle">${Blocks.rich(X.title)}</h1>
      <p class="t-pixel hero-rot" aria-live="polite"><span id="rot">${Blocks.esc(Blocks.plain(X.rot[0]))}</span><span class="hero-caret" aria-hidden="true"></span></p>
    </div>

    <p class="hud hero-hud hero-idx" aria-hidden="true">${Blocks.rich(X.idx)}</p>
    <i class="hero-rail" id="heroRail" aria-hidden="true"></i>
    <p class="hud hero-hud hero-tag" id="beamTag" aria-hidden="true"><i class="hero-lead" id="beamLead"></i><span class="corners"></span><span id="beamVal">${Blocks.esc(Blocks.plain(X.beamLabel))} · 0° · 0 %</span></p>
  </section>`,
    mount(host, X, C) {
      const $ = s => host.querySelector(s);
      return init({
        hero: $('#hero'), header: document.getElementById('top'), text: $('#heroText'), title: $('#heroTitle'), rot: $('#rot'),
        stage: $('#margoStage'), beams: [$('#beamL'), $('#beamR')], warm: $('#beamWarm'), code: $('#beamCode'), ghost: $('#margoGhost'),
        tag: $('#beamTag'), tagVal: $('#beamVal'), lead: $('#beamLead'), rail: $('#heroRail')
      }, X, C);
    }
  });
})();
