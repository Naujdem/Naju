// La pantalla de la memoria. Sirve contra la IA, de a dos en un celular y entre celulares.
import * as M from './memoria-logica.js';
import { avatar } from './arte.js';

const COLOR = ['#ff4fa3', '#35e0ff', '#ffe14d', '#6dff8b'];

export function crearMemoria(nodo, { nombres, hacer, sonido, vibrar, esc, deADos = () => false }) {
  let v = null, visto = '', antes = [];

  function pintar() {
    const fin = v.fase === 'fin';
    const juntos = deADos();
    const meToca = !fin && (juntos || v.turno === v.yo);
    const titulo = fin
      ? (v.ganador === null ? '¡Empate!' : !juntos && v.ganador === v.yo ? '¡Ganaste!' : `Ganó ${esc(nombres[v.ganador])}`)
      : !juntos && v.turno === v.yo ? 'Tu turno' : `Turno de ${esc(nombres[v.turno])}`;
    nodo.innerHTML = `<div class="memoria">
      <h2 role="status">${titulo}</h2>
      <p class="turnos">${nombres.map((n, j) => `<span class="${!fin && v.turno === j ? 'toca' : ''}" style="color:${COLOR[j]}">${esc(n)}: ${v.puntos[j]}</span>`).join('')}</p>
      <div class="cartas">${v.cartas.map((f, c) => {
        const dueno = v.duenos[c];
        const clase = [f ? 'arriba' : '', dueno === null ? '' : 'hecha', v.abiertas.includes(c) && !antes.includes(c) ? 'gira' : ''].join(' ');
        // Las dos que fallaron también se pueden volver a tocar.
        const libre = meToca && dueno === null && (v.abiertas.length === 2 || !v.abiertas.includes(c));
        return `<button class="${clase}" ${dueno === null ? '' : `style="--c:${COLOR[dueno]}"`} ${libre ? `data-c="${c}"` : 'disabled'} aria-label="Carta ${c + 1}, ${f ? M.FICHAS[f] : 'tapada'}">${f ? avatar(f) : ''}</button>`;
      }).join('')}</div>
      ${fin ? '<button class="principal" data-revancha>Revancha</button>'
        : `<p class="nota">${v.abiertas.length ? v.abiertas.map(c => M.FICHAS[v.cartas[c]]).join(' · ') : 'Voltea dos cartas y busca la pareja.'}</p>`}
    </div>`;
    antes = v.abiertas;
  }

  function tocar(ev) {
    if (ev.target.closest('[data-revancha]')) return hacer({ a: 'revancha' });
    const b = ev.target.closest('[data-c]');
    if (b) hacer({ a: 'voltear', c: Number(b.dataset.c) });
  }
  nodo.addEventListener('click', tocar);

  return {
    actualizar(nueva) {
      const parejas = v && v.id === nueva.id ? v.puntos.reduce((a, b) => a + b) : 0;
      v = nueva;
      const marca = `${v.id}:${v.jugada}`;
      if (v.jugada && marca !== visto) {
        const acerto = v.puntos.reduce((a, b) => a + b) > parejas;
        sonido(v.fase === 'fin' ? 'fin' : acerto ? 'ficha' : 'toque');
        if (acerto) vibrar(v.fase === 'fin' ? 200 : 60);
      }
      visto = marca;
      pintar();
    },
    quitar() { nodo.removeEventListener('click', tocar); },
  };
}

// En este celular: contra la IA o de a dos, pasándose el turno.
export function montarMemoria(raiz, app) {
  let e, deADos = false, espera, pantalla, anotada = '';
  raiz.innerHTML = `${app.cabecera}<div class="fila">
    <button data-modo="ia">Contra la IA</button><button data-modo="dos">De a dos</button></div><div></div>`;
  const [modos, caja] = [...raiz.children].slice(-2);

  function empezar(dos) {
    clearTimeout(espera);
    pantalla?.quitar();
    deADos = dos;
    e = M.nuevo(2);
    for (const b of modos.children) b.setAttribute('aria-pressed', (b.dataset.modo === 'dos') === dos);
    pantalla = crearMemoria(caja, { ...app, nombres: dos ? app.nombresPareja : [app.miNombre, 'la IA'], hacer, deADos: () => deADos });
    refrescar();
  }
  function refrescar() {
    pantalla.actualizar(M.vista(e, deADos ? e.turno : 0));
    if (e.fase === 'fin' && anotada !== e.id) {
      anotada = e.id;
      if (deADos) app.alTerminarPareja('memoria', e.ganador);
      else app.alTerminarIA('memoria', e.ganador === null ? null : e.ganador === 0, e.id);
    }
    clearTimeout(espera);
    if (!deADos && e.fase === 'jugar' && e.turno === 1) {
      // Más pausa antes de la primera carta, para alcanzar a ver lo anterior.
      espera = setTimeout(() => { M.aplicar(e, 1, { a: 'voltear', c: M.jugadaIA(e) }); refrescar(); }, e.abiertas.length === 1 ? 800 : 1500);
    }
  }
  function hacer(a) { if (M.aplicar(e, deADos ? e.turno : 0, a)) refrescar(); }
  modos.addEventListener('click', ev => {
    const b = ev.target.closest('[data-modo]');
    if (b) { app.sonido('toque'); empezar(b.dataset.modo === 'dos'); }
  });
  empezar(false);
  return () => { clearTimeout(espera); pantalla.quitar(); };
}
