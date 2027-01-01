import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/domino-logica.js';

const total = e => e.pozo.length + e.cadena.length + e.manos.flat().length;

test('abre el doble más alto y hay que abrir con él', () => {
  const e = M.nuevo(4);
  const alta = e.manos[e.turno].find(f => f.n === e.obligada);
  assert.ok(alta);
  const otra = e.manos[e.turno].find(f => f !== alta);
  assert.ok(!M.aplicar(e, e.turno, { a: 'tirar', n: otra.n, lado: 'der' }));
  assert.ok(M.aplicar(e, e.turno, { a: 'tirar', n: alta.n, lado: 'der' }));
});

test('las fichas se voltean para casar y no se roba si hay jugada', () => {
  const e = M.nuevo(2, 0);
  e.manos = [[{ n: 1, a: 2, b: 5 }, { n: 2, a: 1, b: 6 }, { n: 3, a: 0, b: 0 }], [{ n: 4, a: 3, b: 3 }]];
  e.cadena = [{ n: 0, a: 5, b: 6 }];
  assert.ok(!M.aplicar(e, 0, { a: 'robar' }));
  assert.ok(!M.aplicar(e, 0, { a: 'tirar', n: 1, lado: 'der' }));
  assert.ok(M.aplicar(e, 0, { a: 'tirar', n: 1, lado: 'izq' }));
  assert.deepEqual(M.puntas(e.cadena), [2, 6]);
});

test('la IA termina de 2 a 4 sin perder fichas y la cadena siempre casa', () => {
  let trancadas = 0;
  for (let k = 0; k < 600; k++) {
    const e = M.nuevo(2 + (k % 3));
    for (let i = 0; i < 300 && e.fase === 'jugar'; i++) {
      assert.ok(M.aplicar(e, e.turno, M.jugadaIA(M.vista(e, e.turno))));
      assert.equal(total(e), 28);
    }
    assert.equal(e.fase, 'fin');
    e.cadena.forEach((f, i) => i && assert.equal(e.cadena[i - 1].b, f.a));
    if (e.trancado) trancadas++;
    assert.ok(M.aplicar(e, 0, { a: 'revancha' }));
  }
  assert.ok(trancadas > 0 && trancadas < 400);
});
