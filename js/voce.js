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
  // un respiro in più prima di «e cinquanta», che altrimenti arriva troppo di corsa
  if (ct) parti.push(F['soldi:d' + ct] ? { f: F['soldi:d' + ct], g: 0.03 } : { t: 'e ' + numero(ct) });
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
// Pausa prima di un pezzo, secondo la punteggiatura che lo separa dal precedente: dentro la frase i pezzi
// si attaccano quasi senza respiro, dopo una virgola c'è un attimo, dopo ! ? . una pausa vera.
function pausa(sep) {
  if (/\.\.\.|…/.test(sep)) return 0.2;
  if (/[.!?]/.test(sep)) return 0.15;
  if (/[,:;]/.test(sep)) return 0.05;
  return -0.025; // dentro la frase i pezzi si accavallano appena, come nel parlato
}
// Trasforma un modello di frase in una sequenza di file (f) e testi da far dire all'iPad (t);
// g = pausa in secondi prima del pezzo
export function scomponi(modello, d) {
  if (!indice) return null;
  const F = indice.file;
  if (!/\{/.test(modello)) return F['frasi:' + modello] ? [{ f: F['frasi:' + modello], g: 0 }] : null;
  const parti = [];
  let sep = '';
  for (const pezzo of modello.split(/(\{\w+\})/)) {
    const m = pezzo.match(/^\{(\w+)\}$/);
    if (m) {
      const nuovi = segnaposto(m[1], d);
      nuovi.forEach((x, n) => { x.g = n ? (x.g ?? -0.02) : pausa(sep); });
      parti.push(...nuovi);
      sep = '';
      continue;
    }
    const p = pulisci(pezzo);
    if (!p || soloPunteggiatura(p)) { sep += pezzo; continue; }
    const testa = sep + pezzo.slice(0, pezzo.indexOf(p[0]));
    parti.push(F['pezzi:' + p] ? { f: F['pezzi:' + p], g: pausa(testa) } : { t: p, g: pausa(testa) });
    // la punteggiatura in coda al pezzo vale per il pezzo che segue
    sep = (pezzo.match(/[\s!?.,:;…]*$/) || [''])[0];
  }
  if (parti.length) parti[0].g = 0;
  // se non c'è neanche un pezzo registrato, meglio la sintesi intera (suona più naturale)
  return parti.some((x) => x.f) ? parti : null;
}

// ------------------------------------------------------------------ riproduzione
// Dove comincia e finisce davvero la voce dentro una clip (il resto è silenzio o respiro):
// misurato sul suono decodificato, così vale anche con il ritardo che ogni browser aggiunge agli mp3.
const bordiCache = new WeakMap();
function bordi(b) {
  if (bordiCache.has(b)) return bordiCache.get(b);
  const d = b.getChannelData(0), sr = b.sampleRate, n = Math.floor(sr * 0.01), fr = [];
  for (let i = 0; i + n <= d.length; i += n) {
    let q = 0;
    for (let k = i; k < i + n; k++) q += d[k] * d[k];
    fr.push(Math.sqrt(q / n));
  }
  const picco = Math.max(...fr, 1e-6);
  const su = picco * 0.06, giu = picco * 0.045;   // l'attacco deciso, la coda più morbida (le s finali)
  let a = fr.findIndex((v) => v > su), z = fr.length - 1;
  while (z > 0 && fr[z] < giu) z--;
  if (a < 0) a = 0;
  const r = { da: Math.max(0, a * 0.01 - 0.012), a: Math.min(b.duration, (z + 1) * 0.01 + 0.015) };
  bordiCache.set(b, r);
  return r;
}
let corrente = null; // { fermo, sorgenti, timer }
export function zittisciRegistrata() {
  if (!corrente) return;
  corrente.fermo = true;
  for (const s of corrente.sorgenti) try { s.stop(); } catch (e) { /* ok */ }
  clearTimeout(corrente.timer);
  corrente.finito?.(); // chi aspettava la fine della frase non deve restare appeso
  corrente = null;
}
registraFermo(zittisciRegistrata);
// Mette in fila sull'orologio audio una serie di clip (niente setTimeout tra un pezzo e l'altro):
// ognuna parte dalla sua prima sillaba e la successiva entra appena finisce l'ultima, più la pausa.
function suonaFila(fila, stato) {
  const ctx = contesto();
  let t = ctx.currentTime + 0.03, primo = true;
  for (const { b, g } of fila) {
    const { da, a } = bordi(b);
    if (!primo) t += g;
    primo = false;
    const s = ctx.createBufferSource(), v = ctx.createGain();
    s.buffer = b;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(1, t + 0.012);
    v.gain.setValueAtTime(1, t + (a - da) - 0.02);
    v.gain.linearRampToValueAtTime(0, t + (a - da));
    s.connect(v).connect(ctx.destination);
    s.start(t, da, a - da + 0.01);
    stato.sorgenti.push(s);
    t += a - da;
  }
  return new Promise((ok) => { stato.finito = ok; stato.timer = setTimeout(ok, Math.max(0, t - ctx.currentTime) * 1000 + 30); });
}
// Dice il modello con la voce registrata. Torna una promessa, oppure null se non c'è niente di registrato.
export function diciRegistrata(modello, d, { interrompi = false } = {}) {
  if (!registrataAttiva || !indice || !voceAttiva || ACCEL > 1 || !contesto()) return null;
  const parti = scomponi(modello, d);
  if (!parti) return null;
  if (interrompi) zittisciRegistrata();
  const stato = { fermo: false, sorgenti: [], timer: 0 };
  corrente = stato;
  const pronti = parti.map((p) => (p.f ? buffer(p.f).catch(() => null) : null));
  return (async () => {
    let fila = [];
    for (let i = 0; i < parti.length; i++) {
      const p = parti[i];
      const b = p.f ? await pronti[i] : null;
      if (stato.fermo) return;
      if (b) { fila.push({ b, g: fila.length || i === 0 ? p.g : 0 }); continue; }
      // un pezzo da far dire all'iPad: prima finisce la fila registrata, poi parla la sintesi
      if (fila.length) { await suonaFila(fila, stato); fila = []; }
      if (stato.fermo) return;
      await parlaSintesi(p.t || '');
    }
    if (fila.length && !stato.fermo) await suonaFila(fila, stato);
    if (corrente === stato) corrente = null;
  })();
}
