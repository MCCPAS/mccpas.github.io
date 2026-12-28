import { APP } from '../../app.config.mjs';

// The app shell: install, offline, tabs and tiles.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* Install ------------------------------------------------------------------ */
interface InstallPrompt extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
const store = window as unknown as { installPrompt?: InstallPrompt };
const buttons = [...document.querySelectorAll<HTMLElement>('[data-install]')], how = document.querySelector<HTMLDialogElement>('.how');
const toastBox = document.querySelector<HTMLElement>('[data-toast]')!;
let toastTimer = 0;
const toast = (text: string) => { toastBox.textContent = text; toastBox.classList.add('show'); clearTimeout(toastTimer); toastTimer = window.setTimeout(() => toastBox.classList.remove('show'), 4500); };
const installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const showInstall = (on: boolean) => { buttons.forEach((b) => (b.hidden = !on)); root.classList.toggle('installed', !on); };
showInstall(APP && !installed);
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const kind = ios ? 'ios' : /Android/.test(ua) ? 'android' : /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrom/.test(ua) ? 'mac' : 'desktop';
how?.querySelectorAll<HTMLElement>('[data-how]').forEach((p) => (p.hidden = p.dataset.how !== kind));
buttons.forEach((b) => b.addEventListener('click', async () => {
  const ask = store.installPrompt;
  if (!ask) return how?.showModal();
  store.installPrompt = undefined;               // a prompt can be used once
  await ask.prompt();
}));
addEventListener('appinstalled', () => { showInstall(false); toast('Installed. Look for MCC Physics among your apps.'); });

/* Offline ------------------------------------------------------------------ */
if (APP) {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/sw.js`).catch(() => {});
  addEventListener('offline', () => toast("You're offline. Saved pages still work."));
  addEventListener('online', () => toast("You're back online."));
} else if ('serviceWorker' in navigator) {
  // If the app was on before, remove what it left in visitors' browsers.
  navigator.serviceWorker.getRegistrations().then((all) => all.forEach((r) => r.unregister())).catch(() => {});
}

/* Tabs: long pages become side-by-side panels. Without JavaScript they stay stacked. */
document.querySelectorAll<HTMLElement>('[data-tabs]').forEach((box) => {
  const panels = [...box.querySelectorAll<HTMLElement>(':scope > [data-tab]')], list = document.createElement('div'), pill = document.createElement('span');
  list.className = 'tablist'; list.setAttribute('role', 'tablist'); list.setAttribute('aria-label', box.dataset.tabs!); pill.className = 'pill';
  let at = -1;
  const tabs = panels.map((panel, i) => {
    const b = document.createElement('button'), label = document.createElement('span');
    b.type = 'button'; b.id = `tab-${i}`; label.textContent = panel.dataset.tab!; b.append(label);
    panel.id ||= `panel-${i}`;
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', b.id);
    b.addEventListener('click', () => go(i));
    list.append(b);
    return b;
  });
  const set = (i: number) => {
    at = i;
    panels.forEach((p, k) => (p.hidden = k !== i));
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    tabs[i].prepend(pill);
  };
  function go(i: number) {
    if (i === at || !panels[i]) return;
    const way = i > at ? 'fwd' : 'bwd';
    tabs[i].scrollIntoView({ block: 'nearest', inline: 'center' });
    if (calm || !('startViewTransition' in document)) return set(i);
    root.classList.add('local', way); box.classList.add('moving');
    const v = document.startViewTransition(() => set(i)), done = () => { root.classList.remove('local', way); box.classList.remove('moving'); };
    v.ready.catch(() => {}); v.finished.then(done, done);
  }
  list.addEventListener('keydown', (e) => {
    const to = e.key === 'ArrowRight' ? (at + 1) % tabs.length : e.key === 'ArrowLeft' ? (at + tabs.length - 1) % tabs.length : -1;
    if (to >= 0) { e.preventDefault(); go(to); tabs[to].focus(); }
  });
  let x = 0, y = 0, live = false;
  box.addEventListener('touchstart', (e) => { live = !(e.target as Element).closest('.table-scroll,input,.tablist'); x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (live && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) go(at + (dx < 0 ? 1 : -1)); });
  // Links such as contributions#arthur-fund open the right panel.
  const fromHash = () => { const t = location.hash && document.getElementById(location.hash.slice(1)); return t ? panels.findIndex((p) => p.contains(t)) : -1; };
  box.prepend(list); box.classList.add('ready');
  const first = fromHash(); set(Math.max(0, first));
  if (first >= 0) requestAnimationFrame(() => box.scrollIntoView());
  addEventListener('hashchange', () => { const i = fromHash(); if (i >= 0) { go(i); box.scrollIntoView(); } });
});

/* Tiles lean towards the pointer and catch the light. ----------------------- */
if (!calm && matchMedia('(hover: hover)').matches) document.querySelectorAll<HTMLElement>('.tile').forEach((t) => {
  t.addEventListener('pointermove', (e) => {
    const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    t.style.setProperty('--rx', `${(.5 - y) * 5}deg`); t.style.setProperty('--ry', `${(x - .5) * 5}deg`);
    t.style.setProperty('--gx', `${x * 100}%`); t.style.setProperty('--gy', `${y * 100}%`);
  });
  t.addEventListener('pointerleave', () => { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); });
});
