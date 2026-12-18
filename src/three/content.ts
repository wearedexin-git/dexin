// Testi dei pannelli. 15/12: scritti dal PDF di presentazione di Dexin; restano da completare le bio del team (servono i ruoli).

/** 15/12: ogni oggetto ha un indizio, mostrato nel pannello ✦ finché non lo trovi. Indizi, non soluzioni (scelta utente) */
export const collectibles = [
  { id: 'alieno', name: "L'alieno", clue: 'Qualcuno sulla scrivania non è di questo pianeta.' },
  { id: 'omino', name: "L'omino rosso", clue: 'Un piccolo spettatore controlla i lavori, come i pensionati ai cantieri.' },
  // 18/12: conta solo quando scrivi davvero il messaggio dal modulo (prima bastava un clic sul MacBook)
  { id: 'contatto', name: 'Primo contatto', clue: 'Ogni bella collaborazione comincia con due parole: scrivile tu.' },
  // 18/12: la caccia agli ologrammi ora conta; prende il posto di «Giorno e notte» (bastava un clic sulla lampada)
  { id: 'visore', name: 'Occhi phygital', clue: 'Certe cose sulla scrivania si vedono solo con gli occhi giusti.' },
  { id: 'beerpong', name: 'Giocatore di beer pong', clue: 'Sei bicchieri aspettano qualcuno con un po\' di mira.' },
  { id: 'quiz', name: 'Mente UX', clue: 'Chi legge tanto, sa anche rispondere.' },
] as const;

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
  'persona-1': { tag: 'Team', title: 'Giuseppe Di Fuccia · Ruolo', body: 'Breve bio e un fun fact. (Da compilare con i dati veri del team.)' },
  'persona-2': { tag: 'Team', title: 'Alessandra Rosa · Ruolo', body: 'Breve bio e un fun fact. (Da compilare con i dati veri del team.)' },
  'persona-3': { tag: 'Team', title: 'Marialessia Barbato · Ruolo', body: 'Breve bio e un fun fact. (Da compilare con i dati veri del team.)' },
  'poster-margarita': { tag: 'Cosa facciamo', title: 'Ricetta n. 1 · Esperienze', body: 'Progettiamo esperienze phygital e digitali che abbiano risultati reali per i nostri partner. Progettare esperienze non è disegnare interfacce: è creare relazioni tra persone, spazi e tecnologie, e rendere semplice e naturale ciò che conta davvero.<br><br>Uniamo design, codice, nuove tecnologie e idee di business per moltiplicarne impatto e risultati.<br><br><strong>Ingredienti:</strong> dati, UX engineering, tecnologia, persone.' },
  'poster-macchiato': { tag: 'Cosa facciamo', title: 'Ricetta n. 2 · Il gioco è una cosa seria', body: 'Corto, intenso, ben fatto. In Dexin odiamo la noia: nei workshop usiamo il <strong>gamestorming</strong>, tecniche di gioco che aiutano a trovare la soluzione migliore. E progettiamo meccaniche di <strong>gamification</strong> che creano community, engagement e riconoscibilità.<br><br>Poi aiutiamo i team con cui lavoriamo a ottimizzare i processi e ad adottare i nuovi strumenti tecnologici.<br><br><strong>Ingredienti:</strong> gioco, facilitazione, metodo.' },
  xr: { tag: 'Modalità visore', title: 'Esperienze phygital', body: 'Progettiamo esperienze phygital e digitali, dove persone, spazi e tecnologie lavorano insieme. Qui vedrai i nostri progetti come li vedresti indossando un visore.' },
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
