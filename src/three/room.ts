// Dettagli della stanza (15/12): la placca con interruttore e presa sulla parete
// e la sedia da ufficio davanti alla scrivania, vista da dietro. Tutto disegnato nel codice.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';

type Mat = (color: number, roughness?: number, extra?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial;

function roundRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

/** placca bianca a 3 moduli (≈12 × 8 cm): un interruttore a bilanciere e una presa grande. Il retro sta a z = 0 */
export function wallOutlet(mat: Mat) {
  const g = new THREE.Group();
  g.name = 'presa';
  const white = mat(0xf4f2ee, 0.35);
  const plate = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.74, 0.07, 3, 0.03), white);
  plate.position.z = 0.035;
  // telaio interno appena più scuro, come i frutti incassati nella placca
  const frame = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.5, 0.02, 2, 0.008), mat(0xe9e6e0, 0.4));
  frame.position.z = 0.075;
  // interruttore (1 modulo, a sinistra)
  const rocker = new THREE.Mesh(new RoundedBoxGeometry(0.21, 0.44, 0.05, 3, 0.02), white);
  rocker.position.set(-0.29, 0, 0.09);
  rocker.rotation.x = 0.06; // il bilanciere pende appena da un lato
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.01), mat(0xc9a56a, 0.5));
  led.position.set(-0.29, 0.12, 0.118);
  // presa (2 moduli, a destra): incavo rotondo con i due fori e le linguette di terra
  const socketX = 0.12;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 40), mat(0xe2dfd9, 0.5));
  cup.rotation.x = Math.PI / 2;
  cup.position.set(socketX, 0, 0.078);
  const holeMat = mat(0x2a2a2a, 0.8);
  const holes: THREE.Mesh[] = [];
  for (const dx of [-0.07, 0.07]) {
    const h = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), holeMat);
    h.position.set(socketX + dx, 0, 0.095);
    holes.push(h);
  }
  for (const dy of [-0.17, 0.17]) {
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.015), mat(0xb9b7b2, 0.3, { metalness: 0.7 }));
    clip.position.set(socketX, dy, 0.09);
    holes.push(clip);
  }
  g.add(plate, frame, rocker, led, cup, ...holes);
  g.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.receiveShadow = true; });
  plate.castShadow = true;
  return g;
}

/**
 * Sedia da ufficio vista da dietro: schienale in rete scura leggermente curvo, cornice nera,
 * supporto centrale, braccioli e seduta. L'origine è sul pavimento, al centro della base; la sedia guarda verso -z.
 */
export function officeChair(mat: Mat) {
  const g = new THREE.Group();
  g.name = 'sedia';
  const black = mat(0x1d1e21, 0.45);
  const fabric = mat(0xffffff, 0.92, { map: meshTexture() });
  const SEAT_Y = 4.1; // ≈ 45 cm dal pavimento, abbassata per stare sotto il piano

  // schienale: lastra arrotondata, suddivisa e piegata in modo che abbracci la schiena
  const back = (w: number, h: number, d: number, r: number) => {
    let geo: THREE.BufferGeometry = new THREE.ExtrudeGeometry(roundRect(w, h, r), {
      depth: d, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 10,
    });
    geo.translate(0, 0, -d / 2);
    geo = new TessellateModifier(0.25, 8).modify(geo);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      // curva orizzontale (i fianchi vanno avanti) e un leggero rigonfiamento lombare in basso
      p.setZ(i, p.getZ(i) - 0.07 * x * x - 0.12 * Math.exp(-((y + 0.9) ** 2) / 0.6));
    }
    geo.deleteAttribute('normal');
    geo = mergeVerticesSafe(geo);
    geo.computeVertexNormals();
    return geo;
  };
  const BW = 4.0, BH = 4.1;
  const frame = new THREE.Mesh(back(BW + 0.24, BH + 0.24, 0.12, 0.9), black);
  const net = new THREE.Mesh(back(BW, BH, 0.1, 0.8), fabric);
  net.position.z = 0.06; // la rete sta appena davanti alla cornice, dalla parte di chi guarda
  // UV della rete: proiezione piana sullo schienale
  const pos = net.geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / BW + 0.5; uv[i * 2 + 1] = pos.getY(i) / BH + 0.5; }
  net.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const backrest = new THREE.Group();
  backrest.add(frame, net);
  backrest.position.set(0, SEAT_Y + 0.45 + BH / 2, 1.9);
  backrest.rotation.x = -0.1; // un po' reclinato all'indietro
  // supporto centrale che scende dallo schienale sotto la seduta
  const spine = new THREE.Mesh(new RoundedBoxGeometry(0.55, 2.2, 0.22, 3, 0.08), black);
  spine.position.set(0, SEAT_Y + 0.35, 2.05);
  spine.rotation.x = -0.1;
  // seduta
  const seat = new THREE.Mesh(new RoundedBoxGeometry(4.4, 0.6, 4.2, 4, 0.25), mat(0x2b2c30, 0.9));
  seat.position.set(0, SEAT_Y, 0);
  // braccioli: montante e appoggio
  const arms: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new RoundedBoxGeometry(0.22, 1.9, 0.45, 2, 0.08), black);
    post.position.set(sx * 2.25, SEAT_Y + 0.9, 0.6);
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.2, 2.2, 3, 0.09), black);
    pad.position.set(sx * 2.3, SEAT_Y + 1.85, 0.1);
    arms.push(post, pad);
  }
  // colonna e base a cinque razze con le ruote
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, SEAT_Y - 0.9, 20), mat(0x2a2b2e, 0.3, { metalness: 0.6 }));
  column.position.y = 0.9 + (SEAT_Y - 0.9) / 2 - 0.3;
  const legs: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.22, 2.8, 2, 0.08), black);
    leg.position.set(Math.sin(a) * 1.3, 0.75, Math.cos(a) * 1.3);
    leg.rotation.y = a;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 18), black);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.sin(a) * 2.6, 0.28, Math.cos(a) * 2.6);
    legs.push(leg, wheel);
  }
  g.add(backrest, spine, seat, ...arms, column, ...legs);
  g.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

/** ricuce i vertici duplicati dalla tassellazione, così le normali vengono morbide */
function mergeVerticesSafe(geo: THREE.BufferGeometry) {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo;
  const p = nonIndexed.attributes.position;
  const map = new Map<string, number>();
  const verts: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    let k = map.get(key);
    if (k === undefined) { k = verts.length / 3; map.set(key, k); verts.push(p.getX(i), p.getY(i), p.getZ(i)); }
    index.push(k);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  out.setIndex(index);
  return out;
}

/** trama della rete dello schienale: maglia fitta grigio antracite */
function meshTexture() {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#4b4d53'; c.fillRect(0, 0, S, S);
  c.strokeStyle = 'rgba(160,162,168,0.45)'; c.lineWidth = 1;
  for (let i = -S; i < S * 2; i += 6) {
    c.beginPath(); c.moveTo(i, 0); c.lineTo(i + S, S); c.stroke();
    c.beginPath(); c.moveTo(i, S); c.lineTo(i + S, 0); c.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 7);
  tex.anisotropy = 8;
  return tex;
}

/**
 * Lampada da terra (15/12, sulla seconda foto dell'utente): base tonda nera, asta sottile e dritta che in cima
 * piega ad angolo morbido in un braccio corto, portalampada nero e lampadina a globo con il filamento acceso.
 * Il filo esce dalla base e corre sul pavimento con l'interruttore a pedale.
 * L'origine è sul pavimento, al centro della base; il braccio va verso -x. Restituisce anche la luce della lampadina.
 */
export function floorLamp(mat: Mat, height = 14, arm = 1.25) {
  const g = new THREE.Group();
  g.name = 'lampada';
  const black = mat(0x1c1c1e, 0.5, { metalness: 0.3 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.2, 0.22, 48), black);
  base.position.y = 0.11;
  // asta + curva + braccio in un solo tubo
  const R = 0.32; // raggio della curva in cima
  const path = new THREE.CurvePath<THREE.Vector3>();
  path.add(new THREE.LineCurve3(new THREE.Vector3(0, 0.2, 0), new THREE.Vector3(0, height - R, 0)));
  path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, height - R, 0), new THREE.Vector3(0, height, 0), new THREE.Vector3(-R, height, 0)));
  path.add(new THREE.LineCurve3(new THREE.Vector3(-R, height, 0), new THREE.Vector3(-arm, height, 0)));
  path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-arm, height, 0), new THREE.Vector3(-arm - 0.12, height, 0), new THREE.Vector3(-arm - 0.12, height - 0.12, 0)));
  const pole = new THREE.Mesh(new THREE.TubeGeometry(path, 160, 0.06, 10, false), black);
  // portalampada: cilindro nero che pende dal braccio
  const bx = -arm - 0.12;
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.6, 24), black);
  socket.position.set(bx, height - 0.42, 0);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.12, 20), mat(0x8a7a5c, 0.35, { metalness: 0.8 }));
  ring.position.set(bx, height - 0.78, 0);
  // lampadina a globo: vetro chiaro, filamento caldo acceso
  const BR = 0.62;
  const bulbY = height - 0.82 - BR * 0.92;
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(BR, 40, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xfff4e2, roughness: 0.08, transmission: 0.0, transparent: true, opacity: 0.4, emissive: 0xffd49a, emissiveIntensity: 0.85, depthWrite: false }),
  );
  glass.position.set(bx, bulbY, 0);
  const filamentPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.1, 0.35, 0), new THREE.Vector3(-0.12, 0.05, 0.02), new THREE.Vector3(-0.05, -0.12, 0),
    new THREE.Vector3(0.05, -0.12, 0), new THREE.Vector3(0.12, 0.05, -0.02), new THREE.Vector3(0.1, 0.35, 0),
  ]);
  const filament = new THREE.Mesh(new THREE.TubeGeometry(filamentPath, 40, 0.014, 6, false), new THREE.MeshBasicMaterial({ color: 0xffc070 }));
  filament.position.set(bx, bulbY, 0);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.5, 8), new THREE.MeshBasicMaterial({ color: 0xf3e6cc }));
  stem.position.set(bx, bulbY + 0.3, 0);
  // filo sul pavimento con l'interruttore a pedale
  const cablePath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.9, 0.05, 0.6), new THREE.Vector3(-1.8, 0.05, 1.3), new THREE.Vector3(-2.4, 0.05, 2.6), new THREE.Vector3(-2.1, 0.05, 4.2),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cablePath, 40, 0.045, 6, false), black);
  const pedal = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.18, 0.75, 3, 0.08), black);
  pedal.position.set(-2.35, 0.09, 2.7);
  pedal.rotation.y = 0.3;
  g.add(base, pole, socket, ring, glass, filament, stem, cable, pedal);
  g.traverse((m) => { if ((m as THREE.Mesh).isMesh && m !== glass && m !== filament && m !== stem) { m.castShadow = true; m.receiveShadow = true; } });
  // luce calda e morbida della lampadina: illumina la parete vicina, si spegne prima di arrivare agli oggetti
  const light = new THREE.PointLight(0xffc27a, 22, 9, 2);
  light.position.set(bx, bulbY, 0.2);
  g.add(light);
  return { lamp: g, light, glass: glass.material, filament: filament.material };
}
