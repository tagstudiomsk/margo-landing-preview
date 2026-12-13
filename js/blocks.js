// Реестр блоков: каждый блок — свой файл js/blocks/<имя>.js и css/blocks/<имя>.css, один вход.
//   Blocks.define(name, { html(content, config) → строка разметки, mount(host, content, config) → поведение })
//   Blocks.mount(name, host, content, config)
// host — обёртка <div data-block="имя"> с display:contents: на раскладку не влияет, CSS-переменные из config.vars наследуются.
(function () {
  const defs = {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // текст из content.js: ~ — неразрывный пробел, {слова} — неразрывная группа
  const rich = s => esc(s).replace(/\{([^{}]*)\}/g, '<span class="nb">$1</span>').replace(/~/g, '&nbsp;');
  // то же для обычного текста и подписей (textContent, aria-label): знаки разметки убираются, ~ становится неразрывным пробелом
  const plain = s => String(s == null ? '' : s).replace(/\{([^{}]*)\}/g, '$1').replace(/~/g, '\u00a0');
  // подстановка чисел в строки вида «load {n}/{all}»
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));

  function define(name, def) { defs[name] = def; }
  function mount(name, host, content, config) {
    const d = defs[name];
    if (!d) { console.warn('блока нет: ' + name); return null; }
    content = content || {}; config = config || {};
    host.setAttribute('data-block', name);
    const vars = config.vars || {};
    Object.keys(vars).forEach(k => host.style.setProperty(k, vars[k]));
    if (d.html) host.innerHTML = d.html(content, config);
    return d.mount ? d.mount(host, content, config) : null;
  }
  window.Blocks = { define, mount, esc, rich, plain, fill, has: n => !!defs[n] };
})();
