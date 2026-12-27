# Carte di Natale

Giochi di carte da fare in famiglia: la **TV** (iPad o computer) è il tavolo con il mazziere, ogni **telefono** è la mano di un giocatore (si entra con il QR). Da 2 a 16 giocatori.

## Giochi
- **Salta cavallo**: una carta, tre vite. Tieni o scambi col vicino; il Cavallo fa saltare lo scambio a chi segue, il Re lo blocca (opzione: chiude tutto il giro). L'ultimo cambia col mazzo. La più bassa perde una vita; a pari merito la perdono tutti; ogni vita persa mette un'altra quota nel piatto (si può togliere); se cadrebbero tutti insieme si rigioca.
- **Minimo e massimo**: due mazzi da poker più quattro jolly. Due carte (una coperta), tre giri di puntata e carta, un cambio a pagamento, ultima puntata, dichiarazione segreta. Asso 1/11, figure 0/10, jolly 0/12.
- **Las Vegas**: tre carte a testa e quattro coperte al centro; scommesse, poi si scopre una carta alla volta e si scartano quelle dello stesso valore. Metà piatto al punteggio più basso, metà al più alto; chi finisce le carte prende tutto. Fino a 10 giocatori un mazzo, oltre due.
- **Tombola**: cartelle a pagamento, smorfia, premi 10/15/20/25/30% (ambo, terno, quaterna, cinquina, tombola). Opzioni: *bugiarda* (si dichiara anche il falso, gli altri possono dubitare, chi ha torto paga una quota), *girotondo* (una cartella a testa che a ogni numero passa al vicino, pari a destra e dispari a sinistra), numeri segnati a mano o da soli. Chi arriva tardi compra la cartella a prezzo ridotto.
- **Perlina**: tre carte a testa e tre scoperte sul tavolo; con le proprie bisogna fare lo stesso totale. Servito, cambio (una posta) o carta da gestire (due poste), poi una puntata mai più alta del piatto. Perlina, tris, scala, punto, un punto sopra o sotto; con un pareggio o nessun vincitore il piatto resta e chi ha lasciato rientra pagando la puntata.
- **Trentuno**: tre carte, contano solo quelle dello stesso seme (asso 11, figure 10). Si pesca o si prende lo scarto, poi si scarta. Chi bussa non gioca più: il giro arriva fino a lui, poi il più basso perde una vita (a pari merito, chi ha bussato). Con 31 perdono tutti gli altri.
- **Bestia**: tre o cinque carte e una briscola. Chi gioca può cambiare le carte; obbligo di rispondere, superare e tagliare. Una fetta di piatto per presa; chi gioca senza prese rimette il piatto (con un tetto, modificabile).
- **Roulette**: quella europea, uno zero solo. Si punta di nascosto toccando il tappeto sul telefono; sulla TV girano ruota e pallina. Il banco cambia ogni giro, resta fermo o è di tutti (vincite e perdite divise). Numero 35 a 1, dozzine e colonne 2 a 1, il resto alla pari; tetti su puntata e vincita.
- **Sette e mezzo**: un giocatore tiene il banco, che gira ogni mano o passa con un reale. Re di denari matta; a pari punti vince il banco; il reale paga doppio.

I soldi sono solo contati: «Conti» mostra chi deve dare quanto a chi.

## Aggiungere un gioco
Un file in `js/giochi/` con `prepara`, `mano`, `tv`, `evento`, `tel`, `opzioni`, `regole`, poi una riga in `js/giochi/elenco.js`. La copertina si aggiunge in `tools/copertine.mjs`. Stanza, soldi, domande ai telefoni, pausa e ripresa sono in `js/mazziere.js`.

## Prove
Dalla radice del repo `python3 -m http.server 8765`, poi `carte-natale/?tv&rete=locale&bot=8` (finti, senza telefoni; si aggiungono anche dalla sala con «Finti per prova»).
`node tests/logica.mjs` (solo regole), `node tests/prova.mjs cartella minmax 8` (schermate, serve playwright), `python3 tools/controlla_glifi.py`.

## Rete e materiali
Firebase condiviso della ludoteca, radice `mercante/rooms` (le regole già pubblicate bastano). Carte da poker: @letele/playing-cards, CC0. Carte napoletane ritagliate dalla scansione `Carte_napoletane_al_completo.jpg` (`tools/taglia_napoletane.py`). Avatar, font e librerie sono quelli del Mercante in Fiera, nella cartella superiore.

Si gioca qui: **https://tannoiser2.github.io/Giochi-di-Natale/carte-natale/**

## Chi arriva dopo e chi non gioca
- **Arrivi in corsa:** nei giochi a mani si entra alla mano dopo; in Salta cavallo e Trentuno anche (`arrivi` in `salta.js`), pagando la quota e con le vite di chi ne ha meno; nella Tombola subito.
- **Chi salta un gioco:** `riposo: 'gioco'`, dal telefono («Non gioco a...») o dalla TV. Al cambio di gioco rientra da solo.
- `domanda()` con `durata` e `basta` è una finestra a tempo: chi non risponde resta fuori.
