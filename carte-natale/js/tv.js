// Schermo della TV: il mazziere, la sala d'attesa, i conti della serata. Il tavolo lo disegna il gioco in corso.
import { riepilogo, COLONNE } from '../../js/serata.js';
import { schermoIntero, tornaACasa } from '../../js/avvio.js';
import { euro, euroSegno, pareggia } from './dati.js';
import { el, esc, qrSvg, coriandoli } from './comuni.js';
import { setVoce, sbloccaAudio, sbloccaVoce, elencoVoci, impostaVoce, voceInUso, parla, zitto } from './suoni.js';
import { faccia } from './facce.js';
import { GIOCHI, GIOCO } from './giochi/elenco.js';

const ANIMATE = ['parla', 'attesa', 'indica', 'carta', 'soldi', 'saluta', 'sorpreso', 'ride', 'pensa', 'occhiolino', 'tensione', 'rullo', 'festeggia', 'triste', 'wow', 'trofeo', 'sussurra', 'applaude',
  'lacrima', 'occhiolino_b', 'affare', 'stretta', 'megafono', 'abbraccio', 'busta', 'lente', 'orecchio', 'conta1', 'martello', 'mercato', 'soldi_pioggia', 'disperato', 'campanella', 'orologio', 'sbadiglio',
  'busta_premio', 'sacco_aperto', 'pergamena', 'brindisi', 'inchino', 'pausa'];
const SIMILE = { parla_c: 'parla', indica_b: 'indica', triste_b: 'triste', pensieroso: 'pensa', conta2: 'conta1', conta3: 'conta1', attesa_occhi: 'attesa', parla_b: 'parla', carta_b: 'carta', attesa_b: 'attesa' };

const saldo = (S, u) => (S.conti[u] || 0) + (S.altri?.[u] || 0);
export class VistaTV {
  constructor(radice) {
    this.r = radice; this.z = null; this.ch = {}; this.pronte = {}; this.chG = {};
    radice.innerHTML = `<div class="tv"><div class="scena" id="scena">
      <div class="luci">${Array.from({ length: 26 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="neve" id="neve"></div>
      <div class="comandi" id="comandi"></div>
      <header class="insegna" id="insegna"></header>
      <div class="codice-mini" id="mini"></div>
      <div class="mazziere"><div class="fumetto" id="fumetto"><span></span></div>
        <div class="avatar" id="avatar"><img class="su" src="../avatar/saluta.webp" alt=""><img alt=""></div><div class="bancone"><b>IL MAZZIERE</b></div></div>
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
    this.se('ins', S.fase + S.gioco + S.menu, () => { this.$('insegna').innerHTML = `<h1>${G.nome}</h1>`; });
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
      b('Schermo intero', schermoIntero);
    });
  }

  // ------------------------------------------------------------- menu dei giochi e pagina del gioco scelto
  sala(S) {
    const box = this.$('sala');
    box.classList.toggle('vis', S.fase !== 'gioco');
    if (S.fase === 'gioco') { this.ch.sala = ''; return; }
    const voci = elencoVoci();
    this.se('sala', JSON.stringify([S.menu, S.cfg, S.gioco, S.giocatori, S.conti, S.altri, S.ultimo, voci.length, voceInUso()]), () => { this.pagina(S, box, voci); });
  }
  gente(S) { const gs = this.z ? this.z.ordine().map((u) => [u, S.giocatori[u]]) : Object.entries(S.giocatori); return { gs, n: gs.filter(([, g]) => !g.riposo).length, nf: gs.filter(([, g]) => g.bot).length }; }
  finti(nf) { return `<div class="finti"><span>Finti per prova</span><button data-f="-1">meno</button><b>${nf}</b><button data-f="1">più</button></div>`; }
  legaFinti(box, nf) { box.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => this.z.impostaFinti(nf + Number(b.dataset.f)); }); }

  casa() { tornaACasa(this.S.gioco); }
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
        <div class="elenco ${gs.length > 7 ? 'fitto' : ''}">${gs.map(([u, g]) => `<div class="g ${g.riposo ? 'riposo' : ''}" style="--c:${g.colore}">${faccia(g.av)}<b>${esc(g.nome)}</b>${saldo(S, u) ? `<em class="${saldo(S, u) > 0 ? 'pos' : 'neg'}">${euroSegno(saldo(S, u))}</em>` : ''}<button data-s="${u}">${g.riposo ? 'gioca' : 'non gioca'}</button>${g.riposo ? `<button class="to" data-u="${u}">togli</button>` : ''}</div>`).join('') || '<p class="vuoto">Aspetto i primi giocatori...</p>'}</div>${ult}</section>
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
    // con i finti seduti si vedono i conti di prova; altrimenti quelli di tutta la serata, anche degli altri giochi
    const R = S.contiVeri ? null : riepilogo(), et = (n, c) => `<b class="et" style="--c:${c}">${esc(n)}</b>`;
    const gs = R && (R.giochi.length || R.gente.length) ? R.gente.map((p) => ({ nome: p.nome, colore: p.colore, av: S.giocatori[[...p.uids].find((u) => S.giocatori[u])]?.av, c: p.tot, per: R.giochi.length > 1 ? R.giochi.filter((g) => p.per[g]).map((g) => `${COLONNE[g]} ${euroSegno(p.per[g])}`).join(', ') : '' }))
      : Object.entries(S.giocatori).map(([u, g]) => ({ ...g, c: S.conti[u] })).sort((a, b) => b.c - a.c);
    const pg = S.piatto ? null : R ? R.pari.map((x) => ({ da: et(x.da.nome, x.da.colore), a: et(x.a.nome, x.a.colore), v: x.v })) : pareggia(S.conti).map((x) => ({ da: et(S.giocatori[x.da]?.nome || '', S.giocatori[x.da]?.colore), a: et(S.giocatori[x.a]?.nome || '', S.giocatori[x.a]?.colore), v: x.v }));
    box.innerHTML = `<h2>${S.contiVeri ? 'Conti di prova' : 'I conti della serata'}</h2>${S.contiVeri ? '<p class="nota">Ci sono giocatori finti: quando li togli, tornano i conti veri della serata.</p>' : ''}<div class="due-col"><div class="tab ${gs.length > 8 ? 'fitto' : ''}">${gs.map((g) => `<div style="--c:${g.colore}">${g.av ? faccia(g.av) : ''}<b>${esc(g.nome)}${g.per ? `<small>${g.per}</small>` : ''}</b><em class="${g.c >= 0 ? 'pos' : 'neg'}">${euroSegno(g.c)}</em></div>`).join('') || 'Ancora nessuno al tavolo.'}</div>
      <div class="chi"><h3>Per pareggiare</h3>${pg ? pg.map((x) => `<p>${x.da} dà <b>${euro(x.v)}</b> a ${x.a}</p>`).join('') || '<p>Siete tutti pari.</p>' : `<p>C'è una partita in corso con ${euro(S.piatto)} nel piatto: i conti si chiudono alla fine.</p>`}</div></div><button class="via" id="chiudi">Chiudi</button>`;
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
    const a = SIMILE[n] || n;
    this.mostra(this.pronte[a] ? `../avatar/anim/${a}.webp` : `../avatar/${n}.webp`);
  }
  // due immagini che si danno il cambio: la nuova si vede solo quando è pronta, così il mazziere non sparisce mai per un attimo
  async mostra(src) {
    if (this._src === src) return;
    this._src = src;
    const [ora, poi] = [...this.$('avatar').children].sort((x, y) => y.classList.contains('su') - x.classList.contains('su'));
    if (ora.getAttribute('src') === src) { poi.removeAttribute('src'); return; }
    if (poi.getAttribute('src') !== src) poi.src = src;
    try { await poi.decode(); } catch (e) { if (this._src !== src) return; }
    if (this._src !== src || !poi.naturalWidth) return;
    poi.classList.add('su'); ora.classList.remove('su');
    setTimeout(() => { if (!ora.classList.contains('su') && ora.getAttribute('src') !== this._src) ora.removeAttribute('src'); }, 120); // quella di prima smette di lavorare
  }
  evento(e, S) {
    try {
      this.aggiorna(S);
      GIOCO[S.gioco].evento(this.$('campo'), e, S);
      if (e.tipo === 'vince') coriandoli(4500, 180);
    } catch (x) { console.error(x); }
  }
}
