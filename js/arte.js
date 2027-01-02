// Dibujos propios en SVG: avatares e íconos de las máquinas.
const svg = (d, clase = '') => `<svg class="${clase}" viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
const ojos = (x1, x2, y) => [x1, x2].map(x => `<circle cx="${x}" cy="${y}" r="3.2" fill="#fff"/><circle cx="${x}" cy="${y}" r="1.6" fill="#141024"/>`).join('');

const AVATAR = {
  rana: `<circle cx="15" cy="15" r="7" fill="#f7c325"/><circle cx="33" cy="15" r="7" fill="#f7c325"/><ellipse cx="24" cy="29" rx="18" ry="14" fill="#f7c325"/>${ojos(15, 33, 15)}<path d="M13 31q11 9 22 0" fill="none" stroke="#141024" stroke-width="2.5" stroke-linecap="round"/>`,
  tucan: `<circle cx="19" cy="24" r="17" fill="#1d1b2e" stroke="#fff" stroke-width="1"/><path d="M8 26q6 14 18 12 2-10-6-18z" fill="#fff3c4"/><path d="M22 17q20-6 25 9-13-1-25 4z" fill="#ff8a3d"/><path d="M36 14q9 3 11 12-5 0-9-1z" fill="#e23c3c"/>${ojos(18, 18, 18)}`,
  arepa: `<ellipse cx="24" cy="26" rx="20" ry="17" fill="#f6d58a" stroke="#b9822f" stroke-width="2"/><path d="M12 16l6 4M28 12l5 5M34 30l5 3M10 30l5 2" stroke="#b9822f" stroke-width="3" stroke-linecap="round"/>${ojos(18, 30, 25)}<path d="M19 33q5 4 10 0" fill="none" stroke="#141024" stroke-width="2" stroke-linecap="round"/>`,
  capibara: `<circle cx="12" cy="13" r="5" fill="#8a5a33"/><circle cx="36" cy="13" r="5" fill="#8a5a33"/><rect x="8" y="12" width="32" height="30" rx="12" fill="#b57a45"/><rect x="13" y="28" width="22" height="14" rx="7" fill="#8a5a33"/>${ojos(16, 32, 22)}<path d="M20 34v2M28 34v2" stroke="#141024" stroke-width="2.5" stroke-linecap="round"/>`,
  mariposa: `<path d="M23 22C14 4 0 8 5 21c3 8 12 7 18 3zM25 22c9-18 23-14 18-1-3 8-12 7-18 3z" fill="#2f9bff"/><path d="M23 26c-12-2-17 6-12 12s11 0 12-8zM25 26c12-2 17 6 12 12s-11 0-12-8z" fill="#1f62d6"/><rect x="22" y="14" width="4" height="26" rx="2" fill="#fff"/><path d="M23 15l-5-8M25 15l5-8" stroke="#fff" stroke-width="1.5"/>`,
  aguacate: `<path d="M24 3c8 0 9 10 13 18s5 24-13 24S7 29 11 21 16 3 24 3z" fill="#3f8f3a"/><path d="M24 9c5 0 6 8 9 14s4 18-9 18-12-12-9-18 4-14 9-14z" fill="#d9ed8f"/><circle cx="24" cy="31" r="7" fill="#8a5a33"/>${ojos(20, 28, 18)}`,
  colibri: `<path d="M4 40l14-10 4 6z" fill="#0f9f8a"/><ellipse cx="24" cy="27" rx="11" ry="9" fill="#2fe0a8"/><circle cx="31" cy="18" r="8" fill="#19b894"/><path d="M37 17l11-4-10 7z" fill="#fff"/><path d="M22 24Q6 16 8 3q14 5 20 19z" fill="#7cf5ff"/>${ojos(32, 32, 17)}`,
  jaguar: `<circle cx="11" cy="13" r="7" fill="#f2a43a"/><circle cx="37" cy="13" r="7" fill="#f2a43a"/><circle cx="24" cy="26" r="18" fill="#f2a43a"/><path d="M22 12h4M12 30h3M34 31h3M14 19h2M32 17h3" stroke="#3a2412" stroke-width="3" stroke-linecap="round"/><ellipse cx="24" cy="34" rx="9" ry="7" fill="#fff3da"/>${ojos(17, 31, 24)}<path d="M21 31h6l-3 3zM24 34v3" fill="#3a2412" stroke="#3a2412"/>`,
  orquidea: `<g fill="#d86bff"><ellipse cx="24" cy="11" rx="7" ry="10"/><ellipse cx="11" cy="22" rx="10" ry="7"/><ellipse cx="37" cy="22" rx="10" ry="7"/><ellipse cx="15" cy="36" rx="7" ry="9" transform="rotate(35 15 36)"/><ellipse cx="33" cy="36" rx="7" ry="9" transform="rotate(-35 33 36)"/></g><circle cx="24" cy="25" r="7" fill="#fff"/><circle cx="24" cy="27" r="4" fill="#ff4fa3"/>`,
  frailejon: `<rect x="19" y="22" width="10" height="23" rx="3" fill="#8a6a45"/><path d="M24 24L3 22l13-4L7 7l13 8 4-13 4 13 13-8-9 11 13 4z" fill="#b9d9a0"/><circle cx="24" cy="19" r="5" fill="#ffe14d"/>`,
  palma: `<path d="M22 18h4l2 28h-7z" fill="#e8e2cf"/><path d="M22 26h5M22 34h5M22 41h5" stroke="#8a8270" stroke-width="1.5"/><path d="M24 17C18 6 7 8 3 18c8-5 14-3 21-1zM24 17c6-11 17-9 21 1-8-5-14-3-21-1zM24 17C16 16 10 22 10 30c4-7 8-10 14-13zm0 0c8-1 14 5 14 13-4-7-8-10-14-13zM24 17c-6-6-5-12 0-15 5 3 6 9 0 15z" fill="#3fae4a"/>`,
};
export const avatar = id => svg(AVATAR[id] ?? AVATAR.rana, 'avatar');

// Los íconos toman el color de su máquina.
const ICONO = {
  hockey: '<rect x="8" y="3" width="32" height="42" rx="6"/><path d="M8 24h32M19 3h10M19 45h10"/><circle cx="24" cy="24" r="5" fill="currentColor"/>',
  reflejos: '<path d="M27 3L9 27h13l-2 18 19-26H26z" fill="currentColor"/>',
  cuatro: '<rect x="4" y="7" width="40" height="34" rx="4"/><circle cx="14" cy="32" r="4" fill="currentColor"/><circle cx="24" cy="32" r="4"/><circle cx="34" cy="32" r="4" fill="currentColor"/><circle cx="14" cy="18" r="4"/><circle cx="24" cy="18" r="4" fill="currentColor"/><circle cx="34" cy="18" r="4"/>',
  naval: '<path d="M4 29h40l-7 10H12zM24 29V6l13 17H24"/><path d="M3 45q5-4 11 0t10 0 11 0 10 0"/>',
  huye: '<path d="M25 3c2 10 14 14 14 27a15 15 0 0 1-30 0c0-6 3-10 7-13 0 5 2 7 4 7 4-6 3-14 5-21z"/><circle cx="20" cy="31" r="2.5" fill="currentColor"/><circle cx="29" cy="31" r="2.5" fill="currentColor"/>',
  espantada: '<rect x="6" y="11" width="22" height="32" rx="4" transform="rotate(-12 17 27)"/><rect x="20" y="7" width="22" height="32" rx="4" transform="rotate(10 31 23)"/><circle cx="31" cy="23" r="5" fill="currentColor"/>',
  naipe: '<rect x="10" y="4" width="28" height="40" rx="4"/><path d="M24 13c5 7 10 9 8 14s-7 3-8 1c-1 2-6 4-8-1s3-7 8-14zM24 28l-3 8h6z" fill="currentColor"/>',
  domino: '<rect x="12" y="3" width="24" height="42" rx="4"/><path d="M12 24h24"/><g fill="currentColor"><circle cx="18" cy="10" r="2.5"/><circle cx="30" cy="18" r="2.5"/><circle cx="18" cy="30" r="2.5"/><circle cx="24" cy="34.5" r="2.5"/><circle cx="30" cy="39" r="2.5"/></g>',
  parques: '<rect x="5" y="5" width="38" height="38" rx="4"/><path d="M18 5v38M30 5v38M5 18h38M5 30h38"/><rect x="18" y="18" width="12" height="12" fill="currentColor"/>',
  memoria: '<rect x="5" y="5" width="17" height="17" rx="3" fill="currentColor"/><rect x="26" y="5" width="17" height="17" rx="3"/><rect x="5" y="26" width="17" height="17" rx="3"/><rect x="26" y="26" width="17" height="17" rx="3" fill="currentColor"/>',
  stop: '<path d="M16 4h16l12 12v16L32 44H16L4 32V16z"/><path d="M15 24h18" stroke-width="7"/>',
  dibujo: '<path d="M30 7l11 11-23 23-14 3 3-14zM25 12l11 11"/>',
  tejo: '<ellipse cx="24" cy="31" rx="20" ry="11"/><ellipse cx="24" cy="31" rx="9" ry="4" fill="currentColor"/><path d="M24 20V9M13 22L7 14M35 22l6-8"/>',
};
export const icono = id => svg(`<g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${ICONO[id]}</g>`, 'icono');

// Barcos de la batalla naval vistos desde arriba, con la proa a la derecha. Cada casilla mide 40.
const T = 'stroke="#1a0f08" stroke-width="1.5" stroke-linejoin="round"';
const filas = (n, x0, paso, pinta) => Array.from({ length: n }, (_, k) => pinta(x0 + k * paso, k)).join('');
const BARCO = [
  // Champán: casco largo de madera, toldo de palma y bogas con sus palancas.
  () => `<path d="M3 20Q16 6 34 6H164Q186 8 197 20Q186 32 164 34H34Q16 34 3 20Z" fill="#8a5a33" ${T}/>
    <path d="M12 20Q22 11 36 11H164Q178 13 187 20Q178 27 164 29H36Q22 29 12 20Z" fill="#b57a45"/>
    <rect x="48" y="7" width="92" height="26" rx="12" fill="#d9b45a" ${T}/>
    ${filas(9, 56, 10, x => `<path d="M${x} 9q-5 11 0 22" fill="none" stroke="#9c7a2c" stroke-width="2"/>`)}
    <path d="M50 20H138" stroke="#f3d98c" stroke-width="2"/>
    <path d="M26 34L46 3M168 37L150 6" stroke="#5a3a1e" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="30" cy="20" r="5" fill="#f6e3b0" ${T}/><circle cx="163" cy="20" r="5" fill="#f6e3b0" ${T}/>`,
  // Planchón: plancha de carga con bultos de café, canecas y plátano.
  () => `<path d="M3 7H140L157 14V26L140 33H3Z" fill="#6d7a86" ${T}/>
    <rect x="9" y="11" width="128" height="18" fill="#a9825a"/>
    ${filas(7, 24, 17, x => `<path d="M${x} 11V29" stroke="#7d5d3c" stroke-width="1.5"/>`)}
    ${filas(3, 28, 15, x => `<rect x="${x}" y="13" width="13" height="14" rx="4" fill="#d8c39a" ${T}/><path d="M${x + 4} 17h5" stroke="#6b4a2a" stroke-width="2"/>`)}
    <circle cx="86" cy="15" r="6" fill="#2f7fd1" ${T}/><circle cx="86" cy="26" r="6" fill="#d14a2f" ${T}/>
    <path d="M100 14q10 0 12 10M106 13q10 0 12 10M98 20q9 0 11 9" fill="none" stroke="#63b245" stroke-width="4" stroke-linecap="round"/>
    <rect x="124" y="12" width="12" height="16" rx="2" fill="#e8e2cf" ${T}/>`,
  // Lancha: fibra blanca, franja roja, parabrisas y motor fuera de borda.
  () => `<rect x="2" y="14" width="12" height="12" rx="3" fill="#2a2a33" ${T}/>
    <path d="M12 7H72Q104 9 117 20Q104 31 72 33H12Z" fill="#f4f6f8" ${T}/>
    <path d="M17 12H72Q96 13 108 20Q96 27 72 28H17Z" fill="none" stroke="#e23c3c" stroke-width="3"/>
    <path d="M66 11Q78 20 66 29L60 27Q68 20 60 13Z" fill="#7cd6ff" ${T}/>
    <rect x="25" y="13" width="9" height="14" rx="2" fill="#3a4a63"/><rect x="42" y="13" width="9" height="14" rx="2" fill="#3a4a63"/>`,
  // Chalupa: la de pasajeros del río, con carpa de colores y chalecos.
  () => `<rect x="2" y="15" width="11" height="10" rx="3" fill="#2a2a33" ${T}/>
    <path d="M11 8H86Q106 11 118 20Q106 29 86 32H11Z" fill="#1f8a6d" ${T}/>
    ${filas(5, 24, 17, x => `<circle cx="${x}" cy="12" r="3.5" fill="#ff8a1f"/><circle cx="${x}" cy="28" r="3.5" fill="#ff8a1f"/>`)}
    ${filas(5, 20, 14, (x, k) => `<rect x="${x}" y="11" width="14" height="18" fill="${k % 2 ? '#fff3c4' : '#f7c325'}"/>`)}
    <rect x="20" y="11" width="70" height="18" rx="2" fill="none" ${T}/>`,
  // Canoa: de un solo tronco, con canalete y racimo.
  () => `<path d="M3 20Q20 6 40 7Q62 7 77 20Q62 33 40 33Q20 34 3 20Z" fill="#9a6434" ${T}/>
    <path d="M12 20Q25 12 40 12Q56 12 68 20Q56 28 40 28Q25 28 12 20Z" fill="#5e3a1c"/>
    <path d="M27 12V28M53 12V28" stroke="#c58b52" stroke-width="4"/>
    <path d="M18 31L56 12" stroke="#f0cf8e" stroke-width="3" stroke-linecap="round"/><ellipse cx="59" cy="11" rx="8" ry="4" transform="rotate(-27 59 11)" fill="#f0cf8e" ${T}/>
    <path d="M35 17q8 0 9 7M39 15q8 0 9 7" fill="none" stroke="#ffd93d" stroke-width="3" stroke-linecap="round"/>`,
];
export function barco(i, largo, vertical = false, clase = '') {
  const w = largo * 40;
  return `<svg class="${clase}" viewBox="0 0 ${vertical ? 40 : w} ${vertical ? w : 40}" preserveAspectRatio="none" aria-hidden="true">
    ${vertical ? `<g transform="translate(40 0) rotate(90)">${BARCO[i]()}</g>` : BARCO[i]()}</svg>`;
}
