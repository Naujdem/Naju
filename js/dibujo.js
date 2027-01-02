// Pantallas de Adivina el dibujo. Sirve entre celulares y en uno solo, adivinando en voz alta.
import * as B from './dibujo-logica.js';
import { quienes, anotar } from './puestos.js';

const CADA = 400; // cada cuánto se mandan los pedazos del trazo

export function crearDibujo(nodo, { nombres, hacer, sonido, vibrar, esc }) {
  let v = null, marco = '', color = 0, trazo = null, numero = 0, limite = 0, reloj, visto = '', oculta = false;
  const mias = () => v.yo === v.turno;
  const $ = s => nodo.querySelector(s);

  function lienzo() {
    const c = $('canvas');
    if (!c) return;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 1000, 1000);
    g.lineCap = g.lineJoin = 'round';
    const raya = t => {
      g.strokeStyle = B.COLORES[t.c];
      g.lineWidth = t.c === B.COLORES.length - 1 ? 60 : 12;
      g.beginPath();
      g.moveTo(t.p[0], t.p[1]);
      for (let i = 0; i < t.p.length; i += 2) g.lineTo(t.p[i] + .1, t.p[i + 1]);
      g.stroke();
    };
    v.trazos.forEach(raya);
    if (trazo) raya({ c: trazo.c, p: trazo.todo });
  }

  function mandar() {
    if (!trazo?.nuevo.length) return;
    const p = trazo.nuevo;
    trazo.nuevo = [];
    hacer({ a: 'trazo', i: trazo.i, c: trazo.c, p });
  }
  function punto(ev) {
    const r = $('canvas').getBoundingClientRect();
    return [ev.clientX - r.left, ev.clientY - r.top].map(x => Math.round(Math.max(0, Math.min(1000, x / r.width * 1000))));
  }
  function empezar(ev) {
    if (!mias() || v.fase !== 'dibujar' || ev.target.tagName !== 'CANVAS' || trazo) return;
    ev.preventDefault();
    try { ev.target.setPointerCapture(ev.pointerId); } catch {}
    const p = punto(ev);
    trazo = { i: Date.now() % 1e9, c: color, dedo: ev.pointerId, todo: [...p], nuevo: [...p], enviado: Date.now() };
    lienzo();
  }
  function mover(ev) {
    if (!trazo || ev.pointerId !== trazo.dedo) return;
    const [x, y] = punto(ev), l = trazo.todo;
    if (Math.hypot(x - l.at(-2), y - l.at(-1)) < 8) return; // menos puntos, menos datos
    l.push(x, y);
    trazo.nuevo.push(x, y);
    if (Date.now() - trazo.enviado > CADA) { trazo.enviado = Date.now(); mandar(); }
    lienzo();
  }
  function soltar(ev) {
    if (!trazo || ev.pointerId !== trazo.dedo) return;
    mandar();
    trazo = null;
    lienzo();
  }

  const marcador = () => `<p class="turnos">${nombres.map((n, j) => `<span class="${v.turno === j ? 'toca' : ''}">${esc(n)}: ${v.totales[j]}${v.acertaron.includes(j) ? ' ✔' : ''}</span>`).join('')}</p>`;

  function armar() {
    const dibuja = mias();
    if (v.fase === 'elegir') {
      return `<h2>${dibuja ? 'Escoge qué dibujar' : `${esc(nombres[v.turno])} está escogiendo…`}</h2><div class="marca"></div>
        ${dibuja ? `${v.porTurnos ? '<p class="nota">Que los demás no miren.</p>' : ''}${v.opciones.map((p, i) => `<button class="principal" data-g="elegir" data-i="${i}">${p}</button>`).join('')}` : ''}`;
    }
    if (v.fase === 'dibujar') {
      return `<h2 class="titulo"></h2><p class="reloj" role="timer"></p><div class="marca"></div>
        <canvas width="1000" height="1000" class="${dibuja ? 'pintable' : ''}" aria-label="Dibujo"></canvas>
        ${dibuja ? `<div class="colores-dibujo">${B.COLORES.map((c, i) => `<button data-g="color" data-i="${i}" style="--c:${c}" aria-label="${i === B.COLORES.length - 1 ? 'Borrador' : `Color ${i + 1}`}" aria-pressed="${i === color}">${i === B.COLORES.length - 1 ? '⌫' : ''}</button>`).join('')}</div>
          <div class="fila"><button data-g="deshacer">Deshacer</button><button data-g="borrar">Borrar todo</button>${v.porTurnos ? '<button data-g="ojo">Ocultar palabra</button>' : ''}</div>
          ${v.porTurnos ? `<p class="nota">¿Quién adivinó?</p><div class="fila">${nombres.map((n, j) => (j === v.turno ? '' : `<button class="principal" data-g="acerto" data-i="${j}">${esc(n)}</button>`)).join('')}<button data-g="tiempo">Nadie</button></div>` : ''}`
        : `<div class="intentos"></div><form class="fila"><input maxlength="24" placeholder="¿Qué es?" aria-label="Tu respuesta" autocomplete="off" autocorrect="off" spellcheck="false"><button class="principal">Enviar</button></form>`}`;
    }
    const fin = v.fase === 'fin';
    const titulo = !fin ? 'Era…' : v.ganador === null ? '¡Empate!' : v.ganador === v.yo && !v.porTurnos ? '¡Ganaste!' : `Ganó ${esc(nombres[v.ganador])}`;
    return `<h2 role="status">${titulo}</h2><p class="codigo palabra">${v.palabra}</p>
      <canvas width="1000" height="1000" aria-label="Dibujo"></canvas>
      <ul class="lista">${nombres.map((n, j) => `<li><span>${esc(n)}</span><b>+${v.ganados[j]} = ${v.totales[j]}</b></li>`).join('')}</ul>
      <button class="principal" data-g="${fin ? 'revancha' : 'siguiente'}">${fin ? 'Revancha' : 'Siguiente dibujo'}</button>`;
  }

  function refrescar() {
    const m = `${v.id}:${v.numero}:${v.fase}:${v.yo}`;
    // Solo se rearma al cambiar de momento, para no borrar lo que se escribe.
    if (m !== marco) { marco = m; nodo.innerHTML = `<div class="espantada dibujo">${armar()}</div>`; }
    if ($('.marca')) $('.marca').innerHTML = marcador();
    if (v.fase === 'dibujar') {
      $('.titulo').textContent = mias() ? `Dibuja: ${oculta ? '•••' : v.palabra}` : v.acertaron.includes(v.yo) ? '¡Adivinaste!' : v.pista;
      const i = $('.intentos');
      if (i) {
        i.innerHTML = v.intentos.map(x => `<span>${esc(nombres[x.j])}: ${esc(x.texto)}</span>`).join('');
        $('form').hidden = v.acertaron.includes(v.yo);
      }
    }
    lienzo();
  }

  function tic() {
    const queda = Math.max(0, Math.ceil((limite - Date.now()) / 1000));
    const r = $('.reloj');
    if (r) r.textContent = `${queda} s`;
    if (v.fase === 'dibujar' && !queda) hacer({ a: 'tiempo' });
  }

  function tocar(ev) {
    const b = ev.target.closest('[data-g]');
    if (!b || !v) return;
    const g = b.dataset.g, i = Number(b.dataset.i);
    if (g === 'color') {
      color = i;
      for (const x of nodo.querySelectorAll('[data-g=color]')) x.setAttribute('aria-pressed', x === b);
      return sonido('toque');
    }
    if (g === 'ojo') { oculta = !oculta; b.textContent = oculta ? 'Ver palabra' : 'Ocultar palabra'; return refrescar(); }
    if (g === 'elegir') return hacer({ a: g, i });
    if (g === 'acerto') return hacer({ a: g, de: i });
    if (g === 'siguiente') return hacer({ a: g, numero: v.numero });
    hacer({ a: g });
  }
  function enviar(ev) {
    ev.preventDefault();
    const campo = $('input');
    if (campo.value.trim()) hacer({ a: 'adivinar', texto: campo.value });
    campo.value = '';
    campo.focus();
  }
  const oyentes = { click: tocar, submit: enviar, pointerdown: empezar, pointermove: mover, pointerup: soltar, pointercancel: soltar };
  for (const [t, f] of Object.entries(oyentes)) nodo.addEventListener(t, f);

  return {
    actualizar(nueva) {
      v = nueva;
      if (v.numero !== numero || v.fase !== 'dibujar') { numero = v.numero; trazo = null; oculta = false; }
      if (v.fase === 'dibujar') limite = Date.now() + v.quedan * 1000;
      const m = `${v.id}:${v.numero}:${v.fase}:${v.acertaron.length}`;
      if (m !== visto) {
        visto = m;
        sonido(v.fase === 'fin' ? 'fin' : v.fase === 'ronda' || v.acertaron.length ? 'gol' : 'ficha');
        vibrar(v.fase === 'dibujar' && !v.acertaron.length ? 40 : 120);
      }
      refrescar();
      clearInterval(reloj);
      if (v.fase === 'dibujar') { tic(); reloj = setInterval(tic, 1000); }
    },
    quitar() { clearInterval(reloj); for (const [t, f] of Object.entries(oyentes)) nodo.removeEventListener(t, f); },
  };
}

// En un solo celular: quien dibuja lo tiene en la mano y los demás adivinan en voz alta.
let personas = 2;

export function montarDibujo(raiz, app) {
  let e, mesa = null, jugadores = [], anotada = '';

  function elegir() {
    raiz.innerHTML = `${app.cabecera}
      <p>Uno dibuja y los demás adivinan antes de ${B.SEGUNDOS} segundos. Cada quien dibuja ${B.VECES} veces.</p>
      <h3>¿Cuántas personas?</h3>
      <div class="fila">${[2, 3, 4].map(n => `<button data-p="${n}" aria-pressed="${n === personas}">${n}</button>`).join('')}</div>
      <p class="nota">En un celular se adivina en voz alta. Con "Jugar juntos" cada quien escribe en el suyo.</p>
      <button class="principal" data-p="jugar">¡A jugar!</button>`;
  }

  function refrescar() {
    const caja = raiz.lastElementChild;
    raiz.querySelector('.tapa')?.remove();
    // Antes de ver las palabras, se pasa el celular a quien dibuja.
    const tapar = e.fase === 'elegir';
    caja.hidden = tapar;
    mesa.actualizar(B.vista(e, e.turno));
    if (tapar) {
      const tapa = Object.assign(document.createElement('div'), { className: 'tapa' });
      tapa.innerHTML = `<button class="principal" data-listo>Pásenle el celular a ${app.esc(jugadores[e.turno].nombre)}, que va a dibujar. Los demás no miren.</button>`;
      caja.before(tapa);
    }
    if (e.fase === 'fin' && anotada !== e.id) { anotada = e.id; anotar(app, 'dibujo', personas, e.ganador); }
  }

  function tocar(ev) {
    if (ev.target.closest('[data-listo]')) {
      raiz.querySelector('.tapa').remove();
      raiz.lastElementChild.hidden = false;
      return;
    }
    const b = ev.target.closest('[data-p]');
    if (!b) return;
    app.sonido('toque');
    if (b.dataset.p !== 'jugar') { personas = Number(b.dataset.p); return elegir(); }
    jugadores = quienes(app.estado, { puestos: personas, personas });
    e = B.nuevo(personas, true);
    raiz.innerHTML = `${app.cabecera}<div></div>`;
    mesa = crearDibujo(raiz.lastElementChild, {
      ...app, nombres: jugadores.map(x => x.nombre),
      hacer: a => { if (B.aplicar(e, e.turno, a)) { if (a.a === 'trazo') mesa.actualizar(B.vista(e, e.turno)); else refrescar(); } },
    });
    refrescar();
  }
  raiz.addEventListener('click', tocar);
  elegir();
  return () => { mesa?.quitar(); raiz.removeEventListener('click', tocar); };
}
