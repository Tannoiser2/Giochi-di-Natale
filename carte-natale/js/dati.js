// Dati e piccoli attrezzi comuni a tutti i giochi.
const q = new URLSearchParams(location.search);
export const ACCEL = Number(q.get('veloce') || 1) || 1; // solo per le prove

export const COLORI = ['#e63946', '#2a9d8f', '#f4a261', '#457b9d', '#9b5de5', '#43aa8b', '#f15bb5', '#d4a72c',
  '#4361ee', '#bc6c25', '#06aed5', '#6fa81a', '#ff7f51', '#7d6992', '#0096b4', '#c9184a'];
export const MAX_GIOCATORI = 16;

// soldi sempre in centesimi
export function euro(c) {
  const s = (Math.abs(c) / 100).toFixed(2).replace('.', ',');
  return (c < 0 ? '-' : '') + s + ' €';
}
export const euroSegno = (c) => (c > 0 ? '+' : '') + euro(c);
export function euroParlato(c) {
  const e = Math.floor(c / 100), ct = c % 100;
  if (e === 0) return ct + ' centesimi';
  return (e === 1 ? 'un euro' : e + ' euro') + (ct ? ' e ' + ct : '');
}
// numeri casuali ripetibili: con lo stesso seme la mano si può ricostruire se la TV si ricarica
export function generatore(seme) {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function mescola(a, rnd = Math.random) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
export const caso = (a) => a[Math.floor(Math.random() * a.length)];
// divide una somma in parti uguali; i centesimi che avanzano vanno ai primi
export function dividi(tot, n) {
  const b = Math.floor(tot / n), r = tot - b * n;
  return Array.from({ length: n }, (_, i) => b + (i < r ? 1 : 0));
}
// chi paga chi, con meno passaggi possibile
export function pareggia(conti) {
  const dare = [], avere = [], out = [];
  for (const [u, c] of Object.entries(conti)) { if (c < 0) dare.push([u, -c]); else if (c > 0) avere.push([u, c]); }
  dare.sort((a, b) => b[1] - a[1]); avere.sort((a, b) => b[1] - a[1]);
  while (dare.length && avere.length) {
    const v = Math.min(dare[0][1], avere[0][1]);
    out.push({ da: dare[0][0], a: avere[0][0], v });
    if (!(dare[0][1] -= v)) dare.shift();
    if (!(avere[0][1] -= v)) avere.shift();
  }
  return out;
}
