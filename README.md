# Giochi di Natale

Dieci giochi da fare in famiglia. La **TV** (iPad o computer collegato) è il tavolo, ogni **telefono** è la mano di un giocatore: si entra con il QR o con un codice di quattro lettere.

Si gioca qui: **https://tannoiser2.github.io/Giochi-di-Natale/**

| Gioco | Cartella |
|---|---|
| Mercante in Fiera | [`mercante/`](mercante/README.md) |
| Scarabocchio | [`scarabocchio/`](scarabocchio/README.md) |
| Tombola, Salta cavallo, Minimo e massimo, Sette e mezzo, Bestia, Trentuno, Las Vegas, Perlina | [`carte-natale/`](carte-natale/README.md) |

## Struttura
- `index.html`, `js/casa.js`, `css/casa.css`: la pagina principale, con il carosello e l'ingresso col codice (porta da sola al gioco giusto).
- `js/telecomando.js`: frecce, OK e Indietro nei menu della TV (telecomando o tastiera), usato da tutti i giochi.
- `avatar/` (pose e animazioni, vedi [AVATAR_POSE.md](AVATAR_POSE.md)), `font/`, `js/vendor/`: comuni ai giochi.
- `firebase/database.rules.json`: regole della radice `mercante`, usata da tutti i giochi.
- `ludoteca/`: scheda e copertina per la ludoteca. La copertina e l'icona si rifanno con `node tools/copertina.mjs`.

## Aggiungere un gioco
- **Di carte:** un file in `carte-natale/js/giochi/` (vedi il suo README): compare da solo anche nella pagina principale.
- **Di altro tipo:** una cartella nuova, una riga in `TUTTI` di `js/casa.js` e in `VICINI` di `carte-natale/js/tv.js`, la cartella in `.github/workflows/pages.yml`.

## Pubblicazione
Il workflow `Pubblica` parte a mano (Actions, Pubblica, Run workflow) oppure con un commit che contiene `[pubblica]`.
