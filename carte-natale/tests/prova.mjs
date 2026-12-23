// TV + telefoni veri (schede dello stesso browser) + finti: gioca, fotografa, controlla errori e sbordi.
// python3 -m http.server 8765 &  node tests/prova.mjs cartella gioco finti
import { chromium } from 'playwright'; import fs from 'fs';
const [OUT = '/tmp/foto', GIOCO = 'salta', BOT = '8', MANI = '1', LARG = '390', ALT = '664'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const B = 'http://localhost:8765/carte-natale/', err = [], vel = process.env.VELOCE || 3;
const b = await chromium.launch(), ctx = await b.newContext();
const nuova = async (n, w, h) => { const p = await ctx.newPage(); await p.setViewportSize({ width: w, height: h }); p.on('pageerror', (e) => err.push(n + ': ' + e.message)); p.on('console', (m) => m.type() === 'error' && err.push(n + ' c: ' + m.text())); return p; };
const tv = await nuova('tv', 1920, 1080);
await tv.goto(B + `?tv&rete=locale&bot=${BOT}&veloce=${vel}`); await tv.click('#nuova'); await tv.waitForSelector('.sala.vis');
const cod = await tv.evaluate(() => mazziere.codice), tel = [];
for (const n of ['Stefano', 'Giada']) { const t = await nuova(n, +LARG, +ALT); await t.goto(B + `?s=${cod}&rete=locale`); await t.fill('#nome', n); await t.click('#entra'); tel.push(t); }
await tv.click(`[data-g="${GIOCO}"]`); await tv.waitForTimeout(700);
await tv.screenshot({ path: OUT + '/tv_sala.png' }); await tel[0].screenshot({ path: OUT + '/tel_sala.png' });
await tv.click('#via');
const viste = new Set(), t0 = Date.now(); let ric = false;
const sbordi = async (p, n) => { const s = await p.evaluate(() => { const o = [], H = innerHeight, W = innerWidth; for (const e of document.querySelectorAll('.tel *')) { const r = e.getBoundingClientRect(); if (r.width && (r.bottom > H + 1 || r.right > W + 1 || r.left < -1)) o.push(e.className + ' ' + Math.round(r.bottom)); } const k = document.querySelector('.carte'), i = [...document.querySelectorAll('.carte img')]; const a = k?.getBoundingClientRect(); for (const x of i) { const r = x.getBoundingClientRect(); if (r.top < a.top - 3 || r.bottom > a.bottom + 3) o.push('carta fuori'); if (r.height < 60) o.push('carta piccola ' + Math.round(r.height)); } return o.slice(0, 3); }); if (s.length) err.push(n + ' sbordo: ' + s.join('; ')); };
let sc = 0;
while (Date.now() - t0 < 100000) {
  const s = await tv.evaluate(() => ({ f: mazziere.S.fase, t: mazziere.S.chiedi?.tipo, u: mazziere.S.chiedi?.uids, n: mazziere.S.m?.nMano, m: mazziere.S.m?.fase, e: mazziere.S.ev.at(-1)?.tipo }));
  if (s.f === 'sala' && Date.now() - t0 > 3000) break;
  const k = GIOCO === 'salta' ? s.e : (s.m || '') + (s.t || '');
  if (k && !viste.has('tv' + k)) { viste.add('tv' + k); await tv.waitForTimeout(150); await tv.screenshot({ path: `${OUT}/tv_${k}.png` }); }
  for (const [i, t] of tel.entries()) {
    const tipo = await t.evaluate(() => { const c = telefono.S?.chiedi; return c && c.uids.includes(telefono.me) && !c.fatti.includes(telefono.me) && telefono.inviata !== c.id ? c.tipo : null; }).catch(() => null);
    if (!tipo) continue;
    if (!viste.has('t' + tipo)) { viste.add('t' + tipo); await t.waitForTimeout(600); await t.screenshot({ path: `${OUT}/tel_${tipo}.png` }); await sbordi(t, tipo); }
    if (tipo === 'pronto' && s.n >= +MANI) { await tv.screenshot({ path: OUT + '/tv_esito.png' }); await tv.click('#comandi button:has-text("Basta")'); break; }
    if (tipo === 'cambio' && i === 0) { await t.click('[data-sel="0"]'); await t.waitForTimeout(200); if (!viste.has('ts')) { viste.add('ts'); await t.screenshot({ path: `${OUT}/tel_cambio2.png` }); await sbordi(t, 'cambio2'); } await t.locator('#sotto .b.oro').first().click(); continue; }
    if (tipo === 'carta' && !ric && process.env.RICARICA) { ric = true; const pr = await tv.evaluate(() => JSON.stringify([mazziere.S.m.mani, mazziere.S.conti])); await tv.reload(); await tv.click('#riprendi'); await tv.waitForTimeout(1500); const d = await tv.evaluate(() => JSON.stringify([mazziere.S.m.mani, mazziere.S.conti])); console.log('ricarica', pr === d); if (pr !== d) err.push('ricarica diversa'); await tv.waitForFunction(() => mazziere.S.chiedi); continue; }
    const bt = t.locator('#carte button[data-r], #sotto button[data-r]:not(.scuro)'); const n = await bt.count(); if (n) await bt.nth(tipo === 'scambio' ? sc++ % n : 0).click({ timeout: 2000 }).catch((e) => err.push('clic ' + tipo + e.message.slice(0, 80)));
  }
  await tv.waitForTimeout(60);
}
await tv.waitForTimeout(500); await tv.screenshot({ path: OUT + '/tv_dopo.png' }); await tv.click('#comandi button:has-text("Conti")'); await tv.waitForTimeout(300); await tv.screenshot({ path: OUT + '/tv_conti.png' });
console.log([...viste].join(' '), Math.round((Date.now() - t0) / 1000) + 's', 'errori:', [...new Set(err)]);
await b.close();
