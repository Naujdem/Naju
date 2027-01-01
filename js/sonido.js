// Sonidos de arcade hechos con Web Audio (idea tomada de Candileja): no hay archivos que descargar.
// Cada nota: [inicio, duración, frecuencia, frecuencia final].
const SONIDOS = {
  toque: [[0, .05, 660, 520]],
  atras: [[0, .07, 440, 300]],
  encender: [[0, .08, 220, 440], [.08, .08, 440, 880], [.16, .18, 880, 880]],
  ficha: [[0, .07, 988, 988], [.07, .22, 1319, 1319]],
  golpe: [[0, .05, 320, 180]],
  pared: [[0, .03, 160, 120]],
  gol: [[0, .1, 523, 523], [.1, .1, 659, 659], [.2, .25, 1047, 1047]],
  fin: [[0, .15, 523, 523], [.16, .15, 659, 659], [.32, .15, 784, 784], [.48, .5, 1047, 1047]],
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
