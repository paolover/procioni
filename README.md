# Procioni Golosi

Gioco 3D per telefono (Android e iPhone) e computer: da soli, o in due in cooperazione su telefoni diversi.

- `web/` il gioco (three.js, nessuna compilazione)
- `web/regole.js` le regole e i numeri da cambiare: punti, secondi, probabilità
- `server/worker.js` il server condiviso (Cloudflare Workers con Durable Objects): una stanza per ogni codice di accesso

## Pubblicazione su Cloudflare
Workers e Pages → Crea → Importa un repository → scegli questo repository → Deploy.
Il gioco e il server escono insieme, allo stesso indirizzo.

## App per Google TV
`tv/` contiene l'app Android che apre il gioco a tutto schermo e lo collega al telecomando. GitHub la costruisce da solo (Actions → App per Google TV) e la mette tra le Releases.
Sulla TV si scarica da `procioni.paolo-pao71.workers.dev/tv`. Il gioco dentro l'app è quello del sito: si aggiorna senza reinstallare.

## Crediti
Panorama: Spruit Sunrise, Greg Zaal / Poly Haven (CC0). Prato: dark grass, OpenGameArt.org (CC BY 3.0), colori modificati.
Motore 3D: three.js (MIT). Caratteri: Lilita One e Nunito (OFL).


## Livelli

1. Il paese (`web/mondo.js`)
2. La città (`web/citta.js`): condomini, canale e ponti, viali con semafori
3. La metropoli (`web/citta.js`, `web/grattacielo.js`): grattacieli con ascensore e uffici, hotel, cinema, metropolitana, taxi senza pilota

Per provare direttamente un livello da soli: `/?livello=2` oppure `/?livello=3`. Tempo per livello, punti e passaggi sono in `web/regole.js`.

## Novità di gennaio 2027
- `web/metro.js`: stazione e treno della metropolitana, con orari calcolati dai secondi di partita (uguali sui due telefoni).
- `web/passanti.js`: passanti, cagnolini al guinzaglio e clienti seduti ai tavolini.
- `web/lingua.js`: traduzione inglese; i testi del gioco restano in italiano nel codice. `node prove/lingua.test.mjs` segnala le frasi senza traduzione.
- Messaggio `insieme`: in due, da vicino, chi entra in un grattacielo, in ascensore, in soffitta o in metro porta con sé l'amico.
- Tempi: paese 3 minuti, città 4, metropoli 5; in casa si resta 10 secondi.
- Xbox Series X|S: si apre il sito in Edge; `web/insieme.html` è lo schermo diviso per due controller (due partite affiancate, arbitro nella pagina). Prove: `prove/xbox.mjs`, `prove/diviso.mjs`.
- `web/tre1.min.js`: three.js r162 (ultima con WebGL 1), caricata da sola al posto di `tre.min.js` quando manca WebGL 2, come in Edge su Xbox. Prova: `prove/webgl1.mjs`.
- Grafica a livelli (piena, alta, media, leggera): su Xbox parte da media, prepara un materiale per volta e, se la scheda grafica si ferma (`webglcontextlost`), scende di un livello e riparte; dopo due arresti aspetta 125 s perché il browser tiene bloccato il sito. Prova: `prove/arresto.mjs`.
- Livello di partenza: si sceglie nel menu (paese, città, metropoli); in due vale la scelta di chi crea la partita (messaggio `livello`). Prova: `prove/partenza.mjs`.
- Bambini in piazza (`web/passanti.js`): corrono dal procione e gli accarezzano il capo per 3 secondi. Prova: `prove/bimbi.mjs`.
- Edge su Xbox parte in modalità puntatore: il gioco spiega come passare ai controlli di gioco e intanto usa il puntatore come leva. Prova: `prove/puntatore.mjs`.
- Xbox: "Premi A per iniziare" porta il gioco a schermo intero (il browser lo permette solo dopo un tasto); se si esce, il tasto successivo lo riattiva. Prova: `prove/pieno.mjs`.
- Anteprima: nel menu lo sfondo segue il livello scelto (`anteprima()` in `gioco.js`), con gente e auto in movimento. Prova: `prove/anteprima.mjs`.
- Fluidità: `regola()` misura i tempi e sceglie un passo in `PASSI` (risoluzione, frequenza delle ombre, dettagli delle persone lontane), in giù e in su; `dettagli()` non disegna i pezzetti lontani. Prova: `prove/fluido.mjs`.
- I materiali con shader diversi a seconda del livello hanno bisogno di `customProgramCacheKey`, altrimenti viene riusato quello del livello precedente.
- Modelli: `snello.js` unisce i vertici ripetuti (stesso disegno, un quarto della memoria). Su Xbox ogni ambiente resta nascosto finché tutti i pezzi sono passati alla scheda grafica (`accoda`, `caldo`); il numero di luci con ombra non cambia mai in corsa, perché farebbe ricompilare tutto.
- Cattura: va in gabbia un procione per volta, anche dopo un abbraccio lungo. Prova: `prove/cattura.mjs`.
4. Livello 4, Verona (`web/verona.js`): centro storico in miniatura, tutto pedonale. Arena, piazza Bra, Liston, via Mazzini, piazza delle Erbe, torre dei Lamberti, piazza dei Signori, casa di Giulietta, Porta Borsari, Castelvecchio, ponte Scaligero, ponte Pietra e Adige. 5 minuti. La pianta è nelle costanti in cima al file; le finestre che non si raggiungono a piedi vengono scartate da `fine()`. Prova: `prove/verona.mjs`.
