// Le zone dello scaffale: ognuna è un'inquadratura della camera con le sue etichette.
// Coordinate: piano del mobile a y = 0, parete a z = -2.6; lo scaffale va da x ≈ -7 a x ≈ 17.

import * as THREE from 'three';

export type ZoneId = 'hub' | 'gioco' | 'processo' | 'tech' | 'team' | 'casestudy';

export interface Zone {
  id: ZoneId;
  title: string;
  /** punto guardato dalla camera (desktop) e, se diverso, su telefono in verticale */
  look: THREE.Vector3;
  lookPortrait?: THREE.Vector3;
  /** larghezza di scena da far stare nello schermo */
  span: number;
  spanPortrait: number;
  /** direzione da cui guarda la camera (default: dall'alto a sinistra, come nella foto) */
  dir?: THREE.Vector3;
  /** camera fissa (posizione, punto guardato, campo verticale a 16:9), usata sugli schermi orizzontali */
  photo?: { pos: THREE.Vector3; look: THREE.Vector3; vfov: number };
  /** in verticale si può trascinare in orizzontale entro questi limiti di x */
  panPortrait?: [number, number];
  /** etichette visibili dentro la zona */
  labels: string[];
  /** la zona ha un'etichetta nella vista d'insieme (agganciata all'oggetto principale: anchors['zone:<id>']) */
  hubLabel?: boolean;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const DEFAULT_DIR = V(-0.24, 0.42, 1).normalize();

export const zones: Record<ZoneId, Zone> = {
  hub: {
    id: 'hub', title: 'Lo scaffale',
    // su schermi orizzontali la vista d'insieme usa la stessa camera della foto IMG_6041 (calibrata)
    photo: { pos: V(-4.89, 12.03, 14.3), look: V(2.8, 4.45, -1.5), vfov: 39 },
    look: V(3.5, 3.0, -1.2), lookPortrait: V(-2.3, 2.6, -1.2),
    span: 22, spanPortrait: 8, panPortrait: [-4, 12],
    labels: [],
  },
  gioco: {
    id: 'gioco', title: 'Gioco & contatti',
    look: V(-3.1, 1.0, -1.4), lookPortrait: V(-2.0, 1.1, -1.4),
    span: 12.5, spanPortrait: 6.4,
    labels: ['light-red', 'light-yellow', 'light-green', 'beerpong'],
    hubLabel: true,
  },
  processo: {
    id: 'processo', title: 'Processo',
    look: V(1.0, 1.3, -1.4), lookPortrait: V(1.9, 2.0, -1.4), span: 12, spanPortrait: 5.6,
    labels: ['lavagna', 'quaderno'],
    hubLabel: true,
  },
  tech: {
    id: 'tech', title: 'Tech & XR',
    look: V(5.6, 0.3, -1.2), lookPortrait: V(4.8, 1.2, -1.2), span: 8.5, spanPortrait: 5.4,
    labels: ['visore', 'vinile'],
    hubLabel: true,
  },
  team: {
    id: 'team', title: 'Team & metodo',
    look: V(11.0, 2.7, -1.3), lookPortrait: V(11.0, 2.8, -1.3), span: 15, spanPortrait: 6.4,
    labels: ['persona-1', 'persona-2', 'persona-3', 'libri'],
    hubLabel: true,
  },
  casestudy: {
    id: 'casestudy', title: 'Case study',
    look: V(3.15, 7.2, -2.6), lookPortrait: V(-1.95, 7.6, -2.6),
    span: 15, spanPortrait: 5.5, panPortrait: [-1.95, 8.25],
    dir: V(0, 0.06, 1).normalize(),
    labels: ['poster-margarita', 'poster-macchiato'],
    hubLabel: true,
  },
};

/** a quale zona appartiene un oggetto cliccabile */
export const objectZone: Record<string, ZoneId> = {
  'light-red': 'gioco', 'light-yellow': 'gioco', 'light-green': 'gioco', beerpong: 'gioco', pizza: 'gioco',
  lavagna: 'processo', quaderno: 'processo',
  visore: 'tech', vinile: 'tech', mano: 'tech',
  'persona-1': 'team', 'persona-2': 'team', 'persona-3': 'team', libri: 'team', divano: 'team', omino: 'team', alieno: 'team',
  'poster-margarita': 'casestudy', 'poster-macchiato': 'casestudy',
};

/** oggetti che reagiscono subito anche dallo scaffale intero (gli easter egg) */
export const instant = new Set(['alieno', 'omino', 'mano', 'pizza']);

export const LABELS: Record<string, string> = {
  'light-red': 'Non oggi',
  'light-yellow': 'Ti sfido',
  'light-green': 'Parliamo',
  beerpong: 'Beer pong',
  lavagna: 'Il processo',
  quaderno: 'Appunti',
  visore: 'Indossa il visore',
  vinile: 'Lato A',
  'persona-1': 'Chi è?',
  'persona-2': 'Chi è?',
  'persona-3': 'Chi è?',
  libri: 'Il nostro metodo',
  'poster-margarita': 'Ricetta n. 1',
  'poster-macchiato': 'Ricetta n. 2',
};
