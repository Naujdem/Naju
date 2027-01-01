// Reglas e IA del dominó (2 a 4 jugadores, cada uno por su cuenta), sin pantalla.
export const POR_MANO = 7;
export const suma = f => f.a + f.b;
export const nombreFicha = f => `${f.a} y ${f.b}`;

function revolver(l, azar) {
  for (let i = l.length - 1; i > 0; i--) {
    const k = Math.floor(azar() * (i + 1));
    [l[i], l[k]] = [l[k], l[i]];
  }
  return l;
}

// La primera partida la abre el doble más alto (o, si nadie tiene, la ficha que más sume).
// En la revancha abre quien ganó, con la ficha que quiera.
export function nuevo(n = 2, empieza = null, azar = Math.random) {
  const fichas = [];
  for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) fichas.push({ n: fichas.length, a, b });
  revolver(fichas, azar);
  const manos = Array.from({ length: n }, () => fichas.splice(-POR_MANO));
  let obligada = null;
  if (empieza === null) {
    const valor = f => (f.a === f.b ? 100 : 0) + suma(f);
    const alta = manos.flat().sort((x, y) => valor(y) - valor(x))[0];
    empieza = manos.findIndex(m => m.includes(alta));
    obligada = alta.n;
  }
  return {
    id: Math.random().toString(36).slice(2, 10), fase: 'jugar', manos, pozo: fichas, cadena: [], obligada,
    turno: empieza, pases: 0, ganador: null, trancado: false, puntos: null, noticia: null, jugada: 0,
  };
}

export const puntas = cadena => (cadena.length ? [cadena[0].a, cadena.at(-1).b] : null);

// Por qué lados entra una ficha.
export function lados(cadena, f) {
  const p = puntas(cadena);
  if (!p) return ['der'];
  const toca = v => f.a === v || f.b === v;
  return [toca(p[0]) && 'izq', toca(p[1]) && 'der'].filter(Boolean);
}
const jugables = (e, j) => e.manos[j].filter(f => (e.obligada === null || f.n === e.obligada) && lados(e.cadena, f).length);

function terminar(e, ganador) {
  e.puntos = e.manos.map(m => m.reduce((s, f) => s + suma(f), 0));
  if (ganador === undefined) {
    e.trancado = true;
    const menos = Math.min(...e.puntos);
    const primeros = e.puntos.flatMap((p, k) => (p === menos ? [k] : []));
    ganador = primeros.length === 1 ? primeros[0] : null;
  }
  e.fase = 'fin';
  e.ganador = ganador;
}

export function aplicar(e, j, a, azar = Math.random) {
  const n = e.manos.length;
  if (a?.a === 'revancha' && e.fase === 'fin') {
    Object.assign(e, nuevo(n, e.ganador, azar));
    return true;
  }
  if (e.fase !== 'jugar' || e.turno !== j) return false;
  const mano = e.manos[j];
  const hecho = (que, extra = {}) => { e.noticia = { j, que, ...extra }; e.jugada++; return true; };
  const puede = jugables(e, j).length > 0;

  if (a?.a === 'robar' && !puede && e.pozo.length) {
    mano.push(e.pozo.pop());
    return hecho('robo');
  }
  if (a?.a === 'pasar' && !puede && !e.pozo.length) {
    e.turno = (j + 1) % n;
    // Si nadie puede, se trancó.
    if (++e.pases >= n) terminar(e);
    return hecho('paso');
  }
  if (a?.a !== 'tirar') return false;
  const f = jugables(e, j).find(x => x.n === a.n);
  if (!f || !lados(e.cadena, f).includes(a.lado)) return false;
  mano.splice(mano.indexOf(f), 1);
  // En la cadena cada ficha queda volteada para que los números coincidan.
  const p = puntas(e.cadena);
  const al = (a1, b1) => ({ n: f.n, a: a1, b: b1 });
  if (!p) e.cadena.push(al(f.a, f.b));
  else if (a.lado === 'der') e.cadena.push(f.a === p[1] ? al(f.a, f.b) : al(f.b, f.a));
  else e.cadena.unshift(f.b === p[0] ? al(f.a, f.b) : al(f.b, f.a));
  e.obligada = null;
  e.pases = 0;
  if (!mano.length) terminar(e, j);
  else e.turno = (j + 1) % n;
  return hecho('tiro', { ficha: f });
}

// Lo que ve cada quien. Con j = -1 no se ve ninguna mano.
export function vista(e, j) {
  const miTurno = e.fase === 'jugar' && e.turno === j;
  const puedo = miTurno ? jugables(e, j).map(f => f.n) : [];
  return {
    id: e.id, fase: e.fase, yo: j, turno: e.turno, mano: [...(e.manos[j] ?? [])], cadena: e.cadena,
    cuantas: e.manos.map(m => m.length), pozo: e.pozo.length, jugables: puedo,
    robar: miTurno && !puedo.length && e.pozo.length > 0, pasar: miTurno && !puedo.length && !e.pozo.length,
    ganador: e.ganador, trancado: e.trancado, puntos: e.puntos, noticia: e.noticia, jugada: e.jugada,
  };
}

// La IA solo usa lo que ella misma puede ver: suelta dobles y fichas pesadas, y trata de no quedarse sin salida.
export function jugadaIA(v) {
  if (v.robar) return { a: 'robar' };
  if (v.pasar) return { a: 'pasar' };
  let mejor = null;
  for (const f of v.mano.filter(x => v.jugables.includes(x.n))) {
    for (const lado of lados(v.cadena, f)) {
      const p = puntas(v.cadena);
      const otra = !p ? [f.a, f.b] : lado === 'izq' ? [f.a === p[0] ? f.b : f.a, p[1]] : [p[0], f.a === p[1] ? f.b : f.a];
      const salidas = v.mano.filter(x => x !== f && (otra.includes(x.a) || otra.includes(x.b))).length;
      const valor = suma(f) + (f.a === f.b ? 8 : 0) + salidas * 4;
      if (!mejor || valor > mejor.valor) mejor = { valor, n: f.n, lado };
    }
  }
  return { a: 'tirar', n: mejor.n, lado: mejor.lado };
}

// Para jugar entre celulares.
export const domino = { minimo: 2, maximo: 4, nuevo, aplicar, vista };
