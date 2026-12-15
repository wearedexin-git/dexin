import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-900.css';
import '@fontsource/inter/latin-900-italic.css';
import '@fontsource/rethink-sans/latin-800.css';
import './classico.css';
import { renderPage } from './render';

// Al build il testo è già scritto nell'HTML (prerender): lo ricostruiamo solo se manca (es. file aperto a mano).
const app = document.getElementById('app')!;
if (!app.querySelector('main')) app.innerHTML = renderPage();

// Ingresso morbido dei blocchi
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }
  },
  { threshold: 0.15 },
);
document.querySelectorAll('.rv').forEach((el, i) => {
  (el as HTMLElement).style.setProperty('--d', `${(i % 4) * 90}ms`);
  io.observe(el);
});

// Indicatore della sezione attiva
const links = new Map<string, HTMLAnchorElement>();
document.querySelectorAll<HTMLAnchorElement>('.side a').forEach((a) => links.set(a.dataset.for!, a));
const spy = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach((a, id) => {
        const on = id === e.target.id;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }
  },
  { rootMargin: '-45% 0px -45% 0px' },
);
document.querySelectorAll('[data-nav]').forEach((el) => spy.observe(el));

// Barra di avanzamento in basso e pulsante "torna su" (nascosto sulla prima schermata)
const bar = document.querySelector<HTMLElement>('.progress');
const up = document.querySelector<HTMLElement>('.up');
const onScroll = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar?.style.setProperty('--p', String(max > 0 ? Math.min(1, scrollY / max) : 0));
  if (up) { const off = scrollY < innerHeight * 0.5; up.classList.toggle('off', off); up.tabIndex = off ? -1 : 0; up.toggleAttribute('aria-hidden', off); }
};
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();

// Il link "Salta al contenuto" porta il focus nel main
document.querySelector('.skip')!.addEventListener('click', () => {
  document.getElementById('contenuto')!.focus();
});
