// ROULETTE - quella europea, con un solo zero. Ognuno punta di nascosto dal telefono, poi si gira.
// Il banco lo tiene un giocatore (a turno), oppure è di tutti: quello che vince o perde si divide.
import { euro, dividi, ACCEL } from '../dati.js';
import { esc } from '../comuni.js';
import { faccia } from '../facce.js';
import { elenco } from './salta.js';
import { soldi } from './minmax.js';
import { et } from './lasvegas.js';

export const RUOTA = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const ROSSI = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36], PASSO = 360 / 37, DURATA = 7200;
const colore = (n) => (n ? (ROSSI.includes(n) ? 'rosso' : 'nero') : 'verde');
const detto = (n) => (n ? `${n} ${colore(n)}` : 'zero');
// le caselle del tappeto: nome, scritta, quanto paga, quando vince
const CASELLE = [
  ...Array.from({ length: 37 }, (_, n) => ['n' + n, String(n), 35, (x) => x === n]),
  ...[0, 1, 2].map((i) => ['c' + (i + 1), '2 a 1', 2, (x) => x > 0 && (x - 1) % 3 === i]),
  ...[0, 1, 2].map((i) => ['d' + (i + 1), `${i * 12 + 1}-${i * 12 + 12}`, 2, (x) => x > 0 && Math.ceil(x / 12) === i + 1]),
  ['basso', '1-18', 1, (x) => x > 0 && x < 19], ['pari', 'Pari', 1, (x) => x > 0 && x % 2 === 0], ['rosso', 'Rosso', 1, (x) => colore(x) === 'rosso'],
  ['nero', 'Nero', 1, (x) => colore(x) === 'nero'], ['dispari', 'Dispari', 1, (x) => x % 2 === 1], ['alto', '19-36', 1, (x) => x > 18],
];
const CASELLA = Object.fromEntries(CASELLE.map(([k, t, paga, vince]) => [k, { k, t, paga, vince }]));
const somma = (b) => b.reduce((a, [, v]) => a + v, 0);
// quanto torna in tasca con le puntate b se esce n: la posta delle caselle vincenti più la vincita, che ha un tetto
export function ritorno(b, n, tetto = Infinity) {
  const v = b.filter(([k]) => CASELLA[k].vince(n));
  return v.length ? somma(v) + Math.min(tetto, v.reduce((a, [k, x]) => a + x * CASELLA[k].paga, 0)) : 0;
}
function valida(b, c) {
  if (b === undefined || b === null) return [];
  if (!Array.isArray(b) || b.length > CASELLE.length || new Set(b.map((x) => x?.[0])).size !== b.length) return undefined;
  if (!b.every((x) => Array.isArray(x) && CASELLA[x[0]] && Number.isInteger(x[1]) && x[1] > 0 && x[1] % c.fiche === 0)) return undefined;
  return somma(b) <= c.max ? b.map(([k, v]) => [k, v]) : undefined;
}

async function prepara(z) { z.S.m = { banco: null, nMano: 0, storia: [] }; }

async function mano(z) {
  const S = z.S, c = S.cfg.roulette, P = z.presenti(), o = z.ordine(), vecchio = S.m;
  if (P.length < 2) { await z.di('pochi', { k: 2 }); return false; }
  let banco = null;
  if (c.banco !== 'tutti') {
    if (c.banco === 'fermo' && P.includes(vecchio.banco)) banco = vecchio.banco;
    else { let i = vecchio.banco ? o.indexOf(vecchio.banco) : o.length - 1; do i = (i + 1) % o.length; while (!P.includes(o[i])); banco = o[i]; }
  }
  const p = P.indexOf(banco), fila = banco ? [...P.slice(p + 1), ...P.slice(0, p)] : P;
  const m = S.m = { nMano: vecchio.nMano + 1, banco, fila, punte: {}, fase: 'punta', uscito: null, storia: vecchio.storia, esito: null };
  S.versato = {};
  z.salva();
  await z.di(!banco ? 'rlBancoTutti' : banco === vecchio.banco ? 'rlAncora' : 'rlBanco', { nome: banco ? z.nome(banco) : '', k: m.nMano });

  // ---- tutti puntano insieme, di nascosto
  z.di('rlPuntate');
  const r = await z.domanda(fila, 'fiches', {}, { valida: (_, x) => valida(x, c), predef: () => [], bot: () => puntaBot(c) });
  for (const u of fila) { m.punte[u] = r[u] || []; const v = somma(m.punte[u]); if (v) { z.paga(u, v); z.evento('punta', { uid: u }); } }
  const tot = S.piatto, puntano = fila.filter((u) => m.punte[u].length);
  m.fase = 'chiuse';
  z.salva();
  if (tot) z.suona('moneta');
  await z.di(tot ? 'rlNienteVa' : 'rlNessuno');
  await z.attendi(900);

  // ---- gira la ruota
  const n = Math.floor(z.rnd() * 37);
  m.fase = 'gira';
  z.evento('ruota', { n }); z.suona('roulette');
  await z.attendi(DURATA + 300);
  m.uscito = n; m.fase = 'uscito'; m.storia = [n, ...m.storia].slice(0, 14);
  z.salva(); z.suona('arrivo');
  await z.di(n ? 'rlEsce' : 'rlZero', { esce: detto(n) });

  // ---- si paga
  const torna = Object.fromEntries(fila.map((u) => [u, ritorno(m.punte[u], n, c.vincita)])), R = Object.values(torna).reduce((a, b) => a + b, 0);
  const quote = Object.fromEntries(fila.map((u) => [u, torna[u] - somma(m.punte[u])]));
  if (banco) { if (R > tot) z.paga(banco, R - tot); quote[banco] = tot - R; }
  else { const parti = dividi(Math.abs(tot - R), fila.length); fila.forEach((u, i) => { if (R > tot) z.paga(u, parti[i]); quote[u] += (R > tot ? -1 : 1) * parti[i]; }); }
  for (const u of fila) if (torna[u]) z.incassa(u, torna[u]);
  if (banco) z.incassa(banco, S.piatto); else if (S.piatto) dividi(S.piatto, fila.length).forEach((v, i) => z.incassa(fila[i], v));
  S.versato = {};
  const vinc = puntano.filter((u) => torna[u] > somma(m.punte[u])), pieni = puntano.filter((u) => m.punte[u].some(([k]) => k === 'n' + n));
  m.esito = { quote, tot, banco: tot - R, vinc }; m.fase = 'esito';
  if (vinc.length) z.evento('vince', { uids: vinc });
  z.salva();
  z.suona(pieni.length ? 'fanfara' : vinc.length ? 'moneta' : 'peccato');
  if (tot) await z.di(pieni.length ? 'rlPieno' : vinc.length ? 'rlVincono' : 'rlBancoTutto', { nome: elenco((pieni.length ? pieni : vinc).map((u) => z.nome(u))), altro: banco ? z.nome(banco) : 'il tavolo', cifra: Math.max(0, tot - R), esce: detto(n) });
  S.ultimo = { gioco: 'roulette', vincite: Object.fromEntries(Object.entries(quote).filter(([, v]) => v > 0)) };
  z.salva();
  const pronti = z.presenti();
  if (!pronti.some((u) => !S.giocatori[u].bot)) await z.attendi(5000);
  await z.domanda(pronti, 'pronto', {}, { umani: true, valida: () => 1, predef: () => 1 });
  return true;
}
function puntaBot(c) {
  const b = {}, max = Math.floor(c.max / c.fiche), k = 1 + Math.floor(Math.random() * Math.min(max, 5)), scelta = (l) => l[Math.floor(Math.random() * l.length)];
  for (let i = 0; i < k; i++) { const d = Math.random(), q = d < 0.4 ? scelta(['rosso', 'nero', 'pari', 'dispari', 'basso', 'alto']) : d < 0.65 ? scelta(['d1', 'd2', 'd3', 'c1', 'c2', 'c3']) : 'n' + Math.floor(Math.random() * 37); b[q] = (b[q] || 0) + c.fiche; }
  return Object.entries(b);
}

// ------------------------------------------------------------------ TV: la ruota, il tappeto con le fiches di tutti, i giocatori
const xy = (r, a) => `${(r * Math.sin((a * Math.PI) / 180)).toFixed(2)} ${(-r * Math.cos((a * Math.PI) / 180)).toFixed(2)}`;
const TINTA = { rosso: '#b3202c', nero: '#191414', verde: '#0d7a43' };
const spicchio = (i, r1, r2) => { const a = (i - 0.5) * PASSO, b = (i + 0.5) * PASSO; return `M${xy(r1, a)}A${r1} ${r1} 0 0 1 ${xy(r1, b)}L${xy(r2, b)}A${r2} ${r2} 0 0 0 ${xy(r2, a)}Z`; };
const disegnoRuota = () => `<svg viewBox="-100 -100 200 200"><defs><radialGradient id="roulCono"><stop offset="0" stop-color="#c98a3e"/><stop offset=".6" stop-color="#8a5220"/><stop offset="1" stop-color="#5d3412"/></radialGradient></defs>
  <circle r="82" fill="#e9c15a"/>${RUOTA.map((n, i) => `<path d="${spicchio(i, 81, 62)}" fill="${TINTA[colore(n)]}"/><path d="${spicchio(i, 62, 47)}" fill="${TINTA[colore(n)]}" opacity=".82"/><text transform="rotate(${i * PASSO}) translate(0 -67.6)" text-anchor="middle" fill="#fff" font-size="9.4" font-weight="900" font-family="Nunito">${n}</text>`).join('')}
  ${RUOTA.map((_, i) => `<path d="M${xy(81, (i + 0.5) * PASSO)}L${xy(47, (i + 0.5) * PASSO)}" stroke="#e9c15a" stroke-width=".7"/>`).join('')}<circle r="62" fill="none" stroke="#e9c15a" stroke-width="1"/><circle r="47" fill="url(#roulCono)" stroke="#e9c15a" stroke-width="1.6"/>
  ${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a})"><path d="M-2.6 0L-1.6 -30H1.6L2.6 0Z" fill="#f2d27a" stroke="#7a4a10" stroke-width=".6"/><circle cy="-31" r="4" fill="#f2d27a" stroke="#7a4a10" stroke-width=".6"/></g>`).join('')}<circle r="9" fill="#f2d27a" stroke="#7a4a10"/><circle r="4" fill="#fff3c4"/></svg>`;
const casella = (k, stile, cls = '') => `<div class="rl-c ${cls}" data-k="${k}" style="${stile}"><b>${CASELLA[k].t}</b><div class="rl-fi"></div></div>`;
const tappeto = () => [casella('n0', 'grid-column:1;grid-row:1/4', 'verde'),
  ...Array.from({ length: 36 }, (_, i) => casella('n' + (i + 1), `grid-column:${Math.floor(i / 3) + 2};grid-row:${3 - (i % 3)}`, colore(i + 1))),
  ...[3, 2, 1].map((c, i) => casella('c' + c, `grid-column:14;grid-row:${i + 1}`, 'fuori')), ...[1, 2, 3].map((d) => casella('d' + d, `grid-column:${(d - 1) * 4 + 2}/span 4;grid-row:4`, 'fuori')),
  ...['basso', 'pari', 'rosso', 'nero', 'dispari', 'alto'].map((k, i) => casella(k, `grid-column:${i * 2 + 2}/span 2;grid-row:5`, `fuori ${k === 'rosso' || k === 'nero' ? k : ''}`))].join('');
const moto = { q: 0 };
function tv(box, S, ch) {
  const m = S.m;
  if (!m?.fila) { box.innerHTML = ''; ch.base = ''; return; }
  if (ch.base !== 'rl') { ch.base = 'rl'; ch.h = {}; moto.q = 0; box.innerHTML = `<div class="mm-stato" id="roulStato"></div><div class="rl-ruota"><div class="rl-gira">${disegnoRuota()}<div class="rl-braccio"><i></i></div></div><div class="rl-esce"></div></div><div class="rl-tappeto">${tappeto()}</div><div class="rl-storia"></div><div class="rl-gente"></div>`; }
  const q = (s) => box.querySelector(s), scrivi = (s, h) => { if (ch.h[s] !== h) { ch.h[s] = h; q(s).innerHTML = h; } }, U = m.uscito;
  scrivi('#roulStato', stato(S, m));
  if (U !== null && moto.q !== m.nMano) { moto.q = m.nMano; q('.rl-gira').style.transform = 'none'; q('.rl-braccio').style.transform = `rotate(${RUOTA.indexOf(U) * PASSO}deg)`; }
  q('.rl-braccio').classList.toggle('vis', moto.q === m.nMano);
  q('.rl-esce').className = `rl-esce ${U !== null ? 'vis ' + colore(U) : ''}`;
  scrivi('.rl-esce', U !== null ? `<b>${U}</b>` : ch.h['.rl-esce'] || '');
  scrivi('.rl-storia', m.storia.length ? `<span>usciti</span>${m.storia.slice(0, 11).map((n, i) => `<b class="${colore(n)} ${i || U === null ? '' : 'ora'}">${n}</b>`).join('')}` : '<span>Ancora nessun numero uscito</span>');
  // fiches: una per giocatore e casella, col suo colore e quanto vale
  const sopra = {};
  for (const u of m.fila) if (S.giocatori[u]) for (const [k, v] of m.punte[u] || []) (sopra[k] ||= []).push([u, v]);
  for (const e of box.querySelectorAll('.rl-c')) {
    const k = e.dataset.k, l = sopra[k] || [], h = l.map(([u, v]) => `<i style="--c:${S.giocatori[u].colore}">${v < 100 ? v : (v / 100).toString().replace('.', ',')}</i>`).join('');
    if (e.dataset.h !== h) { e.dataset.h = h; const f = e.querySelector('.rl-fi'); f.innerHTML = h; f.className = `rl-fi ${l.length > (k[0] === 'd' && k !== 'dispari' ? 6 : k[0] === 'n' && k !== 'nero' ? 4 : 3) ? 'tante' : ''}`; }
    e.classList.toggle('ha', !!l.length); e.classList.toggle('vince', U !== null && CASELLA[k].vince(U)); e.classList.toggle('perde', U !== null && !CASELLA[k].vince(U));
  }
  const G = q('.rl-gente'), tutti = [...(m.banco ? [m.banco] : []), ...m.fila].filter((u) => S.giocatori[u]);
  G.style.setProperty('--n', tutti.length > 8 ? Math.ceil(tutti.length / 2) : Math.max(tutti.length, 4)); G.classList.toggle('due', tutti.length > 8);
  for (const e of [...G.children]) if (!tutti.includes(e.dataset.uid)) e.remove();
  tutti.forEach((u) => {
    let e = [...G.children].find((x) => x.dataset.uid === u);
    if (!e) { e = document.createElement('div'); e.dataset.uid = u; }
    if (G.children[tutti.indexOf(u)] !== e) G.insertBefore(e, G.children[tutti.indexOf(u)] || null);
    const g = S.giocatori[u], v = m.esito?.quote[u], B = u === m.banco, s = somma(m.punte[u] || []), fatto = S.chiedi?.fatti.includes(u);
    const sotto = m.esito ? `<em class="${v > 0 ? 'v' : v < 0 ? 'p' : ''}">${v > 0 ? '+' : ''}${euro(v)}</em>` : B ? '<span>tiene il banco</span>' : m.fase === 'punta' ? `<span>${fatto ? 'ha puntato' : 'sta puntando...'}</span>` : `<span>${s ? `<u>punta </u>${euro(s)}` : 'passa'}</span>`;
    const h = `<div class="rl-av">${faccia(g.av, v > 0 ? 'felice' : v < 0 ? 'triste' : m.fase === 'gira' ? 'sorpreso' : 'normale')}</div><div><b>${esc(g.nome)}</b>${sotto}</div>`;
    e.style.setProperty('--c', g.colore); e.className = `rl-g ${B ? 'banco' : ''} ${fatto && m.fase === 'punta' ? 'fatto' : ''} ${v > 0 ? 'vince' : ''}`;
    if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
  });
}
function stato(S, m) {
  if (m.fase === 'punta') return m.banco ? `Fate il vostro gioco! Il banco è di ${et(S, m.banco)}` : 'Fate il vostro gioco! Il banco è di tutti';
  if (m.fase === 'chiuse') return 'Le puntate sono chiuse';
  if (m.fase === 'gira') return 'La pallina gira...';
  const n = m.uscito, d = n ? `${n} ${colore(n)}, ${n % 2 ? 'dispari' : 'pari'}` : 'Zero!';
  return m.esito && m.esito.tot ? `${d}: ${m.esito.vinc.length ? 'il banco paga' : 'non vince nessuno'}` : d;
}
const lato = (S) => (S.m?.fila ? `<div class="cpiatto"><small>sul tappeto</small><b id="mmPiatto">${euro(S.m.esito ? S.m.esito.tot : S.piatto)}</b><span>${S.m.banco ? `banco: ${esc(S.giocatori[S.m.banco]?.nome || '')}` : 'il banco è di tutti'}</span></div>` : '');
function evento(box, e, S) {
  const g = [...box.querySelectorAll('.rl-g')].find((x) => x.dataset.uid === e.uid), kr = (S.cfg.ritmo || 1) * ACCEL;
  if (e.tipo === 'punta') soldi(box, g, 2);
  else if (e.tipo === 'ruota') {
    // la ruota va in un verso e la pallina nell'altro; all'86% è ferma nella sua casella e gira con la ruota
    const R = box.querySelector('.rl-gira'), B = box.querySelector('.rl-braccio'), a = RUOTA.indexOf(e.n) * PASSO, dur = DURATA / kr;
    if (!R) return;
    moto.q = S.m.nMano; B.classList.add('vis');
    R.style.transform = 'none'; B.style.transform = `rotate(${a}deg)`;
    R.animate([{ transform: 'rotate(-1080deg)' }, { transform: 'rotate(0deg)' }], { duration: dur, easing: 'cubic-bezier(.2,.55,.35,1)' });
    B.animate([{ transform: `rotate(${a + 360 * 11}deg)`, easing: 'cubic-bezier(.25,.5,.45,1)' }, { transform: `rotate(${a}deg)`, offset: 0.86 }, { transform: `rotate(${a}deg)` }], { duration: dur });
    const y = (r) => `translateY(${-r}px)`; // distanza dal centro, partendo dalla casella
    B.firstElementChild.animate([{ transform: y(96) }, { transform: y(96), offset: 0.56, easing: 'ease-in' }, { transform: y(28), offset: 0.67, easing: 'ease-out' }, { transform: y(58), offset: 0.72, easing: 'ease-in' }, { transform: y(8), offset: 0.77, easing: 'ease-out' }, { transform: y(26), offset: 0.81, easing: 'ease-in' }, { transform: y(0), offset: 0.86 }, { transform: y(0) }], { duration: dur });
  } else if (e.tipo === 'vince') for (const u of e.uids) [...box.querySelectorAll('.rl-g')].find((x) => x.dataset.uid === u)?.animate([{ transform: 'none' }, { transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 420 / kr, iterations: 2 });
}

// ------------------------------------------------------------------ telefono: il tappeto è da toccare, le fiches restano sul telefono finché non si conferma
let mio = { q: 0, l: [], v: 0 }, prima = null;
const raccogli = (l) => Object.entries(l.reduce((a, [k, v]) => ({ ...a, [k]: (a[k] || 0) + v }), {}));
const tagli = (c) => [1, 2, 5, 10].map((k) => k * c.fiche).filter((v) => v <= c.max).slice(0, 4);
const miaDomanda = (S, me) => (S.chiedi?.tipo === 'fiches' && S.chiedi.uids.includes(me) && !S.chiedi.fatti.includes(me) ? S.chiedi : null);
function tocco(e, S, me) {
  const b = e.target.closest?.('[data-rl]'), ch = miaDomanda(S, me), c = S.cfg.roulette;
  if (!ch) return false;
  if (mio.q !== ch.id) mio = { q: ch.id, l: [], v: mio.v };
  if (e.target.closest?.('[data-r]')) { if (mio.l.length) prima = [...mio.l]; return false; }
  if (!b) return false;
  const k = b.dataset.rl, v = tagli(c).includes(mio.v) ? mio.v : c.fiche, no = () => { b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 350); return false; };
  if (k[0] === '=') mio.v = Number(k.slice(1));
  else if (k === '-') { if (!mio.l.length) return no(); mio.l.pop(); }
  else if (k === '+') { if (!prima || somma(prima) > c.max || prima.some(([, x]) => x % c.fiche)) return no(); mio.l = [...prima]; }
  else if (CASELLA[k]) { if (somma(mio.l) + v > c.max) return no(); mio.l.push([k, v]); }
  return true;
}
function tel(S, me) {
  const m = S.m, ch = miaDomanda(S, me), c = S.cfg.roulette, pronto = S.chiedi?.tipo === 'pronto' && S.chiedi.uids.includes(me) && !S.chiedi.fatti.includes(me);
  const bt = (v, t, cls = '') => `<button class="b ${cls}" data-r='${JSON.stringify(v)}'>${t}</button>`, avv = (t, cls = '') => `<div class="avviso ${cls}">${t}</div>`;
  if (!m?.fila || (!m.fila.includes(me) && m.banco !== me)) return { alto: avv('Questo giro è già cominciato: giochi il prossimo.'), carte: '' };
  if (ch && mio.q !== ch.id) mio = { q: ch.id, l: [], v: mio.v };
  const B = me === m.banco, U = m.uscito, v = m.esito?.quote[me], b = ch ? raccogli(mio.l) : m.punte[me] || [], sul = Object.fromEntries(b), tot = somma(b), T = tagli(c), ora = T.includes(mio.v) ? mio.v : T[0];
  const cella = (k, stile, cls = '') => { const x = CASELLA[k], f = sul[k] ? `<i>${euro(sul[k]).replace(' €', '')}</i>` : ''; return `<${ch ? 'button' : 'div'} class="rl-t ${cls} ${U !== null ? (x.vince(U) ? 'vince' : 'perde') : ''}" ${ch ? `data-rl="${k}"` : ''} style="${stile}"><b>${x.t}</b>${f}</${ch ? 'button' : 'div'}>`; };
  const carte = `<div class="rl-tel">${cella('n0', 'grid-column:3/6;grid-row:1', 'verde')}${Array.from({ length: 36 }, (_, i) => cella('n' + (i + 1), `grid-column:${(i % 3) + 3};grid-row:${Math.floor(i / 3) + 2}`, colore(i + 1))).join('')}${[1, 2, 3].map((d) => cella('d' + d, `grid-column:2;grid-row:${(d - 1) * 4 + 2}/span 4`, 'fuori')).join('')}${['basso', 'pari', 'rosso', 'nero', 'dispari', 'alto'].map((k, i) => cella(k, `grid-column:1;grid-row:${i * 2 + 2}/span 2`, `fuori ${k === 'rosso' || k === 'nero' ? k : ''}`)).join('')}${[1, 2, 3].map((d) => cella('c' + d, `grid-column:${d + 2};grid-row:14`, 'fuori')).join('')}</div>`;
  let alto, sotto;
  if (m.esito) { alto = avv(`<span class="rl-num ${colore(U)}">${U}</span>${v > 0 ? `Vinci ${euro(v)}!` : v < 0 ? `Perdi ${euro(-v)}` : 'Pari e patta'}`, v > 0 ? 'oro' : v < 0 ? 'rosso' : ''); sotto = pronto ? bt(1, 'Pronto per un altro giro', 'oro') : avv('Aspetto gli altri...'); }
  else if (ch) {
    alto = `<div class="rl-riga">${T.map((x) => `<button class="rl-taglio ${x === ora ? 'sel' : ''}" data-rl="=${x}">${euro(x).replace(' €', '')}</button>`).join('')}<span>sul tappeto<b>${euro(tot)}</b><small>al massimo ${euro(c.max)}</small></span></div>`;
    sotto = `<div class="due rl-due"><button class="b chiaro" data-rl="-">Togli l'ultima</button><button class="b chiaro ${prima ? '' : 'spento'}" data-rl="+">Come prima</button></div>${bt(b, tot ? `Punto ${euro(tot)}` : 'Questo giro passo', tot ? 'oro' : 'chiaro')}`;
  } else { alto = avv(B ? 'Tieni il banco!' : U !== null ? `È uscito ${detto(U)}` : m.fase === 'gira' ? 'La pallina gira...' : tot ? `Hai puntato ${euro(tot)}` : 'Questo giro passi'); sotto = avv(m.fase === 'punta' ? 'Aspetto le puntate degli altri...' : 'Guarda la TV!'); }
  return { alto, carte, sotto };
}

export default {
  id: 'roulette', nome: 'Roulette', min: 2, copertina: 'img/cop_roulette.webp',
  breve: 'Rosso, nero o un numero secco?',
  cfg: { fiche: 10, max: 100, vincita: 500, banco: 'giro' },
  opzioni: [
    { k: 'fiche', t: 'La fiche', val: [5, 10, 20, 50], f: euro },
    { k: 'max', t: 'Puntata massima', val: [50, 100, 200, 300, 500], f: (v) => `${euro(v)} a giro` },
    { k: 'vincita', t: 'Vincita massima', val: [300, 500, 1000, 2000], f: (v) => `${euro(v)} a giro` },
    { k: 'banco', t: 'Il banco', val: ['giro', 'fermo', 'tutti'], f: (v) => ({ giro: 'cambia ogni giro', fermo: 'sempre lo stesso', tutti: 'è di tutti' })[v] },
  ],
  regole: ['Tocchi le caselle sul telefono per metterci le fiches, poi confermi.', 'Un <b>numero</b> paga 35 volte, <b>dozzine</b> e <b>colonne</b> 2, tutto il resto una.',
    'Se esce lo <b>zero</b> vince solo chi ha puntato lo zero.', 'Il <b>banco</b> paga chi vince e incassa il resto. Se è di tutti, vincite e perdite si dividono.'],
  prepara, mano, tv, lato, evento, tel, tocco,
};
