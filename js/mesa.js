// Lo común de los juegos de cartas en un solo celular: turnos de la IA y pasar el celular sin mostrar las manos.
import { selector, elegirPuesto, quienes, anotar } from './puestos.js';

// logica: { nuevo, aplicar, vista, jugadaIA }. crear: arma la pantalla de la mesa.
export function montarMesaDeCartas(raiz, app, { juego, logica, crear, intro, ultimo, pausaIA = 1100, alFinal, abierto = false }) {
  const { estado, esc, sonido } = app;
  let espera, mesa = null, e = null, visible = 0, anotada = '', jugadores = [], personas = 1;
  const inicial = () => (personas === 1 ? 0 : -1); // -1: no se ve ninguna mano

  function elegir() {
    raiz.innerHTML = `${app.cabecera}${intro}${selector(ultimo, 'Con varias personas, pásense el celular.')}`;
  }

  function jugar() {
    personas = ultimo.personas;
    jugadores = quienes(estado, ultimo);
    e = logica.nuevo(ultimo.puestos);
    visible = inicial();
    raiz.innerHTML = `${app.cabecera}<div></div>`;
    mesa = crear(raiz.lastElementChild, { ...app, nombres: jugadores.map(j => j.nombre), hacer });
    refrescar();
  }

  function hacer(a) {
    // La revancha la puede pedir cualquiera; lo demás, solo quien tiene el turno.
    if (!logica.aplicar(e, e.turno, a)) return app.sonido('no');
    if (a.a === 'revancha' || a.a === 'siguiente') visible = inicial();
    refrescar();
  }

  function refrescar() {
    clearTimeout(espera);
    // abierto: no hay nada que esconder, así que no hace falta pasar tapado.
    if (abierto) visible = e.turno < personas ? e.turno : -1;
    else if (personas > 1 && visible !== e.turno) visible = -1;
    mesa.actualizar(logica.vista(e, visible));
    const nodo = raiz.lastElementChild;
    if (e.fase === 'fin') {
      if (anotada !== e.id) { anotada = e.id; (alFinal ?? anotar)(app, juego, personas, e.ganador, ultimo.puestos); }
      return;
    }
    if (e.fase !== 'jugar') return; // entre rondas, todos miran los puntos
    if (e.turno >= personas) {
      espera = setTimeout(() => {
        logica.aplicar(e, e.turno, logica.jugadaIA(logica.vista(e, e.turno)));
        refrescar();
      }, pausaIA);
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
  return () => { clearTimeout(espera); mesa?.quitar(); raiz.removeEventListener('click', tocar); };
}
