// BESTIA - tre (o cinque) carte e una briscola. Chi gioca può cambiare le carte, poi si fanno le prese: ognuna vale
// una fetta del piatto. Chi gioca e non ne fa nemmeno una va in bestia e rimette il piatto per la mano dopo.
import { mescola, dividi, euro } from '../dati.js';
import { esc } from '../comuni.js';
import { faccia } from '../facce.js';
import { elenco } from './salta.js';
import { soldi } from './minmax.js';
import { img, mazzoDa, disponi, posto, metti, et, volo } from './lasvegas.js';
import { MANI } from '../voli.js';

const ORDINE = [2, 4, 5, 6, 7, 8, 9, 10, 3, 1], SEMI = { d: 'denari', c: 'coppe', b: 'bastoni', s: 'spade' };
export const rango = (c) => ORDINE.indexOf(Number(c.slice(1, -1)));
// chi prende: la briscola più alta, altrimenti la più alta del seme d'uscita; a carte uguali (due mazzi) la prima
export function prende(tavolo, br) {
  let t = 0;
  for (let i = 1; i < tavolo.length; i++) { const a = tavolo[t], b = tavolo[i]; if (b[0] === a[0] ? rango(b) > rango(a) : b[0] === br) t = i; }
  return t;
}
// carte che si possono giocare: si risponde al seme e si supera se si può; senza il seme si taglia
export function lecite(h, tavolo, br) {
  if (!tavolo.length) return [...h];
  const seme = tavolo[0][0], alta = tavolo[prende(tavolo, br)], batte = (c) => rango(c) > rango(alta), pari = h.filter((c) => c[0] === seme);
  if (pari.length) { const su = alta[0] === seme ? pari.filter(batte) : []; return su.length ? su : pari; }
  const t = h.filter((c) => c[0] === br);
  if (!t.length) return [...h];
  if (alta[0] !== br) return t;
  const su = t.filter(batte);
  return su.length ? su : [...h];
}
const forza = (h, br) => h.reduce((a, c) => a + (c[0] === br ? 0.35 + rango(c) * 0.075 : rango(c) === 9 ? 0.45 : rango(c) === 8 ? 0.25 : 0), 0);

async function prepara(z) { z.S.m = { mazziere: null, nMano: 0 }; }

async function mano(z) {
  const S = z.S, c = S.cfg.bestia, P = z.presenti(), o = z.ordine();
  if (P.length < 2) { await z.di('pochi', { k: 2 }); return false; }
  const vecchio = S.m;
  let p = P.length - 1; // il mazziere passa ogni volta al giocatore dopo
  if (vecchio.mazziere) { let i = o.indexOf(vecchio.mazziere); for (let k = 0; k < o.length; k++) { i = (i + 1) % o.length; if (P.includes(o[i])) break; } p = Math.max(0, P.indexOf(o[i])); }
  const fila = [...P.slice(p + 1), ...P.slice(0, p + 1)], avanzo = S.piatto;
  const m = S.m = { nMano: vecchio.nMano + 1, mazziere: P[p], fila, n: c.carte, mani: {}, br: null, giocano: [], fuori: [], fase: 'dai', chi: null, detto: {}, tavolo: [], prese: Object.fromEntries(fila.map((u) => [u, 0])), presa: null, bestie: [], esito: null };
  let mazzo = mazzoDa(fila.length, c.carte === 3 ? 9 : 6);
  if (fila.length * c.carte > 60) mazzo.push(...mazzoDa(1).map((x) => x.slice(0, -1) + 'c')); // tavolate enormi: un terzo mazzo
  mazzo = mescola(mazzo, z.rnd);
  const scarti = [];
  const pesca = () => { if (!mazzo.length) mazzo = mescola(scarti.splice(0), z.rnd); return mazzo.shift(); };
  for (const u of fila) { m.mani[u] = []; z.paga(u, c.posta); }
  z.suona('moneta');
  z.di(avanzo ? 'bsAvanzo' : 'bsInizio', { nome: z.nome(fila[0]), k: m.nMano, cifra: S.piatto });
  for (let r = 0; r < c.carte; r++) for (const u of fila) { m.mani[u].push(pesca()); z.evento('dai', { uid: u, i: r }); z.suona('gira'); await z.attendi(c.carte === 3 ? 130 : 95); }
  await z.attendi(500);
  m.br = pesca();
  const br = m.br[0];
  z.evento('briscola'); z.suona('gira');
  await z.di('bsBriscola', { carta: SEMI[br] });

  // ---- chi ci sta? chi gioca può cambiare le carte, una volta sola
  m.fase = 'scelta';
  for (const u of fila) {
    if (u === fila[fila.length - 1] && !m.giocano.length) { m.giocano.push(u); break; } // passano tutti: il piatto è suo
    const h = m.mani[u];
    m.chi = u;
    z.suona('turno');
    if (Math.random() < 0.6) z.di('bsTurno', { nome: z.nome(u), cifra: S.piatto });
    const v = await z.chiedi(u, 'ci sta', {}, {
      valida: (_, x) => (x === 'passo' || x === 'gioco' ? x : undefined), predef: () => 'passo',
      bot: () => (forza(h, br) + (c.cambio ? 0.3 : 0) + Math.random() * 0.45 > 0.85 + m.giocano.length * 0.13 ? 'gioco' : 'passo'),
    });
    if (v === 'passo') {
      m.fuori.push(u); m.detto[u] = 'passo'; scarti.push(...h);
      z.evento('lascia', { uid: u }); z.suona('peccato'); z.di('bsPassa', { nome: z.nome(u) });
      await z.attendi(900);
      continue;
    }
    m.giocano.push(u); m.detto[u] = 'gioco!';
    z.suona('martello'); z.di('bsGioca', { nome: z.nome(u) });
    if (!c.cambio) { await z.attendi(800); continue; }
    const via = await z.chiedi(u, 'cambia', {}, {
      // chi tiene tutto manda un elenco vuoto, che il database non conserva: qui arriva come null
      valida: (_, x = []) => (Array.isArray(x ??= []) && x.length <= h.length && new Set(x).size === x.length && x.every((i) => Number.isInteger(i) && i >= 0 && i < h.length) ? x : undefined), predef: () => [],
      bot: () => h.map((x, i) => [x, i]).filter(([x]) => x[0] !== br && rango(x) < 8).map(([, i]) => i),
    });
    m.detto[u] = via.length ? `ne cambia ${via.length}` : 'non cambia';
    for (const i of via) { z.evento('via', { uid: u, i }); z.suona('volo'); await z.attendi(160); }
    if (via.length) {
      await z.attendi(500);
      const butta = via.map((i) => h[i]);
      for (const i of via) { h[i] = pesca(); z.evento('arriva', { uid: u, i }); z.suona('gira'); await z.attendi(200); }
      scarti.push(...butta);
    }
    z.di(via.length ? 'bsCambia' : 'bsNonCambia', { nome: z.nome(u), k: via.length });
    await z.attendi(900);
  }
  m.chi = null;

  const tot = S.piatto, vincite = {};
  const da = (u, v) => { if (v) { z.incassa(u, v); vincite[u] = (vincite[u] || 0) + v; } };
  if (m.giocano.length === 1) {
    const u = m.giocano[0];
    da(u, tot); S.versato = {};
    m.esito = { tot, quote: vincite, solo: u }; m.fase = 'esito';
    z.evento('vince', { uids: [u] }); z.suona('fanfara');
    await z.di('bsSolo', { nome: z.nome(u), cifra: tot });
  } else {
    // ---- le prese
    m.fase = 'prese'; m.detto = {};
    z.salva();
    await z.di('bsVia', { nome: z.nome(m.giocano[0]), k: m.giocano.length });
    const vincitori = [];
    let primo = 0;
    for (let g = 0; g < c.carte; g++) {
      m.presa = null; m.tavolo = []; m.giro = g + 1;
      for (let k = 0; k < m.giocano.length; k++) {
        const u = m.giocano[(primo + k) % m.giocano.length], h = m.mani[u], T = m.tavolo.map((x) => x.c), L = lecite(h, T, br);
        m.chi = u;
        z.suona('turno');
        const ok = h.map((x, i) => i).filter((i) => L.includes(h[i])), peggiore = () => [...ok].sort((a, b) => (h[a][0] === br) - (h[b][0] === br) || rango(h[a]) - rango(h[b]))[0];
        let i;
        if (h.length === 1) { i = 0; await z.attendi(500); } else {
          i = await z.chiedi(u, 'gioca', { ok }, {
            valida: (_, x) => (ok.includes(x) ? x : undefined), predef: peggiore,
            bot: () => { // apre con la più forte; altrimenti prende con la più piccola che basta
              const ord = [...ok].sort((a, b) => (h[b][0] === br) - (h[a][0] === br) || rango(h[b]) - rango(h[a]));
              if (!T.length) return ord[0];
              const prendo = ord.filter((x) => prende([...T, h[x]], br) === T.length);
              return prendo.length ? prendo[prendo.length - 1] : peggiore();
            },
          });
        }
        const carta = h[i];
        z.evento('gioca', { uid: u, i, carta }); z.suona('volo');
        await z.attendi(750);
        h.splice(i, 1); m.tavolo.push({ u, c: carta });
        z.salva();
        if (k && T[0][0] !== br && carta[0] === br && Math.random() < 0.6) z.di('bsTaglia', { nome: z.nome(u) });
        await z.attendi(350);
      }
      m.chi = null;
      const w = m.tavolo[prende(m.tavolo.map((x) => x.c), br)].u;
      m.presa = w; m.prese[w]++; vincitori.push(w); primo = m.giocano.indexOf(w);
      z.evento('lucida'); z.suona('moneta');
      z.di('bsPresa', { nome: z.nome(w), k: m.prese[w] });
      await z.attendi(1500);
      z.evento('raccoglie', { uid: w }); z.suona('volo');
      await z.attendi(800);
      m.tavolo = []; m.presa = null;
      z.salva();
    }
    dividi(tot, c.carte).forEach((v, k) => da(vincitori[k], v));
    S.versato = {};
    m.esito = { tot, quote: vincite }; m.fase = 'esito';
    z.evento('vince', { uids: Object.keys(vincite) }); z.suona('fanfara');
    const cap = m.giocano.find((u) => m.prese[u] === c.carte);
    await z.di(cap ? 'bsCappotto' : 'bsDivide', { nome: cap ? z.nome(cap) : elenco(Object.keys(vincite).map((u) => z.nome(u))), cifra: tot });
    m.bestie = m.giocano.filter((u) => !m.prese[u]);
    if (m.bestie.length) {
      const multa = c.tetto ? Math.min(tot, c.tetto) : tot;
      m.multa = multa;
      for (const u of m.bestie) { z.paga(u, multa); z.evento('punta', { uid: u, ril: true }); }
      z.suona('peccato');
      await z.di(m.bestie.length > 1 ? 'bsBestiaN' : 'bsBestia', { nome: elenco(m.bestie.map((u) => z.nome(u))), cifra: multa });
    }
  }
  S.ultimo = { gioco: 'bestia', vincite: { ...vincite } };
  z.salva();
  const pronti = z.presenti();
  if (!pronti.some((u) => !S.giocatori[u].bot)) await z.attendi(5000);
  await z.domanda(pronti, 'pronto', {}, { umani: true, valida: () => 1, predef: () => 1 });
  return true;
}

// ------------------------------------------------------------------ TV
function tv(box, S, ch) {
  const m = S.m;
  if (!m?.fila) { box.innerHTML = ''; ch.base = ''; return; }
  if (ch.base !== 'bs' + m.nMano) {
    ch.base = 'bs' + m.nMano; ch.h = {};
    box.innerHTML = `<div class="mm-stato" id="bsStato"></div><div class="lv-centro bs-centro"><div class="bs-br">${posto(0, 'bs-b')}<div class="mazzetto"><img src="${img()}" alt=""><img src="${img()}" alt=""></div><small id="bsSeme"></small></div><div class="bs-tav" id="bsTav"></div></div><div id="bsTavolo" class="lv bs"></div>`;
  }
  const scrivi = (id, h) => { if (ch.h[id] !== h) { ch.h[id] = h; box.querySelector(id).innerHTML = h; } };
  scrivi('#bsStato', stato(S, m));
  scrivi('#bsSeme', m.br ? `briscola ${SEMI[m.br[0]]}` : 'briscola');
  metti(box.querySelector('.bs-b'), !!m.br, m.br);
  const G = m.giocano, w = Math.min(128, 1010 / Math.max(G.length, 1) - 12);
  scrivi('#bsTav', G.length ? G.map((u) => `<div class="bs-p" data-u="${u}" style="--w:${w}px;--c:${S.giocatori[u]?.colore}">${posto(0)}<b>${esc(S.giocatori[u]?.nome || '')}</b></div>`).join('') : '<p>Chi ci sta?</p>');
  for (const e of box.querySelectorAll('.bs-p')) {
    const t = m.tavolo.find((x) => x.u === e.dataset.u);
    metti(e.querySelector('.sl'), !!t, t?.c);
    e.classList.toggle('prende', m.presa === e.dataset.u); e.classList.toggle('tocca', m.chi === e.dataset.u && m.fase === 'prese');
  }
  const tav = box.querySelector('#bsTavolo'), gs = m.fila.filter((u) => S.giocatori[u] && !m.fuori.includes(u)).sort((a, b) => S.giocatori[a].ord - S.giocatori[b].ord);
  for (const e of [...tav.children]) if (!gs.includes(e.dataset.uid) && !e.classList.contains('esce')) { e.classList.add('esce'); setTimeout(() => e.remove(), 700); }
  const L = disponi(gs.length), K = L.k * (m.n === 5 ? 0.62 : 1);
  gs.forEach((u, n) => {
    let e = [...tav.children].find((x) => x.dataset.uid === u && !x.classList.contains('esce'));
    if (!e) {
      e = document.createElement('div');
      e.dataset.uid = u;
      e.innerHTML = `<div class="mm-f"><div class="mm-av"></div><b></b></div><div class="mm-c">${Array.from({ length: m.n }, (_, i) => posto(i)).join('')}</div><div class="mm-p lv-p"><small>prese</small><b>0</b></div><div class="mm-t"></div>`;
      tav.appendChild(e);
    }
    const P = L.posti[n], h = m.mani[u] || [], v = m.esito?.quote[u], b = m.bestie.includes(u);
    e.style.cssText = `left:${P.x}px;top:${P.y}px;width:${P.w}px;height:${P.h}px;--k:${L.k}px;--kc:${K}px;--c:${S.giocatori[u].colore}`;
    e.className = `mm-g ${m.chi === u ? 'turno' : ''} ${b ? 'cade' : v ? 'vince' : ''} ${m.fase === 'prese' || m.esito ? 'aperta' : ''}`;
    const q = (s) => e.querySelector(s), testo = (el, t) => { if (el.textContent !== String(t)) el.textContent = t; };
    const um = b ? 'triste' : v || m.presa === u ? 'felice' : 'normale', kf = S.giocatori[u].av + um;
    if (ch.h['f' + u] !== kf || !q('.mm-av').firstChild) { ch.h['f' + u] = kf; q('.mm-av').innerHTML = faccia(S.giocatori[u].av, um); }
    testo(q('.mm-f b'), S.giocatori[u].nome);
    e.querySelectorAll('.sl').forEach((s, i) => metti(s, i < h.length, null));
    testo(q('.lv-p b'), m.prese[u]);
    const t = [m.mazziere === u ? '<i class="mano">fa le carte</i>' : '', b ? '<em class="v rosso">IN BESTIA!</em>' : '', v ? `<em class="v">+${euro(v)}</em>` : !b && m.detto[u] ? `<em>${esc(m.detto[u])}</em>` : ''].join('');
    if (ch.h['t' + u] !== t || (t && !q('.mm-t').firstChild)) { ch.h['t' + u] = t; q('.mm-t').innerHTML = t; }
  });
}
function stato(S, m) {
  if (m.bestie.length) return `${m.bestie.map((u) => et(S, u)).join(' ')} in bestia: ${m.bestie.length > 1 ? 'rimettono' : 'rimette'} ${euro(m.multa)}${m.bestie.length > 1 ? ' a testa' : ''}`;
  if (m.esito?.solo) return `${et(S, m.esito.solo)} resta da solo e prende il piatto`;
  if (m.esito) return 'Il piatto è diviso: una fetta per ogni presa';
  if (m.fase === 'dai') return 'Si danno le carte';
  if (m.presa) return `${et(S, m.presa)} prende!`;
  if (!m.chi) return '';
  return m.fase === 'scelta' ? `${et(S, m.chi)} ${m.giocano.includes(m.chi) ? 'cambia le carte?' : 'gioca o passa?'}` : `${m.giro}ª presa: tocca a ${et(S, m.chi)}`;
}
const lato = (S) => (S.m?.fila ? `<div class="cpiatto"><small>nel piatto</small><b id="mmPiatto">${euro(S.m.esito ? S.m.bestie.length ? S.piatto : S.m.esito.tot : S.piatto)}</b><span>${S.m.bestie.length ? 'per la prossima mano' : `${euro(Math.floor((S.m.esito ? S.m.esito.tot : S.piatto) / S.m.n))} a presa`}</span></div>` : '');
function evento(box, e, S) {
  const g = [...box.querySelectorAll('.mm-g:not(.esce)')].find((x) => x.dataset.uid === e.uid), { posa, carta, dove, anima } = volo, slot = g?.querySelector(`.sl[data-i="${e.i}"]`);
  const centro = (u) => [...box.querySelectorAll('.bs-p')].find((x) => x.dataset.u === u)?.querySelector('.sl');
  const lancia = (s, dur, c) => { const a = dove(s, box), ry = c ? 180 : 0; s.classList.add('partita'); anima(carta(box, c), [{ transform: posa(...MANI, 0.45, -30) }, { transform: posa((MANI[0] + a.x) / 2, (MANI[1] + a.y) / 2 - 90, Math.max(a.k * 1.4, 0.5), 150, ry / 2) }, { transform: posa(a.x, a.y, a.k, 360, ry) }], dur, S, 'ease-out', () => s.classList.remove('partita')); };
  const va = (s, a, c, dur, ry = 180) => { const d = dove(s, box); s.classList.add('partita'); anima(carta(box, c), [{ transform: posa(d.x, d.y, d.k, 0, c && ry ? 0 : c ? 180 : 0) }, { transform: posa((d.x + a.x) / 2, (d.y + a.y) / 2 - 60, Math.max(d.k, a.k) * 1.2, 6, c ? 90 : 0) }, { transform: posa(a.x, a.y, a.k, 0, c ? 180 : 0) }], dur, S, 'ease-in-out', () => setTimeout(() => s.classList.remove('partita'), 130)); };
  if (e.tipo === 'dai' && slot) lancia(slot, 550);
  else if (e.tipo === 'arriva' && slot) lancia(slot, 700);
  else if (e.tipo === 'briscola') lancia(box.querySelector('.bs-b'), 800, S.m.br);
  else if (e.tipo === 'via' && slot) va(slot, { x: MANI[0], y: MANI[1], k: 0.4 }, null, 600);
  else if (e.tipo === 'gioca' && slot && centro(e.uid)) va(slot, dove(centro(e.uid), box), e.carta, 700);
  else if (e.tipo === 'raccoglie' && g) {
    const a = dove(g.querySelector('.lv-p'), box);
    S.m.tavolo.forEach((t, n) => { const s = centro(t.u); if (!s) return; const d = dove(s, box); s.classList.add('partita'); anima(carta(box, t.c), [{ transform: posa(d.x, d.y, d.k, 0, 180) }, { transform: posa(a.x, a.y, 0.16, 200 + n * 30, 180) }], 700, S, 'ease-in', () => setTimeout(() => s.classList.remove('partita'), 250)); });
  } else if (e.tipo === 'punta') soldi(box, g, 6);
}

// ------------------------------------------------------------------ telefono: le carte sono i comandi
function tel(S, me, sel) {
  const m = S.m, ch = S.chiedi, tocca = ch && ch.uids.includes(me) && !ch.fatti.includes(me) ? ch.tipo : '';
  const bt = (v, t, cls = '') => `<button class="b ${cls}" data-r='${JSON.stringify(v)}'>${t}</button>`, avv = (t, cls = '') => `<div class="avviso ${cls}">${t}</div>`;
  if (!m?.fila || !m.fila.includes(me)) return { alto: avv('Questa mano è già cominciata: giochi la prossima.'), carte: '' };
  const h = m.mani[me] || [], E = m.esito, fuori = m.fuori.includes(me), via = tocca === 'cambia' && sel.id === ch.id && Array.isArray(sel.i) ? sel.i : [];
  const br = m.br ? `<div class="somma"><span>briscola <b>${SEMI[m.br[0]]}</b></span>${m.fase === 'prese' ? `<span>prese <b>${m.prese[me]}</b></span>` : ''}</div>` : '';
  const k = (x, i) => {
    const im = `<img src="${img(x)}" alt="">`;
    if (tocca === 'cambia') return `<button class="k ${via.includes(i) ? 'sel' : ''}" data-sel="${JSON.stringify(via.includes(i) ? via.filter((y) => y !== i) : [...via, i])}">${im}</button>`;
    if (tocca === 'gioca') return ch.ok.includes(i) ? `<button class="k si" data-r="${i}">${im}</button>` : `<div class="k ferma">${im}</div>`;
    return `<div class="k">${im}</div>`;
  };
  const carte = fuori ? '' : `<div class="mano3 ${h.length > 3 ? 'quattro' : ''}">${h.map(k).join('')}</div>`;
  if (E) {
    const v = E.quote[me], b = m.bestie.includes(me);
    return { alto: avv(b ? `Sei andato in bestia!<small>rimetti ${euro(m.multa)} nel piatto</small>` : v ? `Hai vinto ${euro(v)}!<small>${E.solo ? 'passano tutti gli altri' : m.prese[me] === 1 ? 'una presa' : m.prese[me] + ' prese'}</small>` : fuori ? 'Eri passato.' : 'Mano finita.', b ? 'rosso' : v ? 'oro' : ''), carte: '', sotto: tocca === 'pronto' ? bt(1, 'Pronto per un\'altra mano', 'oro') : avv('Aspetto gli altri...') };
  }
  if (fuori) return { alto: avv('Sei passato. Guarda la TV!'), carte: '' };
  let alto, sotto = '';
  if (tocca === 'ci sta') { alto = avv(`Giochi o passi?<small>nel piatto ${euro(S.piatto)}</small>`, 'oro'); sotto = `<div class="due">${bt('passo', 'Passo', 'chiaro')}${bt('gioco', 'Gioco!', 'oro')}</div>`; } else if (tocca === 'cambia') { alto = avv('Tocca le carte da cambiare', 'oro'); sotto = bt(via, via.length ? `Ne cambio ${via.length}` : 'Tengo tutto', 'oro'); } else if (tocca === 'gioca') alto = avv(`Tocca la carta da giocare${m.tavolo.length ? `<small>uscita a ${SEMI[m.tavolo[0].c[0]]}</small>` : '<small>apri tu</small>'}`, 'oro');
  else alto = avv(m.presa === me ? 'La presa è tua!' : m.chi && m.chi !== me ? `Tocca a ${esc(S.giocatori[m.chi]?.nome || '')}` : h.length < m.n && m.fase === 'dai' ? 'Si danno le carte...' : 'Guarda la TV');
  return { alto: alto + br, carte, sotto };
}

export default {
  id: 'bestia', nome: 'Bestia', min: 2, copertina: 'img/cop_bestia.webp',
  breve: 'Fai almeno una presa, o paghi il piatto.',
  cfg: { posta: 50, carte: 3, cambio: true, tetto: 500 },
  opzioni: [
    { k: 'posta', t: 'Posta a testa', val: [10, 20, 30, 50, 100, 200], f: euro },
    { k: 'carte', t: 'Carte a testa', val: [3, 5], f: String },
    { k: 'cambio', t: 'Chi gioca', val: [false, true], f: (v) => (v ? 'può cambiare' : 'non cambia') },
    { k: 'tetto', t: 'Chi va in bestia', val: [200, 300, 500, 1000, 2000, 0], f: (v) => (v ? 'max ' + euro(v) : 'tutto il piatto') },
  ],
  regole: ['Guardi le carte e la briscola: <b>giochi</b> o passi? Chi gioca può cambiare le carte che vuole.', 'Si risponde al seme e si supera se si può; senza quel seme si taglia. Valgono di più asso, tre, re.',
    'Ogni presa vale una fetta del piatto. Se passano tutti, il piatto va all\'ultimo.', 'Chi gioca e non fa prese va <b>in bestia</b>: rimette il piatto per la mano dopo.'],
  prepara, mano, tv, lato, evento, tel,
};
