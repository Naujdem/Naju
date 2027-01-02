import * as D from './datos.js';
import { JUEGOS } from './juegos.js';
import { avatar, icono } from './arte.js';
import { sonar } from './sonido.js';
import { montarHockey } from './hockey.js';
import { montarReflejos } from './reflejos.js';
import { montarHuye } from './huye.js';
import { montarEspantada } from './espantada.js';
import { montarNaipe } from './naipe.js';
import { montarDomino } from './domino.js';
import { montarParques } from './parques.js';
import { montarStop } from './stop.js';
import { montarDibujo } from './dibujo.js';
import { montarTejo } from './tejo.js';
import { montarNaval } from './naval.js';
import { montarCuatro } from './cuatro.js';
import { montarMemoria } from './memoria.js';
import { crearJuntos, EN_RED } from './juntos.js';

const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const almacen = (() => { try { return localStorage; } catch { return null; } })();
const estado = D.cargar(almacen);
const guardar = () => D.guardar(almacen, estado);
guardar(); // deja fijo el identificador de este celular
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
let instalar = null; // aviso de instalación que ofrece el navegador
let editando = null; // perfil abierto en el formulario

const sonido = n => { if (estado.ajustes.sonido) sonar(n); };
const vibrar = ms => { if (estado.ajustes.vibrar) navigator.vibrate?.(ms); };
const quienes = j => `${j.de === j.a ? j.de : `${j.de} a ${j.a}`} jugadores`;
const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;

const jugador = (id, extra = '') => {
  const p = D.perfil(estado, id);
  return `<div class="jugador" style="--c:${p.color}">${avatar(p.avatar)}<span>${esc(p.nombre)}</span>${extra}</div>`;
};
const cabecera = titulo => `<header><button class="volver" data-a="volver" aria-label="Volver">◀</button><h2>${titulo}</h2></header>`;

// Cada juego listo se monta en su propia pantalla y devuelve cómo desmontarlo.
const juntos = crearJuntos({ estado, guardar, sonido, vibrar, avatar, esc, cabecera: t => cabecera(t) });
const MONTAR = { hockey: montarHockey, reflejos: montarReflejos, huye: montarHuye, espantada: montarEspantada, naipe: montarNaipe, domino: montarDomino, parques: montarParques, stop: montarStop, dibujo: montarDibujo, tejo: montarTejo, naval: montarNaval, cuatro: montarCuatro, memoria: montarMemoria, juntos: raiz => juntos.montar(raiz) };
let desmontar = null;

const PANTALLAS = {
  sala() {
    const m = D.marcador(estado);
    return `<h1 class="rotulo">NAJU</h1>
      <button class="marcador" data-a="ir" data-v="marcador" aria-label="Marcador de pareja">
        ${jugador(estado.pareja[0])}<b>${m.a}<i>-</i>${m.b}</b>${jugador(estado.pareja[1])}
      </button>
      <div class="maquinas">${JUEGOS.map(j => `
        <button class="maquina" style="--c:${j.color}" data-a="maquina" data-v="${j.id}">
          <div class="pantalla">${icono(j.id)}</div><span>${j.nombre}</span>${j.listo ? '' : '<em>Pronto</em>'}
        </button>`).join('')}
      </div>
      <button class="juntos-boton" data-a="ir" data-v="juntos">${juntos.conectado() ? 'Volver a la sala conectada' : 'Jugar juntos'}</button>
      <nav>
        <button data-a="ir" data-v="perfiles">Perfiles</button>
        <button data-a="ir" data-v="ajustes">Ajustes</button>
      </nav>
      ${instalada() ? '' : '<button class="instalar" data-a="instalar">Instalar en este celular</button>'}`;
  },

  marcador() {
    const m = D.marcador(estado);
    const [a, b] = estado.pareja;
    const filas = Object.entries(m.porJuego).map(([id, r]) =>
      `<li><span>${JUEGOS.find(j => j.id === id)?.nombre ?? 'Otro juego'}</span><b>${r.a} - ${r.b}</b></li>`).join('');
    return `${cabecera('Marcador')}
      <div class="marcador grande">${jugador(a)}<b>${m.a}<i>-</i>${m.b}</b>${jugador(b)}</div>
      <p>${m.a === m.b ? 'Van empatados.' : `Va ganando ${esc(D.perfil(estado, m.a > m.b ? a : b).nombre)}.`}${m.empates ? ` Empates: ${m.empates}.` : ''}</p>
      <ul class="lista">${filas || '<li>Todavía no hay partidas.</li>'}</ul>
      <h3>Anotar a mano</h3>
      <p class="nota">Para juegos fuera de Naju, mientras llegan las máquinas.</p>
      <div class="fila">
        <button data-a="anotar" data-v="${a}">Ganó ${esc(D.perfil(estado, a).nombre)}</button>
        <button data-a="anotar" data-v="${b}">Ganó ${esc(D.perfil(estado, b).nombre)}</button>
        <button data-a="anotar" data-v="">Empate</button>
      </div>
      ${estado.resultados.length ? '<button data-a="deshacer">Deshacer el último</button>' : ''}`;
  },

  perfiles() {
    return `${cabecera('Perfiles')}
      <h3>La pareja</h3>
      ${[0, 1].map(lado => `<label>Lado ${lado + 1}
        <select data-lado="${lado}">${estado.perfiles.map(p =>
          `<option value="${p.id}" ${estado.pareja[lado] === p.id ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}
        </select></label>`).join('')}
      <h3>Jugadores</h3>
      <div class="rejilla">${estado.perfiles.map(p => `
        <button class="tarjeta" data-a="editar" data-v="${p.id}">${jugador(p.id)}</button>`).join('')}
        ${estado.perfiles.length < D.MAX_PERFILES ? '<button class="tarjeta" data-a="editar" data-v=""><b class="mas">+</b>Nuevo</button>' : ''}
      </div>`;
  },

  ajustes() {
    const fila = (clave, texto) => `<button class="interruptor" role="switch" aria-checked="${estado.ajustes[clave]}" data-a="ajuste" data-v="${clave}">
      <span>${texto}</span><b>${estado.ajustes[clave] ? 'SÍ' : 'NO'}</b></button>`;
    return `${cabecera('Ajustes')}
      ${fila('sonido', 'Sonidos')}
      ${fila('vibrar', 'Vibración')}
      ${fila('animaciones', 'Animaciones y brillos')}
      <button class="peligro" data-a="reiniciar">Borrar el marcador</button>`;
  },
};

const vista = () => (location.hash.slice(1) in PANTALLAS || location.hash.slice(1) in MONTAR ? location.hash.slice(1) : 'sala');
function pintar() {
  document.body.classList.toggle('quieto', !estado.ajustes.animaciones);
  desmontar?.();
  desmontar = null;
  const v = vista();
  if (v in MONTAR) {
    const yo = D.perfil(estado, estado.yo) ?? D.perfil(estado, estado.pareja[0]);
    desmontar = MONTAR[v](app, {
      estado, guardar, sonido, vibrar, avatar, esc,
      cabecera: cabecera(JUEGOS.find(j => j.id === v)?.nombre ?? ''), miNombre: yo.nombre,
      nombresPareja: estado.pareja.map(id => D.perfil(estado, id).nombre),
      // De a dos en este celular juega la pareja; null es empate.
      alTerminarPareja(juego, lado) {
        D.registrar(estado, { juego, jugadores: estado.pareja, ganador: lado === null ? null : estado.pareja[lado] });
        guardar();
      },
      // Contra la IA queda en el historial, pero no suma al marcador de pareja.
      alTerminarIA(juego, gane, partida) {
        if (estado.resultados.some(r => r.partida === partida)) return;
        D.registrar(estado, { juego, jugadores: [yo.id, 'ia'], ganador: gane === null ? null : gane ? yo.id : 'ia' });
        estado.resultados.at(-1).partida = partida;
        guardar();
      },
    });
  }
  else app.innerHTML = PANTALLAS[v]();
}

function abrir(html) {
  modal.innerHTML = `<div class="ficha" role="dialog" aria-modal="true">${html}</div>`;
  modal.hidden = false;
}
const cerrar = () => { modal.hidden = true; modal.innerHTML = ''; editando = null; };

function formulario() {
  const p = editando;
  const enPareja = estado.pareja.includes(p.id);
  abrir(`<h2>${p.id ? 'Editar' : 'Nuevo jugador'}</h2>
    <input id="nombre" maxlength="12" placeholder="Nombre" aria-label="Nombre" value="${esc(p.nombre)}">
    <div class="elegir">${D.AVATARES.map(a => `<button data-a="avatar" data-v="${a}" aria-label="${a}" aria-pressed="${a === p.avatar}">${avatar(a)}</button>`).join('')}</div>
    <div class="elegir colores">${D.COLORES.map((c, i) => `<button data-a="color" data-v="${c}" style="--c:${c}" aria-label="Color ${i + 1}" aria-pressed="${c === p.color}"></button>`).join('')}</div>
    <div class="fila"><button data-a="cerrar">Cancelar</button><button class="principal" data-a="guardar">Guardar</button></div>
    ${p.id && !enPareja ? '<button class="peligro" data-a="borrar">Borrar jugador</button>' : ''}`);
}

// Marca lo elegido sin volver a encender la ventana.
function marcar(accion, valor) {
  for (const b of modal.querySelectorAll(`[data-a=${accion}]`)) b.setAttribute('aria-pressed', b.dataset.v === valor);
}

// Confirmación propia: confirm() se ve fuera de lugar en la app instalada.
let pendiente = null;
function confirmar(texto, hacer) {
  pendiente = hacer;
  abrir(`<p>${texto}</p><div class="fila"><button data-a="cerrar">No</button><button class="peligro" data-a="si">Sí, borrar</button></div>`);
}

const ACCIONES = {
  ir: v => { location.hash = v; },
  volver: () => { location.hash = ''; },
  cerrar,
  solo: v => { location.hash = v; },
  // El naipe tiene varios juegos: se escoge ya en la sala.
  lejos: v => { cerrar(); juntos.crearDistancia(v === 'naipe' ? null : v); },
  cerca: v => { cerrar(); juntos.invitarCerca(v === 'naipe' ? null : v); },
  maquina(id) {
    const j = JUEGOS.find(x => x.id === id);
    sonido('encender'); vibrar(30);
    if (j.listo && id in EN_RED) {
      // Conectados ya, se va directo a la sala.
      if (juntos.conectado()) { location.hash = 'juntos'; return; }
      return abrir(`<div class="pantalla grande" style="--c:${j.color}">${icono(j.id)}</div><h2>${j.nombre}</h2><p>${j.texto}</p>
        <button class="principal" data-a="solo" data-v="${id}">${id !== 'naval' ? 'En este celular' : 'Contra la IA'}</button>
        <button data-a="lejos" data-v="${id}">Invitar a distancia</button>
        <button data-a="cerca" data-v="${id}">Invitar cerca (QR)</button>
        <button data-a="cerrar">Cerrar</button>`);
    }
    if (j.listo) { location.hash = id; return; }
    abrir(`<div class="pantalla grande" style="--c:${j.color}">${icono(j.id)}</div><h2>${j.nombre}</h2>
      <p>${j.texto}</p><p class="nota">${quienes(j)} · ${j.ia ? 'con IA' : 'solo personas'}</p>
      <p class="aviso">En construcción: llega en la etapa ${j.etapa}.</p><button data-a="cerrar">Cerrar</button>`);
  },
  anotar(id) {
    D.registrar(estado, { juego: 'mano', jugadores: estado.pareja, ganador: id || null });
    guardar(); sonido('ficha'); vibrar(30); pintar();
  },
  deshacer() { D.deshacer(estado); guardar(); pintar(); },
  editar(id) {
    const p = D.perfil(estado, id);
    editando = p ? { ...p } : { id: '', nombre: '', avatar: D.AVATARES[estado.perfiles.length % D.AVATARES.length], color: D.COLORES[estado.perfiles.length % D.COLORES.length] };
    formulario();
  },
  avatar(a) { editando.avatar = a; marcar('avatar', a); },
  color(c) { editando.color = c; marcar('color', c); },
  guardar() {
    editando.nombre = modal.querySelector('#nombre').value;
    if (!D.guardarPerfil(estado, editando)) { sonido('no'); modal.querySelector('#nombre').focus(); return; }
    guardar(); cerrar(); pintar();
  },
  borrar() {
    const { id } = editando;
    confirmar('¿Borrar este jugador y sus partidas?', () => D.borrarPerfil(estado, id));
  },
  reiniciar: () => confirmar('¿Borrar todas las partidas del marcador?', () => { estado.resultados = []; }),
  si() { pendiente?.(); pendiente = null; guardar(); cerrar(); pintar(); },
  ajuste(clave) { estado.ajustes[clave] = !estado.ajustes[clave]; guardar(); sonido('toque'); vibrar(30); pintar(); },
  async instalar() {
    if (instalar) {
      await instalar.prompt();
      instalar = null;
      return;
    }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    abrir(`<h2>Instalar</h2><p>${ios ? 'En Safari toca Compartir y luego «Agregar a inicio».' : 'Abre el menú ⋮ del navegador y elige «Instalar app» o «Agregar a pantalla principal».'}</p><button data-a="cerrar">Entendido</button>`);
  },
};

document.addEventListener('click', e => {
  if (e.target === modal) return cerrar();
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const { a, v } = b.dataset;
  if (!['maquina', 'anotar', 'ajuste'].includes(a)) sonido(a === 'volver' || a === 'cerrar' ? 'atras' : 'toque');
  ACCIONES[a](v);
});
app.addEventListener('change', e => {
  if (e.target.dataset.lado === undefined) return;
  D.ponerEnPareja(estado, Number(e.target.dataset.lado), e.target.value);
  guardar(); pintar();
});
addEventListener('hashchange', () => { cerrar(); pintar(); scrollTo(0, 0); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; });
addEventListener('appinstalled', () => { instalar = null; app.querySelector('.instalar')?.remove(); });
pintar();
