// Gli altri oggetti della scrivania: poster, visore, sottobicchiere,
// divano con i personaggi, omino rosso, libri e alieno gonfiabile.
// Stessa regola del resto della scena: forme semplici + texture disegnate nel codice.
// I personaggi sono reinterpretazioni Dexin, non copie di marchi o personaggi esistenti.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, HAND, SANS, SHELF } from './scene';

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
    c.fillText('MACCHIATO', 0, 0, 540); // larghezza massima: il titolo finisce prima del riquadro dell'anno e non tocca più lo stivale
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

// spessori dalla foto 4_end, nello stesso ordine di BOOKS (dal basso in alto)
const BOOK_H = [0.34, 0.28, 0.32, 0.3, 0.24, 0.32, 0.33, 0.42, 0.5];
// lunghezze delle coste dalla foto dei libri veri (10/12), nello stesso ordine
const BOOK_W = [3.2, 3.3, 3.05, 3.0, 2.9, 2.8, 2.7, 2.9, 3.0];

function spineTexture([title, , bg, fg]: [string, string, string, string]) {
  return canvasTexture(1024, 112, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, 1024, 112);
    c.textBaseline = 'middle';
    const t = (s: string, x: number, size: number, w: number, align: CanvasTextAlign = 'left', weight = 800, color = fg, font = SANS, y = 58) => {
      c.fillStyle = color; c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.fillText(s, x, y, w);
    };
    // testo di ogni costa come nella foto: autore, titolo, editore
    if (title === 'CROMORAMA') { t('FALCINELLI', 40, 26, 220); t('CROMORAMA', 270, 40, 420, 'left', 500); t('EINAUDI', 990, 28, 200, 'right', 900); }
    else if (title === 'PENSIERI LENTI E VELOCI') { t('OSCAR', 40, 20, 100, 'left', 600, '#ffe1a8'); t('DANIEL KAHNEMAN', 150, 30, 360, 'left', 800, '#2a0a0d'); t(title, 520, 30, 380, 'left', 600, '#2a0a0d'); c.fillStyle = '#2a0a0d'; c.beginPath(); c.ellipse(950, 58, 30, 9, 0, 0, Math.PI * 2); c.fill(); }
    else if (title === 'LA CAFFETTIERA DEL MASOCHISTA') { t('NORMAN', 40, 26, 170, 'left', 700, '#b3261e'); t(title, 260, 38, 640, 'left', 600, '#2b5fa8'); t('G', 980, 36, 40, 'right', 900, '#1a1a1a'); }
    else if (title === 'AGGUATO CREATIVO') { t('Matteo di Pascale', 40, 30, 330, 'left', 500, fg, 'Georgia, serif'); t(title, 440, 40, 540, 'left', 500); }
    else if (title === "DON'T MAKE ME THINK") {
      c.font = `900 56px ${SANS}`; const w1 = Math.min(560, c.measureText("DON'T MAKE ME ").width);
      t("DON'T MAKE ME ", 40, 56, 560, 'left', 900, '#ffffff'); t('THINK', 40 + w1, 56, 240, 'left', 900, '#1a1a1a');
      t('tecniche nuove', 990, 24, 200, 'right', 700, '#1a1a1a');
    }
    else if (title.startsWith('UX DESIGNER')) { t('HOEPLI', 40, 32, 160, 'left', 900, '#ffffff'); t('MANUALE DI SOPRAVVIVENZA PER', 520, 22, 560, 'center', 700, '#ffffff', SANS, 34); t('UX DESIGNER', 520, 44, 560, 'center', 900, '#ffffff', SANS, 78); t('M. di Pascale', 990, 24, 200, 'right', 500, '#ffffff'); }
    else if (title.startsWith('Oltre')) {
      // fondo nero con le forme colorate della copertina
      [['#2f7de1', 215, 0.5], ['#f2c230', 262, -0.5], ['#2f7de1', 880, -0.6]].forEach(([col, x, r]) => { c.save(); c.translate(x as number, 56); c.rotate(r as number); c.fillStyle = col as string; c.fillRect(-60, -10, 120, 20); c.restore(); });
      t('HOEPLI', 40, 30, 140, 'left', 900, '#ffffff'); t('Oltre il', 300, 40, 140, 'left', 700, '#ffffff'); t('DESIGN THINKING', 450, 44, 420, 'left', 800, '#4aa3ff'); t('F. Brancale', 1000, 22, 100, 'right', 500, '#ffffff');
    }
    else if (title === 'User eXperience Design') { t('HOEPLI', 40, 34, 200, 'left', 900); t(title, 300, 40, 640, 'left', 500); }
    else if (title === 'Interaction Design') { t('HELEN SHARP · YVONNE ROGERS · JENNIFER PREECE', 40, 18, 340, 'left', 600); t(title, 420, 54, 460, 'left', 800, '#1f3b45'); c.fillStyle = '#d8283a'; c.fillRect(900, 0, 124, 112); t('APOGEO', 962, 26, 110, 'center', 900, '#ffffff'); }
    else t(title, 40, 46, 900);
  });
}

// copertina del libro in cima (Cromorama, come nella foto): fondo bianco, autore in alto, "CROMO RAMA" a lettere grandi
// di colori diversi, sottotitolo ed editore in basso. Disegno semplice: niente immagini né marchi.
function topCoverTexture() {
  // la faccia di sopra ha il dorso verso chi guarda: la copertina si disegna in verticale (360x512) e si gira di 90°, così il titolo parte dal dorso come su un libro vero
  return canvasTexture(512, 360, (c) => {
    c.fillStyle = '#f6f4ee'; c.fillRect(0, 0, 512, 360);
    c.translate(0, 360); c.rotate(-Math.PI / 2);
    c.textBaseline = 'middle';
    c.fillStyle = '#1a1a1a'; c.textAlign = 'center'; c.font = `800 20px ${SANS}`; c.fillText('RICCARDO FALCINELLI', 180, 70);
    const cols = ['#c8323a', '#d9542b', '#b8862e', '#7a9a3a', '#2f8a4a', '#c23a6a', '#7a3aa8', '#2f5fb8', '#3a7a4a'];
    c.font = `900 70px ${SANS}`;
    const row = (s: string, y: number, k0: number) => {
      const w = c.measureText(s).width; let x = 180 - w / 2;
      [...s].forEach((ch, i) => { c.fillStyle = cols[(k0 + i) % cols.length]; c.textAlign = 'left'; c.fillText(ch, x, y); x += c.measureText(ch).width; });
    };
    row('CROMO', 200, 0); row('RAMA', 272, 5);
    c.fillStyle = '#333'; c.textAlign = 'center'; c.font = `400 17px Georgia, serif`;
    c.fillText('Come il colore ha cambiato', 180, 338); c.fillText('il nostro sguardo', 180, 362);
    c.fillStyle = '#1a1a1a'; c.textAlign = 'left'; c.font = `800 16px ${SANS}`; c.fillText('EINAUDI', 40, 468);
  });
}

/* ---------- Oggetti ---------- */

/** Scolpisce un corpo da capsule ed ellissoidi fusi in un'unica superficie ("surface nets"): un solo pezzo, senza intersezioni.
 *  caps: [ax,ay,az,bx,by,bz,r1,r2]; ells: [cx,cy,cz,rx,ry,rz]; k = quanto si fondono i pezzi; jitter = sfasamento dei vertici. */
function sculpt(caps: number[][], ells: number[][], o: { h: number; x0: number; y0: number; z0: number; nx: number; ny: number; nz: number; k: number; jitter: number; smooth?: boolean; disp?: (x: number, y: number, z: number) => number }): THREE.BufferGeometry {
    const smin = (p: number, q: number, k: number) => { const h = Math.max(k - Math.abs(p - q), 0) / k; return Math.min(p, q) - h * h * k * 0.25; };
    /* 15/12 prestazioni: stesso calcolo di prima, ma ~10 volte più veloce (all'avvio bloccava la pagina per secondi).
     * 1) Math.sqrt al posto di Math.hypot (molto più lento); 2) un pezzo lontano dal punto non cambia il risultato:
     * se la sua distanza minima possibile (dalla sua scatola) supera quella già trovata di almeno k, smin restituisce
     * esattamente il valore precedente, quindi lo si salta. Il risultato è identico. */
    const K = o.k;
    const capBox = caps.map((c) => { const r = Math.max(c[6], c[7]); return [Math.min(c[0], c[3]) - r, Math.min(c[1], c[4]) - r, Math.min(c[2], c[5]) - r, Math.max(c[0], c[3]) + r, Math.max(c[1], c[4]) + r, Math.max(c[2], c[5]) + r]; });
    const capB = caps.map((c) => { const bx = c[3] - c[0], by = c[4] - c[1], bz = c[5] - c[2]; return [bx, by, bz, 1 / (bx * bx + by * by + bz * bz)]; });
    const ellBox = ells.map((e) => [e[0] - e[3], e[1] - e[4], e[2] - e[5], e[0] + e[3], e[1] + e[4], e[2] + e[5]]);
    const boxDist = (b: number[], x: number, y: number, z: number) => {
      const dx = Math.max(b[0] - x, 0, x - b[3]), dy = Math.max(b[1] - y, 0, y - b[4]), dz = Math.max(b[2] - z, 0, z - b[5]);
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    };
    // 3) con tanti pezzi (i capelli ne hanno ~500) lo spazio si divide in blocchi e ogni blocco ricorda solo i pezzi vicini
    const BS = 4 * o.h, R = K + 2 * BS, gx = Math.ceil((o.nx + 1) / 4), gy = Math.ceil((o.ny + 1) / 4), gz = Math.ceil((o.nz + 1) / 4);
    const lists: (Int32Array | undefined)[] = [];
    const near = (x: number, y: number, z: number) => {
      const bi = Math.min(gx - 1, Math.max(0, Math.floor((x - o.x0) / BS))), bj = Math.min(gy - 1, Math.max(0, Math.floor((y - o.y0) / BS))), bk = Math.min(gz - 1, Math.max(0, Math.floor((z - o.z0) / BS)));
      const id = bi + gx * (bj + gy * bk);
      let l = lists[id];
      if (!l) {
        const lo = [o.x0 + bi * BS - R, o.y0 + bj * BS - R, o.z0 + bk * BS - R], hi = [o.x0 + (bi + 1) * BS + R, o.y0 + (bj + 1) * BS + R, o.z0 + (bk + 1) * BS + R];
        const ids: number[] = [];
        capBox.forEach((b, n) => { if (b[0] <= hi[0] && b[3] >= lo[0] && b[1] <= hi[1] && b[4] >= lo[1] && b[2] <= hi[2] && b[5] >= lo[2]) ids.push(n); });
        l = lists[id] = Int32Array.from(ids);
      }
      return l;
    };
    const many = caps.length > 24;
    const sdf = (x: number, y: number, z: number) => {
      let d = 1e9;
      const L = many ? near(x, y, z) : null;
      const cn = L ? L.length : caps.length;
      for (let m = 0; m < cn; m++) {
        const n = L ? L[m] : m;
        if (d < 1e8 && boxDist(capBox[n], x, y, z) >= d + K) continue;
        const c = caps[n], B = capB[n];
        const pax = x - c[0], pay = y - c[1], paz = z - c[2], bx = B[0], by = B[1], bz = B[2];
        const t = Math.min(1, Math.max(0, (pax * bx + pay * by + paz * bz) * B[3]));
        const ex = pax - bx * t, ey = pay - by * t, ez = paz - bz * t;
        d = smin(d, Math.sqrt(ex * ex + ey * ey + ez * ez) - (c[6] + (c[7] - c[6]) * t), K);
      }
      for (let n = 0; n < ells.length; n++) {
        if (d < 1e8 && boxDist(ellBox[n], x, y, z) >= d + K) continue;
        const e = ells[n];
        const qx = (x - e[0]) / e[3], qy = (y - e[1]) / e[4], qz = (z - e[2]) / e[5];
        const ax = qx / e[3], ay = qy / e[4], az = qz / e[5];
        const k0 = Math.sqrt(qx * qx + qy * qy + qz * qz), k1 = Math.sqrt(ax * ax + ay * ay + az * az);
        d = smin(d, k1 > 1e-6 ? (k0 * (k0 - 1)) / k1 : -0.1, K);
      }
      return o.disp ? d + o.disp(x, y, z) : d;
    };
    // reticolo a "surface nets": un vertice per cella che attraversa la superficie
    const { h, x0, y0, z0, nx, ny, nz } = o, sx = nx + 1, sy = ny + 1, sz = nz + 1;
    const F = new Float32Array(sx * sy * sz);
    for (let k = 0; k < sz; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) F[i + sx * (j + sy * k)] = sdf(x0 + i * h, y0 + j * h, z0 + k * h);
    const at = (i: number, j: number, k: number) => F[i + sx * (j + sy * k)];
    const vid = new Int32Array(nx * ny * nz).fill(-1), P: number[] = [];
    const EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v: number[] = [];
      for (let c = 0; c < 8; c++) v.push(at(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1)));
      let sx2 = 0, sy2 = 0, sz2 = 0, n = 0;
      for (const [p0, p1] of EDG) if ((v[p0] < 0) !== (v[p1] < 0)) {
        const t = v[p0] / (v[p0] - v[p1]);
        sx2 += (p0 & 1) + t * ((p1 & 1) - (p0 & 1)); sy2 += ((p0 >> 1) & 1) + t * (((p1 >> 1) & 1) - ((p0 >> 1) & 1)); sz2 += ((p0 >> 2) & 1) + t * (((p1 >> 2) & 1) - ((p0 >> 2) & 1)); n++;
      }
      if (!n) continue;
      vid[i + nx * (j + ny * k)] = P.length / 3;
      const jt = (m: number) => ((Math.sin((i * 12.9898 + j * 78.233 + k * 37.719 + m) * 43758.5453) % 1) + 1) % 1 - 0.5; // piccolo sfasamento fisso: facce irregolari come in una stampa
      P.push(x0 + (i + sx2 / n) * h + jt(0) * o.jitter, y0 + (j + sy2 / n) * h + jt(1) * o.jitter, z0 + (k + sz2 / n) * h + jt(2) * o.jitter);
    }
    const NN = [nx, ny, nz], I: number[] = [];
    for (let k = 0; k < sz; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) for (let a = 0; a < 3; a++) {
      const p = [i, j, k], q = [i, j, k]; q[a]++;
      if (q[a] > NN[a]) continue;
      const u = (a + 1) % 3, w = (a + 2) % 3;
      if (p[u] < 1 || p[u] > NN[u] - 1 || p[w] < 1 || p[w] > NN[w] - 1) continue;
      const f0 = at(p[0], p[1], p[2]), f1 = at(q[0], q[1], q[2]);
      if ((f0 < 0) === (f1 < 0)) continue;
      const cell = (du: number, dw: number) => { const c = [p[0], p[1], p[2]]; c[u] -= du; c[w] -= dw; return vid[c[0] + nx * (c[1] + ny * c[2])]; };
      const c00 = cell(1, 1), c10 = cell(0, 1), c11 = cell(0, 0), c01 = cell(1, 0);
      if (c00 < 0 || c10 < 0 || c11 < 0 || c01 < 0) continue;
      if (f0 < 0) I.push(c00, c10, c11, c00, c11, c01); else I.push(c00, c11, c10, c00, c01, c11);
    }
    // superficie liscia: porta ogni vertice sulla superficie esatta e prende le normali dal campo di distanze
    const N: number[] = [];
    if (o.smooth) {
      const e = 0.01;
      const grad = (x: number, y: number, z: number): [number, number, number] => {
        const gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e);
        const l = Math.hypot(gx, gy, gz) || 1;
        return [gx / l, gy / l, gz / l];
      };
      for (let v = 0; v < P.length; v += 3) {
        for (let it = 0; it < 2; it++) {
          const d = sdf(P[v], P[v + 1], P[v + 2]);
          const n = grad(P[v], P[v + 1], P[v + 2]);
          P[v] -= n[0] * d; P[v + 1] -= n[1] * d; P[v + 2] -= n[2] * d;
        }
        N.push(...grad(P[v], P[v + 1], P[v + 2]));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    if (o.smooth) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else g.computeVertexNormals();
  return g;
}

export function buildProps({ scene, mat, shadowed, pickable, anchor }: PropsCtx): Props {
  const add = <T extends THREE.Object3D>(o: T, id?: string) => { shadowed(o); if (id) pickable(o, id); scene.add(o); return o; };

  /* Poster alla parete: disegnati nel codice */
  const poster = (tex: THREE.Texture, x: number, y: number, id: string, ratio: number) => {
    const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, color: 0xd9d4cb });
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
  const margarita = poster(margaritaTexture(), -1.95, 7.6, 'poster-margarita', 0.84);
  margarita.scale.setScalar(0.82); // meno invadente: non deve rubare la scena
  anchor(margarita, 'zone:casestudy', 1.9, -2.2, 0.1);
  poster(macchiatoTexture(), 8.25, 8.6, 'poster-macchiato', 0.68); // alzato (prima 6,57) per fare posto alla mensola dei libri

  /* Visori: come nella foto sono due, uno sopra l'altro (forme generiche, senza marchi).
     Sotto un visore bianco opaco con i bracci rigidi; sopra, appoggiato inclinato, un visore
     con il frontale in vetro nero curvo, gli attacchi bianchi e la fascia in maglia a coste */
  const headset = new THREE.Group();
  const whitePlastic = mat(0xd3d5d8, 0.75);
  // visore bianco (dalle foto di riferimento): guscio ovale, linea di giunzione grigia, tre feritoie con le lenti,
  // appoggi laterali per le fasce e cuscino in tessuto grigio scuro dietro. Nessun simbolo sul fronte (niente marchi).
  const quest = new THREE.Group();
  const qWhite = mat(0xe5e6e7, 0.5);
  const pill = new THREE.Shape(); // ovale squadrato morbido (superellisse) 1,8 x 0,84; con il bordo morbido diventa 2,0 x 1,04
  { const A = 0.9, B = 0.42, N = 2.8, K = 120;
    for (let k = 0; k <= K; k++) {
      const t = (k / K) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
      const x = A * Math.sign(cs) * Math.pow(Math.abs(cs), 2 / N), y = B * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / N);
      if (k === 0) pill.moveTo(x, y); else pill.lineTo(x, y);
    } }
  const bodyGeo = new THREE.ExtrudeGeometry(pill, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 10, curveSegments: 40 });
  bodyGeo.translate(0, 0, -0.25);
  { // forma a sasso come nelle foto: fianchi che si stringono verso dietro e frontale leggermente bombato
    bodyGeo.deleteAttribute('uv'); bodyGeo.deleteAttribute('normal');
    const pos = bodyGeo.getAttribute('position');
    for (let k = 0; k < pos.count; k++) {
      let x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k);
      const t = Math.min(1, Math.max(0, (0.2 - z) / 0.57)), f = 1 - 0.12 * t * t * (3 - 2 * t);
      x *= f; y *= f;
      if (z > 0.2) z += 0.05 * Math.max(0, 1 - (x / 1.0) ** 2 - (y / 0.52) ** 2);
      pos.setXYZ(k, x, y, z);
    }
  }
  const bodyMerged = toCreasedNormals(bodyGeo, 0.9); // normali morbide dentro lo smusso
  const qBody = new THREE.Mesh(bodyMerged, qWhite);
  qBody.position.set(0, 0.53, 0);
  qBody.userData.noReceive = true; // sul bordo curvo l'ombra su se stessa lascia puntini
  const cushion = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.92, 0.42, 6, 0.22), mat(0x3b3c40, 0.95));
  cushion.position.set(0, 0.52, -0.56);
  quest.add(qBody, cushion);
  const faceTex = canvasTexture(1024, 472, (c) => {
    c.clearRect(0, 0, 1024, 472);
    c.strokeStyle = '#a9acb1'; c.lineWidth = 4; // giunzione sottile tra frontale e fianchi, vicina al bordo
    c.beginPath();
    for (let k = 0; k <= 120; k++) {
      const t = (k / 120) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
      const x = 512 + 498 * Math.sign(cs) * Math.pow(Math.abs(cs), 2 / 2.8), y = 236 + 224 * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / 2.8);
      if (k === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath(); c.stroke();
    for (const [i, px] of [-1, 0, 1].entries()) {
      const cx = 512 + px * 209, cy = 336; // tre feritoie, nella parte bassa del frontale
      c.fillStyle = '#f4f5f6'; c.beginPath(); c.roundRect(cx - 40, cy - 62, 80, 124, 40); c.fill(); // bordo bianco rialzato
      c.strokeStyle = '#d3d5d8'; c.lineWidth = 2; c.stroke();
      const g = c.createLinearGradient(0, cy - 64, 0, cy + 64); // interno: sopra grigio, sotto nero
      g.addColorStop(0, '#74777d'); g.addColorStop(0.5, '#4a4c51'); g.addColorStop(0.52, '#34363b'); g.addColorStop(1, '#212226'); // feritoie più chiare: meno nere e meno vistose
      c.fillStyle = g; c.beginPath(); c.roundRect(cx - 31, cy - 54, 62, 108, 31); c.fill();
      c.fillStyle = '#050506'; c.beginPath(); c.arc(cx, cy + 26, 17, 0, Math.PI * 2); c.fill(); // lente in basso
      c.strokeStyle = '#3c3e44'; c.lineWidth = 3; c.stroke();
      c.fillStyle = 'rgba(190,200,230,0.55)'; c.beginPath(); c.arc(cx - 6, cy + 25, 4, 0, Math.PI * 2); c.fill();
      if (i !== 1) { c.strokeStyle = '#a3a6ac'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy - 32, 14, 0, Math.PI * 2); c.stroke(); c.fillStyle = '#5f6268'; c.beginPath(); c.arc(cx, cy - 32, 7, 0, Math.PI * 2); c.fill(); } // lente in alto (non nella feritoia centrale)
      else { c.fillStyle = '#2a2b2f'; c.beginPath(); c.arc(cx, cy - 44, 3.5, 0, Math.PI * 2); c.fill(); }
    }
  }, 0);
  const faceGeo = new THREE.PlaneGeometry(1.78, 0.82, 36, 18);
  { const fp = faceGeo.getAttribute('position'); for (let k = 0; k < fp.count; k++) fp.setZ(k, 0.05 * Math.max(0, 1 - (fp.getX(k) / 1.0) ** 2 - (fp.getY(k) / 0.52) ** 2)); faceGeo.computeVertexNormals(); }
  const face = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  face.position.set(0, 0.53, 0.378);
  quest.add(face);
  const sideDot = mat(0x25272b, 0.4);
  for (const side of [-1, 1]) {
    // appoggio laterale per la fascia (bianco, tondo) e fascia piatta che parte verso dietro
    const ear = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.7, 0.52, 5, 0.09), qWhite);
    ear.position.set(side * 1.06, 0.53, -0.1);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), sideDot);
    dot.position.set(side * 1.0, 0.3, 0.28);
    dot.rotation.y = side * Math.PI / 2;
    quest.add(ear, dot);
  }
  // fascia in tessuto: nastro piatto che parte dagli appoggi laterali e gira dietro, da un lato all'altro
  { const rx = 1.14, rz = 1.45, cz = -0.2, cy = 0.5, hw = 0.17, ht = 0.03, N = 80, P: number[] = [], I: number[] = [];
    const sec: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI, cx = rx * Math.cos(t), cz2 = cz - rz * Math.sin(t);
      const nx = Math.cos(t) / rx, nz = -Math.sin(t) / rz, nl = Math.hypot(nx, nz);
      for (const [a, b] of sec) P.push(cx + (nx / nl) * a * ht, cy + b * hw, cz2 + (nz / nl) * a * ht);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) {
      const a0 = i * 4 + j, a1 = i * 4 + ((j + 1) % 4), b0 = a0 + 4, b1 = a1 + 4;
      I.push(a0, b0, a1, b0, b1, a1);
    }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setIndex(I); bg.computeVertexNormals();
    const band = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: 0xdcdde0, roughness: 0.92, side: THREE.DoubleSide }));
    quest.add(band);
  }

  // visore con il frontale in vetro, appoggiato sopra e inclinato all'indietro
  const glassSet = new THREE.Group();
  // maschera: profilo dagli angoli molto arrotondati, bordi a cuscino e curvata ai lati per avvolgere il viso
  const refine = (src: THREE.BufferGeometry, maxEdge: number) => {
    // spezza in quattro i triangoli con un lato più lungo di maxEdge (posizioni e uv), così la curvatura resta liscia
    let P = Array.from(src.toNonIndexed().attributes.position.array as ArrayLike<number>);
    let U = Array.from(src.toNonIndexed().attributes.uv.array as ArrayLike<number>);
    for (let it = 0; it < 5; it++) {
      const P2: number[] = [], U2: number[] = [];
      let split = false;
      for (let t = 0; t < P.length; t += 9) {
        const v = [0, 1, 2].map((k) => new THREE.Vector3(P[t + k * 3], P[t + k * 3 + 1], P[t + k * 3 + 2]));
        const u = [0, 1, 2].map((k) => new THREE.Vector2(U[(t / 3) * 2 + k * 2], U[(t / 3) * 2 + k * 2 + 1]));
        const long = Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0]));
        const push = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ua: THREE.Vector2, ub: THREE.Vector2, uc: THREE.Vector2) => {
          P2.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); U2.push(ua.x, ua.y, ub.x, ub.y, uc.x, uc.y);
        };
        if (long <= maxEdge) { push(v[0], v[1], v[2], u[0], u[1], u[2]); continue; }
        split = true;
        const m = [v[0].clone().lerp(v[1], 0.5), v[1].clone().lerp(v[2], 0.5), v[2].clone().lerp(v[0], 0.5)];
        const mu = [u[0].clone().lerp(u[1], 0.5), u[1].clone().lerp(u[2], 0.5), u[2].clone().lerp(u[0], 0.5)];
        push(v[0], m[0], m[2], u[0], mu[0], mu[2]); push(m[0], v[1], m[1], mu[0], u[1], mu[1]);
        push(m[2], m[1], v[2], mu[2], mu[1], u[2]); push(m[0], m[1], m[2], mu[0], mu[1], mu[2]);
      }
      P = P2; U = U2;
      if (!split) break;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    return out;
  };
  const goggle = (w: number, h: number, r: number, depth: number, bevel: number, wrap: number, notch = 0) => {
    const sh = new THREE.Shape();
    const x0 = -w / 2, y0 = -h / 2;
    sh.moveTo(x0 + r, y0);
    if (notch) { sh.lineTo(-0.3, y0); sh.quadraticCurveTo(0, y0 + notch * 2, 0.3, y0); } // incavo per il naso
    sh.lineTo(-x0 - r, y0); sh.quadraticCurveTo(-x0, y0, -x0, y0 + r);
    sh.lineTo(-x0, -y0 - r); sh.quadraticCurveTo(-x0, -y0, -x0 - r, -y0);
    sh.lineTo(x0 + r, -y0); sh.quadraticCurveTo(x0, -y0, x0, -y0 - r);
    sh.lineTo(x0, y0 + r); sh.quadraticCurveTo(x0, y0, x0 + r, y0);
    let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 6, curveSegments: 16 });
    g.translate(0, 0, -depth / 2);
    g = refine(g, 0.1);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / (w / 2); pos.setZ(i, pos.getZ(i) - wrap * x * x); }
    g = mergeVertices(g, 1e-4);
    g.computeVertexNormals();
    return g;
  };
  const seal = new THREE.Mesh(goggle(1.78, 0.74, 0.32, 0.5, 0.1, 0.22, 0.1), mat(0xc4c6c9, 0.95));
  seal.position.z = -0.26;
  const frameRing = new THREE.Mesh(goggle(2.02, 0.94, 0.4, 0.06, 0.08, 0.27, 0.14), mat(0xc9ccd0, 0.28, { metalness: 0.7 }));
  // vetro: nero profondo, fascia di riflesso chiara in alto e piccole lenti agli angoli in basso (come nel modello)
  const glassTex = canvasTexture(512, 224, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 224);
    g.addColorStop(0, '#2a2f40'); g.addColorStop(0.45, '#10121a'); g.addColorStop(1, '#0b0c13'); // vetro grigio-blu scuro, non nero: riflette la stanza chiara
    c.fillStyle = g; c.fillRect(0, 0, 512, 224);
    const hl = c.createLinearGradient(0, 14, 0, 50); // fascia di luce morbida lungo il bordo alto
    hl.addColorStop(0, 'rgba(205,212,232,0.9)'); hl.addColorStop(1, 'rgba(165,175,205,0)');
    c.fillStyle = hl; c.beginPath(); c.roundRect(60, 12, 392, 60, 26); c.fill();
    for (const [x, y, r] of [[78, 170, 11], [150, 190, 12], [188, 196, 11], [324, 196, 11], [362, 190, 12], [434, 170, 11]]) { // lenti dei sensori
      c.fillStyle = '#12131c'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(70,74,96,0.4)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = 'rgba(160,170,210,0.25)'; c.beginPath(); c.arc(x - 3, y - 3, 1.5, 0, Math.PI * 2); c.fill();
    }
  }, 0);
  glassTex.wrapS = glassTex.wrapT = THREE.ClampToEdgeWrapping;
  glassTex.repeat.set(1 / 1.9, 1 / 0.84); glassTex.offset.set(0.5, 0.5); // la forma è in unità: la texture la copre tutta
  const glass = new THREE.Mesh(goggle(1.9, 0.84, 0.38, 0.06, 0.12, 0.27, 0.12),
    new THREE.MeshPhysicalMaterial({ map: glassTex, color: 0xffffff, roughness: 0.06, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2 }));
  glass.position.z = 0.07;
  glassSet.add(seal, frameRing, glass);
  // tasto sul bordo alto e ghiera sul lato destro, in alluminio (solo forme, nessun marchio)
  const alu = new THREE.MeshStandardMaterial({ color: 0xcfd1d4, roughness: 0.3, metalness: 0.6 });
  const topBtn = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.07, 0.14, 3, 0.03), alu);
  topBtn.position.set(-0.6, 0.5, -0.02);
  topBtn.rotation.x = 0.1;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 24), alu);
  crown.rotation.z = Math.PI / 2;
  crown.position.set(0.98, 0.3, -0.08);
  glassSet.add(topBtn, crown);
  // cuscino in tessuto grigio dietro la cornice, con il bordo scuro in fondo
  const rimBack = new THREE.Mesh(goggle(1.82, 0.78, 0.34, 0.06, 0.04, 0.2, 0.1), mat(0x8d9094, 0.9));
  rimBack.position.z = -0.78;
  glassSet.add(rimBack);
  // fascia a coste (anello imbottito che gira dietro), barre bianche con tampone e rotella
  const knit = canvasTexture(256, 32, (c) => {
    c.fillStyle = '#9ea1a6'; c.fillRect(0, 0, 256, 32);
    for (let x = 0; x < 256; x += 16) { // ogni costa è un cilindro: chiaro al centro, scuro ai lati
      const g = c.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, '#a4a7ab'); g.addColorStop(0.5, '#dcdee1'); g.addColorStop(1, '#a4a7ab');
      c.fillStyle = g; c.fillRect(x, 0, 16, 32);
    }
    c.fillStyle = '#e8742c';
    for (let x = 0; x < 256; x += 16) c.fillRect(x + 6, 15, 4, 3); // puntini di cucitura arancioni
  }, 6);
  knit.wrapS = THREE.RepeatWrapping;
  knit.repeat.set(1, 1);
  // nastro imbottito: mezza ellisse dietro, da una rotella all'altra; sezione ovale (larga e sottile)
  const ribbon = (rx: number, rz: number, cz: number, halfW: number, halfT: number) => {
    const N = 96, M = 16, P: number[] = [], U: number[] = [], I: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI;
      const cx = rx * Math.cos(t), cy = 0.02, czz = cz - rz * Math.sin(t);
      const nx = Math.cos(t) / rx, nz = -Math.sin(t) / rz, nl = Math.hypot(nx, nz); // normale verso l'esterno dell'ellisse
      for (let j = 0; j <= M; j++) {
        const f = (j / M) * Math.PI * 2;
        const ox = (nx / nl) * Math.sin(f) * halfT, oz = (nz / nl) * Math.sin(f) * halfT, oy = Math.cos(f) * halfW;
        P.push(cx + ox, cy + oy, czz + oz); U.push(i / N, j / M);
      }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const a0 = i * (M + 1) + j, b0 = a0 + M + 1;
      I.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I); g.computeVertexNormals();
    return g;
  };
  const knitBand = new THREE.Mesh(ribbon(1.06, 1.05, -1.62, 0.27, 0.09),
    new THREE.MeshStandardMaterial({ map: knit, color: 0xffffff, roughness: 1, side: THREE.DoubleSide }));
  glassSet.add(knitBand);
  const dialMat = mat(0xe9eaec, 0.5);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.3, 1.5, 4, 0.07), whitePlastic);
    arm.position.set(side * 0.97, 0.02, -0.85);
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.44, 0.72, 4, 0.12), whitePlastic);
    pad.position.set(side * 1.04, 0.03, -0.85);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 48), dialMat);
    dial.rotation.z = Math.PI / 2;
    dial.position.set(side * 1.06, 0.02, -1.62);
    glassSet.add(arm, pad, dial);
  }
  glassSet.position.set(0, 1.47, -0.3); // come nella foto 5_end: dritto sopra il Quest, inclinato all'indietro, poggiato sul corpo bianco
  glassSet.scale.setScalar(0.85);
  glassSet.rotation.set(-0.5, 0, 0);

  headset.add(quest, glassSet);
  headset.position.set(1.0, 0, 0.3); // di lato, a sinistra del MacBook (a destra c'è il divano); avanti, così le fasce dietro restano fuori dal muro
  headset.scale.setScalar(0.7);
  headset.rotation.y = 0.55; // di tre quarti verso destra, come nella foto
  headset.name = 'visore';
  add(headset, 'visore');
  anchor(headset, 'visore', 1.1, 2.0, 0.4);
  const headsetEye = () => {
    headset.updateMatrixWorld(true);
    return {
      pos: new THREE.Vector3(0, 1.75, 1.3).applyMatrix4(headset.matrixWorld),
      look: new THREE.Vector3(0, 1.45, 0).applyMatrix4(headset.matrixWorld),
    };
  };

  /* Divano arancione con i personaggi Dexin */
  const sofa = new THREE.Group();
  const orange = mat(0xff8a1e, 0.55);
  const seat = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.5, 1.3, 4, 0.14), orange);
  seat.position.y = 0.35;
  const back = new THREE.Mesh(new RoundedBoxGeometry(3.4, 1.0, 0.5, 5, 0.18), orange);
  back.position.set(0, 0.9, -0.5);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.02), mat(0x5a3f2b, 0.6));
  trim.position.set(0, 0.22, 0.66);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.85, 1.4, 5, 0.2), orange);
    arm.position.set(side * 1.7, 0.52, 0);
    sofa.add(arm);
  }
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshStandardMaterial({ map: plaqueTexture(), roughness: 0.4 }));
  plaque.position.set(0, 0.36, 0.66);
  const rimMat = mat(0xd9690c, 0.6);
  const rim = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.1, 0.46, 3, 0.04), rimMat);
  rim.position.set(0, 1.42, -0.5);
  const slotMat = mat(0x6b2f06, 0.8);
  for (const sx of [-0.95, 0, 0.95]) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.12), slotMat);
    slot.position.set(sx, 1.48, -0.5);
    sofa.add(slot);
  }
  sofa.add(seat, back, trim, plaque, rim);
  sofa.position.set(10.7, 0, 0.85); // come nella foto 5_end: staccato dal Quest, in avanti, prima dell'omino e dei libri
  sofa.scale.setScalar(0.79);
  sofa.rotation.y = -0.3; // girato: il lato destro è più vicino alla camera, come nella foto
  sofa.name = 'divano';
  add(sofa, 'divano');
  anchor(sofa, 'zone:team', 0.4, 2.6, 0.1);

  // tre statuine del team sul divano. Le teste sono su un perno, per dondolare.
  const heads: Record<string, THREE.Object3D> = {};

  // Giuseppe: statuina "chibi" in piedi, rifatta da zero sulla foto del Funko (senza scatola, logo, base né chitarra).
  // Proporzioni misurate dalla foto: capelli+testa+barba ≈ 60% dell'altezza, busto corto, gambe dritte, mani sui fianchi.
  const giuseppe = (id: string, x: number) => {
    const g = new THREE.Group();
    const sk = mat(0xf5d0a8, 0.55, { emissive: 0x3a2412 });
    const V = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c);
    const limb = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
      const len = a.distanceTo(b), l = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 6, 12), m);
      l.position.copy(a).lerp(b, 0.5);
      l.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      return l;
    };
    // corpo: un solo volume morbido, con le forme semplici fuse tra loro (busto, spalle, bacino, gambe, scarpe, braccia, pugni)
    {
      const bc: number[][] = [], be: number[][] = [];
      const prim: { c: boolean; p: number[]; gid: number }[] = []; // gid: 0 maglia, 1 jeans, 2 scarpe, 3 pelle
      const C = (a: number[], b: number[], r1: number, r2: number, gid: number) => { bc.push([...a, ...b, r1, r2]); prim.push({ c: true, p: [...a, ...b, r1, r2], gid }); };
      const E = (c: number[], r: number[], gid: number) => { be.push([...c, ...r]); prim.push({ c: false, p: [...c, ...r], gid }); };
      E([0, 0.645, 0], [0.27, 0.15, 0.19], 0); // busto corto
      E([0, 0.71, 0], [0.25, 0.09, 0.17], 0); // spalle: la testa ci poggia sopra
      E([0, 0.42, 0], [0.235, 0.12, 0.17], 1); // bacino
      for (const sd of [-1, 1]) {
        C([sd * 0.115, 0.44, 0], [sd * 0.12, 0.12, 0], 0.1, 0.09, 1); // gamba dritta, con un piccolo spazio in mezzo
        E([sd * 0.125, 0.065, 0.07], [0.105, 0.065, 0.18], 2); // scarpa tonda
      }
      const bodyGeo = sculpt(bc, be, { h: 0.022, x0: -0.4, y0: -0.02, z0: -0.3, nx: 37, ny: 46, nz: 30, k: 0.04, jitter: 0, smooth: true });
      const cols: number[] = [], pal = [new THREE.Color(0x2a2a2f), new THREE.Color(0x4d5566), new THREE.Color(0x1d1d20), new THREE.Color(0xffd6b0)], bp = bodyGeo.attributes.position;
      for (let i = 0; i < bp.count; i++) { // ogni punto prende il colore della forma più vicina
        let best = 1e9, gid = 0;
        for (const q of prim) {
          let dd: number;
          if (q.c) {
            const p = q.p, bx = p[3] - p[0], by = p[4] - p[1], bz = p[5] - p[2], ax = bp.getX(i) - p[0], ay = bp.getY(i) - p[1], az = bp.getZ(i) - p[2];
            const t = Math.min(1, Math.max(0, (ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz)));
            dd = Math.hypot(ax - bx * t, ay - by * t, az - bz * t) - (p[6] + (p[7] - p[6]) * t);
          } else {
            const p = q.p, qx = (bp.getX(i) - p[0]) / p[3], qy = (bp.getY(i) - p[1]) / p[4], qz = (bp.getZ(i) - p[2]) / p[5];
            dd = (Math.hypot(qx, qy, qz) - 1) * Math.min(p[3], p[4], p[5]);
          }
          if (dd < best) { best = dd; gid = q.gid; }
        }
        cols.push(pal[gid].r, pal[gid].g, pal[gid].b);
      }
      bodyGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      g.add(new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, emissive: 0x15151a })));
    }
    // braccia separate dal busto: manica corta con il bordo netto, braccio di pelle, mano sul fianco
    {
      const shirtM = new THREE.MeshStandardMaterial({ color: 0x2a2a2f, roughness: 0.65, emissive: 0x15151a });
      for (const sd of [-1, 1]) {
        const sA = V(sd * 0.27, 0.73, 0), sB = V(sd * 0.345, 0.625, 0);
        const slLen = sA.distanceTo(sB);
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.108, slLen, 32, 1), shirtM); // cilindro con i bordi netti
        sleeve.position.copy(sA).lerp(sB, 0.5); sleeve.quaternion.setFromUnitVectors(V(0, 1, 0), sB.clone().sub(sA).normalize());
        // braccio di pelle: un solo volume morbido (braccio spesso, avambraccio che si assottiglia, mano appoggiata al fianco)
        const arm = sculpt([[sd * 0.325, 0.64, 0, sd * 0.37, 0.54, -0.01, 0.078, 0.074], [sd * 0.37, 0.54, -0.01, sd * 0.275, 0.465, 0.02, 0.074, 0.058]],
          [[sd * 0.25, 0.445, 0.03, 0.05, 0.08, 0.06]], { h: 0.018, x0: sd > 0 ? 0.2 : -0.56, y0: 0.32, z0: -0.16, nx: 20, ny: 20, nz: 18, k: 0.03, jitter: 0, smooth: true });
        const armM = new THREE.Mesh(arm, sk);
        g.add(sleeve, armM);
      }
    }
    // testa: origine al centro del cranio
    const pivot = new THREE.Group();
    pivot.position.y = 1.215; pivot.scale.setScalar(0.88); // testa+capelli+barba ≈ 59% dell'altezza, come nella foto
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 44, 32), sk);
    head.scale.set(1.08, 0.98, 1.0);
    pivot.add(head);
    const eyeM = mat(0x000000, 0.08);
    for (const sd of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 18), eyeM); // occhi grandi, tondi e lucidi
      eye.scale.set(1, 1, 0.85); eye.position.set(sd * 0.205, -0.05, 0.46); eye.rotation.y = sd * 0.4;
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), mat(0xffffff, 0.2));
      shine.position.set(0.035, 0.045, 0.1); eye.add(shine);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), sk);
      ear.scale.set(0.5, 1, 0.8); ear.position.set(sd * 0.545, -0.03, -0.01);
      const brow = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(-0.12, -0.012, 0), V(0, 0.04, 0), V(0.12, -0.012, 0)), 10, 0.017, 6), mat(0x7b746d, 0.8));
      brow.position.set(sd * 0.23, 0.27, 0.375); brow.rotation.set(0, sd * 0.55, -sd * 0.16); // sopracciglia sottili e arcuate
      pivot.add(eye, ear, brow);
    }
    // occhiali rettangolari tartarugati, con le lenti trasparenti e i ribattini
    const rr = (w: number, h: number, r: number, path: THREE.Path | THREE.Shape) => { path.moveTo(-w / 2 + r, -h / 2); path.lineTo(w / 2 - r, -h / 2); path.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); path.lineTo(w / 2, h / 2 - r); path.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); path.lineTo(-w / 2 + r, h / 2); path.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); path.lineTo(-w / 2, -h / 2 + r); path.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); };
    const fs = new THREE.Shape(); rr(0.43, 0.31, 0.06, fs); const fh = new THREE.Path(); rr(0.34, 0.22, 0.04, fh); fs.holes.push(fh);
    const frameG = new THREE.ExtrudeGeometry(fs, { depth: 0.05, bevelEnabled: false });
    const tortTex = canvasTexture(256, 128, (c) => {
      c.fillStyle = '#4a2512'; c.fillRect(0, 0, 256, 128);
      const r2 = (n: number) => { const v = Math.sin(n * 91.7 + 13.3) * 43758.5453; return v - Math.floor(v); };
      for (let i = 0; i < 70; i++) { c.globalAlpha = 0.3; c.fillStyle = i % 3 ? '#7a4220' : '#2a140a'; c.beginPath(); c.ellipse(r2(i) * 256, r2(i + 50) * 128, 6 + r2(i + 9) * 18, 4 + r2(i + 30) * 10, r2(i + 7) * 3, 0, Math.PI * 2); c.fill(); }
      c.globalAlpha = 1;
    }, 0);
    tortTex.wrapS = tortTex.wrapT = THREE.RepeatWrapping; tortTex.repeat.set(2, 2);
    const tort = new THREE.MeshStandardMaterial({ map: tortTex, roughness: 0.3, emissive: 0x2a1408 });
    const lensM = new THREE.MeshStandardMaterial({ color: 0xffeadb, roughness: 0.1, transparent: true, opacity: 0.06, depthWrite: false });
    const metal = new THREE.MeshStandardMaterial({ color: 0xd8d9dc, roughness: 0.25, metalness: 0.9 });
    for (const sd of [-1, 1]) {
      const fr = new THREE.Mesh(frameG, tort);
      fr.position.set(sd * 0.225, -0.04, 0.555); fr.rotation.y = sd * 0.4;
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), metal); rivet.position.set(sd * 0.2, 0.11, 0.055); fr.add(rivet);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), lensM);
      lens.position.set(0, 0, 0.03); fr.add(lens);
      const temple = limb(V(sd * 0.42, 0.0, 0.42), V(sd * 0.55, -0.02, 0.0), 0.02, tort);
      pivot.add(fr, temple);
    }
    const bridgeG = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), tort);
    bridgeG.position.set(0, 0.03, 0.585); pivot.add(bridgeG);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), sk); // nasino a cuneo
    nose.scale.set(0.85, 1.15, 1.1); nose.position.set(0, -0.15, 0.5); pivot.add(nose);
    const mouthPatch = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), sk); // pelle intorno alla bocca, tra baffi e barba
    mouthPatch.scale.set(0.18, 0.07, 0.07); mouthPatch.position.set(0, -0.265, 0.5); pivot.add(mouthPatch);
    const smileSh = new THREE.Shape(); // sorriso con i denti
    smileSh.moveTo(-0.075, 0.01); smileSh.quadraticCurveTo(0, -0.085, 0.075, 0.01); smileSh.quadraticCurveTo(0, -0.03, -0.075, 0.01);
    const smileOut = new THREE.Mesh(new THREE.ShapeGeometry(smileSh), mat(0x5a2a26, 0.6)); smileOut.scale.setScalar(1.12); smileOut.position.set(0, -0.225, 0.568);
    const smile = new THREE.Mesh(new THREE.ShapeGeometry(smileSh), mat(0xf8f3ec, 0.35)); smile.position.set(0, -0.223, 0.57);
    pivot.add(smileOut, smile);
    // capelli e barba scolpiti (campo di distanze): onde e ricci come nella statuina
    {
      const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
      const hc: number[][] = [], he: number[][] = [];
      const hcap = (pts: number[][], r1: number, r2 = r1) => { for (let i = 0; i < pts.length - 1; i++) hc.push([...pts[i], ...pts[i + 1], r1 + (r2 - r1) * (i / (pts.length - 1)), r1 + (r2 - r1) * ((i + 1) / (pts.length - 1))]); };
      const USE_RIB = false, rib: { pts: number[][]; w: number; flat?: boolean }[] = [];
      // onde a S verticali: la massa dei capelli ha creste che salgono dall'attaccatura, come nella statuina
      const wavePh = (x: number, y: number, z: number) => { return x * 15 + 1.4 * Math.sin(y * 7 + x * 3) + y * 4 - Math.max(0, -z - 0.1) * 6; };
      const waveAmp = (y: number, z: number) => (z > -0.45 ? 1 : 0.5) * Math.min(1, Math.max(0, (y - 0.12) / 0.16));
      he.push([0, 0.3, -0.2, 0.49, 0.3, 0.46]); // volume di base arretrato: fronte libera, attaccatura alta
      // ciocche a nastro che partono dall'attaccatura, ondeggiano sopra la testa e scendono dietro
      const lock = (a0: number, ph: number, R: number, r1: number, psi0: number) => {
        const pts: number[][] = [];
        for (let k = 0; k <= 9; k++) {
          const u = k / 9, psi = psi0 - u * 1.55, al = a0 * (1 - 0.08 * u) + 0.15 * Math.sin(u * 8.5 + ph), rr = R + 0.05 * Math.sin(Math.PI * u) + 0.015 * Math.sin(u * 9 + ph * 2);
          pts.push([1.06 * rr * Math.sin(psi) * Math.sin(al), 0.12 + 0.95 * rr * Math.cos(psi), -0.05 + rr * Math.sin(psi) * Math.cos(al)]);
        }
        if (USE_RIB) rib.push({ pts, w: r1 });
      };
      for (let i = 0; i < 24; i++) {
        const a0 = -1.45 + (i / 23) * 2.9, ph = a0 * 2.2 + 0.5 * Math.sin(i * 2.1), edge = Math.pow(Math.abs(a0) / 1.45, 2); // attaccatura alta al centro, più bassa ai lati
        lock(a0, ph, [0.6, 0.63, 0.615][i % 3], 0.055, 0.8 + 0.3 * edge + 0.05 * rnd(i + 40));
      }
      for (let i = 0; i < 12; i++) { const a0 = -1.2 + (i / 11) * 2.4; lock(a0 + 0.05, a0 * 2.2 + 1.5, 0.66, 0.045, 0.98 + 0.1 * Math.pow(Math.abs(a0) / 1.2, 2)); } // secondo strato
      for (let i = 0; i < 11; i++) { // ricci che si arricciano sul bordo alto
        const t = -1.35 + (i / 10) * 2.7, R = 0.6, o = [1.06 * R * Math.sin(t), 0.12 + 0.95 * R * Math.cos(t)], ou = [Math.sin(t), Math.cos(t)], cx = o[0] + ou[0] * 0.05, cy = o[1] + ou[1] * 0.05, dir = i % 2 ? 1 : -1, pts: number[][] = [];
        for (let j = 0; j <= 7; j++) { const th = t * -1 + dir * j * 0.75 + 1.2, rho = 0.095 * (1 - j / 10); pts.push([cx + rho * Math.cos(th), cy + rho * Math.sin(th), -0.03]); }
        if (USE_RIB) rib.push({ pts, w: 0.05, flat: true });
      }
      // riccioli a cavatappi: tanti piccoli anelli che coprono la testa, ognuno ben separato dagli altri
      {
        let cn = 0;
        const rows = [0.86, 0.64, 0.42, 0.2, -0.02, -0.24, 1.12, 1.36, 1.6];
        rows.forEach((psi, ri) => {
          const side = psi > 0.95, n = side ? 6 : Math.max(5, Math.round(12 * Math.sin(psi + 0.35))), span = side ? 0.5 : ri === 0 ? 1.35 : 1.62;
          for (let ci = 0; ci < n; ci++) {
            const al = (side ? (ci < n / 2 ? -1 : 1) * (1.25 + 0.3 * (ci % (n / 2))) : -span + ((ci + (ri % 2) * 0.5) / (n - 0.5)) * 2 * span) + 0.05 * (rnd(cn * 3) - 0.5), ps = psi + 0.06 * (rnd(cn * 3 + 1) - 0.5), R = 0.52;
            const ctr = [1.06 * R * Math.sin(ps) * Math.sin(al), 0.12 + 0.95 * R * Math.cos(ps), -0.05 + R * Math.sin(ps) * Math.cos(al)];
            const nrm = new THREE.Vector3(Math.sin(ps) * Math.sin(al), Math.cos(ps), Math.sin(ps) * Math.cos(al)).normalize();
            const e1 = new THREE.Vector3().crossVectors(nrm, new THREE.Vector3(0.3, 1, 0.2)).normalize(), e2 = new THREE.Vector3().crossVectors(nrm, e1).normalize();
            const rot = rnd(cn * 3 + 2) * 6.28, dirn = cn % 2 ? 1 : -1, pts: number[][] = [];
            for (let j = 0; j <= 8; j++) {
              const th = rot + dirn * j * 0.78, rho = 0.09 * (1 - 0.04 * j), lift = 0.012 * j;
              pts.push([ctr[0] + (e1.x * Math.cos(th) + e2.x * Math.sin(th)) * rho + nrm.x * lift, ctr[1] + (e1.y * Math.cos(th) + e2.y * Math.sin(th)) * rho + nrm.y * lift, ctr[2] + (e1.z * Math.cos(th) + e2.z * Math.sin(th)) * rho + nrm.z * lift]);
            }
            hcap(pts, 0.052, 0.038);
            cn++;
          }
        });
      }
      for (const sd of [-1, 1]) { // ricci che escono ai lati e dietro le orecchie
        // ciocche laterali: scendono verso l'orecchio con un'onda e finiscono con un ricciolo verso l'esterno
        for (let j = 0; j < 3; j++) {
          const z = 0.18 - j * 0.16, y0 = 0.58 - 0.03 * j, sw = sd * 0.04;
          if (USE_RIB) rib.push({ w: 0.05, pts: [[sd * (0.28 + 0.03 * j), y0 + 0.06, z], [sd * (0.45 + sw), y0 - 0.08, z - 0.02], [sd * (0.56), y0 - 0.26, z + 0.03], [sd * 0.58, y0 - 0.4, z - 0.02], [sd * 0.66, y0 - 0.47, z - 0.05], [sd * 0.7, y0 - 0.41, z - 0.06]] });
        }
        hcap([[sd * 0.47, 0.28, 0.0], [sd * 0.53, 0.08, 0.0], [sd * 0.5, -0.1, 0.08]], 0.07, 0.055); // basette
        hcap([[sd * 0.5, -0.08, 0.1], [sd * 0.5, -0.3, 0.17]], 0.055, 0.055);
      }
      const hairGeo = sculpt(hc, he, { h: 0.024, x0: -0.8, y0: -0.3, z0: -0.82, nx: 67, ny: 52, nz: 69, k: 0.025, jitter: 0, smooth: true, disp: (x, y, z) => 0 * waveAmp(y, z) * Math.sin(wavePh(x, y, z)) });
      { // creste più chiare, solchi più scuri
        const hp = hairGeo.attributes.position, hcols: number[] = [], dark = new THREE.Color(0x141313), light = new THREE.Color(0x45434a), q = new THREE.Color();
        for (let i = 0; i < hp.count; i++) {
          const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i), t = (Math.hypot(x / 1.06, (y - 0.12) / 0.95, z + 0.05) - 0.5) / 0.1;
          q.copy(dark).lerp(light, Math.min(1, Math.max(0, t)));
          hcols.push(q.r, q.g, q.b);
        }
        hairGeo.setAttribute('color', new THREE.Float32BufferAttribute(hcols, 3));
      }
      const hairMesh = new THREE.Mesh(hairGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, emissive: 0x0e0e0e }));
      pivot.add(hairMesh);
      // ciocche a nastro: strisce piatte e curve sopra la base, con la punta che si assottiglia
      {
        const pos: number[] = [], idx: number[] = [], col: number[] = [], cc2 = new THREE.Color();
        const ctr = new THREE.Vector3(0, 0.12, -0.05), SEG = 30, RING = 10;
        rib.forEach((rb, li) => {
          const curve = new THREE.CatmullRomCurve3(rb.pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])));
          const tone = 0.55 + 0.45 * rnd(li + 77), base0 = pos.length / 3;
          for (let sI = 0; sI <= SEG; sI++) {
            const u = sI / SEG, c = curve.getPoint(u), T = curve.getTangent(u), Nn = c.clone().sub(ctr).normalize();
            const B = new THREE.Vector3().crossVectors(T, Nn).normalize(), N2 = new THREE.Vector3().crossVectors(B, T).normalize();
            const tp = Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.02)), 0.5), w = rb.w * (rb.flat ? 1.0 : 1.7) * (0.35 + 0.65 * tp), th = rb.w * (rb.flat ? 1.5 : 0.7) * (0.4 + 0.6 * tp);
            for (let a = 0; a < RING; a++) {
              const an = (a / RING) * Math.PI * 2, cx = Math.cos(an), sy = Math.sin(an);
              pos.push(c.x + B.x * w * cx + N2.x * th * sy, c.y + B.y * w * cx + N2.y * th * sy, c.z + B.z * w * cx + N2.z * th * sy);
              cc2.set(0x5a5654).lerp(new THREE.Color(0xa09c98), (rb.flat ? 0.55 : Math.max(0, sy)) * tone * (0.6 + 0.4 * Math.cos(an * 2 + li)));
              col.push(cc2.r, cc2.g, cc2.b);
            }
          }
          for (let sI = 0; sI < SEG; sI++) for (let a = 0; a < RING; a++) {
            const i0 = base0 + sI * RING + a, i1 = base0 + sI * RING + ((a + 1) % RING), i2 = i0 + RING, i3 = i1 + RING;
            idx.push(i0, i2, i1, i1, i2, i3);
          }
        });
        const rg = new THREE.BufferGeometry();
        rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); rg.setIndex(idx); rg.computeVertexNormals();
        pivot.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: 0x1e1c1b })));
      }
      // barba: base sulla mascella, ciocche ondulate che scendono con le punte argentate, baffi con la punta all'insù
      const bc: number[][] = [], be: number[][] = [];
      const bcap = (pts: number[][], r1: number, r2 = r1) => { for (let i = 0; i < pts.length - 1; i++) bc.push([...pts[i], ...pts[i + 1], r1 + (r2 - r1) * (i / (pts.length - 1)), r1 + (r2 - r1) * ((i + 1) / (pts.length - 1))]); };
      be.push([0, -0.31, 0.0, 0.47, 0.19, 0.48]);
      // barba riccia: tanti piccoli ricci a cavatappi lungo mascella e mento (la zona della bocca resta libera)
      {
        let bn = 0;
        ([[-0.18, 0.95, 1.5], [-0.27, 0.8, 1.55], [-0.35, 0, 1.45], [-0.41, 0, 1.3], [-0.46, 0, 0.95]] as number[][]).forEach(([ys, a0, a1], ri) => {
          const n = Math.round((a1 - a0) * 2 / 0.2) + 1;
          for (const sg of a0 > 0 ? [-1, 1] : [0]) for (let ci = 0; ci < (sg ? Math.ceil(n / 2) : n); ci++) {
            const al = sg ? sg * (a0 + (ci / Math.max(1, Math.ceil(n / 2) - 1)) * (a1 - a0)) : -a1 + ((ci + (ri % 2) * 0.5) / (n - 0.5)) * 2 * a1;
            const R = 0.46 - 0.01 * ri, ctr = [R * Math.sin(al), ys + 0.012 * (rnd(bn * 5) - 0.5), R * Math.cos(al) + 0.03];
            const nrm = new THREE.Vector3(Math.sin(al), -0.15, Math.cos(al)).normalize(), e1 = new THREE.Vector3(Math.cos(al), 0, -Math.sin(al)), e2 = new THREE.Vector3(0, 1, 0);
            const rot = rnd(bn * 5 + 1) * 6.28, dirn = bn % 2 ? 1 : -1, pts: number[][] = [];
            for (let j = 0; j <= 8; j++) {
              const th = rot + dirn * j * 0.8, rho = 0.075 * (1 - 0.04 * j), lift = 0.01 * j;
              pts.push([ctr[0] + (e1.x * Math.cos(th) + e2.x * Math.sin(th)) * rho + nrm.x * lift, ctr[1] + (e1.y * Math.cos(th) + e2.y * Math.sin(th)) * rho + nrm.y * lift, ctr[2] + (e1.z * Math.cos(th) + e2.z * Math.sin(th)) * rho + nrm.z * lift]);
            }
            bcap(pts, 0.044, 0.032);
            bn++;
          }
        });
      }
      for (const sd of [-1, 1]) bcap([[sd * 0.43, 0.0, 0.14], [sd * 0.41, -0.18, 0.2], [sd * 0.37, -0.3, 0.26]], 0.062, 0.066); // guance piene sotto gli occhiali
      for (const sd of [-1, 1]) bcap([[sd * 0.03, -0.205, 0.525], [sd * 0.13, -0.225, 0.54], [sd * 0.24, -0.245, 0.5], [sd * 0.31, -0.21, 0.45], [sd * 0.31, -0.15, 0.44]], 0.04, 0.026); // baffi con la punta all'insù
      const beardGeo = sculpt(bc, be, { h: 0.022, x0: -0.74, y0: -0.92, z0: -0.4, nx: 68, ny: 50, nz: 52, k: 0.018, jitter: 0, smooth: true });
      const bp = beardGeo.attributes.position, cols: number[] = [], base = new THREE.Color(0x30292a), tip = new THREE.Color(0xc4c0bb), cc = new THREE.Color();
      for (let i = 0; i < bp.count; i++) {
        const y = bp.getY(i), t = Math.min(1, Math.max(0, (-0.46 - 0.025 * Math.sin(bp.getX(i) * 53 + bp.getZ(i) * 31) - y) / 0.03));
        cc.copy(base).lerp(tip, t);
        if (y > -0.3 && bp.getZ(i) > 0.3 && Math.abs(bp.getX(i)) < 0.4) cc.set(0x2e2723); // baffi scuri
        cols.push(cc.r, cc.g, cc.b);
      }
      beardGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      pivot.add(new THREE.Mesh(beardGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, emissive: 0x14110f })));
    }
    g.add(pivot);
    g.scale.setScalar(0.72); // 1,76 di statuina → alta quanto gli altri due, ma con la testa più grande
    g.position.set(x, 0.6, 0.12);
    heads[id] = pivot;
    shadowed(g);
    pickable(g, id);
    sofa.add(g);
    anchor(g, id, 0, 1.6, 0.2);
  };
  giuseppe('persona-1', -0.97);
  const alessandra = (id: string, x: number) => {
    const g = new THREE.Group();
    const sk = mat(0xfbe3ca, 0.55, { emissive: 0x6a4630 });
    const V = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c);
    // corpo: un solo volume morbido, con le forme semplici fuse tra loro (busto, spalle, bacino, gambe, scarpe, braccia, pugni)
    {
      const bc: number[][] = [], be: number[][] = [];
      const prim: { c: boolean; p: number[]; gid: number }[] = []; // gid: 0 maglia, 1 jeans, 2 scarpe, 3 pelle
      const C = (a: number[], b: number[], r1: number, r2: number, gid: number) => { bc.push([...a, ...b, r1, r2]); prim.push({ c: true, p: [...a, ...b, r1, r2], gid }); };
      const E = (c: number[], r: number[], gid: number) => { be.push([...c, ...r]); prim.push({ c: false, p: [...c, ...r], gid }); };
      E([0, 0.645, 0], [0.235, 0.15, 0.17], 0); // busto corto e stretto
      E([0, 0.71, 0], [0.22, 0.085, 0.15], 0); // spalle: la testa ci poggia sopra
      E([0, 0.42, 0], [0.215, 0.12, 0.155], 1); // bacino
      for (const sd of [-1, 1]) {
        C([sd * 0.105, 0.44, 0], [sd * 0.11, 0.12, 0], 0.09, 0.082, 1); // gamba dritta, con un piccolo spazio in mezzo
        E([sd * 0.115, 0.065, 0.07], [0.095, 0.062, 0.17], 2); // scarpa tonda
      }
      const bodyGeo = sculpt(bc, be, { h: 0.022, x0: -0.4, y0: -0.02, z0: -0.3, nx: 37, ny: 46, nz: 30, k: 0.04, jitter: 0, smooth: true });
      const cols: number[] = [], pal = [new THREE.Color(0x1c1c20), new THREE.Color(0x2f3441), new THREE.Color(0x141416), new THREE.Color(0xffd6b0)], bp = bodyGeo.attributes.position;
      for (let i = 0; i < bp.count; i++) { // ogni punto prende il colore della forma più vicina
        let best = 1e9, gid = 0;
        for (const q of prim) {
          let dd: number;
          if (q.c) {
            const p = q.p, bx = p[3] - p[0], by = p[4] - p[1], bz = p[5] - p[2], ax = bp.getX(i) - p[0], ay = bp.getY(i) - p[1], az = bp.getZ(i) - p[2];
            const t = Math.min(1, Math.max(0, (ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz)));
            dd = Math.hypot(ax - bx * t, ay - by * t, az - bz * t) - (p[6] + (p[7] - p[6]) * t);
          } else {
            const p = q.p, qx = (bp.getX(i) - p[0]) / p[3], qy = (bp.getY(i) - p[1]) / p[4], qz = (bp.getZ(i) - p[2]) / p[5];
            dd = (Math.hypot(qx, qy, qz) - 1) * Math.min(p[3], p[4], p[5]);
          }
          if (dd < best) { best = dd; gid = q.gid; }
        }
        cols.push(pal[gid].r, pal[gid].g, pal[gid].b);
      }
      bodyGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      g.add(new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, emissive: 0x15151a })));
    }
    // braccia separate dal busto: manica corta con il bordo netto, braccio di pelle, mano sul fianco
    {
      const shirtM = new THREE.MeshStandardMaterial({ color: 0x1c1c20, roughness: 0.6, emissive: 0x101014 });
      for (const sd of [-1, 1]) {
        const sA = V(sd * 0.245, 0.73, 0), sB = V(sd * 0.32, 0.63, 0);
        const slLen = sA.distanceTo(sB);
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, slLen, 32, 1), shirtM); // cilindro con i bordi netti
        sleeve.position.copy(sA).lerp(sB, 0.5); sleeve.quaternion.setFromUnitVectors(V(0, 1, 0), sB.clone().sub(sA).normalize());
        // braccio di pelle: un solo volume morbido (braccio spesso, avambraccio che si assottiglia, mano appoggiata al fianco)
        const arm = sculpt([[sd * 0.3, 0.645, 0, sd * 0.345, 0.55, -0.01, 0.068, 0.064], [sd * 0.345, 0.55, -0.01, sd * 0.255, 0.47, 0.02, 0.064, 0.052]],
          [[sd * 0.235, 0.45, 0.03, 0.05, 0.075, 0.055]], { h: 0.018, x0: sd > 0 ? 0.2 : -0.56, y0: 0.32, z0: -0.16, nx: 20, ny: 20, nz: 18, k: 0.03, jitter: 0, smooth: true });
        const armM = new THREE.Mesh(arm, sk);
        g.add(sleeve, armM);
      }
    }
    // testa: origine al centro del cranio
    const pivot = new THREE.Group();
    pivot.position.y = 1.215; pivot.scale.setScalar(0.88);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 44, 32), sk);
    head.scale.set(1.08, 0.98, 1.0);
    { const hp = head.geometry.attributes.position; for (let i = 0; i < hp.count; i++) { const y = hp.getY(i); if (y < 0) { const f = 1 - 0.2 * Math.pow(-y / 0.5, 1.6); hp.setX(i, hp.getX(i) * f); } } head.geometry.computeVertexNormals(); } // viso che si stringe verso il mento
    pivot.add(head);
    const eyeM = mat(0x000000, 0.08);
    const lashM = mat(0x1a1818, 0.6);
    for (const sd of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.108, 28, 22), eyeM); // occhi grandi, quasi tondi e lucidi come nella reference
      eye.scale.set(1.0, 1.1, 0.55); eye.position.set(sd * 0.32, -0.04, 0.385); eye.rotation.y = sd * 0.5;
      const shine = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat(0xffffff, 0.2, { emissive: 0xaaaaaa }));
      shine.scale.set(0.028, 0.05, 0.008); shine.position.set(0.03, 0.03, 0.05); shine.rotation.z = -0.15; eye.add(shine);
      const shine2 = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), mat(0xffffff, 0.2, { emissive: 0x888888 }));
      shine2.position.set(-0.035, -0.06, 0.05); eye.add(shine2);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), sk);
      ear.scale.set(0.5, 1, 0.8); ear.position.set(sd * 0.545, -0.03, -0.01);
      const brow = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(-0.15, -0.012, 0), V(0, 0.035, 0), V(0.15, -0.015, 0)), 10, 0.014, 6), mat(0x86766b, 0.8));
      brow.position.set(sd * 0.28, 0.24, 0.36); brow.rotation.set(0, sd * 0.6, -sd * 0.12); // sopracciglia sottili e arcuate
      for (let q = 0; q < 3; q++) { // 3 ciglia sottili e corte sull'angolo esterno, come nella reference
        const ang = (14 + 20 * q) * Math.PI / 180, dir = (28 + 17 * q) * Math.PI / 180, L = 0.095 - 0.006 * q;
        const sx = 0.32 + Math.cos(ang) * 0.082, sy = -0.04 + Math.sin(ang) * 0.088;
        const cv = new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(sd * Math.cos(dir - 0.45) * L * 0.6, Math.sin(dir - 0.45) * L * 0.6, 0), V(sd * Math.cos(dir + 0.1) * L, Math.sin(dir + 0.1) * L, 0));
        const lg = new THREE.TubeGeometry(cv, 10, 0.0085, 6), lp = lg.attributes.position; // ciglia che si assottigliano verso la punta
        for (let r = 0; r <= 10; r++) { const c = cv.getPointAt(r / 10), f = Math.pow(1 - r / 10, 0.8) * 0.9 + 0.1; for (let m = 0; m <= 6; m++) { const n = r * 7 + m; lp.setXYZ(n, c.x + (lp.getX(n) - c.x) * f, c.y + (lp.getY(n) - c.y) * f, c.z + (lp.getZ(n) - c.z) * f); } }
        lg.computeVertexNormals();
        const lash = new THREE.Mesh(lg, lashM);
        lash.position.set(sd * sx, sy, 0.41 - 0.02 * q); lash.rotation.y = sd * 0.6; pivot.add(lash);
      }
      pivot.add(eye, ear, brow);
    }
    // naso a piccola piramide (cono) e labbra piatte rosa pesca, come nella reference
    const noseM = mat(0xfbe9d2, 0.6, { emissive: 0x6a4a34 });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.135, 24, 1), noseM);
    nose.scale.set(1, 1, 0.7); nose.position.set(0, -0.09, 0.485); nose.rotation.x = 0.4; pivot.add(nose);
    const lipM = mat(0xee9f8c, 0.5, { emissive: 0x8a4a3a });
    {
      const sh = new THREE.Shape();
      sh.moveTo(-0.118, 0.0);
      sh.quadraticCurveTo(-0.07, 0.034, -0.03, 0.038); sh.quadraticCurveTo(-0.012, 0.038, 0, 0.022); // arco di cupido
      sh.quadraticCurveTo(0.012, 0.038, 0.03, 0.038); sh.quadraticCurveTo(0.07, 0.034, 0.118, 0.0);
      sh.quadraticCurveTo(0.07, -0.065, 0, -0.065); sh.quadraticCurveTo(-0.07, -0.065, -0.118, 0.0);
      const lg = new THREE.ShapeGeometry(sh, 12), lp = lg.attributes.position, cy = -0.27;
      for (let k = 0; k < lp.count; k++) { // appoggia la forma alla curvatura della testa
        const x = lp.getX(k), y = lp.getY(k) + cy, v = y / 0.98, f = 1 - 0.2 * Math.pow(Math.abs(v) / 0.5, 1.6), u = x / (1.08 * f);
        lp.setZ(k, Math.sqrt(Math.max(0.01, 0.25 - u * u - v * v)) + 0.014); lp.setY(k, y);
      }
      lg.computeVertexNormals();
      pivot.add(new THREE.Mesh(lg, lipM));
    }
    // capelli lunghi e mossi, con la riga in mezzo, che scendono fino alle spalle
    {
      const hc: number[][] = [], he: number[][] = [];
      const hcap = (pts: number[][], r1: number, r2 = r1) => { for (let i = 0; i < pts.length - 1; i++) hc.push([...pts[i], ...pts[i + 1], r1 + (r2 - r1) * (i / (pts.length - 1)), r1 + (r2 - r1) * ((i + 1) / (pts.length - 1))]); };
      he.push([0, 0.2, -0.2, 0.56, 0.45, 0.52]); // calotta: fronte libera, attaccatura ad arco
      he.push([0, -0.2, -0.34, 0.6, 0.62, 0.3]); // volume dietro
      for (const sd of [-1, 1]) {
        hcap([[sd * 0.47, 0.28, -0.02], [sd * 0.58, 0.05, -0.04], [sd * 0.63, -0.25, -0.05], [sd * 0.62, -0.52, -0.04], [sd * 0.56, -0.76, 0.0]], 0.15, 0.12); // tenda laterale
        hcap([[sd * 0.42, 0.34, 0.12], [sd * 0.54, 0.12, 0.1], [sd * 0.57, -0.12, 0.08]], 0.11, 0.1); // ciocca davanti all'orecchio
      }
      const wave = (x: number, y: number) => Math.sin(y * 24 + x * 11 + 0.6 * Math.sin(y * 9));
      const hairGeo = sculpt(hc, he, { h: 0.022, x0: -0.9, y0: -0.95, z0: -0.62, nx: 82, ny: 78, nz: 58, k: 0.07, jitter: 0, smooth: true,
        disp: (x, y, z) => (y < 0.25 && Math.abs(x) > 0.38 ? -0.026 : -0.012) * wave(x, y) + 0.03 * Math.exp(-Math.pow(x / 0.028, 2)) * (y > 0.2 && z > -0.1 ? 1 : 0) });
      const hp = hairGeo.attributes.position, hcols: number[] = [], dk = new THREE.Color(0x4a403a), lt = new THREE.Color(0x7d7066), q = new THREE.Color();
      for (let i = 0; i < hp.count; i++) { q.copy(dk).lerp(lt, 0.5 + 0.5 * wave(hp.getX(i), hp.getY(i))); hcols.push(q.r, q.g, q.b); }
      hairGeo.setAttribute('color', new THREE.Float32BufferAttribute(hcols, 3));
      pivot.add(new THREE.Mesh(hairGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: 0x1a1512 })));
    }
    g.add(pivot);
    g.scale.setScalar(0.72);
    g.position.set(x, 0.6, 0.12);
    heads[id] = pivot;
    shadowed(g);
    pickable(g, id);
    sofa.add(g);
    anchor(g, id, 0, 1.6, 0.2);
  };
  const marialessia = (id: string, x: number) => {
    const g = new THREE.Group();
    const sk = mat(0xf8d4b0, 0.55, { emissive: 0x6a4228 });
    const V = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c);
    // corpo: un solo volume morbido, con le forme semplici fuse tra loro (busto, spalle, bacino, gambe, scarpe, braccia, pugni)
    {
      const bc: number[][] = [], be: number[][] = [];
      const prim: { c: boolean; p: number[]; gid: number }[] = []; // gid: 0 maglia, 1 jeans, 2 scarpe, 3 pelle
      const C = (a: number[], b: number[], r1: number, r2: number, gid: number) => { bc.push([...a, ...b, r1, r2]); prim.push({ c: true, p: [...a, ...b, r1, r2], gid }); };
      const E = (c: number[], r: number[], gid: number) => { be.push([...c, ...r]); prim.push({ c: false, p: [...c, ...r], gid }); };
      E([0, 0.645, 0], [0.235, 0.15, 0.17], 0); // busto corto e stretto
      E([0, 0.71, 0], [0.19, 0.08, 0.14], 0); // spalle: la testa ci poggia sopra
      E([0, 0.42, 0], [0.215, 0.12, 0.155], 1); // bacino
      for (const sd of [-1, 1]) {
        C([sd * 0.125, 0.44, 0], [sd * 0.13, 0.12, 0], 0.08, 0.092, 1); // gamba a zampa leggera, con un piccolo spazio in mezzo
        E([sd * 0.13, 0.078, 0.07], [0.09, 0.056, 0.17], 2); // scarpa tonda blu scuro
        E([sd * 0.13, 0.03, 0.07], [0.095, 0.042, 0.18], 4); // suola bianca
      }
      const bodyGeo = sculpt(bc, be, { h: 0.022, x0: -0.4, y0: -0.02, z0: -0.3, nx: 37, ny: 46, nz: 30, k: 0.04, jitter: 0, smooth: true });
      const cols: number[] = [], pal = [new THREE.Color(0x6a3a2c), new THREE.Color(0x4a6fa6), new THREE.Color(0x1b2236), new THREE.Color(0xffd6b0), new THREE.Color(0xf2f2f0)], bp = bodyGeo.attributes.position;
      for (let i = 0; i < bp.count; i++) { // ogni punto prende il colore della forma più vicina
        let best = 1e9, gid = 0;
        for (const q of prim) {
          let dd: number;
          if (q.c) {
            const p = q.p, bx = p[3] - p[0], by = p[4] - p[1], bz = p[5] - p[2], ax = bp.getX(i) - p[0], ay = bp.getY(i) - p[1], az = bp.getZ(i) - p[2];
            const t = Math.min(1, Math.max(0, (ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz)));
            dd = Math.hypot(ax - bx * t, ay - by * t, az - bz * t) - (p[6] + (p[7] - p[6]) * t);
          } else {
            const p = q.p, qx = (bp.getX(i) - p[0]) / p[3], qy = (bp.getY(i) - p[1]) / p[4], qz = (bp.getZ(i) - p[2]) / p[5];
            dd = (Math.hypot(qx, qy, qz) - 1) * Math.min(p[3], p[4], p[5]);
          }
          if (dd < best) { best = dd; gid = q.gid; }
        }
        cols.push(pal[gid].r, pal[gid].g, pal[gid].b);
      }
      bodyGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      g.add(new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, emissive: 0x1a1a20 })));
    }
    // braccia nude: a destra di chi guarda la mano sul fianco, a sinistra il braccio che pende lungo il corpo
    for (const sd of [-1, 1]) {
      const hip = sd > 0;
      const caps = hip ? [[sd * 0.27, 0.72, 0, sd * 0.345, 0.56, -0.01, 0.072, 0.066], [sd * 0.345, 0.56, -0.01, sd * 0.255, 0.47, 0.02, 0.066, 0.054]]
        : [[sd * 0.27, 0.72, 0, sd * 0.3, 0.52, 0.02, 0.07, 0.058], [sd * 0.3, 0.52, 0.02, sd * 0.305, 0.33, 0.05, 0.058, 0.05]];
      const ell = hip ? [[sd * 0.235, 0.45, 0.03, 0.05, 0.075, 0.055]] : [[sd * 0.305, 0.285, 0.055, 0.045, 0.075, 0.04]];
      g.add(new THREE.Mesh(sculpt(caps, ell, { h: 0.018, x0: hip ? 0.15 : -0.55, y0: 0.18, z0: -0.16, nx: 24, ny: 36, nz: 18, k: 0.03, jitter: 0, smooth: true }), sk));
    }
    // testa: origine al centro del cranio
    const pivot = new THREE.Group();
    pivot.position.y = 1.215; pivot.scale.setScalar(0.88);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 44, 32), sk);
    head.scale.set(1.08, 0.98, 1.0);
    { const hp = head.geometry.attributes.position; for (let i = 0; i < hp.count; i++) { const y = hp.getY(i); if (y < 0) { const f = 1 - 0.2 * Math.pow(-y / 0.5, 1.6); hp.setX(i, hp.getX(i) * f); } } head.geometry.computeVertexNormals(); } // viso che si stringe verso il mento
    pivot.add(head);
    const eyeM = mat(0x000000, 0.08);
    const lashM = mat(0x1a1818, 0.6);
    for (const sd of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.108, 28, 22), eyeM); // occhi grandi, quasi tondi e lucidi come nella reference
      eye.scale.set(1.0, 1.1, 0.55); eye.position.set(sd * 0.32, -0.04, 0.385); eye.rotation.y = sd * 0.5;
      const shine = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat(0xffffff, 0.2, { emissive: 0xaaaaaa }));
      shine.scale.set(0.028, 0.05, 0.008); shine.position.set(0.03, 0.03, 0.05); shine.rotation.z = -0.15; eye.add(shine);
      const shine2 = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), mat(0xffffff, 0.2, { emissive: 0x888888 }));
      shine2.position.set(-0.035, -0.06, 0.05); eye.add(shine2);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), sk);
      ear.scale.set(0.5, 1, 0.8); ear.position.set(sd * 0.545, -0.03, -0.01);
      const brow = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(-0.15, -0.012, 0), V(0, 0.035, 0), V(0.15, -0.015, 0)), 10, 0.02, 6), mat(0x3b3531, 0.8));
      brow.position.set(sd * 0.28, 0.24, 0.36); brow.rotation.set(0, sd * 0.6, -sd * 0.12); // sopracciglia sottili e arcuate
      for (let q = 0; q < 3; q++) { // 3 ciglia sottili e corte sull'angolo esterno, come nella reference
        const ang = (14 + 20 * q) * Math.PI / 180, dir = (28 + 17 * q) * Math.PI / 180, L = 0.095 - 0.006 * q;
        const sx = 0.32 + Math.cos(ang) * 0.082, sy = -0.04 + Math.sin(ang) * 0.088;
        const cv = new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(sd * Math.cos(dir - 0.45) * L * 0.6, Math.sin(dir - 0.45) * L * 0.6, 0), V(sd * Math.cos(dir + 0.1) * L, Math.sin(dir + 0.1) * L, 0));
        const lg = new THREE.TubeGeometry(cv, 10, 0.0085, 6), lp = lg.attributes.position; // ciglia che si assottigliano verso la punta
        for (let r = 0; r <= 10; r++) { const c = cv.getPointAt(r / 10), f = Math.pow(1 - r / 10, 0.8) * 0.9 + 0.1; for (let m = 0; m <= 6; m++) { const n = r * 7 + m; lp.setXYZ(n, c.x + (lp.getX(n) - c.x) * f, c.y + (lp.getY(n) - c.y) * f, c.z + (lp.getZ(n) - c.z) * f); } }
        lg.computeVertexNormals();
        const lash = new THREE.Mesh(lg, lashM);
        lash.position.set(sd * sx, sy, 0.41 - 0.02 * q); lash.rotation.y = sd * 0.6; pivot.add(lash);
      }
      pivot.add(eye, ear, brow);
    }
    // naso a piccola piramide (cono) e labbra piatte rosa pesca, come nella reference
    const noseM = mat(0xfbe9d2, 0.6, { emissive: 0x6a4a34 });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.135, 24, 1), noseM);
    nose.scale.set(1, 1, 0.7); nose.position.set(0, -0.09, 0.485); nose.rotation.x = 0.4; pivot.add(nose);
    { // sorriso: una linea sottile corallo, appoggiata alla curvatura del viso
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 16; k++) {
        const u = k / 16, x = -0.085 + 0.17 * u, y = -0.268 - 0.034 * Math.sin(Math.PI * u) + 0.006 * (u - 0.5), v = y / 0.98, ff = 1 - 0.2 * Math.pow(Math.abs(v) / 0.5, 1.6);
        pts.push(V(x, y, Math.sqrt(Math.max(0.01, 0.25 - Math.pow(x / (1.08 * ff), 2) - v * v)) + 0.006));
      }
      pivot.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0075, 6), mat(0xdc8c76, 0.5, { emissive: 0x6a3a2c })));
    }
    // capelli lunghi e mossi, con la riga in mezzo, che scendono fino alle spalle
    {
      const hc: number[][] = [], he: number[][] = [];
      const hcap = (pts: number[][], r1: number, r2 = r1) => { for (let i = 0; i < pts.length - 1; i++) hc.push([...pts[i], ...pts[i + 1], r1 + (r2 - r1) * (i / (pts.length - 1)), r1 + (r2 - r1) * ((i + 1) / (pts.length - 1))]); };
      he.push([0, 0.2, -0.2, 0.56, 0.45, 0.52]); // calotta: fronte libera, attaccatura ad arco
      he.push([0, -0.12, -0.34, 0.6, 0.55, 0.3]); // volume dietro
      for (const sd of [-1, 1]) {
        hcap([[sd * 0.47, 0.28, -0.02], [sd * 0.56, 0.05, -0.04], [sd * 0.6, -0.22, -0.05], [sd * 0.63, -0.46, -0.03], [sd * 0.6, -0.62, 0.02]], 0.12, 0.115); // tenda laterale
        hcap([[sd * 0.42, 0.34, 0.12], [sd * 0.54, 0.12, 0.1], [sd * 0.57, -0.12, 0.08]], 0.11, 0.1); // ciocca davanti all'orecchio
      }
      const wave = (x: number, y: number) => Math.sin(y * 40 + x * 9 + 0.5 * Math.sin(y * 13));
      const hairGeo = sculpt(hc, he, { h: 0.022, x0: -0.9, y0: -0.95, z0: -0.62, nx: 82, ny: 78, nz: 58, k: 0.07, jitter: 0, smooth: true,
        disp: (x, y, z) => (y < 0.25 && Math.abs(x) > 0.38 ? -0.016 : -0.008) * wave(x, y) + 0.03 * Math.exp(-Math.pow(x / 0.028, 2)) * (y > 0.2 && z > -0.1 ? 1 : 0) });
      const hp = hairGeo.attributes.position, hcols: number[] = [], dk = new THREE.Color(0x77706a), lt = new THREE.Color(0xa89f97), q = new THREE.Color();
      for (let i = 0; i < hp.count; i++) { q.copy(dk).lerp(lt, 0.5 + 0.5 * wave(hp.getX(i), hp.getY(i))); hcols.push(q.r, q.g, q.b); }
      hairGeo.setAttribute('color', new THREE.Float32BufferAttribute(hcols, 3));
      pivot.add(new THREE.Mesh(hairGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: 0x2a2724 })));
    }
    g.add(pivot);
    g.scale.setScalar(0.72);
    g.position.set(x, 0.6, 0.12);
    heads[id] = pivot;
    shadowed(g);
    pickable(g, id);
    sofa.add(g);
    anchor(g, id, 0, 1.6, 0.2);
  };

  alessandra('persona-2', 0);
  marialessia('persona-3', 0.97);

  /* Omino rosso (easter egg): l'umarell stampato in 3D che guarda i cantieri (qui: la scrivania).
     10/12: rifatto sulle foto della statuina vera. Corpo scolpito con un campo di distanze (volumi morbidi fusi)
     e poi sfaccettato con un reticolo grosso e un po' irregolare, con i vertici riportati sulla superficie vera:
     triangoli piatti e netti come un modello low poly stampato, rosso opaco. La testa ha facce più piccole e si innesta nel corpo senza giunture. In piedi, schiena un po' curva, mani strette dietro, testa china. Alto circa 1,66, guarda verso +z. */
  const omino = new THREE.Group();
  const red = mat(0xf2382a, 0.42, { flatShading: true }); // plastica stampata: semi opaca, ogni faccia rimanda la luce in modo diverso
  red.emissive = new THREE.Color(0x120100); // un velo di rosso proprio: non diventa marrone nella luce serale
  {
    const caps: number[][] = [], ells: number[][] = []; // il corpo; la testa ha un suo reticolo più fine, più sotto
    const cap = (a: number[], b: number[], r1: number, r2 = r1) => caps.push([...a, ...b, r1, r2]);
    const ell = (c: number[], r: number[]) => ells.push([...c, ...r]);
    // testa china in avanti e appena girata: ruota i suoi pezzi attorno al collo
    const bow = (c: number[], a = 0.22, yw = 0.12): number[] => {
      const dy = c[1] - 1.45, dz = c[2] - 0.03, z1 = dz * Math.cos(a) + dy * Math.sin(a);
      return [c[0] * Math.cos(yw) + z1 * Math.sin(yw), 1.45 + dy * Math.cos(a) - dz * Math.sin(a), 0.03 - c[0] * Math.sin(yw) + z1 * Math.cos(yw)];
    };
    for (const sd of [-1, 1]) {
      cap([sd * 0.105, 0.86, 0], [sd * 0.12, 0.46, 0.02], 0.09, 0.08); // coscia, pantalone largo
      cap([sd * 0.12, 0.46, 0.02], [sd * 0.135, 0.1, 0], 0.08, 0.072); // stinco, pantalone dritto
      cap([sd * 0.135, 0.045, -0.03], [sd * 0.17, 0.045, 0.15], 0.056, 0.048); // scarpa, punta un po' in fuori
      cap([sd * 0.06, 1.37, -0.02], [sd * 0.165, 1.31, -0.03], 0.066, 0.062); // spalla tonda
      cap([sd * 0.175, 1.3, -0.03], [sd * 0.2, 1.05, -0.1], 0.058, 0.05); // braccio vicino al corpo
      cap([sd * 0.2, 1.05, -0.1], [sd * 0.06, 0.92, -0.2], 0.048, 0.044); // avambraccio verso il centro della schiena
    }
    ell([0, 0.91, -0.215], [0.1, 0.06, 0.055]); // mani strette dietro
    ell([0, 1.12, -0.01], [0.16, 0.3, 0.13]); // busto nella giacca larga
    ell([0, 1.0, 0.035], [0.15, 0.14, 0.115]); // pancia
    ell([0, 0.9, -0.01], [0.165, 0.11, 0.12]); // bacino e orlo della giacca
    ell([0, 1.29, -0.06], [0.15, 0.12, 0.115]); // schiena curva
    cap([0, 1.36, -0.02], [0, 1.47, 0.03], 0.055, 0.05); // collo, in avanti
    // l'abito: giubbotto con colletto, apertura davanti, tasche e orlo sopra i pantaloni; maniche con il polsino; pantaloni con l'orlo che cade sulla scarpa
    for (const sd of [-1, 1]) {
      ell([sd * 0.075, 1.4, -0.015], [0.05, 0.04, 0.075]); // colletto, ai lati del collo
      cap([sd * 0.035, 1.37, 0.105], [sd * 0.055, 0.92, 0.135], 0.022, 0.02); // bordo dell'apertura davanti
      ell([sd * 0.115, 0.96, 0.095], [0.055, 0.028, 0.035]); // tasca
      ell([sd * 0.1, 0.935, -0.185], [0.045, 0.045, 0.045]); // polsino
      ell([sd * 0.205, 1.07, -0.1], [0.052, 0.04, 0.05]); // piega del gomito
      ell([sd * 0.135, 0.14, 0.015], [0.082, 0.035, 0.088]); // orlo dei pantaloni che cade sulla scarpa
      cap([sd * 0.12, 0.7, 0.085], [sd * 0.13, 0.2, 0.08], 0.018, 0.016); // piega del pantalone davanti
    }
    ell([0, 1.42, -0.075], [0.09, 0.035, 0.04]); // colletto dietro
    ell([0, 0.86, -0.01], [0.18, 0.045, 0.14]); // orlo del giubbotto, più largo dei pantaloni
    omino.add(new THREE.Mesh(sculpt(caps, ells, { h: 0.045, x0: -0.405, y0: -0.07, z0: -0.36, nx: 18, ny: 41, nz: 16, k: 0.035, jitter: 0.016, smooth: true }), red)); // facce un po' più piccole: si leggono le pieghe dell'abito
    // testa con facce più piccole, perché si leggano naso, mento e orecchie. Il suo reticolo comincia dentro le spalle:
    // il collo della testa entra nel corpo, quindi da fuori non c'è nessuna giuntura.
    const hc: number[][] = [], he: number[][] = [];
    const hcap = (a: number[], b: number[], r1: number, r2 = r1) => hc.push([...a, ...b, r1, r2]);
    const hell = (c: number[], r: number[]) => he.push([...c, ...r]);
    hcap([0, 1.3, -0.03], [0, 1.47, 0.03], 0.058, 0.05); // collo (parte dentro il busto)
    hell(bow([0, 1.555, 0.045]), [0.082, 0.1, 0.096]); // cranio
    hell(bow([0, 1.505, 0.075]), [0.07, 0.06, 0.075]); // guance e mascella
    hell(bow([0, 1.465, 0.1]), [0.04, 0.035, 0.04]); // mento
    hell(bow([0, 1.578, 0.112]), [0.072, 0.018, 0.035]); // arcata delle sopracciglia
    for (const sd of [-1, 1]) {
      hell(bow([sd * 0.042, 1.545, 0.118]), [0.025, 0.018, 0.02]); // zigomi
      hell(bow([sd * 0.085, 1.545, 0.035]), [0.014, 0.034, 0.022]); // orecchie
    }
    hcap(bow([0, 1.565, 0.13]), bow([0, 1.522, 0.165]), 0.016, 0.022); // naso
    hell(bow([0, 1.6, 0.02]), [0.08, 0.06, 0.085]); // calotta (calvo)
    omino.add(new THREE.Mesh(sculpt(hc, he, { h: 0.024, x0: -0.144, y0: 1.29, z0: -0.12, nx: 12, ny: 19, nz: 15, k: 0.02, jitter: 0.007, smooth: true }), red));
  }
  omino.rotation.y = -0.45; // guarda verso sinistra e verso la camera
  omino.position.set(12.4, 0, 2.0); // a destra del divano, staccato da lui
  omino.scale.setScalar(1.05); // ~19 cm: la statuina vera è 14 cm, un po' più grande perché si legga dalla vista d'insieme
  omino.name = 'omino';
  add(omino, 'omino');

  /* Pila di libri sdraiati: il dorso guarda verso chi visita */
  const books: THREE.Mesh[] = [];
  const stackOfBooks = new THREE.Group();
  stackOfBooks.name = 'libri';
  stackOfBooks.position.set(SHELF.x, SHELF.y + 0.07, -2.6 + SHELF.d / 2); // sulla mensola a parete // abbastanza avanti da non entrare nel corpo dell'alieno (dietro, contro il muro)
  stackOfBooks.scale.setScalar(0.62); // 10/12: misure vere, coste di ~22 cm (prima 0,4: libri piccoli, titoli illeggibili)
  stackOfBooks.rotation.y = -0.18; // 10/12: meno girata (era -0,35) così l angolo dietro non entra nel muro; // girata verso chi guarda: le coste restano orizzontali come nella foto 4_end
  scene.add(stackOfBooks);
  let y = 0;
  BOOKS.forEach((b, i) => {
    const h = BOOK_H[i];
    const w = BOOK_W[i];
    const cover = mat(new THREE.Color(b[2]).getHex(), 0.7);
    const pages = mat(0xf3eee2, 0.9);
    const book = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.1), [
      pages, pages, i === BOOKS.length - 1 ? new THREE.MeshStandardMaterial({ map: topCoverTexture(), roughness: 0.7 }) : cover, cover,
      new THREE.MeshStandardMaterial({ map: spineTexture(b), roughness: 0.65 }), pages,
    ]);
    book.position.set(Math.sin(i * 2.3) * 0.07, y + h / 2, Math.cos(i * 1.9) * 0.04);
    book.rotation.y = Math.sin(i * 1.7) * 0.025;
    book.rotation.z = Math.sin(i * 2.9) * 0.006;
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
  const GREEN = 0x5fe04a, GREEN_CSS = "#5fe04a"; // 10/12: verde acceso del gonfiabile vero (prima 0x93e458, nella luce della scena risultava oliva)
  const vinyl = new THREE.MeshPhysicalMaterial({ color: GREEN, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.5, sheenColor: new THREE.Color(0xc4ffd0), emissive: 0x0c3208 }); // un velo di verde proprio: resta acceso anche nella luce calda
  // come nel gonfiabile vero (foto di riferimento): testa piatta a cuore con il bordo a festoni e il nodo in cima,
  // faccia stampata (occhi neri piatti, segni, trattino), collo corto, busto stretto, braccia e gambe grosse
  // corpo in un solo pezzo, scolpito: busto, collo, braccia, gambe e piedi fusi in un'unica superficie liscia
  const bc: number[][] = [], be: number[][] = [];
  const bcap = (a: number[], b: number[], r1: number, r2 = r1) => bc.push([...a, ...b, r1, r2]);
  // gonfiabile vero: tutto tubi lisci e dritti, senza muscoli. Busto a blocco, braccia e gambe di spessore quasi costante.
  // busto tondo e liscio (due ellissoidi fusi: petto e bacino), senza solchi né "addominali"
  be.push([0, 4.85, 0, 0.78, 1.1, 0.5]); // 10/12: busto più stretto e lungo, come nella foto
  be.push([0, 3.8, 0, 0.72, 0.9, 0.48]);
  bcap([0, 5.8, 0], [0, 6.1, 0], 0.22);      // collo corto
  for (const s of [-1, 1]) {
    // gamba: un solo tubo dritto che si apre a V dall'inguine e finisce in un piede a punta, girato appena in fuori
    bcap([s * 0.38, 3.6, 0], [s * 1.2, 0.5, 0.03], 0.4, 0.27); // più sottile, si affina verso il piede
    bcap([s * 1.2, 0.5, 0.03], [s * 1.42, 0.12, 0.5], 0.27, 0.09);
  }
  alien.add(new THREE.Mesh(sculpt(bc, be, { h: 0.07, x0: -2.3, y0: -0.05, z0: -0.84, nx: 66, ny: 89, nz: 24, k: 0.12, jitter: 0, smooth: true }), vinyl));
  // braccio e mano: UN solo pezzo liscio per lato, separato dal busto e dalle cosce (la mano sta davanti alla coscia).
  // Il tubo segue una curva continua (nessun gomito, spessore costante come le gambe) e finisce nel guanto a ventaglio.
  const armPath = new THREE.CatmullRomCurve3([[0.7, 5.35, 0], [1.12, 5.2, 0], [1.36, 4.6, 0.01], [1.42, 3.9, 0.06], [1.32, 3.2, 0.3], [1.27, 2.98, 0.5]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const ac: number[][] = [], ae: number[][] = []; // niente palmo a sfera: il braccio passa dritto nel guanto, senza nodo al polso
  const ap = armPath.getPoints(36);
  const rAt = (i: number) => 0.3 - 0.1 * Math.max(0, (i - (ap.length - 9)) / 8); // il tubo si affina negli ultimi segmenti: nessun nodo tondo al polso
  for (let i = 0; i < ap.length - 1; i++) ac.push([ap[i].x, ap[i].y, ap[i].z, ap[i + 1].x, ap[i + 1].y, ap[i + 1].z, rAt(i), rAt(i + 1)]);
  [-0.39, -0.13, 0.13, 0.39].forEach((fx, i) => ac.push([1.27 + fx * 0.3, 2.92, 0.5, 1.27 + fx * 1.15 - 0.08, i === 1 || i === 2 ? 1.95 : 2.08, 0.51, 0.15, 0.15])); // ventaglio: dita vicine
  const armGeo = sculpt(ac, ae, { h: 0.06, x0: 0.45, y0: 1.4, z0: -0.4, nx: 28, ny: 76, nz: 26, k: 0.05, jitter: 0, smooth: true });
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(armGeo, vinyl);
    arm.scale.x = s; // il braccio sinistro è lo specchio del destro
    alien.add(arm);
  }
  // testa come nel gonfiabile vero (foto di riferimento): liscia, bombata e a goccia — larga in alto, stretta sul mento —
  // con il nodo in cima; la faccia (occhi enormi e inclinati, narici, trattino) è stampata sulla superficie curva
  const HEAD_H = 2.8, HEAD_R = 1.5, HP = 1.45;
  const profile: THREE.Vector2[] = [];
  for (let i = 0; i <= 56; i++) {
    const t = i / 56;
    profile.push(new THREE.Vector2(HEAD_R * Math.sin(Math.PI * t ** HP) ** 0.4 + 0.001, HEAD_H * t));
  }
  const headTex = canvasTexture(2048, 1024, (c) => {
    c.fillStyle = GREEN_CSS; c.fillRect(0, 0, 2048, 1024);
    const Y = (t: number) => (1 - t) * 1024; // t: 0 mento, 1 cima
    const X0 = 1024; // il davanti è al centro della texture
    c.fillStyle = '#06090a';
    for (const s of [-1, 1]) { // occhio: ovale nero con l'angolo interno più basso
      c.save(); c.translate(X0 + s * 150, Y(0.53)); c.rotate(-s * 0.22);
      c.beginPath(); c.ellipse(0, 0, 112, 98, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#a9e6a2'; c.beginPath(); c.ellipse(-s * 14, -34, 40, 20, -s * 0.12, 0, Math.PI * 2); c.fill(); // riflesso chiaro
      c.restore(); c.fillStyle = '#06090a';
    }
    c.strokeStyle = '#27561f'; c.lineWidth = 5; c.lineCap = 'round';
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X0 + s * 26, Y(0.405)); c.lineTo(X0 + s * 38, Y(0.39)); c.stroke(); } // narici
    c.lineWidth = 6; c.beginPath(); c.moveTo(X0 - 66, Y(0.26)); c.lineTo(X0 + 66, Y(0.26)); c.stroke(); // bocca a trattino
    c.lineWidth = 3; // rughe sottili sopra gli occhi
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(X0 + s * (60 + k * 24), Y(0.66 + k * 0.012)); c.lineTo(X0 + s * (96 + k * 30), Y(0.675 + k * 0.012)); c.stroke(); }
  }, 0);
  const headMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: headTex, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.5, sheenColor: new THREE.Color(0xc4ffd0), emissive: 0xffffff, emissiveMap: headTex, emissiveIntensity: 0.1 });
  const headGeo = new THREE.LatheGeometry(profile, 64, -Math.PI, Math.PI * 2);
  const head = new THREE.Group();
  head.position.y = 5.95; // il mento tocca il collo; la cima arriva a 8,75
  head.add(new THREE.Mesh(headGeo, headMat));
  const nub = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.12, 4, 10), vinyl); // nodo della valvola
  nub.position.set(0, HEAD_H + 0.04, 0);
  head.add(nub);
  alien.add(head);
  // saldature della plastica, come nel gonfiabile vero: linee sottili e un po' più scure, stampate sul davanti.
  // Una corre in orizzontale sui fianchi, da lì due scendono lungo il davanti delle gambe fino al piede; una breve sotto il collo.
  {
    const seamMat = new THREE.MeshPhysicalMaterial({ color: 0x3fae30, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.2 });
    const seam = (pts: number[][]) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      alien.add(new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length * 4, 0.013, 4, false), seamMat));
    };
    // punto sul davanti di un ellissoide (centro c, raggi r), appena fuori dalla superficie
    const onEll = (x: number, y: number, c: number[], r: number[]) => [x, y, c[2] + r[2] * Math.sqrt(Math.max(0, 1 - ((x - c[0]) / r[0]) ** 2 - ((y - c[1]) / r[1]) ** 2)) + 0.012];
    const hips = { c: [0, 3.8, 0], r: [0.72, 0.9, 0.48] };
    const waist: number[][] = [];
    for (let x = -0.62; x <= 0.621; x += 0.124) waist.push(onEll(x, 3.72 - 0.08 * (x / 0.62) ** 2, hips.c, hips.r));
    seam(waist);
    for (const s of [-1, 1]) {
      // lungo il davanti della gamba, un po' verso l'interno: segue il tubo (asse da A a B, raggio da rA a rB)
      const A = [s * 0.38, 3.6, 0], B = [s * 1.2, 0.5, 0.03], rA = 0.4, rB = 0.27, off = -0.12 * s;
      const leg: number[][] = [onEll(s * 0.24, 3.66, hips.c, hips.r)];
      for (let i = 1; i <= 10; i++) {
        const u = i / 10, r = rA + (rB - rA) * u, x = A[0] + (B[0] - A[0]) * u + off, y = A[1] + (B[1] - A[1]) * u;
        leg.push([x, y, A[2] + (B[2] - A[2]) * u + Math.sqrt(Math.max(0, r * r - off * off)) + 0.012]);
      }
      seam(leg);
    }
    const chest = { c: [0, 4.85, 0], r: [0.78, 1.1, 0.5] };
    seam([5.85, 5.7, 5.55].map((y) => onEll(0, y, chest.c, chest.r)));
  }
  // gonfiabile: più sottile in profondità, sta tra i libri e la parete
  alien.position.set(11.6, 0, -1.82); // contro la parete, dietro la pila
  alien.scale.set(0.455, 0.455, 0.34); // alto circa 40 cm
  alien.name = 'alieno';
  add(alien, 'alieno');

  return { heads, books, alien, omino, headset, headsetEye };
}
