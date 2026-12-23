// Disegna le copertine dei giochi (800 x 1120) componendo avatar, carte e scritte. Uso: node tools/copertine.mjs [gioco]
// Le figure scontornate (cavallo.png, re.png) si preparano in /tmp.
import { chromium } from 'playwright'; import fs from 'fs'; import sharp from 'sharp';
const R = new URL('../', import.meta.url).pathname, b64 = (f) => fs.readFileSync(f).toString('base64');
const av = (p) => `data:image/webp;base64,${b64(`${R}../avatar/${p}.webp`)}`, nap = (c) => `data:image/webp;base64,${b64(`${R}mazzi/napoletane/${c}.webp`)}`, pok = (c) => `data:image/webp;base64,${b64(`${R}mazzi/poker/${c}.webp`)}`, png = (f) => `data:image/png;base64,${b64(`/tmp/${f}.png`)}`;
const c = (src, x, y, w, r = 0, x2 = '') => `<img src="${src}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;transform:rotate(${r}deg);border-radius:${w * 0.055}px;box-shadow:0 12px 26px #000a;${x2}">`;
const fig = (src, x, y, w, x2 = '') => `<img src="${src}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;filter:drop-shadow(0 14px 16px #000a);${x2}">`;
const neve = (n) => Array.from({ length: n }, (_, i) => { const a = (i * 137.5) % 800, b = (i * 311.7) % 1120, r = 3 + (i * 7) % 8; return `<i style="position:absolute;left:${a}px;top:${b}px;width:${r}px;height:${r}px;border-radius:50%;background:#fff;opacity:${0.35 + (i % 5) / 9}"></i>`; }).join('');
const luci = (y, n = 15) => `<svg style="position:absolute;left:0;top:${y}px" width="800" height="110" viewBox="0 0 800 110"><path d="M0 12 Q100 90 200 26 T400 26 T600 26 T800 12" fill="none" stroke="#0c2a1a" stroke-width="5"/>${Array.from({ length: n }, (_, i) => { const x = 20 + i * (760 / (n - 1)), y2 = 34 + 22 * Math.sin((x / 200) * Math.PI); return `<ellipse cx="${x}" cy="${y2 + 14}" rx="10" ry="15" fill="hsl(${i * 67} 90% 60%)" style="filter:drop-shadow(0 0 9px hsl(${i * 67} 90% 60%))"/>`; }).join('')}</svg>`;
const titolo = (t, y, s, col = '#f6cf63', ombra = '#5a0d14') => `<div style="position:absolute;left:0;right:0;top:${y}px;text-align:center;font:${s}px/.95 Rye;color:${col};-webkit-text-stroke:10px ${ombra};paint-order:stroke fill;filter:drop-shadow(0 8px 0 ${ombra}) drop-shadow(0 14px 14px #0009)">${t}</div>`;
const motto = (t, bg = '#8e1420', col = '#fff6e0') => `<div style="position:absolute;left:50%;bottom:44px;transform:translateX(-50%);white-space:nowrap;background:${bg};color:${col};font:900 33px Nunito;padding:11px 30px;border-radius:99px;border:4px solid #f2c14e;box-shadow:0 8px 18px #0008">${t}</div>`;
const cornice = '<div style="position:absolute;inset:16px;border:7px solid #f2c14e;border-radius:30px;box-shadow:inset 0 0 0 3px #7a4a10, 0 0 0 3px #7a4a10"></div>';
const COP = {
  salta: `<div style="position:absolute;inset:0;background:radial-gradient(circle at 74% 24%,#fff6cf 0 70px,#ffe9a055 74px,#0000 260px),linear-gradient(#10264f,#2c5a8f 50%,#7fb2d6 72%)"></div>${neve(70)}
    <svg style="position:absolute;left:0;top:640px" width="800" height="480"><path d="M0 170 Q200 40 420 130 T800 80 V480 H0Z" fill="#dcebf5"/><path d="M0 260 Q240 150 480 240 T800 200 V480 H0Z" fill="#fff"/><g fill="#1f5c3a" stroke="#123b25" stroke-width="4"><path d="M70 190 L110 90 L150 190Z M60 230 L110 130 L160 230Z M668 160 L712 50 L756 160Z M654 210 L712 100 L770 210Z"/></g></svg>
    ${c(nap('d1'), 90, 800, 170, -16)}${c(nap('b2'), 235, 830, 170, -5)}${c(nap('s3'), 395, 835, 170, 6)}${c(nap('c2'), 545, 800, 170, 17)}
    ${fig(png('cavallo'), 172, 366, 440, 'transform:rotate(-13deg)')}
    ${luci(20)}${titolo('Salta<br>cavallo', 96, 148)}${motto('Tieni, scambia... o salta!')}${cornice}`,
  minmax: `<div style="position:absolute;inset:0;background:repeating-linear-gradient(90deg,#5c0912 0 34px,#8e1420 34px 78px,#6d0d17 78px 100px)"></div><div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 56%,#ffd97a99,#0000 55%),linear-gradient(#0000 60%,#2a0408)"></div>
    ${c(pok('c1'), 40, 500, 200, -24)}${c(pok('f2'), 110, 455, 200, -12)}${c(pok('p13'), 560, 500, 200, 24)}${c(pok('q12'), 490, 455, 200, 12)}
    ${fig(av('duello'), 110, 350, 590)}
    <div style="position:absolute;left:52px;top:800px;width:240px;height:176px;border-radius:26px;background:#1d4f78;border:7px solid #8fd0ff;color:#fff;text-align:center;font:900 100px/104px Nunito;box-shadow:0 12px 22px #000a;transform:rotate(-7deg)"><div style="font:700 40px/52px Josefin;padding-top:8px">MINIMO</div>0</div>
    <div style="position:absolute;right:52px;top:800px;width:240px;height:176px;border-radius:26px;background:#a01522;border:7px solid #ffb3a8;color:#fff;text-align:center;font:900 100px/104px Nunito;box-shadow:0 12px 22px #000a;transform:rotate(7deg)"><div style="font:700 40px/52px Josefin;padding-top:8px">MASSIMO</div>60</div>
    ${luci(20)}${titolo('Minimo e<br>massimo', 100, 122)}${motto('Alto, basso... o bluff?', '#1f5c3a')}${cornice}`,
  lasvegas: `<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 60%,#8a2f9b,#3b1466 48%,#140a33)"></div>${neve(46)}
    <svg style="position:absolute;left:0;top:560px" width="800" height="560">${[[20, 210, 90], [104, 120, 110], [560, 150, 100], [650, 80, 130]].map(([x, y, w], k) => `<rect x="${x}" y="${y}" width="${w}" height="400" fill="#1d0f45" stroke="#6b3fb5" stroke-width="4"/>${Array.from({ length: 24 }, (_, i) => `<rect x="${x + 14 + (i % 3) * (w - 28) / 3}" y="${y + 20 + Math.floor(i / 3) * 42}" width="14" height="20" fill="${(i + k) % 3 ? '#ffd166' : '#ff5e9a'}" opacity="${0.5 + (i % 4) / 8}"/>`).join('')}`).join('')}</svg>
    ${c(nap('d10'), 62, 640, 180, -20)}${c(nap('s9'), 130, 760, 180, -9)}${c(nap('c10'), 560, 640, 180, 20)}${c(nap('b1'), 494, 760, 180, 9)}
    ${fig(av('soldi_pioggia'), 90, 400, 620)}
    <div style="position:absolute;left:62px;right:62px;top:118px;height:272px;border-radius:44px;background:#8e1420;border:15px dotted #fff3c4;box-shadow:0 0 0 11px #c8202f,0 0 80px 26px #ff5e9a;text-align:center;font:132px/1 Rye;color:#ffe08a;text-shadow:0 0 26px #ffb703,0 6px 0 #4a070d;padding-top:0"><div style="margin-top:2px">Las</div><div style="margin-top:-14px">Vegas</div></div>
    ${luci(12)}${motto('Scarta tutto e sbanca!', '#3b1466')}${cornice}`,
  perlina: `<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 58%,#7fd6d2,#1d7f8f 46%,#0b3a52)"></div>
    <svg style="position:absolute;inset:0" width="800" height="1120"><defs><radialGradient id="pg" cx=".34" cy=".28" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#f6f1ea"/><stop offset=".8" stop-color="#cbc3da"/><stop offset="1" stop-color="#9d92b8"/></radialGradient></defs>
      <g fill="#e9a6a0" stroke="#7d3b43" stroke-width="6">${Array.from({ length: 9 }, (_, i) => { const a = (-80 + i * 20) * Math.PI / 180; return `<path d="M400 1010 L${400 + 610 * Math.sin(a - 0.17)} ${1010 - 610 * Math.cos(a - 0.17)} Q${400 + 690 * Math.sin(a)} ${1010 - 690 * Math.cos(a)} ${400 + 610 * Math.sin(a + 0.17)} ${1010 - 610 * Math.cos(a + 0.17)}Z" fill="${i % 2 ? '#f0b8b0' : '#e59a96'}"/>`; }).join('')}</g>
      ${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 211) % 780 + 10}" cy="${330 + (i * 97) % 700}" r="${8 + (i * 5) % 15}" fill="#ffffff22" stroke="#ffffff66" stroke-width="2"/>`).join('')}</svg>
    ${c(nap('d10'), 58, 500, 190, -19)}${c(nap('c7'), 552, 500, 190, 19)}${c(nap('b5'), 305, 420, 190, 0)}
    ${fig(av('lente'), 130, 430, 550)}
    <svg style="position:absolute;inset:0" width="800" height="1120">${Array.from({ length: 19 }, (_, i) => { const t = (i - 9) / 9; return `<circle cx="${400 + t * 330}" cy="${905 + 92 * (1 - t * t)}" r="${21 + 11 * (1 - Math.abs(t))}" fill="url(#pg)" stroke="#6b5a86" stroke-width="3"/>`; }).join('')}</svg>
    ${luci(20)}${titolo('Perlina', 130, 176, '#fff6e0', '#0b3a52')}${motto('I conti devono tornare!', '#0b3a52')}${cornice}`,
};
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 800, height: 1120 } });
const ff = (n, f) => `@font-face{font-family:${n};src:url(data:font/woff2;base64,${b64(`${R}../font/${f}.woff2`)});font-weight:200 1000}`;
for (const [n, h] of Object.entries(COP)) {
  if (process.argv[2] && process.argv[2] !== n) continue;
  await p.setContent(`<style>${ff('Rye', 'Rye')}${ff('Nunito', 'Nunito')}${ff('Josefin', 'JosefinSans')}body{margin:0;width:800px;height:1120px;overflow:hidden;position:relative}</style>${h}`);
  await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())])); await p.waitForTimeout(200);
  await sharp(await p.screenshot()).resize(640).webp({ quality: 86 }).toFile(`${R}img/cop_${n}.webp`);
}
await b.close();
