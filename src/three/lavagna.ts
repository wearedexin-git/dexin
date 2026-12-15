import * as THREE from 'three';
import './lavagna.css';

/* Lavagna da disegnare: il visitatore lascia un disegno o una firma sulla lavagna "Beverdì".
   Come per il MacBook, un clic porta la camera davanti alla lavagna e si disegna direttamente sull'oggetto 3D
   (main.ts passa il punto colpito in coordinate UV). Il segno resta salvato solo su questo dispositivo (localStorage).
   Si scarica solo quando serve: al primo clic sulla lavagna, o all'avvio se c'è già un disegno salvato. */

export const BOARD_KEY = 'dexin3d-lavagna';

const COLORS = [
  { name: 'Nero', hex: '#161616' },
  { name: 'Rosso', hex: '#d8322b' },
  { name: 'Blu', hex: '#2357c6' },
  { name: 'Verde', hex: '#1f8a4c' },
];
const SIZES = [{ name: 'Sottile', px: 4 }, { name: 'Medio', px: 9 }, { name: 'Spesso', px: 18 }];

interface Stroke { color: string; size: number; erase: boolean; pts: number[] }

let tex: THREE.CanvasTexture;
let surface: HTMLCanvasElement; // la texture vera della lavagna nella scena
let base: HTMLCanvasElement; // la lavagna com'era all'avvio (righe, giorni, BEVERDÌ)
let saved: HTMLCanvasElement; // disegno salvato nelle visite precedenti
let ink: HTMLCanvasElement; // disegno attuale (salvato + tratti nuovi)
let strokes: Stroke[] = [];
let wakeFn: () => void = () => {};

function blank(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function setup(board: THREE.Mesh, wake: () => void) {
  wakeFn = wake;
  if (surface) return;
  tex = (board.material as THREE.MeshPhysicalMaterial).map as THREE.CanvasTexture;
  surface = tex.image as HTMLCanvasElement;
  base = blank(surface.width, surface.height);
  base.getContext('2d')!.drawImage(surface, 0, 0);
  saved = blank(surface.width, surface.height);
  ink = blank(surface.width, surface.height);
}

let loaded = false;
function loadSaved() {
  if (loaded) return Promise.resolve();
  loaded = true;
  let url: string | null = null;
  try { url = localStorage.getItem(BOARD_KEY); } catch { /* storage non disponibile */ }
  if (!url) return Promise.resolve();
  return new Promise<void>((done) => {
    const img = new Image();
    img.onload = () => { saved.getContext('2d')!.drawImage(img, 0, 0, saved.width, saved.height); done(); };
    img.onerror = () => done();
    img.src = url!;
  });
}

function drawStroke(c: CanvasRenderingContext2D, s: Stroke) {
  const p = s.pts;
  c.save();
  c.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
  c.strokeStyle = s.color; c.fillStyle = s.color;
  c.lineWidth = s.size; c.lineCap = 'round'; c.lineJoin = 'round';
  if (p.length === 2) { c.beginPath(); c.arc(p[0], p[1], s.size / 2, 0, Math.PI * 2); c.fill(); }
  else {
    // curve morbide tra i punti medi: il tratto sembra fatto a pennarello, non a spezzata
    c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length - 2; i += 2) c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
    c.lineTo(p[p.length - 2], p[p.length - 1]);
    c.stroke();
  }
  c.restore();
}

function redrawInk() {
  const c = ink.getContext('2d')!;
  c.clearRect(0, 0, ink.width, ink.height);
  c.drawImage(saved, 0, 0);
  for (const s of strokes) drawStroke(c, s);
}

function compose(target: HTMLCanvasElement) {
  const c = target.getContext('2d')!;
  c.drawImage(base, 0, 0, target.width, target.height);
  c.save();
  c.globalAlpha = 0.93; // l'inchiostro del pennarello lascia passare un filo di bianco
  c.drawImage(ink, 0, 0, target.width, target.height);
  c.restore();
}

function applyToScene() {
  compose(surface);
  tex.needsUpdate = true;
  wakeFn();
}

function isEmpty(c: HTMLCanvasElement) {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < d.length; i += 16) if (d[i]) return false;
  return true;
}

// salva il disegno intero (quello delle visite precedenti + i tratti di adesso); i tratti restano annullabili
function save() {
  redrawInk();
  try {
    if (isEmpty(ink)) localStorage.removeItem(BOARD_KEY);
    else localStorage.setItem(BOARD_KEY, ink.toDataURL('image/png'));
  } catch { /* spazio pieno o storage non disponibile: il disegno resta fino alla chiusura */ }
  applyToScene();
}

/** All'avvio: se il visitatore aveva già disegnato, rimette il suo segno sulla lavagna. */
export async function restoreBoard(board: THREE.Mesh, wake: () => void) {
  setup(board, wake);
  await loadSaved();
  redrawInk();
  applyToScene();
}

let bar: HTMLDivElement | undefined;
// come nelle Note dell'iPhone: ogni strumento ricorda il suo spessore
const toolSize: Record<string, number> = Object.fromEntries([...COLORS.map((c) => [c.hex, SIZES[1].px]), ['erase', SIZES[2].px]]);
let color = COLORS[0].hex, size = SIZES[1].px, erase = false;
let current: Stroke | null = null;

/** La camera è arrivata davanti alla lavagna: compaiono gli strumenti e si può disegnare. */
export async function startDrawing(board: THREE.Mesh, wake: () => void) {
  setup(board, wake);
  if (!bar) { await loadSaved(); redrawInk(); bar = build(); }
  bar.hidden = false;
}

/** Si torna alla scrivania: spariscono gli strumenti e il disegno viene salvato. */
export function stopDrawing() {
  if (!bar || bar.hidden) return;
  bar.hidden = true;
  current = null;
  save();
}

const toXY = (u: number, v: number) => [Math.round(u * surface.width), Math.round((1 - v) * surface.height)];

/** Pennarello giù / mosso / su, con il punto della lavagna colpito (UV della mesh). */
export function penDown(u: number, v: number) {
  current = { color, size: erase ? size * 2.5 : size, erase, pts: toXY(u, v) };
  strokes.push(current);
  redrawInk(); applyToScene();
}
export function penMove(u: number, v: number) {
  if (!current) return;
  const [x, y] = toXY(u, v);
  const p = current.pts;
  if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 2) return;
  p.push(x, y);
  redrawInk(); applyToScene();
}
export function penUp() {
  if (!current) return;
  current = null;
  save(); // ogni tratto finito è già salvato: se il visitatore chiude la pagina non perde nulla
}

// pennarello disegnato in SVG (nessun marchio): punta e anello del colore, corpo bianco
const markerSvg = (c: string) => `<svg viewBox="0 0 40 120" aria-hidden="true">
  <path d="M15 6 Q20 0 25 6 L27 22 H13 Z" fill="${c}"/>
  <path d="M10 22 H30 L32 34 V120 H8 V34 Z" fill="#f4f4f2" stroke="#d9d9d6"/>
  <rect x="8" y="40" width="24" height="10" fill="${c}"/>
  <path d="M10 22 H30 L32 34 H8 Z" fill="#e7e7e4"/></svg>`;
const eraserSvg = `<svg viewBox="0 0 40 120" aria-hidden="true">
  <rect x="9" y="6" width="22" height="30" rx="6" fill="#f3b7c4" stroke="#e39aab"/>
  <rect x="8" y="34" width="24" height="86" rx="3" fill="#f4f4f2" stroke="#d9d9d6"/>
  <rect x="8" y="34" width="24" height="8" fill="#cfcfcb"/></svg>`;
const undoSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12h-2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -4)"/></svg>`;

function build() {
  const d = document.createElement('div');
  d.className = 'board-bar';
  d.setAttribute('role', 'toolbar');
  d.setAttribute('aria-label', 'Lavagna: strumenti per disegnare');
  d.innerHTML = `
    <div class="board-pop" hidden>
      <div class="board-sizes" role="radiogroup" aria-label="Spessore">
        ${SIZES.map((s) => `<button class="board-size" role="radio" aria-checked="false" aria-label="${s.name}" title="${s.name}" data-size="${s.px}"><i style="--s:${Math.max(4, s.px)}px"></i></button>`).join('')}
      </div>
      <button class="board-clear" data-board="clear">Cancella tutto</button>
    </div>
    <button class="board-icon" data-board="undo" aria-label="Annulla l'ultimo tratto" title="Annulla">${undoSvg}</button>
    <div class="board-tray" role="radiogroup" aria-label="Pennarelli e gomma">
      ${COLORS.map((c, i) => `<button class="board-tool" role="radio" aria-checked="${i === 0}" aria-label="Pennarello ${c.name.toLowerCase()}" title="${c.name}" data-tool="${c.hex}">${markerSvg(c.hex)}<i class="board-dot" style="--c:${c.hex}"></i></button>`).join('')}
      <button class="board-tool" role="radio" aria-checked="false" aria-label="Gomma" title="Gomma" data-tool="erase">${eraserSvg}<i class="board-dot"></i></button>
    </div>
    <button class="board-save" data-board="save">Salva</button>`;
  document.body.append(d);

  const pop = d.querySelector<HTMLElement>('.board-pop')!;
  const saveBtn = d.querySelector<HTMLButtonElement>('.board-save')!;
  const tools = [...d.querySelectorAll<HTMLElement>('.board-tool')];
  const showSizes = () => {
    d.querySelectorAll('.board-size').forEach((b) => b.setAttribute('aria-checked', String(Number((b as HTMLElement).dataset.size) === size)));
    d.querySelector<HTMLElement>('.board-clear')!.hidden = !erase; // come la gomma delle Note: lì c'è anche "Cancella tutto"
  };
  const refreshDots = () => tools.forEach((t) => t.style.setProperty('--s', `${Math.max(3, Math.min(12, toolSize[t.dataset.tool!] / 1.5))}px`));
  refreshDots();
  let savedTimer = 0;

  d.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const tool = t.closest<HTMLElement>('[data-tool]');
    const sz = t.closest<HTMLElement>('[data-size]');
    const act = t.closest<HTMLElement>('[data-board]')?.dataset.board;
    if (tool) {
      const id = tool.dataset.tool!;
      const already = tool.getAttribute('aria-checked') === 'true';
      erase = id === 'erase';
      if (!erase) color = id;
      size = toolSize[id];
      tools.forEach((b) => b.setAttribute('aria-checked', String(b === tool)));
      // come nelle Note: un secondo tocco sullo strumento già scelto apre lo spessore
      if (already) { pop.hidden = !pop.hidden; showSizes(); } else pop.hidden = true;
      pop.style.setProperty('--x', `${tool.offsetLeft + tool.offsetWidth / 2}px`);
    } else if (sz) {
      size = Number(sz.dataset.size);
      toolSize[erase ? 'erase' : color] = size;
      showSizes(); refreshDots();
    } else if (act === 'undo') {
      // Annulla toglie l'ultimo tratto; finiti i tratti di questa visita, il disegno salvato prima resta
      strokes.pop(); save();
    } else if (act === 'clear') {
      strokes = [];
      saved.getContext('2d')!.clearRect(0, 0, saved.width, saved.height);
      save(); pop.hidden = true;
    } else if (act === 'save') {
      save();
      saveBtn.textContent = 'Salvato ✓';
      clearTimeout(savedTimer);
      savedTimer = window.setTimeout(() => { saveBtn.textContent = 'Salva'; }, 1600);
    }
  });
  // si chiude il pannello dello spessore appena si torna a disegnare
  document.getElementById('gl')?.addEventListener('pointerdown', () => { pop.hidden = true; });
  return d;
}
