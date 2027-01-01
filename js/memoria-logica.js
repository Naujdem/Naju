// Reglas e IA de la memoria (2 a 4 jugadores), sin pantalla.
export const FICHAS = {
  rana: 'Rana dorada', tucan: 'Tucán', capibara: 'Chigüiro', mariposa: 'Mariposa morfo', aguacate: 'Aguacate',
  colibri: 'Colibrí', jaguar: 'Jaguar', orquidea: 'Orquídea', frailejon: 'Frailejón', palma: 'Palma de cera',
};

export function nuevo(n = 2, empieza = Math.floor(Math.random() * n), azar = Math.random) {
  const cartas = Object.keys(FICHAS).flatMap(f => [f, f]);
  for (let i = cartas.length - 1; i > 0; i--) {
    const k = Math.floor(azar() * (i + 1));
    [cartas[i], cartas[k]] = [cartas[k], cartas[i]];
  }
  return {
    id: Math.random().toString(36).slice(2, 10), fase: 'jugar', cartas, duenos: cartas.map(() => null),
    abiertas: [], recientes: [], puntos: Array(n).fill(0), empieza, turno: empieza, ganador: null, jugada: 0,
  };
}

export function aplicar(e, j, a) {
  const n = e.puntos.length;
  if (a?.a === 'voltear' && e.fase === 'jugar' && e.turno === j && Number.isInteger(a.c) && a.c >= 0 && a.c < e.cartas.length && e.duenos[a.c] === null) {
    // Una pareja fallida queda a la vista hasta que el siguiente toca una carta.
    if (e.abiertas.length === 2) e.abiertas = [];
    if (e.abiertas.includes(a.c)) return false;
    e.abiertas.push(a.c);
    e.recientes = [...e.recientes.filter(c => c !== a.c), a.c];
    e.jugada++;
    if (e.abiertas.length < 2) return true;
    const [x, y] = e.abiertas;
    if (e.cartas[x] !== e.cartas[y]) { e.turno = (e.turno + 1) % n; return true; }
    e.duenos[x] = e.duenos[y] = j; // forma pareja: se la queda y repite
    e.puntos[j]++;
    e.abiertas = [];
    if (e.duenos.every(d => d !== null)) {
      const mejor = Math.max(...e.puntos);
      const primeros = e.puntos.flatMap((p, k) => (p === mejor ? [k] : []));
      e.fase = 'fin';
      e.ganador = primeros.length === 1 ? primeros[0] : null;
    }
    return true;
  }
  if (a?.a === 'revancha' && e.fase === 'fin') {
    Object.assign(e, nuevo(n, (e.empieza + 1) % n));
    return true;
  }
  return false;
}

// Lo que ve cada quien: las cartas tapadas no viajan.
export const vista = (e, j) => ({
  id: e.id, fase: e.fase, yo: j, turno: e.turno, ganador: e.ganador, puntos: [...e.puntos], jugada: e.jugada,
  cartas: e.cartas.map((f, c) => (e.duenos[c] !== null || e.abiertas.includes(c) ? f : null)),
  duenos: [...e.duenos], abiertas: [...e.abiertas],
});

// La IA solo recuerda las últimas cartas que se mostraron.
export function jugadaIA(e, azar = Math.random, memoria = 6) {
  const abiertas = e.abiertas.length === 1 ? e.abiertas : [];
  const libres = e.cartas.map((_, c) => c).filter(c => e.duenos[c] === null && !abiertas.includes(c));
  const sabe = e.recientes.slice(-memoria).filter(c => libres.includes(c));
  const alAzar = lista => lista[Math.floor(azar() * lista.length)];
  if (abiertas.length) {
    const par = sabe.find(c => e.cartas[c] === e.cartas[abiertas[0]]);
    if (par !== undefined) return par;
  } else {
    const par = sabe.find(c => sabe.some(d => d !== c && e.cartas[d] === e.cartas[c]));
    if (par !== undefined) return par;
  }
  const nuevas = libres.filter(c => !sabe.includes(c));
  return alAzar(nuevas.length ? nuevas : libres);
}

export const memoria = { minimo: 2, maximo: 4, nuevo: n => nuevo(n), aplicar, vista };
