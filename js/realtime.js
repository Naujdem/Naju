// Un canal de difusión en el tiempo real de Supabase (tomado de Candileja). Se reconecta solo.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export function canalRealtime({ tema, alLlegar, alEstado = () => {}, Socket = globalThis.WebSocket, latido = 20000 }) {
  const topic = `realtime:${tema}`;
  const direccion = `${SUPABASE_URL.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE_KEY)}&vsn=1.0.0`;
  let ws, dentro = false, cerrado = false, ref = 0, intentos = 0, reintento, reloj, pendiente = false;
  const enviar = (t, event, payload) => ws?.readyState === 1 && ws.send(JSON.stringify({ topic: t, event, payload, ref: String(++ref), join_ref: '1' }));

  function soltar() {
    clearInterval(reloj);
    if (!ws) return;
    ws.onopen = ws.onmessage = ws.onclose = null;
    ws.close();
    ws = null;
    dentro = false;
  }
  function caida() {
    soltar();
    if (cerrado) return;
    alEstado(++intentos > 2 ? 'sin-servidor' : 'conectando');
    reintento = setTimeout(abrir, Math.min(1000 * intentos, 5000));
  }
  function abrir() {
    clearTimeout(reintento);
    soltar();
    if (cerrado) return;
    pendiente = false;
    ws = new Socket(direccion);
    ws.onopen = () => enviar(topic, 'phx_join', { config: { broadcast: { self: false }, private: false } });
    ws.onclose = caida;
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.topic === 'phoenix') { pendiente = false; return; }
      if (m.topic !== topic) return;
      if (m.event === 'phx_error' || m.event === 'phx_close') return caida();
      if (m.event === 'phx_reply' && !dentro) {
        if (m.payload.status !== 'ok') return caida();
        dentro = true;
        intentos = 0;
        return alEstado('listo');
      }
      if (m.event === 'broadcast') alLlegar(m.payload.payload);
    };
    reloj = setInterval(() => {
      if (pendiente) return caida(); // no contestó el latido anterior
      pendiente = true;
      enviar('phoenix', 'heartbeat', {});
    }, latido);
  }
  alEstado('conectando');
  abrir();

  return {
    enviar: payload => dentro && enviar(topic, 'broadcast', { type: 'broadcast', event: 'm', payload }),
    despertar() { if (!cerrado && (!ws || ws.readyState > 1)) { intentos = 0; abrir(); } },
    cerrar() { cerrado = true; clearTimeout(reintento); soltar(); },
  };
}
