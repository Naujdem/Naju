import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/tejo-logica.js';

const fijo = () => 0; // sin desvío
const a = p => ({ a: 'lanzar', x: p.x, y: p.y });

test('mecha, embocinada y mano', () => {
  const e = T.nuevo(2, 0);
  T.aplicar(e, 0, a(T.MECHAS[0]), fijo);
  assert.equal(e.totales[0], 3);
  assert.equal(e.vivas[0], false);
  T.aplicar(e, 1, a(T.BOCIN), fijo);
  assert.equal(e.totales[1], 6);
  T.aplicar(e, 0, a({ x: 200, y: 400 }), fijo);
  T.aplicar(e, 1, a({ x: 200, y: 400 }), fijo);
  assert.deepEqual([e.fase, e.totales], ['entre', [3, 6]]);
  assert.ok(T.aplicar(e, 0, { a: 'siguiente', ronda: 1 }));
  assert.deepEqual([e.turno, e.tejos.length], [1, 0]);
  for (let k = 0; k < 4; k++) T.aplicar(e, e.turno, a({ x: 200, y: 300 + k * 20 }), fijo);
  assert.deepEqual(e.totales, [3, 7]);
});

test('moñona: mecha y bocín a la vez', () => {
  const e = T.nuevo(2, 0);
  T.aplicar(e, 0, a({ x: T.BOCIN.x, y: T.BOCIN.y - 12 }), fijo);
  assert.equal(e.totales[0], 9);
});

test('la IA termina partidas de 2 a 4', () => {
  let manos = 0;
  for (let k = 0; k < 150; k++) {
    const e = T.nuevo(2 + (k % 3));
    for (let i = 0; i < 2000 && e.fase !== 'fin'; i++) assert.ok(T.aplicar(e, e.turno, T.jugadaIA(T.vista(e, e.turno))));
    assert.equal(e.fase, 'fin');
    assert.ok(e.totales[e.ganador] >= T.META);
    manos += e.ronda;
  }
  console.log(`manos por partida: ${(manos / 150).toFixed(1)}`);
});
