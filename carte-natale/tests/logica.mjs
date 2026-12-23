// Migliaia di mani giocate dai finti, senza schermo: controlla soldi, vite, carte doppie e ripresa.
globalThis.location = { search: '?veloce=100000' };
const mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
globalThis.dispatchEvent = () => {}; globalThis.Event = class {}; globalThis.speechSynthesis = undefined;
globalThis.window = globalThis;
const vero = setTimeout; globalThis.setTimeout = (f, ms, ...a) => vero(f, 0, ...a);
const veroI = setInterval; globalThis.setInterval = (f) => veroI(f, 1);
const { Mazziere } = await import('../js/mazziere.js');
const { punti, valori, quote, rilanci } = await import('../js/giochi/minmax.js');
const { pareggia } = await import('../js/dati.js');
const ok = (c, t) => { if (!c) { console.error('ERRORE', t); process.exit(1); } };
ok(punti(['j1a', 'c1a', 'p13b', 'q5a', 'f10a'], 'min') === 16 && punti(['j1a', 'c1a', 'p13b', 'q5a', 'f10a'], 'max') === 48, 'valori');
ok(valori('j2b').join() === '0,12', 'jolly'); ok(rilanci(100, { quotaMin: 50 }).join() === '150,200', 'rilanci'); ok(rilanci(50, { quotaMin: 50 }).join() === '100', 'r2'); ok(quote({ quotaMin: 10, quotaMax: 200 }).length <= 8, 'quote');
const db = {}; const rete = { uid: 'tv', get: async (p) => db[p] ?? null, set: async (p, v) => { db[p] = v; }, remove: async () => {}, onFigli() {} };
let ev = {}, errs = [];
const vista = { aggiorna(S) {
  const somma = Object.values(S.conti).reduce((a, b) => a + b, 0) + S.piatto; if (somma !== 0) errs.push('soldi ' + somma);
  const m = S.m; if (m?.mani && S.gioco === 'minmax') { const c = Object.entries(m.mani).flatMap(([u, h]) => m.fuori.includes(u) ? [] : (h.prime || [h.coperta, ...h.scoperte])); if (new Set(c).size !== c.length) errs.push('carte doppie'); if (m.fase === 'esito' && !m.esito.solo) for (const u of m.fila) if (!m.fuori.includes(u) && m.mani[u].scoperte.length !== 4) errs.push('non 5 carte'); if (JSON.stringify(S).length > 30000) errs.push('stato grande'); }
  if (m?.carte) { const c = Object.values(m.carte); if (new Set(c).size !== c.length) errs.push('doppie salta'); } }, mazziere() {}, evento(e) { ev[e.tipo] = (ev[e.tipo] || 0) + 1; } };
const dormi = (ms) => new Promise((r) => vero(r, ms));
{ // finti: i conti veri tornano, l'ospite vero prende il posto di un finto
  const z = new Mazziere(rete, vista); await z.nuovaStanza(); z.di = async () => {}; z.nuovoGiocatore('a', { nome: 'A' }); z.nuovoGiocatore('b', { nome: 'B' }); z.S.conti.a = 300; z.S.conti.b = -300;
  z.impostaFinti(20); ok(Object.keys(z.S.giocatori).length === 16, 'pieno'); z.S.conti.a = 0; z.S.conti.bot1 = 100; z.S.conti.b = -100;
  z.nuovoGiocatore('c', { nome: 'C' }); ok(z.S.giocatori.c && z.finti().length === 13, 'posto'); z.togli('bot2'); ok(z.finti().length === 12, 'togli'); z.impostaFinti(13); ok(z.finti().length === 13, 'riaggiungi');
  z.impostaFinti(0); ok(z.S.conti.a === 300 && z.S.conti.b === -300 && z.S.conti.c === 0 && !z.S.contiVeri, 'conti veri'); console.log('finti ok'); }
{ // Las Vegas: punteggi, soldi e regola delle carte uguali su molte mani
  const L = await import('../js/giochi/lasvegas.js');
  ok(L.punti(['d1a', 'c8a', 's3a']) === 14 && L.punti(['d1a', 'c1a', 's3a']) === 25 && L.punti(['d1a', 'c1a', 's1a']) === 33 && L.punti(['d10a', 'c9a']) === 20, 'punti lv');
  const conta = { vegas: 0, solo: 0, diviso: 0 };
  for (const n of [2, 4, 6, 10, 13]) {
    const z = new Mazziere(rete, vista); await z.nuovaStanza(); z.impostaFinti(n); z.S.gioco = 'lasvegas'; let visto = 0, mano = 0; z.attendi = async () => { z.controlla(); await dormi(0); };
    z.di = async (t) => { const m = z.S.m, E = m?.esito; if (E && m.nMano !== mano) { mano = m.nMano; visto++; conta[E.vegas ? 'vegas' : E.solo ? 'solo' : 'diviso']++;
      ok(Object.values(E.quote).reduce((a, b) => a + b, 0) === E.tot, 'quote lv'); const u = m.centro.filter(Boolean).map(L.val); ok(new Set(u).size === u.length, 'centro doppio');
      const tutte = [...Object.values(m.mani).flat().map((x) => x.c), ...m.centro.filter(Boolean)]; ok(new Set(tutte).size === tutte.length, 'doppie lv');
      for (const p of m.fila) if (!m.fuori.includes(p)) for (const x of m.mani[p]) ok(x.via === u.includes(L.val(x.c)), 'scarto sbagliato'); } };
    z.inizia(); const t = Date.now(); while (Date.now() - t < 2500 && !errs.length) await dormi(20); z.interrompi(); while (z.inCorso) await dormi(2);
    ok(!errs.length, errs[0]); ok(!globalThis.__errore, globalThis.__errore); ok(visto > 3, 'poche mani ' + visto); }
  console.log('lasvegas ok', JSON.stringify(conta));
}
{ // Perlina: graduatoria, piatto che resta e rientri
  const { combina: K } = await import('../js/giochi/perlina.js'), T = ['d10a', 'c7a', 'b5a'];
  const cat = (k, d) => K(k, T, d).cat;
  ok(cat(['c10a', 'd7a', 's5a']) === 5 && cat(['c4a', 'd4a', 's4a']) === 4 && cat(['c3a', 'c5a', 'c4a']) === 3 && cat(['c6a', 'd6a', 's10a']) === 2 && cat(['c6a', 'd5a', 's10a']) === 1 && cat(['c1a', 'd5a', 's10a']) === 0, 'graduatoria');
  ok(cat(['c8a', 's8a', 'c2a'], true) === 2 && cat(['c8a', 's8a', 'c2a']) === 0 && K(['c10a', 'd6a', 's6a'], T).forza === 21, 'figure');
  const conta = { solo: 0, vince: 0, pari: 0, nessuno: 0, riporto: 0 };
  for (const n of [2, 3, 6, 9, 14]) {
    const z = new Mazziere(rete, vista); await z.nuovaStanza(); z.impostaFinti(n); z.S.gioco = 'perlina'; if (n === 6) z.S.cfg.perlina.figure = 'dieci'; let mano = 0, visto = 0; z.attendi = async () => { z.controlla(); await dormi(0); };
    z.di = async () => { const m = z.S.m, E = m?.esito; if (E && m.nMano !== mano) { mano = m.nMano; visto++; conta[E.solo ? 'solo' : E.cat ? 'vince' : E.pari ? 'pari' : 'nessuno']++; if (m.riporto) conta.riporto++;
      ok(!m.porta || z.S.piatto === E.tot, 'piatto che resta'); for (const u of m.fila) if (!m.fuori.includes(u)) ok(m.mani[u].length === 3, 'tre carte');
      const tutte = [...m.fila.filter((u) => !m.fuori.includes(u)).flatMap((u) => m.mani[u]), ...m.centro]; ok(new Set(tutte).size === tutte.length, 'doppie perlina'); } };
    z.inizia(); const t = Date.now(); while (Date.now() - t < 2500 && !errs.length) await dormi(20); z.interrompi(); while (z.inCorso) await dormi(2);
    ok(!errs.length, errs[0]); ok(!globalThis.__errore, globalThis.__errore); ok(visto > 3, 'poche mani ' + visto); ok(!z.S.piatto && Object.values(z.S.conti).reduce((a, b) => a + b, 0) === 0, 'rimborso'); }
  console.log('perlina ok', JSON.stringify(conta));
}
for (const n of [2, 3, 7, 12, 16]) for (const g of ['salta', 'minmax']) {
  const z = new Mazziere(rete, vista); await z.nuovaStanza(); z.impostaFinti(n); z.S.gioco = g; if (n === 7) z.S.cfg.minmax.quotaMin = 10; z.S.cfg.minmax.dichiara = n % 2 ? 'giro' : 'segreta';
  z.attendi = async () => { z.controlla(); await dormi(0); }; z.di = async () => {};
  const N = g === 'salta' ? 25 : 1;
  for (let i = 0; i < N; i++) { z.inizia(); if (g === 'minmax') { const t = Date.now(); while (Date.now() - t < 5000 && !errs.length) await dormi(20); const k = z.S.m?.nMano; 
      // ripresa a metà mano: stessa foto e stesse mosse devono ridare le stesse carte
      let tent = 0; while (!(z.S.m?.fase === 'cambio' && z.S.chiedi) && tent++ < 20000) await dormi(1);
      const f = JSON.parse(mem.cdn_partita), prima = JSON.stringify([z.S.m.mani, z.S.conti, z.S.piatto]); z.S.pausa = true; const quanti = f.log.length;
      const y = new Mazziere(rete, vista); y.di = async () => {}; y.attendi = z.attendi; const dm = y.domanda.bind(y); let c = 0, dopo; y.domanda = async (...a) => { if (c++ === quanti) { dopo = JSON.stringify([y.S.m.mani, y.S.conti, y.S.piatto]); y.stop = true; } return dm(...a); };
      ok(await y.riprendi(f), 'ripresa'); for (let w = 0; w < 300 && !dopo; w++) await dormi(10); ok(dopo === prima, 'ripresa diversa\n' + dopo + '\n' + prima); console.log('  mani', k, 'ripresa ok dopo', quanti, 'mosse');
      z.S.pausa = false; z.interrompi(); }
    while (z.inCorso) await dormi(2); if (g === 'salta') ok(!z.S.piatto, 'piatto'); }
  ok(!errs.length, errs[0]); ok(!globalThis.__errore, globalThis.__errore); 
  const pg = pareggia(z.S.conti), s = { ...z.S.conti }; for (const x of pg) { s[x.da] += x.v; s[x.a] -= x.v; } ok(Object.values(s).every((v) => !v), 'pareggia');
  console.log(g, n, 'ok');
}
console.log(ev); process.exit(0);
