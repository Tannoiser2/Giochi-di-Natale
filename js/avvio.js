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
// I giochi si aprono dentro la pagina principale, che resta a schermo intero: è il suo documento che va ingrandito.
const casa = () => { try { return parent !== window && parent.giochiDiNatale ? parent : null; } catch (e) { return null; } };
const foglio = () => casa()?.document || document;
export const intero = () => !!(foglio().fullscreenElement || foglio().webkitFullscreenElement);
export function ingrandisci() {
  const d = foglio().documentElement;
  if (!intero()) try { (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d)?.catch?.(() => {}); } catch (e) { /* ok */ }
}
export function schermoIntero() { const d = foglio(); if (intero()) (d.exitFullscreen || d.webkitExitFullscreen)?.call(d); else ingrandisci(); }
// torna alla scelta del gioco, lasciando il tavolo aperto
export function tornaACasa(id) {
  const c = casa(), r = new URLSearchParams(location.search).get('rete');
  if (c) c.giochiDiNatale.chiudi(id); else location.href = `../?gioco=${id}${r ? '&rete=' + r : ''}`;
}
// audio e schermo intero il browser li concede solo dopo un tocco: al primo sullo schermo si sbloccano
export function alPrimoTocco(sblocca) {
  const f = (e) => {
    if (e.type === 'keydown' && e.key === 'Escape') return;
    removeEventListener('pointerup', f, true); removeEventListener('keydown', f, true);
    sblocca(); ingrandisci();
  };
  addEventListener('pointerup', f, true); addEventListener('keydown', f, true);
}
