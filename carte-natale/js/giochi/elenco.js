// I giochi dell'app. Per aggiungerne uno: scrivere js/giochi/nuovo.js con la stessa forma e metterlo qui.
import salta from './salta.js';
import minmax from './minmax.js';
import lasvegas from './lasvegas.js';
import perlina from './perlina.js';
export const GIOCHI = [salta, minmax, lasvegas, perlina];
export const GIOCO = Object.fromEntries(GIOCHI.map((g) => [g.id, g]));
