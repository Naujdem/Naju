import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/hockey-logica.js';
import { hockey, voltear, foto, adivinar } from '../js/hockey-red-logica.js';
import { crearSala } from '../js/sala.js';
import { porCercania } from '../js/transporte.js';

const espera = (ms = 60) => new Promise(listo => setTimeout(listo, ms));

test('solo el anfitrión dice quién ganó, y la revancha cambia de partida', () => {
  const e = hockey.nuevo(), id = e.id;
  assert.ok(!hockey.aplicar(e, 1, { a: 'fin', ganador: 1, goles: [0, 7] }));
  assert.ok(hockey.aplicar(e, 0, { a: 'fin', ganador: 1, goles: [3, 7] }));
  assert.equal(hockey.vista(e, 1).ganador, 1);
  assert.ok(hockey.aplicar(e, 1, { a: 'revancha' }));
  assert.equal(e.fase, 'jugar');
  assert.notEqual(e.id, id);
});

test('mesa volteada y disco adivinado dentro de las paredes', () => {
  assert.deepEqual(voltear(voltear({ x: 10, y: 20 })), { x: 10, y: 20 });
  const e = L.nueva();
  Object.assign(e.disco, { x: 25, y: 300, vx: -900, vy: 0 });
  assert.ok(adivinar(foto(e, 0, 0), .05).x >= L.DISCO);
});

test('el canal en vivo llega en las dos direcciones', async () => {
  const par = () => {
    const a = { readyState: 'open', close() {} }, b = { readyState: 'open', close() {} };
    a.send = d => setTimeout(() => b.onmessage?.({ data: d }));
    b.send = d => setTimeout(() => a.onmessage?.({ data: d }));
    return [a, b];
  };
  const hacer = (id, anfitrion) => crearSala({
    anfitrion, yo: { id, nombre: id, avatar: 'rana', color: '#ff4fa3' }, juegos: { hockey }, alCambiar() {}, cada: 15, silencio: 150,
    transporte: alLlegar => porCercania({ anfitrion, alLlegar }),
  });
  const jefe = hacer('a', true), b = hacer('b', false);
  const [x, y] = par();
  jefe.transporte.agregar(x);
  b.transporte.agregar(y);
  await espera();
  assert.ok(jefe.empezar('hockey'));
  await espera();
  const llego = [];
  jefe.alVivo = (d, puesto) => llego.push(['jefe', d, puesto]);
  b.alVivo = d => llego.push(['b', d]);
  jefe.vivo(1);
  b.vivo(2);
  await espera();
  assert.deepEqual(llego.sort((p, q) => q[0].localeCompare(p[0])), [['jefe', 2, 1], ['b', 1]]);
  [jefe, b].forEach(s => s.cerrar());
  await espera(150);
});
