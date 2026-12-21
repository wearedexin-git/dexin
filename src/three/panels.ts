// 18/12: testi e contenuto dei pannelli laterali (collezione, biglietto, testi degli oggetti, quiz, regole e fine del
// beer pong, contatti su telefono). Non servono all'avvio: questo file e content.ts si scaricano a parte, a fine
// ingresso quando il browser è libero, o subito al primo clic che apre un pannello. Aspetto e comportamento invariati.
import { collectibles } from './collezione';
import { INFO, METODO, PRIZE, QUIZ, RECIPES, TEAM } from './content';
import type { BestScore } from './game';
import './recipe.css';

const tagged = (tag: string, title: string, body: string) => `<p class="tag">${tag}</p><h2>${title}</h2><p>${body}</p>`;

/** pannello ✦ con cosa hai trovato e un indizio per ciò che manca; a 6/6 riapre il biglietto */
export function eggs(found: Set<string>) {
  const done = found.size === collectibles.length;
  return `<p class="tag">Collezione</p><h2>${found.size} su ${collectibles.length}</h2>
    <div class="eggs-bar" aria-hidden="true">${collectibles.map((_, i) => `<span class="${i < found.size ? 'is-found' : ''}"></span>`).join('')}</div>
    <ul class="eggs">${collectibles.map((c) => found.has(c.id)
      ? `<li class="is-found"><span aria-hidden="true">✦</span> ${c.name}</li>`
      : `<li><span aria-hidden="true">✧</span> <span class="clue"><span class="sr">Da trovare. Indizio: </span>${c.clue}</span></li>`).join('')}</ul>
    ${done
      ? '<div class="row"><button class="cta" id="prize-btn">Rileggi il biglietto</button></div>'
      : `<p class="muted">Trovali tutti e ${collectibles.length}: il team ha lasciato una sorpresa. È solo un gioco, il resto del sito si vede comunque.</p>`}`;
}

export function prize(mail: string) {
  const subject = encodeURIComponent(`Parola d'ordine: ${PRIZE.code}`);
  return `<p class="tag">${PRIZE.tag}</p><div class="prize"><h2>${PRIZE.title}</h2>${PRIZE.body}
    <p class="prize-code">${PRIZE.code}</p><p class="prize-sign">${PRIZE.sign}</p></div>
    <div class="row"><a class="cta" href="mailto:${mail}?subject=${subject}">Prenota il caffè</a><button class="pill dark" data-close>Chiudi</button></div>`;
}

/** testo di un oggetto (poster, personaggi, visore…); undefined se l'oggetto non ha un testo */
export function info(id: string) {
  if (RECIPES[id]) return recipe(id);
  if (TEAM[id]) return member(id);
  const i = INFO[id];
  return i && tagged(i.tag, i.title, i.body);
}

/** 21/12: scheda-ricetta dei poster (role="list": con list-style:none Safari/VoiceOver altrimenti non annuncia gli elenchi): testata coi colori del poster, ingredienti, preparazione, dove si serve e invito a scriverci */
function recipe(id: string) {
  const r = RECIPES[id];
  return `<p class="tag">${r.tag}</p>
    <div class="recipe recipe--${r.theme}">
      <header class="recipe-head"><h2>${r.title}</h2><p class="recipe-lead">${r.lead}</p></header>
      <p class="recipe-intro">${r.intro}</p>
      <h3>Ingredienti</h3>
      <ul class="recipe-ing" role="list">${r.ingredients.map(([k, v]) => `<li><strong>${k}</strong><span>${v}</span></li>`).join('')}</ul>
      <h3>Preparazione</h3>
      <ol class="recipe-steps" role="list">${r.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      <h3>Si serve in</h3>
      <ul class="recipe-serve" role="list">${r.serve.map((s) => `<li>${s}</li>`).join('')}</ul>
      <div class="recipe-cta"><p id="recipe-cta-line">${r.cta.line}</p><button class="cta" data-act="contact" aria-describedby="recipe-cta-line">${r.cta.label} <span aria-hidden="true">→</span></button></div>
    </div>`;
}

/** 21/12: scheda personaggio del team: iniziali al posto della foto, ruolo, mantra, abilità e il resto del team */
function member(id: string) {
  const m = TEAM[id];
  const others = Object.entries(TEAM).filter(([k]) => k !== id);
  return `<p class="tag">Team · Co-founder</p>
    <div class="recipe member member--${m.theme}">
      <header class="recipe-head member-head">
        <span class="member-avatar" aria-hidden="true">${m.initials}</span>
        <div><h2 tabindex="-1">${m.name}</h2><p class="member-role">${m.role}</p></div>
      </header>
      <h3>Mantra</h3>
      <blockquote class="member-mantra"><p>${m.mantra}</p></blockquote>
      <h3>Abilità</h3>
      <ul class="recipe-serve member-skills" role="list">${m.skills.map((s) => `<li>${s}</li>`).join('')}</ul>
      <h3>Il resto del team</h3>
      <div class="member-others">${others.map(([k, o]) => `<button class="member-other member--${o.theme}" data-act="${k}">
        <span class="member-avatar" aria-hidden="true">${o.initials}</span><span><strong>${o.name}</strong><span>${o.role}</span></span></button>`).join('')}</div>
      <div class="recipe-cta"><p id="recipe-cta-line">Ti piace la squadra?</p><button class="cta" data-act="contact" aria-describedby="recipe-cta-line">Lavoriamo insieme <span aria-hidden="true">→</span></button></div>
    </div>`;
}

export const metodo = () => `${tagged(METODO.tag, METODO.title, METODO.body)}
  <div class="row"><button class="cta" data-act="quiz">Fai il quiz (5 domande)</button></div>`;

export function contact(mail: string) {
  return `
    <p class="tag">Contatti</p>
    <h2>Parliamo del tuo progetto.</h2>
    <p>Scrivici a <a href="mailto:${mail}">${mail}</a>, oppure usa il modulo: si apre la tua posta con il messaggio già pronto.</p>
    <form class="form" id="contact">
      <label>Nome <input name="name" autocomplete="name" required></label>
      <label>Di cosa hai bisogno? <textarea name="msg" rows="3" required></textarea></label>
      <button class="cta">Scrivi la mail</button>
    </form>`;
}

/** schermata con le regole del beer pong: si apre all'inizio di ogni partita e dal pulsante "Regole" */
export function rules(touch: boolean) {
  const drag = touch ? 'il dito' : 'il mouse';
  return `<p class="tag">Beer pong</p><h2>Come si gioca</h2>
    <ol class="rules">
      <li><strong>Tira indietro</strong>: tieni premuto e trascina ${drag} verso il basso, come una fionda. Più trascini, più la pallina va lontano.</li>
      <li><strong>Mira</strong>: sposta ${drag} a destra o a sinistra per cambiare direzione. I puntini bianchi ti mostrano l'inizio del tiro.</li>
      <li><strong>Lascia</strong> e la pallina parte.</li>
    </ol>
    <p><strong>Obiettivo:</strong> mandare una pallina in tutti e 6 i bicchieri. Hai 10 palline. Vale anche il rimbalzo sul tavolo, e se colpisci il bordo la pallina può ancora entrare.</p>
    ${touch ? '' : '<p class="small">Da tastiera: frecce su e giù per la forza, destra e sinistra per la direzione, Invio o Spazio per tirare.</p>'}
    <div class="row"><button class="cta" data-act="play">Gioca</button></div>`;
}

/** fine partita: record salvato sul dispositivo (meglio vincere, poi meno palline o più bicchieri) */
export function gameEnd(win: boolean, hits: number, used: number, best: BestScore | null | undefined, isRecord: boolean) {
  const rec = isRecord ? '<strong>Nuovo record!</strong>'
    : best ? (best.win ? `Il tuo record: sei bicchieri con ${best.balls} palline.` : `Il tuo record: ${best.hits} bicchieri su 6.`) : '';
  return win
    ? `<p class="tag">Beer pong</p><h2>Tutti dentro.</h2><p>Sei bicchieri con ${used} palline. ${rec}</p><p>Con questa mira, parliamo del tuo progetto?</p>
       <div class="row"><button class="cta" data-act="contact">Parliamo</button><button class="pill dark" data-act="retry">Rigioca</button><button class="pill dark" data-act="exit">Torna alla zona</button></div>`
    : `<p class="tag">Beer pong</p><h2>Palline finite.</h2><p>${hits} bicchieri su 6. ${rec}</p><p>Ancora uno? O intanto parliamo del tuo progetto: la mira si allena, le idee pure.</p>
       <div class="row"><button class="cta" data-act="retry">Riprova</button><button class="pill dark" data-act="contact">Parliamo</button><button class="pill dark" data-act="exit">Torna alla zona</button></div>`;
}

/* Quiz UX. 18/12: a ogni partita domande e risposte in ordine diverso; dopo ogni risposta una riga spiega perché è giusta */

export interface QuizCtx { openSheet: (html: string) => void; sheetBody: HTMLElement; collect: (id: string) => void }
type Quiz = { q: string; a: string[]; ok: number; why: string }[];
function shuffle<T>(arr: readonly T[]) {
  const r = [...arr];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
function newQuiz(): Quiz {
  return shuffle(QUIZ).map((q) => {
    const order = shuffle(q.a.map((_, i) => i));
    return { q: q.q, a: order.map((i) => q.a[i]), ok: order.indexOf(q.ok), why: q.why };
  });
}
export function quiz(ctx: QuizCtx, step = 0, score = 0, set: Quiz = newQuiz()) {
  const { openSheet, sheetBody, collect } = ctx;
  if (step === set.length) {
    const passed = score >= 4;
    if (passed) collect('quiz');
    openSheet(`<p class="tag">Quiz UX</p><h2>${score} su ${set.length}</h2>
      <p>${passed ? 'Mente UX certificata. Il metodo lo conosci già: immagina cosa possiamo fare insieme.' : 'Niente male, ma i libri sulla scrivania aspettano. Riprova?'}</p>
      <div class="row">${passed ? '' : '<button class="cta" data-act="quiz">Riprova</button>'}<button class="pill dark" data-close>Chiudi</button></div>`);
    return;
  }
  const q = set[step];
  openSheet(`<p class="tag">Quiz UX · ${step + 1}/${set.length}</p><h2>${q.q}</h2>
    <div class="answers">${q.a.map((a, i) => `<button class="answer" data-i="${i}">${a}</button>`).join('')}</div>
    <div class="quiz-why" hidden><p id="quiz-why-text"></p><div class="row"><button class="cta" id="quiz-next" aria-describedby="quiz-why-text">${step + 1 < set.length ? 'Avanti' : 'Vedi il risultato'}</button></div></div>`);
  sheetBody.querySelectorAll<HTMLButtonElement>('.answer').forEach((b) => b.addEventListener('click', () => {
    const ok = Number(b.dataset.i) === q.ok;
    b.classList.add(ok ? 'is-ok' : 'is-ko');
    if (!ok) b.insertAdjacentHTML('beforeend', '<span class="answer-mark"><span aria-hidden="true">✗</span> sbagliata</span>');
    const right = sheetBody.querySelector<HTMLElement>(`.answer[data-i="${q.ok}"]`)!;
    right.classList.add('is-ok');
    // 18/12: giusta e sbagliata non solo a colori: segno e parola, per chi non distingue verde e rosso
    right.insertAdjacentHTML('beforeend', '<span class="answer-mark"><span aria-hidden="true">✓</span> giusta</span>');
    sheetBody.querySelectorAll<HTMLButtonElement>('.answer').forEach((x) => (x.disabled = true));
    const why = sheetBody.querySelector<HTMLElement>('.quiz-why')!;
    why.querySelector('p')!.innerHTML = `<strong>${ok ? 'Giusto.' : 'Non proprio.'}</strong> ${q.why}`;
    why.hidden = false;
    const next = document.getElementById('quiz-next')!;
    next.addEventListener('click', () => quiz(ctx, step + 1, score + (ok ? 1 : 0), set));
    next.focus();
  }));
}

/* 18/12: dopo «Scrivici». Il programma di posta si apre solo se è configurato sul dispositivo: per chi usa la posta
   dal browser ci sono Gmail e Outlook con la mail già pronta, oppure si copiano indirizzo e messaggio. */
export function mailHelp(ctx: Pick<QuizCtx, 'openSheet' | 'sheetBody'>, to: string, subject: string, body: string) {
  const q = (s: string) => encodeURIComponent(s);
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  ctx.openSheet(`<p class="tag">Contatti</p><h2>La tua mail è pronta.</h2>
    <p>Se si è aperto il tuo programma di posta, premi Invia lì. Se non si è aperto nulla, scegli qui sotto.</p>
    <div class="row mail-help">
      <a class="cta" href="https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${q(subject)}&body=${q(body)}" target="_blank" rel="noopener">Apri in Gmail</a>
      <a class="cta" href="https://outlook.live.com/mail/0/deeplink/compose?to=${to}&subject=${q(subject)}&body=${q(body)}" target="_blank" rel="noopener">Apri in Outlook</a>
    </div>
    <p>Oppure copia e incolla dove preferisci:</p>
    <div class="row"><button class="pill dark" data-copy="${esc(to)}">Copia l'indirizzo</button><button class="pill dark" data-copy="${esc(`${subject}\n\n${body}`)}">Copia il messaggio</button></div>
    <p aria-live="polite"></p>`);
  const out = ctx.sheetBody.querySelector<HTMLElement>('[aria-live]')!;
  ctx.sheetBody.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => b.addEventListener('click', () => {
    const text = b.dataset.copy!, what = b.textContent!.replace('Copia ', '');
    // se il browser non permette di copiare, il testo compare già selezionato: basta ⌘C / Ctrl+C (o tieni premuto sul telefono)
    const fail = () => {
      out.innerHTML = `Copia tu ${what}: è già selezionato qui sotto.<textarea class="mail-copy" readonly rows="${Math.min(6, text.split('\n').length + 1)}"></textarea>`;
      const t = out.querySelector('textarea')!; t.value = text; t.focus(); t.select();
    };
    const ok = () => { out.textContent = `Fatto: ${what} è copiato. Ora puoi incollarlo.`; };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, fail); else fail();
  }));
}
