// PERLINA - tre carte a testa e tre scoperte al centro: con le proprie tre bisogna fare lo stesso totale.
// Servito, cambio (una posta) o carta da gestire (due poste), poi una puntata. Se nessuno vince o c'è un pareggio
// il piatto resta lì e si ridà: chi aveva lasciato rientra pagando la puntata, oppure aspetta.
import { mescola, euro } from '../dati.js';
import { esc } from '../comuni.js';
import { faccia } from '../facce.js';
import { elenco } from './salta.js';
import { soldi } from './minmax.js';
import { img, mazzoDa, disponi, posto, metti, et, volo } from './lasvegas.js';
import { giroScommesse, telScommesse } from '../scommesse.js';
import { MANI } from '../voli.js';

const num = (c) => Number(c.slice(1, -1));
const val = (c, dieci) => (dieci ? Math.min(10, num(c) > 7 ? 10 : num(c)) : num(c));
export const somma = (k, dieci) => k.reduce((a, c) => a + val(c, dieci), 0);
const uguali = (k, t) => { const r = t.map(num); let n = 0; for (const c of k) { const i = r.indexOf(num(c)); if (i >= 0) { r.splice(i, 1); n++; } } return n; };
export const NOMI = ['niente', 'un punto di scarto', 'punto', 'scala', 'tris', 'PERLINA'];
// 5 perlina, 4 tris, 3 scala dello stesso seme, 2 punto (conta quante carte sono uguali a quelle sul tavolo), 1 punto sopra o sotto
export function combina(k, t, dieci) {
  const v = k.map(num).sort((a, b) => a - b), eq = uguali(k, t), d = Math.abs(somma(k, dieci) - somma(t, dieci));
  const cat = eq === 3 ? 5 : v[0] === v[2] ? 4 : k.every((c) => c[0] === k[0][0]) && v[1] === v[0] + 1 && v[2] === v[1] + 1 ? 3 : d === 0 ? 2 : d === 1 ? 1 : 0;
  return { cat, forza: cat * 10 + (cat === 2 ? eq : 0), somma: somma(k, dieci) };
}
const attivi = (m) => m.fila.filter((u) => !m.fuori.includes(u));

async function prepara(z) { z.S.m = { primo: null, nMano: 0, porta: null }; }

async function mano(z) {
  const S = z.S, c = S.cfg.perlina, D = c.figure === 'dieci', vecchio = S.m, porta = vecchio.porta;
  let P = z.presenti();
  if (P.length < 2) { await z.di('pochi', { k: 2 }); return false; }
  // ---- piatto rimasto: chi era in gioco continua gratis, gli altri pagano la puntata o restano fuori
  if (porta) {
    const chiede = P.filter((u) => !porta.dentro.includes(u));
    if (chiede.length) {
      vecchio.fase = 'rientra';
      z.salva();
      await z.di('peRientra', { cifra: S.piatto });
      const r = await z.domanda(chiede, 'rientra', { v: porta.quota }, { valida: (_, x) => (x === 'si' || x === 'no' ? x : undefined), predef: () => 'no', bot: () => (Math.random() < 0.7 ? 'si' : 'no') });
      for (const u of chiede) if (r[u] === 'si') { z.paga(u, porta.quota); z.suona('moneta'); }
      P = P.filter((u) => porta.dentro.includes(u) || r[u] === 'si');
    } else P = P.filter((u) => porta.dentro.includes(u));
    if (P.length < 2) { // è rimasto uno solo: il piatto è suo
      if (!P.length) { for (const [u, x] of Object.entries(S.versato)) { S.conti[u] += x; S.piatto -= x; } S.versato = {}; S.m = { primo: vecchio.primo, nMano: vecchio.nMano, porta: null }; return true; }
      const tot = S.piatto; z.incassa(P[0], tot); S.versato = {};
      S.ultimo = { gioco: 'perlina', vincite: { [P[0]]: tot } };
      z.suona('fanfara'); await z.di('mmSolo', { nome: z.nome(P[0]), cifra: tot });
      S.m = { primo: vecchio.primo, nMano: vecchio.nMano, porta: null };
      return true;
    }
  } else S.versato = {};
  let p = 0;
  if (vecchio.primo) { const o = z.ordine(); let i = o.indexOf(vecchio.primo); for (let k = 0; k < o.length; k++) { i = (i + 1) % o.length; if (P.includes(o[i])) break; } p = Math.max(0, P.indexOf(o[i])); }
  const fila = [...P.slice(p), ...P.slice(0, p)];
  const m = S.m = { nMano: vecchio.nMano + 1, primo: fila[0], fila, mani: {}, centro: [null, null, null], fuori: [], fase: 'dai', quota: 0, messo: {}, chi: null, rilanci: 0, detto: {}, scoperti: false, esiti: {}, esito: null, porta: null, riporto: !!porta };
  let mazzo = mescola(mazzoDa(fila.length, 9), z.rnd), scarti = [];
  const pesca = () => { if (!mazzo.length) { mazzo = mescola(scarti, z.rnd); scarti = []; } return mazzo.shift(); };
  z.di(porta ? 'peRidai' : 'peInizio', { nome: z.nome(fila[0]), k: m.nMano, cifra: S.piatto });
  if (!porta) { for (const u of fila) z.paga(u, c.posta); z.suona('moneta'); }
  for (const u of fila) m.mani[u] = [];
  for (let r = 0; r < 3; r++) for (const u of fila) { m.mani[u].push(pesca()); z.evento('dai', { uid: u, i: r }); z.suona('gira'); await z.attendi(130); }
  await z.attendi(500);
  // ---- le tre carte sul tavolo, scoperte; con un tris si ridanno
  for (;;) {
    const t = [pesca(), pesca(), pesca()];
    m.fase = 'tavolo';
    for (let i = 0; i < 3; i++) { m.centro[i] = t[i]; z.evento('tavolo', { i, carta: t[i] }); z.suona('gira'); await z.attendi(750); }
    if (new Set(t.map(num)).size > 1) break;
    await z.di('peTrisTavolo');
    scarti.push(...t); m.centro = [null, null, null];
    z.salva();
    await z.attendi(700);
  }
  const T = m.centro, tot = somma(T, D);
  m.totale = tot;
  z.salva();
  await z.di('peTotale', { k: tot });

  // ---- servito, cambio o carta da gestire
  m.fase = 'cambi';
  for (const u of fila) {
    const h = m.mani[u];
    m.chi = u;
    z.suona('turno');
    if (Math.random() < 0.7) z.di('peTurno', { nome: z.nome(u) });
    const v = await z.chiedi(u, 'perlina', { cambio: c.posta, gesto: c.posta * 2 }, {
      valida: (_, x) => (x === 'servito' || x === 'gestisco' || [0, 1, 2].includes(x) ? x : undefined), predef: () => 'servito',
      bot: () => { if (combina(h, T, D).cat >= 1) return 'servito'; const s = somma(h, D); const i = [0, 1, 2].sort((a, b) => Math.abs(tot - s + val(h[a], D) - 5.5) - Math.abs(tot - s + val(h[b], D) - 5.5))[0]; return Math.random() < 0.3 ? 'gestisco' : i; },
    });
    if (v === 'servito') { m.detto[u] = 'servito'; await z.di('peServito', { nome: z.nome(u) }); continue; }
    if (v === 'gestisco') {
      z.paga(u, c.posta * 2); m.detto[u] = 'gestisce';
      h.push(pesca());
      z.evento('punta', { uid: u, ril: true }); z.evento('arriva', { uid: u, i: 3 }); z.suona('moneta');
      await z.di('peGestisce', { nome: z.nome(u), cifra: c.posta * 2 });
      const i = await z.chiedi(u, 'scarta', {}, {
        valida: (_, x) => ([0, 1, 2, 3].includes(x) ? x : undefined), predef: () => 3,
        bot: () => [0, 1, 2, 3].map((k) => [k, combina(h.filter((_, n) => n !== k), T, D)]).sort((a, b) => b[1].forza - a[1].forza || Math.abs(a[1].somma - tot) - Math.abs(b[1].somma - tot))[0][0],
      });
      z.evento('scarta', { uid: u, i }); z.suona('volo');
      await z.attendi(700);
      scarti.push(...h.splice(i, 1));
      z.salva();
      await z.attendi(300);
    } else {
      z.paga(u, c.posta); m.detto[u] = 'cambia';
      z.evento('punta', { uid: u }); z.evento('scarta', { uid: u, i: v }); z.suona('moneta'); z.suona('volo');
      z.di('peCambia', { nome: z.nome(u), cifra: c.posta });
      await z.attendi(850);
      scarti.push(h[v]); h[v] = pesca();
      z.evento('arriva', { uid: u, i: v }); z.suona('gira');
      await z.attendi(1000);
    }
  }
  m.chi = null;

  // ---- la puntata, mai più alta del piatto
  const forza = (u) => { const x = combina(m.mani[u], T, D); return x.cat ? 0.5 + x.cat * 0.1 : 0.15 + Math.random() * 0.25; };
  await z.di('pePuntata');
  const aperta = await giroScommesse(z, m, c, { coda: attivi(m), forza, tetto: () => S.piatto });
  const quota = Math.max(m.quota, c.posta), piatto = S.piatto;
  let vince = null, E;
  if (!aperta) { vince = attivi(m)[0]; E = { tot: piatto, solo: vince, quote: { [vince]: piatto } }; }
  else {
    Object.assign(m, { fase: 'mostra', detto: {}, quota: 0 });
    z.salva();
    await z.di('lvMostra');
    m.scoperti = true;
    for (const u of attivi(m)) m.esiti[u] = combina(m.mani[u], T, D);
    z.evento('mostra'); z.suona('gira');
    await z.attendi(2200);
    const a = attivi(m), best = Math.max(...a.map((u) => m.esiti[u].forza)), primi = a.filter((u) => m.esiti[u].forza === best);
    if (best >= 10 && primi.length === 1) { vince = primi[0]; E = { tot: piatto, cat: m.esiti[vince].cat, quote: { [vince]: piatto } }; }
    else E = { tot: piatto, quote: {}, pari: best >= 10 ? primi : null };
  }
  if (vince) {
    z.incassa(vince, piatto); S.versato = {};
    m.esito = E; m.fase = 'esito';
    S.ultimo = { gioco: 'perlina', vincite: { ...E.quote } };
    z.evento('vince', { uids: [vince] }); z.suona('fanfara');
    await z.di(E.solo ? 'mmSolo' : E.cat === 5 ? 'pePerlina' : 'peVince', { nome: z.nome(vince), carta: NOMI[E.cat || 0], cifra: piatto });
  } else {
    m.porta = { dentro: attivi(m), quota };
    m.esito = E; m.fase = 'esito';
    z.suona('peccato');
    await z.di(E.pari ? 'pePari' : 'peNessuno', { nome: elenco((E.pari || []).map((u) => z.nome(u))), cifra: piatto });
  }
  z.salva();
  const pronti = z.presenti();
  if (!pronti.some((u) => !S.giocatori[u].bot)) await z.attendi(5000);
  await z.domanda(pronti, 'pronto', {}, { umani: true, valida: () => 1, predef: () => 1 });
  return true;
}

// ------------------------------------------------------------------ TV
const FASI = [['dai', 'carte'], ['cambi', 'servito o cambio'], ['puntata', 'puntata'], ['mostra', 'si scopre']];
function tv(box, S, ch) {
  const m = S.m;
  if (!m?.fila) { box.innerHTML = ''; ch.base = ''; return; }
  if (ch.base !== 'pe' + m.nMano) {
    ch.base = 'pe' + m.nMano; ch.h = {};
    box.innerHTML = `<div class="mm-fasi" id="peFasi"></div><div class="mm-stato" id="peStato"></div><div class="lv-centro">${[0, 1, 2].map((i) => posto(i, 'lv-sl')).join('')}<div class="pe-tot"><small>totale da fare</small><b id="peTot">?</b></div></div><div id="peTavolo" class="lv pe"></div><div class="lv-insegna perla"><span>PERLINA!</span></div>`;
  }
  const scrivi = (id, h) => { if (ch.h[id] !== h) { ch.h[id] = h; box.querySelector(id).innerHTML = h; } };
  const k = { tavolo: 'dai', esito: 'mostra', rientra: 'mostra' }[m.fase] || m.fase, f = FASI.findIndex(([x]) => x === k);
  scrivi('#peFasi', FASI.map(([, t], i) => `<span class="${i < f ? 'fatta' : i === f ? 'ora' : ''}">${t}</span>`).join(''));
  scrivi('#peStato', stato(S, m));
  scrivi('#peTot', String(m.totale ?? '?'));
  box.querySelector('.lv-insegna').classList.toggle('vis', m.esito?.cat === 5);
  box.querySelectorAll('.lv-centro .sl').forEach((s, i) => metti(s, !!m.centro[i], m.centro[i]));
  const tav = box.querySelector('#peTavolo');
  const gs = m.fila.filter((u) => S.giocatori[u] && !m.fuori.includes(u)).sort((a, b) => S.giocatori[a].ord - S.giocatori[b].ord);
  for (const e of [...tav.children]) if (!gs.includes(e.dataset.uid) && !e.classList.contains('esce')) { e.classList.add('esce'); setTimeout(() => e.remove(), 700); }
  const L = disponi(gs.length);
  gs.forEach((u, n) => {
    let e = [...tav.children].find((x) => x.dataset.uid === u && !x.classList.contains('esce'));
    if (!e) {
      e = document.createElement('div');
      e.dataset.uid = u;
      e.innerHTML = `<div class="mm-f"><div class="mm-av"></div><b></b></div><div class="mm-c">${[0, 1, 2, 3].map((i) => posto(i, i === 3 ? 'quarta' : '')).join('')}</div><div class="mm-p lv-p"><small>punti</small><b>?</b></div><div class="mm-t"></div>`;
      tav.appendChild(e);
    }
    const P = L.posti[n], h = m.mani[u] || [], v = m.esito?.quote[u], X = m.esiti[u], pari = m.esito?.pari?.includes(u);
    e.style.cssText = `left:${P.x}px;top:${P.y}px;width:${P.w}px;height:${P.h}px;--k:${L.k}px;--c:${S.giocatori[u].colore}`;
    e.className = `mm-g ${m.chi === u ? 'turno' : ''} ${v ? 'vince' : m.esito && !pari ? 'perde' : ''} ${m.scoperti ? 'aperta' : ''}`;
    const q = (s) => e.querySelector(s), testo = (el, t) => { if (el.textContent !== String(t)) el.textContent = t; };
    const um = v ? 'felice' : pari ? 'sorpreso' : m.esito ? 'triste' : 'normale', kf = S.giocatori[u].av + um;
    if (ch.h['f' + u] !== kf || !q('.mm-av').firstChild) { ch.h['f' + u] = kf; q('.mm-av').innerHTML = faccia(S.giocatori[u].av, um); }
    testo(q('.mm-f b'), S.giocatori[u].nome);
    e.querySelectorAll('.sl').forEach((s, i) => metti(s, i < h.length, m.scoperti ? h[i] : null));
    testo(q('.lv-p b'), X ? X.somma : '?');
    const t = [m.primo === u ? '<i class="mano">di mano</i>' : '', X ? `<em class="${X.cat === 5 ? 'v' : X.cat ? 'ok' : ''}">${NOMI[X.cat]}</em>` : '', v ? `<em class="v">+${euro(v)}</em>` : m.detto[u] ? `<em>${esc(m.detto[u])}</em>` : ''].join('');
    if (ch.h['t' + u] !== t) { ch.h['t' + u] = t; q('.mm-t').innerHTML = t; }
  });
}
function stato(S, m) {
  const E = m.esito, chi = m.chi ? et(S, m.chi) : '';
  if (m.fase === 'rientra') return 'Piatto ancora in palio: chi era fuori vuole rientrare?';
  if (E?.solo) return `${et(S, E.solo)} prende il piatto: gli altri sono usciti`;
  if (E?.cat) return `${et(S, Object.keys(E.quote)[0])} vince con ${NOMI[E.cat]}`;
  if (E) return E.pari ? 'Pareggio: il piatto resta per la prossima mano' : 'Nessuno ci è arrivato: il piatto resta per la prossima mano';
  if (m.fase === 'dai' || m.fase === 'tavolo') return m.riporto ? 'Il piatto è ancora lì: si ridà' : 'Tre carte a testa e tre sul tavolo';
  if (m.fase === 'mostra') return 'Giù le carte!';
  if (!chi) return '';
  if (m.fase === 'cambi') return `${chi} è servito, cambia o gestisce?`;
  return m.quota ? `${chi} vede, lascia${m.rilanci < S.cfg.perlina.rilanci ? ' o rilancia' : ''}?` : `${chi} punta o bussa?`;
}
function lato(S) {
  const m = S.m;
  if (!m?.fila) return '';
  return `<div class="cpiatto"><small>nel piatto</small><b id="mmPiatto">${euro(m.esito ? m.esito.tot : S.piatto)}</b><span>${m.quota && m.fase === 'puntata' ? `puntata ${euro(m.quota)}` : ''}</span></div>`;
}
function evento(box, e, S) {
  const g = [...box.querySelectorAll('.mm-g:not(.esce)')].find((x) => x.dataset.uid === e.uid), { posa, carta, dove, anima } = volo;
  const lancia = (s, dur, c) => { const a = dove(s, box), ry = c ? 180 : 0; s.classList.add('partita'); anima(carta(box, c), [{ transform: posa(...MANI, 0.45, -30) }, { transform: posa((MANI[0] + a.x) / 2, (MANI[1] + a.y) / 2 - 90, Math.max(a.k * 1.4, 0.5), 150, ry / 2) }, { transform: posa(a.x, a.y, a.k, 360, ry) }], dur, S, 'ease-out', () => s.classList.remove('partita')); };
  const slot = g?.querySelector(`.sl[data-i="${e.i}"]`);
  if (e.tipo === 'dai' && slot) lancia(slot, 550);
  else if (e.tipo === 'arriva' && slot) lancia(slot, 850);
  else if (e.tipo === 'tavolo') lancia(box.querySelectorAll('.lv-centro .sl')[e.i], 700, e.carta);
  else if (e.tipo === 'scarta' && slot) {
    const a = dove(slot, box); slot.classList.add('partita');
    anima(carta(box, null), [{ transform: posa(a.x, a.y, a.k) }, { transform: posa((MANI[0] + a.x) / 2, (MANI[1] + a.y) / 2 - 90, Math.max(a.k * 1.3, 0.5), -200) }, { transform: posa(...MANI, 0.4, -360) }], 750, S, 'ease-in-out', () => setTimeout(() => slot.classList.remove('partita'), 150));
  } else if (e.tipo === 'punta') soldi(box, g, e.ril ? 6 : 3);
  else if (e.tipo === 'bussa' && g) g.querySelector('.mm-av').animate([{ transform: 'none' }, { transform: 'translateY(9px) scale(.95)' }, { transform: 'none' }, { transform: 'translateY(9px) scale(.95)' }, { transform: 'none' }], { duration: 480 });
}

// ------------------------------------------------------------------ telefono
function tel(S, me, sel) {
  const m = S.m, ch = S.chiedi, D = S.cfg.perlina.figure === 'dieci', tocca = ch && ch.uids.includes(me) && !ch.fatti.includes(me) ? ch.tipo : '';
  const bt = (v, t, cls = '') => `<button class="b ${cls}" data-r='${JSON.stringify(v)}'>${t}</button>`;
  if (tocca === 'rientra') return { alto: `<div class="avviso oro">Il piatto è ancora lì: ${euro(S.piatto)}!<small>rientri pagando la puntata?</small></div>`, carte: '', sotto: `<div class="due">${bt('no', 'No, aspetto', 'chiaro')}${bt('si', `Rientro<small>${euro(ch.v)}</small>`, 'oro')}</div>` };
  if (!m?.fila || !m.fila.includes(me)) return { alto: '<div class="avviso">Sei fuori da questa mano: giochi quando il piatto viene assegnato, o rientri alla prossima.</div>', carte: '' };
  const h = m.mani[me] || [], fuori = m.fuori.includes(me), E = m.esito, T = m.centro.every(Boolean) ? m.centro : null;
  const X = h.length === 3 && T ? combina(h, T, D) : null, s = ch && sel.id === ch.id ? sel.i : undefined;
  const premi = tocca === 'perlina' || tocca === 'scarta';
  const carte = fuori ? '' : `<div class="mano3 ${h.length === 4 ? 'quattro' : ''}">${h.map((c, i) => (premi ? `<button class="k ${s === i ? 'sel' : ''}" data-sel="${i}"><img src="${img(c)}" alt=""></button>` : `<div class="k"><img src="${img(c)}" alt=""></div>`)).join('')}</div>`;
  if (E) {
    const v = E.quote[me];
    return { alto: `<div class="avviso ${v ? 'oro' : ''}">${v ? `Hai vinto ${euro(v)}!` : fuori ? 'Avevi lasciato.' : !E.solo && !E.cat ? 'Il piatto resta lì: si ridà!' : 'Stavolta niente.'}${X && !fuori ? `<small>avevi ${NOMI[X.cat]}, totale ${X.somma} su ${m.totale}</small>` : ''}</div>`, carte, sotto: tocca === 'pronto' ? bt(1, 'Pronto per un\'altra mano', 'oro') : '<div class="avviso">Aspetto gli altri...</div>' };
  }
  if (fuori) return { alto: '<div class="avviso">Hai lasciato la mano. Guarda la TV!</div>', carte: '' };
  const info = m.totale ? `<div class="somma"><span>da fare <b>${m.totale}</b></span>${h.length === 3 ? `<span>hai <b>${somma(h, D)}</b></span>${X?.cat ? `<span class="bella">${NOMI[X.cat]}</span>` : ''}` : ''}</div>` : '';
  let alto, sotto = '';
  if (tocca === 'perlina') {
    alto = `<div class="avviso oro">${s === undefined ? 'Tocca la carta da cambiare, oppure stai' : 'Cambi questa carta?'}</div>`;
    sotto = s === undefined ? `<div class="due">${bt('gestisco', `Ne prendo una<small>poi scarto, ${euro(ch.gesto)}</small>`, 'chiaro')}${bt('servito', 'Servito', 'oro')}</div>` : `<div class="due">${bt('servito', 'Servito', 'chiaro')}${bt(s, `Cambio<small>${euro(ch.cambio)}</small>`, 'oro')}</div>`;
  } else if (tocca === 'scarta') { alto = '<div class="avviso oro">Tocca la carta da scartare</div>'; sotto = s === undefined ? '' : bt(s, 'Scarto questa', 'oro'); } else if (tocca === 'apre' || tocca === 'vede') ({ alto, sotto } = telScommesse(m, me, ch, tocca));
  else alto = `<div class="avviso">${m.chi ? `Tocca a ${esc(S.giocatori[m.chi]?.nome || '')}` : h.length < 3 ? 'Si danno le carte...' : 'Guarda la TV'}</div>`;
  return { alto: alto + info, carte, sotto };
}

export default {
  id: 'perlina', nome: 'Perlina', min: 2, copertina: 'img/cop_perlina.webp',
  breve: 'Fai lo stesso totale del tavolo.',
  cfg: { posta: 50, quotaMin: 50, quotaMax: 200, rilanci: 1, figure: 'scopa' },
  opzioni: [
    { k: 'posta', t: 'Posta e cambio', val: [10, 20, 50, 100, 200], f: euro },
    { k: 'quotaMin', t: 'Puntata minima', val: [10, 20, 50, 100], f: euro },
    { k: 'quotaMax', t: 'Puntata massima', val: [50, 100, 200, 300, 400, 500], f: euro },
    { k: 'rilanci', t: 'Rilanci', val: [0, 1, 2, 3], f: (v) => (v ? 'al massimo ' + v : 'no') },
    { k: 'figure', t: 'Fante, cavallo, re', val: ['scopa', 'dieci'], f: (v) => (v === 'dieci' ? 'tutti 10' : '8, 9 e 10') },
  ],
  regole: ['Con le tue tre carte fai lo <b>stesso totale</b> delle tre sul tavolo.', 'Puoi stare servito, cambiare una carta pagando la posta, o prenderne una in più e scartare, pagando doppio.',
    'Vince <b>perlina</b> (le stesse tre carte), poi tris, scala, punto, un punto sopra o sotto.', 'Pareggio o nessuno? Il piatto resta: chi ha lasciato rientra pagando la puntata.'],
  prepara, mano, tv, lato, evento, tel,
};
