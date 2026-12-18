# Dexin: sito immersivo 3D

Sito di Dexin, agenzia di UXE e comunicazione. È la scrivania dell'ufficio ricostruita in 3D con Three.js:
oggetti cliccabili, zone tematiche, il minigioco beer pong e 6 collezionabili.
Riferimento visivo: la foto IMG_6041 (`riferimenti/img/6041-2400.jpg`, fuori da `public/`: non va online), con stessa inquadratura 3:2, parete bianca, poster e mobile bianco.
Riferimento per la costruzione e l'animazione degli oggetti: pradiplabs.dev (forme procedurali, ingresso da sinistra a destra).

## Regole (valgono per tutti gli agent)
- **Niente foto nel sito.** Tutto è disegnato nel codice: geometrie procedurali e texture su canvas.
  Le foto servono solo come riferimento per modellare.
- **Niente loghi di marchi registrati.**
- Testi per l'utente **in italiano**.
- **Prima analisi e piano, poi codice.** Pochi checkpoint, niente lavoro sprecato.
- **Commit solo quando l'utente lo chiede.** I messaggi di commit sono in italiano e descrivono cosa cambia a vista.
- Si lavora **un oggetto alla volta**, confrontandolo con la foto.
- **Divano, personaggi e alieno: non toccarli** finché l'utente non decide.
- Budget: JavaScript ~200 KB gzip per il file principale (alzato da 180 il 18/12, scelta dell'utente; oggi 199,3 KB), ~3 ms per fotogramma. Non aggiungere dipendenze pesanti
  (es. RectAreaLight costa 240 KB: si usa uno SpotLight molto sfumato).

## Stack e comandi
Vite + TypeScript + Three.js 0.187, pagine multiple: `index.html` è il sito 3D, `classico.html` la vista standard.
```bash
npm run dev      # http://localhost:5173 (in Claude Desktop: preview "dexin" da .claude/launch.json)
npm run build    # tsc --noEmit + build in dist/
```

## Dove sta cosa
| File | Contenuto |
| --- | --- |
| `src/three/scene.ts` | Luci, parete, mobile, zona Gioco & contatti (semaforo, bicchieri, pizza, lavagna, quaderno), texture disegnate |
| `src/three/devices.ts` | MacBook e iPad con gli schermi Dexin (aprono i contatti) |
| `src/three/props.ts` | Poster, visori, vinile, divano con i personaggi, omino, libri, alieno |
| `src/three/music.ts` | Lettore musicale dell'iPad: brani generati con WebAudio |
| `src/three/zones.ts` | Zone (inquadrature della camera) e appartenenza degli oggetti |
| `src/three/content.ts` | Testi dei pannelli e quiz (**segnaposto da sostituire**); si scarica a parte |
| `src/three/collezione.ts` | Elenco dei 6 collezionabili con indizi (serve all'avvio) |
| `src/three/panels.ts` | HTML dei pannelli laterali e quiz, scaricato a parte a fine ingresso o al primo clic |
| `src/three/game.ts` | Beer pong sul mobile |
| `src/three/boot.ts` | Avvio: lascia disegnare il loader, poi scarica `main.ts` (senza, lo schermo restava nero) |
| `src/three/main.ts` | Camera, render solo su richiesta, interazioni, ombre di contatto (`CONTACT`), modalità visore |
| `src/three/intro.ts` | Ingresso animato degli oggetti |
| `src/three/post.ts` | Occlusione ambientale (GTAO a mezza risoluzione) e grade |

## Verifica (strumenti di sviluppo)
In sviluppo esiste `window.__d3`. I comandi principali:
- `advance(s)` avanza la simulazione; `render()`, `renderMs()`, `info()` servono per render e prestazioni.
- `cam(pos, look, fov)` posiziona la camera; `goZone`, `activate`, `replayIntro()` navigano la scena.
- `obj(name)` restituisce un oggetto della scena.
- `project(px, py, 'floor'|'wall'|'front')` converte un pixel della foto in un punto 3D.
- `snap(name)` fa una cattura e la invia a un ricevitore locale su 127.0.0.1:5199.
- `game.keyboardThrow` lancia un tiro nel beer pong.

Per confrontare con la foto: finestra 1200×800, cattura, poi la foto scalata a 1200×800 affiancata con `ffmpeg ... hstack`.
Il beer pong deve restare vincibile 6/6 con i tiri
`[[0.12,0],[0.356,-1.41],[0.356,1.41],[0.593,-2.83],[0.593,0],[0.593,2.83]]`.

## Stato
Fatto: pizza e biglietto, poster, MacBook e iPad (la mano verde è stata eliminata), bicchieri, visori, lavagna, quaderno, libri, lenti, mobile e sfondo.

Da fare:
1. ~~Mano verde~~: eliminata il 2/12.
2. **Camera iniziale:** ritarare la schermata iniziale sulla foto (oggi è più frontale e larga). Sposta tutte le zone: va fatto con cautela.
3. **Testi veri:** team e case study in `content.ts`.
4. **Pubblicazione online:** per condividere il sito.
5. Divano, personaggi e alieno: in attesa della decisione dell'utente.

## Lavoro in parallelo tra agent
Due agent non devono modificare lo stesso file insieme. Divisione consigliata:
- **Oggetti 3D:** `props.ts` / `scene.ts`, un agent alla volta.
- **Camera e zone:** `zones.ts`, `main.ts`.
- **Contenuti:** `content.ts`.
- **Pubblicazione:** configurazione e deploy, senza toccare `src/three`.
