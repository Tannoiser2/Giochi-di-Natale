// Pagina principale dei Giochi di Natale: si sceglie il gioco, si apre o si riprende il tavolo, oppure si entra col codice dal telefono.
import { ingrandisci } from './avvio.js';
import { segna, azzera, riepilogo, COLONNE } from './serata.js';
import { euro, euroSegno } from '../carte-natale/js/dati.js';
import { telecomando } from './telecomando.js';
import { qrSvg } from '../carte-natale/js/comuni.js';
import { GIOCHI } from '../carte-natale/js/giochi/elenco.js';

const TUTTI = [
  { id: 'mercante', dove: 'mercante', nome: 'Mercante in Fiera', breve: 'L\'asta delle carte, con il banditore che vi stuzzica.', cop: 'mercante/img/locandina.webp' },
  { id: 'scarabocchio', dove: 'scarabocchio', nome: 'Scarabocchio', breve: 'Il telefono senza fili disegnato: più siete, meglio è.', cop: 'scarabocchio/img/copertina.webp' },
  // ha un repo e un sito suoi: qui c'è solo il collegamento
  { id: 'febbre', dove: 'febbre', nome: 'Febbre da Cavallo', breve: 'Otto cavalli in 3D, scommesse segrete e il cronista.', cop: 'img/cop_febbre.webp', fuori: '../Febbre-da-Cavallo/', apri: 'Apri l\'ippodromo' },
  ...GIOCHI.map((g) => ({ id: g.id, dove: 'carte-natale', nome: g.nome, breve: g.breve, cop: 'carte-natale/' + g.copertina })),
];
const q = new URLSearchParams(location.search), locale = q.get('rete') ? '&rete=' + encodeURIComponent(q.get('rete')) : '', app = document.getElementById('app'), N = TUTTI.length;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// di che gioco è questo codice? torna la cartella, oppure null se la stanza non c'è
async function cartella(codice) {
  const { creaRete } = await import('../mercante/js/rete.js');
  const rete = creaRete();
  await rete.init();
  const t = await rete.get(`mercante/rooms/${codice}/stato`);
  if (!t) return await rete.get(`febbre/rooms/${codice}/host`) ? '../Febbre-da-Cavallo/telefono.html' : null;
  const s = JSON.parse(t);
  return s.app === 'carte' ? 'carte-natale' : s.gioco === 'scarabocchio' ? 'scarabocchio' : 'mercante';
}
async function entra(codice) {
  const avviso = app.querySelector('#avviso'), b = app.querySelector('#entra');
  b.disabled = true; avviso.textContent = 'Cerco il tavolo...';
  try {
    const c = await cartella(codice);
    if (c) { location.href = `${c}${c.endsWith('html') ? '' : '/'}?s=${codice}${locale}`; return; }
    avviso.textContent = `Il tavolo ${codice} non c'è: controlla le lettere sulla TV.`;
  } catch (e) { console.error(e); avviso.textContent = 'Non riesco a collegarmi. Controlla la rete e riprova.'; }
  b.disabled = false;
}

const freccia = (d) => `<svg viewBox="0 0 40 60"><path d="${d < 0 ? 'M30 8 L10 30 L30 52' : 'M10 8 L30 30 L10 52'}" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const abete = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -150 L44 -84 H22 L60 -34 H30 L74 24 H-74 L-30 -34 H-60 L-22 -84 H-44Z" fill="#123f35"/><path d="M0 -150 L44 -84 Q20 -96 0 -84 Q-20 -96 -44 -84Z M22 -84 L60 -34 Q30 -50 0 -36 Q-30 -50 -60 -34 L-22 -84Z" fill="#dcecf7" opacity=".85"/><rect x="-9" y="24" width="18" height="24" fill="#3a2216"/></g>`;
const paesaggio = `<svg class="paesaggio" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice"><path d="M0 210 Q260 90 560 190 T1140 150 T1600 200 V420 H0Z" fill="#5f86ad"/>${abete(120, 220, 0.75)}${abete(250, 190, 0.55)}${abete(1370, 200, 0.7)}${abete(1500, 215, 0.95)}${abete(1020, 175, 0.42)}${abete(640, 200, 0.4)}
  <g transform="translate(1180 150)"><path d="M-70 60 V0 L0 -46 L70 0 V60Z" fill="#6b3414"/><path d="M-88 6 L0 -58 L88 6 L70 12 L0 -40 L-70 12Z" fill="#f4f9fd"/><rect x="-46" y="14" width="30" height="26" fill="#ffd56b"/><rect x="16" y="14" width="30" height="26" fill="#ffd56b"/><rect x="34" y="-54" width="18" height="30" fill="#7d4a2a"/></g>
  <path d="M0 290 Q330 180 760 270 T1600 250 V420 H0Z" fill="#c4daec"/><path d="M0 340 Q420 270 860 330 T1600 320 V420 H0Z" fill="#f7fbff"/></svg>`;
const luci = `<div class="luci">${Array.from({ length: 28 }, (_, i) => `<i style="--n:${i};left:${(i + 0.5) * 100 / 28}%;top:${10 + 14 * Math.sin((i % 7) / 7 * Math.PI)}px;background:hsl(${i * 67} 88% 60%)"></i>`).join('')}</div>`;
const neve = `<div class="neve">${Array.from({ length: 46 }, (_, i) => `<i style="left:${(i * 61.8) % 100}%;--g:${3 + (i * 7) % 6}px;animation-duration:${9 + (i * 5) % 11}s;animation-delay:${-(i * 3.7) % 20}s"></i>`).join('')}</div>`;

app.innerHTML = `${paesaggio}${neve}${luci}
  <header><h1>Giochi di Natale</h1><p>La TV è il tavolo, ogni telefono è la tua mano</p></header>
  <section class="codice"><div id="aperto"></div><div id="entrare"><h2>Entra col codice</h2><div class="riga"><input id="codice" maxlength="4" placeholder="CODICE" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Codice del tavolo"><button id="entra">Entra</button></div><p id="avviso">Sono le quattro lettere sulla TV. Oppure inquadra il QR.</p></div></section>
  <main><div class="giostra"><button class="freccia" data-v="-1" aria-label="gioco prima">${freccia(-1)}</button><div class="palco">${TUTTI.map((g) => `<button class="cop" aria-label="${esc(g.nome)}"><img src="${g.cop}" alt="${esc(g.nome)}" draggable="false"></button>`).join('')}</div><button class="freccia" data-v="1" aria-label="gioco dopo">${freccia(1)}</button></div></main>
  <section class="scelta"><h2 id="nome"></h2><p id="breve"></p><div id="azioni"></div></section>
  <img class="avatar" src="avatar/mercato.webp" alt=""><button id="conti" hidden>Conti della serata</button><section class="foglio" id="foglio" hidden></section>`;

// il carosello: frecce, trascinamento, tastiera; la copertina al centro apre il gioco
const palco = app.querySelector('.palco'), cop = [...palco.children];
let ora = 0;
try { ora = Math.max(0, TUTTI.findIndex((g) => g.id === (q.get('gioco') || localStorage.getItem('gdn_ultimo')))); } catch (e) { /* ok */ }

// ---- tavoli già aperti da questo schermo: quello delle carte vale per tutti i giochi di carte
const tavoli = {}, ORE = 3600e3, leggi = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const riassunto = (codice, S, inCorso) => { const n = Object.values(S.giocatori || {}).map((g) => g.nome); return n.length ? { codice, nomi: n, inCorso, gioco: S.gioco } : null; };
async function cercaTavoli() {
  app.querySelector('#conti').hidden = !riepilogo().giochi.length;
  const c = leggi('cdn_partita'), s = leggi('scar_partita'), m = localStorage.getItem('mif_tv');
  tavoli['carte-natale'] = c && Date.now() - c.t < 24 * ORE ? riassunto(c.codice, c.S, c.S.fase === 'gioco') : null;
  tavoli.scarabocchio = s && Date.now() - s.t < 6 * ORE ? riassunto(s.S.codice, s.S, !['attesa', 'fine'].includes(s.S.fase)) : null;
  comandi();
  if (!m) return;
  try { // lo stato del Mercante sta solo sul server
    const { creaRete } = await import('../mercante/js/rete.js'), rete = creaRete();
    await rete.init();
    const S = JSON.parse(await rete.get(`mercante/rooms/${m}/stato`) || 'null');
    tavoli.mercante = S && S.fase !== 'fine' && await rete.get(`mercante/rooms/${m}/host`) === rete.uid ? riassunto(m, S, S.fase !== 'attesa') : null;
    comandi();
  } catch (e) { console.warn(e); }
}
let mostrato = '', colCodice = false;
function comandi() {
  const g = TUTTI[ora], T = tavoli[g.dove], carte = g.dove === 'carte-natale', nome = (id) => TUTTI.find((x) => x.id === id)?.nome || '';
  const az = T ? `<button id="apri">${T.inCorso ? `Riprendi ${carte ? nome(T.gioco) : 'la partita'}` : `Continua al tavolo ${T.codice}`}</button><button id="nuovo">Nuovo tavolo</button>` : `<button id="apri">${g.apri || 'Apri un tavolo'}</button>`;
  const vedi = T && !colCodice, ap = vedi ? `<h2>Tavolo aperto</h2><div class="stanza"><div class="qr">${qrSvg(new URL(`${g.dove}/?s=${T.codice}${locale}`, location.href.split('?')[0]).href)}</div><div><b>${T.codice}</b><span>${T.nomi.length} ${T.nomi.length === 1 ? 'giocatore' : 'giocatori'}</span></div></div><button id="altrocodice">Entra con un altro codice</button>` : '';
  if (mostrato === az + ap) return;
  mostrato = az + ap;
  app.querySelector('#azioni').innerHTML = az; app.querySelector('#aperto').innerHTML = ap; app.querySelector('#entrare').hidden = !!vedi; app.classList.toggle('con-tavolo', !!vedi);
  app.querySelector('#apri').onclick = apri;
  const n = app.querySelector('#nuovo'), a = app.querySelector('#altrocodice');
  if (n) n.onclick = () => { if (T.inCorso && !n.dataset.si) { n.dataset.si = 1; n.textContent = 'Sicuro?'; setTimeout(() => { mostrato = ''; comandi(); }, 4000); } else vai(g, 'nuovo'); };
  if (a) a.onclick = () => { colCodice = true; comandi(); };
}
function vai(g, come) {
  try { localStorage.setItem('gdn_ultimo', g.id); } catch (e) { /* ok */ }
  if (g.fuori) { dentro(g.fuori, g.id); return; }
  const T = tavoli[g.dove], id = come === 'riprendi' && T.inCorso && T.gioco ? T.gioco : g.id, extra = ['bot', 'veloce'].map((k) => (q.get(k) ? `&${k}=${q.get(k)}` : '')).join('');
  dentro(`${g.dove}/?tv${g.dove === 'carte-natale' ? `&gioco=${id}` : ''}&apri=${come}${locale}${extra}`, g.id);
}
// ---- il gioco si apre in un riquadro grande come lo schermo: cambiando pagina il browser chiuderebbe lo schermo intero
let quadro = null;
function dentro(url, id, ripreso = false) {
  quadro?.remove();
  quadro = document.createElement('div');
  quadro.className = 'quadro';
  quadro.innerHTML = '<p>Apro il gioco...</p><iframe title="gioco" allow="autoplay; fullscreen; screen-wake-lock"></iframe>';
  const f = quadro.querySelector('iframe'), fuori = url.startsWith('../');
  document.body.appendChild(quadro);
  f.src = url;
  f.onload = () => { try { f.contentWindow.focus(); if (fuori) esci(f.contentWindow, id); } catch (e) { /* ok */ } };
  app.inert = true; setTimeout(() => { if (quadro) app.style.visibility = 'hidden'; }, 600);
  if (!ripreso) { ingrandisci(); history.pushState({ vai: url.replace('apri=nuovo', 'apri=riprendi').replace(/&bot=\d+/, ''), id }, ''); }
}
function chiudi(id) {
  if (!quadro) return;
  try { quadro.querySelector('iframe').contentWindow.speechSynthesis?.cancel(); } catch (e) { /* ok */ }
  quadro.remove(); quadro = null; app.inert = false; app.style.visibility = '';
  const n = TUTTI.findIndex((g) => g.id === id); if (n >= 0) ora = n;
  colCodice = false; posa(); cercaTavoli();
  if (history.state?.vai) history.back();
}
// Febbre da Cavallo non ha un suo «Cambia gioco»: toccando lo schermo il pulsante compare per qualche secondo
function esci(w, id) {
  const b = document.createElement('button'); b.className = 'esci'; b.textContent = 'Cambia gioco';
  quadro.appendChild(b);
  let t = 0;
  const mostra = () => { b.classList.add('vis'); clearTimeout(t); t = setTimeout(() => { b.classList.remove('vis'); b.textContent = 'Cambia gioco'; delete b.dataset.si; }, 4000); };
  for (const e of ['pointerdown', 'pointermove', 'keydown']) w.addEventListener(e, mostra, true);
  b.onclick = () => { if (b.dataset.si) chiudi(id); else { b.dataset.si = 1; mostra(); b.textContent = 'Sicuro? La corsa si chiude'; } };
  // lo schermo intero lo tiene già la pagina principale: se lo prendesse il gioco, chiudendolo si perderebbe
  w.Element.prototype.requestFullscreen = w.Element.prototype.webkitRequestFullscreen = () => Promise.resolve();
  mostra();
  // l'ippodromo racconta lo stato ai telefoni passando di qui: a corsa finita si prende il saldo per i conti della serata
  const fr = w.FR, stato = fr?.stato;
  if (stato) fr.stato = (j) => {
    try {
      const S = JSON.parse(j);
      if (S.fase === 'fine' && !S.giocatori.some((g) => g.uid.startsWith('bot'))) segna(`febbre:${fr.codice()}`, Object.fromEntries(S.giocatori.map((g) => [g.uid, { nome: g.base || g.nome, colore: '#d9a83a', c: Math.round(g.saldo * 100) }])));
    } catch (e) { console.warn(e); }
    return stato(j);
  };
}
// ---- i conti di tutti i giochi in una pagina sola
function conti() {
  const R = riepilogo(), f = app.querySelector('#foglio'), piu = R.giochi.length > 1, cl = (c) => (c > 0 ? 'pos' : c < 0 ? 'neg' : ''), et = (p) => `<b style="--c:${p.colore}">${esc(p.nome)}</b>`;
  f.innerHTML = `<h2>I conti della serata</h2><div class="due ${R.gente.length > 8 ? 'fitto' : ''}"><table><tr><th></th>${piu ? R.giochi.map((g) => `<th>${COLONNE[g]}</th>`).join('') : ''}<th>${piu ? 'Totale' : COLONNE[R.giochi[0]] || ''}</th></tr>
    ${R.gente.map((p) => `<tr><td>${et(p)}</td>${piu ? R.giochi.map((g) => `<td class="${cl(p.per[g])}">${p.per[g] ? euroSegno(p.per[g]) : '-'}</td>`).join('') : ''}<td class="tot ${cl(p.tot)}">${euroSegno(p.tot)}</td></tr>`).join('')}</table>
    <div class="pari"><h3>Per pareggiare</h3>${R.pari.map((x) => `<p>${et(x.da)} dà <strong>${euro(x.v)}</strong> a ${et(x.a)}</p>`).join('') || '<p>Siete tutti pari.</p>'}${R.avanzo > 0 ? `<p>Nel salvadanaio restano ${euro(R.avanzo)}.</p>` : ''}</div></div>
    <div class="sotto"><button id="chiudi">Chiudi</button><button id="azzera">Azzera i conti</button></div>`;
  f.hidden = false;
  f.querySelector('#chiudi').onclick = () => { f.hidden = true; cercaTavoli(); };
  f.querySelector('#azzera').onclick = (e) => { const b = e.target; if (b.dataset.si) { azzera(); f.hidden = true; cercaTavoli(); } else { b.dataset.si = 1; b.textContent = 'Sicuro? Si riparte da zero'; } };
}
window.giochiDiNatale = { chiudi };
addEventListener('popstate', () => { if (quadro && !history.state?.vai) chiudi(TUTTI[ora].id); });
addEventListener('keydown', () => { if (quadro && document.activeElement?.className !== 'esci') quadro.querySelector('iframe').contentWindow.focus(); });
const apri = () => { const g = TUTTI[ora]; vai(g, tavoli[g.dove] ? 'riprendi' : 'nuovo'); };
function posa(tira = 0) {
  const L = cop[0].offsetWidth, posti = cop.map(() => 0);
  cop.forEach((e, i) => {
    let d = (((i - ora) % N) + N) % N; if (d > N / 2) d -= N; d += tira;
    const a = Math.abs(d), x = Math.sign(d) * L * (a <= 1 ? a * 0.84 : 0.84 + (a - 1) * 0.54), sc = Math.max(0.4, 1 - a * 0.17), prima = Number(e.dataset.x || 0);
    posti[i] = a; e.dataset.x = x;
    e.classList.toggle('salta', Math.abs(prima - x) > L * 2.2); // passa dietro: niente corsa da un lato all'altro
    e.style.transform = `translate(-50%,-50%) translateX(${x}px) rotate(${d * 2.2}deg) scale(${sc})`;
    e.style.zIndex = 20 - Math.round(a * 2); e.style.opacity = a > 3.6 ? 0 : 1; e.style.filter = `brightness(${Math.max(0.5, 1 - a * 0.16)})`;
    e.classList.toggle('centro', a < 0.5);
  });
  app.querySelector('#nome').textContent = TUTTI[ora].nome; app.querySelector('#breve').textContent = TUTTI[ora].breve; comandi();
}
const gira = (d) => { ora = (((ora + d) % N) + N) % N; posa(); };
let x0 = null, tirato = false;
palco.onpointerdown = (e) => { x0 = e.clientX; tirato = false; };
palco.onpointermove = (e) => { if (x0 === null) return; const d = e.clientX - x0; if (!tirato && Math.abs(d) > 10) { tirato = true; palco.setPointerCapture(e.pointerId); palco.classList.add('tira'); } if (tirato) posa(d / (cop[0].offsetWidth * 0.84)); };
palco.onpointerup = palco.onpointercancel = (e) => { if (x0 === null) return; const d = e.clientX - x0, P = cop[0].offsetWidth * 0.84; x0 = null; palco.classList.remove('tira'); if (tirato) gira(Math.abs(d) < P * 0.16 ? 0 : -(Math.round(d / P) || Math.sign(d))); };
cop.forEach((e, i) => { e.onclick = () => { if (tirato) { tirato = false; return; } if (i === ora) apri(); else { ora = i; posa(); } }; });
app.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => gira(Number(b.dataset.v)); });
const campo = app.querySelector('#codice'), invia = () => { const c = campo.value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 4) entra(c); else { app.querySelector('#avviso').textContent = 'Servono quattro lettere.'; campo.focus(); } };
app.querySelector('#entra').onclick = invia; app.querySelector('#conti').onclick = conti;
campo.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') invia(); };
telecomando();
addEventListener('resize', () => posa());
addEventListener('pageshow', () => { app.querySelector('#entra').disabled = false; cercaTavoli(); });
posa(); cercaTavoli();
// un vecchio collegamento con il codice (?s=ABCD) porta al gioco giusto
if (q.get('s')) { campo.value = q.get('s').toUpperCase().slice(0, 4); invia(); }
// la pagina si è ricaricata con un gioco aperto: si rientra subito
else if (history.state?.vai) { const n = TUTTI.findIndex((g) => g.id === history.state.id); if (n >= 0) { ora = n; posa(); } dentro(history.state.vai, history.state.id, true); }
