// Un giro di scommesse come a poker: bussa o punta, poi vede, lascia o rilancia. Lo usano più giochi.
import { euro } from './dati.js';
import { quote } from './giochi/minmax.js';

const attivi = (m) => m.fila.filter((u) => !m.fuori.includes(u));
// coda: chi parla, in ordine; forza(u): quanto è buona la mano (per i finti); tetto(): puntata massima possibile
export async function giroScommesse(z, m, c, { giro = 0, coda, forza, tetto = () => Infinity }) {
  const S = z.S;
  const lascia = async (u) => {
    m.fuori.push(u); m.detto[u] = 'lascio';
    z.evento('lascia', { uid: u }); z.suona('peccato'); z.di('mmLascia', { nome: z.nome(u) });
    await z.attendi(1000);
    const r = attivi(m);
    if (r.length === 2 && m.fila.length > 2) z.di('mmDue', { nome: z.nome(r[0]), altro: z.nome(r[1]) });
  };
  Object.assign(m, { fase: 'puntata', giro, quota: 0, messo: {}, rilanci: 0, detto: {}, chi: null });
  z.salva();
  const dopo = (u) => { const a = attivi(m), i = a.indexOf(u); return [...a.slice(i + 1), ...a.slice(0, i)]; };
  while (coda.length && attivi(m).length > 1) {
    const u = coda.shift(), T = tetto(), Q = quote(c).filter((x) => x <= T);
    if (!Q.length) Q.push(Math.min(c.quotaMin, T));
    m.chi = u;
    z.suona('turno');
    const deve = m.quota - (m.messo[u] || 0);
    if (!m.quota) {
      if (Math.random() < 0.6) z.di('lvParla', { nome: z.nome(u) });
      const v = await z.chiedi(u, 'apre', { quote: Q }, {
        valida: (_, x) => (x === 'passa' || Q.includes(x) ? x : undefined), predef: () => 'passa',
        bot: () => { const f = forza(u); return f > 0.45 && Math.random() < 0.65 ? Q[Math.min(Q.length - 1, Math.floor(Math.random() * f * Q.length))] : 'passa'; },
      });
      if (v === 'passa') { m.detto[u] = 'busso'; z.suona('martello'); z.evento('bussa', { uid: u }); z.di('lvPassa', { nome: z.nome(u) }); await z.attendi(650); continue; }
      m.quota = v; m.messo[u] = v; z.paga(u, v); m.detto[u] = euro(v);
      z.evento('punta', { uid: u, v }); z.suona('moneta');
      await z.di(v >= c.quotaMax && c.quotaMax >= 2 * c.quotaMin ? 'mmQuotaAlta' : 'mmQuota', { nome: z.nome(u), cifra: v });
      coda = dopo(u); // devono rispondere tutti, anche chi aveva bussato
      continue;
    }
    const ril = m.rilanci < c.rilanci ? Q.slice(0, 4).map((x) => m.quota + x).filter((x) => x <= T) : [];
    const v = await z.chiedi(u, 'vede', { deve, ril }, {
      valida: (_, x) => (x === 'vede' || x === 'lascia' || ril.includes(x) ? x : undefined), predef: () => 'lascia',
      bot: () => { const f = forza(u), r = Math.random(); if (f < 0.32 && r < 0.6) return 'lascia'; if (ril.length && f > 0.7 && r < 0.35) return ril[Math.floor(Math.random() * ril.length)]; return 'vede'; },
    });
    if (v === 'lascia') { await lascia(u); continue; }
    if (v === 'vede') {
      m.messo[u] = m.quota; z.paga(u, deve); m.detto[u] = 'vedo';
      z.evento('punta', { uid: u, v: deve }); z.suona('moneta'); z.di('mmPaga', { nome: z.nome(u), cifra: deve });
      await z.attendi(500);
    } else {
      const d = v - (m.messo[u] || 0);
      m.quota = v; m.messo[u] = v; m.rilanci++; z.paga(u, d); m.detto[u] = 'rilancio a ' + euro(v);
      z.evento('punta', { uid: u, v: d, ril: true }); z.suona('offerta');
      await z.di('mmRilancia', { nome: z.nome(u), cifra: v });
      coda = dopo(u);
    }
  }
  m.chi = null;
  z.salva();
  return attivi(m).length > 1;
}
// i pulsanti sul telefono
export function telScommesse(m, me, ch, tocca) {
  const bt = (v, t, cls = '') => `<button class="b ${cls}" data-r='${JSON.stringify(v)}'>${t}</button>`;
  if (tocca === 'apre') return { alto: '<div class="avviso oro">Punti o bussi?</div>', sotto: `<div class="gr">${ch.quote.map((q) => bt(q, euro(q), 'oro')).join('')}</div>${bt('passa', 'Busso', 'chiaro')}` };
  return { alto: `<div class="avviso oro">Puntata ${euro(m.quota)}${m.messo[me] ? `<small>ne hai già messi ${euro(m.messo[me])}</small>` : ''}</div>`,
    sotto: `<div class="due">${bt('lascia', 'Lascio', 'scuro')}${bt('vede', `Vedo<small>${euro(ch.deve)}</small>`, 'oro')}</div>${ch.ril.length ? `<div class="gr g${ch.ril.length}">${ch.ril.map((q) => bt(q, `<small>rilancio a</small>${euro(q)}`, 'verde')).join('')}</div>` : ''}` };
}
