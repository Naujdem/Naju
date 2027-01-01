import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/cuatro-logica.js';
import * as D from '../js/datos.js';

const jugar = (e, cols) => cols.forEach(col => assert.ok(C.aplicar(e, e.turno, { a: 'soltar', col })));

test('gana en horizontal, vertical y diagonal', () => {
  for (const cols of [[0, 0, 1, 1, 2, 2, 3], [0, 1, 0, 1, 0, 1, 0], [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]]) {
    const e = C.nuevo(0);
    jugar(e, cols);
    assert.deepEqual([e.fase, e.ganador], ['fin', 0]);
  }
});

test('no deja jugar fuera de turno ni en columna llena', () => {
  const e = C.nuevo(0);
  assert.ok(!C.aplicar(e, 1, { a: 'soltar', col: 0 }));
  jugar(e, [0, 0, 0, 0, 0, 0]);
  assert.ok(!C.aplicar(e, e.turno, { a: 'soltar', col: 0 }));
  assert.ok(!C.aplicar(e, e.turno, { a: 'soltar', col: 7 }));
});

test('la IA gana si puede y tapa si toca', () => {
  const e = C.nuevo(0);
  jugar(e, [0, 6, 1, 6, 2]);
  assert.equal(C.jugadaIA(C.vista(e, 1)), 3);
  jugar(e, [3, 5]);
  assert.equal(e.fase, 'jugar');
  const f = C.nuevo(0);
  jugar(f, [0, 1, 0, 1, 0, 2]);
  assert.equal(C.jugadaIA(C.vista(f, 0)), 0);
});

test('un empate entre celulares no cuenta como derrota', () => {
  const e = D.inicial();
  D.agregarAmigo(e, { id: 'otro', nombre: 'Rival', avatar: 'rana', color: D.COLORES[0] });
  D.anotarRemoto(e, { juego: 'cuatro', partida: 'x', miId: 'p1', amigo: 'otro', gane: null });
  assert.deepEqual([e.amigos.otro.ganadas, e.amigos.otro.perdidas], [0, 0]);
});
