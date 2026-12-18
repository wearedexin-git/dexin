// Beer pong giocato direttamente sul mobile: la camera si mette in fondo al piano,
// sei bicchieri saltano fuori dalla pila e si dispongono a triangolo.
// Si tira "a fionda": trascina verso il basso, rilascia.
// 15/12: più divertente: mira più lunga e chiara, rimbalzi veri sul bordo e sui fianchi dei bicchieri,
// la pallina che affonda nel bicchiere, coriandoli, suoni leggeri (si possono spegnere) e record salvato.

import * as THREE from 'three';
import { CUP, type SceneParts } from './scene';

const G = 20;
const VY = 6.5;
const BALL_R = 0.2;
const BALLS = 10;
const START = new THREE.Vector3(-0.2, 1.0, -0.9);
const HIT_R = CUP.top - 0.08;
const LIP_R = 0.04; // spessore del bordo arrotolato
const DOTS = 18; // puntini del mirino (scene.ts ne prepara altrettanti)
const RECORD_KEY = 'dexin-beerpong-record';
const SOUND_KEY = 'dexin-suoni';
const DESK = { x0: -4.6, x1: 13.4, back: -2.6, front: 3.8 }; // la scrivania è profonda ≈70 cm (z da -2,6 a 3,8)

// triangolo con la punta verso chi tira: righe lungo x, bicchieri lungo z
// il triangolo sta nella fascia vicina alla parete, dove sono anche gli altri oggetti
const SLOTS = [
  [2.4, -0.9],
  [3.15, -1.33], [3.15, -0.47],
  [3.9, -1.76], [3.9, -0.9], [3.9, -0.04],
] as const;

// camera alle spalle di chi tira, appena sopra la pallina, puntata sul triangolo
export const GAME_VIEW = { pos: new THREE.Vector3(-2.4, 3.7, 0.2), look: new THREE.Vector3(3.3, 0.3, -1.0) };

interface Cup { obj: THREE.Group; x: number; z: number; alive: boolean; pop: number; deal: number }
interface Ball { p: THREE.Vector3; v: THREE.Vector3; bounces: number; rim: number; age: number }
interface Sink { cup: Cup; from: THREE.Vector3; t: number }
export interface BestScore { win: boolean; balls: number; hits: number }

/** raggio del bicchiere all'altezza y (si allarga verso l'alto) */
const cupR = (y: number) => CUP.bottom + (CUP.top - CUP.bottom) * THREE.MathUtils.clamp(y / CUP.height, 0, 1);

/* Suoni sintetizzati al volo (nessun file da scaricare), molto discreti */
class Sfx {
  private ac: AudioContext | null = null;
  muted = localStorage.getItem(SOUND_KEY) === 'off';
  toggle() { this.muted = !this.muted; localStorage.setItem(SOUND_KEY, this.muted ? 'off' : 'on'); return !this.muted; }
  /** va chiamato dentro un gesto dell'utente (i browser lo chiedono per l'audio) */
  unlock() { if (!this.ac) try { this.ac = new AudioContext(); } catch { /* niente audio */ } else if (this.ac.state === 'suspended') void this.ac.resume(); }
  private tone(freq: number, dur: number, vol: number, type: OscillatorType = 'sine', at = 0, slide = 0) {
    const ac = this.ac;
    if (!ac || this.muted) return;
    const t0 = ac.currentTime + at;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ac.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  /** pallina sul legno: "toc" secco, più piano a ogni rimbalzo */
  bounce(strength: number) { this.tone(1500 + Math.random() * 300, 0.05, 0.12 * strength, 'triangle', 0, 0.6); }
  /** pallina sul bordo di plastica: un "tic" più alto */
  rim() { this.tone(2600, 0.035, 0.08, 'square', 0, 0.8); }
  /** dentro il bicchiere: tonfo morbido */
  plop() { this.tone(420, 0.16, 0.22, 'sine', 0, 0.45); this.tone(900, 0.08, 0.06, 'triangle', 0.03, 0.5); }
  /** lancio */
  whoosh() { this.tone(300, 0.12, 0.04, 'sine', 0, 1.8); }
  miss() { this.tone(330, 0.14, 0.07, 'sine'); this.tone(247, 0.2, 0.07, 'sine', 0.12); }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 0.12, 'triangle', i * 0.11)); }
}

/* Coriandoli: una nuvoletta di puntini colorati che salta su e ricade */
class Burst {
  readonly points: THREE.Points;
  private vel: Float32Array;
  t = 0;
  constructor(at: THREE.Vector3, n: number, power: number) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    const palette = [0xff8a2a, 0xffffff, 0xffc928, 0xe23a2e, 0x2346c8].map((h) => new THREE.Color(h));
    for (let i = 0; i < n; i++) {
      pos.set([at.x, at.y, at.z], i * 3);
      const a = Math.random() * Math.PI * 2, up = 0.6 + Math.random() * 0.8;
      this.vel.set([Math.cos(a) * power * Math.random(), up * power * 1.6, Math.sin(a) * power * Math.random()], i * 3);
      const c = palette[i % palette.length];
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.11, vertexColors: true, transparent: true, depthWrite: false }));
  }
  /** false quando è finita */
  update(dt: number) {
    this.t += dt;
    const pos = this.points.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      this.vel[i * 3 + 1] -= 9 * dt;
      pos.setXYZ(i, pos.getX(i) + this.vel[i * 3] * dt, Math.max(0.03, pos.getY(i) + this.vel[i * 3 + 1] * dt), pos.getZ(i) + this.vel[i * 3 + 2] * dt);
    }
    pos.needsUpdate = true;
    (this.points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - Math.max(0, this.t - 0.6) / 0.6);
    return this.t < 1.2;
  }
  dispose() { this.points.geometry.dispose(); (this.points.material as THREE.Material).dispose(); this.points.removeFromParent(); }
}

export interface GameHooks {
  canvas: HTMLCanvasElement;
  wake: () => void;
  onScore: (hits: number, total: number, left: number) => void;
  onTip: (text: string) => void;
  /** fine partita: palline usate, record precedente e se questo è un nuovo record */
  onEnd: (win: boolean, hits: number, used: number, best: BestScore | null, isRecord: boolean) => void;
}

export class BeerPong {
  active = false;
  private cups: Cup[] = [];
  private ball: Ball | null = null;
  private left = BALLS;
  private aim: { x: number; y: number } | null = null;
  private origin = { x: 0, y: 0 };
  private dealT = 0;
  private over = false;
  private tmp = new THREE.Object3D();
  private sink: Sink | null = null;
  private bursts: Burst[] = [];
  readonly sfx = new Sfx();

  constructor(private parts: SceneParts, private hooks: GameHooks) {
    const c = hooks.canvas;
    c.addEventListener('pointerdown', (e) => {
      if (this.active) this.sfx.unlock();
      if (!this.canThrow()) return;
      c.setPointerCapture(e.pointerId);
      this.origin = { x: e.clientX, y: e.clientY };
      this.aim = { x: 0, y: 0 };
      hooks.onTip('');
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.aim) return;
      this.aim = { x: e.clientX - this.origin.x, y: e.clientY - this.origin.y };
      hooks.wake();
    });
    c.addEventListener('lostpointercapture', () => { if (this.aim) { this.aim = null; this.parts.aimDots.visible = false; hooks.wake(); } });
    c.addEventListener('pointerup', () => {
      if (!this.aim) return;
      if (this.aim.y > 12) this.throwBall(this.aim);
      this.aim = null;
      this.parts.aimDots.visible = false;
      hooks.wake();
    });
  }

  start() {
    this.active = true;
    this.over = false;
    this.left = BALLS;
    this.ball = null;
    this.sink = null;
    this.dealT = 0;
    this.cups = this.parts.gameCups.map((obj, i) => {
      obj.visible = true;
      obj.scale.setScalar(1);
      return { obj, x: SLOTS[i][0], z: SLOTS[i][1], alive: true, pop: 0, deal: 0 };
    });
    this.score();
    this.hooks.onTip('I bicchieri si preparano…');
    this.hooks.wake(); // 15/12: senza questo, dopo "Riprova" la scena restava ferma e i bicchieri non uscivano
  }

  /** partita finita (vinta o persa) */
  get finished() { return this.active && this.over; }

  stop() {
    this.active = false;
    this.aim = null;
    this.ball = null;
    this.sink = null;
    this.bursts.forEach((b) => b.dispose());
    this.bursts = [];
    this.parts.gameCups.forEach((c) => (c.visible = false));
    this.parts.ball.visible = false;
    this.parts.aimDots.visible = false;
  }

  /** tiro da tastiera: stessa fionda, con un'intensità media */
  keyboardThrow(power: number, side: number) {
    this.sfx.unlock();
    if (!this.canThrow()) return;
    const unit = this.unit();
    this.throwBall({ x: -side * unit * 0.3, y: power * unit });
  }

  /** 18/12 tastiera: frecce su/giù per la forza, destra/sinistra per la direzione (si vedono i puntini del tiro), Invio o Spazio per tirare.
   *  Restituisce true se il tasto è stato usato dal gioco. */
  private kb = { p: 0.55, s: 0 };
  key(k: string) {
    if (!this.canThrow()) return false;
    const kb = this.kb;
    if (k === 'Enter' || k === ' ') { this.aim = null; this.keyboardThrow(kb.p, kb.s); return true; }
    if (k === 'ArrowUp' || k === 'ArrowDown') kb.p = Math.min(0.75, Math.max(0.07, Math.round((kb.p + (k === 'ArrowUp' ? 0.02 : -0.02)) * 100) / 100));
    else if (k === 'ArrowLeft' || k === 'ArrowRight') kb.s = Math.min(3.2, Math.max(-3.2, Math.round((kb.s + (k === 'ArrowRight' ? 0.2 : -0.2)) * 10) / 10));
    else return false;
    const unit = this.unit();
    this.aim = { x: -kb.s * unit * 0.3, y: kb.p * unit };
    this.hooks.onTip(`Forza ${Math.round(kb.p * 100)} · direzione ${kb.s > 0 ? '→ ' : kb.s < 0 ? '← ' : ''}${kb.s ? Math.abs(kb.s).toFixed(1) : 'dritta'} · Invio per tirare`);
    this.hooks.wake();
    return true;
  }

  private canThrow() {
    return this.active && !this.over && !this.ball && !this.sink && this.left > 0 && this.dealT >= 1.4;
  }

  private unit() {
    return Math.max(Math.min(innerWidth, innerHeight) * 0.35, 170);
  }

  private velocity(a: { x: number; y: number }) {
    const unit = this.unit();
    const p = Math.min(1.15, Math.max(0, a.y / unit));
    return new THREE.Vector3(3.5 + p * 5, VY, (-a.x / unit) * 1.6);
  }

  private throwBall(a: { x: number; y: number }) {
    this.ball = { p: START.clone(), v: this.velocity(a), bounces: 0, rim: 0, age: 0 };
    this.sfx.whoosh();
    this.left--;
    this.score();
    this.hooks.wake();
  }

  private score() {
    const hits = this.cups.filter((c) => !c.alive).length;
    this.hooks.onScore(hits, this.cups.length, this.left);
  }

  /** true finché serve continuare a disegnare */
  update(dt: number): boolean {
    if (!this.active) return false;
    let busy = false;

    // distribuzione dei bicchieri: escono dalla pila e saltano al loro posto
    if (this.dealT < 1.4) {
      this.dealT += dt;
      busy = true;
      if (this.dealT >= 1.4) this.hooks.onTip('Trascina verso il basso e lascia per tirare');
    }
    const from = this.parts.stack.position;
    this.cups.forEach((c, i) => {
      const t = Math.min(1, Math.max(0, (this.dealT - i * 0.12) / 0.55));
      const e = t * t * (3 - 2 * t);
      c.obj.position.set(
        THREE.MathUtils.lerp(from.x, c.x, e),
        THREE.MathUtils.lerp(1.6, 0, e) + Math.sin(Math.PI * e) * 1.6,
        THREE.MathUtils.lerp(from.z, c.z, e),
      );
      c.obj.visible = t > 0 && (c.alive || c.pop < 1);
      if (!c.alive && c.pop < 1) {
        c.pop = Math.min(1, c.pop + dt * 3);
        const s = c.pop < 0.3 ? 1 + c.pop * 0.6 : Math.max(0, 1.18 * (1 - (c.pop - 0.3) / 0.7));
        c.obj.scale.setScalar(s);
        busy = true;
      }
    });

    // coriandoli
    this.bursts = this.bursts.filter((b) => { const alive = b.update(dt); if (!alive) b.dispose(); return alive; });
    if (this.bursts.length) busy = true;

    // pallina in attesa sul punto di tiro, che "si carica" mentre trascini
    const pb = this.parts.ball;
    if (this.sink) {
      // la pallina affonda nel bicchiere, poi il bicchiere salta via
      const k = this.sink;
      k.t = Math.min(1, k.t + dt / 0.28);
      const e = k.t * k.t;
      pb.position.set(THREE.MathUtils.lerp(k.from.x, k.cup.x, k.t), THREE.MathUtils.lerp(k.from.y, 0.45, e), THREE.MathUtils.lerp(k.from.z, k.cup.z, k.t));
      if (k.t >= 1) this.score2(k.cup);
      busy = true;
    } else if (this.ball) {
      for (let i = 0; i < 4 && this.ball; i++) this.step(dt / 4);
      if (this.ball) pb.position.copy(this.ball.p);
      busy = true;
    } else if (!this.over && this.left > 0 && this.dealT >= 1.4) {
      const pull = this.aim ? Math.min(this.aim.y, this.unit()) / this.unit() : 0;
      pb.position.set(START.x - pull * 0.5, START.y - pull * 0.15, START.z);
    }
    pb.visible = !!this.ball || !!this.sink || (!this.over && this.left > 0 && this.dealT >= 1.4);

    // mirino: buona parte dell'arco (fin oltre il punto più alto), con puntini che rimpiccioliscono;
    // l'ultimo tratto resta da indovinare, così la sfida rimane
    const dots = this.parts.aimDots;
    dots.visible = !!this.aim && this.aim.y > 12;
    if (dots.visible) {
      const v = this.velocity(this.aim!);
      // tempo in cui la pallina scende all'altezza del bordo dei bicchieri
      const tLand = (v.y + Math.sqrt(v.y * v.y + 2 * G * (START.y - CUP.height))) / G;
      const span = tLand * 0.72;
      for (let i = 0; i < DOTS; i++) {
        const u = i / (DOTS - 1);
        const t = 0.03 + u * span;
        this.tmp.position.set(START.x + v.x * t, START.y + v.y * t - (G * t * t) / 2, START.z + v.z * t);
        this.tmp.scale.setScalar(1.25 - u * 0.75);
        this.tmp.updateMatrix();
        dots.setMatrixAt(i, this.tmp.matrix);
      }
      dots.instanceMatrix.needsUpdate = true;
    }
    return busy;
  }

  private step(dt: number) {
    const b = this.ball!;
    const prevY = b.p.y;
    b.v.y -= G * dt;
    b.p.addScaledVector(b.v, dt);
    b.rim = Math.max(0, b.rim - dt);
    b.age += dt;

    for (const c of this.cups) {
      if (!c.alive) continue;
      const dx = b.p.x - c.x, dz = b.p.z - c.z;
      const d = Math.hypot(dx, dz);
      // dentro: passa il bordo scendendo vicino al centro, oppure ci ricade dopo aver ballato sul bordo
      if (b.v.y < 0 && ((prevY >= CUP.height && b.p.y < CUP.height && d < HIT_R) || (b.p.y < CUP.height * 0.85 && d < CUP.top - 0.1))) {
        this.ball = null;
        this.sink = { cup: c, from: b.p.clone(), t: 0 };
        this.sfx.plop();
        return;
      }
      // bordo arrotolato: un anello; la pallina ci rimbalza contro come su un vero bicchiere
      if (d > 1e-4 && Math.abs(b.p.y - CUP.height) < BALL_R + LIP_R + 0.05) {
        const q = new THREE.Vector3(c.x + (dx / d) * CUP.top, CUP.height, c.z + (dz / d) * CUP.top);
        const n = b.p.clone().sub(q);
        const dist = n.length();
        if (dist < BALL_R + LIP_R && dist > 1e-4) {
          n.divideScalar(dist);
          const vn = b.v.dot(n);
          if (vn < 0) {
            b.v.addScaledVector(n, -1.55 * vn); // rimbalzo con un po' di perdita
            b.v.multiplyScalar(0.85);
            b.p.addScaledVector(n, BALL_R + LIP_R - dist);
            if (b.rim <= 0) { this.sfx.rim(); this.hooks.onTip('Sul bordo…'); b.rim = 0.12; }
          }
        }
      }
      // fianco del bicchiere, da fuori: la pallina ci sbatte e torna indietro
      if (b.p.y < CUP.height && b.p.y > 0) {
        const r = cupR(b.p.y);
        if (d < r + BALL_R && d > r - 0.05 && d > 1e-4) {
          const nx = dx / d, nz = dz / d;
          const vn = b.v.x * nx + b.v.z * nz;
          if (vn < 0) { b.v.x -= 1.6 * vn * nx; b.v.z -= 1.6 * vn * nz; }
          b.p.x = c.x + nx * (r + BALL_R);
          b.p.z = c.z + nz * (r + BALL_R);
          if (b.rim <= 0) { this.sfx.rim(); b.rim = 0.12; }
        }
      }
    }
    // piano del mobile e parete
    if (b.p.y < BALL_R && b.p.x > DESK.x0 && b.p.x < DESK.x1 && b.p.z > DESK.back && b.p.z < DESK.front) {
      this.sfx.bounce(Math.min(1, Math.abs(b.v.y) / 8));
      b.p.y = BALL_R;
      b.v.y = -b.v.y * 0.55;
      b.v.x *= 0.8;
      b.v.z *= 0.8;
      b.bounces++;
    }
    if (b.p.z < -2.4) { b.p.z = -2.4; b.v.z = -b.v.z * 0.5; this.sfx.bounce(0.4); }

    // 15/12: se la pallina resta in bilico (sul bordo o tra due bicchieri) il gioco non si blocca: conta come mancata
    if (b.bounces > 2 || b.p.y < -3 || b.p.x > 10 || b.age > 4) {
      this.ball = null;
      this.sfx.miss();
      this.hooks.onTip('Mancato. Riprova!');
      this.checkEnd();
    }
  }

  /** la pallina è arrivata in fondo al bicchiere: coriandoli, il bicchiere salta via */
  private score2(c: Cup) {
    this.sink = null;
    c.alive = false;
    const burst = new Burst(new THREE.Vector3(c.x, CUP.height, c.z), 36, 2.2);
    this.parts.scene.add(burst.points);
    this.bursts.push(burst);
    this.score();
    this.hooks.onTip(['Centro!', 'Splash!', 'Che mira!', 'Dentro!'][Math.floor(Math.random() * 4)]);
    this.checkEnd();
  }

  private checkEnd() {
    const hits = this.cups.filter((c) => !c.alive).length;
    const win = hits === this.cups.length;
    if (!win && this.left > 0) return;
    this.over = true;
    const used = BALLS - this.left;
    let best: BestScore | null = null;
    try { best = JSON.parse(localStorage.getItem(RECORD_KEY) ?? 'null'); } catch { best = null; }
    // meglio vincere; a parità, meno palline (se vinci) o più bicchieri (se perdi)
    const better = !best || (win && !best.win) || (win && best.win && used < best.balls) || (!win && !best.win && hits > best.hits);
    if (better) localStorage.setItem(RECORD_KEY, JSON.stringify({ win, balls: used, hits }));
    if (win) {
      this.sfx.win();
      const mid = new THREE.Vector3(3.3, CUP.height + 0.3, -0.9);
      for (let i = 0; i < 3; i++) {
        const burst = new Burst(mid.clone().add(new THREE.Vector3((i - 1) * 0.8, 0, 0)), 60, 3);
        this.parts.scene.add(burst.points);
        this.bursts.push(burst);
      }
    }
    this.hooks.onEnd(win, hits, used, best, better && !!best);
  }
}
