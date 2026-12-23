# Scarabocchio - il telefono senza fili disegnato
Gioco da festa per TV e telefoni, da 3 persone in su (ideale 8-14). La TV (o l'iPad collegato) apre `?tv`, gli ospiti entrano col QR.

1. Ognuno sceglie una frase (o la scrive) e la disegna.
2. Il quaderno passa a un altro, che vede solo il disegno e scrive che cos'è; il successivo disegna quella frase, e così via (4 o 6 passaggi).
3. La TV apre i quaderni pagina per pagina e tutti votano la più bella. Ogni voto è un punto per l'autore.

- Le frasi sono in `js/dati.js`, una per riga.
- Rete: Firebase, stessa radice e stesse regole di Mercante in Fiera (`mercante/rooms`).
- Prove senza telefoni: `?tv&bot=8`. Prova automatica: `tests/prova.mjs`. Glifi: `tools/controlla_glifi.py`.
- Modulo separato del repo Mercante-in-fiera, online su https://tannoiser2.github.io/Mercante-in-fiera/scarabocchio/
- Si pubblica con un commit che contiene `[pubblica]`.
