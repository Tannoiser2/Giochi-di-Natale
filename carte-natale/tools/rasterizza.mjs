// SVG -> webp con il browser (per usare il font Nunito); il jolly usa l'avatar.
import { chromium } from 'playwright'; import fs from 'fs'; import sharp from 'sharp';
const R = new URL('..', import.meta.url).pathname;
const b64 = (f) => fs.readFileSync(f).toString('base64');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 400, height: 600 } });
await p.setContent(`<style>@font-face{font-family:Nunito;src:url(data:font/woff2;base64,${b64(R + '../font/Nunito.woff2')});font-weight:200 1000}@font-face{font-family:Rye;src:url(data:font/woff2;base64,${b64(R + '../font/Rye.woff2')})}body{margin:0;font:900 20px Nunito}#x{display:inline-block;line-height:0}</style><div id=x></div><i style="font-family:Rye">a</i>`);
await p.evaluate(() => document.fonts.ready);
const fa = async (svg, out) => { await p.evaluate((s) => { document.getElementById('x').innerHTML = s; return Promise.all([...document.images].map((i) => i.decode())); }, svg); const png = await p.locator('#x').screenshot({ omitBackground: true }); await sharp(png).webp({ quality: 86 }).toFile(out); };
for (const f of fs.readdirSync('/tmp/ita')) { const n = f.replace('.svg', ''); await fa(fs.readFileSync('/tmp/ita/' + f, 'utf8'), R + 'mazzi/' + (n.includes('_') ? n.replace('_', '/') : 'italiane/' + n) + '.webp'); }
for (const [n, pose, col] of [['j1', 'ride', '#c8202f'], ['j2', 'occhiolino', '#2b1300']]) {
  const l = [...'JOLLY'].map((c, i) => `<text x="34" y="${54 + i * 34}" text-anchor="middle" font-family="Rye" font-size="32" fill="${col}">${c}</text>`).join('');
  await fa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 448" width="320" height="448"><rect width="320" height="448" rx="18" fill="#fff" stroke="#222"/><circle cx="172" cy="236" r="116" fill="#ffe9b0"/><image href="data:image/webp;base64,${b64(R + '../avatar/' + pose + '.webp')}" x="58" y="82" width="232" height="290"/>${l}<g transform="rotate(180 160 224)">${l}</g></svg>`, R + 'mazzi/poker/' + n + '.webp');
}
await b.close();
