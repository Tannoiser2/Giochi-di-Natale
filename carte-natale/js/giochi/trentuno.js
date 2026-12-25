// TRENTUNO - tre carte, contano solo quelle dello stesso seme (asso 11, figure 10). Si pesca dal mazzo o si prende lo
// scarto, poi si scarta. Chi bussa non gioca più: il giro continua fino a lui, poi il più basso perde una vita.
import { mescola, euro } from '../dati.js';
import { esc } from '../comuni.js';
import { faccia } from '../facce.js';
import { cuori, elenco, arrivi } from './salta.js';
import { img, mazzoDa, disponi, posto, metti, et, volo } from './lasvegas.js';
import { MANI } from '../voli.js';

const num = (c) => Number(c.slice(1, -1));
export const val = (c) => (num(c) === 1 ? 11 : num(c) > 7 ? 10 : num(c));
// il seme che vale di più
export function punti(k) {
  const s = {};
  for (const c of k) s[c[0]] = (s[c[0]] || 0) + val(c);
  return Math.max(0, ...Object.values(s));
}
const senza = (h, i) => h.filter((_, k) => k !== i);
const migliore = (h, vietata = null) => h.map((c, i) => [i, punti(senza(h, i)), val(c)]).filter(([i]) => h[i] !== vietata).sort((a, b) => b[1] - a[1] || a[2] - b[2])[0];

async function prepara(z) {
  const S = z.S, c = S.cfg.trentuno, g = z.presenti();
  c.primo ??= false; c.soglia ??= 0; // tavoli aperti prima che ci fossero queste regole
  for (const u of g) z.paga(u, c.quota);
  S.m = { ordine: g, vite: Object.fromEntries(g.map((u) => [u, c.vite])), mazziere: g[g.length - 1], giro: 0, fila: g, mani: {}, scarto: null, chi: null, bussa: null, persi: [], esiti: {}, detto: {}, scoperti: false, vince: null, fase: 'dai' };
  z.salva();
  z.suona('moneta');
  await z.di('trInizio', { cifra: S.piatto });
}

async function mano(z) {
  const S = z.S, m = S.m, c = S.cfg.trentuno;
  const vivi = m.ordine.filter((u) => m.vite[u] > 0), k = vivi.indexOf(m.mazziere), fila = [...vivi.slice(k + 1), ...vivi.slice(0, k + 1)];
  let mazzo = mescola(mazzoDa(fila.length, 9), z.rnd);
  const scarti = [];
  const pesca = () => { if (!mazzo.length) { const su = scarti.pop(); mazzo = mescola(scarti.splice(0), z.rnd); scarti.push(su); } return mazzo.shift(); };
  Object.assign(m, { giro: m.giro + 1, fila, mani: Object.fromEntries(fila.map((u) => [u, []])), scarto: null, chi: null, bussa: null, persi: [], esiti: {}, detto: {}, scoperti: false, trentuno: null, fase: 'dai' });
  if (m.giro > 1) z.di(vivi.length === 2 ? 'saltaDuello' : 'trGiro', { nome: z.nome(vivi[0]), altro: z.nome(vivi[1]), k: vivi.length });
  for (let r = 0; r < 3; r++) for (const u of fila) { m.mani[u].push(pesca()); z.evento('dai', { uid: u, i: r }); z.suona('gira'); await z.attendi(130); }
  await z.attendi(500);
  scarti.push(pesca()); m.scarto = scarti[0];
  z.evento('primo'); z.suona('gira');
  await z.attendi(900);

  m.fase = 'gioca';
  let tr = fila.filter((u) => punti(m.mani[u]) === 31), turni = 0;
  for (let i = 0; !tr.length; i++) {
    const u = fila[i % fila.length];
    if (u === m.bussa) break; // il giro è tornato a chi ha bussato, che non agisce
    turni++;
    const h = m.mani[u];
    m.chi = u; m.detto[u] = '';
    z.suona('turno');
    if (Math.random() < 0.5) z.di(m.bussa ? 'trUltimo' : 'trTurno', { nome: z.nome(u) });
    m.primo = c.primo === false && turni <= fila.length; // prima di bussare tutti devono aver giocato una volta
    const basta = punti(h) >= (c.soglia || 0), puo = !m.bussa && !m.primo && basta, no = m.bussa || puo ? '' : m.primo ? 'Si bussa dal secondo giro' : `Per bussare servono ${c.soglia} punti`;
    const v = await z.chiedi(u, 'tira', { puo, no }, {
      valida: (_, x) => (x === 'mazzo' || x === 'scarto' || (x === 'bussa' && puo) ? x : undefined), predef: () => 'mazzo',
      bot: () => { const p = punti(h), con = migliore([...h, m.scarto], m.scarto)?.[1] || 0; if (puo && turni > fila.length / 2 && p >= 26 - Math.floor(turni / fila.length) * 1.5 + (Math.random() < 0.4 ? 2 : 0)) return 'bussa'; return con > p + 2 ? 'scarto' : 'mazzo'; },
    });
    if (v === 'bussa') {
      m.bussa = u; m.detto[u] = 'BUSSA!';
      z.evento('bussa', { uid: u }); z.suona('martello');
      await z.di('trBussa', { nome: z.nome(u) });
      continue;
    }
    let vietata = null;
    if (v === 'scarto') {
      const x = scarti.pop();
      vietata = x; // la carta appena presa dagli scarti non si può ributtare subito
      m.scarto = scarti[scarti.length - 1] || null;
      h.push(x);
      z.evento('prende', { uid: u, carta: x }); z.suona('volo');
      z.di('trScarto', { nome: z.nome(u) });
    } else { h.push(pesca()); z.evento('pesca', { uid: u }); z.suona('gira'); if (Math.random() < 0.35) z.di('trPesca', { nome: z.nome(u) }); }
    m.detto[u] = v === 'scarto' ? 'prende lo scarto' : 'pesca';
    z.salva();
    await z.attendi(500);
    const b = await z.chiedi(u, 'butta', { vietata: vietata ? 3 : null }, {
      valida: (_, x) => ([0, 1, 2, 3].includes(x) && h[x] !== vietata ? x : undefined), predef: () => (vietata ? migliore(h, vietata)[0] : 3),
      bot: () => migliore(h, vietata)[0],
    });
    const via = h[b];
    z.evento('scarta', { uid: u, i: b, carta: via }); z.suona('volo');
    await z.attendi(750);
    h.splice(b, 1); scarti.push(via); m.scarto = via;
    if (b < 3) z.evento('stringe', { uid: u, i: b }); // la quarta carta prende il posto di quella scartata
    z.salva();
    await z.attendi(b < 3 ? 600 : 250);
    if (punti(h) === 31) tr = [u];
  }

  // ---- si scopre: con un 31 perdono tutti gli altri, altrimenti perde il più basso
  Object.assign(m, { chi: null, fase: 'mostra' });
  z.salva();
  if (tr.length) { m.trentuno = tr; m.scoperti = true; for (const u of fila) m.esiti[u] = punti(m.mani[u]); z.evento('vince31', { uids: tr }); z.suona('fanfara'); await z.di('trTrentuno', { nome: elenco(tr.map((u) => z.nome(u))) }); } else {
    await z.di('trSvela', { nome: z.nome(m.bussa) });
    m.scoperti = true;
    for (const u of fila) m.esiti[u] = punti(m.mani[u]);
    z.evento('mostra'); z.suona('gira');
    await z.attendi(1800);
  }
  let persi;
  if (tr.length) persi = fila.filter((u) => !tr.includes(u));
  else {
    const min = Math.min(...fila.map((u) => m.esiti[u]));
    persi = fila.filter((u) => m.esiti[u] === min);
    if (persi.includes(m.bussa)) persi = [m.bussa]; // a pari merito perde chi ha bussato
  }
  const costo = (u) => Math.min(m.vite[u], u === m.bussa && !tr.length ? c.bussaPerde : 1);
  if (persi.length === vivi.length && persi.every((u) => m.vite[u] <= costo(u))) await z.di('saltaPatta');
  else if (persi.length) {
    m.persi = persi;
    let pagano = 0;
    for (const u of persi) { const n = costo(u); m.vite[u] -= n; if (c.vitaPaga) { z.paga(u, c.quota * n); pagano += n; } }
    z.evento('persi', { uids: persi }); z.suona('peccato');
    const nomi = elenco(persi.map((u) => z.nome(u)));
    await z.di(tr.length ? 'trPagano' : persi[0] === m.bussa ? 'trBussaPerde' : persi.length > 1 ? 'saltaPersiN' : 'trPerde', { nome: nomi, k: m.esiti[persi[0]] });
    if (pagano) { z.evento('paga', { uids: persi }); z.suona('moneta'); await z.di('saltaPaga', { cifra: S.piatto }); }
    const fuori = persi.filter((u) => !m.vite[u]);
    if (fuori.length) await z.di(fuori.length > 1 ? 'saltaFuoriN' : 'saltaFuori', { nome: elenco(fuori.map((u) => z.nome(u))) });
  }
  await z.attendi(2500);
  const restano = m.ordine.filter((u) => m.vite[u] > 0);
  if (restano.length === 1) {
    const v = restano[0], tot = S.piatto;
    z.incassa(v, tot); S.versato = {};
    m.vince = v; m.totale = tot;
    S.ultimo = { gioco: 'trentuno', vincite: { [v]: tot } };
    z.evento('vince', { uids: [v] }); z.suona('fanfara');
    await z.di('trVince', { nome: z.nome(v), cifra: tot });
    await z.attendi(5000);
    return false;
  }
  let q = m.ordine.indexOf(m.mazziere);
  do q = (q + 1) % m.ordine.length; while (!m.vite[m.ordine[q]]);
  m.mazziere = m.ordine[q];
  return true;
}

// ------------------------------------------------------------------ TV
function tv(box, S, ch) {
  const m = S.m;
  if (!m) return;
  if (ch.base !== 'tr') {
    ch.base = 'tr'; ch.h = {};
    box.innerHTML = `<div class="mm-stato" id="trStato"></div><div class="lv-centro tr-centro"><div class="tr-p"><div class="mazzetto"><img src="${img()}" alt=""><img src="${img()}" alt=""><img src="${img()}" alt=""></div><small>mazzo</small></div><div class="tr-p">${posto(0, 'lv-sl')}<small>scarti</small></div><div class="tr-bussa" id="trBussa"></div></div><div id="trTavolo" class="lv pe tr"></div><div class="lv-insegna tr31"><span>31!</span></div>`;
  }
  const scrivi = (id, h) => { if (ch.h[id] !== h) { ch.h[id] = h; box.querySelector(id).innerHTML = h; } };
  scrivi('#trStato', stato(S, m));
  scrivi('#trBussa', m.bussa ? `${faccia(S.giocatori[m.bussa]?.av, 'felice')}<b>Toc toc!</b><span>${esc(S.giocatori[m.bussa]?.nome || '')} ha bussato</span>` : `<b class="g">giro ${m.giro}</b><span>restano in ${m.ordine.filter((u) => m.vite[u] > 0).length}</span>`);
  box.querySelector('#trBussa').classList.toggle('si', !!m.bussa);
  box.querySelector('.lv-insegna').classList.toggle('vis', !!m.trentuno && m.scoperti && !m.persi.length);
  metti(box.querySelector('.tr-centro .sl'), !!m.scarto, m.scarto);
  const tav = box.querySelector('#trTavolo');
  const gs = m.ordine.filter((u) => S.giocatori[u] && (m.vite[u] > 0 || m.persi.includes(u)) && (!m.vince || u === m.vince));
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
    const P = L.posti[n], h = m.mani[u] || [], perde = m.persi.includes(u), v = m.vince === u, tr = m.trentuno?.includes(u);
    e.style.cssText = `left:${P.x}px;top:${P.y}px;width:${P.w}px;height:${P.h}px;--k:${L.k}px;--c:${S.giocatori[u].colore}`;
    e.className = `mm-g ${m.chi === u ? 'turno' : ''} ${v || (tr && m.scoperti) ? 'vince' : perde ? 'cade' : ''} ${m.scoperti ? 'aperta' : ''} ${m.bussa === u ? 'bussato' : ''} ${h.length > 3 ? 'inpiu' : ''}`;
    const q = (s) => e.querySelector(s), testo = (el, t) => { if (el.textContent !== String(t)) el.textContent = t; };
    const um = v || tr ? 'felice' : perde ? 'triste' : 'normale', kf = S.giocatori[u].av + um;
    if (ch.h['f' + u] !== kf || !q('.mm-av').firstChild) { ch.h['f' + u] = kf; q('.mm-av').innerHTML = faccia(S.giocatori[u].av, um); }
    testo(q('.mm-f b'), S.giocatori[u].nome);
    e.querySelectorAll('.sl').forEach((s, i) => metti(s, i < h.length, m.scoperti ? h[i] : null));
    testo(q('.lv-p b'), m.scoperti ? m.esiti[u] ?? '?' : '?');
    const t = `<span class="pvite">${cuori(m.vite[u], S.cfg.trentuno.vite)}</span>${v ? `<em class="v">+${euro(m.totale)}</em>` : m.bussa === u ? '<em class="v">HA BUSSATO</em>' : m.detto[u] ? `<em>${esc(m.detto[u])}</em>` : ''}`;
    if (ch.h['t' + u] !== t || !q('.mm-t').firstChild) { ch.h['t' + u] = t; q('.mm-t').innerHTML = t; }
  });
}
function stato(S, m) {
  if (m.vince) return `${et(S, m.vince)} resta l'ultimo in piedi!`;
  if (m.persi.length) return `${m.trentuno ? 'Trentuno: pagano tutti gli altri!' : `Il più basso: ${m.persi.map((u) => et(S, u)).join(' ')}`}`;
  if (m.fase === 'dai') return 'Tre carte a testa: contano solo quelle dello stesso seme';
  if (m.fase === 'mostra') return m.trentuno ? `${m.trentuno.map((u) => et(S, u)).join(' ')} ha fatto trentuno!` : 'Giù le carte!';
  if (!m.chi) return '';
  return m.bussa ? `${et(S, m.chi)} gioca l'ultimo giro` : m.primo ? `${et(S, m.chi)} pesca o prende lo scarto? Si bussa dal secondo giro` : `${et(S, m.chi)} pesca, prende lo scarto o bussa?`;
}
function lato(S) { return S.m ? `<div class="cpiatto"><small>nel piatto</small><b id="mmPiatto">${euro(S.m.vince ? S.m.totale : S.piatto)}</b><span></span></div>` : ''; }
function evento(box, e, S) {
  const g = [...box.querySelectorAll('.mm-g:not(.esce)')].find((x) => x.dataset.uid === e.uid), { posa, carta, dove, anima } = volo;
  const mazzo = () => dove(box.querySelector('.tr-centro .mazzetto'), box), pila = box.querySelector('.tr-centro .sl'), slot = (i) => g?.querySelector(`.sl[data-i="${i}"]`);
  const va = (da, a, c, { su = 70, dur = 700, giro = 0, r0 = 0, r1 = 0, fine } = {}) => anima(carta(box, c), [{ transform: posa(da.x, da.y, da.k, 0, r0) }, { transform: posa((da.x + a.x) / 2, (da.y + a.y) / 2 - su, Math.max(da.k, a.k) * 1.15, giro / 2, (r0 + r1) / 2) }, { transform: posa(a.x, a.y, a.k, giro, r1) }], dur, S, 'ease-in-out', fine);
  const copre = (s) => { s.classList.add('partita'); return () => s.classList.remove('partita'); };
  if (e.tipo === 'dai' && slot(e.i)) va({ x: MANI[0], y: MANI[1], k: 0.45 }, dove(slot(e.i), box), null, { dur: 550, giro: 360, su: 90, fine: copre(slot(e.i)) });
  else if (e.tipo === 'primo') va(mazzo(), dove(pila, box), S.m.scarto, { r1: 180, fine: copre(pila) });
  else if (e.tipo === 'pesca' && slot(3)) va(mazzo(), dove(slot(3), box), null, { fine: copre(slot(3)) });
  else if (e.tipo === 'prende' && slot(3)) va(dove(pila, box), dove(slot(3), box), e.carta, { r0: 180, r1: 0, fine: copre(slot(3)) });
  else if (e.tipo === 'stringe' && g) {
    const q = slot(3), s = slot(e.i), w = s.offsetWidth, f = dove(slot(2), box), a = dove(s, box);
    s.classList.remove('partita'); s.dataset.fermo = 1; setTimeout(() => delete s.dataset.fermo, 700);
    va({ x: f.x + w + 6, y: f.y, k: f.k }, a, null, { su: 0, dur: 420, fine: copre(s) }); q.classList.remove('partita');
  } else if (e.tipo === 'scarta' && slot(e.i)) { const s = slot(e.i); s.classList.add('partita'); va(dove(s, box), dove(pila, box), e.carta, { r0: 0, r1: 180, fine: () => setTimeout(() => { if (!s.dataset.fermo) s.classList.remove('partita'); }, 120) }); } else if (e.tipo === 'bussa') {
    g?.animate([{ transform: 'none' }, { transform: 'translate(-9px,5px)' }, { transform: 'translate(9px,-5px)' }, { transform: 'none' }], { duration: 170, iterations: 5 });
  } else if (e.tipo === 'paga') {
    const P = document.querySelector('#mmPiatto'), B = box.getBoundingClientRect(), k = B.width / box.offsetWidth, p = P?.getBoundingClientRect();
    if (!p) return;
    e.uids.forEach((u, n) => { const t = [...box.querySelectorAll('.mm-g')].find((x) => x.dataset.uid === u); if (!t) return; for (let i = 0; i < 3; i++) {
      const s = document.createElement('i'), a = t.getBoundingClientRect(), x = (a.left - B.left) / k + 60, y = (a.top + a.height / 2 - B.top) / k;
      s.className = 'soldo'; s.style.left = x + 'px'; s.style.top = y + 'px'; box.appendChild(s);
      s.animate([{ transform: 'none' }, { transform: `translate(${(p.left + p.width / 2 - B.left) / k - x}px,${(p.top + p.height / 2 - B.top) / k - y}px)` }], { duration: 700, delay: i * 80 + n * 120, easing: 'ease-in', fill: 'both' }).onfinish = () => s.remove();
    } });
  }
}

// ------------------------------------------------------------------ telefono: mazzo, scarto e le proprie carte sono i comandi
function tel(S, me, sel) {
  const m = S.m, ch = S.chiedi, tocca = ch && ch.uids.includes(me) && !ch.fatti.includes(me) ? ch.tipo : '';
  if (!m || !m.ordine.includes(me)) return { alto: '<div class="avviso">Sei arrivato a partita iniziata: entri alla prossima mano.</div>', carte: '' };
  const h = m.mani[me] || [], vite = `<div class="tvite">${cuori(m.vite[me], S.cfg.trentuno.vite)}</div>`, bt = (v, t, cls = '') => `<button class="b ${cls}" data-r='${JSON.stringify(v)}'>${t}</button>`;
  if (m.vince) return { alto: m.vince === me ? `<div class="avviso oro">Hai vinto ${euro(m.totale)}!</div>` : `<div class="avviso">Vince ${esc(S.giocatori[m.vince].nome)}</div>`, carte: '' };
  if (!m.vite[me] && !m.persi.includes(me)) return { alto: `${vite}<div class="avviso">Sei fuori! Goditi lo spettacolo sulla TV.</div>`, carte: '' };
  const s = ch && sel.id === ch.id ? sel.i : undefined, butta = tocca === 'butta';
  const carte = `<div class="mano3 ${h.length === 4 ? 'quattro' : ''}">${h.map((c, i) => (butta && ch.vietata !== i ? `<button class="k ${s === i ? 'sel' : ''}" data-sel="${i}"><img src="${img(c)}" alt=""></button>` : `<div class="k ${butta ? 'ferma' : ''}"><img src="${img(c)}" alt=""></div>`)).join('')}</div>`;
  const conto = h.length ? `<div class="somma"><span>${h.length === 4 && s !== undefined ? 'resti con' : 'hai'} <b>${punti(h.length === 4 && s !== undefined ? senza(h, s) : h.length === 4 ? senza(h, migliore(h, h[ch?.vietata])[0]) : h)}</b></span></div>` : '';
  let alto = '', sotto = '';
  if (m.persi.includes(me)) alto = `<div class="avviso rosso">${m.vite[me] ? 'Perdi una vita' : 'Sei fuori!'}<small>avevi ${m.esiti[me]}</small></div>`;
  else if (m.scoperti) alto = `<div class="avviso oro">${m.trentuno?.includes(me) ? 'TRENTUNO!' : 'Salvo!'}<small>avevi ${m.esiti[me]}</small></div>`;
  else if (tocca === 'tira') {
    alto = `<div class="avviso oro">Tocca a te!${m.bussa ? '<small>ultimo giro: hanno bussato</small>' : ''}</div><div class="pesca"><button data-r='"mazzo"'><img src="${img()}" alt=""><b>pesca</b></button>${m.scarto ? `<button data-r='"scarto"'><img src="${img(m.scarto)}" alt=""><b>prendi</b></button>` : ''}</div>`;
    sotto = ch.puo ? bt('bussa', 'Busso', 'rosso') : ch.no ? `<div class="somma" style="margin:0 auto"><span>${ch.no}</span></div>` : '';
  } else if (butta) { alto = '<div class="avviso oro">Tocca la carta da scartare</div>'; sotto = s === undefined ? '' : bt(s, 'Scarto questa', 'oro'); } else alto = `<div class="avviso">${m.bussa === me ? 'Hai bussato: ora tocca agli altri.' : m.chi ? `Tocca a ${esc(S.giocatori[m.chi]?.nome || '')}` : 'Si danno le carte...'}${m.bussa && m.bussa !== me ? `<small>${esc(S.giocatori[m.bussa]?.nome || '')} ha bussato!</small>` : ''}</div>`;
  return { alto: vite + alto + conto, carte, sotto };
}

export default {
  id: 'trentuno', nome: 'Trentuno', min: 2, copertina: 'img/cop_trentuno.webp',
  breve: 'Tre carte dello stesso seme, e bussa!',
  cfg: { quota: 100, vite: 3, vitaPaga: true, bussaPerde: 1, primo: false, soglia: 0 },
  opzioni: [
    { k: 'quota', t: 'Quota a testa', val: [10, 20, 50, 100, 150, 200, 300, 500], f: euro },
    { k: 'vite', t: 'Vite', val: [1, 2, 3, 4, 5], f: String },
    { k: 'vitaPaga', t: 'Ogni vita persa', val: [false, true], f: (v) => (v ? 'una quota' : 'non costa') },
    { k: 'primo', t: 'Bussare al primo giro', val: [false, true], f: (v) => (v ? 'si può' : 'vietato') },
    { k: 'soglia', t: 'Punti per bussare', val: [0, 21, 25], f: (v) => (v ? `almeno ${v}` : 'liberi') },
    { k: 'bussaPerde', t: 'Chi bussa ed è ultimo', val: [1, 2], f: (v) => (v > 1 ? 'perde 2 vite' : 'perde 1 vita') },
  ],
  regole: ['Contano solo le carte dello <b>stesso seme</b>: asso 11, figure 10. Il massimo è 31.', 'Al tuo turno peschi dal mazzo o prendi lo scarto, poi scarti una carta. Dal secondo giro puoi anche <b>bussare</b>.',
    'Quando uno bussa, gli altri giocano ancora fino a tornare a lui. Poi il più basso perde una vita.', 'Chi fa <b>31</b> scopre subito: perdono una vita tutti gli altri. Vince chi resta.'],
  prepara, arrivi, mano, tv, lato, evento, tel,
};
