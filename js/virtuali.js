// Compratori virtuali: giocatori finti con un carattere, guidati da regole semplici che stimano quanto vale
// una carta. Non mettono soldi veri: le loro offerte all'asta non entrano nel montepremi, e quello che vincono
// (più i soldi veri che hanno incassato vendendo carte) a fine fiera va ai vincitori in carne e ossa.
import { caso } from './dati.js';

export const PERSONAGGI = [
  { id: 'spendaccione', nome: 'Spendaccione', motto: 'compra tutto, a qualsiasi prezzo', tetto: 1.8, voglia: 0.35, salto: 3, compra: 1.35, vende: 1.7 },
  { id: 'equilibrato', nome: 'Equilibrato', motto: 'paga il giusto, non un soldo di più', tetto: 1.0, voglia: 0.22, salto: 1, compra: 0.95, vende: 1.15 },
  { id: 'avaro', nome: 'Avaro', motto: 'aspetta l\'ultimo secondo e offre il minimo', tetto: 0.55, voglia: 0.3, salto: 1, quando: 'ultimo', compra: 0.5, vende: 1.8 },
  { id: 'fortunello', nome: 'Fortunello', motto: 'si butta sulle carte coperte e al buio', tetto: 0.9, tettoCoperte: 2.2, voglia: 0.25, salto: 2, compra: 1.1, vende: 2.2 },
  { id: 'sfortunato', nome: 'Sfortunato', motto: 'arriva sempre tardi e svende le sue carte', tetto: 0.85, voglia: 0.5, salto: 1, quando: 'tardi', compra: 0.7, vende: 0.75 },
  { id: 'testardo', nome: 'Testardo', motto: 'se lo superi, non molla più', tetto: 0.9, tettoSfida: 2.0, voglia: 0.25, salto: 1, compra: 1.0, vende: 1.5 },
  { id: 'impulsivo', nome: 'Impulsivo', motto: 'decide d\'istinto, a volte esagera', tetto: 'caso', voglia: 0.5, salto: 2, quando: 'subito', compra: 'caso', vende: 'caso' },
];
export const PERSONAGGIO = Object.fromEntries(PERSONAGGI.map((p) => [p.id, p]));
export const MAX_VIRTUALI = PERSONAGGI.length;

const a50 = (v) => Math.max(50, Math.round(v / 50) * 50);
const fattore = (f, lo = 0.5, hi = 2.2) => (f === 'caso' ? lo + Math.random() * (hi - lo) : f);

export function virtuali(S) { return Object.keys(S.giocatori).filter((u) => S.giocatori[u].virt); }
export function umani(S) { return Object.keys(S.giocatori).filter((u) => !S.giocatori[u].virt); }

// Quanto vale una carta durante l'asta: il montepremi atteso diviso per le figure in gioco
// (ogni carta ha la stessa probabilità di essere estratta tra le vincenti).
function valoreAsta(S) {
  const N = (S.figure || []).length || 40;
  const U = umani(S);
  let pot = 0, spesi = 0, prese = 0;
  for (const u of U) { pot += (S.conti[u].posta || 0) + (S.conti[u].aste || 0); spesi += S.conti[u].aste || 0; }
  for (const [id, u] of Object.entries(S.nere)) if (U.includes(u) && id) prese++;
  const medio = prese ? spesi / prese : S.cfg.base * 2;
  const quota = U.length / Math.max(1, Object.keys(S.giocatori).length);
  const restanti = S.mazzo.length + (S.lotto && S.lotto.stato === 'aperto' ? S.lotto.k : 0);
  const atteso = (pot + restanti * medio * quota * 0.6) / N;
  // al banco però conta anche il prezzo che fanno i giocatori veri: i virtuali si regolano su quello
  return Math.max(atteso, medio * 0.9, S.cfg.base);
}
// Quanto vale una carta ancora coperta tra le rosse: i premi rimasti divisi per le carte non ancora svelate
export function valoreSvela(S) {
  const R = S.rosse;
  if (!R) return 0;
  const resto = R.premi.slice(R.premiate.length).reduce((a, b) => a + b, 0) + (R.riporto || 0);
  const nonSvelate = R.daSvelare.length + R.vincenti.length - R.premiate.length;
  return nonSvelate ? resto / nonSvelate : 0;
}

// ---------------------------------------------------------------- all'asta
export function giocaAsta(b) {
  const S = b.S, L = S.lotto;
  if (!L || L.stato !== 'aperto' || S.pausa) return;
  const valore = valoreAsta(S);
  const carte = L.tipo === 'buio' ? 2.5 : L.k;
  b.umori = b.umori || {};
  for (const v of virtuali(S)) {
    if (L.migliore?.uid === v) continue;
    const P = PERSONAGGIO[S.giocatori[v].pers] || PERSONAGGI[1];
    if (P.quando === 'ultimo' && L.migliore && L.conta < 1) continue;
    if (P.quando === 'tardi' && L.migliore && L.conta < 2) continue;
    if (P.quando === 'subito' && L.offerte > 3) continue;
    const chiave = L.id + v;
    if (!(chiave in b.umori)) b.umori[chiave] = fattore(P.tetto);
    let t = b.umori[chiave];
    if (P.tettoCoperte && L.tipo !== 'scoperta') t = P.tettoCoperte;
    if (P.tettoSfida && (L.storia || []).includes(v)) t = P.tettoSfida;
    const tetto = valore * carte * t;
    const prossima = L.migliore ? L.migliore.v + S.cfg.passo : L.base;
    if (prossima > tetto) continue;
    if (Math.random() > P.voglia) continue;
    const salto = Math.floor(Math.random() * P.salto);
    const offerta = Math.min(a50(tetto), prossima + salto * S.cfg.passo);
    b.offerta(v, { v: Math.max(prossima, offerta), lotto: L.id });
    return; // uno per volta, come al banco vero
  }
}

// ---------------------------------------------------------------- al mercato
export function giocaMercato(b) {
  const S = b.S;
  if (!S.mercato || !S.rosse || S.pausa || Math.random() > 0.14) return;
  const V = virtuali(S), U = umani(S);
  if (!V.length || !U.length) return;
  const v = caso(V);
  if (Object.values(S.proposte).some((p) => p.da === v)) return; // una proposta alla volta
  const P = PERSONAGGIO[S.giocatori[v].pers] || PERSONAGGI[1];
  const ev = valoreSvela(S);
  if (!ev) return;
  const cassa = S.cassaVirt || 0;
  const mie = b.vive(v);
  if (Math.random() < 0.5) {
    // compra una carta scoperta di un giocatore vero, se in cassa ci sono soldi veri per pagarla
    const prezzo = a50(ev * fattore(P.compra));
    const scelte = Object.keys(S.nere).filter((id) => U.includes(b.proprietario(id)) && !S.coperte[id]);
    if (scelte.length && prezzo <= cassa) {
      const id = caso(scelte);
      b.richiesta('v' + Date.now(), { tipo: 'proponi', da: v, a: b.proprietario(id), carta: id, prezzo, modo: 'compro' });
    }
  } else if (mie.length) {
    const prezzo = a50(ev * fattore(P.vende));
    b.richiesta('v' + Date.now(), { tipo: 'proponi', da: v, a: caso(U), carta: caso(mie), prezzo, modo: 'vendo' });
  }
}

// risposta di un virtuale a una proposta ricevuta
export function rispondi(b, pid) {
  const S = b.S, p = S.proposte[pid];
  if (!p || !S.giocatori[p.a]?.virt) return;
  const P = PERSONAGGIO[S.giocatori[p.a].pers] || PERSONAGGI[1];
  setTimeout(() => {
    const q = S.proposte[pid];
    if (!q) return;
    const ev = valoreSvela(S) || valoreAsta(S);
    // modo 'vendo': il giocatore vero vende al virtuale; 'compro': vuole comprare dal virtuale
    const ok = q.modo === 'vendo'
      ? q.prezzo <= ev * fattore(P.compra) && q.prezzo <= (S.cassaVirt || 0)
      : q.prezzo >= ev * fattore(P.vende);
    b.richiesta('r' + pid, { tipo: 'rispondi', da: q.a, pid, ok });
  }, 1800 + Math.random() * 2500);
}

// ---------------------------------------------------------------- fine fiera
// I premi vinti dai virtuali e i soldi veri che hanno incassato vanno ai giocatori veri che hanno vinto,
// in proporzione ai loro premi (se nessun giocatore vero ha vinto, in parti uguali tra tutti).
export function ridistribuisci(S) {
  const premiVirt = S.vincite.filter((x) => x.virt).reduce((a, x) => a + x.v, 0);
  const cassa = S.cassaVirt || 0;
  const tot = premiVirt + cassa;
  if (!tot) return null;
  const U = umani(S);
  const vincitori = U.filter((u) => S.conti[u].premi > 0);
  const chi = vincitori.length ? vincitori : U;
  const pesi = chi.map((u) => (vincitori.length ? S.conti[u].premi : 1));
  const somma = pesi.reduce((a, b) => a + b, 0);
  // al centesimo, col metodo dei resti più grandi: la somma torna sempre esatta
  // a decine di centesimi quando si può, così si paga con monete comode
  const u = tot % 10 === 0 ? 10 : 1, n = tot / u;
  const esatte = pesi.map((w) => (n * w) / somma);
  const quote = esatte.map(Math.floor);
  let resto = n - quote.reduce((a, b) => a + b, 0);
  esatte.map((e, i) => [e - Math.floor(e), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (resto > 0) { quote[i]++; resto--; } });
  const Q = {};
  chi.forEach((x, i) => { Q[x] = quote[i] * u; S.conti[x].quota = quote[i] * u; });
  S.cassaVirt = 0;
  S.ridistribuzione = {
    tot, premiVirt, cassa, quote: Q, criterio: vincitori.length ? 'premi' : 'pari',
    vincite: S.vincite.filter((x) => x.virt).map((x) => ({ uid: x.uid, v: x.v })),
  };
  return S.ridistribuzione;
}
