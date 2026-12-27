// I giochi dell'app. Per aggiungerne uno: scrivere js/giochi/nuovo.js con la stessa forma e metterlo qui.
import tombola from './tombola.js';
import salta from './salta.js';
import minmax from './minmax.js';
import lasvegas from './lasvegas.js';
import perlina from './perlina.js';
import trentuno from './trentuno.js';
import bestia from './bestia.js';
import sette from './sette.js';
import roulette from './roulette.js';
export const GIOCHI = [tombola, roulette, salta, minmax, sette, bestia, trentuno, lasvegas, perlina];
export const GIOCO = Object.fromEntries(GIOCHI.map((g) => [g.id, g]));
