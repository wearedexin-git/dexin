import * as THREE from 'three';
import './visore.css';

/* 15/12: Modalità visore = caccia agli ologrammi (esperienza "phygital").
   Si indossa il visore: la lente diventa trasparente (realtà mista) e sulla scrivania vera compaiono 5 ologrammi,
   uno per ogni cosa che fa Dexin. Il visitatore si guarda intorno (mouse) e li tocca: ognuno racconta un servizio.
   A 5/5 l'esperienza è completa (main.ts decide se conta per la collezione ✦).
   Si scarica solo quando qualcuno prende il visore; geometrie semplici, senza ombre, tolte all'uscita. */

export interface XRApi {
  scene: THREE.Scene;
  camera: THREE.Camera;
  /** porta la camera sulla vista d'insieme e attiva lo sguardo col mouse */
  look: () => void;
  /** chiama fn a ogni fotogramma finché ritorna true (la scena resta "sveglia") */
  loop: (fn: (dt: number) => boolean) => void;
  wake: (ms?: number) => void;
  found: () => void;
  complete: () => void;
}

// testi da rivedere con il team
const INTRO = {
  tag: 'Modalità visore',
  title: 'Esperienze phygital',
  body: 'Con un visore il digitale si appoggia sul mondo vero. Prova tu: sulla nostra scrivania sono nascosti <strong>5 ologrammi</strong>, uno per ogni cosa che facciamo. Trovali e toccali.',
};
const DONE = {
  title: 'Li hai trovati tutti',
  body: 'Questo è phygital: persone, spazi e tecnologie che lavorano insieme. Lo progettiamo per eventi, negozi, musei e team, con o senza visore.',
};

type Shape = 'bars' | 'die' | 'cursor' | 'star' | 'globe';
const SPOTS: { near: string; dx: number; dy: number; dz: number; name: string; text: string; shape: Shape; color: number }[] = [
  { near: 'macbook', dx: 0.9, dy: 1.9, dz: 0.4, name: 'Dati', text: 'Partiamo dai numeri veri: ricerche, analytics e test con le persone.', shape: 'bars', color: 0x2fc8ff },
  { near: 'lavagna', dx: 1.9, dy: -0.6, dz: 0.9, name: 'Gamestorming', text: 'Workshop con tecniche di gioco per trovare insieme la soluzione migliore.', shape: 'die', color: 0x8a6bff },
  { near: 'ipad', dx: 0.4, dy: 1.3, dz: 0.4, name: 'UX engineering', text: 'Progettiamo interfacce chiare e le seguiamo fino al codice.', shape: 'cursor', color: 0x22e07a },
  { near: 'pila', dx: 0.2, dy: 1.4, dz: 0.4, name: 'Gamification', text: 'Meccaniche di gioco che creano community, engagement e riconoscibilità.', shape: 'star', color: 0xffb21e },
  { near: 'alieno', dx: -1.3, dy: 0.9, dz: 0.5, name: 'Phygital', text: 'Fisico e digitale in una sola esperienza, come questa.', shape: 'globe', color: 0xff4fa8 },
];

// 18/12: un po' più difficile (utente): ologrammi più piccoli e tenui, che ondeggiano piano, e «Aiutami» solo dopo un po'
const SIZE = 0.95; // grandezza degli ologrammi (prima 1,25)
const FILL = 0.28; // trasparenza del pieno (prima 0,42)
const LINE = 0.75; // trasparenza dei bordi (prima 0,95)
const HELP_AFTER = 12; // secondi di caccia prima che compaia «Aiutami»
const touch = matchMedia('(pointer: coarse)').matches;
const $ = (id: string) => document.getElementById(id)!;

let api: XRApi | null = null;
let group: THREE.Group | null = null;
let holos: THREE.Group[] = [];
let got = 0;
let hunting = false;
let helped = 0;
let msgTimer = 0;
let huntTime = 0; // secondi dall'inizio della caccia
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();

function geometryFor(shape: Shape): THREE.BufferGeometry[] {
  if (shape === 'bars') {
    return [0.45, 0.8, 1.15].map((h, i) => new THREE.BoxGeometry(0.26, h, 0.26).translate((i - 1) * 0.36, h / 2 - 0.55, 0));
  }
  if (shape === 'die') return [new THREE.BoxGeometry(0.8, 0.8, 0.8), ...[[-0.2, 0.2], [0, 0], [0.2, -0.2]].map(([x, y]) => new THREE.SphereGeometry(0.07, 8, 6).translate(x, y, 0.41))];
  if (shape === 'globe') return [new THREE.IcosahedronGeometry(0.55, 1)];
  const s = new THREE.Shape();
  if (shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.26 : 0.62, a = Math.PI / 2 + (i * Math.PI) / 5;
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
  } else {
    // puntatore del mouse
    const p = [[0, 0.6], [0, -0.35], [0.22, -0.15], [0.38, -0.55], [0.52, -0.48], [0.36, -0.1], [0.62, -0.1]];
    s.moveTo(p[0][0], p[0][1]);
    for (const [x, y] of p.slice(1)) s.lineTo(x, y);
    s.closePath();
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false });
  g.center();
  return [g];
}

function makeHolo(spot: (typeof SPOTS)[number], i: number) {
  const g = new THREE.Group();
  g.name = `ologramma-${i}`;
  const fill = new THREE.MeshBasicMaterial({ color: spot.color, transparent: true, opacity: FILL, depthWrite: false, toneMapped: false });
  const line = new THREE.LineBasicMaterial({ color: spot.color, transparent: true, opacity: LINE, toneMapped: false });
  const body = new THREE.Group();
  for (const geo of geometryFor(spot.shape)) {
    body.add(new THREE.Mesh(geo, fill));
    body.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), line));
  }
  g.add(body);
  // anello "proiettore" sotto l'ologramma
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40), fill.clone());
  (ring.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide;
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.95;
  g.add(ring);
  // zona di tocco più grande dell'oggetto (dita sul telefono); invisibile ma colpita dal raggio
  const hit = new THREE.Mesh(new THREE.SphereGeometry(touch ? 1.0 : 0.7, 10, 8), new THREE.MeshBasicMaterial());
  hit.visible = false;
  hit.userData.holo = i;
  g.add(hit);
  g.userData = { body, ring, fill, line, hit, phase: i * 1.3, gone: 0, spot };

  const near = api!.scene.getObjectByName(spot.near);
  const box = new THREE.Box3();
  if (near) box.setFromObject(near); else box.set(new THREE.Vector3(), new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  g.position.set(c.x + spot.dx, box.max.y + spot.dy, c.z + spot.dz);
  g.scale.setScalar(0.001);
  return g;
}

function card(html: string) { $('xr-body').innerHTML = html; }

function counter() {
  return `<p class="xr-count" aria-live="polite"><span>Ologrammi</span> <strong>${got}/${SPOTS.length}</strong></p>
    <div class="xr-dots" aria-hidden="true">${SPOTS.map((s, i) => `<i style="--c:#${s.color.toString(16)}" class="${holos[i]?.userData.gone ? 'on' : ''}"></i>`).join('')}</div>`;
}

function showHud(extra = '') {
  card(`${counter()}${extra}
    <div class="xr-actions">
      <button class="xr-help" type="button" id="xr-help"${huntTime < HELP_AFTER ? ' hidden' : ''}>Aiutami</button>
      <button class="xr-sr" type="button" id="xr-next">Prendi il prossimo ologramma</button>
    </div>`);
  $('xr-help').addEventListener('click', help);
  $('xr-next').addEventListener('click', () => { const i = holos.findIndex((h) => !h.userData.gone); if (i >= 0) take(i); });
}

/** si apre il visore: prima un cartello con le istruzioni */
export function open(a: XRApi) {
  api = a;
  got = 0; helped = 0; hunting = false;
  const xr = $('xr');
  xr.classList.remove('is-done');
  // 18/12: niente più ambiente blu: la lente è trasparente da subito e dietro al cartello si vede la scrivania
  xr.classList.add('is-pass', 'is-intro');
  card(`<p class="tag">${INTRO.tag}</p><h2>${INTRO.title}</h2><p>${INTRO.body}</p>
    <div class="xr-row"><button class="cta" type="button" id="xr-start">Inizia</button>
    <button class="cta light" type="button" id="xr-quit">Togli il visore</button></div>`);
  xr.hidden = false;
  document.body.classList.add('is-xr'); // in alto e in basso restano solo la lente e "Togli il visore"
  const start = $('xr-start');
  start.addEventListener('click', hunt);
  $('xr-quit').addEventListener('click', () => $('xr-exit').click()); // 18/12: nel cartello, accanto a «Inizia»
  start.focus({ focusVisible: false } as FocusOptions); // il focus c'è (tastiera), ma senza anello attorno al pulsante nero
  a.look();
}

function hunt() {
  if (!api) return;
  hunting = true;
  huntTime = 0;
  const xr = $('xr');
  xr.classList.remove('is-intro'); // la lente è già trasparente: il cartello lascia il posto al contatore
  showHud(`<p class="xr-tip">${touch ? 'Tocca gli ologrammi sulla scrivania.' : 'Muovi il mouse per guardarti intorno e clicca gli ologrammi.'}</p>`);
  $('xr-next').focus({ preventScroll: true });
  group = new THREE.Group();
  group.name = 'ologrammi';
  holos = SPOTS.map((s, i) => makeHolo(s, i));
  group.add(...holos);
  api.scene.add(group);
  api.look();
  let t = 0;
  api.loop((dt) => {
    if (!group) return false;
    t += dt;
    huntTime = t;
    const helpBtn = document.getElementById('xr-help');
    if (helpBtn && helpBtn.hidden && t >= HELP_AFTER) helpBtn.hidden = false;
    for (const h of holos) {
      const u = h.userData;
      const k = Math.max(0, Math.min(1, (t - 0.9 - u.phase * 0.25) / 0.6)); // compaiono uno dopo l'altro, a camera arrivata
      if (u.gone) {
        u.gone += dt;
        const e = Math.min(1, u.gone / 0.55);
        h.scale.setScalar(SIZE * (1 + e * 0.9));
        u.fill.opacity = FILL * (1 - e); u.line.opacity = LINE * (1 - e);
        if (e >= 1) h.visible = false;
        continue;
      }
      const boost = u.help ? 1.35 + Math.sin(t * 8) * 0.15 : 1;
      h.scale.setScalar(Math.max(0.001, SIZE * (1 - Math.pow(1 - k, 3)) * boost));
      u.body.rotation.y = t * 0.9 + u.phase;
      u.body.position.y = Math.sin(t * 1.6 + u.phase) * 0.12;
      u.body.position.x = Math.sin(t * 0.5 + u.phase) * 0.25; // ondeggia piano di lato: va inseguito un po'
      u.hit.position.x = u.body.position.x;
      u.ring.scale.setScalar(1 + Math.sin(t * 3 + u.phase) * 0.08);
      u.fill.opacity = FILL - 0.04 + Math.sin(t * 2.4 + u.phase) * 0.08 + (u.help ? 0.25 : 0);
    }
    return true;
  });
}

function help() {
  // fa brillare un ologramma ancora da trovare (prima i più difficili da vedere)
  const left = holos.filter((h) => !h.userData.gone);
  if (!left.length) return;
  const h = left[helped++ % left.length];
  for (const o of holos) o.userData.help = false;
  h.userData.help = true;
}

function take(i: number) {
  const h = holos[i];
  if (!h || h.userData.gone || !api) return;
  h.userData.gone = 0.0001;
  h.userData.help = false;
  got++;
  api.found();
  const s = h.userData.spot as (typeof SPOTS)[number];
  if (got === SPOTS.length) { setTimeout(finish, 700); showHud(); return; }
  showHud(`<div class="xr-msg"><p class="tag">${s.name}</p><p>${s.text}</p></div>`);
  clearTimeout(msgTimer);
  msgTimer = window.setTimeout(() => { if (hunting) document.querySelector('.xr-msg')?.classList.add('is-off'); }, 4200);
}

function finish() {
  if (!api || !hunting) return;
  hunting = false;
  $('xr').classList.add('is-done');
  card(`${counter()}<h2>${DONE.title}</h2><p>${DONE.body}</p>
    <ul class="xr-list">${SPOTS.map((s) => `<li><i style="--c:#${s.color.toString(16)}"></i>${s.name}</li>`).join('')}</ul>`);
  api.complete();
  document.getElementById('xr-exit')?.focus();
}

function hitAt(x: number, y: number) {
  if (!api || !hunting || !group) return -1;
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, api.camera);
  const hits = ray.intersectObjects(holos.filter((h) => !h.userData.gone).map((h) => h.userData.hit as THREE.Object3D), false);
  return hits.length ? (hits[0].object.userData.holo as number) : -1;
}

/** clic sulla scena mentre si indossa il visore; true se ha preso un ologramma */
export function click(x: number, y: number) {
  const i = hitAt(x, y);
  if (i < 0) return false;
  take(i);
  return true;
}

export function hover(x: number, y: number, el: HTMLElement) {
  el.style.cursor = hitAt(x, y) >= 0 ? 'pointer' : '';
}

export const isHunting = () => hunting;

/** si toglie il visore: via gli ologrammi e la memoria video che occupavano */
export function close() {
  hunting = false;
  clearTimeout(msgTimer);
  const xr = $('xr');
  xr.classList.remove('is-pass', 'is-intro', 'is-done');
  document.body.classList.remove('is-xr');
  if (group && api) {
    api.scene.remove(group);
    group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | undefined;
      mat?.dispose();
    });
  }
  group = null;
  holos = [];
  api = null;
}
