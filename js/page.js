// Страница: ставит блоки по порядку из config.js. Все блоки — в одном такте, до первой отрисовки страницы.
// Шапка и загрузка — всегда; остальное — CONFIG.order. Карта файлов — MAP.md.
(function () {
  const page = document.getElementById('page');
  const X = window.CONTENT, C = window.CONFIG;
  document.title = X.title;
  // сбой в одном блоке (опечатка, нет раздела в content.js) не гасит блоки ниже: блок пропускается, причина — в консоли
  function put(name) {
    const host = document.createElement('div');
    page.appendChild(host);
    try { return Blocks.mount(name, host, X[name], C[name]); }
    catch (e) { console.error('Блок «' + name + '» не встал:', e); host.remove(); return null; }
  }
  if (window.Loader && Loader.active) put('loader');
  put('header');
  window.__hero = null;
  C.order.forEach(name => { const r = put(name); if (name === 'hero') window.__hero = r; });

  // кнопки «Обсудить задачу» ведут к заявке и ставят курсор в первое поле (TZ.md)
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href="#request"]');
    if (!a) return;
    requestAnimationFrame(() => {
      // после «отправлено» форма спрятана: тогда фокус на итог (аа2 Инспектора)
      const f = [...document.querySelectorAll('#request input, #request textarea')].find(el => el.offsetParent !== null)
        || document.querySelector('#request .rq-done');
      if (f) f.focus({ preventScroll: true });
    });
  });
})();
