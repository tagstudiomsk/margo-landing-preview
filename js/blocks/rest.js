// Блок-заглушка под следующие блоки сайта. Текст — CONTENT.rest, вид — css/blocks/rest.css.
Blocks.define('rest', {
  html: X => `<main id="rest" class="rest" aria-label="${Blocks.esc(Blocks.plain(X.label))}"></main>`
});
