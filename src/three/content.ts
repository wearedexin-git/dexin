// Testi dei pannelli. Sono segnaposto: vanno sostituiti con i contenuti veri di Dexin.

export const collectibles = [
  { id: 'alieno', name: "L'alieno" },
  { id: 'omino', name: "L'omino rosso" },
  { id: 'mano', name: 'La mano verde' },
  { id: 'luce-verde', name: 'Luce verde' },
  { id: 'beerpong', name: 'Campione di beer pong' },
  { id: 'quiz', name: 'Mente UX' },
] as const;

export const INFO: Record<string, { tag: string; title: string; body: string }> = {
  lavagna: { tag: 'Processo', title: 'Una settimana alla volta', body: 'Qui racconteremo come lavora Dexin: ricerca, prototipo, test, rilascio. E il caffè del venerdì.' },
  quaderno: { tag: 'Blog', title: 'Appunti da quel meeting…', body: '…che poteva essere una mail. Qui ci saranno articoli e approfondimenti.' },
  divano: { tag: 'Team', title: 'Chi siede sul divano', body: 'Ogni personaggio è una persona del team. Toccali: rispondono.' },
  'persona-1': { tag: 'Team', title: 'Persona 1 · Ruolo', body: 'Breve bio e un fun fact. (Da compilare con i dati veri del team.)' },
  'persona-2': { tag: 'Team', title: 'Persona 2 · Ruolo', body: 'Breve bio e un fun fact. (Da compilare con i dati veri del team.)' },
  'persona-3': { tag: 'Team', title: 'La pianta dello studio', body: "Il membro più silenzioso del team. Non partecipa ai meeting, ma ha sempre l'aria fresca." },
  'poster-margarita': { tag: 'Case study', title: 'Ricetta n. 1', body: 'Un progetto raccontato come una ricetta. <strong>Ingredienti:</strong> ricerca utenti, UX design, sviluppo. (Case study da inserire.)' },
  'poster-macchiato': { tag: 'Case study', title: 'Ricetta n. 2', body: 'Corto, intenso, ben fatto. <strong>Ingredienti:</strong> strategia, interfaccia, comunicazione. (Case study da inserire.)' },
  xr: { tag: 'Modalità visore', title: 'Esperienze immersive', body: 'Progettiamo esperienze XR e interfacce spaziali. Qui vedrai i nostri progetti come li vedresti indossando un visore.' },
};

export const METODO = {
  tag: 'Metodo UX',
  title: 'Prima capire, poi disegnare',
  body: 'I libri sullo scaffale non sono di arredamento: sono il nostro metodo. Vuoi vedere quanto ne sai?',
};

/** quiz di 5 domande ispirato ai libri sullo scaffale; la risposta giusta è sempre l'indice `ok` */
export const QUIZ = [
  { q: 'Secondo Steve Krug, una buona interfaccia…', a: ['ha tante opzioni', 'non ti fa pensare', 'usa molti colori'], ok: 1 },
  { q: 'Don Norman chiama "affordance"…', a: ['ciò che un oggetto suggerisce di fare con lui', 'il prezzo di un prodotto', 'un tipo di font'], ok: 0 },
  { q: 'Per Kahneman il "Sistema 1" è…', a: ['lento e analitico', 'veloce e intuitivo', 'un sistema operativo'], ok: 1 },
  { q: 'Legge di Fitts: un pulsante è più facile da premere se è…', a: ['grande e vicino', 'piccolo e lontano', 'grigio'], ok: 0 },
  { q: 'Il primo passo del design thinking è…', a: ['scrivere codice', 'scegliere i colori', 'capire le persone'], ok: 2 },
];
