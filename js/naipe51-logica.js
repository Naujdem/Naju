// Reglas e IA del 51 (2 a 4 jugadores), sin pantalla. Dos barajas francesas y 4 comodines.
export const PALOS = ['♠', '♥', '♣', '♦'];
export const NOMBRE_PALO = ['picas', 'corazones', 'tréboles', 'diamantes'];
export const MANO = 14, PARA_BAJARSE = 51;
const VUELTAS = 3; // veces que se revuelve el descarte antes de cerrar por puntos

export const figura = v => ({ 0: '★', 1: 'A', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[v] ?? String(v));
export const nombreCarta = c => (c.v === 0 ? 'Comodín' : `${figura(c.v)} de ${NOMBRE_PALO[c.p]}`);
// En una escalera el as puede ir abajo (vale 1) o arriba (vale 11).
const valor = r => (r === 14 ? 11 : r >= 10 ? 10 : r);

// Dice si las cartas forman un juego y en qué orden. rangos: lo que representa cada una.
export function juego(cartas) {
  const com = cartas.filter(c => c.v === 0), nat = cartas.filter(c => c.v !== 0);
  const total = cartas.length;
  if (total < 3 || nat.length < 2) return null;
  if (total <= 4 && nat.every(c => c.v === nat[0].v) && new Set(nat.map(c => c.p)).size === nat.length) {
    const r = nat[0].v === 1 ? 14 : nat[0].v;
    return { tipo: 'iguales', cartas: [...nat].sort((a, b) => a.p - b.p).concat(com), rangos: cartas.map(() => r), puntos: total * valor(r) };
  }
  if (total > 13 || !nat.every(c => c.p === nat[0].p)) return null;
  let mejor = null;
  for (const as of [1, 14]) {
    const porRango = new Map(nat.map(c => [c.v === 1 ? as : c.v, c]));
    if (porRango.size !== nat.length) continue;
    const min = Math.min(...porRango.keys()), max = Math.max(...porRango.keys());
    if (max - min + 1 > total) continue;
    // Los comodines que sobran van arriba y, si no caben, abajo.
    const desde = Math.min(min, 15 - total);
    if (desde < 1) continue;
    const libres = [...com];
    const rangos = Array.from({ length: total }, (_, i) => desde + i);
    const puntos = rangos.reduce((s, r) => s + (r === 1 ? 1 : valor(r)), 0);
    if (!mejor || puntos > mejor.puntos) mejor = { tipo: 'escalera', cartas: rangos.map(r => porRango.get(r) ?? libres.pop()), rangos, puntos };
  }
  return mejor;
}

// Pone una carta en un juego de la mesa. Si es la que reemplazaba un comodín, lo devuelve.
export function pegar(j, carta) {
  const i = j.cartas.findIndex((c, k) => {
    if (c.v !== 0 || carta.v === 0) return false;
    if (j.tipo === 'escalera') return carta.p === j.cartas.find(x => x.v).p && (carta.v === j.rangos[k] || (carta.v === 1 && j.rangos[k] === 14));
    const nat = j.cartas.filter(x => x.v);
    return j.cartas.length === 4 && nat.length === 3 && carta.v === nat[0].v && !nat.some(x => x.p === carta.p);
  });
  const cartas = i < 0 ? [...j.cartas, carta] : j.cartas.map((c, k) => (k === i ? carta : c));
  const nuevo = juego(cartas);
  return nuevo && nuevo.tipo === j.tipo ? { juego: nuevo, devuelto: i < 0 ? null : j.cartas[i] } : null;
}

// Los juegos que se pueden armar con una mano.
function candidatos(mano) {
  const nat = mano.filter(c => c.v !== 0), comodines = mano.length - nat.length;
  const salen = [];
  const probar = (cartas, faltan) => {
    if (faltan > comodines || cartas.length < 2) return;
    const j = juego([...cartas, ...Array.from({ length: faltan }, (_, i) => ({ n: -1 - i, p: null, v: 0 }))]);
    if (j) salen.push({ cartas, faltan, puntos: j.puntos });
  };
  for (let v = 1; v <= 13; v++) {
    const porPalo = [0, 1, 2, 3].map(p => nat.find(c => c.v === v && c.p === p)).filter(Boolean);
    for (let m = 1; m < 1 << porPalo.length; m++) {
      const sub = porPalo.filter((_, i) => m & (1 << i));
      for (const total of [3, 4]) if (total >= sub.length) probar(sub, total - sub.length);
    }
  }
  for (let p = 0; p < 4; p++) {
    const porRango = [];
    for (const c of nat) if (c.p === p) { porRango[c.v] ??= c; if (c.v === 1) porRango[14] ??= c; }
    for (let desde = 1; desde <= 12; desde++) {
      const sub = [];
      for (let hasta = desde; hasta <= 14 && hasta - desde < 13; hasta++) {
        if (porRango[hasta] && !sub.includes(porRango[hasta])) sub.push(porRango[hasta]);
        const total = hasta - desde + 1;
        // Solo ventanas que empiezan y terminan donde pueden aportar algo distinto.
        if (total >= 3 && total - sub.length <= comodines) probar([...sub], total - sub.length);
      }
    }
  }
  return salen;
}

// La combinación de juegos que más suma. Si se da una carta obligada, debe ir en alguno.
export function mejorBajada(mano, obligada = null) {
  // La obligada va primero, para que se use antes que su copia de la otra baraja.
  const nat = mano.filter(c => c.v !== 0).sort((a, b) => (b.n === obligada) - (a.n === obligada));
  const com = mano.filter(c => c.v === 0);
  const tipo = c => c.p * 13 + c.v;
  const lista = candidatos(mano).map(j => ({ ...j, tipos: j.cartas.map(tipo) }));
  const porTipo = new Map();
  for (const j of lista) for (const t of j.tipos) porTipo.set(t, [...(porTipo.get(t) ?? []), j]);
  const memo = new Map();
  function buscar(i, usadas, libres) {
    if (i === nat.length) return { s: 0, juegos: [] };
    if (usadas & (1 << i)) return buscar(i + 1, usadas, libres);
    const clave = `${i},${usadas},${libres}`;
    let mejor = memo.get(clave);
    if (mejor) return mejor;
    mejor = buscar(i + 1, usadas, libres);
    for (const j of porTipo.get(tipo(nat[i])) ?? []) {
      if (j.faltan > libres) continue;
      // Esta carta y, de cada una de las otras, la primera copia que quede libre.
      let mascara = 1 << i;
      const cartas = [nat[i]];
      for (const t of j.tipos) {
        if (t === tipo(nat[i])) continue;
        const k = nat.findIndex((c, k) => k > i && !((usadas | mascara) & (1 << k)) && tipo(c) === t);
        if (k < 0) break;
        mascara |= 1 << k;
        cartas.push(nat[k]);
      }
      if (cartas.length !== j.tipos.length) continue;
      const resto = buscar(i + 1, usadas | mascara, libres - j.faltan);
      const s = resto.s + j.puntos + (cartas.some(c => c.n === obligada) ? 10000 : 0);
      if (s > mejor.s) mejor = { s, juegos: [{ ...j, cartas }, ...resto.juegos] };
    }
    memo.set(clave, mejor);
    return mejor;
  }
  const { juegos } = buscar(0, 0, com.length);
  const libres = [...com];
  const armados = juegos.map(j => [...j.cartas, ...Array.from({ length: j.faltan }, () => libres.pop())]);
  return {
    juegos: armados.map(g => g.map(c => c.n)),
    puntos: juegos.reduce((s, j) => s + j.puntos, 0),
    usa: obligada === null || armados.some(g => g.some(c => c.n === obligada)),
  };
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

export function nuevo(n = 2, empieza = Math.floor(Math.random() * n), azar = Math.random) {
  const mazo = revolver(baraja(), azar);
  const manos = Array.from({ length: n }, () => mazo.splice(-MANO));
  return {
    id: Math.random().toString(36).slice(2, 10), fase: 'jugar', etapa: 'robar', mazo, descarte: [mazo.pop()], manos,
    mesa: [], bajado: manos.map(() => false), empieza, turno: empieza, cogida: null, vueltas: 0,
    ganador: null, puntos: null, noticia: null, jugada: 0,
  };
}

export const enMano = cartas => cartas.reduce((s, c) => s + (c.v === 0 ? 20 : c.v === 1 ? 11 : valor(c.v)), 0);

// ¿Puede quien no se ha bajado coger la de arriba del descarte? Solo si con ella se baja.
function sirveParaBajarse(mano, carta) {
  const m = mejorBajada([...mano, carta], carta.n);
  return m.usa && m.puntos >= PARA_BAJARSE;
}

function cerrar(e, ganador) {
  e.fase = 'fin';
  e.puntos = e.manos.map(enMano);
  if (ganador === undefined) {
    const menos = Math.min(...e.puntos);
    const primeros = e.puntos.flatMap((p, k) => (p === menos ? [k] : []));
    ganador = primeros.length === 1 ? primeros[0] : null;
  }
  e.ganador = ganador;
}

export function aplicar(e, j, a, azar = Math.random) {
  const n = e.manos.length;
  if (a?.a === 'revancha' && e.fase === 'fin') {
    Object.assign(e, nuevo(n, (e.empieza + 1) % n));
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
    if (!mano.length) cerrar(e, j);
    return true;
  };

  if (e.etapa === 'robar') {
    if (a?.a !== 'robar') return false;
    if (a.de === 'descarte') {
      const carta = e.descarte.at(-1);
      if (!carta || (!e.bajado[j] && !sirveParaBajarse(mano, carta))) return false;
      mano.push(e.descarte.pop());
      e.cogida = carta.n;
      e.etapa = 'jugar';
      return hecho('cogio', { carta });
    }
    if (!e.mazo.length) {
      if (++e.vueltas > VUELTAS) { cerrar(e); e.jugada++; return true; }
      e.mazo = revolver(e.descarte.splice(0, e.descarte.length - 1), azar);
      if (!e.mazo.length) { cerrar(e); e.jugada++; return true; }
    }
    mano.push(e.mazo.pop());
    e.etapa = 'jugar';
    return hecho('robo');
  }

  // Quien cogió del descarte sin estar bajado tiene que bajarse con esa carta, o devolverla.
  const debe = e.cogida !== null && !e.bajado[j];
  if (a?.a === 'devolver' && debe) {
    const carta = mano.find(c => c.n === e.cogida);
    quitar([carta]);
    e.descarte.push(carta);
    e.cogida = null;
    e.etapa = 'robar';
    return hecho('devolvio');
  }
  if (a?.a === 'bajar') {
    if (!Array.isArray(a.juegos) || !a.juegos.length || !a.juegos.every(Array.isArray)) return false;
    const ids = a.juegos.flat();
    if (!sacar(ids)) return false;
    const armados = a.juegos.map(g => juego(sacar(g)));
    if (armados.some(x => !x)) return false;
    const puntos = armados.reduce((s, x) => s + x.puntos, 0);
    if (!e.bajado[j] && (puntos < PARA_BAJARSE || (debe && !ids.includes(e.cogida)))) return false;
    quitar(sacar(ids));
    e.mesa.push(...armados);
    e.bajado[j] = true;
    return hecho('bajo', { puntos });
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
  if (a?.a === 'botar' && !debe) {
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
  const mano = [...(e.manos[j] ?? [])];
  const arriba = e.descarte.at(-1) ?? null;
  const miTurno = e.fase === 'jugar' && e.turno === j;
  return {
    id: e.id, fase: e.fase, etapa: e.etapa, yo: j, turno: e.turno, mano, mesa: e.mesa, bajado: [...e.bajado],
    cuantas: e.manos.map(m => m.length), arriba, mazo: e.mazo.length,
    puedeCoger: miTurno && e.etapa === 'robar' && !!arriba && (e.bajado[j] || sirveParaBajarse(mano, arriba)),
    cogida: miTurno ? e.cogida : null, ganador: e.ganador, puntos: e.puntos, noticia: e.noticia, jugada: e.jugada,
  };
}

const dondePega = (mesa, c) => mesa.findIndex(x => pegar(x, c));
// Qué tanto acompaña una carta a las demás de la mano.
const apoyo = (c, mano) => mano.filter(o => o !== c && o.v && ((o.v === c.v && o.p !== c.p) || (o.p === c.p && o.v !== c.v && Math.abs(o.v - c.v) <= 2))).length;

// La IA solo usa lo que ella misma puede ver. Devuelve una acción a la vez.
export function jugadaIA(v) {
  const bajado = v.bajado[v.yo];
  if (v.etapa === 'robar') {
    const a = v.arriba;
    const coger = v.puedeCoger && (!bajado || dondePega(v.mesa, a) >= 0 || mejorBajada([...v.mano, a], a.n).usa);
    return { a: 'robar', de: coger ? 'descarte' : 'mazo' };
  }
  const debe = v.cogida !== null && !bajado;
  const m = mejorBajada(v.mano, debe ? v.cogida : null);
  if (m.juegos.length && (bajado || (m.puntos >= PARA_BAJARSE && m.usa))) return { a: 'bajar', juegos: m.juegos };
  if (debe) return { a: 'devolver' };
  if (bajado) {
    // El comodín se guarda salvo que sea para terminar.
    for (const c of v.mano) {
      if (c.v === 0 && v.mano.length > 2) continue;
      const k = dondePega(v.mesa, c);
      if (k >= 0) return { a: 'pegar', n: c.n, juego: k };
    }
  }
  const peso = c => (c.v === 0 ? 1000 : apoyo(c, v.mano) * 20 - (bajado || v.mazo < 30 ? enMano([c]) : -Math.abs(c.v - 7)));
  const opciones = v.mano.filter(c => c.n !== v.cogida || v.mano.length === 1);
  return { a: 'botar', n: opciones.sort((a, b) => peso(a) - peso(b))[0].n };
}

// Para jugar entre celulares.
export const naipe = { minimo: 2, maximo: 4, nuevo, aplicar, vista };
