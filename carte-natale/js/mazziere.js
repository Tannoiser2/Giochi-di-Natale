// Il mazziere: motore comune a tutti i giochi. Gira sulla TV ed è l'unico che scrive lo stato.
// Un gioco (js/giochi/*.js) descrive solo le sue regole usando domanda(), di(), evento(), paga() e incassa().
import { RADICE, nuovoCodice } from './rete.js';
import { ACCEL, COLORI, MAX_GIOCATORI, euro, euroParlato, generatore, caso } from './dati.js';
import { IDFACCE, registraFoto, fotoValida } from './facce.js';
import { FRASI } from './frasi.js';
import { GIOCHI, GIOCO } from './giochi/elenco.js';
import { segna, riepilogo } from '../../js/serata.js';
import { parla, zitto, suona } from './suoni.js';

const SALVA = 'cdn_partita';
const FACCE_FINTI = ['nonna', 'zio', 'zia', 'nonno', 'bimbo', 'ragazza', 'mamma', 'papa', 'bimba', 'ragazzo', 'gatto', 'elfo', 'renna', 'babbo', 'pupazzo', 'cane'];
const FINTI = ['Nonna Pina', 'Zio Gino', 'Zia Carla', 'Nonno Beppe', 'Cugino Leo', 'Marta', 'Zia Rosa', 'Tonino', 'Lucia', 'Nando', 'Ada', 'Ciro', 'Gina', 'Ugo', 'Pia', 'Remo'];
class Interrotto extends Error {}

export class Mazziere {
  constructor(rete, vista) {
    Object.assign(this, { rete, vista, S: null, log: [], replay: [], avanti: false, stop: false, inCorso: false, risposte: null });
    this.codaVoce = Promise.resolve(); this.nVoce = 0; this.taglio = 0;
  }
  get p() { return `${RADICE}/${this.codice}`; }

  // ---------------------------------------------------------------- stanza
  async nuovaStanza() {
    let codice;
    for (let i = 0; i < 8; i++) { codice = nuovoCodice(); if (!await this.rete.get(`${RADICE}/${codice}/host`)) break; }
    // il tavolo vecchio si cancella dal server, selfie compresi
    const prima = Mazziere.salvata()?.codice;
    if (prima && prima !== codice) try { await this.rete.remove(`${RADICE}/${prima}`); } catch (e) { /* non era nostro */ }
    this.codice = codice;
    await this.rete.set(`${this.p}/host`, this.rete.uid);
    await this.rete.set(`${this.p}/created`, Date.now());
    let salvate = {};
    try { salvate = JSON.parse(localStorage.getItem('cdn_cfg') || '{}'); } catch (e) { /* ok */ }
    const cfg = { voce: true, ritmo: 1, tempo: 0, ...(salvate.cfg || {}) };
    for (const g of GIOCHI) cfg[g.id] = { ...g.cfg, ...(cfg[g.id] || {}) };
    this.S = {
      v: 1, app: 'carte', codice, fase: 'sala', menu: true, gioco: salvate.gioco && GIOCO[salvate.gioco] ? salvate.gioco : GIOCHI[0].id, cfg,
      giocatori: {}, conti: {}, versato: {}, piatto: 0, m: null, chiedi: null, nq: 0, partite: 0, ultimo: null,
      mazziere: { testo: '', posa: 'saluta', n: 0 }, ev: [], evn: 0, pausa: false,
    };
    this.ascolta();
    this.fotografa();
    this.salva();
    this.vista.aggiorna(this.S);
    this.di('benvenuto');
  }
  static salvata() { try { return JSON.parse(localStorage.getItem(SALVA) || 'null'); } catch (e) { return null; } }

  // La TV si è ricaricata: si riparte dalla foto di inizio mano e si rifanno in un lampo le mosse già fatte
  async riprendi(f) {
    if (!f || await this.rete.get(`${RADICE}/${f.codice}/host`) !== this.rete.uid) return false;
    this.codice = f.codice;
    this.S = f.S;
    // i numeri di eventi, frasi e domande devono andare avanti rispetto a quelli già visti dai telefoni
    let ora = null;
    try { ora = JSON.parse(await this.rete.get(`${this.p}/stato`) || 'null'); } catch (e) { /* ok */ }
    if (ora) { this.S.evn = Math.max(this.S.evn, ora.evn); this.S.nq = Math.max(this.S.nq, ora.nq); this.S.mazziere.n = Math.max(this.S.mazziere.n, ora.mazziere.n); }
    this.S.pausa = false; this.S.chiedi = null;
    this.ascolta();
    if (this.S.fase === 'gioco') { this.replay = f.log || []; this.seme = f.seme; this.log = []; this.regia(true); }
    else { this.salva(); this.vista.aggiorna(this.S); }
    return true;
  }
  fotografa() {
    this.foto = JSON.stringify(this.S);
    this.log = [];
    this.scriviFoto();
  }
  scriviFoto() {
    try { localStorage.setItem(SALVA, JSON.stringify({ codice: this.codice, t: Date.now(), seme: this.seme, log: this.log, S: JSON.parse(this.foto) })); } catch (e) { /* ok */ }
  }
  ascolta() {
    const g = (u, x) => this.nuovoGiocatore(u, x);
    this.rete.onFigli(`${this.p}/giocatori`, { aggiunto: g, cambiato: g });
    this.rete.onFigli(`${this.p}/richieste`, { aggiunto: (k, r) => { this.rete.remove(`${this.p}/richieste/${k}`); this.richiesta(r); } });
  }
  // tra una partita e l'altra i conti del tavolo vanno in quelli della serata, e da lì si legge quanto si è fatto negli altri giochi
  serata() {
    const S = this.S;
    if (S.fase !== 'sala' || S.piatto) return;
    const conti = S.contiVeri || S.conti, voci = {};
    for (const [u, g] of Object.entries(S.giocatori)) if (!g.bot) voci[u] = { nome: g.nome, colore: g.colore, c: conti[u] || 0 };
    segna(`carte:${this.codice}`, voci);
    S.altri = {};
    if (!S.contiVeri) for (const p of riepilogo().gente) for (const u of p.uids) if (S.giocatori[u] && p.tot !== S.conti[u]) S.altri[u] = p.tot - S.conti[u];
  }
  salva() {
    if (this._salva || this.replay.length) return;
    this._salva = setTimeout(() => {
      this._salva = null;
      this.serata();
      this.rete.set(`${this.p}/stato`, JSON.stringify(this.S));
      this.vista.aggiorna(this.S);
    }, 30);
  }

  // ---------------------------------------------------------------- giocatori
  nome(u) { return this.S.giocatori[u]?.nome || 'qualcuno'; }
  ordine() { return Object.entries(this.S.giocatori).sort((a, b) => a[1].ord - b[1].ord).map(([u]) => u); }
  presenti() { return this.ordine().filter((u) => !this.S.giocatori[u].riposo); }
  nuovoGiocatore(uid, g) {
    const S = this.S;
    if (!g?.nome) return;
    const nome = String(g.nome).trim().slice(0, 14) || 'Ospite';
    const unico = () => { const usati = Object.entries(S.giocatori).filter(([u]) => u !== uid).map(([, x]) => x.nome.toLowerCase()); let n = nome; for (let i = 2; usati.includes(n.toLowerCase()); i++) n = `${nome} ${i}`; return n; };
    // la faccia chiesta se è libera, altrimenti la prima che avanza
    const libera = (f) => IDFACCE.includes(f) && !Object.entries(S.giocatori).some(([u, x]) => u !== uid && x.av === f && (g.bot || !x.bot));
    if (!g.bot) registraFoto(uid, g.foto);
    const selfie = fotoValida(g.foto) ? `foto:${uid}:${Number(g.t) || 0}` : null;
    const scegli = () => selfie || (libera(g.av) ? g.av : IDFACCE.find(libera) || IDFACCE[0]);
    if (S.giocatori[uid]) {
      const nuova = selfie || (libera(g.av) ? g.av : null);
      if (nuova && S.giocatori[uid].av !== nuova) { S.giocatori[uid].av = nuova; this.dopoGiocatori(); } else if (selfie) this.vista.aggiorna(S);
      if (S.giocatori[uid].chiesto !== nome) { Object.assign(S.giocatori[uid], { nome: unico(), chiesto: nome }); this.dopoGiocatori(); }
      return;
    }
    // a tavolo pieno un ospite vero prende il posto di un finto
    if (Object.keys(S.giocatori).length >= MAX_GIOCATORI) { const f = this.finti().length; if (!g.bot && f && S.fase !== 'gioco') this.impostaFinti(f - 1); else return; }
    const usati = Object.values(S.giocatori).map((x) => x.colore);
    S.giocatori[uid] = { nome: unico(), chiesto: nome, av: scegli(), colore: COLORI.find((c) => !usati.includes(c)) || COLORI[0], ord: Math.max(-1, ...Object.values(S.giocatori).map((x) => x.ord)) + 1, bot: !!g.bot };
    if (!g.bot) for (const [u, x] of Object.entries(S.giocatori)) if (x.bot && x.av === S.giocatori[uid].av) x.av = IDFACCE.find((f) => !Object.values(S.giocatori).some((y) => y.av === f)) || x.av;
    S.conti[uid] ??= 0;
    this.dopoGiocatori();
    if (!g.bot) this.di('arrivo', { nome: S.giocatori[uid].nome });
  }
  // l'elenco dei giocatori cambia anche a mano in corso: va aggiornata pure la foto da cui si riparte
  dopoGiocatori() {
    if (this.foto) {
      const f = JSON.parse(this.foto);
      f.giocatori = this.S.giocatori;
      for (const u of Object.keys(this.S.giocatori)) f.conti[u] ??= 0;
      this.foto = JSON.stringify(f);
      this.scriviFoto();
    }
    this.salva();
  }
  togli(uid) {
    const S = this.S;
    if (S.fase === 'gioco') return;
    if (S.giocatori[uid].bot) {
      if (this.finti().length === 1) { this.impostaFinti(0); return; }
      delete S.giocatori[uid]; delete S.conti[uid]; this.fotografa(); this.salva(); return;
    }
    // chi ha soldi in ballo resta nei conti della serata: si mette solo a riposo
    if (S.conti[uid]) { S.giocatori[uid].riposo = true; } else { delete S.giocatori[uid]; delete S.conti[uid]; this.rete.remove(`${this.p}/giocatori/${uid}`); }
    this.dopoGiocatori();
  }
  // riposo: 'gioco' = salta solo questo gioco (rientra da solo quando se ne sceglie un altro), true = se n'è andato
  riposo(uid, v = !this.S.giocatori[uid]?.riposo) {
    const g = this.S.giocatori[uid], ch = this.S.chiedi;
    if (!g) return;
    g.riposo = v ? 'gioco' : false;
    if (v && ch?.tipo === 'pronto') this.risposte?.(uid, ch.id, 1);
    this.dopoGiocatori();
  }
  // Giocatori finti per le prove. Prima di farli sedere si mettono da parte i conti veri della serata:
  // quando se ne va l'ultimo finto tornano quelli, e le partite di prova non contano.
  finti() { return this.ordine().filter((u) => this.S.giocatori[u].bot); }
  impostaFinti(n) {
    const S = this.S;
    if (S.fase === 'gioco') return;
    const ci = this.finti(), veri = Object.keys(S.giocatori).length - ci.length;
    n = Math.max(0, Math.min(MAX_GIOCATORI - veri, n));
    if (n && !ci.length) S.contiVeri = { ...S.conti };
    for (const u of ci.slice(n)) { delete S.giocatori[u]; delete S.conti[u]; }
    for (let i = 1, k = ci.length; k < n; i++) if (!S.giocatori['bot' + i]) { this.nuovoGiocatore('bot' + i, { nome: FINTI[i - 1], av: FACCE_FINTI[i - 1], bot: true }); k++; }
    if (!n && S.contiVeri) { for (const u of Object.keys(S.conti)) S.conti[u] = S.contiVeri[u] || 0; delete S.contiVeri; S.ultimo = null; }
    this.fotografa();
    this.salva();
  }

  // ---------------------------------------------------------------- soldi
  paga(uid, c) { const S = this.S; S.conti[uid] -= c; S.piatto += c; S.versato[uid] = (S.versato[uid] || 0) + c; }
  incassa(uid, c) { this.S.conti[uid] += c; this.S.piatto -= c; }

  // ---------------------------------------------------------------- parole
  di(tipo, d = {}, { posa } = {}) {
    if (this.replay.length) return Promise.resolve();
    const el = FRASI[tipo];
    if (!el) { console.warn('frase mancante', tipo); return Promise.resolve(); }
    const [pose, frasi] = el, S = this.S;
    // non ripete le ultime frasi dello stesso tipo né l'ultima posa
    const dette = ((this.dette ||= {})[tipo] ||= []);
    const scelte = frasi.filter((f) => !dette.includes(f));
    const f = caso(scelte.length ? scelte : frasi);
    dette.push(f);
    if (dette.length > Math.floor(frasi.length * 0.6)) dette.shift();
    const p1 = pose.filter((x) => x !== S.mazziere.posa);
    const metti = (voce) => { const t = f.replace(/\{(\w+)\}/g, (_, k) => (typeof d[k] === 'number' && k === 'cifra' ? (voce ? euroParlato(d[k]) : euro(d[k])) : d[k] ?? '')); return t[0].toUpperCase() + t.slice(1); };
    S.mazziere = { testo: metti(false), posa: posa || caso(p1.length ? p1 : pose), n: S.mazziere.n + 1 };
    this.salva();
    const id = ++this.nVoce, testo = metti(true);
    const ora = () => (id <= this.taglio || this.nVoce - id >= 2 ? null : Promise.race([parla(testo), new Promise((r) => setTimeout(r, 12000))]));
    const fine = this.codaVoce.then(ora, ora);
    this.codaVoce = fine.catch(() => null);
    this.vista.mazziere(this.S.mazziere, fine);
    return fine;
  }
  zittisci() { this.taglio = this.nVoce; zitto(); }

  // ---------------------------------------------------------------- tempo, eventi, domande
  controlla() { if (this.stop) throw new Interrotto(); }
  async attendi(ms) {
    if (this.replay.length) return;
    const fine = Date.now() + ms / (this.S.cfg.ritmo || 1) / ACCEL;
    while (Date.now() < fine || this.S.pausa) {
      this.controlla();
      if (this.avanti) { this.avanti = false; return; }
      await new Promise((r) => setTimeout(r, Math.min(60, Math.max(1, fine - Date.now()))));
    }
    this.controlla();
  }
  evento(tipo, d = {}) {
    if (this.replay.length) return;
    const e = { n: ++this.S.evn, tipo, ...d };
    this.S.ev = [...this.S.ev, e].slice(-10);
    this.vista.evento(e, this.S);
    this.salva();
  }
  // Chiede qualcosa a uno o più giocatori e aspetta le risposte.
  // Con durata (ms) la domanda è una finestra a tempo: chi non risponde resta fuori, e basta(risposte) la chiude prima.
  // valida(uid, v) torna la risposta ripulita oppure undefined; predef(uid) è la mossa di chi non risponde.
  async domanda(uids, tipo, dati, { valida, predef, bot, umani = false, durata = 0, basta } = {}) {
    this.controlla();
    if (this.replay.length) { const r = this.replay.shift(); this.log.push(r); if (!this.replay.length) this.salva(); return r; }
    const S = this.S, out = {};
    this.avanti = false;
    S.chiedi = { id: ++S.nq, tipo, uids, fatti: [], ...dati };
    const mio = S.chiedi;
    this.risposte = (uid, id, v) => {
      if (id !== mio.id || !uids.includes(uid) || uid in out || S.pausa) return;
      const x = valida(uid, v);
      if (x === undefined) return;
      out[uid] = x;
      mio.fatti.push(uid);
      this.salva();
    };
    this.salva();
    for (const u of uids) {
      if (!S.giocatori[u]?.bot) continue;
      if (umani) { out[u] = predef(u); mio.fatti.push(u); continue; }
      setTimeout(() => { const id = mio.id; const t = setInterval(() => { if (S.pausa && !this.stop) return; clearInterval(t); this.risposte?.(u, id, bot ? bot(u) : predef(u)); }, 50); }, (900 + Math.random() * 1500) / ACCEL);
    }
    let passati = 0, sveglia = false, chiacchiera = false, prima = Date.now();
    const limite = (S.cfg.tempo || 0) * 1000;
    while (uids.some((u) => !(u in out))) {
      await new Promise((r) => setTimeout(r, 40));
      this.controlla();
      if (basta?.(out)) break;
      const ora = Date.now();
      if (!S.pausa) passati += (ora - prima) * ACCEL;
      prima = ora;
      if (durata) { if (passati > durata || this.avanti) { this.avanti = false; break; } continue; }
      if (!chiacchiera && !umani && uids.length === 1 && passati > 11000) { chiacchiera = true; this.di('chiacchiere', { nome: this.nome(uids[0]) }); }
      if (!sveglia && !umani && passati > (limite ? limite * 0.6 : 25000)) {
        sveglia = true;
        const m = uids.filter((u) => !(u in out));
        this.di(m.length === 1 ? 'sveglia' : 'svegliaTutti', { nome: this.nome(m[0]) });
      }
      if (this.avanti || (limite && !umani && passati > limite)) {
        this.avanti = false;
        for (const u of uids) if (!(u in out)) out[u] = predef(u);
      }
    }
    this.risposte = null;
    S.chiedi = null;
    this.log.push(out);
    this.scriviFoto();
    this.salva();
    return out;
  }
  async chiedi(uid, tipo, dati, opz) { return (await this.domanda([uid], tipo, dati, opz))[uid]; }

  richiesta(r) {
    if (!r || !this.S?.giocatori[r.da]) return;
    if (r.tipo === 'r') this.risposte?.(r.da, r.q, r.v);
    else if (r.tipo === 'riposo') this.riposo(r.da, !!r.v);
  }

  // ---------------------------------------------------------------- comandi dalla TV
  salvaCfg() { try { localStorage.setItem('cdn_cfg', JSON.stringify({ gioco: this.S.gioco, cfg: this.S.cfg })); } catch (e) { /* ok */ } }
  cfg(k, v) { this.S.cfg[k] = v; this.salvaCfg(); this.dopoCfg(); }
  cfgGioco(k, v) { this.S.cfg[this.S.gioco][k] = v; this.salvaCfg(); this.dopoCfg(); }
  scegliGioco(id) { if (this.S.fase !== 'gioco' && GIOCO[id]) { if (id !== this.S.gioco) for (const g of Object.values(this.S.giocatori)) if (g.riposo === 'gioco') g.riposo = false; this.S.gioco = id; this.S.menu = false; this.salvaCfg(); this.dopoCfg(); this.zittisci(); this.di('scelto_' + id); } }
  // «Cambia gioco»: il tavolo resta aperto con giocatori e conti, e si torna alla pagina principale a scegliere
  apriMenu() { if (this.S.fase === 'gioco') return; this.S.menu = true; this.S.ultimo = null; this.dopoCfg(); this.zittisci(); setTimeout(() => this.vista.casa?.(), 350); }
  dopoCfg() { if (this.S.fase !== 'gioco') this.fotografa(); this.salva(); }
  pausa(v = !this.S.pausa) { this.S.pausa = v; if (v) this.zittisci(); this.salva(); }
  saltaAvanti() { this.avanti = true; this.zittisci(); }
  interrompi() { if (this.S.fase === 'gioco') { this.stop = true; this.S.pausa = false; this.zittisci(); } }

  inizia() {
    const S = this.S, G = GIOCO[S.gioco];
    if (this.inCorso || S.fase === 'gioco') return;
    if (this.presenti().length < G.min) { this.di('pochi', { k: G.min }); return; }
    S.fase = 'gioco'; S.versato = {}; S.m = null; S.ultimo = null;
    this.regia(false);
  }
  async regia(ripresa) {
    this.inCorso = true; this.stop = false;
    const S = this.S, G = GIOCO[S.gioco];
    try {
      if (!ripresa) await G.prepara(this);
      let ancora = true, prima = ripresa;
      while (ancora) {
        if (!prima) { await G.arrivi?.(this); this.seme = Math.floor(Math.random() * 2 ** 32); this.fotografa(); }
        prima = false;
        this.rnd = generatore(this.seme);
        ancora = await G.mano(this);
      }
      S.partite++;
    } catch (e) {
      if (!(e instanceof Interrotto)) { console.error(e); window.__errore = String(e.stack || e); }
      // partita interrotta: ognuno si riprende quello che aveva messo nel piatto
      for (const [u, c] of Object.entries(S.versato)) S.conti[u] += c;
      if (Object.values(S.versato).some(Boolean)) setTimeout(() => this.di('annullata'), 100);
    }
    this.replay = [];
    S.versato = {}; S.piatto = 0; S.m = null; S.chiedi = null; S.fase = 'sala'; this.stop = false; this.avanti = false; this.risposte = null;
    this.inCorso = false;
    this.fotografa();
    this.salva();
  }
  suona(n) { if (!this.replay.length) suona(n); }
}
