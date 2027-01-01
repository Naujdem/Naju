// Canal común: avisa qué amigos tienen la app abierta y lleva las invitaciones (tomado de Candileja).
import { canalRealtime } from './realtime.js';

export function crearLobby({ id, nombre, amigos, alCambiar, alInvitar, Socket }) {
  const vistos = new Map();
  let canal = null, invitacion = null;
  const enLinea = otro => Date.now() - (vistos.get(otro) ?? 0) < 12000;
  const latir = () => {
    canal?.enviar({ de: id, tipo: 'aqui' });
    if (invitacion) canal?.enviar({ de: id, tipo: 'invita', nombre: nombre(), ...invitacion });
  };
  function revisar() {
    // Sin amigos no hay a quién avisar: no se gasta conexión.
    if (!Object.keys(amigos()).length) { canal?.cerrar(); canal = null; return; }
    canal ??= canalRealtime({
      tema: 'naju-lobby', Socket,
      alEstado: e => e === 'listo' && latir(),
      alLlegar(m) {
        if (!amigos()[m.de]) return; // solo se atiende a los amigos
        const nuevo = !enLinea(m.de);
        vistos.set(m.de, Date.now());
        if (nuevo) { alCambiar(); latir(); }
        if (m.tipo === 'invita' && m.para === id) alInvitar(m);
      },
    });
    canal.despertar();
  }
  const reloj = setInterval(() => {
    revisar();
    latir();
    for (const otro of vistos.keys()) if (!enLinea(otro)) { vistos.delete(otro); alCambiar(); }
  }, 5000);
  revisar();
  return {
    enLinea, revisar,
    // { para, codigo }, o null para dejar de invitar.
    invitar(x) { invitacion = x; latir(); },
    cerrar() { clearInterval(reloj); canal?.cerrar(); },
  };
}
