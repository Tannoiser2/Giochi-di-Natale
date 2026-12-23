// Avvio: TV (?tv), telefono (?s=CODICE) oppure pagina iniziale.
import { creaRete } from './rete.js';
import { telecomando } from '../../js/telecomando.js';
import { esc, schermoAcceso } from './comuni.js';
import { sbloccaAudio, sbloccaVoce } from './suoni.js';

const q = new URLSearchParams(location.search), r = document.getElementById('app');
const testa = '<h1 class="titolo">Scarabocchio</h1><p class="sotto">il telefono senza fili disegnato</p>';
const altri = () => '<p class="torna"><a href="../">Tutti i giochi di Natale</a></p>';
async function tv() {
  telecomando('#e0102f', '#ff9a3d'); // i pannelli qui sono chiari
  const [{ Vista }, { Partita, MEMORIA }] = await Promise.all([import('./tv.js'), import('./partita.js')]);
  const rete = creaRete(); await rete.init();
  let m = null;
  try { m = JSON.parse(localStorage.getItem(MEMORIA)); if (!m || Date.now() - m.t > 6 * 3600e3 || !Object.keys(m.S.giocatori).length || (await rete.get(`mercante/rooms/${m.S.codice}/host`)) !== rete.uid) m = null; } catch (e) { m = null; }
  r.innerHTML = `<div class="tel">${testa}<div class="foglietto"><h2>Lo schermo della TV</h2><p>Collega questo schermo alla TV e alza il volume.</p><button class="tasto" id="nuova">Apri una partita</button>${m ? `<button class="tasto chiaro" id="riprendi">Riprendi la partita ${esc(m.S.codice)}</button>` : ''}</div>${altri()}</div>`;
  const via = (rip) => async () => {
    sbloccaAudio(); sbloccaVoce(); schermoAcceso();
    const d = document.documentElement;
    try { await (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d); } catch (e) { /* ok */ }
    document.body.classList.add('modo-tv');
    const v = new Vista(r), g = new Partita(rete, v); v.g = g; window.partita = g;
    if (rip) g.riprendi(m); else { await g.nuovaStanza(); if (q.get('bot')) g.finti(Number(q.get('bot'))); }
  };
  r.querySelector('#nuova').onclick = via(false);
  if (m) r.querySelector('#riprendi').onclick = via(true);
}
async function telefono(c) {
  const { Telefono } = await import('./telefono.js');
  const rete = creaRete(); await rete.init();
  window.telefono = new Telefono(rete, r, c.toUpperCase()); await window.telefono.avvia();
}
function inizio() {
  r.innerHTML = `<div class="tel">${testa}<div class="foglietto"><h2>Entra col codice</h2><input id="codice" maxlength="4" placeholder="CODICE" autocapitalize="characters" autocomplete="off"><button class="tasto" id="ok">Entra</button></div>
    <div class="foglietto"><h2>Sei tu che ospiti?</h2><a class="tasto chiaro" href="?tv">Apri lo schermo della TV</a></div>${altri()}</div>`;
  const i = r.querySelector('#codice'), vai = () => { const c = i.value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 4) location.search = '?s=' + c; else i.focus(); };
  r.querySelector('#ok').onclick = vai; i.onkeydown = (e) => { if (e.key === 'Enter') vai(); };
}
(async () => {
  try { if (q.has('tv')) await tv(); else if (q.get('s')) await telefono(q.get('s')); else inizio(); } catch (e) {
    console.error(e);
    r.innerHTML = `<div class="tel">${testa}<div class="foglietto"><h2>Niente collegamento</h2><p>${esc(e?.message || e)}</p><a class="tasto" href="${esc(location.href)}">Riprova</a></div></div>`;
  }
})();
