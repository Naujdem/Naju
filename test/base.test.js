import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import * as D from '../js/datos.js';
import { JUEGOS } from '../js/juegos.js';
import { icono } from '../js/arte.js';

const memoria = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('guarda y recupera; un dato dañado no rompe la app', () => {
  const a = memoria(), e = D.cargar(a);
  D.registrar(e, { juego: 'mano', jugadores: e.pareja, ganador: 'p1' });
  D.guardar(a, e);
  assert.equal(D.cargar(a).resultados.length, 1);
  a.setItem(D.CLAVE, '{roto');
  assert.equal(D.cargar(a).resultados.length, 0);
  assert.equal(D.cargar(null).perfiles.length, 2);
});

test('marcador de pareja: terceros e IA no suman', () => {
  const e = D.inicial();
  D.registrar(e, { juego: 'hockey', jugadores: ['p1', 'p2'], ganador: 'p2' });
  D.registrar(e, { juego: 'hockey', jugadores: ['p1', 'p2'], ganador: null });
  D.registrar(e, { juego: 'domino', jugadores: ['p1', 'p2', 'ia'], ganador: 'ia' });
  D.registrar(e, { juego: 'domino', jugadores: ['p1', 'ia'], ganador: 'p1' });
  const m = D.marcador(e);
  assert.deepEqual([m.a, m.b, m.empates], [0, 1, 1]);
  D.ponerEnPareja(e, 0, 'p2');
  assert.deepEqual(e.pareja, ['p2', 'p1']);
  assert.equal(D.marcador(e).a, 1);
});

test('perfiles: crear, editar y borrar', () => {
  const e = D.inicial();
  const nuevo = { nombre: '  Alguien con nombre largo ', avatar: 'jaguar', color: D.COLORES[2] };
  assert.ok(D.guardarPerfil(e, nuevo));
  assert.equal(e.perfiles[2].nombre, 'Alguien con ');
  assert.ok(!D.guardarPerfil(e, { ...nuevo, nombre: '   ' }));
  assert.ok(!D.borrarPerfil(e, 'p1'), 'no se borra a alguien de la pareja');
  D.registrar(e, { juego: 'mano', jugadores: ['p1', 'p3'], ganador: 'p3' });
  assert.ok(D.borrarPerfil(e, 'p3'));
  assert.equal(e.resultados.length, 0);
});

test('cada máquina tiene ícono y la app sin datos tiene todos sus archivos', () => {
  for (const j of JUEGOS) assert.ok(!icono(j.id).includes('undefined'), j.id);
  const sw = readFileSync('sw.js', 'utf8');
  const lista = [...sw.match(/ARCHIVOS = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const a of lista) assert.ok(existsSync(a), a);
  for (const f of readdirSync('js')) assert.ok(lista.includes('js/' + f), f);
});
