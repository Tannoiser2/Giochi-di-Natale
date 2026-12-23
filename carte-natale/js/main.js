// Avvio: TV del mazziere (?tv), telefono del giocatore (?s=CODICE) oppure pagina iniziale.
import { creaRete } from './rete.js';
import { daCasa, aperto, alPrimoTocco } from '../../js/avvio.js';
import { telecomando } from '../../js/telecomando.js';
import { esc, schermoAcceso } from './comuni.js';
import { sbloccaAudio, sbloccaVoce, setVoce, impostaVoce } from './suoni.js';

const q = new URLSearchParams(location.search);
const radice = document.getElementById('app');
const SCELTO = q.get('gioco');
const TITOLO = '<h1>Carte di Natale</h1><div class="sottotitolo">il tavolo delle feste</div>';
const altri = () => '<p class="altri"><a href="../">Tutti i giochi di Natale</a></p>';

function errore(e) {
  console.error(e);
  radice.innerHTML = `<div class="ben">${TITOLO}<div class="box"><h2>Ops, niente collegamento</h2>
    <p>Non riesco a collegarmi al tavolo. Controlla la connessione e riprova.</p><p class="piccolo">${esc(e?.message || e)}</p>
    <a class="b oro" href="${esc(location.href)}">Riprova</a></div></div>`;
}

async function tv() {
  const come = daCasa(q, SCELTO);
  if (!come) return;
  telecomando();
  document.body.classList.add('modo-tv');
  const [{ VistaTV }, { Mazziere }] = await Promise.all([import('./tv.js'), import('./mazziere.js')]);
  const rete = creaRete();
  await rete.init();
  sbloccaAudio(); schermoAcceso(); alPrimoTocco(() => { sbloccaAudio(); sbloccaVoce(); schermoAcceso(); });
  const vista = new VistaTV(radice), z = new Mazziere(rete, vista);
  vista.z = z; window.mazziere = z;
  const ripreso = come === 'riprendi' && await z.riprendi(Mazziere.salvata());
  if (!ripreso) await z.nuovaStanza();
  if (!(ripreso && z.S.fase === 'gioco')) z.scegliGioco(SCELTO || z.S.gioco);
  const nb = Number(q.get('bot') || 0);
  if (nb && !ripreso) z.impostaFinti(nb);
  setVoce(z.S.cfg.voce !== false);
  impostaVoce({ nome: z.S.cfg.voceNome || '', vel: 1.05, tono: 1 });
  aperto(q);
}

async function telefono(codice) {
  document.body.classList.add('modo-tel');
  const { Telefono } = await import('./giocatore.js');
  const rete = creaRete();
  await rete.init();
  window.telefono = new Telefono(rete, radice, codice.toUpperCase());
  await window.telefono.avvia();
}

function inizio() {
  document.body.classList.add('modo-tel');
  let ultima = null;
  try { ultima = localStorage.getItem('cdn_ultima'); } catch (e) { /* ok */ }
  radice.innerHTML = `<div class="ben">${TITOLO}
    <div class="box"><h2>Siediti al tavolo</h2>
      <input id="codice" maxlength="4" placeholder="CODICE" autocapitalize="characters" autocomplete="off">
      <button class="b oro" id="entra">Entra</button>
      ${ultima ? `<a class="piccolo" href="?s=${esc(ultima)}">torna al tavolo ${esc(ultima)}</a>` : ''}</div>
    <div class="box"><h2>Sei alla TV?</h2><a class="b chiaro" href="?tv">Apri il tavolo sulla TV</a></div>${altri()}</div>`;
  const i = radice.querySelector('#codice');
  const vai = () => {
    const c = i.value.trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (c.length === 4) location.search = '?s=' + c + (q.get('rete') ? '&rete=' + q.get('rete') : ''); else i.focus();
  };
  radice.querySelector('#entra').onclick = vai;
  i.onkeydown = (e) => { if (e.key === 'Enter') vai(); };
}

(async () => {
  try {
    if (q.has('tv')) await tv(); else if (q.get('s')) await telefono(q.get('s')); else inizio();
  } catch (e) { errore(e); }
})();
