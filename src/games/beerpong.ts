// Beer pong in Canvas 2D: fisica 3D minimale + proiezione prospettica.
// Si gioca a "fionda": trascina la pallina verso il basso e rilascia.
// Unità in metri. x = laterale, y = altezza, z = profondità (0 = giocatore).

interface Cup { x: number; z: number; alive: boolean; sink: number }
interface Ball { x: number; y: number; z: number; vx: number; vy: number; vz: number; bounces: number }

const G = 9.8;
const CUP_R = 0.06;      // raggio del bordo
const CUP_H = 0.12;
const BALL_R = 0.02;
const START = { x: 0, y: 0.3, z: 0 };
const BALLS = 10;
const VY = 2.6;          // spinta verticale fissa: la mira è profondità + direzione

export function startBeerPong({ onWin }: { onWin: () => void }) {
  const root = document.createElement('div');
  root.className = 'game';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Beer pong');
  root.innerHTML = `
    <canvas aria-label="Campo da beer pong. Trascina la pallina verso il basso e rilascia per lanciare."></canvas>
    <div class="game-hud">
      <span class="score"></span>
      <button class="pill" data-quit>Esci</button>
    </div>
    <p class="game-msg">Trascina la pallina verso il basso e rilascia</p>`;
  document.body.append(root);

  const canvas = root.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const scoreEl = root.querySelector<HTMLElement>('.score')!;
  const msgEl = root.querySelector<HTMLElement>('.game-msg')!;

  let W = 0, H = 0, F = 0, dpr = 1;
  let cups: Cup[] = [];
  let ball: Ball | null = null;
  let left = BALLS;
  let aim: { x: number; y: number } | null = null; // vettore di trascinamento in px
  let dragOrigin = { x: 0, y: 0 };
  let raf = 0, last = 0, over = false;

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    F = Math.min(H * 1.4, W * 2.6); // in verticale la camera "stringe" sul tavolo
  }

  function reset() {
    cups = [];
    const S = CUP_R * 2.15;
    // triangolo 1-2-3 con la punta verso il giocatore
    [[0], [-0.5, 0.5], [-1, 0, 1]].forEach((row, r) =>
      row.forEach((c) => cups.push({ x: c * S, z: 1.6 + r * S * 0.87, alive: true, sink: 0 })));
    left = BALLS; ball = null; over = false;
    root.querySelector('.game-end')?.remove();
    hud();
  }

  const hud = () => {
    const hit = cups.filter((c) => !c.alive).length;
    scoreEl.textContent = `Bicchieri ${hit}/${cups.length} · Palline ${left}`;
  };

  // proiezione: camera alta e arretrata, orizzonte in alto
  const project = (x: number, y: number, z: number) => {
    const d = z + 0.6;
    return { x: W / 2 + (x * F) / d, y: H * 0.16 + ((0.55 - y) * F) / d, s: F / d };
  };

  function launchVelocity(a: { x: number; y: number }) {
    const unit = Math.max(Math.min(W, H) * 0.35, 170);
    const power = Math.min(1.15, Math.max(0, a.y / unit));
    return { vx: (-a.x / unit) * 0.7, vy: VY, vz: 2.0 + power * 1.4 };
  }

  /* ---------- Input a fionda ---------- */

  canvas.addEventListener('pointerdown', (e) => {
    if (ball || over || left === 0) return;
    canvas.setPointerCapture(e.pointerId);
    dragOrigin = { x: e.clientX, y: e.clientY };
    aim = { x: 0, y: 0 };
    msgEl.textContent = '';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (aim) aim = { x: e.clientX - dragOrigin.x, y: e.clientY - dragOrigin.y };
  });
  canvas.addEventListener('pointerup', () => {
    if (!aim) return;
    if (aim.y > 12) {
      ball = { ...START, ...launchVelocity(aim), bounces: 0 };
      left--; hud();
    }
    aim = null;
  });

  // accessibilità: tastiera (frecce = mira, invio = tiro)
  const keyAim = { x: 0, y: Math.min(innerWidth, innerHeight) * 0.18 };
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') return quit();
    if (ball || over) return;
    const step = 6;
    if (e.key === 'ArrowLeft') keyAim.x += step;
    else if (e.key === 'ArrowRight') keyAim.x -= step;
    else if (e.key === 'ArrowDown') keyAim.y += step;
    else if (e.key === 'ArrowUp') keyAim.y -= step;
    else if ((e.key === 'Enter' || e.key === ' ') && left > 0) {
      ball = { ...START, ...launchVelocity(keyAim), bounces: 0 };
      left--; hud(); aim = null; e.preventDefault(); return;
    } else return;
    aim = { ...keyAim }; e.preventDefault();
  }
  addEventListener('keydown', onKey);

  /* ---------- Fisica ---------- */

  function step(dt: number) {
    cups.forEach((c) => { if (!c.alive && c.sink < 1) c.sink = Math.min(1, c.sink + dt * 3); });
    if (!ball) return;
    const b = ball;
    const prevY = b.y;
    b.vy -= G * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;

    // dentro un bicchiere? controllo all'attraversamento del bordo in discesa
    if (prevY >= CUP_H && b.y < CUP_H && b.vy < 0) {
      for (const c of cups) {
        if (!c.alive) continue;
        const dist = Math.hypot(b.x - c.x, b.z - c.z);
        if (dist < CUP_R - BALL_R * 0.3) {
          c.alive = false; ball = null; hud();
          msgEl.textContent = ['Centro!', 'Splash!', 'Che mira!'][Math.floor(Math.random() * 3)];
          if (cups.every((c) => !c.alive)) end(true);
          else if (left === 0) end(false);
          return;
        }
        if (dist < CUP_R + BALL_R) { // colpito il bordo: rimbalzo casuale
          b.vy = Math.abs(b.vy) * 0.35; b.vx += (b.x - c.x) * 8; b.vz *= 0.5;
          msgEl.textContent = 'Sul bordo…';
          break;
        }
      }
    }
    // tavolo
    if (b.y < BALL_R) {
      b.y = BALL_R; b.vy = -b.vy * 0.5; b.vx *= 0.8; b.vz *= 0.8; b.bounces++;
    }
    if (b.bounces > 2 || b.z > 3.2 || Math.abs(b.x) > 1.2) {
      ball = null;
      if (!msgEl.textContent) msgEl.textContent = 'Mancato. Riprova!';
      if (left === 0) end(false);
    }
  }

  /* ---------- Disegno ---------- */

  function drawTable() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f5f5f5'); g.addColorStop(1, '#dcdcdc');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const a = project(-0.55, 0, 2.7), b = project(0.55, 0, 2.7), c = project(0.55, 0, -0.25), d = project(-0.55, 0, -0.25);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.06)'; ctx.lineWidth = 2;
    const m1 = project(0, 0, 2.7), m2 = project(0, 0, -0.25);
    ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.stroke();
    ctx.fillStyle = '#e2e2e2';
    ctx.fillRect(0, a.y - 4, W, 4);
  }

  function drawCup(c: Cup) {
    const base = project(c.x, 0, c.z), rim = project(c.x, CUP_H * (1 - c.sink), c.z);
    const rt = CUP_R * rim.s, rb = CUP_R * 0.7 * base.s;
    ctx.globalAlpha = 1 - c.sink;
    // ombra
    ctx.fillStyle = 'rgba(0,0,0,.08)';
    ctx.beginPath(); ctx.ellipse(base.x + rb * 0.3, base.y, rb * 1.3, rb * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    // corpo
    const g = ctx.createLinearGradient(rim.x - rt, 0, rim.x + rt, 0);
    g.addColorStop(0, '#b3201a'); g.addColorStop(0.35, '#e8392f'); g.addColorStop(1, '#a01b16');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(rim.x - rt, rim.y); ctx.lineTo(base.x - rb, base.y);
    ctx.ellipse(base.x, base.y, rb, rb * 0.3, 0, Math.PI, 0, true);
    ctx.lineTo(rim.x + rt, rim.y); ctx.closePath(); ctx.fill();
    // bordo bianco e interno
    ctx.fillStyle = '#f7f2ec';
    ctx.beginPath(); ctx.ellipse(rim.x, rim.y, rt, rt * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a120e';
    ctx.beginPath(); ctx.ellipse(rim.x, rim.y + rt * 0.02, rt * 0.86, rt * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawBall(b: { x: number; y: number; z: number }) {
    const sh = project(b.x, 0, b.z), p = project(b.x, b.y, b.z);
    const r = BALL_R * p.s;
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0.05, 0.25 - b.y * 0.3)})`;
    ctx.beginPath(); ctx.ellipse(sh.x, sh.y, r, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
    g.addColorStop(0, '#ffd08a'); g.addColorStop(1, '#f08a1c');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  }

  function drawAim() {
    if (!aim || aim.y <= 12) return;
    // mostra solo il primo tratto della traiettoria: aiuta senza togliere la sfida
    const v = launchVelocity(aim);
    ctx.fillStyle = 'rgba(20,17,15,.35)';
    for (let t = 0.04; t < 0.24; t += 0.035) {
      const p = project(START.x + v.vx * t, START.y + v.vy * t - (G * t * t) / 2, START.z + v.vz * t);
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  function frame(now: number) {
    const dt = Math.min(0.033, (now - last) / 1000 || 0);
    last = now;
    // sotto-passi per non "attraversare" il bordo dei bicchieri
    for (let i = 0; i < 4; i++) step(dt / 4);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawTable();
    const items: { z: number; draw: () => void }[] = cups.filter((c) => c.sink < 1).map((c) => ({ z: c.z, draw: () => drawCup(c) }));
    const b = ball ?? (!over && left > 0 ? { ...START, y: START.y + (aim ? -Math.min(aim.y, 120) / 2000 : 0) } : null);
    if (b) items.push({ z: b.z - 0.001, draw: () => drawBall(b) });
    items.sort((p, q) => q.z - p.z).forEach((i) => i.draw());
    drawAim();
    raf = requestAnimationFrame(frame);
  }

  function end(win: boolean) {
    over = true;
    const box = document.createElement('div');
    box.className = 'game-end';
    box.innerHTML = win
      ? `<div><h2>Tutti dentro.</h2><p>Hai sbloccato <strong>Campione di beer pong</strong>.</p><div class="row"><button class="cta" data-quit>Continua</button></div></div>`
      : `<div><h2>Palline finite.</h2><p>${cups.filter((c) => !c.alive).length} bicchieri su ${cups.length}. Ancora uno?</p><div class="row"><button class="cta" data-retry>Riprova</button><button class="pill" data-quit>Esci</button></div></div>`;
    root.append(box);
    if (win) onWin();
    box.querySelector<HTMLElement>('button')?.focus();
  }

  function quit() {
    cancelAnimationFrame(raf);
    removeEventListener('resize', resize);
    removeEventListener('keydown', onKey);
    root.remove();
  }

  root.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-quit]')) quit();
    else if (t.closest('[data-retry]')) { reset(); msgEl.textContent = 'Trascina la pallina verso il basso e rilascia'; }
  });

  addEventListener('resize', resize);
  resize(); reset();
  root.querySelector<HTMLElement>('[data-quit]')!.focus();
  raf = requestAnimationFrame(frame);
}
