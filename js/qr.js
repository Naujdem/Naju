// Enlazar dos celulares sin datos (WebRTC, tomado de Candileja): los códigos se pasan por QR, sin servidor.
// Se dibuja en una capa aparte para que la sala pueda cambiar por debajo sin apagar la cámara.
const pasar = (datos, filtro) => new Response(new Blob([datos]).stream().pipeThrough(filtro)).arrayBuffer();
async function empacar(d) {
  const bytes = await pasar(JSON.stringify({ t: d.type, s: d.sdp }), new CompressionStream('deflate-raw'));
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}
async function desempacar(texto, tipo) {
  const bytes = Uint8Array.from(atob(texto.trim()), c => c.charCodeAt(0));
  const { t, s } = JSON.parse(new TextDecoder().decode(await pasar(bytes, new DecompressionStream('deflate-raw'))));
  if (t !== tipo) throw new Error(tipo === 'offer' ? 'ese no es el código de quien crea' : 'ese no es el código de respuesta');
  return { type: t, sdp: s };
}

// crear: true en el anfitrión. alEnlazar(canal, pc) cuando queda conectado. Devuelve cómo cancelar.
export function parear({ crear, alEnlazar, alCancelar }) {
  const capa = document.createElement('div');
  capa.className = 'velo capa-qr';
  document.body.append(capa);
  let pc, camara, cerrado = false, vuelta = 0;

  const apagar = () => { camara?.getTracks().forEach(t => t.stop()); camara = null; };
  function cerrar(soltar = true) {
    if (cerrado) return;
    cerrado = true;
    vuelta++;
    apagar();
    capa.remove();
    if (soltar) pc?.close();
  }
  function vista(html) {
    apagar();
    capa.innerHTML = `<div class="ficha">${html}<button data-q="cancelar">Cancelar</button></div>`;
    capa.querySelector('[data-q=cancelar]').onclick = () => { cerrar(); alCancelar?.(); };
  }
  function fallo(texto) {
    if (cerrado) return;
    pc?.close();
    vista(`<h2>No se pudo</h2><p>${texto}</p><p class="nota">Revisen que estén en la misma zona WiFi.</p><button class="principal" data-q="otra">Intentar de nuevo</button>`);
    capa.querySelector('[data-q=otra]').onclick = intentar;
  }
  const mostrar = (titulo, codigo, boton = '') => vista(`<h2>${titulo}</h2>
    <img class="qr" alt="Código QR" src="${dibujar(codigo)}">${boton}
    <details><summary>Sin cámara</summary><textarea readonly rows="3">${codigo}</textarea></details>`);
  function dibujar(codigo) {
    const qr = globalThis.qrcode(0, 'L');
    qr.addData(codigo);
    qr.make();
    return qr.createDataURL(4, 16);
  }

  async function leer(titulo, alLeer) {
    vista(`<h2>${titulo}</h2><video class="visor" playsinline muted></video>
      <details><summary>Sin cámara</summary><textarea rows="3" placeholder="Pega aquí el código"></textarea><button data-q="usar">Usar código</button></details>`);
    const mia = ++vuelta;
    let hecho = false;
    const usar = texto => {
      if (hecho) return;
      hecho = true;
      apagar();
      alLeer(texto).catch(e => fallo(`Algo falló: ${e.message}`));
    };
    capa.querySelector('[data-q=usar]').onclick = () => usar(capa.querySelector('textarea').value);
    const video = capa.querySelector('video');
    try {
      const flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (mia !== vuelta || hecho) return flujo.getTracks().forEach(t => t.stop());
      camara = flujo;
      video.srcObject = flujo;
      await video.play();
    } catch { video.replaceWith('No se pudo abrir la cámara. Usa "Sin cámara".'); return; }
    const lienzo = document.createElement('canvas');
    const dibujo = lienzo.getContext('2d', { willReadFrequently: true });
    (function mirar() {
      if (mia !== vuelta || hecho || !video.isConnected) return;
      if (video.videoWidth) {
        lienzo.width = video.videoWidth;
        lienzo.height = video.videoHeight;
        dibujo.drawImage(video, 0, 0);
        const img = dibujo.getImageData(0, 0, lienzo.width, lienzo.height);
        const qr = globalThis.jsQR(img.data, img.width, img.height);
        if (qr?.data) return usar(qr.data);
      }
      setTimeout(mirar, 150);
    })();
  }

  // Espera a tener todas las direcciones antes de mostrar el código.
  const reunir = () => new Promise(listo => {
    if (pc.iceGatheringState === 'complete') return listo();
    pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && listo());
    setTimeout(listo, 3000);
  });

  function usar(canal) {
    canal.onopen = () => {
      const enlace = pc;
      enlace.onconnectionstatechange = null;
      cerrar(false);
      alEnlazar(canal, enlace);
    };
  }

  async function intentar() {
    vista('<h2>Preparando…</h2>');
    try {
      // Con el permiso de cámara dado, el navegador comparte la dirección local y es más fácil enlazarse.
      try { (await navigator.mediaDevices.getUserMedia({ video: true })).getTracks().forEach(t => t.stop()); } catch {}
      if (cerrado) return;
      pc = new RTCPeerConnection({ iceServers: [] });
      pc.onconnectionstatechange = () => pc.connectionState === 'failed' && fallo('No se pudieron enlazar.');
      if (crear) {
        usar(pc.createDataChannel('naju'));
        await pc.setLocalDescription(await pc.createOffer());
        await reunir();
        mostrar('1. Que escaneen este código', await empacar(pc.localDescription), '<button class="principal" data-q="seguir">2. Leer su respuesta</button>');
        capa.querySelector('[data-q=seguir]').onclick = () => leer('Escanea la respuesta', async texto => {
          await pc.setRemoteDescription(await desempacar(texto, 'answer'));
          vista('<h2>Enlazando…</h2>');
        });
      } else {
        pc.ondatachannel = e => usar(e.channel);
        await leer('Escanea el código de quien crea', async texto => {
          await pc.setRemoteDescription(await desempacar(texto, 'offer'));
          await pc.setLocalDescription(await pc.createAnswer());
          await reunir();
          mostrar('Que escaneen tu respuesta', await empacar(pc.localDescription));
        });
      }
    } catch (e) { fallo(`Algo falló: ${e.message}`); }
  }

  intentar();
  return () => cerrar();
}
