// Partita completa: TV + 3 telefoni + giocatori finti (rete locale nello stesso browser).
// Uso: python3 -m http.server 8766 &  poi  node tests/prova.mjs cartella_screenshot   (BOT=7 PASSI=4 LARGO=1920)
import { chromium } from 'playwright';
const OUT = process.argv[2] || 'shots', BOT = process.env.BOT ?? 7, W = Number(process.env.LARGO || 1920), H = Number(process.env.ALTO || 1080);
const err = [], B = process.env.BASE || 'http://localhost:8766/scarabocchio/';
const br = await chromium.launch(), ctx = await br.newContext();
const tv = await ctx.newPage(); await tv.setViewportSize({ width: W, height: H });
const spia = (p, n) => { p.on('pageerror', (e) => err.push(n + ': ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) err.push(n + ' ' + m.text()); }); };
spia(tv, 'TV');
await tv.goto(B + `?tv&rete=locale&bot=${BOT}&veloce=4`); await tv.click('#nuova'); await tv.waitForSelector('#via');
const cod = await tv.evaluate(() => partita.S.codice), tel = [];
const mis = [{ width: 390, height: 664 }, { width: 375, height: 553 }, { width: 412, height: 800 }];
for (const [i, n] of ['Stefano', 'Francesca', 'Nonno Beppe'].entries()) {
  const t = await ctx.newPage(); spia(t, n); await t.setViewportSize(mis[i]); await t.goto(B + `?s=${cod}&rete=locale`); await t.fill('#nome', n); await t.click('#ok'); tel.push(t);
}
await tv.waitForTimeout(700);
if (process.env.PASSI) await tv.click(`[data-k=passi][data-v="${process.env.PASSI}"]`);
await tv.screenshot({ path: `${OUT}/01_sala.png` }); await tel[0].screenshot({ path: `${OUT}/t_attesa.png` });
await tv.click('#via');
const foto = new Set(), scatta = async (p, n) => { if (!foto.has(n)) { foto.add(n); await p.screenshot({ path: `${OUT}/${n}.png` }); } };
const t0 = Date.now(); let S, ricaricato = false;
while (Date.now() - t0 < 420000) {
  S = await tv.evaluate(() => partita.S);
  if (S.fase === 'fine') break;
  if (S.fase === 'lavoro') await scatta(tv, '02_' + S.tipo);
  if (S.fase === 'svela' && await tv.$('.palco .disegno') && await tv.$('.striscia .pagina:nth-child(2)')) { await scatta(tv, '03_svela'); }
  if (S.fase === 'voto') { await tv.waitForTimeout(100); await scatta(tv, '04_voto'); }
  if (await tv.$('.vince')) await scatta(tv, '05_cuori');
  for (const [i, t] of tel.entries()) {
    if (await t.$('.scelta[data-i]:not(.voto)')) { await scatta(t, 't' + i + '_scelta'); await t.click('.scelta', { timeout: 800 }).catch(() => {}); }
    const c = await t.$('#tela');
    if (c) {
      const b = await c.boundingBox(); if (!b) continue;
      const linea = async (...p) => { await t.mouse.move(b.x + p[0] * b.width, b.y + p[1] * b.height); await t.mouse.down(); for (let k = 2; k < p.length; k += 2) await t.mouse.move(b.x + p[k] * b.width, b.y + p[k + 1] * b.height, { steps: 5 }); await t.mouse.up(); };
      await linea(.2, .8, .5, .2, .8, .8, .2, .8); await t.click('[data-c="2"]', { timeout: 500 }).catch(() => {}); await t.click('[data-s="2"]', { timeout: 500 }).catch(() => {}); await linea(.3, .5, .7, .5);
      if (i === 1 && !ricaricato) { ricaricato = true; await t.reload(); await t.waitForSelector('#tela', { timeout: 5000 }); console.log('dopo ricarica tratti:', await t.evaluate(() => telefono.tela.tratti.length)); }
      await t.waitForTimeout(80); await scatta(t, 't' + i + '_disegno');
      const fuori = await t.evaluate(() => document.documentElement.scrollHeight - innerHeight); if (fuori > 1) err.push(`telefono ${i} scorre di ${fuori}px`);
      if (!(i === 2 && S.passo === 2)) await t.click('#fatto', { timeout: 500 }).catch(() => {}); // il nonno lascia scadere il tempo
    }
    if (await t.$('#cosa')) { await t.fill('#cosa', 'Una cosa mai vista ' + i, { timeout: 500 }).catch(() => {}); await scatta(t, 't' + i + '_indovina'); await t.click('#fatto', { timeout: 500 }).catch(() => {}); }
    if (await t.$('.voto') && !(await t.$('.voto.su'))) { await t.click('.voto:not([disabled])', { timeout: 500 }).catch(() => {}); await scatta(t, 't' + i + '_voto'); }
  }
  await tv.waitForTimeout(120);
}
await tv.waitForTimeout(900); await tv.screenshot({ path: `${OUT}/06_fine.png` }); await tel[0].screenshot({ path: `${OUT}/t_fine.png` });
const R = await tv.evaluate(() => ({ fase: partita.S.fase, passi: partita.S.passi, punti: partita.S.punti, libri: partita.libri.map((L) => ({ autori: L.pagine.map((p) => p.uid), voti: Object.values(L.cuori || {}).reduce((a, b) => a + b, 0), vuoti: L.pagine.filter((p) => p.tipo === 'disegno' && !p.dis).length })) }));
if (R.fase !== 'fine') err.push('partita non finita: ' + R.fase);
for (const L of R.libri) { const a = L.autori.slice(1); if (new Set(a).size !== a.length || a.length !== R.passi) err.push('passaggi sbagliati ' + a); }
if (Object.values(R.punti).reduce((a, b) => a + b, 0) !== R.libri.reduce((a, l) => a + l.voti, 0)) err.push('voti che non tornano');
console.log(R.fase, 'passi', R.passi, 'libri', R.libri.length, 'fogli vuoti', R.libri.reduce((a, l) => a + l.vuoti, 0), Math.round((Date.now() - t0) / 1000) + 's');
await tv.click('#altro'); await tv.waitForTimeout(400); console.log('secondo giro', await tv.evaluate(() => partita.S.fase + partita.S.giro));
// la TV ricarica a metà giro: si riprende
await tv.reload(); await tv.click('#riprendi'); await tv.waitForTimeout(500); console.log('ripresa', await tv.evaluate(() => partita.S.fase + partita.S.giro + ' ' + partita.libri.length));
console.log('errori', err); await br.close(); process.exit(err.length ? 1 : 0);
