// Pantallas de Espantada. La mesa sirve en un celular y entre celulares: recibe una vista y manda acciones.
import * as E from './espantada-logica.js';
import { selector, elegirPuesto, quienes, anotar } from './puestos.js';

const TONO = ['#f2bd0c', '#d9363e', '#27914a', '#2a6fd1'];
// Marca de cada color, para no depender solo del color.
const MARCA = ['●', '▲', '◆', '■'];

const ESPANTO = {
  salta: '<path d="M24 5c-10 0-14 9-14 20v18l5-5 5 5 4-5 4 5 5-5 5 5V25C38 14 34 5 24 5z" fill="#fff"/><circle cx="19" cy="20" r="3" fill="#141024"/><circle cx="29" cy="20" r="3" fill="#141024"/><path d="M18 27v7M30 27v7" stroke="#2a6fd1" stroke-width="2.5" stroke-linecap="round"/>',
  gira: '<path d="M9 20a16 16 0 0 1 28-6M39 28a16 16 0 0 1-28 6" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M39 5v11H28zM9 43V32h11z" fill="#fff"/><ellipse cx="24" cy="25" rx="5" ry="8" fill="#fff"/>',
  mas2: '<path d="M10 20c0-9 6-14 14-14s14 5 14 14v7c0 9-6 17-14 17s-14-8-14-17z" fill="#fff"/><path d="M8 22C8 8 16 3 24 3s16 5 16 19c-4-8-9-10-16-10S12 14 8 22z" fill="#141024"/><circle cx="18" cy="23" r="2.5" fill="#141024"/><circle cx="30" cy="23" r="2.5" fill="#141024"/><path d="M15 32q9-5 18 0-4 11-9 11t-9-11z" fill="#141024"/>',
  color: '<path d="M24 3L6 22h36z" fill="#fff"/><circle cx="24" cy="31" r="12" fill="#fff"/><circle cx="19" cy="29" r="2.5" fill="#141024"/><circle cx="29" cy="29" r="2.5" fill="#141024"/><path d="M18 36q6 5 12 0" fill="none" stroke="#141024" stroke-width="2.5" stroke-linecap="round"/>',
  mas4: '<path d="M24 3c9 7 19 8 19 20S33 45 24 45 5 35 5 23 15 10 24 3z" fill="#fff"/><path d="M24 14c6 4 11 6 11 13s-6 12-11 12-11-5-11-12 5-9 11-13z" fill="#141024"/><circle cx="20" cy="26" r="2.5" fill="#fff"/><circle cx="28" cy="26" r="2.5" fill="#fff"/>',
};

function cara(c) {
  const signo = { mas2: '+2', mas4: '+4' }[c.v];
  const centro = ESPANTO[c.v] ? `<svg viewBox="0 0 48 48" aria-hidden="true">${ESPANTO[c.v]}</svg>` : `<b>${c.v}</b>`;
  return `<span>${c.c === null ? '★' : MARCA[c.c]}${signo ? ` ${signo}` : ''}</span>${centro}<small>${E.ESPANTOS[c.v]?.split(' ')[1] ?? ''}</small>`;
}
const fondo = c => (c.c === null ? 'negra' : '');
const estilo = c => (c.c === null ? '' : `style="--c:${TONO[c.c]}"`);

export function crearEspantada(nodo, { nombres, hacer, sonido, vibrar, esc }) {
  let v = null, visto = '', escoger = null, aviso = false;

  function noticia() {
    const u = v.noticia;
    if (!u) return '&nbsp;';
    const quien = u.j === v.yo ? 'Tú' : esc(nombres[u.j]);
    const verbo = (tu, otro) => (u.j === v.yo ? tu : otro);
    if (u.que === 'robo') return `${quien} ${verbo('robaste', 'robó')} una carta.`;
    if (u.que === 'paso') return `${quien} ${verbo('pasaste', 'pasó')}.`;
    return `${quien} ${verbo('tiraste', 'tiró')} ${E.nombreCarta(u.carta)}.${u.olvido ? ` ¡${verbo('No avisaste', 'No avisó')}! Roba 2.` : ''}`;
  }

  function pintar() {
    const fin = v.fase === 'fin';
    const meToca = !fin && v.turno === v.yo;
    const titulo = fin ? (v.ganador === v.yo ? '¡Ganaste!' : `Ganó ${esc(nombres[v.ganador])}`)
      : meToca ? 'Tu turno' : `Turno de ${esc(nombres[v.turno])}`;
    nodo.innerHTML = `<div class="espantada">
      <h2 role="status">${titulo}</h2>
      <p class="turnos">${nombres.map((n, j) => `<span class="${!fin && v.turno === j ? 'toca' : ''}">${esc(n)}: ${v.cuantas[j]}${v.cuantas[j] === 1 ? ' ¡Una!' : ''}</span>`).join('')}</p>
      <p class="aviso">${noticia()}</p>
      <div class="centro">
        <button class="naipe dorso" data-e="robar" ${meToca && !v.robada ? '' : 'disabled'}>Robar</button>
        <div class="naipe ${fondo(v.cima)}" ${estilo(v.cima)} role="img" aria-label="En la mesa: ${E.nombreCarta(v.cima)}">${cara(v.cima)}</div>
      </div>
      <p>Color: <b style="color:${TONO[v.color]}">${MARCA[v.color]} ${E.COLORES[v.color]}</b>${nombres.length > 2 ? ` · sentido ${v.sentido > 0 ? '→' : '←'}` : ''}</p>
      ${escoger === null ? '' : `<p>¿Qué color pides?</p><div class="fila">${E.COLORES.map((n, i) => `<button data-color="${i}" style="border-color:${TONO[i]}">${MARCA[i]} ${n}</button>`).join('')}</div>`}
      <div class="mano">${v.mano.map(c => `<button class="naipe ${fondo(c)}" ${estilo(c)} data-n="${c.n}" aria-label="${E.nombreCarta(c)}" ${v.jugables.includes(c.n) ? '' : 'disabled'}>${cara(c)}</button>`).join('')}</div>
      ${meToca && v.mano.length === 2 ? `<button data-e="aviso" aria-pressed="${aviso}">¡Una! (márcalo antes de tirar)</button>` : ''}
      ${meToca && v.robada ? '<button data-e="pasar">Pasar</button>' : ''}
      ${fin ? '<button class="principal" data-e="revancha">Revancha</button>' : ''}
    </div>`;
  }

  function tocar(ev) {
    const b = ev.target.closest('[data-e], [data-n], [data-color]');
    if (!b || !v) return;
    const { e, n, color } = b.dataset;
    if (e === 'aviso') { aviso = !aviso; sonido('toque'); return pintar(); }
    if (e) return hacer({ a: e });
    if (color !== undefined) return hacer({ a: 'tirar', n: escoger, color: Number(color), aviso });
    const carta = v.mano.find(c => c.n === Number(n));
    if (carta.c === null) { escoger = carta.n; sonido('toque'); return pintar(); }
    hacer({ a: 'tirar', n: carta.n, aviso });
  }
  nodo.addEventListener('click', tocar);

  return {
    actualizar(nueva) {
      v = nueva;
      const marca = `${v.id}:${v.jugada}`;
      if (marca !== visto) {
        escoger = null; aviso = false;
        if (v.jugada) {
          const u = v.noticia;
          sonido(v.fase === 'fin' ? 'fin' : u.olvido ? 'no' : u.que === 'tiro' ? (u.carta.v.length > 1 ? 'encender' : 'golpe') : 'toque');
          if (v.fase === 'fin' || v.turno === v.yo) vibrar(v.fase === 'fin' ? 200 : 40);
        }
      }
      visto = marca;
      pintar();
    },
    quitar() { nodo.removeEventListener('click', tocar); },
  };
}

// En un solo celular: de 2 a 4 puestos. Con varias personas, el celular se pasa y las manos se tapan.
let ultimo = { puestos: 2, personas: 1 };

export function montarEspantada(raiz, app) {
  const { estado, esc, sonido } = app;
  let espera, mesa = null, e = null, visible = 0, anotada = '', jugadores = [], personas = 1;
  const cancelar = () => { clearTimeout(espera); mesa?.quitar(); mesa = null; };

  function elegir() {
    raiz.innerHTML = `${app.cabecera}
      <p>Tira una carta del mismo color o figura. Al quedar con una, avisa. Gana quien se quede sin cartas.</p>
      ${selector(ultimo, 'Con varias personas, pásense el celular.')}`;
  }

  function jugar() {
    personas = ultimo.personas;
    jugadores = quienes(estado, ultimo);
    e = E.nuevo(ultimo.puestos);
    visible = personas === 1 ? 0 : -1;
    raiz.innerHTML = `${app.cabecera}<div></div>`;
    mesa = crearEspantada(raiz.lastElementChild, { ...app, nombres: jugadores.map(j => j.nombre), hacer });
    refrescar();
  }

  function hacer(a) {
    // La revancha la puede pedir cualquiera; lo demás, solo quien tiene el turno.
    if (!E.aplicar(e, e.turno, a)) return;
    if (a.a === 'revancha') visible = personas === 1 ? 0 : -1;
    refrescar();
  }

  function refrescar() {
    clearTimeout(espera);
    if (personas > 1 && visible !== e.turno) visible = -1;
    mesa.actualizar(E.vista(e, visible));
    const nodo = raiz.lastElementChild;
    nodo.querySelector('.tapa')?.remove();
    if (e.fase === 'fin') {
      if (anotada !== e.id) { anotada = e.id; anotar(app, 'espantada', personas, e.ganador); }
      return;
    }
    if (e.turno >= personas) {
      espera = setTimeout(() => { E.aplicar(e, e.turno, E.jugadaIA(E.vista(e, e.turno))); refrescar(); }, 1100);
    } else if (visible !== e.turno) {
      const tapa = Object.assign(document.createElement('div'), { className: 'tapa' });
      tapa.innerHTML = `<button class="principal" data-listo>Pásenle el celular a ${esc(jugadores[e.turno].nombre)}. Toca cuando lo tengas.</button>`;
      nodo.querySelector('.mano').before(tapa);
    }
  }

  function tocar(ev) {
    if (ev.target.closest('[data-listo]')) { sonido('toque'); visible = e.turno; return refrescar(); }
    const b = ev.target.closest('[data-r]');
    if (!b) return;
    const { r, v } = b.dataset;
    if (r !== 'jugar') sonido('toque');
    if (r === 'puestos' || r === 'personas') { elegirPuesto(ultimo, r, v); return elegir(); }
    if (r === 'jugar') { sonido('encender'); jugar(); }
  }
  raiz.addEventListener('click', tocar);
  elegir();
  return () => { cancelar(); raiz.removeEventListener('click', tocar); };
}
