import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/naipe51-logica.js';

let id = 0;
const c = (v, p = 0) => ({ n: id++, v, p: v ? p : null });
const total = e => e.mazo.length + e.descarte.length + e.manos.flat().length + e.mesa.flatMap(g => g.cartas).length;

test('reconoce iguales y escaleras, con comodín y as arriba o abajo', () => {
  assert.equal(N.juego([c(13, 0), c(13, 1), c(13, 2)]).puntos, 30);
  assert.equal(N.juego([c(13, 0), c(13, 0), c(13, 2)]), null);
  assert.equal(N.juego([c(1), c(2), c(3)]).puntos, 6);
  assert.equal(N.juego([c(12), c(13), c(1)]).puntos, 31);
  assert.equal(N.juego([c(13), c(1), c(2)]), null);
  assert.equal(N.juego([c(9), c(0), c(11)]).puntos, 29);
  assert.equal(N.juego([c(9), c(0), c(0)]), null);
  assert.deepEqual(N.juego([c(0), c(12), c(13)]).rangos, [12, 13, 14]);
});

test('pegar la carta que falta devuelve el comodín', () => {
  const g = N.juego([c(5), c(0), c(7)]);
  const r = N.pegar(g, c(6));
  assert.equal(r.devuelto.v, 0);
  assert.equal(r.juego.cartas.length, 3);
  assert.equal(N.pegar(g, c(8)).devuelto, null);
  assert.equal(N.pegar(g, c(6, 1)), null);
});

test('sugiere la combinación que más suma, usando cada carta una vez', () => {
  const mano = [c(13, 0), c(13, 1), c(13, 2), c(11, 0), c(12, 0), c(3, 1), c(9, 2)];
  assert.equal(N.mejorBajada(mano).puntos, 30); // con un solo K de picas no salen los dos juegos
  const m = N.mejorBajada([...mano, c(13, 0)]);
  assert.equal(m.puntos, 60);
  assert.equal(new Set(m.juegos.flat()).size, m.juegos.flat().length);
});

test('para bajarse hacen falta 51 y sin bajarse no se pega', () => {
  const e = N.nuevo(2, 0);
  const a = [c(2, 0), c(2, 1), c(2, 2)], b = [c(13, 0), c(13, 1), c(13, 2)], d = [c(12, 0), c(12, 1), c(12, 2)];
  e.manos[0] = [...a, ...b, ...d, c(4)];
  assert.ok(!N.aplicar(e, 0, { a: 'botar', n: a[0].n }), 'primero se roba');
  assert.ok(N.aplicar(e, 0, { a: 'robar', de: 'mazo' }));
  assert.ok(!N.aplicar(e, 0, { a: 'bajar', juegos: [a.map(x => x.n), b.map(x => x.n)] }));
  assert.ok(N.aplicar(e, 0, { a: 'bajar', juegos: [b.map(x => x.n), d.map(x => x.n)] }));
  assert.ok(e.bajado[0]);
});

test('la IA termina partidas de 2 a 4 sin perder cartas', () => {
  let salidas = 0;
  for (let k = 0; k < 90; k++) {
    const e = N.nuevo(2 + (k % 3));
    for (let i = 0; i < 4000 && e.fase === 'jugar'; i++) {
      const a = N.jugadaIA(N.vista(e, e.turno));
      assert.ok(N.aplicar(e, e.turno, a), JSON.stringify(a));
      assert.equal(total(e), 108);
    }
    assert.equal(e.fase, 'fin');
    if (e.manos.some(m => !m.length)) salidas++;
  }
  assert.ok(salidas > 75, `solo ${salidas} de 90 terminan por quedarse sin cartas`);
});
