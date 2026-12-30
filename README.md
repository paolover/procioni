# Procioni Golosi

Gioco 3D per telefono (Android e iPhone) e computer: da soli, o in due in cooperazione su telefoni diversi.

- `web/` il gioco (three.js, nessuna compilazione)
- `web/regole.js` le regole e i numeri da cambiare: punti, secondi, probabilità
- `server/worker.js` il server condiviso (Cloudflare Workers con Durable Objects): una stanza per ogni codice di accesso

## Pubblicazione su Cloudflare
Workers e Pages → Crea → Importa un repository → scegli questo repository → Deploy.
Il gioco e il server escono insieme, allo stesso indirizzo.

## Crediti
Panorama: Spruit Sunrise, Greg Zaal / Poly Haven (CC0). Prato: dark grass, OpenGameArt.org (CC BY 3.0), colori modificati.
Motore 3D: three.js (MIT). Caratteri: Lilita One e Nunito (OFL).
