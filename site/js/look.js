// Runs before the first paint: a look picked on the home page holds on every page.
document.documentElement.classList.add('js');
try {
  const look = localStorage.getItem('questline.look');
  if (/^(handheld|line|paper|neon|minimal)$/.test(look ?? '')) document.documentElement.dataset.look = look;
} catch {
  // Storage can be off; the page then keeps the look in its HTML, Neon.
}
