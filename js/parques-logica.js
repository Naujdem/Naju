// Reglas e IA del parqués (2 a 4 jugadores), sin pantalla.
// El avance de cada ficha se cuenta desde su salida: -1 cárcel, 0..63 el tablero, 64..71 el cielo, 72 llegó.
export const CARCEL = -1, META = 72, VUELTA = 68;
const SILLAS = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] }; // de a dos, frente a frente
export const silla = (n, j) => SILLAS[n][j];
// Casilla del tablero (0..67) donde está una ficha, o null si no está en la vuelta.
export const casilla = (n, j, p) => (p < 0 || p > 63 ? null : (silla(n, j) * 17 + 5 + p) % VUELTA);
// En cada brazo: la punta, la salida (a 5) y otro seguro (a 13).
export const segura = c => [0, 5, 13].includes(c % 17);

export function nuevo(n = 2, empieza = Math.floor(Math.random() * n)) {
  return {
    id: Math.random().toString(36).slice(2, 10), fase: 'jugar', etapa: 'lanzar',
    fichas: Array.from({ length: n }, () => [CARCEL, CARCEL, CARCEL, CARCEL]),
    empieza, turno: empieza, dados: null, usados: [false, false], pares: 0, intentos: 0,
    ganador: null, noticia: null, jugada: 0,
  };
}

const enJuego = p => p >= 0 && p < META;
const puede = (p, d) => enJuego(p) && p + d <= META; // para llegar hace falta el número justo

export function movimientos(e, j) {
  if (e.fase !== 'jugar' || e.etapa !== 'mover' || e.turno !== j) return [];
  return [0, 1].filter(d => !e.usados[d]).flatMap(d => e.fichas[j].flatMap((p, f) => (puede(p, e.dados[d]) ? [{ f, d }] : [])));
}

// Manda a la cárcel a los rivales que estén en esa casilla.
function comer(e, j, c) {
  const n = e.fichas.length;
  let cuantas = 0;
  e.fichas.forEach((fs, k) => k !== j && fs.forEach((p, f) => {
    if (casilla(n, k, p) === c) { fs[f] = CARCEL; cuantas++; }
  }));
  return cuantas;
}

function pasarTurno(e) {
  e.turno = (e.turno + 1) % e.fichas.length;
  e.etapa = 'lanzar';
  e.pares = e.intentos = 0;
}
// Acabados los dados: con par se vuelve a lanzar; si no, sigue el otro.
function cerrar(e) {
  if (e.dados[0] === e.dados[1]) e.etapa = 'lanzar';
  else pasarTurno(e);
}
function revisarFin(e, j) {
  if (e.fichas[j].every(p => p === META)) { e.fase = 'fin'; e.ganador = j; return true; }
  return false;
}

export function aplicar(e, j, a, azar = Math.random) {
  const n = e.fichas.length;
  if (a?.a === 'revancha' && e.fase === 'fin') {
    Object.assign(e, nuevo(n, (e.empieza + 1) % n));
    return true;
  }
  if (e.fase !== 'jugar' || e.turno !== j) return false;
  const fichas = e.fichas[j];
  const hecho = (que, extra = {}) => { e.noticia = { j, que, dados: e.dados, ...extra }; e.jugada++; return true; };

  if (a?.a === 'lanzar' && e.etapa === 'lanzar') {
    const dado = () => 1 + Math.floor(azar() * 6);
    e.dados = [dado(), dado()];
    e.usados = [false, false];
    const par = e.dados[0] === e.dados[1];
    e.pares = par ? e.pares + 1 : 0;
    // Tres pares seguidos: se saca del juego una ficha.
    if (e.pares === 3 && fichas.some(enJuego)) {
      e.etapa = 'premio';
      return hecho('premio');
    }
    if (par && fichas.includes(CARCEL)) {
      fichas.forEach((p, f) => p === CARCEL && (fichas[f] = 0));
      const comidas = comer(e, j, casilla(n, j, 0));
      e.intentos = 0;
      return hecho('salio', { comidas }); // y vuelve a lanzar
    }
    if (!fichas.some(enJuego)) {
      // Todo en la cárcel: tres intentos.
      if (++e.intentos >= 3) pasarTurno(e);
      return hecho('nada');
    }
    e.etapa = 'mover';
    if (!movimientos(e, j).length) {
      cerrar(e);
      return hecho('sinMover');
    }
    return hecho('lanzo');
  }
  if (a?.a === 'premio' && e.etapa === 'premio' && enJuego(fichas[a.f])) {
    fichas[a.f] = META;
    if (!revisarFin(e, j)) pasarTurno(e);
    return hecho('llego', { f: a.f });
  }
  if (a?.a !== 'mover' || !movimientos(e, j).some(m => m.f === a.f && m.d === a.d)) return false;
  const paso = e.dados[a.d];
  fichas[a.f] += paso;
  e.usados[a.d] = true;
  const c = casilla(n, j, fichas[a.f]);
  const comidas = c !== null && !segura(c) ? comer(e, j, c) : 0;
  const llego = fichas[a.f] === META;
  if (!revisarFin(e, j) && !movimientos(e, j).length) cerrar(e);
  return hecho(llego ? 'llego' : comidas ? 'comio' : 'movio', { f: a.f, paso, comidas });
}

export const vista = (e, j) => ({
  id: e.id, fase: e.fase, etapa: e.etapa, yo: j, turno: e.turno, fichas: e.fichas.map(f => [...f]),
  dados: e.dados, usados: [...e.usados], intentos: e.intentos, movimientos: movimientos(e, j),
  ganador: e.ganador, noticia: e.noticia, jugada: e.jugada,
});

// ¿Algún rival la puede alcanzar con un dado o con los dos?
function peligro(v, j, p) {
  const n = v.fichas.length, c = casilla(n, j, p);
  if (c === null || segura(c)) return false;
  return v.fichas.some((fs, k) => k !== j && fs.some(q => {
    const d = casilla(n, k, q);
    const dist = d === null ? 0 : (c - d + VUELTA) % VUELTA;
    return dist > 0 && dist <= 12 && q + dist <= 63;
  }));
}

export function jugadaIA(v) {
  if (v.etapa === 'lanzar') return { a: 'lanzar' };
  const j = v.yo, n = v.fichas.length, fichas = v.fichas[j];
  if (v.etapa === 'premio') {
    // La más atrasada.
    const [f] = fichas.map((p, f) => [p, f]).filter(([p]) => enJuego(p)).sort((a, b) => a[0] - b[0]);
    return { a: 'premio', f: f[1] };
  }
  const valor = ({ f, d }) => {
    const desde = fichas[f], a = desde + v.dados[d], c = casilla(n, j, a);
    const come = c !== null && !segura(c) && v.fichas.some((fs, k) => k !== j && fs.some(q => casilla(n, k, q) === c));
    return (come ? 200 : 0) + (a === META ? 150 : 0) + (a > 63 && desde <= 63 ? 60 : 0)
      + (peligro(v, j, desde) && !peligro(v, j, a) ? 50 : 0) - (peligro(v, j, a) ? 40 : 0) + a / 4;
  };
  const [m] = [...v.movimientos].sort((a, b) => valor(b) - valor(a));
  return { a: 'mover', f: m.f, d: m.d };
}

// Para jugar entre celulares.
export const parques = { minimo: 2, maximo: 4, nuevo, aplicar, vista };
