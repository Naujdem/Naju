// La sala de "Jugar juntos": hasta 4 celulares. No toca la pantalla ni sabe cómo viajan los mensajes.
// El anfitrión guarda el juego y le manda a cada quien solo lo que puede ver.
export const CUPO = 4;

export function crearSala({ anfitrion, yo, juegos, transporte, alCambiar, cada = 2000, silencio = 8000 }) {
  const gente = new Map(); // solo en el anfitrión: id -> { id, nombre, avatar, color, oido }
  let partida = null;      // solo en el anfitrión: { juego, jugadores, estado }
  let rev = 0, cerrada = false, oido = 0;
  const s = { anfitrion, gente: [], juego: null, jugadores: [], vista: null, aviso: '', enLinea: false };

  const avisar = () => !cerrada && alCambiar(s);
  const vivo = g => g.id === yo.id || Date.now() - g.oido < silencio;
  const lista = () => [yo, ...gente.values()].map(({ id, nombre, avatar, color }) => ({ id, nombre, avatar, color, enLinea: id === yo.id || vivo(gente.get(id)) }));
  const vistaDe = id => {
    const puesto = partida?.jugadores.indexOf(id) ?? -1;
    return puesto < 0 ? null : juegos[partida.juego].vista(partida.estado, puesto);
  };
  const datos = id => ({ t: 'sala', rev, gente: lista(), juego: partida?.juego ?? null, jugadores: partida?.jugadores ?? [], vista: vistaDe(id) });

  function publicar() {
    rev++;
    for (const id of gente.keys()) t.mandar(id, datos(id));
    Object.assign(s, { gente: lista(), juego: partida?.juego ?? null, jugadores: partida?.jugadores ?? [], vista: vistaDe(yo.id), enLinea: gente.size > 0 });
    avisar();
  }

  function accion(id, a) {
    const puesto = partida?.jugadores.indexOf(id) ?? -1;
    if (puesto >= 0 && juegos[partida.juego].aplicar(partida.estado, puesto, a)) publicar();
  }

  function llega(m) {
    if (cerrada || !m) return;
    if (anfitrion) {
      if (!m.de || m.de === yo.id) return;
      const g = gente.get(m.de);
      if (m.t === 'adios') {
        if (gente.delete(m.de)) { s.aviso = `${g.nombre} salió de la sala.`; if (partida?.jugadores.includes(m.de)) partida = null; publicar(); }
        return;
      }
      if (m.t === 'hola') {
        if (!g && gente.size >= CUPO - 1) return t.mandar(m.de, { t: 'llena' });
        const cambio = !g || !vivo(g);
        gente.set(m.de, { ...m.perfil, id: m.de, oido: Date.now() });
        if (cambio) { s.aviso = ''; return publicar(); }
        return t.mandar(m.de, m.rev === rev ? { t: 'eco' } : datos(m.de));
      }
      if (m.t === 'accion' && g) { g.oido = Date.now(); accion(m.de, m.accion); }
      if (m.t === 'vivo' && g) {
        g.oido = Date.now();
        const puesto = partida?.jugadores.indexOf(m.de) ?? -1;
        if (puesto >= 0) s.alVivo?.(m.d, puesto);
      }
      return;
    }
    oido = Date.now();
    const volvio = !s.enLinea;
    s.enLinea = true;
    if (m.t === 'vivo') { s.alVivo?.(m.d, 0); if (volvio) avisar(); return; }
    if (m.t === 'llena') { s.aviso = 'La sala ya está llena.'; s.enLinea = false; return avisar(); }
    if (m.t === 'adios') { s.aviso = 'Quien creó la sala salió.'; s.enLinea = false; s.juego = s.vista = null; return avisar(); }
    if (m.t === 'sala' && m.rev >= rev) {
      rev = m.rev;
      Object.assign(s, { gente: m.gente, juego: m.juego, jugadores: m.jugadores, vista: m.vista, aviso: '' });
      return avisar();
    }
    if (volvio) avisar();
  }

  const saludar = () => t.mandar(null, { t: 'hola', de: yo.id, rev, perfil: { nombre: yo.nombre, avatar: yo.avatar, color: yo.color } });

  const t = transporte(llega);
  function latir() {
    if (!anfitrion) {
      saludar();
      if (s.enLinea && Date.now() - oido >= silencio) { s.enLinea = false; s.aviso = 'Sin señal, esperando…'; avisar(); }
    } else if (lista().some((g, i) => g.enLinea !== s.gente[i]?.enLinea)) publicar();
  }
  const reloj = setInterval(latir, cada);
  s.gente = anfitrion ? lista() : [];

  return Object.assign(s, {
    transporte: t,
    yo: yo.id,
    // Solo el anfitrión: juegan él y los siguientes en orden de llegada.
    empezar(juego) {
      const j = juegos[juego];
      if (!anfitrion || !j) return false;
      const jugadores = lista().filter(g => g.enLinea).slice(0, j.maximo).map(g => g.id);
      if (jugadores.length < j.minimo) return false;
      partida = { juego, jugadores, estado: j.nuevo(jugadores.length) };
      publicar();
      return true;
    },
    terminar() { if (anfitrion) { partida = null; publicar(); } },
    hacer(a) { if (anfitrion) accion(yo.id, a); else t.mandar(null, { t: 'accion', de: yo.id, accion: a }); },
    // Para juegos en tiempo real: va directo entre jugadores, sin pasar por el estado de la sala.
    vivo(d) {
      if (cerrada) return;
      if (!anfitrion) return t.mandar(null, { t: 'vivo', de: yo.id, d });
      for (const id of partida?.jugadores ?? []) if (id !== yo.id) t.mandar(id, { t: 'vivo', d });
    },
    saludar() { t.despertar?.(); if (!anfitrion) saludar(); },
    cerrar() {
      if (cerrada) return;
      if (anfitrion) for (const id of gente.keys()) t.mandar(id, { t: 'adios' });
      else t.mandar(null, { t: 'adios', de: yo.id });
      cerrada = true;
      clearInterval(reloj);
      t.cerrar();
    },
  });
}
