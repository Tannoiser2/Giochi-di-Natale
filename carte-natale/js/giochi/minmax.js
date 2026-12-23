// MINIMO E MASSIMO - cinque carte (una coperta), puntate, un cambio e la dichiarazione finale.
import { mescola, dividi, euro } from '../dati.js';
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
const SEME = {
  c: '<path fill="#d3202f" d="M50 92 C-10 48 10 2 50 28 C90 2 110 48 50 92Z"/>', q: '<path fill="#d3202f" d="M50 4 L88 50 L50 96 L12 50Z"/>',
  p: '<path fill="#1a1a1a" d="M50 4 C70 34 96 44 90 66 C84 84 62 80 55 70 L62 96 H38 L45 70 C38 80 16 84 10 66 C4 44 30 34 50 4Z"/>',
  f: '<path fill="#1a1a1a" d="M50 4 A21 21 0 0 1 66 40 A21 21 0 1 1 56 68 L63 96 H37 L44 68 A21 21 0 1 1 34 40 A21 21 0 0 1 50 4Z"/>',
};
// carta piccola per la TV: numero e seme grandi, leggibili dal divano
function mini(c, cls = '') {
  if (!c) return `<i class="mc retro ${cls}"></i>`;
  if (c[0] === 'j') return `<i class="mc jolly ${cls}"><img src="../avatar/ride.webp" alt=""><b>JOLLY</b></i>`;
  const n = num(c), t = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[n] || n;
  return `<i class="mc ${'cq'.includes(c[0]) ? 'rosso' : ''} ${cls}"><b>${t}</b><svg viewBox="0 0 100 100">${SEME[c[0]]}</svg></i>`;
}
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
  for (let r = 0; r < 2; r++) for (const u of fila) { (m.mani[u] ||= { coperta: null, scoperte: [], prime: [] }).prime.push(pesca()); z.evento('dai', { uid: u }); z.suona('gira'); await z.attendi(110); }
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
  const lascia = async (u) => { m.fuori.push(u); scarti.push(...tutte(m, u)); detto(u, 'lascio'); z.evento('lascia', { uid: u }); z.suona('peccato'); z.di('mmLascia', { nome: z.nome(u) }); await z.attendi(450); };
  const puntata = async (finale) => {
    Object.assign(m, { fase: finale ? 'finale' : 'puntata', quota: 0, messo: {}, rilanciato: false, detto: {}, chi: null });
    z.salva();
    if (finale) await z.di('mmFinale');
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
        await z.di('mmQuota', { nome: z.nome(u), cifra: v });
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
      z.evento('offre', { uid: u }); z.suona('gira');
      if (da) z.di('mmPassata', { nome: z.nome(u) });
      const v = await z.chiedi(u, 'carta', { carta, da }, {
        valida: (_, x) => (x === 'tieni' || x === 'altra' ? x : undefined), predef: () => 'tieni',
        bot: () => (costo(carta, forza(m, u).d) <= 4 ? 'tieni' : 'altra'),
      });
      if (v === 'tieni') { m.mani[u].scoperte.push(carta); m.offerta = null; z.evento('prende', { uid: u }); z.di('mmTiene', { nome: z.nome(u) }); await z.attendi(900); continue; }
      passata = carta;
      const nuova = pesca();
      m.offerta = { carta: nuova, da: false, obbligo: true };
      z.evento('offre', { uid: u }); z.suona('gira');
      await z.di('mmAltra', { nome: z.nome(u) });
      await z.attendi(700);
      m.mani[u].scoperte.push(nuova);
      m.offerta = null;
      z.evento('prende', { uid: u });
      await z.attendi(300);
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
      const vecchia = v.i === 'c' ? h.coperta : h.scoperte[v.i], nuova = pesca();
      scarti.push(vecchia);
      if (v.i === 'c') h.coperta = nuova; else h.scoperte[v.i] = nuova;
      detto(u, v.i === 'c' ? 'cambia la coperta' : 'cambia una scoperta');
      z.evento('cambia', { uid: u, i: v.i, v: v.q }); z.suona('moneta'); z.suona('gira');
      await z.di(v.i === 'c' ? 'mmCambiaC' : 'mmCambiaS', { nome: z.nome(u), cifra: v.q });
      await z.attendi(500);
    }
    m.chi = null;
    aperta = await puntata(true);
  }

  if (!aperta) await daSolo();
  else {
    // ---- dichiarazione segreta e contemporanea, poi si scopre tutto
    Object.assign(m, { fase: 'dichiara', detto: {} });
    z.salva();
    await z.di('mmDichiarazione');
    const a = attivi(m);
    const meglio = (u) => { const k = tutte(m, u); return punti(k, 'min') / 60 <= 1 - punti(k, 'max') / 60 ? 'min' : 'max'; };
    const d = await z.domanda(a, 'dichiara', {}, { valida: (_, x) => (x === 'min' || x === 'max' ? x : undefined), predef: meglio, bot: meglio });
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
function tv(box, S, ch) {
  const m = S.m;
  if (!m?.fila) { box.innerHTML = ''; ch.base = ''; return; }
  const gs = Object.keys(S.giocatori).filter((u) => m.fila.includes(u)).sort((a, b) => S.giocatori[a].ord - S.giocatori[b].ord);
  const n = gs.length, col = n <= 4 ? 2 : n <= 9 ? 3 : 4, rig = Math.ceil(n / col);
  if (ch.base !== 'mm' + gs.join()) {
    ch.base = 'mm' + gs.join(); ch.h = {};
    const W = (1376 - (col - 1) * 14) / col, H = (670 - (rig - 1) * 14) / rig;
    const cw = Math.floor(Math.min((W - 28 - 4 * 7) / 5, (H - 70) / 1.42, 128));
    box.innerHTML = `<div class="mm-alto"><div class="cpiatto"><small>nel piatto</small><b id="mmPiatto"></b></div><div class="mm-centro" id="mmCentro"></div><div class="mm-fasi" id="mmFasi"></div></div>
      <div class="mm-griglia" style="grid-template-columns:repeat(${col},1fr);--cw:${cw}px">${gs.map((u) => `<div class="mm-g" data-uid="${u}" style="--c:${S.giocatori[u].colore}"></div>`).join('')}</div>`;
  }
  const metti = (id, h) => { if (ch.h[id] === h) return; ch.h[id] = h; box.querySelector(id).innerHTML = h; };
  metti('#mmPiatto', euro(m.esito ? m.esito.tot : S.piatto));
  const f = FASI.findIndex(([k]) => k === dove(m));
  metti('#mmFasi', FASI.map(([, t], i) => `<span class="${i < f ? 'fatta' : i === f ? 'ora' : ''}">${t}</span>`).join(''));
  const g = m.chi ? S.giocatori[m.chi] : null, chi = g ? `<b class="et" style="--c:${g.colore}">${esc(g.nome)}</b>` : '';
  let mezzo = '';
  if (m.offerta) mezzo = `${mini(m.offerta.carta, 'grande')}<div>${chi}<span>${m.offerta.obbligo ? 'ora la deve tenere' : m.offerta.da ? 'prende la carta scartata?' : 'la tiene o ne chiede un\'altra?'}</span></div>`;
  else if (m.fase === 'puntata' || m.fase === 'finale') mezzo = m.quota ? `<div class="mm-quota"><small>quota${m.rilanciato ? ' rilanciata' : ''}</small><b>${euro(m.quota)}</b></div><div>${chi}<span>${chi ? 'paga, lascia o rilancia?' : ''}</span></div>` : `<div>${chi}<span>dichiara la quota</span></div>`;
  else if (m.fase === 'cambio') mezzo = `${m.prezzo ? `<div class="mm-quota"><small>cambio</small><b>${euro(m.prezzo)}</b></div>` : ''}<div>${chi}<span>cambia una carta o sta?</span></div>`;
  else if (m.fase === 'coperta') mezzo = '<div><span>Scegliete sul telefono la carta da tenere coperta</span></div>';
  else if (m.fase === 'dichiara') mezzo = '<div><span>Dichiarate sul telefono: minimo o massimo?</span></div>';
  else if (m.esito) {
    const E = m.esito, nn = (x) => x.uids.map((u) => `<b class="et" style="--c:${S.giocatori[u]?.colore}">${esc(S.giocatori[u]?.nome || '')}</b>`).join(' ');
    mezzo = E.solo ? `<div>${nn({ uids: [E.solo] })}<span>sono usciti tutti: prende il piatto</span></div>` : ['min', 'max'].filter((l) => E[l]).map((l) => `<div class="mm-es"><small>${l === 'min' ? 'minimo' : 'massimo'} con ${E[l].v}</small>${nn(E[l])}</div>`).join('');
  }
  metti('#mmCentro', mezzo);
  for (const u of gs) {
    const h = m.mani[u] || { scoperte: [] }, fuori = m.fuori.includes(u), D = m.dich[u], v = m.esito?.quote[u];
    const cq = h.prime ? h.prime.map(() => mini(null)).join('') : `${D ? mini(h.coperta, 'era') : h.coperta ? mini(null) : ''}${h.scoperte.map((c) => mini(c)).join('')}`;
    const pronta = S.chiedi && S.chiedi.uids.length > 1 && S.chiedi.tipo !== 'pronto' && S.chiedi.fatti.includes(u);
    const st = v ? `<em class="v">+${euro(v)}</em>` : fuori ? '<em class="f">lascia</em>' : D ? `<em class="${D.d}">${D.d === 'min' ? 'MINIMO' : 'MASSIMO'} ${D.p}</em>` : pronta ? '<em class="ok">fatto</em>' : m.detto[u] ? `<em>${esc(m.detto[u])}</em>` : h.scoperte.length ? `<em class="vis">in vista ${[...new Set([punti(h.scoperte, 'min'), punti(h.scoperte, 'max')])].join('-')}</em>` : '';
    const cls = `mm-g ${fuori ? 'fuori' : ''} ${m.chi === u ? 'turno' : ''} ${v ? 'vince' : ''}`, html = `<div class="mm-n">${faccia(S.giocatori[u].av, v ? 'felice' : fuori || m.esito ? 'triste' : 'normale')}<b>${esc(S.giocatori[u].nome)}</b>${m.primo === u ? '<i class="mano">di mano</i>' : ''}${st}</div><div class="mm-c">${cq}</div>`;
    const e = box.querySelector(`.mm-g[data-uid="${u}"]`);
    if (e.className !== cls) e.className = cls;
    if (ch.h[u] !== html) { ch.h[u] = html; e.innerHTML = html; }
  }
}
function evento(box, e) {
  const g = box.querySelector(`.mm-g[data-uid="${e.uid}"]`);
  if (!g) return;
  if (e.tipo === 'punta' || e.tipo === 'cambia') {
    const a = g.getBoundingClientRect(), p = box.querySelector('#mmPiatto').getBoundingClientRect(), B = box.getBoundingClientRect(), k = B.width / box.offsetWidth;
    for (let i = 0; i < (e.ril ? 6 : 3); i++) {
      const s = document.createElement('i');
      s.className = 'soldo';
      s.style.left = (a.left + a.width / 2 - B.left) / k + 'px'; s.style.top = (a.top + a.height / 2 - B.top) / k + 'px';
      box.appendChild(s);
      s.animate([{ transform: 'none' }, { transform: `translate(${(p.left + p.width / 2 - a.left - a.width / 2) / k}px,${(p.top + p.height / 2 - a.top - a.height / 2) / k}px)` }], { duration: 480, delay: i * 70, easing: 'ease-in', fill: 'both' }).finished.finally(() => s.remove());
    }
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
    alto = '<div class="avviso oro">Che cosa dichiari?<small>in segreto: si scopre tutto insieme</small></div>';
    sotto = `<div class="due">${bt('min', `Minimo<small>con ${punti(k, 'min')}</small>`, 'blu')}${bt('max', `Massimo<small>con ${punti(k, 'max')}</small>`, 'rosso')}</div>`;
  } else {
    const D = m.dich[me];
    alto = `<div class="avviso">${D ? `Hai dichiarato ${D.d === 'min' ? 'minimo' : 'massimo'} con ${D.p}` : ch?.fatti?.includes(me) ? 'Fatto! Aspetto gli altri...' : m.chi && m.chi !== me ? `Tocca a ${nome(m.chi)}` : 'Guarda la TV'}</div>`;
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
  cfg: { quotaMin: 50, quotaMax: 200, invito: 0, rilancio: true },
  opzioni: [
    { k: 'quotaMin', t: 'Quota minima', val: [10, 20, 50, 100], f: euro },
    { k: 'quotaMax', t: 'Quota massima', val: [50, 100, 200, 300, 400, 500], f: euro },
    { k: 'invito', t: 'Invito a inizio mano', val: [0, 10, 20, 50, 100], f: (v) => (v ? euro(v) : 'nessuno') },
    { k: 'rilancio', t: 'Rilancio', val: [false, true], f: (v) => (v ? 'uno per giro' : 'no') },
  ],
  regole: ['Due carte: una la tieni coperta. Poi tre giri di <b>puntata e carta</b>, fino a cinque.', 'La carta offerta la tieni, o ne chiedi un\'altra che devi tenere: la scartata passa a chi segue.',
    'Alla fine un cambio a pagamento, l\'ultima puntata e la dichiarazione: <b>minimo o massimo</b>.', 'Asso 1 o 11, figure 0 o 10, jolly 0 o 12. Minimo e massimo si dividono il piatto.'],
  prepara, mano, tv, evento, tel,
};
