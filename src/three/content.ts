// Testi dei pannelli. 15/12: scritti dal PDF di presentazione di Dexin; restano da completare le bio del team (servono i ruoli).

// 18/12: la lista dei collezionabili (nomi e indizi) sta in `collezione.ts`: serve già all'avvio per il contatore ✦,
// mentre questi testi si scaricano solo quando si apre un pannello (vedi `panels.ts`).

/** 15/12: la sorpresa a 6/6, un biglietto del team con l'invito al caffè (testo da rivedere con il team) */
export const PRIZE = {
  tag: 'Collezione completa · 6/6',
  title: 'Un biglietto per te',
  body: `<p>Ciao, esploratore.</p>
    <p>Pochi arrivano fin qui. Questa scrivania è la nostra, quasi uguale a quella vera: gli stessi libri sulla mensola, lo stesso omino rosso, la stessa lavagna del Beverdì.</p>
    <p>Chi la guarda così da vicino è il tipo di persona con cui ci piace lavorare. Quindi ti offriamo un caffè: scrivici con la parola d'ordine qui sotto e la prima chiacchierata è offerta da noi.</p>`,
  code: 'SCRIVANIA6',
  sign: 'Giuseppe, Alessandra e Marialessia · il team Dexin',
};

export const INFO: Record<string, { tag: string; title: string; body: string }> = {
  divano: { tag: 'Team', title: 'Chi siede sul divano', body: 'Ogni personaggio è una persona del team. Toccali: rispondono.' },
  xr: { tag: 'Modalità visore', title: 'Esperienze phygital', body: 'Progettiamo esperienze phygital e digitali, dove persone, spazi e tecnologie lavorano insieme. Qui vedrai i nostri progetti come li vedresti indossando un visore.' },
};

/** 21/12: schede del team (testi forniti dall'utente, adattati). `theme` = colore del semaforo sulla scrivania */
export interface Member { name: string; initials: string; role: string; mantra: string; skills: string[]; theme: 'red' | 'yellow' | 'green' }
export const TEAM: Record<string, Member> = {
  'persona-1': {
    name: 'Giuseppe Di Fuccia', initials: 'GD', theme: 'yellow',
    role: 'Head of “Scegli tu”',
    mantra: 'Non è un sorriso, è una paresi.',
    skills: ['Facilitazione', 'Gamestorming', 'Psicologo', 'Formazione', 'Coding di cose divertenti', 'Design di cose meno divertenti'],
  },
  'persona-2': {
    name: 'Alessandra Rosa', initials: 'AR', theme: 'red',
    role: 'Head of Development',
    mantra: 'Hanno rotto il <span aria-hidden="true">c***o</span><span class="sr">[censura]</span>. Ma si può fare.', // asterischi nascosti allo screen reader
    skills: ['App development', 'Editing', 'Giochi di ruolo', 'Content development', 'Game design', 'Mass Effect'],
  },
  'persona-3': {
    name: 'Marialessia Barbato', initials: 'MB', theme: 'green',
    role: 'Head of UX',
    mantra: 'I componenti li faccio dopo.',
    skills: ['UI design', 'UX workshop', 'Pilates', 'Vibe coding', 'Content development', 'Cake design'],
  },
};

/** 21/12: i due poster aprono una scheda-ricetta (testi forniti dall'utente); `theme` riprende i colori del poster */
export interface Recipe {
  theme: 'margarita' | 'macchiato';
  tag: string; title: string; lead: string; intro: string;
  ingredients: [string, string][]; steps: string[]; serve: string[];
  cta: { line: string; label: string };
}
export const RECIPES: Record<string, Recipe> = {
  'poster-margarita': {
    theme: 'margarita',
    tag: 'Cosa facciamo',
    title: 'Dexin Margarita',
    lead: 'Esperienze digital e phygital, mescolato non shakerato.',
    intro: '<strong lang="en">Not only Tequila.</strong> Conta il dosaggio. Misceliamo persone, spazi e tecnologie, con coding e design serviti freddi.',
    ingredients: [
      ['Persone', 'la base, sempre'],
      ['UX engineering', 'design e codice, shakerati insieme'],
      ['Dati', 'spremuti al momento'],
      ['Tecnologia', 'quanto basta, mai per fare scena'],
      ['Exhibit design', "se l'occasione lo richiede"],
    ],
    steps: ['Parti dalle persone.', "Fissa l'obiettivo.", 'Misura con i dati.', 'Assaggia: testa.', 'Correggi la dose. Ripeti.'],
    serve: ['Gamification per eventi e app', 'Formazione', 'Tool per il design', 'Content strategy', 'Workshop di service e product design', 'App negli spazi fisici'],
    cta: { line: 'Il prossimo giro lo offriamo noi.', label: 'Parliamone' },
  },
  'poster-macchiato': {
    theme: 'macchiato',
    tag: 'Cosa facciamo',
    title: 'Dexin Macchiato',
    lead: 'Corto, intenso, dal gusto memorabile.',
    intro: '<strong lang="en">What else?</strong> Caffeina vs noia: nei workshop usiamo il gamestorming per arrivare alla soluzione migliore. Progettiamo meccaniche di gamification che creano community, engagement e riconoscibilità. Il segreto è nella schiuma ;)',
    ingredients: [
      ['Metodo', 'ristretto, intenso e ben fatto'],
      ['Facilitazione', 'macinata fine, per estrarre le idee migliori'],
      ['Gamification', 'tostata su misura per ogni community'],
      ['Nuovi strumenti', "serviti a fianco, semplici come un bicchiere d'acqua"],
    ],
    steps: ['Scalda la tazza: si parte dal team.', 'Metti in gioco le idee.', 'Scegli la migliore, insieme.', 'Aggiungi la schiuma.', "Misura l'engagement. Ripeti."],
    serve: ['Workshop di gamestorming', 'Gamification per eventi fisici', 'App gamificate', 'Community building', 'Formazione', 'Adozione di nuovi strumenti e processi'],
    cta: { line: 'Ci prendiamo un caffè?', label: 'Parliamone' },
  },
};

// 15/12: qui c'è il testo sul processo (prima pensato per la lavagna, che ora si usa per disegnare)
export const METODO = {
  tag: 'Processo e metodo',
  title: 'Tutto parte dalle persone',
  body: 'Prima di disegnare qualsiasi cosa ascoltiamo: chi sono le persone, come si raccontano, cosa vogliono ottenere. Conoscere i loro obiettivi è il primo passo per sviluppare e validare idee basate su <strong>dati reali</strong>.<br><br>E siccome in Dexin odiamo la noia, nei nostri workshop usiamo il <strong>gamestorming</strong>: tecniche di gioco che aiutano a trovare la soluzione migliore.<br><br>I libri sulla scrivania non sono di arredamento: sono il nostro metodo. Vuoi vedere quanto ne sai?',
};

/** quiz di 5 domande ispirato ai libri sulla scrivania; la risposta giusta è l'indice `ok`, `why` la spiega.
 *  18/12: domande e risposte si mescolano a ogni partita; spiegazioni in bozza, da rivedere con il team */
export const QUIZ = [
  { q: 'Secondo Steve Krug, una buona interfaccia…', a: ['ha tante opzioni', 'non ti fa pensare', 'usa molti colori'], ok: 1,
    why: 'È il titolo del suo libro più famoso: se una pagina ti costringe a chiederti cosa fare, ha già perso un po\' della tua attenzione.' },
  { q: 'Don Norman chiama "affordance"…', a: ['ciò che un oggetto suggerisce di fare con lui', 'il prezzo di un prodotto', 'un tipo di font'], ok: 0,
    why: 'Una maniglia invita a tirare, un pulsante a premere. Quando la forma suggerisce l\'uso giusto, le istruzioni non servono.' },
  { q: 'Per Kahneman il "Sistema 1" è…', a: ['lento e analitico', 'veloce e intuitivo', 'un sistema operativo'], ok: 1,
    why: 'Il Sistema 1 decide in un attimo e senza fatica; il Sistema 2 ragiona con calma. Chi usa un sito, quasi sempre, va col primo.' },
  { q: 'Legge di Fitts: un pulsante è più facile da premere se è…', a: ['grande e vicino', 'piccolo e lontano', 'grigio'], ok: 0,
    why: 'Più un bersaglio è grande e vicino, più si raggiunge in fretta e senza errori. Per questo le azioni importanti hanno pulsanti generosi.' },
  { q: 'Il primo passo del design thinking è…', a: ['scrivere codice', 'scegliere i colori', 'capire le persone'], ok: 2,
    why: 'Si parte dall\'empatia: capire chi userà il prodotto e cosa gli serve davvero. Colori e codice vengono dopo.' },
];
