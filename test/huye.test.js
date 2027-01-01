import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/huye-logica.js';

const correr = (e, actuar) => {
  for (let k = 0; k < 6000 && e.fase === 'correr'; k++) { actuar?.(); L.avanzar(e, 1 / 60); }
};
// Juega bien: salta o se agacha justo a tiempo.
const bien = (e, j) => () => {
  const o = e.obstaculos.find(o => o.x > L.X - 10);
  if (!o || (o.x - L.X) / L.velocidad(e.t) > .22) return;
  if (o.alto) L.agachar(e, j); else L.saltar(e, j);
};

test('quien no hace nada cae y gana quien sortea los obstáculos', () => {
  for (let k = 0; k < 30; k++) {
    const e = L.nuevo(2, 2);
    correr(e, bien(e, 0));
    assert.equal(e.fase, 'fin');
    assert.equal(e.ganador, 0);
  }
});

test('si nadie actúa hay empate', () => {
  const e = L.nuevo(2, 2);
  correr(e);
  assert.equal(e.ganador, null);
});

test('jugando bien se puede aguantar mucho, también rápido', () => {
  const e = L.nuevo(2, 2);
  const a = bien(e, 0), b = bien(e, 1);
  correr(e, () => { a(); b(); });
  assert.equal(e.fase, 'correr');
});

test('la IA aguanta un rato pero termina cayendo', () => {
  let suma = 0;
  for (let k = 0; k < 40; k++) {
    const e = L.nuevo(2, 1);
    correr(e, bien(e, 0));
    assert.equal(e.corredores[1].vivo, false);
    suma += e.t;
  }
  assert.ok(suma / 40 > 10 && suma / 40 < 60, `duración media ${suma / 40}`);
});
