// Costruisce l'HTML della vista standard come testo. Nessun codice del browser qui dentro:
// lo usano sia il sito (main.ts) sia il build (vite.config.ts) per scrivere il testo già nella pagina.
import { meta, sections, contact, type Section } from './content';
import { services, team, faq } from './extra';

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function renderSection(s: Section, i: number): string {
  switch (s.kind) {
    case 'manifesto': {
      const n = String(i + 1).padStart(2, '0');
      return `
    <section class="sec reveal-group" id="${s.id}" aria-labelledby="${s.id}-t" data-nav>
      <span class="ghost" data-n="${n}" aria-hidden="true"></span>
      <div class="sec-in">
        <p class="label rv">${esc(meta.label)} / ${n}</p>
        <h2 id="${s.id}-t" class="rv"><span class="l1">${esc(s.line1)}</span><span class="l2">${esc(s.line2)}</span></h2>
        <div class="cols">
          <p class="body rv">${esc(s.text)}</p>
          <div class="card rv">
            <p class="label">IN BREVE:</p>
            <p class="brief">${esc(s.brief)}</p>
          </div>
        </div>
      </div>
    </section>`;
    }
  }
}

// 21/12: sezioni aggiunte per SEO/GEO/AEO (servizi, team, domande frequenti), numerate dopo quelle del manifesto
function head(id: string, n: number, l1: string, l2: string) {
  const num = String(n).padStart(2, '0');
  return `<span class="ghost" data-n="${num}" aria-hidden="true"></span>
      <div class="sec-in">
        <p class="label rv">${esc(meta.label)} / ${num}</p>
        <h2 id="${id}-t" class="rv"><span class="l1">${esc(l1)}</span><span class="l2">${esc(l2)}</span></h2>`;
}
const chips = (xs: string[]) => `<ul class="chips">${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

function renderExtra(start: number) {
  return `
    <section class="sec reveal-group" id="${services.id}" aria-labelledby="${services.id}-t" data-nav>
      ${head(services.id, start, services.line1, services.line2)}
        <div class="cols">${services.items.map((r) => `
          <article class="card offer rv">
            <h3>${esc(r.title)}</h3>
            <p class="offer-lead">${esc(r.lead)}</p>
            <p>${esc(r.text)}</p>
            <p class="label">INGREDIENTI</p>${chips(r.ingredients)}
            <p class="label">SI SERVE IN</p>${chips(r.serve)}
          </article>`).join('')}
        </div>
      </div>
    </section>
    <section class="sec reveal-group" id="${team.id}" aria-labelledby="${team.id}-t" data-nav>
      ${head(team.id, start + 1, team.line1, team.line2)}
        <ul class="people">${team.members.map((m) => `
          <li class="person rv">
            <h3>${esc(m.name)}</h3>
            <p class="label">CO-FOUNDER · ${esc(m.role)}</p>
            <blockquote><p>«${esc(m.mantra)}»</p></blockquote>
            ${chips(m.skills)}
          </li>`).join('')}
        </ul>
      </div>
    </section>
    <section class="sec reveal-group" id="${faq.id}" aria-labelledby="${faq.id}-t" data-nav>
      ${head(faq.id, start + 2, faq.line1, faq.line2)}
        <div class="faq">${faq.items.map((f) => `
          <div class="qa rv"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`).join('')}
        </div>
      </div>
    </section>`;
}

const navItems = [...sections.map((s) => ({ id: s.id, nav: s.nav })), ...[services, team, faq].map((s) => ({ id: s.id, nav: s.nav })), { id: contact.id, nav: contact.nav }];

export function renderPage(): string {
  return `
  <div class="progress" aria-hidden="true"></div>
  <header class="top">
    <a class="logo" href="#top" aria-label="${meta.brand}, torna in cima">${meta.brand}</a>
    <a class="btn" href="#${contact.id}">${meta.contactLabel}</a>
  </header>
  <nav class="side" aria-label="Sezioni">
    <ol>${navItems.map((n) => `<li><a href="#${n.id}" data-for="${n.id}"><span>${esc(n.nav)}</span><i aria-hidden="true"></i></a></li>`).join('')}</ol>
  </nav>
  <main id="contenuto" tabindex="-1">
    <section class="hero" id="top" data-nav>
      <h1 class="rv"><span>${meta.heroTop}</span><span>${meta.heroBottom}</span></h1>
      <p class="tagline">${meta.tagline.replace('. ', '.<br>')}</p>
      <a class="to3d" href="${meta.to3d.href}">${meta.to3d.label} &rarr;</a>
    </section>
    ${sections.map(renderSection).join('')}
    ${renderExtra(sections.length + 1)}
    <section class="sec end reveal-group" id="${contact.id}" aria-labelledby="ready" data-nav>
      <div class="sec-in">
        <h2 id="ready" class="ready rv">${contact.title}</h2>
        <p class="rv"><a class="mail" href="mailto:${contact.email}">${contact.email}</a></p>
        <ul class="socials rv">${contact.socials.map((s) => `<li><a href="${s.href}" target="_blank" rel="noopener">${s.label}</a></li>`).join('')}</ul>
        <p class="label legal rv">${esc(contact.legal)} — <a href="${contact.privacy.href}">${contact.privacy.label}</a></p>
      </div>
    </section>
    <a class="up" href="#top" aria-label="${meta.backToTop}">
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 20V5M5 11l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>
  </a>
  </main>`;
}
