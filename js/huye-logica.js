// Reglas e IA de Huye de la Candileja (2 a 4 corredores), sin pantalla. Tiempos en segundos.
export const ANCHO = 400, X = 76, SALTO = .62, ALTURA = 78, AGACHADO = .6;
const BAJOS = ['piedra', 'tronco', 'gallina'], ALTOS = ['rama', 'murcielago'];

export const velocidad = t => Math.min(175 + 6 * t, 430);
export const altura = c => (c.salto === null ? 0 : 4 * ALTURA * (c.salto / SALTO) * (1 - c.salto / SALTO));

export function nuevo(n = 2, personas = 1) {
  return {
    personas, t: 0, recorrido: 0, falta: ANCHO, obstaculos: [], fase: 'correr', ganador: null,
    corredores: Array.from({ length: n }, (_, j) => ({ ia: j >= personas, vivo: true, salto: null, agachado: 0, visto: 0, metros: 0 })),
    numero: 0,
  };
}

export function saltar(e, j) {
  const c = e.corredores[j];
  if (!c?.vivo || c.salto !== null || e.fase !== 'correr') return false;
  c.salto = 0;
  c.agachado = 0;
  return true;
}

// Agacharse en el aire baja de inmediato.
export function agachar(e, j) {
  const c = e.corredores[j];
  if (!c?.vivo || e.fase !== 'correr') return false;
  c.salto = null;
  c.agachado = AGACHADO;
  return true;
}

const choca = (c, o) => Math.abs(o.x - X) < (o.w + 18) / 2 && (o.alto ? !c.agachado : altura(c) < o.h);

// La IA decide una vez por obstáculo; entre más rápido, más se equivoca.
function pensar(e, j, azar) {
  const c = e.corredores[j];
  const o = e.obstaculos.find(o => o.id > c.visto && o.x > X);
  if (!o || (o.x - X) / velocidad(e.t) > (o.alto ? .2 : .25)) return;
  c.visto = o.id;
  if (azar() < .02 + (velocidad(e.t) - 175) / 2000) return;
  if (o.alto) agachar(e, j); else saltar(e, j);
}

function paso(e, dt, azar, sucesos) {
  e.t += dt;
  const avance = velocidad(e.t) * dt;
  e.recorrido += avance;
  e.falta -= avance;
  for (const o of e.obstaculos) o.x -= avance;
  e.obstaculos = e.obstaculos.filter(o => o.x > -60);
  if (e.falta <= 0) {
    const alto = azar() < .4;
    const lista = alto ? ALTOS : BAJOS;
    e.obstaculos.push({ id: ++e.numero, x: ANCHO + 30, alto, tipo: lista[Math.floor(azar() * lista.length)], w: 26, h: 28 });
    // Siempre queda sitio para aterrizar antes del siguiente.
    e.falta = velocidad(e.t) * (.85 + azar() * .7);
  }
  e.corredores.forEach((c, j) => {
    if (!c.vivo) return;
    if (c.salto !== null && (c.salto += dt) >= SALTO) c.salto = null;
    c.agachado = Math.max(0, c.agachado - dt);
    if (c.ia) pensar(e, j, azar);
    c.metros = Math.floor(e.recorrido / 40);
  });
  const caidos = e.corredores.filter(c => c.vivo && e.obstaculos.some(o => choca(c, o)));
  if (!caidos.length) return;
  for (const c of caidos) c.vivo = false;
  sucesos.add('caida');
  const vivos = e.corredores.flatMap((c, j) => (c.vivo ? [j] : []));
  // Termina con un solo corredor en pie, o cuando ya no queda ninguna persona.
  if (vivos.length <= 1 || vivos.every(j => e.corredores[j].ia)) {
    e.fase = 'fin';
    e.ganador = vivos.length ? vivos[Math.floor(azar() * vivos.length)] : null;
    sucesos.add('fin');
  }
}

export function avanzar(e, dt, azar = Math.random) {
  const sucesos = new Set();
  // En pasos cortos, para que ningún obstáculo atraviese a nadie.
  for (let resto = dt; resto > 1e-9 && e.fase === 'correr'; resto -= 1 / 60) paso(e, Math.min(resto, 1 / 60), azar, sucesos);
  return sucesos;
}
