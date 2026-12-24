// Il telefono: scegli la frase, disegna, indovina, vota.
import { RADICE } from './rete.js';
import { COLORI, NOMI_COLORI, SPESSORI, Tela, quadro } from './tela.js';
import { coriandoli, el, esc, schermoAcceso } from './comuni.js';
import { sbloccaAudio, suona } from './suoni.js';

const TITOLO = '<h1 class="titolo">Scarabocchio</h1>';
export class Telefono {
  constructor(rete, r, codice) { this.rete = rete; this.r = r; this.codice = codice; this.me = rete.uid; this.p = `${RADICE}/${codice}`; this.fatto = new Set(); }
  async avvia() {
    if (!(await this.rete.get(`${this.p}/host`))) {
      this.r.innerHTML = `<div class="tel">${TITOLO}<div class="foglietto"><h2>Codice non trovato</h2><p>Non c'è nessuna partita <b>${esc(this.codice)}</b>. Controlla sulla TV.</p><a class="tasto" href="./">Riprova</a></div></div>`; return;
    }
    this.rete.onConnessione = (ok) => document.body.classList.toggle('scollegato', !ok);
    addEventListener('resize', () => this.misura());
    const io = await this.rete.get(`${this.p}/giocatori/${this.me}`);
    if (io?.nome) this.entra(); else this.chiediNome();
  }
  chiediNome() {
    this.chiave = null;
    this.r.innerHTML = `<div class="tel">${TITOLO}<div class="foglietto"><h2>Come ti chiami?</h2><input id="nome" maxlength="14" autocomplete="nickname" placeholder="Il tuo nome" value="${esc(localStorage.getItem('scar_nome') || '')}"><button class="tasto" id="ok">Entra</button></div></div>`;
    const i = this.r.querySelector('#nome');
    const vai = async () => {
      const nome = i.value.trim(); if (!nome) { i.focus(); return; }
      sbloccaAudio(); schermoAcceso(); localStorage.setItem('scar_nome', nome); i.blur();
      await this.rete.set(`${this.p}/giocatori/${this.me}`, { nome, t: Date.now() });
      this.entra();
    };
    this.r.querySelector('#ok').onclick = vai; i.onkeydown = (e) => { if (e.key === 'Enter') vai(); };
  }
  entra() {
    localStorage.setItem('scar_ultima', this.codice);
    if (this.dentro) { this.render(); return; }
    this.dentro = true;
    document.addEventListener('click', () => { sbloccaAudio(); schermoAcceso(); }, { once: true });
    this.rete.on(`${this.p}/stato`, (s) => {
      if (!s) return;
      this.S = JSON.parse(s); this.fineTempo = Date.now() + this.S.resto * 1000;
      if (this.S.giocatori[this.me]) this.visto = true;
      else if (this.visto) { this.visto = false; this.chiediNome(); return; }
      this.render();
      if (this.S.fase === 'lavoro' && this.S.chiudi) this.consegna(true);
    });
    this.rete.on(`${this.p}/giocatori/${this.me}/compito`, (c) => { this.C = c ? JSON.parse(c) : null; this.render(); });
    setInterval(() => this.orologio(), 500);
  }
  orologio() {
    const t = this.r.querySelector('#tempo'), S = this.S;
    if (!t || !S) return;
    if (S.pausa) { t.textContent = 'pausa'; return; }
    const s = Math.max(0, Math.round((this.fineTempo - Date.now()) / 1000));
    t.textContent = s; t.classList.toggle('poco', s <= 10);
  }
  manda(o) { return this.rete.push(`${this.p}/richieste`, { da: this.me, ...o }); }

  render() {
    const S = this.S; if (!S || !S.giocatori[this.me]) return;
    const gioca = S.ordine.includes(this.me), C = this.C;
    const mio = S.fase === 'lavoro' && gioca && C && C.id === `${S.codice}-${S.giro}-${S.passo}` && !S.fatti.includes(this.me) && !this.fatto.has(C.id);
    const k = mio ? C.id : S.fase === 'voto' ? `v${S.giro}-${S.q}` : S.fase + S.giro + (S.fase === 'lavoro' ? S.passo + '-' + S.fatti.includes(this.me) : '') + (S.fase === 'fine' ? JSON.stringify(S.punti) : '');
    if (k === this.chiave) return;
    this.chiave = k; this.tela = null;
    this.r.innerHTML = '';
    if (mio) { suona('campanelli'); try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(80); } catch (e) { /* ok */ } C.tipo === 'disegna' ? this.disegna(C) : this.indovina(C); return; }
    if (S.fase === 'voto') { this.voto(); return; }
    const m = {
      attesa: ['Ci sei!', 'Quando ci siete tutti, si comincia dalla TV.'],
      lavoro: gioca ? ['Consegnato!', 'Aspetta gli altri. E non sbirciare!'] : ['Arrivi al prossimo giro', 'Intanto guarda la TV: tra poco si vota anche da qui.'],
      svela: ['Guarda la TV', 'Si aprono i quaderni.'],
      fine: ['Fine del giro', this.posizione()],
    }[S.fase];
    this.r.innerHTML = `<div class="tel"><div class="etichetta" style="--c:${S.giocatori[this.me].tinta}">${esc(S.giocatori[this.me].nome)}</div><div class="foglietto"><h2>${m[0]}</h2><p>${m[1]}</p></div></div>`;
    if (S.fase === 'fine' && Math.max(...Object.values(S.punti)) === S.punti[this.me] && S.punti[this.me] > 0) coriandoli();
  }
  posizione() {
    const v = this.S.punti[this.me] || 0, pos = 1 + Object.values(this.S.punti).filter((x) => x > v).length;
    return `Hai <b>${v}</b> ${v === 1 ? 'voto' : 'voti'}: sei al posto numero <b>${pos}</b>.`;
  }

  // ------------------------------------------------------------ disegnare
  disegna(C) {
    const b = this.bozza = this.leggi(C.id);
    if (C.opzioni && !b.frase) {
      this.r.innerHTML = `<div class="tel"><div class="barra"><b>Che cosa disegni?</b><span id="tempo"></span></div>
        <div class="scelte">${C.opzioni.map((o, i) => `<button class="scelta" data-i="${i}">${esc(o)}</button>`).join('')}</div>
        <div class="foglietto stretto"><input id="mia" maxlength="60" placeholder="...oppure scrivila tu"><button class="tasto" id="usa">Usa la mia</button></div></div>`;
      const vai = (f) => { b.frase = f; this.scrivi(C.id, b); this.r.innerHTML = ''; this.disegna(C); };
      this.r.querySelectorAll('.scelta').forEach((x) => { x.onclick = () => vai(C.opzioni[x.dataset.i]); });
      const mia = this.r.querySelector('#mia');
      this.r.querySelector('#usa').onclick = () => { if (mia.value.trim()) { mia.blur(); vai(mia.value.trim()); } else mia.focus(); };
      this.orologio(); return;
    }
    this.r.innerHTML = `<div class="tel lavagna"><div class="barra"><b>${esc(b.frase || C.testo)}</b><span id="tempo"></span></div>
      <div class="spazio"><canvas id="tela"></canvas></div>
      <div class="colori">${COLORI.map((c, i) => `<button data-c="${i}" aria-label="${NOMI_COLORI[i]}" style="--c:${c}" class="${i === 1 ? 'gomma' : ''}">${i === 1 ? 'gomma' : ''}</button>`).join('')}</div>
      <div class="attrezzi">${SPESSORI.map((s, i) => `<button data-s="${i}" aria-label="spessore ${i + 1}"><i style="width:${6 + i * 7}px;height:${6 + i * 7}px"></i></button>`).join('')}<button id="annulla">Annulla</button><button id="pulisci">Pulisci</button></div>
      <button class="tasto" id="fatto">Fatto!</button></div>`;
    const t = this.tela = new Tela(this.r.querySelector('#tela'), b.dis, () => { b.dis = t.testo(); this.scrivi(C.id, b); });
    const segna = () => {
      this.r.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('su', Number(x.dataset.c) === t.c));
      this.r.querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('su', Number(x.dataset.s) === t.s));
    };
    this.r.querySelectorAll('[data-c]').forEach((x) => { x.onclick = () => { t.c = Number(x.dataset.c); segna(); }; });
    this.r.querySelectorAll('[data-s]').forEach((x) => { x.onclick = () => { t.s = Number(x.dataset.s); segna(); }; });
    this.r.querySelector('#annulla').onclick = () => t.annulla();
    const pu = this.r.querySelector('#pulisci');
    pu.onclick = () => { if (pu.dataset.ok) { t.pulisci(); delete pu.dataset.ok; pu.textContent = 'Pulisci'; } else { pu.dataset.ok = 1; pu.textContent = 'Sicuro?'; setTimeout(() => { delete pu.dataset.ok; pu.textContent = 'Pulisci'; }, 2500); } };
    this.r.querySelector('#fatto').onclick = () => { if (t.tratti.length) this.consegna(); };
    segna(); this.misura(); this.orologio();
  }
  misura() {
    const s = this.r.querySelector('.spazio'); if (!s || !this.tela) return;
    this.tela.misura(Math.floor(Math.min(s.clientWidth, s.clientHeight)) - 8);
  }
  indovina(C) {
    const b = this.bozza = this.leggi(C.id);
    this.r.innerHTML = `<div class="tel indovina"><div class="barra"><b>Che cos'è?</b><span id="tempo"></span></div>
      <div class="riga"><input id="cosa" maxlength="60" placeholder="Scrivi quello che vedi" autocomplete="off" value="${esc(b.testo || '')}"><button class="tasto" id="fatto">Invia</button></div>
      <div class="opera"></div><p class="firma">${C.dis ? `opera di <b>${esc(C.di)}</b>` : `<b>${esc(C.di)}</b> non ha disegnato niente: inventa tu!`}</p></div>`;
    this.r.querySelector('.opera').appendChild(quadro(C.dis, 800));
    const i = this.r.querySelector('#cosa');
    i.oninput = () => { b.testo = i.value; this.scrivi(C.id, b); };
    const vai = () => { if (i.value.trim()) { i.blur(); this.consegna(); } else i.focus(); };
    this.r.querySelector('#fatto').onclick = vai; i.onkeydown = (e) => { if (e.key === 'Enter') vai(); };
    this.orologio();
  }
  async consegna() {
    const C = this.C, S = this.S;
    if (!C || !this.bozza || this.fatto.has(C.id) || C.id !== `${S.codice}-${S.giro}-${S.passo}` || S.fatti.includes(this.me) || !S.ordine.includes(this.me)) return;
    if (this.tela) this.bozza.dis = this.tela.testo();
    this.fatto.add(C.id);
    const b = this.bozza;
    try { await this.manda({ tipo: 'foglio', id: C.id, frase: b.frase || '', dis: C.tipo === 'disegna' ? b.dis || '' : '', testo: b.testo || '' }); this.render(); } catch (e) { this.fatto.delete(C.id); console.warn(e); }
  }
  leggi(id) { try { return JSON.parse(localStorage.getItem('scar_bozza') || '{}')[id] || {}; } catch (e) { return {}; } }
  scrivi(id, b) { try { localStorage.setItem('scar_bozza', JSON.stringify({ [id]: b })); } catch (e) { /* ok */ } }

  // ------------------------------------------------------------ votare
  voto() {
    const S = this.S, q = S.q;
    this.r.innerHTML = `<div class="tel"><div class="barra"><b>Vota la più bella</b><span id="tempo"></span></div><p class="firma chiaro">I numeri sono quelli sulla TV. Puoi cambiare idea.</p><div class="scelte">${S.voto.map((v) => {
      const io = v.uid === this.me;
      return `<button class="scelta voto" data-i="${v.i}" ${io ? 'disabled' : ''}><em>${v.i}</em><span>${v.tipo === 'disegno' ? 'Il disegno' : esc(v.testo)}<small>${io ? 'è tuo: non vale' : 'di ' + esc(S.giocatori[v.uid]?.nome || '')}</small></span></button>`;
    }).join('')}</div></div>`;
    this.r.querySelectorAll('.voto').forEach((b) => {
      b.onclick = () => { this.manda({ tipo: 'voto', q, i: Number(b.dataset.i) }); suona('offerta'); this.r.querySelectorAll('.voto').forEach((x) => x.classList.toggle('su', x === b)); };
    });
    this.orologio();
  }
}
