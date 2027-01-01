// La máquina "Naipe": se elige el juego. Aquí está la pantalla del 51.
import * as N from './naipe51-logica.js';
import * as C from './continental-logica.js';
import { carta, mini, ordenar } from './carta.js';
import { crearContinental } from './continental.js';
import * as T from './tute-logica.js';
import { crearTute } from './tute.js';
import { anotar } from './puestos.js';
import { montarMesaDeCartas } from './mesa.js';

export function crearNaipe(nodo, { nombres, hacer, sonido, vibrar, esc }) {
  let v = null, visto = '', elegidas = [], grupos = [], porPalo = true, partida = '';

  const enGrupo = n => grupos.some(g => g.includes(n));
  const deMano = n => v.mano.find(c => c.n === n);
  const puntosGrupos = () => grupos.reduce((s, g) => s + N.juego(g.map(deMano)).puntos, 0);

  function noticia() {
    const u = v.noticia;
    if (!u) return '&nbsp;';
    const tu = u.j === v.yo;
    const quien = tu ? 'Tú' : esc(nombres[u.j]);
    const di = (a, b) => (tu ? a : b);
    const frase = {
      robo: () => `${di('robaste', 'robó')} del mazo`,
      cogio: () => `${di('cogiste', 'cogió')} ${N.nombreCarta(u.carta)}`,
      devolvio: () => `${di('devolviste', 'devolvió')} la carta`,
      bajo: () => `${di('bajaste', 'bajó')} ${u.puntos} puntos`,
      pego: () => `${di('pegaste', 'pegó')} ${N.nombreCarta(u.carta)}${u.comodin ? ` y ${di('recogiste', 'recogió')} un comodín` : ''}`,
      boto: () => `${di('botaste', 'botó')} ${N.nombreCarta(u.carta)}`,
    }[u.que]();
    return `${quien} ${frase}.`;
  }

  function pintar() {
    const fin = v.fase === 'fin';
    const meToca = !fin && v.turno === v.yo;
    const robar = meToca && v.etapa === 'robar';
    const jugar = meToca && v.etapa === 'jugar';
    const bajado = v.bajado[v.yo];
    const debe = jugar && v.cogida !== null && !bajado;
    const titulo = fin ? (v.ganador === null ? '¡Empate!' : v.ganador === v.yo ? '¡Ganaste!' : `Ganó ${esc(nombres[v.ganador])}`)
      : meToca ? 'Tu turno' : `Turno de ${esc(nombres[v.turno])}`;
    const sueltas = ordenar(v.mano.filter(c => !enGrupo(c.n)), porPalo);
    const una = elegidas.length === 1 ? elegidas[0] : null;
    const armado = elegidas.length >= 3 ? N.juego(elegidas.map(deMano)) : null;
    const guia = robar ? 'Roba del mazo o coge la de arriba.'
      : debe ? `Cogiste del descarte: bájate usando esa carta o devuélvela.`
      : jugar && !bajado ? 'Arma juegos que sumen 51 para bajarte, o bota una carta.'
      : jugar ? 'Baja juegos, pega cartas en la mesa o bota una para terminar.' : '';

    nodo.innerHTML = `<div class="espantada n51">
      <h2 role="status">${titulo}</h2>
      <p class="turnos">${nombres.map((n, j) => `<span class="${!fin && v.turno === j ? 'toca' : ''}">${esc(n)}: ${v.cuantas[j]}${v.bajado[j] ? ' ✔' : ''}${fin ? ` · ${v.puntos[j]} pts` : ''}</span>`).join('')}</p>
      <p class="aviso">${noticia()}</p>
      <div class="centro">
        <div><button class="fr dorso" data-e="mazo" ${robar ? '' : 'disabled'} aria-label="Robar del mazo">${v.mazo}</button><small>Mazo</small></div>
        <div>${v.arriba ? carta(v.arriba, '', `data-e="coger" ${v.puedeCoger ? '' : 'disabled'}`) : '<span class="fr hueco"></span>'}<small>Descarte</small></div>
      </div>
      <div class="tendido">${v.mesa.map((g, k) => `<button class="grupo" data-juego="${k}" ${jugar && bajado && una !== null && N.pegar(g, deMano(una)) ? '' : 'disabled'} aria-label="Juego: ${g.cartas.map(N.nombreCarta).join(', ')}">${g.cartas.map(mini).join('')}</button>`).join('') || '<p class="nota">Nadie se ha bajado todavía.</p>'}</div>
      ${guia ? `<p class="nota">${guia}</p>` : ''}
      ${grupos.length ? `<div class="tendido propios">${grupos.map((g, i) => `<button class="grupo" data-quitar="${i}" aria-label="Deshacer este juego">${N.juego(g.map(deMano)).cartas.map(mini).join('')}</button>`).join('')}</div>
        <div class="fila"><button class="principal" data-e="bajar" ${bajado || puntosGrupos() >= N.PARA_BAJARSE ? '' : 'disabled'}>Bajar (${puntosGrupos()} puntos)</button></div>` : ''}
      <div class="mano">${sueltas.map(c => carta(c, `${elegidas.includes(c.n) ? 'elegida' : ''} ${v.cogida === c.n ? 'cogida' : ''}`, `data-n="${c.n}"`)).join('')}</div>
      ${fin ? '<button class="principal" data-e="revancha">Revancha</button>' : `<div class="fila">
        <button data-e="armar" ${jugar && armado ? '' : 'disabled'}>Armar juego</button>
        <button data-e="botar" ${jugar && !debe && una !== null ? '' : 'disabled'}>Botar</button>
        <button data-e="orden">Ordenar</button>
        ${jugar ? '<button data-e="ayuda">Sugerir</button>' : ''}
        ${debe ? '<button data-e="devolver">Devolver</button>' : ''}</div>`}
    </div>`;
  }

  function tocar(ev) {
    const b = ev.target.closest('[data-e], [data-n], [data-juego], [data-quitar]');
    if (!b || !v || b.disabled) return;
    const { e, n, juego, quitar } = b.dataset;
    if (juego !== undefined) return hacer({ a: 'pegar', n: elegidas[0], juego: Number(juego) });
    if (e === 'mazo') return hacer({ a: 'robar', de: 'mazo' });
    if (e === 'coger') return hacer({ a: 'robar', de: 'descarte' });
    if (e === 'devolver' || e === 'revancha') { grupos = []; return hacer({ a: e }); }
    if (e === 'botar') { grupos = []; return hacer({ a: 'botar', n: elegidas[0] }); }
    if (e === 'bajar') { const juegos = grupos; grupos = []; return hacer({ a: 'bajar', juegos }); }
    if (n !== undefined) {
      const id = Number(n);
      elegidas = elegidas.includes(id) ? elegidas.filter(x => x !== id) : [...elegidas, id];
    }
    if (quitar !== undefined) grupos.splice(Number(quitar), 1);
    if (e === 'armar') { grupos.push(elegidas); elegidas = []; }
    if (e === 'orden') porPalo = !porPalo;
    if (e === 'ayuda') {
      const m = N.mejorBajada(v.mano, v.cogida !== null && !v.bajado[v.yo] ? v.cogida : null);
      grupos = v.bajado[v.yo] || m.puntos >= N.PARA_BAJARSE ? m.juegos : [];
      elegidas = [];
      if (!grupos.length) sonido('no');
    }
    sonido('toque');
    pintar();
  }
  nodo.addEventListener('click', tocar);

  return {
    actualizar(nueva) {
      const otro = !v || v.yo !== nueva.yo || partida !== nueva.id;
      v = nueva;
      partida = v.id;
      const marca = `${v.id}:${v.jugada}`;
      if (otro) { elegidas = []; grupos = []; }
      if (marca !== visto) {
        elegidas = [];
        if (v.jugada) {
          sonido(v.fase === 'fin' ? 'fin' : v.noticia.que === 'bajo' ? 'gol' : v.noticia.que === 'pego' ? 'ficha' : 'toque');
          if (v.fase === 'fin' || (v.turno === v.yo && v.etapa === 'robar')) vibrar(v.fase === 'fin' ? 200 : 40);
        }
      }
      // Lo armado se conserva mientras las cartas sigan en la mano.
      grupos = grupos.filter(g => g.every(id => deMano(id)));
      visto = marca;
      pintar();
    },
    quitar() { nodo.removeEventListener('click', tocar); },
  };
}

// En un solo celular: de 2 a 4 puestos.
const ultimo = { puestos: 2, personas: 1 };

const JUEGOS = {
  51: {
    logica: N, crear: crearNaipe,
    intro: `<h3>51</h3>
      <p>En tu turno robas una carta y botas otra. Los juegos son 3 o 4 iguales de distinto palo, o escaleras de 3 o más del mismo palo.</p>
      <p class="nota">La primera vez que bajes, tus juegos deben sumar ${N.PARA_BAJARSE}: J, Q y K valen 10 y el as 11 (1 en A-2-3). Después puedes pegar cartas en la mesa. Gana quien se quede sin cartas.</p>`,
  },
  continental: {
    logica: C, crear: crearContinental,
    intro: `<h3>Continental</h3>
      <p>Siete rondas, y en cada una hay que bajarse con una combinación distinta. Trío: 3 o más del mismo número. Escalera: 4 o más seguidas del mismo palo.</p>
      <p class="nota">Al cerrar la ronda, las cartas que queden en la mano suman puntos: 2 a 7 valen 5; 8 a K, 10; as, 20; comodín, 50. Gana quien menos puntos junte.</p>`,
  },
  tute: {
    logica: T, crear: crearTute, pausaIA: 1200,
    intro: `<h3>Tute</h3>
      <p>Se juegan bazas con la baraja española. As vale 11, tres 10, rey 4, caballo 3 y sota 2; la última baza, 10. Gana quien más puntos junte.</p>
      <p class="nota">Al ganar una baza se puede cantar rey y caballo del mismo palo: 20, o 40 si es el de triunfo. Los cuatro reyes o caballos son tute y gana la partida. De a cuatro se juega en parejas.</p>`,
    // De a cuatro gana una pareja: solo se anota si una persona jugó contra la IA.
    alFinal: (app, juego, personas, ganador, puestos) => {
      if (puestos < 4) anotar(app, juego, personas, ganador);
      else if (personas === 1) anotar(app, juego, 1, ganador);
    },
  },
};

export function montarNaipe(raiz, app) {
  let desmontar = null;
  function elegir(ev) {
    const b = ev.target.closest('[data-naipe]');
    if (!b) return;
    app.sonido('toque');
    raiz.removeEventListener('click', elegir);
    desmontar = montarMesaDeCartas(raiz, app, { juego: 'naipe', ultimo: { ...ultimo }, pausaIA: 900, ...JUEGOS[b.dataset.naipe] });
  }
  raiz.innerHTML = `${app.cabecera}<h3>¿Qué jugamos?</h3>
    <button class="principal" data-naipe="51">51</button>
    <button class="principal" data-naipe="continental">Continental</button>
    <button class="principal" data-naipe="tute">Tute</button>`;
  raiz.addEventListener('click', elegir);
  return () => { raiz.removeEventListener('click', elegir); desmontar?.(); };
}
