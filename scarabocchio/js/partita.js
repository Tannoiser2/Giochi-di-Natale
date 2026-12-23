// La partita (gira sulla TV): giocatori, passaggio dei quaderni, tempi, svelamento, voti.
import { RADICE, nuovoCodice } from './rete.js';
import { ACCEL, FRASI, TINTE, VUOTA, caso, detto, mescola, scarabocchioFinto } from './dati.js';
import { codifica } from './tela.js';
import { parla, suona, zitto } from './suoni.js';

const CFG = { passi: 4, tempo: 90, voce: true };
export const MEMORIA = 'scar_partita';

export class Partita {
  constructor(rete, vista) { this.rete = rete; this.vista = vista; this.libri = []; this.usate = new Set(); }
  get p() { return `${RADICE}/${this.S.codice}`; }

  async nuovaStanza() {
    let cfg = CFG;
    try { cfg = { ...CFG, ...JSON.parse(localStorage.getItem('scar_cfg') || '{}') }; } catch (e) { /* ok */ }
    this.S = { codice: '', gioco: 'scarabocchio', fase: 'attesa', giro: 0, passo: 0, giocatori: {}, punti: {}, ordine: [], fatti: [], cfg };
    for (let i = 0; i < 8; i++) {
      this.S.codice = nuovoCodice();
      if (!(await this.rete.get(`${this.p}/host`))) break;
    }
    await this.rete.set(`${this.p}/host`, this.rete.uid);
    await this.rete.set(`${this.p}/created`, Date.now());
    this.ascolta(); this.salva(); this.vista.tutto(this.S);
    this.di('sala');
  }
  riprendi(m) {
    this.S = m.S; this.libri = m.libri; this.usate = new Set(m.usate); this.S.pausa = false;
    this.ascolta(); this.salva(); this.vista.tutto(this.S);
    if (this.S.fase === 'lavoro') { this.S.chiudi = false; this.S.resto = Math.max(20, this.S.resto); this.compiti(); this.regia(true); } else if (['svela', 'voto'].includes(this.S.fase)) this.regia(true);
  }
  ascolta() {
    this.rete.onFigli(`${this.p}/giocatori`, { aggiunto: (u, g) => this.entra(u, g), cambiato: (u, g) => this.entra(u, g) });
    this.rete.onFigli(`${this.p}/richieste`, { aggiunto: (id, r) => { this.rete.remove(`${this.p}/richieste/${id}`); try { this.richiesta(r); } catch (e) { console.warn(e); } } });
    if (!this.orologio) this.orologio = setInterval(() => this.battito(), 1000 / ACCEL);
  }
  salva() {
    const s = JSON.stringify(this.S);
    if (s !== this.ultimo) { this.ultimo = s; this.rete.set(`${this.p}/stato`, s)?.catch?.((e) => console.warn('stato', e)); }
    try { localStorage.setItem(MEMORIA, JSON.stringify({ S: this.S, libri: this.libri, usate: [...this.usate], t: Date.now() })); } catch (e) { /* memoria piena */ }
    this.vista.aggiorna(this.S);
  }
  nome(u) { return this.S.giocatori[u]?.nome || 'qualcuno'; }

  entra(uid, g, bot = false) {
    const S = this.S;
    if (!g?.nome || S.giocatori[uid]) return;
    const usati = Object.values(S.giocatori).map((x) => x.nome.toLowerCase());
    let nome = String(g.nome).trim().slice(0, 12) || 'Ospite';
    for (let k = 2, b = nome; usati.includes(nome.toLowerCase()); k++) nome = `${b} ${k}`;
    const n = Object.keys(S.giocatori).length;
    S.giocatori[uid] = { nome, tinta: TINTE[n % TINTE.length], bot };
    S.punti[uid] = 0;
    suona('arrivo'); this.salva();
    if (S.fase === 'attesa' && !bot) this.di('arrivo', { nome });
  }
  togli(uid) {
    if (this.S.fase !== 'attesa') return;
    delete this.S.giocatori[uid]; delete this.S.punti[uid];
    this.rete.remove(`${this.p}/giocatori/${uid}`); this.salva();
  }
  finti(n) { ['Nonna Pina', 'Zio Carlo', 'Giulia', 'Marco', 'Zia Rosa', 'Luca', 'Anna', 'Nonno Ugo', 'Sofia', 'Paolo', 'Elena', 'Matteo', 'Chiara', 'Franco', 'Irene', 'Tommaso'].slice(0, n).forEach((nome, i) => this.entra('bot' + i, { nome }, true)); }
  regola(k, v) { this.S.cfg[k] = v; if (k === 'voce' && !v) zitto(); localStorage.setItem('scar_cfg', JSON.stringify(this.S.cfg)); this.salva(); }

  // ------------------------------------------------------------ tempi
  di(k, v) { return this.parlato(detto(k, v)); }
  async parlato(t) { this.vista.fumetto(t); if (this.S.cfg.voce) await parla(t, { interrompi: true }); else await this.attendi(1200); }
  attendi(ms) {
    return new Promise((ok) => {
      let r = ms / ACCEL;
      const i = setInterval(() => { if (!this.S.pausa) r -= 100; if (r <= 0) this.salta(); }, 100);
      this.salta = () => { clearInterval(i); this.salta = null; ok(); };
    });
  }
  avanti() {
    const S = this.S;
    if (S.pausa) { this.pausa(); return; }
    if (S.fase === 'lavoro' && !S.chiudi) { S.resto = 0; this.battito(); } else if (S.fase === 'voto') { this.votoFinito?.(); } else { zitto(); this.salta?.(); }
  }
  pausa() { this.S.pausa = !this.S.pausa; this.salva(); }
  battito() {
    const S = this.S;
    if (S.pausa || !['lavoro', 'voto'].includes(S.fase) || S.chiudi) return;
    S.resto = Math.max(0, S.resto - 1);
    if (S.resto === 10 && S.fase === 'lavoro') this.di('poco');
    if (S.resto < 6 && S.resto > 0) suona('tick');
    if (S.resto === 0) {
      if (S.fase === 'voto') this.votoFinito?.();
      else { S.chiudi = true; this.salva(); setTimeout(() => this.lavoroFinito?.(), 5000 / Math.min(2, ACCEL)); }
    } else if (S.resto % 5 === 0) this.salva();
    this.vista.tempo(S);
  }

  // ------------------------------------------------------------ giro
  inizia() {
    const S = this.S, tutti = Object.keys(S.giocatori);
    if (tutti.length < 3 || !['attesa', 'fine'].includes(S.fase)) return;
    S.giro++; S.passo = 0; S.q = 0; S.ordine = mescola(tutti); S.premiata = null;
    const n = S.ordine.length;
    let passi = Math.min(S.cfg.passi, n);
    if (n > 3 && passi % 2) passi--;
    S.passi = passi;
    // a ogni passaggio i quaderni saltano di un numero diverso di posti: nessuno vede due volte lo stesso
    S.salti = [0, ...mescola([...Array(n - 1).keys()].map((x) => x + 1))].slice(0, passi);
    this.libri = S.ordine.map((u) => ({ di: u, pagine: [], opzioni: this.pesca(3) }));
    this.apriPasso(); this.regia();
  }
  pesca(k) {
    let l = FRASI.filter((f) => !this.usate.has(f));
    if (l.length < k) { this.usate.clear(); l = FRASI; }
    l = mescola(l).slice(0, k); l.forEach((f) => this.usate.add(f));
    return l;
  }
  libroDi(uid) { const S = this.S, i = S.ordine.indexOf(uid), n = S.ordine.length; return i < 0 ? -1 : (i - S.salti[S.passo] + n) % n; }
  apriPasso() {
    const S = this.S;
    S.fase = 'lavoro'; S.tipo = S.passo % 2 ? 'indovina' : 'disegna';
    S.resto = S.tipo === 'disegna' ? S.cfg.tempo : 50;
    S.fatti = []; S.chiudi = false;
    this.compiti(); this.salva();
  }
  compiti() {
    const S = this.S;
    for (const uid of S.ordine) {
      if (S.fatti.includes(uid)) continue;
      const L = this.libri[this.libroDi(uid)], ult = L.pagine[L.pagine.length - 1];
      const c = { id: `${S.codice}-${S.giro}-${S.passo}`, tipo: S.tipo };
      if (S.tipo === 'indovina') { c.dis = ult.dis; c.di = this.nome(ult.uid); } else if (S.passo === 0) c.opzioni = L.opzioni; else c.testo = ult.testo;
      if (S.giocatori[uid].bot) {
        const id = c.id;
        setTimeout(() => this.richiesta({ da: uid, tipo: 'foglio', id, frase: c.opzioni?.[0], dis: codifica(scarabocchioFinto()), testo: caso(FRASI) }), (3000 + Math.random() * 9000) / ACCEL);
      } else this.rete.set(`${this.p}/giocatori/${uid}/compito`, JSON.stringify(c));
    }
  }
  richiesta(r) {
    const S = this.S;
    if (!r || !S.giocatori[r.da]) return;
    if (r.tipo === 'foglio' && S.fase === 'lavoro' && r.id === `${S.codice}-${S.giro}-${S.passo}` && S.ordine.includes(r.da) && !S.fatti.includes(r.da)) {
      this.consegna(r.da, r); suona('matita'); this.salva();
      if (S.fatti.length === S.ordine.length) this.lavoroFinito?.();
    }
    if (r.tipo === 'voto' && S.fase === 'voto' && r.q === S.q) {
      const pg = this.libri[S.q].pagine[r.i];
      if (!pg?.uid || pg.uid === r.da) return;
      this.voti[r.da] = r.i; S.votanti = Object.keys(this.voti); this.salva();
      if (S.votanti.length >= Object.keys(S.giocatori).length) this.votoFinito?.();
    }
  }
  consegna(uid, r) {
    const S = this.S, L = this.libri[this.libroDi(uid)];
    if (S.tipo === 'disegna') {
      if (S.passo === 0) L.pagine.push({ tipo: 'frase', uid: null, testo: String(r.frase || L.opzioni[0]).trim().slice(0, 70) });
      L.pagine.push({ tipo: 'disegno', uid, dis: String(r.dis || '').slice(0, 60000) });
    } else L.pagine.push({ tipo: 'frase', uid, testo: String(r.testo || '').trim().slice(0, 70) || VUOTA });
    S.fatti.push(uid);
  }

  async regia(ripresa = false) {
    const S = this.S;
    if (S.fase === 'lavoro') {
      for (;;) {
        if (!ripresa) this.di(S.passo === 0 ? 'primo' : S.tipo);
        ripresa = false;
        if (S.fatti.length < S.ordine.length) await new Promise((ok) => { this.lavoroFinito = ok; });
        this.lavoroFinito = null;
        for (const u of S.ordine) if (!S.fatti.includes(u)) this.consegna(u, {});
        if (S.passo + 1 >= S.passi) break;
        S.passo++; this.apriPasso(); suona('campanelli');
      }
      S.fase = 'svela'; S.q = 0; this.salva(); suona('fanfara');
      await this.di('svela');
    }
    for (; S.q < this.libri.length; S.q++) {
      S.fase = 'svela'; S.voto = null; this.salva();
      await this.svela(this.libri[S.q]);
      await this.vota(this.libri[S.q]);
    }
    S.q = this.libri.length - 1;
    S.fase = 'fine'; S.voto = null; this.salva();
    suona('fanfara');
    const cl = this.classifica(), primi = cl.filter(([, v]) => v === cl[0][1]).map(([u]) => this.nome(u));
    this.di('fine', { nome: primi.length > 3 ? 'mezza famiglia' : primi.join(' e ') });
  }
  async svela(L) {
    this.vista.quaderno(L);
    await this.di('quaderno', { nome: this.nome(L.di) });
    for (const [i, pg] of L.pagine.entries()) {
      suona('gira');
      const disegno = this.vista.pagina(L, i, 2600 / ACCEL), nome = this.nome(pg.uid);
      if (pg.tipo === 'disegno') { await Promise.all([this.di(pg.dis ? 'disegno' : 'bianco', { nome }), disegno]); await this.attendi(1800); } else { await this.di(i ? 'capito' : 'frase0', { nome, testo: pg.testo }); await this.attendi(1100); }
    }
  }
  async vota(L) {
    const S = this.S;
    this.voti = {}; S.fase = 'voto'; S.votanti = []; S.resto = 25; S.chiudi = false;
    S.voto = L.pagine.map((p, i) => ({ i, uid: p.uid, tipo: p.tipo, testo: p.testo || '' })).filter((p) => p.uid);
    this.vista.voto(L); this.salva(); this.di('voto');
    for (const [u, g] of Object.entries(S.giocatori)) if (g.bot) setTimeout(() => { const o = S.voto?.filter((p) => p.uid !== u); if (o?.length) this.richiesta({ da: u, tipo: 'voto', q: S.q, i: caso(o).i }); }, (1500 + Math.random() * 5000) / ACCEL);
    await new Promise((ok) => { this.votoFinito = ok; });
    this.votoFinito = null; S.fase = 'svela'; S.voto = null;
    const cuori = {};
    for (const i of Object.values(this.voti)) { cuori[i] = (cuori[i] || 0) + 1; const pg = L.pagine[i]; S.punti[pg.uid] = (S.punti[pg.uid] || 0) + 1; }
    L.cuori = cuori;
    this.salva(); this.vista.cuori(L); suona(Object.keys(cuori).length ? 'offerta' : 'peccato');
    const top = Math.max(0, ...Object.values(cuori)), nomi = Object.keys(cuori).filter((i) => cuori[i] === top).map((i) => this.nome(L.pagine[i].uid));
    await this.di(top ? 'premiato' : 'nessuno', { nome: [...new Set(nomi)].join(' e ') });
    await this.attendi(1500);
  }
  classifica() { return Object.entries(this.S.punti).filter(([u]) => this.S.giocatori[u]).sort((a, b) => b[1] - a[1]); }
  migliore() {
    let m = null;
    for (const L of this.libri) L.pagine.forEach((pg, i) => { const c = L.cuori?.[i] || 0; if (pg.tipo === 'disegno' && pg.dis && (!m || c > m.c)) m = { pg, c, titolo: L.pagine[i - 1].testo }; });
    return m;
  }
  sala() { const S = this.S; S.fase = 'attesa'; for (const u in S.punti) S.punti[u] = 0; this.salva(); this.vista.tutto(S); }
}
