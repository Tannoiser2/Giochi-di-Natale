// Telecomando e tastiera nei menu della TV: le frecce spostano la cornice sul comando più vicino in quella direzione,
// OK (Invio) lo preme, Indietro (Esc) chiude o torna al menu. La cornice sparisce appena si usa il mouse o il dito.
const FRECCE = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], Left: [-1, 0], Right: [1, 0], Up: [0, -1], Down: [0, 1] };
const CODICI = { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 13: 'Enter', 27: 'Escape', 461: 'Escape', 10009: 'Escape' }; // 461 LG, 10009 Samsung
const LATI = '.cop:not(.centro), .copertina:not(.centro), .freccia, [data-p]'; // nel carosello conta solo la copertina al centro
const PRIMI = ['.centro', '#via', '#menu', '#riprendi', '#nuova', '#ancora', '#altro', '#apri', '.cmd.oro', '#chiudi'];
const INDIETRO = ['#chiudi', '#menu'];
// Molti browser delle TV non passano le frecce alla pagina: ci muovono un puntatore. Lì il puntatore è calamitato:
// la cornice va sul comando più vicino e OK preme quello, anche senza esserci sopra. (?calamita per provarlo al computer)
const UA = navigator.userAgent, TV = /tizen|smart-?tv|smarttv|web0s|webos|netcast|hbbtv|vidaa|viera|bravia|aquos|philipstv|googletv|google tv|android tv|crkey|\baft|silk|roku|\btv\b/i.test(UA)
  || (/android/i.test(UA) && !navigator.maxTouchPoints) || new URLSearchParams(location.search).has('calamita');
let calamita = false, frecciaAlle = 0, punto = null;
let ora = null, firma = '', luogo = null, acceso = false;

const segno = (e) => (e.id ? '#' + e.id : e.tagName + e.className.replace(/\btele\b/, '').trim() + JSON.stringify(e.dataset) + (Object.keys(e.dataset).length ? '' : e.textContent.trim()));
function libero(e) { // si vede davvero e non è coperto da un riquadro aperto sopra
  if (!e?.isConnected || e.disabled || (!calamita && e.matches(LATI))) return false;
  const r = e.getBoundingClientRect();
  if (r.width < 4 || r.height < 4 || getComputedStyle(e).visibility === 'hidden') return false;
  const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return !!x && (x === e || e.contains(x));
}
const tutti = () => [...document.querySelectorAll('button, a[href], select, input, .etichetta')].filter((e) => (!e.matches('.etichetta') || e.onclick) && libero(e));
const primo = () => { for (const s of PRIMI) { const e = [...document.querySelectorAll(s)].find(libero); if (e) return e; } return tutti()[0] || null; };
function metti(e) {
  document.querySelectorAll('.tele').forEach((x) => x !== e && x.classList.remove('tele'));
  ora = e;
  if (!e) return;
  e.classList.add('tele'); firma = segno(e); luogo = e.getBoundingClientRect();
}
// i menu si ridisegnano da soli: si ritrova lo stesso comando, o quello che ha preso il suo posto
function ritrova() {
  if (ora && libero(ora)) { if (!ora.classList.contains('tele')) ora.classList.add('tele'); luogo = ora.getBoundingClientRect(); return ora; }
  if (ora || firma) {
    const l = tutti(), stesso = l.find((e) => segno(e) === firma);
    if (stesso) { metti(stesso); return stesso; }
    const d = (e) => { const r = e.getBoundingClientRect(); return Math.hypot(r.left - luogo.left, r.top - luogo.top); };
    const v = luogo && l.sort((a, b) => d(a) - d(b))[0];
    if (v && d(v) < 40) { metti(v); return v; }
  }
  metti(primo());
  return ora;
}
function vicino([dx, dy]) {
  const a = ora.getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2;
  let b = null, min = Infinity;
  for (const e of tutti()) {
    if (e === ora) continue;
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const avanti = dx ? (dx > 0 ? r.left - a.right : a.left - r.right) : (dy > 0 ? r.top - a.bottom : a.top - r.bottom);
    if (avanti < -6 || (dx ? (x - cx) * dx : (y - cy) * dy) <= 0) continue;
    const fuori = dx ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right);
    if (dx && fuori > a.height * 1.5) continue; // di lato si resta all'incirca sulla stessa riga
    const c = Math.max(0, avanti) + fuori * 3 + Math.abs(dx ? y - cy : x - cx) * 0.3;
    if (c < min) { min = c; b = e; }
  }
  return b;
}
function attira() {
  if (!punto) return;
  let b = null, min = Math.max(innerWidth, innerHeight) * 0.2;
  for (const e of tutti()) {
    const r = e.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - punto.x, 0, punto.x - r.right), Math.max(r.top - punto.y, 0, punto.y - r.bottom));
    if (d < min) { min = d; b = e; }
  }
  metti(b);
}
// OK in una TV col puntatore: se sotto non c'è un comando, si preme quello con la cornice
function premi(e) {
  if (!calamita || !e.isTrusted) return;
  punto = { x: e.clientX, y: e.clientY }; attira();
  if (!ora || ora.contains(e.target)) { setTimeout(attira, 80); return; }
  e.preventDefault(); e.stopPropagation();
  aziona(ora); setTimeout(attira, 80);
}
function aziona(q) {
  if (q.tagName === 'INPUT') q.focus(); else if (q.tagName === 'SELECT') { q.selectedIndex = (q.selectedIndex + 1) % q.options.length; q.dispatchEvent(new Event('change', { bubbles: true })); } else q.click();
}
function tasto(e) {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const k = CODICI[e.keyCode] || (['GoBack', 'BrowserBack', 'XF86Back'].includes(e.key) ? 'Escape' : e.key), dir = FRECCE[k], T = document.activeElement, scrive = T?.tagName === 'INPUT';
  if (!dir && k !== 'Enter' && k !== 'Escape') return;
  if (dir) { frecciaAlle = Date.now(); if (calamita) { calamita = false; punto = null; } }
  if (scrive) { // mentre si scrive restano le frecce di lato e Invio; su, giù e Indietro escono dalla casella
    if (k === 'Enter' || (dir && dir[0])) return;
    T.blur(); acceso = true; metti(T);
    if (k === 'Escape') { e.preventDefault(); return; }
  }
  if (k === 'Escape') {
    const b = INDIETRO.map((s) => [...document.querySelectorAll(s)].find(libero)).find(Boolean);
    if (b) { e.preventDefault(); b.click(); } else if (!document.querySelector('.palco')) e.preventDefault(); // a partita in corso non si esce per sbaglio
    return;
  }
  e.preventDefault(); e.stopPropagation();
  if (!acceso) { // il primo tocco accende la cornice; OK preme subito il comando principale solo se la cornice c'è già
    acceso = true;
    ritrova();
    if (!(dir && dir[0] && ora?.matches('.centro'))) return;
  }
  const q = ritrova();
  if (!q) return;
  if (k === 'Enter') {
    if (e.repeat) return;
    const chiudi = () => [...document.querySelectorAll('#chiudi')].find(libero), prima = chiudi();
    aziona(q);
    setTimeout(() => { const c = chiudi(); if (c && !prima) metti(c); else ritrova(); }, 60); // aperto un riquadro: la cornice va su Chiudi
    return;
  }
  if (dir[0] && q.matches('.centro')) { document.querySelector(`.freccia[data-v="${dir[0]}"]`)?.click(); metti([...document.querySelectorAll('.centro')].find(libero) || document.querySelector('.centro')); return; }
  const v = vicino(dir);
  if (v) metti(v);
}
export function telecomando(colore = '#fff', lampo = '#ffd84d') {
  const s = document.createElement('style');
  s.textContent = `.tele { outline: 6px solid ${colore} !important; outline-offset: 4px; animation: tele 1.1s ease-in-out infinite; } .centro.tele { outline-offset: -6px; } @keyframes tele { 50% { outline-color: ${lampo}; } }`;
  document.head.appendChild(s);
  addEventListener('keydown', tasto, true);
  const spegni = () => { if (acceso) { acceso = false; metti(null); firma = ''; } };
  addEventListener('pointerdown', (e) => { if (!(TV && e.pointerType === 'mouse')) { calamita = false; spegni(); } }, true);
  addEventListener('pointermove', (e) => {
    if (!e.movementX && !e.movementY && punto) return;
    if (Date.now() - frecciaAlle < 700) return; // la TV manda la freccia e muove anche il puntatore: vale la freccia
    if (!(TV && e.pointerType === 'mouse')) { calamita = false; spegni(); return; }
    calamita = acceso = true;
    punto = { x: e.clientX, y: e.clientY }; attira();
  }, true);
  addEventListener('click', premi, true);
  setInterval(() => { if (calamita) attira(); else if (acceso) ritrova(); }, 180);
}
