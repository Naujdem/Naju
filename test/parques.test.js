import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/parques-logica.js';
import { RECORRIDO, lugar } from '../js/parques.js';

const dados = (...v) => { let i = 0; return () => (v[i++] - 1) / 6 + .01; };

test('el tablero tiene 68 casillas distintas y cada cielo sale de su punta', () => {
  assert.equal(new Set(RECORRIDO.map(String)).size, 68);
  for (let j = 0; j < 4; j++) {
    assert.deepEqual(lugar(4, j, 63, 0), RECORRIDO[(j * 17 + 68) % 68]);
    assert.equal(P.casilla(4, j, 0), j * 17 + 5);
  }
});

test('sin pares hay tres intentos y con pares salen todas', () => {
  const e = P.nuevo(2, 0);
  for (let i = 0; i < 3; i++) assert.ok(P.aplicar(e, 0, { a: 'lanzar' }, dados(1, 2)));
  assert.equal(e.turno, 1);
  P.aplicar(e, 1, { a: 'lanzar' }, dados(4, 4));
  assert.deepEqual([e.fichas[1], e.turno, e.etapa], [[0, 0, 0, 0], 1, 'lanzar']);
});

test('come fuera de seguro, respeta el seguro y corona con número justo', () => {
  const e = P.nuevo(2, 0);
  // La casilla del jugador 1 a la que llega el 0 con 3: se calcula desde su salida.
  const en = c => (c - P.casilla(2, 1, 0) + 68) % 68;
  e.fichas[0] = [1, 70, -1, -1];
  e.fichas[1] = [en(P.casilla(2, 0, 4)), en(P.casilla(2, 0, 8)), -1, -1];
  assert.ok(P.segura(P.casilla(2, 0, 8)));
  P.aplicar(e, 0, { a: 'lanzar' }, dados(3, 4));
  assert.ok(!P.aplicar(e, 0, { a: 'mover', f: 1, d: 0 }), 'se pasa de la meta');
  P.aplicar(e, 0, { a: 'mover', f: 0, d: 0 });
  assert.equal(e.fichas[1][0], P.CARCEL);
  P.aplicar(e, 0, { a: 'mover', f: 0, d: 1 });
  assert.equal(e.fichas[1][1] >= 0, true);
});

test('tres pares seguidos coronan una ficha', () => {
  const e = P.nuevo(2, 0);
  P.aplicar(e, 0, { a: 'lanzar' }, dados(2, 2));
  P.aplicar(e, 0, { a: 'lanzar' }, dados(1, 1));
  P.aplicar(e, 0, { a: 'mover', f: 0, d: 0 });
  P.aplicar(e, 0, { a: 'mover', f: 0, d: 1 });
  P.aplicar(e, 0, { a: 'lanzar' }, dados(5, 5));
  assert.equal(e.etapa, 'premio');
  assert.ok(P.aplicar(e, 0, { a: 'premio', f: 0 }));
  assert.deepEqual([e.fichas[0][0], e.turno], [P.META, 1]);
});

test('la IA termina partidas de 2 a 4', () => {
  let turnos = 0;
  for (let k = 0; k < 150; k++) {
    const e = P.nuevo(2 + (k % 3));
    let i = 0;
    for (; i < 6000 && e.fase === 'jugar'; i++) assert.ok(P.aplicar(e, e.turno, P.jugadaIA(P.vista(e, e.turno))));
    assert.equal(e.fase, 'fin', `sin terminar: ${JSON.stringify(e.fichas)}`);
    turnos += i;
  }
  console.log(`acciones por partida: ${Math.round(turnos / 150)}`);
});
