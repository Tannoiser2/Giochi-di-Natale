# Mercante in Fiera - la grande fiera di Natale

Versione digitale del classico gioco d'asta, pensata per giocare in famiglia:

- **la TV** (un iPad o un computer collegato al televisore) è il banco del **banditore virtuale**: mostra le carte,
  parla con la voce del browser, scandisce "e uno... e due... e tre! Aggiudicato!";
- **ogni ospite** inquadra il QR code con il telefono, scrive il nome ed è subito al banco: fa le offerte in euro,
  vede le sue carte, vende e compra dagli altri giocatori.

Nello stesso sito c'è anche **Scarabocchio**, il telefono senza fili disegnato: modulo separato nella cartella `scarabocchio/`
(vedi il suo README), con la stessa rete Firebase. Per aggiungere un gioco: nuova cartella, riga in `ALTRI` di `js/main.js`, cartella in `pages.yml`.

Si gioca qui: **https://tannoiser2.github.io/Mercante-in-fiera/** (sulla TV: *Apri il banco della TV*).

## Come si gioca

1. **Sala d'attesa** - la TV mostra il QR code e il codice di 4 lettere. Il banditore saluta chi arriva.
   Si possono cambiare le regole della casa: posta a testa, base d'asta (multipli di 0,50 €), carte in regalo,
   rilancio sempre di 0,50 €, numero di carte vincenti (automatico: 3-6 secondo i giocatori), **carte in gioco** (da 6 a 40: con poche carte
   la partita dura pochi minuti, comodo per le prove) e ritmo (calmo, normale, svelto).
2. **Regali** - ognuno versa la posta e riceve una carta in regalo dal mazzo nero.
3. **Asta** - il banditore mette all'asta le carte del mazzo nero:
   - **scoperte** (una o più carte che si vedono),
   - **coperte** (si sa quante sono ma non quali),
   - **al buio** (il sacco a sorpresa: non si sa né quali né quante).
   Dal telefono si offre con i pulsanti; ogni rilancio fa ripartire il conto. Al "tre!" le carte volano dalla TV
   verso il giocatore e atterrano sul suo telefono. Se nessuno offre, il banditore abbassa il prezzo; se proprio
   nessuno la vuole torna nel mazzo (alla seconda volta la tiene lui).
4. **Premi** - tutto quello che è entrato nel salvadanaio (poste + aste) diventa il montepremi, diviso sulle carte
   vincenti scelte a caso dal mazzo rosso e lasciate coperte.
5. **Svelamento** - il banditore scopre le carte rosse non vincenti una, due o tre alla volta: chi ha la carta uguale
   la perde (sul telefono la carta viene timbrata e cade via). Ogni tanto dà un **indizio** ("sto per scoprire un
   animale", "un posto famoso", "una carta col numero pari"...) e apre il **mercato**: per qualche secondo i giocatori
   si vendono e si comprano le carte dal telefono (tocca una tua carta per venderla, una carta degli altri per
   fare un'offerta). Si può trattare in qualunque momento, il mercato è il momento giusto.
6. **Finale** - restano le carte vincenti: si scoprono dal premio più piccolo al primo premio (con un ultimo mercato
   prima degli ultimi due). Sul telefono del vincitore esplode la schermata "HAI VINTO!". Un premio che non ha
   nessuno passa alla carta successiva.
- **Carte coperte**: la carta in regalo e quelle comprate coperte o al buio le vede solo chi le ha (sulla TV e
  sui telefoni degli altri c'è il dorso). Dal telefono si copre o si mostra una carta toccandola, oppure tutte
  insieme. Si può anche comprare a scatola chiusa la carta coperta di un altro giocatore.
- **Probabilità**: sul telefono c'è sempre la probabilità di vincere almeno un premio con le carte che hai
  (ogni carta rossa ancora coperta ha la stessa probabilità di essere vincente) e la vincita media attesa.

7. **Conti** - la TV mostra per ciascuno posta, aste, scambi, premi e il **saldo** (quanto mettere o ritirare dal
   salvadanaio vero). Con "Un'altra partita!" si riparte con gli stessi giocatori.

Comandi sulla TV (in alto a sinistra, si vedono avvicinando il mouse/dito): **Pausa**, **Avanti** (salta l'attesa
in corso), **Voce** sì/no, **Schermo intero**. Se la TV si ricarica, *Riprendi la fiera* continua dal punto in cui era.

## Consigli per la serata

- iPad: Safari → Condividi → *Aggiungi alla schermata Home* (si apre a tutto schermo), poi AirPlay o cavo HDMI sulla TV
  con il volume alto. Il primo tocco su *Apri una nuova fiera* attiva la voce.
- **Voce del banditore**: è quella del dispositivo. Sull'iPad scarica una voce italiana di qualità (Impostazioni →
  Accessibilità → Contenuti letti ad alta voce → Voci → Italiano → una voce *Premium* o *Avanzata*, es. Luca),
  poi riapri il gioco: nella sala d'attesa, in "Regole della casa", si sceglie la voce, si prova e si regolano
  velocità e tono. Su un PC con Edge le voci *Online (Natural)* di Microsoft sono le più naturali.
- Tutti i telefoni devono essere online (Wi-Fi di casa o dati). Il gioco tiene lo schermo acceso.
- I soldi sono veri solo alla fine: il gioco tiene i conti e il saldo dice chi deve mettere e chi ritirare.

## Il banditore

- **56 pose** (prima e seconda serie fatte con ChatGPT) in `avatar/<posa>.webp`, scelte a seconda del momento:
  pacchetto per i regali, campanella e orologio per il mercato, lente per gli indizi, "V" della doppietta,
  carretto pieno di carte per il poker, lacrima per la sfortuna, rullo di tamburi prima del primo premio, inchino finale...
- **41 animazioni** fatte con Kling (le varianti quasi uguali, come parla_b o attesa_occhi, usano quella della posa
  gemella; restano ferme base, carretto, doppietta, tripletta, regalo e duello) (`avatar/anim/<posa>.webp`): video su sfondo verde scontornati e trasformati in
  WebP animati trasparenti che vanno avanti e indietro senza scatti. Si scaricano in sottofondo dopo l'avvio; finché
  un'animazione non è pronta si vede la posa ferma. Le immagini di partenza su sfondo verde sono in `kling/`
  (`tools/verde_kling.py <posa>`); un video di Kling si scontorna con `tools/scontorna_kling.py video.mp4 avatar/anim/<posa>.webp`.
- Quando non parla, il banditore aspetta a braccia conserte, sbatte le ciglia e inclina la testa; in pausa beve la
  cioccolata.
- La locandina (`img/locandina.webp`) è la schermata d'avvio sulla TV e sui telefoni e la copertina della ludoteca.

Le 18 pose dell'avatar (saluta, indica, martello, sussurra, festeggia...) sono in `avatar/<posa>.webp`; `avatar/base.webp`
è lo sticker originale usato se una posa manca: l'elenco completo, con le descrizioni da passare a ChatGPT, è in [AVATAR_POSE.md](AVATAR_POSE.md).
Le battute (oltre 160, con doppiette, triplette, duelli tra giocatori, rilanci da capogiro, sfortune a ripetizione...) sono in `js/frasi.js` (si possono aggiungere liberamente: `{nome}`, `{carta}`, `{cifra}`, `{k}`, `{indizio}`).

## Struttura

- `index.html`, `css/stile.css` - pagina unica: TV (`?tv`), telefono (`?s=CODICE`), pagina iniziale.
- `js/banditore.js` - il banditore: regole, asta, svelamento, premi, trattative (è l'unico che scrive lo stato).
- `js/tv.js` - lo schermo della TV e le animazioni; `js/giocatore.js` - il telefono.
- `js/dati.js` - le 40 carte (con le caratteristiche per gli indizi), soldi, ripartizione dei premi.
- `js/frasi.js` - le battute; `js/suoni.js` - suoni sintetizzati e voce.
- `js/rete.js` - Firebase Realtime Database (progetto condiviso della ludoteca, radice `mercante`) oppure,
  per le prove, schede dello stesso browser (`?rete=locale`).
- `carte/` - le carte scansionate (40 figure, dorso nero e dorso rosso), `carte/mini/` le miniature.
- `firebase/database.rules.json` - regole della radice `mercante`, da unire a quelle del progetto condiviso.
- `tools/controlla_glifi.py` - controlla che ogni carattere dei testi esista nei font.
- `tests/prova.mjs` - partita completa automatica: TV + 2 telefoni + 2 giocatori finti, con screenshot e controllo dei conti.

## Prove

```
python3 -m http.server 8765 &
node tests/prova.mjs screenshot          # serve playwright
python3 tools/controlla_glifi.py
```

Senza telefoni si può provare tutto da un solo computer: `?tv&rete=locale&bot=3` (tre giocatori finti) e, in altre
schede dello stesso browser, `?s=CODICE&rete=locale`.

## Pubblicazione

Il workflow `Pubblica` parte a mano (Actions → Pubblica → Run workflow) oppure con un commit che contiene `[pubblica]`.
Questo gioco resta su GitHub Pages pubblico (e non sulla ludoteca privata Cloudflare) perché gli ospiti devono poter
entrare dal telefono senza login.

## Voce registrata del banditore

La cartella `voce/` contiene la voce di Stefano tagliata in 386 clip mp3: `frasi/` (frasi intere), `pezzi/`
(pezzi di frase), `soldi/` (importi), `carte/`, `indizi/`, `numeri/`, `nomi/`, più `indice.json` che lega
ogni testo al suo file. `js/voce.js` monta le frasi pezzo per pezzo; quello che non è registrato (un nome
nuovo, un importo oltre i 30 euro fuori elenco) lo dice la voce dell'iPad. Nelle regole della casa la riga
«Banditore» passa da voce registrata a voce dell'iPad.

## Carte di Natale

La cartella `carte-natale/` è un secondo gioco indipendente (Salta cavallo, Minimo e massimo, Sette e mezzo, Bestia, Trentuno, Las Vegas, Perlina) pubblicato insieme a questo:
https://tannoiser2.github.io/Mercante-in-fiera/carte-natale/ - vedi [carte-natale/README.md](carte-natale/README.md).
