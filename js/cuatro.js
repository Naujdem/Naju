// La pantalla de cuatro en línea. Sirve contra la IA, de a dos en un celular y entre celulares.
import * as C from './cuatro-logica.js';

export function crearCuatro(nodo, { nombres, hacer, sonido, vibrar, esc, deADos = () => false }) {
  let v = null, visto = '';

  function pintar() {
    const fin = v.fase === 'fin';
    const juntos = deADos();
    const meToca = !fin && (juntos || v.turno === v.yo);
    const titulo = fin
      ? (v.ganador === null ? '¡Empate!' : !juntos && v.ganador === v.yo ? '¡Ganaste!' : `Ganó ${esc(nombres[v.ganador])}`)
      : !juntos && v.turno === v.yo ? 'Tu turno' : `Turno de ${esc(nombres[v.turno])}`;
    nodo.innerHTML = `<div class="cuatro">
      <h2 role="status">${titulo}</h2>
      <p class="turnos">${nombres.map((n, j) => `<span class="${!fin && v.turno === j ? 'toca' : ''}"><i class="arepa a${j}"></i>${esc(n)}</span>`).join('')}</p>
      <div class="arepas">${v.tablero.map((q, i) => {
        const col = i % C.COLS;
        const clase = [q === null ? '' : `arepa a${q}`, v.linea.includes(i) ? 'gana' : '', v.ultimo === i ? 'cae' : ''].join(' ');
        const libre = meToca && C.hueco(v.tablero, col) >= 0;
        return `<button ${libre ? `data-col="${col}"` : 'disabled'} aria-label="Columna ${col + 1}, ${q === null ? 'vacía' : esc(nombres[q])}"><i class="${clase}"></i></button>`;
      }).join('')}</div>
      ${fin ? '<button class="principal" data-revancha>Revancha</button>' : '<p class="nota">Toca una columna para soltar la arepa.</p>'}
    </div>`;
  }

  function tocar(ev) {
    if (ev.target.closest('[data-revancha]')) return hacer({ a: 'revancha' });
    const b = ev.target.closest('[data-col]');
    if (b) hacer({ a: 'soltar', col: Number(b.dataset.col) });
  }
  nodo.addEventListener('click', tocar);

  return {
    actualizar(nueva) {
      v = nueva;
      // Sonido solo cuando cae una arepa nueva.
      const marca = v.ultimo === null ? '' : `${v.id}:${v.ultimo}`;
      if (marca && marca !== visto) {
        sonido(v.fase === 'fin' ? 'fin' : 'golpe');
        vibrar(v.fase === 'fin' ? 200 : 30);
      }
      visto = marca;
      pintar();
    },
    quitar() { nodo.removeEventListener('click', tocar); },
  };
}

// En este celular: contra la IA o de a dos, pasándose el turno.
export function montarCuatro(raiz, app) {
  let e, deADos = false, espera, vistaCuatro, anotada = '';
  raiz.innerHTML = `${app.cabecera}<div class="fila">
    <button data-modo="ia">Contra la IA</button><button data-modo="dos">De a dos</button></div><div></div>`;
  const [modos, caja] = [...raiz.children].slice(-2);

  function empezar(dos) {
    clearTimeout(espera);
    vistaCuatro?.quitar();
    deADos = dos;
    e = C.nuevo();
    for (const b of modos.children) b.setAttribute('aria-pressed', (b.dataset.modo === 'dos') === dos);
    vistaCuatro = crearCuatro(caja, { ...app, nombres: dos ? app.nombresPareja : [app.miNombre, 'la IA'], hacer, deADos: () => deADos });
    refrescar();
  }
  function refrescar() {
    vistaCuatro.actualizar(C.vista(e, deADos ? e.turno : 0));
    anotar();
    clearTimeout(espera);
    if (!deADos && e.fase === 'jugar' && e.turno === 1) {
      espera = setTimeout(() => { C.aplicar(e, 1, { a: 'soltar', col: C.jugadaIA(C.vista(e, 1)) }); refrescar(); }, 700);
    }
  }
  function hacer(a) {
    const quien = deADos ? e.turno : 0;
    if (!C.aplicar(e, quien, a)) return;
    refrescar();
  }
  // El resultado se anota una sola vez, apenas termina.
  function anotar() {
    if (e.fase !== 'fin' || anotada === e.id) return;
    anotada = e.id;
    if (deADos) app.alTerminarPareja('cuatro', e.ganador);
    else app.alTerminarIA('cuatro', e.ganador === null ? null : e.ganador === 0, e.id);
  }
  modos.addEventListener('click', ev => {
    const b = ev.target.closest('[data-modo]');
    if (b) { app.sonido('toque'); empezar(b.dataset.modo === 'dos'); }
  });
  empezar(false);
  return () => { clearTimeout(espera); vistaCuatro.quitar(); };
}
