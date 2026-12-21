// 21/12 SEO/GEO/AEO: dati strutturati (schema.org, JSON-LD) scritti nelle pagine al build da vite.config.ts.
// Stessi dati della pagina: società, fondatori, servizi e (solo nella vista classica, dove sono visibili) le domande frequenti.
import { contact } from './classico/content';
import { faq } from './classico/extra';
import { RECIPES, TEAM } from './three/content';

const SITE = 'https://wearedexin.com/';
const plain = (s: string) => s.replace(/<span class="sr">.*?<\/span>/g, '').replace(/<[^>]+>/g, '');

const org = {
  '@type': ['Organization', 'ProfessionalService'],
  '@id': `${SITE}#dexin`,
  name: 'Dexin',
  legalName: 'Dexin S.r.l',
  slogan: 'Human Intelligence. Multiplied.',
  description: 'Studio di UX engineering e comunicazione: esperienze digitali e phygital, gamification, workshop di gamestorming e formazione.',
  url: SITE,
  logo: `${SITE}favicon.svg`,
  image: `${SITE}og.jpg`,
  email: contact.email,
  vatID: 'IT11034001211',
  taxID: '11034001211',
  address: { '@type': 'PostalAddress', streetAddress: 'Via Salvador Dalì 7', postalCode: '80126', addressLocality: 'Napoli', addressRegion: 'NA', addressCountry: 'IT' },
  areaServed: 'IT',
  sameAs: contact.socials.map((s) => s.href),
  founder: Object.values(TEAM).map((m) => ({ '@type': 'Person', name: m.name, jobTitle: `Co-Founder, ${plain(m.role)}`, knowsAbout: m.skills })),
  knowsAbout: ['UX engineering', 'UX design', 'Esperienze phygital', 'Gamification', 'Gamestorming', 'Service design', 'Product design', 'Exhibit design', 'Content strategy'],
  hasOfferCatalog: {
    '@type': 'OfferCatalog', name: 'Servizi',
    itemListElement: [...new Set(Object.values(RECIPES).flatMap((r) => r.serve))]
      .map((name) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } })),
  },
};

const website = { '@type': 'WebSite', '@id': `${SITE}#site`, url: SITE, name: 'Dexin', inLanguage: 'it-IT', publisher: { '@id': `${SITE}#dexin` } };

const faqPage = {
  '@type': 'FAQPage', '@id': `${SITE}classico.html#faq`, inLanguage: 'it-IT',
  mainEntity: faq.items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
};

/** il blocco <script type="application/ld+json"> per una pagina; `withFaq` solo dove le domande sono visibili */
export function jsonLd(withFaq: boolean) {
  const graph = { '@context': 'https://schema.org', '@graph': withFaq ? [org, website, faqPage] : [org, website] };
  return `<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>`;
}
