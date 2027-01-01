import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/reflejos-logica.js';

const medio = () => .5;

test('tocar antes resta uno y saca de la ronda', () => {
  const e = L.nuevo(2, 2, 0, medio);
  assert.equal(L.tocar(e, 0), 'antes');
  assert.equal(L.tocar(e, 0), null);
  assert.equal(L.avanzar(e, e.sale), 'ya');
  assert.equal(L.tocar(e, 0), null);
  assert.equal(L.tocar(e, 1), 'punto');
  assert.equal(L.tocar(e, 1), null);
  assert.deepEqual(e.puntos, [-1, 1]);
});

test('si todos se adelantan se repite la ronda', () => {
  const e = L.nuevo(2, 2, 0, medio);
  L.tocar(e, 0); L.tocar(e, 1);
  assert.equal(L.avanzar(e, 10, medio), 'otra');
  assert.deepEqual(e.fuera, [false, false]);
});

test('la IA toca después de su reacción y alguien llega a la meta', () => {
  for (const n of [2, 3, 4]) {
    const e = L.nuevo(n, 1, 0);
    let t = 0;
    for (let k = 0; k < 200 && e.fase !== 'fin'; k++) {
      t = e.sale;
      assert.equal(L.avanzar(e, t), 'ya');
      assert.equal(L.avanzar(e, t + 100), null);
      assert.ok(['punto', 'fin'].includes(L.avanzar(e, t + 1000)));
      L.siguiente(e, t + 2000);
    }
    assert.equal(e.puntos[e.ganador], L.META);
    assert.equal(e.puntos[0], 0);
  }
});
