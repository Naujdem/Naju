// Las máquinas de la sala. Cuando un juego esté listo, se le pone `listo: true`.
export const JUEGOS = [
  { id: 'hockey', listo: true, nombre: 'Hockey de aire', de: 2, a: 2, ia: true, etapa: 2, color: '#35e0ff', texto: 'Un celular, uno en cada extremo. Gana quien meta 7 goles.' },
  { id: 'reflejos', listo: true, nombre: 'Duelo de reflejos', de: 2, a: 4, ia: true, etapa: 2, color: '#ffe14d', texto: 'Cuando aparezca el espanto, toca primero tu zona.' },
  { id: 'cuatro', listo: true, nombre: 'Cuatro en línea', de: 2, a: 2, ia: true, etapa: 2, color: '#ff8a3d', texto: 'Deja caer arepas y alinea cuatro.' },
  { id: 'naval', listo: true, nombre: 'Batalla naval', de: 2, a: 2, ia: true, etapa: 3, color: '#4f8bff', texto: 'Hunde el champán, el planchón, la lancha, la chalupa y la canoa.' },
  { id: 'huye', listo: true, nombre: 'Huye de la Candileja', de: 2, a: 4, ia: true, etapa: 4, color: '#ff5a36', texto: 'Salta y agáchate. Gana el último en pie.' },
  { id: 'espantada', listo: true, nombre: 'Espantada', de: 2, a: 4, ia: true, etapa: 5, color: '#b48cff', texto: 'Quédate sin cartas antes que los demás.' },
  { id: 'naipe', listo: true, nombre: 'Naipe', de: 2, a: 4, ia: true, etapa: 5, color: '#ff4fa3', texto: '51, continental o tute. Sin apuestas.' },
  { id: 'domino', listo: true, nombre: 'Dominó', de: 2, a: 4, ia: true, etapa: 6, color: '#f3f0ff', texto: '28 fichas. Gana quien se quede sin ninguna.' },
  { id: 'parques', listo: true, nombre: 'Parqués', de: 2, a: 4, ia: true, etapa: 6, color: '#6dff8b', texto: 'Lleva tus 4 fichas a la meta.' },
  { id: 'memoria', listo: true, nombre: 'Memoria', de: 2, a: 4, ia: true, etapa: 6, color: '#3dffd0', texto: 'Parejas de plantas y animales de Colombia.' },
  { id: 'stop', listo: true, nombre: 'Stop', de: 2, a: 4, ia: false, etapa: 7, color: '#ff6b6b', texto: 'Una letra, cinco categorías y el que termine grita Stop.' },
  { id: 'dibujo', listo: true, nombre: 'Adivina el dibujo', de: 2, a: 4, ia: false, etapa: 7, color: '#ffa8e2', texto: 'Uno dibuja y los demás adivinan.' },
  { id: 'tejo', listo: true, nombre: 'Tejo', de: 2, a: 4, ia: true, etapa: 7, color: '#d6ff4d', texto: 'Lanza con el dedo y revienta las mechas.' },
];
