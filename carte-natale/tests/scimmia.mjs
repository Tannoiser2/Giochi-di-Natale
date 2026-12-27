// Un telefono che preme a caso tutto quello che può, in tutti i giochi: nessuna mossa deve lasciare la partita ferma.
// node carte-natale/tests/scimmia.mjs [secondi] [gioco...]   (serve python3 -m http.server 8765 dalla radice)
import { chromium } from 'playwright';
const [sec = 60, ...soli] = process.argv.slice(2), GIOCHI = soli.length ? soli : ['salta', 'minmax', 'lasvegas', 'perlina', 'trentuno', 'bestia', 'sette', 'roulette', 'tombola'];
const b = await chromium.launch(); let male = 0;
async function prova(g) {
  const x = await b.newContext({ viewport: { width: 1180, height: 820 } }), tv = await x.newPage(), t = await x.newPage(), viste = {};
  const err = (q) => q.on('pageerror', (e) => { male++; console.log(g, 'ERRORE', e.message); }); err(tv); err(t);
  await tv.goto(`http://localhost:8765/carte-natale/?tv&rete=locale&apri=nuovo&bot=3&veloce=12&gioco=${g}`); await tv.waitForFunction(() => window.mazziere?.S?.giocatori && Object.keys(mazziere.S.giocatori).length >= 3);
  await t.goto(`http://localhost:8765/carte-natale/?rete=locale&s=${await tv.evaluate(() => mazziere.codice)}`);
  await t.fill('#nome', 'Scimmia'); await t.click('#entra'); await tv.waitForFunction(() => Object.keys(mazziere.S.giocatori).length === 4);
  await tv.evaluate((k) => { if (k === 'tombola') { mazziere.S.cfg.tombola.bugie = true; } }, g);
  const fine = Date.now() + sec * 1000; let ferma = null;
  while (Date.now() < fine) {
    if (await tv.evaluate(() => mazziere.S.fase !== 'gioco')) { await tv.evaluate(() => { const S = mazziere.S; for (const o in S.conti) S.conti[o] = 0; document.querySelector('.via')?.click(); }); await tv.waitForTimeout(300); continue; }
    const r = await t.evaluate(() => {
      const T = window.telefono, ch = T.S?.chiedi; if (!ch || !ch.uids.includes(T.me) || ch.fatti.includes(T.me) || T.inviata === ch.id) return null;
      const l = [...document.querySelectorAll('[data-r],[data-sel],[data-rl]')].filter((e) => !e.disabled); if (!l.length) return { id: ch.id, tipo: ch.tipo, vuoto: !ch.muto };
      const e = l[Math.floor(Math.random() * l.length)], v = e.dataset.r; e.click(); return { id: ch.id, tipo: ch.tipo, r: v, muto: ch.muto };
    });
    if (r?.r !== undefined) {
      const ok = await tv.waitForFunction(([id, me]) => { const c = mazziere.S.chiedi; return !c || c.id !== id || c.fatti.includes(me); }, [r.id, await t.evaluate(() => telefono.me)], { timeout: 3000 }).then(() => 1, () => 0);
      const k = `${r.tipo} ${r.r}`; viste[k] = (viste[k] || 0) + 1;
      if (!ok) { male++; console.log(g, 'FERMO: risposta non accettata', k); ferma = 1; break; }
    } else if (r?.vuoto) { if (ferma?.id === r.id && Date.now() - ferma.t > 4000) { male++; console.log(g, 'FERMO: nessun pulsante per', r.tipo); break; } if (ferma?.id !== r.id) ferma = { id: r.id, t: Date.now() }; }
    await t.waitForTimeout(25);
  }
  const s = await tv.evaluate(() => [mazziere.S.partite, window.__errore]); if (s[1]) { male++; console.log(g, s[1]); }
  console.log(g, Object.values(viste).reduce((a, c) => a + c, 0), 'risposte', JSON.stringify(viste).slice(0, 700)); await x.close();
}
for (let i = 0; i < GIOCHI.length; i += 2) await Promise.all(GIOCHI.slice(i, i + 2).map(prova));
await b.close(); console.log(male ? `${male} problemi` : 'scimmia ok'); process.exit(male ? 1 : 0);
