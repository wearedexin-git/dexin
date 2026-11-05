// Lo scaffale Dexin in 3D stilizzato. Qui: struttura, luci e zona "Gioco & contatti";
// gli altri oggetti sono in props.ts.
// Tutto è costruito con forme semplici e texture disegnate nel codice: nessun modello da scaricare.
// Unità arbitrarie: il piano del mobile è a y = 0, la parete a z = -2.6, il fronte del mobile a z = +2.6.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildProps, type Props } from './props';

export type LightId = 'red' | 'yellow' | 'green';

export interface SceneParts {
  scene: THREE.Scene;
  sun: THREE.DirectionalLight;
  glow: THREE.PointLight;
  /** mesh cliccabili → id dell'oggetto */
  pickables: THREE.Object3D[];
  /** punti agganciati agli oggetti (seguono l'oggetto se si sposta) per le etichette HTML */
  anchors: Record<string, THREE.Object3D>;
  lenses: Record<LightId, THREE.MeshStandardMaterial>;
  stack: THREE.Group;
  /** bicchieri del gioco, nascosti finché non si gioca */
  gameCups: THREE.Group[];
  ball: THREE.Mesh;
  aimDots: THREE.InstancedMesh;
  makeCup: (color: number, height: number) => THREE.Group;
  props: Props;
}

export const CUP = { top: 0.42, bottom: 0.31, height: 1.1 };

/** fughe delle ante e pomelli del mobile (x nel mondo) */
// misurate sulla foto IMG_6041 (vedi calibrazione in main.ts)
export const CABINET = { seams: [-6.2, 0.35, 6.97, 13.4], knobs: [-0.25, 0.95, 12.8, 14.0], front: 0.4 };

export const PALETTE = {
  wall: 0xdedfe1,
  cabinet: 0xf2f3f3,
  yellow: 0xffc928,
  red: 0xe23a2e,
  blue: 0x2346c8,
  orange: 0xff9a1f,
  wood: 0xd9b88a,
  navy: 0x1d2c4c,
};

/* ---------- Texture disegnate su canvas ---------- */

/** grana di carta/cartone: rumore fine + leggere macchie, perché le superfici stampate non sembrino vettoriali */
function paperGrain(c: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  const img = c.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  c.putImageData(img, 0, 0);
  // ombreggiatura irregolare molto leggera (luce non perfettamente uniforme sulla stampa)
  for (let k = 0; k < 6; k++) {
    const g = c.createRadialGradient(Math.random() * w, Math.random() * h, 0, Math.random() * w, Math.random() * h, Math.max(w, h) * 0.6);
    g.addColorStop(0, 'rgba(120,110,95,0.035)');
    g.addColorStop(1, 'rgba(120,110,95,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
}

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, grain = 14) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: grain > 0 })!;
  draw(ctx);
  if (grain > 0) paperGrain(ctx, w, h, grain);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export const SANS = '"Inter", -apple-system, "Helvetica Neue", Arial, sans-serif';
export const HAND = '"Marker Felt", "Comic Sans MS", "Chalkboard SE", cursive';

function lensTexture(bg: string, lines: string[]) {
  return canvasTexture(256, 256, (c) => {
    const g = c.createRadialGradient(110, 100, 10, 128, 128, 128);
    g.addColorStop(0, bg);
    g.addColorStop(1, '#2c2c2c');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#111';
    c.textAlign = 'center';
    c.font = `900 64px ${SANS}`;
    lines.forEach((l, i) => c.fillText(l, 128, 118 + (i - (lines.length - 1) / 2) * 62 + 22));
  });
}

function pizzaBoxTexture() {
  return canvasTexture(1024, 1024, (c) => {
    c.fillStyle = '#fbfaf7';
    c.fillRect(0, 0, 1024, 1024);
    // pizza disegnata, in parte coperta dal biglietto (che è un foglio vero, sopra la scatola)
    c.save();
    c.translate(470, 520);
    c.fillStyle = '#e9b35f';
    c.beginPath(); c.arc(0, 0, 250, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f3cf86';
    c.beginPath(); c.arc(0, 0, 228, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#d9412c';
    c.beginPath(); c.arc(0, 0, 200, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff1d2';
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, r = 70 + (i % 3) * 40; c.beginPath(); c.ellipse(Math.cos(a) * r, Math.sin(a) * r, 40, 32, a, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#2f8f3a';
    for (let i = 0; i < 6; i++) { const a = i * 1.1 + 0.8, r = 50 + (i % 2) * 70; c.beginPath(); c.ellipse(Math.cos(a) * r, Math.sin(a) * r, 24, 11, a, 0, Math.PI * 2); c.fill(); }
    c.restore();
    c.fillStyle = '#111';
    c.textAlign = 'center';
    c.font = `900 84px ${SANS}`;
    c.fillText('MAKE PIZZA NOT WAR', 500, 860, 900);
    // i due fori rotondi del cartone, sul lato sinistro
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 4;
    for (const y of [250, 770]) { c.beginPath(); c.arc(92, y, 34, 0, Math.PI * 2); c.stroke(); }
    // in basso a sinistra: "inquadra il QR code" con il codice accanto
    c.fillStyle = '#1a1a1a'; c.textAlign = 'left';
    c.font = `800 30px ${SANS}`;
    c.fillText('INQUADRA IL', 70, 930);
    c.fillText('QR CODE', 70, 966);
    const q = 10, x0 = 300, y0 = 896;
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
      const corner = (x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5);
      if (corner ? !(x % 6 === 1 && y % 6 === 1) : (x * 7 + y * 13) % 5 < 2) c.fillRect(x0 + x * q, y0 + y * q, q, q);
    }
  });
}

/** il biglietto "Sto in call!" scritto a pennarello, attaccato alla scatola */
function noteTexture() {
  return canvasTexture(640, 452, (c) => {
    c.fillStyle = '#fdfdfb';
    c.fillRect(0, 0, 640, 452);
    // bordi appena più scuri: il foglio si stacca dal cartone bianco
    const edge = c.createLinearGradient(0, 0, 0, 452);
    edge.addColorStop(0, 'rgba(0,0,0,.05)'); edge.addColorStop(0.15, 'rgba(0,0,0,0)'); edge.addColorStop(0.85, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(0,0,0,.07)');
    c.fillStyle = edge; c.fillRect(0, 0, 640, 452);
    c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 4; c.strokeRect(2, 2, 636, 448);
    c.fillStyle = '#e8344e';
    c.strokeStyle = '#e8344e';
    c.textAlign = 'left';
    c.font = `132px ${HAND}`;
    c.save(); c.translate(120, 190); c.rotate(-0.06); c.fillText('STO IN', 0, 0); c.restore();
    c.save(); c.translate(170, 370); c.rotate(-0.04); c.fillText('CALL', 0, 0); c.restore();
    // punto esclamativo alto e, sotto, la faccina sorridente disegnata di lato
    c.lineCap = 'round'; c.lineWidth = 9;
    c.beginPath(); c.moveTo(520, 250); c.lineTo(512, 345); c.stroke();
    c.beginPath(); c.arc(510, 372, 6, 0, Math.PI * 2); c.fill();
    c.lineWidth = 6;
    c.beginPath(); c.arc(520, 418, 20, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    c.beginPath(); c.arc(510, 405, 4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(530, 405, 4, 0, Math.PI * 2); c.fill();
  }, 10);
}

function whiteboardTexture() {
  return canvasTexture(768, 1024, (c) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 768, 1024);
    c.strokeStyle = '#1b1b1b';
    c.lineWidth = 4;
    const days = ['this week', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    c.beginPath(); c.moveTo(150, 40); c.lineTo(150, 990); c.stroke();
    c.font = `600 22px ${SANS}`;
    c.fillStyle = '#333';
    days.forEach((d, i) => {
      const y = 150 + i * 118;
      c.beginPath(); c.moveTo(30, y); c.lineTo(740, y); c.stroke();
      c.fillText(d, i === 0 ? 170 : 34, y - 14);
    });
    // scritta a pennarello sottile, sottolineata due volte, con l'ora accanto (come sulla lavagna vera)
    c.strokeStyle = '#151515'; c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = '#151515';
    c.save(); c.translate(180, 722); c.scale(0.92, 1);
    c.font = `300 100px "Marker Felt Thin", ${HAND}`;
    c.fillText('BEVERDÌ', 0, 0);
    c.restore();
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(196, 752); c.quadraticCurveTo(320, 744, 452, 750); c.stroke();
    c.beginPath(); c.moveTo(214, 768); c.quadraticCurveTo(330, 761, 440, 766); c.stroke();
    c.font = `300 46px "Marker Felt Thin", ${HAND}`;
    c.fillText('ore', 572, 690);
    c.fillText('12.00', 566, 742);
  });
}

function woodTexture() {
  return canvasTexture(256, 512, (c) => {
    c.fillStyle = '#d8b585';
    c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * 256;
      c.strokeStyle = `rgba(${140 + Math.random() * 30},${100 + Math.random() * 20},60,${0.12 + Math.random() * 0.18})`;
      c.lineWidth = 0.6 + Math.random() * 2.2;
      c.beginPath();
      c.moveTo(x, 0);
      for (let y = 0; y <= 512; y += 32) c.lineTo(x + Math.sin(y * 0.02 + i) * 3, y);
      c.stroke();
    }
  }, 10);
}

function notebookTexture() {
  return canvasTexture(512, 700, (c) => {
    c.fillStyle = '#1d2c4c';
    c.fillRect(0, 0, 512, 700);
    // caratteri stretti e alti, come sulla copertina vera
    c.fillStyle = '#ffffff';
    c.save(); c.scale(0.72, 1);
    c.font = `800 60px Impact, "Arial Narrow", "Helvetica Neue", sans-serif`;
    ['APPUNTI', 'DA QUEL MEETING', 'CHE POTEVA ESSERE', 'UNA MAIL'].forEach((l, i) => c.fillText(l, 50 / 0.72, 470 + i * 64));
    c.restore();
  });
}

/* ---------- Costruzione della scena ---------- */

export function buildScene(): SceneParts {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.wall);

  const mat = (color: number, roughness = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  const shadowed = <T extends THREE.Object3D>(o: T, cast = true) => {
    o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = cast; m.receiveShadow = true; } });
    return o;
  };
  const pickables: THREE.Object3D[] = [];
  const pickable = (o: THREE.Object3D, id: string) => {
    o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.userData.id = id; m.userData.root = o; pickables.push(m); } });
    return o;
  };
  const anchors: Record<string, THREE.Object3D> = {};
  const anchor = (parent: THREE.Object3D, id: string, x: number, y: number, z: number) => {
    const a = new THREE.Object3D();
    a.position.set(x, y, z);
    parent.add(a);
    anchors[id] = a;
  };

  /* Luci: morbide, da ufficio luminoso */
  // la finestra a destra (come nella foto): una luce ad area morbida che sfuma su parete e oggetti
  // (un faretto molto sfumato al posto di una RectAreaLight: stesso effetto, ~240 KB di codice in meno)
  const windowLight = new THREE.SpotLight(0xf3f6ff, 110, 0, 1.35, 1, 1.4); // cono larghissimo: nessun bordo visibile
  windowLight.position.set(23, 6.5, -0.6);
  windowLight.target.position.set(8, 2.5, -1.8);
  scene.add(windowLight, windowLight.target);
  // la luce ambiente ora arriva soprattutto dalla mappa d'ambiente (main.ts); l'emisferica resta come riempimento
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd2d4d6, 0.25));
  // luce principale dall'alto, davanti a sinistra (come nella foto: le ombre cadono sulla parete a destra)
  const sun = new THREE.DirectionalLight(0xfffcf8, 2.3);
  sun.position.set(-8, 17, 4);
  sun.target.position.set(4, 0, -1.2);
  scene.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 12, bottom: -8, near: 1, far: 50 });
  sun.shadow.bias = -0.0003;
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  // cono di luce morbido: dà alla parete e al mobile la sfumatura naturale della foto
  const fill = new THREE.SpotLight(0xffffff, 260, 0, 0.75, 1, 1.6);
  fill.position.set(3, 18, 3);
  fill.target.position.set(4, 2, -2.6);
  scene.add(fill, fill.target);
  // luce colorata che "esce" dalla lente accesa del semaforo
  const glow = new THREE.PointLight(0xffffff, 0, 5, 2);
  scene.add(glow);

  /* Parete e mobile */
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), mat(PALETTE.wall, 0.95));
  wall.position.set(4, 14, -2.6);
  wall.receiveShadow = true;
  wall.name = 'parete';
  scene.add(wall);
  // montanti della vetrata, come nella foto: bordo del vetro a sinistra, profilo scuro a destra dietro l'alieno
  const strip = (x: number, w: number, color: number, z = -2.56) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 26, 0.06), mat(color, 0.5, { metalness: 0.15 }));
    m.position.set(x, 13, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  strip(-5.95, 0.4, 0xb4b8bc);
  strip(-6.17, 0.06, 0x41464b, -2.54);
  strip(14.9, 0.8, 0x6a6f74);
  strip(14.52, 0.05, 0x3f4348, -2.52);
  // nastro di carta attaccato a cavallo del bordo del vetro (come nella foto: uno a metà altezza, uno in alto)
  const wallTape = mat(0xe4dcc6, 0.85, { transparent: true, opacity: 0.92 });
  for (const [y, w, rz] of [[7.15, 1.25, 0.03], [12.6, 1.05, -0.04]]) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.3), wallTape);
    t.position.set(-5.8, y, -2.5);
    t.rotation.z = rz;
    t.receiveShadow = true;
    scene.add(t);
  }
  // angolo a destra: la parete gira in avanti oltre il mobile, e sotto si vede il pavimento grigio
  const side = new THREE.Mesh(new THREE.PlaneGeometry(16, 40), mat(PALETTE.wall, 0.95));
  side.rotation.y = -Math.PI / 2;
  side.position.set(20.3, 14, 5.4);
  side.receiveShadow = true;
  scene.add(side);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 30), mat(0x9a9b9e, 0.9));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(4, -4.4, 12.4);
  floor.receiveShadow = true;
  scene.add(floor);

  // mobile lungo tutto lo scaffale, profondo 3 unità come nella foto: da x = -10.5 a x = 19.5, da z = -2.6 a z = 0.4.
  // Il piano è una lastra a sé, appena più sporgente: sotto resta una sottile fuga d'ombra che lo stacca dalle ante.
  const cabinet = new THREE.Group();
  cabinet.position.set(4.5, -2.2, -1.1);
  cabinet.name = 'mobile';
  scene.add(cabinet);
  const body = shadowed(new THREE.Mesh(new RoundedBoxGeometry(29.9, 4.18, 2.94, 4, 0.06), mat(PALETTE.cabinet, 0.4)), false);
  body.position.set(0, -0.11, -0.03);
  const top = shadowed(new THREE.Mesh(new RoundedBoxGeometry(30, 0.2, 3.0, 3, 0.05), mat(PALETTE.cabinet, 0.4)), false);
  top.position.y = 2.1;
  const gap = new THREE.Mesh(new THREE.BoxGeometry(29.8, 0.035, 0.02), mat(0x8e9093, 0.7));
  gap.position.set(0, 1.985, 1.44);
  cabinet.add(body, top, gap);
  // fughe delle ante (fessure scure) e pomelli tondi in metallo (coordinate x del mondo, misurate sulla foto)
  const seam = mat(0x9a9c9f, 0.7);
  for (const x of CABINET.seams) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.035, 4.0, 0.02), seam);
    s.position.set(x - 4.5, -0.15, 1.445);
    cabinet.add(s);
  }
  const knobMat = mat(0xe2e4e6, 0.25, { metalness: 0.6 });
  const knobGeo = new THREE.CylinderGeometry(0.17, 0.15, 0.12, 28);
  const stemGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16);
  for (const x of CABINET.knobs) {
    const k = new THREE.Group();
    const cap = new THREE.Mesh(knobGeo, knobMat);
    cap.position.y = 0.1;
    k.add(new THREE.Mesh(stemGeo, knobMat), cap);
    shadowed(k);
    k.rotation.x = Math.PI / 2;
    k.position.set(x - 4.5, 1.3, 1.48);
    cabinet.add(k);
  }

  // profilo del bicchiere di plastica: tronco di cono con tre nervature e il bordo arrotolato
  const cupProfile = (height: number) => {
    const pts: THREE.Vector2[] = [];
    const r = (t: number) => CUP.bottom + (CUP.top - CUP.bottom) * t;
    const at = (t: number, dr = 0) => pts.push(new THREE.Vector2(r(t) + dr, t * height));
    at(0); at(0.015);
    for (const t of [0.2, 0.38, 0.56]) { at(t - 0.012); at(t, 0.016); at(t + 0.035, 0.016); at(t + 0.047); }
    at(0.86); at(0.9, 0.012); at(1, 0.012);
    return new THREE.LatheGeometry(pts, 56);
  };
  const plastic = (color: number, side: THREE.Side) =>
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2, side });
  const makeCup = (color: number, height = CUP.height) => {
    const g = new THREE.Group();
    const geo = cupProfile(height);
    // fuori colorato, dentro bianco come i bicchieri veri
    const outer = new THREE.Mesh(geo, plastic(color, THREE.FrontSide));
    const inner = new THREE.Mesh(geo, plastic(0xf7f3f1, THREE.BackSide));
    const lip = new THREE.Mesh(new THREE.TorusGeometry(CUP.top + 0.012, 0.034, 10, 56), plastic(0xffffff, THREE.FrontSide));
    lip.rotation.x = Math.PI / 2;
    lip.position.y = height;
    const base = new THREE.Mesh(new THREE.CircleGeometry(CUP.bottom, 32), plastic(color, THREE.DoubleSide));
    base.rotation.x = -Math.PI / 2;
    base.position.y = 0.002;
    g.add(outer, inner, lip, base);
    return shadowed(g);
  };

  // pila di bicchieri infilati uno nell'altro: il primo intero, degli altri si vede solo la fascia chiara del bordo.
  // Le fasce e i bordi arrotolati sono uniti in un'unica geometria (una sola chiamata di disegno per pila)
  const makeStack = (color: number, band: number, height: number, n: number, step: number, rim = 0xf6f4f4) => {
    const g = makeCup(color, height);
    const r = (t: number) => CUP.bottom + (CUP.top - CUP.bottom) * t;
    const t0 = 1 - step / height;
    const walls: THREE.BufferGeometry[] = [];
    const lips: THREE.BufferGeometry[] = [];
    for (let i = 1; i <= n; i++) {
      const y = height + (i - 1) * step;
      const bandGeo = new THREE.LatheGeometry([
        new THREE.Vector2(r(t0) - 0.004, 0), new THREE.Vector2(r(t0) + 0.004, step * 0.3),
        new THREE.Vector2(r(1) + 0.008, step * 0.85), new THREE.Vector2(r(1) + 0.012, step),
      ], 48);
      bandGeo.translate(0, y, 0);
      const lip = new THREE.TorusGeometry(CUP.top + 0.014, step * 0.36, 8, 48);
      lip.rotateX(Math.PI / 2);
      lip.translate(0, y + step, 0);
      walls.push(bandGeo);
      lips.push(lip);
    }
    // strisce alternate come nella foto: la fascia del colore del bicchiere e il bordo arrotolato chiaro
    g.add(shadowed(new THREE.Mesh(mergeGeometries(walls), plastic(band, THREE.DoubleSide))));
    g.add(shadowed(new THREE.Mesh(mergeGeometries(lips), plastic(rim, THREE.FrontSide))));
    return g;
  };

  /* Pila di bicchieri rossi in piedi (cliccandola si gioca), con una pallina in cima */
  const RED_STACK = { height: 1.25, n: 10, step: 0.1 };
  const stack = makeStack(PALETTE.red, 0xd9706c, RED_STACK.height, RED_STACK.n, RED_STACK.step);
  stack.position.set(-2.89, 0, -1.84);
  stack.name = 'pila';
  pickable(stack, 'beerpong');
  scene.add(stack);
  const stackTop = RED_STACK.height + RED_STACK.n * RED_STACK.step;
  anchor(stack, 'beerpong', 0, stackTop + 0.3, 0);
  anchor(stack, 'zone:gioco', -0.1, stackTop + 0.6, 0);

  /* Pila di bicchieri blu sdraiata, con l'apertura verso destra e le palline che escono */
  const blue = makeStack(PALETTE.blue, 0x2f4fc0, 1.25, 10, 0.085, 0xeef0f6);
  // inclinata quanto basta perché il fianco del primo bicchiere appoggi sul piano
  blue.rotation.set(0, -0.5, -Math.PI / 2 + 0.088);
  blue.position.set(-3.4, 0.34, -1.0);
  blue.scale.setScalar(1.05);
  blue.name = 'blu';
  scene.add(blue);
  const balls = new THREE.Group();
  balls.name = 'palline';
  scene.add(balls);
  const ballMat = mat(PALETTE.orange, 0.62); // le palline da ping pong sono opache
  const ballGeo = new THREE.SphereGeometry(0.2, 24, 16);
  [
    [-1.0, 0.2, -0.12], [-0.62, 0.2, -0.28], [-0.92, 0.2, -0.52], [-1.28, 0.2, -0.46],
    [-0.56, 0.2, 0.1], [-0.78, 0.2, -0.8], [-1.16, 0.2, -0.86],
    [-0.83, 0.52, -0.33], // appoggiata sulle altre
    [-1.62, 0.29, -0.03], // rimasta dentro l'apertura della pila blu
    [-2.89, stackTop - 0.28, -1.84], // dentro il bicchiere in cima alla pila rossa
  ].forEach(([x, y, z]) => {
    const b = shadowed(new THREE.Mesh(ballGeo, ballMat));
    b.position.set(x, y, z);
    pickable(b, 'beerpong');
    balls.add(b);
  });

  /* Scatola della pizza appoggiata alla parete */
  const boxMats = [mat(0xe9e5dc, 0.9), mat(0xe9e5dc, 0.9), mat(0xf1eee8, 0.9), mat(0xe2ddd3, 0.9),
    new THREE.MeshStandardMaterial({ map: pizzaBoxTexture(), roughness: 0.85 }), mat(0xf2f2f2, 0.8)];
  const pizza = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 0.42), boxMats));
  // il foglio attaccato con due pezzi di scotch, leggermente storto
  const note = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.38), new THREE.MeshStandardMaterial({ map: noteTexture(), roughness: 0.9 }));
  note.position.set(-0.05, 0.72, 0.216);
  note.rotation.z = 0.07;
  note.castShadow = true;
  pizza.add(note);
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xe8e0c4, roughness: 0.35, transparent: true, opacity: 0.85 });
  for (const sx of [-1, 1]) {
    const tape = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.16), tapeMat);
    tape.position.set(sx * 0.9, 0.62, 0.004);
    tape.rotation.z = sx * 0.5;
    note.add(tape);
  }
  pizza.position.set(-4.9, 1.84, -1.1);
  pizza.scale.setScalar(1.15);
  pizza.rotation.set(-0.05, 0.95, 0, 'YXZ'); // quasi di fianco, appoggiata alla parete col lato destro (come in foto)
  pizza.name = 'pizza';
  pickable(pizza, 'pizza');
  scene.add(pizza);
  anchor(pizza, 'pizza', 0, 1.32, 0.3);

  /* Semaforo */
  const tl = new THREE.Group();
  const yellow = new THREE.MeshPhysicalMaterial({ color: PALETTE.yellow, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.3 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.66, 0.24, 40), yellow);
  base.position.y = 0.12;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.7, 16), yellow);
  pole.position.y = 1.05;
  const housing = new THREE.Mesh(new RoundedBoxGeometry(1.05, 2.5, 0.85, 5, 0.12), yellow);
  housing.position.y = 3.1;
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 20), yellow);
  knob.position.y = 4.42;
  tl.add(base, pole, housing, knob);

  const lenses = {} as Record<LightId, THREE.MeshStandardMaterial>;
  const lensDefs: [LightId, string, string[], number][] = [
    ['red', '#b3261e', ['NOT', 'TODAY'], 3.88],
    ['yellow', '#c98a00', ['I DARE', 'YOU'], 3.1],
    ['green', '#1f7a3f', ["LET'S", 'TALK'], 2.32],
  ];
  const visorGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.38, 32, 1, true, Math.PI / 2, Math.PI);
  for (const [id, color, text, y] of lensDefs) {
    const m = new THREE.MeshStandardMaterial({
      map: lensTexture(color, text), roughness: 0.12, metalness: 0.1,
      emissive: new THREE.Color(color), emissiveIntensity: 0, emissiveMap: null,
    });
    lenses[id] = m;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 40), [mat(0x222222), m, mat(0x222222)]);
    lens.rotation.x = Math.PI / 2;
    lens.rotation.y = Math.PI / 2; // la scritta dritta verso la camera
    lens.position.set(0, y, 0.43);
    const visor = new THREE.Mesh(visorGeo, mat(PALETTE.yellow, 0.35, { side: THREE.DoubleSide }));
    visor.rotation.x = Math.PI / 2;
    visor.position.set(0, y + 0.02, 0.6);
    tl.add(lens, visor);
    // "orecchie" laterali tipiche del semaforo giocattolo
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.3, 24, 1, true, 0, Math.PI), mat(PALETTE.yellow, 0.35, { side: THREE.DoubleSide }));
      ear.rotation.set(0, 0, (side * Math.PI) / 2);
      ear.position.set(side * 0.66, y, 0.1);
      tl.add(ear);
    }
    pickable(lens, `light-${id}`);
    anchor(tl, `light-${id}`, 0.38, y, 0.5);
    // variante a sinistra del semaforo, per gli schermi stretti
    anchor(tl, `light-${id}:left`, -0.75, y, 0.3);
  }
  shadowed(tl);
  tl.position.set(-0.94, 0, -2.3);
  tl.scale.setScalar(0.85);
  tl.rotation.y = -0.12;
  scene.add(tl);
  tl.name = 'semaforo';

  /* Lavagna settimanale */
  const wb = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.3, 0.14), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.75 }));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.0), new THREE.MeshPhysicalMaterial({ map: whiteboardTexture(), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }));
  board.position.z = 0.075;
  // pennarello bianco col tappo nero, appoggiato sulla cornice in alto a destra
  const marker = new THREE.Group();
  const penBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.7, 16), mat(0xf2f2f0, 0.35));
  const penCap = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.24, 16), mat(0x151515, 0.35));
  penCap.position.y = 0.46;
  const penTip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.08, 12), mat(0x151515, 0.5));
  penTip.position.y = -0.39;
  penTip.rotation.x = Math.PI;
  marker.add(penBody, penCap, penTip);
  marker.rotation.z = -Math.PI / 2;
  marker.position.set(0.55, 1.71, 0.02);
  wb.add(frame, board, marker);
  shadowed(wb);
  wb.position.set(1.66, 1.62 * 1.22, -2.36);
  wb.scale.setScalar(1.22);
  wb.rotation.set(-0.1, -0.08, 0);
  wb.name = 'lavagna';
  pickable(wb, 'lavagna');
  scene.add(wb);
  anchor(wb, 'lavagna', 0, 1.38, 0.25);
  anchor(wb, 'zone:processo', 0.9, 1.8, 0.2);

  /* Quaderno */
  const nbMats = [mat(0xeeeeee), mat(0xeeeeee), new THREE.MeshStandardMaterial({ map: notebookTexture(), roughness: 0.6 }), mat(PALETTE.navy), mat(0xeeeeee), mat(0xeeeeee)];
  const notebook = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 2.3), nbMats));
  notebook.rotation.y = -0.28;
  notebook.position.set(1.91, 0.08, -1.12);
  notebook.name = 'quaderno';
  pickable(notebook, 'quaderno');
  scene.add(notebook);
  anchor(notebook, 'quaderno', 0, 0.22, 0);

  /* Elementi del gioco: bicchieri del triangolo, pallina, mirino */
  const gameCups: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const c = makeCup(PALETTE.red);
    c.visible = false;
    scene.add(c);
    gameCups.push(c);
  }
  const ball = shadowed(new THREE.Mesh(ballGeo, ballMat));
  ball.visible = false;
  scene.add(ball);
  const aimDots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.45 }), 10);
  aimDots.visible = false;
  scene.add(aimDots);

  const props = buildProps({ scene, mat, shadowed, pickable, anchor });

  return { scene, sun, glow, pickables, anchors, lenses, stack, gameCups, ball, aimDots, makeCup, props };
}
