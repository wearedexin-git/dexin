// Collezionabili: l'elenco serve già all'avvio (contatore ✦ e messaggi «Trovato»), quindi sta qui e non in content.ts,
// che si scarica solo all'apertura di un pannello. Testi da rivedere come quelli di content.ts.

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
