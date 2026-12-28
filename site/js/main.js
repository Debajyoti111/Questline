// The parts of the home page that answer to the reader. Without it the page is text, pictures and
// working download links.
import { REGULAR_DAY, levelOf, rankOf, startOf } from './curve.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---- the list at the top ----
const quests = [...$('quests').children];
// What the app gives: 15 for a habit, 20 for a task, and 30 more when the day's habits are done.
const XP = [15, 20, 15, 20];
const SWEEP = 30;

function showQuests(touched) {
  const done = quests.map((li) => li.firstElementChild.getAttribute('aria-pressed') === 'true');
  const n = done.filter(Boolean).length;
  const next = done.indexOf(false);
  quests.forEach((li, i) => {
    li.classList.toggle('next', i === next);
    li.classList.toggle('past', done[i]);
  });
  [...$('blocks').children].forEach((el, i) => el.classList.toggle('on', i < n));
  $('count').textContent = `${String(n)}/${String(quests.length)}`;
  if (!touched) return;
  const swept = done[0] && done[2];
  const xp = done.reduce((sum, d, i) => sum + (d ? XP[i] : 0), swept ? SWEEP : 0);
  $('say').textContent = swept
    ? `Both habits done, which pays 30 extra. ${String(xp)} XP, level ${String(levelOf(xp))}.`
    : `${String(xp)} XP, level ${String(levelOf(xp))}.`;
}
$('quests').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
  showQuests(true);
});
showQuests(false);

// ---- looks: the page and its pictures change together ----
function wearLook(look) {
  root.dataset.look = look;
  $('look-pick').querySelector(`[value='${look}']`).checked = true;
  for (const b of $('swatches').querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(b.dataset.wear === look));
  for (const img of document.querySelectorAll('[data-shot]')) {
    const { shot } = img.dataset;
    img.previousElementSibling.srcset = `shots/${look}-${shot}-dark.webp`;
    img.src = `shots/${look}-${shot}-light.webp`;
  }
  for (const img of document.querySelectorAll('[data-pair]'))
    img.src = `shots/${look}-${img.dataset.pair}.webp`;
}
function pickLook(look) {
  try {
    localStorage.setItem('questline.look', look);
  } catch {
    // Storage can be off; the look then lasts for this visit.
  }
  if (document.startViewTransition && !calm.matches)
    document.startViewTransition(() => wearLook(look));
  else wearLook(look);
}
$('look-pick').addEventListener('change', (e) => pickLook(e.target.value));
$('swatches').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) pickLook(b.dataset.wear);
});
wearLook(root.dataset.look ?? 'handheld');

const wipe = $('wipe-in');
const showWipe = () => $('rig').style.setProperty('--wipe', `${wipe.value}%`);
wipe.addEventListener('input', showWipe);
showWipe();

// ---- levels ----
const slide = $('climb-in');
const looks = [...document.querySelectorAll('[data-look][data-level]')].map((el) => ({
  el,
  kind: el.dataset.look,
  level: Number(el.dataset.level),
  name: el.querySelector('b').textContent,
  src: el.querySelector('img').getAttribute('src'),
}));

/** Wears the newest avatar and frame of the level, or the one the reader picked. */
function showLevel(pick) {
  const level = Number(slide.value);
  $('climb-level').textContent = String(level);
  $('climb-rank').textContent = rankOf(level);
  $('climb-day').textContent =
    level === 1
      ? 'Where everybody starts'
      : `Around day ${String(Math.ceil(startOf(level) / REGULAR_DAY))}, at two habits a day`;
  slide.setAttribute('aria-valuetext', `Level ${String(level)}, ${rankOf(level)}`);
  const names = [];
  for (const kind of ['avatar', 'frame']) {
    const got = looks.filter((l) => l.kind === kind && l.level <= level);
    const worn = pick?.kind === kind ? pick : got.at(-1);
    $(`climb-${kind}s`).textContent = String(got.length);
    const img = document.querySelector(`[data-worn='${kind}']`);
    img.hidden = !worn;
    if (worn) {
      // Each picture carries a still version of itself under this name.
      const src = calm.matches ? `${worn.src}#still` : worn.src;
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      names.push(worn.name);
    }
    for (const l of looks) {
      if (l.kind !== kind) continue;
      l.el.classList.toggle('has', l.level <= level);
      l.el.setAttribute('aria-pressed', String(l === worn));
    }
    // On a phone the pictures are a strip; keep the worn one in sight.
    const strip = worn?.el.closest('ul');
    if (strip) strip.scrollLeft = worn.el.offsetLeft - strip.clientWidth / 2;
  }
  $('look-names').textContent = names.join(' and ');
}
slide.addEventListener('input', () => showLevel());
for (const l of looks)
  l.el.addEventListener('click', () => {
    if (Number(slide.value) < l.level) slide.value = String(l.level);
    showLevel(l);
  });
showLevel();

// ---- the reader's own device comes first ----
if (/android/i.test(navigator.userAgent)) {
  for (const id of ['hero-actions', 'gates']) $(id).prepend($(id).querySelector('[data-os=android]'));
  const [a, b] = $('hero-actions').children;
  a.classList.remove('line-btn');
  b.classList.add('line-btn');
  $('steps').prepend($('steps').querySelector('[data-steps=android]'));
}

// ---- what the newest release is: a nicety, never needed for the links ----
async function release() {
  try {
    const r = await fetch('https://api.github.com/repos/Debajyoti111/Questline/releases/latest', {
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return;
    const { tag_name: tag, assets } = await r.json();
    const v = /^v?(\d+\.\d+\.\d+)(?:-beta\.(\d+))?$/.exec(String(tag));
    if (!v || !Array.isArray(assets)) return;
    const name = v[2] ? `Beta ${v[2]}` : `Version ${v[1]}`;
    for (const el of document.querySelectorAll('[data-size]')) {
      const a = assets.find((x) => x.name === el.dataset.size);
      if (a) el.textContent = `${name}, ${(Number(a.size) / 1e6).toFixed(a.size > 1e7 ? 0 : 1)} MB`;
    }
  } catch {
    // Offline or over GitHub's limit: the line stays empty and the links still work.
  }
}

// ---- the tip box: BuyATreat's own widget, loaded only when asked for ----
$('tip-open').addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const link = e.currentTarget;
  const frame = document.createElement('iframe');
  frame.title = 'Tip box from BuyATreat';
  frame.allow = 'payment';
  frame.src = 'https://buyatreat.com/widget/azublazestudios?theme=light';
  // A blocked frame gives no reliable error, so the way round it is always there.
  const around = document.createElement('p');
  around.className = 'small';
  const page = document.createElement('a');
  page.href = link.href;
  page.target = '_blank';
  page.rel = 'noopener';
  page.textContent = 'open the tip page';
  around.append('Box empty, or payment not working? Then ', page, '.');
  $('tip-box').classList.add('open');
  $('tip-box').replaceChildren(frame, around);
  frame.focus();
});

void release();
