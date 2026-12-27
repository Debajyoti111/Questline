// Google Play does not let an app lead to payments outside its store, and the home page has a tip
// box, as has our README on GitHub. The Play version opens these pages with ?from=play, and then they do not link there.
if (new URLSearchParams(location.search).get('from') === 'play') {
  const away = /^github\.com$|(^|\.)(buyatreat|razorpay)\.com$/;
  const here = new URL('./', location.href).pathname;
  for (const a of document.querySelectorAll('a[href]')) {
    const to = new URL(a.href);
    const ours = to.host === location.host;
    if (ours && /\/(privacy|terms)\.html$/.test(to.pathname)) {
      to.searchParams.set('from', 'play');
      a.href = to.href;
      continue;
    }
    const home = ours && (to.pathname === here || to.pathname === `${here}index.html`);
    if (!home && !away.test(to.host)) continue;
    if (a.closest('nav')) {
      a.remove();
      continue;
    }
    const text = document.createElement('span');
    text.className = a.className;
    text.append(...a.childNodes);
    a.replaceWith(text);
  }
}
