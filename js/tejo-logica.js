// Reglas e IA del tejo (2 a 4 jugadores), sin pantalla. La cancha mide 400 x 560 y se mira desde arriba.
export const ANCHO = 400, ALTO = 560, META = 21, TIROS = 2;
export const BOCIN = { x: 200, y: 150, r: 20 }, SALIDA = { x: 200, y: 520 };
export const MECHAS = [[0, -20], [20, 0], [0, 20], [-20, 0]].map(([x, y]) => ({ x: BOCIN.x + x, y: BOCIN.y + y }));
const EMBOCA = 15, REVIENTA = 10, PULSO = 9; // radios y cuánto se desvía la mano

const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Dos números al azar dan un desvío en forma de campana.
const desvio = (azar, s) => Math.sqrt(-2 * Math.log(1 - azar())) * s * Math.cos(2 * Math.PI * azar());

function ronda(e) {
  return Object.assign(e, { fase: 'jugar', tejos: [], vivas: MECHAS.map(() => true), especial: false, turno: (e.empieza + e.ronda - 1) % e.totales.length });
}
export function nuevo(n = 2, empieza = Math.floor(Math.random() * n)) {
  return ronda({ id: Math.random().toString(36).slice(2, 10), empieza, ronda: 1, totales: Array(n).fill(0), ganador: null, noticia: null, jugada: 0 });
}

function cerrarRonda(e) {
  e.fase = 'entre';
  // La mano solo cuenta si nadie reventó mecha ni embocinó.
  if (!e.especial) {
    const cerca = e.tejos.reduce((a, b) => (distancia(b, BOCIN) < distancia(a, BOCIN) ? b : a));
    e.totales[cerca.j] += 1;
    e.noticia = { ...e.noticia, mano: cerca.j };
  }
  const mejor = Math.max(...e.totales);
  const primeros = e.totales.flatMap((t, k) => (t === mejor ? [k] : []));
  // Con empate arriba se sigue jugando.
  if (mejor >= META && primeros.length === 1) { e.fase = 'fin'; e.ganador = primeros[0]; }
}

export function aplicar(e, j, a, azar = Math.random) {
  const n = e.totales.length;
  if (a?.a === 'revancha' && e.fase === 'fin') {
    Object.assign(e, nuevo(n, (e.empieza + 1) % n));
    return true;
  }
  if (a?.a === 'siguiente' && e.fase === 'entre' && a.ronda === e.ronda) {
    e.ronda++;
    e.noticia = null;
    e.jugada++;
    ronda(e);
    return true;
  }
  if (a?.a !== 'lanzar' || e.fase !== 'jugar' || e.turno !== j || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return false;
  const dentro = (v, max) => Math.round(Math.max(8, Math.min(max - 8, v)));
  const tejo = { j, x: dentro(a.x + desvio(azar, PULSO), ANCHO), y: dentro(a.y + desvio(azar, PULSO), ALTO) };
  e.tejos.push(tejo);
  const embocinada = distancia(tejo, BOCIN) < EMBOCA;
  const k = MECHAS.findIndex((m, i) => e.vivas[i] && distancia(tejo, m) < REVIENTA);
  if (k >= 0) e.vivas[k] = false;
  // Mecha 3, embocinada 6, moñona (las dos) 9.
  const puntos = (k >= 0 ? 3 : 0) + (embocinada ? 6 : 0);
  if (puntos) { e.totales[j] += puntos; e.especial = true; }
  e.noticia = { j, puntos, mecha: k >= 0, embocinada };
  e.jugada++;
  if (e.tejos.length >= n * TIROS) cerrarRonda(e);
  else e.turno = (j + 1) % n;
  return true;
}

export const vista = (e, j) => ({
  id: e.id, fase: e.fase, yo: j, turno: e.turno, ronda: e.ronda, totales: [...e.totales],
  tejos: e.tejos.map(t => ({ ...t })), vivas: [...e.vivas], noticia: e.noticia, ganador: e.ganador, jugada: e.jugada,
});

// La IA apunta al bocín o a una mecha que quede, con su propio error.
export function jugadaIA(v, azar = Math.random) {
  if (v.fase === 'entre') return { a: 'siguiente', ronda: v.ronda };
  const k = v.vivas.indexOf(true);
  const blanco = k >= 0 && azar() < .5 ? MECHAS[k] : BOCIN;
  return { a: 'lanzar', x: blanco.x + desvio(azar, 16), y: blanco.y + desvio(azar, 22) };
}

// Para jugar entre celulares.
export const tejo = { minimo: 2, maximo: 4, nuevo, aplicar, vista };
