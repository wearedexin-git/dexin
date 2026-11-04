// Mappa della scena: stazioni (inquadrature fisse) e hotspot.
// Coordinate in % rispetto alla foto (3:2), quindi indipendenti dalla risoluzione.

export type HotspotKind = 'goto' | 'info' | 'egg' | 'action';

export interface Hotspot {
  id: string;
  x: number;
  y: number;
  kind: HotspotKind;
  label?: string;
  /** goto: stazione di destinazione */
  target?: string;
  /** action: nome dell'azione gestita in main.ts */
  action?: 'beerpong' | 'contact' | 'not-today';
  /** egg: id del collezionabile */
  egg?: string;
  tone?: 'red' | 'yellow' | 'green';
  /** etichetta a sinistra del punto, per gli oggetti vicini al bordo destro */
  labelLeft?: boolean;
  info?: { tag: string; title: string; body: string };
}

export interface Station {
  id: string;
  title: string;
  /** base del nome file in /img, es. "6041" → 6041-1200.avif ecc. */
  image: string;
  /** larghezze disponibili in /img (default 1200 e 2400) */
  widths?: number[];
  /** punto da tenere al centro quando lo schermo è verticale (0–100) */
  focusX: number;
  /** stazione padre e punto della foto padre verso cui "zoomare" */
  parent?: string;
  enterFrom?: { x: number; y: number; scale: number };
  /** video di transizione pre-renderizzati: nome base in /video (.webm AV1 + .mp4 H.264) */
  video?: { in: string; out: string };
  hotspots: Hotspot[];
}

export const collectibles = [
  { id: 'alieno', name: "L'alieno" },
  { id: 'omino', name: "L'omino rosso" },
  { id: 'mano', name: 'La mano verde' },
  { id: 'luce-verde', name: 'Luce verde' },
  { id: 'beerpong', name: 'Campione di beer pong' },
] as const;

export const stations: Station[] = [
  {
    id: 'hub',
    title: 'Lo scaffale',
    image: '6041',
    focusX: 50,
    hotspots: [
      { id: 'zona-gioco', x: 30, y: 74.9, kind: 'goto', target: 'gioco', label: 'Gioco & contatti' },
      { id: 'zona-team', x: 71, y: 63.6, kind: 'goto', target: 'team', label: 'Team & metodo' },
      {
        id: 'visore', x: 58.5, y: 63, kind: 'info', label: 'Esperienze XR',
        info: { tag: 'Servizi XR', title: 'Indossa il visore', body: 'Cliccando il visore la vista passerà in "modalità visore" e mostrerà i progetti immersivi.' },
      },
      {
        id: 'poster', x: 26.5, y: 23.9, kind: 'info', label: 'Case study',
        info: { tag: 'Case study', title: 'Le nostre ricette', body: 'Ogni progetto raccontato come una ricetta: gli ingredienti sono i servizi usati.' },
      },
      {
        id: 'quaderno', x: 47, y: 80.8, kind: 'info', label: 'Appunti',
        info: { tag: 'Blog', title: 'Appunti da quel meeting…', body: '…che poteva essere una mail. Qui ci saranno articoli e approfondimenti.' },
      },
      { id: 'egg-alieno', x: 79.5, y: 26.3, kind: 'egg', egg: 'alieno' },
      { id: 'egg-mano', x: 51.8, y: 70.7, kind: 'egg', egg: 'mano' },
    ],
  },
  {
    id: 'gioco',
    title: 'Gioco & contatti',
    image: '6065',
    focusX: 52,
    parent: 'hub',
    enterFrom: { x: 29, y: 69, scale: 2.4 },
    hotspots: [
      { id: 'luce-rossa', x: 57.3, y: 31, kind: 'action', action: 'not-today', tone: 'red', label: 'Non oggi' },
      { id: 'luce-gialla', x: 57.3, y: 41.2, kind: 'action', action: 'beerpong', tone: 'yellow', label: 'Ti sfido' },
      { id: 'luce-verde', x: 57.3, y: 51.2, kind: 'action', action: 'contact', tone: 'green', label: 'Parliamo' },
      { id: 'bicchieri', x: 37.5, y: 72.5, kind: 'action', action: 'beerpong', label: 'Beer pong' },
    ],
  },
  {
    id: 'team',
    title: 'Team & metodo',
    // ultimo frame del video: la foto della stazione coincide al pixel con la fine della transizione
    image: 'team',
    widths: [1200],
    focusX: 50,
    parent: 'hub',
    video: { in: 'hub-to-team', out: 'team-to-hub' },
    hotspots: [
      {
        id: 'divano', x: 35.5, y: 83, kind: 'info', label: 'Il team',
        info: { tag: 'Team', title: 'Chi siede sul divano', body: 'Ogni personaggio diventerà una persona del team, con una scheda e un fun fact.' },
      },
      {
        id: 'libri', x: 72.7, y: 51.4, kind: 'info', label: 'Il nostro metodo',
        info: { tag: 'Metodo UX', title: 'Prima capire, poi disegnare', body: 'Qui vivrà il metodo Dexin, con un quiz UX di 5 domande ispirato ai libri sullo scaffale.' },
      },
      { id: 'egg-omino', x: 55.1, y: 65, kind: 'egg', egg: 'omino' },
    ],
  },
];

export const stationById = (id: string) => stations.find((s) => s.id === id)!;
