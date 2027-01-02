// Pantallas de Stop: escribir, revisar y puntos. Sirve entre celulares y en uno solo, por turnos.
import * as S from './stop-logica.js';
import { quienes, anotar } from './puestos.js';

const SEGUNDOS = 60; // en un solo celular

export function crearStop(nodo, { nombres, hacer, sonido, vibrar, esc }) {
  let v = null, borrador = [], clave = '', formulario = '', visto = '', envio;

  const entregar = que => { clearTimeout(envio); hacer({ a: que, palabras: borrador }); };
  const quien = j => (j === v.yo && !v.porTurnos ? 'Tú' : esc(nombres[j]));

  function escribir() {
    const llave = `${clave}:escribir`;
    if (formulario === llave) return; // no se borra lo que se está escribiendo
    formulario = llave;
    nodo.innerHTML = `<div class="espantada stop">
      <p>Letra de la ronda ${v.numero} de ${S.RONDAS}</p><p class="letra">${v.letra}</p>
      ${v.porTurnos ? `<h2>${esc(nombres[v.yo])}</h2><p class="reloj" role="timer"></p>` : ''}
      ${S.CATEGORIAS.map((c, i) => `<label>${c}<input data-i="${i}" maxlength="${S.LARGO}" autocomplete="off" autocorrect="off" spellcheck="false"></label>`).join('')}
      <p class="aviso" role="status"></p>
      <button class="principal" data-s="${v.porTurnos ? 'enviar' : 'stop'}">${v.porTurnos ? 'Listo' : '¡STOP!'}</button>
    </div>`;
  }

  function revisar() {
    nodo.innerHTML = `<div class="espantada stop">
      <h2>Letra ${v.letra}</h2>
      <p class="nota">${v.paro === null ? '' : `${quien(v.paro)} ${v.paro === v.yo ? 'dijiste' : 'dijo'} Stop. `}Si una palabra no vale, tóquenla para anularla.</p>
      ${S.CATEGORIAS.map((c, i) => `<h3>${c}</h3>${nombres.map((n, j) => {
        const palabra = v.palabras[j][i];
        const puede = palabra && (j !== v.yo || v.porTurnos);
        return `<button class="respuesta ${v.anuladas[j][i] ? 'anulada' : ''}" data-s="anular" data-de="${j}" data-i="${i}" ${puede ? '' : 'disabled'}><small>${esc(n)}</small><span>${esc(palabra) || '—'}</span><b>${v.puntos[j][i]}</b></button>`;
      }).join('')}`).join('')}
      <ul class="lista">${nombres.map((n, j) => `<li><span>${esc(n)}</span><b>+${v.puntos[j].reduce((a, b) => a + b)} = ${v.totales[j] + v.puntos[j].reduce((a, b) => a + b)}</b></li>`).join('')}</ul>
      <button class="principal" data-s="siguiente">${v.numero < S.RONDAS ? 'Siguiente letra' : 'Ver quién ganó'}</button>
    </div>`;
  }

  function pintar() {
    if (v.fase === 'escribir') return escribir();
    formulario = '';
    if (v.fase === 'revisar') return revisar();
    if (v.fase === 'cerrando') {
      nodo.innerHTML = `<div class="espantada stop"><h2>¡STOP!</h2><p>Recogiendo las respuestas…</p>
        ${v.enviado[v.yo] ? '<button data-s="seguir">Seguir sin esperar</button>' : ''}</div>`;
      return;
    }
    const titulo = v.ganador === null ? '¡Empate!' : v.ganador === v.yo && !v.porTurnos ? '¡Ganaste!' : `Ganó ${esc(nombres[v.ganador])}`;
    nodo.innerHTML = `<div class="espantada stop"><h2 role="status">${titulo}</h2>
      <ul class="lista">${nombres.map((n, j) => `<li><span>${esc(n)}</span><b>${v.totales[j]}</b></li>`).join('')}</ul>
      <button class="principal" data-s="revancha">Revancha</button></div>`;
  }

  function tocar(ev) {
    const b = ev.target.closest('[data-s]');
    if (!b || !v || b.disabled) return;
    const { s, de, i } = b.dataset;
    if (s === 'anular') return hacer({ a: s, de: Number(de), i: Number(i) });
    if (s === 'siguiente') return hacer({ a: s, numero: v.numero });
    if (s === 'stop' && !borrador.every(p => S.normal(p).length > 1 && S.normal(p).startsWith(v.letra.toLowerCase()))) {
      sonido('no');
      nodo.querySelector('.aviso').textContent = `Llena las cinco con palabras que empiecen por ${v.letra}.`;
      return;
    }
    if (s === 'stop' || s === 'enviar') return entregar(s);
    hacer({ a: s });
  }
  const anotarLetra = ev => { if (ev.target.dataset.i !== undefined) borrador[ev.target.dataset.i] = ev.target.value; };
  nodo.addEventListener('click', tocar);
  nodo.addEventListener('input', anotarLetra);

  return {
    actualizar(nueva) {
      v = nueva;
      const llave = `${v.id}:${v.numero}:${v.yo}`;
      if (llave !== clave) { clave = llave; borrador = S.CATEGORIAS.map(() => ''); }
      const marca = `${v.id}:${v.numero}:${v.fase}`;
      if (marca !== visto) {
        sonido(v.fase === 'fin' ? 'fin' : v.fase === 'escribir' ? 'encender' : 'gol');
        vibrar(v.fase === 'cerrando' ? 250 : 60);
        visto = marca;
      }
      pintar();
      // Alguien dijo Stop: se entrega lo que haya. Espera un instante para no responder en medio del aviso.
      if (v.fase === 'cerrando' && !v.enviado[v.yo]) { clearTimeout(envio); envio = setTimeout(() => entregar('enviar'), 50); }
    },
    entregar,
    quitar() { clearTimeout(envio); nodo.removeEventListener('click', tocar); nodo.removeEventListener('input', anotarLetra); },
  };
}

// En un solo celular: se pasa, y cada quien tiene el mismo tiempo para escribir.
let personas = 2;

export function montarStop(raiz, app) {
  let e, mesa = null, reloj, jugadores = [], anotada = '';
  const parar = () => { clearInterval(reloj); };

  function elegir() {
    raiz.innerHTML = `${app.cabecera}
      <p>Sale una letra y se llenan cinco categorías. Única: 100; repetida: 50; vacía: 0. Son ${S.RONDAS} letras.</p>
      <h3>¿Cuántas personas?</h3>
      <div class="fila">${[2, 3, 4].map(n => `<button data-p="${n}" aria-pressed="${n === personas}">${n}</button>`).join('')}</div>
      <p class="nota">En un celular se escribe por turnos, con ${SEGUNDOS} segundos cada quien. Con "Jugar juntos" escriben todos a la vez.</p>
      <button class="principal" data-p="jugar">¡A jugar!</button>`;
  }

  function refrescar() {
    parar();
    const turno = e.palabras.findIndex(p => !p);
    const caja = raiz.lastElementChild;
    if (e.fase === 'escribir') {
      // Primero se pasa el celular; las palabras no aparecen hasta que lo tenga.
      caja.hidden = true;
      raiz.querySelector('.tapa')?.remove();
      const tapa = Object.assign(document.createElement('div'), { className: 'tapa' });
      tapa.innerHTML = `<button class="principal" data-listo="${turno}">Pásenle el celular a ${app.esc(jugadores[turno].nombre)}. Toca para ver la letra.</button>`;
      caja.before(tapa);
      return;
    }
    caja.hidden = false;
    mesa.actualizar(S.vista(e, 0));
    if (e.fase === 'fin' && anotada !== e.id) { anotada = e.id; anotar(app, 'stop', personas, e.ganador); }
  }

  function escribirTurno(j) {
    raiz.querySelector('.tapa').remove();
    raiz.lastElementChild.hidden = false;
    mesa.actualizar(S.vista(e, j));
    let quedan = SEGUNDOS;
    const marcar = () => { const r = raiz.querySelector('.reloj'); if (r) r.textContent = `${quedan} s`; };
    marcar();
    reloj = setInterval(() => {
      quedan--;
      marcar();
      if (quedan <= 0) { parar(); app.sonido('no'); mesa.entregar('enviar'); }
    }, 1000);
    raiz.querySelector('input')?.focus();
  }

  function hacer(a) {
    const j = a.a === 'enviar' ? e.palabras.findIndex(p => !p) : 0;
    if (S.aplicar(e, j, a)) refrescar();
  }

  function tocar(ev) {
    const listo = ev.target.closest('[data-listo]');
    if (listo) return escribirTurno(Number(listo.dataset.listo));
    const b = ev.target.closest('[data-p]');
    if (!b) return;
    app.sonido('toque');
    if (b.dataset.p !== 'jugar') { personas = Number(b.dataset.p); return elegir(); }
    jugadores = quienes(app.estado, { puestos: personas, personas });
    e = S.nuevo(personas, true);
    raiz.innerHTML = `${app.cabecera}<div></div>`;
    mesa = crearStop(raiz.lastElementChild, { ...app, nombres: jugadores.map(x => x.nombre), hacer });
    refrescar();
  }
  raiz.addEventListener('click', tocar);
  elegir();
  return () => { parar(); mesa?.quitar(); raiz.removeEventListener('click', tocar); };
}
