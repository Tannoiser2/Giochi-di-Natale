// MINIMO E MASSIMO - cinque carte (una coperta), puntate, un cambio e la dichiarazione finale.
import { mescola, dividi, euro, ACCEL } from '../dati.js';
import { esc } from '../comuni.js';
import { faccia } from '../facce.js';
import { elenco } from './salta.js';

// carta: seme + numero + mazzo ('c12a'); jolly 'j1a'
export const num = (c) => Number(c.slice(1, -1));
export function valori(c) {
  if (c[0] === 'j') return [0, 12];
  const n = num(c);
  return n === 1 ? [1, 11] : n > 10 ? [0, 10] : [n, n];
}
export const punti = (carte, dich) => carte.reduce((a, c) => a + valori(c)[dich === 'max' ? 1 : 0], 0);
const MAZZI = ['a', 'b'].flatMap((d) => [...['c', 'q', 'f', 'p'].flatMap((s) => Array.from({ length: 13 }, (_, i) => s + (i + 1) + d)), 'j1' + d, 'j2' + d]);
const img = (c) => `mazzi/poker/${c ? c.slice(0, -1) : 'dorso'}.webp`;
const attivi = (m) => m.fila.filter((u) => !m.fuori.includes(u));
const tutte = (m, u) => [m.mani[u].coperta, ...m.mani[u].scoperte].filter(Boolean);
export function quote(c) {
  // le quote possibili: multipli della minima fino alla massima (al più otto pulsanti)
  let v = []; for (let x = c.quotaMin; x <= c.quotaMax; x += c.quotaMin) v.push(x);
  if (v.length > 8) { const k = Math.ceil(v.length / 7); v = v.filter((_, i) => i === 0 || (i + 1) % k === 0); if (v.at(-1) !== c.quotaMax) v.push(c.quotaMax); }
  return v;
}
export function rilanci(q, c) {
  // rilancio: fino al doppio della quota
  let v = []; for (let x = q + c.quotaMin; x <= q * 2; x += c.quotaMin) v.push(x);
  if (v.length > 4) { const k = v.length / 4; v = [1, 2, 3, 4].map((i) => v[Math.round(i * k) - 1]); }
  return v;
}
// ------------------------------------------------------------------ giocatori finti
function forza(m, u) { // quanto è buona la mano: 0 pessima, 1 ottima (e da che parte tira)
  const k = tutte(m, u), n = k.length, lo = punti(k, 'min') / n, hi = punti(k, 'max') / n;
  const a = 1 - lo / 6, b = (hi - 4) / 7;
  return { f: Math.max(a, b), d: a >= b ? 'min' : 'max' };
}
const costo = (c, d) => (d === 'min' ? valori(c)[0] : 12 - valori(c)[1]);

async function prepara(z) { z.S.m = { primo: null, nMano: 0 }; }

async function mano(z) {
  const S = z.S, c = S.cfg.minmax, G = z.presenti();
  if (G.length < 2) { await z.di('pochi', { k: 2 }); return false; }
  const vecchio = S.m;
  // la mano passa ogni volta al giocatore dopo
  let p = 0;
  if (vecchio.primo) { const o = z.ordine(); let i = o.indexOf(vecchio.primo); for (let k = 0; k < o.length; k++) { i = (i + 1) % o.length; if (G.includes(o[i])) break; } p = Math.max(0, G.indexOf(o[i])); }
  const fila = [...G.slice(p), ...G.slice(0, p)];
  const m = S.m = { nMano: vecchio.nMano + 1, primo: fila[0], fila, mani: {}, fuori: [], fase: 'dai', giro: 0, quota: 0, messo: {}, chi: null, offerta: null, prezzo: 0, dich: {}, esito: null, rilanciato: false, detto: {} };
  S.versato = {};
  let mazzo = mescola(MAZZI, z.rnd), scarti = [];
  const pesca = () => { if (!mazzo.length) { mazzo = mescola(scarti, z.rnd); scarti = []; } return mazzo.shift(); };
  const detto = (u, t) => { m.detto[u] = t; };
  z.di('mmInizio', { nome: z.nome(fila[0]), k: m.nMano });
  if (c.invito) { for (const u of fila) z.paga(u, c.invito); z.suona('moneta'); }
  for (let r = 0; r < 2; r++) for (const u of fila) { (m.mani[u] ||= { coperta: null, scoperte: [], prime: [] }).prime.push(pesca()); z.evento('dai', { uid: u, i: r }); z.suona('gira'); await z.attendi(170); }
  m.fase = 'coperta';
  z.salva();
  await z.di('mmCoperta');
  const sc = await z.domanda(fila, 'coperta', {}, {
    valida: (_, v) => (v === 0 || v === 1 ? v : undefined), predef: () => 0,
    bot: (u) => { const [a, b] = m.mani[u].prime.map((x) => Math.min(costo(x, 'min'), costo(x, 'max'))); return a <= b ? 0 : 1; },
  });
  for (const u of fila) { const h = m.mani[u]; h.coperta = h.prime[sc[u]]; h.scoperte = [h.prime[1 - sc[u]]]; delete h.prime; }
  z.suona('gira');
  z.salva();
  await z.attendi(1200);

  // ---- un giro di puntate: il primo dichiara, gli altri pagano, lasciano o rilanciano (una volta sola)
  const lascia = async (u) => { m.fuori.push(u); scarti.push(...tutte(m, u)); detto(u, 'lascio'); z.evento('lascia', { uid: u }); z.suona('peccato'); z.di('mmLascia', { nome: z.nome(u) }); await z.attendi(1000); const r = attivi(m); if (r.length === 2 && fila.length > 2) z.di('mmDue', { nome: z.nome(r[0]), altro: z.nome(r[1]) }); };
  const puntata = async (finale) => {
    Object.assign(m, { fase: finale ? 'finale' : 'puntata', quota: 0, messo: {}, rilanciato: false, detto: {}, chi: null });
    z.salva();
    if (finale) await z.di('mmFinale'); else if (m.giro > 1) z.di('mmPuntata');
    let coda = attivi(m);
    while (coda.length && attivi(m).length > 1) {
      const u = coda.shift();
      m.chi = u;
      z.suona('turno');
      const deve = m.quota - (m.messo[u] || 0);
      if (!m.quota) {
        z.di('mmDichiara', { nome: z.nome(u) });
        const v = await z.chiedi(u, 'quota', { quote: quote(c) }, {
          valida: (_, x) => (x === 'lascia' || quote(c).includes(x) ? x : undefined), predef: () => c.quotaMin,
          bot: () => { const q = quote(c), f = forza(m, u).f; return q[Math.min(q.length - 1, Math.floor(Math.max(0, f - 0.45) * 1.6 * q.length * Math.random()))]; },
        });
        if (v === 'lascia') { await lascia(u); continue; }
        m.quota = v; m.messo[u] = v; z.paga(u, v); detto(u, euro(v));
        z.evento('punta', { uid: u, v }); z.suona('moneta');
        await z.di(v >= c.quotaMax && c.quotaMax >= 2 * c.quotaMin ? 'mmQuotaAlta' : 'mmQuota', { nome: z.nome(u), cifra: v });
        continue;
      }
      const ril = m.rilanciato || !c.rilancio ? [] : rilanci(m.quota, c);
      const v = await z.chiedi(u, 'paga', { deve, ril }, {
        valida: (_, x) => (x === 'paga' || x === 'lascia' || ril.includes(x) ? x : undefined), predef: () => 'lascia',
        bot: () => { const f = forza(m, u).f, t = tutte(m, u).length; const r = Math.random(); if (f < 0.25 + t * 0.055 && r < 0.6) return 'lascia'; if (ril.length && f > 0.72 && r < 0.4) return ril[Math.floor(Math.random() * ril.length)]; return 'paga'; },
      });
      if (v === 'lascia') { await lascia(u); continue; }
      if (v === 'paga') {
        m.messo[u] = m.quota; z.paga(u, deve); detto(u, 'pago');
        z.evento('punta', { uid: u, v: deve }); z.suona('moneta');
        z.di('mmPaga', { nome: z.nome(u), cifra: deve }); await z.attendi(450);
      } else {
        const d = v - (m.messo[u] || 0);
        m.quota = v; m.messo[u] = v; m.rilanciato = true; z.paga(u, d); detto(u, 'rilancio a ' + euro(v));
        z.evento('punta', { uid: u, v: d, ril: true }); z.suona('offerta');
        await z.di('mmRilancia', { nome: z.nome(u), cifra: v });
        // dopo il rilancio devono rispondere tutti gli altri rimasti, a partire da chi segue
        const a = attivi(m), i = a.indexOf(u);
        coda = [...a.slice(i + 1), ...a.slice(0, i)];
      }
    }
    m.chi = null;
    z.salva();
    return attivi(m).length > 1;
  };
  const daSolo = async () => {
    const v = attivi(m)[0], tot = S.piatto;
    z.incassa(v, tot); S.versato = {};
    m.fase = 'esito'; m.esito = { solo: v, quote: { [v]: tot }, tot };
    z.evento('vince', { uids: [v] }); z.suona('fanfara');
    await z.di('mmSolo', { nome: z.nome(v), cifra: tot });
  };

  let aperta = true;
  for (let g = 1; g <= 3 && aperta; g++) {
    m.giro = g;
    aperta = await puntata(false);
    if (!aperta) break;
    // ---- la carta: tenerla, o chiederne un'altra (obbligata) e passare la scartata a chi segue
    Object.assign(m, { fase: 'carta', detto: {} });
    if (g === 1) await z.di('mmCarta');
    let passata = null;
    for (const u of attivi(m)) {
      const carta = passata || pesca(), da = !!passata;
      passata = null;
      m.chi = u;
      m.offerta = { carta, da, obbligo: false };
      z.evento('offre', { uid: u, carta }); z.suona('gira');
      z.di(carta[0] === 'j' ? 'mmJolly' : da ? 'mmPassata' : 'mmCartaPer', { nome: z.nome(u) });
      const v = await z.chiedi(u, 'carta', { carta, da }, {
        valida: (_, x) => (x === 'tieni' || x === 'altra' ? x : undefined), predef: () => 'tieni',
        bot: () => (costo(carta, forza(m, u).d) <= 4 ? 'tieni' : 'altra'),
      });
      const nella = async (x) => { // dal centro dello schermo alla scheda del giocatore
        z.evento('accetta', { uid: u, i: m.mani[u].scoperte.length + 1, carta: x }); z.suona('volo');
        await z.attendi(950);
        m.mani[u].scoperte.push(x); m.offerta = null;
        z.salva();
      };
      if (v === 'tieni') { z.di('mmTiene', { nome: z.nome(u) }); await nella(carta); await z.attendi(350); continue; }
      passata = carta;
      // la carta rifiutata gira su se stessa e torna in mano al mazziere, che ne lancia un'altra
      m.offerta.no = true;
      z.di('mmAltra', { nome: z.nome(u) });
      z.evento('rifiuta', { uid: u, carta }); z.suona('volo');
      await z.attendi(1250);
      const nuova = pesca();
      m.offerta = { carta: nuova, da: false, obbligo: true };
      z.evento('offre', { uid: u, carta: nuova }); z.suona('gira');
      await z.attendi(3300);
      await nella(nuova);
      await z.attendi(350);
    }
    if (passata) scarti.push(passata);
    m.chi = null; m.offerta = null;
    z.salva();
  }

  if (aperta) {
    // ---- il cambio: il primo che vuole cambiare fissa il prezzo, chi segue paga lo stesso
    Object.assign(m, { fase: 'cambio', detto: {}, prezzo: 0 });
    z.salva();
    await z.di('mmCambio');
    for (const u of attivi(m)) {
      m.chi = u;
      z.suona('turno');
      const h = m.mani[u];
      const v = await z.chiedi(u, 'cambio', { prezzo: m.prezzo, quote: m.prezzo ? [] : quote(c) }, {
        // v: 'sto' oppure { i: 'c' | 0..3, q: prezzo }
        valida: (_, x) => { if (x === 'sto') return x; if (!x || !(x.i === 'c' || [0, 1, 2, 3].includes(x.i))) return undefined; if (!m.prezzo && !quote(c).includes(x.q)) return undefined; return { i: x.i, q: m.prezzo || x.q }; },
        predef: () => 'sto',
        bot: () => { const d = forza(m, u).d, k = [['c', h.coperta], ...h.scoperte.map((x, i) => [i, x])].sort((a, b) => costo(b[1], d) - costo(a[1], d))[0]; return costo(k[1], d) >= 6 ? { i: k[0], q: quote(c)[0] } : 'sto'; },
      });
      if (v === 'sto') { detto(u, 'sto'); z.di('mmSta', { nome: z.nome(u) }); await z.attendi(450); continue; }
      m.prezzo = v.q;
      z.paga(u, v.q);
      const vecchia = v.i === 'c' ? h.coperta : h.scoperte[v.i], nuova = pesca(), posto = v.i === 'c' ? 0 : v.i + 1;
      z.evento('scarta', { uid: u, i: posto, carta: v.i === 'c' ? null : vecchia, v: v.q }); z.suona('moneta'); z.suona('volo');
      await z.attendi(900);
      scarti.push(vecchia);
      if (v.i === 'c') h.coperta = nuova; else h.scoperte[v.i] = nuova;
      detto(u, v.i === 'c' ? 'cambia la coperta' : 'cambia una scoperta');
      z.evento('arriva', { uid: u, i: posto, carta: v.i === 'c' ? null : nuova }); z.suona('gira');
      await z.di(v.i === 'c' ? 'mmCambiaC' : 'mmCambiaS', { nome: z.nome(u), cifra: v.q });
      await z.attendi(500);
    }
    m.chi = null;
    aperta = await puntata(true);
  }

  if (!aperta) await daSolo();
  else {
    // ---- dichiarazione: segreta e contemporanea, oppure a giro partendo da chi è di mano; poi si scopre tutto
    Object.assign(m, { fase: 'dichiara', detto: {} });
    z.salva();
    const aGiro = c.dichiara === 'giro';
    await z.di(aGiro ? 'mmDichiaraGiro' : 'mmDichiarazione');
    const a = attivi(m);
    const meglio = (u) => { const k = tutte(m, u); return punti(k, 'min') / 60 <= 1 - punti(k, 'max') / 60 ? 'min' : 'max'; };
    const regole = { valida: (_, x) => (x === 'min' || x === 'max' ? x : undefined), predef: meglio, bot: meglio };
    let d = {};
    if (!aGiro) d = await z.domanda(a, 'dichiara', { segreta: true }, regole);
    else {
      for (const u of a) {
        m.chi = u;
        z.suona('turno');
        z.di('mmDichiaraTurno', { nome: z.nome(u) });
        d[u] = await z.chiedi(u, 'dichiara', { segreta: false }, regole);
        m.dich[u] = { d: d[u] }; // il punteggio si vede solo quando si scoprono le carte
        z.suona('offerta');
        z.salva();
        await z.di(d[u] === 'min' ? 'mmDettoMin' : 'mmDettoMax', { nome: z.nome(u) });
      }
      m.chi = null;
    }
    await z.di('mmScopre');
    m.fase = 'scopre';
    for (const u of a) { m.dich[u] = { d: d[u], p: punti(tutte(m, u), d[u]) }; z.evento('scopre', { uid: u }); z.suona('gira'); await z.attendi(a.length > 6 ? 800 : 1100); }
    const tot = S.piatto, E = { tot, quote: {} }, lati = [];
    for (const l of ['min', 'max']) {
      const g = a.filter((u) => d[u] === l);
      if (!g.length) continue;
      const v = (l === 'min' ? Math.min : Math.max)(...g.map((u) => m.dich[u].p));
      lati.push({ l, v, uids: g.filter((u) => m.dich[u].p === v) });
    }
    const parti = dividi(tot, lati.length);
    lati.forEach((x, i) => { E[x.l] = { v: x.v, uids: x.uids, tot: parti[i] }; dividi(parti[i], x.uids.length).forEach((q, k) => { E.quote[x.uids[k]] = q; z.incassa(x.uids[k], q); }); });
    S.versato = {};
    m.esito = E; m.fase = 'esito';
    z.evento('vince', { uids: Object.keys(E.quote) }); z.suona('fanfara');
    const nomi = (x) => elenco(x.uids.map((u) => z.nome(u)));
    if (lati.length === 2) await z.di('mmVince2', { nome: nomi(E.min), k: E.min.v, altro: nomi(E.max), h: E.max.v, cifra: tot });
    else await z.di(lati[0].l === 'min' ? 'mmSoloMin' : 'mmSoloMax', { nome: nomi(lati[0]), k: lati[0].v, cifra: tot });
  }
  // vittorie di fila
  const vinc = Object.keys(m.esito.quote), solo = vinc.length === 1 ? vinc[0] : null;
  m.serie = solo && vecchio.serie?.u === solo ? { u: solo, n: vecchio.serie.n + 1 } : { u: solo, n: solo ? 1 : 0 };
  if (m.serie.n >= 2) await z.di(m.serie.n === 2 ? 'doppietta' : 'tripletta', { nome: z.nome(solo) });
  S.ultimo = { gioco: 'minmax', vincite: { ...m.esito.quote } };
  z.salva();
  // tutti pronti (dal telefono) oppure il pulsante sulla TV: si dà un'altra mano
  const pronti = z.presenti();
  if (!pronti.some((u) => !S.giocatori[u].bot)) await z.attendi(6000);
  await z.domanda(pronti, 'pronto', {}, { umani: true, valida: () => 1, predef: () => 1 });
  return true;
}

// ------------------------------------------------------------------ TV
const FASI = [['coperta', 'coperta'], ['g1', '1° giro'], ['g2', '2° giro'], ['g3', '3° giro'], ['cambio', 'cambio'], ['finale', 'ultima puntata'], ['dichiara', 'dichiarazione']];
const dove = (m) => ({ dai: 'coperta', puntata: 'g' + m.giro, carta: 'g' + m.giro, scopre: 'dichiara', esito: 'dichiara' }[m.fase] || m.fase);
const AREA = { w: 1376, y: 74, h: 838, sp: 12 };
const CENTRO = [880, 480], MANI = [-190, 690]; // dove si mostra la carta offerta; le mani del mazziere
const G = { w: 300, h: 420 }; // la carta grande

// dispone n strisce scegliendo il numero di colonne che fa venire le carte più grandi
function disponi(n) {
  let meglio = null;
  for (let col = 1; col <= 3; col++) {
    const rig = Math.ceil(n / col), w = (AREA.w - (col - 1) * AREA.sp) / col, h = Math.min(330, (AREA.h - (rig - 1) * AREA.sp) / rig);
    let k = Math.min(h - 26, 290);
    while (k > 40 && Math.max(96, k * 0.95) + 2 * Math.max(56, k * 0.55) + 5 * k * 0.7143 + 4 * 6 + 3 * 12 + 32 > w) k--;
    if (!meglio || k > meglio.k + 1) meglio = { col, rig, w, h, k };
  }
  const { col, rig, w, h, k } = meglio, alto = AREA.y + (AREA.h - rig * h - (rig - 1) * AREA.sp) / 2;
  const largo = w - (Math.max(96, k * 0.95) + 2 * Math.max(56, k * 0.55) + 5 * k * 0.7143 + 92) > 230;
  return { k, largo, posti: Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / col), inRiga = r === rig - 1 ? n - r * col : col, x0 = (AREA.w - inRiga * w - (inRiga - 1) * AREA.sp) / 2;
    return { x: x0 + (i - r * col) * (w + AREA.sp), y: alto + r * (h + AREA.sp), w, h };
  }) };
}
const posto = (i) => `<div class="sl" data-i="${i}"><div class="gira"><img class="retro" src="${img()}" alt=""><img class="fronte" alt=""></div></div>`;
const etichetta = (S, u) => `<b class="et" style="--c:${S.giocatori[u]?.colore}">${esc(S.giocatori[u]?.nome || '')}</b>`;

function tv(box, S, ch) {
  const m = S.m;
  if (!m?.fila) { box.innerHTML = ''; ch.base = ''; return; }
  if (ch.base !== 'mm' + m.nMano) {
    ch.base = 'mm' + m.nMano; ch.h = {}; ch.disp = '';
    box.innerHTML = '<div class="mm-fasi" id="mmFasi"></div><div class="mm-stato" id="mmStato"></div><div id="mmTavolo"></div><div class="mm-scena" id="mmScena"></div>';
  }
  const metti = (id, h) => { if (ch.h[id] === h) return; ch.h[id] = h; box.querySelector(id).innerHTML = h; };
  const f = FASI.findIndex(([k]) => k === dove(m));
  metti('#mmFasi', FASI.map(([, t], i) => `<span class="${i < f ? 'fatta' : i === f ? 'ora' : ''}">${t}</span>`).join(''));
  metti('#mmStato', stato(S, m));

  // ---- le schede: chi lascia esce dalla TV e le altre si allargano
  const tav = box.querySelector('#mmTavolo');
  const gs = m.fila.filter((u) => S.giocatori[u] && !m.fuori.includes(u)).sort((a, b) => S.giocatori[a].ord - S.giocatori[b].ord);
  for (const e of [...tav.children]) if (!gs.includes(e.dataset.uid) && !e.classList.contains('esce')) { e.classList.add('esce'); setTimeout(() => e.remove(), 700); }
  const D = disponi(gs.length);
  gs.forEach((u, n) => {
    let e = [...tav.children].find((x) => x.dataset.uid === u && !x.classList.contains('esce'));
    if (!e) {
      e = document.createElement('div');
      e.dataset.uid = u;
      e.innerHTML = `<div class="mm-f"><div class="mm-av"></div><b></b></div><div class="mm-p min"><small>min</small><b></b></div><div class="mm-c">${[0, 1, 2, 3, 4].map(posto).join('')}</div><div class="mm-p max"><small>max</small><b></b></div><div class="mm-t"></div>`;
      tav.appendChild(e);
    }
    const P = D.posti[n];
    e.style.cssText = `left:${P.x}px;top:${P.y}px;width:${P.w}px;height:${P.h}px;--k:${D.k}px;--c:${S.giocatori[u].colore}`;
    const h = m.mani[u] || { scoperte: [] }, X = m.dich[u], scoperto = X?.p !== undefined, v = m.esito?.quote[u];
    e.className = `mm-g ${m.chi === u ? 'turno' : ''} ${D.largo ? 'largo' : ''} ${v ? 'vince' : m.esito ? 'perde' : ''} ${X ? 'di-' + X.d : ''}`;
    const q = (s) => e.querySelector(s), testo = (el, t) => { if (el.textContent !== String(t)) el.textContent = t; };
    const um = v ? 'felice' : m.esito ? 'triste' : m.offerta?.obbligo && m.chi === u ? 'sorpreso' : 'normale', kf = S.giocatori[u].av + um;
    if (ch.h['f' + u] !== kf || !q('.mm-av').firstChild) { ch.h['f' + u] = kf; q('.mm-av').innerHTML = faccia(S.giocatori[u].av, um); }
    testo(q('.mm-f b'), S.giocatori[u].nome);
    // il punteggio è quello delle carte che si vedono; la coperta si conta solo quando si scopre
    const viste = scoperto ? tutte(m, u) : h.scoperte;
    testo(q('.min b'), viste.length ? punti(viste, 'min') : '-');
    testo(q('.max b'), viste.length ? punti(viste, 'max') : '-');
    const carte = h.prime ? h.prime.map(() => null) : [h.coperta && (scoperto ? h.coperta : null), ...h.scoperte];
    e.querySelectorAll('.sl').forEach((s, i) => {
      const c = carte[i], ha = i < carte.length;
      s.classList.toggle('ha', ha); s.classList.toggle('vista', !!c);
      if (c) { const fr = s.querySelector('.fronte'); if (fr.dataset.c !== c) { fr.dataset.c = c; fr.src = img(c); } }
    });
    const pronta = S.chiedi && S.chiedi.uids.length > 1 && S.chiedi.tipo !== 'pronto' && S.chiedi.fatti.includes(u);
    const et = [m.primo === u ? '<i class="mano">di mano</i>' : '', X ? `<em class="${X.d}">${X.d === 'min' ? 'MINIMO' : 'MASSIMO'}${scoperto ? ' ' + X.p : ''}</em>` : '', v ? `<em class="v">+${euro(v)}</em>` : pronta ? '<em class="ok">fatto</em>' : !X && m.detto[u] ? `<em>${esc(m.detto[u])}</em>` : ''].join('');
    if (ch.h['t' + u] !== et) { ch.h['t' + u] = et; q('.mm-t').innerHTML = et; }
  });

  // ---- la carta offerta, al centro dello schermo con la faccia di chi deve decidere
  const sc = box.querySelector('#mmScena'), O = m.offerta;
  sc.classList.toggle('vis', !!O);
  if (O) {
    const g = S.giocatori[m.chi], um = O.obbligo ? 'sorpreso' : 'normale';
    metti('#mmScena', `<div class="mm-chi" style="--c:${g?.colore}">${faccia(g?.av, um)}<b class="et">${esc(g?.nome || '')}</b><span>${O.no ? 'ne vuole un\'altra!' : O.obbligo ? 'questa la deve tenere!' : O.da ? 'vuole la carta scartata?' : 'la tiene o ne vuole un\'altra?'}</span></div>`);
    const vecchia = box.querySelector('.mm-vola.offerta');
    if (vecchia?.classList.contains('vuota') && ch.off !== O.carta) vecchia.remove();
    ch.off = O.carta;
    if (!box.querySelector('.mm-vola.offerta')) { const c = cartaVola(box, O.carta, true); c.classList.add('offerta'); c.style.transform = posa(...CENTRO, 1, 0, 180); }
  } else box.querySelectorAll('.mm-vola.offerta').forEach((x) => x.remove());
}
function stato(S, m) {
  const chi = m.chi && S.giocatori[m.chi] ? etichetta(S, m.chi) : '';
  if (m.esito) {
    const E = m.esito, nn = (l) => l.map((u) => etichetta(S, u)).join(' ');
    return E.solo ? `${nn([E.solo])} prende il piatto: gli altri sono usciti` : ['min', 'max'].filter((l) => E[l]).map((l) => `${l === 'min' ? 'Minimo' : 'Massimo'} con ${E[l].v}: ${nn(E[l].uids)}`).join('<i class="sep"></i>');
  }
  if (m.fase === 'coperta') return 'Scegliete sul telefono la carta da tenere coperta';
  if (m.fase === 'dichiara') return chi ? `${chi} dichiara: minimo o massimo?` : 'Dichiarate sul telefono: minimo o massimo?';
  if (!chi) return '';
  if (m.fase === 'puntata' || m.fase === 'finale') return m.quota ? `${chi} ${m.rilanciato || !S.cfg.minmax.rilancio ? 'paga o lascia' : 'paga, lascia o rilancia'}?` : `${chi} dichiara la quota`;
  if (m.fase === 'cambio') return `${chi} cambia una carta o sta?`;
  return m.offerta ? '' : chi;
}
// nella colonna di sinistra, sotto il codice: piatto e quota
function lato(S) {
  const m = S.m;
  if (!m?.fila) return '';
  const q = m.fase === 'cambio' ? m.prezzo : ['puntata', 'finale'].includes(m.fase) ? m.quota : 0;
  return `<div class="cpiatto"><small>nel piatto</small><b id="mmPiatto">${euro(m.esito ? m.esito.tot : S.piatto)}</b><span>${q ? `${m.fase === 'cambio' ? 'cambio' : m.rilanciato ? 'quota rilanciata' : 'quota'} ${euro(q)}` : ''}</span></div>`;
}

// ---- le carte in volo
const posa = (x, y, s = 1, rz = 0, ry = 0) => `translate(${x - G.w / 2}px,${y - G.h / 2}px) scale(${s}) rotate(${rz}deg) rotateY(${ry}deg)`;
function cartaVola(box, carta) {
  const d = document.createElement('div');
  d.className = 'mm-vola';
  d.innerHTML = `<img class="retro" src="${img()}" alt=""><img class="fronte" src="${img(carta)}" alt="">`;
  box.appendChild(d);
  return d;
}
function evento(box, e, S) {
  const kr = (S.cfg.ritmo || 1) * ACCEL;
  const g = [...box.querySelectorAll('.mm-g:not(.esce)')].find((x) => x.dataset.uid === e.uid);
  const slot = (i) => {
    const s = g?.querySelector(`.sl[data-i="${i}"]`);
    if (!s) return null;
    // posizione di arrivo (la scheda può essere ancora in movimento: si usano le misure finali)
    let x = s.offsetWidth / 2, y = s.offsetHeight / 2;
    for (let n = s; n && n !== g; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return { s, x: parseFloat(g.style.left) + x, y: parseFloat(g.style.top) + y, k: s.offsetWidth / G.w };
  };
  const anima = (d, pose, dur, easing = 'cubic-bezier(.35,.1,.3,1)', fine = null) => {
    let fatto = false;
    const chiudi = () => { if (!fatto) { fatto = true; fine?.(); } };
    d.getAnimations().forEach((a) => a.cancel());
    d.style.transform = pose[pose.length - 1].transform;
    d.animate(pose, { duration: dur / kr, easing }).onfinish = chiudi;
    setTimeout(chiudi, dur / kr + 200);
  };
  const nascondi = (s) => { s.classList.add('partita'); return () => s.classList.remove('partita'); };
  if (e.tipo === 'dai' || e.tipo === 'arriva') { // dalle mani del mazziere al posto nella scheda
    const p = slot(e.i);
    if (!p) return;
    const d = cartaVola(box, e.carta), mostra = nascondi(p.s), ry = e.carta ? 180 : 0;
    anima(d, [{ transform: posa(...MANI, 0.45, -30, 0) }, { transform: posa((MANI[0] + p.x) / 2, (MANI[1] + p.y) / 2 - 90, Math.max(p.k * 1.5, 0.5), 150, ry / 2) }, { transform: posa(p.x, p.y, p.k, 360, ry) }], e.tipo === 'dai' ? 600 : 900, 'ease-out', () => { d.remove(); mostra(); });
  } else if (e.tipo === 'scarta') { // dal posto alle mani del mazziere, girando
    const p = slot(e.i);
    soldi(box, g);
    if (!p) return;
    const d = cartaVola(box, e.carta), mostra = nascondi(p.s), ry = e.carta ? 180 : 0;
    anima(d, [{ transform: posa(p.x, p.y, p.k, 0, ry) }, { transform: posa((MANI[0] + p.x) / 2, (MANI[1] + p.y) / 2 - 90, Math.max(p.k * 1.4, 0.5), -200, ry / 2) }, { transform: posa(...MANI, 0.4, -360, 0) }], 850, 'ease-in-out', () => { d.remove(); setTimeout(mostra, 700 / kr); });
  } else if (e.tipo === 'offre') { // il mazziere la lancia al centro e la carta si gira
    const d = box.querySelector('.mm-vola.offerta');
    if (d) anima(d, [{ transform: posa(...MANI, 0.35, -40, 0) }, { transform: posa(MANI[0] + 560, 300, 0.8, -12, 20), offset: 0.55 }, { transform: posa(CENTRO[0], CENTRO[1], 1.12, 4, 180), offset: 0.85 }, { transform: posa(...CENTRO, 1, 0, 180) }], 1000, 'ease-out');
  } else if (e.tipo === 'accetta') { // dal centro alla scheda del giocatore
    const d = box.querySelector('.mm-vola.offerta'), p = slot(e.i);
    box.querySelector('#mmScena').classList.add('chiude');
    setTimeout(() => box.querySelector('#mmScena')?.classList.remove('chiude'), 1500 / kr);
    if (d && p) anima(d, [{ transform: posa(...CENTRO, 1, 0, 180) }, { transform: posa(CENTRO[0], CENTRO[1] - 30, 1.12, 0, 180), offset: 0.22 }, { transform: posa(p.x, p.y, p.k, 0, 180) }], 850);
  } else if (e.tipo === 'rifiuta') { // gira su se stessa e torna nelle mani del mazziere
    const d = box.querySelector('.mm-vola.offerta');
    if (!d) return;
    d.classList.remove('offerta');
    const N = 24, f = Array.from({ length: N + 1 }, (_, i) => { // rotazione a passi piccoli, altrimenti il browser prende la strada corta
      const t = i / N, v = Math.max(0, (t - 0.45) / 0.55) ** 1.6;
      return { transform: posa(CENTRO[0] + (MANI[0] - CENTRO[0]) * v, CENTRO[1] + (MANI[1] - CENTRO[1]) * v - Math.sin(v * Math.PI) * 110, 1 - 0.65 * v, -30 * v, 180 + 900 * t) };
    });
    anima(d, f, 1200, 'linear', () => d.remove());
    // finché il mazziere non lancia la nuova, al centro non c'è nessuna carta
    const seg = document.createElement('div'); seg.className = 'mm-vola offerta vuota'; box.appendChild(seg); setTimeout(() => { if (seg.classList.contains('vuota')) seg.remove(); }, 1230 / kr);
  } else if (e.tipo === 'punta') soldi(box, g, e.ril ? 6 : 3);
}
export function soldi(box, g, n = 3) {
  const P = document.querySelector('#mmPiatto');
  if (!g || !P) return;
  const a = g.getBoundingClientRect(), p = P.getBoundingClientRect(), B = box.getBoundingClientRect(), k = B.width / box.offsetWidth;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    s.className = 'soldo';
    s.style.left = (a.left + 60 * k - B.left) / k + 'px'; s.style.top = (a.top + a.height / 2 - B.top) / k + 'px';
    box.appendChild(s);
    s.animate([{ transform: 'none' }, { transform: `translate(${(p.left + p.width / 2 - a.left - 60 * k) / k}px,${(p.top + p.height / 2 - a.top - a.height / 2) / k}px)` }], { duration: 650 / ACCEL, delay: (i * 80) / ACCEL, easing: 'ease-in', fill: 'both' }).onfinish = () => s.remove();
  }
}

// ------------------------------------------------------------------ telefono (scelta = selezione locale)
function tel(S, me, sel) {
  const m = S.m, ch = S.chiedi, tocca = ch && ch.uids.includes(me) && !ch.fatti.includes(me) ? ch.tipo : '';
  if (!m?.fila || !m.fila.includes(me)) return { alto: '<div class="avviso">Sei seduto fuori da questa mano: giochi la prossima.</div>', carte: '' };
  const h = m.mani[me], fuori = m.fuori.includes(me), nome = (u) => esc(S.giocatori[u]?.nome || '');
  const bt = (v, t, cls = '') => `<button class="b ${cls}" data-r='${JSON.stringify(v)}'>${t}</button>`;
  if (m.esito) {
    const v = m.esito.quote[me], D = m.dich[me];
    return { alto: `<div class="avviso ${v ? 'oro' : ''}">${v ? `Hai vinto ${euro(v)}!` : fuori ? 'Avevi lasciato.' : 'Stavolta niente.'}${D ? `<small>${D.d === 'min' ? 'Minimo' : 'Massimo'} con ${D.p}</small>` : ''}</div>`,
      carte: fuori ? '' : carteMie(h), sotto: tocca === 'pronto' ? bt(1, 'Pronto per un\'altra mano', 'oro') : '<div class="avviso">Aspetto gli altri...</div>' };
  }
  if (fuori) return { alto: '<div class="avviso">Hai lasciato la mano. Guarda la TV!</div>', carte: '' };
  if (!h) return { alto: '<div class="avviso">Si danno le carte...</div>', carte: '' };
  if (h.prime) {
    if (tocca !== 'coperta') return { alto: `<div class="avviso">${ch?.fatti?.includes(me) ? 'Fatto! Aspetto gli altri...' : 'Si danno le carte...'}</div>`, carte: `<div class="mano2">${h.prime.map((c) => `<img src="${img(c)}" alt="">`).join('')}</div>` };
    return { alto: '<div class="avviso oro">Tocca la carta da tenere COPERTA<small>l\'altra la vedranno tutti</small></div>', carte: `<div class="mano2">${h.prime.map((c, i) => `<button class="k" data-r="${i}"><img src="${img(c)}" alt=""></button>`).join('')}</div>` };
  }
  const k = tutte(m, me), somma = `<div class="somma"><span>minimo <b>${punti(k, 'min')}</b></span><span>massimo <b>${punti(k, 'max')}</b></span></div>`;
  let alto = '', sotto = '', mieC = carteMie(h);
  if (tocca === 'quota') { alto = '<div class="avviso oro">Dichiara la quota</div>'; sotto = `<div class="gr">${ch.quote.map((q) => bt(q, euro(q), 'oro')).join('')}</div>${bt('lascia', 'Lascio la mano', 'scuro basso')}`; }
  else if (tocca === 'paga') {
    alto = `<div class="avviso oro">Quota ${euro(m.quota)}${m.messo[me] ? `<small>ne hai già messi ${euro(m.messo[me])}</small>` : ''}</div>`;
    sotto = `<div class="due">${bt('lascia', 'Lascio', 'scuro')}${bt('paga', `Pago<small>${euro(ch.deve)}</small>`, 'oro')}</div>${ch.ril.length ? `<div class="gr g${Math.min(4, ch.ril.length)}">${ch.ril.map((q) => bt(q, `<small>rilancio a</small>${euro(q)}`, 'verde')).join('')}</div>` : ''}`;
  } else if (tocca === 'carta') {
    alto = `<div class="avviso oro">${ch.da ? 'Ti passano questa carta' : 'Ecco la tua carta'}<small>se ne chiedi un'altra, quella la devi tenere</small></div><div class="offerta"><img src="${img(ch.carta)}" alt=""></div>`;
    sotto = `<div class="due">${bt('altra', 'Un\'altra', 'chiaro')}${bt('tieni', 'La tengo', 'oro')}</div>`;
  } else if (tocca === 'cambio') {
    const s = sel.i !== undefined && sel.id === ch.id ? sel.i : null;
    alto = `<div class="avviso oro">${s === null ? 'Tocca la carta da cambiare, oppure stai' : s === 'c' ? 'Cambi la coperta: arriva coperta' : 'Cambi una scoperta: arriva scoperta'}<small>${ch.prezzo ? `costa ${euro(ch.prezzo)}` : 'il prezzo lo decidi tu, e varrà anche per gli altri'}</small></div>`;
    mieC = carteMie(h, s, true);
    sotto = s === null ? bt('sto', 'Sto, non cambio', 'chiaro') : ch.prezzo ? `<div class="due">${bt('sto', 'Sto', 'chiaro')}${bt({ i: s, q: ch.prezzo }, `Cambio<small>${euro(ch.prezzo)}</small>`, 'oro')}</div>` : `<div class="gr">${ch.quote.map((q) => bt({ i: s, q }, euro(q), 'oro')).join('')}</div>${bt('sto', 'Sto, non cambio', 'chiaro basso')}`;
  } else if (tocca === 'dichiara') {
    alto = `<div class="avviso oro">Che cosa dichiari?<small>${ch.segreta ? 'in segreto: si scopre tutto insieme' : 'a giro: lo sentono tutti'}</small></div>`;
    sotto = `<div class="due">${bt('min', `Minimo<small>con ${punti(k, 'min')}</small>`, 'blu')}${bt('max', `Massimo<small>con ${punti(k, 'max')}</small>`, 'rosso')}</div>`;
  } else {
    const D = m.dich[me];
    alto = `<div class="avviso">${D ? `Hai dichiarato ${D.d === 'min' ? 'minimo' : 'massimo'}` : ch?.fatti?.includes(me) ? 'Fatto! Aspetto gli altri...' : m.chi && m.chi !== me ? `Tocca a ${nome(m.chi)}` : 'Guarda la TV'}</div>`;
  }
  return { alto: alto + (tocca === 'carta' ? '' : somma), carte: mieC, sotto };
}
function carteMie(h, s = null, tocco = false) {
  const una = (c, i) => { const t = tocco ? 'button' : 'div'; return `<${t} class="k ${i === 'c' ? 'coperta' : ''} ${s === i ? 'sel' : ''}" ${tocco ? `data-sel='${JSON.stringify(i)}'` : ''}><img src="${img(c)}" alt="">${i === 'c' ? '<em>coperta</em>' : ''}</${t}>`; };
  return `<div class="mano5">${una(h.coperta, 'c')}${h.scoperte.map(una).join('')}</div>`;
}

export default {
  id: 'minmax', nome: 'Minimo e massimo', min: 2, copertina: ['mazzi/poker/c1.webp', 'mazzi/poker/j1.webp'],
  breve: 'Cinque carte, puntate e un bluff finale.',
  cfg: { quotaMin: 50, quotaMax: 200, invito: 0, rilancio: true, dichiara: 'segreta' },
  opzioni: [
    { k: 'quotaMin', t: 'Quota minima', val: [10, 20, 50, 100], f: euro },
    { k: 'quotaMax', t: 'Quota massima', val: [50, 100, 200, 300, 400, 500], f: euro },
    { k: 'invito', t: 'Invito a inizio mano', val: [0, 10, 20, 50, 100], f: (v) => (v ? euro(v) : 'nessuno') },
    { k: 'rilancio', t: 'Rilancio', val: [false, true], f: (v) => (v ? 'uno per giro' : 'no') },
    { k: 'dichiara', t: 'Dichiarazione finale', val: ['segreta', 'giro'], f: (v) => (v === 'giro' ? 'a giro' : 'segreta') },
  ],
  regole: ['Due carte: una la tieni coperta. Poi tre giri di <b>puntata e carta</b>, fino a cinque.', 'La carta offerta la tieni, o ne chiedi un\'altra che devi tenere: la scartata passa a chi segue.',
    'Alla fine un cambio a pagamento, l\'ultima puntata e la dichiarazione: <b>minimo o massimo</b>.', 'Asso 1 o 11, figure 0 o 10, jolly 0 o 12. Minimo e massimo si dividono il piatto.'],
  prepara, mano, tv, lato, evento, tel,
};
