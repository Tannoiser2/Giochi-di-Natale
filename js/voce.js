// Voce registrata del banditore: frasi intere e pezzi registrati da Stefano, montati con nomi, cifre,
// carte, indizi e numeri. Quello che manca (un nome non registrato, una cifra fuori elenco) lo dice la
// sintesi vocale dell'iPad, così il banditore non resta mai muto.
import { ACCEL, INDIZI, numero } from './dati.js';
import { contesto, parlaSintesi, voceAttiva, registraFermo } from './suoni.js';

const BASE = 'voce/';
let indice = null;          // voce/indice.json
let promessaIndice = null;
const grezzi = new Map();   // file -> ArrayBuffer compresso (pochi KB l'uno)
const decodificati = new Map(); // file -> AudioBuffer (ultimi usati)
const MAX_DECODIFICATI = 80;
export let registrataAttiva = true;
export function setRegistrata(v) { registrataAttiva = v; }

const INDIZIO_ID = Object.fromEntries(Object.entries(INDIZI).map(([k, v]) => [v, k]));
const pulisci = (s) => s.replace(/^[\s!?.,:;]+/, '').trim();
const soloPunteggiatura = (s) => !s.replace(/[!?.,:;\s.]/g, '').length;
export const chiaveNome = (n) => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z]/g, '');

export function caricaIndice() {
  if (!promessaIndice) {
    promessaIndice = fetch(BASE + 'indice.json').then((r) => (r.ok ? r.json() : null)).then((j) => {
      indice = j;
      if (j) precarica();
      return j;
    }).catch(() => null);
  }
  return promessaIndice;
}

// scarica in sottofondo tutti i file (compressi sono pochi MB), così durante la partita non si aspetta la rete
async function precarica() {
  const tutti = Object.values(indice.file || {});
  let i = 0;
  const lavora = async () => {
    while (i < tutti.length) {
      const f = tutti[i++];
      if (!grezzi.has(f)) await scarica(f).catch(() => null);
    }
  };
  await Promise.all([lavora(), lavora(), lavora()]);
}
async function scarica(f) {
  if (grezzi.has(f)) return grezzi.get(f);
  const r = await fetch(BASE + f);
  if (!r.ok) throw new Error(f);
  const b = await r.arrayBuffer();
  grezzi.set(f, b);
  return b;
}
async function buffer(f) {
  if (decodificati.has(f)) {
    const b = decodificati.get(f);
    decodificati.delete(f); decodificati.set(f, b); // in fondo = usato da poco
    return b;
  }
  const ctx = contesto();
  if (!ctx) throw new Error('niente audio');
  const grezzo = await scarica(f);
  const b = await new Promise((ok, no) => ctx.decodeAudioData(grezzo.slice(0), ok, no));
  decodificati.set(f, b);
  if (decodificati.size > MAX_DECODIFICATI) decodificati.delete(decodificati.keys().next().value);
  return b;
}

// ------------------------------------------------------------------ dal testo ai pezzi
function cifra(c) {
  const F = indice.file, e = Math.floor(c / 100), ct = c % 100;
  const parti = [];
  if (e === 0) {
    if (F['soldi:c' + ct]) parti.push({ f: F['soldi:c' + ct] });
    else parti.push({ t: numero(ct) + ' centesimi' });
    return parti;
  }
  if (F['soldi:e' + e]) parti.push({ f: F['soldi:e' + e] });
  else parti.push({ t: (e === 1 ? 'un' : numero(e)) + ' euro' });
  if (ct) parti.push(F['soldi:d' + ct] ? { f: F['soldi:d' + ct] } : { t: 'e ' + numero(ct) });
  return parti;
}
function segnaposto(k, d) {
  const F = indice.file;
  const v = d[k];
  if (v === undefined || v === null || v === '') return [];
  if (k === 'cifra' && typeof v === 'number') return cifra(v);
  if (k === 'carta') return F['carte:' + v] ? [{ f: F['carte:' + v] }] : [{ t: d.cartaTesto || String(v) }];
  if (k === 'k') return F['numeri:n' + v] ? [{ f: F['numeri:n' + v] }] : [{ t: numero(Number(v)) }];
  if (k === 'indizio') {
    const id = INDIZIO_ID[v];
    return id && F['indizi:' + id] ? [{ f: F['indizi:' + id] }] : [{ t: v }];
  }
  if (k === 'nome' || k === 'altro') {
    const f = F['nomi:' + chiaveNome(v)];
    return f ? [{ f }] : [{ t: v }];
  }
  return [{ t: String(v) }];
}
// Trasforma un modello di frase in una sequenza di file (f) e testi da far dire all'iPad (t)
export function scomponi(modello, d) {
  if (!indice) return null;
  const F = indice.file;
  if (!/\{/.test(modello)) return F['frasi:' + modello] ? [{ f: F['frasi:' + modello] }] : null;
  const parti = [];
  for (const pezzo of modello.split(/(\{\w+\})/)) {
    const m = pezzo.match(/^\{(\w+)\}$/);
    if (m) { parti.push(...segnaposto(m[1], d)); continue; }
    const p = pulisci(pezzo);
    if (!p || soloPunteggiatura(p)) continue;
    parti.push(F['pezzi:' + p] ? { f: F['pezzi:' + p] } : { t: p });
  }
  // se non c'è neanche un pezzo registrato, meglio la sintesi intera (suona più naturale)
  return parti.some((x) => x.f) ? parti : null;
}

// ------------------------------------------------------------------ riproduzione
let corrente = null; // { fermo: bool, sorgenti: [] }
export function zittisciRegistrata() {
  if (!corrente) return;
  corrente.fermo = true;
  for (const s of corrente.sorgenti) try { s.stop(); } catch (e) { /* ok */ }
  corrente = null;
}
registraFermo(zittisciRegistrata);
function suonaBuffer(b, stato) {
  return new Promise((ok) => {
    const ctx = contesto();
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(ctx.destination);
    stato.sorgenti.push(s);
    // le clip hanno già un filo di silenzio in coda: la successiva parte un attimo prima
    const durata = Math.max(0.05, b.duration - 0.07);
    let fatto = false;
    const fine = () => { if (!fatto) { fatto = true; ok(); } };
    s.onended = fine;
    setTimeout(fine, durata * 1000 + 60);
    s.start();
  });
}
// Dice il modello con la voce registrata. Torna una promessa, oppure null se non c'è niente di registrato.
export function diciRegistrata(modello, d, { interrompi = false } = {}) {
  if (!registrataAttiva || !indice || !voceAttiva || ACCEL > 1 || !contesto()) return null;
  const parti = scomponi(modello, d);
  if (!parti) return null;
  if (interrompi) zittisciRegistrata();
  const stato = { fermo: false, sorgenti: [] };
  corrente = stato;
  // decodifica tutto in anticipo, in parallelo, così i pezzi si susseguono senza buchi
  const pronti = parti.map((p) => (p.f ? buffer(p.f).catch(() => null) : null));
  return (async () => {
    for (let i = 0; i < parti.length; i++) {
      if (stato.fermo) return;
      const p = parti[i];
      const b = p.f ? await pronti[i] : null;
      if (b) await suonaBuffer(b, stato);
      else await parlaSintesi(p.t || '');
    }
    if (corrente === stato) corrente = null;
  })();
}
