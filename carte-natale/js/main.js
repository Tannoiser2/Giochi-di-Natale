// Avvio: TV del mazziere (?tv), telefono del giocatore (?s=CODICE) oppure pagina iniziale.
import { creaRete } from './rete.js';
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
  telecomando();
  document.body.classList.add('modo-tv');
  const [{ VistaTV }, { Mazziere }] = await Promise.all([import('./tv.js'), import('./mazziere.js')]);
  const rete = creaRete();
  await rete.init();
  const f = Mazziere.salvata();
  const vecchia = f && Date.now() - f.t < 24 * 3600e3 && Object.keys(f.S.giocatori).length ? f : null;
  radice.innerHTML = `<div class="ben inizio-tv"><img ${/^[a-z]+$/.test(SCELTO || '') ? `class="cop-inizio" src="img/cop_${SCELTO}.webp"` : 'src="../avatar/carta.webp"'} alt=""><div>${TITOLO}<div class="box">
    <p>Collega questo schermo alla TV e alza il volume.</p>
    ${vecchia ? `<button class="b oro" id="riprendi">Riprendi il tavolo ${esc(vecchia.codice)}</button>` : ''}
    <button class="b ${vecchia ? 'chiaro' : 'oro'}" id="nuova">Apri un nuovo tavolo</button></div>${altri()}</div></div>`;
  const via = (riprendi) => async () => {
    sbloccaAudio(); sbloccaVoce(); schermoAcceso();
    const d = document.documentElement;
    try { await (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d); } catch (e) { /* ok */ }
    const vista = new VistaTV(radice), z = new Mazziere(rete, vista);
    vista.z = z; window.mazziere = z;
    try {
      if (!(riprendi && await z.riprendi(vecchia))) await z.nuovaStanza();
    } catch (e) { errore(e); return; }
    if (SCELTO && !(riprendi && z.S.fase === 'gioco')) z.scegliGioco(SCELTO);
    const nb = Number(q.get('bot') || 0);
    if (nb && !riprendi) z.impostaFinti(nb);
    setVoce(z.S.cfg.voce !== false);
    impostaVoce({ nome: z.S.cfg.voceNome || '', vel: 1.05, tono: 1 });
  };
  radice.querySelector('#nuova').onclick = via(false);
  const r = radice.querySelector('#riprendi');
  if (r) r.onclick = via(true);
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
