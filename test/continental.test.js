import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/continental-logica.js';

let id = 0;
const c = (v, p = 0) => ({ n: id++, v, p: v ? p : null });
const total = e => e.mazo.length + e.descarte.length + e.manos.flat().length + e.mesa.flatMap(g => g.cartas).length;

test('tríos de cualquier palo y escaleras de cuatro sin comodines juntos', () => {
  assert.equal(C.juego([c(7), c(7), c(7, 2)]).tipo, 'trio');
  assert.equal(C.juego([c(7), c(0), c(0)]).tipo, 'trio');
  assert.equal(C.juego([c(4), c(5), c(6)]), null);
  assert.equal(C.juego([c(4), c(0), c(6), c(0)]).tipo, 'escalera');
  assert.equal(C.juego([c(4), c(0), c(0), c(7)]), null);
  assert.deepEqual(C.juego([c(11), c(12), c(13), c(1)]).rangos, [11, 12, 13, 14]);
  assert.equal(C.juego([c(13), c(1), c(2), c(3)]), null);
});

test('encuentra la bajada de la ronda y dice cuánto falta', () => {
  const mano = [c(9), c(9, 1), c(9, 2), c(3, 3), c(4, 3), c(5, 3), c(6, 3), c(2)];
  const juegos = C.mejorBajada(mano, 1);
  assert.equal(juegos.length, 2);
  assert.equal(new Set(juegos.flat()).size, 7);
  assert.equal(C.mejorBajada(mano, 2), null);
  assert.equal(C.faltan(mano, 1), 0);
  assert.equal(C.faltan(mano.slice(1), 1), 1);
});

test('hay que bajar justo lo que pide la ronda', () => {
  const e = C.nuevo(2, 0);
  const a = [c(9), c(9, 1), c(9, 2)], b = [c(5), c(5, 1), c(5, 2)];
  e.manos[0] = [...a, ...b, c(2)];
  C.aplicar(e, 0, { a: 'robar', de: 'mazo' });
  assert.ok(!C.aplicar(e, 0, { a: 'bajar', juegos: [a.map(x => x.n)] }));
  assert.ok(C.aplicar(e, 0, { a: 'bajar', juegos: [a.map(x => x.n), b.map(x => x.n)] }));
});

test('la IA termina las siete rondas de 2 a 4 sin perder cartas', () => {
  let bajadas = 0, cerradas = 0;
  for (const n of [2, 3, 4]) {
    for (let k = 0; k < 2; k++) {
      const e = C.nuevo(n);
      for (let i = 0; i < 20000 && e.fase !== 'fin'; i++) {
        const a = C.jugadaIA(C.vista(e, e.turno));
        assert.ok(C.aplicar(e, e.turno, a), `${e.fase} ${JSON.stringify(a)}`);
        assert.equal(total(e), 108);
        if (a.a === 'bajar') bajadas++;
        if (e.fase !== 'jugar' && e.manos.some(m => !m.length)) cerradas++;
      }
      assert.equal(e.fase, 'fin');
      assert.equal(e.ronda, 6);
    }
  }
  console.log(`bajadas ${bajadas}, rondas cerradas ${cerradas} de 42`);
});
