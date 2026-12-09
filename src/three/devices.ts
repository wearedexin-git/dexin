// MacBook e iPad sulla scrivania: forme semplici e schermi disegnati su canvas (nessun logo, nessuna foto).
// Il MacBook mostra la pagina Dexin (al click si aprono i contatti); l'iPad è un lettore musicale.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTexture, SANS } from './scene';
import type { PropsCtx } from './props';
import { createPlayer, DURATION, TRACKS } from './music';

const ORANGE = '#ff8a1e', INK = '#17181a', PAPER = '#f4f1ea';

/** disegna lo schermo con gli angoli arrotondati: fuori resta nero, quindi spento */
function rounded(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  return canvasTexture(w, h, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    c.save(); c.beginPath(); c.roundRect(0, 0, w, h, 46); c.clip();
    draw(c);
    c.restore();
  }, 0);
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
}

/** pagina d'esempio sul MacBook: titolo grande e pulsante "Scrivici" */
function macScreen() {
  return rounded(1024, 640, (c) => {
    c.fillStyle = PAPER; c.fillRect(0, 0, 1024, 640);
    c.fillStyle = INK; c.font = `800 44px ${SANS}`; c.textAlign = 'left';
    c.fillText('dexin.', 56, 84);
    c.font = `600 24px ${SANS}`; c.fillStyle = '#555';
    ['Lavori', 'Team', 'Contatti'].forEach((t, i) => c.fillText(t, 640 + i * 120, 82));
    c.fillStyle = INK; c.font = `800 76px ${SANS}`;
    c.fillText('Parliamo del', 56, 260); c.fillText('tuo progetto.', 56, 346);
    c.fillStyle = '#555'; c.font = `500 28px ${SANS}`;
    c.fillText('Esperienze digitali, UX e comunicazione.', 56, 414);
    c.fillStyle = ORANGE; roundRect(c, 56, 470, 260, 76, 38); c.fill();
    c.fillStyle = '#fff'; c.font = `700 30px ${SANS}`; c.fillText('Scrivici  →', 96, 518);
    c.fillStyle = ORANGE; c.beginPath(); c.arc(860, 400, 120, 0, Math.PI * 2); c.fill();
    c.fillStyle = INK; roundRect(c, 790, 330, 140, 140, 24); c.fill();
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
  return canvasTexture(512, 360, (c) => {
    c.fillStyle = '#c3c5c9'; c.fillRect(0, 0, 512, 360);
    c.fillStyle = '#1b1c1e';
    for (let k = 0; k < 14; k++) { roundRect(c, 20 + k * 34, 18, 30, 16, 3); c.fill(); } // riga dei tasti funzione
    for (let r = 0; r < 4; r++) for (let k = 0; k < 14; k++) { roundRect(c, 20 + k * 34, 42 + r * 34, 30, 30, 4); c.fill(); }
    roundRect(c, 20, 178, 70, 30, 4); c.fill(); roundRect(c, 96, 178, 304, 30, 4); c.fill(); roundRect(c, 406, 178, 86, 30, 4); c.fill();
    c.fillStyle = '#b9bbbf'; c.strokeStyle = '#a2a5a9'; c.lineWidth = 3;
    roundRect(c, 136, 226, 240, 112, 12); c.fill(); c.stroke();
  }, 0);
}

const screenMat = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 1.05, roughness: 0.35 });

export function buildDevices({ scene, mat, shadowed, pickable, anchor }: PropsCtx) {
  const alu = mat(0xc2c4c8, 0.4, { metalness: 0.35 }); // alluminio chiaro
  const glassMat = mat(0x0b0b0c, 0.25);

  /* MacBook aperto: corpo sottile in alluminio, schermo inclinato all'indietro con bordo nero sottile */
  const mac = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.09, 1.95, 4, 0.045), alu);
  base.position.y = 0.045;
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(2.62, 1.84), new THREE.MeshStandardMaterial({ map: keysTexture(), roughness: 0.6 }));
  keys.rotation.x = -Math.PI / 2; keys.position.set(0, 0.092, 0.02);
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.07, -0.93);
  hinge.rotation.x = -0.33;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(2.8, 1.9, 0.06, 4, 0.05), alu);
  lid.position.y = 0.95;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.72, 1.82), glassMat);
  glass.position.set(0, 0.95, 0.032);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.625), screenMat(macScreen()));
  screen.position.set(0, 0.95, 0.033);
  hinge.add(lid, glass, screen);
  mac.add(base, keys, hinge);
  mac.scale.setScalar(1.15);
  mac.position.set(4.1, 0, 0.3);
  mac.rotation.y = 0.06;
  mac.name = 'macbook';
  shadowed(mac); pickable(mac, 'macbook'); scene.add(mac);
  anchor(mac, 'macbook', 0, 2.2, -0.6);
  anchor(mac, 'zone:tech', 0, 2.4, -0.6);

  /* iPad sottile con bordo minimo e angoli molto arrotondati, su un disco piatto in alluminio */
  const pad = new THREE.Group();
  const dock = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 0.05, 48), alu);
  dock.position.set(0, 0.025, -0.1);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.1), alu);
  stem.position.set(0, 0.2, -0.12);
  const tilt = new THREE.Group();
  tilt.position.set(0, 0.1, 0.12);
  tilt.rotation.x = -0.45;
  const slab = new THREE.Mesh(new RoundedBoxGeometry(2.5, 1.75, 0.07, 4, 0.16), alu);
  slab.position.y = 0.875;
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.65), glassMat);
  bezel.position.set(0, 0.875, 0.036);
  const glass2 = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.6), screenMat(padScreen()));
  glass2.position.set(0, 0.875, 0.037);
  tilt.add(slab, bezel, glass2);
  pad.add(dock, stem, tilt);
  pad.scale.setScalar(0.98);
  pad.position.set(7.1, 0, 0.9);
  pad.rotation.y = -0.3;
  pad.name = 'ipad';
  shadowed(pad); pickable(pad, 'ipad'); scene.add(pad);
  glass2.userData.screen = 'ipad'; // lo schermo si tocca: main.ts legge le UV del punto colpito
  anchor(pad, 'ipad', 0, 2.0, 0.1);
}
