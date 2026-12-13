// Один движок кода для всего сайта (DESIGN_SYSTEM.md, «Код»).
// Символы стоят строго по сетке ячеек, один символ на ячейку, яркость — уровнем прозрачности.
// Рисуем из заранее подготовленного атласа (drawImage), без fillText в каждом кадре.
(function () {
  const atlases = new Map();

  function atlas(cw, ch, fs, dpr) {
    const key = [cw, ch, fs, dpr].join('x');
    if (atlases.has(key)) return atlases.get(key);
    const chars = T.chars, L = T.levels;
    const cv = document.createElement('canvas');
    const sw = cw * dpr, sh = ch * dpr; // без округления: при масштабе 125 % символы не сплющиваются
    cv.width = Math.ceil(sw * chars.length);
    cv.height = Math.ceil(sh * L);
    const c = cv.getContext('2d');
    c.scale(dpr, dpr);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `500 ${fs}px ${T.fontCode}`;
    c.fillStyle = T.code;
    for (let l = 0; l < L; l++) {
      c.globalAlpha = 0.07 + 0.88 * Math.pow(l / (L - 1), 1.35);
      for (let i = 0; i < chars.length; i++) c.fillText(chars[i], cw * i + cw / 2, ch * l + ch / 2 + 0.5);
    }
    const a = { cv, sw, sh };
    atlases.set(key, a);
    return a;
  }

  // карта плотности из tools/glyph_map.py → функция (x, y) в пикселях поля → 0..1
  function mapSampler(name, box) {
    const m = (window.GLYPH_MAPS || {})[name];
    if (!m) return () => 0;
    const rows = m.data.split('\n');
    const ar = (m.cols * m.aspect) / m.rows; // ширина/высота картинки
    let w = box.w, h = box.w / ar;
    if (box.fit !== 'width' && h > box.h) { h = box.h; w = h * ar; }
    w *= box.scale || 1; h *= box.scale || 1;
    const x0 = box.x + (box.w - w) * (box.ax ?? 0.5), y0 = box.y + (box.h - h) * (box.ay ?? 0.5);
    const max = m.levels - 1;
    const ALPH = '0123456789abcdefghijklmnopqrstuvwxyz';
    return (x, y) => {
      const u = (x - x0) / w, v = (y - y0) / h;
      if (u < 0 || v < 0 || u >= 1 || v >= 1) return 0;
      const ch = rows[Math.floor(v * m.rows)][Math.floor(u * m.cols)];
      return ALPH.indexOf(ch) / max;
    };
  }

  // маска из текста (выдуманные логотипы): рисуем текст во внеэкранный холст и читаем альфу
  function textMask(text, opts) {
    const fs = opts.size || 40, pad = opts.pad || 0.5;
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    c.font = `${opts.weight || 700} ${fs}px ${T.font}`;
    const tw = Math.ceil(c.measureText(text).width + fs * (opts.mark ? 1.4 : 0));
    c.canvas.width = tw + fs * pad * 2; c.canvas.height = Math.ceil(fs * 1.6);
    c.font = `${opts.weight || 700} ${fs}px ${T.font}`;
    c.fillStyle = T.ink; c.textBaseline = 'middle';
    let x = fs * pad;
    if (opts.mark === 'cross') { c.fillRect(x, c.canvas.height / 2 - fs * 0.09, fs * 0.9, fs * 0.18); c.fillRect(x + fs * 0.36, c.canvas.height / 2 - fs * 0.45, fs * 0.18, fs * 0.9); x += fs * 1.25; }
    if (opts.mark === 'ring') { c.lineWidth = fs * 0.16; c.strokeStyle = T.ink; c.beginPath(); c.arc(x + fs * 0.42, c.canvas.height / 2, fs * 0.36, 0, 7); c.stroke(); x += fs * 1.25; }
    c.letterSpacing = (opts.track || 0) + 'px';
    c.fillText(text, x, c.canvas.height / 2);
    const d = c.getImageData(0, 0, c.canvas.width, c.canvas.height).data;
    return { w: c.canvas.width, h: c.canvas.height, at: (x, y) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= c.canvas.width || y >= c.canvas.height) return 0; return d[(y * c.canvas.width + x) * 4 + 3] / 255; } };
  }

  // плавный шум без библиотек
  const noise = (x, y, t) => 0.16 * (M2.hash(x >> 2, y >> 3, 5) - 0.5) + 0.5 + 0.22 * Math.sin(x * 0.061 + t * 0.00055 + 2.3 * Math.sin(y * 0.017 + x * 0.004)) + 0.18 * Math.sin(y * 0.093 - t * 0.0004 + Math.sin(x * 0.021)) + 0.1 * Math.sin((x + y) * 0.031 + t * 0.0009);

  // Поле символов на холсте. density(x, y, t) → 0..1 (0 — пустая ячейка).
  function Field(cv, density, o = {}) {
    const change = o.change ?? 2.2;  // смен символа в секунду на ячейку (в среднем)
    let st = null, last = -1e9;
    const every = o.fps ? 1000 / o.fps : 0; // код не обязан обновляться 60 раз в секунду: экономим кадр для прокрутки
    function draw(t) {
      if (every && t - last < every - 1) return;
      last = t;
      const { ctx, w, h, dpr } = M2.fit(cv);
      const cw = o.cellW || T.cellW(), chh = o.cellH || T.cellH();
      const A = atlas(cw, chh, o.fs || T.fsCode(), dpr);
      ctx.clearRect(0, 0, w, h);
      const cols = Math.floor(w / cw), rows = Math.floor(h / chh);
      const ox = (w - cols * cw) / 2, oy = (h - rows * chh) / 2;
      const L = T.levels, N = T.chars.length;
      const tt = M2.reduced ? 0 : t;
      // сдвиг всей сетки (бегущая лента): символы едут вместе с картинкой плавно, а не скачут по ячейкам
      const sh = o.shiftX ? o.shiftX(tt) : 0;
      const sc = Math.floor(sh / cw), sf = sh - sc * cw;
      const extra = sh ? 1 : 0;
      for (let r = 0; r < rows; r++) {
        const y = oy + r * chh;
        for (let c = 0; c < cols + extra; c++) {
          const x = ox + c * cw - sf;
          let lv = density(x + cw / 2 + sh, y + chh / 2, tt, c + sc, r);
          if (lv <= 0.03) continue;
          if (lv > 1) lv = 1;
          const li = Math.min(L - 1, Math.round(lv * (L - 1)));
          const hsh = M2.hash(c + sc, r, 7);
          const ci = Math.floor(hsh * N + (tt * 0.001) * change * (0.5 + hsh)) % N;
          ctx.drawImage(A.cv, ci * A.sw, li * A.sh, A.sw, A.sh, x, y, cw, chh); /* пропорции-ок: 12/20 = 6/10 (ячейка атласа × dpr 2 → ячейка в CSS, соотношение то же) */
        }
      }
      st = { w, h, cols, rows };
    }
    return { draw, get size() { return st; } };
  }

  // Бегущая лента: код рисуется один раз во внеэкранную полосу (по кусочку за кадр),
  // а в кадре полоса только сдвигается. Дёшево и плавно при любой длине ленты.
  function Tape(cv, o) {
    let off = null, A = null, cols = 0, rows = 0, cursor = 0, forH = 0, mask = null;
    const cw = o.cellW || T.cellW(), chh = o.cellH || T.cellH();
    function rebuild(h, dpr) {
      mask = o.mask(h);
      cols = Math.ceil(mask.total / cw); rows = Math.floor(h / chh);
      off = document.createElement('canvas');
      off.width = Math.ceil(cols * cw * dpr); off.height = Math.ceil(h * dpr);
      A = atlas(cw, chh, o.fs || T.fsCode(), dpr);
      cursor = 0; forH = h;
      paint(cols, 0, dpr);
    }
    function paint(n, t, dpr) {
      const c = off.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const oy = (forH - rows * chh) / 2, N = T.chars.length, L = T.levels;
      for (let k = 0; k < n; k++) {
        const col = cursor; cursor = (cursor + 1) % cols;
        const x = col * cw;
        c.clearRect(x, 0, cw, forH);
        for (let r = 0; r < rows; r++) {
          const y = oy + r * chh;
          const lv = o.density(x + cw / 2, y + chh / 2, t, mask, forH);
          if (lv <= 0.03) continue;
          const li = Math.min(L - 1, Math.round(Math.min(1, lv) * (L - 1)));
          const hs = M2.hash(col, r, 11);
          const ci = Math.floor(hs * N + t * 0.001 * (o.change || 1.4) * (0.5 + hs)) % N;
          c.drawImage(A.cv, ci * A.sw, li * A.sh, A.sw, A.sh, x, y, cw, chh); /* пропорции-ок: 12/20 = 6/10 (ячейка атласа × dpr 2 → ячейка в CSS, соотношение то же) */
        }
      }
    }
    // o.unrotated: холст повёрнут (transform) — размер берём без поворота, иначе описанный прямоугольник растянет код
    const box = o.unrotated ? {
      getBoundingClientRect: () => ({ width: cv.offsetWidth, height: cv.offsetHeight }),
      get width() { return cv.width; }, set width(v) { cv.width = v; },
      get height() { return cv.height; }, set height(v) { cv.height = v; },
      getContext: (...a) => cv.getContext(...a)
    } : cv;
    function draw(t) {
      const { ctx, w, h, dpr } = M2.fit(box);
      if (!off || Math.abs(forH - h) > 2) rebuild(h, dpr);
      const tt = M2.reduced ? 0 : t;
      if (!M2.reduced) paint(Math.max(1, Math.ceil(cols / 30)), tt, dpr); // вся лента обновляется примерно за полсекунды
      const total = cols * cw, shift = ((tt * (o.speed || 0.04)) % total + total) % total;
      ctx.clearRect(0, 0, w, h);
      for (let x = -shift; x < w; x += total) ctx.drawImage(off, 0, 0, off.width, off.height, x, 0, total, forH); /* пропорции-ок: 1200/200 = 600/100 (буфер × dpr 2 → CSS-размер, соотношение то же) */
    }
    return { draw, reset() { off = null; } };
  }

  window.Glyph = { atlas, mapSampler, textMask, noise, Field, Tape };
})();
