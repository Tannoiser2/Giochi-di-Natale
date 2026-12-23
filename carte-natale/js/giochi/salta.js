// SALTA CAVALLO - una carta a testa, tre vite. O la tieni o la scambi con il vicino:
// il Cavallo fa saltare lo scambio al giocatore dopo, il Re lo blocca. La carta più bassa perde una vita.
import { mescola, euro } from '../dati.js';
import { esc } from '../comuni.js';

export const valore = (c) => Number(c.slice(1));
const NOMI = { 1: 'Asso', 8: 'Fante', 9: 'Cavallo', 10: 'Re' }, SEMI = { d: 'denari', c: 'coppe', s: 'spade', b: 'bastoni' };
export const nomeCarta = (c) => `${NOMI[valore(c)] || valore(c)} di ${SEMI[c[0]]}`;
const img = (c) => `mazzi/napoletane/${c || 'dorso'}.webp`;
const MAZZO = ['d', 'c', 's', 'b'].flatMap((s) => Array.from({ length: 10 }, (_, i) => s + (i + 1)));

export function cuori(n, tot) {
  return Array.from({ length: tot }, (_, i) => `<svg class="cuore ${i < n ? 'pieno' : ''}" viewBox="0 0 24 22"><path d="M12 21 C-6 9 3 -3 12 5 C21 -3 30 9 12 21Z"/></svg>`).join('');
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
  if (m.giro > 1) z.di(vivi.length === 2 ? 'saltaDuello' : 'saltaGiro', { k: vivi.length });
  for (const u of fila) { m.carte[u] = mazzo.shift(); z.evento('dai', { uid: u }); z.suona('gira'); await z.attendi(170); }
  await z.attendi(900);

  for (let i = 0; i < fila.length; i++) {
    const u = fila[i], ultimo = i === fila.length - 1;
    m.turno = u;
    z.suona('turno');
    if (Math.random() < 0.55 || i === 0) z.di(ultimo ? 'saltaUltimo' : 'saltaTurno', { nome: z.nome(u), altro: z.nome(fila[i + 1]) });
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
      await z.attendi(500);
      j++;
    }
    if (j >= fila.length) { // dopo l'ultimo c'è il mazzo
      const nuova = mazzo.shift();
      z.evento('mazzo', { uid: u });
      z.suona('volo');
      await z.attendi(450);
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
      z.evento('scambio', { da: u, a: h });
      z.suona('volo');
      await z.attendi(500);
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
    await z.di(persi.length > 1 ? 'saltaPersiN' : 'saltaPerso', { nome: nomi, carta: nomeCarta(m.carte[persi[0]]) });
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
  const n = m.ordine.length, w = n > 12 ? 92 : n > 8 ? 104 : 122;
  const chiave = 'salta' + m.ordine.join();
  if (ch.base !== chiave) {
    ch.base = chiave;
    const ps = posti(n);
    box.innerHTML = `<div class="ovale"></div><div class="centro-ovale"><div class="mazzetto"><img src="${img()}" alt=""><img src="${img()}" alt=""><img src="${img()}" alt=""></div>
      <div class="cpiatto"><small>nel piatto</small><b id="stPiatto"></b><span id="stGiro"></span></div></div>
      ${m.ordine.map((u, i) => `<div class="posto" data-uid="${u}" style="left:${ps[i][0]}px;top:${ps[i][1]}px;--w:${w}px;--c:${S.giocatori[u].colore}">
        <div class="pcarta"><div class="gira"><img class="retro" src="${img()}" alt=""><img class="fronte" alt=""></div></div>
        <div class="pnome"></div><div class="pvite"></div><div class="pdice"></div></div>`).join('')}`;
  }
  box.querySelector('#stPiatto').textContent = euro(m.vince ? S.ultimo.vincite[m.vince] : S.piatto);
  box.querySelector('#stGiro').textContent = 'giro ' + m.giro;
  for (const u of m.ordine) {
    const e = box.querySelector(`[data-uid="${u}"]`), carta = m.vite[u] > 0 || m.persi.includes(u) ? m.carte[u] : null;
    const viva = m.vite[u] > 0;
    const vista = !!carta && (m.tutte || m.viste.includes(carta));
    e.classList.toggle('ha', !!carta);
    e.classList.toggle('vista', vista);
    e.classList.toggle('turno', m.turno === u);
    e.classList.toggle('fuori', !viva);
    e.classList.toggle('perde', m.persi.includes(u));
    e.classList.toggle('vince', m.vince === u);
    const f = e.querySelector('.fronte');
    if (vista && f.dataset.c !== carta) { f.dataset.c = carta; f.src = img(carta); }
    e.querySelector('.pnome').textContent = S.giocatori[u]?.nome || '';
    const h = cuori(m.vite[u], S.cfg.salta.vite), pv = e.querySelector('.pvite');
    if (pv.dataset.n !== String(m.vite[u])) { pv.dataset.n = m.vite[u]; pv.innerHTML = h; }
  }
}
function evento(box, e, S) {
  const q = (u) => box.querySelector(`.posto[data-uid="${u}"]`);
  const c = (p) => ({ x: parseFloat(p.style.left), y: parseFloat(p.style.top), w: parseFloat(p.style.getPropertyValue('--w')) });
  const mazzo = { x: TAV.x - 90, y: TAV.y, w: 100 };
  const v = (da, a, arco = 0, dur = 480) => {
    const i = document.createElement('img');
    i.src = img(); i.className = 'volante';
    i.style.cssText = `left:${da.x - a.w / 2}px;top:${da.y - a.w * 0.78}px;width:${a.w}px`;
    box.appendChild(i);
    const dx = a.x - da.x, dy = a.y - da.y;
    i.animate([{ transform: 'none' }, { transform: `translate(${dx / 2}px,${dy / 2 - arco}px) rotate(180deg)` }, { transform: `translate(${dx}px,${dy}px) rotate(360deg)` }], { duration: dur, easing: 'ease-in-out' }).finished.finally(() => i.remove());
  };
  const dice = (u, t, cls = '') => { const d = q(u)?.querySelector('.pdice'); if (!d) return; d.textContent = t; d.className = 'pdice'; void d.offsetWidth; d.className = 'pdice vis ' + cls; };
  if (e.tipo === 'dai' && q(e.uid)) v(mazzo, c(q(e.uid)), 0, 260);
  else if (e.tipo === 'tiene') dice(e.uid, 'tengo');
  else if (e.tipo === 'scambio') { const a = c(q(e.da)), b = c(q(e.a)); v(a, b, 70); v(b, a, -70); dice(e.da, 'scambio!'); }
  else if (e.tipo === 'mazzo') { v(mazzo, c(q(e.uid)), 40); dice(e.uid, 'dal mazzo'); }
  else if (e.tipo === 'cavallo') dice(e.uid, 'SALTA!', 'forte');
  else if (e.tipo === 're') dice(e.uid, 'BLOCCO!', 'forte rosso');
}

// ------------------------------------------------------------------ telefono
function tel(S, me) {
  const m = S.m, ch = S.chiedi, tocca = ch && ch.uids.includes(me) && !ch.fatti.includes(me);
  if (!m || !m.ordine.includes(me)) return { alto: '<div class="avviso">Questa partita è già cominciata: guardi il tavolo e giochi la prossima.</div>', carte: '' };
  const c = m.carte[me], viva = m.vite[me] > 0, vite = `<div class="tvite">${cuori(m.vite[me], S.cfg.salta.vite)}</div>`;
  if (m.vince) return { alto: m.vince === me ? `<div class="avviso oro">Hai vinto ${euro(S.ultimo.vincite[me])}!</div>` : `<div class="avviso">Vince ${esc(S.giocatori[m.vince].nome)}</div>`, carte: '' };
  if (!viva && !m.persi.includes(me)) return { alto: `${vite}<div class="avviso">Sei fuori! Goditi lo spettacolo sulla TV: restano in ${m.ordine.filter((u) => m.vite[u] > 0).length}.</div>`, carte: '' };
  let alto = vite, sotto = '';
  if (m.persi.includes(me)) alto += `<div class="avviso rosso">${viva ? 'Carta più bassa: perdi una vita' : 'Carta più bassa: sei fuori!'}</div>`;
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
  id: 'salta', nome: 'Salta cavallo', min: 2, copertina: ['mazzi/napoletane/c9.webp', 'mazzi/napoletane/d10.webp'],
  breve: 'Una carta, tre vite. La più bassa perde.',
  cfg: { quota: 100, vite: 3, reChiude: false },
  opzioni: [
    { k: 'quota', t: 'Quota a testa', val: [10, 20, 50, 100, 150, 200, 300, 500], f: euro },
    { k: 'vite', t: 'Vite', val: [1, 2, 3, 4, 5], f: String },
    { k: 'reChiude', t: 'Il Re blocca', val: [false, true], f: (v) => (v ? 'tutto il giro' : 'lo scambio') },
  ],
  regole: ['Al tuo turno tieni la carta o la scambi con il vicino, che non può rifiutare.', 'Se il vicino ha il <b>Cavallo</b>, lo scambio salta a quello dopo. Se ha il <b>Re</b>, è bloccato.',
    'L\'ultimo del giro cambia con il mazzo.', 'Si scoprono le carte: la più bassa perde una vita (l\'Asso vale 1). Vince chi resta.'],
  prepara, mano, tv, evento, tel,
};
