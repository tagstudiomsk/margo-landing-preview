// Переход по пунктам меню через фирменный код (SLOVA ч.35): экран заливается символами → под ними прыжок к блоку →
// символы растворяются, под ними нужный блок. Тот же движок, что у появления блоков (Glyph.Field, Mat).
// «Меньше движения» — обычный мгновенный переход. Шапка остаётся над кодом (z-index ниже .top).
(function () {
  const D = { coverMs: 300, holdMs: 60, revealMs: 420 };
  const C = Object.assign({}, D, (window.CONFIG && CONFIG.jump) || {});
  let busy = false, target = '', jumped = false;

  function go(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const html = document.documentElement, prev = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    el.scrollIntoView({ block: 'start' });
    html.style.scrollBehavior = prev;
    try { history.replaceState(null, '', '#' + id); } catch (e) { /* file:// — без адреса */ }
    // клавиатура и программа чтения экрана — туда же, куда ушёл взгляд (форма заявки свой фокус ставит сама, page.js)
    if (!el.contains(document.activeElement)) {
      if (!el.hasAttribute('tabindex')) { el.setAttribute('tabindex', '-1'); el.dataset.jumpFocus = ''; }
      el.focus({ preventScroll: true });
    }
  }

  function play(id) {
    busy = true; target = id; jumped = false;
    const wrap = document.createElement('div');
    wrap.className = 'jump-fx'; wrap.setAttribute('aria-hidden', 'true');
    const veil = document.createElement('i'); veil.className = 'jump-veil';
    const cv = document.createElement('canvas');
    wrap.append(veil, cv); document.body.appendChild(wrap);
    const seed = (Math.random() * 1000) | 0, t0 = performance.now();
    const A = C.coverMs, B = A + C.holdMs, E = B + C.revealMs;
    // защита: если отрисовка сломается, слой всё равно уходит и прыжок случается (как у загрузки)
    let done = false;
    const finish = () => { if (done) return; done = true; if (!jumped) { jumped = true; go(target); } wrap.remove(); busy = false; };
    const safety = setTimeout(finish, E + 1500);
    let field;
    try { field = Glyph.Field(cv, (x, y, t, c, r) => {
      const ms = performance.now() - t0, h1 = M2.hash(c, r, seed), h2 = M2.hash(r, c, seed + 7);
      if (ms < A) { const p = ms / A; return p > h1 * 0.85 ? 0.5 + 0.45 * Math.abs(Math.sin(p * 30 + h2 * 9)) : 0; }   // накрывает вразнобой
      if (ms < B) return 0.55 + 0.35 * h2;                                                                                   // экран — код
      const p = (ms - B) / C.revealMs; return p < h2 * 0.9 ? 0.4 + 0.5 * h1 : Math.max(0, 0.5 - (p - h2 * 0.9) * 4);      // растворяется
    }, { change: 14 }); } catch (e) { clearTimeout(safety); finish(); return; }
    function step() {
      if (done) return;
      const ms = performance.now() - t0;
      // вуаль закрывает страницу под кодом, пока идёт прыжок, и уходит первой — блок проступает сквозь символы
      const v = ms < A ? Math.max(0, (ms / A - 0.35) / 0.65) : ms < B ? 1 : Math.max(0, 1 - (ms - B) / (C.revealMs * 0.55));
      veil.style.opacity = v.toFixed(3);
      if (!jumped && ms >= A) { jumped = true; go(target); }
      if (ms >= E) { clearTimeout(safety); finish(); return; }
      try { field.draw(performance.now()); } catch (e) { clearTimeout(safety); finish(); return; }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('.top-nav a[href^="#"], .top .brand[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.getAttribute('href').slice(1);
    if (!id || !document.getElementById(id)) return;
    e.preventDefault();
    // второй клик во время перехода: ведём к последнему выбранному (до прыжка — под тем же кодом, после — сразу)
    if (busy) { target = id; if (jumped) go(id); return; }
    if (M2.reduced || !window.Glyph) { go(id); return; }
    play(id);
  });
})();
