// Passaggio dalla pagina principale (dove si sceglie il gioco e si apre o riprende il tavolo) alla TV del gioco.
// Torna 'nuovo' o 'riprendi'; se manca, si va a sceglierlo nella pagina principale.
export function daCasa(q, id) {
  const a = q.get('apri');
  if (a === 'nuovo' || a === 'riprendi') return a;
  location.replace(`../${id ? `?gioco=${id}` : ''}${q.get('rete') ? `${id ? '&' : '?'}rete=${q.get('rete')}` : ''}`);
  return null;
}
// da qui in poi ricaricare la pagina riprende questo tavolo, non ne apre un altro
export function aperto(q) {
  q.set('apri', 'riprendi'); q.delete('bot');
  history.replaceState(null, '', '?' + q.toString().replace(/^tv=(&|$)/, 'tv$1'));
}
// audio e schermo intero il browser li concede solo dopo un tocco: al primo sullo schermo si sbloccano
export function alPrimoTocco(sblocca) {
  const f = (e) => {
    if (e.type === 'keydown' && e.key === 'Escape') return;
    removeEventListener('pointerup', f, true); removeEventListener('keydown', f, true);
    sblocca();
    const d = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) try { (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d)?.catch?.(() => {}); } catch (x) { /* ok */ }
  };
  addEventListener('pointerup', f, true); addEventListener('keydown', f, true);
}
