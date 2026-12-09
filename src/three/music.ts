// Lettore musicale dell'iPad: i brani sono generati dal codice con WebAudio (nessun file audio, nessun diritto).
// Quando avremo brani veri o il player incorporato, si cambia solo questo file.

export interface Track {
  name: string;
  mood: string;
  bpm: number;
  root: number; // nota MIDI di base
  prog: [number, number][]; // accordi: [semitoni dalla base, 1 = minore]
  wave: OscillatorType;
  cut: number; // taglio del filtro sulla melodia (Hz)
  arp: number; // ogni quanti sedicesimi suona una nota della melodia
  drums: 0 | 1 | 2; // 0 niente, 1 batteria morbida, 2 cassa dritta
  colors: [string, string];
}

export const TRACKS: Track[] = [
  { name: 'Caffè lungo', mood: 'Lo-fi', bpm: 78, root: 57, prog: [[0, 1], [8, 0], [3, 0], [10, 0]], wave: 'triangle', cut: 1400, arp: 2, drums: 1, colors: ['#ffb36b', '#ff6f3c'] },
  { name: 'Testa bassa', mood: 'Focus', bpm: 100, root: 52, prog: [[0, 1], [8, 0], [3, 0], [10, 0]], wave: 'sine', cut: 2600, arp: 1, drums: 0, colors: ['#7fd1ae', '#2b8f7a'] },
  { name: 'Venerdì sera', mood: 'Festa', bpm: 120, root: 50, prog: [[0, 0], [5, 0], [9, 1], [7, 0]], wave: 'sawtooth', cut: 2200, arp: 2, drums: 2, colors: ['#ff5d8f', '#ffb000'] },
  { name: 'Dopo le sette', mood: 'Notte', bpm: 66, root: 53, prog: [[0, 0], [7, 0], [9, 1], [5, 0]], wave: 'sine', cut: 1000, arp: 4, drums: 0, colors: ['#5b6cff', '#241c4f'] },
];

export const DURATION = 100; // secondi mostrati per brano, poi passa al successivo
const ARP = [0, 2, 1, 3];
const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);

export function createPlayer(onChange: () => void) {
  let ac: AudioContext | null = null;
  let master!: GainNode;
  let noise!: AudioBuffer;
  let cur = 0, playing = false, step = 0, nextT = 0, t0 = 0, timer = 0, n = 0;

  function ensure() {
    if (ac) return;
    ac = new AudioContext();
    master = ac.createGain();
    master.gain.value = 0.22;
    master.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function env(g: GainNode, t: number, d: number, v: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  }

  function tone(m: number, t: number, d: number, type: OscillatorType, v: number, cut: number) {
    const o = ac!.createOscillator(), f = ac!.createBiquadFilter(), g = ac!.createGain();
    o.type = type; o.frequency.value = mtof(m);
    f.type = 'lowpass'; f.frequency.value = cut;
    env(g, t, d, v);
    o.connect(f); f.connect(g); g.connect(master);
    o.start(t); o.stop(t + d + 0.05);
  }

  function kick(t: number) {
    const o = ac!.createOscillator(), g = ac!.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    env(g, t, 0.22, 0.7);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.3);
  }

  function hat(t: number, hp: number, v: number) {
    const s = ac!.createBufferSource(), f = ac!.createBiquadFilter(), g = ac!.createGain();
    s.buffer = noise;
    f.type = 'highpass'; f.frequency.value = hp;
    env(g, t, 0.07, v);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + 0.1);
  }

  function schedule() {
    const tr = TRACKS[cur], sd = 60 / tr.bpm / 4;
    while (nextT < ac!.currentTime + 0.3) {
      const s = step % 16, [off, min] = tr.prog[Math.floor(step / 16) % tr.prog.length];
      const base = tr.root + off, chord = [0, min ? 3 : 4, 7, 12], t = nextT;
      if (s === 0) for (const c of chord.slice(0, 3)) tone(base + c, t, sd * 15, 'sine', 0.05, 900);
      if (s === 0 || (tr.drums && s === 10)) tone(base - 12, t, sd * 3, tr.drums === 2 ? 'sawtooth' : 'triangle', 0.22, 420);
      if (s % tr.arp === 0) tone(base + 12 + chord[ARP[(s / tr.arp) % 4 | 0]], t, sd * tr.arp * 1.6, tr.wave, 0.1, tr.cut);
      if (tr.drums === 2 && s % 4 === 0) kick(t);
      if (tr.drums === 1 && (s === 0 || s === 8)) kick(t);
      if (tr.drums && s % 4 === 2) hat(t, 7000, 0.035);
      if (tr.drums && (s === 4 || s === 12)) hat(t, 1800, 0.07);
      step++; nextT += sd;
    }
  }

  function tick() {
    schedule();
    if (++n % 10) return;
    if (ac!.currentTime - t0 >= DURATION) api.next(); else onChange();
  }

  const api = {
    get cur() { return cur; },
    get playing() { return playing; },
    get elapsed() { return ac ? Math.min(DURATION, Math.max(0, ac.currentTime - t0)) : 0; },
    play(i: number) {
      ensure();
      cur = (i + TRACKS.length) % TRACKS.length;
      step = 0; nextT = ac!.currentTime + 0.05; t0 = ac!.currentTime;
      void ac!.resume();
      if (!timer) timer = window.setInterval(tick, 100);
      playing = true;
      onChange();
    },
    toggle() {
      if (!ac) return api.play(cur);
      if (playing) { void ac.suspend(); playing = false; } else { void ac.resume(); playing = true; }
      onChange();
    },
    stop() { if (ac && playing) { void ac.suspend(); playing = false; onChange(); } },
    next() { api.play(cur + 1); },
    prev() { api.play(cur - 1); },
  };
  return api;
}
