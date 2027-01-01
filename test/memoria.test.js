import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/memoria-logica.js';
import { avatar } from '../js/arte.js';

const pareja = (e, c) => e.cartas.findIndex((f, k) => k !== c && f === e.cartas[c]);

test('cada ficha tiene su dibujo', () => {
  for (const f of Object.keys(M.FICHAS)) if (f !== 'rana') assert.notEqual(avatar(f), avatar('rana'), f);
});

test('acertar repite turno; fallar lo pasa y las cartas tapadas no viajan', () => {
  const e = M.nuevo(3, 0);
  M.aplicar(e, 0, { a: 'voltear', c: 0 });
  assert.ok(!M.aplicar(e, 0, { a: 'voltear', c: 0 }));
  M.aplicar(e, 0, { a: 'voltear', c: pareja(e, 0) });
  assert.deepEqual([e.turno, e.puntos[0]], [0, 1]);
  const libres = e.cartas.map((_, c) => c).filter(c => e.duenos[c] === null);
  const otra = libres.find(c => e.cartas[c] !== e.cartas[libres[0]]);
  M.aplicar(e, 0, { a: 'voltear', c: libres[0] });
  M.aplicar(e, 0, { a: 'voltear', c: otra });
  assert.equal(e.turno, 1);
  assert.equal(M.vista(e, 2).cartas.filter(Boolean).length, 4);
});

test('la IA termina partidas de 2 a 4 jugadores', () => {
  for (const n of [2, 3, 4]) {
    const e = M.nuevo(n);
    for (let k = 0; k < 2000 && e.fase === 'jugar'; k++) assert.ok(M.aplicar(e, e.turno, { a: 'voltear', c: M.jugadaIA(e) }));
    assert.equal(e.fase, 'fin');
    assert.equal(e.puntos.reduce((a, b) => a + b), 10);
  }
});
