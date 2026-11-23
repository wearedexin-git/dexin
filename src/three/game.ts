// Beer pong giocato direttamente sul mobile: la camera si mette in fondo al piano,
// sei bicchieri saltano fuori dalla pila e si dispongono a triangolo.
// Si tira "a fionda": trascina verso il basso, rilascia.

import * as THREE from 'three';
import { CUP, type SceneParts } from './scene';

const G = 20;
const VY = 6.5;
const BALL_R = 0.2;
const BALLS = 10;
const START = new THREE.Vector3(-0.2, 1.0, -0.9);
const HIT_R = CUP.top - 0.08;
const SHELF = { x0: -10.5, x1: 19.5, back: -2.6, front: 3.8 }; // la scrivania è profonda ≈70 cm (z da -2,6 a 3,8)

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
interface Ball { p: THREE.Vector3; v: THREE.Vector3; bounces: number }

export interface GameHooks {
  canvas: HTMLCanvasElement;
  wake: () => void;
  onScore: (hits: number, total: number, left: number) => void;
  onTip: (text: string) => void;
  onEnd: (win: boolean, hits: number) => void;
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

  constructor(private parts: SceneParts, private hooks: GameHooks) {
    const c = hooks.canvas;
    c.addEventListener('pointerdown', (e) => {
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
    this.dealT = 0;
    this.cups = this.parts.gameCups.map((obj, i) => {
      obj.visible = true;
      obj.scale.setScalar(1);
      return { obj, x: SLOTS[i][0], z: SLOTS[i][1], alive: true, pop: 0, deal: 0 };
    });
    this.score();
    this.hooks.onTip('I bicchieri si preparano…');
  }

  stop() {
    this.active = false;
    this.aim = null;
    this.ball = null;
    this.parts.gameCups.forEach((c) => (c.visible = false));
    this.parts.ball.visible = false;
    this.parts.aimDots.visible = false;
  }

  /** tiro da tastiera: stessa fionda, con un'intensità media */
  keyboardThrow(power: number, side: number) {
    if (!this.canThrow()) return;
    const unit = this.unit();
    this.throwBall({ x: -side * unit * 0.3, y: power * unit });
  }

  private canThrow() {
    return this.active && !this.over && !this.ball && this.left > 0 && this.dealT >= 1.4;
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
    this.ball = { p: START.clone(), v: this.velocity(a), bounces: 0 };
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
      if (this.dealT >= 1.4) this.hooks.onTip('Facoltativo: trascina verso il basso e rilascia per tirare');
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

    // pallina in attesa sul punto di tiro, che "si carica" mentre trascini
    const pb = this.parts.ball;
    if (this.ball) {
      for (let i = 0; i < 4 && this.ball; i++) this.step(dt / 4);
      if (this.ball) pb.position.copy(this.ball.p);
      busy = true;
    } else if (!this.over && this.left > 0 && this.dealT >= 1.4) {
      const pull = this.aim ? Math.min(this.aim.y, this.unit()) / this.unit() : 0;
      pb.position.set(START.x - pull * 0.5, START.y - pull * 0.15, START.z);
    }
    pb.visible = !!this.ball || (!this.over && this.left > 0 && this.dealT >= 1.4);

    // mirino: solo il primo tratto della traiettoria, per aiutare senza togliere la sfida
    const dots = this.parts.aimDots;
    dots.visible = !!this.aim && this.aim.y > 12;
    if (dots.visible) {
      const v = this.velocity(this.aim!);
      for (let i = 0; i < 10; i++) {
        const t = 0.03 + i * 0.026;
        this.tmp.position.set(START.x + v.x * t, START.y + v.y * t - (G * t * t) / 2, START.z + v.z * t);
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

    // attraversa il bordo dei bicchieri scendendo: dentro o sul bordo?
    if (prevY >= CUP.height && b.p.y < CUP.height && b.v.y < 0) {
      for (const c of this.cups) {
        if (!c.alive) continue;
        const d = Math.hypot(b.p.x - c.x, b.p.z - c.z);
        if (d < HIT_R) {
          c.alive = false;
          this.ball = null;
          this.score();
          this.hooks.onTip(['Centro!', 'Splash!', 'Che mira!'][Math.floor(Math.random() * 3)]);
          this.checkEnd();
          return;
        }
        if (d < CUP.top + BALL_R) {
          b.v.y = Math.abs(b.v.y) * 0.35;
          b.v.x *= 0.5;
          b.v.z += (b.p.z - c.z) * 6;
          this.hooks.onTip('Sul bordo…');
          break;
        }
      }
    }
    // piano del mobile e parete
    if (b.p.y < BALL_R && b.p.x > SHELF.x0 && b.p.x < SHELF.x1 && b.p.z > SHELF.back && b.p.z < SHELF.front) {
      b.p.y = BALL_R;
      b.v.y = -b.v.y * 0.55;
      b.v.x *= 0.8;
      b.v.z *= 0.8;
      b.bounces++;
    }
    if (b.p.z < -2.4) { b.p.z = -2.4; b.v.z = -b.v.z * 0.5; }

    if (b.bounces > 2 || b.p.y < -3 || b.p.x > 10) {
      this.ball = null;
      this.hooks.onTip('Mancato. Riprova!');
      this.checkEnd();
    }
  }

  private checkEnd() {
    const hits = this.cups.filter((c) => !c.alive).length;
    if (hits === this.cups.length) { this.over = true; this.hooks.onEnd(true, hits); }
    else if (this.left === 0) { this.over = true; this.hooks.onEnd(false, hits); }
  }
}
