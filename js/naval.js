// La pantalla de la batalla naval. Sirve contra la IA y entre celulares: recibe una vista y manda acciones.
import * as N from './naval-logica.js';
import { barco } from './arte.js';

export function crearNaval(nodo, { nombres, hacer, sonido, vibrar, esc }) {
  let v = null, borrador = null, elegido = null, enviado = '', partida = '', visto = '', nuevoTiro = false;

  function barcosEn(flota) {
    const mapa = new Map();
    flota?.forEach((b, i) => N.casillas(b, i).forEach(c => mapa.set(c, { i })));
    return mapa;
  }
  // Un dibujo por barco, encima de sus casillas.
  const sitio = (c, ancho = 1, alto = 1) => `grid-area:${Math.floor(c / N.LADO) + 1}/${c % N.LADO + 1}/span ${alto}/span ${ancho}`;
  function dibujo(i, b, extra = '') {
    const largo = N.FLOTA[i][1];
    return `<div class="nave ${extra}" style="${sitio(b.x + N.LADO * b.y, b.v ? 1 : largo, b.v ? largo : 1)}">${barco(i, largo, b.v)}</div>`;
  }
  const dibujos = (flota, extra = () => '') => (flota ?? []).map((b, i) => dibujo(i, b, extra(i, b))).join('');
  const tablero = (clase, pinta, naves = '') => `<div class="mar ${clase}">${[...Array(N.LADO * N.LADO).keys()].map(c => {
    const [extra, dato, texto] = pinta(c);
    return `<button class="${extra}" style="${sitio(c)}" ${dato} aria-label="${'ABCDEFGHIJ'[c % N.LADO]}${Math.floor(c / N.LADO) + 1} ${texto}"></button>`;
  }).join('')}${naves}</div>`;

  function colocar() {
    borrador ??= N.flotaAlAzar();
    const mapa = barcosEn(borrador);
    const listo = enviado === v.id;
    return `<p>${listo ? `Esperando a ${esc(nombres[1 - v.yo])}…` : 'Toca un barco y luego la casilla a donde va. Toca dos veces para girarlo.'}</p>
      ${tablero('', c => {
        const b = mapa.get(c);
        return [b ? `barco${b.i === elegido ? ' elegido' : ''}` : '', `data-n="casilla" data-c="${c}"`, b ? N.FLOTA[b.i][0] : 'agua'];
      }, dibujos(borrador, i => i === elegido ? 'elegida' : ''))}
      ${listo ? '' : `<p class="nota">${elegido === null ? (v.rivalListo ? 'Tu rival ya está listo.' : '&nbsp;') : `${N.FLOTA[elegido][0]}, ${N.FLOTA[elegido][1]} casillas`}</p>
        <div class="fila"><button data-n="azar">Barajar</button><button data-n="girar">Girar</button><button class="principal" data-n="listo">¡Listo!</button></div>`}`;
  }

  function jugar() {
    const fin = v.fase === 'fin';
    const meToca = !fin && v.turno === v.yo;
    const tiros = new Map(v.mios.map(t => [t.c, t.toco]));
    const hundidas = new Set(v.hundidos.flatMap(h => h ?? []));
    const propios = barcosEn(v.flota);
    const u = v.ultimo;
    const golpe = j => nuevoTiro && u?.j === j ? ' nuevo' : '';
    // Los rivales hundidos se dibujan a partir de sus casillas; al final se ven todos.
    const caidos = v.hundidos.map((h, i) => h && dibujo(i, { x: h[0] % N.LADO, y: Math.floor(h[0] / N.LADO), v: h[1] - h[0] !== 1 }, 'perdida')).join('');
    const aflote = (v.rival ?? []).map((b, i) => v.hundidos[i] ? '' : dibujo(i, b)).join('');
    const quedan = `<div class="quedan">${N.FLOTA.map(([nombre, largo], i) => `<span class="${v.hundidos[i] ? 'fuera' : ''}" style="--l:${largo}" title="${nombre}${v.hundidos[i] ? ' (hundido)' : ''}">${barco(i, largo)}<small>${nombre}</small></span>`).join('')}</div>`;
    const noticia = !u ? '&nbsp;' : u.hundio !== null ? `¡Hundid${N.FLOTA[u.hundio][0].endsWith('a') ? 'a la' : 'o el'} ${N.FLOTA[u.hundio][0].toLowerCase()}!` : u.toco ? '¡Tocado!' : 'Agua.';
    return `<h2>${fin ? (v.ganador === v.yo ? '¡Ganaste!' : `Ganó ${esc(nombres[v.ganador])}`) : meToca ? 'Tu turno' : `Turno de ${esc(nombres[v.turno])}`}</h2>
      <p class="aviso" role="status">${noticia}</p>
      ${tablero(meToca ? 'rival activo' : 'rival', c => {
        const t = tiros.get(c);
        const clase = hundidas.has(c) ? 'hundido' : t === true ? 'tocado' : t === false ? 'agua' : '';
        return [`${clase}${u?.j === v.yo && u.c === c ? ` ultimo${golpe(v.yo)}` : ''}`, meToca && t === undefined ? `data-n="tiro" data-c="${c}"` : 'disabled', hundidas.has(c) ? 'hundido' : t === true ? 'tocado' : t === false ? 'agua' : ''];
      }, caidos + aflote)}
      ${quedan}
      <h3>Tu flota</h3>
      ${tablero('propio', c => {
        const b = propios.get(c), dado = v.recibidos.includes(c);
        return [`${b ? 'barco' : ''} ${dado ? (b ? 'tocado' : 'agua') : ''}${u && u.j !== v.yo && u.c === c ? ` ultimo${golpe(u.j)}` : ''}`, 'disabled', b ? N.FLOTA[b.i][0] : ''];
      }, dibujos(v.flota, (i, b) => N.casillas(b, i).every(c => v.recibidos.includes(c)) ? 'perdida' : ''))}
      ${fin ? '<button class="principal" data-n="revancha">Revancha</button>' : ''}`;
  }

  const pintar = () => { nodo.innerHTML = `<div class="naval">${v.fase === 'colocar' ? colocar() : jugar()}</div>`; };

  function mover(i, x, y, vertical) {
    const nueva = borrador.map(b => ({ ...b }));
    const largo = N.FLOTA[i][1];
    nueva[i] = { x: Math.min(x, N.LADO - (vertical ? 1 : largo)), y: Math.min(y, N.LADO - (vertical ? largo : 1)), v: vertical };
    if (N.valida(nueva)) borrador = nueva;
    else { sonido('no'); vibrar(60); }
  }

  function tocar(ev) {
    const b = ev.target.closest('[data-n]');
    if (!b || !v) return;
    const c = Number(b.dataset.c);
    const n = b.dataset.n;
    if (n === 'tiro') return hacer({ a: 'tiro', c });
    if (n === 'revancha') return hacer({ a: 'revancha' });
    if (enviado === v.id) return;
    if (n === 'listo') { enviado = v.id; elegido = null; sonido('encender'); hacer({ a: 'flota', barcos: borrador }); return pintar(); }
    if (n === 'azar') { borrador = N.flotaAlAzar(); elegido = null; }
    const girar = i => mover(i, borrador[i].x, borrador[i].y, !borrador[i].v);
    if (n === 'girar' && elegido !== null) girar(elegido);
    if (n === 'casilla') {
      const aqui = barcosEn(borrador).get(c);
      if (aqui && aqui.i === elegido) girar(elegido);
      else if (aqui) elegido = aqui.i;
      else if (elegido !== null) mover(elegido, c % N.LADO, Math.floor(c / N.LADO), borrador[elegido].v);
    }
    sonido('toque');
    pintar();
  }
  nodo.addEventListener('click', tocar);

  return {
    actualizar(nueva) {
      v = nueva;
      if (v.id !== partida) { partida = v.id; borrador = v.flota; elegido = null; visto = ''; }
      // Sonido solo cuando hay un disparo nuevo.
      const marca = v.ultimo ? `${v.ultimo.j}:${v.ultimo.c}` : '';
      if (marca && marca !== visto) {
        sonido(v.fase === 'fin' ? 'fin' : v.ultimo.hundio !== null ? 'gol' : v.ultimo.toco ? 'golpe' : 'pared');
        if (v.ultimo.toco) vibrar(v.ultimo.hundio !== null ? 200 : 80);
      }
      nuevoTiro = !!marca && marca !== visto;
      visto = marca;
      pintar();
      nuevoTiro = false;
    },
    quitar() { nodo.removeEventListener('click', tocar); },
  };
}

// Contra la IA, en este mismo celular.
export function montarNaval(raiz, app) {
  const e = N.nuevo();
  let espera;
  raiz.innerHTML = `${app.cabecera}<div></div>`;
  const vistaNaval = crearNaval(raiz.lastElementChild, { ...app, nombres: [app.miNombre, 'la IA'], hacer });
  function refrescar() {
    // La IA coloca sola y dispara con una pausa para que se vea.
    if (e.fase === 'colocar' && !e.flotas[1]) N.aplicar(e, 1, { a: 'flota', barcos: N.flotaAlAzar() });
    vistaNaval.actualizar(N.vista(e, 0));
    if (e.fase === 'fin') app.alTerminarIA('naval', e.ganador === 0, e.id);
    clearTimeout(espera);
    if (e.fase === 'jugar' && e.turno === 1) espera = setTimeout(() => { N.aplicar(e, 1, { a: 'tiro', c: N.tiroIA(N.vista(e, 1)) }); refrescar(); }, 900);
  }
  function hacer(a) { if (N.aplicar(e, 0, a)) refrescar(); }
  refrescar();
  return () => { clearTimeout(espera); vistaNaval.quitar(); };
}
