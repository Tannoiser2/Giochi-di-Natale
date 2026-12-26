// Il telefono del giocatore: le proprie carte e le decisioni. Il contenuto lo decide il gioco in corso.
import { RADICE } from './rete.js';
import { euro, euroSegno } from './dati.js';
import { esc, coriandoli, schermoAcceso, toast } from './comuni.js';
import { suona, sbloccaAudio } from './suoni.js';
import { faccia, IDFACCE, registraFoto, fotoValida } from './facce.js';
import { GIOCO, GIOCHI } from './giochi/elenco.js';

const mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ok */ } } };

// la foto diventa un quadratino di 200 punti: pochi KB, abbastanza per la TV
async function rimpicciolisci(file) {
  const url = URL.createObjectURL(file);
  try {
    const i = new Image(); i.src = url; await i.decode();
    const w = i.naturalWidth, h = i.naturalHeight, l = Math.min(w, h), c = document.createElement('canvas');
    c.width = c.height = 200;
    c.getContext('2d').drawImage(i, (w - l) / 2, Math.max(0, (h - l) * 0.4), l, l, 0, 0, 200, 200);
    for (const q of [0.8, 0.6, 0.4]) { const d = c.toDataURL('image/jpeg', q); if (d.length < 30000) return d; }
    return c.toDataURL('image/jpeg', 0.25);
  } finally { URL.revokeObjectURL(url); }
}

export class Telefono {
  constructor(rete, radice, codice) { Object.assign(this, { rete, r: radice, codice, me: rete.uid, p: `${RADICE}/${codice}`, S: null, sel: {}, inviata: 0, visto: null });
    this.foto = fotoValida(mem.get('cdn_foto')) ? mem.get('cdn_foto') : null;
    if (this.foto) registraFoto(this.me, this.foto); }
  async avvia() {
    if (!await this.rete.get(`${this.p}/host`)) {
      this.r.innerHTML = `<div class="ben"><h1>Carte di Natale</h1><div class="box"><h2>Codice non trovato</h2><p>Non c'è nessun tavolo con il codice <b>${esc(this.codice)}</b>.</p><a class="b oro" href="./">Inserisci un altro codice</a></div></div>`;
      return;
    }
    const io = await this.rete.get(`${this.p}/giocatori/${this.me}`);
    if (io?.nome) this.entra(); else this.chiediNome();
    this.rete.onConnessione = (ok) => document.body.classList.toggle('scollegato', !ok);
  }
  // le facce tra cui scegliere (quelle già prese da altri sono spente) e il selfie
  scelta(mia, prese) {
    const io = this.foto ? `<i class="faccia selfie"><img src="${this.foto}" alt=""></i>` : '<i class="faccia"><svg viewBox="0 0 100 100"><path d="M18 34 H34 L40 24 H60 L66 34 H82 Q88 34 88 40 V72 Q88 78 82 78 H18 Q12 78 12 72 V40 Q12 34 18 34Z" fill="#2b6ea5" stroke="#2b1300" stroke-width="3"/><circle cx="50" cy="55" r="16" fill="#fff" stroke="#2b1300" stroke-width="3"/><circle cx="50" cy="55" r="8" fill="#2b1300"/></svg></i>';
    return `<div class="facce">${IDFACCE.map((f) => `<button data-faccia="${f}" class="${f === mia ? 'sel' : ''}" ${prese.includes(f) ? 'disabled' : ''}>${faccia(f)}</button>`).join('')}<button data-selfie class="${mia === 'foto' ? 'sel' : ''}">${io}</button></div>
      <button class="b chiaro basso" data-selfie>${this.foto ? 'Rifai il selfie' : 'Oppure fatti un selfie'}</button><input type="file" accept="image/*" capture="user" class="nascosto">`;
  }
  // collega i pulsanti della scelta; cambia(av) riceve l'id della faccia oppure 'foto'
  legaScelta(box, prese, stato, cambia) {
    const ridisegna = () => { const v = box.querySelector('.scelta-faccia'); v.innerHTML = this.scelta(stato.av, prese); lega(); };
    const lega = () => {
      box.querySelectorAll('[data-faccia]').forEach((b) => { b.onclick = () => { stato.av = b.dataset.faccia; ridisegna(); cambia?.(); }; });
      const f = box.querySelector('input[type=file]');
      box.querySelectorAll('[data-selfie]').forEach((b) => { b.onclick = () => { if (this.foto && stato.av !== 'foto' && b.parentElement.classList.contains('facce')) { stato.av = 'foto'; ridisegna(); cambia?.(); } else f.click(); }; });
      f.onchange = async () => {
        try { this.foto = await rimpicciolisci(f.files[0]); mem.set('cdn_foto', this.foto); stato.av = 'foto'; ridisegna(); cambia?.(); } catch (e) { toast('Non riesco a leggere la foto, riprova'); }
      };
    };
    lega();
  }
  async prese() {
    try { return Object.entries(JSON.parse(await this.rete.get(`${this.p}/stato`)).giocatori).filter(([u, g]) => u !== this.me && !g.bot).map(([, g]) => g.av); } catch (e) { return []; }
  }
  scheda(nome, av) {
    mem.set('cdn_faccia', av);
    const d = { nome, av, t: Date.now() };
    if (av === 'foto' && this.foto) { d.foto = this.foto; registraFoto(this.me, this.foto); }
    return this.rete.set(`${this.p}/giocatori/${this.me}`, d);
  }
  async chiediNome() {
    const prese = await this.prese(), stato = { av: mem.get('cdn_faccia') };
    if (!(stato.av === 'foto' && this.foto) && (!IDFACCE.includes(stato.av) || prese.includes(stato.av))) stato.av = IDFACCE.filter((f) => !prese.includes(f) && f !== 'stefano').sort(() => Math.random() - 0.5)[0] || IDFACCE[0];
    this.r.innerHTML = `<div class="ben entra-tel"><h1>Carte di Natale</h1><div class="sottotitolo">tavolo ${esc(this.codice)}</div><div class="box">
      <input id="nome" maxlength="14" autocomplete="nickname" placeholder="Il tuo nome" value="${esc(mem.get('cdn_nome') || mem.get('mif_nome') || '')}"><h2>Scegli la tua faccia</h2><div class="scelta-faccia">${this.scelta(stato.av, prese)}</div><button class="b oro" id="entra">Siediti al tavolo</button></div></div>`;
    this.legaScelta(this.r, prese, stato);
    const i = this.r.querySelector('#nome');
    const vai = async () => {
      const n = i.value.trim().slice(0, 14);
      if (!n) { i.focus(); return; }
      sbloccaAudio(); schermoAcceso(); mem.set('cdn_nome', n);
      await this.scheda(n, stato.av);
      this.entra();
    };
    this.r.querySelector('#entra').onclick = vai;
    i.onkeydown = (e) => { if (e.key === 'Enter') vai(); };
  }
  // toccando la propria faccia in alto si può cambiarla, anche a partita in corso
  async cambiaFaccia() {
    if (this.r.querySelector('.foglio')) return;
    const io = this.S?.giocatori[this.me];
    if (!io) return;
    const prese = await this.prese(), stato = { av: io.av.startsWith('foto:') ? 'foto' : io.av }, f = document.createElement('div');
    f.className = 'foglio';
    f.innerHTML = `<div class="ben"><div class="box"><h2>La tua faccia</h2><div class="scelta-faccia">${this.scelta(stato.av, prese)}</div><button class="b oro" id="fatto">Fatto</button></div></div>`;
    this.r.querySelector('.tel').appendChild(f);
    this.legaScelta(f, prese, stato);
    f.querySelector('#fatto').onclick = () => { this.scheda(io.chiesto || io.nome, stato.av); f.remove(); };
  }
  entra() {
    mem.set('cdn_ultima', this.codice);
    this.r.innerHTML = `<div class="tel"><header class="testa"><div id="facciaIo"></div><b id="nomeIo"></b><span id="piattoIo"></span><span id="contoIo"></span></header>
      <div class="detto" id="detto"></div><section class="alto" id="alto"></section><section class="carte" id="carte"></section><section class="sotto" id="sotto"></section>
      <div class="avv-rete">Connessione persa... riprovo</div></div>`;
    this.r.addEventListener('click', (e) => this.tocco(e));
    document.addEventListener('click', () => { sbloccaAudio(); schermoAcceso(); }, { once: true });
    this.rete.on(`${this.p}/stato`, (s) => { if (s) this.nuovo(JSON.parse(s)); });
  }
  tocco(e) {
    if (e.target.closest('#facciaIo')) { this.cambiaFaccia(); return; }
    if (this.S?.fase === 'gioco' && GIOCO[this.S.gioco].tocco?.(e, this.S, this.me)) { suona('tick'); this.disegna(); return; }
    const s = e.target.closest('[data-sel]'), r = e.target.closest('[data-r]'), rip = e.target.closest('[data-riposo]');
    if (s && this.S.chiedi) { const i = JSON.parse(s.dataset.sel); this.sel = { id: this.S.chiedi.id, i: this.sel.id === this.S.chiedi.id && this.sel.i === i ? undefined : i }; suona('tick'); this.disegna(); }
    if (r && this.S.chiedi && this.inviata !== this.S.chiedi.id) {
      const id = this.inviata = this.S.chiedi.id;
      this.manda({ tipo: 'r', q: id, v: JSON.parse(r.dataset.r), j: r.dataset.r }); // j: la stessa risposta come testo, perché il database butta via gli elenchi vuoti
      suona('offerta');
      this.disegna();
      // se la risposta si perde per strada, dopo qualche secondo si può ritoccare
      setTimeout(() => { if (this.inviata === id && this.S.chiedi?.id === id && !this.S.chiedi.fatti.includes(this.me)) { this.inviata = 0; this.disegna(); } }, 4000);
    }
    if (rip) this.manda({ tipo: 'riposo', v: rip.dataset.riposo === '1' });
  }
  manda(d) { return this.rete.push(`${this.p}/richieste`, { da: this.me, ...d }); }
  nuovo(S) {
    const prima = this.S;
    this.S = S;
    if (!S.giocatori[this.me]) { if (prima?.giocatori[this.me]) { location.reload(); return; } this.r.querySelector('#alto').innerHTML = `<div class="avviso">${Object.keys(S.giocatori).length >= 16 ? 'Il tavolo è pieno.' : 'Mi siedo al tavolo...'}</div>`; return; }
    const ch = S.chiedi, tocca = ch && ch.uids.includes(this.me) && !ch.fatti.includes(this.me);
    if (tocca && this.suonata !== ch.id && ch.tipo !== 'pronto' && !ch.muto) { this.suonata = ch.id; suona('turno'); try { navigator.vibrate?.(120); } catch (e) { /* ok */ } }
    if (this.visto !== null) for (const e of S.ev) if (e.n > this.visto && e.tipo === 'vince' && e.uids.includes(this.me)) { suona('fanfara'); coriandoli(3500, 110); }
    this.visto = S.evn;
    this.disegna();
  }
  disegna() {
    const S = this.S, io = S.giocatori[this.me], q = (i) => this.r.querySelector('#' + i), metti = (i, h) => { const e = q(i); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } };
    document.documentElement.style.setProperty('--mio', io.colore);
    metti('facciaIo', faccia(io.av));
    metti('nomeIo', esc(io.nome));
    metti('piattoIo', S.fase === 'gioco' && S.piatto ? `<small>piatto</small>${euro(S.piatto)}` : '');
    metti('contoIo', `<small>i tuoi conti</small>${euroSegno((S.conti[this.me] || 0) + (S.altri?.[this.me] || 0))}`);
    metti('detto', esc(S.mazziere.testo));
    let v;
    const N = GIOCO[S.gioco].nome, salto = `<button class="b ${io.riposo ? 'oro' : 'chiaro'} basso" data-riposo="${io.riposo ? 0 : 1}">${io.riposo ? 'Torno a giocare' : `Non gioco a ${N}`}</button>`;
    if (S.fase === 'gioco' && S.m) {
      v = GIOCO[S.gioco].tel(S, this.me, this.sel);
      const dentro = (S.m.ordine || S.m.fila || []).includes(this.me);
      if (io.riposo && !dentro) v = { alto: `<div class="avviso">Non giochi a ${N}.<small>Guarda la TV: puoi rientrare quando vuoi</small></div>`, carte: '', sotto: salto };
      else if (!dentro || S.chiedi?.tipo === 'pronto') v = { ...v, sotto: (v.sotto || '') + salto };
    }
    else {
      const G = GIOCO[S.gioco], w = S.ultimo?.vincite[this.me];
      const copertine = `<div class="cop-tel">${GIOCHI.map((g) => `<img src="${g.copertina}" alt="${g.nome}">`).join('')}</div>`;
      v = { alto: `${w ? `<div class="avviso oro">Hai vinto ${euro(w)}!</div>` : ''}<div class="avviso">${io.riposo ? `Non giochi a ${N}.` : S.menu ? 'Sei al tavolo! Sulla TV si sceglie il gioco.' : 'Sei al tavolo! Quando siete tutti, si parte dalla TV.'}</div>`,
        carte: S.menu ? copertine : `<div class="reg"><h2>${G.nome}</h2><ul>${G.regole.map((r) => `<li>${r}</li>`).join('')}</ul></div>`,
        sotto: S.menu ? '' : salto };
    }
    if (S.pausa) v = { ...v, alto: '<div class="avviso oro">In pausa</div>' };
    metti('alto', v.alto); metti('carte', v.carte || ''); metti('sotto', v.sotto || '');
    q('sotto').classList.toggle('inviata', !!S.chiedi && this.inviata === S.chiedi.id);
    q('carte').classList.toggle('inviata', !!S.chiedi && this.inviata === S.chiedi.id);
  }
}
