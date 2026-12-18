// 18/12: testi e contenuto dei pannelli laterali (collezione, biglietto, testi degli oggetti, quiz, regole e fine del
// beer pong, contatti su telefono). Non servono all'avvio: questo file e content.ts si scaricano a parte, a fine
// ingresso quando il browser è libero, o subito al primo clic che apre un pannello. Aspetto e comportamento invariati.
import { collectibles } from './collezione';
import { INFO, METODO, PRIZE, QUIZ } from './content';
import type { BestScore } from './game';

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
  const i = INFO[id];
  return i && tagged(i.tag, i.title, i.body);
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
    ${touch ? '' : '<p class="small">Da tastiera: Invio o Spazio per un tiro dritto.</p>'}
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
    <div class="quiz-why" hidden><p aria-live="polite"></p><div class="row"><button class="cta" id="quiz-next">${step + 1 < set.length ? 'Avanti' : 'Vedi il risultato'}</button></div></div>`);
  sheetBody.querySelectorAll<HTMLButtonElement>('.answer').forEach((b) => b.addEventListener('click', () => {
    const ok = Number(b.dataset.i) === q.ok;
    b.classList.add(ok ? 'is-ok' : 'is-ko');
    sheetBody.querySelector<HTMLElement>(`.answer[data-i="${q.ok}"]`)!.classList.add('is-ok');
    sheetBody.querySelectorAll<HTMLButtonElement>('.answer').forEach((x) => (x.disabled = true));
    const why = sheetBody.querySelector<HTMLElement>('.quiz-why')!;
    why.querySelector('p')!.innerHTML = `<strong>${ok ? 'Giusto.' : 'Non proprio.'}</strong> ${q.why}`;
    why.hidden = false;
    const next = document.getElementById('quiz-next')!;
    next.addEventListener('click', () => quiz(ctx, step + 1, score + (ok ? 1 : 0), set));
    next.focus();
  }));
}
