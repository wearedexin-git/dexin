// 21/12 Natale: la piantina diventa un alberello che apre il gioco Merry UX-mas in una nuova scheda.
// La pianta originale non è stata toccata (desk.ts): albero.ts toglie solo le foglie dal vaso e ci mette l'albero
// (si scarica a parte, solo durante le feste, per non appesantire il file principale).
// Per tornare alla piantina: basta che passi la data `fino` (succede da solo), oppure mettere `attivo: false`.
// Per provare in sviluppo: ?natale=1 lo accende, ?natale=0 lo spegne.
export const NATALE = {
  attivo: true,
  fino: new Date('2027-01-07T00:00:00+01:00'), // dopo l'Epifania torna la piantina
  url: 'https://merryuxmas.wearedexin.com',
  etichetta: 'Gioca a Merry UX-mas',
};

export function isNatale() {
  const q = new URLSearchParams(location.search).get('natale');
  if (q === '1') return true;
  if (q === '0') return false;
  return NATALE.attivo && Date.now() < NATALE.fino.getTime();
}

/** apre il gioco in una nuova scheda */
export const openNatale = () => window.open(NATALE.url, '_blank', 'noopener');
