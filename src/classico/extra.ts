// 21/12 SEO/GEO/AEO: servizi, team e domande frequenti nella vista standard, scritti già nell'HTML al build.
// Servizi e team vengono dagli stessi testi delle schede 3D (src/three/content.ts): un solo posto da aggiornare.
import { RECIPES, TEAM } from '../three/content';

/** toglie l'HTML dei testi 3D (grassetti, testo solo per screen reader) */
export const plain = (s: string) => s.replace(/<span class="sr">.*?<\/span>/g, '').replace(/<[^>]+>/g, '');

export const services = {
  id: 'servizi', nav: 'SERVIZI', line1: 'COSA FACCIAMO', line2: 'LE NOSTRE RICETTE',
  items: Object.values(RECIPES).map((r) => ({
    title: r.title, lead: r.lead, text: plain(r.intro),
    ingredients: r.ingredients.map(([k]) => k), serve: r.serve,
  })),
};

export const team = {
  id: 'team', nav: 'TEAM', line1: 'IL TEAM', line2: 'TRE CO-FOUNDER',
  members: Object.values(TEAM).map((m) => ({ name: m.name, role: m.role, mantra: plain(m.mantra), skills: m.skills })),
};

const allServices = [...new Set(Object.values(RECIPES).flatMap((r) => r.serve))];

/** domande frequenti: risposte brevi e autonome, pensate per motori di ricerca e assistenti AI. Da rivedere con il team. */
export const faq = {
  id: 'faq', nav: 'FAQ', line1: 'DOMANDE', line2: 'FREQUENTI',
  items: [
    { q: 'Che cos\'è Dexin?',
      a: 'Dexin è uno studio di UX engineering e comunicazione con sede a Napoli. Unisce professionisti del design, coder, nuove tecnologie e idee di business per moltiplicarne impatto e risultati, progettando esperienze digitali e phygital.' },
    { q: 'Quali servizi offre Dexin?',
      a: `Dexin si occupa di ${allServices.map((x) => x[0].toLowerCase() + x.slice(1)).join(', ').replace(/, ([^,]*)$/, ' e $1')}.` },
    { q: 'Che cosa significa esperienza phygital?',
      a: 'È un\'esperienza che unisce spazio fisico e digitale: per esempio un\'app usata dentro un evento, un exhibit interattivo o un gioco che collega le persone a un luogo. Dexin progetta queste esperienze partendo dalle persone, dagli spazi e dalle tecnologie.' },
    { q: 'Che cos\'è il gamestorming?',
      a: 'È l\'uso di tecniche di gioco nei workshop per far emergere idee e scegliere insieme la soluzione migliore. Dexin lo usa con i team dei clienti, insieme alla progettazione di meccaniche di gamification che creano community, engagement e riconoscibilità.' },
    { q: 'Come lavora Dexin?',
      a: 'Si parte dalle persone, si fissa l\'obiettivo, si misura con i dati, si testa e si corregge, in cicli ripetuti. Design e codice lavorano insieme dall\'inizio (UX engineering).' },
    { q: 'Chi fa parte del team di Dexin?',
      a: `Dexin è stata fondata da ${Object.values(TEAM).map((m) => `${m.name} (${plain(m.role)})`).join(', ').replace(/, ([^,]*)$/, ' e $1')}.` },
    { q: 'Dove si trova Dexin e come si contatta?',
      a: 'Dexin S.r.l ha sede in Via Salvador Dalì 7, 80126 Napoli. Si contatta scrivendo a hello@wearedexin.com.' },
  ],
};
