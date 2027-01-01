import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/espantada-logica.js';

const total = e => e.mazo.length + e.descarte.length + e.manos.flat().length;
// Arma una mesa a mano: cima "5 de Maíz" y las manos que se pidan.
const mesa = (...manos) => {
  const e = E.nuevo(manos.length, 0);
  let n = 500;
  e.manos = manos.map(m => m.map(([c, v]) => ({ n: n++, c, v })));
  e.descarte = [{ n: 999, c: 0, v: '5' }];
  e.color = 0;
  return e;
};
const tirar = (e, j, i, extra) => E.aplicar(e, j, { a: 'tirar', n: e.manos[j][i].n, ...extra });

test('reparte 7 de 108 y empieza con un número', () => {
  const e = E.nuevo(4);
  assert.equal(total(e), 108);
  assert.ok(e.manos.every(m => m.length === 7));
  assert.equal(e.descarte[0].v.length, 1);
});

test('solo entran color, figura o comodín', () => {
  const e = mesa([[1, '3'], [1, '5'], [0, '9']], [[2, '1']]);
  assert.ok(!tirar(e, 0, 0));
  assert.ok(!tirar(e, 1, 0), 'no es su turno');
  assert.ok(tirar(e, 0, 1, { aviso: true }));
  assert.deepEqual([e.color, e.turno], [1, 1]);
});

test('Mohán hace robar dos y pierde el turno; de a dos, girar salta', () => {
  const e = mesa([[0, 'mas2'], [0, 'gira'], [0, '1'], [0, '2']], [[2, '1']]);
  tirar(e, 0, 0);
  assert.deepEqual([e.manos[1].length, e.turno], [3, 0]);
  tirar(e, 0, 0);
  assert.equal(e.turno, 0);
});

test('el comodín pide color y no avisar cuesta dos cartas', () => {
  const e = mesa([[null, 'color'], [2, '1']], [[2, '4']]);
  assert.ok(!tirar(e, 0, 0));
  assert.ok(tirar(e, 0, 0, { color: 3 }));
  assert.deepEqual([e.color, e.manos[0].length, e.noticia.olvido], [3, 3, true]);
});

test('de los demás solo se sabe cuántas cartas tienen', () => {
  const e = E.nuevo(3, 0);
  assert.equal(E.vista(e, 1).mano.length, 7);
  assert.equal(E.vista(e, -1).mano.length, 0);
  assert.ok(!('manos' in E.vista(e, 1)));
});

test('la IA termina partidas de 2 a 4 sin perder cartas', () => {
  for (let k = 0; k < 200; k++) {
    const e = E.nuevo(2 + (k % 3));
    for (let i = 0; i < 3000 && e.fase === 'jugar'; i++) assert.ok(E.aplicar(e, e.turno, E.jugadaIA(E.vista(e, e.turno))));
    assert.equal(e.fase, 'fin');
    assert.equal(total(e), 108);
  }
});
