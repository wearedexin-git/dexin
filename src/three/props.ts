// Gli altri oggetti dello scaffale: poster, mano verde, visore, sottobicchiere,
// divano con i personaggi, omino rosso, libri e alieno gonfiabile.
// Stessa regola del resto della scena: forme semplici + texture disegnate nel codice.
// I personaggi sono reinterpretazioni Dexin, non copie di marchi o personaggi esistenti.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTexture, HAND, SANS } from './scene';

type Mat = (color: number, roughness?: number, extra?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial;

export interface PropsCtx {
  scene: THREE.Scene;
  mat: Mat;
  shadowed: <T extends THREE.Object3D>(o: T, cast?: boolean) => T;
  pickable: (o: THREE.Object3D, id: string) => THREE.Object3D;
  anchor: (parent: THREE.Object3D, id: string, x: number, y: number, z: number) => void;
}

export interface Props {
  /** teste dei personaggi sul divano, montate "su molla" */
  heads: Record<string, THREE.Object3D>;
  books: THREE.Mesh[];
  coaster: THREE.Object3D;
  hand: THREE.Object3D;
  alien: THREE.Object3D;
  omino: THREE.Object3D;
  headset: THREE.Object3D;
  /** punto in cui la camera "entra" nel visore (calcolato dalla posizione attuale del visore) */
  headsetEye: () => { pos: THREE.Vector3; look: THREE.Vector3 };
}

/* ---------- Texture ---------- */

function margaritaTexture() {
  return canvasTexture(800, 1040, (c) => {
    c.fillStyle = '#fbfbf7'; c.fillRect(0, 0, 800, 1040);
    c.fillStyle = '#b8dd4a'; c.fillRect(50, 170, 700, 820);
    c.fillStyle = '#7fb51c'; c.font = `900 100px Georgia, serif`; c.textAlign = 'center';
    c.fillText('MARGARITA', 400, 135, 700);
    // coppa stilizzata
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.beginPath(); c.moveTo(210, 330); c.quadraticCurveTo(400, 560, 590, 330); c.closePath(); c.fill();
    c.fillStyle = '#f4f1a0';
    c.beginPath(); c.moveTo(235, 345); c.quadraticCurveTo(400, 530, 565, 345); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(392, 440, 16, 260);
    c.beginPath(); c.ellipse(400, 710, 120, 22, 0, 0, Math.PI * 2); c.fill();
    // fetta di lime
    c.fillStyle = '#5e9e1a'; c.beginPath(); c.arc(230, 320, 78, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#d6ef7a'; c.beginPath(); c.arc(230, 320, 64, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#a8cf4a'; c.lineWidth = 5;
    for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(230, 320); c.lineTo(230 + Math.cos(i * 0.785) * 62, 320 + Math.sin(i * 0.785) * 62); c.stroke(); }
    c.fillStyle = '#2b3a12'; c.textAlign = 'left'; c.font = `700 40px Georgia, serif`;
    c.fillText('Ingredients', 100, 790);
    c.font = `30px Georgia, serif`;
    ['2 oz tequila blanco', '1/2 oz orange liqueur', '1 oz lime juice', 'salt on the rim'].forEach((l, i) => c.fillText(l, 100, 840 + i * 38));
  });
}

function macchiatoTexture() {
  return canvasTexture(800, 1040, (c) => {
    c.fillStyle = '#efe9d8'; c.fillRect(0, 0, 800, 1040);
    c.fillStyle = '#2a2420'; c.font = `900 92px ${SANS}`; c.textAlign = 'left';
    c.fillText('MACCHIATO', 50, 150, 560);
    c.font = `600 40px ${SANS}`; c.fillText('1980', 640, 150);
    c.fillStyle = '#d98a74'; c.fillRect(60, 200, 680, 680);
    // ombra diagonale e tazzina vista dall'alto
    c.fillStyle = '#b8453a';
    c.beginPath(); c.moveTo(60, 880); c.lineTo(60, 760); c.lineTo(360, 460); c.lineTo(520, 600); c.lineTo(240, 880); c.closePath(); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(440, 520, 150, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f2ece4'; c.beginPath(); c.arc(440, 520, 118, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#5a3a26'; c.beginPath(); c.arc(440, 520, 92, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c9a27a'; c.beginPath(); c.arc(470, 545, 40, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2a2420'; c.font = `24px ${SANS}`;
    ['Caffè macchiato is an espresso with a small', 'amount of milk, usually foamed.'].forEach((l, i) => c.fillText(l, 60, 940 + i * 32));
  });
}

function coasterTexture() {
  return canvasTexture(512, 512, (c) => {
    c.fillStyle = '#141414'; c.fillRect(0, 0, 512, 512);
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 3;
    for (let r = 120; r < 250; r += 12) { c.beginPath(); c.arc(256, 256, r, 0, Math.PI * 2); c.stroke(); }
    const stripes = ['#f4f0e4', '#f2c230', '#ee7d2a', '#d93a2a'];
    c.save(); c.beginPath(); c.arc(256, 256, 105, 0, Math.PI * 2); c.clip();
    stripes.forEach((col, i) => { c.fillStyle = col; c.fillRect(140, 150 + i * 55, 240, 55); });
    c.restore();
    c.fillStyle = '#c4281c'; c.font = `italic 900 46px ${HAND}`; c.textAlign = 'center';
    c.fillText('Hot Tracks', 256, 222);
    c.fillStyle = '#111'; c.font = `700 30px ${SANS}`; c.fillText('A', 320, 300);
    c.beginPath(); c.arc(256, 256, 8, 0, Math.PI * 2); c.fill();
  });
}

function plaqueTexture() {
  return canvasTexture(512, 128, (c) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 512, 128);
    c.fillStyle = '#111'; c.font = `700 74px ${HAND}`; c.textAlign = 'center';
    const letters = 'DEXIN'.split('');
    letters.forEach((l, i) => c.fillText(l, 70 + i * 93, 92));
    const dots = ['#e23a2e', '#f2c230', '#2346c8', '#e23a2e'];
    dots.forEach((d, i) => { c.fillStyle = d; c.beginPath(); c.arc(116 + i * 93, 70, 7, 0, Math.PI * 2); c.fill(); });
  }, 0); // targhetta del divano: invariata
}

const BOOKS: [string, string, string, string][] = [
  // [titolo, autore, colore copertina, colore testo]
  ['Interaction Design', 'Sharp · Rogers · Preece', '#f7f7f5', '#1a1a1a'],
  ['User eXperience Design', 'Hoepli', '#fbfbfb', '#1a1a1a'],
  ['Oltre il DESIGN THINKING', 'F. Brancale', '#1f2433', '#ffffff'],
  ['UX DESIGNER · manuale di sopravvivenza', 'M. di Pascale', '#9b1f2a', '#ffffff'],
  ["DON'T MAKE ME THINK", 'Steve Krug', '#f08a1c', '#ffffff'],
  ['AGGUATO CREATIVO', 'Matteo di Pascale', '#f4f1ea', '#1a1a1a'],
  ['LA CAFFETTIERA DEL MASOCHISTA', 'Donald Norman', '#f2c230', '#b3261e'],
  ['PENSIERI LENTI E VELOCI', 'Daniel Kahneman', '#d9343b', '#ffe1a8'],
  ['CROMORAMA', 'Riccardo Falcinelli', '#f6cc2a', '#1a1a1a'],
];

function spineTexture([title, author, bg, fg]: [string, string, string, string]) {
  return canvasTexture(1024, 112, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, 1024, 112);
    c.fillStyle = fg;
    c.font = `800 46px ${SANS}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(title, 40, 58, 680);
    c.font = `500 26px ${SANS}`; c.textAlign = 'right';
    c.fillText(author, 990, 58, 260);
  });
}

/* ---------- Oggetti ---------- */

export function buildProps({ scene, mat, shadowed, pickable, anchor }: PropsCtx): Props {
  const add = <T extends THREE.Object3D>(o: T, id?: string) => { shadowed(o); if (id) pickable(o, id); scene.add(o); return o; };

  /* Poster alla parete */
  // texture vera, raddrizzata dalla foto; finché non arriva (o se manca) resta quella disegnata
  const photoTexture = (url: string, fallback: THREE.Texture, mat: THREE.MeshStandardMaterial) => {
    new THREE.TextureLoader().load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      mat.map = t;
      mat.needsUpdate = true;
      fallback.dispose();
    });
  };
  const poster = (tex: THREE.Texture, x: number, y: number, id: string, photo: string, ratio: number) => {
    const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
    photoTexture(photo, tex, face);
    const frame = new THREE.Mesh(new RoundedBoxGeometry(5.2 * ratio, 5.2, 0.16, 3, 0.04), [
      mat(0xffffff, 0.6), mat(0xffffff, 0.6), mat(0xffffff, 0.6), mat(0xffffff, 0.6),
      face, mat(0xffffff, 0.6),
    ]);
    frame.position.set(x, y, -2.5);
    frame.name = id;
    add(frame, id);
    anchor(frame, id, -0.4, -2.85, 0.2); // sotto il poster
    return frame;
  };
  const margarita = poster(margaritaTexture(), -1.95, 7.93, 'poster-margarita', '/tex/poster-marg.avif', 0.84);
  anchor(margarita, 'zone:casestudy', 1.9, -2.2, 0.1);
  poster(macchiatoTexture(), 8.25, 6.57, 'poster-macchiato', '/tex/poster-macc.avif', 0.68);

  /* Mano verde stampata in 3D, low poly, su un supporto bianco curvo */
  const hand = new THREE.Group();
  const green = mat(0x3fd23a, 0.5, { flatShading: true });
  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.5, 7), green);
  forearm.position.y = 0.75;
  const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), green);
  fist.position.y = 1.6;
  fist.scale.set(1, 1.15, 0.85);
  const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.2), green);
  fingers.position.set(0.02, 1.9, 0.08);
  const handPivot = new THREE.Group(); // ruota intorno al polso per "salutare"
  handPivot.add(forearm, fist, fingers);
  handPivot.rotation.z = -0.25;
  const stand = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.09, 8, 24, Math.PI * 0.7), mat(0xf4f4f0, 0.5));
  stand.rotation.set(-Math.PI / 2, 0, Math.PI * 0.15);
  stand.position.y = 0.08;
  hand.add(stand, handPivot);
  hand.position.set(3.61, 0, -1.93);
  hand.scale.setScalar(0.8);
  hand.name = 'mano';
  add(hand, 'mano');

  /* Visore: pulito come un prodotto fotografato. Corpo bianco morbido, frontale in vetro nero lucido
     con cornice in alluminio, fascia in tessuto dietro */
  const headset = new THREE.Group();
  const shell = new THREE.Mesh(new RoundedBoxGeometry(2.3, 1.2, 1.05, 8, 0.48), mat(0xeeeeec, 0.5));
  shell.position.y = 0.65;
  // maschera a "pillola" orizzontale schiacciata: la forma vera degli occhiali di un visore
  const pill = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 8, 32);
  const frameRing = new THREE.Mesh(pill(0.42, 1.36), mat(0xc9ccd0, 0.25, { metalness: 0.9 }));
  frameRing.rotation.z = Math.PI / 2;
  frameRing.scale.set(1, 1, 0.3);
  frameRing.position.set(0, 0.74, 0.46);
  // vetro a maschera: basso e molto arrotondato, con riflessi forti
  const glass = new THREE.Mesh(pill(0.38, 1.34),
    new THREE.MeshPhysicalMaterial({ color: 0x0a0b0d, roughness: 0.04, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 3 }));
  glass.rotation.z = Math.PI / 2;
  glass.scale.set(1, 1, 0.34);
  glass.position.set(0, 0.74, 0.52);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.13, 12, 40, Math.PI),
    new THREE.MeshPhysicalMaterial({ color: 0xdcdcd8, roughness: 0.95, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff) }));
  strap.rotation.set(-Math.PI / 2, 0, 0);
  strap.position.set(0, 0.68, -0.35);
  strap.scale.set(1.05, 1.1, 1);
  headset.add(shell, frameRing, glass, strap);
  headset.position.set(5.8, 0, -1.95);
  headset.scale.setScalar(1.1);
  headset.rotation.y = 0.35; // di tre quarti, per mostrare il volume
  headset.name = 'visore';
  add(headset, 'visore');
  anchor(headset, 'visore', 1.1, 2.0, 0.4);
  anchor(headset, 'zone:tech', 0.8, 2.3, 0.2);
  const headsetEye = () => {
    headset.updateMatrixWorld(true);
    return {
      pos: new THREE.Vector3(0, 1.6, 1.25).applyMatrix4(headset.matrixWorld),
      look: new THREE.Vector3(0, 1.55, 0).applyMatrix4(headset.matrixWorld),
    };
  };

  /* Sottobicchiere a forma di vinile */
  const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 48), [
    mat(0x111111, 0.4), new THREE.MeshStandardMaterial({ map: coasterTexture(), roughness: 0.35 }), mat(0x111111, 0.4),
  ]);
  coaster.position.set(4.87, 0.03, -0.95);
  coaster.name = 'vinile';
  add(coaster, 'vinile');
  anchor(coaster, 'vinile', 0, 0.17, 0);

  /* Divano arancione con i personaggi Dexin */
  const sofa = new THREE.Group();
  const orange = mat(0xff8a1e, 0.55);
  const seat = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.5, 1.3, 4, 0.14), orange);
  seat.position.y = 0.35;
  const back = new THREE.Mesh(new RoundedBoxGeometry(3.4, 1.1, 0.4, 4, 0.14), orange);
  back.position.set(0, 0.95, -0.48);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.02), mat(0x5a3f2b, 0.6));
  trim.position.set(0, 0.22, 0.66);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.75, 1.3, 4, 0.14), orange);
    arm.position.set(side * 1.62, 0.48, 0);
    sofa.add(arm);
  }
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshStandardMaterial({ map: plaqueTexture(), roughness: 0.4 }));
  plaque.position.set(0, 0.36, 0.66);
  sofa.add(seat, back, trim, plaque);
  sofa.position.set(9.47, 0, -1.03);
  sofa.scale.setScalar(0.95);
  sofa.name = 'divano';
  add(sofa, 'divano');
  anchor(sofa, 'zone:team', 0.4, 2.6, 0.1);

  // tre personaggi: due "chibi" e la pianta dello studio. Le teste sono su un perno, per dondolare.
  const heads: Record<string, THREE.Object3D> = {};
  const skin = mat(0xf5c9a8, 0.6);
  const person = (id: string, x: number, hairColor: number, shirt: number, longHair: boolean) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.3, 6, 16), mat(shirt, 0.6));
    body.position.y = 0.32;
    const pivot = new THREE.Group();
    pivot.position.y = 0.65;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), skin);
    head.position.y = 0.38;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(hairColor, 0.5));
    hair.position.y = 0.42;
    hair.rotation.x = -0.25;
    pivot.add(head, hair);
    if (longHair) {
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.4, 6, 16), mat(hairColor, 0.5));
      tail.position.set(0, 0.2, -0.12);
      pivot.add(tail);
    }
    const eyes = mat(0x1a1a1a, 0.3);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), eyes);
      eye.position.set(s * 0.14, 0.36, 0.39);
      pivot.add(eye);
    }
    g.add(body, pivot);
    // i personaggi sono figli del divano: se il divano si sposta, si spostano con lui
    g.position.set(x, 0.6, 0.1);
    heads[id] = pivot;
    shadowed(g);
    pickable(g, id);
    sofa.add(g);
    anchor(g, id, 0, 1.5, 0.2);
  };
  person('persona-1', -0.95, 0x4a2e1c, 0x2346c8, false);
  person('persona-2', 0, 0xf6d23c, 0x7a5ad8, true);

  const plant = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.5, 24), mat(0xffffff, 0.5));
  pot.position.y = 0.25;
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.27, 24), mat(0x4b3424, 0.9));
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.48;
  const plantPivot = new THREE.Group();
  plantPivot.position.y = 0.5;
  const leafMat = mat(0x5bbf4a, 0.5, { flatShading: true });
  [[0, 0.75, 0], [-0.5, 0.55, 0.4], [0.5, 0.6, -0.3], [0.2, 0.45, 0.9]].forEach(([rz, h, ry]) => {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, h, 5), leafMat);
    leaf.position.y = h / 2;
    const holder = new THREE.Group();
    holder.rotation.set(0, ry, rz);
    holder.add(leaf);
    plantPivot.add(holder);
  });
  plant.add(pot, soil, plantPivot);
  plant.position.set(0.95, 0.6, 0.1);
  heads['persona-3'] = plantPivot;
  shadowed(plant);
  pickable(plant, 'persona-3');
  sofa.add(plant);
  anchor(plant, 'persona-3', 0, 1.3, 0.2);

  /* Omino rosso stampato in 3D (easter egg) */
  const omino = new THREE.Group();
  const red = mat(0xe02a2a, 0.5, { flatShading: true });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.75, 4, 6), red);
  torso.position.y = 0.6;
  const ominoHead = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0), red);
  ominoHead.position.y = 1.18;
  omino.add(torso, ominoHead);
  omino.position.set(11.18, 0, -1.32);
  omino.name = 'omino';
  add(omino, 'omino');

  /* Pila di libri sdraiati: il dorso guarda verso chi visita */
  const books: THREE.Mesh[] = [];
  const stackOfBooks = new THREE.Group();
  stackOfBooks.name = 'libri';
  stackOfBooks.position.set(12.96, 0, -1.02);
  stackOfBooks.scale.setScalar(0.85);
  scene.add(stackOfBooks);
  let y = 0;
  BOOKS.forEach((b, i) => {
    const h = 0.26 + (i % 3) * 0.05;
    const w = 3.0 - (i % 4) * 0.12;
    const cover = mat(new THREE.Color(b[2]).getHex(), 0.7);
    const pages = mat(0xf3eee2, 0.9);
    const book = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.1), [
      pages, pages, cover, cover, new THREE.MeshStandardMaterial({ map: spineTexture(b), roughness: 0.65 }), pages,
    ]);
    book.position.set(Math.sin(i * 2.3) * 0.08, y + h / 2, 0);
    book.rotation.y = Math.sin(i * 1.7) * 0.04;
    y += h;
    books.push(book);
    shadowed(book);
    pickable(book, 'libri');
    stackOfBooks.add(book);
  });
  anchor(stackOfBooks, 'libri', -0.5, y + 0.3, 0.3);

  /* Alieno gonfiabile dietro ai libri (easter egg) */
  const alien = new THREE.Group();
  // vinile gonfiabile: verde lucido con il riflesso "bagnato" della plastica
  const vinyl = new THREE.MeshPhysicalMaterial({ color: 0x19a83a, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.3, sheenColor: new THREE.Color(0x9cffb0) });
  const lathe = (pts: [number, number][], seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  // corpo a pera, collo stretto, testa a uovo rovesciato (larga sopra, mento sottile)
  const body = new THREE.Mesh(lathe([[0, 0], [0.5, 0.04], [0.74, 0.35], [0.82, 1.1], [0.74, 1.9], [0.5, 2.55], [0.3, 2.9], [0.24, 3.1], [0, 3.15]]), vinyl);
  const head = new THREE.Mesh(lathe([[0, -0.95], [0.32, -0.88], [0.66, -0.55], [0.92, -0.05], [1.04, 0.42], [0.98, 0.85], [0.7, 1.15], [0.36, 1.27], [0, 1.3]]), vinyl);
  head.position.y = 3.95;
  head.scale.z = 0.92;
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.05, clearcoat: 1 });
  for (const s of [-1, 1]) {
    // occhi a mandorla, inclinati verso il centro
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 16), eyeMat);
    eye.scale.set(1.35, 0.62, 0.42);
    eye.position.set(s * 0.43, 4.12, 0.78);
    eye.rotation.set(0, s * 0.35, s * -0.42);
    // braccia affusolate che pendono lungo il corpo, con una manina tonda
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.27, 1.7, 20), vinyl);
    arm.position.set(s * 0.98, 2.15, 0.1);
    arm.rotation.z = s * 0.28;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), vinyl);
    hand.position.set(s * 1.2, 1.3, 0.14);
    // gambe corte e tozze
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.45, 6, 16), vinyl);
    leg.position.set(s * 0.32, 0.3, 0.05);
    alien.add(eye, arm, hand, leg);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 24, Math.PI * 0.7), mat(0x0d5a1e, 0.4));
  mouth.position.set(0, 3.55, 0.8);
  mouth.rotation.set(0.2, 0, Math.PI + Math.PI * 0.15);
  alien.add(body, head, mouth);
  // gonfiabile: più sottile in profondità, sta tra i libri e la parete
  alien.position.set(12.85, 0, -2.0);
  alien.scale.set(1.35, 1.35, 0.7);
  alien.name = 'alieno';
  add(alien, 'alieno');

  return { heads, books, coaster, hand: handPivot, alien, omino, headset, headsetEye };
}
