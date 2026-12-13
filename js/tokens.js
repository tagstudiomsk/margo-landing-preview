// Палитра и константы для холста. Берутся из CSS-токенов (tokens.css), чтобы цвет жил в одном месте.
(function () {
  const css = getComputedStyle(document.documentElement);
  const v = n => css.getPropertyValue(n).trim();
  const ms = n => parseFloat(v(n)) || 0;
  window.T = {
    bg: v('--bg') || '#000',
    code: v('--code') || '#e9eef2',
    ink: v('--ink-1') || '#f2f2ef',
    amber: v('--amber') || '#ffc978',
    font: v('--font'),
    fontCode: v('--font-hud'),
    cellW: () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cell-w')) || 9,
    cellH: () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cell-h')) || 16,
    fsCode: () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs-code')) || 12,
    t0: ms('--t-0'), t1: ms('--t-1'), t2: ms('--t-2'), t3: ms('--t-3'),
    fine: () => { const s = getComputedStyle(document.documentElement); return { cellW: parseFloat(s.getPropertyValue('--cell-w-fine')) || 6, cellH: parseFloat(s.getPropertyValue('--cell-h-fine')) || 10, fs: parseFloat(s.getPropertyValue('--fs-code-fine')) || 9 }; },
    chars: '01{}[]<>/=+*:.;#',
    levels: 8,
    maxFlashPerSec: 3
  };
})();
