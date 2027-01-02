// Pantalla del parqués: el tablero en cruz sobre una cuadrícula de 19 x 19.
import * as P from './parques-logica.js';
import { montarMesaDeCartas } from './mesa.js';

const COLOR = ['#ff4fa3', '#35e0ff', '#ffe14d', '#6dff8b']; // por silla: abajo, derecha, arriba, izquierda
// Puntos de cada cara del dado, en una rejilla de 3 x 3.
const PUNTOS = ['', '4', '2 6', '2 4 6', '0 2 6 8', '0 2 4 6 8', '0 2 3 5 6 8'];
const dibujarDado = n => `<svg viewBox="0 0 30 30" aria-hidden="true"><rect x="1" y="1" width="28" height="28" rx="6"/>${PUNTOS[n].split(' ').map(i => `<circle cx="${8 + (i % 3) * 7}" cy="${8 + Math.floor(i / 3) * 7}" r="2.7"/>`).join('')}</svg>`;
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

const centro = ([x, y]) => [x * 10 + 5, y * 10 + 5];
const celda = ([x, y], relleno) => `<rect x="${x * 10 + .4}" y="${y * 10 + .4}" width="9.2" height="9.2" rx="1.8" fill="${relleno}"/>`;
const ESTRELLA = 'M0-3.6 1-1.2 3.5-1.1 1.6.6 2.2 3 0 1.7-2.2 3-1.6.6-3.5-1.1-1-1.2Z';

// La parte que no cambia: cárceles, camino, cielos y centro.
function fondoTablero(n, nombres) {
  const sillas = Array.from({ length: n }, (_, j) => P.silla(n, j));
  const carceles = CARCELES.map(([cx, cy], k) => {
    const j = sillas.indexOf(k), x = cx * 10 - 34, y = cy * 10 - 34;
    const puestos = [0, 1, 2, 3].map(f => `<circle cx="${cx * 10 + 5 + (f % 2 ? 12 : -12)}" cy="${cy * 10 + 5 + (f > 1 ? 12 : -12)}" r="7.5" fill="#0b0718" stroke="${COLOR[k]}" stroke-width="1" stroke-dasharray="2.5 2"/>`).join('');
    return `<g opacity="${j < 0 ? .3 : 1}"><rect x="${x}" y="${y}" width="78" height="78" rx="12" fill="${COLOR[k]}"/><rect x="${x + 4}" y="${y + 4}" width="70" height="70" rx="9" fill="#1b1036"/>${puestos}${j < 0 ? '' : `<text class="dueno" x="${cx * 10 + 5}" y="${cy * 10 + 7}" style="fill:${COLOR[k]}">${nombres[j]}</text>`}</g>`;
  }).join('');
  const camino = RECORRIDO.map((xy, c) => {
    const k = Math.floor(c / 17), salida = c % 17 === 5, [x, y] = centro(xy);
    return celda(xy, salida ? COLOR[k] : '#fbf7ee') + (salida ? `<circle cx="${x}" cy="${y}" r="3" fill="none" stroke="#141024" stroke-width="1.2"/>`
      : P.segura(c) ? `<path d="${ESTRELLA}" transform="translate(${x} ${y})" fill="#8c81b5"/>` : '');
  }).join('');
  const cielos = [0, 1, 2, 3].map(k => Array.from({ length: 8 }, (_, i) => celda(girar([9, 17 - i], k), COLOR[k])).join('')).join('');
  // Un triángulo por silla, mirando hacia su cielo.
  const meta = [[0, '87,103 103,103'], [1, '103,103 103,87'], [2, '103,87 87,87'], [3, '87,87 87,103']]
    .map(([k, borde]) => `<polygon points="95,95 ${borde}" fill="${COLOR[k]}" stroke="#141024" stroke-width=".8"/>`).join('');
  return `<rect x="1" y="1" width="188" height="188" rx="9" fill="#2a1a52"/>${carceles}${camino}${cielos}${meta}`;
}

// Una ficha con forma de peón, centrada en (0, 0).
const peon = (color, num) => `<ellipse cy="4.6" rx="5.6" ry="2.1" fill="#0007"/><circle r="5.4" fill="${color}" stroke="#141024" stroke-width="1"/><circle r="3.5" fill="#fff"/><ellipse cx="-1.8" cy="-3.6" rx="1.8" ry=".8" fill="#fff9"/><text y="2.2">${num}</text>`;

// Dónde queda cada ficha en el dibujo; las que comparten casilla se corren un poco.
function sitios(fichas) {
  const n = fichas.length, puestas = new Map();
  return fichas.map((fs, j) => fs.map((p, f) => {
    const [x, y] = lugar(n, j, p, f), clave = `${x},${y}`, ya = puestas.get(clave) ?? 0;
    puestas.set(clave, ya + 1);
    return [x * 10 + 5 + ya * 2.8, y * 10 + 5 - ya * 2.8];
  }));
}

function tablero(v, colorDe, activas, nombres) {
  const donde = sitios(v.fichas);
  const fichas = donde.flatMap((fs, j) => fs.map(([x, y], f) => {
    const viva = j === v.turno && activas.includes(f);
    return { viva, svg: `<g transform="translate(${x} ${y})" ${viva ? `data-f="${f}" class="viva"` : ''}><g data-peon="${j}-${f}">${viva ? '<circle r="9" fill="transparent"/><circle class="aro" r="7.4"/>' : ''}${peon(colorDe(j), f + 1)}</g></g>` };
  }));
  // Las que se pueden mover van encima.
  return `<svg class="tablero" viewBox="0 0 190 190" role="img" aria-label="Tablero de parqués">${fondoTablero(v.fichas.length, nombres)}${fichas.sort((a, b) => a.viva - b.viva).map(x => x.svg).join('')}</svg>`;
}

// Las casillas por las que pasa una ficha, para que camine en vez de saltar.
function camino(n, j, f, antes, ahora) {
  if (antes < 0 || ahora < antes) return [antes, ahora];
  if (ahora === P.META && ahora - antes > 6) return [antes, ahora]; // premio de tres pares
  return Array.from({ length: ahora - antes + 1 }, (_, i) => antes + i);
}

function animar(nodo, previas, v) {
  const n = v.fichas.length, final = sitios(v.fichas), inicio = sitios(previas);
  v.fichas.forEach((fs, j) => fs.forEach((p, f) => {
    const antes = previas[j][f];
    if (p === antes) return;
    const ruta = camino(n, j, f, antes, p);
    const puntos = ruta.map((q, i) => (i === 0 ? inicio[j][f] : i === ruta.length - 1 ? final[j][f] : centro(lugar(n, j, q, f))));
    const [fx, fy] = final[j][f];
    const volver = p === P.CARCEL; // la comida espera a que llegue la otra
    nodo.querySelector(`[data-peon="${j}-${f}"]`)?.animate(puntos.map(([x, y]) => ({ transform: `translate(${x - fx}px, ${y - fy}px)` })),
      { duration: Math.min(750, Math.max(350, ruta.length * 80)), delay: volver ? 500 : 0, fill: 'backwards', easing: volver ? 'ease-in-out' : 'linear' });
  }));
}

const TIROS = ['salio', 'nada', 'sinMover', 'lanzo', 'premio'];

export function crearParques(nodo, { nombres, hacer, sonido, vibrar, esc }) {
  let v = null, visto = '', dado = 0, previas = null;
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
      <p class="jugadores">${nombres.map((n, j) => { const k = v.fichas[j].filter(p => p === P.META).length; return `<span class="${!fin && v.turno === j ? 'toca' : ''}" style="--c:${colorDe(j)}" aria-label="${esc(n)}: ${k} de 4 coronadas"><b>${esc(n)}</b><i>${[0, 1, 2, 3].map(i => `<u class="${i < k ? 'llena' : ''}"></u>`).join('')}</i></span>`; }).join('')}</p>
      <p class="aviso">${noticia()}</p>
      ${tablero(v, colorDe, activas, nombres.map(esc))}
      <div class="fila dados">
        ${[0, 1].map(d => `<button data-d="${d}" aria-pressed="${v.etapa === 'mover' && d === dado}" aria-label="Dado ${v.dados?.[d] ?? ''}" ${v.movimientos.some(m => m.d === d) ? '' : 'disabled'}>${dibujarDado(v.dados?.[d] ?? 1)}</button>`).join('')}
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
      const marca = `${v.id}:${v.jugada}`, nuevaJugada = marca !== visto && v.jugada;
      if (nuevaJugada) {
        const q = v.noticia.que;
        sonido(v.fase === 'fin' ? 'fin' : q === 'comio' || q === 'llego' ? 'gol' : q === 'salio' ? 'encender' : q === 'movio' ? 'golpe' : 'ficha');
        if (v.fase === 'fin' || q === 'comio') vibrar(200);
      }
      visto = marca;
      pintar();
      if (nuevaJugada && previas) animar(nodo, previas, v);
      if (nuevaJugada && TIROS.includes(v.noticia.que)) {
        nodo.querySelectorAll('.dados button[data-d] svg').forEach((d, i) => d.animate(
          [{ transform: 'rotate(0) scale(.6)' }, { transform: `rotate(${i ? -360 : 360}deg) scale(1.15)`, offset: .75 }, { transform: `rotate(${i ? -360 : 360}deg) scale(1)` }], 450));
      }
      previas = v.fichas;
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
