// La scrivania Dexin in 3D stilizzata. Qui: struttura, luci e zona "Gioco & contatti";
// gli altri oggetti sono in props.ts.
// Tutto è costruito con forme semplici e texture disegnate nel codice: nessun modello da scaricare.
// Unità arbitrarie: il piano della scrivania è a y = 0, la parete a z = -2.6, il bordo davanti a z = +3.8.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildProps, type Props } from './props';
import { buildDeskExtras, type Mood } from './desk';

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
  /** lampada: sera calda ↔ ufficio di giorno */
  mood: Mood;
}

export const CUP = { top: 0.42, bottom: 0.31, height: 1.1 };

/** fughe delle ante e pomelli del mobile (x nel mondo) */
// misurate sulla foto IMG_6041 (vedi calibrazione in main.ts)
/** altezza del mobile (il piano resta a y = 0, il pavimento scende) e quota del pavimento */
export const CAB_H = 6.5; // ≈ 72 cm: 1 unità ≈ 11 cm (un bicchiere è alto 1,1)
const FLOOR_Y = -0.22 - CAB_H;
/** piano della scrivania: dalla parete (z = -2,6) al bordo davanti, ≈70 cm di profondità */
const DESK_FRONT = 3.8;
const DESK_D = DESK_FRONT + 2.6;
const DESK_Z = (DESK_FRONT - 2.6) / 2;
/** bordi sinistro e destro della scrivania (x nel mondo): ≈2,7 m, i due bordi stanno nell'inquadratura */
/** mensola a parete sopra la lampada: ci stanno i libri (centro x, quota y del piano, larghezza, profondità) */
export const SHELF = { x: 7.7, y: 4.3, w: 3.2, d: 1.4 };
export const DESK_X0 = -4.6, DESK_X1 = 13.4; // 18 unità ≈ 2 m (prima 25, troppo lunga: sembrava una banchina)

/** quanto il bicchiere blu rovesciato (e le sue palline) è stato spostato verso il bordo della scrivania */
const FWD = 1.1;

export const CABINET = { seams: [-6.2, 0.35, 6.97, 13.4], knobs: [-0.25, 0.95, 12.8, 14.0], front: 0.4 };

export const PALETTE = {
  wall: 0xdad7d1, // grigio caldo da ufficio, non azzurrino
  cabinet: 0xf5f3ee, // bianco leggermente caldo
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

/** parquet di rovere chiaro: assi posate a correre, sfalsate, con venature e fughe sottili (una piastrella ripetibile) */
function parquetTexture() {
  const S = 1024, rows = 16, rh = S / rows, len = 512; // 16 file di assi, ognuna lunga mezza piastrella
  const tex = canvasTexture(S, S, (c) => {
    c.fillStyle = '#34261b'; c.fillRect(0, 0, S, S);
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const off = (r * 211 + (r % 3) * 97) % len;
      for (let x = off - len; x < S; x += len) {
        const l = 23 + Math.random() * 5 - (r % 2) * 1.2;
        c.fillStyle = `hsl(${24 + Math.random() * 6}, ${30 + Math.random() * 8}%, ${l}%)`;
        c.fillRect(x, y, len, rh);
        // venature lungo l'asse
        for (let k = 0; k < 7; k++) {
          c.fillStyle = Math.random() < 0.5 ? `rgba(0, 0, 0, ${0.08 + Math.random() * 0.08})` : `rgba(190, 135, 85, ${0.04 + Math.random() * 0.05})`;
          c.fillRect(x + Math.random() * len * 0.3, y + 4 + Math.random() * (rh - 8), len * (0.3 + Math.random() * 0.6), 1);
        }
        c.fillStyle = 'rgba(10, 5, 2, 0.55)'; c.fillRect(x, y, 2, rh); // fuga corta
      }
      c.fillStyle = 'rgba(10, 5, 2, 0.55)'; c.fillRect(0, y, S, 2); // fuga lunga
    }
  }, 5);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(11.25, 3.75); // piastrella da 8 unità su un pavimento 90 × 30
  return tex;
}

/** parete con luce dall'alto: leggermente più chiara in alto, più scura in basso, e (solo parete principale) morbide chiazze di luce dei faretti a soffitto */
function wallTexture(pools: boolean) {
  const W = 1024, H = 512;
  return canvasTexture(W, H, (c) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#e4e1db'); g.addColorStop(0.4, '#dad7d1'); g.addColorStop(1, '#d2cec7');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (pools) {
      for (let x = 70; x < W; x += 146) {
        c.save(); c.translate(x, 150); c.scale(1, 1.9);
        const r = c.createRadialGradient(0, 0, 0, 0, 0, 62);
        r.addColorStop(0, 'rgba(255,251,242,0.16)'); r.addColorStop(1, 'rgba(255,251,242,0)');
        c.fillStyle = r; c.beginPath(); c.arc(0, 0, 62, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
  }, 0);
}

/** ciò che si intravede oltre la vetrata: un altro ufficio, disegnato in piccolo e sfocato dal filtro della GPU (scrivanie, sedie, una pianta, faretti) */
function officeBeyondTexture() {
  const W = 160, H = 240; // piano 20 × 30 unità: 8 pixel per unità; il pavimento è in basso
  const tex = canvasTexture(W, H, (c) => {
    c.fillStyle = '#e2e6e4'; c.fillRect(0, 0, W, 130); // parete di fondo
    const ceil = c.createLinearGradient(0, 0, 0, 40);
    ceil.addColorStop(0, '#f2f3f1'); ceil.addColorStop(1, '#e2e6e4');
    c.fillStyle = ceil; c.fillRect(0, 0, W, 40);
    c.fillStyle = '#fffdf6'; // faretti a soffitto
    for (let x = 90; x < W; x += 28) c.fillRect(x, 8, 14, 3);
    const fl = c.createLinearGradient(0, 130, 0, H);
    fl.addColorStop(0, '#cbc4b8'); fl.addColorStop(1, '#bdb5a8');
    c.fillStyle = fl; c.fillRect(0, 130, W, H - 130); // pavimento
    c.fillStyle = 'rgba(150,160,165,0.55)'; c.fillRect(100, 92, 26, 36); // armadio / porta in fondo
    for (const x of [78, 124]) { // due scrivanie con monitor e sedia
      c.fillStyle = 'rgba(120,128,132,0.7)'; c.fillRect(x, 142, 36, 4); c.fillRect(x + 2, 146, 3, 22); c.fillRect(x + 31, 146, 3, 22);
      c.fillStyle = 'rgba(70,76,82,0.75)'; c.fillRect(x + 12, 128, 14, 11);
      c.fillStyle = 'rgba(95,102,108,0.7)'; c.beginPath(); c.arc(x + 18, 160, 8, 0, Math.PI * 2); c.fill(); c.fillRect(x + 16, 168, 4, 14);
    }
    c.fillStyle = 'rgba(160,152,142,0.7)'; c.fillRect(147, 158, 8, 10); // pianta in vaso
    c.fillStyle = 'rgba(88,128,92,0.8)';
    for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(151 + (i - 2.5) * 2.5, 142 - (i % 3) * 3, 3, 10, (i - 2.5) * 0.25, 0, Math.PI * 2); c.fill(); }
    // riflesso diagonale del vetro
    const sh = c.createLinearGradient(0, 0, W, H * 0.6);
    sh.addColorStop(0.35, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.14)'); sh.addColorStop(0.65, 'rgba(255,255,255,0)');
    c.fillStyle = sh; c.fillRect(0, 0, W, H);
  }, 0);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

/* ---------- Costruzione della scena ---------- */

export function buildScene(): SceneParts {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.wall);

  const mat = (color: number, roughness = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  const shadowed = <T extends THREE.Object3D>(o: T, cast = true) => {
    o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = cast; m.receiveShadow = !m.userData.noReceive; } });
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
  const windowLight = new THREE.SpotLight(0xfdf6ec, 110, 0, 1.35, 1, 1.4); // cono larghissimo: nessun bordo visibile
  windowLight.position.set(23, 6.5, -0.6);
  windowLight.target.position.set(8, 2.5, -1.8);
  scene.add(windowLight, windowLight.target);
  // la luce ambiente ora arriva soprattutto dalla mappa d'ambiente (main.ts); l'emisferica resta come riempimento
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd8d3cb, 0.25);
  scene.add(hemi);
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
  const fill = new THREE.SpotLight(0xfffaf2, 260, 0, 0.75, 1, 1.6);
  fill.position.set(3, 18, 3);
  fill.target.position.set(4, 2, -2.6);
  scene.add(fill, fill.target);
  // luce colorata che "esce" dalla lente accesa del semaforo
  const glow = new THREE.PointLight(0xffffff, 0, 5, 2);
  scene.add(glow);

  /* Parete e mobile */
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 44), mat(0xffffff, 0.95, { map: wallTexture(true) }));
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
  strip(-5.95, 0.4, 0xb9b8b3);
  strip(-6.17, 0.06, 0x45433f, -2.54);
  strip(14.9, 0.8, 0x706e6a);
  strip(14.52, 0.05, 0x43413d, -2.52);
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
  const side = new THREE.Mesh(new THREE.PlaneGeometry(16, 44), mat(0xffffff, 0.95, { map: wallTexture(false) }));
  side.rotation.y = -Math.PI / 2;
  side.position.set(20.3, 14, 5.4);
  side.receiveShadow = true;
  scene.add(side);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 30), mat(0xffffff, 0.42, { map: parquetTexture() }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(4, FLOOR_Y, 12.4);
  floor.receiveShadow = true;
  scene.add(floor);

  /* Vetrata a sinistra: oltre il vetro si intravede un altro ufficio; sotto un profilo scuro, come nei divisori da ufficio */
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(20, 30), mat(0xffffff, 0.3, { map: officeBeyondTexture() }));
  glass.position.set(-16.2, FLOOR_Y + 15, -2.575);
  glass.receiveShadow = true;
  scene.add(glass);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(20, 0.3, 0.1), mat(0x45433f, 0.5, { metalness: 0.2 }));
  rail.position.set(-16.2, FLOOR_Y + 0.15, -2.55);
  scene.add(rail);
  /* Battiscopa bianco dove la parete incontra il pavimento: sulla parete di fondo (dopo la vetrata) e sulla parete a destra */
  const skirtMat = mat(0xf3f1ec, 0.5);
  const skirtBack = new THREE.Mesh(new THREE.BoxGeometry(55, 0.4, 0.08), skirtMat);
  skirtBack.position.set(21.4, FLOOR_Y + 0.2, -2.56);
  const skirtSide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 16), skirtMat);
  skirtSide.position.set(20.26, FLOOR_Y + 0.2, 5.4);
  skirtBack.receiveShadow = skirtSide.receiveShadow = true;
  scene.add(skirtBack, skirtSide);

  // Scrivania di Dexin: un lungo piano bianco (da x = -10.5 a x = 19.5, da z = -2.6 a z = 0.4, a quota 0) su gambe in legno chiaro,
  // con una cassettiera bianca a destra e un pannello sul retro. Il piano è rimasto dov'era: camera, zone e beer pong non cambiano.
  const desk = new THREE.Group();
  desk.name = 'scrivania';
  scene.add(desk);
  let white: THREE.MeshStandardMaterial; // cassettiera in noce (assegnata dopo aver disegnato la venatura)
  // piano in noce scuro opaco: venatura lunga e un bordo che si vede (per tornare al rovere chiaro: base '#d8c9ae', linee rgba(112,92,68), oak 0xcbbba0)
  const grain = canvasTexture(512, 256, (c) => {
    c.fillStyle = '#5a3d2b'; c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 110; i++) {
      const y0 = Math.random() * 256, amp = 1 + Math.random() * 4, k = 1 + Math.floor(Math.random() * 3), ph = Math.random() * 6.28;
      c.strokeStyle = Math.random() < 0.75 ? `rgba(28,16,9,${0.10 + Math.random() * 0.16})` : `rgba(170,120,80,${0.06 + Math.random() * 0.10})`;
      c.lineWidth = 0.6 + Math.random() * 1.8;
      c.beginPath();
      for (let x = 0; x <= 512; x += 8) { const y = y0 + amp * Math.sin(ph + (x / 512) * k * 2 * Math.PI); x ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
    }
  }, 0);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(3, 1);
  const topMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: grain, roughness: 0.5 });
  // stesso noce del piano (stessa texture e stessa lucentezza) per fascia, pannello e cassettiera: prima erano tinte unite e stonavano
  const walnut = (rx: number, ry: number) => {
    const m = topMat.clone();
    m.map = grain.clone();
    m.map.repeat.set(rx, ry);
    m.map.needsUpdate = true;
    return m;
  };
  const oak = walnut(3, 0.2);
  white = walnut(0.6, 1);
  // la scrivania va da x = DESK_X0 a x = DESK_X1: i due bordi stanno dentro l'inquadratura, così si legge come una scrivania e non come un banco
  const dw = DESK_X1 - DESK_X0, dc = (DESK_X0 + DESK_X1) / 2;
  const top = shadowed(new THREE.Mesh(new RoundedBoxGeometry(dw, 0.28, DESK_D, 4, 0.1), topMat), false);
  top.position.set(dc, -0.14, DESK_Z);
  const apron = shadowed(new THREE.Mesh(new THREE.BoxGeometry(dw - 0.4, 0.4, 0.08), oak), false);
  apron.position.set(dc, -0.46, DESK_FRONT - 0.12);
  const panel = shadowed(new THREE.Mesh(new THREE.BoxGeometry(dw - 0.4, 2.6, 0.06), oak), false);
  panel.position.set(dc, -1.55, -2.42);
  desk.add(top, apron, panel);
  // mensola a parete in noce, con due staffe nere
  const shelf = shadowed(new THREE.Mesh(new RoundedBoxGeometry(SHELF.w, 0.14, SHELF.d, 3, 0.04), oak), false);
  shelf.position.set(SHELF.x, SHELF.y, -2.6 + SHELF.d / 2);
  desk.add(shelf);
  for (const dx of [-1.1, 1.1]) {
    const br = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, SHELF.d - 0.2), mat(0x2d2e31, 0.4, { metalness: 0.5 })), false);
    br.position.set(SHELF.x + dx, SHELF.y - 0.35, -2.6 + (SHELF.d - 0.2) / 2 + 0.05);
    desk.add(br);
  }
  // gambe: tubi sottili grigio chiaro, un po' rastremati, a coppie (davanti e dietro), con piastra sotto il piano, puntale e traversa
  const legH = -0.28 - FLOOR_Y;
  const legGeo = new THREE.CylinderGeometry(0.2, 0.15, legH, 20);
  const wood = mat(0x2d2e31, 0.4, { metalness: 0.5 }); // gambe in acciaio grafite
  const metal = mat(0x4a4b4e, 0.4, { metalness: 0.6 });
  const plateGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.07, 24);
  const capGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.09, 16);
  for (const x of [DESK_X0 + 0.9]) { // solo le gambe a sinistra: a destra regge la cassettiera (via il paio centrale, 2/12)
    for (const z of [DESK_FRONT - 0.7, -2.0]) {
      const leg = shadowed(new THREE.Mesh(legGeo, wood), false);
      leg.position.set(x, FLOOR_Y + legH / 2, z);
      const plate = shadowed(new THREE.Mesh(plateGeo, metal), false);
      plate.position.set(x, -0.315, z);
      const cap = shadowed(new THREE.Mesh(capGeo, metal), false);
      cap.position.set(x, FLOOR_Y + 0.045, z);
      desk.add(leg, plate, cap);
    }
    const rail = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, DESK_FRONT - 0.7 + 2.0), wood), false);
    rail.position.set(x, FLOOR_Y + 1.6, (DESK_FRONT - 0.7 - 2.0) / 2);
    desk.add(rail);
  }
  // cassettiera bianca a destra, a terra, con quattro cassetti, maniglie a barra e una fuga d'ombra sotto il piano
  const ph = -0.3 - FLOOR_Y;
  const px = DESK_X1 - 2.1;
  const ped = shadowed(new THREE.Mesh(new RoundedBoxGeometry(4.2, ph, 5.6, 3, 0.05), white), false);
  ped.position.set(px, FLOOR_Y + ph / 2, 0.4); // fronte a z = 3,2: allineato alle gambe (prima 2,4, troppo indietro)
  desk.add(ped);
  const seam = mat(0x9a9c9f, 0.7);
  const handleMat = mat(0xe2e4e6, 0.25, { metalness: 0.6 });
  const gap = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.05, 5.5), mat(0x2b2b2d, 0.8));
  gap.position.set(px, -0.275, 0.4);
  desk.add(gap);
  const dh = (ph - 0.3) / 4;
  for (let n = 0; n < 4; n++) {
    const yc = -0.3 - 0.15 - dh * (n + 0.5);
    if (n > 0) {
      const sm = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.03, 0.02), seam);
      sm.position.set(px, yc + dh / 2, 3.205);
      desk.add(sm);
    }
    const handle = shadowed(new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.1, 0.1, 2, 0.04), handleMat));
    handle.position.set(px, yc + dh * 0.25, 3.25);
    desk.add(handle);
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
  blue.position.set(-3.4, 0.34, -1.0 + FWD);
  blue.scale.setScalar(1.05);
  blue.name = 'blu';
  scene.add(blue);
  const balls = new THREE.Group();
  balls.name = 'palline';
  // le palline stanno accanto al bicchiere blu e lo seguono in avanti; l'ultima resta nella pila rossa
  const FWD_BALLS = 9;
  scene.add(balls);
  const ballMat = mat(PALETTE.orange, 0.62); // le palline da ping pong sono opache
  const ballGeo = new THREE.SphereGeometry(0.2, 24, 16);
  [
    [-1.0, 0.2, -0.12], [-0.62, 0.2, -0.28], [-0.92, 0.2, -0.52], [-1.28, 0.2, -0.46],
    [-0.56, 0.2, 0.1], [-0.78, 0.2, -0.8], [-1.16, 0.2, -0.86],
    [-0.83, 0.52, -0.33], // appoggiata sulle altre
    [-1.62, 0.29, -0.03], // rimasta dentro l'apertura della pila blu
    [-2.89, stackTop - 0.28, -1.84], // dentro il bicchiere in cima alla pila rossa
  ].forEach(([x, y, z], i) => {
    const b = shadowed(new THREE.Mesh(ballGeo, ballMat));
    b.position.set(x, y, i < FWD_BALLS ? z + FWD : z);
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
  pizza.position.set(-3.8, 1.36, 0.9); // appoggiata alla parete, sul bordo sinistro della scrivania
  pizza.scale.setScalar(0.85); // ~35 cm, come una scatola da pizza vera da 33-40
  pizza.rotation.set(-0.05, 0.95, 0, 'YXZ'); // quasi di fianco, appoggiata alla parete col lato destro (come in foto)
  pizza.name = 'pizza';
  pickable(pizza, 'pizza');
  scene.add(pizza);
  anchor(pizza, 'pizza', 0, 1.32, 0.3);

  /* Semaforo */
  const tl = new THREE.Group();
  const yellow = new THREE.MeshPhysicalMaterial({ color: PALETTE.yellow, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.3 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.42, 40), yellow);
  base.position.y = 0.21;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 16), yellow);
  pole.position.y = 1.15;
  const housing = new THREE.Mesh(new RoundedBoxGeometry(0.98, 2.5, 0.98, 5, 0.1), yellow);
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
  const visorGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.26, 32, 1, true, Math.PI / 2, Math.PI);
  const lensGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.06, 40);
  const visorMat = mat(PALETTE.yellow, 0.35, { side: THREE.DoubleSide });
  const rim = mat(0x222222);
  for (const [id, color, text, y] of lensDefs) {
    const m = new THREE.MeshStandardMaterial({
      map: lensTexture(color, text), roughness: 0.12, metalness: 0.1,
      emissive: new THREE.Color(color), emissiveIntensity: 0, emissiveMap: null,
    });
    lenses[id] = m;
    // come nella foto: lenti con visiera su due facce del corpo (davanti e a sinistra)
    for (const face of [0, 1]) {
      const g = new THREE.Group();
      g.rotation.y = -face * Math.PI / 2;
      const lens = new THREE.Mesh(lensGeo, [rim, m, rim]);
      lens.rotation.set(Math.PI / 2, Math.PI / 2, 0); // la scritta dritta verso la camera
      lens.position.set(0, y, 0.48);
      const visor = new THREE.Mesh(visorGeo, visorMat);
      visor.rotation.x = Math.PI / 2;
      visor.position.set(0, y + 0.02, 0.6);
      g.add(lens, visor);
      tl.add(g);
      if (!face) pickable(lens, `light-${id}`);
    }
    anchor(tl, `light-${id}`, 0.38, y, 0.5);
    // variante a sinistra del semaforo, per gli schermi stretti
    anchor(tl, `light-${id}:left`, -0.75, y, 0.3);
  }
  shadowed(tl);
  tl.position.set(-0.94, 0, -0.7); // staccato dalla parete: prima la penetrava di circa 0,4
  tl.scale.setScalar(0.6);
  tl.rotation.y = 0.5; // girato di tre quarti: si vedono due facce, come in foto
  scene.add(tl);
  tl.name = 'semaforo';

  /* Lavagna settimanale */
  const wb = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.3, 0.14), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.75 }));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.0), new THREE.MeshPhysicalMaterial({ map: whiteboardTexture(), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }));
  board.position.z = 0.075;
  // pennarello bianco col tappo nero, poggiato sul ripiano
  const marker = new THREE.Group();
  const penBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.7, 16), mat(0xf2f2f0, 0.35));
  const penCap = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.24, 16), mat(0x151515, 0.35));
  penCap.position.y = 0.46;
  const penTip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.08, 12), mat(0x151515, 0.5));
  penTip.position.y = -0.39;
  penTip.rotation.x = Math.PI;
  marker.add(penBody, penCap, penTip);
  marker.rotation.z = -Math.PI / 2;
  marker.position.set(0.55, -1.59, 0.12); // poggiato sul ripiano sotto la lavagna
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.3), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.75 }));
  ledge.position.set(0, -1.69, 0.12);
  wb.add(frame, board, ledge, marker);
  shadowed(wb);
  wb.position.set(1.7, 4.0, -2.5); // appesa alla parete (il retro tocca il muro a z = -2.6)
  wb.scale.setScalar(1.22);
  wb.name = 'lavagna';
  pickable(wb, 'lavagna');
  scene.add(wb);
  anchor(wb, 'lavagna', 0, 1.38, 0.25);
  anchor(wb, 'zone:processo', 0.9, 1.8, 0.2);

  /* Quaderno */
  const nbMats = [mat(0xeeeeee), mat(0xeeeeee), new THREE.MeshStandardMaterial({ map: notebookTexture(), roughness: 0.6 }), mat(PALETTE.navy), mat(0xeeeeee), mat(0xeeeeee)];
  const notebook = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 2.3), nbMats));
  notebook.rotation.y = -0.5; // un po' di traverso, lasciato lì sulla scrivania
  notebook.position.set(3.4, 0.08, 2.75); // davanti al MacBook, solo decorativo
  notebook.scale.setScalar(0.8);
  notebook.name = 'quaderno';
  scene.add(notebook);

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
  const mood = buildDeskExtras({ scene, mat, shadowed, pickable, anchor }, { window: windowLight, hemi, sun, fill }, props);
  mood.apply();

  return { scene, sun, glow, pickables, anchors, lenses, stack, gameCups, ball, aimDots, makeCup, props, mood };
}
