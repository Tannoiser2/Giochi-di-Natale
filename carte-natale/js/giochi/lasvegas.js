// LAS VEGAS - tre carte a testa e quattro coperte al centro. Si punta, si scopre una carta alla volta e chi ha
// carte dello stesso valore le scarta. Alla fine metà piatto al punteggio più basso e metà al più alto;
// chi resta senza carte fa «Las Vegas» e prende tutto.
import { mescola, dividi, euro } from '../dati.js';
import { esc } from '../comuni.js';
import { faccia } from '../facce.js';
import { elenco } from './salta.js';
import { quote, soldi } from './minmax.js';
import { creaVoli, MANI } from '../voli.js';

// carta: seme + numero + mazzo ('d7a')
export const val = (c) => Number(c.slice(1, -1));
const img = (c) => `mazzi/napoletane/${c ? c.slice(0, -1) : 'dorso'}.webp`;
const PLURALE = { 1: 'gli assi', 8: 'i fanti', 9: 'i cavalli', 10: 'i re' }, UNA = { 1: 'un asso', 8: 'un fante', 9: 'un cavallo', 10: 'un re' };
const plurale = (v) => PLURALE[v] || `i ${v}`, una = (v) => UNA[v] || `un ${v}`;
// figure 10; un asso solo vale 1, due o più valgono 11 ciascuno
export function punti(carte) {
  const assi = carte.filter((c) => val(c) === 1).length;
  return carte.reduce((a, c) => a + (val(c) === 1 ? (assi > 1 ? 11 : 1) : val(c) > 7 ? 10 : val(c)), 0);
}
const mazzoDa = (n) => (n > 10 ? ['a', 'b'] : ['a']).flatMap((d) => ['d', 'c', 'b', 's'].flatMap((s) => Array.from({ length: 10 }, (_, i) => s + (i + 1) + d)));
const attivi = (m) => m.fila.filter((u) => !m.fuori.includes(u));
const mano_ = (m, u) => m.mani[u].filter((x) => !x.via).map((x) => x.c);
const GIRI = ['1° giro', '2° giro', '3° giro', '4° giro', 'ultimo giro'];

function forza(m, u) { // 0 mano inutile, 1 ottima
  const k = mano_(m, u), p = punti(k);
  return Math.max(1 - p / 20, (p - 12) / 17) + (3 - k.length) * 0.12;
}

async function prepara(z) { z.S.m = { primo: null, nMano: 0 }; }

async function mano(z) {
  const S = z.S, c = S.cfg.lasvegas, P = z.presenti();
  if (P.length < 2) { await z.di('pochi', { k: 2 }); return false; }
  const vecchio = S.m;
  let p = 0; // la mano passa ogni volta al giocatore dopo
  if (vecchio.primo) { const o = z.ordine(); let i = o.indexOf(vecchio.primo); for (let k = 0; k < o.length; k++) { i = (i + 1) % o.length; if (P.includes(o[i])) break; } p = Math.max(0, P.indexOf(o[i])); }
  const fila = [...P.slice(p), ...P.slice(0, p)];
  const m = S.m = { nMano: vecchio.nMano + 1, primo: fila[0], fila, mani: {}, centro: [null, null, null, null], fuori: [], fase: 'dai', giro: 0, quota: 0, messo: {}, chi: null, rilanci: 0, detto: {}, lucida: null, scoperti: false, esito: null };
  S.versato = {};
  const mazzo = mescola(mazzoDa(fila.length), z.rnd);
  z.di('lvInizio', { nome: z.nome(fila[0]), k: m.nMano });
  for (const u of fila) { m.mani[u] = []; z.paga(u, c.invito); }
  z.suona('moneta');
  for (let r = 0; r < 3; r++) for (const u of fila) { m.mani[u].push({ c: mazzo.shift(), via: false }); z.evento('dai', { uid: u, i: r }); z.suona('gira'); await z.attendi(130); }
  const coperte = mazzo.splice(0, 4); // non vanno nello stato finché non si scoprono
  z.evento('centro'); z.suona('gira');
  await z.attendi(1100);

  const lascia = async (u) => {
    m.fuori.push(u); m.detto[u] = 'lascio';
    z.evento('lascia', { uid: u }); z.suona('peccato'); z.di('mmLascia', { nome: z.nome(u) });
    await z.attendi(1000);
    const r = attivi(m);
    if (r.length === 2 && fila.length > 2) z.di('mmDue', { nome: z.nome(r[0]), altro: z.nome(r[1]) });
  };
  // ---- un giro di scommesse: parla per primo chi ha più carte, a partire da chi è di mano
  const scommesse = async (g) => {
    Object.assign(m, { fase: 'puntata', giro: g, quota: 0, messo: {}, rilanci: 0, detto: {}, chi: null, lucida: null });
    z.salva();
    if (g === 4) await z.di('lvUltimo');
    const dopo = (u) => { const a = attivi(m), i = a.indexOf(u); return [...a.slice(i + 1), ...a.slice(0, i)]; };
    const a = attivi(m), piu = Math.max(...a.map((u) => mano_(m, u).length)), via = a.findIndex((u) => mano_(m, u).length === piu);
    let coda = [...a.slice(via), ...a.slice(0, via)];
    while (coda.length && attivi(m).length > 1) {
      const u = coda.shift(), Q = quote(c);
      m.chi = u;
      z.suona('turno');
      const deve = m.quota - (m.messo[u] || 0);
      if (!m.quota) {
        if (Math.random() < 0.6) z.di('lvParla', { nome: z.nome(u) });
        const v = await z.chiedi(u, 'apre', { quote: Q }, {
          valida: (_, x) => (x === 'passa' || Q.includes(x) ? x : undefined), predef: () => 'passa',
          bot: () => { const f = forza(m, u); return f > 0.45 && Math.random() < 0.65 ? Q[Math.min(Q.length - 1, Math.floor(Math.random() * f * Q.length))] : 'passa'; },
        });
        if (v === 'passa') { m.detto[u] = 'busso'; z.suona('martello'); z.evento('bussa', { uid: u }); z.di('lvPassa', { nome: z.nome(u) }); await z.attendi(650); continue; }
        m.quota = v; m.messo[u] = v; z.paga(u, v); m.detto[u] = euro(v);
        z.evento('punta', { uid: u, v }); z.suona('moneta');
        await z.di(v >= c.quotaMax && c.quotaMax >= 2 * c.quotaMin ? 'mmQuotaAlta' : 'mmQuota', { nome: z.nome(u), cifra: v });
        coda = dopo(u); // devono rispondere tutti, anche chi aveva bussato
        continue;
      }
      const ril = m.rilanci < c.rilanci ? Q.slice(0, 4).map((x) => m.quota + x) : [];
      const v = await z.chiedi(u, 'vede', { deve, ril }, {
        valida: (_, x) => (x === 'vede' || x === 'lascia' || ril.includes(x) ? x : undefined), predef: () => 'lascia',
        bot: () => { const f = forza(m, u), r = Math.random(); if (f < 0.32 && r < 0.6) return 'lascia'; if (ril.length && f > 0.7 && r < 0.35) return ril[Math.floor(Math.random() * ril.length)]; return 'vede'; },
      });
      if (v === 'lascia') { await lascia(u); continue; }
      if (v === 'vede') {
        m.messo[u] = m.quota; z.paga(u, deve); m.detto[u] = 'vedo';
        z.evento('punta', { uid: u, v: deve }); z.suona('moneta'); z.di('mmPaga', { nome: z.nome(u), cifra: deve });
        await z.attendi(500);
      } else {
        const d = v - (m.messo[u] || 0);
        m.quota = v; m.messo[u] = v; m.rilanci++; z.paga(u, d); m.detto[u] = 'rilancio a ' + euro(v);
        z.evento('punta', { uid: u, v: d, ril: true }); z.suona('offerta');
        await z.di('mmRilancia', { nome: z.nome(u), cifra: v });
        coda = dopo(u);
      }
    }
    m.chi = null;
    z.salva();
    return attivi(m).length > 1;
  };

  let aperta = await scommesse(0), vegas = [];
  for (let i = 0; i < 4 && aperta && !vegas.length; i++) {
    // ---- si scopre una carta; se il valore è già uscito si sostituisce con una del mazzo
    Object.assign(m, { fase: 'scopre', detto: {}, quota: 0 });
    z.salva();
    await z.di('lvScopre', { k: i + 1 });
    let nuova = coperte[i];
    for (;;) {
      m.centro[i] = nuova; m.lucida = i;
      z.evento('scopre', { i }); z.suona('gira');
      await z.attendi(1300);
      if (!m.centro.some((x, k) => x && k !== i && val(x) === val(nuova))) break;
      if (!mazzo.length) break;
      await z.di('lvDoppia', { carta: una(val(nuova)) });
      z.evento('sostituisce', { i, carta: nuova }); z.suona('volo');
      m.centro[i] = null;
      z.salva();
      await z.attendi(900);
      nuova = mazzo.shift();
    }
    // ---- via tutte le carte dello stesso valore
    const v = val(nuova), chi = attivi(m).filter((u) => mano_(m, u).some((x) => val(x) === v));
    if (!chi.length) await z.di('lvNessuno', { carta: una(v) });
    else {
      z.di('lvVia', { carta: plurale(v) });
      for (const u of chi) {
        const q = [];
        m.mani[u].forEach((x, k) => { if (!x.via && val(x.c) === v) { x.via = true; q.push(k); } });
        m.detto[u] = q.length > 1 ? `scarta ${q.length} carte` : 'scarta';
        z.evento('scarta', { uid: u, q, i, carte: q.map((k) => m.mani[u][k].c) }); z.suona('volo');
        await z.attendi(850);
      }
      vegas = chi.filter((u) => !mano_(m, u).length);
      if (!vegas.length) await z.di(chi.length > 1 ? 'lvScartanoN' : 'lvScarta', { nome: elenco(chi.map((u) => z.nome(u))), carta: una(v) });
      const una1 = chi.find((u) => mano_(m, u).length === 1);
      if (!vegas.length && una1) await z.di('lvUnaSola', { nome: z.nome(una1) });
    }
    if (!vegas.length) aperta = await scommesse(i + 1);
  }

  const tot = S.piatto, E = { tot, quote: {} };
  const da = (us, q) => dividi(q, us.length).forEach((x, k) => { E.quote[us[k]] = (E.quote[us[k]] || 0) + x; z.incassa(us[k], x); });
  if (vegas.length) {
    m.fase = 'vegas'; m.scoperti = true;
    E.vegas = vegas;
    da(vegas, tot);
    S.versato = {}; m.esito = E;
    z.evento('vince', { uids: vegas, vegas: true }); z.suona('fanfara');
    await z.di(vegas.length > 1 ? 'lvVegasN' : 'lvVegas', { nome: elenco(vegas.map((u) => z.nome(u))), cifra: tot });
  } else if (!aperta) {
    const v = attivi(m)[0];
    E.solo = v;
    da([v], tot);
    S.versato = {}; m.fase = 'esito'; m.esito = E;
    z.evento('vince', { uids: [v] }); z.suona('fanfara');
    await z.di('mmSolo', { nome: z.nome(v), cifra: tot });
  } else {
    Object.assign(m, { fase: 'mostra', detto: {}, chi: null });
    z.salva();
    await z.di('lvMostra');
    m.scoperti = true;
    z.evento('mostra'); z.suona('gira');
    await z.attendi(2200);
    const a = attivi(m), pt = Object.fromEntries(a.map((u) => [u, punti(mano_(m, u))]));
    const lo = Math.min(...a.map((u) => pt[u])), hi = Math.max(...a.map((u) => pt[u]));
    const bassi = a.filter((u) => pt[u] === lo), alti = a.filter((u) => pt[u] === hi), [q1, q2] = dividi(tot, 2);
    E.min = { v: lo, uids: bassi }; E.max = { v: hi, uids: alti };
    da(bassi, q1); da(alti, q2);
    S.versato = {}; m.fase = 'esito'; m.esito = E;
    z.evento('vince', { uids: Object.keys(E.quote) }); z.suona('fanfara');
    if (lo === hi) await z.di('lvPari', { k: lo, cifra: tot });
    else await z.di('mmVince2', { nome: elenco(bassi.map((u) => z.nome(u))), k: lo, altro: elenco(alti.map((u) => z.nome(u))), h: hi, cifra: tot });
  }
  S.ultimo = { gioco: 'lasvegas', vincite: { ...E.quote } };
  z.salva();
  const pronti = z.presenti();
  if (!pronti.some((u) => !S.giocatori[u].bot)) await z.attendi(6000);
  await z.domanda(pronti, 'pronto', {}, { umani: true, valida: () => 1, predef: () => 1 });
  return true;
}

// ------------------------------------------------------------------ TV
const AREA = { w: 1376, y: 338, h: 574, sp: 12 }, G = { w: 256, h: 400 };
const volo = creaVoli({ ...G, dorso: img(), faccia: img });
function disponi(n) {
  let meglio = null;
  for (let col = 1; col <= 4; col++) {
    const rig = Math.ceil(n / col), w = (AREA.w - (col - 1) * AREA.sp) / col, h = Math.min(290, (AREA.h - (rig - 1) * AREA.sp) / rig);
    let k = Math.min(h - 28, 240);
    while (k > 40 && Math.max(100, k * 0.95) + Math.max(60, k * 0.6) + 3 * k * 0.64 + 12 + 3 * 12 + 32 > w) k--;
    if (!meglio || k > meglio.k + 1) meglio = { col, rig, w: Math.min(w, 820), h, k };
  }
  const { col, rig, w, h, k } = meglio, y0 = AREA.y + (AREA.h - rig * h - (rig - 1) * AREA.sp) / 2;
  return { k, posti: Array.from({ length: n }, (_, i) => { const r = Math.floor(i / col), q = r === rig - 1 ? n - r * col : col, x0 = (AREA.w - q * w - (q - 1) * AREA.sp) / 2; return { x: x0 + (i - r * col) * (w + AREA.sp), y: y0 + r * (h + AREA.sp), w, h }; }) };
}
const posto = (i, cls = '') => `<div class="sl ${cls}" data-i="${i}"><div class="gira"><img class="retro" src="${img()}" alt=""><img class="fronte" alt=""></div></div>`;
const metti = (s, ha, c) => { s.classList.toggle('ha', ha); s.classList.toggle('vista', !!c); if (c) { const f = s.querySelector('.fronte'); if (f.dataset.c !== c) { f.dataset.c = c; f.src = img(c); } } };
const et = (S, u) => `<b class="et" style="--c:${S.giocatori[u]?.colore}">${esc(S.giocatori[u]?.nome || '')}</b>`;

function tv(box, S, ch) {
  const m = S.m;
  if (!m?.fila) { box.innerHTML = ''; ch.base = ''; return; }
  if (ch.base !== 'lv' + m.nMano) {
    ch.base = 'lv' + m.nMano; ch.h = {};
    box.innerHTML = `<div class="mm-fasi" id="lvFasi"></div><div class="mm-stato" id="lvStato"></div><div class="lv-centro">${[0, 1, 2, 3].map((i) => posto(i, 'lv-sl')).join('')}</div><div id="lvTavolo" class="lv"></div><div class="lv-insegna"><span>LAS VEGAS!</span></div>`;
  }
  const scrivi = (id, h) => { if (ch.h[id] !== h) { ch.h[id] = h; box.querySelector(id).innerHTML = h; } };
  const f = m.esito || m.fase === 'mostra' ? 5 : m.fase === 'dai' ? -1 : m.fase === 'scopre' ? m.giro + 1 : m.giro;
  scrivi('#lvFasi', GIRI.map((t, i) => `<span class="${i < f ? 'fatta' : i === f ? 'ora' : ''}">${t}</span>`).join(''));
  scrivi('#lvStato', stato(S, m));
  box.querySelector('.lv-insegna').classList.toggle('vis', !!m.esito?.vegas);
  box.querySelectorAll('.lv-centro .sl').forEach((s, i) => { metti(s, m.fase !== 'dai' || !!ch.centro, m.centro[i]); s.classList.toggle('lucida', m.lucida === i && m.fase === 'scopre'); });
  if (m.fase !== 'dai') ch.centro = 0;

  const tav = box.querySelector('#lvTavolo');
  const gs = m.fila.filter((u) => S.giocatori[u] && !m.fuori.includes(u)).sort((a, b) => S.giocatori[a].ord - S.giocatori[b].ord);
  for (const e of [...tav.children]) if (!gs.includes(e.dataset.uid) && !e.classList.contains('esce')) { e.classList.add('esce'); setTimeout(() => e.remove(), 700); }
  const D = disponi(gs.length);
  gs.forEach((u, n) => {
    let e = [...tav.children].find((x) => x.dataset.uid === u && !x.classList.contains('esce'));
    if (!e) {
      e = document.createElement('div');
      e.dataset.uid = u;
      e.innerHTML = `<div class="mm-f"><div class="mm-av"></div><b></b></div><div class="mm-c">${[0, 1, 2].map((i) => posto(i)).join('')}</div><div class="mm-p lv-p"><small>punti</small><b>?</b></div><div class="mm-t"></div>`;
      tav.appendChild(e);
    }
    const P = D.posti[n], h = m.mani[u] || [], v = m.esito?.quote[u], veg = m.esito?.vegas?.includes(u);
    e.style.cssText = `left:${P.x}px;top:${P.y}px;width:${P.w}px;height:${P.h}px;--k:${D.k}px;--c:${S.giocatori[u].colore}`;
    e.className = `mm-g ${m.chi === u ? 'turno' : ''} ${v ? 'vince' : m.esito ? 'perde' : ''} ${m.scoperti ? 'aperta' : ''}`;
    const q = (s) => e.querySelector(s), testo = (el, t) => { if (el.textContent !== String(t)) el.textContent = t; };
    const um = v ? 'felice' : m.esito ? 'triste' : m.detto[u]?.startsWith('scarta') ? 'sorpreso' : 'normale', kf = S.giocatori[u].av + um;
    if (ch.h['f' + u] !== kf || !q('.mm-av').firstChild) { ch.h['f' + u] = kf; q('.mm-av').innerHTML = faccia(S.giocatori[u].av, um); }
    testo(q('.mm-f b'), S.giocatori[u].nome);
    e.querySelectorAll('.sl').forEach((s, i) => { const x = h[i]; metti(s, !!x, x && (x.via || m.scoperti) ? x.c : null); s.classList.toggle('scartata', !!x?.via); });
    testo(q('.lv-p b'), m.scoperti && !veg ? punti(mano_(m, u)) : '?');
    const t = [m.primo === u ? '<i class="mano">di mano</i>' : '', v && m.esito.min ? `<em class="${m.esito.min.uids.includes(u) ? 'min' : 'max'}">${m.esito.min.uids.includes(u) ? 'PIÙ BASSO' : 'PIÙ ALTO'}</em>` : '', v ? `<em class="v">+${euro(v)}</em>` : m.detto[u] ? `<em>${esc(m.detto[u])}</em>` : ''].join('');
    if (ch.h['t' + u] !== t) { ch.h['t' + u] = t; q('.mm-t').innerHTML = t; }
  });
}
function stato(S, m) {
  const E = m.esito, nn = (l) => l.map((u) => et(S, u)).join(' '), chi = m.chi ? et(S, m.chi) : '';
  if (E?.vegas) return `${nn(E.vegas)} senza più carte: prende tutto il piatto!`;
  if (E?.solo) return `${nn([E.solo])} prende il piatto: gli altri sono usciti`;
  if (E) return E.min.v === E.max.v ? `Tutti a ${E.min.v}: il piatto si divide` : `Più basso con ${E.min.v}: ${nn(E.min.uids)}<i class="sep"></i>Più alto con ${E.max.v}: ${nn(E.max.uids)}`;
  if (m.fase === 'dai') return 'Tre carte a testa e quattro al centro';
  if (m.fase === 'mostra') return 'Giù le carte!';
  if (m.fase === 'scopre') { const c = m.centro[m.lucida]; return c ? `Via tutti ${plurale(val(c))}!` : 'Si scopre una carta...'; }
  if (!chi) return '';
  return m.quota ? `${chi} vede, lascia${m.rilanci < S.cfg.lasvegas.rilanci ? ' o rilancia' : ''}?` : `${chi} punta o bussa?`;
}
function lato(S) {
  const m = S.m;
  if (!m?.fila) return '';
  return `<div class="cpiatto"><small>nel piatto</small><b id="mmPiatto">${euro(m.esito ? m.esito.tot : S.piatto)}</b><span>${m.quota && m.fase === 'puntata' ? `${m.rilanci ? 'rilanciata a' : 'puntata'} ${euro(m.quota)}` : ''}</span></div>`;
}
function evento(box, e, S) {
  const g = [...box.querySelectorAll('.mm-g:not(.esce)')].find((x) => x.dataset.uid === e.uid), c = [...box.querySelectorAll('.lv-centro .sl')];
  const nascondi = (s) => { s.classList.add('partita'); return () => s.classList.remove('partita'); }, { posa, carta, dove, anima } = volo;
  const lancia = (s, dur) => { const a = dove(s, box), mostra = nascondi(s); anima(carta(box, null), [{ transform: posa(...MANI, 0.45, -30) }, { transform: posa((MANI[0] + a.x) / 2, (MANI[1] + a.y) / 2 - 90, Math.max(a.k * 1.4, 0.5), 150) }, { transform: posa(a.x, a.y, a.k, 360) }], dur, S, 'ease-out', mostra); };
  if (e.tipo === 'dai') { const s = g?.querySelector(`.sl[data-i="${e.i}"]`); if (s) lancia(s, 550); }
  else if (e.tipo === 'centro') c.forEach((s, i) => { s.classList.add('ha'); lancia(s, 700 + i * 130); });
  else if (e.tipo === 'sostituisce') { // la doppia torna al mazziere e ne arriva un'altra coperta
    const s = c[e.i], a = dove(s, box), mostra = nascondi(s);
    anima(carta(box, e.carta), [{ transform: posa(a.x, a.y, a.k, 0, 180) }, { transform: posa((MANI[0] + a.x) / 2, 200, a.k * 1.2, -200, 90) }, { transform: posa(...MANI, 0.4, -360, 0) }], 800, S, 'ease-in-out', mostra);
  } else if (e.tipo === 'scarta' && g) { // la carta scartata vola su quella uguale al centro
    const b = dove(c[e.i], box);
    e.q.forEach((k, n) => {
      const a = dove(g.querySelector(`.sl[data-i="${k}"]`), box);
      anima(carta(box, e.carte[n]), [{ transform: posa(a.x, a.y, a.k, 0, 0), opacity: 1 }, { transform: posa((a.x + b.x) / 2, (a.y + b.y) / 2 - 60, b.k * 1.25, 10 - n * 20, 180), opacity: 1, offset: 0.55 }, { transform: posa(b.x, b.y, b.k * 0.95, 14 - n * 26, 180), opacity: 1, offset: 0.85 }, { transform: posa(b.x, b.y + 30, b.k * 0.6, 20 - n * 26, 180), opacity: 0 }], 1150, S, 'ease-out');
    });
  } else if (e.tipo === 'bussa' && g) g.querySelector('.mm-av').animate([{ transform: 'none' }, { transform: 'translateY(9px) scale(.95)' }, { transform: 'none' }, { transform: 'translateY(9px) scale(.95)' }, { transform: 'none' }], { duration: 480 });
  else if (e.tipo === 'punta') soldi(box, g, e.ril ? 6 : 3);
}

// ------------------------------------------------------------------ telefono
function tel(S, me) {
  const m = S.m, ch = S.chiedi, tocca = ch && ch.uids.includes(me) && !ch.fatti.includes(me) ? ch.tipo : '';
  if (!m?.fila || !m.fila.includes(me)) return { alto: '<div class="avviso">Sei seduto fuori da questa mano: giochi la prossima.</div>', carte: '' };
  const h = m.mani[me] || [], fuori = m.fuori.includes(me), viva = h.filter((x) => !x.via).map((x) => x.c), E = m.esito;
  const bt = (v, t, cls = '') => `<button class="b ${cls}" data-r='${JSON.stringify(v)}'>${t}</button>`;
  const carte = fuori ? '' : `<div class="mano3">${h.map((x) => `<div class="k ${x.via ? 'via' : ''}"><img src="${img(x.c)}" alt=""></div>`).join('')}</div>`;
  if (E) {
    const v = E.quote[me], veg = E.vegas?.includes(me);
    return { alto: `<div class="avviso ${v ? 'oro' : ''}">${veg ? 'LAS VEGAS! ' : ''}${v ? `Hai vinto ${euro(v)}!` : fuori ? 'Avevi lasciato.' : 'Stavolta niente.'}${!fuori && E.min ? `<small>hai fatto ${punti(viva)}</small>` : ''}</div>`, carte, sotto: tocca === 'pronto' ? bt(1, 'Pronto per un\'altra mano', 'oro') : '<div class="avviso">Aspetto gli altri...</div>' };
  }
  if (fuori) return { alto: '<div class="avviso">Hai lasciato la mano. Guarda la TV!</div>', carte: '' };
  const somma = h.length === 3 ? `<div class="somma"><span>punti <b>${punti(viva)}</b></span><span>${viva.length === 1 ? 'ultima carta!' : `${viva.length} carte`}</span></div>` : '';
  let alto, sotto = '';
  if (tocca === 'apre') { alto = '<div class="avviso oro">Punti o bussi?</div>'; sotto = `<div class="gr">${ch.quote.map((q) => bt(q, euro(q), 'oro')).join('')}</div>${bt('passa', 'Busso', 'chiaro')}`; }
  else if (tocca === 'vede') {
    alto = `<div class="avviso oro">Puntata ${euro(m.quota)}${m.messo[me] ? `<small>ne hai già messi ${euro(m.messo[me])}</small>` : ''}</div>`;
    sotto = `<div class="due">${bt('lascia', 'Lascio', 'scuro')}${bt('vede', `Vedo<small>${euro(ch.deve)}</small>`, 'oro')}</div>${ch.ril.length ? `<div class="gr g${ch.ril.length}">${ch.ril.map((q) => bt(q, `<small>rilancio a</small>${euro(q)}`, 'verde')).join('')}</div>` : ''}`;
  } else {
    const c = m.fase === 'scopre' && m.centro[m.lucida], mia = c && h.some((x) => x.via && val(x.c) === val(c));
    alto = `<div class="avviso ${mia ? 'oro' : ''}">${mia ? `Hai scartato ${una(val(c))}!` : c ? `È uscito ${una(val(c))}` : m.chi ? `Tocca a ${esc(S.giocatori[m.chi]?.nome || '')}` : h.length < 3 ? 'Si danno le carte...' : 'Guarda la TV'}</div>`;
  }
  return { alto: alto + somma, carte, sotto };
}

export default {
  id: 'lasvegas', nome: 'Las Vegas', min: 2, copertina: ['mazzi/napoletane/d1.webp', 'mazzi/napoletane/s10.webp'],
  breve: 'Scarta tutto e prendi il piatto.',
  cfg: { invito: 50, quotaMin: 50, quotaMax: 200, rilanci: 2 },
  opzioni: [
    { k: 'invito', t: 'Posta a inizio mano', val: [10, 20, 50, 100, 200], f: euro },
    { k: 'quotaMin', t: 'Puntata minima', val: [10, 20, 50, 100], f: euro },
    { k: 'quotaMax', t: 'Puntata massima', val: [50, 100, 200, 300, 400, 500], f: euro },
    { k: 'rilanci', t: 'Rilanci per giro', val: [0, 1, 2, 3, 5], f: (v) => (v ? 'al massimo ' + v : 'no') },
  ],
  regole: ['Tre carte a testa e quattro coperte al centro. Si punta, poi se ne scopre una alla volta.', 'Chi ha carte dello <b>stesso valore</b> di quella scoperta le scarta.',
    'Metà piatto al punteggio <b>più basso</b>, metà al <b>più alto</b>. Chi finisce le carte fa <b>Las Vegas</b> e prende tutto.', 'Figure 10. Un asso vale 1, due o più valgono 11 ciascuno.'],
  prepara, mano, tv, lato, evento, tel,
};
