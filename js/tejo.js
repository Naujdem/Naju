// Pantalla del tejo: se desliza el dedo hacia la greda; la dirección y el largo deciden dónde cae.
import * as T from './tejo-logica.js';
import { montarMesaDeCartas } from './mesa.js';

const COLOR = ['#ff4fa3', '#35e0ff', '#ffe14d', '#6dff8b'];
const FUERZA = 1.9; // cuánto avanza el tejo por cada tramo deslizado
const circulo = (x, y, r, extra) => `<circle cx="${x}" cy="${y}" r="${r}" ${extra}/>`;

export function crearTejo(nodo, { nombres, hacer, sonido, vibrar, esc }) {
  let v = null, visto = '', desde = null;
  const meToca = () => v.fase === 'jugar' && v.turno === v.yo;
  const quien = j => (j === v.yo ? 'Tú' : esc(nombres[j]));

  function noticia() {
    const u = v.noticia;
    if (!u) return 'Desliza el dedo hacia la greda para lanzar.';
    const di = (a, b) => (u.j === v.yo ? a : b);
    const tiro = u.embocinada && u.mecha ? '¡MOÑONA! 9 puntos' : u.embocinada ? '¡Embocinada! 6 puntos' : u.mecha ? '¡Mecha! 3 puntos' : 'sin puntos';
    const mano = u.mano === undefined ? '' : ` La mano es de ${u.mano === v.yo ? 'ti' : esc(nombres[u.mano])}: 1 punto.`;
    return `${quien(u.j)} ${di('lanzaste', 'lanzó')}: ${tiro}.${mano}`;
  }

  function cancha(nuevo) {
    const b = T.BOCIN;
    const mechas = T.MECHAS.map((m, i) => (v.vivas[i]
      ? `<path d="M${m.x} ${m.y - 8}l8 13h-16z" fill="#ff4fa3" stroke="#fff"/>`
      : `<text x="${m.x}" y="${m.y + 6}" font-size="18" text-anchor="middle">✦</text>`)).join('');
    const tejos = v.tejos.map((t, i) => {
      const vuela = nuevo && i === v.tejos.length - 1 ? `class="vuela" style="--dx:${T.SALIDA.x - t.x}px;--dy:${T.SALIDA.y - t.y}px"` : '';
      return `<g ${vuela}>${circulo(t.x, t.y, 11, `fill="#8d86a8" stroke="${COLOR[t.j]}" stroke-width="4"`)}</g>`;
    }).join('');
    return `<svg class="cancha" viewBox="0 0 ${T.ANCHO} ${T.ALTO}" role="img" aria-label="Cancha de tejo">
      <rect width="${T.ANCHO}" height="${T.ALTO}" fill="#3a2418"/>
      <rect x="80" y="40" width="240" height="220" rx="10" fill="#a8663a" stroke="#d9a66a" stroke-width="8"/>
      ${circulo(b.x, b.y, b.r + 26, 'fill="none" stroke="#7a4424" stroke-width="3"')}${circulo(b.x, b.y, b.r, 'fill="#20120a" stroke="#c9c4d8" stroke-width="5"')}
      ${mechas}<path d="M60 470h280" stroke="#d9a66a" stroke-width="3" stroke-dasharray="14 10"/>
      ${meToca() ? circulo(T.SALIDA.x, T.SALIDA.y, 16, `fill="#8d86a8" stroke="${COLOR[v.yo]}" stroke-width="5" class="listo"`) : ''}
      ${tejos}<line class="guia" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="8 8"/></svg>`;
  }

  function pintar(nuevo) {
    const fin = v.fase === 'fin';
    const titulo = fin ? (v.ganador === v.yo ? '¡Ganaste!' : `Ganó ${esc(nombres[v.ganador])}`)
      : v.fase === 'entre' ? 'Fin de la mano' : meToca() ? 'Tu turno' : `Turno de ${esc(nombres[v.turno])}`;
    nodo.innerHTML = `<div class="espantada tejo">
      <h2 role="status">${titulo}</h2>
      <p class="turnos">${nombres.map((n, j) => `<span class="${v.fase === 'jugar' && v.turno === j ? 'toca' : ''}" style="color:${COLOR[j]}">${esc(n)}: ${v.totales[j]}</span>`).join('')}</p>
      <p class="aviso">${noticia()}</p>
      ${v.fase === 'entre' ? `<button class="principal" data-e="siguiente">Siguiente mano</button>` : ''}
      ${fin ? '<button class="principal" data-e="revancha">Revancha</button>' : ''}
      ${cancha(nuevo)}
    </div>`;
  }

  // Posición del dedo en medidas de la cancha.
  function punto(ev) {
    const r = nodo.querySelector('.cancha').getBoundingClientRect();
    return { x: (ev.clientX - r.left) / r.width * T.ANCHO, y: (ev.clientY - r.top) / r.height * T.ALTO };
  }
  function empezar(ev) {
    if (!v || !meToca() || !ev.target.closest('.cancha')) return;
    ev.preventDefault();
    desde = { ...punto(ev), dedo: ev.pointerId };
    try { ev.target.closest('.cancha').setPointerCapture(ev.pointerId); } catch {}
  }
  function mover(ev) {
    if (!desde || ev.pointerId !== desde.dedo) return;
    const p = punto(ev), l = nodo.querySelector('.guia');
    // La guía muestra solo el gesto, no dónde va a caer.
    for (const [k, x] of Object.entries({ x1: T.SALIDA.x, y1: T.SALIDA.y, x2: T.SALIDA.x + p.x - desde.x, y2: T.SALIDA.y + p.y - desde.y })) l.setAttribute(k, x);
  }
  function soltar(ev) {
    if (!desde || ev.pointerId !== desde.dedo) return;
    const p = punto(ev), dx = p.x - desde.x, dy = p.y - desde.y;
    desde = null;
    if (ev.type === 'pointercancel' || dy > -40) return nodo.querySelector('.guia').removeAttribute('x2'); // muy corto: no se lanza
    hacer({ a: 'lanzar', x: T.SALIDA.x + dx * FUERZA, y: T.SALIDA.y + dy * FUERZA });
  }
  function tocar(ev) {
    const b = ev.target.closest('[data-e]');
    if (b && v) hacer({ a: b.dataset.e, ronda: v.ronda });
  }
  const oyentes = { click: tocar, pointerdown: empezar, pointermove: mover, pointerup: soltar, pointercancel: soltar };
  for (const [t, f] of Object.entries(oyentes)) nodo.addEventListener(t, f);

  return {
    actualizar(nueva) {
      v = nueva;
      const marca = `${v.id}:${v.jugada}`;
      const nuevo = marca !== visto && !!v.noticia;
      if (marca !== visto && v.jugada && v.noticia) {
        sonido(v.fase === 'fin' ? 'fin' : v.noticia.puntos ? 'gol' : 'golpe');
        if (v.noticia.puntos) vibrar(v.noticia.puntos > 3 ? 300 : 120);
      }
      visto = marca;
      desde = null;
      pintar(nuevo);
    },
    quitar() { for (const [t, f] of Object.entries(oyentes)) nodo.removeEventListener(t, f); },
  };
}

// En un solo celular: de 2 a 4 puestos, pasándoselo.
const ultimo = { puestos: 2, personas: 1 };

export const montarTejo = (raiz, app) => montarMesaDeCartas(raiz, app, {
  juego: 'tejo', logica: T, crear: crearTejo, ultimo, pausaIA: 1200, abierto: true,
  intro: `<p>Desliza el dedo para lanzar. Mecha: 3 puntos; embocinada: 6; moñona (las dos): 9. Si nadie hace puntos, la mano es del más cercano al bocín y vale 1. Gana quien llegue a ${T.META}.</p>`,
});
