// "Jugar juntos": la conexión vive aquí aunque se cambie de pantalla.
import * as D from './datos.js';
import { crearSala, CUPO } from './sala.js';
import { porInternet, porCercania, nuevoCodigo, limpiarCodigo, LARGO } from './transporte.js';
import { naval } from './naval-logica.js';
import { crearNaval } from './naval.js';
import { cuatro } from './cuatro-logica.js';
import { crearCuatro } from './cuatro.js';
import { memoria } from './memoria-logica.js';
import { crearMemoria } from './memoria.js';
import { hockey } from './hockey-red-logica.js';
import { crearHockeyRed } from './hockey-red.js';
import { espantada } from './espantada-logica.js';
import { crearEspantada } from './espantada.js';
import { naipe } from './naipe51-logica.js';
import { crearNaipe } from './naipe.js';
import { continental } from './continental-logica.js';
import { crearContinental } from './continental.js';
import { tute } from './tute-logica.js';
import { crearTute } from './tute.js';
import { domino } from './domino-logica.js';
import { crearDomino } from './domino.js';
import { parques } from './parques-logica.js';
import { crearParques } from './parques.js';
import { stop } from './stop-logica.js';
import { crearStop } from './stop.js';
import { dibujo } from './dibujo-logica.js';
import { crearDibujo } from './dibujo.js';
import { tejo } from './tejo-logica.js';
import { crearTejo } from './tejo.js';
import { crearLobby } from './lobby.js';
import { parear } from './qr.js';

// Los juegos que ya se pueden jugar entre celulares.
export const EN_RED = { naval, hockey, cuatro, memoria, espantada, naipe, continental, tute, domino, parques, stop, dibujo, tejo };
const PANTALLA = { naval: crearNaval, cuatro: crearCuatro, memoria: crearMemoria, espantada: crearEspantada, naipe: crearNaipe, continental: crearContinental, tute: crearTute, domino: crearDomino, parques: crearParques, stop: crearStop, dibujo: crearDibujo, tejo: crearTejo };
const NOMBRES = { naval: 'Batalla naval', hockey: 'Hockey de aire', cuatro: 'Cuatro en línea', memoria: 'Memoria', espantada: 'Espantada', naipe: 'Naipe: 51', continental: 'Continental', tute: 'Tute', domino: 'Dominó', parques: 'Parqués', stop: 'Stop', dibujo: 'Adivina el dibujo', tejo: 'Tejo' };

export function crearJuntos(app) {
  const { estado, guardar, sonido, vibrar, esc, avatar } = app;
  let sala = null, tipo = '', codigo = '', pendiente = null, cancelarQr = null;
  let nodo = null, vistaJuego = null, anterior = '';
  const quitarVista = () => { vistaJuego?.quitar(); vistaJuego = null; };

  const miPerfil = () => D.perfil(estado, estado.yo) ?? D.perfil(estado, estado.pareja[0]);
  const yo = () => { const { nombre, avatar, color } = miPerfil(); return { id: estado.idCel, nombre, avatar, color }; };

  const lobby = crearLobby({
    id: estado.idCel, nombre: () => miPerfil().nombre, amigos: () => estado.amigos,
    alCambiar: () => !sala && pintar(),
    alInvitar: invitado,
  });

  function cambio(s) {
    let nuevos = false;
    for (const g of s.gente) if (g.id !== estado.idCel && D.agregarAmigo(estado, g)) nuevos = true;
    if (nuevos) { guardar(); lobby.revisar(); }
    // Cuando entra a quien se invitó, se deja de invitar.
    if (pendiente && s.gente.some(g => g.id === pendiente)) { pendiente = null; lobby.invitar(null); }
    anotar(s);
    const marca = s.juego ?? '';
    if (marca && marca !== anterior) { sonido('encender'); vibrar(100); if (location.hash !== '#juntos') { location.hash = 'juntos'; } }
    anterior = marca;
    pintar();
  }

  // Cada celular anota el resultado en su propio marcador, una sola vez por partida.
  function anotar(s) {
    const v = s.vista;
    if (!v || v.fase !== 'fin' || s.jugadores.length !== 2) return; // con 3 o 4 no hay marcador de pareja
    const otro = s.jugadores[1 - v.yo];
    if (D.anotarRemoto(estado, { juego: ['continental', 'tute'].includes(s.juego) ? 'naipe' : s.juego, partida: v.id, miId: miPerfil().id, amigo: otro, gane: v.ganador === null ? null : v.ganador === v.yo })) guardar();
  }

  function abrir(nuevoTipo, anfitrion, cod = '') {
    salir();
    tipo = nuevoTipo;
    codigo = cod;
    sala = crearSala({
      anfitrion, yo: yo(), juegos: EN_RED, alCambiar: cambio,
      transporte: alLlegar => (tipo === 'cerca'
        ? porCercania({ anfitrion, alLlegar })
        : porInternet({ codigo, anfitrion, id: estado.idCel, alLlegar, alEstado: e => { if (sala) { sala.aviso = e === 'sin-servidor' ? 'No se puede llegar al servidor. Revisa tu internet.' : ''; pintar(); } if (e === 'listo') sala?.saludar(); } })),
    });
    sala.saludar();
  }

  function salir() {
    cancelarQr?.(); cancelarQr = null;
    sala?.cerrar(); sala = null;
    pendiente = null; anterior = ''; tipo = codigo = '';
    lobby.invitar(null);
    quitarVista();
  }

  function enlazarQr() {
    cancelarQr?.();
    const s = sala;
    cancelarQr = parear({
      crear: s.anfitrion,
      alEnlazar(canal, pc) { cancelarQr = null; s.transporte.agregar(canal, pc); s.saludar(); },
      alCancelar() { cancelarQr = null; if (!s.anfitrion && s === sala && !s.enLinea) { salir(); pintar(); } },
    });
  }

  // "juego" es el que se quiere jugar apenas haya alguien.
  let quiero = null;
  function invitarCerca(juego) { quiero = juego; abrir('cerca', true); enlazarQr(); ir(); }
  function crearDistancia(juego) { quiero = juego; abrir('lejos', true, nuevoCodigo()); ir(); }
  function ir() { if (location.hash === '#juntos') pintar(); else location.hash = 'juntos'; }

  let aviso = null;
  function invitado(m) {
    if (sala || aviso) return;
    aviso = document.createElement('div');
    aviso.className = 'invitacion';
    aviso.innerHTML = `<span>${esc(estado.amigos[m.de].nombre)} te invita a jugar</span><button class="principal">Entrar</button><button>No</button>`;
    const [si, no] = aviso.querySelectorAll('button');
    si.onclick = () => { aviso.remove(); aviso = null; abrir('lejos', false, limpiarCodigo(m.codigo)); ir(); };
    // Queda oculto un rato para que no vuelva a salir enseguida.
    no.onclick = () => { aviso.hidden = true; setTimeout(() => { aviso?.remove(); aviso = null; }, 30000); };
    document.body.append(aviso);
    sonido('ficha'); vibrar(200);
  }

  const chip = g => `<div class="jugador" style="--c:${g.color}">${avatar(g.avatar)}<span>${esc(g.nombre)}</span></div>`;

  function inicio() {
    const amigos = Object.entries(estado.amigos).sort(([a], [b]) => lobby.enLinea(b) - lobby.enLinea(a));
    return `<h3>¿Quién eres en este celular?</h3>
      <div class="rejilla">${estado.perfiles.map(p => `<button class="tarjeta" data-j="soy" data-v="${p.id}" aria-pressed="${p.id === miPerfil().id}">${chip(p)}</button>`).join('')}</div>
      <h3>Cerca, sin datos</h3>
      <p class="nota">Un celular comparte zona WiFi y los demás se conectan a ella.</p>
      <div class="fila"><button data-j="cerca">Crear con QR</button><button data-j="unirCerca">Unirme con QR</button></div>
      <h3>A distancia</h3>
      <div class="fila"><button data-j="lejos">Crear sala</button></div>
      <div class="fila"><input data-codigo maxlength="${LARGO}" placeholder="Código" aria-label="Código de la sala" autocomplete="off" autocapitalize="characters" spellcheck="false"><button data-j="unirLejos">Entrar</button></div>
      <h3>Amigos</h3>
      ${amigos.length ? amigos.map(([id, a]) => {
        const linea = lobby.enLinea(id), esPareja = estado.parejaAmigo === id;
        return `<article class="amigo">${chip(a)}<div><b>${linea ? 'En línea' : 'Desconectado'}</b><small>Ganadas ${a.ganadas} · Perdidas ${a.perdidas}</small></div>
          <div class="fila"><button data-j="invitar" data-v="${id}" ${linea ? '' : 'disabled'}>Invitar</button><button data-j="pareja" data-v="${id}" aria-pressed="${esPareja}">Es mi pareja</button><button data-j="olvidar" data-v="${id}">Borrar</button></div></article>`;
      }).join('') : '<p class="nota">Quien juegue contigo en otro celular aparecerá aquí.</p>'}`;
  }

  function cuarto() {
    const s = sala;
    const cabeza = tipo === 'lejos' && s.anfitrion
      ? `<p>Código de la sala</p><p class="codigo">${codigo}</p>${navigator.share ? '<button data-j="compartir">Compartir código</button>' : ''}`
      : tipo === 'lejos' ? `<p>Sala ${codigo}</p>` : '<p>Sala cercana, sin datos</p>';
    const juegos = Object.keys(EN_RED).map(id => {
      const faltan = s.gente.filter(g => g.enLinea).length < EN_RED[id].minimo;
      return `<button class="principal" data-j="jugar" data-v="${id}" ${faltan ? 'disabled' : ''}>${NOMBRES[id]}</button>`;
    }).join('');
    return `${cabeza}
      <p class="aviso" role="status">${esc(s.aviso)}</p>
      <div class="rejilla">${s.gente.map(g => `<div class="tarjeta${g.enLinea ? '' : ' apagado'}">${chip(g)}</div>`).join('')}</div>
      ${s.anfitrion
        ? `${tipo === 'cerca' && s.gente.length < CUPO ? '<button data-j="agregar">Agregar un celular</button>' : ''}<h3>¿A qué jugamos?</h3>${juegos}<p class="nota">Los demás juegos llegan a la sala a medida que estén listos.</p>`
        : `<p>${s.enLinea ? 'Conectado. Esperando a que escojan el juego…' : 'Buscando la sala…'}</p>${tipo === 'cerca' && !s.enLinea ? '<button data-j="agregar">Volver a escanear</button>' : ''}`}
      <button class="peligro" data-j="salir">Salir de la sala</button>`;
  }

  function partida() {
    const s = sala;
    const cayo = s.anfitrion ? s.gente.some(g => !g.enLinea && s.jugadores.includes(g.id)) : !s.enLinea;
    const enVivo = s.juego === 'hockey' && !!s.vista; // ocupa toda la pantalla
    if (nodo.querySelector('[data-partida]')?.dataset.partida !== `${s.juego}:${enVivo}`) {
      quitarVista();
      nodo.innerHTML = enVivo
        ? `<div data-partida="${s.juego}:true"></div>`
        : `${app.cabecera(NOMBRES[s.juego])}<div class="partida" data-partida="${s.juego}:false"><p class="aviso" role="status"></p><div></div><div class="fila pie"></div></div>`;
    }
    const caja = nodo.querySelector('[data-partida]');
    const botones = `${tipo === 'cerca' && cayo ? '<button data-j="agregar">Volver a enlazar</button>' : ''}${s.anfitrion ? '<button data-j="terminar">Cambiar de juego</button>' : ''}<button class="peligro" data-j="salir">Salir</button>`;
    const jugadores = s.jugadores.map(id => s.gente.find(g => g.id === id) ?? { nombre: 'rival', color: '#b9aedd' });
    if (enVivo) {
      vistaJuego ??= crearHockeyRed(caja, { sala: s, jugadores, cada: tipo === 'cerca' ? 33 : 50, sonido, vibrar, esc });
      return vistaJuego.actualizar(s.vista, { cayo, botones });
    }
    caja.children[0].textContent = cayo ? 'Sin señal del otro celular, esperando…' : s.aviso;
    caja.children[2].innerHTML = botones;
    if (!s.vista) { caja.children[1].innerHTML = '<p>Hay una partida en curso. Espera a la siguiente.</p>'; return; }
    vistaJuego ??= PANTALLA[s.juego](caja.children[1], { nombres: jugadores.map(g => g.nombre), hacer: a => sala?.hacer(a), sonido, vibrar, esc });
    vistaJuego.actualizar(s.vista);
  }

  function pintar() {
    if (!nodo) return;
    // Si ya estaba esperando jugar algo, se empieza apenas llegue alguien.
    if (sala?.anfitrion && quiero && !sala.juego) {
      const j = quiero;
      if (sala.gente.filter(g => g.enLinea).length >= EN_RED[j].minimo) { quiero = null; sala.empezar(j); return; }
    }
    if (sala?.juego) return partida();
    quitarVista();
    const escrito = nodo.querySelector('[data-codigo]')?.value ?? '';
    const conFoco = document.activeElement?.matches?.('[data-codigo]');
    nodo.innerHTML = `${app.cabecera('Jugar juntos')}${sala ? cuarto() : inicio()}`;
    const campo = nodo.querySelector('[data-codigo]');
    if (campo) { campo.value = escrito; if (conFoco) campo.focus(); }
  }

  function tocar(ev) {
    const b = ev.target.closest('[data-j]');
    if (!b) return;
    const { j, v } = b.dataset;
    sonido('toque');
    if (j === 'soy') { estado.yo = v; guardar(); }
    if (j === 'cerca') return invitarCerca(null);
    if (j === 'lejos') return crearDistancia(null);
    if (j === 'unirCerca') { abrir('cerca', false); enlazarQr(); }
    if (j === 'unirLejos') {
      const cod = limpiarCodigo(nodo.querySelector('[data-codigo]').value);
      if (cod.length !== LARGO) return sonido('no');
      abrir('lejos', false, cod);
    }
    if (j === 'invitar') { crearDistancia(null); pendiente = v; lobby.invitar({ para: v, codigo }); }
    if (j === 'pareja') { estado.parejaAmigo = estado.parejaAmigo === v ? '' : v; guardar(); }
    if (j === 'olvidar') {
      if (b.textContent !== '¿Seguro?') { b.textContent = '¿Seguro?'; return; }
      D.olvidarAmigo(estado, v); guardar(); lobby.revisar();
    }
    if (j === 'compartir') return void navigator.share({ text: `Juguemos en Naju. Código: ${codigo}` }).catch(() => {});
    if (j === 'agregar') return enlazarQr();
    if (j === 'jugar') return void sala.empezar(v);
    if (j === 'terminar') return sala.terminar();
    if (j === 'salir') salir();
    pintar();
  }

  document.addEventListener('visibilitychange', () => { if (!document.hidden) { sala?.saludar(); lobby.revisar(); } });
  addEventListener('pagehide', () => sala?.cerrar());

  return {
    conectado: () => !!sala,
    invitarCerca, crearDistancia,
    montar(raiz) {
      nodo = document.createElement('div');
      nodo.className = 'juntos';
      raiz.innerHTML = '';
      raiz.append(nodo);
      nodo.addEventListener('click', tocar);
      nodo.addEventListener('input', e => { if (e.target.matches('[data-codigo]')) e.target.value = limpiarCodigo(e.target.value); });
      pintar();
      return () => { quitarVista(); nodo = null; };
    },
  };
}
