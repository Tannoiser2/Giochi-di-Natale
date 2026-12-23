// TOMBOLA - il tabellone sulla TV, le cartelle sui telefoni, i numeri chiamati con la smorfia. Premi: ambo, terno,
// quaterna, cinquina e tombola. Con l'opzione «bugiarda» si può dichiarare anche quello che non si ha: chi non ci
// crede tocca «Dubito!» e chi ha torto paga una quota. Con il «girotondo» a ogni numero le cartelle passano al vicino:
// a destra se è pari, a sinistra se è dispari. Chi arriva tardi compra la cartella a partita iniziata.
import { mescola, dividi, euro, ACCEL } from '../dati.js';
import { esc } from '../comuni.js';
import { faccia } from '../facce.js';
import { elenco } from './salta.js';
import { soldi } from './minmax.js';
import { et } from './lasvegas.js';
import { MANI } from '../voli.js';

export const PREMI = ['Ambo', 'Terno', 'Quaterna', 'Cinquina', 'Tombola'], PARTI = [10, 15, 20, 25];
const FIGURE = ['l\'Italia', 'la bambina', 'la gatta', 'il maiale', 'la mano', 'quella che guarda a terra', 'il vaso', 'la Madonna', 'la figliolanza', 'i fagioli',
  'i topolini', 'il soldato', 'Sant\'Antonio', 'l\'ubriaco', 'il ragazzo', 'il sedere', 'la disgrazia', 'il sangue', 'la risata', 'la festa',
  'la donna nuda', 'il pazzo', 'lo scemo', 'le guardie', 'Natale', 'Nannina', 'il vaso da notte', 'il seno', 'il padre dei bambini', 'le palle del tenente',
  'il padrone di casa', 'il capitone', 'gli anni di Cristo', 'la testa', 'l\'uccellino', 'le nacchere', 'il monaco', 'le botte', 'il nodo alla gola', 'la noia',
  'il coltello', 'il caffè', 'la donna al balcone', 'le prigioni', 'il vino buono', 'i soldi', 'il morto', 'il morto che parla', 'il pezzo di carne', 'il pane',
  'il giardino', 'la mamma', 'il vecchio', 'il cappello', 'la musica', 'la caduta', 'il gobbo', 'il pacchetto', 'i peli', 'il lamento',
  'il cacciatore', 'il morto ammazzato', 'la sposa', 'la marsina', 'il pianto', 'le due zitelle', 'il totano nella chitarra', 'la zuppa cotta', 'sottosopra', 'il palazzo',
  'l\'uomo da poco', 'lo stupore', 'l\'ospedale', 'la grotta', 'Pulcinella', 'la fontana', 'le gambe delle donne', 'la bella figliola', 'il ladro', 'la bocca',
  'i fiori', 'la tavola imbandita', 'il maltempo', 'la chiesa', 'le anime del purgatorio', 'la bottega', 'i pidocchi', 'i caciocavalli', 'la vecchia', 'la paura'];
export const figura = (n) => FIGURE[n - 1];
const SPECIALI = { 17: 'tm17', 25: 'tm25', 32: 'tm32', 42: 'tm42', 45: 'tm45', 46: 'tm46', 48: 'tm48', 52: 'tm52', 77: 'tm77', 82: 'tm82', 90: 'tm90' };
const colonna = (n) => Math.min(8, Math.floor(n / 10));

// una cartella: tre righe da cinque numeri, da uno a tre per colonna, una decina per colonna
export function cartella(rnd) {
  for (;;) {
    const per = Array(9).fill(1);
    for (let k = 0; k < 6;) { const c = Math.floor(rnd() * 9); if (per[c] < 3) { per[c]++; k++; } }
    const righe = [[], [], []];
    const ord = mescola([...per.keys()], rnd).sort((a, b) => per[b] - per[a]);
    let ok = true;
    for (const c of ord) {
      const libere = mescola([0, 1, 2], rnd).sort((a, b) => righe[a].length - righe[b].length).filter((r) => righe[r].length < 5).slice(0, per[c]);
      if (libere.length < per[c]) { ok = false; break; }
      const da = c ? c * 10 : 1, quanti = c === 0 ? 9 : c === 8 ? 11 : 10;
      const nn = mescola(Array.from({ length: quanti }, (_, i) => da + i), rnd).slice(0, per[c]).sort((a, b) => a - b);
      libere.sort((a, b) => a - b).forEach((r, i) => righe[r].push(nn[i]));
    }
    if (ok) return righe.map((r) => r.sort((a, b) => a - b));
  }
}
// la fila migliore di un giocatore: [segnati, cartella, riga]; per la tombola conta tutta la cartella
export function meglio(cartelle, usciti, tombola = false) {
  let b = [-1, 0, 0];
  cartelle.forEach((c, i) => { if (tombola) { const k = c.flat().filter((n) => usciti.includes(n)).length; if (k > b[0]) b = [k, i, null]; } else c.forEach((r, j) => { const k = r.filter((n) => usciti.includes(n)).length; if (k > b[0]) b = [k, i, j]; }); });
  return b;
}
const vero = (m, u, p = m.premio) => meglio(m.cart[u], m.usciti, p === 4)[0] >= (p === 4 ? 15 : p + 2);
// chi arriva tardi paga solo la parte dei premi ancora in gioco
export const ridotta = (m, quota) => (m.premio > 3 ? 30 : 100 - PARTI.slice(0, m.premio).reduce((a, b) => a + b, 0)) * quota / 100;
const arrotonda = (v) => Math.ceil(v / 5) * 5;

async function prepara(z) { z.S.m = { nMano: 0 }; }

async function mano(z) {
  const S = z.S, c = S.cfg.tombola, P = z.presenti();
  if (P.length < 2) { await z.di('pochi', { k: 2 }); return false; }
  const m = S.m = { nMano: S.m.nMano + 1, id: Math.floor(z.rnd() * 1e9), fase: 'cartelle', fila: P, cart: {}, entrato: {}, usciti: [], premio: 0, premi: PREMI.map(() => ({ v: 0, uids: [] })), vinto: {}, detto: {}, dice: null, mostra: null, bugie: [], bugiarda: c.bugie, giro: c.gira, gira: null };
  S.versato = {};
  const tutti = [...P]; // i telefoni leggono S.m.fila: la si tocca solo quando qualcuno compra
  await z.di(c.bugie ? 'tmInizioBugie' : 'tmInizio', { cifra: c.quota });
  const max = c.gira ? 1 : c.max; // nel girotondo una cartella a testa, altrimenti gli scambi non sarebbero alla pari
  const r = max > 1 ? await z.domanda(tutti, 'cartelle', { max, quota: c.quota }, { valida: (_, x) => (Number.isInteger(x) && x > 0 && x <= max ? x : undefined), predef: () => 1, bot: () => 1 + Math.floor(Math.random() * max) }) : {};
  const compra = (u, k, prezzo) => { m.cart[u] = Array.from({ length: k }, () => cartella(z.rnd)); z.paga(u, k * prezzo); m.entrato[u] = m.usciti.length; z.evento('compra', { uid: u, k }); };
  for (const u of tutti) { compra(u, r[u] || 1, c.quota); await z.attendi(180); }
  z.suona('moneta');
  const tot = S.piatto, passo = tot >= 200 ? 5 : 1;
  PARTI.forEach((p, i) => { m.premi[i].v = Math.floor(tot * p / 100 / passo) * passo; });
  const quotaTombola = () => { m.premi[4].v = S.piatto - m.premi.slice(m.premio, 4).reduce((a, x) => a + x.v, 0); };
  quotaTombola();
  m.fase = 'gioca';
  z.salva();
  await z.di('tmVia', { cifra: tot });

  const sacco = mescola(Array.from({ length: 90 }, (_, i) => i + 1), z.rnd), auto = c.segna && !c.bugie && !c.gira;
  const multa = (u) => { z.paga(u, c.quota); quotaTombola(); z.evento('multa', { uid: u }); z.suona('moneta'); };
  const assegna = async (uids, frase) => {
    const p = m.premio, v = p === 4 ? S.piatto : m.premi[p].v;
    dividi(v, uids.length).forEach((x, i) => { const u = uids[i]; z.incassa(u, x); S.versato[u] = (S.versato[u] || 0) - x; m.vinto[u] = (m.vinto[u] || 0) + x; });
    m.premi[p] = { v, uids }; m.premio++; m.dice = null;
    for (const u of uids) m.detto[u] = PREMI[p];
    z.evento(p === 4 ? 'vince' : 'premio', { uids }); z.suona(p === 4 ? 'fanfara' : 'campanelli');
    await z.di(frase, { nome: elenco(uids.map((u) => z.nome(u))), premio: PREMI[p].toLowerCase(), cifra: v });
    await z.attendi(p === 4 ? 2500 : 900);
    m.mostra = null;
    z.salva();
  };
  const mostra = (u, esito) => { const [k, i, riga] = meglio(m.cart[u], m.usciti, m.premio === 4); m.mostra = { u, carta: m.cart[u][i], riga, k, premio: m.premio, esito }; z.salva(); };

  while (m.premio < 5 && sacco.length) {
    const n = sacco.shift(), p = m.premio;
    m.usciti.push(n); m.detto = {};
    z.evento('estrae', { n }); z.suona('volo');
    const voce = z.di(SPECIALI[n] && Math.random() < 0.7 ? SPECIALI[n] : 'tmNumero', { n, fig: figura(n) });
    if (c.gira) { // pari a destra, dispari a sinistra: ognuno riceve la cartella del vicino
      await z.attendi(1500);
      const dir = n % 2 ? -1 : 1, F = m.fila, prima = F.map((u) => m.cart[u]);
      F.forEach((u, i) => { m.cart[u] = prima[(i - dir + F.length) % F.length]; });
      m.gira = { q: m.usciti.length, dir };
      z.evento('gira', { dir }); z.suona('volo');
      if (m.usciti.length < 3 || Math.random() < 0.12) z.di(dir > 0 ? 'tmDestra' : 'tmSinistra', { n });
      await z.attendi(900);
    }
    // finestra aperta: chiunque può gridare, chi è arrivato tardi può comprare
    const tardi = z.presenti().filter((u) => !m.fila.includes(u));
    const quasi = p === 4 ? 14 : p + 1, frettoloso = m.usciti.length < [9, 17, 28, 40, 60][p];
    const out = await z.domanda([...m.fila, ...tardi], 'estratto', { muto: true, prezzo: arrotonda(ridotta(m, c.quota)), max }, {
      durata: c.passo * 1000 / (S.cfg.ritmo || 1), basta: (o) => Object.values(o).includes('premio'),
      valida: (u, x) => (x === 'premio' && !auto && m.fila.includes(u) ? x : Number.isInteger(x?.entra) && x.entra > 0 && x.entra <= max && !m.fila.includes(u) ? { entra: x.entra } : undefined),
      bot: (u) => (!m.cart[u] ? undefined : vero(m, u) ? 'premio' : c.bugie && meglio(m.cart[u], m.usciti, p === 4)[0] >= quasi && Math.random() < 0.05 ? 'premio' : undefined),
    });
    for (const u of Object.keys(out)) if (out[u].entra) {
      m.fila = [...m.fila, u];
      compra(u, out[u].entra, arrotonda(ridotta(m, c.quota)));
      quotaTombola();
      z.suona('moneta'); z.salva();
      await z.di('tmTardi', { nome: z.nome(u) });
    }
    let chi = auto ? m.fila.filter((u) => vero(m, u)) : Object.keys(out).filter((u) => out[u] === 'premio');
    if (!chi.length) { await voce; continue; }
    if (auto) await voce; else z.zittisci();

    if (c.bugie) {
      const u = chi[0], detto = PREMI[p].toLowerCase();
      m.dice = u; m.detto[u] = PREMI[p] + '!';
      z.evento('grida', { uid: u }); z.suona('martello');
      const parla = z.di('tmDichiara', { nome: z.nome(u), premio: detto });
      const altri = m.fila.filter((x) => x !== u);
      const d = await z.domanda(altri, 'dubito', { premio: p, chi: u }, {
        durata: 10000 / (S.cfg.ritmo || 1), basta: (o) => Object.values(o).includes('dubito'), valida: (_, x) => (x === 'dubito' || x === 'credo' ? x : undefined),
        bot: () => (Math.random() < (frettoloso ? 0.45 : 0.16) * 3 / Math.max(3, altri.length) ? 'dubito' : 'credo'),
      });
      const chiDubita = altri.find((x) => d[x] === 'dubito'), si = vero(m, u);
      if (!chiDubita) {
        await parla;
        if (!si) m.bugie.push({ u, p });
        await assegna([u], p === 4 ? 'tmTombola' : 'tmCreduto');
        continue;
      }
      z.zittisci();
      m.detto[chiDubita] = 'Dubito!';
      z.evento('grida', { uid: chiDubita }); z.suona('tick');
      await z.di('tmDubita', { nome: z.nome(chiDubita), altro: z.nome(u) });
      mostra(u, si);
      z.suona(si ? 'campanelli' : 'peccato');
      if (si) { multa(chiDubita); await z.di('tmEraVero', { nome: z.nome(u), altro: z.nome(chiDubita), cifra: c.quota }); await z.attendi(1500); await assegna([u], p === 4 ? 'tmTombola' : 'tmPremio'); } else {
        m.dice = null; m.detto[u] = 'bugia!';
        multa(u);
        await z.di('tmEraFalso', { nome: z.nome(u), altro: z.nome(chiDubita), cifra: c.quota, premio: detto });
        await z.attendi(2500);
        m.mostra = null; z.salva();
      }
      continue;
    }

    // ---- tombola normale: la TV controlla la cartella
    const veri = chi.filter((u) => vero(m, u)), falsi = chi.filter((u) => !veri.includes(u));
    if (falsi.length && !veri.length) { m.detto[falsi[0]] = 'ricontrolla'; await z.di('tmFalso', { nome: z.nome(falsi[0]), premio: PREMI[p].toLowerCase() }); continue; }
    if (!auto) {
      m.dice = veri[0]; m.detto[veri[0]] = PREMI[p] + '!';
      z.evento('grida', { uid: veri[0] }); z.suona('martello');
      const parla = z.di('tmGrida', { nome: z.nome(veri[0]), premio: PREMI[p].toLowerCase() }), altri = m.fila.filter((x) => !veri.includes(x));
      if (altri.length) { // chi ce l'ha con lo stesso numero fa in tempo a dividere
        const a = await z.domanda(altri, 'anche', { muto: true }, { durata: 4500 / (S.cfg.ritmo || 1), valida: (u, x) => (x === 'premio' ? x : undefined), bot: (u) => (vero(m, u) ? 'premio' : undefined) });
        veri.push(...altri.filter((u) => a[u] === 'premio' && vero(m, u)));
      }
      await parla;
    }
    mostra(veri[0], true);
    await z.attendi(1200);
    await assegna(veri, p === 4 ? 'tmTombola' : veri.length > 1 ? 'tmPremioN' : 'tmPremio');
  }
  if (m.premio < 5) { // sono usciti tutti i numeri e nessuno ha gridato: si divide quello che resta
    m.premio = 4; await assegna([...m.fila], 'tmNessuno');
  }

  m.fase = 'fine'; m.dice = null;
  S.versato = {};
  S.ultimo = { gioco: 'tombola', vincite: { ...m.vinto } };
  z.salva();
  if (c.bugie) await z.di(m.bugie.length ? 'tmBugie' : 'tmSinceri', { k: m.bugie.length });
  const pronti = z.presenti();
  if (!pronti.some((u) => !S.giocatori[u].bot)) await z.attendi(5000);
  await z.domanda(pronti, 'pronto', {}, { umani: true, valida: () => 1, predef: () => 1 });
  return true;
}

// ------------------------------------------------------------------ una cartella disegnata (TV e telefono)
function disegna(c, si, { riga = null, bottoni = false, nuovo = 0 } = {}) {
  return `<div class="tm-cart">${c.map((r, j) => `<div class="tm-riga ${riga === j ? 'evid' : ''}">${Array.from({ length: 9 }, (_, k) => {
    const n = r.find((x) => colonna(x) === k);
    if (!n) return '<i></i>';
    const cls = `${si(n) ? 'si' : ''} ${n === nuovo ? 'nuovo' : ''}`;
    return bottoni ? `<button class="${cls}" data-segna="${n}">${n}</button>` : `<b class="${cls}">${n}</b>`;
  }).join('')}</div>`).join('')}</div>`;
}

// ------------------------------------------------------------------ TV
function tv(box, S, ch) {
  const m = S.m;
  if (!m?.fila) { box.innerHTML = ''; ch.base = ''; return; }
  if (ch.base !== 'tm' + m.nMano) {
    ch.base = 'tm' + m.nMano; ch.h = {};
    box.innerHTML = `<div class="mm-stato" id="tmStato"></div>
      <div class="tm-tab">${Array.from({ length: 90 }, (_, i) => `<b data-n="${i + 1}" style="grid-column:${i % 10 + 1 + (i % 10 > 4 ? 1 : 0)};grid-row:${Math.floor(i / 10) + 1 + Math.floor(i / 30)}">${i + 1}</b>`).join('')}</div>
      <div class="tm-lato"><div class="tm-grande"><b id="tmN"></b></div><p id="tmFig"></p><div class="tm-ultimi" id="tmUlt"></div><div class="tm-premi" id="tmPremi"></div></div>
      <div class="tm-gente" id="tmGente"></div><div class="tm-mostra" id="tmMostra"></div>`;
  }
  const scrivi = (id, h) => { if (ch.h[id] !== h) { ch.h[id] = h; box.querySelector(id).innerHTML = h; } };
  const U = m.usciti, n = U[U.length - 1];
  scrivi('#tmStato', stato(S, m));
  scrivi('#tmN', n || '');
  scrivi('#tmFig', n ? figura(n) : 'si comprano le cartelle');
  scrivi('#tmUlt', U.slice(-6, -1).reverse().map((x) => `<b>${x}</b>`).join(''));
  if (ch.h.u !== U.length) { ch.h.u = U.length; box.querySelectorAll('.tm-tab b').forEach((e) => { const x = Number(e.dataset.n); e.className = x === n ? 'si nuovo' : U.includes(x) ? 'si' : ''; }); }
  scrivi('#tmPremi', PREMI.map((t, i) => { const p = m.premi[i]; return `<div class="${i === m.premio ? 'ora' : i < m.premio ? 'dato' : ''}"><span>${t}</span>${p.uids.length ? `<em>${p.uids.length > 2 ? p.uids.length + ' vincitori' : p.uids.map((u) => esc(S.giocatori[u]?.nome || '')).join(', ')}</em>` : ''}<b>${euro(p.v)}</b></div>`; }).join(''));
  const gs = m.fila.filter((u) => S.giocatori[u]), box2 = box.querySelector('#tmGente');
  box2.classList.toggle('tanti', gs.length > 8);
  box2.style.setProperty('--col', gs.length > 8 ? Math.ceil(gs.length / 2) : Math.max(4, gs.length));
  for (const e of box2.querySelectorAll('.tm-g')) if (!gs.includes(e.dataset.uid)) e.remove();
  gs.forEach((u) => {
    let e = [...box2.children].find((x) => x.dataset.uid === u);
    if (!e) { e = document.createElement('div'); e.dataset.uid = u; box2.appendChild(e); }
    const g = S.giocatori[u], k = m.cart[u]?.length, h = `<div class="tm-av">${faccia(g.av, m.vinto[u] ? 'felice' : m.detto[u] === 'bugia!' ? 'triste' : 'normale')}</div><div class="tm-chi"><b>${esc(g.nome)}</b><span>${m.fase === 'cartelle' && !k ? (S.chiedi?.fatti.includes(u) ? 'pronto' : 'sceglie...') : `${k} ${k === 1 ? 'cartella' : 'cartelle'}`}</span>${m.detto[u] ? `<i>${esc(m.detto[u])}</i>` : ''}${m.vinto[u] ? `<em>+${euro(m.vinto[u])}</em>` : ''}</div>`;
    e.style.setProperty('--c', g.colore);
    e.className = `tm-g ${m.dice === u ? 'grida' : ''} ${m.vinto[u] ? 'vince' : ''}`;
    if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
  });
  const M = m.mostra, fine = m.fase === 'fine' && m.bugiarda;
  box.querySelector('#tmMostra').classList.toggle('vis', !!M || fine);
  if (M) scrivi('#tmMostra', `<h2>${et(S, M.u)}<span>${PREMI[M.premio]}?</span></h2>${disegna(M.carta, (x) => U.includes(x), { riga: M.riga, nuovo: n })}<div class="tm-timbro ${M.esito ? 'vero' : ''}">${M.esito ? (m.bugiarda ? 'È vero!' : PREMI[M.premio] + '!') : 'Bugia!'}</div>`);
  else if (fine) scrivi('#tmMostra', `<h2><span>${m.bugie.length ? 'Le bugie passate lisce' : 'Nessuna bugia passata liscia'}</span></h2><div class="tm-bugie">${m.bugie.map((b) => `<p>${et(S, b.u)} non aveva <b>${PREMI[b.p].toLowerCase()}</b></p>`).join('') || '<p>Tutta gente onesta. O troppo sfortunata.</p>'}</div>`);
}
function stato(S, m) {
  if (m.fase === 'cartelle') return `Scegliete le cartelle: ${euro(S.cfg.tombola.quota)} l'una`;
  if (m.fase === 'fine') return m.premi[4].uids.length ? `Tombola! ${m.premi[4].uids.slice(0, 3).map((u) => et(S, u)).join(' ')}` : 'Partita finita';
  if (m.mostra) return m.bugiarda ? 'Si scopre la cartella...' : `${et(S, m.mostra.u)} ha fatto ${PREMI[m.mostra.premio].toLowerCase()}!`;
  if (m.dice) return m.bugiarda ? `${et(S, m.dice)} dichiara ${PREMI[m.premio].toLowerCase()}: ci credete?` : `${et(S, m.dice)} grida ${PREMI[m.premio].toLowerCase()}!`;
  return m.premio < 5 ? `Si gioca per ${['l\'ambo', 'il terno', 'la quaterna', 'la cinquina', 'la tombola'][m.premio]}` : '';
}
const lato = (S) => (S.m?.fila ? `<div class="cpiatto"><small>nel piatto</small><b id="mmPiatto">${euro(S.m.fase === 'fine' ? S.m.premi[4].v : S.piatto)}</b><span>${S.m.usciti.length ? `${S.m.usciti.length} ${S.m.usciti.length === 1 ? 'numero uscito' : 'numeri usciti'}` : ''}</span></div>` : '');
function evento(box, e, S) {
  const g = [...box.querySelectorAll('.tm-g')].find((x) => x.dataset.uid === (e.uid || e.uids?.[0])), v = (S.cfg.ritmo || 1) * ACCEL;
  if (e.tipo === 'estrae') {
    const b = box.querySelector('.tm-grande'), l = box.querySelector('.tm-lato'), x = MANI[0] - l.offsetLeft - b.offsetLeft - b.offsetWidth / 2, y = MANI[1] - l.offsetTop - b.offsetTop - b.offsetHeight / 2;
    b.animate([{ transform: `translate(${x}px,${y}px) scale(.25) rotate(-540deg)` }, { transform: `translate(${x / 2}px,${y / 2 - 260}px) scale(.8) rotate(-200deg)`, offset: 0.55 }, { transform: 'none' }], { duration: 850 / v, easing: 'ease-out' });
  } else if (e.tipo === 'compra' || e.tipo === 'multa') soldi(box, g, 3);
  else if (e.tipo === 'gira') { // le cartelline scorrono da un vicino all'altro, e chi è in fondo la manda dall'altra parte
    const B = box.querySelector('#tmGente'), T = [...B.querySelectorAll('.tm-g')];
    T.forEach((t, i) => {
      const a = T[(i + e.dir + T.length) % T.length], s = document.createElement('i'), giro = Math.abs(a.offsetLeft - t.offsetLeft) + Math.abs(a.offsetTop - t.offsetTop) > t.offsetWidth * 1.6, x = a.offsetLeft - t.offsetLeft, y = a.offsetTop - t.offsetTop;
      s.className = 'tm-mini'; s.style.left = t.offsetLeft + t.offsetWidth / 2 - 34 + 'px'; s.style.top = t.offsetTop + t.offsetHeight / 2 - 22 + 'px'; B.appendChild(s);
      s.animate([{ transform: 'none', opacity: 0 }, { transform: 'translateY(-60px)', opacity: 1, offset: 0.2 }, { transform: `translate(${x}px,${y - (giro ? 110 : 60)}px)`, opacity: 1, offset: 0.8 }, { transform: `translate(${x}px,${y}px)`, opacity: 0 }], { duration: 1100 / v, easing: 'ease-in-out' }).onfinish = () => s.remove();
    });
  } else if (e.tipo === 'grida' && g) g.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.12)' }, { transform: 'none' }], { duration: 380 / v, iterations: 3 });
  else if ((e.tipo === 'premio' || e.tipo === 'vince') && g) for (const u of e.uids) [...box.querySelectorAll('.tm-g')].find((x) => x.dataset.uid === u)?.animate([{ transform: 'none' }, { transform: 'scale(1.18) rotate(-3deg)' }, { transform: 'none' }], { duration: 600 / v, iterations: 2 });
}

// ------------------------------------------------------------------ telefono: i numeri segnati restano sul telefono di chi gioca
let segni = null;
function miei(m) {
  if (segni?.id !== m.id) { try { segni = JSON.parse(localStorage.getItem('cdn_segni')); } catch (e) { /* ok */ } if (segni?.id !== m.id) segni = { id: m.id, n: [] }; }
  return segni.n;
}
function tocco(e, S, me) {
  const b = e.target.closest?.('[data-segna]'), m = S.m;
  if (!b || !m?.cart?.[me]) return false;
  const n = Number(b.dataset.segna), l = miei(m), i = l.indexOf(n);
  if (!m.usciti.includes(n)) { b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 350); return false; }
  if (i < 0) l.push(n); else l.splice(i, 1);
  try { localStorage.setItem('cdn_segni', JSON.stringify(segni)); } catch (x) { /* ok */ }
  return true;
}
function tel(S, me) {
  const m = S.m, ch = S.chiedi, c = S.cfg.tombola, tocca = ch && ch.uids.includes(me) && !ch.fatti.includes(me) ? ch.tipo : '';
  const bt = (v, t, cls = '') => `<button class="b ${cls}" data-r='${JSON.stringify(v)}'>${t}</button>`, avv = (t, cls = '') => `<div class="avviso ${cls}">${t}</div>`;
  if (!m?.fila) return { alto: avv('Si prepara la tombola...'), carte: '' };
  const quante = (max, prezzo, f) => `<div class="gr g${max}">${Array.from({ length: max }, (_, i) => bt(f(i + 1), `${i + 1}<small>${i ? 'cartelle' : 'cartella'}<br>${euro((i + 1) * prezzo)}</small>`, 'oro tm-compra')).join('')}</div>`;
  const io = m.cart[me], U = m.usciti, ult = U[U.length - 1];
  if (!io && m.fila.includes(me)) return { alto: avv(tocca === 'cartelle' ? 'Quante cartelle vuoi?' : 'Preparo le cartelle...', tocca ? 'oro' : ''), carte: tocca === 'cartelle' ? quante(ch.max, ch.quota, (k) => k) : '' };
  if (!io) {
    if (m.fase === 'fine') return { alto: avv('Partita finita: giochi la prossima!'), carte: '', sotto: tocca === 'pronto' ? bt(1, 'Pronto per la prossima', 'oro') : '' };
    return { alto: avv(`Sei arrivato a tombola iniziata!<small>${U.length} numeri usciti, in palio da ${PREMI[Math.min(4, m.premio)].toLowerCase()} in su</small>`), carte: tocca === 'estratto' ? `<div class="tm-entra">${avv('Entra adesso: i numeri usciti valgono anche per te', 'oro')}${quante(ch.max, ch.prezzo, (k) => ({ entra: k }))}</div>` : '' };
  }
  const auto = c.segna && !m.bugiarda && !m.giro, aMano = !c.segna && !m.giro, mio = miei(m), prima = U.slice(0, m.entrato[me]), si = (n) => (aMano ? mio.includes(n) || prima.includes(n) : U.includes(n));
  const mie = (l, cls) => `<div class="tm-mie k${l.length} ${cls}">${l.map((x) => disegna(x, si, { bottoni: aMano, nuovo: m.giro ? ult : 0 })).join('')}</div>`;
  // appena girate: la cartella che avevi esce da una parte (ora ce l'ha il vicino) e dall'altra entra la nuova
  const G = m.gira && m.gira.q === U.length ? m.gira : null, F = m.fila, k = F.indexOf(me), vicino = (d) => F[(k + d + F.length) % F.length], nome = (u) => esc(S.giocatori[u]?.nome || '');
  const carte = !m.giro ? mie(io, '') : `<div class="tm-giro"><p>${G ? `da <b>${nome(vicino(-G.dir))}</b>` : `a sinistra <b>${nome(vicino(-1))}</b>, a destra <b>${nome(vicino(1))}</b>`}</p><div class="tm-palco">${G ? mie(m.cart[vicino(G.dir)], G.dir > 0 ? 'esce-dx' : 'esce-sx') : ''}${mie(io, G ? (G.dir > 0 ? 'entra-sx' : 'entra-dx') : '')}</div></div>`;
  if (m.fase === 'fine') { const v = m.vinto[me]; return { alto: avv(v ? `Hai vinto ${euro(v)}!` : 'Questa volta niente premi.', v ? 'oro' : ''), carte, sotto: tocca === 'pronto' ? bt(1, 'Pronto per un\'altra', 'oro') : avv('Aspetto gli altri...') }; }
  const P = PREMI[m.premio], num = ult ? `<div class="tm-num"><b>${ult}</b><span>${figura(ult)}<small>${P ? `in palio: ${P.toLowerCase()} ${euro(m.premi[m.premio].v)}` : ''}</small></span></div>` : avv('Si comincia!');
  if (ch?.tipo === 'dubito' && ch.chi !== me) {
    const chi = `<div class="tm-dice">${faccia(S.giocatori[ch.chi]?.av)}<b>${esc(S.giocatori[ch.chi]?.nome || '')}<small>dichiara ${PREMI[ch.premio].toLowerCase()}</small></b></div>`;
    return { alto: chi, carte, sotto: tocca ? `<div class="due">${bt('credo', 'Ci credo', 'chiaro')}${bt('dubito', 'Dubito!', 'rosso')}</div>` : avv('Hai risposto. Vediamo gli altri...') };
  }
  let sotto = '';
  if (m.dice === me) sotto = avv(m.bugiarda ? 'Faccia di bronzo... e aspetta!' : 'Controllo la cartella...', 'oro');
  else if ((tocca === 'estratto' || tocca === 'anche') && P && !auto) sotto = bt('premio', m.bugiarda ? `Dichiaro ${P.toLowerCase()}!` : tocca === 'anche' ? `${P} anch'io!` : `${P}!`, 'rosso tm-grido');
  else if (auto) sotto = avv('I numeri si segnano da soli');
  else sotto = avv(m.dice ? `${esc(S.giocatori[m.dice]?.nome || '')} ha gridato!` : 'Un attimo...');
  return { alto: num, carte, sotto };
}

export default {
  id: 'tombola', nome: 'Tombola', min: 2, copertina: 'img/cop_tombola.webp',
  breve: 'La classica, con la smorfia. O bugiarda!',
  cfg: { bugie: false, gira: false, quota: 50, max: 3, segna: false, passo: 6 },
  opzioni: [
    { k: 'bugie', t: 'Tombola bugiarda', val: [false, true], f: (v) => (v ? 'sì, si può mentire' : 'no') },
    { k: 'gira', t: 'Girotondo', val: [false, true], f: (v) => (v ? 'girano a ogni numero' : 'no') },
    { k: 'quota', t: 'Una cartella', val: [5, 10, 20, 50, 100, 200], f: euro },
    { k: 'max', t: 'Cartelle a testa', val: [1, 2, 3], f: (v) => (v > 1 ? `fino a ${v}` : 'una') },
    { k: 'segna', t: 'I numeri', val: [false, true], f: (v) => (v ? 'si segnano da soli' : 'li segnate voi') },
    { k: 'passo', t: 'Un numero ogni', val: [4, 6, 8, 10, 14], f: (v) => v + ' secondi' },
  ],
  regole: ['Compri le cartelle dal telefono, tocchi i numeri usciti e gridi <b>ambo</b>, terno, quaterna e cinquina (sulla stessa fila), poi tombola.',
    '<b>Bugiarda:</b> puoi dichiarare anche quello che non hai. Se qualcuno dubita, chi ha torto paga una cartella.', '<b>Girotondo:</b> una cartella a testa, che a ogni numero passa al vicino: pari a destra, dispari a sinistra.', 'Chi arriva tardi entra subito e paga solo i premi rimasti.'],
  prepara, mano, tv, lato, evento, tel, tocco,
};
