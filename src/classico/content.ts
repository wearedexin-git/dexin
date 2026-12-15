// Contenuti della vista standard (classico.html). Aspetto copiato da wearedexin.com, testi dal PDF di presentazione.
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
  to3d: { label: 'Vai all\'esperienza 3D', href: '/' }, // percorsi assoluti: funzionano da qualunque indirizzo
  backToTop: 'Torna su',
  label: 'DEXIN', // etichetta sopra ogni titolo: "DEXIN / 01"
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

// 15/12: testi dal PDF di presentazione (dexin.pdf), senza clienti né partner (decisione utente).
// Il manifesto del sito attuale non c'è più: la struttura delle sezioni resta quella di wearedexin.com.
export const sections: Section[] = [
  {
    kind: 'manifesto', id: 'dexin', nav: 'CHI SIAMO',
    line1: 'MOLTIPLICARE', line2: 'IMPATTO E RISULTATI',
    text: 'Dexin ha lo scopo di unire professionisti del design, coder, nuove tecnologie e idee di business innovative, per moltiplicarne impatto e risultati. Progettiamo esperienze phygital e digitali che abbiano risultati reali per i nostri partner. Facilitiamo i processi di ottimizzazione dei flussi operativi e di adozione dei nuovi strumenti tecnologici, per ampliare le potenzialità dei team con cui collaboriamo.',
    brief: 'UNIAMO DESIGN, CODICE, TECNOLOGIA E IDEE PER MOLTIPLICARNE IMPATTO E RISULTATI.',
  },
  {
    kind: 'manifesto', id: 'data', nav: 'DATA',
    line1: 'DATA', line2: 'TUTTO PARTE DALLE PERSONE',
    text: 'Tutto parte dalle persone, dal loro modo di riconoscersi e raccontarsi. Conoscere i loro obiettivi è il primo passo per sviluppare e validare idee basate su dati reali.',
    brief: 'IDEE SVILUPPATE E VALIDATE SU DATI REALI.',
  },
  {
    kind: 'manifesto', id: 'gamestorming', nav: 'GAMESTORMING',
    line1: 'GAMESTORMING', line2: 'ODIAMO LA NOIA',
    text: 'In Dexin odiamo la noia. Per questo integriamo nei nostri workshop tecniche di gioco utili al raggiungimento della migliore soluzione possibile.',
    brief: 'NEI NOSTRI WORKSHOP SI GIOCA, PER ARRIVARE ALLA SOLUZIONE MIGLIORE.',
  },
  {
    kind: 'manifesto', id: 'uxe', nav: 'UXE',
    line1: 'UX ENGINEERING', line2: 'OLTRE LE INTERFACCE',
    text: 'Progettare esperienze non è disegnare interfacce. È creare sistemi e relazioni complesse tra persone, spazi e tecnologie, è scoprire cosa conta davvero per le persone e come renderlo semplice, naturale.',
    brief: 'PROGETTARE ESPERIENZE NON È DISEGNARE INTERFACCE.',
  },
  {
    kind: 'manifesto', id: 'gamification', nav: 'GAMIFICATION',
    line1: 'GAMIFICATION', line2: 'IL GIOCO È UNA COSA SERIA',
    text: 'In Dexin il gioco è una cosa seria. Progettiamo meccaniche e scenari di gamification che creino community, engagement o riconoscibilità.',
    brief: 'COMMUNITY, ENGAGEMENT, RICONOSCIBILITÀ.',
  },
];

export const contact = {
  id: 'contatti',
  nav: 'CONTATTI',
  title: 'READY?',
  email: 'hello@wearedexin.com',
  // 15/12: profili veri dati dall'utente (X e Threads tolti: non indicati)
  socials: [
    { label: 'INSTAGRAM', href: 'https://www.instagram.com/dexin.media/' },
    { label: 'LINKEDIN', href: 'https://www.linkedin.com/company/dexin-media/' },
    { label: 'YOUTUBE', href: 'https://www.youtube.com/@dexin_media' },
    { label: 'TIKTOK', href: 'https://www.tiktok.com/@dexin.media' },
  ],
  legal: '©2026 DEXIN S.R.L — HUMAN INTELLIGENCE. MULTIPLIED. — P.IVA E C.F. 11034001211 — VIA SALVADOR DALÌ 7, 80126 NAPOLI',
  privacy: { label: 'PRIVACY', href: '/privacy.html' },
};
