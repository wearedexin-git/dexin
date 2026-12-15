// Costruisce l'HTML della vista standard come testo. Nessun codice del browser qui dentro:
// lo usano sia il sito (main.ts) sia il build (vite.config.ts) per scrivere il testo già nella pagina.
import { meta, sections, contact, type Section } from './content';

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

const navItems = [...sections.map((s) => ({ id: s.id, nav: s.nav })), { id: contact.id, nav: contact.nav }];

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
