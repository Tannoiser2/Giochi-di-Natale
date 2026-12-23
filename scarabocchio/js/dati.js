const q = new URLSearchParams(location.search);
// ?veloce=N accelera i tempi (solo per le prove automatiche)
export const ACCEL = Math.max(1, Number(q.get('veloce') || 1));
export const TINTE = ['#d0262e', '#1d6fd1', '#2f9e4f', '#e07b12', '#7a3fb0', '#0f8f8f', '#c2387e', '#8b5a2b', '#4a5bd4', '#6b8e23', '#b5452c', '#33658a', '#a8326f', '#3c7a57', '#9a6b00', '#5b4b8a'];
export function mescola(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
export const caso = (a) => a[Math.floor(Math.random() * a.length)];

// Le frasi da disegnare: se ne possono aggiungere quante se ne vuole, una per riga.
export const FRASI = `Babbo Natale incastrato nel camino
La nonna che lancia il panettone
Una renna che guida la macchina
Il gatto che distrugge l'albero di Natale
Un pupazzo di neve al mare
La Befana senza benzina
Un elfo in sciopero
Lo zio che dorme sul divano dopo pranzo
Una guerra di tortellini
Il pandoro che litiga col panettone
Un capitone che scappa dalla vasca
Babbo Natale a dieta
Una renna con il raffreddore
Il cane che ha mangiato l'arrosto
Un regalo orribile
I Re Magi che hanno sbagliato strada
Una slitta in divieto di sosta
Il presepe invaso dai dinosauri
Un angelo che ha paura delle altezze
La suocera sulle montagne russe
Un pinguino che fa il cameriere
Il nonno che balla la techno
Un polpo che gioca a tennis
Una mucca sulla luna
Un vampiro dal dentista
Un fantasma che si è perso il lenzuolo
Un elefante sull'altalena
Una giraffa in ascensore
Un cavallo che mangia gli spaghetti
Il Colosseo fatto di pizza
La torre di Pisa che cade
Un gladiatore al supermercato
Un pesce che va in bicicletta
Un drago che accende il barbecue
Una strega che passa l'aspirapolvere
Un robot innamorato
Un maiale con le ali
Un pirata sul gommone
Un astronauta che porta a spasso il cane
Una zanzara gigante
Un dinosauro che lava i piatti
Una gallina che guarda la partita
Un unicorno in tangenziale
Un coccodrillo dal parrucchiere
Un topo che ruba il formaggio
King Kong sul campanile
Un matrimonio sott'acqua
Un cactus che vuole un abbraccio
Un cuoco che piange sulle cipolle
Una lumaca che vince la gara
Un orso in pigiama
Il papà che monta un mobile
La mamma che cerca gli occhiali che ha in testa
Un gelato che si scioglie nel deserto
Un ladro che inciampa
Un vigile che fa la multa a un cavallo
Una sirena in piscina
Un cammello sugli sci
Un tacchino che scappa dal forno
Una zuppa con il pelo dentro
Un supereroe con il mal di pancia
Un barbiere che ha sbagliato taglio
Il lupo travestito da nonna
Una pecora che conta gli uomini
Un pallone nella finestra del vicino
Una fila infinita alle poste
Uno squalo nella vasca da bagno
Un alieno che assaggia la carbonara
Un canguro postino
Un leone vegetariano
Una mummia che ha finito la carta igienica
Un gufo che non riesce a dormire
Un re seduto sul trono sbagliato
Una papera al semaforo
Un tuffo di pancia
Un caffè troppo forte
Il karaoke della zia
Una valigia che non si chiude
Un ombrello rovesciato dal vento
Una scimmia che pilota l'aereo
Un cane che porta a spasso il padrone
Una partita a carte finita male
Un selfie con il leone
Un pescatore che pesca una scarpa
Una tartaruga con il motore
Il sole con gli occhiali da sole
Un violinista sul tetto
Una sposa che scappa in moto
Un gatto che fa yoga
Un bambino che ha dipinto il muro
Il tappo dello spumante sul lampadario
Un brindisi finito male
La tavolata dei parenti
Una fetta di anguria gigante
Un cowboy su una pecora
Un mago che ha perso il coniglio
Un vulcano che erutta polenta
Un polpettone volante
Il frigorifero a mezzanotte
Un sub in una boccia per pesci
Una lavatrice che mangia i calzini
Un vecchio telefono che squilla
Una nave dentro la bottiglia
Un orologio in ritardo
Il cenone di Capodanno dei cani
Una coda di macchine davanti al presepe
Un ghiro che non si vuole svegliare
Un'ape allergica ai fiori
Un trattore in Formula Uno
Un portiere che si è addormentato
Una statua che starnutisce
Un piccione che ruba il panino
Un materassino bucato
Un fachiro sul letto morbido
Una mela con il verme
Un arbitro inseguito dai tifosi
Un nonno sullo skateboard
La letterina a Babbo Natale lunga dieci metri
Un pattinatore sul ghiaccio che cade
La dentiera nel bicchiere`.split('\n');

export const DETTI = {
  sala: ['Prendete il telefono e inquadrate il quadretto!', 'Non serve saper disegnare. Anzi, meglio di no.'],
  arrivo: ['Ecco {nome}! Matita pronta?', 'Benvenuto a {nome}, il nuovo Picasso.', '{nome} è dei nostri!', 'È arrivato il talento di {nome}. Speriamo.'],
  primo: ['Scegliete una frase e disegnatela. Niente parole nel disegno!'],
  disegna: ['Disegnate quello che c\'è scritto. Come viene, viene!', 'Matite in mano: disegnate la frase che vi è arrivata!'],
  indovina: ['Che cosa sarà mai? Scrivete quello che vedete!', 'Guardate il disegno e scrivete che cos\'è. Senza chiedere all\'artista!'],
  poco: ['Dieci secondi!', 'Sbrigatevi, mancano dieci secondi!'],
  svela: ['Fogli in tavola! Vediamo che cosa avete combinato.'],
  quaderno: ['Apriamo il quaderno di {nome}.', 'Tocca al quaderno di {nome}.', 'E adesso, il quaderno di {nome}.'],
  frase0: ['La frase era: {testo}.', 'Si parte da: {testo}.'],
  disegno: ['{nome} l\'ha disegnata così.', 'Ecco il capolavoro di {nome}.', '{nome} ha fatto del suo meglio.', 'E {nome} ha disegnato questo.'],
  capito: ['{nome} ci ha visto: {testo}.', 'E {nome} ha scritto: {testo}.', 'Secondo {nome} era: {testo}.'],
  bianco: ['{nome} ha lasciato il foglio bianco. Arte moderna!'],
  voto: ['Votate dal telefono la pagina più bella!', 'Qual è la pagina che vi ha fatto ridere di più? Votate!'],
  premiato: ['Il pubblico ha scelto {nome}!', 'Applausi per {nome}!'],
  nessuno: ['Nessun voto? Che pubblico difficile!'],
  fine: ['Lo Scarabocchio d\'oro va a {nome}! Complimenti!'],
};
export const detto = (k, v = {}) => caso(DETTI[k]).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
export const VUOTA = 'Non ci ho capito niente';

// Disegni dei giocatori finti (solo prove con ?bot=N)
export function scarabocchioFinto() {
  const T = [], cerchio = (c, s, x, y, r) => { const p = []; for (let a = 0; a <= 20; a++) p.push(x + r * Math.cos(a * 0.32), y + r * Math.sin(a * 0.32) * (0.9 + Math.random() * 0.2)); T.push({ c, s, p }); };
  const linea = (c, s, ...p) => T.push({ c, s, p: p.map((v) => v + Math.random() * 20 - 10) });
  const k = Math.floor(Math.random() * 4);
  if (k === 0) { cerchio(0, 1, 500, 330, 110); cerchio(0, 1, 500, 610, 180); cerchio(0, 1, 460, 300, 8); cerchio(0, 1, 540, 300, 8); linea(3, 2, 500, 335, 590, 350); linea(9, 1, 330, 560, 180, 430); linea(9, 1, 670, 560, 830, 430); linea(2, 2, 400, 440, 600, 440); }
  if (k === 1) { linea(5, 2, 500, 150, 300, 420, 700, 420, 500, 150); linea(5, 2, 500, 300, 240, 640, 760, 640, 500, 300); linea(9, 3, 500, 700, 500, 830); cerchio(2, 2, 420, 400, 12); cerchio(4, 2, 560, 560, 12); cerchio(4, 1, 500, 130, 40); }
  if (k === 2) { linea(0, 1, 250, 450, 250, 800, 750, 800, 750, 450); linea(2, 2, 200, 460, 500, 220, 800, 460, 200, 460); linea(9, 2, 450, 800, 450, 620, 550, 620, 550, 800); cerchio(4, 2, 830, 160, 70); }
  if (k === 3) { cerchio(0, 1, 500, 260, 100); linea(0, 1, 500, 360, 500, 650); linea(0, 1, 500, 450, 330, 380); linea(0, 1, 500, 450, 690, 330); linea(0, 1, 500, 650, 390, 850); linea(0, 1, 500, 650, 620, 850); linea(2, 1, 455, 290, 500, 320, 545, 290); cerchio(6, 2, 760, 250, 70); }
  return T;
}
