// Reglas e IA del duelo de reflejos (2 a 4 puestos), sin pantalla. Los tiempos van en milisegundos.
export const META = 5;

const ronda = (e, ahora, azar) => Object.assign(e, {
  fase: 'espera', punto: null, falso: null,
  sale: ahora + 1500 + azar() * 3500,
  fuera: e.puntos.map(() => false),
  // A qué tiempo toca cada puesto de la IA, contado desde que sale el espanto.
  reaccion: e.puntos.map((_, j) => (j < e.personas ? null : 320 + azar() * 330)),
});

// Los primeros `personas` puestos son gente; los demás los juega la IA.
export function nuevo(n = 2, personas = 1, ahora = 0, azar = Math.random) {
  return ronda({ personas, puntos: Array(n).fill(0), ganador: null }, ahora, azar);
}

export function tocar(e, j) {
  if (e.fuera[j] !== false) return null;
  if (e.fase === 'espera') {
    // Se adelantó: pierde un punto y no juega el resto de la ronda.
    e.puntos[j]--;
    e.fuera[j] = true;
    e.falso = j;
    return 'antes';
  }
  if (e.fase !== 'ya') return null;
  e.puntos[j]++;
  e.punto = j;
  e.fase = 'punto';
  if (e.puntos[j] >= META) { e.fase = 'fin'; e.ganador = j; }
  return e.fase === 'fin' ? 'fin' : 'punto';
}

// Hace salir el espanto y deja tocar a la IA. Devuelve lo que pasó, o null.
export function avanzar(e, ahora, azar = Math.random) {
  if (e.fase === 'espera') {
    // Si todos se adelantaron, se repite la ronda.
    if (e.fuera.every(Boolean)) { ronda(e, ahora, azar); return 'otra'; }
    if (ahora < e.sale) return null;
    e.fase = 'ya';
    return 'ya';
  }
  if (e.fase === 'ya') {
    const listos = e.reaccion
      .map((t, j) => [t, j])
      .filter(([t, j]) => t !== null && !e.fuera[j] && ahora - e.sale >= t)
      .sort((a, b) => a[0] - b[0]);
    if (listos.length) return tocar(e, listos[0][1]);
  }
  return null;
}

export function siguiente(e, ahora, azar = Math.random) {
  if (e.fase === 'punto') ronda(e, ahora, azar);
}
