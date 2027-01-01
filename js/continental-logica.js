// Reglas e IA del continental (2 a 4 jugadores), sin pantalla. Dos barajas francesas y 4 comodines.
// Siete rondas; en cada una hay que bajarse con una combinación distinta. Gana quien menos puntos sume.
import { figura, nombreCarta } from './naipe51-logica.js';
export { figura, nombreCarta };

export const RONDAS = [[2, 0], [1, 1], [0, 2], [3, 0], [2, 1], [1, 2], [0, 3]]; // [tríos, escaleras]
export const cartasDe = ronda => 7 + ronda;
export const contrato = ronda => RONDAS[ronda]
  .map((n, i) => (n ? `${n} ${i ? 'escalera' : 'trío'}${n > 1 ? 's' : ''}` : '')).filter(Boolean).join(' y ');
const VUELTAS = 3;

export const puntosDe = c => (c.v === 0 ? 50 : c.v === 1 ? 20 : c.v >= 8 ? 10 : 5);

// Trío: 3 o más del mismo número, con 2 comodines como mucho.
// Escalera: 4 o más seguidas del mismo palo, sin dos comodines juntos.
export function juego(cartas) {
  const com = cartas.filter(c => c.v === 0), nat = cartas.filter(c => c.v !== 0);
  const total = cartas.length;
  if (total < 3 || !nat.length) return null;
  if (nat.every(c => c.v === nat[0].v) && com.length <= 2) {
    const r = nat[0].v === 1 ? 14 : nat[0].v;
    return { tipo: 'trio', cartas: [...nat, ...com], rangos: cartas.map(() => r) };
  }
  if (total < 4 || total > 13 || nat.length < 2 || !nat.every(c => c.p === nat[0].p)) return null;
  for (const as of [14, 1]) {
    const porRango = new Map(nat.map(c => [c.v === 1 ? as : c.v, c]));
    if (porRango.size !== nat.length) continue;
    const min = Math.min(...porRango.keys()), max = Math.max(...porRango.keys());
    for (let desde = Math.min(min, 15 - total); desde >= Math.max(1, max - total + 1); desde--) {
      const rangos = Array.from({ length: total }, (_, i) => desde + i);
      if (rangos.some(r => !porRango.has(r) && r > desde && !porRango.has(r - 1))) continue;
      const libres = [...com];
      return { tipo: 'escalera', cartas: rangos.map(r => porRango.get(r) ?? libres.pop()), rangos };
    }
  }
  return null;
}

// Pone una carta en un juego de la mesa. Si reemplaza un comodín de una escalera, lo devuelve.
export function pegar(j, carta) {
  const i = j.tipo !== 'escalera' || carta.v === 0 ? -1 : j.cartas.findIndex((c, k) =>
    c.v === 0 && carta.p === j.cartas.find(x => x.v).p && (carta.v === j.rangos[k] || (carta.v === 1 && j.rangos[k] === 14)));
  const nuevo = juego(i < 0 ? [...j.cartas, carta] : j.cartas.map((c, k) => (k === i ? carta : c)));
  return nuevo && nuevo.tipo === j.tipo ? { juego: nuevo, devuelto: i < 0 ? null : j.cartas[i] } : null;
}

// Juegos del tamaño mínimo que salen de una mano. huecos: cartas que les faltan.
function candidatos(mano) {
  const salen = { trio: [], escalera: [] };
  const nat = mano.map((c, i) => ({ ...c, bit: 1 << i })).filter(c => c.v !== 0);
  for (let v = 1; v <= 13; v++) {
    const son = nat.filter(c => c.v === v);
    const arma = (desde, mascara, n) => {
      if (n) salen.trio.push({ mascara, huecos: 3 - n });
      if (n < 3) for (let i = desde; i < son.length; i++) arma(i + 1, mascara | son[i].bit, n + 1);
    };
    arma(0, 0, 0);
  }
  for (let p = 0; p < 4; p++) {
    for (let desde = 1; desde <= 11; desde++) {
      const arma = (k, mascara, huecos, antes) => {
        if (k === 4) { if (huecos <= 2) salen.escalera.push({ mascara, huecos }); return; }
        const r = desde + k;
        const son = nat.filter(c => c.p === p && (c.v === r || (c.v === 1 && r === 14)));
        for (const c of son) arma(k + 1, mascara | c.bit, huecos, false);
        if (!son.length) arma(k + 1, mascara, huecos + 1, true);
      };
      arma(0, 0, 0, false);
    }
  }
  return salen;
}
const bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };

// Recorre las formas de cumplir el contrato y devuelve la mejor según `vale(huecos, mascara)`.
function buscar(mano, ronda, tope, vale) {
  const [t, r] = RONDAS[ronda];
  const c = candidatos(mano);
  for (const l of Object.values(c)) l.sort((a, b) => a.huecos - b.huecos);
  let mejor = null;
  const elegidos = [];
  (function sigue(k, desde, usadas, huecos) {
    if (k === t + r) {
      const s = vale(huecos, usadas);
      if (!mejor || s > mejor.s) mejor = { s, huecos, elegidos: [...elegidos] };
      return;
    }
    const tipo = k < t ? 'trio' : 'escalera';
    for (let i = k === t ? 0 : desde; i < c[tipo].length; i++) {
      const x = c[tipo][i];
      if (x.mascara & usadas || huecos + x.huecos > tope(mejor)) continue;
      elegidos.push({ ...x, tipo });
      sigue(k + 1, i + 1, usadas | x.mascara, huecos + x.huecos);
      elegidos.pop();
    }
  })(0, 0, 0, 0);
  return mejor;
}

// Cómo bajarse ya mismo (ids de cada juego), soltando los más puntos posibles. null si no se puede.
export function mejorBajada(mano, ronda) {
  const comodines = mano.filter(c => c.v === 0);
  const puntos = m => mano.reduce((s, c, i) => s + (m & (1 << i) ? puntosDe(c) : 0), 0);
  const m = buscar(mano, ronda, () => comodines.length, (huecos, usadas) => puntos(usadas) - huecos * 60);
  if (!m) return null;
  const libres = [...comodines];
  const juegos = m.elegidos.map(x => [...mano.filter((_, i) => x.mascara & (1 << i)), ...Array.from({ length: x.huecos }, () => libres.pop())]);
  // Los comodines no pueden quedar juntos en una escalera.
  return juegos.every(g => juego(g)) ? juegos.map(g => g.map(c => c.n)) : null;
}

// Cuántas cartas faltan para poder bajarse (aproximado, para la IA).
export function faltan(mano, ronda) {
  const comodines = mano.filter(c => c.v === 0).length;
  const m = buscar(mano, ronda, mejor => (mejor ? mejor.huecos - 1 : 99), huecos => -huecos);
  if (m) return Math.max(0, m.huecos - comodines);
  const [t, r] = RONDAS[ronda];
  return Math.max(0, t * 3 + r * 4 - mano.length) + r * 2;
}

function baraja() {
  const cartas = [];
  for (let k = 0; k < 2; k++) for (let p = 0; p < 4; p++) for (let v = 1; v <= 13; v++) cartas.push({ n: cartas.length, p, v });
  for (let k = 0; k < 4; k++) cartas.push({ n: cartas.length, p: null, v: 0 });
  return cartas;
}
function revolver(l, azar) {
  for (let i = l.length - 1; i > 0; i--) {
    const k = Math.floor(azar() * (i + 1));
    [l[i], l[k]] = [l[k], l[i]];
  }
  return l;
}

function repartir(e, azar) {
  const mazo = revolver(baraja(), azar);
  const manos = e.totales.map(() => mazo.splice(-cartasDe(e.ronda)));
  const turno = (e.empieza + e.ronda) % e.totales.length;
  return Object.assign(e, {
    fase: 'jugar', etapa: 'robar', mazo, descarte: [mazo.pop()], manos, mesa: [],
    bajado: manos.map(() => false), turno, cogida: null, vueltas: 0, puntos: null,
  });
}

export function nuevo(n = 2, empieza = Math.floor(Math.random() * n), azar = Math.random) {
  return repartir({
    id: Math.random().toString(36).slice(2, 10), ronda: 0, totales: Array(n).fill(0),
    empieza, ganador: null, noticia: null, jugada: 0,
  }, azar);
}

function cerrarRonda(e, quien) {
  e.puntos = e.manos.map(m => m.reduce((s, c) => s + puntosDe(c), 0));
  e.totales = e.totales.map((t, k) => t + e.puntos[k]);
  e.noticia = { j: quien, que: 'cerro' };
  e.fase = 'entre';
  if (e.ronda === RONDAS.length - 1) {
    const menos = Math.min(...e.totales);
    const primeros = e.totales.flatMap((t, k) => (t === menos ? [k] : []));
    e.fase = 'fin';
    e.ganador = primeros.length === 1 ? primeros[0] : null;
  }
}

export function aplicar(e, j, a, azar = Math.random) {
  const n = e.totales.length;
  if (a?.a === 'revancha' && e.fase === 'fin') {
    Object.assign(e, nuevo(n, (e.empieza + 1) % n, azar));
    return true;
  }
  if (a?.a === 'siguiente' && e.fase === 'entre') {
    e.ronda++;
    e.noticia = null;
    e.jugada++;
    repartir(e, azar);
    return true;
  }
  if (e.fase !== 'jugar' || e.turno !== j) return false;
  const mano = e.manos[j];
  const sacar = ids => {
    const cartas = ids.map(id => mano.find(c => c.n === id));
    return cartas.some(c => !c) || new Set(ids).size !== ids.length ? null : cartas;
  };
  const quitar = cartas => { for (const c of cartas) mano.splice(mano.indexOf(c), 1); };
  const hecho = (que, extra = {}) => {
    e.noticia = { j, que, ...extra };
    e.jugada++;
    if (!mano.length) cerrarRonda(e, j);
    return true;
  };

  if (e.etapa === 'robar') {
    if (a?.a !== 'robar') return false;
    if (a.de === 'descarte') {
      const carta = e.descarte.pop();
      if (!carta) return false;
      mano.push(carta);
      e.cogida = carta.n;
      e.etapa = 'jugar';
      return hecho('cogio', { carta });
    }
    if (!e.mazo.length) {
      if (++e.vueltas <= VUELTAS) e.mazo = revolver(e.descarte.splice(0, e.descarte.length - 1), azar);
      if (!e.mazo.length) { e.jugada++; cerrarRonda(e, null); return true; }
    }
    mano.push(e.mazo.pop());
    e.etapa = 'jugar';
    return hecho('robo');
  }

  if (a?.a === 'bajar' && !e.bajado[j]) {
    if (!Array.isArray(a.juegos) || !a.juegos.every(Array.isArray)) return false;
    const ids = a.juegos.flat();
    if (!sacar(ids)) return false;
    const armados = a.juegos.map(g => juego(sacar(g)));
    const [t, r] = RONDAS[e.ronda];
    if (armados.some(x => !x) || armados.filter(x => x.tipo === 'trio').length !== t || armados.length !== t + r) return false;
    quitar(sacar(ids));
    e.mesa.push(...armados);
    e.bajado[j] = true;
    return hecho('bajo');
  }
  if (a?.a === 'pegar' && e.bajado[j]) {
    const cartas = sacar([a.n]), destino = e.mesa[a.juego];
    const r = cartas && destino && pegar(destino, cartas[0]);
    if (!r) return false;
    quitar(cartas);
    e.mesa[a.juego] = r.juego;
    if (r.devuelto) mano.push(r.devuelto);
    return hecho('pego', { carta: cartas[0], comodin: !!r.devuelto });
  }
  if (a?.a === 'botar') {
    const cartas = sacar([a.n]);
    // La que se acaba de coger del descarte no se puede botar en el mismo turno.
    if (!cartas || (a.n === e.cogida && mano.length > 1)) return false;
    quitar(cartas);
    e.descarte.push(cartas[0]);
    e.cogida = null;
    hecho('boto', { carta: cartas[0] });
    if (e.fase === 'jugar') { e.turno = (j + 1) % n; e.etapa = 'robar'; }
    return true;
  }
  return false;
}

// Lo que ve cada quien. Con j = -1 no se ve ninguna mano.
export function vista(e, j) {
  const miTurno = e.fase === 'jugar' && e.turno === j;
  return {
    id: e.id, fase: e.fase, etapa: e.etapa, ronda: e.ronda, yo: j, turno: e.turno, mano: [...(e.manos[j] ?? [])],
    mesa: e.mesa, bajado: [...e.bajado], cuantas: e.manos.map(m => m.length), arriba: e.descarte.at(-1) ?? null,
    mazo: e.mazo.length, cogida: miTurno ? e.cogida : null, ganador: e.ganador, puntos: e.puntos,
    totales: [...e.totales], noticia: e.noticia, jugada: e.jugada,
  };
}

const dondePega = (mesa, c) => mesa.findIndex(x => pegar(x, c));

// La IA solo usa lo que ella misma puede ver. Devuelve una acción a la vez.
export function jugadaIA(v) {
  if (v.fase === 'entre') return { a: 'siguiente' };
  const bajado = v.bajado[v.yo];
  if (v.etapa === 'robar') {
    const a = v.arriba;
    const coger = !!a && (bajado ? dondePega(v.mesa, a) >= 0 : a.v === 0 || faltan([...v.mano, a], v.ronda) < faltan(v.mano, v.ronda));
    return { a: 'robar', de: coger ? 'descarte' : 'mazo' };
  }
  if (!bajado) {
    const juegos = mejorBajada(v.mano, v.ronda);
    if (juegos) return { a: 'bajar', juegos };
  } else {
    for (const c of v.mano) {
      const k = dondePega(v.mesa, c);
      if (k >= 0) return { a: 'pegar', n: c.n, juego: k };
    }
  }
  const opciones = v.mano.filter(c => c.n !== v.cogida || v.mano.length === 1);
  // Bota la que menos acerca a bajarse; entre iguales, la de más puntos.
  const peso = c => (bajado ? puntosDe(c) : (c.v === 0 ? -1000 : puntosDe(c) - faltan(v.mano.filter(x => x !== c), v.ronda) * 100));
  const [mejor] = opciones.map(c => [peso(c), c]).sort((a, b) => b[0] - a[0]);
  return { a: 'botar', n: mejor[1].n };
}

// Para jugar entre celulares.
export const continental = { minimo: 2, maximo: 4, nuevo, aplicar, vista };
