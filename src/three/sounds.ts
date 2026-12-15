// 15/12: suoni della scrivania (clic, tazza, palline, lampada), sintetizzati al volo con WebAudio:
// nessun file da scaricare. Molto discreti. Un solo interruttore 🔊/🔇 in alto spegne tutti i suoni del sito,
// compresi quelli del beer pong; la scelta resta salvata sul dispositivo (stessa chiave del gioco).

const KEY = 'dexin-suoni';
const VOLUME = 0.7; // volume generale: tutto resta in sottofondo

let ac: AudioContext | null = null;
let master: GainNode | null = null;
let muted = (() => { try { return localStorage.getItem(KEY) === 'off'; } catch { return false; } })();
const listeners: ((muted: boolean) => void)[] = [];

/** i browser accendono l'audio solo dopo un gesto dell'utente */
function unlock() {
  if (!ac) {
    try {
      ac = new AudioContext();
      master = ac.createGain();
      master.gain.value = VOLUME;
      master.connect(ac.destination);
    } catch { /* niente audio */ }
  } else if (ac.state === 'suspended') void ac.resume();
}
addEventListener('pointerdown', unlock, { capture: true });
addEventListener('keydown', unlock, { capture: true });

export const isMuted = () => muted;
export function onSoundChange(cb: (muted: boolean) => void) { listeners.push(cb); }
export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem(KEY, m ? 'off' : 'on'); } catch { /* ignora */ }
  listeners.forEach((cb) => cb(m));
}

function tone(freq: number, dur: number, vol: number, type: OscillatorType = 'sine', at = 0, slide = 0) {
  if (!ac || !master || muted) return;
  const t0 = ac.currentTime + at;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

/** fruscio brevissimo (lo scatto di un interruttore) */
function tick(at: number, vol: number, freq: number) {
  if (!ac || !master || muted) return;
  const n = Math.floor(ac.sampleRate * 0.03);
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf;
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(ac.currentTime + at);
}

export const sounds = {
  /** clic sui pulsanti e sugli oggetti: un "tic" leggerissimo */
  click() { tick(0, 0.25, 2400); },
  /** tazza di ceramica: un tintinnio breve con un po' di risonanza */
  cup() {
    tone(2350, 0.35, 0.05, 'sine');
    tone(3720, 0.22, 0.025, 'sine', 0.002);
    tone(5480, 0.12, 0.012, 'sine', 0.004);
  },
  /** palline di plastica che si muovono nella pila: qualche "toc" sparso */
  balls() {
    for (let i = 0; i < 5; i++) tone(1500 + Math.random() * 900, 0.04, 0.05 * (1 - i * 0.12), 'triangle', i * 0.045 + Math.random() * 0.03, 0.6);
  },
  /** interruttore della lampada: doppio scatto, più chiaro quando si accende */
  lamp(on: boolean) {
    tick(0, 0.5, on ? 3200 : 2200);
    tick(0.035, 0.3, on ? 1800 : 1300);
  },
};

/** pulsante 🔊/🔇 in alto, accanto a "Oggetti trovati": visibile in tutto il sito, anche durante il gioco */
export function mountSoundButton(before: HTMLElement) {
  const b = Object.assign(document.createElement('button'), { className: 'pill', id: 'sound', type: 'button' });
  b.title = 'Suoni sì/no';
  const paint = () => {
    // 15/12 fix ui: altoparlante disegnato (bianco e nitido) al posto dell'emoji, che su molti schermi esce piccola e grigia
    b.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>${muted ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13"/>'}</svg>`;
    b.setAttribute('aria-label', muted ? 'Suoni spenti: accendi' : 'Suoni accesi: spegni');
    b.setAttribute('aria-pressed', String(!muted));
  };
  b.addEventListener('click', () => { setMuted(!muted); if (!muted) sounds.click(); });
  onSoundChange(paint);
  paint();
  before.before(b);
  return b;
}

// clic discreto su tutti i pulsanti dell'interfaccia (menu, etichette, schede), tranne l'interruttore stesso
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button, a.pill');
  if (b && b.id !== 'sound') sounds.click();
}, { capture: true });
