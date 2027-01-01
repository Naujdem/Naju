// Sonidos de arcade hechos con Web Audio (idea tomada de Candileja): no hay archivos que descargar.
// Cada nota: [inicio, duración, frecuencia, frecuencia final].
const SONIDOS = {
  toque: [[0, .05, 660, 520]],
  atras: [[0, .07, 440, 300]],
  encender: [[0, .08, 220, 440], [.08, .08, 440, 880], [.16, .18, 880, 880]],
  ficha: [[0, .07, 988, 988], [.07, .22, 1319, 1319]],
  no: [[0, .09, 180, 180], [.12, .12, 150, 150]],
};
let ctx;
export function sonar(nombre) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') ctx.resume();
    for (const [inicio, dura, freq, final] of SONIDOS[nombre]) {
      const t = ctx.currentTime + inicio;
      const gana = ctx.createGain(), osc = ctx.createOscillator();
      gana.gain.setValueAtTime(.0001, t);
      gana.gain.exponentialRampToValueAtTime(.08, t + .01);
      gana.gain.exponentialRampToValueAtTime(.0001, t + dura);
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(final, t + dura);
      osc.connect(gana).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dura);
    }
  } catch {}
}
