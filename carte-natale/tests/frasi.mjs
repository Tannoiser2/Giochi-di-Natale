// Controlla le battute: pose esistenti, tipi usati e definiti, segnaposto noti.
import fs from 'fs';
globalThis.location = { search: '' }; globalThis.dispatchEvent = () => {}; globalThis.Event = class {}; globalThis.window = globalThis;
const R = new URL('../', import.meta.url).pathname;
const { FRASI } = await import('../js/frasi.js');
let n = 0, err = 0; const no = (t) => { err++; console.log('ERRORE', t); };
const D = { nome: 'Stefano', altro: 'Giada', cifra: 250, k: 3, h: 40, carta: 'x', n: 7, fig: 'il vaso', premio: 'ambo', esce: '17 nero' }, usati = new Set(), pose = new Set();
const cod = ['js/mazziere.js', 'js/giochi/salta.js', 'js/giochi/minmax.js', 'js/giochi/lasvegas.js', 'js/giochi/perlina.js', 'js/giochi/trentuno.js', 'js/giochi/bestia.js', 'js/giochi/sette.js', 'js/giochi/roulette.js', 'js/giochi/tombola.js', 'js/scommesse.js'].map((f) => fs.readFileSync(R + f, 'utf8')).join('\n');
for (const [t, [P, F]] of Object.entries(FRASI)) {
  if (!cod.includes(`'${t}'`) && !t.startsWith('scelto_')) no('tipo mai usato ' + t);
  for (const p of P) { pose.add(p); if (!fs.existsSync(`${R}../avatar/${p}.webp`)) no('posa ' + p); }
  for (const f of F) { n++; for (const m of f.matchAll(/\{(\w+)\}/g)) if (!(m[1] in D)) no(f); }
}
for (const m of cod.matchAll(/'((?:salta|mm|lv|pe|tr|bs|sm|tm|rl|sfortuna)[A-Z0-9]\w*)'/g)) if (!FRASI[m[1]] && !/^(mm|lv|pe|tr|bs|sm|tm)(Tot|N$|Fig|Ult|Premi|Gente|Mostra|Piatto|Tavolo|Scena|Stato|Fasi)/.test(m[1])) no('frase mancante ' + m[1]);
console.log(n, 'frasi,', pose.size, 'pose', err ? 'ERRORI ' + err : 'ok'); process.exit(err ? 1 : 0);
