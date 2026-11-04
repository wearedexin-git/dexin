# Dexin — prototipo sito immersivo

Prototipo verticale: hub (lo scaffale), due zone (team & metodo con video vero, gioco & contatti), il minigioco beer pong e il contatore degli easter egg.
Analisi completa: https://claude.ai/code/artifact/28de24a4-59ef-4ad1-a03a-c51ca4515bac

## Avvio

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # build di produzione in dist/
npm run preview    # serve dist/ su http://localhost:4173
```

## Struttura

| File | Cosa contiene |
| --- | --- |
| `src/scenes.ts` | Mappa della scena: stazioni, hotspot (coordinate in % sulla foto), collezionabili |
| `src/main.ts` | Layout "cover" con pan in verticale, transizioni, hotspot, menu, pannelli, collezionabili |
| `src/games/beerpong.ts` | Minigioco in Canvas 2D, caricato solo al primo click |
| `src/styles.css` | Stili (token su `:root`) |
| `public/img/` | Foto esportate dai RAW: `<scatto>-1200/2400.avif|jpg` |

## Aggiungere una zona

1. Esporta lo scatto (AVIF + JPEG, 1200 e 2400 px):
   `sips -s format jpeg -Z 2400 IMG_xxxx.CR2 --out public/img/xxxx-2400.jpg && avifenc -q 60 public/img/xxxx-2400.jpg public/img/xxxx-2400.avif`
2. Aggiungi la stazione in `src/scenes.ts` con `parent: 'hub'` ed `enterFrom` (punto dell'hub verso cui zoomare).
3. Aggiungi nell'hub un hotspot `kind: 'goto'` verso la nuova stazione.

## Transizioni video

La zona **Team & metodo** usa già una clip vera (`public/video/hub-to-team.*` e il suo inverso `team-to-hub.*`).
La zona **Gioco & contatti** usa ancora lo zoom segnaposto.

Per collegare una nuova clip (`clip.mp4` generata dal tool AI):

```bash
# 1. taglia la parte in movimento (es. 0–5.6 s) e accelera a ~2.5 s, senza audio
ffmpeg -i clip.mp4 -an -vf "trim=0:5.6,setpts=(PTS-STARTPTS)/2.2,fps=30" -t 2.55 -c:v prores_ks in.mov
ffmpeg -i in.mov -vf reverse -c:v prores_ks out.mov
# 2. codifica per il web: AV1 (Chrome, Firefox) + H.264 (Safari)
ffmpeg -i in.mov -c:v libsvtav1 -crf 34 -pix_fmt yuv420p10le -g 15 public/video/hub-to-X.webm
ffmpeg -i in.mov -c:v libx264 -crf 22 -pix_fmt yuv420p -g 15 -movflags +faststart public/video/hub-to-X.mp4
# 3. l'ultimo frame diventa la foto della zona
ffmpeg -sseof -0.04 -i in.mov -frames:v 1 -update 1 public/img/X-1200.jpg
```

Poi in `src/scenes.ts`: `video: { in: 'hub-to-X', out: 'X-to-hub' }`.

## Numeri del prototipo (build di produzione, in locale)

- JS 5,4 KB + CSS 2,6 KB (gzip); beer pong 2,6 KB caricato su richiesta
- Pagina iniziale ~200 KB inclusa la zona precaricata (foto AVIF 107 KB + 85 KB)
- FCP/LCP ~380 ms in locale: da verificare su dispositivi reali e rete 4G

## Note

- Il modulo contatti non invia nulla (prototipo).
- I collezionabili sono salvati solo nel browser del visitatore (localStorage).

## Sito 3D in tempo reale (`/`, pagina principale)

Tutto lo scaffale ricostruito in 3D stilizzato con Three.js: niente video né modelli da scaricare,
ogni oggetto è fatto di forme semplici e le scritte sono texture disegnate nel codice.
La vecchia versione con i video resta su `/video.html` come archivio.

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

Numeri: ~153 KB di JavaScript (gzip, Three.js incluso) + ~90 KB di texture fotografiche, ~1,4 ms per fotogramma su Mac.

### Allineamento alla foto
La vista d'insieme usa la stessa camera della foto IMG_6041 (calibrata sui bordi del mobile: obiettivo reale, ~38° in verticale a 16:9).
Le posizioni degli oggetti sono state ricavate proiettando sulla scena il punto d'appoggio di ogni oggetto nella foto.
Strumenti di calibrazione (solo in sviluppo, da console): `__d3.ref(0.5)` sovrappone la foto, `__d3.project(x, y)` converte un pixel
della foto in un punto sul piano del mobile, `__d3.obj('nome')` restituisce un oggetto da spostare.
Texture dalle foto in `public/tex/`: poster raddrizzati (IMG_6041) e lenti del semaforo (IMG_6065).
In sviluppo `window.__d3` permette di avanzare la simulazione, cambiare zona e misurare il rendering dai test.
