// Le zone della scrivania: ognuna è un'inquadratura della camera con le sue etichette.
// Coordinate: piano della scrivania a y = 0, parete a z = -2.6; la scrivania va da x ≈ -10 a x ≈ 19.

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
  /** direzione della camera su telefono in verticale, se diversa */
  dirPortrait?: THREE.Vector3;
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

export const DEFAULT_DIR = V(0, 0.3, 1).normalize(); // 15/12: zone viste di faccia (prima V(-0.24, 0.42, 1), di tre quarti da sinistra)

export const zones: Record<ZoneId, Zone> = {
  hub: {
    id: 'hub', title: 'La scrivania',
    // su schermi orizzontali la vista d'insieme usa la stessa camera della foto IMG_6041 (calibrata)
    // 2/12: scrivania vista dall'alto (~40°), tutta la fila di oggetti nel quadro. Prima: la camera della foto,
    // pos V(-4.89, 12.03, 14.3), look V(2.8, 4.45, -1.5), vfov 39 (per tornare indietro basta rimetterla)
    // 7/12: riquadrata sugli oggetti veri (poster Macchiato compreso, con margine sotto i pulsanti in alto), stessa direzione di prima
    // (spostata in avanti e un po' stretta). Prima: pos V(-2.6, 18.4, 16.4), look V(4.2, 3.4, -0.4), vfov 34.1
    // 9/12: scelta dell'utente, scrivania vista di fronte e più vicina, con i due poster interi. Prima: pos V(-3.05, 19.94, 14.84), look V(3.75, 4.94, -1.96), vfov 33
    photo: { pos: V(3.6, 10.5, 22.5), look: V(4.6, 4.2, -1.6), vfov: 29.5 },
    // 15/12: sul telefono come nella reference (pradiplabs.dev): tutta la scrivania nel quadro, vista dall'alto e di sbieco
    // da sinistra, senza trascinare. Prima: di faccia, lookPortrait V(4.6, 3.6, -1.2), spanPortrait 12.5, panPortrait [-2, 11.5]
    look: V(3.5, 3.0, -1.2), lookPortrait: V(4.4, 1.6, 0.4), dirPortrait: V(-0.8, 1.25, 1).normalize(),
    span: 22, spanPortrait: 17,
    labels: [],
  },
  gioco: {
    id: 'gioco', title: 'Gioco & contatti',
    look: V(-1.85, 0.6, -1.4), lookPortrait: V(-1.75, 0.5, -1.4),
    span: 10, spanPortrait: 6.4,
    labels: ['beerpong'], // 15/12: il semaforo è solo decorativo (cambia luce al passaggio del mouse)
    hubLabel: true,
  },
  processo: {
    id: 'processo', title: 'Processo',
    look: V(1.45, 4.4, -1.4), lookPortrait: V(1.4, 4.2, -1.4), span: 9, spanPortrait: 5,
    labels: ['lavagna'],
    hubLabel: true,
  },
  tech: {
    id: 'tech', title: 'Tech & XR',
    look: V(4.3, 0.3, -1.0), lookPortrait: V(5.4, 0, -1.2), span: 11.25, spanPortrait: 7, panPortrait: [3.5, 8],
    labels: ['macbook', 'ipad', 'visore'],
    hubLabel: true,
  },
  team: {
    id: 'team', title: 'Team & metodo',
    look: V(10, 2.1, -1.3), lookPortrait: V(10, 1.8, -1.3), span: 16.5, spanPortrait: 8.25,
    labels: ['persona-1', 'persona-2', 'persona-3', 'libri'],
    hubLabel: true,
  },
  casestudy: {
    id: 'casestudy', title: 'Cosa facciamo', // 15/12: dal PDF di presentazione (prima "Case study"; niente clienti, per scelta)
    look: V(3.15, 8.3, -2.6), lookPortrait: V(-1.95, 8.2, -2.6),
    span: 15, spanPortrait: 5.5, panPortrait: [-1.95, 8.25],
    dir: V(0, 0.06, 1).normalize(),
    labels: ['poster-margarita', 'poster-macchiato'],
    hubLabel: true,
  },
};

/** a quale zona appartiene un oggetto cliccabile */
export const objectZone: Record<string, ZoneId> = {
  beerpong: 'gioco',
  lavagna: 'processo',
  visore: 'tech', macbook: 'tech', ipad: 'tech',
  'persona-1': 'team', 'persona-2': 'team', 'persona-3': 'team', libri: 'team', divano: 'team', omino: 'team', alieno: 'team',
  'poster-margarita': 'casestudy', 'poster-macchiato': 'casestudy',
};

/** oggetti che reagiscono subito anche dalla scrivania intera (gli easter egg) */
export const instant = new Set(['alieno', 'omino', 'albero']); // 21/12: l'alberello di Natale apre subito il gioco

export const LABELS: Record<string, string> = {
  beerpong: 'Beer pong',
  lavagna: 'Lascia un segno',
  macbook: 'Scrivici',
  ipad: 'Musica',
  visore: 'Indossa il visore',
  'persona-1': 'Team',
  'persona-2': 'Team',
  'persona-3': 'Team',
  libri: 'Il nostro metodo',
  'poster-margarita': 'Cosa facciamo',
  'poster-macchiato': 'Cosa facciamo',
};
