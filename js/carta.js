// Cómo se ve una carta francesa, para los juegos de naipe.
import { PALOS, figura, nombreCarta } from './naipe51-logica.js';

const tono = c => (c.v === 0 ? 'joker' : c.p === 1 || c.p === 3 ? 'roja' : '');

export function carta(c, extra = '', atributos = '') {
  const dentro = c.v === 0 ? '<b>★</b><i>comodín</i>' : `<b>${figura(c.v)}</b><i>${PALOS[c.p]}</i>`;
  return `<button class="fr ${tono(c)} ${extra}" ${atributos} aria-label="${nombreCarta(c)}">${dentro}</button>`;
}
export const mini = c => `<span class="fr mini ${tono(c)}">${figura(c.v)}${c.v === 0 ? '' : PALOS[c.p]}</span>`;
export const ordenar = (cartas, porPalo) => [...cartas].sort(porPalo
  ? (a, b) => (a.p ?? 9) - (b.p ?? 9) || a.v - b.v
  : (a, b) => (a.v || 99) - (b.v || 99) || a.p - b.p);
