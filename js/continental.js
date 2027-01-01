// La pantalla del continental: recibe una vista y manda acciones.
import * as C from './continental-logica.js';
import { carta, mini, ordenar } from './carta.js';

export function crearContinental(nodo, { nombres, hacer, sonido, vibrar, esc }) {
  let v = null, visto = '', elegidas = [], grupos = [], porPalo = true, reparto = '';

  const deMano = n => v.mano.find(c => c.n === n);
  // ¿Lo armado es justo lo que pide la ronda?
  const cumple = () => {
    const [t, r] = C.RONDAS[v.ronda];
    const tipos = grupos.map(g => C.juego(g.map(deMano)).tipo);
    return tipos.length === t + r && tipos.filter(x => x === 'trio').length === t;
  };

  function noticia() {
    const u = v.noticia;
    if (!u) return '&nbsp;';
    const tu = u.j === v.yo;
    const di = (a, b) => (tu ? a : b);
    if (u.j === null) return 'Se acabó el mazo.';
    const frase = {
      robo: () => `${di('robaste', 'robó')} del mazo`,
      cogio: () => `${di('cogiste', 'cogió')} ${C.nombreCarta(u.carta)}`,
      bajo: () => `${di('te bajaste', 'se bajó')}`,
      pego: () => `${di('pegaste', 'pegó')} ${C.nombreCarta(u.carta)}${u.comodin ? ` y ${di('recogiste', 'recogió')} un comodín` : ''}`,
      boto: () => `${di('botaste', 'botó')} ${C.nombreCarta(u.carta)}`,
      cerro: () => `${di('cerraste', 'cerró')} la ronda`,
    }[u.que]();
    return `${tu ? 'Tú' : esc(nombres[u.j])} ${frase}.`;
  }

  function tabla() {
    const fin = v.fase === 'fin';
    const titulo = !fin ? `Ronda ${v.ronda + 1} terminada`
      : v.ganador === null ? '¡Empate!' : v.ganador === v.yo ? '¡Ganaste!' : `Ganó ${esc(nombres[v.ganador])}`;
    return `<h2 role="status">${titulo}</h2><p class="aviso">${noticia()}</p>
      <ul class="lista">${nombres.map((n, j) => `<li><span>${esc(n)}</span><b>+${v.puntos[j]} = ${v.totales[j]}</b></li>`).join('')}</ul>
      <p class="nota">Gana quien menos puntos tenga.${fin ? '' : ` Sigue: ${C.contrato(v.ronda + 1)}.`}</p>
      <button class="principal" data-e="${fin ? 'revancha' : 'siguiente'}">${fin ? 'Revancha' : 'Siguiente ronda'}</button>`;
  }

  function mesa() {
    const meToca = v.turno === v.yo;
    const robar = meToca && v.etapa === 'robar';
    const jugar = meToca && v.etapa === 'jugar';
    const bajado = v.bajado[v.yo];
    const sueltas = ordenar(v.mano.filter(c => !grupos.some(g => g.includes(c.n))), porPalo);
    const una = elegidas.length === 1 ? elegidas[0] : null;
    const armado = elegidas.length >= 3 ? C.juego(elegidas.map(deMano)) : null;
    const guia = robar ? 'Roba del mazo o coge la de arriba.'
      : jugar && !bajado ? 'Arma lo que pide la ronda para bajarte, o bota una carta.'
      : jugar ? 'Pega cartas en la mesa o bota una para terminar.' : '';
    return `<h2 role="status">${meToca ? 'Tu turno' : `Turno de ${esc(nombres[v.turno])}`}</h2>
      <p>Ronda ${v.ronda + 1} de 7: <b>${C.contrato(v.ronda)}</b></p>
      <p class="turnos">${nombres.map((n, j) => `<span class="${v.turno === j ? 'toca' : ''}">${esc(n)}: ${v.cuantas[j]}${v.bajado[j] ? ' ✔' : ''} · ${v.totales[j]} pts</span>`).join('')}</p>
      <p class="aviso">${noticia()}</p>
      <div class="centro">
        <div><button class="fr dorso" data-e="mazo" ${robar ? '' : 'disabled'} aria-label="Robar del mazo">${v.mazo}</button><small>Mazo</small></div>
        <div>${v.arriba ? carta(v.arriba, '', `data-e="coger" ${robar ? '' : 'disabled'}`) : '<span class="fr hueco"></span>'}<small>Descarte</small></div>
      </div>
      <div class="tendido">${v.mesa.map((g, k) => `<button class="grupo" data-juego="${k}" ${jugar && bajado && una !== null && C.pegar(g, deMano(una)) ? '' : 'disabled'} aria-label="Juego: ${g.cartas.map(C.nombreCarta).join(', ')}">${g.cartas.map(mini).join('')}</button>`).join('') || '<p class="nota">Nadie se ha bajado todavía.</p>'}</div>
      ${guia ? `<p class="nota">${guia}</p>` : ''}
      ${grupos.length ? `<div class="tendido propios">${grupos.map((g, i) => `<button class="grupo" data-quitar="${i}" aria-label="Deshacer este juego">${C.juego(g.map(deMano)).cartas.map(mini).join('')}</button>`).join('')}</div>
        <div class="fila"><button class="principal" data-e="bajar" ${jugar && cumple() ? '' : 'disabled'}>Bajarme</button></div>` : ''}
      <div class="mano">${sueltas.map(c => carta(c, `${elegidas.includes(c.n) ? 'elegida' : ''} ${v.cogida === c.n ? 'cogida' : ''}`, `data-n="${c.n}"`)).join('')}</div>
      <div class="fila">
        ${bajado ? '' : `<button data-e="armar" ${jugar && armado ? '' : 'disabled'}>Armar juego</button>`}
        <button data-e="botar" ${jugar && una !== null ? '' : 'disabled'}>Botar</button>
        <button data-e="orden">Ordenar</button>
        ${jugar && !bajado ? '<button data-e="ayuda">Sugerir</button>' : ''}</div>`;
  }

  const pintar = () => { nodo.innerHTML = `<div class="espantada n51">${v.fase === 'jugar' ? mesa() : tabla()}</div>`; };

  function tocar(ev) {
    const b = ev.target.closest('[data-e], [data-n], [data-juego], [data-quitar]');
    if (!b || !v || b.disabled) return;
    const { e, n, juego, quitar } = b.dataset;
    if (juego !== undefined) return hacer({ a: 'pegar', n: elegidas[0], juego: Number(juego) });
    if (e === 'mazo') return hacer({ a: 'robar', de: 'mazo' });
    if (e === 'coger') return hacer({ a: 'robar', de: 'descarte' });
    if (e === 'revancha' || e === 'siguiente') return hacer({ a: e });
    if (e === 'botar') return hacer({ a: 'botar', n: elegidas[0] });
    if (e === 'bajar') { const juegos = grupos; grupos = []; return hacer({ a: 'bajar', juegos }); }
    if (n !== undefined) {
      const id = Number(n);
      elegidas = elegidas.includes(id) ? elegidas.filter(x => x !== id) : [...elegidas, id];
    }
    if (quitar !== undefined) grupos.splice(Number(quitar), 1);
    if (e === 'armar') { grupos.push(elegidas); elegidas = []; }
    if (e === 'orden') porPalo = !porPalo;
    if (e === 'ayuda') {
      grupos = C.mejorBajada(v.mano, v.ronda) ?? [];
      elegidas = [];
      if (!grupos.length) sonido('no');
    }
    sonido('toque');
    pintar();
  }
  nodo.addEventListener('click', tocar);

  return {
    actualizar(nueva) {
      const clave = `${nueva.id}:${nueva.ronda}:${nueva.yo}`;
      v = nueva;
      const marca = `${v.id}:${v.jugada}`;
      if (clave !== reparto) { elegidas = []; grupos = []; reparto = clave; }
      if (marca !== visto) {
        elegidas = [];
        if (v.jugada && v.noticia) {
          const q = v.noticia.que;
          sonido(v.fase !== 'jugar' ? 'fin' : q === 'bajo' ? 'gol' : q === 'pego' ? 'ficha' : 'toque');
          if (v.fase !== 'jugar' || (v.turno === v.yo && v.etapa === 'robar')) vibrar(v.fase !== 'jugar' ? 200 : 40);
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
