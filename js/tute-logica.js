// Reglas e IA del tute (2 a 4 jugadores), sin pantalla. Baraja española de 40 cartas.
export const PALOS = ['oros', 'copas', 'espadas', 'bastos'];
export const NOMBRE = { 1: 'As', 10: 'Sota', 11: 'Caballo', 12: 'Rey' };
export const nombreCarta = c => `${NOMBRE[c.v] ?? c.v} de ${PALOS[c.p]}`;
// De menor a mayor; y lo que vale cada una.
const FUERZA = [2, 4, 5, 6, 7, 10, 11, 12, 3, 1];
const fuerza = c => FUERZA.indexOf(c.v);
export const puntosDe = c => ({ 1: 11, 3: 10, 12: 4, 11: 3, 10: 2 }[c.v] ?? 0);

// Con 4 se juega en parejas (puestos 0-1 contra 2-3), sentados intercalados.
const ORDEN4 = [0, 2, 1, 3];
export const equipo = (n, j) => (n === 4 ? (j < 2 ? 0 : 1) : j);
const siguiente = (n, j) => (n === 4 ? ORDEN4[(ORDEN4.indexOf(j) + 1) % 4] : (j + 1) % n);

function revolver(l, azar) {
  for (let i = l.length - 1; i > 0; i--) {
    const k = Math.floor(azar() * (i + 1));
    [l[i], l[k]] = [l[k], l[i]];
  }
  return l;
}

export function nuevo(n = 2, empieza = Math.floor(Math.random() * n), azar = Math.random) {
  let mazo = PALOS.flatMap((_, p) => [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].map(v => ({ n: p * 13 + v, p, v })));
  if (n === 3) mazo = mazo.filter(c => c.n !== 2); // sin el 2 de oros quedan 13 para cada uno
  revolver(mazo, azar);
  const porMano = n === 2 ? 8 : n === 3 ? 13 : 10;
  const manos = Array.from({ length: n }, () => mazo.splice(-porMano));
  // La pinta: con 2 es la última del mazo; con 3 o 4, una de las repartidas.
  const pinta = n === 2 ? mazo[0] : manos[(empieza + n - 1) % n][0];
  return {
    id: Math.random().toString(36).slice(2, 10), fase: 'jugar', manos, mazo, pinta, empieza, turno: empieza,
    baza: [], ultima: null, puntos: Array(n === 4 ? 2 : n).fill(0), cantados: [], puedeCantar: null,
    ganador: null, noticia: null, jugada: 0,
  };
}

// Quién va ganando la baza.
export function gana(baza, triunfo) {
  return baza.reduce((m, x) => {
    const mejor = x.c.p === m.c.p ? fuerza(x.c) > fuerza(m.c) : x.c.p === triunfo;
    return mejor ? x : m;
  });
}

// Las cartas que se pueden tirar. Con mazo todavía, cualquiera; sin mazo, hay que asistir, montar y fallar.
export function legales(mano, baza, triunfo, hayMazo) {
  if (hayMazo || !baza.length) return mano;
  const salida = baza[0].c.p;
  const mayor = p => Math.max(-1, ...baza.filter(x => x.c.p === p).map(x => fuerza(x.c)));
  const deSalida = mano.filter(c => c.p === salida);
  if (deSalida.length) {
    const fallada = salida !== triunfo && mayor(triunfo) >= 0;
    const montan = fallada ? [] : deSalida.filter(c => fuerza(c) > mayor(salida));
    return montan.length ? montan : deSalida;
  }
  const triunfos = mano.filter(c => c.p === triunfo);
  if (!triunfos.length) return mano;
  const montan = triunfos.filter(c => fuerza(c) > mayor(triunfo));
  return montan.length ? montan : mano;
}

// Palos que se pueden cantar (rey y caballo). Las cuarenta van primero.
export function cantables(mano, triunfo, cantados) {
  const hay = PALOS.map((_, p) => p).filter(p => !cantados.includes(p)
    && mano.some(c => c.p === p && c.v === 12) && mano.some(c => c.p === p && c.v === 11));
  return hay.includes(triunfo) ? [triunfo] : hay;
}
export const hayTute = mano => [11, 12].some(v => mano.filter(c => c.v === v).length === 4);
// Con 2 y mazo, el 7 de la pinta cambia una carta alta; el 2, una del 4 al 7.
const paraCambiar = e => {
  if (e.manos.length !== 2 || !e.mazo.length) return null;
  const v = [1, 3, 10, 11, 12].includes(e.pinta.v) ? 7 : [4, 5, 6, 7].includes(e.pinta.v) ? 2 : 0;
  return e.manos[e.turno].find(c => c.p === e.pinta.p && c.v === v) ?? null;
};

function terminar(e, ganador) {
  e.fase = 'fin';
  e.ganador = ganador;
}

export function aplicar(e, j, a) {
  const n = e.manos.length;
  if (a?.a === 'revancha' && e.fase === 'fin') {
    Object.assign(e, nuevo(n, (e.empieza + 1) % n));
    return true;
  }
  if (e.fase !== 'jugar' || e.turno !== j) return false;
  const mano = e.manos[j];
  const triunfo = e.pinta.p;
  const hecho = (que, extra = {}) => { e.noticia = { j, que, ...extra }; e.jugada++; return true; };

  if (e.puedeCantar === j) {
    if (a?.a === 'cantar' && cantables(mano, triunfo, e.cantados).includes(a.palo)) {
      const vale = a.palo === triunfo ? 40 : 20;
      e.puntos[equipo(n, j)] += vale;
      e.cantados.push(a.palo);
      e.puedeCantar = null;
      return hecho('canto', { palo: a.palo, vale });
    }
    if (a?.a === 'tute' && hayTute(mano)) {
      terminar(e, equipo(n, j));
      return hecho('tute');
    }
    if (a?.a === 'cambiar') {
      const c = paraCambiar(e);
      if (!c) return false;
      mano.splice(mano.indexOf(c), 1, e.pinta);
      e.mazo[0] = e.pinta = c;
      return hecho('cambio');
    }
  }
  if (a?.a !== 'tirar') return false;
  const carta = legales(mano, e.baza, triunfo, e.mazo.length > 0).find(c => c.n === a.n);
  if (!carta) return false;
  mano.splice(mano.indexOf(carta), 1);
  e.puedeCantar = null;
  e.baza.push({ j, c: carta });
  if (e.baza.length < n) {
    e.turno = siguiente(n, j);
    return hecho('tiro', { carta });
  }
  const g = gana(e.baza, triunfo).j, eq = equipo(n, g);
  const vale = e.baza.reduce((s, x) => s + puntosDe(x.c), 0);
  e.puntos[eq] += vale;
  e.ultima = { baza: e.baza, ganador: g, vale };
  e.baza = [];
  e.turno = g;
  e.puedeCantar = g;
  if (e.mazo.length) for (const k of [g, 1 - g]) e.manos[k].push(e.mazo.pop());
  if (e.manos.every(m => !m.length)) {
    e.puntos[eq] += 10; // la última baza
    const mejor = Math.max(...e.puntos);
    const primeros = e.puntos.flatMap((p, k) => (p === mejor ? [k] : []));
    // En empate gana quien se llevó la última.
    terminar(e, primeros.includes(eq) ? eq : primeros[0]);
  }
  return hecho('baza', { carta, gano: g, vale });
}

// Lo que ve cada quien. Con j = -1 no se ve ninguna mano.
export function vista(e, j) {
  const mano = [...(e.manos[j] ?? [])].sort((a, b) => a.p - b.p || fuerza(b) - fuerza(a));
  const miTurno = e.fase === 'jugar' && e.turno === j;
  const canta = miTurno && e.puedeCantar === j;
  return {
    id: e.id, fase: e.fase, yo: j, turno: e.turno, mano, pinta: e.pinta, mazo: e.mazo.length,
    baza: e.baza, ultima: e.ultima, puntos: [...e.puntos], cuantas: e.manos.map(m => m.length), cantados: [...e.cantados],
    jugables: miTurno ? legales(mano, e.baza, e.pinta.p, e.mazo.length > 0).map(c => c.n) : [],
    cantables: canta ? cantables(mano, e.pinta.p, e.cantados) : [], tute: canta && hayTute(mano),
    cambiar: canta && !!paraCambiar(e), ganador: e.ganador, noticia: e.noticia, jugada: e.jugada,
  };
}

// La IA solo usa lo que ella misma puede ver.
export function jugadaIA(v) {
  if (v.tute) return { a: 'tute' };
  if (v.cantables.length) return { a: 'cantar', palo: v.cantables[0] };
  if (v.cambiar) return { a: 'cambiar' };
  const n = v.cuantas.length, triunfo = v.pinta.p;
  const opciones = v.mano.filter(c => v.jugables.includes(c.n));
  // Cuánto duele soltar una carta: puntos, si es triunfo y si hace pareja para cantar.
  const pareja = c => (c.v === 11 || c.v === 12) && !v.cantados.includes(c.p) && v.mano.some(o => o.p === c.p && o.v === 23 - c.v);
  const costo = c => puntosDe(c) * 3 + (c.p === triunfo ? 12 : 0) + (pareja(c) ? 15 : 0) + fuerza(c);
  const menor = l => [...l].sort((a, b) => costo(a) - costo(b))[0];
  if (!v.baza.length) {
    const as = !v.mazo && opciones.find(c => c.v === 1 && c.p !== triunfo);
    return { a: 'tirar', n: (as || menor(opciones)).n };
  }
  const lider = gana(v.baza, triunfo);
  if (equipo(n, lider.j) === equipo(n, v.yo) && v.baza.length >= 2) {
    // Va ganando el compañero: se le cargan puntos.
    const carga = opciones.filter(c => c.p !== triunfo).sort((a, b) => puntosDe(b) - puntosDe(a))[0];
    return { a: 'tirar', n: (carga ?? menor(opciones)).n };
  }
  const ganan = opciones.filter(c => gana([...v.baza, { j: v.yo, c }], triunfo).j === v.yo);
  const enMesa = v.baza.reduce((s, x) => s + puntosDe(x.c), 0);
  const mejor = ganan.length ? menor(ganan) : null;
  const vale = mejor && (enMesa >= 8 || (mejor.p !== triunfo && enMesa + puntosDe(mejor) > 0) || (enMesa >= 2 && !puntosDe(mejor)));
  return { a: 'tirar', n: (vale ? mejor : menor(opciones)).n };
}

// Para jugar entre celulares.
export const tute = { minimo: 2, maximo: 4, nuevo, aplicar, vista };
