// Le facce dei giocatori, nello stesso stile del banditore (Kling, vedi tools/facce.py), con l'espressione che cambia:
// normale, felice, triste, sorpreso.
const FACCE = ['nonna', 'nonno', 'zio', 'zia', 'papa', 'mamma', 'ragazzo', 'ragazza', 'bimbo', 'bimba', 'elfo', 'babbo', 'renna', 'pupazzo', 'gatto', 'cane'];
export const FACCEFINTI = ['nonna2', 'nonna3', 'nonno2', 'nonno3']; // solo per i giocatori finti (tools/varianti.py)
const UMORI = ['normale', 'felice', 'triste', 'sorpreso'], pronte = {};
const disegno = (id, umore) => {
  // le altre espressioni si caricano subito, così al cambio la faccia non lampeggia
  if (umore !== 'normale' || document.body?.classList.contains('modo-tv')) pronte[id] ||= UMORI.map((u) => { const i = new Image(); i.src = `img/facce/${id}_${u}.webp`; return i; });
  return `<i class="faccia"><img src="img/facce/${id}_${umore}.webp" alt=""></i>`;
};
export const IDFACCE = [...FACCE, 'stefano'];
const POSE = { normale: 'carta', felice: 'ride', triste: 'triste', sorpreso: 'sorpreso' };
// Selfie: restano fuori dallo stato (che deve restare leggero); la TV li prende dalla scheda del giocatore.
// In 'av' c'è 'foto:<uid>:<quando>'.
const FOTO = {};
export const fotoValida = (f) => typeof f === 'string' && f.length < 60000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f);
export function registraFoto(uid, f) { if (fotoValida(f)) FOTO[uid] = f; else delete FOTO[uid]; }
export function faccia(id, umore = 'normale') {
  if (id?.startsWith('foto:')) {
    const f = FOTO[id.split(':')[1]];
    return f ? `<i class="faccia selfie u-${umore}"><img src="${f}" alt=""></i>` : disegno('pupazzo', umore);
  }
  if (id === 'stefano') return `<i class="faccia foto"><img src="../avatar/${POSE[umore]}.webp" alt=""></i>`;
  return disegno(FACCE.includes(id) || FACCEFINTI.includes(id) ? id : 'zio', umore);
}
