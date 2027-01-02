// Reglas de Adivina el dibujo (2 a 4 jugadores), sin pantalla. Cada quien dibuja dos veces.
import { normal } from './stop-logica.js';

export const SEGUNDOS = 90, VECES = 2, MAX_PUNTOS = 4000;
export const COLORES = ['#141024', '#d9363e', '#2a6fd1', '#27914a', '#f2bd0c', '#8a5a33', '#ffffff']; // el último borra
export const PALABRAS = ('arepa,empanada,sancocho,chocolate,café,panela,aguacate,piña,mango,banano,papaya,mazorca,yuca,plátano,'
  + 'jaguar,chigüiro,rana,tucán,colibrí,mariposa,mico,armadillo,culebra,caimán,gallina,vaca,caballo,burro,perro,gato,cerdo,murciélago,araña,pez,tortuga,danta,'
  + 'chiva,canoa,bicicleta,moto,avión,barco,tren,carro,'
  + 'hamaca,sombrero,machete,tambor,guitarra,acordeón,marimba,mochila,ruana,alpargata,balón,cometa,trompo,'
  + 'volcán,río,montaña,palma,frailejón,orquídea,cascada,luna,sol,estrella,nube,lluvia,arcoíris,fogata,'
  + 'casa,escuela,iglesia,puente,finca,escalera,paraguas,reloj,celular,llave,silla,cama,olla,vela,escoba,tijeras,'
  + 'Llorona,duende,fantasma,corona,corazón,serenata,pescador,maestra').split(',');

function ofrecer(e, azar) {
  const libres = PALABRAS.filter(p => !e.usadas.includes(p));
  const opciones = [];
  while (opciones.length < 3) opciones.push(...libres.splice(Math.floor(azar() * libres.length), 1));
  return Object.assign(e, { fase: 'elegir', opciones, palabra: null, inicio: 0, trazos: [], intentos: [], acertaron: [], ganados: e.totales.map(() => 0) });
}

// porTurnos: en un solo celular se adivina en voz alta y quien dibuja marca quién acertó.
export function nuevo(n = 2, porTurnos = false, azar = Math.random, empieza = Math.floor(azar() * n)) {
  return ofrecer({
    id: Math.random().toString(36).slice(2, 10), porTurnos: porTurnos === true, numero: 1, turno: empieza, empieza,
    totales: Array(n).fill(0), usadas: [], ganador: null, jugada: 0,
  }, azar);
}

const restan = (e, ahora) => Math.max(0, SEGUNDOS - Math.floor((ahora - e.inicio) / 1000));

function cerrar(e) {
  e.fase = 'ronda';
  if (e.numero >= e.totales.length * VECES) {
    const mejor = Math.max(...e.totales);
    const primeros = e.totales.flatMap((t, k) => (t === mejor ? [k] : []));
    e.fase = 'fin';
    e.ganador = primeros.length === 1 ? primeros[0] : null;
  }
}
// Quien adivina gana más entre más rápido; quien dibuja, la mitad.
function acierto(e, j, ahora) {
  const queda = restan(e, ahora);
  const suma = (k, p) => { e.totales[k] += p; e.ganados[k] += p; };
  e.acertaron.push(j);
  suma(j, 100 + queda);
  suma(e.turno, 50 + Math.floor(queda / 2));
}

export function aplicar(e, j, a, azar = Math.random, ahora = Date.now()) {
  const n = e.totales.length;
  const hecho = () => { e.jugada++; return true; };
  if (!(j >= 0 && j < n)) return false;
  const dibuja = j === e.turno;

  if (e.fase === 'elegir' && a?.a === 'elegir' && dibuja && e.opciones[a.i]) {
    e.palabra = e.opciones[a.i];
    e.usadas.push(e.palabra);
    e.fase = 'dibujar';
    e.inicio = ahora;
    return hecho();
  }
  if (e.fase === 'dibujar') {
    if (a?.a === 'trazo' && dibuja) {
      const p = a.p;
      if (!Number.isInteger(a.i) || !COLORES[a.c] || !Array.isArray(p) || p.length % 2 || !p.length
        || !p.every(x => Number.isInteger(x) && x >= 0 && x <= 1000)) return false;
      if (e.trazos.reduce((s, t) => s + t.p.length, p.length) > MAX_PUNTOS * 2) return false;
      // El mismo trazo llega por pedazos mientras se dibuja.
      const ultimo = e.trazos.at(-1);
      if (ultimo?.i === a.i) ultimo.p.push(...p);
      else e.trazos.push({ i: a.i, c: a.c, p: [...p] });
      return hecho();
    }
    if (a?.a === 'deshacer' && dibuja && e.trazos.length) { e.trazos.pop(); return hecho(); }
    if (a?.a === 'borrar' && dibuja) { e.trazos = []; return hecho(); }
    if (a?.a === 'adivinar' && !dibuja && !e.porTurnos && !e.acertaron.includes(j)) {
      const texto = String(a.texto ?? '').trim().slice(0, 24);
      if (!texto) return false;
      const pelado = t => normal(t).replace(/^(un|una|el|la) /, '');
      if (pelado(texto) === pelado(e.palabra)) {
        acierto(e, j, ahora);
        if (e.acertaron.length === n - 1) cerrar(e);
      } else e.intentos = [...e.intentos, { j, texto }].slice(-6);
      return hecho();
    }
    if (a?.a === 'acerto' && dibuja && e.porTurnos && a.de !== j && a.de >= 0 && a.de < n) {
      acierto(e, a.de, ahora);
      cerrar(e);
      return hecho();
    }
    // Se acabó el tiempo (o, en un celular, nadie pudo).
    if (a?.a === 'tiempo' && (restan(e, ahora) <= 2 || (e.porTurnos && dibuja))) {
      cerrar(e);
      return hecho();
    }
    return false;
  }
  if (e.fase === 'ronda' && a?.a === 'siguiente' && a.numero === e.numero) {
    e.numero++;
    e.turno = (e.turno + 1) % n;
    ofrecer(e, azar);
    return hecho();
  }
  if (e.fase === 'fin' && a?.a === 'revancha') {
    Object.assign(e, nuevo(n, e.porTurnos, azar, (e.empieza + 1) % n));
    return true;
  }
  return false;
}

// La palabra solo la ve quien dibuja, hasta que se acaba la ronda.
export function vista(e, j, ahora = Date.now()) {
  const dibuja = j === e.turno, abierta = e.fase === 'ronda' || e.fase === 'fin';
  return {
    id: e.id, fase: e.fase, yo: j, turno: e.turno, numero: e.numero, porTurnos: e.porTurnos,
    opciones: dibuja && e.fase === 'elegir' ? e.opciones : null,
    palabra: dibuja || abierta ? e.palabra : null,
    pista: e.palabra ? e.palabra.replace(/\p{L}/gu, '_ ').trim() : '',
    quedan: e.fase === 'dibujar' ? restan(e, ahora) : 0,
    trazos: e.trazos, intentos: e.intentos, acertaron: [...e.acertaron], ganados: [...e.ganados],
    totales: [...e.totales], ganador: e.ganador, jugada: e.jugada,
  };
}

// Para jugar entre celulares.
export const dibujo = { minimo: 2, maximo: 4, nuevo, aplicar, vista };
