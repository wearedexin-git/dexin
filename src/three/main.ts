import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildScene, type LightId } from './scene';
import type { BeerPong } from './game'; // il gioco si scarica solo quando qualcuno lo avvia
import { DEFAULT_DIR, instant, LABELS, objectZone, zones, type Zone, type ZoneId } from './zones';
import { collectibles, INFO, METODO, QUIZ } from './content';
import { createPost } from './post';
import { createIntro } from './intro';
import { onPadChange, padStop, padTouch } from './devices';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('gl');
const labelsEl = $('labels');
const hint = $('hint');
hint.classList.add('is-off'); // il suggerimento compare a fine ingresso e sparisce da solo
hint.setAttribute('role', 'status'); // letto dai lettori di schermo, senza rubare il focus
const backBtn = $<HTMLButtonElement>('back');
const menu = $('menu');
const menuBtn = $<HTMLButtonElement>('menu-btn');
const sheet = $<HTMLDialogElement>('sheet');
const sheetBody = $('sheet-body');
const toastEl = $('toast');
const xrEl = $('xr');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const portrait = () => innerWidth < innerHeight;

// ritocchi di interfaccia: link alla versione classica, suggerimento più alto, etichette raggiungibili da tastiera
// (invisibili finché non hanno il focus: l'interattività si scopre col mouse, ma da tastiera si può navigare)
document.head.append(Object.assign(document.createElement('style'), { textContent: `
.hint{bottom:max(52px,calc(env(safe-area-inset-bottom) + 36px))}
.classico{position:fixed;z-index:9;right:16px;bottom:max(16px,env(safe-area-inset-bottom));font-size:12px;padding:6px 12px;opacity:.8}
.classico:hover,.classico:focus-visible{opacity:1}
.game-bar:not([hidden])~.classico{display:none}
#labels .label3d{opacity:0;pointer-events:none;transition:opacity .4s}
#labels .label3d.cue{opacity:1}
#labels .label3d.cue .text{background:var(--paper);color:var(--ink)}
@media(prefers-reduced-motion:reduce){.label3d.cue .dot::after{animation:none}}
#labels .label3d:focus-visible{opacity:1}
@media(max-width:420px){.brand{font-size:18px}.hud .pill{padding:8px 11px}}` }));
document.body.append(Object.assign(document.createElement('a'), { className: 'pill classico', href: 'classico.html', textContent: 'Versione classica' }));

/* ---------- Renderer: qualità piena, ma solo quando serve ---------- */

const renderer = (() => {
  try { return new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' }); }
  catch { location.replace('classico.html'); throw new Error('WebGL non disponibile'); } // senza 3D si passa alla versione classica
})();
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); // con l'antialiasing 1,5× è indistinguibile da 2×, e costa la metà
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // in questa versione di three è già filtrata (morbida)
renderer.toneMapping = THREE.NeutralToneMapping; // colori fedeli, bianchi puliti
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const parts = buildScene();
const { scene, props } = parts;

// riflessi realistici: una stanza virtuale illumina e si riflette su plastica, vetro e vinile
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.3;
pmrem.dispose();
parts.mood.apply(); // la lampada decide quanta luce ambiente c'è

// ombre di contatto: una macchia morbida sotto ogni oggetto lo "appoggia" sul piano
const blobTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,0.55)');
  r.addColorStop(0.5, 'rgba(0,0,0,0.22)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false });
const CONTACT: [string, number, number, number?, number?][] = [
  // oggetto, larghezza, profondità, spostamento x, spostamento z (in coordinate dell'oggetto)
  ['pila', 1.3, 1.3], ['blu', 2.3, 0.9, 1.12, 0], ['semaforo', 1.6, 1.6], ['lavagna', 3.0, 0.7, 0, 0.3],
  ['quaderno', 2.2, 2.8], ['macbook', 3.2, 2.6, 0, -0.1], ['ipad', 2.4, 1.3, 0, -0.2], ['visore', 2.8, 1.8], ['vinile', 1.5, 1.5],
  ['divano', 4.0, 1.9], ['omino', 0.7, 0.7], ['alieno', 2.6, 1.6], ['pizza', 3.0, 0.9, 0, 0.2],
];
for (const [name, w, d, dx = 0, dz = 0] of CONTACT) {
  const o = scene.getObjectByName(name);
  if (!o) continue;
  const k = o.scale.x;
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(w * k, d * k), blobMat.clone());
  blob.rotation.set(-Math.PI / 2, 0, o.rotation.y); // sempre steso sul piano, girato come l'oggetto
  // lo spostamento è nelle coordinate dell'oggetto: va ruotato come l'oggetto
  const ry = o.rotation.y, ox = (dx * Math.cos(ry) + dz * Math.sin(ry)) * k, oz = (-dx * Math.sin(ry) + dz * Math.cos(ry)) * k;
  blob.position.set(o.position.x + ox, 0.006, o.position.z + oz);
  blob.renderOrder = -1;
  o.userData.blob = blob;
  scene.add(blob);
}

// 2/12: oggetti messi da parte, non cancellati: ci ragioniamo piano piano. Per riaverne uno basta toglierlo da questa lista.
const HIDDEN: string[] = ['cavo-visore', 'vinile', 'tazza', 'sottomano', 'foglio', 'penna', 'lampada', 'pianta', 'pizza']; // nascosti, non cancellati: si possono riportare togliendoli da qui
for (const n of HIDDEN) {
  const o = scene.getObjectByName(n);
  if (!o) continue;
  o.visible = false;
  if (o.userData.blob) o.userData.blob.visible = false;
}
const isHidden = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (HIDDEN.includes(o.name)) return true; return false; };
for (let i = parts.pickables.length - 1; i >= 0; i--) if (isHidden(parts.pickables[i])) parts.pickables.splice(i, 1);

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 150);
const post = createPost(renderer, scene, camera);
const draw = () => post.render();

/* ---------- Stato ---------- */

type Mode = 'hub' | 'zone' | 'game' | 'xr';
let mode: Mode = 'hub';
let zone: Zone = zones.hub;
const pan: Partial<Record<ZoneId, number>> = {};

/* ---------- Camera ---------- */

type Pose = { pos: THREE.Vector3; look: THREE.Vector3; fov: number };

/** inquadratura che fa stare la zona nello schermo, qualunque sia il formato */
function poseFor(z: Zone): Pose {
  const aspect = innerWidth / innerHeight;
  const vertical = aspect < 1;
  if (!vertical && z.photo) {
    // stessa inquadratura della foto intera (3:2, come lo scatto originale): deve starci tutta, su qualunque schermo.
    // La calibrazione è fatta sul ritaglio 16:9, che ha lo stesso campo orizzontale della foto intera.
    const h = Math.tan(THREE.MathUtils.degToRad(z.photo.vfov / 2)) * (16 / 9); // tangente del semi-campo orizzontale
    const full = THREE.MathUtils.radToDeg(2 * Math.atan(h / 1.5)); // campo verticale della foto 3:2
    const fov = Math.max(full, THREE.MathUtils.radToDeg(2 * Math.atan(h / aspect)));
    return { pos: z.photo.pos.clone(), look: z.photo.look.clone(), fov };
  }
  const fov = vertical ? 42 : 30;
  const v = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const span = vertical ? z.spanPortrait : z.span;
  const look = (vertical && z.lookPortrait ? z.lookPortrait : z.look).clone();
  if (vertical && z.panPortrait && pan[z.id] !== undefined) look.x = pan[z.id]!;
  const dist = Math.max(span / 2 / (v * aspect), (span * 0.5) / 2 / v);
  return { pos: look.clone().addScaledVector(z.dir ?? DEFAULT_DIR, dist), look, fov };
}

const rig = {
  pos: new THREE.Vector3(),
  look: new THREE.Vector3(),
  parallax: new THREE.Vector2(),
  parallaxTarget: new THREE.Vector2(),
  tween: null as null | { from: Pose; to: Pose; t: number; dur: number; done?: () => void },
};

function flyTo(to: Pose, dur = 1.3, done?: () => void) {
  if (reduceMotion) { rig.pos.copy(to.pos); rig.look.copy(to.look); setFov(to.fov); done?.(); wake(); return; }
  rig.tween = { from: { pos: rig.pos.clone(), look: rig.look.clone(), fov: camera.fov }, to, t: 0, dur, done };
  wake();
}

function setFov(fov: number) {
  if (Math.abs(camera.fov - fov) < 0.01) return;
  camera.fov = fov;
  camera.updateProjectionMatrix();
}

function snapTo(p: Pose) { rig.pos.copy(p.pos); rig.look.copy(p.look); setFov(p.fov); }

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  post.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if ((mode === 'hub' || mode === 'zone') && !rig.tween) snapTo(poseFor(zone));
  wake();
}

/* ---------- Ciclo di disegno "on demand" ----------
 * Disegna solo mentre qualcosa si muove; a scena ferma la GPU riposa.
 */

let running = false;
let awakeUntil = 0;
let last = 0;

function wake(ms = 400) {
  awakeUntil = Math.max(awakeUntil, performance.now() + ms);
  if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const busy = tick(dt);
  draw();
  placeLabels();
  if (busy || now < awakeUntil) requestAnimationFrame(frame);
  else running = false;
}

/** piccole animazioni degli oggetti: ogni funzione ritorna false quando ha finito */
const anims = new Set<(dt: number) => boolean>();
function animate(fn: (t: number, dt: number) => boolean, always = false) {
  if (reduceMotion && !always) return; // con "riduci movimento" gli oggetti non fanno giravolte
  let t = 0;
  anims.add((dt) => { t += dt; return fn(t, dt); });
  wake();
}

/** aggiorna animazioni e fisica; true finché c'è movimento */
function tick(dt: number) {
  let busy = false;

  if (rig.tween) {
    const tw = rig.tween;
    tw.t = Math.min(1, tw.t + dt / tw.dur);
    const e = ease(tw.t);
    rig.pos.lerpVectors(tw.from.pos, tw.to.pos, e);
    rig.look.lerpVectors(tw.from.look, tw.to.look, e);
    setFov(THREE.MathUtils.lerp(tw.from.fov, tw.to.fov, e));
    busy = true;
    if (tw.t >= 1) { rig.tween = null; tw.done?.(); }
  }

  // leggero movimento della camera seguendo il mouse: la scena "respira" ed è chiaramente 3D
  rig.parallax.x = damp(rig.parallax.x, rig.parallaxTarget.x, 4, dt);
  rig.parallax.y = damp(rig.parallax.y, rig.parallaxTarget.y, 4, dt);
  if (rig.parallax.distanceTo(rig.parallaxTarget) > 0.001) busy = true;
  camera.position.copy(rig.pos);
  if (mode === 'hub' || mode === 'zone') {
    const k = mode === 'hub' ? 1.6 : 0.8;
    camera.position.add(new THREE.Vector3(rig.parallax.x * k, -rig.parallax.y * k * 0.5, 0));
  }
  camera.lookAt(rig.look);

  for (const a of anims) { if (a(dt)) busy = true; else anims.delete(a); }
  busy = updateLenses(dt) || busy;
  busy = updateHover(dt) || busy;
  busy = entrance.update(dt) || busy;
  busy = parts.mood.idle(dt) || busy;
  busy = !!game?.update(dt) || busy;
  return busy;
}

// ogni tanto un piccolo gesto (pianta, alieno, vinile, teste, lampada): la scena è viva, ma a riposo la GPU riposa
if (!reduceMotion) setInterval(() => { if (document.visibilityState === 'visible' && (mode === 'hub' || mode === 'zone')) { parts.mood.pulse(); wake(3000); } }, 7000);

/* ---------- Navigazione tra le zone ---------- */

function goZone(id: ZoneId) {
  if (mode === 'game' || mode === 'xr') return;
  const z = zones[id];
  if (id !== 'tech') padStop();
  zone = z;
  mode = id === 'hub' ? 'hub' : 'zone';
  setMenu(false);
  setHovered(null);
  cueOff();
  backBtn.hidden = id === 'hub';
  document.title = id === 'hub' ? 'Dexin — UXE & comunicazione' : `${z.title} — Dexin`;
  history.replaceState(null, '', location.pathname + location.search + (id === 'hub' ? '' : `#${id}`));
  flyTo(poseFor(z), id === 'hub' ? 1.4 : 1.2, () => {
    // prima volta in una zona: l'etichetta dell'oggetto principale si accende per un attimo
    if (guide && id !== 'hub') { guide = false; cue(MAIN[id as string]); }
  });
}

/* ---------- Semaforo: lenti che si accendono ---------- */

const lensLevel: Record<LightId, number> = { red: 0, yellow: 0, green: 0 };
// a riposo le lenti sono spente, come nella foto
const IDLE: Record<LightId, number> = { red: 0, yellow: 0, green: 0 };
const lensTarget: Record<LightId, number> = { ...IDLE };
const LENS_COLOR: Record<LightId, number> = { red: 0xff3b30, yellow: 0xffb800, green: 0x2ee66b };
let hovered: string | null = null;

function updateLenses(dt: number) {
  let busy = false;
  let brightest: LightId = 'red';
  for (const id of ['red', 'yellow', 'green'] as LightId[]) {
    const target = Math.max(lensTarget[id], hovered === `light-${id}` ? 0.6 : 0);
    lensLevel[id] = damp(lensLevel[id], target, 10, dt);
    if (Math.abs(lensLevel[id] - target) > 0.01) busy = true;
    parts.lenses[id].emissiveIntensity = lensLevel[id];
    if (lensLevel[id] > lensLevel[brightest]) brightest = id;
  }
  parts.glow.color.setHex(LENS_COLOR[brightest]);
  parts.glow.intensity = lensLevel[brightest] * 6;
  parts.anchors[`light-${brightest}`].getWorldPosition(parts.glow.position).add(new THREE.Vector3(-0.3, 0, 0.6));
  return busy;
}

function flash(id: LightId, hold = 1400) {
  lensTarget[id] = 2.2;
  wake();
  if (hold > 0) setTimeout(() => { lensTarget[id] = IDLE[id]; wake(); }, hold);
}

/* ---------- Puntamento, hover e trascinamento ---------- */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const lift = new Map<THREE.Object3D, { base: number; v: number }>();
const LIFTABLE = ['beerpong', 'lavagna', 'pizza', 'vinile', 'visore', 'persona-1', 'persona-2', 'persona-3'];

function pick(e: { clientX: number; clientY: number }) {
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(parts.pickables, false)[0];
  return hit ? (hit.object.userData.id as string) : null;
}

function rootOf(id: string) {
  return (parts.pickables.find((m) => m.userData.id === id)?.userData.root as THREE.Object3D | undefined) ?? null;
}

function setHovered(id: string | null) {
  if (id === hovered) return;
  hovered = id;
  canvas.style.cursor = id ? 'pointer' : '';
  const hotZone = mode === 'hub' && id ? objectZone[id] : null;
  labelEls.forEach((l) => l.classList.toggle('is-hot', l.dataset.id === id || (!!hotZone && l.dataset.id === `zone:${hotZone}`)));
  wake();
}

// gli oggetti sotto il mouse si sollevano appena
function updateHover(dt: number) {
  let busy = false;
  if (!entrance.done) return false;
  for (const id of LIFTABLE) {
    const obj = rootOf(id);
    if (!obj) continue;
    const s = lift.get(obj) ?? { base: obj.position.y, v: 0 };
    lift.set(obj, s);
    const target = hovered === id && mode === 'zone' ? 0.12 : 0;
    s.v = damp(s.v, target, 12, dt);
    obj.position.y = s.base + s.v;
    if (Math.abs(s.v - target) > 0.002) busy = true;
  }
  return busy;
}

// trascinamento orizzontale in verticale (telefono): si scorre lungo la scrivania
let drag: { x: number; start: number; moved: boolean } | null = null;
canvas.addEventListener('pointerdown', (e) => {
  if ((mode !== 'hub' && mode !== 'zone') || !portrait() || !zone.panPortrait) return;
  drag = { x: e.clientX, start: pan[zone.id] ?? (zone.lookPortrait ?? zone.look).x, moved: false };
});
let skipClick = false; // il tocco che salta l'ingresso non deve anche cliccare un oggetto
addEventListener('pointerdown', () => { cueOff(); if (!entrance.done) { entrance.skip(); skipClick = true; wake(); } });
addEventListener('keydown', cueOff);
addEventListener('wheel', cueOff, { passive: true });
addEventListener('pointerup', () => { setTimeout(() => { drag = null; skipClick = false; }); });

canvas.addEventListener('pointermove', (e) => {
  if (!entrance.done) return;
  if (mode !== 'hub' && mode !== 'zone') return;
  if (drag && portrait() && zone.panPortrait) {
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    if (drag.moved) {
      const [min, max] = zone.panPortrait;
      pan[zone.id] = THREE.MathUtils.clamp(drag.start - (dx / innerWidth) * zone.spanPortrait, min, max);
      rig.tween = null;
      snapTo(poseFor(zone));
      cueOff();
      wake();
    }
    return;
  }
  if (!reduceMotion) rig.parallaxTarget.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
  if (e.pointerType === 'mouse') setHovered(pick(e));
  wake();
});
canvas.addEventListener('pointerleave', () => setHovered(null));
canvas.addEventListener('click', (e) => {
  if (!entrance.done || skipClick) return;
  if (mode !== 'hub' && mode !== 'zone') return;
  if (drag?.moved) return;
  const id = pick(e);
  // lo schermo dell'iPad è un lettore musicale: il tocco va ai suoi comandi (solo da vicino, nella zona Tech)
  if (id === 'ipad' && mode === 'zone' && zone.id === 'tech') {
    const h = raycaster.intersectObjects(parts.pickables, false)[0];
    if (h?.uv && h.object.userData.screen === 'ipad' && padTouch(h.uv.x, h.uv.y)) { wake(800); return; }
  }
  if (id) activate(id);
});
onPadChange(() => wake(800));
document.addEventListener('visibilitychange', () => { if (document.hidden) padStop(); });

/* ---------- Etichette HTML agganciate agli oggetti 3D ---------- */

function makeLabel(id: string, text: string, cls = '') {
  const b = document.createElement('button');
  b.className = `label3d ${cls}`.trim();
  b.dataset.id = id;
  b.setAttribute('aria-label', text);
  b.innerHTML = `<span class="dot" aria-hidden="true"></span><span class="text">${text}</span>`;
  b.addEventListener('click', () => (id.startsWith('zone:') ? goZone(id.slice(5) as ZoneId) : activate(id)));
  b.addEventListener('pointerenter', () => setHovered(id));
  b.addEventListener('pointerleave', () => setHovered(null));
  labelsEl.append(b);
  return b;
}

const labelEls = [
  ...Object.values(zones).filter((z) => z.hubLabel && !(z.id === 'team' && HIDDEN.includes('divano'))).map((z) => makeLabel(`zone:${z.id}`, z.title, 'is-zone')),
  ...Object.entries(LABELS).filter(([id]) => !HIDDEN.includes(id) && !(HIDDEN.includes('divano') && (id.startsWith('persona-') || id === 'libri'))).map(([id, text]) => makeLabel(id, text, id.startsWith('light') ? `tone-${id.slice(6)}` : '')),
];

const v3 = new THREE.Vector3();
function placeLabels() {
  if (labelsEl.hidden) return;
  const active = !rig.tween && (mode === 'hub' || mode === 'zone');
  labelsEl.classList.toggle('is-off', !active);
  const narrow = innerWidth < 600;
  for (const el of labelEls) {
    const id = el.dataset.id!;
    const isZone = id.startsWith('zone:');
    const shown = mode === 'hub' ? isZone : mode === 'zone' && zone.labels.includes(id);
    if (!shown) { el.hidden = true; continue; }
    const leftAnchor = narrow && id.startsWith('light');
    parts.anchors[leftAnchor ? `${id}:left` : id].getWorldPosition(v3).project(camera);
    const x = ((v3.x + 1) / 2) * innerWidth, y = ((1 - v3.y) / 2) * innerHeight;
    el.hidden = v3.z > 1 || x < -40 || x > innerWidth + 40;
    el.style.transform = `translate(${x}px, ${y}px)`;
    // su schermi stretti: i personaggi mostrano solo il punto; le etichette che uscirebbero a destra si girano
    el.classList.toggle('compact', narrow && id.startsWith('persona-'));
    el.classList.toggle('flip', leftAnchor || x + el.querySelector<HTMLElement>('.text')!.offsetWidth + 24 > innerWidth);
  }
}

/* ---------- Collezionabili ---------- */

const found = new Set<string>();
try { for (const id of JSON.parse(localStorage.getItem('dexin3d-eggs') ?? '[]')) if (collectibles.some((c) => c.id === id)) found.add(id); } catch { /* storage non disponibile */ }

function updateEggs() {
  $('eggs-count').textContent = `${found.size}/${collectibles.length}`;
  $('eggs-btn').setAttribute('aria-label', `Oggetti trovati: ${found.size} su ${collectibles.length}`);
}

function collect(id: string) {
  if (found.has(id)) return;
  found.add(id);
  try { localStorage.setItem('dexin3d-eggs', JSON.stringify([...found])); } catch { /* ignora */ }
  updateEggs();
  $('eggs-btn').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 450 });
  const c = collectibles.find((c) => c.id === id)!;
  if (found.size === collectibles.length) {
    setTimeout(() => openSheet(`<p class="tag">Collezione completa</p><h2>Hai trovato tutto.</h2>
      <p>Chi esplora così merita un caffè (macchiato, ovviamente). Scrivici citando il codice <strong>SCRIVANIA6</strong> e la prima call è offerta.</p>
      <div class="row"><button class="cta" data-act="contact">Scrivici</button></div>`), 800);
  } else {
    toast(`✦ Trovato: ${c.name} · ${found.size}/${collectibles.length}`);
  }
}

const CLUE: Record<string, string> = {
  alieno: 'Un ospite verde in fondo', omino: 'Un omino rosso in piedi', contatto: 'Lo schermo del MacBook',
  'luce-verde': 'La luce verde del semaforo', beerpong: 'Sei bicchieri, dieci palline', quiz: 'Cinque domande sui libri',
};

function showEggs() {
  openSheet(`<p class="tag">Oggetti trovati</p><h2>${found.size} su ${collectibles.length}</h2>
    <ul class="eggs">${collectibles.map((c) => `<li class="${found.has(c.id) ? 'is-found' : ''}">${found.has(c.id) ? '✦ ' + c.name : '✧ ' + (CLUE[c.id] ?? '???')}</li>`).join('')}</ul>
    <p class="muted">Un extra per divertirsi: il resto del sito si vede comunque.</p>`);
}

/* ---------- Animazioni degli oggetti ---------- */

function bobble(obj: THREE.Object3D) {
  animate((t) => { obj.rotation.z = Math.sin(t * 14) * 0.35 * Math.exp(-t * 2.5); return t < 2.2 || ((obj.rotation.z = 0), false); });
}
function hop(obj: THREE.Object3D, height = 0.6, spin = Math.PI * 2) {
  const y0 = obj.position.y, r0 = obj.rotation.y;
  animate((t) => {
    const k = Math.min(1, t / 0.7);
    obj.position.y = y0 + Math.sin(Math.PI * k) * height;
    obj.rotation.y = r0 + spin * ease(k);
    if (k >= 1) { obj.position.y = y0; obj.rotation.y = r0; return false; }
    return true;
  });
}
function squash(obj: THREE.Object3D) {
  animate((t) => {
    const s = Math.sin(t * 16) * 0.12 * Math.exp(-t * 3);
    obj.scale.set(1 - s * 0.5, 1 + s, 1 - s * 0.5);
    obj.rotation.z = Math.sin(t * 9) * 0.06 * Math.exp(-t * 2);
    return t < 2 || (obj.scale.set(1, 1, 1), (obj.rotation.z = 0), false);
  });
}
function spin(obj: THREE.Object3D) {
  animate((t, dt) => { obj.rotation.y += dt * 14 * Math.exp(-t * 0.9); return t < 4.5; });
}
function wobble(obj: THREE.Object3D) {
  const r0 = obj.rotation.z;
  animate((t) => { obj.rotation.z = r0 + Math.sin(t * 18) * 0.06 * Math.exp(-t * 4); return t < 1.2 || ((obj.rotation.z = r0), false); });
}
function pullBook(book: THREE.Object3D) {
  const z0 = book.position.z;
  animate((t) => {
    const out = t < 0.4 ? ease(t / 0.4) : t < 1.6 ? 1 : 1 - ease(Math.min(1, (t - 1.6) / 0.4));
    book.position.z = z0 + out * 0.8;
    return t < 2 || ((book.position.z = z0), false);
  });
}

/* ---------- Azioni ---------- */

function activate(id: string) {
  cueOff();
  const target = objectZone[id];
  // un oggetto di un'altra zona (o dalla scrivania intera) prima ti porta lì; gli easter egg reagiscono subito
  if (target && !instant.has(id) && (mode === 'hub' || target !== zone.id)) { goZone(target); return; }

  if (id === 'light-red') { flash('red'); toast('Ok, niente fretta. Il semaforo resta qui.'); }
  else if (id === 'light-yellow' || id === 'beerpong') { flash('yellow', 0); startGame(); }
  else if (id === 'light-green') contact(true);
  else if (id === 'pizza') { toast('Sto in call! Ripassa tra cinque minuti.'); wobble(rootOf('pizza')!); }
  else if (id === 'alieno') { squash(props.alien); collect('alieno'); }
  else if (id === 'omino') { hop(props.omino); collect('omino'); }
  else if (id === 'macbook') { contact(); collect('contatto'); }
  else if (id === 'vinile') { spin(props.coaster); toast('♪ Hot Tracks, lato A'); }
  else if (id === 'visore') enterXR();
  else if (id === 'lampada') { toast(parts.mood.toggle() ? 'Sera: lampada accesa.' : 'Giorno: lampada spenta.'); wake(); }
  else if (id === 'libri') {
    pullBook(props.books[4]);
    openSheet(`<p class="tag">${METODO.tag}</p><h2>${METODO.title}</h2><p>${METODO.body}</p>
      <div class="row"><button class="cta" data-act="quiz">Fai il quiz (5 domande)</button></div>`);
  } else if (id.startsWith('persona-')) {
    bobble(props.heads[id]);
    const i = INFO[id];
    setTimeout(() => openSheet(`<p class="tag">${i.tag}</p><h2>${i.title}</h2><p>${i.body}</p>`), 450);
  } else if (INFO[id]) {
    const i = INFO[id];
    openSheet(`<p class="tag">${i.tag}</p><h2>${i.title}</h2><p>${i.body}</p>`);
  }
}

/* Beer pong: un extra facoltativo, il suo codice si scarica solo alla prima partita */

let game: BeerPong | undefined;

// durante il gioco quaderno, MacBook, iPad, vinile, lavagna e semaforo si spostano per liberare la corsia e la vista
const LANE = ['quaderno', 'macbook', 'ipad', 'visore', 'cavo-visore', 'vinile', 'lavagna', 'semaforo', 'pianta', 'tazza', 'foglio', 'penna', 'sottomano'].filter((n) => !HIDDEN.includes(n));
function clearLane(clear: boolean) {
  for (const n of LANE) {
    const o = scene.getObjectByName(n)!;
    const from = o.scale.x, to = clear ? 0.001 : (o.userData.baseScale ??= o.scale.x);
    if (clear) o.userData.baseScale ??= o.scale.x;
    if (!clear) o.visible = true;
    if (o.userData.blob) o.userData.blob.visible = !clear;
    animate((t) => {
      const k = reduceMotion ? 1 : Math.min(1, t / 0.35);
      o.scale.setScalar(THREE.MathUtils.lerp(from, to, ease(k)));
      if (k >= 1 && clear) o.visible = false;
      return k < 1;
    }, true);
  }
}

async function startGame() {
  padStop();
  if (mode === 'game') return;
  mode = 'game'; // blocca i doppi clic mentre il gioco si carica
  let view;
  try {
    const m = await import('./game');
    view = m.GAME_VIEW;
    game ??= new m.BeerPong(parts, {
      canvas,
      wake: () => wake(),
      onScore: (hits, total, left) => { $('score').textContent = `Bicchieri ${hits}/${total} · Palline ${left}`; },
      onTip: (t) => { $('game-tip').textContent = t; },
      onEnd: (win, hits) => setTimeout(() => {
        if (win) collect('beerpong');
        openSheet(win
          ? `<p class="tag">Beer pong</p><h2>Tutti dentro.</h2><p>Sei bicchieri su sei. Con questa mira, parliamo del tuo progetto?</p>
             <div class="row"><button class="cta" data-act="contact">Parliamo</button><button class="pill dark" data-act="exit">Torna alla zona</button></div>`
          : `<p class="tag">Beer pong</p><h2>Palline finite.</h2><p>${hits} bicchieri su 6. Ancora uno?</p>
             <div class="row"><button class="cta" data-act="retry">Riprova</button><button class="pill dark" data-act="exit">Torna alla zona</button></div>`);
      }, 500),
    });
  } catch { mode = 'zone'; lensTarget.yellow = IDLE.yellow; toast('Il gioco non si è caricato. Riprova tra poco.'); return; }
  if ((mode as Mode) !== 'game') return; // nel frattempo hai cambiato idea
  clearLane(true);
  zone = zones.gioco;
  setHovered(null);
  backBtn.hidden = true;
  lensTarget.yellow = 1.6;
  $('game-bar').hidden = false;
  $('game-tip').hidden = false;
  game!.start();
  flyTo({ ...view, fov: portrait() ? 58 : 44 }, 1.4);
}

function exitGame() {
  if (mode !== 'game') return;
  game?.stop();
  clearLane(false);
  lensTarget.yellow = IDLE.yellow;
  $('game-bar').hidden = true;
  $('game-tip').hidden = true;
  mode = 'zone';
  backBtn.hidden = false;
  flyTo(poseFor(zones.gioco), 1.3);
}

/* Modalità visore: la camera entra nel visore, attorno compare la "lente" */

function enterXR() {
  padStop();
  mode = 'xr';
  setHovered(null);
  backBtn.hidden = true;
  flyTo({ ...props.headsetEye(), fov: 60 }, 1.3, () => {
    const i = INFO.xr;
    $('xr-body').innerHTML = `<p class="tag">${i.tag}</p><h2>${i.title}</h2><p>${i.body}</p>`;
    xrEl.hidden = false;
    $('xr-exit').focus();
  });
}

function exitXR() {
  if (mode !== 'xr') return;
  xrEl.hidden = true;
  mode = 'zone';
  backBtn.hidden = false;
  flyTo(poseFor(zones.tech), 1.2);
}

/* Contatti: raggiungibili in un clic da ovunque (pulsante "Contatti" in alto, o dal Menu) */

const MAIL = 'hello@wearedexin.com';

function contact(light = false) {
  if (light) { flash('green', 2500); collect('luce-verde'); } // solo dal semaforo conta come oggetto trovato
  openSheet(`
    <p class="tag">Contatti</p>
    <h2>Parliamo del tuo progetto.</h2>
    <p>Scrivici a <a href="mailto:${MAIL}">${MAIL}</a>, oppure usa il modulo: si apre la tua posta con il messaggio già pronto.</p>
    <form class="form" id="contact">
      <label>Nome <input name="name" autocomplete="name" required></label>
      <label>Di cosa hai bisogno? <textarea name="msg" rows="3" required></textarea></label>
      <button class="cta">Scrivi la mail</button>
    </form>`);
  $('contact').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target as HTMLFormElement);
    location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Dal sito: ' + f.get('name'))}&body=${encodeURIComponent(f.get('msg') as string)}`;
  });
}

/* Quiz UX */

function quiz(step = 0, score = 0) {
  if (step === QUIZ.length) {
    const passed = score >= 4;
    if (passed) collect('quiz');
    openSheet(`<p class="tag">Quiz UX</p><h2>${score} su ${QUIZ.length}</h2>
      <p>${passed ? 'Mente UX certificata. Il metodo lo conosci già: immagina cosa possiamo fare insieme.' : 'Niente male, ma i libri sulla scrivania aspettano. Riprova?'}</p>
      <div class="row">${passed ? '' : '<button class="cta" data-act="quiz">Riprova</button>'}<button class="pill dark" data-close>Chiudi</button></div>`);
    return;
  }
  const q = QUIZ[step];
  openSheet(`<p class="tag">Quiz UX · ${step + 1}/${QUIZ.length}</p><h2>${q.q}</h2>
    <div class="answers">${q.a.map((a, i) => `<button class="answer" data-i="${i}">${a}</button>`).join('')}</div>`);
  sheetBody.querySelectorAll<HTMLButtonElement>('.answer').forEach((b) => b.addEventListener('click', () => {
    const ok = Number(b.dataset.i) === q.ok;
    b.classList.add(ok ? 'is-ok' : 'is-ko');
    sheetBody.querySelector<HTMLElement>(`.answer[data-i="${q.ok}"]`)!.classList.add('is-ok');
    sheetBody.querySelectorAll<HTMLButtonElement>('.answer').forEach((x) => (x.disabled = true));
    setTimeout(() => sheet.open && quiz(step + 1, score + (ok ? 1 : 0)), 800); // se l'hai chiuso, non riappare
  }));
}

/* ---------- Pannelli, menu e messaggi ---------- */

function openSheet(html: string) {
  sheetBody.innerHTML = html;
  if (!sheet.open) sheet.showModal();
}
sheet.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const act = t.closest<HTMLElement>('[data-act]')?.dataset.act;
  if (t === sheet || t.closest('[data-close]')) sheet.close();
  else if (act === 'retry') { sheet.close(); game?.start(); }
  else if (act === 'exit') { sheet.close(); exitGame(); }
  else if (act === 'quiz') quiz();
  else if (act === 'contact') { sheet.close(); exitGame(); setTimeout(contact, mode === 'game' ? 900 : 0); }
});

let toastTimer = 0;
function toast(msg: string) {
  toastEl.textContent = msg;
  try { toastEl.hidePopover(); toastEl.showPopover(); } catch { /* senza Popover API */ }
  toastEl.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('is-on'), 2600);
}

function setMenu(open: boolean) {
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.textContent = open ? 'Chiudi' : 'Menu';
  if (open) menu.querySelector('button')?.focus();
}

function leave() { setMenu(false); exitGame(); exitXR(); }
menuBtn.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-zone],[data-action]');
  if (!b) return;
  leave();
  if (b.dataset.zone) setTimeout(() => goZone(b.dataset.zone as ZoneId), mode === 'zone' ? 0 : 50);
  else contact();
});
// "Contatti" sempre visibile accanto al Menu: un clic da qualsiasi zona, anche durante un gioco
menuBtn.before(Object.assign(document.createElement('button'), { className: 'pill', textContent: 'Contatti', onclick: () => { leave(); contact(); } }));
backBtn.addEventListener('click', () => goZone('hub'));
$('quit').addEventListener('click', exitGame);
$('xr-exit').addEventListener('click', exitXR);
$('eggs-btn').addEventListener('click', showEggs);

addEventListener('keydown', (e) => {
  if (sheet.open) return;
  if (e.key === 'Escape') {
    if (!menu.hidden) setMenu(false);
    else if (mode === 'game') exitGame();
    else if (mode === 'xr') exitXR();
    else if (mode === 'zone') goZone('hub');
  }
  // Invio/Spazio tirano la pallina, ma non se il focus è su un pulsante (altrimenti "Esci dal gioco" non si attiva da tastiera)
  if (mode === 'game' && (e.key === 'Enter' || e.key === ' ') && !(e.target as HTMLElement).closest('button')) { game?.keyboardThrow(0.55, 0); e.preventDefault(); }
});
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

/* ---------- Guida leggera: indizi al momento giusto, mai ripetuti a chi li ha già visti ---------- */

let guide = true;
let guideTimer = 0;
let cued: HTMLElement | undefined;
const MAIN: Record<string, string> = { gioco: 'beerpong', processo: 'lavagna', tech: 'macbook', team: 'libri', casestudy: 'poster-margarita' };
try { guide = !localStorage.getItem('dexin3d-guida'); } catch { /* storage non disponibile: una sola volta per visita */ }
function seen() { try { localStorage.setItem('dexin3d-guida', '1'); } catch { /* ignora */ } }
function cueOff() {
  clearTimeout(guideTimer);
  cued?.classList.remove('cue');
  cued = undefined;
  hint.classList.add('is-off');
}
function cue(id: string) {
  seen();
  cued = labelEls.find((l) => l.dataset.id === id);
  cued?.classList.add('cue');
  guideTimer = setTimeout(cueOff, 5000);
  wake();
}

/* ---------- Ingresso degli oggetti ---------- */

const ARRIVALS = ['pizza', 'blu', 'pila', 'semaforo', 'lavagna', 'quaderno', 'macbook', 'ipad', 'vinile', 'visore', 'divano', 'omino', 'libri', 'alieno'].filter((n) => !HIDDEN.includes(n));
const entrance = createIntro(
  [...ARRIVALS.map((n) => scene.getObjectByName(n)!), ...scene.getObjectByName('palline')!.children],
  {
    reduced: reduceMotion,
    onDone: () => {
      lift.clear(); // le basi per il "sollevamento" al passaggio si leggono ora, a oggetti fermi
      if (startZone !== 'hub') goZone(startZone);
      else if (guide) {
        // suggerimento d'avvio (7 s); se il visitatore non tocca nulla, a 9 s un solo invito sulla zona Gioco & contatti
        seen();
        hint.textContent = `${matchMedia('(hover:none)').matches ? 'Tocca' : 'Clicca'} gli oggetti per scoprirli.`;
        hint.classList.remove('is-off');
        guideTimer = setTimeout(() => { hint.classList.add('is-off'); guideTimer = setTimeout(() => cue('zone:gioco'), 2000); }, 7000);
      }
      wake();
    },
  },
);

/* ---------- Avvio ---------- */

updateEggs();
resize();
const startZone = (location.hash.slice(1) as ZoneId) in zones ? (location.hash.slice(1) as ZoneId) : 'hub';
snapTo(poseFor(zones.hub)); // si apre già sull'inquadratura della foto: solo mobile, parete e poster
renderer.compile(scene, camera);
// loader di marca: almeno 1,8 s dall'apertura (subito con "riduci movimento"); poi nero e scritta escono verso sinistra
// e, quando sono quasi fuori, parte l'ingresso degli oggetti (da sinistra: l'occhio è già lì)
requestAnimationFrame(() => {
  const loader = $('loader');
  setTimeout(() => {
    draw(); // la scena (senza oggetti) è già pronta sotto al nero: il lavoro pesante è fatto prima che il nero si muova
    requestAnimationFrame(() => {
      loader.classList.add('is-off');
      setTimeout(() => wake(4000), reduceMotion ? 0 : 600); // l'ingresso degli oggetti parte a nero quasi uscito, per non rubare fluidità allo scorrimento
    });
  }, reduceMotion ? 0 : Math.max(0, 1800 - performance.now()));
});

// solo in sviluppo: per i test automatici, avanza la simulazione senza aspettare il browser
if (import.meta.env.DEV) {
  Object.assign(window, {
    __d3: {
      advance(seconds: number) { for (let t = 0; t < seconds; t += 1 / 60) tick(1 / 60); draw(); placeLabels(); },
      renderMs(n = 30) { const t0 = performance.now(); for (let i = 0; i < n; i++) draw(); renderer.getContext().finish(); return (performance.now() - t0) / n; },
      info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }),
      goZone, activate, state: () => ({ mode, zone: zone.id }),
      replayIntro: () => { entrance.restart(); wake(4000); },
      // calibrazione sulla foto: sovrappone lo scatto e permette di muovere camera e oggetti
      ref(opacity = 0.5, src = '/img/6041-2400.jpg') {
        let el = document.getElementById('refimg') as HTMLImageElement | null;
        if (!el) {
          el = document.createElement('img');
          el.id = 'refimg';
          Object.assign(el.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', objectFit: 'fill', pointerEvents: 'none', zIndex: '15' });
          document.body.append(el);
        }
        el.src = src;
        el.style.opacity = String(opacity);
      },
      cam(p: [number, number, number], l: [number, number, number], fov: number) {
        rig.tween = null;
        rig.pos.set(...p); rig.look.set(...l); setFov(fov);
        rig.parallax.set(0, 0); rig.parallaxTarget.set(0, 0);
        tick(0); draw(); placeLabels();
      },
      obj: (name: string) => scene.getObjectByName(name),
      resetLift: () => lift.clear(),
      /** cattura a piena risoluzione (con la foto sovrapposta se mix > 0) e la invia al ricevitore locale */
      async snap(name: string, mix = 0, url = 'http://127.0.0.1:5199') {
        tick(0); draw();
        const c = document.createElement('canvas');
        c.width = innerWidth; c.height = innerHeight;
        const g = c.getContext('2d')!;
        g.drawImage(canvas, 0, 0, c.width, c.height);
        if (mix > 0) {
          const img = new Image(); img.src = '/img/6041-2400.jpg'; await img.decode();
          g.globalAlpha = mix; g.drawImage(img, 0, 0, c.width, c.height); g.globalAlpha = 1;
        }
        await fetch(`${url}/?name=${name}`, { method: 'POST', body: c.toDataURL('image/jpeg', 0.88) });
      },
      /** punto della foto (pixel) → punto 3D sul piano del mobile (y = 0) o sulla parete (z = -2.5) */
      project(px: number, py: number, plane: 'floor' | 'wall' | 'front' = 'floor') {
        raycaster.setFromCamera(new THREE.Vector2((px / innerWidth) * 2 - 1, -((py / innerHeight) * 2 - 1)), camera);
        const pl = plane === 'wall' ? new THREE.Plane(new THREE.Vector3(0, 0, 1), 2.5)
          : plane === 'front' ? new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.4)
          : new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const out = new THREE.Vector3();
        return raycaster.ray.intersectPlane(pl, out) ? out.toArray().map((v) => Math.round(v * 100) / 100) : null;
      },
      render() { tick(0); draw(); placeLabels(); },
      get game() { return game; },
    },
  });
}
