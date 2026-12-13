// Блок «шапка». Тексты — CONTENT.header, вид — css/blocks/header.css.
// На первом экране шапки нет: при первом движении вниз въезжает сверху, наверху снова прячется. На телефоне меню — стеклянная панель.
Blocks.define('header', {
  html: X => `
  <header class="top" id="top">
    <div class="top-in">
      <a class="brand" href="#hero" aria-label="${Blocks.esc(Blocks.plain(X.brandLabel))}"><img src="assets/brand/logo_full_white.png" alt="MARGO" width="128" height="44"><span class="brand-bar" aria-hidden="true"></span><span class="brand-team">${Blocks.rich(X.team)}</span></a>
      <button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="topNav" aria-label="${Blocks.esc(Blocks.plain(X.menuOpen))}"><span></span><span></span></button>
      <nav class="top-nav glass cut" id="topNav" aria-label="${Blocks.esc(Blocks.plain(X.navLabel))}">
        ${X.nav.map(n => `<a href="${Blocks.esc(n[1])}">${Blocks.rich(n[0])}</a>`).join('')}
      </nav>
    </div>
  </header>`,
  mount(host, X) {
    const top = host.querySelector('#top');
    // шапка: на первом экране её нет; при первом движении вниз въезжает сверху, наверху снова прячется
    let shown = null;
    function onScroll() {
      const s = scrollY > 4;
      if (s !== shown) { shown = s; top.classList.toggle('is-shown', s); }
    }
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // на телефоне меню раскрывается стеклянной панелью; иконка видна всегда, шапка выезжает вместе с панелью
    const btn = host.querySelector('#menuBtn'), nav = host.querySelector('#topNav');
    const narrow = matchMedia('(max-width: 900px)');
    let hideTimer = 0;
    function setMenu(open) {
      clearTimeout(hideTimer);
      if (open) { nav.classList.remove('is-hidden'); void nav.offsetWidth; }
      // закрытая панель после затухания совсем прячется: её не видят ни читалки, ни нажатия
      else if (narrow.matches) hideTimer = setTimeout(() => nav.classList.add('is-hidden'), M2.reduced ? 0 : T.t2);
      if (!narrow.matches) nav.classList.remove('is-hidden');
      nav.classList.toggle('is-open', open);
      top.classList.toggle('is-menu', open && narrow.matches);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', Blocks.plain(open ? X.menuClose : X.menuOpen));
      nav.inert = narrow.matches && !open; // закрытая панель не ловит фокус и нажатия
    }
    function closeNow() { setMenu(false); clearTimeout(hideTimer); nav.classList.toggle('is-hidden', narrow.matches); }
    closeNow();
    narrow.addEventListener('change', closeNow);
    btn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); btn.focus(); } });
    document.addEventListener('pointerdown', e => { if (nav.classList.contains('is-open') && !nav.contains(e.target) && !btn.contains(e.target)) setMenu(false); });
    return top;
  }
});
