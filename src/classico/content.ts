// Contenuti della vista standard (classico.html). Testi dal sito ufficiale wearedexin.com.
// Per aggiungere "Team" o "Case study": definire il tipo qui sotto, aggiungerlo a `Section`,
// inserire l'oggetto in `sections` e gestire il nuovo `kind` in renderSection() di main.ts.

export const meta = {
  title: 'DEXIN — Human Intelligence. Multiplied.',
  brand: 'Dexin',
  heroTop: 'DE',
  heroBottom: 'XIN.',
  tagline: 'HUMAN INTELLIGENCE. MULTIPLIED.',
  skip: 'Salta al contenuto',
  contactLabel: 'CONTATTI',
  to3d: { label: 'Vai all\'esperienza 3D', href: './' },
  backToTop: 'Torna su',
};

export type ManifestoSection = {
  kind: 'manifesto';
  id: string;
  nav: string; // voce di menu
  line1: string; // prima riga del titolo (piena)
  line2: string; // seconda riga (corsivo, solo contorno)
  text: string;
  brief: string; // "IN BREVE"
};

// Futuri: export type TeamSection = { kind: 'team'; id: string; nav: string; title: string; members: {...}[] };
//         export type CaseStudySection = { kind: 'case'; id: string; nav: string; title: string; items: {...}[] };
export type Section = ManifestoSection;

export const sections: Section[] = [
  {
    kind: 'manifesto', id: 'moltiplicatore', nav: 'MOLTIPLICATORE',
    line1: 'MOLTIPLICATORE', line2: 'NON SCORCIATOIA',
    text: 'Delegare la progettazione a un modello generativo è il modo più veloce per produrre spazzatura standardizzata. L\'IA non risolve i problemi al posto tuo: amplifica quello che sai già fare. Se non conosci le basi della UX e dello sviluppo, l\'automazione ti renderà solo un mediocre più veloce.',
    brief: 'USIAMO L\'AUTOMAZIONE PER ELIMINARE I TEMPI MORTI, NON PER SMETTERE DI PENSARE.',
  },
  {
    kind: 'manifesto', id: 'standard', nav: 'STANDARD',
    line1: 'IL DEBITO', line2: 'TECNICO',
    text: 'Tenersi le informazioni per sé è una strategia che non scala e che deprime il mercato. Dexin nasce per creare uno standard: condividere workflow, prompt e framework non è regalare il lavoro, ma alzare l\'asticella. Più il livello tecnico della community è alto, più valore avranno i progetti di tutti.',
    brief: 'PUNTIAMO A UN ECOSISTEMA WIN-WIN. SE IL MERCATO ITALIANO EVOLVE, IL TUO PROFILO VALE DI PIÙ.',
  },
  {
    kind: 'manifesto', id: 'esperienza', nav: 'ESPERIENZA',
    line1: 'DESIGN TO CODE', line2: 'NON RISOLTO',
    text: 'Diffida da chi ti dice che basta un click per passare da Figma alla produzione. La realtà è fatta di codice sporco, componenti che non scalano e interfacce senz\'anima. Noi analizziamo dove l\'IA si ferma e dove l\'intervento umano è l\'unico modo per garantire performance e accessibilità.',
    brief: 'L\'IA SCRIVE IL CODICE, MA TU SCRIVI L\'ESPERIENZA.',
  },
  {
    kind: 'manifesto', id: 'evidenze', nav: 'EVIDENZE',
    line1: 'RICERCA', line2: 'ANTI-SUPPOSIZIONE',
    text: 'L\'IA non serve a inventare le Personas, ma a processare volumi di dati reali che prima ignoravamo per mancanza di tempo. La nostra metodologia usa la tecnologia per analizzare feedback, interviste e metriche, trasformando la ricerca da lusso per pochi a standard operativo per ogni progetto.',
    brief: 'MENO OPINIONI DEI C-LEVEL, PIÙ EVIDENZE DAI DATI.',
  },
  {
    kind: 'manifesto', id: 'mediazione', nav: 'MEDIAZIONE',
    line1: 'FACILITAZIONE', line2: 'HARD SKILL',
    text: 'Puoi avere il workflow più veloce del mondo, ma se non sai gestire una stanza piena di stakeholder con obiettivi diversi, il progetto fallirà. La facilitazione è l\'interfaccia tra la tecnologia e gli obiettivi di business. È la capacità di mediare che trasforma un designer in un consulente strategico.',
    brief: 'SE NON SAI UNIRE I PUNTINI TRA LE PERSONE, GLI STRUMENTI NON TI SALVERANNO.',
  },
  {
    kind: 'manifesto', id: 'validazione', nav: 'VALIDAZIONE',
    line1: 'VALIDAZIONE', line2: 'MODELLI REALI',
    text: 'La teoria fine a se stessa non ci interessa. Il nostro approccio punta alla creazione di MVP e prototipi funzionanti in tempi record. L\'obiettivo è ridurre il gap tra l\'idea e il test sul mercato, usando l\'IA per costruire velocemente quello che serve a validare (o smentire) un\'intuizione.',
    brief: 'SE NON LO PUOI TESTARE CON UN UTENTE REALE, È SOLO UN ESERCIZIO DI STILE.',
  },
  {
    kind: 'manifesto', id: 'seniority', nav: 'SENIORITY',
    line1: 'TRASPARENZA', line2: 'SUI FALLIMENTI',
    text: 'Mostrare solo i successi è marketing, mostrare i problemi è formazione. Condividiamo i bug, le allucinazioni dei modelli, i workshop difficili e le integrazioni fallite. La vera seniority si vede da come gestisci gli imprevisti, non da come presenti un mockup perfetto su Behance.',
    brief: 'IMPARIAMO DAGLI ERRORI, I NOSTRI E I VOSTRI.',
  },
];

export const contact = {
  id: 'contatti',
  nav: 'CONTATTI',
  title: 'READY?',
  email: 'hello@wearedexin.com',
  // TODO: URL reali dei social non noti: sostituire gli href "#".
  socials: [
    { label: 'INSTAGRAM', href: '#' },
    { label: 'YOUTUBE', href: '#' },
    { label: 'TIKTOK', href: '#' },
    { label: 'X', href: '#' },
    { label: 'THREADS', href: '#' },
  ],
  legal: '©2026 DEXIN — HUMAN INTELLIGENCE. MULTIPLIED.',
};
