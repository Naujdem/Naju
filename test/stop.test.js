import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/stop-logica.js';

const cinco = l => S.CATEGORIAS.map((_, i) => `${l}aa${i}`);

test('para decir Stop hay que llenar las cinco y las demás no se ven antes', () => {
  const e = S.nuevo(2, false, () => 0); // letra A
  assert.ok(!S.aplicar(e, 0, { a: 'stop', palabras: ['Ana', '', '', '', ''] }));
  assert.ok(!S.aplicar(e, 0, { a: 'enviar', palabras: [] }));
  assert.ok(S.aplicar(e, 0, { a: 'stop', palabras: cinco('A') }));
  assert.equal(e.fase, 'cerrando');
  assert.equal(S.vista(e, 1).palabras, null);
  S.aplicar(e, 1, { a: 'enviar', palabras: ['ÁAA0', 'Araña', 'Zapote', '', 'a'] });
  assert.equal(e.fase, 'revisar');
  // Repetida (sin importar tildes), única, mala letra, vacía y muy corta.
  assert.deepEqual(S.puntos(e)[1], [50, 100, 0, 0, 0]);
  assert.equal(S.puntos(e)[0][0], 50);
});

test('anular una palabra ajena y pasar las cinco rondas sin repetir letra', () => {
  const e = S.nuevo(3, false);
  for (let r = 1; r <= S.RONDAS; r++) {
    S.aplicar(e, 0, { a: 'stop', palabras: cinco(e.letra) });
    S.aplicar(e, 1, { a: 'seguir' });
    assert.equal(e.fase, 'cerrando', 'quien no ha enviado no puede cortar');
    S.aplicar(e, 0, { a: 'seguir' });
    assert.ok(!S.aplicar(e, 0, { a: 'anular', de: 0, i: 0 }));
    assert.ok(S.aplicar(e, 1, { a: 'anular', de: 0, i: 0 }));
    assert.ok(S.aplicar(e, 2, { a: 'siguiente', numero: r }));
    assert.ok(!S.aplicar(e, 0, { a: 'siguiente', numero: r }));
  }
  assert.deepEqual([e.fase, e.ganador, e.totales[0]], ['fin', 0, 2000]);
  assert.equal(new Set(e.usadas).size, S.RONDAS);
});
