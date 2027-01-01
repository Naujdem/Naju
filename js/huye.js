// Pantallas de Huye de la Candileja: elegir cuántos corren y la mesa con un carril por corredor.
import * as L from './huye-logica.js';
import { avatar } from './arte.js';
import { selector, elegirPuesto, quienes, anotar } from './puestos.js';

let ultimo = { puestos: 2, personas: 2 };
const SUELO = 32, PREPARAR = 1.8;
const IA_AVATAR = ['capibara', 'jaguar', 'colibri'];
const EXTRA_AVATAR = ['arepa', 'mariposa'];

const imagen = id => Object.assign(new Image(), {
  src: 'data:image/svg+xml,' + encodeURIComponent(avatar(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ')),
});

// Dibujos de los obstáculos; (0, 0) es el suelo bajo su centro.
const OBSTACULO = {
  piedra(g) { g.fillStyle = '#8d86a8'; g.beginPath(); g.moveTo(-15, 0); g.lineTo(-9, -22); g.lineTo(4, -28); g.lineTo(15, 0); g.fill(); },
  tronco(g) {
    g.fillStyle = '#8a5a33'; g.fillRect(-13, -28, 26, 28);
    g.fillStyle = '#d9a66a'; g.beginPath(); g.ellipse(0, -27, 13, 5, 0, 0, 7); g.fill();
  },
  gallina(g) {
    g.fillStyle = '#f3f0ff'; g.beginPath(); g.ellipse(2, -12, 14, 11, 0, 0, 7); g.arc(-9, -23, 7, 0, 7); g.fill();
    g.fillStyle = '#e23c3c'; g.fillRect(-12, -33, 7, 5);
    g.fillStyle = '#ff8a3d'; g.fillRect(-20, -24, 6, 4); g.fillRect(-2, -3, 3, 3); g.fillRect(6, -3, 3, 3);
  },
  // Los altos cuelgan desde arriba: hay que pasar por debajo.
  rama(g, arriba) {
    g.fillStyle = '#6b4526'; g.fillRect(-5, -arriba, 10, arriba - 38);
    g.fillStyle = '#3fae4a'; for (const [x, y, r] of [[-9, -40, 10], [7, -42, 12], [0, -52, 11]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  },
  murcielago(g, arriba, t) {
    const ala = Math.sin(t * 14) * 7;
    g.strokeStyle = '#5a3fa0'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -arriba); g.lineTo(0, -48); g.stroke();
    g.fillStyle = '#b48cff';
    g.beginPath(); g.moveTo(0, -46); g.lineTo(-22, -52 - ala); g.lineTo(-12, -38); g.lineTo(0, -34); g.lineTo(12, -38); g.lineTo(22, -52 - ala); g.fill();
    g.fillStyle = '#ffe14d'; g.fillRect(-5, -44, 3, 3); g.fillRect(2, -44, 3, 3);
  },
};

// La candileja: una bola de fuego que persigue por detrás.
function llama(g, t) {
  for (const [r, color] of [[19, '#ff5a36'], [13, '#ff8a3d'], [7, '#ffe14d']]) {
    const v = Math.sin(t * 11 + r) * 3;
    g.fillStyle = color;
    g.beginPath(); g.moveTo(-r - 14, -24 + v); g.quadraticCurveTo(-r, -24 - r, 0, -24 - r - v); g.arc(0, -24, r, -Math.PI / 2, Math.PI / 2); g.quadraticCurveTo(-r, -24 + r, -r - 14, -24 + v); g.fill();
  }
}

export function montarHuye(raiz, app) {
  const { estado, esc, sonido, vibrar } = app;
  let cancelar = () => {};

  function elegir() {
    raiz.innerHTML = `${app.cabecera}
      <p>Cada quien toca su carril para saltar y desliza hacia abajo para agacharse. Gana el último en pie.</p>
      ${selector(ultimo)}`;
  }

  function jugar() {
    const { puestos, personas } = ultimo;
    const jugadores = quienes(estado, ultimo);
    const caras = jugadores.map((p, j) => imagen(p.ia ? IA_AVATAR[j - personas] : p.avatar ?? EXTRA_AVATAR[j - 2]));
    // Carriles de arriba abajo; los de la mitad de arriba se leen desde el otro lado.
    const orden = { 2: [1, 0], 3: [1, 2, 0], 4: [3, 1, 2, 0] }[puestos];
    const girado = fila => fila < Math.floor(puestos / 2);
    raiz.innerHTML = `<div class="mesa-hockey pista"><canvas aria-label="Carrera: huye de la Candileja"></canvas>
      <button class="pausa" data-r="pausa" aria-label="Pausa" style="top:${puestos === 3 ? 33.3 : 50}%">II</button><div class="velo" hidden></div></div>`;
    const mesa = raiz.querySelector('.pista');
    const lienzo = mesa.querySelector('canvas');
    const velo = mesa.querySelector('.velo');
    const g = lienzo.getContext('2d');
    const e = L.nuevo(puestos, personas);
    let ancho = 1, alto = 1, dpr = 1, antes = 0, cuadro = 0, espera = PREPARAR, pausado = false, fin = 0, bloqueo = null;
    const noApagar = () => navigator.wakeLock?.request('screen').then(b => (bloqueo = b)).catch(() => {});

    function medir() {
      const r = lienzo.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2);
      ancho = r.width; alto = r.height;
      lienzo.width = ancho * dpr; lienzo.height = alto * dpr;
      dibujar();
    }

    function dibujar() {
      const h = alto / puestos, k = Math.min(ancho / L.ANCHO, h / 150);
      const W = ancho / k, H = h / k;
      orden.forEach((j, fila) => {
        const c = e.corredores[j], { nombre, color } = jugadores[j];
        g.setTransform(dpr, 0, 0, dpr, 0, fila * h * dpr);
        if (girado(fila)) { g.translate(ancho, h); g.rotate(Math.PI); }
        g.save();
        g.beginPath(); g.rect(0, 0, ancho, h); g.clip();
        g.scale(k, k);
        g.fillStyle = '#0b0718'; g.fillRect(0, 0, W, H);
        const suelo = H - SUELO;
        g.fillStyle = '#2d1d57';
        for (let x = -(e.recorrido * .25 % 130); x < W; x += 130) { g.beginPath(); g.moveTo(x, suelo); g.lineTo(x + 65, suelo - 55); g.lineTo(x + 130, suelo); g.fill(); }
        g.fillStyle = color; g.fillRect(0, suelo, W, 3);
        g.fillStyle = '#5a3fa0';
        for (let x = -(e.recorrido % 40); x < W; x += 40) g.fillRect(x, suelo + 6, 16, 2);
        // El nombre va en el suelo, para que no se junte con el del carril vecino.
        g.fillStyle = color; g.textAlign = 'left';
        g.font = '600 14px system-ui'; g.fillText(nombre, 8, suelo + 25);
        g.textAlign = 'right'; g.font = '11px Pixel, monospace'; g.fillText(`${c.metros} m`, W - 8, suelo + 25);
        g.translate(0, suelo);
        for (const o of e.obstaculos) {
          g.save(); g.translate(o.x, 0); OBSTACULO[o.tipo](g, suelo, e.t); g.restore();
        }
        // Quien cae queda atrapado por la llama.
        g.save(); g.translate(c.vivo ? 22 : L.X, 0); llama(g, e.t); g.restore();
        if (c.vivo && caras[j].complete) {
          const y = L.altura(c), alza = c.agachado ? 24 : 44;
          const trote = y || c.agachado ? 0 : Math.abs(Math.sin(e.recorrido / 14)) * 3;
          g.drawImage(caras[j], L.X - 22, -alza - y - trote, 44, alza);
        }
        g.textAlign = 'center'; g.fillStyle = '#f3f0ff';
        const aviso = espera > 0 ? 'Prepárate…' : c.vivo ? '' : '¡Atrapado!';
        if (aviso) g.fillText(aviso, W / 2, -Math.min(suelo / 2, 90) - 12);
        g.restore();
        g.fillStyle = '#5a3fa0'; g.fillRect(0, h - 2, ancho, 2);
      });
    }

    function paso(ahora) {
      const dt = Math.min((ahora - antes) / 1000 || 0, .05);
      antes = ahora;
      if (espera > 0) {
        espera -= dt;
        if (espera <= 0) sonido('encender');
      } else {
        const s = L.avanzar(e, dt);
        if (s.has('caida')) { sonido('no'); vibrar(150); }
      }
      dibujar();
      if (e.fase === 'fin') return terminar();
      cuadro = requestAnimationFrame(paso);
    }
    const seguir = () => {
      pausado = false; velo.hidden = true; espera = PREPARAR; antes = performance.now();
      noApagar();
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(paso);
    };
    function pausar() {
      if (pausado || e.fase === 'fin') return;
      pausado = true;
      cancelAnimationFrame(cuadro);
      dedos.clear();
      velo.innerHTML = `<div class="ficha"><h2>Pausa</h2><button class="principal" data-r="seguir">Seguir</button>
        <button data-r="otra">Empezar de nuevo</button><button data-r="salir">Salir</button></div>`;
      velo.hidden = false;
    }
    function terminar() {
      anotar(app, 'huye', personas, e.ganador);
      sonido('fin'); vibrar(300);
      const metros = Math.max(...e.corredores.map(c => c.metros));
      velo.innerHTML = `<div class="ficha"><h2>${e.ganador === null ? '¡Empate!' : `Ganó ${esc(jugadores[e.ganador].nombre)}`}</h2><p>${metros} m</p>
        <button class="principal" data-r="otra">Revancha</button><button data-r="salir">Salir</button></div>`;
      // Un momento antes de mostrar los botones, para que no los toque un dedo apurado.
      fin = setTimeout(() => (velo.hidden = false), 900);
    }

    const dedos = new Map(); // puntero -> { puesto, y, sentido }
    lienzo.addEventListener('pointerdown', ev => {
      const r = lienzo.getBoundingClientRect();
      const fila = Math.min(puestos - 1, Math.max(0, Math.floor((ev.clientY - r.top) / (r.height / puestos))));
      const j = orden[fila];
      if (j >= personas || pausado || espera > 0) return;
      ev.preventDefault();
      dedos.set(ev.pointerId, { j, y: ev.clientY, sentido: girado(fila) ? -1 : 1 });
      try { lienzo.setPointerCapture(ev.pointerId); } catch {}
      // Salta al tocar, sin esperar; si el dedo baja, se cambia por agacharse.
      if (L.saltar(e, j)) sonido('toque');
    });
    lienzo.addEventListener('pointermove', ev => {
      const d = dedos.get(ev.pointerId);
      if (d && (ev.clientY - d.y) * d.sentido > 18) { L.agachar(e, d.j); dedos.delete(ev.pointerId); }
    });
    for (const t of ['pointerup', 'pointercancel']) lienzo.addEventListener(t, ev => dedos.delete(ev.pointerId));

    const oculto = () => document.hidden && pausar();
    document.addEventListener('visibilitychange', oculto);
    addEventListener('resize', medir);
    cancelar = () => {
      cancelAnimationFrame(cuadro);
      clearTimeout(fin);
      document.removeEventListener('visibilitychange', oculto);
      removeEventListener('resize', medir);
      bloqueo?.release().catch(() => {});
      cancelar = () => {};
    };
    mesa.acciones = { pausa: pausar, seguir };
    medir();
    seguir();
  }

  function alTocar(ev) {
    const b = ev.target.closest('[data-r]');
    if (!b) return;
    const { r, v } = b.dataset;
    if (r !== 'jugar') sonido('toque');
    if (r === 'puestos' || r === 'personas') { elegirPuesto(ultimo, r, v); return elegir(); }
    if (r === 'jugar' || r === 'otra') { cancelar(); sonido('encender'); return jugar(); }
    if (r === 'salir') { location.hash = ''; return; }
    raiz.querySelector('.pista').acciones[r]();
  }
  raiz.addEventListener('click', alTocar);
  elegir();
  return () => { cancelar(); raiz.removeEventListener('click', alTocar); };
}
