// Física e IA del hockey de aire, sin nada de pantalla. El lado 0 juega abajo y el 1 arriba.
export const W = 360, H = 640, DISCO = 18, MAZO = 30, ARCO = 150, META = 7;
const TOPE = 1100; // velocidad máxima del disco (px/s)
export const NIVELES = {
  facil: { nombre: 'Fácil', paso: 230, golpe: 320, error: 55 },
  normal: { nombre: 'Normal', paso: 380, golpe: 560, error: 28 },
  dificil: { nombre: 'Difícil', paso: 620, golpe: 900, error: 8 },
};

const entre = (v, min, max) => Math.max(min, Math.min(max, v));
// Cada mazo se queda en su mitad.
export const limitar = (lado, x, y) => ({
  x: entre(x, MAZO, W - MAZO),
  y: lado ? entre(y, MAZO, H / 2 - MAZO) : entre(y, H / 2 + MAZO, H - MAZO),
});

export function nueva() {
  return {
    disco: { x: W / 2, y: H / 2 + 90, vx: 0, vy: 0 },
    mazos: [{ x: W / 2, y: H - 90 }, { x: W / 2, y: 90 }],
    goles: [0, 0], espera: 0, ganador: null,
  };
}

// Aparta el disco de un punto (mazo o poste) y lo hace rebotar contra él.
function rebotar(d, x, y, radio, vx = 0, vy = 0) {
  let dx = d.x - x, dy = d.y - y;
  const min = radio + DISCO, dist = Math.hypot(dx, dy);
  if (dist >= min) return false;
  if (!dist) { dx = 0; dy = d.y < H / 2 ? 1 : -1; } else { dx /= dist; dy /= dist; }
  d.x = x + dx * min;
  d.y = y + dy * min;
  const choque = (d.vx - vx) * dx + (d.vy - vy) * dy;
  if (choque >= 0) return false;
  d.vx -= 1.85 * choque * dx;
  d.vy -= 1.85 * choque * dy;
  return true;
}

function paredes(d) {
  let toco = false;
  if (d.x < DISCO) { d.x = DISCO; d.vx = Math.abs(d.vx) * .9; toco = true; }
  if (d.x > W - DISCO) { d.x = W - DISCO; d.vx = -Math.abs(d.vx) * .9; toco = true; }
  if (Math.abs(d.x - W / 2) >= ARCO / 2) { // fuera del arco también hay pared arriba y abajo
    if (d.y < DISCO) { d.y = DISCO; d.vy = Math.abs(d.vy) * .9; toco = true; }
    if (d.y > H - DISCO) { d.y = H - DISCO; d.vy = -Math.abs(d.vy) * .9; toco = true; }
  }
  return toco;
}

// Avanza `dt` segundos llevando los mazos hacia `destinos`. Devuelve lo que pasó, para los sonidos.
export function avanzar(e, dt, destinos) {
  const sucesos = new Set();
  if (e.ganador !== null) return sucesos;
  const pasos = Math.max(1, Math.ceil(dt / .004));
  const h = dt / pasos;
  // El recorrido del mazo se reparte entre los pasos para que no atraviese el disco.
  const mueve = e.mazos.map((m, i) => {
    const fin = limitar(i, destinos[i].x, destinos[i].y);
    return { dx: (fin.x - m.x) / pasos, dy: (fin.y - m.y) / pasos };
  });
  const d = e.disco;
  for (let p = 0; p < pasos; p++) {
    e.mazos.forEach((m, i) => { m.x += mueve[i].dx; m.y += mueve[i].dy; });
    if (e.espera > 0) { e.espera -= h; continue; }
    d.x += d.vx * h;
    d.y += d.vy * h;
    const freno = 1 - .35 * h;
    d.vx *= freno; d.vy *= freno;
    e.mazos.forEach((m, i) => {
      if (rebotar(d, m.x, m.y, MAZO, mueve[i].dx / h, mueve[i].dy / h)) sucesos.add('golpe');
    });
    for (const x of [W / 2 - ARCO / 2, W / 2 + ARCO / 2])
      for (const y of [0, H]) if (rebotar(d, x, y, 0)) sucesos.add('pared');
    if (paredes(d)) {
      sucesos.add('pared');
      // Disco atrapado contra la pared: cede el mazo, no el disco.
      for (const m of e.mazos) {
        const dx = m.x - d.x, dy = m.y - d.y, dist = Math.hypot(dx, dy);
        if (dist && dist < MAZO + DISCO) { m.x = d.x + dx / dist * (MAZO + DISCO); m.y = d.y + dy / dist * (MAZO + DISCO); }
      }
    }
    const v = Math.hypot(d.vx, d.vy);
    if (v > TOPE) { d.vx *= TOPE / v; d.vy *= TOPE / v; }
    const anota = d.y < -DISCO ? 0 : d.y > H + DISCO ? 1 : null;
    if (anota !== null) {
      e.goles[anota]++;
      sucesos.add('gol');
      if (e.goles[anota] >= META) { e.ganador = anota; d.x = W / 2; d.y = H / 2; d.vx = d.vy = 0; break; }
      // Saca quien recibió el gol.
      Object.assign(d, { x: W / 2, y: H / 2 + (anota ? 90 : -90), vx: 0, vy: 0 });
      e.espera = 1;
    }
  }
  return sucesos;
}

// A dónde quiere ir la IA (lado 1, arriba) en este cuadro.
export function ia(e, dt, nivel, azar = Math.random) {
  const { paso, golpe, error } = NIVELES[nivel];
  const d = e.disco, m = e.mazos[1];
  e.desvio ??= 0;
  if (azar() < dt * 2) e.desvio = (azar() * 2 - 1) * error;
  let x = W / 2 + (d.x - W / 2) * .6 + e.desvio, y = 80, rapidez = paso;
  const alcance = d.y < H / 2 + DISCO && e.espera <= 0;
  if (alcance && d.vy < paso * .8) {
    if (m.y < d.y - DISCO) { x = d.x + e.desvio; y = d.y + MAZO; rapidez = golpe; } // detrás del disco: pega
    else { x = d.x + (d.x < W / 2 ? 1 : -1) * (MAZO + DISCO + 8); y = d.y - MAZO - DISCO; } // rodea para no meterse gol
  }
  const dx = x - m.x, dy = y - m.y, dist = Math.hypot(dx, dy), tope = rapidez * dt;
  return dist <= tope ? { x, y } : { x: m.x + dx / dist * tope, y: m.y + dy / dist * tope };
}
