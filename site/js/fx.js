// One canvas over the page for everything that flies: sparks, scraps, XP, the line that jumps
// between two points and the trail behind the cursor. Each look throws its own kind: pixels,
// tickets, torn paper, sparks or dots. It draws only while something is in the air.

const TAU = Math.PI * 2;
/** The colours of the look that is on. dress() fills them in from style.css. */
export const INK = { accent: '', now: '', text: '', bg: '' };
let PARTY = [];
/** Handheld moves and draws in steps of this many CSS pixels. */
const PX = 4;
const snap = (v) => Math.round(v / PX) * PX;
const MAX = 1400;
const pick = (list) => list[(Math.random() * list.length) | 0];
const spread = (n) => (Math.random() - 0.5) * 2 * n;

/** How far that line strays from the straight way. */
const WILD = { handheld: 0.7, line: 0, paper: 0.45, neon: 1, minimal: 0 };

export function createFx(canvas) {
  const ctx = canvas.getContext('2d');
  let items = [];
  let trail = [];
  let dirty = false;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let look = 'handheld';
  let font = 'sans-serif';
  let weight = '400';

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  resize();
  addEventListener('resize', resize);

  /** What a thrown piece looks like, drawn round its own middle. */
  const SCRAP = {
    // A ticket with a bite out of each end.
    line(s) {
      ctx.beginPath();
      ctx.rect(-s, -s * 0.6, s * 2, s * 1.2);
      ctx.arc(-s, 0, s * 0.3, 0, TAU, true);
      ctx.arc(s, 0, s * 0.3, 0, TAU, true);
      ctx.fill('evenodd');
    },
    // Torn squared paper.
    paper(s) {
      ctx.beginPath();
      ctx.moveTo(-s, -s * 0.8);
      ctx.lineTo(s * 0.7, -s);
      ctx.lineTo(s, s * 0.6);
      ctx.lineTo(s * 0.2, s * 0.8);
      ctx.lineTo(-s * 0.9, s);
      ctx.closePath();
      ctx.globalAlpha *= 0.85;
      ctx.fill();
      ctx.strokeStyle = INK.bg;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.lineTo(s, 0);
      ctx.moveTo(0, -s);
      ctx.lineTo(0, s);
      ctx.stroke();
    },
    // The cut corners of the Neon signs.
    neon(s) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, -s);
      ctx.lineTo(s, -s);
      ctx.lineTo(s, s * 0.4);
      ctx.lineTo(s * 0.4, s);
      ctx.lineTo(-s, s);
      ctx.lineTo(-s, -s * 0.4);
      ctx.fill();
    },
    minimal(s) {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.8, 0, TAU);
      ctx.fill();
    },
  };

  const add = (item) => {
    if (items.length < MAX) items.push(item);
  };

  /** A piece with weight: a spark (streak) or a cut-corner shard. */
  function piece(x, y, vx, vy, o = {}) {
    const p = {
      ...{ x, y, vx, vy, life: 0, max: 0.9, size: 3, color: INK.accent, g: 900, drag: 1.2 },
      ...{ turn: Math.random() * TAU, spin: spread(9), flat: false },
      ...o,
    };
    add({
      step(dt) {
        p.life += dt;
        if (p.life < 0) return true;
        const k = Math.exp(-p.drag * dt);
        p.vx *= k;
        p.vy = p.vy * k + p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.turn += p.spin * dt;
        return p.life < p.max && p.y < h + 60;
      },
      draw() {
        if (p.life < 0) return;
        const left = 1 - p.life / p.max;
        ctx.globalAlpha = Math.min(1, left * 2.2);
        ctx.fillStyle = p.color;
        if (look === 'handheld') {
          // Whole pixels that blink out rather than fade.
          ctx.globalAlpha = left < 0.35 && Math.floor(p.life * 18) % 2 ? 0 : 1;
          const s = Math.max(PX, snap(p.flat ? p.size * 1.6 : p.size * 1.4));
          ctx.fillRect(snap(p.x), snap(p.y), s, s);
        } else if (p.flat) {
          const s = p.size;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.turn);
          ctx.scale(1, Math.cos(p.turn * 2.1));
          SCRAP[look](s);
          ctx.restore();
        } else if (look === 'minimal' || look === 'line') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (look === 'line' ? 1.5 : 1.2), 0, TAU);
          ctx.fill();
          if (look === 'line') {
            ctx.strokeStyle = INK.text;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        } else {
          // A spark, or a short stroke of the pen.
          const k = look === 'paper' ? 0.022 : 0.035;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = look === 'paper' ? p.size * 0.7 : p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * k, p.y - p.vy * k);
          ctx.stroke();
        }
      },
    });
  }

  const fx = {
    /** Reads the look and its colours from the page. Call it again when either changes. */
    dress() {
      const root = document.documentElement;
      const style = getComputedStyle(root);
      const read = (name) => style.getPropertyValue(name).trim();
      look = root.dataset.look ?? 'handheld';
      font = read('--display');
      weight = read('--title-weight');
      Object.assign(INK, {
        accent: read('--accent'),
        now: read('--now'),
        text: read('--text'),
        bg: read('--bg'),
      });
      PARTY = [INK.accent, INK.now, INK.text];
    },
    /** Sparks in every direction. */
    burst(x, y, { n = 26, power = 520, color, size = 3 } = {}) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU;
        const v = power * (0.25 + Math.random() * 0.9);
        piece(x, y, Math.cos(a) * v, Math.sin(a) * v - power * 0.25, {
          color: color ?? pick(PARTY),
          size: size * (0.6 + Math.random() * 0.8),
          max: 0.5 + Math.random() * 0.6,
        });
      }
    },
    /** A box that breaks into shards, thrown on with the speed it had. */
    shatter(box, color, vx = 0, vy = 0) {
      const step = Math.max(14, Math.sqrt((box.width * box.height) / 90));
      for (let y = box.top + step / 2; y < box.bottom; y += step)
        for (let x = box.left + step / 2; x < box.right; x += step) {
          const dx = x - (box.left + box.width / 2);
          const dy = y - (box.top + box.height / 2);
          piece(x, y, vx * 0.35 + dx * 3 + spread(160), vy * 0.35 + dy * 5 - 260 + spread(160), {
            flat: true,
            size: step * 0.46,
            color: Math.random() < 0.25 ? pick(PARTY) : color,
            max: 0.9 + Math.random() * 0.7,
            drag: 0.8,
          });
        }
    },
    /** Paper from both lower corners and the middle, for the big moments. */
    party() {
      const s = Math.min(w, 1300);
      for (let i = 0; i < 230; i++) {
        const side = i % 3;
        const x = side === 0 ? 0 : side === 1 ? w : w / 2;
        const y = side === 2 ? h * 0.45 : h;
        const a =
          side === 2
            ? Math.random() * TAU
            : side === 0
              ? -0.5 - Math.random() * 0.9
              : -2.64 + Math.random() * 0.9;
        const v = (side === 2 ? s * 0.65 : s * 1.25) * (0.35 + Math.random() * 0.9);
        piece(x, y, Math.cos(a) * v, Math.sin(a) * v, {
          flat: true,
          size: 5 + Math.random() * 8,
          color: pick(PARTY),
          max: 1.6 + Math.random() * 1.6,
          g: 620,
          drag: 1.5,
          life: -Math.random() * 0.25,
        });
      }
    },
    /** A label that rises from a tick, as in the app. */
    label(x, y, text, color = INK.text) {
      let life = 0;
      add({
        step: (dt) => (life += dt) < 1.1,
        draw() {
          const k = Math.min(1, life / 0.18);
          ctx.globalAlpha = Math.min(1, (1.1 - life) * 3);
          ctx.fillStyle = color;
          ctx.font = `${weight} ${String(Math.round(30 * (0.5 + k * 0.5)))}px ${font}`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 6;
          ctx.strokeStyle = INK.bg;
          ctx.strokeText(text, x, y - 18 - life * 46);
          ctx.fillText(text, x, y - 18 - life * 46);
        },
      });
    },
    /** XP that swoops to the level ring; `land` runs when the last one is home. */
    orbs(x, y, target, n, land) {
      for (let i = 0; i < n; i++) {
        let t = -i * 0.045;
        const side = spread(260);
        const lift = 120 + Math.random() * 220;
        const color = i % 3 ? INK.accent : INK.now;
        const at = (k) => {
          const e = k * k * (3 - 2 * k);
          const to = target();
          const m = 4 * e * (1 - e);
          return [x + (to.x - x) * e + side * m, y + (to.y - y) * e + lift * m * 0.6];
        };
        add({
          step(dt) {
            t += dt * 1.35;
            if (t < 1) return true;
            if (i === n - 1) land();
            return false;
          },
          draw() {
            if (t < 0) return;
            const a = at(t);
            const b = at(Math.max(0, t - 0.09));
            ctx.globalAlpha = 1;
            if (look === 'handheld') {
              ctx.fillStyle = color;
              ctx.fillRect(snap(a[0]), snap(a[1]), PX * 2, PX * 2);
              return;
            }
            ctx.strokeStyle = color;
            ctx.lineWidth = look === 'paper' ? 3 : 6;
            ctx.beginPath();
            ctx.moveTo(b[0], b[1]);
            ctx.lineTo(a[0], a[1]);
            ctx.stroke();
          },
        });
      }
    },
    /**
     * A line that jumps between two points: lightning in Neon, stairs of pixels in Handheld, a
     * pen's scrawl on paper, plain track in the other two. `get` returns the points each frame.
     */
    bolt(get, { life = 0.28, color = INK.accent, wild = 18, width = 3 } = {}) {
      let t = 0;
      let kinks = [];
      let next = 0;
      add({
        step: (dt) => (t += dt) < life,
        draw() {
          const [x1, y1, x2, y2] = get();
          if (t >= next) {
            next = t + 0.07;
            const n = Math.max(4, Math.round(Math.hypot(x2 - x1, y2 - y1) / 16));
            kinks = Array.from({ length: n - 1 }, (_, i) => [(i + 1) / n, spread(wild * WILD[look])]);
          }
          const len = Math.hypot(x2 - x1, y2 - y1) || 1;
          const nx = -(y2 - y1) / len;
          const ny = (x2 - x1) / len;
          const fade = 1 - t / life;
          if (look === 'handheld') {
            ctx.globalAlpha = 1;
            ctx.fillStyle = color;
            const steps = Math.ceil(len / PX);
            const cut = steps * Math.min(1, fade * 2);
            for (let i = 0; i < cut; i++) {
              const o = kinks[Math.floor((i / steps) * kinks.length)]?.[1] ?? 0;
              const k = i / steps;
              ctx.fillRect(
                snap(x1 + (x2 - x1) * k + nx * o),
                snap(y1 + (y2 - y1) * k + ny * o),
                PX * 2,
                PX * 2,
              );
            }
            return;
          }
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          for (const [k, o] of kinks)
            ctx.lineTo(x1 + (x2 - x1) * k + nx * o, y1 + (y2 - y1) * k + ny * o);
          ctx.lineTo(x2, y2);
          if (look !== 'neon') {
            ctx.strokeStyle = color;
            ctx.globalAlpha = Math.min(1, fade * 2);
            ctx.lineWidth = look === 'line' ? width * 2 : width;
            ctx.stroke();
            return;
          }
          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.28 * fade;
          ctx.lineWidth = width * 5;
          ctx.stroke();
          ctx.globalAlpha = fade;
          ctx.lineWidth = width;
          ctx.stroke();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = width * 0.4;
          ctx.stroke();
        },
      });
    },
    piece,
    /** The trail behind the cursor. */
    follow(x, y) {
      trail.push({ x, y, t: 0 });
      if (trail.length > 40) trail.shift();
    },
    clear() {
      items = [];
      trail = [];
    },
    frame(dt) {
      if (!items.length && !trail.length && !dirty) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, w, h);
      dirty = items.length > 0 || trail.length > 0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const p of trail) p.t += dt;
      trail = trail.filter((p) => p.t < 0.38);
      for (let i = 1; i < trail.length; i++) {
        const k = (i / trail.length) * (1 - trail[i].t / 0.38);
        if (look === 'handheld') {
          ctx.globalAlpha = 1;
          ctx.fillStyle = INK.text;
          if (k > 0.12 && i % 2)
            ctx.fillRect(snap(trail[i].x), snap(trail[i].y), k > 0.5 ? PX * 2 : PX, k > 0.5 ? PX * 2 : PX);
          continue;
        }
        ctx.globalAlpha = look === 'paper' ? Math.min(1, k * 2) : k * 0.8;
        ctx.strokeStyle = k > 0.55 || look === 'paper' ? INK.accent : INK.now;
        ctx.lineWidth = look === 'paper' ? 2 : 1 + k * 5;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
      items = items.filter((it) => {
        const alive = it.step(dt);
        if (alive) it.draw();
        return alive;
      });
    },
  };
  return fx;
}
