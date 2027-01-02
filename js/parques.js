// Pantalla del parqués: el tablero en cruz sobre una cuadrícula de 19 x 19.
import * as P from './parques-logica.js';
import { montarMesaDeCartas } from './mesa.js';

const COLOR = ['#ff4fa3', '#22c3ff', '#ffc61a', '#35d96a']; // por silla: abajo, derecha, arriba, izquierda
const OSCURO = ['#a81361', '#0a5f9e', '#a86a00', '#12783a'];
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

// El dibujo no es una cuadrícula pareja: los carriles son anchos y las casillas cortas, como en un tablero de verdad.
const LARGO = 10, ANCHO = 23, CARCEL = 8 * LARGO, LADO = 2 * CARCEL + 3 * ANCHO, MEDIO = LADO / 2;
const medida = g => (g >= 8 && g <= 10 ? ANCHO : LARGO);
const inicio = g => (g < 8 ? g * LARGO : g <= 10 ? CARCEL + (g - 8) * ANCHO : CARCEL + 3 * ANCHO + (g - 11) * LARGO);
const centro = ([x, y]) => [inicio(x) + medida(x) / 2, inicio(y) + medida(y) / 2];
const celda = ([x, y], relleno) => `<rect x="${inicio(x)}" y="${inicio(y)}" width="${medida(x)}" height="${medida(y)}" fill="${relleno}" stroke="#6b6480" stroke-width=".5"/>`;
const ESTRELLA = 'M0-3.6 1-1.2 3.5-1.1 1.6.6 2.2 3 0 1.7-2.2 3-1.6.6-3.5-1.1-1-1.2Z';
const carcelEn = k => [CARCELES[k][0] > 9 ? LADO - CARCEL / 2 : CARCEL / 2, CARCELES[k][1] > 9 ? LADO - CARCEL / 2 : CARCEL / 2];
// Igual que girar, pero alrededor del centro del dibujo.
const vuelta = ([x, y], k) => (k ? vuelta([y, LADO - x], k - 1) : [x, y]);

// La parte que no cambia: marco, cárceles, camino, cielos y centro.
function fondoTablero(n) {
  const sillas = Array.from({ length: n }, (_, j) => P.silla(n, j));
  // Un brillo por color: lo usan las cárceles y las fichas.
  const brillos = COLOR.map((c, k) => `<radialGradient id="pq${k}" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${c}"/><stop offset="1" stop-color="${OSCURO[k]}"/></radialGradient>`).join('');
  const carceles = CARCELES.map((_, k) => {
    const [x, y] = carcelEn(k);
    const puestos = [0, 1, 2, 3].map(f => `<circle cx="${x + (f % 2 ? 12 : -12)}" cy="${y + (f > 1 ? 12 : -12)}" r="7" fill="${COLOR[k]}" opacity=".45" stroke="${OSCURO[k]}" stroke-width="1"/>`).join('');
    return `<g opacity="${sillas.includes(k) ? 1 : .4}"><rect x="${x - 39.5}" y="${y - 39.5}" width="79" height="79" rx="5" fill="url(#pq${k})"/><circle cx="${x}" cy="${y}" r="31" fill="#fffdf6" stroke="${OSCURO[k]}" stroke-width="2.5"/>${puestos}</g>`;
  }).join('');
  const camino = RECORRIDO.map((xy, c) => {
    const k = Math.floor(c / 17), salida = c % 17 === 5, segura = P.segura(c), [x, y] = centro(xy);
    const vertical = medida(xy[0]) === ANCHO;
    // El número va pegado a un borde, para que la ficha no lo tape.
    const num = `<text class="num" x="${vertical ? inicio(xy[0]) + 4.5 : x}" y="${vertical ? y + 1.7 : inicio(xy[1]) + 5.5}" style="fill:${salida ? '#fff' : '#8a849c'}">${c || P.VUELTA}</text>`;
    return celda(xy, salida ? COLOR[k] : segura ? '#c9c5d6' : '#fffdf6') + (segura && !salida ? `<path d="${ESTRELLA}" transform="translate(${x} ${y}) scale(1.2)" fill="#6b6480"/>` : '') + num;
  }).join('');
  // Siete casillas de cielo en el brazo; la octava es la franja de afuera del triángulo.
  const cielos = [0, 1, 2, 3].map(k => Array.from({ length: 7 }, (_, i) => celda(girar([9, 17 - i], k), COLOR[k])).join('')).join('');
  const a = CARCEL, b = LADO - CARCEL;
  const meta = [[0, [a, b], [b, b]], [1, [b, b], [b, a]], [2, [b, a], [a, a]], [3, [a, a], [a, b]]]
    .map(([k, p, q]) => {
      const franja = [p, q].map(([x, y]) => [x + (MEDIO - x) * .35, y + (MEDIO - y) * .35]);
      return `<polygon points="${MEDIO},${MEDIO} ${p} ${q}" fill="${COLOR[k]}" stroke="#fff" stroke-width="1"/><line x1="${franja[0][0]}" y1="${franja[0][1]}" x2="${franja[1][0]}" y2="${franja[1][1]}" stroke="#fff" stroke-width="1" opacity=".8"/>`;
    }).join('');
  return `<defs>${brillos}<linearGradient id="pqmarco" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eaa877"/><stop offset=".5" stop-color="#c9774a"/><stop offset="1" stop-color="#8d4a2a"/></linearGradient></defs>
    <rect x="-7" y="-7" width="${LADO + 14}" height="${LADO + 14}" rx="10" fill="url(#pqmarco)"/><rect x="-1" y="-1" width="${LADO + 2}" height="${LADO + 2}" rx="3" fill="#6d3820"/>${carceles}${camino}${cielos}${meta}`;
}

// Una ficha en forma de pin: la punta queda en la casilla.
const peon = (k, num) => `<ellipse cy="4" rx="4.6" ry="1.8" fill="#0006"/><path d="M0 4.5C-2 1-6.2-1.4-6.2-6A6.2 6.2 0 0 1 6.2-6C6.2-1.4 2 1 0 4.5Z" fill="url(#pq${k})" stroke="#1a1030" stroke-width=".9"/><circle cy="-6" r="3.6" fill="#fff"/><text y="-3.7">${num}</text>`;

// Dónde queda cada ficha en el dibujo y de qué tamaño; las que comparten casilla se reparten a lo ancho.
function sitios(fichas) {
  const n = fichas.length, cuantas = new Map(), puestas = new Map();
  const clave = (j, p) => (p < 0 || p === P.META ? null : String(lugar(n, j, p, 0)));
  fichas.forEach((fs, j) => fs.forEach(p => { const c = clave(j, p); if (c) cuantas.set(c, (cuantas.get(c) ?? 0) + 1); }));
  return fichas.map((fs, j) => fs.map((p, f) => {
    const k = P.silla(n, j), lado = f % 2 ? 1 : -1, fila = f > 1 ? 1 : -1;
    if (p === P.CARCEL) { const [x, y] = carcelEn(k); return [x + lado * 12, y + fila * 12 + 3, 1.15]; }
    if (p === P.META) { const [x, y] = vuelta([MEDIO + lado * 6, MEDIO + (f > 1 ? 19 : 10)], k); return [x, y + 3, .9]; }
    const xy = lugar(n, j, p, f), c = clave(j, p), total = cuantas.get(c), i = puestas.get(c) ?? 0;
    puestas.set(c, i + 1);
    const [x, y] = centro(xy), vertical = medida(xy[0]) === ANCHO;
    if (total === 1) return [x, y + 4, 1.3];
    if (total === 2) return vertical ? [x + (i ? 5.8 : -5.8), y + 3.5, 1.08] : [x, y + 3.5 + (i ? 5.8 : -5.8), 1.08];
    // Tres o más: en dos filas.
    const dx = i % 2 ? 1 : -1, dy = Math.floor(i / 2) % 2 ? 1 : -1;
    return [x + dx * (vertical ? 5.5 : 3.6) + Math.floor(i / 4) * 2, y + 3 + dy * (vertical ? 3.6 : 6), .8];
  }));
}

// El globo sobre la ficha escogida, con lo que se puede correr.
function globo([x, y], f, opciones) {
  const ancho = opciones.length * 25 + 5, gx = Math.min(Math.max(x - ancho / 2, -4), LADO + 4 - ancho);
  const abajo = y < 55, gy = abajo ? y + 13 : y - 50, punta = abajo ? gy + 1 : gy + 29;
  return `<g class="globo"><path d="M${x - 5} ${punta} ${x} ${punta + (abajo ? -8 : 8)} ${x + 5} ${punta}Z" fill="#fff"/><rect x="${gx}" y="${gy}" width="${ancho}" height="30" rx="5" fill="#2a1a52" stroke="#fff" stroke-width="1.5"/>${opciones.map((o, i) => `<g data-d="${o.d}" data-mueve="${f}" role="button" aria-label="Correr ${o.paso}"><rect x="${gx + 5 + i * 25}" y="${gy + 5}" width="20" height="20" rx="4" fill="#ffe14d"/><text x="${gx + 15 + i * 25}" y="${gy + 20}">${o.paso}</text></g>`).join('')}</g>`;
}

function tablero(v, activas, escogida, opciones) {
  const n = v.fichas.length;
  const donde = sitios(v.fichas);
  const fichas = donde.flatMap((fs, j) => fs.map(([x, y, t], f) => {
    const viva = j === v.turno && activas.includes(f);
    return { viva, y, svg: `<g transform="translate(${x} ${y})" ${viva ? `data-f="${f}" class="viva"` : ''}><g data-peon="${j}-${f}"><g transform="scale(${t})">${viva ? '<circle cy="-4" r="9" fill="transparent"/><ellipse class="aro" cy="3.5" rx="7.5" ry="3.8"/>' : ''}<g class="pin">${peon(P.silla(n, j), f + 1)}</g></g></g></g>` };
  }));
  // Las de abajo tapan a las de arriba, y las que se pueden mover van encima de todas.
  return `<svg class="tablero" viewBox="-7 -7 ${LADO + 14} ${LADO + 14}" role="img" aria-label="Tablero de parqués">${fondoTablero(n)}${fichas.sort((a, b) => a.viva - b.viva || a.y - b.y).map(x => x.svg).join('')}${escogida === null ? '' : globo(donde[v.turno][escogida], escogida, opciones)}</svg>`;
}

// Las casillas por las que pasa una ficha, para que camine en vez de saltar.
function camino(n, j, f, antes, ahora) {
  if (antes < 0 || ahora < antes) return [antes, ahora];
  if (ahora === P.META && ahora - antes > 6) return [antes, ahora]; // premio de tres pares
  return Array.from({ length: ahora - antes + 1 }, (_, i) => antes + i);
}

function animar(nodo, previas, v) {
  const n = v.fichas.length, final = sitios(v.fichas), desde = sitios(previas);
  v.fichas.forEach((fs, j) => fs.forEach((p, f) => {
    const antes = previas[j][f];
    if (p === antes) return;
    const ruta = camino(n, j, f, antes, p);
    const paso = q => { const [x, y] = centro(lugar(n, j, q, f)); return [x, y + 3.5]; };
    const puntos = ruta.map((q, i) => (i === 0 ? desde[j][f] : i === ruta.length - 1 ? final[j][f] : paso(q)));
    const [fx, fy] = final[j][f];
    const volver = p === P.CARCEL; // la comida espera a que llegue la otra
    nodo.querySelector(`[data-peon="${j}-${f}"]`)?.animate(puntos.map(([x, y]) => ({ transform: `translate(${x - fx}px, ${y - fy}px)` })),
      { duration: Math.min(750, Math.max(350, ruta.length * 80)), delay: volver ? 500 : 0, fill: 'backwards', easing: volver ? 'ease-in-out' : 'linear' });
  }));
}

const TIROS = ['salio', 'nada', 'sinMover', 'lanzo', 'premio'];

export function crearParques(nodo, { nombres, hacer, sonido, vibrar, esc }) {
  let v = null, visto = '', escogida = null, previas = null;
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
    const premio = meToca && v.etapa === 'premio';
    const activas = premio ? v.fichas[v.yo].flatMap((p, f) => (p >= 0 && p < P.META ? [f] : []))
      : meToca ? [...new Set(v.movimientos.map(m => m.f))] : [];
    if (!meToca || v.etapa !== 'mover' || !activas.includes(escogida)) escogida = null;
    // Lo que puede correr la escogida; si los dos dados valen igual, se muestra una sola vez.
    const opciones = v.movimientos.filter(m => m.f === escogida).map(m => ({ d: m.d, paso: v.dados[m.d] }))
      .filter((o, i, todas) => todas.findIndex(x => x.paso === o.paso) === i);
    // Cada jugador tiene su puesto junto a su cárcel, y los dados salen ahí.
    const puesto = silla => {
      const j = nombres.findIndex((_, i) => P.silla(nombres.length, i) === silla);
      if (j < 0) return '<div></div>';
      const toca = !fin && v.turno === j, tiro = !toca && v.noticia?.j === j && v.noticia.dados;
      const k = v.fichas[j].filter(p => p === P.META).length;
      let dados = '';
      if (toca && meToca && v.etapa === 'lanzar') {
        dados = `<button class="dados lanzar" data-e="lanzar" aria-label="Lanzar los dados">${[0, 1].map(d => dibujarDado(v.dados?.[d] ?? 5 + d)).join('')}<small>¡Lanza!</small></button>`;
      } else if (toca && v.dados && v.etapa !== 'lanzar') {
        // Los dados ya usados se ven apagados.
        dados = `<div class="dados">${v.dados.map((d, i) => (v.usados[i] ? `<span class="usado">${dibujarDado(d)}</span>` : dibujarDado(d))).join('')}</div>`;
      } else if (tiro) {
        dados = `<div class="dados pasado">${tiro.map(dibujarDado).join('')}</div>`;
      }
      return `<div class="puesto ${toca ? 'toca' : ''} ${silla === 0 || silla === 1 ? 'derecha' : ''}" style="--c:${COLOR[silla]}">
        <span aria-label="${esc(nombres[j])}: ${k} de 4 coronadas"><b>${esc(nombres[j])}</b><i>${[0, 1, 2, 3].map(i => `<u class="${i < k ? 'llena' : ''}"></u>`).join('')}</i></span>${dados}</div>`;
    };
    nodo.innerHTML = `<div class="espantada parques">
      <h2 role="status" style="color:${fin ? colorDe(v.ganador) : colorDe(v.turno)}">${titulo}</h2>
      <p class="aviso">${noticia()}</p>
      <div class="puestos">${puesto(2)}${puesto(1)}</div>
      ${tablero(v, activas, escogida, opciones)}
      <div class="puestos">${puesto(3)}${puesto(0)}</div>
      ${premio ? '<p class="nota">Tres pares: toca la ficha que corona.</p>' : meToca && v.etapa === 'mover' ? '<p class="nota">Toca una ficha y escoge cuánto correr.</p>' : ''}
      ${fin ? '<button class="principal" data-e="revancha">Revancha</button>' : ''}
    </div>`;
  }

  function tocar(ev) {
    if (!v) return;
    const b = ev.target.closest('[data-e], [data-d], [data-f]');
    // Tocar en otra parte cierra el globo.
    if (!b) { if (escogida !== null) { escogida = null; pintar(); } return; }
    const { e, d, f, mueve } = b.dataset;
    if (e) return hacer({ a: e });
    if (d !== undefined) { escogida = null; return hacer({ a: 'mover', f: Number(mueve), d: Number(d) }); }
    if (v.etapa === 'premio') return hacer({ a: 'premio', f: Number(f) });
    escogida = escogida === Number(f) ? null : Number(f);
    sonido('toque');
    pintar();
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
        nodo.querySelectorAll('.dados svg').forEach((d, i) => d.animate(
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
