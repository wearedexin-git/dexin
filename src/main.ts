import { collectibles, stationById, stations, type Hotspot, type Station } from './scenes';

const ASPECT = 16 / 9; // stesso formato dei video di transizione
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const viewport = $('viewport');
const backBtn = $<HTMLButtonElement>('back-btn');
const menu = $('menu');
const menuBtn = $<HTMLButtonElement>('menu-btn');
const sheet = $<HTMLDialogElement>('sheet');
const sheetBody = $('sheet-body');
const toastEl = $('toast');
const hint = $('hint');

/* ---------- Collezionabili (preferenza per-visitatore, localStorage opzionale) ---------- */

const found = new Set<string>();
try {
  for (const id of JSON.parse(localStorage.getItem('dexin-eggs') ?? '[]')) found.add(id);
} catch { /* storage non disponibile: si riparte da zero */ }

function updateEggs() {
  $('eggs-count').textContent = `${found.size}/${collectibles.length}`;
  document.querySelectorAll<HTMLElement>('[data-egg]').forEach((el) => {
    el.classList.toggle('is-found', found.has(el.dataset.egg!));
  });
}

function collect(id: string) {
  if (found.has(id)) return;
  found.add(id);
  try { localStorage.setItem('dexin-eggs', JSON.stringify([...found])); } catch { /* ignora */ }
  updateEggs();
  const c = collectibles.find((c) => c.id === id)!;
  $('eggs-btn').animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }],
    { duration: 450, easing: 'ease-out' },
  );
  if (found.size === collectibles.length) {
    setTimeout(() => openSheet(`
      <p class="tag">Collezione completa</p>
      <h2>Hai trovato tutto.</h2>
      <p>Chi esplora così merita un caffè (macchiato, ovviamente). Scrivici citando il codice <strong>SCAFFALE5</strong> e la prima call è offerta.</p>
      <button class="cta" data-action="contact">Scrivici</button>`), 700);
  } else {
    toast(`✦ Trovato: ${c.name} · ${found.size}/${collectibles.length}`);
  }
}

function showEggs() {
  openSheet(`
    <p class="tag">Oggetti trovati</p>
    <h2>${found.size} su ${collectibles.length}</h2>
    <ul class="eggs">${collectibles
      .map((c) => `<li class="${found.has(c.id) ? 'is-found' : ''}">${found.has(c.id) ? '✦ ' + c.name : '✧ ???'}</li>`)
      .join('')}</ul>
    <p class="muted">Alcuni oggetti sullo scaffale nascondono un segreto. Altri si guadagnano giocando.</p>`);
}

/* ---------- UI di supporto ---------- */

let toastTimer = 0;
function toast(msg: string) {
  toastEl.textContent = msg;
  // popover = top layer: resta visibile anche sopra un <dialog> aperto
  try { toastEl.hidePopover(); toastEl.showPopover(); } catch { /* browser senza Popover API */ }
  toastEl.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('is-on'), 2600);
}

function openSheet(html: string) {
  sheetBody.innerHTML = html;
  if (!sheet.open) sheet.showModal();
}
sheet.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t === sheet || t.closest('[data-close]')) sheet.close();
});

function setMenu(open: boolean) {
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.textContent = open ? 'Chiudi' : 'Menu';
  if (open) menu.querySelector('button')?.focus();
}

/* ---------- Stazioni ---------- */

interface StationView {
  data: Station;
  el: HTMLElement;
  stage: HTMLElement;
  img: HTMLImageElement;
  panX: number;
  ready: Promise<void>;
}

const views = new Map<string, StationView>();
let current: StationView;
let busy = false;

const wait = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));

function srcset(data: Station, ext: string) {
  return (data.widths ?? [1200, 2400]).map((w) => `${import.meta.env.BASE_URL}img/${data.image}-${w}.${ext} ${w}w`).join(', ');
}

function hotspotEl(h: Hotspot): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = `hotspot hotspot--${h.kind}${h.tone ? ` tone-${h.tone}` : ''}${h.labelLeft ? ' label-left' : ''}`;
  b.style.left = `${h.x}%`;
  b.style.top = `${h.y}%`;
  b.dataset.id = h.id;
  if (h.egg) b.dataset.egg = h.egg;
  b.setAttribute('aria-label', h.label ?? 'Oggetto da scoprire');
  b.innerHTML = `<span class="dot" aria-hidden="true"></span>${h.label ? `<span class="label">${h.label}</span>` : ''}`;
  return b;
}

function buildStation(data: Station, eager = false): StationView {
  const el = document.createElement('section');
  el.className = 'station';
  el.setAttribute('aria-label', data.title);
  el.hidden = !eager;
  el.innerHTML = `
    <div class="stage">
      <picture>
        <source type="image/avif" srcset="${srcset(data, 'avif')}" sizes="max(100vw, 178vh)">
        <img srcset="${srcset(data, 'jpg')}" src="${import.meta.env.BASE_URL}img/${data.image}-1200.jpg" sizes="max(100vw, 178vh)"
             alt="" decoding="async" ${eager ? 'fetchpriority="high"' : ''} draggable="false">
      </picture>
      <div class="hotspots"></div>
    </div>`;
  const stage = el.querySelector<HTMLElement>('.stage')!;
  const layer = el.querySelector<HTMLElement>('.hotspots')!;
  data.hotspots.forEach((h) => layer.append(hotspotEl(h)));
  const img = el.querySelector('img')!;
  const ready = new Promise<void>((res) => {
    if (img.complete && img.naturalWidth) res();
    else img.addEventListener('load', () => res(), { once: true });
    img.addEventListener('error', () => res(), { once: true });
  }).then(() => Promise.race([img.decode().catch(() => {}), wait(1500)])); // decode() può restare appeso a pagina nascosta
  viewport.append(el);
  if (data.video) preloadVideo(data.video.in);
  const view: StationView = { data, el, stage, img, panX: NaN, ready };
  views.set(data.id, view);
  enablePan(view);
  layout(view);
  return view;
}

/** "cover" della foto 16:9 sul viewport; in verticale si può trascinare in orizzontale. */
function layout(v: StationView) {
  const vw = innerWidth, vh = innerHeight;
  const w = Math.max(vw, vh * ASPECT), h = w / ASPECT;
  const minX = vw - w;
  if (Number.isNaN(v.panX)) v.panX = vw / 2 - (v.data.focusX / 100) * w;
  v.panX = Math.min(0, Math.max(minX, v.panX));
  Object.assign(v.stage.style, { width: `${w}px`, height: `${h}px`, left: `${v.panX}px`, top: `${(vh - h) / 2}px` });
  v.el.classList.toggle('can-pan', minX < -1);
}

addEventListener('resize', () => views.forEach(layout));

function enablePan(v: StationView) {
  let startX = 0, startPan = 0, dragging = false, moved = false;
  v.el.addEventListener('pointerdown', (e) => {
    if (!v.el.classList.contains('can-pan')) return;
    dragging = true; moved = false;
    startX = e.clientX; startPan = v.panX;
  });
  addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 6) moved = true;
    if (moved) { v.panX = startPan + dx; layout(v); }
  });
  addEventListener('pointerup', () => { dragging = false; });
  // un trascinamento non deve diventare un click su un hotspot
  v.el.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); moved = false; } }, true);
}

/* ---------- Transizioni ----------
 * Con `video`: si riproduce la clip pre-renderizzata sopra le foto.
 * Senza: zoom sulla foto + dissolvenza (segnaposto).
 */

function screenPoint(v: StationView, xPct: number, yPct: number) {
  const r = v.stage.getBoundingClientRect();
  return { x: r.left + (xPct / 100) * r.width, y: r.top + (yPct / 100) * r.height };
}

function zoomKeyframes(v: StationView, x: number, y: number, scale: number) {
  const p = screenPoint(v, x, y);
  v.stage.style.transformOrigin = `${x}% ${y}%`;
  return [
    { transform: 'translate(0,0) scale(1)' },
    { transform: `translate(${innerWidth / 2 - p.x}px, ${innerHeight / 2 - p.y}px) scale(${scale})` },
  ];
}

// AV1 (WebM) dove supportato, altrimenti H.264 (Safari)
const videoExt = document.createElement('video').canPlayType('video/webm; codecs="av01.0.05M.08"') ? 'webm' : 'mp4';
const videoCache = new Map<string, HTMLVideoElement>();

function preloadVideo(name: string) {
  let v = videoCache.get(name);
  if (!v) {
    v = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: `${import.meta.env.BASE_URL}video/${name}.${videoExt}` });
    v.className = 'transition-video';
    v.setAttribute('aria-hidden', 'true');
    v.load();
    videoCache.set(name, v);
  }
  return v;
}

const fadeMs = 140;

/** Riproduce la clip esattamente sopra la foto di partenza, poi `onEnd` scambia le stazioni sotto. */
async function playVideo(name: string, over: StationView, onEnd: () => void) {
  const video = preloadVideo(name);
  const r = over.stage.getBoundingClientRect();
  Object.assign(video.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  video.currentTime = 0;
  viewport.append(video);
  // i browser mettono in pausa i video nelle schede nascoste: si riprende al ritorno
  const resume = () => { if (!document.hidden && video.paused && !video.ended) video.play().catch(() => {}); };
  document.addEventListener('visibilitychange', resume);
  try {
    await video.play();
    await video.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fadeMs }).finished;
    await new Promise((res) => video.addEventListener('ended', res, { once: true }));
    onEnd();
    await video.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fadeMs }).finished;
  } catch {
    onEnd(); // autoplay bloccato o file mancante: si passa direttamente alla stazione
  } finally {
    document.removeEventListener('visibilitychange', resume);
    video.remove();
  }
}

async function goTo(id: string) {
  if (busy || current.data.id === id) return;
  busy = true;
  setMenu(false);
  hint.classList.add('is-off');
  const next = views.get(id) ?? buildStation(stationById(id));
  const goingIn = next.data.parent === current.data.id;
  const zoomed = goingIn ? next : current; // la stazione "figlia"
  const parent = views.get(zoomed.data.parent!)!;

  current.el.classList.add('is-leaving');
  await next.ready;
  // stesso formato e stessa inquadratura: la fine del video combacia con la foto d'arrivo
  if (zoomed.data.video) next.panX = current.panX;
  next.el.hidden = false;
  layout(next);

  if (reduceMotion) {
    await next.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 }).finished;
    current.el.hidden = true;
  } else if (zoomed.data.video) {
    const leaving = current;
    next.el.style.opacity = '0';
    await playVideo(goingIn ? zoomed.data.video.in : zoomed.data.video.out, current, () => {
      next.el.style.opacity = '';
      leaving.el.hidden = true;
    });
    if (goingIn) preloadVideo(zoomed.data.video.out);
  } else {
    const from = zoomed.data.enterFrom!;
    const kf = zoomKeyframes(parent, from.x, from.y, from.scale);
    const dur = 1500;
    const easing = 'cubic-bezier(.65,0,.35,1)';
    if (goingIn) {
      next.el.style.opacity = '0';
      const zoom = parent.stage.animate(kf, { duration: dur, easing, fill: 'forwards' });
      const fade = next.el.animate(
        [{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: dur * 0.5, delay: dur * 0.5, easing: 'ease-out', fill: 'forwards' },
      );
      await Promise.all([zoom.finished, fade.finished]);
      parent.el.hidden = true;
      zoom.cancel(); fade.cancel();
      next.el.style.opacity = '';
    } else {
      // all'indietro: la figlia sfuma mentre il padre "si allontana"
      next.el.style.zIndex = '0';
      const zoom = parent.stage.animate([...kf].reverse(), { duration: dur, easing, fill: 'forwards' });
      const fade = current.el.animate(
        [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.12)' }],
        { duration: dur * 0.4, easing: 'ease-in', fill: 'forwards' },
      );
      await Promise.all([zoom.finished, fade.finished]);
      current.el.hidden = true;
      zoom.cancel(); fade.cancel();
      next.el.style.zIndex = '';
    }
  }

  current.el.classList.remove('is-leaving');
  current = next;
  backBtn.hidden = !current.data.parent;
  document.title = current.data.parent ? `${current.data.title} — Dexin` : 'Dexin — UXE & comunicazione';
  history.replaceState(null, '', current.data.parent ? `#${current.data.id}` : location.pathname);
  current.el.querySelector<HTMLElement>('.hotspot')?.focus({ preventScroll: true });
  busy = false;
}

/* ---------- Azioni ---------- */

const hotspotById = new Map(stations.flatMap((s) => s.hotspots.map((h) => [h.id, h] as const)));

function showInfo(h: Hotspot) {
  const i = h.info!;
  openSheet(`<p class="tag">${i.tag}</p><h2>${i.title}</h2><p>${i.body}</p><p class="muted">Sezione in arrivo nel prototipo successivo.</p>`);
}

function contactForm() {
  collect('luce-verde');
  openSheet(`
    <p class="tag">Luce verde</p>
    <h2>Parliamo del tuo progetto.</h2>
    <form class="form" id="contact">
      <label>Nome <input name="name" autocomplete="name" required></label>
      <label>Email <input name="email" type="email" autocomplete="email" required></label>
      <label>Di cosa hai bisogno? <textarea name="msg" rows="3"></textarea></label>
      <button class="cta">Invia</button>
      <p class="muted" id="form-note"></p>
    </form>`);
  $('contact').addEventListener('submit', (e) => {
    e.preventDefault();
    $('form-note').textContent = 'Prototipo: il modulo non invia ancora nulla.';
  });
}

async function beerPong() {
  sheet.close();
  const { startBeerPong } = await import('./games/beerpong'); // caricato solo al primo click
  startBeerPong({ onWin: () => collect('beerpong') });
}

function runAction(name: string) {
  if (name === 'beerpong') beerPong();
  else if (name === 'contact') contactForm();
  else if (name === 'not-today') toast('Ok, niente fretta. Il semaforo resta qui.');
}

function activate(h: Hotspot) {
  hint.classList.add('is-off');
  if (h.kind === 'goto') goTo(h.target!);
  else if (h.kind === 'info') showInfo(h);
  else if (h.kind === 'egg') collect(h.egg!);
  else if (h.kind === 'action') runAction(h.action!);
}

viewport.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('.hotspot');
  if (b && !busy) activate(hotspotById.get(b.dataset.id!)!);
});

document.addEventListener('click', (e) => {
  const t = (e.target as HTMLElement).closest<HTMLElement>('[data-go],[data-info],[data-action]');
  if (!t || t.closest('#viewport')) return;
  setMenu(false);
  if (t.dataset.go) goTo(t.dataset.go);
  else if (t.dataset.info) showInfo(hotspotById.get(t.dataset.info)!);
  else if (t.dataset.action) runAction(t.dataset.action);
});

menuBtn.addEventListener('click', () => setMenu(menu.hidden));
backBtn.addEventListener('click', () => current.data.parent && goTo(current.data.parent));
$('eggs-btn').addEventListener('click', showEggs);
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || sheet.open) return;
  if (!menu.hidden) setMenu(false);
  else if (current.data.parent) goTo(current.data.parent);
});

/* ---------- Avvio ---------- */

current = buildStation(stationById('hub'), true);
updateEggs();
current.ready.then(() => {
  $('loader').classList.add('is-off');
  // in verticale la scena è più larga dello schermo: lo diciamo e lo mostriamo con un piccolo "sbirciare"
  if (current.el.classList.contains('can-pan')) {
    hint.textContent = 'Trascina per esplorare lo scaffale. Tocca gli oggetti con l\'etichetta.';
    if (!reduceMotion) {
      current.stage.animate(
        [{ transform: 'translateX(0)' }, { transform: 'translateX(70px)' }, { transform: 'translateX(-70px)' }, { transform: 'translateX(0)' }],
        { duration: 1800, delay: 500, easing: 'ease-in-out' },
      );
    }
  }
  // precarica solo le stazioni raggiungibili, quando il browser è libero
  const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 300));
  idle(() => stations.filter((s) => s.parent === 'hub').forEach((s) => buildStation(s)));
  if (location.hash === '#gioco') goTo('gioco');
});
