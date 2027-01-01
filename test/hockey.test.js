import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/hockey-logica.js';

const azar = semilla => () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const quietos = e => e.mazos.map(m => ({ ...m }));

test('gol, saque para quien lo recibió y final a los 7', () => {
  const e = L.nueva();
  for (let g = 1; g <= L.META; g++) {
    e.espera = 0;
    e.mazos[1].x = 40; // arco libre
    Object.assign(e.disco, { x: L.W / 2, y: 100, vx: 0, vy: -900 });
    for (let i = 0; i < 60 && e.goles[0] < g; i++) L.avanzar(e, 1 / 60, quietos(e));
    assert.equal(e.goles[0], g);
    if (g < L.META) assert.ok(e.disco.y < L.H / 2, 'saca el de arriba');
  }
  assert.equal(e.ganador, 0);
});

test('el mazo rápido no atraviesa el disco y nadie pasa de su mitad', () => {
  const e = L.nueva();
  Object.assign(e.disco, { x: L.W / 2, y: 480 });
  e.mazos[0] = { x: L.W / 2, y: 600 };
  L.avanzar(e, 1 / 30, [{ x: L.W / 2, y: 0 }, e.mazos[1]]);
  assert.ok(e.disco.vy < 0);
  assert.ok(e.mazos[0].y >= L.H / 2 + L.MAZO - 1e-6);
});

test('con dedos al azar el disco nunca se sale ni pierde números', () => {
  const r = azar(7), e = L.nueva();
  let d = quietos(e);
  for (let i = 0; i < 20000 && e.ganador === null; i++) {
    if (i % 10 === 0) d = [0, 1].map(() => ({ x: r() * L.W, y: r() * L.H }));
    L.avanzar(e, 1 / 60, d);
    const { x, y } = e.disco;
    assert.ok(Number.isFinite(x + y) && x >= 0 && x <= L.W && y >= -L.DISCO * 2 && y <= L.H + L.DISCO * 2, `${x},${y}`);
  }
});

test('la IA le mete goles a un mazo quieto, en todos los niveles', () => {
  for (const nivel of Object.keys(L.NIVELES)) {
    const r = azar(3), e = L.nueva();
    e.disco.y = L.H / 2 - 90;
    e.mazos[0] = { x: 50, y: L.H - 60 };
    for (let i = 0; i < 60 * 240 && e.ganador === null; i++) {
      L.avanzar(e, 1 / 60, [e.mazos[0], L.ia(e, 1 / 60, nivel, r)]);
      // si el disco queda quieto abajo, se lo devolvemos
      if (e.disco.y > L.H / 2 + L.DISCO && Math.hypot(e.disco.vx, e.disco.vy) < 40) e.disco.vy = -250;
    }
    console.log(nivel, 'IA', e.goles[1], '- quieto', e.goles[0]);
    assert.ok(e.goles[1] > e.goles[0], nivel);
  }
});
