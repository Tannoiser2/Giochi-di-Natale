// Il conto unico della serata, sullo schermo che fa da tavolo: ogni gioco ci scrive quanto ha vinto o perso ognuno.
// Una fonte è un tavolo di carte o un ippodromo (il saldo si aggiorna) oppure una singola fiera del Mercante.
// Soldi in centesimi. I giocatori finti non ci entrano: le partite di prova non contano.
import { pareggia } from '../carte-natale/js/dati.js';
const CHIAVE = 'gdn_serata', DURA = 18 * 3600e3;
export const COLONNE = { carte: 'Carte', mercante: 'Mercante', febbre: 'Febbre' };

function leggi() {
  try { const d = JSON.parse(localStorage.getItem(CHIAVE)); if (d && Date.now() - d.t < DURA) return d; } catch (e) { /* ok */ }
  return { t: 0, fonti: {} };
}
const scrivi = (d) => { d.t = Date.now(); try { localStorage.setItem(CHIAVE, JSON.stringify(d)); } catch (e) { /* ok */ } };

// voci: { uid: { nome, colore, c } }
export function segna(fonte, voci) {
  const d = leggi(), f = d.fonti[fonte], v = JSON.stringify(voci);
  if (f ? JSON.stringify(f.voci) === v : !Object.values(voci).some((x) => x.c)) return;
  d.fonti[fonte] = { voci, base: f?.base || {} };
  scrivi(d);
}
// si riparte da zero: i saldi già accumulati dai tavoli aperti diventano il nuovo punto di partenza
export function azzera() {
  const d = leggi();
  for (const f of Object.values(d.fonti)) f.base = Object.fromEntries(Object.entries(f.voci).map(([u, x]) => [u, x.c]));
  scrivi(d);
}
// Una riga per persona. Il telefono è lo stesso in tutti i giochi (stesso uid); se cambia, si riconosce dal nome,
// purché le due voci non siano sedute allo stesso tavolo.
export function riepilogo() {
  const gente = [], piatto = (n) => n.trim().toLowerCase();
  for (const [k, f] of Object.entries(leggi().fonti)) {
    const gioco = k.split(':')[0], voci = Object.entries(f.voci);
    for (const [u, x] of voci) {
      const p = gente.find((g) => g.uids.has(u)) || gente.find((g) => piatto(g.nome) === piatto(x.nome) && !g.fonti.has(k) && !voci.some(([w]) => w !== u && g.uids.has(w)))
        || (gente.push({ nome: x.nome, colore: x.colore, uids: new Set(), fonti: new Set(), per: {}, tot: 0 }), gente[gente.length - 1]);
      const c = x.c - (f.base[u] || 0);
      p.uids.add(u); p.fonti.add(k); p.colore ||= x.colore;
      p.per[gioco] = (p.per[gioco] || 0) + c; p.tot += c;
    }
  }
  gente.sort((a, b) => b.tot - a.tot);
  const giochi = Object.keys(COLONNE).filter((g) => gente.some((p) => p.per[g]));
  return { gente, giochi, avanzo: -gente.reduce((a, p) => a + p.tot, 0), pari: pareggia(Object.fromEntries(gente.map((p, i) => [i, p.tot]))).map((x) => ({ da: gente[x.da], a: gente[x.a], v: x.v })) };
}
export const totale = (u) => riepilogo().gente.find((p) => p.uids.has(u))?.tot;
