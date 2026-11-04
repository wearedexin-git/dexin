# Prompt per le transizioni video — Dexin

Ogni transizione parte dallo **scaffale intero (hub)** e arriva a una **zona**.
Il ritorno zona → hub **non si genera**: si inverte la stessa clip in DaVinci Resolve, così è identico al pixel.

I prompt sono in inglese perché i modelli rendono meglio. Le spiegazioni sono in italiano.

---

## 1. Impostazioni (uguali per tutte le clip)

| | Kling 3.0 | Veo 3.1 (Flow) | Runway Gen-4.5 |
|---|---|---|---|
| Modalità | Image to Video → **Start & End frame** | **Frames to Video** | Image to Video con **keyframe primo/ultimo** |
| Qualità | Professional / Master | Quality (non Fast) | Standard |
| Durata | 5 s (la più corta) | la più corta disponibile | 5 s |
| Formato | 16:9 | 16:9 | 16:9 |
| Altro | "Relevance/CFG" alto, creatività bassa | audio: ignoratelo, lo tolgo io | — |

I frame in `frames/` sono già **1920×1080 (16:9)**: il tool non deve ritagliare niente.

---

## 2. Regole d'oro

1. **Solo la camera si muove.** Nessun oggetto deve animarsi, spostarsi o apparire.
2. **Un movimento solo e semplice**: avanzare (push-in), al massimo con una leggera curva.
3. **Generate 3–4 varianti** per transizione e tenete la migliore.
4. Clip lenta? Va benissimo: la accorcio io a 1,5–2,5 s con accelerazione e decelerazione.

### Negative prompt (dove il tool lo prevede)
```
morphing, warping, melting objects, distorted or changing text, extra objects, missing objects,
objects moving, people, hands, flicker, camera shake, handheld, fast motion, zoom blur,
cartoon, illustration, low quality, color shift
```

---

## 3. I prompt

Struttura comune: **movimento di camera → destinazione → scena statica → qualità**.

### 05 · Hub → Gioco & contatti
- Primo frame: `frames/00_hub_6041.jpg`
- Ultimo frame: `frames/05_gioco_6065.jpg`

```
Slow, smooth cinematic dolly push-in from a wide shot of a white office sideboard towards its
left end, gently lowering to tabletop height. The camera ends on a close view of a yellow toy
traffic light, a stack of red plastic cups, blue cups lying on their side with orange ping pong
balls, and a white pizza box with a handwritten note. Completely static scene: nothing moves
except the camera. All posters, printed labels and handwritten text stay sharp and unchanged.
Soft natural office daylight, photorealistic, crisp focus, steady motion, no shake.
```

### 01 · Hub → Poster
- Primo frame: `frames/00_hub_6041.jpg`
- Ultimo frame: `frames/01_poster_6036.jpg` *(da esportare: serve il disco "Alessia")*

```
Slow, smooth cinematic dolly push-in with a slight arc to the right, rising gently towards the
upper right of a white office wall. The camera ends on a closer, more frontal view of a framed
"MACCHIATO 1980" coffee poster, a green inflatable alien and a stack of colorful books on the
sideboard. Completely static scene: nothing moves except the camera. The poster typography and
book titles stay sharp and unchanged. Soft natural office daylight, photorealistic, crisp focus,
steady motion, no shake.
```

### 02 · Hub → Team & metodo
- Primo frame: `frames/00_hub_6041.jpg`
- Ultimo frame: `frames/02_team_6048.jpg` *(da esportare)*

```
Slow, smooth cinematic dolly push-in towards the right end of a white office sideboard, lowering
to tabletop height. The camera ends on a close view of an orange toy sofa with the word
"FRIENDS" and three small figurines, a small red figure, and a tall stack of design books.
Completely static scene: nothing moves except the camera. Book spines and the FRIENDS label stay
sharp, legible and unchanged. Soft natural office daylight, photorealistic, crisp focus, steady
motion, no shake.
```

### 03 · Hub → Tech
- Primo frame: `frames/00_hub_6041.jpg`
- Ultimo frame: `frames/03_tech_6056.jpg` *(da esportare)*

```
Slow, smooth cinematic dolly push-in straight towards the center of a white office sideboard,
lowering slightly to tabletop height. The camera ends on a close view of a white VR headset,
a green 3D-printed hand on a white stand and a black vinyl-record coaster. Completely static
scene: nothing moves except the camera. Reflections on the headset visor stay natural.
Soft natural office daylight, photorealistic, crisp focus, steady motion, no shake.
```

### 04 · Hub → Agenda
- Primo frame: `frames/00_hub_6041.jpg`
- Ultimo frame: `frames/04_agenda_6060.jpg` *(da esportare)*

```
Slow, smooth cinematic dolly push-in towards the center-left of a white office sideboard,
lowering slightly. The camera ends on a close view of a wooden-framed weekly whiteboard with
handwriting, a dark blue notebook lying in front of it and a yellow toy traffic light on the
left. Completely static scene: nothing moves except the camera. The handwriting and the notebook
cover text stay sharp and unchanged. Soft natural office daylight, photorealistic, crisp focus,
steady motion, no shake.
```

---

## 4. Come scegliere la variante migliore

Guardate la clip **a velocità piena e poi fotogramma per fotogramma**:

- [ ] I testi (poster, libri, "FRIENDS", "STO IN CALL", quaderno) non si deformano
- [ ] Nessun oggetto compare, sparisce o si muove
- [ ] Il movimento è continuo, senza scatti né tremolii
- [ ] L'ultimo fotogramma è praticamente identico all'ultimo frame caricato
- [ ] Luce e colori restano costanti

Se tutte le varianti deformano lo stesso dettaglio, si può correggere in After Effects o con Runway Aleph.
Non serve rigenerare all'infinito.

## 5. Consegna

Mandatemi le clip così come escono dal tool, con nomi tipo `05_hub-to-gioco_kling_v2.mp4`.
Inversione, taglio, compressione e collegamento al sito li faccio io.

> Nota: per usare i video passerò il sito da 3:2 a 16:9, il formato delle clip.
> In verticale da telefono serviranno versioni dedicate: le prepariamo dopo aver scelto il tool.
