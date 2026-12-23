// SALTA CAVALLO - una carta a testa, tre vite. O la tieni o la scambi con il vicino:
// il Cavallo fa saltare lo scambio al giocatore dopo, il Re lo blocca. La carta più bassa perde una vita.
import { mescola, euro, ACCEL } from '../dati.js';
import { esc } from '../comuni.js';
import { faccia } from '../facce.js';

export const valore = (c) => Number(c.slice(1));
const NOMI = { 1: 'Asso', 8: 'Fante', 9: 'Cavallo', 10: 'Re' }, SEMI = { d: 'denari', c: 'coppe', s: 'spade', b: 'bastoni' };
export const nomeCarta = (c) => `${NOMI[valore(c)] || valore(c)} di ${SEMI[c[0]]}`;
const img = (c) => `mazzi/napoletane/${c || 'dorso'}.webp`;
const MAZZO = ['d', 'c', 's', 'b'].flatMap((s) => Array.from({ length: 10 }, (_, i) => s + (i + 1)));

export function cuori(n, tot) {
  return Array.from({ length: tot }, (_, i) => `<svg class="cuore ${i < n ? 'pieno' : ''}" viewBox="0 0 24 22"><path d="M12 21 C-6 9 3 -3 12 5 C21 -3 30 9 12 21Z"/></svg>`).join('');
}

// chi arriva a partita iniziata entra alla mano dopo: paga la quota e parte con le vite di chi ne ha meno
export async function arrivi(z) {
  const S = z.S, m = S.m, vive = m?.ordine ? m.ordine.map((u) => m.vite[u]).filter((v) => v > 0) : [];
  if (vive.length < 2) return;
  for (const u of z.presenti().filter((x) => !m.ordine.includes(x))) {
    m.ordine = [...m.ordine, u]; m.vite[u] = Math.min(...vive);
    z.paga(u, S.cfg[S.gioco].quota); z.suona('moneta'); z.salva();
    await z.di('entraTardi', { nome: z.nome(u), k: m.vite[u] === 1 ? 'una vita' : m.vite[u] + ' vite' });
  }
}
async function prepara(z) {
  const S = z.S, c = S.cfg.salta, g = z.presenti();
  for (const u of g) z.paga(u, c.quota);
  S.m = { ordine: g, vite: Object.fromEntries(g.map((u) => [u, c.vite])), mazziere: g[g.length - 1], giro: 0, carte: {}, viste: [], tutte: false, persi: [], vince: null };
  z.salva();
  z.suona('moneta');
  await z.di('saltaInizio', { cifra: S.piatto });
}

async function mano(z) {
  const S = z.S, m = S.m, c = S.cfg.salta;
  const vivi = m.ordine.filter((u) => m.vite[u] > 0);
  const k = vivi.indexOf(m.mazziere);
  const fila = [...vivi.slice(k + 1), ...vivi.slice(0, k + 1)]; // il mazziere parla per ultimo
  const mazzo = mescola(MAZZO, z.rnd);
  Object.assign(m, { giro: m.giro + 1, fila, carte: {}, viste: [], tutte: false, persi: [], turno: null, fatti: [] });
  if (m.giro > 1) z.di(vivi.length === 2 ? 'saltaDuello' : vivi.length <= 4 && Math.random() < 0.5 ? 'saltaPochi' : 'saltaGiro', { k: vivi.length, nome: z.nome(vivi[0]), altro: z.nome(vivi[1]) });
  for (const u of fila) { m.carte[u] = mazzo.shift(); z.evento('dai', { uid: u }); z.suona('gira'); await z.attendi(260); }
  await z.attendi(1100);

  for (let i = 0; i < fila.length; i++) {
    const u = fila[i], ultimo = i === fila.length - 1;
    m.turno = u;
    z.suona('turno');
    if (m.vite[u] === 1 && c.vite > 1 && !ultimo && Math.random() < 0.5) z.di('saltaUltimaVita', { nome: z.nome(u) });
    else if (Math.random() < 0.7 || i === 0) z.di(ultimo ? 'saltaUltimo' : 'saltaTurno', { nome: z.nome(u), altro: z.nome(fila[i + 1]) });
    const v = await z.chiedi(u, 'scambio', { verso: ultimo ? null : fila[i + 1] }, {
      valida: (_, x) => (x === 'tieni' || x === 'scambia' ? x : undefined),
      predef: () => 'tieni',
      bot: () => (valore(m.carte[u]) >= 5 + (Math.random() < 0.3 ? 1 : 0) ? 'tieni' : 'scambia'),
    });
    m.fatti.push(u);
    if (v === 'tieni') { z.evento('tiene', { uid: u }); z.di('saltaTiene', { nome: z.nome(u) }); await z.attendi(700); continue; }
    let j = i + 1;
    while (j < fila.length && valore(m.carte[fila[j]]) === 9) {
      const h = fila[j];
      if (!m.viste.includes(m.carte[h])) m.viste.push(m.carte[h]);
      z.evento('cavallo', { uid: h, da: u });
      z.suona('nitrito');
      await z.di('saltaCavallo', { nome: z.nome(h), altro: z.nome(u) });
      await z.attendi(400);
      j++;
    }
    if (j >= fila.length) { // dopo l'ultimo c'è il mazzo
      const nuova = mazzo.shift();
      z.evento('mazzo', { uid: u, salti: fila.slice(i + 1) });
      z.suona('volo');
      await z.attendi(1500);
      m.carte[u] = nuova;
      z.salva();
      await z.di('saltaMazzo', { nome: z.nome(u) });
    } else if (valore(m.carte[fila[j]]) === 10) {
      const h = fila[j];
      if (!m.viste.includes(m.carte[h])) m.viste.push(m.carte[h]);
      z.evento('re', { uid: h, da: u });
      z.suona('tromba');
      await z.di('saltaRe', { nome: z.nome(h), altro: z.nome(u) });
      await z.attendi(600);
      if (c.reChiude) { await z.di('saltaReChiude'); break; }
    } else {
      const h = fila[j];
      z.evento('scambio', { da: u, a: h, salti: fila.slice(i + 1, j) });
      z.suona('volo');
      await z.attendi(1400);
      [m.carte[u], m.carte[h]] = [m.carte[h], m.carte[u]];
      z.salva();
      await z.di('saltaScambio', { nome: z.nome(u), altro: z.nome(h) });
    }
  }

  m.turno = null;
  await z.di('saltaSvela');
  m.tutte = true;
  z.evento('svela');
  z.suona('gira');
  await z.attendi(1500);
  const min = Math.min(...vivi.map((u) => valore(m.carte[u])));
  const persi = vivi.filter((u) => valore(m.carte[u]) === min);
  const nomi = elenco(persi.map((u) => z.nome(u)));
  if (vivi.every((u) => persi.includes(u) && m.vite[u] === 1)) {
    await z.di('saltaPatta'); // cadrebbero tutti insieme: si rigioca
  } else {
    m.persi = persi;
    for (const u of persi) m.vite[u]--;
    z.evento('persi', { uids: persi });
    z.suona('peccato');
    const fuori = persi.filter((u) => !m.vite[u]);
    // sfortuna di fila: la stessa persona perde da sola due o tre volte
    m.serie = persi.length === 1 && m.serie?.u === persi[0] ? { u: persi[0], n: m.serie.n + 1 } : { u: persi[0], n: persi.length === 1 ? 1 : 0 };
    const caduta = persi.length > 1 ? 'saltaPersiN' : m.serie.n >= 3 ? 'sfortuna3' : m.serie.n === 2 ? 'sfortuna2' : min === 1 && Math.random() < 0.5 ? 'saltaAsso' : 'saltaPerso';
    await z.di(caduta, { nome: nomi, carta: nomeCarta(m.carte[persi[0]]) });
    if (c.vitaPaga) {
      for (const u of persi) z.paga(u, c.quota);
      z.evento('paga', { uids: persi }); z.suona('moneta');
      await z.di('saltaPaga', { cifra: S.piatto });
    }
    if (fuori.length) await z.di(fuori.length > 1 ? 'saltaFuoriN' : 'saltaFuori', { nome: elenco(fuori.map((u) => z.nome(u))) });
  }
  await z.attendi(2200);
  const restano = m.ordine.filter((u) => m.vite[u] > 0);
  if (restano.length === 1) {
    const v = restano[0], tot = S.piatto;
    z.incassa(v, tot);
    S.versato = {};
    m.vince = v;
    S.ultimo = { gioco: 'salta', vincite: { [v]: tot } };
    z.evento('vince', { uids: [v] });
    z.suona('fanfara');
    await z.di('saltaVince', { nome: z.nome(v), cifra: tot });
    await z.attendi(5000);
    return false;
  }
  // il mazzo passa al prossimo ancora in gioco
  let q = m.ordine.indexOf(m.mazziere);
  do q = (q + 1) % m.ordine.length; while (!m.vite[m.ordine[q]]);
  m.mazziere = m.ordine[q];
  return true;
}
export const elenco = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0] || '');

// ------------------------------------------------------------------ TV: il tavolo ovale
const TAV = { x: 700, y: 440, rx: 530, ry: 318 };
function posti(n) {
  // in basso al centro il primo, poi in senso orario; passo uguale lungo l'ovale, così nessuno si accavalla
  const N = 720, p = Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI / 2 + (i / N) * 2 * Math.PI; return [TAV.x + TAV.rx * Math.cos(a), TAV.y + TAV.ry * Math.sin(a)]; });
  const l = [0];
  for (let i = 1; i <= N; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return Array.from({ length: n }, (_, k) => p[l.findIndex((v) => v >= (k / n) * l[N] - 0.001)]);
}
function tv(box, S, ch) {
  const m = S.m;
  if (!m) return;
  const n = m.ordine.length, w = n > 12 ? 82 : n > 10 ? 96 : n > 8 ? 108 : 122;
  const chiave = 'salta' + m.ordine.join();
  if (ch.base !== chiave) {
    ch.base = chiave;
    const ps = posti(n);
    box.innerHTML = `<div class="ovale"></div><div class="centro-ovale"><div class="mazzetto"><img src="${img()}" alt=""><img src="${img()}" alt=""><img src="${img()}" alt=""></div>
      <div class="cpiatto"><small>nel piatto</small><b id="stPiatto"></b><span id="stGiro"></span></div></div>
      ${m.ordine.map((u, i) => `<div class="posto ${ps[i][0] > TAV.x + 5 ? 'destra' : ''}" data-uid="${u}" style="left:${ps[i][0]}px;top:${ps[i][1]}px;--w:${w}px;--c:${S.giocatori[u].colore}">
        <div class="pfila"><div class="pfaccia"></div><div class="pcarta"><div class="gira"><img class="retro" src="${img()}" alt=""><img class="fronte" alt=""></div></div></div>
        <div class="pnome"></div><div class="pvite"></div><div class="pdice"></div></div>`).join('')}`;
  }
  box.querySelector('#stPiatto').textContent = euro(m.vince ? S.ultimo.vincite[m.vince] : S.piatto);
  box.querySelector('#stGiro').textContent = 'giro ' + m.giro;
  const e = S.ev[S.ev.length - 1];
  for (const u of m.ordine) {
    const el = box.querySelector(`[data-uid="${u}"]`), carta = m.vite[u] > 0 || m.persi.includes(u) ? m.carte[u] : null;
    const viva = m.vite[u] > 0;
    const vista = !!carta && (m.tutte || m.viste.includes(carta));
    el.classList.toggle('ha', !!carta);
    el.classList.toggle('vista', vista);
    el.classList.toggle('turno', m.turno === u);
    el.classList.toggle('fuori', !viva);
    el.classList.toggle('perde', m.persi.includes(u));
    el.classList.toggle('vince', m.vince === u);
    const f = el.querySelector('.fronte');
    if (vista && f.dataset.c !== carta) { f.dataset.c = carta; f.src = img(carta); }
    // la faccia: contenta, triste o sorpresa secondo quello che succede
    const umore = m.vince === u ? 'felice' : m.persi.includes(u) || !viva ? 'triste' : m.tutte ? 'felice' : e && ((e.tipo === 'scambio' && e.a === u) || (['re', 'cavallo'].includes(e.tipo) && e.da === u)) ? 'sorpreso' : 'normale';
    const pf = el.querySelector('.pfaccia'), kf = S.giocatori[u]?.av + umore;
    if (pf.dataset.k !== kf) { pf.dataset.k = kf; pf.innerHTML = faccia(S.giocatori[u]?.av, umore); }
    el.querySelector('.pnome').textContent = S.giocatori[u]?.nome || '';
    const pv = el.querySelector('.pvite');
    if (pv.dataset.n !== String(m.vite[u])) { pv.dataset.n = m.vite[u]; pv.innerHTML = cuori(m.vite[u], S.cfg.salta.vite); }
  }
}
// Le carte si muovono davvero: lasciano il posto vuoto, passano sopra il tavolo e atterrano.
function evento(box, e, S) {
  const q = (u) => box.querySelector(`.posto[data-uid="${u}"]`);
  const kr = (S.cfg.ritmo || 1) * ACCEL;
  const centro = (u) => { // centro della carta, in unità della scena
    const po = q(u), k = po.querySelector('.pcarta');
    let x = k.offsetWidth / 2, y = k.offsetHeight / 2;
    for (let n = k; n && n !== box; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return [x, y];
  };
  const larg = parseFloat(q(e.uid || e.da)?.style.getPropertyValue('--w')) || 110;
  const MAZZO = [496, 440];
  // tappe: punti [x, y]; alza: quanto si solleva tra una tappa e l'altra
  const vola = (tappe, dur, { alza = 70, ruota = 0, arrivo = null, parte = null, grande = 1.3 } = {}) => {
    const d = document.createElement('div');
    d.className = 'volante';
    d.style.cssText = `left:${tappe[0][0] - larg / 2}px;top:${tappe[0][1] - larg * 0.78}px;width:${larg}px;height:${larg * 1.5625}px`;
    box.appendChild(d);
    const nasconde = [parte, arrivo].filter(Boolean).map((u) => q(u));
    nasconde.forEach((x) => { x.nvia = (x.nvia || 0) + 1; x.classList.add('partita'); });
    const f = [], N = tappe.length - 1, t = ([x, y], r, s) => `translate(${x - tappe[0][0]}px,${y - tappe[0][1]}px) rotate(${r}deg) scale(${s})`;
    tappe.forEach((a, i) => {
      f.push({ transform: t(a, (ruota * i) / N, i && i < N ? 1.1 : 1), offset: i / N, easing: 'ease-out' });
      if (i < N) { const b = tappe[i + 1]; f.push({ transform: t([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - alza], (ruota * (i + 0.5)) / N, grande), offset: (i + 0.5) / N, easing: 'ease-in' }); }
    });
    const fine = () => { if (!d.isConnected) return; d.remove(); nasconde.forEach((x) => { if (!--x.nvia) x.classList.remove('partita'); }); };
    const an = d.animate(f, { duration: dur / kr, fill: 'forwards' });
    an.onfinish = fine;
    setTimeout(fine, dur / kr + 250); // se l'animazione non avvisa, la carta torna comunque al suo posto
  };
  const dice = (u, t, cls = '') => { const d = q(u)?.querySelector('.pdice'); if (!d) return; d.textContent = t; d.className = 'pdice'; void d.offsetWidth; d.className = 'pdice vis ' + cls; };
  if (e.tipo === 'paga') {
    e.uids.forEach((u, k) => { for (let i = 0; i < 4; i++) {
      const s = document.createElement('i'), a = centro(u);
      s.className = 'soldo'; s.style.left = a[0] + 'px'; s.style.top = a[1] + 'px';
      box.appendChild(s);
      s.animate([{ transform: 'none' }, { transform: `translate(${(780 - a[0]) / 2}px,${(440 - a[1]) / 2 - 90}px) scale(1.5)` }, { transform: `translate(${780 - a[0]}px,${440 - a[1]}px)` }], { duration: 750 / kr, delay: (i * 90 + k * 150) / kr, easing: 'ease-in', fill: 'both' }).onfinish = () => s.remove();
    } });
    const P = box.querySelector('#stPiatto'); P.classList.remove('cresce'); void P.offsetWidth; P.classList.add('cresce');
  } else if (e.tipo === 'dai' && q(e.uid)) vola([MAZZO, centro(e.uid)], 620, { arrivo: e.uid, alza: 30, ruota: 360, grande: 1.1 });
  else if (e.tipo === 'tiene') dice(e.uid, 'tengo');
  else if (e.tipo === 'scambio') {
    // chi scambia salta (a balzi) sopra i posti con il Cavallo; l'altra carta torna indietro dal centro del tavolo
    const giro = [e.da, ...(e.salti || []), e.a].map(centro);
    vola(giro, 1300, { parte: e.da, arrivo: e.a, alza: 80 });
    const [a, b] = [giro[0], giro[giro.length - 1]], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    vola([b, [mx + (TAV.x - mx) * 0.4, my + (TAV.y - my) * 0.4], a], 1300, { alza: 0, grande: 1.15 });
    dice(e.da, 'scambio!');
  } else if (e.tipo === 'mazzo') {
    vola([centro(e.uid), ...(e.salti || []).map(centro), MAZZO], 1000, { parte: e.uid, alza: 50 });
    setTimeout(() => { if (q(e.uid)) vola([MAZZO, centro(e.uid)], 700, { arrivo: e.uid, ruota: 360, alza: 40 }); }, 680 / kr);
    dice(e.uid, 'dal mazzo');
  } else if (e.tipo === 'cavallo' || e.tipo === 're') {
    // la carta parte, sbatte contro il Cavallo o il Re e torna indietro
    const a = centro(e.da), b = centro(e.uid), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, stop = [b[0] - ((b[0] - a[0]) / l) * larg * 0.75, b[1] - ((b[1] - a[1]) / l) * larg * 0.75];
    vola([a, stop, a], 1100, { parte: e.da, alza: 45 });
    if (e.tipo === 're') dice(e.uid, 'BLOCCO!', 'forte rosso'); else dice(e.uid, 'SALTA!', 'forte');
    q(e.uid).querySelector('.pfaccia').animate([{ transform: 'none' }, { transform: 'translateY(-22px) rotate(-8deg)' }, { transform: 'none' }, { transform: 'translateY(-14px) rotate(8deg)' }, { transform: 'none' }], { duration: 900 });
  }
}

// ------------------------------------------------------------------ telefono
function tel(S, me) {
  const m = S.m, ch = S.chiedi, tocca = ch && ch.uids.includes(me) && !ch.fatti.includes(me);
  if (!m || !m.ordine.includes(me)) return { alto: '<div class="avviso">Sei arrivato a partita iniziata: entri alla prossima mano.</div>', carte: '' };
  const c = m.carte[me], viva = m.vite[me] > 0, vite = `<div class="tvite">${cuori(m.vite[me], S.cfg.salta.vite)}</div>`;
  if (m.vince) return { alto: m.vince === me ? `<div class="avviso oro">Hai vinto ${euro(S.ultimo.vincite[me])}!</div>` : `<div class="avviso">Vince ${esc(S.giocatori[m.vince].nome)}</div>`, carte: '' };
  if (!viva && !m.persi.includes(me)) return { alto: `${vite}<div class="avviso">Sei fuori! Goditi lo spettacolo sulla TV: restano in ${m.ordine.filter((u) => m.vite[u] > 0).length}.</div>`, carte: '' };
  let alto = vite, sotto = '';
  if (m.persi.includes(me)) alto += `<div class="avviso rosso">${viva ? 'Carta più bassa: perdi una vita' : 'Carta più bassa: sei fuori!'}${S.cfg.salta.vitaPaga ? `<small>metti ${euro(S.cfg.salta.quota)} nel piatto</small>` : ''}</div>`;
  else if (m.tutte) alto += '<div class="avviso">Salvo!</div>';
  else if (tocca) {
    const v = ch.verso ? esc(S.giocatori[ch.verso].nome) : '';
    alto += '<div class="avviso oro">Tocca a te!</div>';
    sotto = `<div class="due"><button class="b chiaro" data-r='"tieni"'>Tengo</button><button class="b oro" data-r='"scambia"'>${v ? `Scambio<small>con ${v}</small>` : 'Cambio<small>col mazzo</small>'}</button></div>`;
  } else if (m.turno) alto += `<div class="avviso">${m.fatti.includes(me) ? 'Hai già giocato.' : 'Aspetta il tuo turno.'} Tocca a ${esc(S.giocatori[m.turno].nome)}.</div>`;
  else alto += '<div class="avviso">Si danno le carte...</div>';
  return { alto, carte: c ? `<div class="una"><img src="${img(c)}" alt="${nomeCarta(c)}" data-fc="${c}"></div>` : '', sotto };
}

export default {
  id: 'salta', nome: 'Salta cavallo', min: 2, copertina: 'img/cop_salta.webp',
  breve: 'Una carta, tre vite. La più bassa perde.',
  cfg: { quota: 100, vite: 3, vitaPaga: true, reChiude: false },
  opzioni: [
    { k: 'quota', t: 'Quota a testa', val: [10, 20, 50, 100, 150, 200, 300, 500], f: euro },
    { k: 'vite', t: 'Vite', val: [1, 2, 3, 4, 5], f: String },
    { k: 'vitaPaga', t: 'Ogni vita persa', val: [false, true], f: (v) => (v ? 'una quota nel piatto' : 'non costa') },
    { k: 'reChiude', t: 'Il Re blocca', val: [false, true], f: (v) => (v ? 'tutto il giro' : 'lo scambio') },
  ],
  regole: ['Al tuo turno tieni la carta o la scambi con il vicino, che non può rifiutare.', 'Se il vicino ha il <b>Cavallo</b>, lo scambio salta a quello dopo. Se ha il <b>Re</b>, è bloccato.',
    'L\'ultimo del giro cambia con il mazzo.', 'Si scoprono le carte: la più bassa perde una vita (l\'Asso vale 1) e mette un\'altra <b>quota</b> nel piatto. Vince chi resta.'],
  prepara, arrivi, mano, tv, evento, tel,
};
