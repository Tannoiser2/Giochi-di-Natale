// Schermo della TV: il mazziere, la sala d'attesa, i conti della serata. Il tavolo lo disegna il gioco in corso.
import { euro, euroSegno, pareggia } from './dati.js';
import { el, esc, qrSvg, coriandoli } from './comuni.js';
import { setVoce, sbloccaAudio, sbloccaVoce, elencoVoci, impostaVoce, voceInUso, parla, zitto } from './suoni.js';
import { faccia } from './facce.js';
import { GIOCHI, GIOCO } from './giochi/elenco.js';

const ANIMATE = ['parla', 'attesa', 'indica', 'carta', 'soldi', 'saluta', 'sorpreso', 'ride', 'pensa', 'occhiolino', 'tensione', 'rullo', 'festeggia', 'triste', 'wow', 'trofeo', 'sussurra', 'applaude',
  'lacrima', 'occhiolino_b', 'affare', 'stretta', 'megafono', 'abbraccio', 'busta', 'lente', 'orecchio', 'conta1', 'martello', 'mercato', 'soldi_pioggia', 'disperato', 'campanella', 'orologio', 'sbadiglio',
  'busta_premio', 'sacco_aperto', 'pergamena', 'brindisi', 'inchino', 'pausa'];
const SIMILE = { parla_c: 'parla', indica_b: 'indica', triste_b: 'triste', pensieroso: 'pensa', conta2: 'conta1', conta3: 'conta1', attesa_occhi: 'attesa', parla_b: 'parla', carta_b: 'carta', attesa_b: 'attesa' };

// giochi di Natale che hanno una pagina e un codice propri
const VICINI = [
  { nome: 'Mercante in Fiera', copertina: '../mercante/img/locandina.webp', breve: 'L\'asta delle carte, con il banditore. Si entra con un codice nuovo.', vai: '../mercante/?tv' },
  { nome: 'Scarabocchio', copertina: '../scarabocchio/img/copertina.webp', breve: 'Il telefono senza fili disegnato. Si entra con un codice nuovo.', vai: '../scarabocchio/?tv' },
];
export class VistaTV {
  constructor(radice) {
    this.r = radice; this.z = null; this.ch = {}; this.pronte = {}; this.chG = {};
    radice.innerHTML = `<div class="tv"><div class="scena" id="scena">
      <div class="luci">${Array.from({ length: 26 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="neve" id="neve"></div>
      <div class="comandi" id="comandi"></div>
      <header class="insegna" id="insegna"></header>
      <div class="codice-mini" id="mini"></div>
      <div class="mazziere"><div class="fumetto" id="fumetto"><span></span></div>
        <div class="avatar" id="avatar"><img id="ferma" src="../avatar/saluta.webp" alt=""><img id="anim" alt=""></div><div class="bancone"><b>IL MAZZIERE</b></div></div>
      <main class="campo" id="campo"></main>
      <div class="sala" id="sala"></div>
      <div class="conti" id="conti"></div>
      <div class="pausa-tv" id="pausa">IN PAUSA</div></div></div>`;
    this.$ = (id) => radice.querySelector('#' + id);
    for (let i = 0; i < 30; i++) { const f = el('i'); f.style.cssText = `left:${Math.random() * 100}%;animation-delay:${-Math.random() * 20}s;animation-duration:${12 + Math.random() * 14}s;--d:${4 + Math.random() * 7}px`; this.$('neve').appendChild(f); }
    addEventListener('resize', () => this.adatta());
    addEventListener('voci-cambiate', () => { this.ch.sala = ''; if (this.S) this.sala(this.S); });
    this.adatta();
    const coda = [...ANIMATE], via = () => { const p = coda.shift(); if (!p) return; const i = new Image(); i.onload = () => { this.pronte[p] = 1; setTimeout(via, 60); }; i.onerror = via; i.src = `../avatar/anim/${p}.webp`; };
    setTimeout(via, 1200);
  }
  adatta() { const s = Math.min(innerWidth / 1920, innerHeight / 1080); this.$('scena').style.transform = `translate(${(innerWidth - 1920 * s) / 2}px,${(innerHeight - 1080 * s) / 2}px) scale(${s})`; }
  link(S) { const u = new URL(location.href), r = new URLSearchParams(location.search).get('rete'); u.search = ''; u.hash = ''; u.searchParams.set('s', S.codice); if (r) u.searchParams.set('rete', r); return u.toString(); }
  se(k, v, f) { if (this.ch[k] !== v) { this.ch[k] = v; f(); } }

  aggiorna(S) {
    this.S = S;
    const gioca = S.fase === 'gioco', G = GIOCO[S.gioco];
    this.$('scena').classList.toggle('in-gioco', gioca);
    this.se('ins', S.fase + S.gioco + S.menu, () => { this.$('insegna').innerHTML = `<h1>${gioca || !S.menu ? G.nome : 'Carte di Natale'}</h1>`; });
    this.se('mini', S.codice + gioca, () => {
      const url = this.link(S).replace(/^https?:\/\//, '').replace(/\?.*/, '');
      this.$('mini').innerHTML = `<div class="qr">${qrSvg(this.link(S))}</div><div class="mini-cod"><small>${gioca ? 'per entrare' : 'Inquadra e siediti'}</small><b>${S.codice}</b>${gioca ? '' : `<span class="url">${esc(url)}</span>`}</div><div id="lato"></div>`;
      this.$('mini').classList.add('vis'); this.ch.lato = '';
    });
    if (gioca) { const h = G.lato?.(S) || ''; this.se('lato', h, () => { this.$('lato').innerHTML = h; }); }
    this.comandi(S);
    this.sala(S);
    const campo = this.$('campo');
    if (gioca && S.m) { if (this.chG.gioco !== S.gioco) this.chG = { gioco: S.gioco }; G.tv(campo, S, this.chG); } else { campo.innerHTML = ''; this.chG = {}; }
    if (this.contiAperti) this.conti(true);
    this.$('pausa').classList.toggle('vis', !!S.pausa);
  }
  comandi(S) {
    const pronto = S.chiedi?.tipo === 'pronto';
    this.se('com', [S.fase, S.pausa, S.cfg.voce, pronto, this.conferma].join(), () => {
      const c = this.$('comandi');
      c.innerHTML = '';
      const b = (t, f, cls = '') => { const x = el('button', 'cmd ' + cls, t); x.onclick = () => { sbloccaAudio(); f(); }; c.appendChild(x); };
      if (S.fase === 'gioco') {
        if (pronto) b('Un\'altra mano', () => this.z.saltaAvanti(), 'forte');
        else { b(S.pausa ? 'Riprendi' : 'Pausa', () => this.z.pausa(), S.pausa ? 'forte' : ''); b('Avanti', () => this.z.saltaAvanti()); }
        if (pronto) b('Basta così', () => this.z.interrompi());
        else b(this.conferma ? 'Sicuro? Annulla tutto' : 'Annulla', () => {
          if (this.conferma) { this.conferma = 0; this.z.interrompi(); return; }
          this.conferma = 1; this.comandi(this.S); setTimeout(() => { this.conferma = 0; this.comandi(this.S); }, 4000);
        }, this.conferma ? 'rosso' : '');
      }
      b('Conti', () => this.conti());
      b(S.cfg.voce ? 'Voce: sì' : 'Voce: no', () => { const v = !this.S.cfg.voce; this.z.cfg('voce', v); setVoce(v); if (!v) zitto(); });
      b('Schermo intero', () => { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen?.(); else (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d); });
    });
  }

  // ------------------------------------------------------------- menu dei giochi e pagina del gioco scelto
  sala(S) {
    const box = this.$('sala');
    box.classList.toggle('vis', S.fase !== 'gioco');
    if (S.fase === 'gioco') { this.ch.sala = ''; return; }
    const voci = elencoVoci();
    this.se('sala', JSON.stringify([S.menu, S.cfg, S.gioco, S.giocatori, S.conti, S.ultimo, voci.length, voceInUso()]), () => { if (S.menu) this.menu(S, box); else this.pagina(S, box, voci); });
  }
  gente(S) { const gs = this.z ? this.z.ordine().map((u) => [u, S.giocatori[u]]) : Object.entries(S.giocatori); return { gs, n: gs.filter(([, g]) => !g.riposo).length, nf: gs.filter(([, g]) => g.bot).length }; }
  finti(nf) { return `<div class="finti"><span>Finti per prova</span><button data-f="-1">meno</button><b>${nf}</b><button data-f="1">più</button></div>`; }
  legaFinti(box, nf) { box.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => this.z.impostaFinti(nf + Number(b.dataset.f)); }); }

  menu(S, box) {
    const { gs, n, nf } = this.gente(S);
    const TUTTI = [...GIOCHI, ...VICINI], N = TUTTI.length;
    if (this.giostra === undefined) this.giostra = Math.max(0, GIOCHI.findIndex((g) => g.id === S.gioco));
    box.className = 'sala vis a-menu';
    box.innerHTML = `<h2 class="che">Scegli il gioco</h2>
      <div class="giostra"><button class="freccia" data-v="-1" aria-label="gioco prima"><svg viewBox="0 0 40 60"><path d="M30 8 L10 30 L30 52" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="palco">${TUTTI.map((g, i) => `<button class="copertina" data-n="${i}" aria-label="${g.nome}"><img src="${g.copertina}" alt="${g.nome}" draggable="false"></button>`).join('')}</div><button class="freccia" data-v="1" aria-label="gioco dopo"><svg viewBox="0 0 40 60"><path d="M10 8 L30 30 L10 52" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
      <div class="g-sotto"><p id="gBreve"></p><div class="punti">${TUTTI.map((g, i) => `<button data-p="${i}" aria-label="${g.nome}"></button>`).join('')}</div></div>
      <div class="al-tavolo"><div class="s-tit"><h2>Al tavolo (${n})</h2>${this.finti(nf)}</div>
        <div class="faccine">${gs.map(([, g]) => `<div class="${g.riposo ? 'riposo' : ''}" style="--c:${g.colore}">${faccia(g.av)}<b>${esc(g.nome)}</b></div>`).join('') || '<p class="vuoto">Inquadrate il codice con il telefono e sedetevi!</p>'}</div></div>`;
    // si gira con le frecce, trascinando o toccando una copertina di lato; quella al centro apre il gioco
    const palco = box.querySelector('.palco'), cop = [...palco.children];
    const posa = (tira = 0) => {
      cop.forEach((e, i) => {
        let d = ((((i - this.giostra) % N) + N) % N); if (d > N / 2) d -= N; d += tira;
        const a = Math.abs(d), x = Math.sign(d) * (a <= 1 ? a * 322 : 322 + (a - 1) * 188), sc = Math.max(0.4, 1 - a * 0.2);
        const prima = Number(e.dataset.x || 0); e.dataset.x = x;
        e.classList.toggle('salta', Math.abs(prima - x) > 700); // passa dietro: niente corsa da un lato all'altro
        e.style.transform = `translate(-50%,0) translateX(${x}px) scale(${sc})`; e.style.zIndex = 20 - Math.round(a * 2); e.style.opacity = a > 3.2 ? 0 : 1; e.style.filter = `brightness(${Math.max(0.45, 1 - a * 0.2)})`;
        e.classList.toggle('centro', a < 0.5);
      });
      box.querySelector('#gBreve').innerHTML = `<b>${TUTTI[this.giostra].nome}</b> ${TUTTI[this.giostra].breve}`;
      box.querySelectorAll('[data-p]').forEach((b, i) => b.classList.toggle('ora', i === this.giostra));
    };
    const gira = (d) => { this.giostra = (((this.giostra + d) % N) + N) % N; posa(); }, apri = () => { const G = TUTTI[this.giostra]; if (G.vai) { location.href = G.vai; return; } sbloccaAudio(); this.z.scegliGioco(G.id); };
    let x0 = null, tirato = false;
    const scala = () => palco.getBoundingClientRect().width / palco.offsetWidth;
    palco.onpointerdown = (e) => { x0 = e.clientX; tirato = false; };
    palco.onpointermove = (e) => { if (x0 === null) return; const d = (e.clientX - x0) / scala(); if (!tirato && Math.abs(d) > 14) { tirato = true; palco.setPointerCapture(e.pointerId); palco.classList.add('tira'); } if (tirato) posa(d / 300); };
    palco.onpointerup = palco.onpointercancel = (e) => { if (x0 === null) return; const d = (e.clientX - x0) / scala(); x0 = null; palco.classList.remove('tira'); if (tirato) gira(Math.abs(d) < 60 ? 0 : -(Math.round(d / 300) || Math.sign(d))); };
    cop.forEach((e, i) => { e.onclick = () => { if (tirato) { tirato = false; return; } if (i === this.giostra) apri(); else { this.giostra = i; posa(); } }; });
    box.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => gira(Number(b.dataset.v)); });
    box.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { this.giostra = Number(b.dataset.p); posa(); }; });
    document.onkeydown = (e) => { if (!this.S?.menu || this.S.fase === 'gioco' || /INPUT|SELECT/.test(e.target.tagName)) return; if (e.key === 'ArrowLeft') gira(-1); else if (e.key === 'ArrowRight') gira(1); else if (e.key === 'Enter' && e.target === document.body) apri(); };
    posa();
    this.legaFinti(box, nf);
  }

  pagina(S, box, voci) {
    const { gs, n, nf } = this.gente(S), G = GIOCO[S.gioco], c = S.cfg[S.gioco];
    const riga = (t, v, k) => `<div class="riga"><span>${t}</span><button data-k="${k}" data-d="-1">meno</button><b>${v}</b><button data-k="${k}" data-d="1">più</button></div>`;
    const ult = S.ultimo ? `<div class="ultimo">Ultima partita: ${Object.entries(S.ultimo.vincite).map(([u, v]) => `<b>${esc(S.giocatori[u]?.nome || '')}</b> ${euro(v)}`).join(', ')}</div>` : '';
    box.className = 'sala vis a-pagina';
    box.innerHTML = `<div class="p-cop"><img src="${G.copertina}" alt="${G.nome}"><button class="cambia" id="menu">Cambia gioco</button></div>
      <section class="p-reg"><h2>Come si gioca</h2><ul class="regole">${G.regole.map((r) => `<li>${r}</li>`).join('')}</ul></section>
      <section class="p-opz"><h2>Opzioni</h2><div class="opz">${G.opzioni.map((o) => riga(o.t, o.f(c[o.k]), 'g:' + o.k)).join('')}
        ${riga('Tempo per decidere', S.cfg.tempo ? S.cfg.tempo + ' secondi' : 'senza limite', 'tempo')}${riga('Ritmo', { 0.75: 'calmo', 1: 'normale', 1.5: 'svelto' }[S.cfg.ritmo], 'ritmo')}
        <div class="riga"><span>Voce</span>${voci.length ? `<select id="voce">${voci.map((v) => `<option ${v.name === voceInUso() ? 'selected' : ''} value="${esc(v.name)}">${esc(v.name.replace(/\s*\(.*$/, ''))}</option>`).join('')}</select>` : '<b>nessuna voce italiana</b>'}<button id="prova">prova</button></div></div></section>
      <section class="p-gioc"><div class="s-tit"><h2>Al tavolo (${n})</h2>${this.finti(nf)}</div>
        <div class="elenco ${gs.length > 7 ? 'fitto' : ''}">${gs.map(([u, g]) => `<div class="g ${g.riposo ? 'riposo' : ''}" style="--c:${g.colore}">${faccia(g.av)}<b>${esc(g.nome)}</b>${S.conti[u] ? `<em class="${S.conti[u] > 0 ? 'pos' : 'neg'}">${euroSegno(S.conti[u])}</em>` : ''}<button data-s="${u}">${g.riposo ? 'gioca' : 'non gioca'}</button>${g.riposo ? `<button class="to" data-u="${u}">togli</button>` : ''}</div>`).join('') || '<p class="vuoto">Aspetto i primi giocatori...</p>'}</div>${ult}</section>
      <button class="via" id="via" ${n < G.min ? 'disabled' : ''}>${n < G.min ? `Servono almeno ${G.min} giocatori` : 'Si gioca!'}</button>`;
    box.querySelector('#menu').onclick = () => this.z.apriMenu();
    box.querySelectorAll('[data-u]').forEach((b) => { b.onclick = () => this.z.togli(b.dataset.u); });
    box.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => this.z.riposo(b.dataset.s); });
    this.legaFinti(box, nf);
    box.querySelectorAll('[data-k]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.k, d = Number(b.dataset.d);
        const vai = (l, v) => l[Math.max(0, Math.min(l.length - 1, l.indexOf(v) + d))];
        if (k === 'tempo') this.z.cfg(k, vai([0, 20, 30, 45, 60, 90], S.cfg.tempo));
        else if (k === 'ritmo') this.z.cfg(k, vai([0.75, 1, 1.5], S.cfg.ritmo));
        else {
          const o = G.opzioni.find((x) => 'g:' + x.k === k), v = vai(o.val, this.S.cfg[S.gioco][o.k]);
          this.z.cfgGioco(o.k, v);
          const m = this.S.cfg[S.gioco]; // la massima non può stare sotto la minima
          if (m.quotaMax < m.quotaMin) this.z.cfgGioco(o.k === 'quotaMin' ? 'quotaMax' : 'quotaMin', v);
        }
      };
    });
    box.querySelector('#via').onclick = () => { sbloccaAudio(); sbloccaVoce(); this.z.inizia(); };
    const s = box.querySelector('#voce'), prova = () => { sbloccaAudio(); zitto(); parla('Hop! Il cavallo fa saltare lo scambio!'); };
    if (s) s.onchange = () => { impostaVoce({ nome: s.value }); this.z.cfg('voceNome', s.value); prova(); };
    box.querySelector('#prova').onclick = prova;
  }

  // ------------------------------------------------------------- conti della serata
  conti(aggiorna = false) {
    const box = this.$('conti'), S = this.S;
    if (!aggiorna) this.contiAperti = !this.contiAperti;
    box.classList.toggle('vis', this.contiAperti);
    if (!this.contiAperti) return;
    const gs = Object.entries(S.giocatori).sort((a, b) => S.conti[b[0]] - S.conti[a[0]]), et = (u) => `<b class="et" style="--c:${S.giocatori[u]?.colore}">${esc(S.giocatori[u]?.nome || '')}</b>`;
    const pg = S.piatto ? null : pareggia(S.conti);
    box.innerHTML = `<h2>${S.contiVeri ? 'Conti di prova' : 'I conti della serata'}</h2>${S.contiVeri ? '<p class="nota">Ci sono giocatori finti: quando li togli, tornano i conti veri della serata.</p>' : ''}<div class="due-col"><div class="tab ${gs.length > 8 ? 'fitto' : ''}">${gs.map(([u, g]) => `<div style="--c:${g.colore}">${faccia(g.av)}<b>${esc(g.nome)}</b><em class="${S.conti[u] >= 0 ? 'pos' : 'neg'}">${euroSegno(S.conti[u])}</em></div>`).join('') || 'Ancora nessuno al tavolo.'}</div>
      <div class="chi"><h3>Per pareggiare</h3>${pg ? pg.map((x) => `<p>${et(x.da)} dà <b>${euro(x.v)}</b> a ${et(x.a)}</p>`).join('') || '<p>Siete tutti pari.</p>' : `<p>C'è una partita in corso con ${euro(S.piatto)} nel piatto: i conti si chiudono alla fine.</p>`}</div></div><button class="via" id="chiudi">Chiudi</button>`;
    box.querySelector('#chiudi').onclick = () => this.conti();
  }

  // ------------------------------------------------------------- mazziere
  mazziere(b, fine) {
    const f = this.$('fumetto');
    f.querySelector('span').textContent = b.testo;
    f.classList.remove('vis'); void f.offsetWidth; f.classList.add('vis');
    this.posa(b.posa);
    clearTimeout(this._att);
    this._n = b.n;
    Promise.resolve(fine).then(() => { if (this._n === b.n) this._att = setTimeout(() => this.riposa(0), 3500); });
  }
  // quando aspetta non sta fermo: braccia conserte, ci pensa, guarda l'ora, sbadiglia se passa troppo tempo
  riposa(g) {
    if (this.S?.pausa) this.posa('pausa');
    else {
      const l = g < 2 ? ['attesa', 'attesa_b', 'pensieroso'] : g < 4 ? ['attesa', 'orecchio', 'occhiolino_b', 'lente', 'pensa'] : ['orologio', 'sbadiglio', 'pausa', 'attesa', 'pensa', 'orecchio'];
      const x = l.filter((p) => p !== this._posa);
      this.posa(g === 0 ? 'attesa' : x[Math.floor(Math.random() * x.length)]);
    }
    clearTimeout(this._att);
    this._att = setTimeout(() => this.riposa(g + 1), 4500 + Math.random() * 3000);
  }
  posa(n) {
    this._posa = n;
    const moto = ['festeggia', 'wow', 'trofeo', 'soldi_pioggia', 'doppietta', 'tripletta'].includes(n) ? 'salti' : ['martello', 'disperato', 'campanella', 'sorpreso'].includes(n) ? 'scossa' : 'mossa', av = this.$('avatar');
    av.classList.remove('salti', 'scossa', 'mossa'); void av.offsetWidth; av.classList.add(moto);
    const a = SIMILE[n] || n, an = this.$('anim'), box = this.$('avatar');
    this.$('ferma').src = `../avatar/${n}.webp`;
    if (this.pronte[a]) { if (an.dataset.n !== a) { an.dataset.n = a; an.src = `../avatar/anim/${a}.webp`; } box.classList.add('animato'); } else box.classList.remove('animato');
  }
  evento(e, S) {
    try {
      this.aggiorna(S);
      GIOCO[S.gioco].evento(this.$('campo'), e, S);
      if (e.tipo === 'vince') coriandoli(4500, 180);
    } catch (x) { console.error(x); }
  }
}
