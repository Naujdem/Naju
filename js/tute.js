// La pantalla del tute: recibe una vista y manda acciones.
import * as T from './tute-logica.js';

const COLOR = ['#b8860b', '#c8202f', '#1f62d6', '#2e7d32'];
const PALO = [
  '<circle cx="12" cy="12" r="10" fill="#f2bd0c" stroke="#8a6400" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="#c8202f"/>',
  '<path d="M4 3h16q0 10-6 12v4h5v3H5v-3h5v-4Q4 13 4 3z" fill="#c8202f"/><path d="M6 6h12" stroke="#f2bd0c" stroke-width="2"/>',
  '<path d="M12 1l3 5v10H9V6z" fill="#5b8fe0" stroke="#1f3f80"/><path d="M5 16h14v2.5H5zM10.500 18h3v5h-3z" fill="#1f3f80"/>',
  '<path d="M7 22L5 19 13 8q-2-5 4-7t5 4-7 5z" fill="#8a5a33"/><circle cx="17" cy="5" r="2.500" fill="#3fae4a"/><circle cx="10" cy="15" r="1.800" fill="#3fae4a"/>',
];
const simbolo = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${PALO[p]}</svg>`;

function carta(c, extra = '', atributos = '', etiqueta = 'button') {
  return `<${etiqueta} class="fr es ${extra}" style="color:${COLOR[c.p]}" ${atributos} aria-label="${T.nombreCarta(c)}"><b>${c.v}</b>${simbolo(c.p)}<small>${c.v >= 10 || c.v === 1 ? T.NOMBRE[c.v] : ''}</small></${etiqueta}>`;
}

export function crearTute(nodo, { nombres, hacer, sonido, vibrar, esc }) {
  let v = null, visto = '';
  const n = () => nombres.length;
  const bando = k => (n() === 4 ? `${esc(nombres[k * 2])} y ${esc(nombres[k * 2 + 1])}` : esc(nombres[k]));
  const quien = j => (j === v.yo ? 'Tú' : esc(nombres[j]));

  function noticia() {
    const u = v.noticia;
    if (!u) return `Triunfan ${T.PALOS[v.pinta.p]}.`;
    const di = (a, b) => (u.j === v.yo ? a : b);
    if (u.que === 'canto') return `${quien(u.j)} ${di('cantaste', 'cantó')} las ${u.vale === 40 ? 'cuarenta' : 'veinte'} en ${T.PALOS[u.palo]}.`;
    if (u.que === 'tute') return `¡Tute de ${quien(u.j)}!`;
    if (u.que === 'cambio') return `${quien(u.j)} ${di('cambiaste', 'cambió')} la carta de triunfo.`;
    if (u.que === 'baza') return `${quien(u.gano)} ${u.gano === v.yo ? 'ganaste' : 'ganó'} la baza${u.vale ? ` (+${u.vale})` : ''}.`;
    return `${quien(u.j)} ${di('tiraste', 'tiró')} ${T.nombreCarta(u.carta)}.`;
  }

  function pintar() {
    const fin = v.fase === 'fin';
    const meToca = !fin && v.turno === v.yo;
    const miBando = v.yo < 0 ? -1 : T.equipo(n(), v.yo);
    const titulo = fin ? (v.ganador === miBando ? '¡Ganaste!' : `${n() === 4 ? 'Ganan' : 'Ganó'} ${bando(v.ganador)}`)
      : meToca ? 'Tu turno' : `Turno de ${esc(nombres[v.turno])}`;
    // Mientras no empiece otra baza, se sigue viendo la anterior.
    const mesa = v.baza.length ? v.baza : v.ultima?.baza ?? [];
    nodo.innerHTML = `<div class="espantada n51 tute">
      <h2 role="status">${titulo}</h2>
      <p class="turnos">${v.puntos.map((p, k) => `<span class="${!fin && T.equipo(n(), v.turno) === k ? 'toca' : ''}">${bando(k)}: ${p}</span>`).join('')}</p>
      <p class="aviso">${noticia()}</p>
      <div class="centro">
        <div>${carta(v.pinta, v.mazo ? '' : 'vieja', '', 'span')}<small>${v.mazo ? `Triunfo · ${v.mazo} en el mazo` : `Triunfo: ${T.PALOS[v.pinta.p]}`}</small></div>
        ${mesa.map(x => `<div>${carta(x.c, v.baza.length ? '' : 'vieja', '', 'span')}<small>${quien(x.j)}</small></div>`).join('')}
      </div>
      ${v.cantables.map(p => `<button class="principal" data-cantar="${p}">Cantar las ${p === v.pinta.p ? 'cuarenta' : 'veinte'} en ${T.PALOS[p]}</button>`).join('')}
      ${v.tute ? '<button class="principal" data-e="tute">¡Tute!</button>' : ''}
      ${v.cambiar ? '<button data-e="cambiar">Cambiar la carta de triunfo</button>' : ''}
      <div class="mano">${v.mano.map(c => carta(c, '', `data-n="${c.n}" ${v.jugables.includes(c.n) ? '' : 'disabled'}`)).join('')}</div>
      ${fin ? '<button class="principal" data-e="revancha">Revancha</button>'
        : `<p class="nota">${meToca ? (v.mazo || !v.baza.length ? 'Tira la carta que quieras.' : 'Hay que seguir el palo, montar si se puede, o tirar triunfo.') : '&nbsp;'}</p>`}
    </div>`;
  }

  function tocar(ev) {
    const b = ev.target.closest('[data-e], [data-n], [data-cantar]');
    if (!b || !v || b.disabled) return;
    const { e, n: id, cantar } = b.dataset;
    if (cantar !== undefined) return hacer({ a: 'cantar', palo: Number(cantar) });
    if (e) return hacer({ a: e });
    hacer({ a: 'tirar', n: Number(id) });
  }
  nodo.addEventListener('click', tocar);

  return {
    actualizar(nueva) {
      v = nueva;
      const marca = `${v.id}:${v.jugada}`;
      if (marca !== visto && v.jugada) {
        const q = v.noticia.que;
        sonido(v.fase === 'fin' ? 'fin' : q === 'canto' ? 'gol' : q === 'baza' ? 'ficha' : 'golpe');
        if (v.fase === 'fin' || (v.turno === v.yo)) vibrar(v.fase === 'fin' ? 200 : 40);
      }
      visto = marca;
      pintar();
    },
    quitar() { nodo.removeEventListener('click', tocar); },
  };
}
