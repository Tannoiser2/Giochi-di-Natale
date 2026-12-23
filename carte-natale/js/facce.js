// Le facce dei giocatori: disegnate in SVG, con l'espressione che cambia (normale, felice, triste, sorpreso).
const K = '#2b1300', SW = `stroke="${K}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${SW} ${x}/>`;
const c = (x, y, r, f, s = true) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${s ? SW : ''}/>`;
const linea = (d, w = 2.6, col = K) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const PELLE = '#f6c9a0', PELLE2 = '#e8ac7c';

const BERRETTO = p('M22 40 Q24 12 56 12 Q80 14 88 36 L82 42 Q76 32 74 40Z', '#c8202f') + p('M19 38 Q50 26 80 38 L80 47 Q50 36 19 47Z', '#fff') + c(87, 41, 7, '#fff');
const busto = (col, extra = '') => p('M12 104 Q14 82 38 79 L62 79 Q86 82 88 104Z', col) + extra;
const collo = (s) => p('M41 70 H59 V82 Q50 88 41 82Z', s);
const testa = (s) => c(24.5, 53, 5.5, s) + c(75.5, 53, 5.5, s) + p('M26 46 Q26 24 50 24 Q74 24 74 46 Q75 77 50 77 Q25 77 26 46Z', s);
const guance = '<circle cx="34" cy="60" r="5" fill="#e8705a" opacity=".4"/><circle cx="66" cy="60" r="5" fill="#e8705a" opacity=".4"/>';
function occhi(u) {
  if (u === 'felice') return linea('M34 51 Q39 44 44 51 M56 51 Q61 44 66 51', 3.2);
  if (u === 'triste') return c(39, 51, 3, K, false) + c(61, 51, 3, K, false) + linea('M32 45 L43 41 M68 45 L57 41') + '<path d="M66 56 Q71 63 66 65 Q61 63 66 56Z" fill="#6fc3f0" stroke="#2b6ea5" stroke-width="1.2"/>';
  if (u === 'sorpreso') return c(39, 50, 6, '#fff') + c(61, 50, 6, '#fff') + c(39, 50, 2.6, K, false) + c(61, 50, 2.6, K, false) + linea('M32 39 Q39 34 45 38 M55 38 Q61 34 68 39');
  return c(39, 50, 3.4, K, false) + c(61, 50, 3.4, K, false) + c(40, 49, 1.1, '#fff', false) + c(62, 49, 1.1, '#fff', false) + linea('M33 43 Q39 39 44 42 M56 42 Q61 39 67 43');
}
function bocca(u, y = 65) {
  if (u === 'felice') return p(`M39 ${y - 2} Q50 ${y + 1} 61 ${y - 2} Q59 ${y + 9} 50 ${y + 9} Q41 ${y + 9} 39 ${y - 2}Z`, '#8e1420');
  if (u === 'triste') return linea(`M42 ${y + 4} Q50 ${y - 3} 58 ${y + 4}`, 3);
  if (u === 'sorpreso') return `<ellipse cx="50" cy="${y + 2}" rx="4.5" ry="6" fill="#8e1420" ${SW}/>`;
  return linea(`M42 ${y} Q50 ${y + 6} 58 ${y}`, 3);
}
const naso = linea('M50 53 L47.5 59 H51');
const occhiali = (col) => `<g fill="#ffffff55" stroke="${col}" stroke-width="2.6"><circle cx="39" cy="51" r="8.5"/><circle cx="61" cy="51" r="8.5"/><path d="M47.5 50 Q50 48 52.5 50 M30.5 50 L25 48 M69.5 50 L75 48" fill="none"/></g>`;
const baffi = (col) => p('M50 60 Q43 56 34 63 Q42 67 50 63 Q58 67 66 63 Q57 56 50 60Z', col);
const barba = (col) => p('M26 50 Q24 84 50 86 Q76 84 74 50 Q71 60 62 59 Q50 55 38 59 Q29 60 26 50Z', col);
// una persona: dietro (capelli lunghi), busto, testa, viso, davanti (ciuffo, barba, cappello)
const persona = ({ s = PELLE, dietro = '', ab = '#2b6ea5', abx = '', prima = '', dopo = '', by = 65, n = naso }) => (u) => dietro + busto(ab, abx) + collo(s) + testa(s) + guance + prima + occhi(u) + n + bocca(u, by) + dopo;

const RICCI = (col) => [[24, 34, 11], [36, 22, 12], [52, 18, 12], [67, 24, 12], [77, 37, 10], [21, 50, 9], [79, 52, 9]].map(([x, y, r]) => c(x, y, r, col)).join('');
const FACCE = {
  nonna: persona({ dietro: c(50, 13, 11, '#e9e6e0') + p('M22 56 Q18 18 50 18 Q82 18 78 56Z', '#e9e6e0'), ab: '#8457a8', abx: [38, 46, 54, 62].map((x) => c(x, 84 + (x === 46 || x === 54 ? 3 : 0), 3, '#fff')).join(''), dopo: p('M26 44 Q28 26 50 27 Q72 26 74 44 Q64 33 50 33 Q36 33 26 44Z', '#e9e6e0') + occhiali('#8e1420') }),
  nonno: persona({ dietro: p('M20 58 Q16 34 28 32 V60Z M80 58 Q84 34 72 32 V60Z', '#e9e6e0'), ab: '#7a5a3a', abx: p('M38 79 L50 92 L62 79', '#fff'), dopo: baffi('#f4f1ea') + occhiali(K), by: 69 }),
  zio: persona({ s: PELLE2, ab: '#c8202f', abx: linea('M20 92 H80', 5, '#fff'), dopo: p('M25 46 Q20 18 50 17 Q80 18 75 46 Q72 34 62 34 Q46 38 36 32 Q28 36 25 46Z', '#3a2415') + baffi('#3a2415'), by: 69 }),
  zia: persona({ dietro: RICCI('#b5451f'), ab: '#1f8a70', abx: c(50, 89, 4, '#f2c14e'), dopo: p('M27 44 Q30 27 50 28 Q70 27 73 44 Q60 35 50 36 Q38 35 27 44Z', '#b5451f') + c(24, 62, 3.4, '#f2c14e') + c(76, 62, 3.4, '#f2c14e') }),
  papa: persona({ ab: '#1f5c3a', abx: p('M44 79 L50 100 L56 79Z', '#f2c14e'), prima: barba('#7a4a22'), dopo: p('M25 44 Q22 17 50 17 Q78 17 75 44 Q70 30 50 32 Q30 30 25 44Z', '#7a4a22') }),
  mamma: persona({ dietro: p('M18 82 Q14 18 50 17 Q86 18 82 82 Q70 88 66 78 L34 78 Q30 88 18 82Z', '#5a3010'), ab: '#e0607e', dopo: p('M26 48 Q26 26 52 27 Q74 27 74 48 Q66 34 46 34 Q34 36 26 48Z', '#5a3010') }),
  ragazzo: persona({ s: PELLE2, ab: '#4361ee', abx: linea('M40 82 V96 M60 82 V96', 3, '#fff'), dopo: p('M25 40 Q24 14 50 14 Q76 14 75 40 Q50 30 25 40Z', '#f2912b') + p('M68 32 Q88 30 92 40 Q80 44 70 40Z', '#c8202f') + c(50, 14, 3, '#c8202f') }),
  ragazza: persona({ dietro: p('M70 26 Q96 20 90 66 Q84 74 80 62 Q82 42 68 38Z', '#f0c24b'), ab: '#ff7f51', dopo: p('M25 46 Q22 18 50 18 Q78 18 75 46 Q70 32 58 32 Q44 40 25 46Z', '#f0c24b') + c(74, 28, 5, '#e0607e') }),
  bimbo: persona({ ab: '#06aed5', abx: linea('M18 90 Q50 80 82 90', 4, '#fff'), dopo: p('M26 42 Q24 22 44 22 L42 10 L54 20 L64 12 L62 24 Q76 28 74 42 Q60 30 50 34 Q38 30 26 42Z', '#d9822b') + [[34, 57], [38, 60], [62, 60], [66, 57]].map(([x, y]) => c(x, y, 1.1, '#b5651d', false)).join('') }),
  bimba: persona({ s: PELLE2, dietro: c(14, 48, 11, '#2b1a10') + c(86, 48, 11, '#2b1a10'), ab: '#f15bb5', dopo: p('M25 46 Q22 18 50 18 Q78 18 75 46 Q74 34 50 30 Q26 34 25 46Z', '#2b1a10') + linea('M50 19 V30', 2, '#6b4a34') + c(23, 40, 4.5, '#f2c14e') + c(77, 40, 4.5, '#f2c14e') }),
  elfo: persona({ dietro: p('M28 50 L6 38 L25 62Z M72 50 L94 38 L75 62Z', PELLE), ab: '#2e8b57', abx: p('M26 82 L34 94 L42 84 L50 96 L58 84 L66 94 L74 82Z', '#c8202f'), dopo: p('M24 40 Q32 14 66 4 Q62 16 76 40 Q50 30 24 40Z', '#2e8b57') + p('M21 38 Q50 27 79 38 L78 46 Q50 36 22 46Z', '#f2c14e') + c(67, 5, 4.5, '#f2c14e') }),
  babbo: persona({ ab: '#c8202f', abx: p('M44 79 H56 V104 H44Z', '#fff'), prima: p('M25 48 Q18 92 50 96 Q82 92 75 48 Q71 60 62 58 Q50 54 38 58 Q29 60 25 48Z', '#fff'), dopo: baffi('#fff') + BERRETTO, by: 69 }),
  renna: (u) => linea('M34 26 Q26 14 14 14 M24 16 L22 5 M66 26 Q74 14 86 14 M76 16 L78 5', 6.5, K) + linea('M34 26 Q26 14 14 14 M24 16 L22 5 M66 26 Q74 14 86 14 M76 16 L78 5', 3, '#d9a566') + busto('#a56a3a') + p('M27 40 Q8 34 10 48 Q18 54 28 48Z M73 40 Q92 34 90 48 Q82 54 72 48Z', '#a56a3a') + p('M27 44 Q26 22 50 22 Q74 22 73 44 Q76 84 50 84 Q24 84 27 44Z', '#a56a3a') + `<ellipse cx="50" cy="68" rx="18" ry="14" fill="#e6bd8c" ${SW}/>` + occhi(u) + c(50, 60, 7, '#d3202f') + c(47.5, 57.5, 2, '#fff', false) + bocca(u, 72) + p('M22 88 Q50 98 78 88 L80 96 Q50 106 20 96Z', '#2e8b57') + c(50, 98, 4, '#f2c14e'),
  pupazzo: (u) => busto('#f4fbff') + c(50, 48, 28, '#f4fbff') + occhi(u) + p('M50 54 L74 60 L50 62Z', '#f2912b') + bocca(u, 68) + p('M24 74 Q50 86 76 74 L77 84 Q50 96 23 84Z M64 82 L74 100 L62 100 L58 86Z', '#c8202f') + p('M28 26 L30 4 H70 L72 26Z', '#2b2b33') + p('M30 18 H70 L72 26 H28Z', '#c8202f') + p('M18 25 H82 V32 H18Z', '#2b2b33'),
  gatto: (u) => busto('#f2912b') + p('M26 44 L22 16 L42 28 L58 28 L78 16 L74 44 Q80 78 50 79 Q20 78 26 44Z', '#f2912b') + p('M28 32 L27 23 L35 29Z M72 32 L73 23 L65 29Z', '#ffd0b0') + linea('M50 28 V36 M43 29 V34 M57 29 V34', 3, '#b5561a') + occhi(u) + p('M46 57 H54 L50 62Z', '#e0607e') + bocca(u, 66) + linea('M30 60 L12 56 M30 65 L13 67 M70 60 L88 56 M70 65 L87 67', 2) + p('M28 80 Q50 90 72 80 L73 87 Q50 97 27 87Z', '#c8202f') + c(50, 91, 5, '#f2c14e'),
  cane: (u) => busto('#fff') + p('M26 44 Q26 20 50 20 Q74 20 74 44 Q78 80 50 80 Q22 80 26 44Z', '#fff') + p('M52 21 Q74 20 74 46 Q70 60 58 58 Q50 44 52 21Z', '#a5703f') + p('M30 26 Q8 24 10 52 Q14 66 24 58 Q28 44 34 32Z M70 26 Q92 24 90 52 Q86 66 76 58 Q72 44 66 32Z', '#7a4a22') + occhi(u) + `<ellipse cx="50" cy="60" rx="7" ry="5" fill="${K}"/>` + bocca(u, 68) + p('M28 82 Q50 92 72 82 L73 89 Q50 99 27 89Z', '#2b6ea5') + c(50, 94, 4.5, '#f2c14e'),
};
export const IDFACCE = [...Object.keys(FACCE), 'stefano'];
const POSE = { normale: 'carta', felice: 'ride', triste: 'triste', sorpreso: 'sorpreso' };
// Selfie: restano fuori dallo stato (che deve restare leggero); la TV li prende dalla scheda del giocatore.
// In 'av' c'è 'foto:<uid>:<quando>'.
const FOTO = {};
export const fotoValida = (f) => typeof f === 'string' && f.length < 60000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f);
export function registraFoto(uid, f) { if (fotoValida(f)) FOTO[uid] = f; else delete FOTO[uid]; }
export function faccia(id, umore = 'normale') {
  if (id?.startsWith('foto:')) {
    const f = FOTO[id.split(':')[1]];
    return f ? `<i class="faccia selfie u-${umore}"><img src="${f}" alt=""></i>` : `<i class="faccia"><svg viewBox="0 0 100 100" aria-hidden="true">${FACCE.pupazzo(umore)}</svg></i>`;
  }
  if (id === 'stefano') return `<i class="faccia foto"><img src="../avatar/${POSE[umore]}.webp" alt=""></i>`;
  return `<i class="faccia"><svg viewBox="0 0 100 100" aria-hidden="true">${(FACCE[id] || FACCE.zio)(umore)}</svg></i>`;
}
