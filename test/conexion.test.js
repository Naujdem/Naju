import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/naval-logica.js';
import * as D from '../js/datos.js';
import { crearSala } from '../js/sala.js';
import { porInternet, porCercania, nuevoCodigo, limpiarCodigo } from '../js/transporte.js';

const espera = (ms = 60) => new Promise(listo => setTimeout(listo, ms));

// Servidor de mentira, con el mismo formato de mensajes que Supabase.
function servidor() {
  const abiertos = new Set();
  return class Socket {
    constructor() {
      this.readyState = 0;
      setTimeout(() => { if (this.readyState) return; this.readyState = 1; abiertos.add(this); this.onopen?.(); });
    }
    send(texto) {
      const m = JSON.parse(texto);
      const contestar = (a, x) => setTimeout(() => a.onmessage?.({ data: JSON.stringify(x) }));
      if (m.event === 'phx_join') { this.tema = m.topic; return contestar(this, { topic: m.topic, event: 'phx_reply', payload: { status: 'ok' } }); }
      if (m.event === 'heartbeat') return contestar(this, { topic: 'phoenix', event: 'phx_reply', payload: {} });
      for (const s of abiertos) if (s !== this && s.tema === m.topic) contestar(s, m);
    }
    close() { this.readyState = 3; abiertos.delete(this); }
  };
}

function entrar(Socket, id, anfitrion) {
  const sala = crearSala({
    anfitrion, yo: { id, nombre: id, avatar: 'rana', color: '#ff4fa3' }, juegos: { naval: N.naval },
    alCambiar() {}, cada: 15, silencio: 150,
    transporte: alLlegar => porInternet({ codigo: 'ABCDE', anfitrion, id, alLlegar, Socket }),
  });
  return sala;
}

test('sala a distancia: cuatro entran, el quinto no, y cada quien ve solo lo suyo', async () => {
  const Socket = servidor();
  const jefe = entrar(Socket, 'a', true);
  const otros = ['b', 'c', 'd'].map(id => entrar(Socket, id, false));
  await espera();
  const quinto = entrar(Socket, 'e', false);
  await espera();
  assert.equal(jefe.gente.length, 4);
  assert.equal(otros[2].gente.length, 4);
  assert.match(quinto.aviso, /llena/);

  assert.ok(jefe.empezar('naval'));
  await espera();
  const [b, c] = otros;
  assert.deepEqual(b.jugadores, ['a', 'b']);
  assert.equal(c.vista, null, 'quien no juega no ve la partida');
  jefe.hacer({ a: 'flota', barcos: N.flotaAlAzar() });
  b.hacer({ a: 'flota', barcos: N.flotaAlAzar() });
  await espera();
  assert.equal(b.vista.fase, 'jugar');
  assert.equal(b.vista.rival, null, 'no llegan los barcos rivales');

  const primero = jefe.vista.turno === 0 ? jefe : b;
  primero.hacer({ a: 'tiro', c: 0 });
  await espera();
  assert.equal(jefe.vista.turno, b.vista.turno);
  assert.equal(jefe.vista.ultimo.c, 0);

  quinto.cerrar(); // si no, tomaría el puesto que queda libre
  b.cerrar();
  await espera();
  assert.equal(jefe.gente.length, 3);
  assert.equal(jefe.juego, null, 'si se va un jugador se cierra la partida');
  [jefe, ...otros, quinto].forEach(s => s.cerrar());
});

test('sala cercana: los mensajes van en estrella por los canales', async () => {
  const par = () => {
    const a = { readyState: 'open', close() {} }, b = { readyState: 'open', close() {} };
    a.send = d => setTimeout(() => b.onmessage?.({ data: d }));
    b.send = d => setTimeout(() => a.onmessage?.({ data: d }));
    return [a, b];
  };
  const hacer = (id, anfitrion) => crearSala({
    anfitrion, yo: { id, nombre: id, avatar: 'rana', color: '#ff4fa3' }, juegos: { naval: N.naval }, alCambiar() {}, cada: 15, silencio: 150,
    transporte: alLlegar => porCercania({ anfitrion, alLlegar }),
  });
  const jefe = hacer('a', true), b = hacer('b', false), c = hacer('c', false);
  for (const invitado of [b, c]) {
    const [x, y] = par();
    jefe.transporte.agregar(x);
    invitado.transporte.agregar(y);
  }
  await espera();
  assert.deepEqual([jefe, b, c].map(s => s.gente.length), [3, 3, 3]);
  [jefe, b, c].forEach(s => s.cerrar());
  await espera(150);
});

test('naval: flotas válidas, turnos y la IA termina la partida', () => {
  for (let i = 0; i < 200; i++) assert.ok(N.valida(N.flotaAlAzar()));
  const junta = N.flotaAlAzar();
  junta[1] = { ...junta[0] };
  assert.ok(!N.valida(junta));
  const e = N.nuevo(0);
  assert.ok(!N.aplicar(e, 0, { a: 'tiro', c: 1 }), 'sin flotas no se dispara');
  N.aplicar(e, 0, { a: 'flota', barcos: N.flotaAlAzar() });
  N.aplicar(e, 1, { a: 'flota', barcos: N.flotaAlAzar() });
  assert.ok(!N.aplicar(e, 1, { a: 'tiro', c: 1 }), 'fuera de turno');
  let tiros = 0;
  while (e.fase === 'jugar') { assert.ok(N.aplicar(e, e.turno, { a: 'tiro', c: N.tiroIA(N.vista(e, e.turno)) })); assert.ok(++tiros <= 200); }
  assert.equal(e.fase, 'fin');
  assert.ok(N.aplicar(e, 0, { a: 'revancha' }));
  assert.equal(e.fase, 'colocar');
});

test('resultado entre celulares: suma una vez, y al marcador solo si es la pareja', () => {
  const e = D.inicial();
  D.agregarAmigo(e, { id: 'x', nombre: 'Ana', avatar: 'jaguar', color: D.COLORES[2] });
  const r = { juego: 'naval', miId: 'p1', amigo: 'x', gane: true };
  assert.ok(D.anotarRemoto(e, { ...r, partida: '1' }));
  assert.ok(!D.anotarRemoto(e, { ...r, partida: '1' }));
  assert.equal(D.marcador(e).a, 0);
  e.parejaAmigo = 'x';
  D.anotarRemoto(e, { ...r, partida: '2', gane: false });
  assert.deepEqual([D.marcador(e).a, D.marcador(e).b, e.amigos.x.ganadas, e.amigos.x.perdidas], [0, 1, 1, 1]);
  assert.equal(limpiarCodigo('ab0-cd e'), 'ABCDE');
  assert.equal(nuevoCodigo().length, 5);
});
