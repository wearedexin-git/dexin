// Lo scaffale Dexin in 3D stilizzato. Qui: struttura, luci e zona "Gioco & contatti";
// gli altri oggetti sono in props.ts.
// Tutto è costruito con forme semplici e texture disegnate nel codice: nessun modello da scaricare.
// Unità arbitrarie: il piano del mobile è a y = 0, la parete a z = -2.6, il fronte del mobile a z = +2.6.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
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
  wall: 0xeceae6,
  cabinet: 0xf4f4f2,
  yellow: 0xffc928,
  red: 0xe23a2e,
  blue: 0x2346c8,
  orange: 0xff9a1f,
  wood: 0xd9b88a,
  navy: 0x1d2c4c,
};

/* ---------- Texture disegnate su canvas ---------- */

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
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
    g.addColorStop(1, '#4a4a4a');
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
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 1024, 1024);
    // pizza stilizzata
    c.save();
    c.translate(512, 600);
    c.fillStyle = '#f2c46d';
    c.beginPath(); c.arc(0, 0, 230, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e24a33';
    c.beginPath(); c.arc(0, 0, 195, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff3d6';
    for (let i = 0; i < 6; i++) { const a = i * 1.05; c.beginPath(); c.arc(Math.cos(a) * 110, Math.sin(a) * 110, 38, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#2f8f3a';
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; c.beginPath(); c.ellipse(Math.cos(a) * 60, Math.sin(a) * 60, 22, 11, a, 0, Math.PI * 2); c.fill(); }
    c.restore();
    c.fillStyle = '#111';
    c.textAlign = 'center';
    c.font = `900 92px ${SANS}`;
    c.fillText('MAKE PIZZA NOT WAR', 512, 930);
    // il foglietto "Sto in call!"
    c.save();
    c.translate(512, 230);
    c.rotate(-0.03);
    c.fillStyle = '#fbfbfb';
    c.shadowColor = 'rgba(0,0,0,.18)';
    c.shadowBlur = 18;
    c.fillRect(-300, -170, 600, 340);
    c.shadowBlur = 0;
    c.fillStyle = '#ec2f8c';
    c.font = `140px ${HAND}`;
    c.fillText('STO IN', -10, -20);
    c.fillText('CALL !', 0, 120);
    c.restore();
  });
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
    c.fillStyle = '#111';
    c.font = `92px ${HAND}`;
    c.fillText('BEVERDÌ', 190, 720);
    c.font = `40px ${HAND}`;
    c.fillText('ore 12.00', 520, 760);
  });
}

function notebookTexture() {
  return canvasTexture(512, 700, (c) => {
    c.fillStyle = '#1d2c4c';
    c.fillRect(0, 0, 512, 700);
    c.fillStyle = '#ffffff';
    c.font = `800 44px ${SANS}`;
    ['APPUNTI', 'DA QUEL MEETING', 'CHE POTEVA', 'ESSERE UNA MAIL'].forEach((l, i) => c.fillText(l, 36, 450 + i * 54));
    c.fillRect(36, 400, 4, 220);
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
  // la luce ambiente ora arriva soprattutto dalla mappa d'ambiente (main.ts); l'emisferica resta come riempimento
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d4cc, 0.25));
  // luce principale dall'alto, davanti a sinistra (come nella foto: le ombre cadono sulla parete a destra)
  const sun = new THREE.DirectionalLight(0xfff4e8, 2.3);
  sun.position.set(-7, 13, 12);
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
  fill.position.set(3, 17, 12);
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

  // mobile lungo tutto lo scaffale, profondo 3 unità come nella foto: da x = -10.5 a x = 19.5, da z = -2.6 a z = 0.4
  const cabinet = shadowed(new THREE.Mesh(new RoundedBoxGeometry(30, 4.4, 3.0, 4, 0.08), mat(PALETTE.cabinet, 0.4)), false);
  cabinet.position.set(4.5, -2.2, -1.1);
  cabinet.name = 'mobile';
  scene.add(cabinet);
  // fughe delle ante e pomelli (coordinate x del mondo, misurate sulla foto)
  const seam = mat(0xdedede, 0.6);
  for (const x of CABINET.seams) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, 3.6, 0.02), seam);
    s.position.set(x - 4.5, -0.2, 1.51);
    cabinet.add(s);
  }
  for (const x of CABINET.knobs) {
    const k = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 20), mat(0xd4d4d4, 0.3, { metalness: 0.2 })));
    k.rotation.x = Math.PI / 2;
    k.position.set(x - 4.5, 1.3, 1.56);
    cabinet.add(k);
  }

  /* Bicchiere generico (corpo + bordo arrotolato + interno chiaro) */
  const makeCup = (color: number, height = CUP.height) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(CUP.top, CUP.bottom, height, 40, 1, true),
      mat(color, 0.35, { side: THREE.DoubleSide }),
    );
    body.position.y = height / 2;
    const inside = new THREE.Mesh(new THREE.CircleGeometry(CUP.top * 0.92, 40), mat(0xf6d6dc, 0.5));
    inside.rotation.x = -Math.PI / 2;
    inside.position.y = height * 0.82;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(CUP.top, 0.035, 10, 48), mat(0xffffff, 0.3));
    lip.rotation.x = Math.PI / 2;
    lip.position.y = height;
    const base = new THREE.Mesh(new THREE.CircleGeometry(CUP.bottom, 32), mat(color, 0.4));
    base.rotation.x = Math.PI / 2;
    g.add(body, inside, lip, base);
    return shadowed(g);
  };

  /* Pila di bicchieri rossi: cliccandola si gioca */
  const stack = new THREE.Group();
  const stackBase = makeCup(PALETTE.red, 1.25);
  stack.add(stackBase);
  for (let i = 1; i <= 8; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(CUP.top + 0.01 + i * 0.002, 0.03, 8, 40), mat(i % 2 ? PALETTE.red : 0xffffff, 0.35));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.25 + i * 0.055;
    shadowed(ring);
    stack.add(ring);
  }
  stack.position.set(-2.89, 0, -1.84);
  stack.name = 'pila';
  pickable(stack, 'beerpong');
  scene.add(stack);
  anchor(stack, 'beerpong', 0, 1.9, 0);
  anchor(stack, 'zone:gioco', -0.1, 2.25, 0);

  /* Bicchieri blu sdraiati e palline */
  const blue = makeCup(PALETTE.blue, 1.3);
  blue.rotation.set(0, -0.5, -Math.PI / 2 + 0.12);
  blue.position.set(-3.24, 0.53, -1.47);
  blue.scale.setScalar(1.4);
  blue.name = 'blu';
  scene.add(blue);
  const balls = new THREE.Group();
  balls.name = 'palline';
  scene.add(balls);
  const ballMat = mat(PALETTE.orange, 0.45);
  const ballGeo = new THREE.SphereGeometry(0.2, 24, 16);
  [[-2.35, 0.95], [-2.0, 1.35], [-1.7, 0.9], [-2.3, 1.65], [-1.65, 1.6], [-2.6, 1.3], [-1.95, 1.95]].forEach(([x, z]) => {
    const b = shadowed(new THREE.Mesh(ballGeo, ballMat));
    b.position.set(x + 0.38, 0.2, z - 2.29);
    pickable(b, 'beerpong');
    balls.add(b);
  });

  /* Scatola della pizza appoggiata alla parete */
  const boxMats = [mat(0xf2f2f2, 0.8), mat(0xf2f2f2, 0.8), mat(0xffffff, 0.8), mat(0xf2f2f2, 0.8),
    new THREE.MeshStandardMaterial({ map: pizzaBoxTexture(), roughness: 0.85 }), mat(0xf2f2f2, 0.8)];
  const pizza = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 0.42), boxMats));
  pizza.position.set(-5.28, 1.98, -1.26);
  pizza.scale.setScalar(1.25);
  pizza.rotation.set(-0.1, 0.18, 0);
  pizza.name = 'pizza';
  pickable(pizza, 'pizza');
  scene.add(pizza);
  anchor(pizza, 'pizza', 0, 1.32, 0.3);

  /* Semaforo */
  const tl = new THREE.Group();
  const yellow = mat(PALETTE.yellow, 0.35);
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
      map: lensTexture(color, text), roughness: 0.25,
      emissive: new THREE.Color(color), emissiveIntensity: 0, emissiveMap: null,
    });
    lenses[id] = m;
    // la scritta vera, ritagliata dalla foto IMG_6065
    new THREE.TextureLoader().load(`/tex/lens-${id}.jpg`, (t) => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.needsUpdate = true; });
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
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.3, 0.14), mat(PALETTE.wood, 0.7));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.0), new THREE.MeshStandardMaterial({ map: whiteboardTexture(), roughness: 0.2 }));
  board.position.z = 0.075;
  const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 12), mat(0x111111, 0.4));
  marker.rotation.z = Math.PI / 2;
  marker.position.set(-0.2, 1.72, 0.03);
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
