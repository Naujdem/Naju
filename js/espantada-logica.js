// Reglas e IA de Espantada (2 a 4 jugadores), sin pantalla.
export const COLORES = ['Maíz', 'Guacamaya', 'Selva', 'Río'];
export const MANO = 7;
export const ESPANTOS = { salta: 'La Llorona', gira: 'La Patasola', mas2: 'El Mohán', color: 'El Duende', mas4: 'La Madremonte' };

export const nombreCarta = c => `${ESPANTOS[c.v] ?? c.v}${c.c === null ? '' : ` de ${COLORES[c.c]}`}`;

function baraja() {
  const cartas = [];
  const pon = (c, v, veces) => { for (let i = 0; i < veces; i++) cartas.push({ n: cartas.length, c, v }); };
  for (let c = 0; c < 4; c++) {
    pon(c, '0', 1);
    for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'salta', 'gira', 'mas2']) pon(c, v, 2);
  }
  pon(null, 'color', 4);
  pon(null, 'mas4', 4);
  return cartas;
}
function revolver(l, azar) {
  for (let i = l.length - 1; i > 0; i--) {
    const k = Math.floor(azar() * (i + 1));
    [l[i], l[k]] = [l[k], l[i]];
  }
  return l;
}

export function nuevo(n = 2, empieza = Math.floor(Math.random() * n), azar = Math.random) {
  const mazo = revolver(baraja(), azar);
  const manos = Array.from({ length: n }, () => mazo.splice(-MANO));
  // La primera carta de la mesa siempre es un número.
  const [cima] = mazo.splice(mazo.findIndex(c => c.v.length === 1), 1);
  return {
    id: Math.random().toString(36).slice(2, 10), fase: 'jugar', mazo, descarte: [cima], manos, color: cima.c,
    empieza, turno: empieza, sentido: 1, robada: null, ganador: null, noticia: null, jugada: 0,
  };
}

const cima = e => e.descarte.at(-1);
export const sirve = (e, c) => c.c === null || c.c === e.color || c.v === cima(e).v;
// Después de robar solo se puede tirar la carta robada.
export const jugables = (e, j) => (e.fase === 'jugar' && e.turno === j
  ? e.manos[j].filter(c => sirve(e, c) && (e.robada === null || c.n === e.robada)).map(c => c.n) : []);

function robar(e, j, cuantas, azar) {
  const sacadas = [];
  for (let i = 0; i < cuantas; i++) {
    // Sin mazo, se revuelve lo que ya se tiró.
    if (!e.mazo.length) e.mazo = revolver(e.descarte.splice(0, e.descarte.length - 1), azar);
    if (!e.mazo.length) break;
    const c = e.mazo.pop();
    e.manos[j].push(c);
    sacadas.push(c);
  }
  return sacadas;
}
const sigue = (e, pasos = 1) => {
  const n = e.manos.length;
  e.turno = (((e.turno + e.sentido * pasos) % n) + n) % n;
  e.robada = null;
};

export function aplicar(e, j, a, azar = Math.random) {
  const n = e.manos.length;
  if (a?.a === 'revancha' && e.fase === 'fin') {
    Object.assign(e, nuevo(n, (e.empieza + 1) % n));
    return true;
  }
  if (e.fase !== 'jugar' || e.turno !== j) return false;

  if (a?.a === 'robar' && e.robada === null) {
    const [c] = robar(e, j, 1, azar);
    e.noticia = { j, que: 'robo' };
    e.jugada++;
    // Si la robada sirve, se puede tirar o pasar; si no, sigue el otro.
    if (c && sirve(e, c)) e.robada = c.n;
    else sigue(e);
    return true;
  }
  if (a?.a === 'pasar' && e.robada !== null) {
    e.noticia = { j, que: 'paso' };
    e.jugada++;
    sigue(e);
    return true;
  }
  if (a?.a !== 'tirar' || !jugables(e, j).includes(a.n)) return false;
  const mano = e.manos[j];
  const i = mano.findIndex(c => c.n === a.n);
  const carta = mano[i];
  if (carta.c === null && !COLORES[a.color]) return false;
  mano.splice(i, 1);
  e.descarte.push(carta);
  e.color = carta.c ?? a.color;
  e.jugada++;
  e.noticia = { j, que: 'tiro', carta, olvido: false };
  if (!mano.length) {
    e.fase = 'fin';
    e.ganador = j;
    return true;
  }
  if (mano.length === 1 && !a.aviso) {
    e.noticia.olvido = true;
    robar(e, j, 2, azar);
  }
  if (carta.v === 'gira') e.sentido *= -1;
  if (carta.v === 'mas2' || carta.v === 'mas4') {
    sigue(e);
    robar(e, e.turno, carta.v === 'mas2' ? 2 : 4, azar);
    sigue(e);
  } else sigue(e, carta.v === 'salta' || (carta.v === 'gira' && n === 2) ? 2 : 1); // de a dos, girar es saltar
  return true;
}

// Lo que ve cada quien: de los demás, solo cuántas cartas tienen. Con j = -1 no se ve ninguna mano.
export const vista = (e, j) => ({
  id: e.id, fase: e.fase, yo: j, turno: e.turno, sentido: e.sentido, color: e.color, cima: cima(e),
  mano: [...(e.manos[j] ?? [])].sort((a, b) => (a.c ?? 4) - (b.c ?? 4) || a.v.localeCompare(b.v)),
  cuantas: e.manos.map(m => m.length), jugables: jugables(e, j), robada: e.turno === j && e.robada !== null,
  ganador: e.ganador, noticia: e.noticia, jugada: e.jugada,
});

// La IA solo usa lo que ella misma puede ver.
export function jugadaIA(v) {
  const cuenta = [0, 1, 2, 3].map(c => v.mano.filter(x => x.c === c).length);
  const color = cuenta.indexOf(Math.max(...cuenta));
  const n = v.cuantas.length;
  const apurado = v.cuantas[(((v.yo + v.sentido) % n) + n) % n] <= 2;
  const valor = c => (c.c === null ? (apurado && c.v === 'mas4' ? 50 : -10) : cuenta[c.c] + (c.v.length > 1 ? (apurado ? 30 : 1) : 0));
  const [mejor] = v.mano.filter(c => v.jugables.includes(c.n)).sort((a, b) => valor(b) - valor(a));
  if (!mejor) return { a: v.robada ? 'pasar' : 'robar' };
  return { a: 'tirar', n: mejor.n, color, aviso: v.mano.length === 2 };
}

// Para jugar entre celulares.
export const espantada = { minimo: 2, maximo: 4, nuevo, aplicar, vista };
