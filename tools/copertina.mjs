// Disegna la copertina per la ludoteca (e l'icona) con le copertine vere dei giochi. Uso: node tools/copertina.mjs (serve playwright e sharp)
import { chromium } from 'playwright'; import fs from 'fs'; import sharp from 'sharp';
const R = new URL('../', import.meta.url).pathname, d = (f, t = 'image/webp') => `data:${t};base64,${fs.readFileSync(R + f).toString('base64')}`;
const COP = ['carte-natale/img/cop_perlina.webp', 'carte-natale/img/cop_trentuno.webp', 'carte-natale/img/cop_lasvegas.webp', 'carte-natale/img/cop_bestia.webp', 'scarabocchio/img/copertina.webp', 'img/cop_febbre.webp', 'mercante/img/locandina.webp', 'carte-natale/img/cop_salta.webp', 'carte-natale/img/cop_tombola.webp', 'carte-natale/img/cop_minmax.webp', 'carte-natale/img/cop_roulette.webp', 'carte-natale/img/cop_sette.webp'];
const ff = (n, f) => `@font-face{font-family:${n};src:url(${d(`font/${f}.woff2`, 'font/woff2')});font-weight:200 1000}`;
const ventaglio = COP.map((c, i) => { const k = i - (COP.length - 1) / 2; return `<img src="${d(c)}" style="position:absolute;left:475px;top:398px;width:250px;height:350px;object-fit:cover;object-position:50% 0;border-radius:15px;border:5px solid #fff6e0;box-shadow:0 10px 24px #000b;transform-origin:50% 760px;transform:rotate(${k * 8.3}deg);z-index:${9 - Math.floor(Math.abs(k))}">`; }).join('');
const neve = Array.from({ length: 90 }, (_, i) => { const r = 4 + (i * 7) % 9; return `<i style="position:absolute;left:${(i * 137.5) % 1200}px;top:${(i * 311.7) % 1200}px;width:${r}px;height:${r}px;border-radius:50%;background:#fff;opacity:${0.3 + (i % 5) / 8}"></i>`; }).join('');
const luci = `<svg style="position:absolute;left:0;top:0" width="1200" height="120"><path d="M0 8 Q100 86 200 24 T400 24 T600 24 T800 24 T1000 24 T1200 8" fill="none" stroke="#06121f" stroke-width="6"/>${Array.from({ length: 21 }, (_, i) => { const x = 20 + i * 58; return `<ellipse cx="${x}" cy="${46 + 20 * Math.sin((x / 200) * Math.PI)}" rx="13" ry="19" fill="hsl(${i * 67} 90% 60%)" style="filter:drop-shadow(0 0 11px hsl(${i * 67} 90% 60%))"/>`; }).join('')}</svg>`;
const scena = (icona) => `<style>${ff('Rye', 'Rye')}${ff('Nunito', 'Nunito')}*{box-sizing:border-box}body{margin:0}</style><div style="position:relative;width:1200px;height:1200px;overflow:hidden;background:radial-gradient(circle at 50% 64%,#ffd97a 0,#d98b3a55 22%,#0000 46%),linear-gradient(#0b1f3f,#1d4877 62%,#4f82ae)">
  <svg style="position:absolute;left:0;bottom:0" width="1200" height="420"><path d="M0 160 Q240 40 560 130 T1200 90 V420 H0Z" fill="#6d95bb"/><path d="M0 250 Q330 150 720 240 T1200 200 V420 H0Z" fill="#f7fbff"/></svg>${neve}
  ${icona ? `<img src="${d('avatar/occhiolino.webp')}" style="position:absolute;left:-130px;top:60px;width:1460px;filter:drop-shadow(0 16px 20px #0009)">` : `${ventaglio}
  <img src="${d('avatar/festeggia.webp')}" style="position:absolute;left:300px;top:618px;width:600px;z-index:12;filter:drop-shadow(0 16px 18px #000b)">
  <div style="position:absolute;left:0;right:0;top:92px;text-align:center;z-index:14;font:150px/.95 Rye;color:#f6cf63;-webkit-text-stroke:20px #5a0d14;paint-order:stroke fill;filter:drop-shadow(0 9px 0 #3a060b) drop-shadow(0 14px 16px #000a)">Giochi<br>di Natale</div>
  <div style="position:absolute;left:50%;bottom:52px;transform:translateX(-50%);z-index:15;white-space:nowrap;background:#8e1420;border:6px solid #f2c14e;border-radius:99px;padding:14px 42px;font:900 44px Nunito;color:#fff6e0;box-shadow:0 10px 20px #0009">Dodici giochi, una TV, tanti telefoni</div>`}
  ${luci}<div style="position:absolute;inset:14px;border:9px solid #f2c14e;border-radius:34px;z-index:20;${icona ? 'display:none' : ''}"></div></div>`;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 1200 } });
for (const [ic, f, l] of [[false, 'ludoteca/copertina.webp', 600], [true, 'img/icona.png', 512]]) {
  await p.setContent(scena(ic)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  const s = sharp(await p.screenshot()).resize(l, l); await (f.endsWith('png') ? s.png() : s.webp({ quality: 90 })).toFile(R + f);
}
await b.close(); console.log('copertina e icona fatte');
