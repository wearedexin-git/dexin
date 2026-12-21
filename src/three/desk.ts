// Atmosfera e riempimento della scrivania: la luce calda della sera, i bigliettini, la tazza e la pianta.
// Tutto disegnato nel codice.

import * as THREE from 'three';
import { canvasTexture } from './scene';
import type { Props, PropsCtx } from './props';
import { buildDevices } from './devices';
import { isNatale } from './natale';

export interface Mood {
  /** riapplica luci e colori (da chiamare dopo aver impostato la mappa d'ambiente) */
  apply: () => void;
  /** parte un piccolo gesto (la scena è viva senza essere sempre in movimento) */
  pulse: () => void;
  /** fa avanzare il gesto in corso (e il cambio di luce); true finché dura */
  idle: (dt: number) => boolean;
  /** accende o spegne la lampada da terra: sera ↔ giorno. Restituisce true se ora è sera */
  toggle: () => boolean;
}

export interface DeskLights {
  window: THREE.SpotLight; hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight; fill: THREE.SpotLight;
  lamp: { light: THREE.PointLight; glass: THREE.MeshPhysicalMaterial; filament: THREE.MeshBasicMaterial };
}

export function buildDeskExtras(ctx: PropsCtx, L: DeskLights, props: Props): Mood {
  const { scene, shadowed, pickable } = ctx;
  buildDevices(ctx);
  const add = <T extends THREE.Object3D>(o: T, id?: string) => { shadowed(o); if (id) pickable(o, id); scene.add(o); return o; };

  // 15/12: tolta la luce calda della lampada (faceva una macchia sulla parete senza una fonte visibile)
  /* Bigliettini sulla parete, tra la lavagna e il poster */
  const notes: [number, number, number, number, number][] = [
    [3.95, 3.9, 0xf0d466, 0.08, 1], [5.0, 3.35, 0xeea6b6, -0.12, 2], [4.2, 2.85, 0x9fd6bc, 0.05, 3], [5.2, 4.3, 0xa7c6ee, 0.14, 4], // 11/12: spostati a sinistra di 0,55, staccati dalla mensola
  ];
  for (const [x, y, col, rz, seed] of notes) {
    const tex = canvasTexture(64, 64, (c) => {
      c.fillStyle = '#' + col.toString(16).padStart(6, '0'); c.fillRect(0, 0, 64, 64);
      c.strokeStyle = 'rgba(40,40,50,0.55)'; c.lineWidth = 2; c.lineCap = 'round';
      for (let i = 0; i < 3 + (seed % 2); i++) { c.beginPath(); c.moveTo(9, 15 + i * 12); c.lineTo(22 + ((seed * 13 + i * 17) % 30), 15 + i * 12 + (i % 2) * 2); c.stroke(); }
    }, 8);
    // come un post-it vero: la striscia di colla in alto resta sul muro, il resto si stacca e si incurva in avanti verso il basso
    const g = new THREE.PlaneGeometry(1.0, 1.0, 2, 12), pa = g.attributes.position as THREE.BufferAttribute;
    const curl = 0.1 + (seed % 3) * 0.05;
    for (let k = 0; k < pa.count; k++) {
      const y = pa.getY(k), x = pa.getX(k), u = Math.max(0, (0.3 - y) / 0.8);
      pa.setZ(k, curl * u * u + 0.03 * u * x * (seed % 2 ? 1 : -1));
    }
    g.computeVertexNormals();
    const n = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide }));
    n.position.set(x, y, -2.565);
    n.rotation.z = rz;
    n.name = `postit-${seed}`; // 15/12: con un nome entrano in scena come gli altri oggetti (main.ts, ARRIVALS)
    add(n);
  }

  /* Tazza di caffè, davanti al visore: ceramica smaltata con spessore vero, bordo arrotondato, piede e caffè con un velo di crema */
  const mug = new THREE.Group();
  const ceramic = new THREE.MeshPhysicalMaterial({ color: 0xf7f4ee, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.15 });
  const V2 = (x: number, y: number) => new THREE.Vector2(x, y);
  // profilo dal centro del fondo: fuori in su, sopra il bordo, dentro in giù (circa 8 cm di diametro e 9 cm di altezza)
  const mugProfile = [
    V2(0, 0.012), V2(0.3, 0.012), V2(0.335, 0), V2(0.365, 0.004), V2(0.385, 0.03), V2(0.39, 0.08),
    V2(0.41, 0.72), V2(0.418, 0.79), V2(0.412, 0.812), V2(0.395, 0.815), V2(0.383, 0.8),
    V2(0.375, 0.72), V2(0.357, 0.14), V2(0.33, 0.1), V2(0, 0.095),
  ];
  const mugBody = new THREE.Mesh(new THREE.LatheGeometry(mugProfile, 48), ceramic);
  // caffè un po' sotto il bordo: centro scuro, crema nocciola verso il bordo
  const coffeeTex = canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, '#2a160c'); g.addColorStop(0.55, '#3d2212'); g.addColorStop(0.85, '#7a4a28'); g.addColorStop(1, '#a8703f');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.372, 40), new THREE.MeshStandardMaterial({ map: coffeeTex, roughness: 0.12 }));
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.66;
  // manico: tubo ovale che entra nella parete in alto e in basso
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.37, 0.64, 0), new THREE.Vector3(0.52, 0.66, 0), new THREE.Vector3(0.63, 0.55, 0),
    new THREE.Vector3(0.63, 0.32, 0), new THREE.Vector3(0.52, 0.2, 0), new THREE.Vector3(0.37, 0.2, 0),
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 40, 0.045, 12), ceramic);
  handle.scale.z = 1.35; // un po' piatto, come un manico vero
  mug.add(mugBody, coffee, handle);
  mug.position.set(8.75, 0.0, 2.45); // appoggiata sulla scrivania, a destra dell'iPad (11/12: prima a x 7,75 copriva l'angolo dello schermo)
  mug.rotation.y = -0.6;
  mug.name = 'tazza';
  add(mug, 'tazza'); // 15/12: cliccabile, tintinna

  /* Piantina in vaso, sul lato destro: vaso di terracotta con bordo e terriccio, foglie lunghe a punta (tipo sansevieria) piegate a V e incurvate, più scure alla base */
  const plant = new THREE.Group();
  const clayTex = canvasTexture(128, 128, (c) => {
    c.fillStyle = '#b8653f'; c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) { const v = (Math.sin(i * 91.7) * 43758.5) % 1; c.fillStyle = `rgba(${v > 0 ? '240,190,150' : '90,40,20'},${0.08 + Math.abs(v) * 0.1})`; c.fillRect(((i * 37) % 128), ((i * 53) % 128), 2, 2); }
  });
  clayTex.wrapS = clayTex.wrapT = THREE.RepeatWrapping;
  const clay = new THREE.MeshStandardMaterial({ map: clayTex, roughness: 0.9 });
  const potProfile = [
    V2(0, 0), V2(0.42, 0), V2(0.45, 0.03), V2(0.55, 0.62), V2(0.555, 0.64), V2(0.64, 0.65), V2(0.66, 0.68),
    V2(0.66, 0.82), V2(0.64, 0.85), V2(0.59, 0.85), V2(0.57, 0.82), V2(0.53, 0.2), V2(0, 0.2),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 36), clay);
  plant.add(pot);
  const soilTex = canvasTexture(128, 128, (c) => {
    c.fillStyle = '#2e2119'; c.fillRect(0, 0, 128, 128);
    const rnd = (k: number) => { const v = Math.sin(k * 127.1) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 500; i++) { c.fillStyle = rnd(i + 0.5) > 0.35 ? 'rgba(20,12,8,0.5)' : 'rgba(110,85,60,0.45)'; c.beginPath(); c.arc(rnd(i + 0.1) * 128, rnd(i + 0.3) * 128, 0.6 + rnd(i + 0.7) * 2, 0, 7); c.fill(); }
  });
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.575, 32), new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1 }));
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.76;
  plant.add(soil);
  // una foglia: striscia che si stringe in punta, piegata a V lungo la nervatura e incurvata all'indietro; colore più scuro alla base
  const leafGeo = (len: number, wid: number, bend: number) => {
    const segL = 22, pos: number[] = [], col: number[] = [], idx: number[] = [];
    const base = new THREE.Color(0x3a6e34), tip = new THREE.Color(0x6fa84f), mid = new THREE.Color();
    for (let j = 0; j <= segL; j++) {
      const t = j / segL, sb = Math.min(1, t / 0.3), w = wid * (0.6 + 0.4 * sb * sb * (3 - 2 * sb)) * Math.pow(Math.min(1, (1 - t) * 2.6), 0.8);
      const y = len * t, z = bend * t * t * len;
      mid.copy(base).lerp(tip, Math.pow(t, 0.8));
      for (const s of [-1, 0, 1]) {
        pos.push(s * w, y, z + (s === 0 ? -wid * 0.18 * (1 - t) : 0));
        const k = s === 0 ? 0.85 : 1; col.push(mid.r * k, mid.g * k, mid.b * k);
      }
    }
    for (let j = 0; j < segL; j++) for (let s = 0; s < 2; s++) {
      const a = j * 3 + s, b = a + 1, c = a + 3, d = a + 4;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
  const LEAVES = 13;
  for (let i = 0; i < LEAVES; i++) {
    const r = (Math.sin(i * 12.9898) * 43758.5453) % 1, inner = i < 5;
    const len = inner ? 1.6 + Math.abs(r) * 0.4 : 1.1 + Math.abs(r) * 0.45;
    const leaf = new THREE.Mesh(leafGeo(len, 0.2 + Math.abs(r) * 0.06, inner ? 0.04 : 0.07 + Math.abs(r) * 0.05), leafMat);
    const piv = new THREE.Group();
    piv.add(leaf);
    piv.position.set(Math.cos(i * 2.4) * 0.12, 0.76, Math.sin(i * 2.4) * 0.12);
    piv.rotation.set(inner ? 0.08 + Math.abs(r) * 0.12 : 0.3 + Math.abs(r) * 0.25, i * 2.4 + r, 0, 'YXZ');
    plant.add(piv);
  }
  plant.position.set(9.6, 0.0, -1.8); // lato destro, vicino all'alieno
  plant.scale.setScalar(0.6);
  plant.name = 'pianta';
  // 21/12 Natale: la piantina (qui sopra, invariata) diventa un alberello cliccabile; finite le feste torna da sola (natale.ts)
  add(plant);
  if (isNatale()) import('./albero').then(({ natalizza }) => { natalizza(plant); shadowed(plant); pickable(plant, 'albero'); }).catch(() => { /* senza rete resta la piantina */ });

  /* Atmosfera: sera calda (lampada accesa) o ufficio luminoso di giorno (lampada spenta).
     15/12: un clic sulla lampada da terra passa dall'una all'altra con una dissolvenza breve */
  const base = { win: L.window.intensity, hemi: L.hemi.intensity, sun: L.sun.intensity, fill: L.fill.intensity, lamp: L.lamp.light.intensity };
  const C = (hex: number) => new THREE.Color(hex);
  const DAY = {
    bg: C(0xdad7d1), win: C(0xfdf6ec), hemi: C(0xffffff), ground: C(0xd8d3cb), sun: C(0xfffcf8), fill: C(0xfffaf2), filament: C(0x6b5a44),
  };
  const NIGHT = {
    bg: C(0x2a2420), win: C(0xffd3a2), hemi: C(0xffe0b8), ground: C(0x8c6a4c), sun: C(0xffd9ae), fill: C(0xffdcb2), filament: C(0xffc070),
  };
  let on = true; // si parte di sera, con la lampada accesa
  let k = 1; // 0 = giorno, 1 = sera (durante la dissolvenza sta in mezzo)
  const bg = new THREE.Color();
  const apply = () => {
    // come nella foto di riferimento dell'utente: di sera tutto è un riempimento caldo e debole, con ombre chiare
    const mix = (d: number, n: number) => d + (n - d) * k;
    const col = (c: THREE.Color, d: THREE.Color, n: THREE.Color) => c.copy(d).lerp(n, k);
    L.window.intensity = base.win * mix(1, 0.22);
    col(L.window.color, DAY.win, NIGHT.win);
    L.hemi.intensity = base.hemi * mix(1, 0.7);
    col(L.hemi.color, DAY.hemi, NIGHT.hemi);
    col(L.hemi.groundColor, DAY.ground, NIGHT.ground);
    L.sun.intensity = base.sun * mix(1, 0.24);
    col(L.sun.color, DAY.sun, NIGHT.sun);
    L.sun.shadow.intensity = mix(1, 0.5);
    L.fill.intensity = base.fill * mix(1, 0.22);
    col(L.fill.color, DAY.fill, NIGHT.fill);
    scene.environmentIntensity = mix(0.3, 0.11);
    scene.background = col(bg, DAY.bg, NIGHT.bg);
    // la lampada: luce, vetro che brilla e filamento acceso
    L.lamp.light.intensity = base.lamp * k;
    L.lamp.glass.emissiveIntensity = 0.85 * k;
    L.lamp.glass.opacity = 0.18 + 0.22 * k; // spenta il vetro torna trasparente
    col(L.lamp.filament.color, DAY.filament, NIGHT.filament);
  };
  const toggle = () => { on = !on; return on; };
  const fade = (dt: number) => {
    const goal = on ? 1 : 0;
    if (k === goal) return false;
    k = goal > k ? Math.min(goal, k + dt / 0.6) : Math.max(goal, k - dt / 0.6);
    apply();
    return true;
  };

  /* Piccoli gesti a turno, uno ogni tanto: pianta e alieno ondeggiano, le teste annuiscono */
  let phase = 1, t = 0, active = false;
  let b = { plant: 0, alien: 0, heads: [] as number[] };
  const heads = Object.values(props.heads);
  const pulse = () => {
    if (active) return;
    active = true; t = 0; phase = (phase + 1) % 2;
    b = { plant: plant.rotation.z, alien: props.alien.rotation.z, heads: heads.map((h) => h.rotation.z) };
  };
  const idle = (dt: number) => {
    const fading = fade(dt);
    if (!active) return fading;
    t += dt;
    const u = Math.min(1, t / 2.4), e = Math.sin(Math.PI * u);
    if (phase === 0) {
      plant.rotation.z = b.plant + 0.05 * e * Math.sin(u * 6 * Math.PI);
      props.alien.rotation.z = b.alien + 0.035 * e * Math.sin(u * 4 * Math.PI);
    } else if (phase === 1) {
      heads.forEach((h, i) => { h.rotation.z = b.heads[i] + 0.1 * e * Math.sin(u * 4 * Math.PI + i * 1.6); });
    }
    if (u >= 1) { active = false; plant.rotation.z = b.plant; props.alien.rotation.z = b.alien; heads.forEach((h, i) => { h.rotation.z = b.heads[i]; }); }
    return u < 1 || fading;
  };
  return { apply, pulse, idle, toggle };
}
