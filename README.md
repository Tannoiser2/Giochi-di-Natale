# Giochi di Natale

Dodici giochi da fare in famiglia. La **TV** (iPad o computer collegato) è il tavolo, ogni **telefono** è la mano di un giocatore: si entra con il QR o con un codice di quattro lettere.

Si gioca qui: **https://tannoiser2.github.io/Giochi-di-Natale/**

| Gioco | Cartella |
|---|---|
| Mercante in Fiera | [`mercante/`](mercante/README.md) |
| Scarabocchio | [`scarabocchio/`](scarabocchio/README.md) |
| Tombola, Roulette, Salta cavallo, Minimo e massimo, Sette e mezzo, Bestia, Trentuno, Las Vegas, Perlina | [`carte-natale/`](carte-natale/README.md) |
| Febbre da Cavallo | repo a parte, [Febbre-da-Cavallo](https://github.com/Tannoiser2/Febbre-da-Cavallo): qui c'è il collegamento |

## Struttura
- `index.html`, `js/casa.js`, `css/casa.css`: la pagina principale, unico menu: carosello, tavolo già aperto con codice e QR, «continua» o «nuovo tavolo», ingresso col codice (porta da sola al gioco giusto).
- `js/avvio.js`: passaggio dalla pagina principale alla TV di un gioco (`?tv&apri=nuovo` o `riprendi`). Senza `apri` si torna alla pagina principale.
- `js/telecomando.js`: frecce, OK e Indietro nei menu della TV (telecomando o tastiera), usato da tutti i giochi.
- `avatar/` (pose e animazioni, vedi [AVATAR_POSE.md](AVATAR_POSE.md)), `font/`, `js/vendor/`: comuni ai giochi.
- `firebase/database.rules.json`: regole della radice `mercante`, usata da tutti i giochi.
- `ludoteca/`: scheda e copertina per la ludoteca. La copertina e l'icona si rifanno con `node tools/copertina.mjs`.

## Aggiungere un gioco
- **Di carte:** un file in `carte-natale/js/giochi/` (vedi il suo README): compare da solo anche nella pagina principale.
- **Di altro tipo:** una cartella nuova, una riga in `TUTTI` di `js/casa.js`, la cartella in `.github/workflows/pages.yml`.

## Pubblicazione
Il workflow `Pubblica` parte a mano (Actions, Pubblica, Run workflow) oppure con un commit che contiene `[pubblica]`.

**Schermo intero.** La pagina principale non si lascia mai: i giochi si aprono in un riquadro sopra di lei (`dentro()` in `js/casa.js`), perché cambiando pagina il browser uscirebbe dallo schermo intero. «Cambia gioco» chiude il riquadro (`tornaACasa()` in `js/avvio.js`); il tavolo resta aperto.

**Conti della serata.** `js/serata.js` tiene un conto unico sul dispositivo della TV (`gdn_serata`, vale 18 ore): i giochi di carte ci scrivono il saldo del tavolo quando il piatto è vuoto, il Mercante il risultato di ogni fiera chiusa, Febbre da Cavallo il saldo a corsa finita (lo si legge da `FR.stato` quando il sito è aperto nel riquadro). Le persone si riconoscono dal telefono (stesso uid) o dal nome. Con giocatori finti non si scrive niente.

**TV col puntatore.** Se il browser della TV non passa le frecce ma muove un puntatore, `js/telecomando.js` lo «calamita»: cornice sul comando più vicino, OK preme quello. Al computer si prova con `?calamita`.
