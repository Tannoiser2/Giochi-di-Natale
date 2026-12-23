// Pezzi in comune tra TV e telefono: carte, coriandoli, schermo sempre acceso, QR code.

export function el(tag, cls = '', html = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ------------------------------------------------------------------ coriandoli
export function coriandoli(durata = 4000, quanti = 160) {
  const cv = el('canvas', 'coriandoli');
  document.body.appendChild(cv);
  const W = (cv.width = innerWidth * devicePixelRatio), H = (cv.height = innerHeight * devicePixelRatio);
  const g = cv.getContext('2d');
  const col = ['#e63946', '#ffd166', '#06d6a0', '#118ab2', '#f15bb5', '#ffffff', '#ffb703'];
  const p = Array.from({ length: quanti }, () => ({
    x: Math.random() * W, y: -Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 6, vy: 3 + Math.random() * 6,
    r: (4 + Math.random() * 7) * devicePixelRatio, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, c: col[Math.floor(Math.random() * col.length)],
  }));
  const t0 = performance.now();
  (function passo(t) {
    g.clearRect(0, 0, W, H);
    for (const q of p) {
      q.x += q.vx; q.y += q.vy * devicePixelRatio; q.a += q.va; q.vx *= 0.99;
      g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.fillStyle = q.c; g.fillRect(-q.r, -q.r / 2, q.r * 2, q.r); g.restore();
    }
    if (t - t0 < durata) requestAnimationFrame(passo);
    else cv.remove();
  })(t0);
}

// ------------------------------------------------------------------ schermo acceso
let blocco = null;
export async function schermoAcceso() {
  try {
    if ('wakeLock' in navigator) {
      blocco = await navigator.wakeLock.request('screen');
      document.addEventListener('visibilitychange', async () => {
        if (document.visibilityState === 'visible') { try { blocco = await navigator.wakeLock.request('screen'); } catch (e) { /* ok */ } }
      });
    }
  } catch (e) { /* non supportato */ }
}

// ------------------------------------------------------------------ QR code
export function qrSvg(testo, colore = '#2b1300') {
  /* global qrcode */
  const q = qrcode(0, 'M');
  q.addData(testo);
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="${colore}"/></svg>`;
}

export function toast(testo, cls = '') {
  let box = document.getElementById('toasts');
  if (!box) { box = el('div'); box.id = 'toasts'; document.body.appendChild(box); }
  const t = el('div', 'toast ' + cls);
  t.textContent = testo;
  box.appendChild(t);
  setTimeout(() => t.classList.add('via'), 3200);
  setTimeout(() => t.remove(), 3800);
}

