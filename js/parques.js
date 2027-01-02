// Pantalla del parqués: el tablero en cruz sobre una cuadrícula de 19 x 19.
import * as P from './parques-logica.js';
import { montarMesaDeCartas } from './mesa.js';

const COLOR = ['#ff4fa3', '#35e0ff', '#ffe14d', '#6dff8b']; // por silla: abajo, derecha, arriba, izquierda
const CARA = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
// Gira un punto un cuarto de vuelta por cada silla.
const girar = ([x, y], k) => (k ? girar([y, 18 - x], k - 1) : [x, y]);

export const RECORRIDO = Array.from({ length: P.VUELTA }, (_, c) => {
  const k = Math.floor(c / 17), i = c % 17;
  return girar(i === 0 ? [9, 18] : i <= 8 ? [10, 19 - i] : [i + 2, 10], k);
});
const CARCELES = [[14.5, 14.5], [14.5, 3.5], [3.5, 3.5], [3.5, 14.5]];

// Dónde se dibuja una ficha, en celdas.
export function lugar(n, j, p, f) {
  const k = P.silla(n, j);
  if (p === P.CARCEL) return [CARCELES[k][0] + (f % 2 ? 1.2 : -1.2), CARCELES[k][1] + (f > 1 ? 1.2 : -1.2)];
  if (p === P.META) return girar([9 + (f % 2 ? .35 : -.35), 9.5 + (f > 1 ? .35 : -.35)], k);
  return p > 63 ? girar([9, 17 - (p - 64)], k) : RECORRIDO[P.casilla(n, j, p)];
}

const celda = ([x, y], relleno, extra = '') => `<rect x="${x * 10 + .5}" y="${y * 10 + .5}" width="9" height="9" rx="1.5" fill="${relleno}" ${extra}/>`;

function tablero(v, colorDe, activas) {
  const n = v.fichas.length;
  const sillas = v.fichas.map((_, j) => P.silla(n, j));
  const fondo = RECORRIDO.map((xy, c) => {
    const k = Math.floor(c / 17), salida = c % 17 === 5;
    return celda(xy, salida ? COLOR[k] : '#f3f0ff') + (!salida && P.segura(c) ? `<circle cx="${xy[0] * 10 + 5}" cy="${xy[1] * 10 + 5}" r="2.5" fill="#8c81b5"/>` : '');
  }).join('');
  const cielos = [0, 1, 2, 3].map(k => Array.from({ length: 8 }, (_, i) => celda(girar([9, 17 - i], k), COLOR[k], 'opacity=".55"')).join('')
    + `<rect x="${CARCELES[k][0] * 10 - 30}" y="${CARCELES[k][1] * 10 - 30}" width="70" height="70" rx="10" fill="${COLOR[k]}" opacity="${sillas.includes(k) ? .22 : .07}"/>`).join('');
  const puestas = new Map();
  const fichas = v.fichas.flatMap((fs, j) => fs.map((p, f) => {
    let [x, y] = lugar(n, j, p, f);
    // Las que comparten casilla se corren un poco para que se vean.
    const clave = `${x},${y}`, ya = puestas.get(clave) ?? 0;
    puestas.set(clave, ya + 1);
    x = x * 10 + 5 + ya * 2.5; y = y * 10 + 5 - ya * 2.5;
    const viva = j === v.turno && activas.includes(f);
    return `<g ${viva ? `data-f="${f}" class="viva"` : ''}>${viva ? `<circle cx="${x}" cy="${y}" r="9" fill="transparent"/>` : ''}<circle cx="${x}" cy="${y}" r="5" fill="${colorDe(j)}" stroke="${viva ? '#fff' : '#141024'}" stroke-width="${viva ? 1.8 : 1}"/><text x="${x}" y="${y + 2.4}">${f + 1}</text></g>`;
  })).join('');
  return `<svg class="tablero" viewBox="0 0 190 190" role="img" aria-label="Tablero de parqués">${cielos}${fondo}<circle cx="95" cy="95" r="8" fill="#ffe14d"/>${fichas}</svg>`;
}

export function crearParques(nodo, { nombres, hacer, sonido, vibrar, esc }) {
  let v = null, visto = '', dado = 0;
  const colorDe = j => COLOR[P.silla(nombres.length, j)];
  const quien = j => (j === v.yo ? 'Tú' : esc(nombres[j]));

  function noticia() {
    const u = v.noticia;
    if (!u) return 'Saca pares para salir de la cárcel.';
    const di = (a, b) => (u.j === v.yo ? a : b);
    const tiro = u.dados ? `${u.dados[0]} y ${u.dados[1]}` : '';
    const frase = {
      salio: () => `${di('sacaste', 'sacó')} par de ${u.dados[0]}: salen sus fichas${u.comidas ? ' y come en la salida' : ''}`,
      nada: () => `${di('lanzaste', 'lanzó')} ${tiro}: sin pares`,
      sinMover: () => `${di('lanzaste', 'lanzó')} ${tiro} y no ${di('puedes', 'puede')} mover`,
      lanzo: () => `${di('lanzaste', 'lanzó')} ${tiro}`,
      premio: () => `${di('sacaste', 'sacó')} tres pares seguidos`,
      movio: () => `${di('avanzaste', 'avanzó')} ${u.paso}`,
      comio: () => `${di('comiste', 'comió')} ficha`,
      llego: () => `${di('coronaste', 'coronó')} una ficha`,
    }[u.que]();
    return `${quien(u.j)} ${frase}.`;
  }

  function pintar() {
    const fin = v.fase === 'fin';
    const meToca = !fin && v.turno === v.yo;
    const titulo = fin ? (v.ganador === v.yo ? '¡Ganaste!' : `Ganó ${esc(nombres[v.ganador])}`)
      : meToca ? 'Tu turno' : `Turno de ${esc(nombres[v.turno])}`;
    // Se escoge un dado; si ese no sirve, pasa al otro.
    if (v.movimientos.length && !v.movimientos.some(m => m.d === dado)) dado = v.movimientos[0].d;
    const premio = meToca && v.etapa === 'premio';
    const activas = premio ? v.fichas[v.yo].flatMap((p, f) => (p >= 0 && p < P.META ? [f] : []))
      : v.movimientos.filter(m => m.d === dado).map(m => m.f);
    const donde = p => (p === P.CARCEL ? 'cárcel' : p === P.META ? 'coronada' : p > 63 ? `cielo, a ${P.META - p}` : `a ${P.META - p}`);
    nodo.innerHTML = `<div class="espantada parques">
      <h2 role="status" style="color:${fin ? colorDe(v.ganador) : colorDe(v.turno)}">${titulo}</h2>
      <p class="turnos">${nombres.map((n, j) => `<span class="${!fin && v.turno === j ? 'toca' : ''}" style="color:${colorDe(j)}">${esc(n)}: ${v.fichas[j].filter(p => p === P.META).length}/4</span>`).join('')}</p>
      <p class="aviso">${noticia()}</p>
      ${tablero(v, colorDe, activas)}
      <div class="fila dados">
        ${[0, 1].map(d => `<button data-d="${d}" aria-pressed="${v.etapa === 'mover' && d === dado}" aria-label="Dado ${v.dados?.[d] ?? ''}" ${v.movimientos.some(m => m.d === d) ? '' : 'disabled'}>${CARA[v.dados?.[d] ?? 1]}</button>`).join('')}
        <button class="principal" data-e="lanzar" ${meToca && v.etapa === 'lanzar' ? '' : 'disabled'}>Lanzar</button>
      </div>
      ${premio ? '<p class="nota">Tres pares: escoge la ficha que corona.</p>' : ''}
      ${meToca && activas.length ? `<div class="fila">${activas.map(f => `<button data-f="${f}">Ficha ${f + 1}<br><small>${donde(v.fichas[v.yo][f])}</small></button>`).join('')}</div>` : ''}
      ${fin ? '<button class="principal" data-e="revancha">Revancha</button>' : ''}
    </div>`;
  }

  function tocar(ev) {
    const b = ev.target.closest('[data-e], [data-d], [data-f]');
    if (!b || !v) return;
    const { e, d, f } = b.dataset;
    if (e) return hacer({ a: e });
    if (d !== undefined) { dado = Number(d); sonido('toque'); return pintar(); }
    hacer(v.etapa === 'premio' ? { a: 'premio', f: Number(f) } : { a: 'mover', f: Number(f), d: dado });
  }
  nodo.addEventListener('click', tocar);

  return {
    actualizar(nueva) {
      v = nueva;
      const marca = `${v.id}:${v.jugada}`;
      if (marca !== visto && v.jugada) {
        const q = v.noticia.que;
        sonido(v.fase === 'fin' ? 'fin' : q === 'comio' || q === 'llego' ? 'gol' : q === 'salio' ? 'encender' : q === 'movio' ? 'golpe' : 'ficha');
        if (v.fase === 'fin' || q === 'comio') vibrar(200);
      }
      visto = marca;
      pintar();
    },
    quitar() { nodo.removeEventListener('click', tocar); },
  };
}

// En un solo celular: de 2 a 4 puestos. No hay nada que esconder, así que no se tapa.
const ultimo = { puestos: 2, personas: 1 };

export const montarParques = (raiz, app) => montarMesaDeCartas(raiz, app, {
  juego: 'parques', logica: P, crear: crearParques, ultimo, pausaIA: 900, abierto: true,
  intro: '<p>Con pares salen las fichas de la cárcel y se vuelve a lanzar. Cada dado mueve una ficha. Caer sobre un rival lo devuelve a la cárcel, salvo en seguros y salidas. Gana quien corone sus 4 fichas.</p>',
});
