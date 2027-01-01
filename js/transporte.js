// Cómo viajan los mensajes de una sala. Los dos transportes tienen la misma forma:
// mandar(para, m), cerrar(); y avisan con alLlegar(m). En estrella: los invitados solo hablan con el anfitrión.
import { canalRealtime } from './realtime.js';

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin 0, O, 1, I ni L, que se confunden
export const LARGO = 5;
export const nuevoCodigo = (azar = Math.random) => Array.from({ length: LARGO }, () => LETRAS[Math.floor(azar() * LETRAS.length)]).join('');
export const limpiarCodigo = t => [...String(t).toUpperCase()].filter(x => LETRAS.includes(x)).join('').slice(0, LARGO);

export function porInternet({ codigo, anfitrion, id, alLlegar, alEstado, Socket }) {
  const canal = canalRealtime({
    tema: `naju-${codigo}`, Socket, alEstado,
    alLlegar(s) {
      if (s.jefe === anfitrion || (s.para && s.para !== id)) return;
      alLlegar(s.m);
    },
  });
  return {
    mandar: (para, m) => canal.enviar({ jefe: anfitrion, para, m }),
    despertar: canal.despertar,
    cerrar: canal.cerrar,
  };
}

// Sin datos: cada enlace es un canal WebRTC ya abierto (ver qr.js). El anfitrión tiene uno por invitado.
export function porCercania({ anfitrion, alLlegar }) {
  const enlaces = new Set(), de = new Map(); // id del invitado -> su enlace
  let jefe = null;
  const soltar = e => {
    if (!e) return;
    enlaces.delete(e);
    e.canal.onmessage = e.canal.onclose = null;
    e.canal.close();
    e.pc?.close();
  };
  const escribir = (e, m) => e?.canal.readyState === 'open' && e.canal.send(JSON.stringify(m));
  return {
    agregar(canal, pc) {
      const enlace = { canal, pc };
      if (!anfitrion) { soltar(jefe); jefe = enlace; }
      enlaces.add(enlace);
      canal.onclose = () => enlaces.delete(enlace);
      canal.onmessage = ev => {
        const m = JSON.parse(ev.data);
        if (anfitrion && m.de) {
          if (de.get(m.de) !== enlace) soltar(de.get(m.de));
          de.set(m.de, enlace);
        }
        alLlegar(m);
      };
    },
    mandar: (para, m) => escribir(anfitrion ? de.get(para) : jefe, m),
    despertar() {},
    // Un momento antes de cortar, para que alcance a salir el "adiós".
    cerrar() { setTimeout(() => [...enlaces].forEach(soltar), 100); },
  };
}
