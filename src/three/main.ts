import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildScene, type LightId } from './scene';
import type { BeerPong } from './game'; // il gioco si scarica solo quando qualcuno lo avvia
import { DEFAULT_DIR, instant, LABELS, objectZone, zones, type Zone, type ZoneId } from './zones';
import { collectibles } from './collezione';
import type * as Panels from './panels'; // testi dei pannelli: si scaricano a parte (vedi ui())
import { createIntro } from './intro';
import { onPadChange, padStop, padTouch } from './devices';
import { isMuted, mountSoundButton, onSoundChange, sounds } from './sounds';
import { isNatale, NATALE, openNatale } from './natale';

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
const srLive = $('sr-live');
const hide = (sel: string, on: boolean) => document.querySelectorAll<HTMLElement>(sel).forEach((e) => (e.inert = on));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchUI = matchMedia('(hover:none)');
const portrait = () => innerWidth < innerHeight;

// ritocchi di interfaccia: link alla versione classica, suggerimento più alto, etichette raggiungibili da tastiera
// (invisibili finché non hanno il focus: l'interattività si scopre col mouse, ma da tastiera si può navigare)
document.head.append(Object.assign(document.createElement('style'), { textContent: `
.hint{bottom:max(52px,calc(env(safe-area-inset-bottom) + 36px))}
.classico{position:fixed;z-index:9;right:16px;bottom:max(16px,env(safe-area-inset-bottom));font-size:12px;padding:6px 12px;opacity:.8}
.classico:hover,.classico:focus-visible{opacity:1}
.game-bar:not([hidden])~footer .classico{display:none}
#labels .label3d{opacity:0;pointer-events:none;transition:opacity .4s}
#labels .label3d.cue{opacity:1}
#labels .label3d.cue .text{background:var(--paper);color:var(--ink)}
@media(prefers-reduced-motion:reduce){.label3d.cue .dot::after{animation:none}}
#labels .label3d:focus-visible{opacity:1}
.rules{margin:0 0 12px;padding-left:20px;display:grid;gap:8px}
.sheet .small{font-size:13px;opacity:.7}
.hud,.classico{transition:opacity .3s}
body.is-focus .hud,body.is-focus .classico{opacity:0;pointer-events:none}
body.is-focus .back{top:max(16px,env(safe-area-inset-top));bottom:auto}
@media(max-width:420px){.brand{font-size:18px}.hud .pill{padding:8px 11px}}` }));
// 15/12: dentro un <footer>, così i lettori di schermo lo trovano tra le zone della pagina
document.body.append(Object.assign(document.createElement('footer'), { className: 'foot3d' }));
document.querySelector('.foot3d')!.append(Object.assign(document.createElement('a'), { className: 'pill classico', href: '/classico.html', textContent: 'Versione classica' }));

/* ---------- Renderer: qualità piena, ma solo quando serve ---------- */

const renderer = (() => {
  // 15/12: niente antialiasing sulla finestra: la scena passa sempre dalla tela intermedia di post.ts, che ha già l'antialiasing 4×
  // (quello della finestra lavorava a vuoto e occupava memoria video)
  try { return new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
  catch { location.replace('/classico.html'); throw new Error('WebGL non disponibile'); } // senza 3D si passa alla versione classica
})();
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); // con l'antialiasing 1,5× è indistinguibile da 2×, e costa la metà
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // in questa versione di three è già filtrata (morbida)
// 15/12 prestazioni: le ombre non si ricalcolano a ogni fotogramma, ma solo quando qualcosa che fa ombra si muove (vedi draw)
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NeutralToneMapping; // colori fedeli, bianchi puliti
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const parts = buildScene();
const { scene, props } = parts;
const chair = scene.getObjectByName('sedia')!;
// 15/12: la sedia si vede solo nella vista d'insieme su schermi orizzontali: sul telefono, con la camera di faccia, copriva mezza scrivania
const showChair = () => { chair.visible = mode === 'hub' && !focus && innerWidth >= innerHeight; };

// riflessi realistici: una stanza virtuale illumina e si riflette su plastica, vetro e vinile
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.3;
pmrem.dispose();
parts.mood.apply(); // l'atmosfera (sera calda) decide quanta luce ambiente c'è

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
  ['quaderno', 2.2, 2.8], ['macbook', 3.2, 2.6, 0, -0.1], ['ipad', 2.4, 1.3, 0, -0.2], ['visore', 2.8, 1.8],
  ['divano', 4.0, 1.9], ['omino', 0.7, 0.7], ['alieno', 2.6, 1.6],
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

// oggetti messi da parte senza cancellarli: per nasconderne uno basta aggiungerne il nome qui (9/12: lista vuota)
const HIDDEN: string[] = [];
for (const n of HIDDEN) {
  const o = scene.getObjectByName(n);
  if (!o) continue;
  o.visible = false;
  if (o.userData.blob) o.userData.blob.visible = false;
}
const isHidden = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (HIDDEN.includes(o.name)) return true; return false; };
for (let i = parts.pickables.length - 1; i >= 0; i--) if (isHidden(parts.pickables[i])) parts.pickables.splice(i, 1);

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 150);
/* 18/12 peso: i passaggi finali (antialiasing, correzione colore, occlusione: post.ts) si scaricano a parte, mentre si
   costruisce la scena sotto al nero del loader; il primo fotogramma visibile li aspetta già (warmUp), quindi a vista non cambia nulla.
   Se senza rete non arrivano, si disegna la scena direttamente. */
const post = (() => {
  let real: ReturnType<typeof import('./post').createPost> | null = null;
  let aoOn = true;
  const ready = import('./post').then((m) => {
    real = m.createPost(renderer, scene, camera);
    real.setAO(aoOn);
    real.setSize(innerWidth, innerHeight);
    return real.ready;
  }).catch(() => { /* il sito funziona lo stesso */ });
  return {
    ready,
    render: () => (real ? real.render() : renderer.render(scene, camera)),
    setSize: (w: number, h: number) => real?.setSize(w, h),
    setAO: (on: boolean) => { aoOn = on; real?.setAO(on); },
    // 21/12: effetti a tutto schermo aggiunti al volo (modalità psichedelica); senza post.ts non succede nulla
    addEffect: (p: Parameters<NonNullable<typeof real>['addEffect']>[0]) => real?.addEffect(p),
    removeEffect: (p: Parameters<NonNullable<typeof real>['removeEffect']>[0]) => real?.removeEffect(p),
  };
})();

/* 15/12 prestazioni: ombre calcolate solo quando servono.
 * La scrivania è quasi sempre ferma e il sole non si muove: la mappa delle ombre resta valida finché nessun oggetto
 * che fa ombra si sposta, ruota, cambia scala o compare/scompare. Una "firma" delle loro posizioni lo dice a colpo sicuro
 * (costa pochi microsecondi), senza dover segnalare a mano ogni animazione. Muovere solo la camera non rifà le ombre. */
let shadowSig = NaN;
function shadowSignature() {
  scene.updateMatrixWorld();
  let s = 0, n = 0;
  scene.traverseVisible((o) => {
    if (!(o as THREE.Mesh).isMesh || !o.castShadow) return;
    n++;
    const e = o.matrixWorld.elements, w = 1 + n * 0.0137;
    for (let k = 0; k < 16; k++) s += e[k] * (k + 1) * w;
    if ((o as THREE.InstancedMesh).isInstancedMesh) { const a = (o as THREE.InstancedMesh).instanceMatrix.array; for (let k = 0; k < a.length; k += 5) s += a[k] * w; }
  });
  return s + n * 7.31;
}
function draw() {
  const sig = shadowSignature();
  if (sig !== shadowSig) { shadowSig = sig; renderer.shadowMap.needsUpdate = true; }
  post.render();
}

/* ---------- Stato ---------- */

type Mode = 'hub' | 'zone' | 'game' | 'xr';
let mode: Mode = 'hub';
let zone: Zone = zones.hub;
const pan: Partial<Record<ZoneId, number>> = {};

/* ---------- Camera ---------- */

type Pose = { pos: THREE.Vector3; look: THREE.Vector3; fov: number };

/** inquadratura che fa stare la zona nello schermo, qualunque sia il formato */
/* 15/12: come nella reference (pradiplabs.dev): un clic su MacBook o iPad porta la camera dritta davanti allo schermo,
   che riempie quasi tutta la finestra; da lì lo schermo si usa. "Torna alla scrivania" o Esc riportano alla vista d'insieme */
type Screen = 'mac' | 'ipad' | 'lavagna'; // 15/12: anche la lavagna, per disegnarci sopra
let focus: Screen | null = null;
function screenPose(kind: Screen): Pose {
  const mesh = parts.pickables.find((m) => m.userData.screen === kind) as THREE.Mesh;
  mesh.updateWorldMatrix(true, false);
  mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox!;
  const center = box.getCenter(new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
  const scale = new THREE.Vector3().setFromMatrixScale(mesh.matrixWorld);
  const w = (box.max.x - box.min.x) * scale.x, h = (box.max.y - box.min.y) * scale.y;
  const normal = new THREE.Vector3(0, 0, 1).transformDirection(mesh.matrixWorld);
  const aspect = innerWidth / innerHeight;
  const fov = aspect < 1 ? 40 : 30;
  const t = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const fill = kind === 'lavagna' ? (aspect < 1 ? 0.9 : 0.76) : aspect < 1 ? 0.98 : 0.88; // sul telefono quasi da bordo a bordo, come nella reference // lo schermo occupa ~90% della finestra, con un filo di cornice attorno
  const dist = Math.max(h / fill / 2 / t, w / fill / 2 / (t * aspect));
  if (kind === 'lavagna') center.y -= h * 0.07; // la lavagna sta un po' più in alto: sotto c'è spazio per gli strumenti
  return { pos: center.clone().addScaledVector(normal, dist), look: center, fov };
}

function focusScreen(kind: Screen) {
  if (mode === 'game' || mode === 'xr') return;
  if (kind !== 'ipad') padStop();
  zone = kind === 'lavagna' ? zones.processo : zones.tech;
  mode = 'zone';
  focus = kind;
  setMenu(false);
  setHovered(null);
  cueOff();
  backBtn.hidden = false;
  chair.visible = false;
  hide('.hud,.foot3d', true); // 18/12: nascosti anche alla tastiera (prima Tab finiva su pulsanti invisibili)
  document.body.classList.add('is-focus'); // come nella reference: davanti allo schermo resta solo "Torna alla scrivania", in alto
  document.title = `${kind === 'mac' ? 'MacBook' : kind === 'ipad' ? 'iPad' : 'Lavagna'} — Dexin`;
  rig.parallaxTarget.set(0, 0);
  flyTo(screenPose(kind), 1.1, kind === 'lavagna' ? () => { if (focus === 'lavagna') startLavagna(); } : undefined);
}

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
  const dir = (vertical && z.dirPortrait) || z.dir || DEFAULT_DIR;
  return { pos: look.clone().addScaledVector(dir, dist), look, fov };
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
  showChair();
  renderer.setSize(innerWidth, innerHeight, false);
  post.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if ((mode === 'hub' || mode === 'zone') && !rig.tween) snapTo(focus ? screenPose(focus) : poseFor(zone));
  wake();
}

/* ---------- Ciclo di disegno "on demand" ----------
 * Disegna solo mentre qualcosa si muove; a scena ferma la GPU riposa.
 */

/* 15/12 prestazioni: qualità automatica.
 * Mentre la scena si muove si misura il tempo tra un fotogramma e l'altro. Se il computer fatica davvero
 * (metà dei fotogrammi oltre i 40 ms, cioè sotto i 25 al secondo: i 30 al secondo del "risparmio energia" vanno bene) si scende di un gradino, uno alla volta:
 * 1) via l'occlusione morbida, 2) risoluzione 1×, 3) ombre a 1024. Sui computer che ce la fanno non cambia niente.
 * Si torna indietro solo ricaricando la pagina; il livello vale per la visita (sessionStorage). */
const quality = (() => {
  const KEY = 'dexin3d-qualita';
  let level = 0;
  let samples: number[] = [];
  let cooldown = 0;
  let frozen = false;
  const apply = () => {
    post.setAO(level < 1);
    const pr = level >= 2 ? 1 : Math.min(devicePixelRatio, 1.5);
    if (renderer.getPixelRatio() !== pr) { renderer.setPixelRatio(pr); post.setSize(innerWidth, innerHeight); }
    const size = level >= 3 ? 1024 : 2048;
    if (parts.sun.shadow.mapSize.x !== size) {
      parts.sun.shadow.mapSize.set(size, size);
      parts.sun.shadow.map?.dispose();
      parts.sun.shadow.map = null;
      shadowSig = NaN;
    }
  };
  // 18/12: sul telefono si parte senza occlusione morbida (il passaggio più pesante): resta fluido anche sui modelli economici
  try { level = Math.min(3, Number(sessionStorage.getItem(KEY)) || (touchUI.matches && Math.min(screen.width, screen.height) < 600 ? 1 : 0)); } catch { /* ignora */ }
  return {
    get level() { return level; },
    apply,
    /** solo per i test in sviluppo: fissa il livello e ferma la misura */
    force(n: number) { level = n; frozen = true; apply(); },
      restart() { cooldown = Math.max(cooldown, 1); }, // il primo intervallo dopo una pausa non conta; le misure si sommano tra un movimento e l'altro
    sample(ms: number) {
      if (frozen || level >= 3 || !entrance.done || mode === 'xr') return;
      if (cooldown > 0) { cooldown--; return; } // i primi fotogrammi dopo una pausa o un cambio di livello non sono rappresentativi
      samples.push(ms);
      if (samples.length < 45) return;
      const sorted = [...samples].sort((a, b) => a - b);
      samples = [];
      if (sorted[22] > 40) {
        level++;
        try { sessionStorage.setItem(KEY, String(level)); } catch { /* ignora */ }
        apply();
        cooldown = 30;
      }
    },
  };
})();

let running = false;
let awakeUntil = 0;
let last = 0;

let warmed = false; // finché la grafica si prepara (warmUp) non si disegna: un disegno a metà compilerebbe tutto in un colpo, bloccando la pagina
function wake(ms = 400) {
  awakeUntil = Math.max(awakeUntil, performance.now() + ms);
  if (!running && warmed) { running = true; last = performance.now(); quality.restart(); requestAnimationFrame(frame); }
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  quality.sample(now - last);
  last = now;
  if (pendingHover) { const p = pendingHover; pendingHover = null; if (entrance.done && (mode === 'hub' || mode === 'zone') && !focus) setHovered(pick(p)); }
  const busy = tick(dt);
  if (psy && !psy.update(dt)) psy = null; // 21/12: la modalità psichedelica si anima di continuo
  draw();
  placeLabels();
  placeMacMail();
  if (busy || now < awakeUntil || psy) requestAnimationFrame(frame);
  else running = false;
}

/* 21/12 modalità psichedelica (psico.ts): si scarica al primo clic sull'omino, si spegne col pulsante che fluttua o con Esc */
let psy: ReturnType<typeof import('./psico').startPsy> | null = null;
let psyOn = false;
function togglePsy(on = !psyOn) {
  if (on === psyOn) return;
  psyOn = on;
  if (!on) {
    psy?.stop();
    srLive.textContent = 'Modalità psichedelica spenta.';
    $('menu-btn').focus({ preventScroll: true });
    wake();
    return;
  }
  padStop();
  import('./psico').then((m) => {
    if (!psyOn) return; // spenta mentre si scaricava
    psy?.stop(); // un'uscita ancora in corso
    psy = m.startPsy({ post, muted: isMuted(), reduceMotion, onExit: () => togglePsy(false) });
    srLive.textContent = 'Modalità psichedelica accesa. Per uscire premi Esc o il pulsante «Torna alla realtà».';
    wake();
  }, () => { psyOn = false; toast('La modalità psichedelica non si è caricata. Riprova tra poco.'); });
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
  if (((mode === 'hub' || mode === 'zone') && !focus) || (mode === 'xr' && xrLook)) {
    const k = mode === 'hub' ? 1.6 : mode === 'xr' ? 2.6 : 0.8; // 15/12: col visore ci si guarda intorno
    camera.position.add(new THREE.Vector3(rig.parallax.x * k, -rig.parallax.y * k * 0.5, 0));
  }
  camera.lookAt(rig.look);

  for (const a of anims) { if (a(dt)) busy = true; else anims.delete(a); }
  busy = updateLenses(dt) || busy;
  busy = updateHover(dt) || busy;
  if (!entrance.done) { busy = entrance.update(dt) || busy; lampIntro(); }
  busy = parts.mood.idle(dt) || busy;
  busy = !!game?.update(dt) || busy;
  return busy;
}

// ogni tanto un piccolo gesto (pianta, alieno, teste, luce calda): la scena è viva, ma a riposo la GPU riposa
// 15/12 prestazioni: solo se il visitatore ha usato la pagina negli ultimi 30 s; altrimenti la scena resta ferma e il computer riposa
let lastInput = performance.now();
for (const ev of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { lastInput = performance.now(); }, { passive: true });
if (!reduceMotion) setInterval(() => {
  if (document.visibilityState === 'visible' && performance.now() - lastInput < 30000 && (mode === 'hub' || mode === 'zone')) { parts.mood.pulse(); wake(3000); }
}, 7000);

/* ---------- Navigazione tra le zone ---------- */

function goZone(id: ZoneId, then?: () => void) {
  if (mode === 'game' || mode === 'xr') return;
  const z = zones[id];
  // 18/12 tastiera: se si arriva da un'etichetta, dal menu o da «Torna», all'arrivo il focus va sulla prima etichetta della zona
  const ae = document.activeElement, kb = labelsEl.contains(ae) || ae === menuBtn || ae === backBtn;
  srLive.textContent = z.title; // letto dai lettori di schermo: dove sei adesso
  hide('.hud,.foot3d', false);
  if (id !== 'tech') padStop();
  zone = z;
  if (focus === 'lavagna') stopLavagna();
  focus = null;
  document.body.classList.remove('is-focus');
  mode = id === 'hub' ? 'hub' : 'zone';
  setMenu(false);
  setHovered(null);
  cueOff();
  backBtn.hidden = id === 'hub';
  // 15/12: nelle zone (ora viste di faccia, più basse) la sedia copriva il bordo della scrivania: si vede solo dalla vista d'insieme
  showChair();
  document.title = id === 'hub' ? 'Dexin — UXE & comunicazione' : `${z.title} — Dexin`;
  history.replaceState(null, '', location.pathname + location.search + (id === 'hub' ? '' : `#${id}`));
  flyTo(poseFor(z), id === 'hub' ? 1.4 : 1.2, () => {
    // prima volta in una zona: l'etichetta dell'oggetto principale si accende per un attimo
    if (kb) (labelEls.find((e) => !e.hidden) ?? menuBtn).focus();
    if (then) { guide = false; then(); return; } // 15/12: arrivati, si apre subito il pannello dell'oggetto cliccato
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
let pendingHover: { clientX: number; clientY: number } | null = null;
const pointer = new THREE.Vector2();
const lift = new Map<THREE.Object3D, { base: number; v: number }>();
const LIFTABLE = ['beerpong', 'lavagna', 'visore', 'persona-1', 'persona-2', 'persona-3'];

function pick(e: { clientX: number; clientY: number }) {
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(parts.pickables, false)[0];
  return hit ? (hit.object.userData.id as string) : null;
}

function rootOf(id: string) {
  return (parts.pickables.find((m) => m.userData.id === id)?.userData.root as THREE.Object3D | undefined) ?? null;
}

// 15/12: chip col nome dell'oggetto che segue il mouse (solo col mouse; sul telefono ci sono le etichette)
const CHIP: Record<string, string> = { ...LABELS, lampada: 'Sera o giorno?', albero: `${NATALE.etichetta} ↗` };
const chip = Object.assign(document.createElement('div'), { className: 'chip-hover' });
chip.setAttribute('aria-hidden', 'true');
document.body.append(chip);
function moveChip(x: number, y: number) { chip.style.transform = `translate(${x + 16}px, ${y + 18}px)`; }

function setHovered(id: string | null) {
  if (id === hovered) return;
  hovered = id;
  canvas.style.cursor = id && !id.startsWith('light-') ? 'pointer' : '';
  const name = id && !focus && (mode === 'hub' || mode === 'zone') ? CHIP[id] : undefined;
  if (name) chip.textContent = name;
  chip.classList.toggle('is-on', !!name);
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
  if (focus === 'lavagna') { penAt(e, 'down'); return; }
  if ((mode !== 'hub' && mode !== 'zone') || !portrait() || !zone.panPortrait) return;
  drag = { x: e.clientX, start: pan[zone.id] ?? (zone.lookPortrait ?? zone.look).x, moved: false };
});
let skipClick = false; // il tocco che salta l'ingresso non deve anche cliccare un oggetto
addEventListener('pointerdown', () => { cueOff(); if (!entrance.done) { entrance.skip(); skipClick = true; wake(); } });
addEventListener('keydown', cueOff);
addEventListener('wheel', cueOff, { passive: true });
addEventListener('pointerup', () => { setTimeout(() => { drag = null; skipClick = false; }); });

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') moveChip(e.clientX, e.clientY);
  if (focus === 'lavagna') { penAt(e, 'move'); return; }
  if (!entrance.done) return;
  if (mode === 'xr') { // 15/12: col visore il mouse sposta lo sguardo e scopre gli ologrammi
    if (!xrLook) return;
    if (!reduceMotion) rig.parallaxTarget.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
    if (e.pointerType === 'mouse') visore?.hover(e.clientX, e.clientY, canvas);
    wake();
    return;
  }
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
  // 15/12 prestazioni: il mouse manda anche 120 eventi al secondo; l'oggetto sotto il puntatore si cerca una volta per fotogramma
  if (e.pointerType === 'mouse') pendingHover = { clientX: e.clientX, clientY: e.clientY };
  wake();
});
canvas.addEventListener('pointerleave', () => { pendingHover = null; setHovered(null); });
canvas.addEventListener('click', (e) => {
  if (!entrance.done || skipClick) return;
  if (mode === 'xr') { if (xrLook && visore?.click(e.clientX, e.clientY)) wake(800); return; }
  if (mode !== 'hub' && mode !== 'zone') return;
  if (drag?.moved) return;
  const id = pick(e);
  // davanti a uno schermo (come nella reference) si usa solo quello: il resto della scena non risponde
  if (focus) {
    const h = raycaster.intersectObjects(parts.pickables, false)[0];
    if (focus === 'ipad' && id === 'ipad') {
      // lo schermo dell'iPad è un lettore musicale: il tocco va ai suoi comandi
      if (h?.uv && h.object.userData.screen === 'ipad' && padTouch(h.uv.x, h.uv.y)) wake(800);
      return;
    }
    if (focus === 'mac' && id === 'macbook') {
      // la cartella "CPPC" in alto a destra apre il sito in un'altra scheda; il resto dello schermo apre i contatti
      if (h?.uv && h.object.userData.screen === 'mac' && h.uv.x > 0.89 && h.uv.x < 0.99 && h.uv.y > 0.81 && h.uv.y < 0.945) { window.open(CPPC_URL, '_blank', 'noopener'); return; }
      activate('macbook');
    }
    return;
  }
  if (id) { if (id !== 'tazza' && id !== 'lampada' && !id.startsWith('light-')) sounds.click(); activate(id); }
});
onPadChange(() => wake(800));
document.addEventListener('visibilitychange', () => { if (document.hidden) padStop(); });

/* ---------- Etichette HTML agganciate agli oggetti 3D ---------- */

const TEAM: Record<string, string> = { 'persona-1': 'Giuseppe', 'persona-2': 'Alessandra', 'persona-3': 'Marialessia' };
function makeLabel(id: string, text: string, cls = '') {
  const b = document.createElement('button');
  b.className = `label3d ${cls}`.trim();
  b.dataset.id = id;
  b.setAttribute('aria-label', TEAM[id] ? `${text}: ${TEAM[id]}` : text); // 18/12: i tre «Team» si distinguono per i lettori di schermo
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
  const active = entrance.done && !rig.tween && (mode === 'hub' || mode === 'zone'); // 18/12: niente etichette finché gli oggetti stanno arrivando
  labelsEl.classList.toggle('is-off', !active);
  const narrow = innerWidth < 600;
  for (const el of labelEls) {
    const id = el.dataset.id!;
    const isZone = id.startsWith('zone:');
    const shown = focus ? false : mode === 'hub' ? isZone : mode === 'zone' && zone.labels.includes(id);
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
  $('eggs-btn').classList.toggle('is-complete', found.size === collectibles.length); // 6/6: il pulsante diventa dorato
}

function collect(id: string) {
  if (found.has(id)) return;
  found.add(id);
  try { localStorage.setItem('dexin3d-eggs', JSON.stringify([...found])); } catch { /* ignora */ }
  updateEggs();
  $('eggs-btn').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 450 });
  const c = collectibles.find((c) => c.id === id)!;
  if (found.size === collectibles.length) {
    toast('✦ 6/6: collezione completa! Il team ti ha lasciato un biglietto');
    // 15/12: il biglietto non copre il pannello appena aperto (quiz, beer pong, contatti): arriva quando lo chiudi.
    // Durante una partita non interrompe: resta nel pulsante ✦ dorato
    const later = () => setTimeout(() => { if (!sheet.open && mode !== 'game' && mode !== 'xr') showPrize(); }, 1200);
    setTimeout(() => (sheet.open ? sheet.addEventListener('close', later, { once: true }) : later()), 300);
  } else {
    toast(`✦ Trovato: ${c.name} · ${found.size}/${collectibles.length}`);
  }
}

/** 15/12: pannello ✦ con cosa hai trovato e un indizio per ciò che manca; a 6/6 riapre il biglietto */
function showEggs() {
  sheetFrom((u) => u.eggs(found), true).then(() => document.getElementById('prize-btn')?.addEventListener('click', showPrize));
}

function showPrize() { sheetFrom((u) => u.prize(MAIL), true); }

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
  if (id.startsWith('light-')) return; // 15/12 (utente): il semaforo non fa nulla al clic, cambia solo luce al passaggio del mouse
  cueOff();
  if (id === 'macbook' && focus !== 'mac') { focusScreen('mac'); return; }
  if (id === 'ipad' && focus !== 'ipad') { focusScreen('ipad'); return; }
  if (id === 'lavagna') { if (focus !== 'lavagna') focusScreen('lavagna'); return; } // 15/12: davanti alla lavagna si disegna
  const target = objectZone[id];
  // un oggetto di un'altra zona (o dalla scrivania intera) prima ti porta lì; gli easter egg reagiscono subito
  // 15/12 (utente): la camera si sposta e, appena arriva, si apre il pannello dell'oggetto (un clic solo)
  if (target && !instant.has(id) && (mode === 'hub' || target !== zone.id)) { goZone(target, () => { if (mode === 'zone' && zone.id === target) activate(id); }); return; }

  if (id === 'beerpong') { sounds.balls(); flash('yellow', 0); startGame(); }
  else if (id === 'alieno') { squash(props.alien); collect('alieno'); }
  else if (id === 'albero') { // 21/12: gioco di Natale in una nuova scheda e musichetta (se i suoni sono accesi)
    openNatale();
    const t = rootOf('albero'); if (t) hop(t, 0.12, 0);
    if (!isMuted()) { padStop(); import('./albero').then((m) => m.jingle()).catch(() => { /* senza rete niente musica */ }); }
  }
  else if (id === 'omino') { hop(props.omino); collect('omino'); togglePsy(); } // 21/12: l'omino accende la modalità psichedelica
  else if (id === 'macbook') contact(); // 18/12: «Primo contatto» si prende inviando il modulo, non col clic
  else if (id === 'visore') enterXR();
  else if (id === 'lampada') { sounds.lamp(parts.mood.toggle()); wake(1000); } // sera ↔ giorno (la sera la lampada è accesa)
  else if (id === 'tazza') { sounds.cup(); const m = rootOf('tazza'); if (m && !m.userData.hop) { m.userData.hop = 1; hop(m, 0.12, 0); setTimeout(() => (m.userData.hop = 0), 750); } } // 15/12: tintinnio e saltello
  else if (id === 'libri') {
    pullBook(props.books[4]);
    sheetFrom((u) => u.metodo(), true);
  } else if (id.startsWith('persona-')) {
    bobble(props.heads[id]);
    setTimeout(() => sheetFrom((u) => u.info(id), true), 450);
  } else sheetFrom((u) => u.info(id)); // poster, divano…: gli oggetti senza testo non aprono nulla
}

/* Lavagna da disegnare: il codice si scarica solo al primo clic (o all'avvio se c'è già un disegno salvato) */
/* come il MacBook: un clic porta la camera davanti alla lavagna, e lì si disegna direttamente sull'oggetto */
const boardMesh = () => scene.getObjectByName('lavagna-piano') as THREE.Mesh;
let lavagna: typeof import('./lavagna') | undefined;
function startLavagna() {
  document.body.classList.add('is-drawing');
  import('./lavagna').then((m) => { lavagna = m; if (focus === 'lavagna') m.startDrawing(boardMesh(), () => wake()); });
}
function stopLavagna() { document.body.classList.remove('is-drawing'); lavagna?.stopDrawing(); }
function penAt(e: PointerEvent, kind: 'down' | 'move') {
  if (!lavagna || rig.tween) return;
  if (kind === 'down') canvas.setPointerCapture(e.pointerId);
  else if (!(e.buttons & 1) && e.pointerType === 'mouse') return;
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const uv = raycaster.intersectObject(boardMesh(), false)[0]?.uv;
  if (!uv) { lavagna.penUp(); return; } // fuori dalla lavagna il tratto si interrompe
  if (kind === 'down') lavagna.penDown(uv.x, uv.y); else lavagna.penMove(uv.x, uv.y);
}
canvas.addEventListener('pointerup', () => lavagna?.penUp());
canvas.addEventListener('pointercancel', () => lavagna?.penUp());
try { if (localStorage.getItem('dexin3d-lavagna')) import('./lavagna').then((m) => m.restoreBoard(boardMesh(), () => wake())); } catch { /* storage non disponibile */ }

/* Beer pong: un extra facoltativo, il suo codice si scarica solo alla prima partita */

let game: BeerPong | undefined;

// durante il gioco quaderno, MacBook, iPad, lavagna e semaforo si spostano per liberare la corsia e la vista
const LANE = ['quaderno', 'macbook', 'ipad', 'visore', 'lavagna', 'semaforo', 'pianta', 'tazza'].filter((n) => !HIDDEN.includes(n));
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
      onEnd: (win, hits, used, best, isRecord) => setTimeout(() => {
        collect('beerpong'); // 15/12: conta una partita finita, vinta o persa (non serve vincere)
        sheetFrom((u) => u.gameEnd(win, hits, used, best, isRecord), true);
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
  // 15/12: i suoni del gioco seguono l'interruttore unico 🔊/🔇 in alto (sounds.ts)
  game!.sfx.muted = isMuted();
  if (!document.getElementById('rules')) {
    const rb = Object.assign(document.createElement('button'), { className: 'pill', id: 'rules', textContent: 'Regole' });
    rb.addEventListener('click', showRules);
    $('quit').before(rb);
  }
  game!.start();
  flyTo({ ...view, fov: portrait() ? 58 : 44 }, 1.4, showRules);
}

/** 15/12: schermata con le regole del beer pong: si apre all'inizio di ogni partita e dal pulsante "Regole" */
function showRules() { sheetFrom((u) => u.rules(touchUI.matches), true); }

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

/* 15/12: dentro il visore c'è la caccia agli ologrammi (visore.ts, scaricato solo quando prendi il visore):
   la lente diventa trasparente, la camera torna sulla scrivania intera e si cercano 5 ologrammi, uno per servizio */
let visore: typeof import('./visore') | undefined;
let xrLook = false; // true mentre si cerca: il mouse muove lo sguardo
function enterXR() {
  padStop();
  mode = 'xr';
  hide('.hud,.foot3d,#labels', true); // 18/12: sotto al nero del visore: la tastiera non ci deve arrivare
  xrLook = false;
  setHovered(null);
  backBtn.hidden = true;
  const mod = import('./visore'); // si scarica durante il volo verso il visore
  flyTo({ ...props.headsetEye(), fov: 60 }, 1.3, () => mod.then((m) => {
    if (mode !== 'xr') return;
    visore = m;
    m.open({
      scene, camera, wake,
      look: () => { rig.parallaxTarget.set(0, 0); flyTo(poseFor(zones.hub), 1.4, () => { if (mode === 'xr') xrLook = true; }); },
      loop: (fn) => animate((_t, dt) => mode === 'xr' && fn(dt), true),
      found: () => sounds.cup(),
      complete: () => collect('visore'), // 18/12: la caccia agli ologrammi conta nella collezione
    });
  }).catch(() => {
    // senza rete il modulo non arriva: resta il cartello di prima (testo dai pannelli, se già scaricati)
    ui().then((u) => { $('xr-body').innerHTML = u.info('xr') ?? ''; }).catch(() => {});
    xrEl.hidden = false;
    $('xr-exit').focus();
  }));
}

function exitXR() {
  if (mode !== 'xr') return;
  visore?.close();
  xrLook = false;
  canvas.style.cursor = '';
  rig.parallaxTarget.set(0, 0);
  xrEl.hidden = true;
  hide('.hud,.foot3d,#labels', false);
  mode = 'zone';
  backBtn.hidden = false;
  flyTo(poseFor(zones.tech), 1.2);
}

/* Contatti: raggiungibili in un clic da ovunque (pulsante "Contatti" in alto, o dal Menu) */

const MAIL = 'hello@wearedexin.com';
const CPPC_URL = 'https://cppc.it/';

/* 18/12: su computer il modulo sta sullo schermo del MacBook: la finestra «Nuovo messaggio» disegnata nella texture
   (devices.ts, 640×470 su 1024×684) viene coperta da un modulo HTML vero, così funzionano copia e incolla, correttore e lettori di schermo.
   Compare quando la camera è ferma davanti al Mac (lì non c'è parallasse, quindi basta un rettangolo). Sul telefono resta il pannello dal basso. */
const macMail = $<HTMLFormElement>('mac-mail');
const onDesk = matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine)');
const MAC_WIN = { x: 192, y: 64, w: 640, h: 470, W: 1024, H: 684 };
const corner = new THREE.Vector3();
let macMailFocus = false;
function placeMacMail() {
  const on = focus === 'mac' && mode === 'zone' && !rig.tween && onDesk.matches;
  if (macMail.hidden !== !on) macMail.hidden = !on;
  if (!on) return;
  const mesh = parts.pickables.find((m) => m.userData.screen === 'mac') as THREE.Mesh;
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const b = mesh.geometry.boundingBox!, sw = b.max.x - b.min.x, sh = b.max.y - b.min.y;
  const toPx = (px: number, py: number) => {
    corner.set(b.min.x + (px / MAC_WIN.W) * sw, b.max.y - (py / MAC_WIN.H) * sh, 0).applyMatrix4(mesh.matrixWorld).project(camera);
    return [(corner.x + 1) / 2 * innerWidth, (1 - corner.y) / 2 * innerHeight];
  };
  const [l, t] = toPx(MAC_WIN.x, MAC_WIN.y), [r] = toPx(MAC_WIN.x + MAC_WIN.w, MAC_WIN.y + MAC_WIN.h);
  macMail.style.transform = `translate(${l.toFixed(1)}px,${t.toFixed(1)}px) scale(${((r - l) / MAC_WIN.w).toFixed(4)})`;
  if (macMailFocus) { macMailFocus = false; macMail.querySelector<HTMLInputElement>('input[name=name]')!.focus({ preventScroll: true }); }
}
macMail.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(macMail);
  collect('contatto');
  sendMail(`${(f.get('subject') as string).trim() || 'Dal sito'} · ${f.get('name')}`, f.get('msg') as string);
});
/* 18/12: la mail parte dal programma di posta (mailto). Chi usa la posta solo dal browser non vede aprirsi nulla:
   subito dopo compare il pannello con «Apri in Gmail» e i pulsanti per copiare indirizzo e messaggio (panels.ts) */
function sendMail(subject: string, body: string) {
  location.href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  ui().then((u) => u.mailHelp({ openSheet, sheetBody }, MAIL, subject, body), () => {});
}

function contact(light = false) {
  if (light) flash('green', 2500);
  // su computer: niente pannello, la camera va davanti al Mac e il cursore si mette nel campo del nome
  if (onDesk.matches && entrance.done && mode !== 'game' && mode !== 'xr') { // durante l'ingresso il Mac si sta ancora montando: lì resta il pannello
    macMailFocus = true;
    if (focus !== 'mac') focusScreen('mac'); else wake();
    return;
  }
  sheetFrom((u) => u.contact(MAIL), true).then(() => $('contact')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target as HTMLFormElement);
    collect('contatto');
    sendMail('Dal sito: ' + f.get('name'), f.get('msg') as string);
  }));
}

/* ---------- Pannelli, menu e messaggi ---------- */

/* 18/12 peso: il contenuto dei pannelli (panels.ts con i testi di content.ts) non serve all'avvio. Si scarica a parte:
   a fine ingresso, quando il browser è libero, oppure subito al primo clic che apre un pannello. */
let panels: Promise<typeof Panels> | undefined;
function ui() {
  return (panels ??= import('./panels').catch((err) => { panels = undefined; throw err; })); // senza rete si riprova al clic dopo
}
/** apre un pannello con l'HTML scritto in panels.ts; con `warn` avvisa se senza rete non si è potuto scaricare */
function sheetFrom(html: (u: typeof Panels) => string | undefined, warn = false) {
  return ui().then((u) => { const h = html(u); if (h) openSheet(h); }, () => { if (warn) toast('Il pannello non si è caricato. Riprova tra poco.'); });
}
const quiz = () => ui().then((u) => u.quiz({ openSheet, sheetBody, collect }), () => toast('Il quiz non si è caricato. Riprova tra poco.'));


function openSheet(html: string) {
  sheetBody.innerHTML = html;
  sheet.setAttribute('aria-label', sheetBody.querySelector('h2')?.textContent ?? 'Pannello'); // 18/12: il pannello ha il nome del suo titolo
  if (!menu.hidden) setMenu(false); // 15/12 fix ui: il menu non resta aperto dietro il pannello
  if (!sheet.open) sheet.showModal();
}
// 15/12: se chiudi il pannello di fine partita (×, Esc o clic fuori) il gioco ricomincia da solo
sheet.addEventListener('close', () => { if (mode === 'game' && game?.finished) game.start(); });
sheet.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const act = t.closest<HTMLElement>('[data-act]')?.dataset.act;
  if (t === sheet || t.closest('[data-close]')) sheet.close();
  else if (act === 'retry' || act === 'play') { sheet.close(); if (mode === 'game') game?.start(); } // 15/12: ogni "Gioca"/"Riprova" fa ripartire la partita da capo
  else if (act === 'exit') { sheet.close(); exitGame(); }
  else if (act === 'quiz') quiz();
  else if (act?.startsWith('persona-')) { sheetBody.scrollTop = 0; activate(act); setTimeout(() => sheetBody.querySelector<HTMLElement>('.member-head h2')?.focus(), 600); } // 21/12: dalla scheda di una persona si passa alle altre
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
  else if (menu.contains(document.activeElement)) menuBtn.focus(); // 18/12: chiuso il menu (Esc), il focus torna su «Menu»
}

function leave() { setMenu(false); exitGame(); exitXR(); }
menuBtn.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-zone],[data-action],[data-object]');
  if (!b) return;
  leave();
  const obj = b.dataset.object;
  if (b.dataset.zone) setTimeout(() => goZone(b.dataset.zone as ZoneId), mode === 'zone' ? 0 : 50);
  // 15/12: "Esperienze phygital" indossa subito il visore, "Contattaci" porta davanti allo schermo del Mac
  else if (obj === 'visore') setTimeout(() => { goZone('tech'); enterXR(); }, 50);
  else if (obj) setTimeout(() => activate(obj), 50);
  else contact();
});
// 21/12 Natale: il gioco si raggiunge anche dal menu (tastiera e lettori di schermo), in una nuova scheda
if (isNatale()) {
  const li = document.createElement('li');
  li.append(Object.assign(document.createElement('a'), { className: 'menu-link', href: NATALE.url, target: '_blank', rel: 'noopener', textContent: `🎄 ${NATALE.etichetta}` }));
  li.firstElementChild!.append(Object.assign(document.createElement('span'), { className: 'sr', textContent: ' (si apre in una nuova scheda)' }));
  $('menu-list').append(li);
}
// "Contatti" sempre visibile accanto al Menu: un clic da qualsiasi zona, anche durante un gioco
menuBtn.before(Object.assign(document.createElement('button'), { className: 'pill', textContent: 'Contatti', onclick: () => { leave(); contact(); } }));
backBtn.addEventListener('click', () => goZone('hub'));
$('quit').addEventListener('click', exitGame);
$('xr-exit').addEventListener('click', exitXR);
$('eggs-btn').addEventListener('click', showEggs);
// 15/12: un solo interruttore per tutti i suoni del sito (scrivania, beer pong e musica dell'iPad)
mountSoundButton($('eggs-btn'));
onSoundChange((m) => { if (game) game.sfx.muted = m; if (m) { padStop(); if (isNatale()) import('./albero').then((x) => x.stopJingle()); } psy?.mute(m); });

addEventListener('keydown', (e) => {
  if (sheet.open) return;
  if (e.key === 'Escape') {
    if (!menu.hidden) setMenu(false);
    else if (psyOn) togglePsy(false);
    else if (mode === 'game') exitGame();
    else if (mode === 'xr') exitXR();
    else if (mode === 'zone') goZone('hub');
  }
  // Invio/Spazio tirano la pallina, ma non se il focus è su un pulsante (altrimenti "Esci dal gioco" non si attiva da tastiera)
  if (mode === 'game' && !(e.target as HTMLElement).closest('button') && game?.key(e.key)) e.preventDefault(); // 18/12: frecce per mirare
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

// 15/12: entrano tutti allo stesso modo (prima tazza, pianta, poster, bigliettini, lampada e sedia comparivano già fermi).
// Restano ferme solo le parti della stanza: parete, pavimento, scrivania con la mensola, presa.
// La sedia entra solo dove si vede (schermi orizzontali); la lampada non si nasconde mai (vedi intro.ts).
const ARRIVALS = [
  'blu', 'pila', 'semaforo', 'lavagna', 'quaderno', 'macbook', 'ipad', 'visore', 'divano', 'omino', 'libri', 'alieno',
  'tazza', 'pianta', 'poster-margarita', 'poster-macchiato', 'postit-1', 'postit-2', 'postit-3', 'postit-4', 'lampada',
  ...(innerWidth >= innerHeight ? ['sedia'] : []),
].filter((n) => !HIDDEN.includes(n) && scene.getObjectByName(n));
const lampObj = scene.getObjectByName('lampada');
if (lampObj) lampObj.userData.introKeepVisible = true;
// la luce della lampada cresce insieme alla lampada: niente bagliore sulla parete prima che la lampada arrivi
const lampLight = lampObj?.getObjectByProperty('isPointLight', true) as THREE.PointLight | undefined;
const lampFull = { scale: lampObj?.scale.x ?? 1, intensity: lampLight?.intensity ?? 0 };
function lampIntro() {
  if (!lampObj || !lampLight) return;
  lampLight.intensity = entrance.done ? lampFull.intensity : lampFull.intensity * THREE.MathUtils.clamp(lampObj.scale.x / lampFull.scale, 0, 1);
}
const entrance = createIntro(
  [...ARRIVALS.map((n) => scene.getObjectByName(n)!), ...scene.getObjectByName('palline')!.children],
  {
    reduced: reduceMotion,
    onDone: () => {
      lift.clear(); // le basi per il "sollevamento" al passaggio si leggono ora, a oggetti fermi
      showChair(); // la sedia torna a seguire le sue regole (si vede solo nella vista d'insieme orizzontale)
      lampIntro(); // luce della lampada di nuovo piena
      // 18/12 peso: i testi dei pannelli si scaricano ora, a scena ferma, così al primo clic sono già pronti
      const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1500));
      idle(() => { ui().catch(() => {}); });
      if (startZone !== 'hub') goZone(startZone);
      else if (guide) {
        // suggerimento d'avvio (7 s); se il visitatore non tocca nulla, a 9 s un solo invito sulla zona Gioco & contatti
        seen();
        hint.textContent = `${touchUI.matches ? 'Tocca' : 'Clicca'} gli oggetti per scoprirli.`;
        hint.classList.remove('is-off');
        // 18/12: sul telefono il suggerimento resta finché non si tocca lo schermo
        if (!touchUI.matches) guideTimer = setTimeout(() => { hint.classList.add('is-off'); guideTimer = setTimeout(() => cue('zone:gioco'), 2000); }, 7000);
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
quality.apply();

/* 15/12 prestazioni: tutte le "ricette" grafiche (shader) si preparano sotto al nero del loader, in sottofondo
 * (compileAsync: il browser le compila in parallelo senza bloccare la pagina). Prima si preparava solo ciò che era
 * visibile, quindi gli oggetti dell'ingresso (ancora nascosti) si compilavano mentre arrivavano e la scena scattava.
 * Per un attimo si rende visibile tutto ciò che è nascosto (oggetti dell'ingresso, sedia, gioco...), poi si rimette com'era. */
async function warmUp() {
  const hidden: THREE.Object3D[] = [];
  try {
    await post.ready; // anche l'occlusione deve esserci, così il primo fotogramma è già quello definitivo
    scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    try { await renderer.compileAsync(scene, camera); } catch { /* browser vecchio: si compila al primo disegno */ }
    draw(); // ombre, occlusione e passaggi finali: anche le loro ricette si preparano adesso
  } finally {
    hidden.forEach((o) => { o.visible = false; });
    showChair();
    warmed = true; // anche se qualcosa va storto, il sito deve partire
  }
}
const warm = warmUp();

// loader di marca: almeno 1,8 s dall'apertura (subito con "riduci movimento") e comunque finché la grafica non è pronta;
// poi nero e scritta escono verso sinistra e, quando sono quasi fuori, parte l'ingresso degli oggetti (da sinistra: l'occhio è già lì)
requestAnimationFrame(() => {
  const loader = $('loader');
  const minWait = new Promise((r) => setTimeout(r, reduceMotion ? 0 : Math.max(0, 1800 - performance.now())));
  Promise.all([warm, minWait]).then(() => {
    draw(); // la scena (senza oggetti) è già pronta sotto al nero: il lavoro pesante è fatto prima che il nero si muova
    requestAnimationFrame(() => {
      loader.classList.add('is-off');
      setTimeout(() => wake(4000), reduceMotion ? 0 : 600); // l'ingresso degli oggetti parte a nero quasi uscito, per non rubare fluidità allo scorrimento
    });
  });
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
      // 15/12: le foto di riferimento stanno in riferimenti/img (fuori da public/, quindi non vanno online); in sviluppo si leggono lo stesso
      ref(opacity = 0.5, src = '/riferimenti/img/6041-2400.jpg') {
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
      camera: () => camera,
      resetLift: () => lift.clear(),
      /** cattura a piena risoluzione (con la foto sovrapposta se mix > 0) e la invia al ricevitore locale */
      async snap(name: string, mix = 0, url = 'http://127.0.0.1:5199') {
        tick(0); draw();
        const c = document.createElement('canvas');
        c.width = innerWidth; c.height = innerHeight;
        const g = c.getContext('2d')!;
        g.drawImage(canvas, 0, 0, c.width, c.height);
        if (mix > 0) {
          const img = new Image(); img.src = '/riferimenti/img/6041-2400.jpg'; await img.decode();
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
      quality: (n?: number) => { if (n !== undefined) quality.force(n); return quality.level; },
      shadowUpdates: () => renderer.info.render.frame,
    },
  });
}
