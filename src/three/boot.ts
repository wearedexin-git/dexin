// 18/12 avvio: prima il browser disegna il loader (nero e scritta), poi scarica e costruisce la scena.
// Prima la costruzione (qualche secondo sul telefono) partiva prima del primo disegno e lo schermo restava nero, senza scritta.
// Il download parte subito dopo il primo disegno, mentre il loader è già visibile.
const start = () => import('./main');
requestAnimationFrame(() => setTimeout(start, 0));
