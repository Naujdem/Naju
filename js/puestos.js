// Lo común de los juegos de 2 a 4 puestos en un celular: cuántos juegan y quién es cada puesto.
import * as D from './datos.js';

const EXTRA = [{ nombre: 'Jugador 3', color: '#ffe14d' }, { nombre: 'Jugador 4', color: '#6dff8b' }];

export function selector(ultimo, nota = 'Pongan el celular en la mesa.') {
  const opcion = (clave, valor) => `<button data-r="${clave}" data-v="${valor}" aria-pressed="${ultimo[clave] === valor}">${valor}</button>`;
  const ia = ultimo.puestos - ultimo.personas;
  return `<h3>¿Cuántos puestos?</h3>
    <div class="fila">${[2, 3, 4].map(n => opcion('puestos', n)).join('')}</div>
    <h3>¿Cuántas personas?</h3>
    <div class="fila">${Array.from({ length: ultimo.puestos }, (_, i) => opcion('personas', i + 1)).join('')}</div>
    <p class="nota">${ia ? `La IA ocupa ${ia === 1 ? 'un puesto' : `${ia} puestos`}. ` : ''}${nota}</p>
    <button class="principal" data-r="jugar">¡A jugar!</button>`;
}

export function elegirPuesto(ultimo, clave, valor) {
  ultimo[clave] = Number(valor);
  ultimo.personas = Math.min(ultimo.personas, ultimo.puestos);
}

// Los puestos 0 y 1 son la pareja; después de las personas viene la IA.
export function quienes(estado, { puestos, personas }) {
  const pareja = estado.pareja.map(id => D.perfil(estado, id));
  return Array.from({ length: puestos }, (_, j) => (j >= personas
    ? { nombre: puestos - personas > 1 ? `IA ${j - personas + 1}` : 'IA', color: '#b9aedd', ia: true }
    : j < 2 ? pareja[j] : EXTRA[j - 2]));
}

// El marcador de pareja solo cambia si jugaron los dos y no ganó nadie más.
export function anotar(app, juego, personas, ganador) {
  if (personas >= 2) { if (ganador === null || ganador < 2) app.alTerminarPareja(juego, ganador); }
  else app.alTerminarIA(juego, ganador === null ? null : ganador === 0, Math.random().toString(36).slice(2));
}
