// One small, working physics experiment per page. All share a runner that pauses off screen and respects reduced motion.
const SODIUM = '#f0b323', FOAM = '#8fc4bb', PALE = '#f3f5f4', DIM = '#35534e';
type Ctx = CanvasRenderingContext2D;
interface Hand { x: number; y: number; down: boolean; inside: boolean; tapped: boolean; pick: number }
type Draw = (c: Ctx, w: number, h: number, t: number, dt: number, hand: Hand) => void;
const TAU = Math.PI * 2;

const line = (c: Ctx, pts: number[][], colour: string, width = 1.5) => {
  c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.strokeStyle = colour; c.lineWidth = width; c.stroke();
};
const ball = (c: Ctx, x: number, y: number, r: number, colour: string) => {
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = colour; c.fill();
};

/** Kuramoto model: nine metronomes on a shared, moving board drift into step. */
function metronomes(): Draw {
  const N = 9, phase = Array.from({ length: N }, (_, i) => i * 2.4), rate = Array.from({ length: N }, (_, i) => 5 * (1 + .05 * Math.sin(i * 7)));
  return (c, w, h, t, dt, hand) => {
    if (hand.tapped) phase.forEach((_, i) => (phase[i] = i * 2.4 + t));
    const next = phase.map((p, i) => p + dt * (rate[i] + 1.3 / N * phase.reduce((s, q) => s + Math.sin(q - p), 0)));
    next.forEach((p, i) => (phase[i] = p));
    const order = Math.hypot(phase.reduce((s, p) => s + Math.cos(p), 0), phase.reduce((s, p) => s + Math.sin(p), 0)) / N;
    const shift = -phase.reduce((s, p) => s + Math.sin(p), 0) / N * 14, base = h * .78, L = h * .52, gap = w * .84 / N;
    phase.forEach((p, i) => {
      const x = w * .08 + gap * (i + .5) + shift, a = Math.sin(p) * .5;
      const tip = [x + Math.sin(a) * L, base - Math.cos(a) * L];
      line(c, [[x, base], tip], FOAM, 2);
      ball(c, x + Math.sin(a) * L * .72, base - Math.cos(a) * L * .72, Math.min(13, gap * .2), order > .9 ? SODIUM : PALE);
      line(c, [[x - gap * .2, base], [x + gap * .2, base]], FOAM, 5);
    });
    line(c, [[w * .05 + shift, base + 7], [w * .95 + shift, base + 7]], PALE, 5);
    ball(c, w * .3 + shift / 2, base + 20, 10, DIM); ball(c, w * .7 + shift / 2, base + 20, 10, DIM);
  };
}

/** Thirteen pendulums whose periods are tuned to realign every 40 seconds. */
function pendulums(): Draw {
  const N = 13;
  return (c, w, h, t, _dt, hand) => {
    const top = h * .08, bobs: number[][] = [];
    for (let i = 0; i < N; i++) {
      const swings = 20 + i, L = h * .78 * (20 / swings) ** 2 * 1.02, a = .42 * Math.cos(TAU * swings * (t + 1) / 40);
      const x = w * .14 + (w * .72 * i) / (N - 1);
      bobs.push([x + Math.sin(a) * L * .62, top + Math.cos(a) * L]);
      line(c, [[x, top], bobs[i]], DIM, 1.2);
    }
    line(c, bobs, 'rgba(143,196,187,.4)', 1.5);
    bobs.forEach(([x, y], i) => {
      const on = hand.pick === i;
      if (on) ball(c, x, y, 22, 'rgba(240,179,35,.25)');
      ball(c, x, y, on ? 14 : 9, on ? SODIUM : `hsl(${42 + i * 10} 65% ${62 + i}%)`);
    });
    line(c, [[w * .08, top], [w * .92, top]], PALE, 5);
  };
}

/** Newton's cradle. Lift one or more balls and let go. */
function cradle(): Draw {
  let lift = .55, k = 1, clock = 0, side = -1, held = -1;
  return (c, w, h, _t, dt, hand) => {
    const N = 5, r = Math.min(w / 19, h / 9), L = h * .62, top = h * .08, x0 = w / 2 - r * 4;
    if (hand.tapped) { const j = Math.round((hand.x - x0) / (2 * r)); if (j >= 0 && j < N && hand.y > h * .4) held = j; }
    if (!hand.down && held >= 0) { held = -1; clock = 0; }
    let a: number;
    if (held >= 0) {
      const raw = Math.atan2(hand.x - (x0 + held * 2 * r), Math.max(20, hand.y - top));
      side = raw < 0 ? -1 : 1; k = side < 0 ? Math.min(4, held + 1) : Math.min(4, N - held);
      a = Math.max(-.55, Math.min(.55, raw)); lift = Math.max(.12, Math.abs(a));
    } else { clock += dt; lift += (Math.max(.45, lift * .97) - lift) * dt; a = side * lift * Math.cos(clock * 3.6); }
    for (let i = 0; i < N; i++) {
      const angle = a < 0 ? (i < k ? a : 0) : (i >= N - k ? a : 0), px = x0 + i * 2 * r;
      const x = px + Math.sin(angle) * L, y = top + Math.cos(angle) * L;
      line(c, [[px - r * .5, top], [x, y], [px + r * .5, top]], DIM, 1.4);
      const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
      g.addColorStop(0, '#fff3cf'); g.addColorStop(.35, SODIUM); g.addColorStop(1, '#6d4a08');
      c.beginPath(); c.arc(x, y, r - .5, 0, TAU); c.fillStyle = g; c.fill();
    }
    line(c, [[x0 - r * 3, top], [x0 + r * 11, top]], PALE, 5);
  };
}

/** Sound as it really is: particles crowding together and spreading apart. */
function sound(): Draw {
  let sx = 0, sy = -1;
  return (c, w, h, t, _dt, hand) => {
    if (sy < 0) sy = h / 2;
    sx += ((hand.inside ? hand.x : 0) - sx) * .06; sy += ((hand.inside ? hand.y : h / 2) - sy) * .06;
    const g = Math.max(13, w / 44);
    for (let y = g / 2; y < h; y += g) for (let x = g / 2; x < w; x += g) {
      const dx = x - sx, dy = y - sy, d = Math.hypot(dx, dy) || 1, ph = d * .055 - t * 4.5, near = Math.min(1, d / 40);
      const s = Math.sin(ph) * g * .62 * near, dense = -Math.cos(ph) * .5 + .5;
      ball(c, x + dx / d * s, y + dy / d * s, 1.3 + dense * 1.9, dense > .72 ? SODIUM : `rgba(143,196,187,${.35 + dense * .6})`);
    }
  };
}

/** White light through a prism, traced with Snell's law for each colour. */
function prism(): Draw {
  let tilt = 0;
  type V = [number, number];
  const bend = ([dx, dy]: V, [nx, ny]: V, eta: number): V | null => {
    let cos = -(dx * nx + dy * ny); if (cos < 0) { nx = -nx; ny = -ny; cos = -cos; }
    const k = 1 - eta * eta * (1 - cos * cos); if (k < 0) return null;
    const m = eta * cos - Math.sqrt(k); return [eta * dx + m * nx, eta * dy + m * ny];
  };
  return (c, w, h, t, _dt, hand) => {
    const goal = hand.inside ? (hand.x / w - .5) * .5 : Math.sin(t * .6) * .16;
    tilt += (goal - tilt) * .07;
    const s = Math.min(w * .42, h * .74), cx = w * .46, cy = h * .56, H = s * .866;
    const A: V = [cx, cy - H * .6], B: V = [cx - s / 2, cy + H * .4], C: V = [cx + s / 2, cy + H * .4];
    const hit: V = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], a = -.42 + tilt, d: V = [Math.cos(a), Math.sin(a)];
    const n1: V = [-.866, -.5], n2: V = [.866, -.5], far = w * 1.2;
    line(c, [[hit[0] - d[0] * far, hit[1] - d[1] * far], hit], '#fff', 4);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) {
      const f = i / 39, n = 1.46 + f * .14, inside = bend(d, n1, 1 / n); if (!inside) continue;
      // Where the ray meets the right-hand face
      const u = ((A[0] - hit[0]) * n2[0] + (A[1] - hit[1]) * n2[1]) / (inside[0] * n2[0] + inside[1] * n2[1]);
      const out: V = [hit[0] + inside[0] * u, hit[1] + inside[1] * u], e = bend(inside, n2, n);
      const hue = f * 275;
      line(c, [hit, out], `hsla(${hue},90%,60%,.16)`, 2);
      if (e && out[1] < C[1]) line(c, [out, [out[0] + e[0] * far, out[1] + e[1] * far]], `hsla(${hue},95%,58%,.62)`, Math.max(3, h * .011));
    }
    c.globalCompositeOperation = 'source-over';
    c.beginPath(); [A, B, C].forEach(([x, y]) => c.lineTo(x, y)); c.closePath();
    c.fillStyle = 'rgba(143,196,187,.1)'; c.fill(); c.strokeStyle = PALE; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
  };
}

/** Sixteen masses joined by springs. Move one and all of them feel it. */
function springs(): Draw {
  const N = 16, y = new Float32Array(N + 2), v = new Float32Array(N + 2); let rest = 4.6, turn = 0;
  return (c, w, h, _t, dt, hand) => {
    const x = (i: number) => (w * i) / (N + 1), near = hand.inside ? Math.round(hand.x / w * (N + 1)) : -1;
    const grab = hand.pick >= 0 ? hand.pick + 1 : near >= 1 && near <= N ? near : -1;
    const pull = hand.pick >= 0 ? -h * .3 : hand.y - h / 2;
    if ((rest += dt) > 5 && grab < 0) { rest = 0; v[2 + (turn = (turn + 5) % 13)] = h * 5; }
    if (grab > 0) rest = 0;
    for (let s = 0; s < 4; s++) {
      for (let i = 1; i <= N; i++) v[i] += (260 * (y[i - 1] - 2 * y[i] + y[i + 1]) - .55 * v[i]) * dt / 4;
      for (let i = 1; i <= N; i++) y[i] += v[i] * dt / 4;
      if (grab > 0) { y[grab] += (pull - y[grab]) * .12; v[grab] = 0; }
    }
    const Y = (i: number) => h / 2 + Math.max(-h * .44, Math.min(h * .44, y[i]));
    for (let i = 0; i <= N; i++) {
      const pts: number[][] = [], ax = x(i), ay = Y(i), bx = x(i + 1), by = Y(i + 1), len = Math.hypot(bx - ax, by - ay);
      for (let k = 0; k <= 12; k++) { const f = k / 12, z = k > 1 && k < 11 ? (k % 2 ? 5 : -5) : 0; pts.push([ax + (bx - ax) * f - (by - ay) / len * z, ay + (by - ay) * f + (bx - ax) / len * z]); }
      line(c, pts, '#5d8a82', 1.4);
    }
    for (let i = 1; i <= N; i++) ball(c, x(i), Y(i), grab === i ? 14 : Math.min(10, w / 50), grab === i ? SODIUM : PALE);
  };
}

/** An idea spreading from one point through a network. */
function spread(): Draw {
  let nodes: number[][] = [], links: number[][] = [], W = 0, H = 0, from = [0, 0], start = 0;
  return (c, w, h, t, _dt, hand) => {
    if (w !== W || h !== H) {
      W = w; H = h; nodes = []; links = [];
      const g = Math.max(38, w / 13);
      for (let j = 0, y = g / 2; y < h; y += g * .86, j++) for (let x = (j % 2 ? g : g / 2); x < w; x += g) nodes.push([x + Math.sin(x * 9 + y) * g * .24, y + Math.cos(y * 7 + x) * g * .24]);
      nodes.forEach((a, i) => nodes.forEach((b, j) => { if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < g * 1.25) links.push([i, j]); }));
      from = nodes[Math.floor(nodes.length * .4)]; start = t;
    }
    if (hand.tapped) { from = [hand.x, hand.y]; start = t; }
    if (t - start > 8) { start = t; from = nodes[Math.floor((Math.sin(t) * .5 + .5) * (nodes.length - 1))]; }
    const life = nodes.map(([x, y]) => (t - start) - Math.hypot(x - from[0], y - from[1]) / (w * .28));
    const fade = Math.min(1, Math.max(0, 8 - (t - start)));
    links.forEach(([i, j]) => { const q = Math.min(life[i], life[j]); line(c, [nodes[i], nodes[j]], q > 0 ? `rgba(240,179,35,${(.25 + .6 * Math.exp(-q * 1.6)) * fade + .08})` : 'rgba(143,196,187,.16)', 1.3); });
    nodes.forEach(([x, y], i) => { const q = life[i]; if (q > 0) { ball(c, x, y, 4 + 11 * Math.exp(-q * 3.5), `rgba(240,179,35,${.25 * fade})`); } ball(c, x, y, q > 0 ? 3.4 + 4 * Math.exp(-q * 3) : 2.6, q > 0 && fade > .4 ? SODIUM : '#5d8a82'); });
  };
}

/** Electric and magnetic fields at right angles, travelling together. */
function light(): Draw {
  let k = 9;
  return (c, w, h, t, _dt, hand) => {
    k += ((hand.inside ? 5 + hand.x / w * 14 : 9) - k) * .06;
    const P = (f: number): number[] => [w * (.04 + .92 * f), h * (.66 - .24 * f)], E: number[][] = [], B: number[][] = [];
    for (let i = 0; i <= 110; i++) {
      const f = i / 110, [x, y] = P(f), s = Math.sin(f * k * 2 - t * 3.2), grow = .75 + f * .35;
      const e = [x, y - s * h * .28 * grow], b = [x + s * h * .2 * grow, y + s * h * .15 * grow];
      line(c, [[x, y], e], 'rgba(240,179,35,.42)', 1.3); line(c, [[x, y], b], 'rgba(143,196,187,.42)', 1.3);
      E.push(e); B.push(b);
    }
    line(c, [P(0), P(1)], PALE, 1.5); line(c, B, FOAM, 3); line(c, E, SODIUM, 3);
  };
}

const all: Record<string, () => Draw> = { metronomes, pendulums, cradle, sound, prism, springs, spread, light };

export function mount(host: HTMLElement) {
  const canvas = host.querySelector('canvas')!, button = host.querySelector('button')!, c = canvas.getContext('2d')!;
  const draw = all[host.dataset.stage!](), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hand: Hand = { x: 0, y: 0, down: false, inside: false, tapped: false, pick: -1 };
  let w = 0, h = 0, t = 0, last = 0, frame = 0, paused = false, seen = false;
  const paint = (dt: number) => { t += dt; c.clearRect(0, 0, w, h); draw(c, w, h, t, dt, hand); hand.tapped = false; };
  const loop = (now: number) => { paint(last ? Math.min((now - last) / 1000, .034) : .016); last = now; frame = requestAnimationFrame(loop); };
  const sync = () => {
    const run = seen && !paused && !reduce && !document.hidden;
    if (run && !frame) { last = 0; frame = requestAnimationFrame(loop); }
    if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
  };
  new ResizeObserver(() => {
    const d = Math.min(devicePixelRatio, 2, Math.sqrt(2.4e6 / Math.max(1, canvas.clientWidth * canvas.clientHeight)));
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * d; canvas.height = h * d; c.setTransform(d, 0, 0, d, 0, 0); c.lineCap = c.lineJoin = 'round';
    if (reduce) for (let i = 0; i < 130; i++) paint(.016); else paint(0);
  }).observe(canvas);
  const move = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); hand.x = e.clientX - b.left; hand.y = e.clientY - b.top; };
  canvas.addEventListener('pointermove', (e) => { move(e); hand.inside = e.pointerType === 'mouse' || hand.down; });
  canvas.addEventListener('pointerdown', (e) => { move(e); hand.down = hand.tapped = hand.inside = true; canvas.setPointerCapture(e.pointerId); });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) canvas.addEventListener(type, (e) => { hand.down = false; if (type !== 'pointerup' || e.pointerType !== 'mouse') hand.inside = false; });
  // Rows elsewhere on the page can point at one part of the experiment.
  document.querySelectorAll<HTMLElement>('[data-pick]').forEach((el) => {
    el.addEventListener('pointerenter', () => (hand.pick = Number(el.dataset.pick)));
    el.addEventListener('pointerleave', () => (hand.pick = -1));
    el.addEventListener('focusin', () => (hand.pick = Number(el.dataset.pick)));  // keyboards and TV remotes
    el.addEventListener('focusout', () => (hand.pick = -1));
  });
  button.hidden = reduce;
  button.addEventListener('click', () => { paused = !paused; button.textContent = paused ? 'Play' : 'Pause'; sync(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }).observe(host);
  document.addEventListener('visibilitychange', sync);
}
