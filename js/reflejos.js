// Pantallas del duelo de reflejos: elegir cuántos juegan y la mesa dividida en zonas.
import * as L from './reflejos-logica.js';
import { icono } from './arte.js';
import { selector, elegirPuesto, quienes, anotar } from './puestos.js';

let ultimo = { puestos: 2, personas: 2 };
const ENTRE_RONDAS = 1500;

export function montarReflejos(raiz, app) {
  const { estado, esc, sonido, vibrar } = app;
  let cancelar = () => {};

  function elegir() {
    raiz.innerHTML = `${app.cabecera}
      <p>Cuando aparezca el espanto, toca primero tu zona. Tocar antes resta un punto. Gana quien llegue a ${L.META}.</p>
      ${selector(ultimo)}`;
  }

  function jugar() {
    const { puestos, personas } = ultimo;
    const jugadores = quienes(estado, ultimo);
    const quien = j => jugadores[j];
    // La zona 0 va abajo y la 1 arriba, para que la pareja quede frente a frente.
    const orden = { 2: [1, 0], 3: [1, 0, 2], 4: [1, 2, 0, 3] }[puestos];
    raiz.innerHTML = `<div class="duelo z${puestos}">${orden.map(j => `
      <button class="zona${j === 1 || (j === 2 && puestos === 4) ? ' girada' : ''}" style="--c:${quien(j).color}" data-z="${j}" ${j >= personas ? 'data-ia' : ''}>
        <span>${esc(quien(j).nombre)}</span><b>0</b><em></em></button>`).join('')}
      <div class="espanto" hidden>${icono('huye')}</div>
      <button class="pausa" data-r="pausa" aria-label="Pausa">II</button><div class="velo" hidden></div></div>`;
    const mesa = raiz.querySelector('.duelo');
    const velo = mesa.querySelector('.velo');
    const espanto = mesa.querySelector('.espanto');
    const zonas = []; for (const z of mesa.querySelectorAll('.zona')) zonas[Number(z.dataset.z)] = z;
    const e = L.nuevo(puestos, personas, performance.now());
    let cuadro = 0, otra = 0, pausado = 0, bloqueo = null;
    const noApagar = () => navigator.wakeLock?.request('screen').then(b => (bloqueo = b)).catch(() => {});

    function pintar() {
      espanto.hidden = e.fase !== 'ya';
      mesa.classList.toggle('ya', e.fase === 'ya');
      zonas.forEach((z, j) => {
        z.querySelector('b').textContent = e.puntos[j];
        z.querySelector('em').textContent = e.punto === j ? '¡Punto!' : e.fuera[j] ? '¡Muy pronto!' : e.fase === 'ya' ? '¡Ya!' : 'Espera…';
        z.classList.toggle('gana', e.punto === j);
        z.classList.toggle('fuera', e.fuera[j]);
      });
    }

    function suceso(s) {
      if (!s) return;
      if (s === 'ya') { sonido('encender'); vibrar(40); }
      else if (s === 'antes') sonido('no');
      else if (s === 'punto') {
        sonido('ficha'); vibrar(80);
        otra = setTimeout(() => { L.siguiente(e, performance.now()); pintar(); }, ENTRE_RONDAS);
      }
      pintar();
      if (s === 'fin') terminar();
    }

    function paso() {
      suceso(L.avanzar(e, performance.now()));
      if (e.fase !== 'fin') cuadro = requestAnimationFrame(paso);
    }
    const parar = () => { cancelAnimationFrame(cuadro); clearTimeout(otra); };

    function pausar() {
      if (pausado || e.fase === 'fin') return;
      pausado = performance.now();
      parar();
      velo.innerHTML = `<div class="ficha"><h2>Pausa</h2><button class="principal" data-r="seguir">Seguir</button>
        <button data-r="otra">Empezar de nuevo</button><button data-r="salir">Salir</button></div>`;
      velo.hidden = false;
    }
    function seguir() {
      pausado = 0; velo.hidden = true;
      // La ronda a medias se vuelve a empezar, para que la pausa no dé ventaja.
      if (e.fase !== 'punto') { e.fase = 'punto'; }
      L.siguiente(e, performance.now());
      pintar(); noApagar(); paso();
    }

    function terminar() {
      parar();
      const g = e.ganador;
      anotar(app, 'reflejos', personas, g);
      sonido('fin'); vibrar(300);
      velo.innerHTML = `<div class="ficha"><h2>Ganó ${esc(quien(g).nombre)}</h2>
        <button class="principal" data-r="otra">Revancha</button><button data-r="salir">Salir</button></div>`;
      // Un momento antes de mostrar los botones, para que no los toque un dedo apurado.
      otra = setTimeout(() => (velo.hidden = false), 900);
    }

    const oculto = () => document.hidden && pausar();
    document.addEventListener('visibilitychange', oculto);
    // pointerdown, y no click: responde al instante y admite varios dedos a la vez.
    mesa.addEventListener('pointerdown', ev => {
      const z = ev.target.closest('.zona');
      if (!z || pausado || 'ia' in z.dataset) return;
      ev.preventDefault();
      const ahora = performance.now();
      suceso(L.avanzar(e, ahora));
      suceso(L.tocar(e, Number(z.dataset.z)));
    });

    cancelar = () => {
      parar();
      document.removeEventListener('visibilitychange', oculto);
      bloqueo?.release().catch(() => {});
      cancelar = () => {};
    };
    mesa.acciones = { pausa: pausar, seguir };
    pintar(); noApagar(); paso();
  }

  function alTocar(ev) {
    const b = ev.target.closest('[data-r]');
    if (!b) return;
    const { r, v } = b.dataset;
    if (r !== 'jugar') sonido('toque');
    if (r === 'puestos' || r === 'personas') { elegirPuesto(ultimo, r, v); return elegir(); }
    if (r === 'jugar' || r === 'otra') { cancelar(); sonido('encender'); return jugar(); }
    if (r === 'salir') { location.hash = ''; return; }
    raiz.querySelector('.duelo').acciones[r]();
  }
  raiz.addEventListener('click', alTocar);
  elegir();
  return () => { cancelar(); raiz.removeEventListener('click', alTocar); };
}
