// Site-wide motion: headings carry a wave, dividers are strings you can pluck, buttons fill from the pointer.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Send one wave through a heading's letters. The text is always visible, and is restored afterwards. */
async function wave(el: HTMLElement) {
  if (el.children.length || el.dataset.waved) return;
  el.dataset.waved = '1';
  const text = el.textContent!, letters: HTMLElement[] = [];
  el.setAttribute('aria-label', text);
  el.replaceChildren(...text.split(/(\s+)/).map((word) => {
    if (!word.trim()) return document.createTextNode(' ');
    const span = document.createElement('span');
    span.ariaHidden = 'true'; span.style.cssText = 'display:inline-block;white-space:nowrap';
    for (const ch of word) { const s = document.createElement('span'); s.textContent = ch; s.style.display = 'inline-block'; letters.push(s); span.append(s); }
    return span;
  }));
  await Promise.all(letters.map((s, i) => s.animate(
    [{ transform: 'none' }, { transform: 'translateY(-.3em) rotate(-5deg)', offset: .3 }, { transform: 'translateY(.11em) rotate(2deg)', offset: .6 }, { transform: 'translateY(-.03em)', offset: .82 }, { transform: 'none' }],
    { duration: 1000, delay: i * 24, easing: 'ease-in-out' }).finished)).catch(() => {});
  el.textContent = text;
  el.removeAttribute('aria-label');
}

/** A section divider that behaves like a stretched string. */
function string(section: HTMLElement) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  svg.setAttribute('class', 'string'); svg.setAttribute('aria-hidden', 'true'); svg.append(path);
  section.classList.add('strung'); section.prepend(svg);
  let amp = 0, at = .5, t0 = 0, frame = 0;
  const shape = (now: number) => {
    const w = svg.clientWidth, t = (now - t0) / 1000, a = amp * Math.exp(-t * 2.1);
    let d = '';
    // Sum of the string's first harmonics for a pluck at `at`
    for (let i = 0; i <= 80; i++) {
      const x = i / 80; let y = 0;
      for (let n = 1; n < 8; n++) y += Math.sin(n * Math.PI * at) / (n * n) * Math.sin(n * Math.PI * x) * Math.cos(n * t * 15) * Math.exp(-t * n * .5);
      d += `${i ? 'L' : 'M'}${(x * w).toFixed(1)} ${(30 + y * a).toFixed(2)}`;
    }
    path.setAttribute('d', d);
    if (a > .15) frame = requestAnimationFrame(shape); else frame = 0;
  };
  const pluck = (x: number, a: number) => { at = Math.min(.95, Math.max(.05, x)); amp = a; t0 = performance.now(); if (!frame) frame = requestAnimationFrame(shape); };
  new ResizeObserver(() => shape(performance.now())).observe(svg);
  if (calm) return;
  svg.addEventListener('pointerenter', (e) => pluck(e.offsetX / svg.clientWidth, 24 * (e.movementY < 0 ? -1 : 1)));
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { pluck(.22, 22); o.disconnect(); } }, { rootMargin: '0px 0px -18% 0px' }).observe(svg);
}

/** Count a whole number up to the value already in the page. */
function count(el: HTMLElement) {
  const end = Number(el.textContent); if (!Number.isInteger(end)) return;
  const t0 = performance.now(), tick = (now: number) => {
    const p = Math.min(1, Math.max(0, (now - t0) / 1300)); // a frame can be stamped just before t0
    el.textContent = String(Math.round(end * (1 - (1 - p) ** 4)));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

document.querySelectorAll<HTMLElement>('main > section:not(.deep), main > section.deep + section').forEach((s) => { if (s.previousElementSibling?.matches('section:not(.deep)')) string(s); });
document.addEventListener('pointerover', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('.btn'); if (!b || b.contains(e.relatedTarget as Node)) return;
  const r = b.getBoundingClientRect(); b.style.setProperty('--bx', `${e.clientX - r.left}px`); b.style.setProperty('--by', `${e.clientY - r.top}px`);
});
if (!calm) {
  const see = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    see.unobserve(e.target); (e.target as HTMLElement).matches('[data-count]') ? count(e.target as HTMLElement) : wave(e.target as HTMLElement);
  }), { rootMargin: '0px 0px -15% 0px' });
  document.querySelectorAll('main h1, main h2, [data-count]').forEach((el) => see.observe(el));
}

// Older tablets and TVs have no popover API: open the menu with a class instead.
if (!('popover' in HTMLElement.prototype)) {
  document.documentElement.classList.add('no-popover');
  const menu = document.getElementById('menu')!;
  document.querySelectorAll<HTMLElement>('[popovertarget]').forEach((b) => b.addEventListener('click', () => {
    if (menu.classList.toggle('open')) menu.querySelector('button')!.focus();
  }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') menu.classList.remove('open'); });
}

/** Countdown to the Meet. The plain date stays in the page either way. */
document.querySelectorAll<HTMLElement>('[data-countdown]').forEach((el) => {
  const end = Date.parse(el.dataset.countdown!), cells = [...el.querySelectorAll<HTMLElement>('b')];
  const tick = () => {
    const s = Math.floor((end - Date.now()) / 1000);
    if (s <= 0) { el.hidden = true; return; }
    el.hidden = false;
    [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => {
      const cell = cells[i], next = i ? String(v).padStart(2, '0') : String(v);
      if (!cell || cell.textContent === next) return;
      cell.textContent = next;
      if (!calm) cell.animate([{ transform: 'translateY(-.35em)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    setTimeout(tick, 1000 - (Date.now() % 1000));
  };
  tick();
});

/* Whole calendar days in Indian time, so the number changes at midnight in Chennai */
const istDay = (t: number) => Math.floor((t + 19800000) / 86400000);
document.querySelectorAll<HTMLElement>('[data-days-to]').forEach((el) => {
  const day = istDay(Date.parse(el.dataset.daysTo!)), number = el.querySelector('b')!, label = el.querySelector('span')!;
  const show = () => {
    const left = day - istDay(Date.now());
    el.hidden = left < 0;
    number.textContent = left ? String(left) : 'Today';
    label.textContent = left ? (left === 1 ? ' day to go' : ' days to go') : '';
  };
  show();
  setInterval(show, 60000);
});
