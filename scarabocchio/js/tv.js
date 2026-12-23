// Lo schermo della TV.
import { tornaACasa } from '../../js/avvio.js';
import { coriandoli, el, esc, qrSvg } from './comuni.js';
import { anima, quadro } from './tela.js';

const CUORE = '<svg class="cuore" viewBox="0 0 24 22"><path d="M12 21 C3 14 1 10 1 6.5 A5.5 5.5 0 0 1 12 4.5 A5.5 5.5 0 0 1 23 6.5 C23 10 21 14 12 21Z"/></svg>';
export class Vista {
  constructor(r) {
    this.r = r;
    r.innerHTML = `<div class="tv"><div class="scena"><div id="campo"></div>
      <div class="oste"><div class="fumetto" id="fumetto"></div><img id="posa" src="avatar/saluta.webp" alt=""></div>
      <div class="comandi"><span id="codice"></span><button id="bPausa">Pausa</button><button id="bAvanti">Avanti</button><button id="bVoce">Voce</button><button id="menu">Cambia gioco</button></div>
      <div class="inpausa" id="inpausa">Pausa</div></div></div>`;
    this.campo = r.querySelector('#campo');
    r.querySelector('#bPausa').onclick = () => this.g.pausa();
    r.querySelector('#bAvanti').onclick = () => this.g.avanti();
    r.querySelector('#menu').onclick = (e) => { // a partita in corso si chiede conferma
      const b = e.currentTarget;
      if (['attesa', 'fine'].includes(this.g.S.fase) || b.dataset.si) tornaACasa('scarabocchio');
      else { b.dataset.si = 1; b.textContent = 'Sicuro?'; setTimeout(() => { delete b.dataset.si; b.textContent = 'Cambia gioco'; }, 4000); }
    };
    r.querySelector('#bVoce').onclick = () => this.g.regola('voce', !this.g.S.cfg.voce);
    addEventListener('resize', () => this.scala()); this.scala();
  }
  // la scena è alta 1080 e larga da 1440 (iPad) a 1920 (TV)
  scala() {
    const s = this.r.querySelector('.scena'), W = Math.max(1440, Math.min(1920, (1080 * innerWidth) / innerHeight)), k = Math.min(innerWidth / W, innerHeight / 1080);
    s.style.width = W + 'px';
    s.style.transform = `translate(${(innerWidth - W * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
    this.W = W; s.classList.toggle('stretta', W < 1700);
  }
  posa(p) { const i = this.r.querySelector('#posa'); if (i.dataset.p !== p) { i.dataset.p = p; i.src = `avatar/${p}.webp`; } }
  fumetto(t) { const f = this.r.querySelector('#fumetto'); f.textContent = t; f.classList.remove('su'); void f.offsetWidth; f.classList.add('su'); }
  tutto(S) { this.fase = null; this.aggiorna(S); }

  aggiorna(S) {
    const gioco = !['attesa', 'fine'].includes(S.fase);
    this.r.querySelector('#inpausa').classList.toggle('su', !!S.pausa);
    for (const b of ['#bPausa', '#bAvanti']) this.r.querySelector(b).style.display = gioco ? '' : 'none';
    this.r.querySelector('#bPausa').textContent = S.pausa ? 'Riprendi' : 'Pausa';
    this.r.querySelector('#bVoce').textContent = S.cfg.voce ? 'Voce: sì' : 'Voce: no';
    this.r.querySelector('#codice').textContent = S.fase === 'attesa' ? '' : `Codice ${S.codice}`;
    this.r.querySelector('.scena').dataset.fase = S.fase;
    const k = S.fase + (S.fase === 'lavoro' ? S.giro + '-' + S.passo : '');
    if (S.fase === 'attesa') this.sala(S);
    else if (S.fase === 'lavoro') { if (this.fase !== k) this.lavoro(S); this.stati(S); this.tempo(S); } else if (S.fase === 'fine' && this.fase !== k) this.fine(S);
    else if (S.fase === 'voto') this.tempo(S);
    this.fase = k;
  }
  tag(S, u, extra = '') { const g = S.giocatori[u]; return `<div class="etichetta ${extra}" data-u="${u}" style="--c:${g.tinta}">${esc(g.nome)}</div>`; }

  sala(S) {
    const us = Object.keys(S.giocatori), c = S.cfg;
    if (this.fase !== 'attesa') {
      this.posa('saluta');
      const u = new URL(location.href); u.search = `?s=${S.codice}${new URLSearchParams(location.search).get('rete') ? '&rete=locale' : ''}`;
      this.campo.innerHTML = `<div class="sala"><div class="sx"><h1 class="titolo">Scarabocchio</h1><p class="sotto">il telefono senza fili disegnato</p>
        <div class="invito"><div class="qr">${qrSvg(u.href)}</div><div><p>Inquadra il codice col telefono</p><b class="cod">${S.codice}</b></div></div></div>
        <div class="dx foglietto"><h2 id="quanti"></h2><div class="gente" id="gente"></div><div id="regole"></div><button class="tasto grande" id="via">Si comincia!</button></div></div>`;
      this.campo.querySelector('#via').onclick = () => this.g.inizia();
    }
    this.campo.querySelector('#quanti').textContent = us.length ? `${us.length} ${us.length === 1 ? 'artista' : 'artisti'} in sala` : 'Aspettiamo gli artisti';
    const ge = this.campo.querySelector('#gente'); ge.innerHTML = us.map((u) => this.tag(S, u)).join('');
    ge.classList.toggle('tanti', us.length > 12);
    ge.querySelectorAll('.etichetta').forEach((e) => { e.onclick = () => { if (e.dataset.ok) this.g.togli(e.dataset.u); else { const n = e.textContent; e.dataset.ok = 1; e.textContent = 'Togliere?'; setTimeout(() => { delete e.dataset.ok; e.textContent = n; }, 2500); } }; });
    const riga = (t, k, v) => `<div class="regola"><span>${t}</span>${v.map(([x, n]) => `<button data-k="${k}" data-v="${x}" class="${c[k] === x ? 'su' : ''}">${n}</button>`).join('')}</div>`;
    this.campo.querySelector('#regole').innerHTML = riga('Passaggi', 'passi', [[4, 'quattro'], [6, 'sei']]) + riga('Per disegnare', 'tempo', [[60, '60 s'], [90, '90 s'], [120, '120 s']]);
    this.campo.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => this.g.regola(b.dataset.k, Number(b.dataset.v)); });
    const via = this.campo.querySelector('#via'); via.disabled = us.length < 3; via.textContent = us.length < 3 ? 'Servono almeno 3 persone' : 'Si comincia!';
  }
  lavoro(S) {
    this.posa(S.tipo === 'disegna' ? 'indica' : 'lente');
    this.campo.innerHTML = `<div class="lavoro"><p class="sotto">passaggio ${S.passo + 1} di ${S.passi}</p><h1 class="titolo">${S.tipo === 'disegna' ? 'Disegnate!' : 'Che cos\'è?'}</h1>
      <div class="cronometro"><b id="sec"></b></div><p class="mancano" id="mancano"></p><div class="gente" id="gente">${S.ordine.map((u) => this.tag(S, u)).join('')}</div></div>`;
  }
  stati(S) {
    this.campo.querySelectorAll('#gente .etichetta').forEach((e) => e.classList.toggle('fatto', S.fatti.includes(e.dataset.u)));
    const n = S.ordine.length - S.fatti.length; this.campo.querySelector('#mancano').textContent = n === 0 ? 'Tutti consegnati!' : n === 1 ? 'Manca una persona sola' : `Mancano ${n} persone`;
  }
  tempo(S) { const s = this.campo.querySelector('#sec'); if (s) { s.textContent = S.chiudi ? 'stop' : S.resto; s.parentElement.classList.toggle('poco', S.resto <= 10); } }

  // ------------------------------------------------------------ svelamento
  quaderno(L) {
    this.posa('parla');
    this.campo.innerHTML = `<div class="svela"><h2 class="titolo">Il quaderno di ${esc(this.g.nome(L.di))}</h2><div class="palco" id="palco"></div><div class="striscia" id="striscia"></div></div>`;
  }
  foglio(pg, i, lato, vuoto = false) {
    const S = this.g.S, f = el('div', 'pagina ' + pg.tipo); f.dataset.i = i; f.style.setProperty('--l', lato + 'px');
    const d = el('div', 'dentro');
    if (pg.tipo === 'frase') { d.innerHTML = `<span>${esc(pg.testo)}</span>`; d.style.fontSize = Math.round(lato * Math.min(0.15, 0.62 / Math.sqrt(pg.testo.length + 4))) + 'px'; } else { const cv = quadro(vuoto ? '' : pg.dis, Math.round(lato * 1.5)); d.appendChild(cv); }
    f.appendChild(d);
    f.appendChild(el('div', 'autore', pg.uid ? `<i>${i}</i><span style="color:${S.giocatori[pg.uid]?.tinta}">${esc(this.g.nome(pg.uid))}</span>` : '<span>Si parte da qui</span>'));
    return f;
  }
  async pagina(L, i, durata) {
    const palco = this.campo.querySelector('#palco'), st = this.campo.querySelector('#striscia');
    if (i > 0) st.appendChild(this.foglio(L.pagine[i - 1], i - 1, 150));
    const f = this.foglio(L.pagine[i], i, 610, true);
    palco.innerHTML = ''; palco.appendChild(f);
    this.posa(L.pagine[i].tipo === 'frase' ? (i ? 'ride' : 'parla') : 'wow');
    if (L.pagine[i].tipo === 'disegno') await anima(f.querySelector('canvas'), L.pagine[i].dis, L.pagine[i].dis ? durata : 300);
  }
  voto(L) {
    this.posa('pensa');
    const n = L.pagine.length, righe = n > 5 ? 2 : 1, col = Math.ceil(n / righe), lato = Math.floor(Math.min((this.W - 120 - 28 * (col - 1)) / col - 24, righe === 1 ? 470 : 238));
    this.campo.innerHTML = `<div class="svela"><h2 class="titolo">Qual è la più bella?</h2><div class="griglia" style="grid-template-columns:repeat(${col},auto)"></div><div class="cronometro piccolo"><b id="sec"></b></div></div>`;
    const g = this.campo.querySelector('.griglia'); L.pagine.forEach((p, i) => g.appendChild(this.foglio(p, i, lato)));
  }
  cuori(L) {
    this.posa('festeggia'); this.campo.querySelector('.cronometro')?.remove(); this.campo.querySelector('.titolo').textContent = 'Il pubblico ha deciso';
    const top = Math.max(0, ...Object.values(L.cuori));
    for (const [i, c] of Object.entries(L.cuori)) { const f = this.campo.querySelector(`.pagina[data-i="${i}"]`); if (!f) continue; f.appendChild(el('div', 'cuori', CUORE + `<b>${c}</b>`)); if (c === top) f.classList.add('vince'); }
  }
  fine(S) {
    this.posa('trofeo'); coriandoli(6000, 240);
    const cl = this.g.classifica(), m = this.g.migliore();
    let pos = 0, prec = null;
    this.campo.innerHTML = `<div class="finale"><div class="opera-top"><h2 class="titolo">Il disegno più votato</h2><div id="opera"></div></div>
      <div class="foglietto"><h2>Scarabocchio d'oro</h2><ol class="${cl.length > 8 ? 'fitta' : ''}">${cl.map(([u, v], i) => { if (v !== prec) { pos = i + 1; prec = v; } return `<li class="${pos === 1 ? 'primo' : ''}"><em>${pos}</em><span style="color:${S.giocatori[u].tinta}">${esc(S.giocatori[u].nome)}</span><b>${v}</b>${CUORE}</li>`; }).join('')}</ol>
      <div class="due"><button class="tasto" id="altro">Un altro giro!</button><button class="tasto chiaro" id="azzera">Torna in sala</button></div></div></div>`;
    if (m) { const o = this.campo.querySelector('#opera'); o.appendChild(this.foglio(m.pg, 0, this.W < 1700 ? 470 : 560)); o.querySelector('i')?.remove(); o.appendChild(el('p', 'didascalia', esc(m.titolo))); }
    this.campo.querySelector('#altro').onclick = () => this.g.inizia(); this.campo.querySelector('#azzera').onclick = () => this.g.sala();
  }
}
