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
  let v = null, visto = '', elegida = null, arrastre = null, sinClic = false, desde = null;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const meTocaAhora = () => v?.fase === 'jugar' && v.turno === v.yo;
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
      <p class="aviso">${fin && v.trancado ? 'Se trancó: gana quien menos puntos tenga.' : meToca && !v.cadena.length && v.jugables.length === 1 && v.mano.length > 1 ? 'Abres con tu doble más alto (o la que más sume).' : noticia()}</p>
      <div class="cadena" aria-label="${p ? `Puntas: ${p[0]} y ${p[1]}` : 'Mesa vacía'}">${v.cadena.map(f => `<span class="puesta" data-f="${f.n}">${ficha(f.a, f.b, f.a === f.b)}</span>`).join('') || '<span class="nota">La mesa está vacía.</span>'}</div>
      <p class="nota">${p ? `Puntas: <b>${p[0]}</b> y <b>${p[1]}</b> · ` : ''}<span class="pozo">Pozo: ${v.pozo}</span></p>
      ${escogida ? `<div class="fila"><button data-lado="izq">A la izquierda (${p[0]})</button><button data-lado="der">A la derecha (${p[1]})</button></div>` : ''}
      <div class="mano">${v.mano.map(f => `<button class="pieza ${f.n === elegida ? 'elegida' : ''}" data-n="${f.n}" aria-label="Ficha ${M.nombreFicha(f)}">${ficha(f.a, f.b, true)}</button>`).join('')}</div>
      ${v.robar ? '<button class="principal" data-e="robar">Robar del pozo</button>' : ''}
      ${v.pasar ? '<button class="principal" data-e="pasar">Pasar</button>' : ''}
      ${fin ? '<button class="principal" data-e="revancha">Revancha</button>' : ''}
    </div>`;
  }

  function rechazar(n) {
    sonido('no'); vibrar(60);
    nodo.querySelector(`.mano [data-n="${n}"]`)?.animate([0, -7, 7, -4, 4, 0].map(x => ({ translate: `${x}px 0` })), 300);
  }

  // lado: el que pide el jugador al arrastrar; sin él se pregunta cuando de verdad cambia algo.
  function jugar(n, lado, origen) {
    const f = v.mano.find(x => x.n === n);
    if (!f || !meTocaAhora()) return;
    if (!v.jugables.includes(n)) return rechazar(n);
    const por = M.lados(v.cadena, f), p = M.puntas(v.cadena);
    if (!lado && por.length === 2 && p[0] !== p[1]) { elegida = n; sonido('toque'); return pintar(); }
    desde = origen ?? null;
    hacer({ a: 'tirar', n, lado: por.includes(lado) ? lado : por.at(-1) });
  }

  function tocar(ev) {
    if (sinClic) { sinClic = false; return; }
    const b = ev.target.closest('[data-e], [data-n], [data-lado]');
    if (!b || !v) return;
    const { e, n, lado } = b.dataset;
    if (e) return hacer({ a: e });
    if (lado) return jugar(elegida, lado);
    jugar(Number(n));
  }

  // Arrastrar una ficha hasta la mesa: cae en la punta más cercana al dedo.
  function puntaCercana(x, y) {
    const puestas = nodo.querySelectorAll('.cadena .puesta');
    if (!puestas.length) return 'der';
    const lejos = el => { const r = el.getBoundingClientRect(); return Math.hypot(x - r.x - r.width / 2, y - r.y - r.height / 2); };
    return lejos(puestas[0]) < lejos(puestas[puestas.length - 1]) ? 'izq' : 'der';
  }
  const enMesa = (x, y) => {
    const r = nodo.querySelector('.cadena')?.getBoundingClientRect();
    return !!r && x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 24 && y <= r.bottom + 24;
  };
  function soltar() {
    arrastre?.copia?.remove();
    arrastre?.pieza.classList.remove('llevada');
    nodo.querySelector('.cadena')?.classList.remove('encima');
    arrastre = null;
  }
  function alBajar(ev) {
    sinClic = false;
    const pieza = ev.target.closest('.mano .pieza');
    if (!pieza || arrastre || !meTocaAhora() || ev.button > 0) return;
    arrastre = { pieza, n: Number(pieza.dataset.n), id: ev.pointerId, x: ev.clientX, y: ev.clientY, copia: null };
  }
  function alMover(ev) {
    if (!arrastre || ev.pointerId !== arrastre.id) return;
    const { clientX: x, clientY: y } = ev;
    if (!arrastre.copia) {
      if (Math.hypot(x - arrastre.x, y - arrastre.y) < 8) return;
      const copia = arrastre.pieza.querySelector('svg').cloneNode(true);
      copia.classList.add('volando');
      document.body.append(copia);
      arrastre.pieza.classList.add('llevada');
      arrastre.copia = copia;
      sonido('toque');
    }
    arrastre.copia.style.left = `${x}px`;
    arrastre.copia.style.top = `${y}px`;
    nodo.querySelector('.cadena').classList.toggle('encima', enMesa(x, y));
  }
  function alSubir(ev) {
    if (!arrastre || ev.pointerId !== arrastre.id) return;
    const { n, copia, pieza } = arrastre;
    if (!copia) { arrastre = null; return; } // fue un toque
    const origen = copia.getBoundingClientRect();
    const dentro = ev.type === 'pointerup' && enMesa(ev.clientX, ev.clientY);
    const lado = dentro ? puntaCercana(ev.clientX, ev.clientY) : null;
    soltar();
    sinClic = true;
    if (dentro && v.jugables.includes(n)) return jugar(n, lado, origen);
    // Si no entra, vuelve a la mano.
    volar(pieza.querySelector('svg'), origen);
    if (dentro) rechazar(n);
  }
  nodo.addEventListener('click', tocar);
  nodo.addEventListener('pointerdown', alBajar);
  addEventListener('pointermove', alMover);
  addEventListener('pointerup', alSubir);
  addEventListener('pointercancel', alSubir);

  // Mueve un elemento desde donde estaba (un rectángulo) hasta su puesto nuevo.
  function volar(el, antes, ms = 380) {
    if (!el || !antes || quieto) return;
    const r = el.getBoundingClientRect();
    const dx = antes.x + antes.width / 2 - r.x - r.width / 2, dy = antes.y + antes.height / 2 - r.y - r.height / 2;
    if (!dx && !dy) return;
    el.animate([{ translate: `${dx}px ${dy}px`, scale: 1.25 }, { translate: '0 0', scale: 1 }], { duration: ms, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }
  const lugares = (sel, clave) => new Map([...nodo.querySelectorAll(sel)].map(el => [el.dataset[clave], el.getBoundingClientRect()]));

  // Pinta y anima lo que cambió: la ficha tirada viaja a la mesa, las demás se corren y las robadas entran.
  function animar(reparto) {
    soltar();
    const mesa = lugares('.cadena .puesta', 'f'), mano = lugares('.mano .pieza', 'n');
    const chips = [...nodo.querySelectorAll('.turnos span')].map(el => el.getBoundingClientRect());
    const pozo = nodo.querySelector('.pozo')?.getBoundingClientRect();
    const u = v.noticia;
    pintar();
    if (quieto) return;
    if (reparto) {
      return nodo.querySelectorAll('.mano .pieza').forEach((el, i) => el.animate(
        [{ translate: '0 -60px', opacity: 0 }, { translate: '0 0', opacity: 1 }],
        { duration: 300, delay: i * 70, fill: 'backwards', easing: 'ease-out' }));
    }
    nodo.querySelectorAll('.mano .pieza').forEach(el => {
      const antes = mano.get(el.dataset.n);
      if (antes) volar(el, antes, 250);
      else volar(el, pozo, 450);
    });
    nodo.querySelectorAll('.cadena .puesta').forEach(el => {
      const antes = mesa.get(el.dataset.f);
      if (antes) return volar(el, antes, 300);
      const origen = desde ?? mano.get(el.dataset.f) ?? chips[u?.j];
      volar(el, origen, 420);
      el.animate([{ filter: 'none' }, { filter: 'drop-shadow(0 0 8px #ffe14d)' }, { filter: 'none' }], { duration: 500, delay: 380 });
    });
    if (u?.que === 'paso') nodo.querySelectorAll('.turnos span')[u.j]?.animate([0, -6, 6, -3, 0].map(x => ({ translate: `${x}px 0` })), 350);
    desde = null;
  }

  return {
    actualizar(nueva) {
      v = nueva;
      const marca = `${v.id}:${v.jugada}`;
      const cambio = marca !== visto, reparto = cambio && !v.jugada;
      if (cambio) {
        elegida = null;
        if (v.jugada) {
          sonido(v.fase === 'fin' ? 'fin' : v.noticia.que === 'tiro' ? 'golpe' : 'toque');
          if (v.fase === 'fin' || v.turno === v.yo) vibrar(v.fase === 'fin' ? 200 : 30);
        }
      }
      visto = marca;
      if (cambio) animar(reparto);
      else { soltar(); pintar(); }
    },
    quitar() {
      soltar();
      nodo.removeEventListener('click', tocar);
      nodo.removeEventListener('pointerdown', alBajar);
      removeEventListener('pointermove', alMover);
      removeEventListener('pointerup', alSubir);
      removeEventListener('pointercancel', alSubir);
    },
  };
}

// En un solo celular: de 2 a 4 puestos.
const ultimo = { puestos: 2, personas: 1 };

export const montarDomino = (raiz, app) => montarMesaDeCartas(raiz, app, {
  juego: 'domino', logica: M, crear: crearDomino, ultimo, pausaIA: 900,
  intro: '<p>Tira una ficha que coincida con una de las puntas. Si no tienes, roba del pozo o pasa. Gana quien se quede sin fichas; si se tranca, quien tenga menos puntos.</p>',
});
