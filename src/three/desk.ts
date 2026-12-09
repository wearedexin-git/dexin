// Atmosfera e riempimento della scrivania: la lampada (interattiva) che accende la sera, i bigliettini,
// la tazza, la pianta e il foglio con la penna. Tutto disegnato nel codice.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTexture } from './scene';
import type { Props, PropsCtx } from './props';
import { buildDevices } from './devices';

export interface Mood {
  /** accende o spegne la lampada: sera calda ↔ ufficio di giorno. Ritorna true se ora è accesa */
  toggle: () => boolean;
  /** riapplica luci e colori (da chiamare dopo aver impostato la mappa d'ambiente) */
  apply: () => void;
  /** parte un piccolo gesto (la scena è viva senza essere sempre in movimento) */
  pulse: () => void;
  /** fa avanzare il gesto in corso; true finché dura */
  idle: (dt: number) => boolean;
}

export interface DeskLights { window: THREE.SpotLight; hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight; fill: THREE.SpotLight }

export function buildDeskExtras(ctx: PropsCtx, L: DeskLights, props: Props): Mood {
  const { scene, mat, shadowed, pickable } = ctx;
  buildDevices(ctx);
  const add = <T extends THREE.Object3D>(o: T, id?: string) => { shadowed(o); if (id) pickable(o, id); scene.add(o); return o; };

  /* Sottomano in feltro scuro sotto gli oggetti: definisce la zona di lavoro e dà un secondo livello di colore */
  const padTex = canvasTexture(256, 256, (c) => {
    c.fillStyle = '#9b9fa5'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3500; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(40,30,25,0.10)'; c.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5); }
  }, 0);
  padTex.wrapS = padTex.wrapT = THREE.RepeatWrapping;
  padTex.repeat.set(8, 4);
  const pad = new THREE.Mesh(new RoundedBoxGeometry(9.6, 0.07, 5.2, 3, 0.03), new THREE.MeshStandardMaterial({ color: 0xffffff, map: padTex, roughness: 0.95 }));
  pad.position.set(5.1, 0, 0.45);
  pad.name = 'sottomano';
  add(pad);

  /* Lampada a fungo: piccola (≈33 cm), tra il visore e il divano, sotto il poster Macchiato */
  const lamp = new THREE.Group();
  const cream = mat(0xe9e2d4, 0.45);
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0xf2a26a, roughness: 0.5, emissive: 0xff9a4a, emissiveIntensity: 1.3 });
  lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.1, 28), cream));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.2, 10), cream);
  stem.position.y = 1.15;
  const shade = new THREE.Mesh(new THREE.SphereGeometry(0.95, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), shadeMat);
  shade.position.y = 2.3;
  shade.scale.y = 0.72;
  const under = new THREE.Mesh(new THREE.CircleGeometry(0.95, 28), new THREE.MeshBasicMaterial({ color: 0xffd9a8 }));
  under.rotation.x = Math.PI / 2;
  under.position.y = 2.29;
  under.userData.noReceive = true;
  lamp.add(stem, shade, under);
  lamp.position.set(8.3, 0.05, -1.5);
  lamp.name = 'lampada';
  add(lamp, 'lampada');
  const lampLight = new THREE.PointLight(0xffb36b, 0, 0, 2);
  lampLight.position.set(8.3, 2.1, -1.1);
  scene.add(lampLight);
  /* Bigliettini sulla parete, tra la lavagna e il poster */
  const notes: [number, number, number, number, number][] = [
    [4.5, 3.9, 0xf0d466, 0.08, 1], [5.55, 3.35, 0xeea6b6, -0.12, 2], [4.75, 2.85, 0x9fd6bc, 0.05, 3], [5.75, 4.3, 0xa7c6ee, 0.14, 4],
  ];
  for (const [x, y, col, rz, seed] of notes) {
    const tex = canvasTexture(64, 64, (c) => {
      c.fillStyle = '#' + col.toString(16).padStart(6, '0'); c.fillRect(0, 0, 64, 64);
      c.strokeStyle = 'rgba(40,40,50,0.55)'; c.lineWidth = 2; c.lineCap = 'round';
      for (let i = 0; i < 3 + (seed % 2); i++) { c.beginPath(); c.moveTo(9, 15 + i * 12); c.lineTo(22 + ((seed * 13 + i * 17) % 30), 15 + i * 12 + (i % 2) * 2); c.stroke(); }
    }, 8);
    const n = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    n.position.set(x, y, -2.53);
    n.rotation.z = rz;
    add(n);
  }

  /* Tazza di caffè, davanti al visore */
  const mug = new THREE.Group();
  const ceramic = mat(0xf1ede6, 0.3);
  mug.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.45, 0.8, 28, 1, true), ceramic));
  const mugBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 28), ceramic);
  mugBase.position.y = -0.4;
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.46, 28), mat(0x3b2418, 0.2));
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.32;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 10, 20, Math.PI * 1.15), ceramic);
  handle.position.set(0.5, 0, 0);
  handle.rotation.z = -Math.PI * 0.58;
  mug.add(mugBase, coffee, handle);
  mug.position.set(7.75, 0.48, 2.2); // sopra il sottobicchiere
  mug.rotation.y = -0.6;
  mug.name = 'tazza';
  add(mug);

  /* Foglio con appunti e penna */
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.8), new THREE.MeshStandardMaterial({
    roughness: 0.9,
    map: canvasTexture(128, 180, (c) => {
      c.fillStyle = '#f7f5ef'; c.fillRect(0, 0, 128, 180);
      c.strokeStyle = 'rgba(50,60,90,0.55)'; c.lineWidth = 2; c.lineCap = 'round';
      for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(14, 24 + i * 15); c.lineTo(34 + ((i * 37) % 70), 24 + i * 15 + (i % 3)); c.stroke(); }
      c.strokeStyle = 'rgba(210,70,60,0.8)'; c.strokeRect(78, 124, 34, 30);
    }, 8),
  }));
  sheet.rotation.set(-Math.PI / 2, 0, 0.35);
  sheet.position.set(5.6, 0.012, 2.55);
  sheet.scale.setScalar(0.68); // ~A5 su una scrivania da 70 cm
  sheet.name = 'foglio';
  add(sheet);
  const pen = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 1.3, 4, 10), mat(0x1d2c4c, 0.35));
  pen.rotation.set(0, 0.5, Math.PI / 2);
  pen.position.set(6.1, 0.09, 2.85);
  pen.name = 'penna';
  add(pen);

  /* Piantina in vaso, dietro la lavagna e il quaderno: foglie come ellissi allungate che si aprono */
  const plant = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.45, 0.8, 20), mat(0xc9714b, 0.7));
  pot.position.y = 0.4;
  plant.add(pot);
  const leafMat = mat(0x4f8c4b, 0.55);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.3, tilt = 0.35 + (i % 3) * 0.22;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), leafMat);
    leaf.scale.set(0.16, 0.85 + (i % 3) * 0.2, 0.05);
    const piv = new THREE.Group();
    leaf.position.y = leaf.scale.y;
    piv.add(leaf);
    piv.position.y = 0.8;
    piv.rotation.set(tilt, a, 0, 'YXZ');
    plant.add(piv);
  }
  plant.position.set(9.6, 0.0, -1.8); // lato destro, tra la lampada e l alieno
  plant.scale.setScalar(0.6);
  plant.name = 'pianta';
  add(plant);

  /* Atmosfera: sera calda con la lampada accesa, ufficio luminoso con la lampada spenta */
  const base = { win: L.window.intensity, hemi: L.hemi.intensity, sun: L.sun.intensity, fill: L.fill.intensity };
  const day = new THREE.Color(0xdad7d1), night = new THREE.Color(0x2a2420);
  let on = true;
  const apply = () => {
    const mix = (d: number, n: number) => (on ? n : d);
    L.window.intensity = base.win * mix(1, 0.1);
    L.hemi.intensity = base.hemi * mix(1, 0.3);
    L.sun.intensity = base.sun * mix(1, 0.3);
    L.fill.intensity = base.fill * mix(1, 0.1);
    scene.environmentIntensity = mix(0.3, 0.08);
    scene.background = on ? night : day;
    lampLight.intensity = on ? 18 : 0;
    shadeMat.emissiveIntensity = on ? 1.3 : 0.05;
    under.visible = on;
  };

  /* Piccoli gesti a turno, uno ogni tanto: pianta e alieno ondeggiano, il vinile gira, le teste annuiscono, la lampada respira */
  let phase = 2, t = 0, active = false;
  let b = { plant: 0, alien: 0, spin: 0, heads: [] as number[] };
  const heads = Object.values(props.heads);
  const pulse = () => {
    if (active) return;
    active = true; t = 0; phase = (phase + 1) % 3;
    b = { plant: plant.rotation.z, alien: props.alien.rotation.z, spin: props.coaster.rotation.y, heads: heads.map((h) => h.rotation.z) };
  };
  const idle = (dt: number) => {
    if (!active) return false;
    t += dt;
    const u = Math.min(1, t / 2.4), e = Math.sin(Math.PI * u);
    if (phase === 0) {
      plant.rotation.z = b.plant + 0.05 * e * Math.sin(u * 6 * Math.PI);
      props.alien.rotation.z = b.alien + 0.035 * e * Math.sin(u * 4 * Math.PI);
    } else if (phase === 1) {
      props.coaster.rotation.y = b.spin + (Math.PI * 2 / 3) * u * u * (3 - 2 * u);
      heads.forEach((h, i) => { h.rotation.z = b.heads[i] + 0.1 * e * Math.sin(u * 4 * Math.PI + i * 1.6); });
    } else if (on) {
      lampLight.intensity = 18 * (1 + 0.14 * e * Math.sin(u * 4 * Math.PI));
    }
    if (u >= 1) { active = false; plant.rotation.z = b.plant; props.alien.rotation.z = b.alien; heads.forEach((h, i) => { h.rotation.z = b.heads[i]; }); if (on) lampLight.intensity = 18; }
    return u < 1;
  };
  return { toggle: () => { on = !on; apply(); return on; }, apply, pulse, idle };
}
