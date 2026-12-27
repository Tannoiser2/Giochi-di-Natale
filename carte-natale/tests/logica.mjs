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
{ // Tombola: cartelle, premi, bugie, arrivi in corsa, chi salta il gioco
  const { cartella, meglio, ridotta } = await import('../js/giochi/tombola.js'), { generatore } = await import('../js/dati.js'), R = generatore(7);
  for (let i = 0; i < 3000; i++) { const c = cartella(R), t = c.flat(), col = t.map((n) => Math.min(8, Math.floor(n / 10))); ok(c.every((r) => r.length === 5 && new Set(r.map((n) => Math.min(8, Math.floor(n / 10)))).size === 5) && new Set(t).size === 15 && t.every((n) => n > 0 && n < 91) && new Set(col).size === 9 && [0, 1, 2, 3, 4, 5, 6, 7, 8].every((k) => { const v = c.map((r) => r.find((n) => Math.min(8, Math.floor(n / 10)) === k)).filter(Boolean); return v.length < 4 && v.every((x, j) => !j || x > v[j - 1]); }), 'cartella ' + JSON.stringify(c)); }
  ok(meglio([[[1, 2, 3, 4, 5], [6], [7]]], [1, 2, 7])[0] === 2 && meglio([[[1, 2], [6], [7]]], [1, 2, 7], true)[0] === 3 && ridotta({ premio: 2 }, 100) === 75, 'meglio');
  const conta = { partite: 0, numeri: 0, bugie: 0, dubbi: 0, veri: 0, tardi: 0, nessuno: 0 };
  for (const [n, bugie, segna, quota, gira] of [[5, false, false, 50, true], [9, true, true, 50, true], [2, false, false, 50], [6, false, true, 5], [14, false, false, 20], [2, true, false, 50], [7, true, true, 10], [14, true, false, 100]]) {
    const z = new Mazziere(rete, vista); await z.nuovaStanza(); z.impostaFinti(n); z.S.gioco = 'tombola'; Object.assign(z.S.cfg.tombola, { bugie, segna, quota, gira: !!gira, passo: 900 }); let mani = 0;
    z.attendi = async () => { z.controlla(); const S = z.S; ok(Object.values(S.conti).reduce((a, b) => a + b, 0) + S.piatto === 0, 'soldi tombola'); ok(Object.values(S.versato).reduce((a, b) => a + b, 0) === S.piatto, 'versato tombola'); if (S.m?.giro && S.m.usciti.length && S.m.fase === 'gioca') { const k = Object.values(S.m.cart).map((x) => JSON.stringify(x)); ok(new Set(k).size === k.length, 'cartelle doppie'); if (S.m.gira?.q === S.m.usciti.length && globalThis.__g !== S.m.id + '_' + S.m.gira.q) globalThis.__g = S.m.id + '_' + S.m.gira.q; } await dormi(0); };
    const d0 = z.domanda.bind(z); z.domanda = async (u, t, d, o) => { if (['dubito', 'anche'].includes(t)) o.durata = 1e6; const r = await d0(u, t, d, o); if (t === 'estratto' && u.includes('tardi') && !z.S.m.fila.includes('tardi') && z.S.m.usciti.length > 20) r.tardi = { entra: 2 }; return r; };
    z.di = async (t) => { const m = z.S.m; if (t === 'tmVia') { if (mani === 1) z.nuovoGiocatore('tardi', { nome: 'Tardi', bot: true }); } if (t === 'tmTardi') conta.tardi++; if (t === 'tmDubita') conta.dubbi++; if (t === 'tmEraVero') conta.veri++; if (t === 'tmNessuno') conta.nessuno++; if (t === 'tmTombola') { conta.numeri += m.usciti.length; conta.partite++; ok(z.S.piatto === 0 && m.premi.every((p) => p.uids.length), 'premi'); } if (t === 'tmBugie') conta.bugie += m.bugie.length; if (t.startsWith('tmInizio') && ++mani > 3) z.interrompi(); };
    z.inizia(); const t = Date.now(); while (z.inCorso && Date.now() - t < 25000) await dormi(2); ok(!z.inCorso, 'tombola non finisce ' + n); ok(!globalThis.__errore, globalThis.__errore); ok(Object.values(z.S.conti).reduce((a, b) => a + b, 0) === 0 && !z.S.piatto, 'fine tombola'); }
  ok(conta.dubbi > conta.veri && conta.veri > 0 && conta.tardi, 'dubbi mai provati'); console.log('tombola ok', JSON.stringify(conta));
  // interrotta a metà, con premi già pagati: tutto torna come prima
  for (let k = 0; k < 4; k++) { const z = new Mazziere(rete, vista); await z.nuovaStanza(); z.impostaFinti(5); z.S.gioco = 'tombola'; Object.assign(z.S.cfg.tombola, { segna: true, bugie: false, passo: 100 }); z.attendi = async () => { z.controlla(); await dormi(0); }; z.di = async () => { if (z.S.m?.premio > k) z.stop = true; }; z.inizia(); while (z.inCorso) await dormi(2); ok(Object.values(z.S.conti).every((x) => x === 0), 'annullata ' + Object.values(z.S.conti)); }
  // salta e trentuno: chi arriva dopo entra alla mano seguente; chi non vuole giocare resta fuori solo da quel gioco
  for (const g of ['salta', 'trentuno']) { const z = new Mazziere(rete, vista); await z.nuovaStanza(); z.impostaFinti(4); z.S.gioco = g; z.riposo('bot2', true); ok(!z.presenti().includes('bot2'), 'riposo'); let e = 0, k = 0; z.attendi = async () => { z.controlla(); await dormi(0); }; z.di = async (t) => { if (t === 'entraTardi') e++; if (!k++) z.nuovoGiocatore('dopo', { nome: 'Dopo', bot: true }); if (z.S.m?.ordine) ok(!z.S.m.ordine.includes('bot2'), 'escluso'); };
    z.inizia(); while (z.inCorso) await dormi(2); ok(!globalThis.__errore, globalThis.__errore); ok(e === 1 && Object.values(z.S.conti).reduce((a, b) => a + b, 0) === 0 && z.S.conti.dopo !== 0, `arrivo ${g} ${e} ${JSON.stringify(z.S.conti)}`); z.scegliGioco('bestia'); ok(z.presenti().includes('bot2'), 'rientra'); }
  console.log('arrivi ed esclusi ok'); if (process.argv[2] === 'tombola') process.exit(0);
}
{ // Trentuno: punteggi, giro dopo la bussata, vite e soldi
  const { punti: P } = await import('../js/giochi/trentuno.js');
  ok(P(['d1a', 'd10a', 'd8a']) === 31 && P(['d1a', 'c10a', 'c9a']) === 20 && P(['d7a', 'd2a', 's6a']) === 9 && P(['d1a', 'c5a', 's4a']) === 11, 'punti 31');
  const conta = { mani: 0, trentuno: 0, bussate: 0, bussaPerde: 0 };
  for (const n of [2, 4, 7, 10, 16]) for (let r = 0; r < 4; r++) {
    const z = new Mazziere(rete, vista); await z.nuovaStanza(); z.impostaFinti(n); z.S.gioco = 'trentuno'; Object.assign(z.S.cfg.trentuno, { bussaPerde: 1 + (r % 2), primo: r === 3, soglia: [0, 21, 25, 0][r] }); z.attendi = async () => { z.controlla(); await dormi(0); };
    let dopo = null; const ch0 = z.chiedi.bind(z);
    z.chiedi = (u, t, ...a) => { const m = z.S.m; if (t === 'tira') { const p = P(m.mani[u]), cf = z.S.cfg.trentuno; ok(!a[0].puo || (p >= cf.soglia && (cf.primo || !m.primo)), 'bussata non permessa'); ok(cf.primo || !(m.detto[u] === '' && !Object.values(m.detto).some(Boolean)) || !a[0].puo, 'bussata al primo turno'); ok(u !== m.bussa, 'chi ha bussato non gioca'); if (m.bussa) { dopo ||= []; ok(!dopo.includes(u), 'un solo turno dopo la bussata'); dopo.push(u); } } return ch0(u, t, ...a); };
    z.di = async (t) => { const m = z.S.m; if (t === 'trSvela') { conta.mani++; conta.bussate++; ok((dopo || []).length === m.fila.length - 1, 'tutti gli altri dopo la bussata'); } if (t === 'trTrentuno') { conta.trentuno++; } if (t === 'trBussaPerde') conta.bussaPerde++; if (['trSvela', 'trTrentuno'].includes(t)) { dopo = null; const k = Object.values(m.mani).flat(); ok(new Set(k).size === k.length && Object.values(m.mani).every((h) => h.length === 3), 'carte 31'); } };
    z.inizia(); const t = Date.now(); while (z.inCorso && Date.now() - t < 9000) await dormi(2); ok(!z.inCorso, '31 non finisce'); ok(!errs.length, errs[0]); ok(!globalThis.__errore, globalThis.__errore);
    const c = Object.values(z.S.conti); ok(c.reduce((a, b) => a + b, 0) === 0 && c.filter((x) => x > 0).length === 1 && !z.S.piatto, 'soldi 31 ' + c); }
  console.log('trentuno ok', JSON.stringify(conta));
}
{ // Bestia: obblighi, prese e soldi
  const { lecite: L, prende: Pr } = await import('../js/giochi/bestia.js'), eq = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t);
  ok(Pr(['c7a', 'c1a', 's1a'], 'd') === 1 && Pr(['c1a', 'd2a', 'd4a'], 'd') === 2 && Pr(['c3a', 'c10a', 'c3b'], 'd') === 0, 'chi prende');
  eq(L(['c2a', 'c1a', 'd1a'], ['c7a'], 'd'), ['c1a'], 'supera'); eq(L(['c2a', 'c1a', 'd1a'], ['c7a', 'd2a'], 'd'), ['c2a', 'c1a'], 'già tagliato'); eq(L(['s2a', 'd4a', 'd1a'], ['c7a', 'd7a'], 'd'), ['d1a'], 'taglia sopra'); eq(L(['s2a', 'd4a'], ['c7a', 'd7a'], 'd'), ['s2a', 'd4a'], 'non può'); eq(L(['s2a', 'd4a'], ['c7a'], 'd'), ['d4a'], 'taglia'); eq(L(['d2a', 'c1a'], ['d7a'], 'd'), ['d2a'], 'risponde');
  const conta = { mani: 0, bestie: 0, soli: 0, piattoMax: 0 };
  for (const [n, carte, cambio, tetto] of [[2, 3, true, 500], [5, 3, true, 0], [9, 3, true, 500], [6, 5, true, 500], [7, 5, false, 300], [16, 5, true, 500], [16, 3, true, 500]]) {
    const z = new Mazziere(rete, vista); await z.nuovaStanza(); z.impostaFinti(n); z.S.gioco = 'bestia'; Object.assign(z.S.cfg.bestia, { carte, cambio, tetto }); let mani = 0;
    z.attendi = async () => { z.controlla(); const S = z.S; ok(Object.values(S.conti).reduce((a, b) => a + b, 0) + S.piatto === 0, 'soldi bestia'); const m = S.m; if (m?.mani) { const k = [...Object.entries(m.mani).filter(([u]) => !m.fuori.includes(u)).flatMap(([, h]) => h), ...m.tavolo.map((x) => x.c), ...(m.br ? [m.br] : [])]; ok(new Set(k).size === k.length && !k.includes(undefined), 'carte bestia ' + k); } await dormi(0); };
    z.di = async (t) => { const m = z.S.m; if (t === 'bsSolo') conta.soli++; if (t.startsWith('bsBestia')) conta.bestie += m.bestie.length; if (['bsDivide', 'bsCappotto'].includes(t)) ok(Object.values(m.prese).reduce((a, b) => a + b, 0) === carte && Object.values(m.esito.quote).reduce((a, b) => a + b, 0) === m.esito.tot, 'prese'); conta.piattoMax = Math.max(conta.piattoMax, z.S.piatto); if (t === 'bsInizio' || t === 'bsAvanzo') { conta.mani++; if (++mani > 25) z.interrompi(); } };
    z.inizia(); const t = Date.now(); while (z.inCorso && Date.now() - t < 15000) await dormi(2); ok(!z.inCorso, 'bestia non finisce'); ok(!globalThis.__errore, globalThis.__errore); ok(Object.values(z.S.conti).reduce((a, b) => a + b, 0) === 0, 'fine bestia'); }
  console.log('bestia ok', JSON.stringify(conta));
}
{ // Sette e mezzo
  const { punti: P } = await import('../js/giochi/sette.js');
  ok(P(['d10a']) === 7 && P(['d10a', 'c8a']) === 7.5 && P(['d10a', 'c7a']) === 7.5 && P(['d10a', 'c3a']) === 7 && P(['d10a', 'c3a', 's9a']) === 7.5 && P(['c7a', 's8a']) === 7.5 && P(['c7a', 's1a']) === 8 && P(['c7a', 's9a', 'd10a']) === 8 && P(['d10a', 'd10b']) === 7.5, 'punti 7½ ' + P(['d10a']) + ' ' + P(['d10a', 'd10b']));
  const conta = { mani: 0, reali: 0, sballati: 0, bancoTutto: 0, passa: 0 };
  for (const n of [2, 4, 8, 9, 16]) {
    const z = new Mazziere(rete, vista); await z.nuovaStanza(); z.impostaFinti(n); z.S.gioco = 'sette'; z.S.cfg.sette.banco = n % 2 ? 'fermo' : 'giro'; let mani = 0;
    z.attendi = async () => { z.controlla(); ok(Object.values(z.S.conti).reduce((a, b) => a + b, 0) + z.S.piatto === 0, 'soldi 7½'); await dormi(0); };
    z.di = async (t) => { const m = z.S.m; if (t === 'smReale') conta.reali++; if (t === 'smSballa') conta.sballati++; if (t === 'smBancoTutto') conta.bancoTutto++; if (['smBancoTutto', 'smPagaTutti', 'smVincono'].includes(t)) { if (m.passa) conta.passa++; ok(z.S.piatto === 0 && Object.values(m.esito.quote).reduce((a, b) => a + b, 0) === 0, 'conti banco'); } if (t.startsWith('smBanco') && ['smBanco', 'smBancoVinto'].includes(t)) { conta.mani++; if (++mani > 25) z.interrompi(); } };
    z.inizia(); const t = Date.now(); while (z.inCorso && Date.now() - t < 15000) await dormi(2); ok(!z.inCorso, '7½ non finisce'); ok(!globalThis.__errore, globalThis.__errore); }
  console.log('sette e mezzo ok', JSON.stringify(conta));
}
{ // Roulette
  const { ritorno: T, RUOTA } = await import('../js/giochi/roulette.js');
  ok(new Set(RUOTA).size === 37 && T([['n17', 10]], 17) === 360 && T([['n17', 10]], 17, 300) === 310 && T([['n17', 10]], 16) === 0 && T([['rosso', 20], ['d1', 10], ['c1', 10]], 1) === 100 && T([['nero', 10], ['pari', 10], ['basso', 10], ['c3', 10]], 0) === 0 && T([['n0', 10]], 0) === 360 && T([['alto', 10]], 19) === 20 && T([['c3', 10]], 36) === 30 && T([['nero', 10]], 10) === 20 && T([['dispari', 10]], 0) === 0, 'pagamenti roulette');
  const conta = { giri: 0, pieni: 0, banchi: 0 };
  for (const n of [2, 3, 7, 16]) for (const banco of ['giro', 'fermo', 'tutti']) {
    const z = new Mazziere(rete, vista); await z.nuovaStanza(); z.impostaFinti(n); z.S.gioco = 'roulette'; Object.assign(z.S.cfg.roulette, { banco, fiche: [5, 10, 50][n % 3] }); let giri = 0, visti = new Set();
    z.attendi = async () => { z.controlla(); ok(Object.values(z.S.conti).reduce((a, b) => a + b, 0) + z.S.piatto === 0, 'soldi roulette'); await dormi(0); };
    z.di = async (t) => { const m = z.S.m; if (t === 'rlPieno') conta.pieni++; if (t.startsWith('rlBanco') && t !== 'rlBancoTutto' || t === 'rlAncora') { ok(z.S.piatto === 0, 'piatto roulette non vuoto'); visti.add(m.banco); conta.giri++; if (++giri > 40) { ok(visti.size === (banco === 'giro' ? n : 1), 'turni del banco'); z.stop = true; } } if (m.esito) ok(Object.values(m.esito.quote).reduce((a, b) => a + b, 0) === 0, 'esito roulette'); };
    z.inizia(); const t = Date.now(); while (z.inCorso && Date.now() - t < 20000) await dormi(2); ok(!z.inCorso, 'roulette non finisce'); ok(!globalThis.__errore, globalThis.__errore); }
  console.log('roulette ok', JSON.stringify(conta));
}
// ripresa a metà mano: stessa foto e stesse mosse devono ridare le stesse carte e gli stessi soldi
for (const [g, mosse] of [['trentuno', 9], ['bestia', 11], ['bestia', 5], ['sette', 8], ['roulette', 1], ['tombola', 12], ['tombola', 45], ['perlina', 5], ['lasvegas', 4]]) for (let prova = 0; prova < 5; prova++) {
  const z = new Mazziere(rete, vista); await z.nuovaStanza(); z.impostaFinti(5); z.S.gioco = g; z.attendi = async () => { z.controlla(); await dormi(0); }; z.di = async () => {};
  const stampa = (x) => JSON.stringify([x.S.m.mani, x.S.conti, x.S.piatto, x.S.m.tavolo, x.S.m.br, x.S.m.scarto, x.S.m.banco, x.S.m.cart, x.S.m.usciti, x.S.m.vinto, x.S.m.punte, x.S.m.storia]);
  let f, prima, d = z.domanda.bind(z);
  z.domanda = async (...a) => { const l = JSON.parse(mem.cdn_partita).log.length; if (!f && l >= mosse) { f = JSON.parse(mem.cdn_partita); prima = stampa(z); z.stop = true; } return d(...a); };
  z.inizia(); for (let w = 0; w < 4000 && z.inCorso; w++) await dormi(2); ok(f, 'nessuna foto ' + g);
  const y = new Mazziere(rete, vista); y.di = async () => {}; y.attendi = async () => { y.controlla(); await dormi(0); }; let c = 0, dopo; const dy = y.domanda.bind(y), quanti = f.log.length;
  y.domanda = async (...a) => { if (c++ === quanti) { dopo = stampa(y); y.stop = true; } return dy(...a); };
  ok(await y.riprendi(f), 'ripresa'); for (let w = 0; w < 1500 && !dopo; w++) await dormi(2); ok(dopo === prima, `ripresa ${g} diversa\n${dopo}\n${prima}`);
  while (y.inCorso) await dormi(2);
}
console.log('riprese ok');
if (process.argv[2] === 'breve') process.exit(0);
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
