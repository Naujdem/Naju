// Pantallas del dominó: recibe una vista y manda acciones.
import * as M from './domino-logica.js';
import { montarMesaDeCartas } from './mesa.js';

const PUNTOS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const media = (v, x, y) => PUNTOS[v].map(i => `<circle cx="${x + 5 + (i % 3) * 7}" cy="${y + 5 + Math.floor(i / 3) * 7}" r="2.6"/>`).join('');

// De pie en la mano y los dobles; acostada en la cadena.
function ficha(a, b, dePie) {
  const [w, h] = dePie ? [24, 48] : [48, 24];
  return `<svg class="ficha-d ${dePie ? 'pie' : ''}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="4"/>
    <path d="${dePie ? 'M4 24h16' : 'M24 4v16'}"/><g>${media(a, 0, 0)}${media(b, dePie ? 0 : 24, dePie ? 24 : 0)}</g></svg>`;
}

export function crearDomino(nodo, { nombres, hacer, sonido, vibrar, esc }) {
  let v = null, visto = '', elegida = null;
  const quien = j => (j === v.yo ? 'Tú' : esc(nombres[j]));

  function noticia() {
    const u = v.noticia;
    if (!u) return '&nbsp;';
    const di = (a, b) => (u.j === v.yo ? a : b);
    if (u.que === 'robo') return `${quien(u.j)} ${di('robaste', 'robó')} del pozo.`;
    if (u.que === 'paso') return `${quien(u.j)} ${di('pasaste', 'pasó')}.`;
    return `${quien(u.j)} ${di('tiraste', 'tiró')} el ${M.nombreFicha(u.ficha)}.`;
  }

  function pintar() {
    const fin = v.fase === 'fin';
    const meToca = !fin && v.turno === v.yo;
    const titulo = fin ? (v.ganador === null ? '¡Empate!' : v.ganador === v.yo ? '¡Ganaste!' : `Ganó ${esc(nombres[v.ganador])}`)
      : meToca ? 'Tu turno' : `Turno de ${esc(nombres[v.turno])}`;
    const p = M.puntas(v.cadena);
    const escogida = v.mano.find(f => f.n === elegida);
    nodo.innerHTML = `<div class="espantada domino">
      <h2 role="status">${titulo}</h2>
      <p class="turnos">${nombres.map((n, j) => `<span class="${!fin && v.turno === j ? 'toca' : ''}">${esc(n)}: ${v.cuantas[j]}${fin ? ` · ${v.puntos[j]} pts` : ''}</span>`).join('')}</p>
      <p class="aviso">${fin && v.trancado ? 'Se trancó: gana quien menos puntos tenga.' : noticia()}</p>
      <div class="cadena" aria-label="${p ? `Puntas: ${p[0]} y ${p[1]}` : 'Mesa vacía'}">${v.cadena.map(f => ficha(f.a, f.b, f.a === f.b)).join('') || '<span class="nota">La mesa está vacía.</span>'}</div>
      <p class="nota">${p ? `Puntas: <b>${p[0]}</b> y <b>${p[1]}</b> · ` : ''}Pozo: ${v.pozo}</p>
      ${escogida ? `<div class="fila"><button data-lado="izq">A la izquierda (${p[0]})</button><button data-lado="der">A la derecha (${p[1]})</button></div>` : ''}
      <div class="mano">${v.mano.map(f => `<button class="pieza ${f.n === elegida ? 'elegida' : ''}" data-n="${f.n}" aria-label="Ficha ${M.nombreFicha(f)}" ${v.jugables.includes(f.n) ? '' : 'disabled'}>${ficha(f.a, f.b, true)}</button>`).join('')}</div>
      ${v.robar ? '<button class="principal" data-e="robar">Robar del pozo</button>' : ''}
      ${v.pasar ? '<button class="principal" data-e="pasar">Pasar</button>' : ''}
      ${fin ? '<button class="principal" data-e="revancha">Revancha</button>' : ''}
    </div>`;
  }

  function tocar(ev) {
    const b = ev.target.closest('[data-e], [data-n], [data-lado]');
    if (!b || !v || b.disabled) return;
    const { e, n, lado } = b.dataset;
    if (e) return hacer({ a: e });
    if (lado) return hacer({ a: 'tirar', n: elegida, lado });
    const f = v.mano.find(x => x.n === Number(n));
    const por = M.lados(v.cadena, f), p = M.puntas(v.cadena);
    // Solo se pregunta el lado cuando de verdad cambia algo.
    if (por.length === 2 && p[0] !== p[1]) { elegida = f.n; sonido('toque'); return pintar(); }
    hacer({ a: 'tirar', n: f.n, lado: por.at(-1) });
  }
  nodo.addEventListener('click', tocar);

  return {
    actualizar(nueva) {
      v = nueva;
      const marca = `${v.id}:${v.jugada}`;
      if (marca !== visto) {
        elegida = null;
        if (v.jugada) {
          sonido(v.fase === 'fin' ? 'fin' : v.noticia.que === 'tiro' ? 'golpe' : 'toque');
          if (v.fase === 'fin' || v.turno === v.yo) vibrar(v.fase === 'fin' ? 200 : 30);
        }
      }
      visto = marca;
      pintar();
    },
    quitar() { nodo.removeEventListener('click', tocar); },
  };
}

// En un solo celular: de 2 a 4 puestos.
const ultimo = { puestos: 2, personas: 1 };

export const montarDomino = (raiz, app) => montarMesaDeCartas(raiz, app, {
  juego: 'domino', logica: M, crear: crearDomino, ultimo, pausaIA: 900,
  intro: '<p>Tira una ficha que coincida con una de las puntas. Si no tienes, roba del pozo o pasa. Gana quien se quede sin fichas; si se tranca, quien tenga menos puntos.</p>',
});
