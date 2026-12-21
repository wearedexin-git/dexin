// 21/12: modalità psichedelica, si accende toccando l'omino rosso.
// Tutto generato dal codice: un effetto a tutto schermo (vortice liquido, onde, colori che scorrono, bordi arcobaleno),
// musica sintetizzata con WebAudio (bordone, melodia pentatonica con eco, phaser, percussioni morbide)
// e un pulsante che fluttua per tornare alla realtà. Si scarica solo al primo clic sull'omino.
// Accessibilità: niente lampi (i colori cambiano in decine di secondi), Esc per uscire,
// il pulsante si ferma quando ci passi sopra o ha il focus; con "riduci movimento" l'effetto è lento e leggero.
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import './psico.css';

const PsyShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, amt: { value: 0 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float time, amt;
    varying vec2 vUv;
    vec2 mirror(vec2 uv) { return 1.0 - abs(1.0 - mod(uv, 2.0)); }
    vec3 hue(vec3 c, float a) {
      const vec3 k = vec3(0.57735);
      float ca = cos(a);
      return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca);
    }
    void main() {
      vec2 p = vUv - 0.5;
      float r = length(p);
      float a = atan(p.y, p.x);
      // vortice che respira: ruota di più vicino al centro, l'onda scorre verso l'esterno
      a += amt * 0.55 * sin(time * 0.35 - r * 7.0) * (1.0 - r);
      p = vec2(cos(a), sin(a)) * r;
      // superficie liquida
      p += amt * 0.018 * vec2(sin(p.y * 17.0 + time * 1.2) + sin(p.y * 5.0 - time * 0.7),
                              cos(p.x * 15.0 + time * 0.9) + cos(p.x * 4.0 + time * 0.5));
      vec2 uv = mirror(p + 0.5);
      // bordi arcobaleno: i tre canali di colore si separano
      vec2 off = amt * 0.007 * (1.0 + 0.6 * sin(time * 0.6)) * normalize(p + 1e-4);
      vec3 col = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);
      // i colori ruotano lentamente, più veloci verso i bordi
      col = max(hue(col, amt * (time * 0.22 + r * 4.0 + sin(a * 3.0 + time * 0.3) * 0.6)), 0.0);
      // bande liquide sovrapposte in modalità "schiarisci"
      vec3 bands = 0.5 + 0.5 * sin(vec3(0.0, 2.1, 4.2) + time * 0.4 + r * 11.0 - sin(a * 2.0 + time * 0.25) * 2.0);
      col = 1.0 - (1.0 - col) * (1.0 - bands * 0.22 * amt);
      // più saturazione
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, 1.0 + 0.6 * amt);
      gl_FragColor = vec4(col, 1.0); // ogni effetto cresce con amt: a 0 l'immagine è quella originale, senza doppioni in dissolvenza
    }`,
};

export interface PsyCtx {
  post: { addEffect(p: ShaderPass): void; removeEffect(p: ShaderPass): void };
  muted: boolean;
  reduceMotion: boolean;
  onExit: () => void;
}

export function startPsy(ctx: PsyCtx) {
  const pass = new ShaderPass(PsyShader);
  ctx.post.addEffect(pass);
  const target = ctx.reduceMotion ? 0.4 : 1;
  const speed = ctx.reduceMotion ? 0.15 : 1;
  let amt = 0, time = 0, leaving = false;

  const music = createMusic(ctx.muted);

  const btn = Object.assign(document.createElement('button'), { className: 'psy-exit', type: 'button' });
  btn.innerHTML = '<span aria-hidden="true">☮</span> Torna alla realtà';
  btn.addEventListener('click', () => ctx.onExit());
  document.body.append(btn);
  document.body.classList.add('is-psy');
  requestAnimationFrame(() => btn.classList.add('is-on'));
  btn.focus({ preventScroll: true });

  return {
    /** avanza l'effetto; false quando, dopo l'uscita, è sparito del tutto */
    update(dt: number) {
      time += dt * speed;
      amt += ((leaving ? 0 : target) - amt) * (1 - Math.exp(-dt * (leaving ? 3 : 1.2)));
      pass.uniforms.time.value = time;
      pass.uniforms.amt.value = amt;
      if (leaving && amt < 0.01) { ctx.post.removeEffect(pass); return false; }
      return true;
    },
    stop() {
      if (leaving) return;
      leaving = true;
      music.stop();
      document.body.classList.remove('is-psy');
      btn.classList.remove('is-on');
      setTimeout(() => btn.remove(), 400);
    },
    mute(m: boolean) { music.mute(m); },
  };
}

/* ---------- Musica: tutta sintetizzata, nessun file audio ---------- */

function createMusic(startMuted: boolean) {
  const ac = new AudioContext();
  const now = () => ac.currentTime;
  const master = ac.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(startMuted ? 0 : 0.3, now() + 2.5);

  // phaser: quattro filtri passa-tutto la cui frequenza è mossa da un oscillatore lentissimo
  const phIn = ac.createGain();
  let node: AudioNode = phIn;
  const lfo = ac.createOscillator(); lfo.frequency.value = 0.12;
  const lfoAmt = ac.createGain(); lfoAmt.gain.value = 700;
  lfo.connect(lfoAmt);
  for (let i = 0; i < 4; i++) {
    const ap = ac.createBiquadFilter(); ap.type = 'allpass'; ap.frequency.value = 900 + i * 300; ap.Q.value = 0.6;
    lfoAmt.connect(ap.frequency);
    node.connect(ap); node = ap;
  }
  const wet = ac.createGain(); wet.gain.value = 0.7;
  node.connect(wet); wet.connect(master);
  phIn.connect(master);
  master.connect(ac.destination);

  // eco con filtro nel giro: le note si sciolgono
  const delay = ac.createDelay(2); delay.delayTime.value = 0.47;
  const fb = ac.createGain(); fb.gain.value = 0.48;
  const dlp = ac.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2200;
  delay.connect(dlp); dlp.connect(fb); fb.connect(delay); dlp.connect(phIn);

  // bordone: re e la gravi, sega leggermente stonata, filtro che si apre e chiude
  const root = 38; // re
  const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);
  const droneF = ac.createBiquadFilter(); droneF.type = 'lowpass'; droneF.frequency.value = 500; droneF.Q.value = 6;
  const droneG = ac.createGain(); droneG.gain.value = 0.09;
  const lfo2 = ac.createOscillator(); lfo2.frequency.value = 0.05;
  const lfo2Amt = ac.createGain(); lfo2Amt.gain.value = 420;
  lfo2.connect(lfo2Amt); lfo2Amt.connect(droneF.frequency);
  const oscs: OscillatorNode[] = [lfo, lfo2];
  for (const [m, d] of [[root, -7], [root, 7], [root + 7, 3], [root + 12, -4]]) {
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d;
    o.connect(droneF); oscs.push(o);
  }
  droneF.connect(droneG); droneG.connect(phIn);
  oscs.forEach((o) => o.start());

  // rumore per i sonagli
  const noise = ac.createBuffer(1, ac.sampleRate / 4, ac.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22]; // pentatonica minore di re
  const bpm = 92, s16 = 60 / bpm / 4;
  let step = 0, nextT = now() + 0.3, deg = 4;

  // melodia "a corde pizzicate": attacco secco, nota che scivola dall'alto, filtro passa-banda, molta eco
  function pluck(t: number, midi: number, len: number) {
    const o = ac.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(mtof(midi) * 1.03, t);
    o.frequency.exponentialRampToValueAtTime(mtof(midi), t + 0.08);
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = mtof(midi) * 3; bp.Q.value = 3;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(bp); bp.connect(g); g.connect(phIn); g.connect(delay);
    o.start(t); o.stop(t + len + 0.05);
  }
  function kick(t: number) {
    const o = ac.createOscillator(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
    const g = ac.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.4);
  }
  function shaker(t: number, v: number) {
    const s = ac.createBufferSource(); s.buffer = noise;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000;
    const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    s.connect(hp); hp.connect(g); g.connect(phIn); s.start(t); s.stop(t + 0.1);
  }
  const timer = window.setInterval(() => {
    while (nextT < now() + 0.12) {
      const b = step % 16;
      if (b === 0 || b === 10) kick(nextT);
      if (b % 2 === 1) shaker(nextT, b % 4 === 3 ? 0.06 : 0.03);
      // la melodia cammina sulla scala, a volte salta, a volte tace
      if (b % 2 === 0 && Math.random() < 0.7) {
        deg = Math.max(0, Math.min(SCALE.length - 1, deg + [-2, -1, -1, 1, 1, 2, 3][Math.floor(Math.random() * 7)]));
        pluck(nextT, root + 24 + SCALE[deg], b % 8 === 0 ? 1.2 : 0.5);
      }
      nextT += s16 * (b % 2 === 0 ? 1.12 : 0.88); // un po' di swing
      step++;
    }
  }, 30);

  return {
    mute(m: boolean) { master.gain.cancelScheduledValues(now()); master.gain.setTargetAtTime(m ? 0 : 0.3, now(), 0.1); },
    stop() {
      clearInterval(timer);
      master.gain.cancelScheduledValues(now());
      master.gain.setTargetAtTime(0, now(), 0.4);
      setTimeout(() => { oscs.forEach((o) => o.stop()); ac.close(); }, 2500);
    },
  };
}
