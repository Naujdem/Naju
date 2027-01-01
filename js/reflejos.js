// Pantallas del duelo de reflejos: elegir cuántos juegan y la mesa dividida en zonas.
import * as L from './reflejos-logica.js';
import * as D from './datos.js';
import { icono } from './arte.js';

let ultimo = { puestos: 2, personas: 2 };
const EXTRA = [{ nombre: 'Jugador 3', color: '#ffe14d' }, { nombre: 'Jugador 4', color: '#6dff8b' }];
const ENTRE_RONDAS = 1500;

export function montarReflejos(raiz, app) {
  const { estado, esc, sonido, vibrar } = app;
  let cancelar = () => {};

  function elegir() {
    const opcion = (clave, valor) => `<button data-r="${clave}" data-v="${valor}" aria-pressed="${ultimo[clave] === valor}">${valor}</button>`;
    const ia = ultimo.puestos - ultimo.personas;
    raiz.innerHTML = `${app.cabecera}
      <p>Cuando aparezca el espanto, toca primero tu zona. Tocar antes resta un punto. Gana quien llegue a ${L.META}.</p>
      <h3>¿Cuántos puestos?</h3>
      <div class="fila">${[2, 3, 4].map(n => opcion('puestos', n)).join('')}</div>
      <h3>¿Cuántas personas?</h3>
      <div class="fila">${Array.from({ length: ultimo.puestos }, (_, i) => opcion('personas', i + 1)).join('')}</div>
      <p class="nota">${ia ? `La IA ocupa ${ia === 1 ? 'un puesto' : `${ia} puestos`}. ` : ''}Pongan el celular en la mesa.</p>
      <button class="principal" data-r="jugar">¡A jugar!</button>`;
  }

  function jugar() {
    const { puestos, personas } = ultimo;
    const pareja = estado.pareja.map(id => D.perfil(estado, id));
    const quien = j => (j >= personas ? { nombre: puestos - personas > 1 ? `IA ${j - personas + 1}` : 'IA', color: '#b9aedd' }
      : j < 2 ? pareja[j] : EXTRA[j - 2]);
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
      // El marcador de pareja solo cambia si gana uno de los dos y ambos jugaron.
      if (personas >= 2 && g < 2) app.alTerminarPareja('reflejos', g);
      else if (personas === 1) app.alTerminarIA('reflejos', g === 0, Math.random().toString(36).slice(2));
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
    if (r === 'puestos' || r === 'personas') {
      ultimo[r] = Number(v);
      ultimo.personas = Math.min(ultimo.personas, ultimo.puestos);
      return elegir();
    }
    if (r === 'jugar' || r === 'otra') { cancelar(); sonido('encender'); return jugar(); }
    if (r === 'salir') { location.hash = ''; return; }
    raiz.querySelector('.duelo').acciones[r]();
  }
  raiz.addEventListener('click', alTocar);
  elegir();
  return () => { cancelar(); raiz.removeEventListener('click', alTocar); };
}
