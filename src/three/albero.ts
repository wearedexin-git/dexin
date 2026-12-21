// 21/12 Natale: l'alberello che prende il posto delle foglie della piantina (vedi natale.ts). Si scarica solo durante le feste.
import * as THREE from 'three';
import './natale.css';

const rnd = (k: number) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** toglie le foglie dalla piantina (restano vaso e terriccio) e ci pianta un abete decorato */
export function natalizza(plant: THREE.Group) {
  plant.children.filter((c) => c.type === 'Group').forEach((c) => plant.remove(c)); // le foglie stanno in gruppi, vaso e terra no
  const tree = new THREE.Group();

  // tronco
  const bark = new THREE.MeshStandardMaterial({ color: 0x5b3a22, roughness: 0.9 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.4, 10), bark);
  trunk.position.y = 0.95;
  tree.add(trunk);

  // chioma: quattro coni sfaccettati e un po' irregolari, dal verde scuro al più chiaro in cima
  const tiers = [
    { r: 0.92, h: 0.85, y: 1.12, c: 0x1d5e34 },
    { r: 0.76, h: 0.78, y: 1.5, c: 0x216a3a },
    { r: 0.58, h: 0.7, y: 1.86, c: 0x267642 },
    { r: 0.38, h: 0.6, y: 2.2, c: 0x2c824a },
  ];
  tiers.forEach((t, i) => {
    const g = new THREE.ConeGeometry(t.r, t.h, 11, 3, true);
    const p = g.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const y = p.getY(v);
      if (y > t.h / 2 - 1e-3) continue; // la punta resta ferma
      const k = 1 + (rnd(v * 3.1 + i * 17) - 0.5) * 0.16;
      p.setX(v, p.getX(v) * k); p.setZ(v, p.getZ(v) * k);
      p.setY(v, y + (rnd(v * 7.3 + i) - 0.5) * 0.05);
    }
    g.translate(0, t.h / 2, 0);
    g.computeVertexNormals();
    const cone = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: t.c, roughness: 0.75, flatShading: true, side: THREE.DoubleSide }));
    cone.position.y = t.y;
    cone.rotation.y = i * 0.7;
    tree.add(cone);
  });

  // palline nei colori del semaforo della scrivania, più bianco e azzurro
  const COLORS = [0xff4b3e, 0xffc83d, 0xf4f1ea, 0x4bb8ff, 0xff4b3e, 0xffc83d];
  const balls = new THREE.Group();
  let n = 0;
  tiers.forEach((t, i) => {
    const count = [6, 5, 4, 2][i];
    for (let j = 0; j < count; j++, n++) {
      const a = (j / count) * Math.PI * 2 + i * 0.9 + rnd(n) * 0.4;
      const h = 0.15 + rnd(n + 50) * 0.25; // vicino al bordo inferiore del cono, dove sporge
      const r = t.r * (1 - (h / t.h)) + 0.03;
      const s = 0.065 + rnd(n + 90) * 0.025;
      const m = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12),
        new THREE.MeshStandardMaterial({ color: COLORS[n % COLORS.length], roughness: 0.22, metalness: 0.35 }));
      m.position.set(Math.cos(a) * r, t.y + h - s * 0.4, Math.sin(a) * r);
      balls.add(m);
    }
  });
  tree.add(balls);

  // filo di lucine a spirale (accese: brillano anche di sera)
  const LIGHTS = 46;
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe3a3 }), LIGHTS);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < LIGHTS; i++) {
    const u = i / (LIGHTS - 1);
    const y = 1.15 + u * 1.5;
    const top = 2.8, rad = 0.95 * (top - y) / (top - 1.12) + 0.04;
    const a = u * Math.PI * 2 * 4.2;
    m4.makeTranslation(Math.cos(a) * rad, y, Math.sin(a) * rad);
    bulbs.setMatrixAt(i, m4);
  }
  bulbs.castShadow = false;
  tree.add(bulbs);

  // stella in cima
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.09 : 0.22, a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i) star.lineTo(Math.cos(a) * r, Math.sin(a) * r); else star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 });
  starGeo.center();
  const starMesh = new THREE.Mesh(starGeo, new THREE.MeshStandardMaterial({ color: 0xffc83d, emissive: 0xffa800, emissiveIntensity: 0.6, metalness: 0.5, roughness: 0.3 }));
  starMesh.position.y = 2.98;
  tree.add(starMesh);

  plant.add(tree);
  plant.name = 'pianta'; // stesso nome: entra in scena come la piantina
  return plant;
}

/* ---------- 21/12 Musichetta di Natale: «Jingle Bells» (pubblico dominio, 1857), suonata dal codice con WebAudio ----------
   Campanelli, basso e sonagli da slitta; dura circa 25 secondi. Un pulsantino permette di spegnerla e sparisce a fine brano. */
type Note = [number, number]; // [nota MIDI (0 = pausa), durata in battiti]
const E = 76, F = 77, G = 79, C = 72, D = 74;
const MELODY: Note[] = [
  [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
  [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2],
  [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
  [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [G, 1], [G, 1], [F, 1], [D, 1], [C, 4],
];
const BASS = [48, 48, 48, 48, 53, 48, 50, 55, 48, 48, 48, 48, 53, 48, 55, 48]; // una nota ogni 4 battiti

let current: { stop: () => void } | null = null;

/** suona la musichetta (un secondo tocco la ricomincia); `stop` la spegne e toglie il pulsante */
export function jingle() {
  current?.stop();
  const ac = new AudioContext();
  const master = ac.createGain(); master.gain.value = 0.28; master.connect(ac.destination);
  const beat = 60 / 168, t0 = ac.currentTime + 0.1;
  const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);
  const noise = ac.createBuffer(1, ac.sampleRate / 5, ac.sampleRate);
  const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  // campanello: fondamentale più armoniche "metalliche", attacco secco e coda che si spegne
  const bell = (t: number, m: number, len: number) => {
    for (const [mul, v, dec] of [[1, 0.32, 1.2], [2.76, 0.1, 0.5], [5.4, 0.05, 0.25], [2, 0.12, 0.8]]) {
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(m) * mul;
      const g = ac.createGain(); const d = Math.max(0.25, Math.min(len, 1.6)) * dec;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.05);
    }
  };
  const bass = (t: number, m: number, len: number) => {
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(m);
    const g = ac.createGain(); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + len * 0.9);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + len);
  };
  const sleigh = (t: number, v: number) => {
    const s = ac.createBufferSource(); s.buffer = noise;
    const hp = ac.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 7500; hp.Q.value = 1.5;
    const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    s.connect(hp); hp.connect(g); g.connect(master); s.start(t); s.stop(t + 0.15);
  };

  let b = 0;
  for (const [m, d] of MELODY) { if (m) bell(t0 + b * beat, m, d * beat); b += d; }
  const total = b;
  BASS.forEach((m, i) => bass(t0 + i * 4 * beat, m, 4 * beat));
  for (let i = 0; i < total * 2; i++) sleigh(t0 + i * beat / 2, i % 2 ? 0.05 : 0.11);

  const btn = Object.assign(document.createElement('button'), { className: 'pill xmas-stop', type: 'button' });
  btn.innerHTML = '<span aria-hidden="true">🔔</span> Spegni la musica';
  document.body.append(btn);
  requestAnimationFrame(() => btn.classList.add('is-on'));

  let done = false;
  const end = setTimeout(() => stop(), (total * beat + 1.6) * 1000);
  function stop() {
    if (done) return;
    done = true;
    clearTimeout(end);
    master.gain.setTargetAtTime(0, ac.currentTime, 0.08);
    setTimeout(() => ac.close(), 500);
    btn.classList.remove('is-on');
    setTimeout(() => btn.remove(), 400);
    if (current === ctl) current = null;
  }
  btn.addEventListener('click', stop);
  const ctl = { stop };
  current = ctl;
  return ctl;
}

/** spegne la musichetta se sta suonando (es. quando si tolgono i suoni) */
export const stopJingle = () => current?.stop();
