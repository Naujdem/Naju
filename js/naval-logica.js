// Reglas e IA de la batalla naval, sin pantalla.
export const LADO = 10;
export const FLOTA = [['Champán', 5], ['Planchón', 4], ['Lancha', 3], ['Chalupa', 3], ['Canoa', 2]];

// Un barco es { x, y, v }; el largo sale de su puesto en la flota.
export const casillas = (b, i) => Array.from({ length: FLOTA[i][1] }, (_, k) => (b.v ? b.x + LADO * (b.y + k) : b.x + k + LADO * b.y));
const cabe = (b, i) => Number.isInteger(b?.x) && Number.isInteger(b?.y) && b.x >= 0 && b.y >= 0
  && b.x + (b.v ? 1 : FLOTA[i][1]) <= LADO && b.y + (b.v ? FLOTA[i][1] : 1) <= LADO;
export function valida(barcos) {
  if (!Array.isArray(barcos) || barcos.length !== FLOTA.length || !barcos.every(cabe)) return false;
  const todas = barcos.flatMap(casillas);
  return new Set(todas).size === todas.length;
}
export function flotaAlAzar(azar = Math.random) {
  for (;;) {
    const barcos = [];
    for (let i = 0; i < FLOTA.length; i++) {
      const ocupadas = new Set(barcos.flatMap(casillas));
      let b;
      do b = { x: Math.floor(azar() * LADO), y: Math.floor(azar() * LADO), v: azar() < .5 };
      while (!cabe(b, i) || casillas(b, i).some(c => ocupadas.has(c)));
      barcos.push(b);
    }
    return barcos;
  }
}

export const nuevo = (empieza = Math.random() < .5 ? 0 : 1) =>
  ({ id: Math.random().toString(36).slice(2, 10), fase: 'colocar', flotas: [null, null], tiros: [[], []], turno: empieza, ganador: null, ultimo: null });

const hundido = (barco, i, tiros) => casillas(barco, i).every(c => tiros.includes(c));

export function aplicar(e, j, a) {
  if (a?.a === 'flota' && e.fase === 'colocar' && !e.flotas[j] && valida(a.barcos)) {
    e.flotas[j] = a.barcos.map(({ x, y, v }) => ({ x, y, v: !!v }));
    if (e.flotas.every(Boolean)) e.fase = 'jugar';
    return true;
  }
  if (a?.a === 'tiro' && e.fase === 'jugar' && e.turno === j && Number.isInteger(a.c) && a.c >= 0 && a.c < LADO * LADO && !e.tiros[j].includes(a.c)) {
    e.tiros[j].push(a.c);
    const rivales = e.flotas[1 - j];
    const i = rivales.findIndex((b, k) => casillas(b, k).includes(a.c));
    const hundio = i >= 0 && hundido(rivales[i], i, e.tiros[j]) ? i : null;
    e.ultimo = { j, c: a.c, toco: i >= 0, hundio };
    if (rivales.every((b, k) => hundido(b, k, e.tiros[j]))) { e.fase = 'fin'; e.ganador = j; }
    else e.turno = 1 - j;
    return true;
  }
  if (a?.a === 'revancha' && e.fase === 'fin') {
    Object.assign(e, nuevo(1 - e.ganador));
    return true;
  }
  return false;
}

// Lo que puede ver el jugador j: nunca los barcos rivales a flote.
export function vista(e, j) {
  const r = 1 - j, rivales = e.flotas[r] ?? [];
  const mios = e.tiros[j].map(c => ({ c, toco: rivales.some((b, i) => casillas(b, i).includes(c)) }));
  return {
    id: e.id, fase: e.fase, yo: j, turno: e.turno, ganador: e.ganador, ultimo: e.ultimo,
    flota: e.flotas[j], rivalListo: !!e.flotas[r], recibidos: [...e.tiros[r]], mios,
    hundidos: rivales.map((b, i) => (hundido(b, i, e.tiros[j]) ? casillas(b, i) : null)),
    rival: e.fase === 'fin' ? rivales : null,
  };
}

// La IA solo usa su vista: remata lo tocado y, si no, busca salteado.
export function tiroIA(v, azar = Math.random) {
  const tirados = new Set(v.mios.map(t => t.c));
  const hundidas = new Set(v.hundidos.flatMap(h => h ?? []));
  const tocadas = v.mios.filter(t => t.toco && !hundidas.has(t.c)).map(t => t.c);
  const libre = (x, y) => x >= 0 && y >= 0 && x < LADO && y < LADO && !tirados.has(x + LADO * y);
  const puntos = new Map();
  for (const c of tocadas) {
    const x = c % LADO, y = Math.floor(c / LADO);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!libre(x + dx, y + dy)) continue;
      const otra = x - dx >= 0 && x - dx < LADO && tocadas.includes(x - dx + LADO * (y - dy)); // siguen en línea
      const n = x + dx + LADO * (y + dy);
      puntos.set(n, Math.max(puntos.get(n) ?? 0, otra ? 2 : 1));
    }
  }
  let opciones;
  if (puntos.size) {
    const mejor = Math.max(...puntos.values());
    opciones = [...puntos].filter(([, p]) => p === mejor).map(([c]) => c);
  } else {
    const libres = [...Array(LADO * LADO).keys()].filter(c => !tirados.has(c));
    const salteadas = libres.filter(c => (c % LADO + Math.floor(c / LADO)) % 2 === 0);
    opciones = salteadas.length ? salteadas : libres;
  }
  return opciones[Math.floor(azar() * opciones.length)];
}

export const naval = { minimo: 2, maximo: 2, nuevo: () => nuevo(), aplicar, vista };
