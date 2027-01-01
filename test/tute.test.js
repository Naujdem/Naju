import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/tute-logica.js';

const c = (v, p = 0) => ({ n: p * 13 + v, p, v });
const ids = l => l.map(x => x.n);
const puntosDe = e => e.puntos.reduce((a, b) => a + b);

test('el tres gana al rey y el triunfo gana a todo', () => {
  assert.equal(T.gana([{ j: 0, c: c(12) }, { j: 1, c: c(3) }], 1).j, 1);
  assert.equal(T.gana([{ j: 0, c: c(1) }, { j: 1, c: c(2, 1) }], 1).j, 1);
  assert.equal(T.gana([{ j: 0, c: c(2) }, { j: 1, c: c(1, 2) }], 1).j, 0);
});

test('sin mazo hay que asistir, montar y fallar', () => {
  const mano = [c(3), c(4), c(7, 1), c(2, 2)];
  const baza = [{ j: 0, c: c(12) }];
  assert.deepEqual(ids(T.legales(mano, baza, 1, false)), ids([c(3)]));
  assert.equal(T.legales(mano, baza, 1, true).length, 4);
  assert.deepEqual(ids(T.legales(mano, [{ j: 0, c: c(5, 3) }], 1, false)), ids([c(7, 1)]));
  // Ya fallada, basta con asistir.
  assert.equal(T.legales(mano, [...baza, { j: 1, c: c(2, 1) }], 1, false).length, 2);
});

test('las cuarenta van antes que las veinte', () => {
  const mano = [c(11), c(12), c(11, 1), c(12, 1)];
  assert.deepEqual(T.cantables(mano, 1, []), [1]);
  assert.deepEqual(T.cantables(mano, 1, [1]), [0]);
  assert.ok(T.hayTute([0, 1, 2, 3].map(p => c(12, p))));
});

test('la IA termina de 2 a 4 y se reparten los 130 puntos más los cantes', () => {
  for (let k = 0; k < 300; k++) {
    const e = T.nuevo(2 + (k % 3));
    let cantes = 0, tute = false;
    for (let i = 0; i < 300 && e.fase === 'jugar'; i++) {
      const a = T.jugadaIA(T.vista(e, e.turno));
      assert.ok(T.aplicar(e, e.turno, a), JSON.stringify(a));
      if (a.a === 'cantar') cantes += e.noticia.vale;
      if (a.a === 'tute') tute = true;
    }
    assert.equal(e.fase, 'fin');
    if (!tute) assert.equal(puntosDe(e), 130 + cantes);
  }
});
