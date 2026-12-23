// Disegni a tratti: ogni disegno è una stringa compatta (tratti separati da un punto).
// Un tratto = colore (1 car.) + spessore (1 car.) + punti (x e y in base 36, due caratteri ciascuno, 0-1000).
export const COLORI = ['#1b1b22', '#ffffff', '#d0262e', '#f28c28', '#ffd23f', '#2f9e4f', '#1d6fd1', '#7a3fb0', '#f48fb1', '#8b5a2b', '#ffd9b3', '#8d99a6'];
export const NOMI_COLORI = ['nero', 'gomma', 'rosso', 'arancione', 'giallo', 'verde', 'blu', 'viola', 'rosa', 'marrone', 'pelle', 'grigio'];
export const SPESSORI = [7, 16, 36, 90];
export const LATO = 1000;
const MAX = 60000; // caratteri per disegno

const due = (n) => Math.max(0, Math.min(LATO, Math.round(n))).toString(36).padStart(2, '0');
export function codifica(tratti) {
  let s = '';
  for (const t of tratti) {
    const p = (s ? '.' : '') + t.c.toString(36) + t.s + t.p.map(due).join('');
    if (s.length + p.length > MAX) break;
    s += p;
  }
  return s;
}
export function decodifica(s) {
  if (!s || typeof s !== 'string') return [];
  return s.slice(0, MAX).split('.').map((t) => {
    const p = [];
    for (let i = 2; i + 3 < t.length; i += 4) p.push(parseInt(t.slice(i, i + 2), 36) || 0, parseInt(t.slice(i + 2, i + 4), 36) || 0);
    return { c: parseInt(t[0], 36) || 0, s: Number(t[1]) || 0, p };
  }).filter((t) => t.p.length);
}
export function tratto(g, t, k, n = Infinity) {
  const p = t.p, m = Math.min(p.length / 2, n);
  if (m < 1) return;
  const col = COLORI[t.c] || COLORI[0], w = SPESSORI[t.s] || SPESSORI[0];
  g.strokeStyle = g.fillStyle = col;
  g.lineWidth = w * k; g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  if (m === 1) { g.arc(p[0] * k, p[1] * k, (w * k) / 2, 0, 7); g.fill(); return; }
  g.moveTo(p[0] * k, p[1] * k);
  for (let i = 1; i < m - 1; i++) {
    const x = p[i * 2], y = p[i * 2 + 1];
    g.quadraticCurveTo(x * k, y * k, ((x + p[i * 2 + 2]) / 2) * k, ((y + p[i * 2 + 3]) / 2) * k);
  }
  g.lineTo(p[m * 2 - 2] * k, p[m * 2 - 1] * k);
  g.stroke();
}
export function dipingi(cv, tratti, fino = Infinity) {
  const g = cv.getContext('2d'), k = cv.width / LATO;
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  let resto = fino;
  for (const t of tratti) { if (resto <= 0) break; tratto(g, t, k, resto); resto -= t.p.length / 2; }
}
export function quadro(dis, lato) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = lato;
  dipingi(cv, decodifica(dis));
  return cv;
}
// ridisegna il disegno tratto dopo tratto
export function anima(cv, dis, durata) {
  const tr = decodifica(dis), tot = tr.reduce((a, t) => a + t.p.length / 2, 0);
  const t0 = performance.now();
  return new Promise((ok) => {
    (function passo() {
      const f = Math.min(1, (performance.now() - t0) / durata);
      dipingi(cv, tr, f >= 1 ? Infinity : Math.ceil(tot * f));
      if (f < 1 && cv.isConnected) requestAnimationFrame(passo); else ok();
    })();
  });
}

// La lavagna del telefono
export class Tela {
  constructor(cv, iniziale, cambia) {
    this.cv = cv; this.tratti = decodifica(iniziale); this.c = 0; this.s = 1; this.cambia = cambia; this.ora = null;
    cv.onpointerdown = (e) => {
      if (this.ora || this.ferma) return;
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
      this.id = e.pointerId;
      this.ora = { c: this.c, s: this.s, p: this.punto(e) };
      this.tratti.push(this.ora); this.disegna();
    };
    cv.onpointermove = (e) => {
      if (!this.ora || e.pointerId !== this.id) return;
      e.preventDefault();
      const [x, y] = this.punto(e), p = this.ora.p, n = p.length;
      if (Math.hypot(x - p[n - 2], y - p[n - 1]) < 7) return;
      p.push(x, y); this.disegna();
    };
    const fine = (e) => { if (this.ora && e.pointerId === this.id) { this.ora = null; this.cambia?.(); } };
    cv.onpointerup = fine; cv.onpointercancel = fine;
    cv.oncontextmenu = (e) => e.preventDefault();
    cv.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }
  punto(e) {
    const r = this.cv.getBoundingClientRect(), f = (v) => Math.max(0, Math.min(LATO, Math.round(v)));
    return [f(((e.clientX - r.left) / r.width) * LATO), f(((e.clientY - r.top) / r.height) * LATO)];
  }
  misura(lato) {
    this.cv.style.width = this.cv.style.height = lato + 'px';
    this.cv.width = this.cv.height = Math.round(lato * Math.min(2, devicePixelRatio || 1));
    this.disegna();
  }
  disegna() { if (!this.attesa) { this.attesa = true; requestAnimationFrame(() => { this.attesa = false; dipingi(this.cv, this.tratti); }); } }
  annulla() { this.tratti.pop(); this.disegna(); this.cambia?.(); }
  pulisci() { this.tratti = []; this.disegna(); this.cambia?.(); }
  testo() { return codifica(this.tratti); }
}
