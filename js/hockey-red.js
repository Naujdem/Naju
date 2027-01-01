// La mesa del hockey entre dos celulares: cada quien juega abajo en el suyo.
import * as L from './hockey-logica.js';
import { voltear, foto, adivinar } from './hockey-red-logica.js';
import { pintarMesa } from './hockey.js';

const DEDO = 28;
const CALLADO = 1000; // sin noticias del otro por más de esto, se congela

export function crearHockeyRed(nodo, { sala, jugadores, cada, sonido, vibrar, esc }) {
  const anfitrion = sala.anfitrion;
  nodo.innerHTML = `<div class="mesa-hockey"><canvas aria-label="Mesa de hockey de aire"></canvas>
    <button class="pausa" data-menu aria-label="Menú">II</button><div class="velo" hidden></div></div>`;
  const mesa = nodo.firstElementChild;
  const lienzo = mesa.querySelector('canvas');
  const velo = mesa.querySelector('.velo');
  const g = lienzo.getContext('2d');
  const [propio, rival] = anfitrion ? jugadores : [jugadores[1], jugadores[0]];
  // Yo abajo. Si los dos escogieron el mismo color, el rival cambia para no confundirse.
  const enOrden = [propio, rival.color !== propio.color ? rival : { ...rival, color: propio.color === '#35e0ff' ? '#ffe14d' : '#35e0ff' }];

  let v = null, extra = { cayo: false, botones: '' }, menu = false, pintado = '';
  let e, mio, destinos, golpes, paredes, ultima, oido, vistos, otro;
  let escala = 1, ox = 0, oy = 0, antes = performance.now(), enviado = 0, cuadro = 0, dedo = null, bloqueo = null;

  function empezar() {
    e = L.nueva();
    destinos = e.mazos.map(m => ({ ...m }));
    mio = { ...e.mazos[anfitrion ? 0 : 1] };
    otro = { ...e.mazos[anfitrion ? 1 : 0] };
    golpes = paredes = 0;
    ultima = null; oido = 0; vistos = null;
  }

  // Lo que llega del otro celular.
  sala.alVivo = d => {
    if (!v || d.id !== v.id) return; // de una partida anterior
    oido = performance.now();
    if (anfitrion) { destinos[1] = L.limitar(1, d.p[0], d.p[1]); return; }
    ultima = d.f;
    if (vistos) {
      if (d.f.g[0] + d.f.g[1] > vistos.g) { sonido('gol'); vibrar(120); }
      else if (d.f.s[0] > vistos.s[0]) sonido('golpe');
      else if (d.f.s[1] > vistos.s[1]) sonido('pared');
    }
    vistos = { g: d.f.g[0] + d.f.g[1], s: d.f.s };
  };

  function medir() {
    const r = mesa.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    lienzo.width = r.width * dpr;
    lienzo.height = r.height * dpr;
    escala = Math.min(r.width / L.W, r.height / L.H);
    ox = (r.width - L.W * escala) / 2;
    oy = (r.height - L.H * escala) / 2;
    g.setTransform(dpr * escala, 0, 0, dpr * escala, dpr * ox, dpr * oy);
  }

  function panel(conectado) {
    let html = '';
    if (v.fase === 'fin') {
      html = `<h2>${v.ganador === v.yo ? '¡Ganaste!' : `Ganó ${esc(jugadores[v.ganador].nombre)}`}</h2>
        <p>${v.goles[v.ganador]} a ${v.goles[1 - v.ganador]}</p>
        <button class="principal" data-revancha>Revancha</button>${extra.botones}`;
    } else if (menu) {
      html = `<h2>Menú</h2><p class="nota">La partida sigue mientras miras.</p><button class="principal" data-menu>Seguir</button>${extra.botones}`;
    } else if (!conectado) {
      html = `<h2>Esperando…</h2><p>Sin señal del otro celular.</p>${extra.botones}`;
    }
    if (html === pintado) return; // no volver a crear los botones en cada cuadro
    pintado = html;
    velo.innerHTML = html && `<div class="ficha">${html}</div>`;
    velo.hidden = !html;
  }

  function paso(ahora) {
    cuadro = requestAnimationFrame(paso);
    const dt = Math.min(Math.max((ahora - antes) / 1000, 0), .033);
    antes = ahora;
    if (!v) return;
    const conectado = !extra.cayo && oido > 0 && ahora - oido < CALLADO;
    panel(conectado);
    const jugando = v.fase === 'jugar';

    if (anfitrion && jugando && conectado && e.ganador === null) {
      destinos[0] = mio;
      const sucesos = L.avanzar(e, dt, destinos);
      if (sucesos.has('golpe')) golpes++;
      if (sucesos.has('pared')) paredes++;
      if (sucesos.has('gol')) { sonido('gol'); vibrar(120); }
      else if (sucesos.has('golpe')) sonido('golpe');
      else if (sucesos.has('pared')) sonido('pared');
      if (e.ganador !== null) sala.hacer({ a: 'fin', ganador: e.ganador, goles: e.goles });
    }
    if (jugando && ahora - enviado >= cada) {
      enviado = ahora;
      sala.vivo(anfitrion ? { id: v.id, f: foto(e, golpes, paredes) } : { id: v.id, p: [mio.x, mio.y] });
    }

    let mesaVista = e;
    if (!anfitrion) {
      const f = ultima;
      const meta = f ? { x: f.m[0], y: f.m[1] } : otro;
      const k = Math.min(1, dt * 25);
      otro = { x: otro.x + (meta.x - otro.x) * k, y: otro.y + (meta.y - otro.y) * k };
      const disco = f ? adivinar(f, (ahora - oido) / 1000) : e.disco;
      const goles = jugando ? f?.g ?? [0, 0] : v.goles;
      mesaVista = {
        disco: voltear(disco), mazos: [voltear(mio), voltear(otro)],
        goles: [goles[1], goles[0]], ganador: jugando ? null : v.ganador,
      };
    }
    pintarMesa(g, mesaVista, enOrden, { escala, ox, oy, girar: false });
  }

  function mover(ev) {
    if (ev.pointerId !== dedo) return;
    const r = lienzo.getBoundingClientRect();
    const p = L.limitar(0, (ev.clientX - r.left - ox) / escala, (ev.clientY - r.top - oy) / escala - DEDO);
    mio = anfitrion ? p : voltear(p);
  }
  lienzo.addEventListener('pointerdown', ev => {
    if (dedo !== null) return;
    dedo = ev.pointerId;
    try { lienzo.setPointerCapture(dedo); } catch {}
    mover(ev);
  });
  lienzo.addEventListener('pointermove', mover);
  for (const t of ['pointerup', 'pointercancel']) lienzo.addEventListener(t, ev => { if (ev.pointerId === dedo) dedo = null; });
  // "Salir" y "Cambiar de juego" los atiende la sala.
  mesa.addEventListener('click', ev => {
    if (ev.target.closest('[data-menu]')) { menu = !menu; sonido('toque'); }
    if (ev.target.closest('[data-revancha]')) { sonido('encender'); sala.hacer({ a: 'revancha' }); }
  });

  const noApagar = () => { if (!document.hidden) navigator.wakeLock?.request('screen').then(b => (bloqueo = b)).catch(() => {}); };
  document.addEventListener('visibilitychange', noApagar);
  addEventListener('resize', medir);
  noApagar();
  medir();
  cuadro = requestAnimationFrame(paso);

  return {
    actualizar(nueva, datos) {
      const antesFase = v?.fase;
      if (nueva.id !== v?.id) { empezar(); menu = false; }
      v = nueva;
      extra = datos;
      if (v.fase === 'fin' && antesFase === 'jugar') { sonido('fin'); vibrar(300); }
    },
    quitar() {
      cancelAnimationFrame(cuadro);
      sala.alVivo = null;
      document.removeEventListener('visibilitychange', noApagar);
      removeEventListener('resize', medir);
      bloqueo?.release().catch(() => {});
    },
  };
}
