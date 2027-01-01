// Reglas e IA de cuatro en línea, sin pantalla.
export const COLS = 7, FILAS = 6;

export const nuevo = (empieza = Math.random() < .5 ? 0 : 1) => ({
  id: Math.random().toString(36).slice(2, 10), fase: 'jugar', tablero: Array(COLS * FILAS).fill(null),
  empieza, turno: empieza, ganador: null, linea: [], ultimo: null,
});

// Casilla donde caería la ficha (la fila 0 es la de arriba), o -1 si la columna está llena.
export function hueco(tablero, col) {
  for (let f = FILAS - 1; f >= 0; f--) if (tablero[f * COLS + col] === null) return f * COLS + col;
  return -1;
}

// Todos los grupos de cuatro casillas seguidas que hay en el tablero.
const LINEAS = [];
for (let f = 0; f < FILAS; f++) for (let c = 0; c < COLS; c++) {
  for (const [df, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const F = f + 3 * df, C = c + 3 * dc;
    if (F < FILAS && C >= 0 && C < COLS) LINEAS.push([0, 1, 2, 3].map(k => (f + k * df) * COLS + c + k * dc));
  }
}
const ganadoras = (t, j) => [...new Set(LINEAS.filter(l => l.every(i => t[i] === j)).flat())];

export function aplicar(e, j, a) {
  if (a?.a === 'soltar' && e.fase === 'jugar' && e.turno === j && Number.isInteger(a.col) && a.col >= 0 && a.col < COLS) {
    const i = hueco(e.tablero, a.col);
    if (i < 0) return false;
    e.tablero[i] = j;
    e.ultimo = i;
    e.linea = ganadoras(e.tablero, j);
    if (e.linea.length) { e.fase = 'fin'; e.ganador = j; }
    else if (e.tablero.every(x => x !== null)) e.fase = 'fin'; // empate
    else e.turno = 1 - j;
    return true;
  }
  if (a?.a === 'revancha' && e.fase === 'fin') {
    // Empieza quien perdió; si hubo empate, quien no empezó.
    Object.assign(e, nuevo(1 - (e.ganador ?? e.empieza)));
    return true;
  }
  return false;
}

export const vista = (e, j) => ({
  id: e.id, fase: e.fase, yo: j, turno: e.turno, ganador: e.ganador,
  tablero: [...e.tablero], linea: [...e.linea], ultimo: e.ultimo,
});

function valor(t, j) {
  let total = 0;
  for (const l of LINEAS) {
    let mias = 0, suyas = 0;
    for (const i of l) { if (t[i] === j) mias++; else if (t[i] !== null) suyas++; }
    if (!suyas) total += [0, 1, 5, 40, 0][mias];
    else if (!mias) total -= [0, 1, 5, 60, 0][suyas];
  }
  for (let f = 0; f < FILAS; f++) total += t[f * COLS + 3] === j ? 3 : 0;
  return total;
}

const ORDEN = [3, 2, 4, 1, 5, 0, 6]; // el centro primero
// Mira varias jugadas adelante (minimax con poda).
function buscar(t, j, fondo, alfa, beta) {
  let mejor = -Infinity;
  for (const col of ORDEN) {
    const i = hueco(t, col);
    if (i < 0) continue;
    t[i] = j;
    const v = LINEAS.some(l => l.includes(i) && l.every(k => t[k] === j)) ? 100000 + fondo
      : fondo === 0 ? valor(t, j) : -buscar(t, 1 - j, fondo - 1, -beta, -alfa);
    t[i] = null;
    mejor = Math.max(mejor, v);
    alfa = Math.max(alfa, v);
    if (alfa >= beta) break;
  }
  return mejor === -Infinity ? 0 : mejor;
}

export function jugadaIA(v, azar = Math.random, fondo = 4) {
  const t = [...v.tablero];
  let mejor = -Infinity, opciones = [];
  for (const col of ORDEN) {
    const i = hueco(t, col);
    if (i < 0) continue;
    t[i] = v.yo;
    const p = LINEAS.some(l => l.includes(i) && l.every(k => t[k] === v.yo)) ? Infinity : -buscar(t, 1 - v.yo, fondo, -Infinity, Infinity);
    t[i] = null;
    if (p > mejor) { mejor = p; opciones = [col]; }
    else if (p === mejor) opciones.push(col);
  }
  return opciones[Math.floor(azar() * opciones.length)];
}

export const cuatro = { minimo: 2, maximo: 2, nuevo: () => nuevo(), aplicar, vista };
