// Perfiles, marcador de pareja y ajustes. Todo queda guardado en este celular.
export const CLAVE = 'naju';
export const MAX_PERFILES = 8;
export const AVATARES = ['rana', 'tucan', 'arepa', 'capibara', 'mariposa', 'aguacate', 'colibri', 'jaguar'];
export const COLORES = ['#ff4fa3', '#35e0ff', '#ffe14d', '#6dff8b', '#ff8a3d', '#b48cff'];

export const inicial = () => ({
  perfiles: [
    { id: 'p1', nombre: 'Jugador 1', avatar: 'rana', color: COLORES[0] },
    { id: 'p2', nombre: 'Jugador 2', avatar: 'tucan', color: COLORES[1] },
  ],
  pareja: ['p1', 'p2'],
  resultados: [],
  ajustes: { sonido: true, vibrar: true, animaciones: true },
});

export function cargar(almacen) {
  try {
    const g = JSON.parse(almacen.getItem(CLAVE));
    if (!g || !Array.isArray(g.perfiles) || g.perfiles.length < 2) return inicial();
    const base = inicial();
    return { ...base, ...g, ajustes: { ...base.ajustes, ...g.ajustes } };
  } catch { return inicial(); }
}
export function guardar(almacen, estado) {
  try { almacen.setItem(CLAVE, JSON.stringify(estado)); } catch {}
}

export const perfil = (e, id) => e.perfiles.find(p => p.id === id);
const limpiar = nombre => String(nombre ?? '').trim().slice(0, 12);

// Crea el perfil (sin id) o cambia el que ya existe. Devuelve false si no se pudo.
export function guardarPerfil(e, { id, nombre, avatar, color }) {
  nombre = limpiar(nombre);
  if (!nombre || !AVATARES.includes(avatar) || !COLORES.includes(color)) return false;
  if (id) {
    const p = perfil(e, id);
    if (!p) return false;
    Object.assign(p, { nombre, avatar, color });
  } else {
    if (e.perfiles.length >= MAX_PERFILES) return false;
    const n = Math.max(0, ...e.perfiles.map(p => Number(p.id.slice(1)))) + 1;
    e.perfiles.push({ id: 'p' + n, nombre, avatar, color });
  }
  return true;
}

// Los de la pareja no se pueden borrar: primero hay que cambiar la pareja.
export function borrarPerfil(e, id) {
  if (e.pareja.includes(id) || !perfil(e, id)) return false;
  e.perfiles = e.perfiles.filter(p => p.id !== id);
  e.resultados = e.resultados.filter(r => !r.jugadores.includes(id));
  return true;
}

// Pone a alguien en un lado (0 o 1) de la pareja; si ya estaba en el otro, se cambian.
export function ponerEnPareja(e, lado, id) {
  if (!perfil(e, id)) return;
  const otro = 1 - lado;
  if (e.pareja[otro] === id) e.pareja[otro] = e.pareja[lado];
  e.pareja[lado] = id;
}

// Lo usan los juegos al terminar. `ganador` es null si hubo empate.
export function registrar(e, { juego, jugadores, ganador = null }, fecha = Date.now()) {
  e.resultados.push({ juego, jugadores: [...jugadores], ganador, fecha });
}
export const deshacer = e => e.resultados.pop();

// Cuenta solo las partidas en que jugaron los dos. Si gana un tercero o la IA, no suma.
export function marcador(e, [a, b] = e.pareja) {
  const m = { a: 0, b: 0, empates: 0, porJuego: {} };
  for (const r of e.resultados) {
    if (!r.jugadores.includes(a) || !r.jugadores.includes(b)) continue;
    const lado = r.ganador === a ? 'a' : r.ganador === b ? 'b' : r.ganador === null ? 'empates' : null;
    if (!lado) continue;
    m[lado]++;
    (m.porJuego[r.juego] ??= { a: 0, b: 0, empates: 0 })[lado]++;
  }
  return m;
}
