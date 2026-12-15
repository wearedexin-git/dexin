// MacBook e iPad sulla scrivania: forme semplici e schermi disegnati su canvas (nessun logo, nessuna foto).
// Il MacBook mostra la pagina Dexin (al click si aprono i contatti); l'iPad è un lettore musicale.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTexture, SANS } from './scene';
import type { PropsCtx } from './props';
import { createPlayer, DURATION, TRACKS } from './music';

const ORANGE = '#ff8a1e', INK = '#17181a';

/** disegna lo schermo con gli angoli arrotondati: fuori resta nero, quindi spento */
function rounded(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  return canvasTexture(w, h, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    c.save(); c.beginPath(); c.roundRect(0, 0, w, h, 32); c.clip(); // 11/12: stesso raggio degli angoli dello schermo (0,085 su 2,69): niente doppio angolo
    draw(c);
    c.restore();
  }, 0);
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
}

/** pagina d'esempio sul MacBook: titolo grande e pulsante "Scrivici" */
function macScreen() {
  // 11/12: la classica scrivania di un Mac, disegnata da zero (niente mela né icone vere): sfondo a onde colorate, barra dei menu, due cartelle e il dock
  return rounded(1024, 684, (c) => {
    const W = 1024, H = 684;
    // sfondo chiaro e morbido (15/12, sulla reference): crema che sfuma in pesca e lilla, con due macchie di luce sfocate
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fbf3ea'); bg.addColorStop(0.5, '#f7e6dc'); bg.addColorStop(1, '#e9e3f4');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.save(); c.filter = 'blur(60px)';
    c.fillStyle = 'rgba(255,170,110,0.45)'; c.beginPath(); c.ellipse(170, 520, 260, 170, 0.3, 0, 7); c.fill();
    c.fillStyle = 'rgba(190,170,255,0.4)'; c.beginPath(); c.ellipse(880, 160, 240, 160, -0.4, 0, 7); c.fill();
    c.restore();
    // barra dei menu in alto, chiara e trasparente
    c.fillStyle = 'rgba(245,240,250,0.55)'; c.fillRect(0, 0, W, 26);
    c.fillStyle = '#16161a'; c.textBaseline = 'middle';
    c.font = `800 15px ${SANS}`; c.fillText('dexin.', 14, 13);
    c.font = `500 13px ${SANS}`;
    ['Lavori', 'Chi siamo', 'Contatti'].reduce((x, t) => { c.fillText(t, x, 13); return x + c.measureText(t).width + 20; }, 80);
    const now = new Date();
    const when = now.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }) + '  ' + now.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    c.textAlign = 'right'; c.fillText(when, W - 14, 13); c.textAlign = 'left';
    // icone di stato: batteria e ricerca, disegnate a linee
    c.strokeStyle = '#16161a'; c.lineWidth = 1.5;
    c.strokeRect(W - 178, 8, 22, 10); c.fillRect(W - 176, 10, 14, 6); c.fillRect(W - 155, 11, 2, 4);
    c.beginPath(); c.arc(W - 136, 12, 5, 0, 7); c.stroke(); c.beginPath(); c.moveTo(W - 132, 16); c.lineTo(W - 128, 20); c.stroke();
    // cartella "CPPC" sulla scrivania, in alto a destra: da vicino si clicca e apre cppc.it (main.ts, MAC_FOLDER)
    {
      const fx = W - 100, fy = 46;
      c.fillStyle = '#4fa3f0'; roundRect(c, fx, fy + 4, 28, 10, 3); c.fill();
      const fg = c.createLinearGradient(0, fy + 8, 0, fy + 54); fg.addColorStop(0, '#79c0ff'); fg.addColorStop(1, '#3d8fe6');
      c.fillStyle = fg; roundRect(c, fx, fy + 10, 64, 44, 6); c.fill();
      c.fillStyle = '#2a2a2e'; c.font = `600 13px ${SANS}`; c.textAlign = 'center'; c.fillText('CPPC', fx + 32, fy + 70); c.textAlign = 'left';
    }
    // finestra della posta aperta al centro: un messaggio nuovo già indirizzato a Dexin (cliccando il MacBook si aprono i contatti)
    const mx = 192, my = 64, mw = 640, mh = 470;
    c.save(); c.shadowColor = 'rgba(60,40,30,0.28)'; c.shadowBlur = 40; c.shadowOffsetY = 14;
    c.fillStyle = '#ffffff'; roundRect(c, mx, my, mw, mh, 14); c.fill(); c.restore();
    c.fillStyle = '#f3f1ee'; c.beginPath(); c.roundRect(mx, my, mw, 44, [14, 14, 0, 0]); c.fill();
    [['#ff5f57', 0], ['#febc2e', 1], ['#28c840', 2]].forEach(([col, k]) => { c.fillStyle = col as string; c.beginPath(); c.arc(mx + 22 + (k as number) * 20, my + 22, 6.5, 0, 7); c.fill(); });
    c.fillStyle = '#2a2a2e'; c.font = `600 15px ${SANS}`; c.textAlign = 'center'; c.fillText('Nuovo messaggio', mx + mw / 2, my + 23); c.textAlign = 'left';
    // pulsante di invio (aeroplanino) nella barra
    c.fillStyle = ORANGE; roundRect(c, mx + mw - 62, my + 9, 46, 27, 8); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(mx + mw - 50, my + 22); c.lineTo(mx + mw - 26, my + 14); c.lineTo(mx + mw - 34, my + 31); c.lineTo(mx + mw - 38, my + 24); c.closePath(); c.fill();
    const field = (y: number, label: string, value: string, bold = false) => {
      c.fillStyle = '#9a9690'; c.font = `500 15px ${SANS}`; c.fillText(label, mx + 24, y);
      c.fillStyle = INK; c.font = `${bold ? 700 : 500} 15px ${SANS}`; c.fillText(value, mx + 24 + c.measureText(label).width + 10, y);
      c.fillStyle = '#ece9e4'; c.fillRect(mx + 24, y + 17, mw - 48, 1.5);
    };
    field(my + 74, 'A:', 'hello@wearedexin.com', true);
    field(my + 112, 'Oggetto:', 'Parliamo del tuo progetto');
    c.fillStyle = INK; c.font = `500 17px ${SANS}`;
    ['Ciao Dexin,', '', 'ho un\'idea e vorrei raccontarvela.', 'Quando possiamo sentirci?'].forEach((t, i) => c.fillText(t, mx + 24, my + 168 + i * 28));
    c.fillStyle = ORANGE; c.fillRect(mx + 24 + c.measureText('Quando possiamo sentirci?').width + 3, my + 242, 2, 20); // cursore
    // invito grande in basso nella finestra
    c.fillStyle = ORANGE; roundRect(c, mx + 24, my + mh - 84, 220, 56, 28); c.fill();
    c.fillStyle = '#fff'; c.font = `700 20px ${SANS}`; c.fillText('Scrivici  →', mx + 58, my + mh - 55);
    // dock in basso: vetro chiaro con le icone delle app (disegnate in modo generico)
    const n = 9, size = 52, gap = 10, dw = n * size + (n + 1) * gap, dx = (W - dw) / 2, dy = H - size - 2 * gap - 6;
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.5;
    roundRect(c, dx, dy, dw, size + 2 * gap, 20); c.fill(); c.stroke();
    const tile = (i: number, top: string, bot: string, draw: (x: number, y: number) => void) => {
      const x = dx + gap + i * (size + gap), y = dy + gap;
      const g = c.createLinearGradient(0, y, 0, y + size); g.addColorStop(0, top); g.addColorStop(1, bot);
      c.fillStyle = g; roundRect(c, x, y, size, size, 12); c.fill();
      c.save(); draw(x, y); c.restore();
    };
    tile(0, '#fdfdfd', '#e4e6ea', (x, y) => { // file: cartellina blu (non la faccina del Finder, che è un marchio)
      c.fillStyle = '#4fa3f0'; roundRect(c, x + 10, y + 14, 14, 6, 2); c.fill();
      const fg = c.createLinearGradient(0, y + 17, 0, y + 40); fg.addColorStop(0, '#79c0ff'); fg.addColorStop(1, '#3d8fe6');
      c.fillStyle = fg; roundRect(c, x + 10, y + 17, 32, 23, 4); c.fill();
    });
    tile(1, '#7ee36f', '#21b94a', (x, y) => { // messaggi: nuvoletta bianca
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + 26, y + 25, 17, 13, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(x + 14, y + 33); c.lineTo(x + 10, y + 42); c.lineTo(x + 21, y + 36); c.fill();
    });
    tile(2, '#fdfdfd', '#dcdcdc', (x, y) => { // browser: bussola
      c.fillStyle = '#2f8bf5'; c.beginPath(); c.arc(x + 26, y + 26, 19, 0, 7); c.fill();
      c.fillStyle = '#ff3b30'; c.beginPath(); c.moveTo(x + 26, y + 26); c.lineTo(x + 36, y + 14); c.lineTo(x + 29, y + 29); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + 26, y + 26); c.lineTo(x + 16, y + 38); c.lineTo(x + 23, y + 23); c.fill();
    });
    tile(3, '#5ab4ff', '#1d6ef0', (x, y) => { // posta: busta
      c.fillStyle = '#fff'; c.fillRect(x + 11, y + 16, 30, 21);
      c.strokeStyle = '#1d6ef0'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 11, y + 16); c.lineTo(x + 26, y + 28); c.lineTo(x + 41, y + 16); c.stroke();
    });
    tile(4, '#fdfdfd', '#e6e6e6', (x, y) => { // calendario
      c.fillStyle = '#ff3b30'; c.font = `700 10px ${SANS}`; c.textAlign = 'center'; c.fillText(now.toLocaleDateString('it-IT', { weekday: 'short' }).slice(0, 3).toUpperCase(), x + 26, y + 13);
      c.fillStyle = '#16161a'; c.font = `300 26px ${SANS}`; c.fillText(String(now.getDate()), x + 26, y + 34);
    });
    tile(5, '#fff6c8', '#ffd84a', (x, y) => { // note: righe
      c.fillStyle = '#fff'; c.fillRect(x, y + 16, 52, 36);
      c.strokeStyle = '#d9d2b8'; c.lineWidth = 1.5; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x + 8, y + 26 + k * 8); c.lineTo(x + 44, y + 26 + k * 8); c.stroke(); }
    });
    tile(6, '#fdfdfd', '#ececec', (x, y) => { // foto: fiore di petali colorati
      const cols = ['#ffcc00', '#ff9500', '#ff3b30', '#af52de', '#5856d6', '#34aadc', '#4cd964', '#a4d65e'];
      c.globalAlpha = 0.85;
      cols.forEach((col, k) => { const a = (k / 8) * Math.PI * 2; c.fillStyle = col; c.beginPath(); c.ellipse(x + 26 + Math.cos(a) * 9, y + 26 + Math.sin(a) * 9, 9, 5, a, 0, 7); c.fill(); });
    });
    tile(7, '#ff6b8a', '#fa2d55', (x, y) => { // musica: nota
      c.fillStyle = '#fff'; c.fillRect(x + 28, y + 12, 3, 24); c.fillRect(x + 28, y + 12, 12, 4);
      c.beginPath(); c.ellipse(x + 24, y + 37, 6, 4.5, -0.3, 0, 7); c.fill();
    });
    tile(8, '#d9dade', '#a9abb1', (x, y) => { // cestino
      c.strokeStyle = '#f2f2f4'; c.lineWidth = 2; c.strokeRect(x + 16, y + 16, 20, 24);
      for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x + 21 + k * 5, y + 19); c.lineTo(x + 21 + k * 5, y + 37); c.stroke(); }
    });
    // puntino sotto le app aperte
    c.fillStyle = 'rgba(30,30,34,0.8)';
    for (const i of [0, 3]) { c.beginPath(); c.arc(dx + gap + i * (size + gap) + size / 2, dy + size + gap + 5, 2, 0, 7); c.fill(); }
  });
}

/** schermata sull'iPad: il modulo contatti, chiaro come lo schermo del tablet della reference */
/* Schermo dell'iPad: lettore musicale. I brani sono generati dal codice (music.ts); si tocca lo schermo per scegliere. */
const player = createPlayer(() => { redrawPad(); padWake(); });
let padTex: THREE.CanvasTexture | null = null;
let padWake = () => {};
/** chiamata da main.ts: serve a far ridisegnare la scena quando lo schermo cambia */
export function onPadChange(cb: () => void) { padWake = cb; }

const PAD_W = 1024, PAD_H = 736;
const ROW = (i: number) => 160 + i * 112;
const CTRL = { y: 676, prev: 146, play: 236, next: 326 };
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function drawPad(c: CanvasRenderingContext2D) {
  const cur = TRACKS[player.cur], on = player.playing;
  c.fillStyle = '#000'; c.fillRect(0, 0, PAD_W, PAD_H);
  c.save(); c.beginPath(); c.roundRect(0, 0, PAD_W, PAD_H, 46); c.clip();
  const bg = c.createLinearGradient(0, 0, PAD_W, PAD_H);
  bg.addColorStop(0, '#1d1e21'); bg.addColorStop(1, '#0f1012');
  c.fillStyle = bg; c.fillRect(0, 0, PAD_W, PAD_H);
  c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = `800 38px ${SANS}`;
  c.fillText('dexin.', 56, 76);
  c.fillStyle = ORANGE; c.font = `700 22px ${SANS}`; c.fillText('RADIO', 190, 74);

  // copertina astratta, diversa per ogni brano
  const ag = c.createLinearGradient(56, 104, 416, 464);
  ag.addColorStop(0, cur.colors[0]); ag.addColorStop(1, cur.colors[1]);
  c.fillStyle = ag; roundRect(c, 56, 104, 360, 360, 28); c.fill();
  c.save(); roundRect(c, 56, 104, 360, 360, 28); c.clip();
  c.fillStyle = 'rgba(255,255,255,0.22)';
  if (player.cur === 0) { c.beginPath(); c.arc(236, 284, 120, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(23,24,26,0.35)'; c.beginPath(); c.arc(236, 284, 34, 0, Math.PI * 2); c.fill(); }
  else if (player.cur === 1) { for (let i = 0; i < 6; i++) c.fillRect(56, 140 + i * 56, 360, 18); }
  else if (player.cur === 2) { for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(116 + i * 80, 164 + i * 80, 64, 0, Math.PI * 2); c.fill(); } }
  else { c.lineWidth = 10; c.strokeStyle = 'rgba(255,255,255,0.25)'; for (let i = 1; i < 5; i++) { c.beginPath(); c.arc(236, 464, i * 70, Math.PI, 0); c.stroke(); } }
  c.restore();

  c.fillStyle = '#fff'; c.font = `800 44px ${SANS}`; c.fillText(cur.name, 56, 520);
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.font = `500 26px ${SANS}`; c.fillText(`${cur.mood} · Dexin radio`, 56, 558);
  const el = player.elapsed;
  c.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(c, 56, 584, 360, 6, 3); c.fill();
  c.fillStyle = ORANGE; roundRect(c, 56, 584, Math.max(6, 360 * (el / DURATION)), 6, 3); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.font = `500 20px ${SANS}`; c.fillText(mmss(el), 56, 620);
  c.textAlign = 'right'; c.fillText(mmss(DURATION), 416, 620); c.textAlign = 'left';

  // comandi: indietro, play/pausa, avanti
  c.fillStyle = '#fff';
  const tri = (x: number, dir: number) => { c.beginPath(); c.moveTo(x + dir * 14, CTRL.y); c.lineTo(x - dir * 10, CTRL.y - 16); c.lineTo(x - dir * 10, CTRL.y + 16); c.closePath(); c.fill(); c.fillRect(x + dir * 14 - (dir > 0 ? 0 : 4), CTRL.y - 16, 4, 32); };
  tri(CTRL.prev, -1); tri(CTRL.next, 1);
  c.fillStyle = ORANGE; c.beginPath(); c.arc(CTRL.play, CTRL.y, 40, 0, Math.PI * 2); c.fill();
  c.fillStyle = INK;
  if (on) { c.fillRect(CTRL.play - 14, CTRL.y - 16, 10, 32); c.fillRect(CTRL.play + 4, CTRL.y - 16, 10, 32); }
  else { c.beginPath(); c.moveTo(CTRL.play - 10, CTRL.y - 18); c.lineTo(CTRL.play + 18, CTRL.y); c.lineTo(CTRL.play - 10, CTRL.y + 18); c.closePath(); c.fill(); }

  // elenco dei brani
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.font = `700 22px ${SANS}`; c.fillText('LE NOSTRE PLAYLIST', 470, 130);
  TRACKS.forEach((t, i) => {
    const y = ROW(i), active = i === player.cur;
    c.fillStyle = active ? 'rgba(255,138,30,0.18)' : 'rgba(255,255,255,0.07)'; roundRect(c, 470, y, 498, 96, 20); c.fill();
    const g = c.createLinearGradient(486, y + 16, 550, y + 80);
    g.addColorStop(0, t.colors[0]); g.addColorStop(1, t.colors[1]);
    c.fillStyle = g; roundRect(c, 486, y + 16, 64, 64, 14); c.fill();
    c.fillStyle = active ? ORANGE : '#fff'; c.font = `700 30px ${SANS}`; c.fillText(t.name, 572, y + 44);
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.font = `500 22px ${SANS}`; c.fillText(t.mood, 572, y + 76);
    if (active && on) { // equalizzatore: le barre si muovono a ogni aggiornamento
      c.fillStyle = ORANGE;
      for (let b = 0; b < 4; b++) { const h = 10 + ((Math.sin(el * 5 + b * 1.7) + 1) * 14); c.fillRect(912 + b * 12, y + 70 - h, 8, h); }
    }
  });
  if (!on && el === 0) { c.fillStyle = 'rgba(255,255,255,0.45)'; c.font = `500 22px ${SANS}`; c.fillText('Tocca un brano per ascoltare', 470, 660); }
  c.restore();
}

function redrawPad() {
  if (!padTex) return;
  drawPad((padTex.image as HTMLCanvasElement).getContext('2d')!);
  padTex.needsUpdate = true;
}

function padScreen() {
  padTex = canvasTexture(PAD_W, PAD_H, drawPad, 0);
  return padTex;
}

/** ferma la musica (si esce dalla zona, parte il gioco o il visore, si cambia scheda) */
export const padStop = () => player.stop();

/** tocco sullo schermo, in coordinate UV (0..1, v verso l'alto): true se ha colpito un comando */
export function padTouch(u: number, v: number) {
  const x = u * PAD_W, y = (1 - v) * PAD_H;
  const near = (cx: number, r: number) => Math.hypot(x - cx, y - CTRL.y) < r;
  if (near(CTRL.play, 52)) { player.toggle(); return true; }
  if (near(CTRL.prev, 46)) { player.prev(); return true; }
  if (near(CTRL.next, 46)) { player.next(); return true; }
  for (let i = 0; i < TRACKS.length; i++) {
    if (x > 470 && x < 968 && y > ROW(i) && y < ROW(i) + 96) { if (i === player.cur && player.playing) player.toggle(); else player.play(i); return true; }
  }
  return false;
}

/** tastiera e trackpad disegnati sulla base del MacBook: tasti piccoli e fitti, trackpad largo */
function keysTexture() {
  // piano del MacBook Pro 16 visto dall'alto: griglie degli altoparlanti ai lati, tastiera nera in un vano più scuro, trackpad grande
  return canvasTexture(1024, 720, (c) => {
    c.fillStyle = '#8f9196'; c.fillRect(0, 0, 1024, 720);
    // griglie degli altoparlanti: puntini fitti
    c.fillStyle = 'rgba(30,31,34,0.75)';
    for (const x0 of [34, 904]) for (let y = 40; y < 340; y += 7) for (let x = x0; x < x0 + 86; x += 7) { c.beginPath(); c.arc(x + ((y / 7) % 2) * 3.5, y, 1.6, 0, 7); c.fill(); }
    // vano della tastiera
    c.fillStyle = '#3a3b40'; roundRect(c, 138, 26, 748, 318, 12); c.fill();
    const key = (x: number, y: number, w: number, h: number) => {
      c.fillStyle = '#0e0e10'; roundRect(c, x, y, w, h, 6); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 1.5; c.stroke();
    };
    // riga dei tasti funzione (sottili)
    for (let k = 0; k < 14; k++) key(150 + k * 51.9, 36, 48, 26);
    // quattro righe di tasti
    for (let r = 0; r < 4; r++) {
      const off = [0, 18, 26, 36][r], n = [12, 11, 11, 10][r];
      key(150, 70 + r * 54, 48 + off, 48);
      for (let k = 0; k < n; k++) key(150 + off + 52.4 * (k + 1), 70 + r * 54, 48, 48);
      const end = 150 + off + 52.4 * (n + 1); key(end, 70 + r * 54, 874 - end, 48); // l'ultimo tasto riempie fino al bordo
    }
    // ultima riga: tasti modificatori, barra spaziatrice, frecce
    let x = 150;
    for (const w of [48, 48, 48, 62]) { key(x, 286, w, 48); x += w + 4.4; }
    key(x, 286, 210, 48); x += 214.4;
    key(x, 286, 62, 48); x += 66.4; key(x, 286, 48, 48); x += 52.4;
    key(x, 310, 48, 24); key(x + 52.4, 286, 48, 22); key(x + 52.4, 312, 48, 22); key(x + 104.8, 310, 48, 24);
    // trackpad grande, appena più scuro con bordo sottile
    c.fillStyle = '#878a8f'; c.strokeStyle = '#74777c'; c.lineWidth = 3;
    roundRect(c, 282, 376, 460, 316, 16); c.fill(); c.stroke();
  }, 0);
}

/** profilo rettangolare con angoli tondi (centrato) */
function roundShape(w: number, h: number, r: number) {
  const sh = new THREE.Shape(), x = -w / 2, y = -h / 2;
  sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r);
  sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r);
  sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
  return sh;
}

/** lastra "da MacBook": pianta con angoli molto tondi, bordi arrotondati; sotto la metà si stringe un po' (taper), così il fondo rientra e il bordo sembra sottile */
function slabGeometry(w: number, d: number, h: number, r: number, bevel: number, taper: number) {
  const g = new THREE.ExtrudeGeometry(roundShape(w - 2 * bevel, d - 2 * bevel, Math.max(0.01, r - bevel)), {
    depth: h - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 16,
  });
  g.rotateX(-Math.PI / 2); // la profondità dell'estrusione diventa l'altezza (y)
  g.translate(0, bevel, 0);
  const pa = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pa.count; i++) {
    const t = Math.max(0, 1 - pa.getY(i) / (h * 0.55)); // 1 sul fondo, 0 da metà in su
    const k = 1 - taper * t;
    pa.setX(i, pa.getX(i) * k); pa.setZ(i, pa.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

/** rettangolo con angoli tondi, con le UV stese come in un PlaneGeometry (il tocco sullo schermo legge le UV) */
function roundedPlane(w: number, h: number, r: number) {
  const sh = new THREE.Shape(), x = -w / 2, y = -h / 2;
  sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r);
  sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r);
  sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(sh, 8), pa = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pa.count; i++) uv.setXY(i, (pa.getX(i) + w / 2) / w, (pa.getY(i) + h / 2) / h);
  return g;
}

const screenMat = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 1.05, roughness: 0.35 });

export function buildDevices({ scene, mat, shadowed, pickable, anchor }: PropsCtx) {
  const alu = mat(0xc2c4c8, 0.4, { metalness: 0.35 }); // alluminio chiaro
  const glassMat = mat(0x0b0b0c, 0.25);

  /* MacBook Pro aperto (11/12, sulle foto dell'utente): grigio siderale, base più spessa con l'incavo davanti, altoparlanti ai lati della tastiera,
     trackpad grande, schermo con cornice nera sottile e striscia nera in basso, cerniera scura. Niente logo né scritte del marchio. */
  const mac = new THREE.Group();
  const macAlu = mat(0x8d8f94, 0.35, { metalness: 0.5 });
  const MB = 0.11;
  const base = new THREE.Mesh(slabGeometry(2.8, 1.95, MB, 0.16, 0.03, 0.05), macAlu); // angoli molto tondi, fondo che rientra
  const keys = new THREE.Mesh(roundedPlane(2.74, 1.89, 0.13), new THREE.MeshStandardMaterial({ map: keysTexture(), roughness: 0.35, metalness: 0.5 }));
  keys.rotation.x = -Math.PI / 2; keys.position.set(0, MB + 0.002, 0);
  const notch = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.04, 0.04, 2, 0.015), mat(0x5d5f63, 0.4, { metalness: 0.4 }));
  notch.position.set(0, MB - 0.035, 0.955); // incavo per aprire lo schermo, sul bordo davanti
  const hingeBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.2, 20), mat(0x3c3d41, 0.4, { metalness: 0.4 }));
  hingeBar.rotation.z = Math.PI / 2; hingeBar.position.set(0, MB + 0.01, -0.9);
  const hinge = new THREE.Group();
  hinge.position.set(0, MB, -0.9);
  hinge.rotation.x = -0.33;
  // coperchio sottile con gli stessi angoli tondi (la lastra è costruita in orizzontale e poi alzata)
  const lid = new THREE.Mesh(slabGeometry(2.8, 1.9, 0.04, 0.135, 0.015, 0), macAlu);
  lid.rotation.x = Math.PI / 2; lid.position.set(0, 0.95, -0.02);
  const glass = new THREE.Mesh(roundedPlane(2.74, 1.85, 0.11), glassMat);
  glass.position.set(0, 0.95, 0.022);
  const screen = new THREE.Mesh(roundedPlane(2.68, 1.79, 0.085), screenMat(macScreen())); // 11/12: cornice nera sottile e uguale su tutti i lati (0,03), come nelle foto
  screen.position.set(0, 0.95, 0.023);
  screen.userData.screen = 'mac'; // main.ts legge le UV del punto colpito: "CPPC" nella barra apre cppc.it
  hinge.add(lid, glass, screen);
  mac.add(base, keys, notch, hingeBar, hinge);
  mac.scale.setScalar(1.15);
  mac.position.set(4.1, 0, 0.3);
  mac.rotation.y = 0.06;
  mac.name = 'macbook';
  shadowed(mac); pickable(mac, 'macbook'); scene.add(mac);
  anchor(mac, 'macbook', 0, 2.2, -0.6);
  anchor(mac, 'zone:tech', 0, 2.4, -0.6);

  /* iPad sottile con bordo minimo e angoli molto arrotondati (anche vetro e schermo), su un supporto in alluminio:
     disco alla base, braccio curvo che sale dietro e piastra tonda magnetica sul retro; fotocamera sul retro, senza loghi */
  const pad = new THREE.Group();
  const dock = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 0.05, 48), alu);
  dock.position.set(0, 0.025, -0.1);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, -0.5), new THREE.Vector3(0, 0.3, -0.58), new THREE.Vector3(0, 0.6, -0.42), new THREE.Vector3(0, 0.76, -0.27),
  ]), 24, 0.055, 12), alu);
  arm.scale.x = 2.2; // braccio piatto e largo, non un tubo
  const tilt = new THREE.Group();
  tilt.position.set(0, 0.1, 0.12);
  tilt.rotation.x = -0.45;
  // 11/12: come l'iPad Pro nero delle foto dell'utente: corpo grafite opaco sottilissimo, vetro nero quasi fino al bordo, modulo fotocamera quadrato (niente logo)
  const blackAlu = mat(0x2a2a2d, 0.5, { metalness: 0.45 });
  const T = 0.05; // spessore (~5 mm)
  // corpo: profilo con angoli molto tondi, estruso con un piccolo smusso sui bordi
  const bodyShape = new THREE.Shape(), BW = 2.5, BH = 1.75, BR = 0.17;
  bodyShape.moveTo(-BW / 2 + BR, -BH / 2); bodyShape.lineTo(BW / 2 - BR, -BH / 2); bodyShape.quadraticCurveTo(BW / 2, -BH / 2, BW / 2, -BH / 2 + BR);
  bodyShape.lineTo(BW / 2, BH / 2 - BR); bodyShape.quadraticCurveTo(BW / 2, BH / 2, BW / 2 - BR, BH / 2);
  bodyShape.lineTo(-BW / 2 + BR, BH / 2); bodyShape.quadraticCurveTo(-BW / 2, BH / 2, -BW / 2, BH / 2 - BR);
  bodyShape.lineTo(-BW / 2, -BH / 2 + BR); bodyShape.quadraticCurveTo(-BW / 2, -BH / 2, -BW / 2 + BR, -BH / 2);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, { depth: T - 0.016, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3, curveSegments: 10 });
  bodyGeo.translate(0, 0, -(T - 0.016) / 2);
  const slab = new THREE.Mesh(bodyGeo, blackAlu);
  slab.position.y = 0.875;
  const bezel = new THREE.Mesh(roundedPlane(2.47, 1.72, 0.155), glassMat);
  bezel.position.set(0, 0.875, T / 2 + 0.002);
  const glass2 = new THREE.Mesh(roundedPlane(2.33, 1.6, 0.1), screenMat(padScreen()));
  glass2.position.set(0, 0.875, T / 2 + 0.003);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 40), alu);
  plate.rotation.x = Math.PI / 2;
  plate.position.set(0, 0.75, -T / 2 - 0.015);
  // modulo fotocamera quadrato con angoli tondi, nell'angolo in alto (a sinistra guardando il retro): due obiettivi grandi, flash e sensore piccolo
  const camGroup = new THREE.Group();
  camGroup.position.set(1.0, 1.52, -T / 2);
  const camBump = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.36, 0.03, 4, 0.014), mat(0x232326, 0.3, { metalness: 0.5 }));
  camBump.position.z = -0.012;
  camGroup.add(camBump);
  const ringMat = mat(0x111113, 0.25, { metalness: 0.6 }), lensMat = mat(0x050507, 0.08);
  for (const [lx, ly] of [[0.085, 0.085], [0.085, -0.085]]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.02, 28), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(lx, ly, -0.035);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.045, 24), lensMat);
    lens.rotation.y = Math.PI; lens.position.set(lx, ly, -0.0455);
    camGroup.add(ring, lens);
  }
  const flash = new THREE.Mesh(new THREE.CircleGeometry(0.024, 20), mat(0x9a968a, 0.4));
  flash.rotation.y = Math.PI; flash.position.set(-0.085, 0.085, -0.0275);
  const sensor = new THREE.Mesh(new THREE.CircleGeometry(0.014, 12), mat(0x050507, 0.2));
  sensor.rotation.y = Math.PI; sensor.position.set(-0.085, -0.085, -0.0275);
  camGroup.add(flash, sensor);
  tilt.add(slab, bezel, glass2, plate, camGroup);
  pad.add(dock, arm, tilt);
  pad.scale.setScalar(0.98);
  pad.position.set(7.1, 0, 0.9);
  pad.rotation.y = -0.3;
  pad.name = 'ipad';
  shadowed(pad); pickable(pad, 'ipad'); scene.add(pad);
  glass2.userData.screen = 'ipad'; // lo schermo si tocca: main.ts legge le UV del punto colpito
  anchor(pad, 'ipad', 0, 2.0, 0.1);
}
