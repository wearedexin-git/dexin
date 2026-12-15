# Dexin — prototipo sito immersivo

Sito immersivo: la scrivania di Dexin ricostruita in 3D, con zone tematiche (team & metodo, gioco & contatti, processo, tech, case study), il minigioco beer pong e i collezionabili.
Analisi completa: https://claude.ai/code/artifact/28de24a4-59ef-4ad1-a03a-c51ca4515bac

## Avvio

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # build di produzione in dist/
npm run preview    # serve dist/ su http://localhost:4173
```

## Sito 3D in tempo reale (`/`, pagina principale)

Tutta la scrivania ricostruita in 3D stilizzato con Three.js: niente video né modelli da scaricare,
ogni oggetto è fatto di forme semplici e le scritte sono texture disegnate nel codice.

| File | Cosa contiene |
| --- | --- |
| `src/three/scene.ts` | Struttura, luci e zona Gioco & contatti (semaforo, bicchieri, pizza, lavagna, quaderno) |
| `src/three/props.ts` | Poster, mano verde, visore, vinile, divano con i personaggi, omino, libri, alieno |
| `src/three/zones.ts` | Le zone (inquadrature della camera), le etichette e a quale zona appartiene ogni oggetto |
| `src/three/content.ts` | Testi dei pannelli, collezionabili e quiz UX (**segnaposto da sostituire**) |
| `src/three/game.ts` | Beer pong giocato sul mobile |
| `src/three/main.ts` | Camera, disegno solo quando qualcosa si muove, interazioni, animazioni, modalità visore |

Zone: Gioco & contatti · Processo · Tech & XR · Team & metodo · Case study (si arriva anche dal Menu e da `#nomezona` nell'indirizzo).
Collezionabili (6): alieno, omino rosso, mano verde, luce verde, beer pong vinto, quiz UX superato.

Numeri: ~167 KB di JavaScript (gzip, Three.js incluso), nessuna texture fotografica: poster, scatola della pizza e lenti sono disegnati nel codice. ~3 ms per fotogramma su Mac con occlusione ambientale.

### Direzione visiva
Riferimento visivo: la foto dell'ufficio IMG_6041 ("0_start"), cioè parete bianca, poster appesi, mobile bianco, stessa inquadratura 3:2.
Riferimento per costruzione e animazione degli oggetti: pradiplabs.dev (forme procedurali, materiali puliti, ingresso animato).
All'apertura si vedono mobile, parete e poster; gli oggetti arrivano uno alla volta da sinistra a destra (`src/three/intro.ts`:
attesa 0,3 s, un oggetto ogni 0,11 s, 0,7 s ciascuno, discesa + rimbalzo dalla base, ombra che compare all'atterraggio).
Niente etichette né testi sulla scena; i clic si attivano a ingresso finito. Occlusione ambientale in `src/three/post.ts` (solo desktop).
Le posizioni degli oggetti vengono dalla calibrazione sulla foto (strumenti `__d3.ref/project/obj` in sviluppo,
`__d3.replayIntro()` rilancia l'ingresso).

## Pubblicazione (GitHub Pages)

Indirizzo: https://wearedexin.com/ (base `/` in `vite.config.ts`).
Il workflow `.github/workflows/deploy.yml` costruisce e pubblica a ogni push su `main`.
Una tantum su GitHub: Settings → Pages → Source: "GitHub Actions"; Custom domain: `wearedexin.com` (poi "Enforce HTTPS").
Dal pannello del dominio: i record DNS di wearedexin.com devono puntare a GitHub Pages (istruzioni nella pagina Settings → Pages).

Pagine: `index.html` (3D), `classico.html` (vista standard), `privacy.html` (informativa). In `public/`: `og.jpg` (anteprima sui social, 1200×630),
`favicon.svg`, `apple-touch-icon.png`, `robots.txt`, `sitemap.xml`.
Le foto di riferimento stanno in `riferimenti/img` (fuori da `public/`, quindi non vanno online); in sviluppo `__d3.ref()` le legge lo stesso.
