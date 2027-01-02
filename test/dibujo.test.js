import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/dibujo-logica.js';

test('solo quien dibuja ve la palabra y puede rayar', () => {
  const e = B.nuevo(3, false, Math.random, 0);
  assert.equal(B.vista(e, 1).opciones, null);
  assert.ok(!B.aplicar(e, 1, { a: 'elegir', i: 0 }));
  assert.ok(B.aplicar(e, 0, { a: 'elegir', i: 0 }, Math.random, 0));
  assert.equal(B.vista(e, 1).palabra, null);
  assert.equal(B.vista(e, 0).palabra, e.palabra);
  assert.ok(!B.aplicar(e, 1, { a: 'trazo', i: 1, c: 0, p: [1, 1] }));
  assert.ok(!B.aplicar(e, 0, { a: 'trazo', i: 1, c: 0, p: [1, 2000] }));
  B.aplicar(e, 0, { a: 'trazo', i: 1, c: 0, p: [1, 1] });
  B.aplicar(e, 0, { a: 'trazo', i: 1, c: 0, p: [2, 2] });
  assert.deepEqual(e.trazos, [{ i: 1, c: 0, p: [1, 1, 2, 2] }]);
});

test('acertar suma a ambos, sin importar tildes, y cierra cuando todos aciertan', () => {
  const e = B.nuevo(3, false, Math.random, 0);
  B.aplicar(e, 0, { a: 'elegir', i: 0 }, Math.random, 0);
  B.aplicar(e, 1, { a: 'adivinar', texto: 'nada que ver' });
  assert.equal(e.intentos.length, 1);
  B.aplicar(e, 1, { a: 'adivinar', texto: `La ${e.palabra.toUpperCase()}` }, Math.random, 10000);
  assert.deepEqual([e.fase, e.totales], ['dibujar', [90, 180, 0]]);
  assert.ok(!B.aplicar(e, 2, { a: 'tiempo' }, Math.random, 30000));
  B.aplicar(e, 2, { a: 'adivinar', texto: e.palabra }, Math.random, 20000);
  assert.equal(e.fase, 'ronda');
});

test('en un celular cada quien dibuja dos veces sin repetir palabra', () => {
  const e = B.nuevo(2, true);
  for (let r = 1; r <= 4; r++) {
    B.aplicar(e, e.turno, { a: 'elegir', i: 0 });
    assert.ok(B.aplicar(e, e.turno, { a: 'tiempo' }));
    if (r < 4) assert.ok(B.aplicar(e, 0, { a: 'siguiente', numero: r }));
  }
  assert.deepEqual([e.fase, e.ganador, new Set(e.usadas).size], ['fin', null, 4]);
  assert.equal(new Set(B.PALABRAS).size, B.PALABRAS.length);
});
