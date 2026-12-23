// SETTE E MEZZO - un giocatore tiene il banco e gli altri gli puntano contro. Figure mezzo punto, re di denari matta.
import { mescola, euro } from '../dati.js';
import { esc } from '../comuni.js';
import { faccia } from '../facce.js';
import { elenco } from './salta.js';
import { soldi, quote } from './minmax.js';
import { img, mazzoDa, disponi, posto, metti, et, volo } from './lasvegas.js';
import { MANI } from '../voli.js';

const num = (c) => Number(c.slice(1, -1)), matta = (c) => c.slice(0, -1) === 'd10', MAX = 10;
export function punti(h) {
  const t = h.filter((c) => !matta(c)).reduce((a, c) => a + (num(c) > 7 ? 0.5 : num(c)), 0);
  let r = t;
  for (let n = h.filter(matta).length; n > 0; n--) { // la matta vale quello che serve: mezzo o da uno a sette
    const manca = 7.5 - r;
    r += n > 1 ? 0.5 : manca <= 0.5 ? 0.5 : manca % 1 ? Math.min(7, Math.floor(manca)) : manca;
  }
  return r;
}
const forza = (h) => { const p = punti(h); return p > 7.5 ? 0 : p === 7.5 && h.length === 2 ? 8 : p; };
const scritto = (v) => (v % 1 ? (v > 1 ? Math.floor(v) : '') + '½' : String(v)), detto = (v) => (v % 1 ? (v > 1 ? Math.floor(v) + ' e mezzo' : 'mezzo') : String(v));

async function prepara(z) { z.S.m = { banco: null, passa: null, nMano: 0 }; }

async function mano(z) {
  const S = z.S, c = S.cfg.sette, P = z.presenti(), o = z.ordine();
  if (P.length < 2) { await z.di('pochi', { k: 2 }); return false; }
  const vecchio = S.m;
  let banco = P.includes(vecchio.passa) ? vecchio.passa : c.banco === 'fermo' && P.includes(vecchio.banco) ? vecchio.banco : null;
  if (!banco) { let i = vecchio.banco ? o.indexOf(vecchio.banco) : o.length - 1; do i = (i + 1) % o.length; while (!P.includes(o[i])); banco = o[i]; }
  const p = P.indexOf(banco), fila = [...P.slice(p + 1), ...P.slice(0, p)], tutti = [...fila, banco];
  const m = S.m = { nMano: vecchio.nMano + 1, banco, passa: null, fila, mani: Object.fromEntries(tutti.map((u) => [u, []])), punta: {}, vista: {}, sballa: [], detto: {}, chi: null, fase: 'dai', esito: null };
  S.versato = {};
  const mazzo = mescola(mazzoDa(tutti.length, 8), z.rnd);
  await z.di(vecchio.passa === banco ? 'smBancoVinto' : 'smBanco', { nome: z.nome(banco), k: m.nMano });
  const dai = async (u, ms) => { m.mani[u].push(mazzo.shift()); z.evento('dai', { uid: u, i: m.mani[u].length - 1 }); z.suona('gira'); await z.attendi(ms); };
  for (const u of tutti) await dai(u, 220);
  await z.attendi(400);

  // ---- si punta tutti insieme, guardando la propria carta
  m.fase = 'punta';
  z.di('smPuntate');
  const Q = quote(c), r = await z.domanda(fila, 'punta', { quote: Q }, {
    valida: (_, x) => (Q.includes(x) ? x : undefined), predef: () => Q[0],
    bot: (u) => { const v = punti(m.mani[u]); return Q[Math.min(Q.length - 1, Math.floor(Math.random() * Q.length * (v >= 6 || v <= 0.5 ? 1 : 0.5)))]; },
  });
  for (const u of fila) { m.punta[u] = r[u]; z.paga(u, r[u]); z.evento('punta', { uid: u }); }
  z.suona('moneta');
  z.salva();
  await z.attendi(1000);

  // ---- ognuno chiede carta o sta; il banco gioca per ultimo
  m.fase = 'gioca';
  const gioca = async (u, bot) => {
    const h = m.mani[u];
    m.chi = u;
    z.suona('turno');
    while (h.length < MAX && mazzo.length) {
      const v = await z.chiedi(u, 'carta', {}, { valida: (_, x) => (x === 'carta' || x === 'sto' ? x : undefined), predef: () => 'sto', bot: () => (bot(h) ? 'carta' : 'sto') });
      if (v === 'sto') { m.detto[u] = 'sto'; z.suona('martello'); z.di('smSto', { nome: z.nome(u) }); await z.attendi(700); return; }
      m.detto[u] = 'carta!';
      if (Math.random() < 0.6) z.di('smCarta', { nome: z.nome(u) });
      await dai(u, 1000);
      const t = punti(h);
      if (t > 7.5) {
        m.sballa.push(u); m.vista[u] = true; m.detto[u] = 'sballato';
        z.evento('sballa', { uid: u }); z.suona('peccato');
        await z.di(u === banco ? 'smBancoSballa' : 'smSballa', { nome: z.nome(u), k: detto(t) });
        return;
      }
      if (t === 7.5) {
        m.vista[u] = true; m.detto[u] = h.length === 2 ? 'reale!' : 'sette e mezzo!';
        z.evento('fatto', { uid: u }); z.suona('fanfara');
        await z.di(h.length === 2 ? 'smReale' : 'smSetteMezzo', { nome: z.nome(u) });
        return;
      }
    }
  };
  for (const u of fila) { if (Math.random() < 0.6) z.di('smTurno', { nome: z.nome(u) }); await gioca(u, (h) => punti(h) < 4.5 + Math.random()); }
  const vivi = fila.filter((u) => !m.sballa.includes(u));
  m.vista[banco] = true; m.chi = banco; m.fase = 'banco';
  z.salva();
  if (vivi.length) {
    await z.di('smToccaBanco', { nome: z.nome(banco) });
    if (punti(m.mani[banco]) < 7.5) await gioca(banco, (h) => punti(h) < (vivi.length > 1 ? 5 : 4.5));
  }

  // ---- si scopre e si paga: a pari punti vince il banco
  m.chi = null;
  for (const u of fila) m.vista[u] = true;
  z.salva(); z.suona('gira');
  await z.attendi(1300);
  const fb = forza(m.mani[banco]), tot = S.piatto, quoteV = {}, reali = [];
  let saldo = 0;
  for (const u of fila) {
    const v = m.punta[u], f = forza(m.mani[u]), vince = f > fb;
    if (vince) {
      const x = v * (f === 8 && c.doppio ? 2 : 1);
      if (f === 8) reali.push(u);
      z.paga(banco, x); z.incassa(u, v + x); quoteV[u] = x; saldo -= x;
    } else { z.incassa(banco, v); quoteV[u] = -v; saldo += v; }
  }
  S.versato = {};
  quoteV[banco] = saldo;
  if (reali.length) m.passa = reali[0];
  m.esito = { quote: quoteV, tot }; m.fase = 'esito';
  const vinc = fila.filter((u) => quoteV[u] > 0);
  z.evento('vince', { uids: vinc.length ? vinc : [banco] }); z.suona(vinc.length ? 'fanfara' : 'moneta');
  await z.di(!vinc.length ? 'smBancoTutto' : vinc.length === fila.length ? 'smPagaTutti' : 'smVincono', { nome: vinc.length ? elenco(vinc.map((u) => z.nome(u))) : z.nome(banco), altro: z.nome(banco), cifra: Math.abs(saldo) });
  S.ultimo = { gioco: 'sette', vincite: Object.fromEntries(Object.entries(quoteV).filter(([, v]) => v > 0)) };
  z.salva();
  const pronti = z.presenti();
  if (!pronti.some((u) => !S.giocatori[u].bot)) await z.attendi(5000);
  await z.domanda(pronti, 'pronto', {}, { umani: true, valida: () => 1, predef: () => 1 });
  return true;
}

// ------------------------------------------------------------------ TV: il banco in alto, gli altri sotto
function scheda(e, S, m, ch, u, k) {
  const h = m.mani[u] || [], q = (s) => e.querySelector(s), testo = (el, t) => { if (el.textContent !== String(t)) el.textContent = t; };
  const v = m.esito?.quote[u], sb = m.sballa.includes(u), um = sb || v < 0 ? 'triste' : v > 0 ? 'felice' : m.detto[u] === 'carta!' ? 'sorpreso' : 'normale', kf = S.giocatori[u].av + um;
  if (e.dataset.f !== kf) { e.dataset.f = kf; q('.mm-av').innerHTML = faccia(S.giocatori[u].av, um); }
  testo(q('.mm-f b'), S.giocatori[u].nome);
  const w = k * 0.64, W = w * 3 + 12, passo = Math.min(w + 6, (W - w) / Math.max(h.length - 1, 1));
  q('.mm-c').style.cssText = `width:${W}px;height:${k}px`;
  e.querySelectorAll('.sl').forEach((s, i) => { s.style.left = i * passo + 'px'; s.style.display = i < Math.max(h.length, 1) ? '' : 'none'; metti(s, i < h.length, i || m.vista[u] ? h[i] : null); });
  testo(q('.lv-p b'), m.vista[u] ? scritto(punti(h)) : h.length > 1 ? '? + ' + scritto(punti(h.slice(1))) : '?');
  q('.lv-p').classList.toggle('lungo', m.vista[u] ? punti(h) > 10 : h.length > 1);
  const t = [u !== m.banco && m.punta[u] ? `<i class="mano">punta ${euro(m.punta[u])}</i>` : '', m.esito ? `<em class="${v > 0 ? 'v' : ''}">${v > 0 ? '+' : ''}${euro(v)}</em>` : m.detto[u] ? `<em class="${m.vista[u] && !sb ? 'v' : ''}">${esc(m.detto[u])}</em>` : ''].join('');
  if (e.dataset.t !== t) { e.dataset.t = t; q('.mm-t').innerHTML = t; }
  e.className = `mm-g aperta ${m.chi === u ? 'turno' : ''} ${v > 0 ? 'vince' : sb ? 'cade' : v < 0 ? 'perde' : ''} ${u === m.banco ? 'sm-banco' : ''}`;
}
const vuota = (u) => { const e = document.createElement('div'); e.dataset.uid = u; e.innerHTML = `<div class="mm-f"><div class="mm-av"></div><b></b></div><div class="mm-c">${Array.from({ length: MAX }, (_, i) => posto(i)).join('')}</div><div class="mm-p lv-p"><small>punti</small><b>?</b></div><div class="mm-t"></div>`; return e; };
function tv(box, S, ch) {
  const m = S.m;
  if (!m?.fila) { box.innerHTML = ''; ch.base = ''; return; }
  if (ch.base !== 'sm' + m.nMano) { ch.base = 'sm' + m.nMano; ch.h = {}; box.innerHTML = '<div class="mm-stato" id="smStato"></div><div class="lv sm" id="smTavolo"><div class="sm-tag">IL BANCO</div></div>'; }
  const st = stato(S, m);
  if (ch.h.st !== st) { ch.h.st = st; box.querySelector('#smStato').innerHTML = st; }
  const tav = box.querySelector('#smTavolo'), gs = m.fila.filter((u) => S.giocatori[u]), L = disponi(gs.length);
  for (const e of tav.querySelectorAll('.mm-g')) if (!S.giocatori[e.dataset.uid]) e.remove();
  for (const u of S.giocatori[m.banco] ? [m.banco, ...gs] : gs) {
    let e = [...tav.querySelectorAll('.mm-g')].find((x) => x.dataset.uid === u);
    if (!e) { e = vuota(u); tav.appendChild(e); }
    const B = u === m.banco, P = B ? { x: 238, y: 82, w: 900, h: 238 } : L.posti[gs.indexOf(u)], k = B ? 200 : L.k;
    e.style.cssText = `left:${P.x}px;top:${P.y}px;width:${P.w}px;height:${P.h}px;--k:${k}px;--c:${S.giocatori[u].colore}`;
    scheda(e, S, m, ch, u, k);
  }
}
function stato(S, m) {
  if (m.esito) return m.sballa.includes(m.banco) ? 'Il banco ha sballato e paga!' : m.passa ? `Reale! Il banco passa a ${et(S, m.passa)}` : 'Si paga: a pari punti vince il banco';
  if (m.fase === 'dai') return 'Una carta coperta a testa';
  if (m.fase === 'punta') return 'Guarda la tua carta e punta!';
  if (!m.chi) return 'Giù le carte!';
  return m.chi === m.banco ? 'Gioca il banco: carta o sta?' : `${et(S, m.chi)} carta o sta?`;
}
const lato = (S) => (S.m?.fila ? `<div class="cpiatto"><small>sul tavolo</small><b id="mmPiatto">${euro(S.m.esito ? S.m.esito.tot : S.piatto)}</b><span>banco: ${esc(S.giocatori[S.m.banco]?.nome || '')}</span></div>` : '');
function evento(box, e, S) {
  const g = [...box.querySelectorAll('.mm-g')].find((x) => x.dataset.uid === e.uid), { posa, carta, dove, anima } = volo;
  if (e.tipo === 'dai' && g) {
    const s = g.querySelector(`.sl[data-i="${e.i}"]`), c = e.i || S.m.vista[e.uid] ? S.m.mani[e.uid][e.i] : null, ry = c ? 180 : 0;
    s.style.display = ''; // potrebbe non essere ancora in vista
    const a = dove(s, box);
    s.classList.add('partita');
    anima(carta(box, c), [{ transform: posa(...MANI, 0.45, -30) }, { transform: posa((MANI[0] + a.x) / 2, (MANI[1] + a.y) / 2 - 90, Math.max(a.k * 1.4, 0.5), 150, ry / 2) }, { transform: posa(a.x, a.y, a.k, 360, ry) }], e.i ? 800 : 550, S, 'ease-out', () => s.classList.remove('partita'));
  } else if (e.tipo === 'punta') soldi(box, g, 3);
  else if (e.tipo === 'sballa' && g) g.animate([{ transform: 'none' }, { transform: 'translate(-10px,3px) rotate(-1deg)' }, { transform: 'translate(10px,-3px) rotate(1deg)' }, { transform: 'none' }], { duration: 160, iterations: 4 });
  else if (e.tipo === 'fatto' && g) g.animate([{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 420, iterations: 2 });
}

// ------------------------------------------------------------------ telefono
function tel(S, me) {
  const m = S.m, ch = S.chiedi, tocca = ch && ch.uids.includes(me) && !ch.fatti.includes(me) ? ch.tipo : '';
  const bt = (v, t, cls = '') => `<button class="b ${cls}" data-r='${JSON.stringify(v)}'>${t}</button>`, avv = (t, cls = '') => `<div class="avviso ${cls}">${t}</div>`;
  if (!m?.fila || !m.mani[me]) return { alto: avv('Questa mano è già cominciata: giochi la prossima.'), carte: '' };
  const h = m.mani[me], B = me === m.banco, sb = m.sballa.includes(me), v = m.esito?.quote[me];
  const carte = `<div class="mano3 ${h.length > 3 ? 'quattro' : ''}">${h.map((c) => `<div class="k"><img src="${img(c)}" alt=""></div>`).join('')}</div>`;
  const info = h.length ? `<div class="somma"><span>hai <b>${scritto(punti(h))}</b></span>${B ? '<span class="bella">tieni il banco</span>' : m.punta[me] ? `<span>punti <b>${euro(m.punta[me])}</b></span>` : ''}${h.some(matta) ? '<span class="bella">matta</span>' : ''}</div>` : '';
  let alto, sotto = '';
  if (m.esito) { alto = avv(v > 0 ? `Vinci ${euro(v)}!` : v < 0 ? `Perdi ${euro(-v)}` : 'Pari e patta', v > 0 ? 'oro' : v < 0 ? 'rosso' : ''); sotto = tocca === 'pronto' ? bt(1, 'Pronto per un\'altra mano', 'oro') : avv('Aspetto gli altri...'); } else if (tocca === 'punta') { alto = avv('Quanto punti?', 'oro'); sotto = `<div class="gr">${ch.quote.map((q) => bt(q, euro(q), 'oro')).join('')}</div>`; } else if (tocca === 'carta') { alto = avv('Carta o stai?', 'oro'); sotto = `<div class="due">${bt('sto', 'Sto', 'chiaro')}${bt('carta', 'Carta!', 'oro')}</div>`; } else alto = avv(sb ? 'Hai sballato!' : m.vista[me] && punti(h) === 7.5 ? 'Sette e mezzo!' : m.fase === 'punta' ? (B ? 'Gli altri stanno puntando' : 'Puntata fatta') : m.chi && m.chi !== me ? `Tocca a ${esc(S.giocatori[m.chi]?.nome || '')}` : 'Guarda la TV', sb ? 'rosso' : '');
  return { alto: alto + info, carte, sotto };
}

export default {
  id: 'sette', nome: 'Sette e mezzo', min: 2, copertina: 'img/cop_sette.webp',
  breve: 'Carta o stai? Non sballare!',
  cfg: { quotaMin: 50, quotaMax: 200, banco: 'giro', doppio: true },
  opzioni: [
    { k: 'quotaMin', t: 'Puntata minima', val: [10, 20, 50, 100], f: euro },
    { k: 'quotaMax', t: 'Puntata massima', val: [50, 100, 200, 300, 400, 500], f: euro },
    { k: 'banco', t: 'Il banco', val: ['giro', 'fermo'], f: (v) => (v === 'giro' ? 'gira ogni mano' : 'fino a un reale') },
    { k: 'doppio', t: 'Sette e mezzo reale', val: [false, true], f: (v) => (v ? 'paga doppio' : 'paga normale') },
  ],
  regole: ['Uno di voi tiene il <b>banco</b>. Gli altri guardano la carta coperta e puntano contro di lui.', 'Chiedi carta o stai: figure mezzo punto, le altre il loro numero. Il <b>re di denari</b> è la matta e vale quello che serve.',
    'Oltre sette e mezzo sballi e perdi. A pari punti vince il banco.', 'Sette e mezzo con due carte è <b>reale</b>: chi lo fa e batte il banco prende il suo posto.'],
  prepara, mano, tv, lato, evento, tel,
};
