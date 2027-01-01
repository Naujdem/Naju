// Hockey entre dos celulares, sin pantalla. El anfitrión (lado 0) calcula la física;
// el invitado (lado 1) ve la mesa volteada para quedar abajo.
import * as L from './hockey-logica.js';

const idNuevo = () => Math.random().toString(36).slice(2, 10);

// Lo que guarda la sala: solo quién ganó. El movimiento va por el canal en vivo.
export const hockey = {
  minimo: 2,
  maximo: 2,
  nuevo: () => ({ id: idNuevo(), fase: 'jugar', ganador: null, goles: [0, 0] }),
  aplicar(e, j, a) {
    // El resultado solo lo dice el anfitrión.
    if (a?.a === 'fin' && j === 0 && e.fase === 'jugar' && (a.ganador === 0 || a.ganador === 1)) {
      Object.assign(e, { fase: 'fin', ganador: a.ganador, goles: [...a.goles] });
      return true;
    }
    if (a?.a === 'revancha' && e.fase === 'fin') { Object.assign(e, hockey.nuevo()); return true; }
    return false;
  },
  vista: (e, j) => ({ ...e, yo: j }),
};

// Pasa un punto a la mesa del otro (sirve en las dos direcciones).
export const voltear = p => ({ x: L.W - p.x, y: L.H - p.y });

const r = v => Math.round(v * 10) / 10;
export const foto = (e, golpes, paredes) => ({
  d: [e.disco.x, e.disco.y, e.disco.vx, e.disco.vy].map(r),
  m: [r(e.mazos[0].x), r(e.mazos[0].y)],
  g: [...e.goles],
  s: [golpes, paredes],
  q: e.espera > 0,
});

// Dónde va el disco `t` segundos después de la última foto, para que no se vea a saltos.
export function adivinar({ d: [x, y, vx, vy], q }, t) {
  if (q) return { x, y };
  t = Math.min(t, .12);
  let nx = x + vx * t;
  const min = L.DISCO, max = L.W - L.DISCO;
  if (nx < min) nx = 2 * min - nx;
  if (nx > max) nx = 2 * max - nx;
  return { x: nx, y: Math.max(-L.DISCO, Math.min(L.H + L.DISCO, y + vy * t)) };
}
