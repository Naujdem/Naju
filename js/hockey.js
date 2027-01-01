// Pantallas del hockey de aire: elegir cómo jugar y la mesa.
import * as L from './hockey-logica.js';
import * as D from './datos.js';

let ultimo = { rival: 'pareja', humano: 0, nivel: 'normal' };
const DEDO = 28; // el mazo va un poco adelante del dedo para que se vea

// Dibuja la mesa. En un solo celular el de arriba lee girado; entre celulares, no.
export function pintarMesa(g, e, jugadores, { escala, ox, oy, girar = true }) {
  const circulo = (x, y, r, relleno, borde) => {
    g.beginPath(); g.arc(x, y, r, 0, 7);
    if (relleno) { g.fillStyle = relleno; g.fill(); }
    if (borde) { g.strokeStyle = borde; g.lineWidth = 4; g.stroke(); }
  };
  const raya = (x1, x2, y, color) => {
    g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.strokeStyle = color; g.lineWidth = 8; g.stroke();
  };
  g.clearRect(-ox / escala, -oy / escala, g.canvas.width, g.canvas.height);
  g.fillStyle = '#0b0718';
  g.fillRect(0, 0, L.W, L.H);
  g.strokeStyle = '#5a3fa0'; g.lineWidth = 4;
  g.strokeRect(2, 2, L.W - 4, L.H - 4);
  raya(0, L.W, L.H / 2, '#3a2870');
  circulo(L.W / 2, L.H / 2, 55, null, '#3a2870');
  raya((L.W - L.ARCO) / 2, (L.W + L.ARCO) / 2, L.H - 3, jugadores[0].color);
  raya((L.W - L.ARCO) / 2, (L.W + L.ARCO) / 2, 3, jugadores[1].color);
  jugadores.forEach((j, i) => {
    g.save();
    g.translate(L.W / 2, L.H / 2);
    if (i && girar) g.rotate(Math.PI);
    const abajo = i && !girar ? -1 : 1; // sin girar, el rival va arriba y derecho
    g.textAlign = 'center'; g.fillStyle = j.color;
    g.globalAlpha = .55; g.font = '48px Pixel, monospace'; g.fillText(e.goles[i], 0, abajo > 0 ? 130 : -110);
    g.globalAlpha = .8; g.font = '600 16px system-ui'; g.fillText(j.nombre, 0, abajo > 0 ? 155 : -85);
    g.restore();
  });
  e.mazos.forEach((m, i) => {
    circulo(m.x, m.y, L.MAZO - 2, jugadores[i].color + '55', jugadores[i].color);
    circulo(m.x, m.y, 12, jugadores[i].color);
  });
  if (e.ganador === null) circulo(e.disco.x, e.disco.y, L.DISCO - 2, '#f3f0ff', '#ffe14d');
}

export function montarHockey(raiz, app) {
  const { estado, esc, sonido, vibrar } = app;
  let cancelar = () => {};

  function elegir() {
    const nombres = estado.pareja.map(id => esc(D.perfil(estado, id).nombre));
    const opcion = (clave, valor, texto) =>
      `<button data-h="${clave}" data-v="${valor}" aria-pressed="${ultimo[clave] === valor}">${texto}</button>`;
    raiz.innerHTML = `${app.cabecera}
      <p>Gana quien llegue primero a ${L.META} goles.</p>
      <h3>¿Quién juega?</h3>
      <div class="fila">${opcion('rival', 'pareja', 'Los dos')}${opcion('rival', 'ia', 'Contra la IA')}</div>
      ${ultimo.rival === 'ia' ? `
        <div class="fila">${opcion('humano', 0, nombres[0])}${opcion('humano', 1, nombres[1])}</div>
        <h3>Nivel</h3>
        <div class="fila">${Object.entries(L.NIVELES).map(([k, n]) => opcion('nivel', k, n.nombre)).join('')}</div>`
        : `<p class="nota">Pongan el celular en la mesa: ${nombres[0]} abajo y ${nombres[1]} arriba.</p>`}
      <button class="principal" data-h="jugar">¡A jugar!</button>`;
  }

  function jugar() {
    const contraIA = ultimo.rival === 'ia';
    const ids = contraIA ? [estado.pareja[ultimo.humano], 'ia'] : [...estado.pareja];
    const jugadores = ids.map(id => (id === 'ia' ? { nombre: 'IA', color: '#b9aedd' } : D.perfil(estado, id)));
    raiz.innerHTML = `<div class="mesa-hockey"><canvas aria-label="Mesa de hockey de aire"></canvas>
      <button class="pausa" data-h="pausa" aria-label="Pausa">II</button><div class="velo" hidden></div></div>`;
    const mesa = raiz.querySelector('.mesa-hockey');
    const lienzo = mesa.querySelector('canvas');
    const velo = mesa.querySelector('.velo');
    const g = lienzo.getContext('2d');
    let e = L.nueva(), escala = 1, ox = 0, oy = 0, antes = 0, cuadro = 0, pausado = false, anotado = false;
    const dedos = new Map(); // puntero -> lado
    const destinos = e.mazos.map(m => ({ ...m }));
    let bloqueo = null;
    const noApagar = () => navigator.wakeLock?.request('screen').then(b => (bloqueo = b)).catch(() => {});

    function medir() {
      const r = mesa.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      lienzo.width = r.width * dpr;
      lienzo.height = r.height * dpr;
      escala = Math.min(r.width / L.W, r.height / L.H);
      ox = (r.width - L.W * escala) / 2;
      oy = (r.height - L.H * escala) / 2;
      g.setTransform(dpr * escala, 0, 0, dpr * escala, dpr * ox, dpr * oy);
      dibujar();
    }

    const dibujar = () => pintarMesa(g, e, jugadores, { escala, ox, oy });

    function paso(ahora) {
      const dt = Math.min((ahora - antes) / 1000 || 0, .033);
      antes = ahora;
      if (contraIA) destinos[1] = L.ia(e, dt, ultimo.nivel);
      const sucesos = L.avanzar(e, dt, destinos);
      if (sucesos.has('gol')) { sonido('gol'); vibrar(120); }
      else if (sucesos.has('golpe')) sonido('golpe');
      else if (sucesos.has('pared')) sonido('pared');
      dibujar();
      if (e.ganador !== null) return terminar();
      cuadro = requestAnimationFrame(paso);
    }
    const seguir = () => {
      pausado = false; velo.hidden = true; antes = performance.now();
      noApagar();
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(paso);
    };
    function pausar() {
      if (pausado || e.ganador !== null) return;
      pausado = true;
      cancelAnimationFrame(cuadro);
      dedos.clear();
      velo.innerHTML = `<div class="ficha"><h2>Pausa</h2><button class="principal" data-h="seguir">Seguir</button>
        <button data-h="otra">Empezar de nuevo</button><button data-h="salir">Salir</button></div>`;
      velo.hidden = false;
    }
    function terminar() {
      if (anotado) return;
      anotado = true;
      D.registrar(estado, { juego: 'hockey', jugadores: ids, ganador: ids[e.ganador] });
      app.guardar();
      sonido('fin'); vibrar(300);
      const m = D.marcador(estado);
      const titulo = `<h2>Ganó ${esc(jugadores[e.ganador].nombre)}</h2><p>${e.goles[e.ganador]} a ${e.goles[1 - e.ganador]}</p>`;
      velo.innerHTML = `<div class="ficha">
        ${contraIA ? titulo : `<div class="girado">${titulo}</div>`}
        <button class="principal" data-h="otra">Revancha</button><button data-h="salir">Salir</button>
        ${contraIA ? '<p class="nota">Las partidas contra la IA no cuentan en el marcador de pareja.</p>' : `${titulo}<p class="nota">Marcador de pareja: ${m.a} - ${m.b}</p>`}</div>`;
      velo.hidden = false;
    }

    function mover(ev) {
      const lado = dedos.get(ev.pointerId);
      if (lado === undefined) return;
      const r = lienzo.getBoundingClientRect();
      const x = (ev.clientX - r.left - ox) / escala, y = (ev.clientY - r.top - oy) / escala;
      destinos[lado] = L.limitar(lado, x, y + (lado ? DEDO : -DEDO));
    }
    lienzo.addEventListener('pointerdown', ev => {
      const r = lienzo.getBoundingClientRect();
      const lado = ev.clientY - r.top > r.height / 2 ? 0 : 1;
      if ((contraIA && lado === 1) || [...dedos.values()].includes(lado)) return;
      dedos.set(ev.pointerId, lado);
      try { lienzo.setPointerCapture(ev.pointerId); } catch {}
      mover(ev);
    });
    lienzo.addEventListener('pointermove', mover);
    for (const t of ['pointerup', 'pointercancel']) lienzo.addEventListener(t, ev => dedos.delete(ev.pointerId));

    const oculto = () => document.hidden && pausar();
    document.addEventListener('visibilitychange', oculto);
    addEventListener('resize', medir);
    cancelar = () => {
      cancelAnimationFrame(cuadro);
      document.removeEventListener('visibilitychange', oculto);
      removeEventListener('resize', medir);
      bloqueo?.release().catch(() => {});
      cancelar = () => {};
    };
    mesa.acciones = { pausa: pausar, seguir };
    medir();
    document.fonts?.load('48px Pixel').then(dibujar).catch(() => {});
    seguir();
  }

  function tocar(ev) {
    const b = ev.target.closest('[data-h]');
    if (!b) return;
    const { h, v } = b.dataset;
    if (h !== 'jugar') sonido('toque');
    if (h === 'rival' || h === 'nivel' || h === 'humano') {
      ultimo[h] = h === 'humano' ? Number(v) : v;
      return elegir();
    }
    if (h === 'jugar' || h === 'otra') { cancelar(); sonido('encender'); return jugar(); }
    if (h === 'salir') { location.hash = ''; return; }
    raiz.querySelector('.mesa-hockey').acciones[h]();
  }
  raiz.addEventListener('click', tocar);
  elegir();
  return () => { cancelar(); raiz.removeEventListener('click', tocar); };
}
