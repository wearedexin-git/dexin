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

/** righe di testo "finte" (blocchetti), per i paragrafi troppo piccoli da leggere */
function textLines(c: CanvasRenderingContext2D, x: number, y: number, w: number, rows: number, gap: number, color: string, h = 7) {
  c.fillStyle = color;
  for (let i = 0; i < rows; i++) {
    const last = i === rows - 1;
    let cx = x;
    const end = x + (last ? w * 0.55 : w * (0.9 + ((i * 37) % 10) / 100));
    let k = i * 3;
    while (cx < end) { const word = 14 + ((k++ * 29) % 34); c.fillRect(cx, y + i * gap, Math.min(word, end - cx), h); cx += word + 7; }
  }
}

function margaritaTexture() {
  const W = 840, H = 1000;
  return canvasTexture(W, H, (c) => {
    c.fillStyle = '#fbfbf6'; c.fillRect(0, 0, W, H);
    // fondo verde lime pastello con il bordo bianco della stampa
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#d9ea8f'); bg.addColorStop(1, '#cfe27e');
    c.fillStyle = bg; c.fillRect(34, 34, W - 68, H - 68);
    // titolo
    c.fillStyle = '#8db32a'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.font = `900 118px Georgia, "Times New Roman", serif`;
    c.fillText('MARGARITA', 62, 158, W - 124);

    // coppa: ciotola larga e bassa, stelo lungo, piede
    const cx = 545, rimY = 315, rimR = 235;
    c.save();
    c.beginPath(); c.moveTo(cx - rimR, rimY); c.bezierCurveTo(cx - rimR + 20, rimY + 230, cx + rimR - 20, rimY + 230, cx + rimR, rimY); c.closePath();
    const drink = c.createLinearGradient(0, rimY, 0, rimY + 190);
    drink.addColorStop(0, '#f4f4b8'); drink.addColorStop(1, '#e5ec8e');
    c.fillStyle = drink; c.fill();
    c.strokeStyle = 'rgba(90,100,70,.55)'; c.lineWidth = 3; c.stroke();
    c.restore();
    // riflesso sul vetro
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx - rimR + 45, rimY + 35); c.quadraticCurveTo(cx - 130, rimY + 150, cx - 40, rimY + 168); c.stroke();
    // bordo di sale
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 160; i++) {
      const t = i / 160, a = Math.PI * 2 * t;
      const x = cx + Math.cos(a) * rimR, y = rimY + Math.sin(a) * 16;
      c.beginPath(); c.arc(x + ((i * 13) % 7) - 3, y - 4 + ((i * 7) % 6), 3 + (i % 3), 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = 'rgba(90,100,70,.4)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(cx, rimY, rimR, 16, 0, 0, Math.PI * 2); c.stroke();
    // stelo e piede
    const stem = c.createLinearGradient(cx - 12, 0, cx + 12, 0);
    stem.addColorStop(0, 'rgba(255,255,255,.95)'); stem.addColorStop(0.5, 'rgba(200,210,180,.9)'); stem.addColorStop(1, 'rgba(255,255,255,.95)');
    c.fillStyle = stem;
    c.beginPath(); c.moveTo(cx - 24, rimY + 168); c.lineTo(cx - 10, rimY + 230); c.lineTo(cx - 10, 850); c.lineTo(cx + 10, 850); c.lineTo(cx + 10, rimY + 230); c.lineTo(cx + 24, rimY + 168); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(90,100,70,.45)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.beginPath(); c.ellipse(cx, 868, 130, 24, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = 'rgba(80,90,60,.18)';
    c.beginPath(); c.ellipse(cx + 10, 896, 150, 14, 0, 0, Math.PI * 2); c.fill();

    // fetta di lime sul bordo, a sinistra
    const lx = cx - rimR + 10, ly = rimY - 12, lr = 84;
    c.fillStyle = '#4f8f1c'; c.beginPath(); c.arc(lx, ly, lr, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#eef6c8'; c.beginPath(); c.arc(lx, ly, lr - 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#b9dc55';
    for (let i = 0; i < 9; i++) {
      const a0 = (i / 9) * Math.PI * 2 + 0.06, a1 = ((i + 1) / 9) * Math.PI * 2 - 0.06;
      c.beginPath(); c.moveTo(lx, ly); c.arc(lx, ly, lr - 18, a0, a1); c.closePath(); c.fill();
    }
    c.fillStyle = '#eef6c8'; c.beginPath(); c.arc(lx, ly, 12, 0, Math.PI * 2); c.fill();

    // ricetta a sinistra
    c.fillStyle = '#2c3512'; c.font = `700 44px Georgia, serif`;
    c.fillText('Ingredients', 70, 520);
    c.font = `29px Georgia, serif`;
    ['2 oz blanco tequila', '1/2 oz orange liqueur', '1 oz lime juice', '1/2 oz agave syrup', 'Garnish: lime, salt'].forEach((l, i) => c.fillText(l, 70, 566 + i * 36, 380));
    textLines(c, 70, 770, 360, 6, 19, 'rgba(44,53,18,.55)');
    textLines(c, 70, 900, 360, 3, 19, 'rgba(44,53,18,.55)');
  });
}

function macchiatoTexture() {
  const W = 680, H = 1000;
  return canvasTexture(W, H, (c) => {
    c.fillStyle = '#f2ecdc'; c.fillRect(0, 0, W, H);
    // titolo stretto e alto, con l'anno nel riquadro
    c.fillStyle = '#231f1c'; c.textAlign = 'left';
    c.save(); c.translate(44, 138); c.scale(0.74, 1);
    c.font = `900 112px Impact, "Arial Narrow", "Helvetica Neue", sans-serif`;
    c.fillText('MACCHIATO', 0, 0);
    c.restore();
    c.strokeStyle = '#231f1c'; c.lineWidth = 3; c.strokeRect(470, 92, 70, 40);
    c.font = `700 26px ${SANS}`; c.fillText('1980', 477, 122);
    // stivale stilizzato (con Sicilia e Sardegna) e tricolore in alto a destra
    c.save(); c.translate(578, 44); c.scale(0.95, 0.95);
    c.fillStyle = '#231f1c';
    const boot = [[10, 0], [22, 2], [26, 10], [22, 16], [28, 26], [38, 38], [48, 48], [58, 54], [62, 60], [55, 63], [57, 73], [51, 82], [46, 71], [40, 63], [32, 55], [24, 45], [16, 33], [12, 23], [5, 15], [0, 8]];
    c.beginPath(); boot.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(36, 86); c.lineTo(50, 84); c.lineTo(44, 94); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(6, 56, 5, 10, 0, 0, Math.PI * 2); c.fill();
    c.restore();
    ['#1f8a4c', '#ffffff', '#cf2b2b'].forEach((col, i) => { c.fillStyle = col; c.fillRect(470 + i * 23, 146, 23, 10); });
    c.strokeStyle = 'rgba(35,31,28,.35)'; c.lineWidth = 1; c.strokeRect(470, 146, 69, 10);

    // quadrato terracotta con la lunga ombra diagonale
    const sx = 44, sy = 178, sw = W - 88, sh = 640;
    c.fillStyle = '#d8876f'; c.fillRect(sx, sy, sw, sh);
    const cx = 380, cy = 430, r = 150;
    c.save(); c.beginPath(); c.rect(sx, sy, sw, sh); c.clip();
    c.fillStyle = '#b9553f';
    const n = Math.SQRT1_2;
    c.beginPath();
    c.moveTo(cx + r * n, cy + r * n); c.lineTo(cx + r * n - 900, cy + r * n + 900);
    c.lineTo(cx - r * n - 900, cy - r * n + 900); c.lineTo(cx - r * n, cy - r * n); c.closePath(); c.fill();
    c.restore();
    // tazzina vista dall'alto: piattino, tazza, caffè con la crema
    c.fillStyle = '#fbfaf6'; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r - 30, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.roundRect(cx + 78, cy - 96, 46, 30, 14); c.fill();
    c.beginPath(); c.arc(cx, cy, 96, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ece6dc'; c.beginPath(); c.arc(cx, cy, 84, 0, Math.PI * 2); c.fill();
    const coffee = c.createRadialGradient(cx - 10, cy - 10, 10, cx, cy, 74);
    coffee.addColorStop(0, '#8a5a36'); coffee.addColorStop(0.7, '#5b3820'); coffee.addColorStop(1, '#3c2414');
    c.fillStyle = coffee; c.beginPath(); c.arc(cx, cy, 74, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e8d2b0'; c.beginPath(); c.ellipse(cx + 12, cy + 8, 34, 26, 0.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c99c6c'; c.beginPath(); c.ellipse(cx + 16, cy + 10, 16, 11, 0.4, 0, Math.PI * 2); c.fill();

    // testo piccolo e pittogrammi in basso
    textLines(c, 44, 862, 400, 4, 20, 'rgba(35,31,28,.6)', 6);
    c.fillStyle = '#231f1c';
    c.beginPath(); c.roundRect(486, 866, 40, 34, 6); c.fill();
    c.fillStyle = '#f2ecdc'; c.fillRect(492, 872, 28, 14);
    ['#1f8a4c', '#ffffff', '#cf2b2b'].forEach((col, i) => { c.fillStyle = col; c.fillRect(548, 870 + i * 11, 60, 9); });
    c.strokeStyle = 'rgba(35,31,28,.4)'; c.lineWidth = 1; c.strokeRect(548, 870, 60, 31);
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
    c.textBaseline = 'middle';
    // segni dell'editore visibili sulle coste nella foto
    let x0 = 40, x1 = 990;
    if (title === 'Interaction Design') { c.fillStyle = '#c8202a'; c.fillRect(900, 0, 124, 112); x1 = 880; }
    if (title === 'User eXperience Design') { c.fillStyle = fg; c.font = `900 30px ${SANS}`; c.textAlign = 'left'; c.fillText('HOEPLI', 40, 58); x0 = 200; }
    c.fillStyle = fg;
    c.font = `800 46px ${SANS}`; c.textAlign = 'left';
    c.fillText(title, x0, 58, 680);
    c.font = `500 26px ${SANS}`; c.textAlign = 'right';
    c.fillText(author, x1, 58, 260);
  });
}

/* ---------- Oggetti ---------- */

export function buildProps({ scene, mat, shadowed, pickable, anchor }: PropsCtx): Props {
  const add = <T extends THREE.Object3D>(o: T, id?: string) => { shadowed(o); if (id) pickable(o, id); scene.add(o); return o; };

  /* Poster alla parete: disegnati nel codice */
  const poster = (tex: THREE.Texture, x: number, y: number, id: string, ratio: number) => {
    const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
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
  const margarita = poster(margaritaTexture(), -1.95, 7.93, 'poster-margarita', 0.84);
  anchor(margarita, 'zone:casestudy', 1.9, -2.2, 0.1);
  poster(macchiatoTexture(), 8.25, 6.57, 'poster-macchiato', 0.68);

  /* Mano verde stampata in 3D, low poly: il gesto "ma che vuoi" (dita unite a punta verso l'alto),
     su un piedistallo bianco con il supporto curvo dietro l'avambraccio */
  const hand = new THREE.Group();
  const green = mat(0x3fd23a, 0.55, { flatShading: true });
  const white = mat(0xf4f4f0, 0.5);
  // sfaccettature irregolari, come una stampa 3D a pochi poligoni
  const facet = (g: THREE.BufferGeometry, amount: number, seed: number) => {
    const pos = g.attributes.position as THREE.BufferAttribute;
    const seen = new Map<string, [number, number, number]>();
    for (let i = 0; i < pos.count; i++) {
      // arrotondato (e senza -0): i vertici della cucitura del tornio coincidono e non si apre una fessura
      const q = (v: number) => Math.round(v * 1000) + 0;
      const key = `${q(pos.getX(i))},${q(pos.getY(i))},${q(pos.getZ(i))}`;
      if (!seen.has(key)) {
        const h = Math.sin(seen.size * 12.9898 + seed * 78.233) * 43758.5453;
        const r = h - Math.floor(h);
        const k = 1 + (r - 0.5) * amount;
        seen.set(key, [k, (r - 0.5) * amount * 0.3, k]);
      }
      const [kx, dy, kz] = seen.get(key)!;
      pos.setXYZ(i, pos.getX(i) * kx, pos.getY(i) + dy * 0.2, pos.getZ(i) * kz);
    }
    g.computeVertexNormals();
    return g;
  };
  const handLathe = (profile: [number, number][], segments: number, seed: number, amount = 0.14) =>
    facet(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments), amount, seed);

  const plinth = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.18, 0.46, 2, 0.03), white);
  plinth.position.y = 0.09;
  const handBack = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.5, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9), mat(0xf4f4f0, 0.5, { side: THREE.DoubleSide }));
  handBack.position.set(0, 0.43, -0.03);

  const handPivot = new THREE.Group(); // ruota alla base: il movimento avanti e indietro del gesto
  handPivot.position.y = 0.18;
  // avambraccio (dal piedistallo al polso) e mano, in un unico profilo
  const arm = new THREE.Mesh(handLathe([
    [0.0, 0], [0.215, 0], [0.205, 0.3], [0.19, 0.6], [0.165, 0.9], [0.155, 0.98], [0.185, 1.08], [0.225, 1.2],
    [0.235, 1.32], [0.22, 1.43], [0.185, 1.52], [0.13, 1.6], [0.06, 1.65], [0.0, 1.66],
  ], 7, 1), green);
  arm.scale.z = 0.82;
  // dita unite verso la punta: quattro davanti, il pollice di lato
  const fingerGeo = facet(new THREE.CapsuleGeometry(0.065, 0.2, 1, 5), 0.18, 2);
  // ogni dito parte dal bordo del palmo e si piega verso il centro: le punte si toccano sopra la mano
  [[-0.11, 0.08, -0.42], [-0.04, 0.12, -0.15], [0.04, 0.12, 0.15], [0.11, 0.08, 0.42]].forEach(([x, z, tilt], i) => {
    const f = new THREE.Mesh(fingerGeo, green);
    f.position.set(x * 0.85, 1.52 + (i === 1 || i === 2 ? 0.02 : 0), z);
    f.rotation.set(-0.45, 0, tilt);
    handPivot.add(f);
  });
  const thumb = new THREE.Mesh(fingerGeo, green);
  thumb.position.set(0.1, 1.42, 0.15);
  thumb.rotation.set(-0.5, 0, 0.75);
  thumb.scale.set(1.1, 0.9, 1.1);
  handPivot.add(arm, thumb);
  hand.add(plinth, handBack, handPivot);
  hand.userData.pivot = handPivot;
  hand.position.set(3.61, 0, -1.93);
  hand.scale.setScalar(1.15); // altezza misurata sulla foto
  hand.name = 'mano';
  add(hand, 'mano');

  /* Visori: come nella foto sono due, uno sopra l'altro (forme generiche, senza marchi).
     Sotto un visore bianco opaco con i bracci rigidi; sopra, appoggiato inclinato, un visore
     con il frontale in vetro nero curvo, gli attacchi bianchi e la fascia in maglia a coste */
  const headset = new THREE.Group();
  const whitePlastic = mat(0xecebe8, 0.55);
  // visore bianco
  const quest = new THREE.Group();
  const qBody = new THREE.Mesh(new RoundedBoxGeometry(2.0, 1.05, 1.0, 6, 0.38), whitePlastic);
  qBody.position.set(0, 0.53, -0.05);
  const cushion = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.82, 0.36, 4, 0.14), mat(0x1d1d1f, 0.9));
  cushion.position.set(0, 0.52, -0.6);
  quest.add(qBody, cushion);
  for (const sx of [-0.78, 0.78]) {
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), mat(0x222222, 0.4));
    dot.position.set(sx, 0.78, 0.455);
    quest.add(dot);
  }
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.34, 1.05, 3, 0.05), whitePlastic);
    arm.position.set(side * 0.98, 0.55, -0.85);
    arm.rotation.set(-0.5, side * 0.1, 0); // il braccio rigido scende verso il retro
    quest.add(arm);
  }

  // visore con il frontale in vetro, appoggiato sopra e inclinato all'indietro
  const glassSet = new THREE.Group();
  // maschera: profilo dagli angoli molto arrotondati, bordi a cuscino e curvata ai lati per avvolgere il viso
  const goggle = (w: number, h: number, r: number, depth: number, bevel: number, wrap: number) => {
    const sh = new THREE.Shape();
    const x0 = -w / 2, y0 = -h / 2;
    sh.moveTo(x0 + r, y0);
    sh.lineTo(-x0 - r, y0); sh.quadraticCurveTo(-x0, y0, -x0, y0 + r);
    sh.lineTo(-x0, -y0 - r); sh.quadraticCurveTo(-x0, -y0, -x0 - r, -y0);
    sh.lineTo(x0 + r, -y0); sh.quadraticCurveTo(x0, -y0, x0, -y0 - r);
    sh.lineTo(x0, y0 + r); sh.quadraticCurveTo(x0, y0, x0 + r, y0);
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 6, curveSegments: 16 });
    g.translate(0, 0, -depth / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / (w / 2); pos.setZ(i, pos.getZ(i) - wrap * x * x); }
    g.computeVertexNormals();
    return g;
  };
  const seal = new THREE.Mesh(goggle(1.7, 0.7, 0.3, 0.3, 0.08, 0.22), mat(0xe1e2e0, 0.7));
  seal.position.z = -0.26;
  const frameRing = new THREE.Mesh(goggle(1.9, 0.86, 0.38, 0.06, 0.08, 0.26), mat(0xd5d7da, 0.25, { metalness: 0.6 }));
  const glass = new THREE.Mesh(goggle(1.84, 0.8, 0.36, 0.06, 0.12, 0.26),
    new THREE.MeshPhysicalMaterial({ color: 0x0a0b0d, roughness: 0.04, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 3 }));
  glass.position.z = 0.07;
  glassSet.add(seal, frameRing, glass);
  for (const side of [-1, 1]) {
    const band = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.24, 0.7, 3, 0.04), whitePlastic);
    band.position.set(side * 0.93, 0, -0.5);
    const button = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 24), whitePlastic);
    button.rotation.z = Math.PI / 2;
    button.position.set(side * 0.99, 0, -0.32);
    glassSet.add(band, button);
  }
  // fascia in maglia a coste che ricade dietro
  const knit = canvasTexture(256, 32, (c) => {
    c.fillStyle = '#8c8f93'; c.fillRect(0, 0, 256, 32);
    c.fillStyle = '#5f6266';
    for (let x = 0; x < 256; x += 16) c.fillRect(x, 0, 7, 32);
  }, 6);
  knit.wrapS = THREE.RepeatWrapping;
  knit.repeat.set(16, 1);
  const knitBand = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.12, 10, 48, Math.PI),
    new THREE.MeshPhysicalMaterial({ map: knit, roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color(0xffffff) }));
  knitBand.rotation.x = -Math.PI / 2;
  knitBand.position.z = -0.7;
  knitBand.scale.set(1.12, 0.62, 1);
  glassSet.add(knitBand);
  glassSet.position.set(0.05, 1.38, 0.0); // appoggiato sul visore bianco
  glassSet.scale.setScalar(0.85);
  glassSet.rotation.set(-0.62, -0.3, 0.05);

  headset.add(quest, glassSet);
  headset.position.set(6.3, 0, -1.4);
  headset.scale.setScalar(1.25);
  headset.rotation.y = 0.32; // di tre quarti, con il frontale verso destra come nella foto
  headset.name = 'visore';
  add(headset, 'visore');
  anchor(headset, 'visore', 1.1, 2.0, 0.4);
  anchor(headset, 'zone:tech', 0.8, 2.3, 0.2);
  const headsetEye = () => {
    headset.updateMatrixWorld(true);
    return {
      pos: new THREE.Vector3(0, 1.75, 1.3).applyMatrix4(headset.matrixWorld),
      look: new THREE.Vector3(0, 1.45, 0).applyMatrix4(headset.matrixWorld),
    };
  };

  /* Sottobicchiere a forma di vinile */
  const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 48), [
    mat(0x111111, 0.4), new THREE.MeshStandardMaterial({ map: coasterTexture(), roughness: 0.35 }), mat(0x111111, 0.4),
  ]);
  coaster.position.set(4.55, 0.03, -0.55); // davanti al visore, come nella foto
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
