// Reglas de Stop (2 a 4 jugadores), sin pantalla.
export const CATEGORIAS = ['Nombre', 'Animal', 'Fruta', 'Ciudad', 'Cosa'];
export const LETRAS = 'ABCDEFGHIJLMNOPRSTUV';
export const RONDAS = 5, LARGO = 24;

export const normal = t => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const vale = (palabra, letra) => normal(palabra).length > 1 && normal(palabra).startsWith(letra.toLowerCase());
const limpiar = l => CATEGORIAS.map((_, i) => String(l?.[i] ?? '').trim().slice(0, LARGO));

function ronda(e, azar) {
  const libres = [...LETRAS].filter(l => !e.usadas.includes(l));
  const letra = libres[Math.floor(azar() * libres.length)];
  e.usadas.push(letra);
  return Object.assign(e, {
    fase: 'escribir', letra, paro: null,
    palabras: e.totales.map(() => null), anuladas: e.totales.map(() => CATEGORIAS.map(() => false)),
  });
}

// porTurnos: en un solo celular cada quien escribe cuando le toca y nadie le corta a nadie.
export function nuevo(n = 2, porTurnos = false, azar = Math.random) {
  return ronda({
    id: Math.random().toString(36).slice(2, 10), porTurnos: porTurnos === true, numero: 1,
    totales: Array(n).fill(0), usadas: [], ganador: null, jugada: 0,
  }, azar);
}

// 100 si nadie más la puso, 50 si está repetida, 0 si falta, no empieza por la letra o la anularon.
export function puntos(e) {
  const buena = (j, i) => !e.anuladas[j][i] && vale(e.palabras[j]?.[i], e.letra);
  return e.totales.map((_, j) => CATEGORIAS.map((_, i) => {
    if (!buena(j, i)) return 0;
    const mia = normal(e.palabras[j][i]);
    return e.totales.some((_, k) => k !== j && buena(k, i) && normal(e.palabras[k][i]) === mia) ? 50 : 100;
  }));
}
const suma = l => l.reduce((a, b) => a + b, 0);

export function aplicar(e, j, a, azar = Math.random) {
  const n = e.totales.length;
  const hecho = () => { e.jugada++; return true; };
  const guardar = () => {
    e.palabras[j] = limpiar(a.palabras);
    if (e.palabras.every(Boolean)) e.fase = 'revisar';
    return hecho();
  };
  if (!(j >= 0 && j < n)) return false;

  if (a?.a === 'stop' && e.fase === 'escribir' && !e.porTurnos) {
    // Solo puede decir Stop quien llenó todas.
    if (!limpiar(a.palabras).every(p => vale(p, e.letra))) return false;
    e.paro = j;
    e.fase = 'cerrando';
    return guardar();
  }
  if (a?.a === 'enviar' && !e.palabras[j] && (e.fase === 'cerrando' || (e.porTurnos && e.fase === 'escribir'))) return guardar();
  // Si un celular se quedó sin señal, quien ya envió puede seguir sin él.
  if (a?.a === 'seguir' && e.fase === 'cerrando' && e.palabras[j]) {
    e.palabras = e.palabras.map(p => p ?? limpiar([]));
    e.fase = 'revisar';
    return hecho();
  }
  if (a?.a === 'anular' && e.fase === 'revisar' && e.palabras[a.de]?.[a.i] && (a.de !== j || e.porTurnos)) {
    e.anuladas[a.de][a.i] = !e.anuladas[a.de][a.i];
    return hecho();
  }
  // Lleva el número de ronda para que dos toques seguidos no salten una.
  if (a?.a === 'siguiente' && e.fase === 'revisar' && a.numero === e.numero) {
    puntos(e).forEach((p, k) => (e.totales[k] += suma(p)));
    if (e.numero >= RONDAS) {
      const mejor = Math.max(...e.totales);
      const primeros = e.totales.flatMap((t, k) => (t === mejor ? [k] : []));
      e.fase = 'fin';
      e.ganador = primeros.length === 1 ? primeros[0] : null;
    } else {
      e.numero++;
      ronda(e, azar);
    }
    return hecho();
  }
  if (a?.a === 'revancha' && e.fase === 'fin') {
    Object.assign(e, nuevo(n, e.porTurnos, azar));
    return true;
  }
  return false;
}

// Las palabras de los demás no viajan hasta que todos entregan.
export function vista(e, j) {
  const abiertas = e.fase === 'revisar';
  return {
    id: e.id, fase: e.fase, yo: j, numero: e.numero, letra: e.letra, paro: e.paro, porTurnos: e.porTurnos,
    enviado: e.palabras.map(Boolean), palabras: abiertas ? e.palabras : null,
    anuladas: abiertas ? e.anuladas : null, puntos: abiertas ? puntos(e) : null,
    totales: [...e.totales], ganador: e.ganador, jugada: e.jugada,
  };
}

// Para jugar entre celulares.
export const stop = { minimo: 2, maximo: 4, nuevo, aplicar, vista };
