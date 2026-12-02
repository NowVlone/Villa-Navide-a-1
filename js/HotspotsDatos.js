// js/HotspotsDatos.js
// Lista de los 10 hotspots de navegación de la Villa Navideña.
// Para cambiar un punto basta con editar sus números:
//   camara   → [x, y, z] dónde se para la cámara (y = 1.7 es la altura de los ojos)
//   mira     → [x, y, z] hacia dónde mira la cámara al llegar
//   marcador → [x, z]    dónde aparece el punto dorado que se hace clic
//
// Mapa rápido de la villa (la glorieta está en 0, 0, 0):
//   Norte = -Z     Sur = +Z     Este = +X     Oeste = -X

export const HOTSPOTS = [
    {
        titulo: 'Entrada sur',
        texto: 'Bienvenido a la Villa Navideña. Desde aquí se ve toda la avenida sur y, al fondo, el árbol de la glorieta.',
        camara: [0, 1.7, 46],
        mira: [0, 3.5, 0],
        marcador: [0, 46],
    },
    {
        titulo: 'Árbol de la glorieta',
        texto: 'El árbol principal es el centro de la villa: lleva estrella luminosa, esferas, lucecitas y regalos al pie.',
        camara: [0, 2.2, 13],
        mira: [0, 4.6, 0],
        marcador: [0, 13],
    },
    {
        titulo: 'Faroles de bastón',
        texto: 'Faroles con forma de bastón de caramelo: franjas rojas en espiral y una lámpara que cuelga del gancho.',
        camara: [8.2, 2.2, 3],
        mira: [3.6, 2.6, 0],
        marcador: [8.2, 3],
    },
    {
        titulo: 'Casas de la avenida sur',
        texto: 'Casas de entramado de dos pisos con alas laterales, ventanas encendidas y lucecitas en los aleros.',
        camara: [0, 1.7, 22],
        mira: [12, 3.5, 23],
        marcador: [0, 22],
    },
    {
        titulo: 'Porche y corona',
        texto: 'Cada puerta tiene su corona de ramas, bayas y moño. También hay coronas en las ventanas del piso alto.',
        camara: [-5.5, 1.7, 23],
        mira: [-10, 2, 23],
        marcador: [-5.5, 23],
    },
    {
        titulo: 'Avenida este',
        texto: 'Una de las cuatro avenidas que salen de la glorieta, con faroles y árboles decorados en las banquetas.',
        camara: [14, 1.7, 0],
        mira: [46, 3.5, 0],
        marcador: [14, 0],
    },
    {
        titulo: 'Avenida oeste',
        texto: 'Casas con nieve en el techo y faroles que iluminan la calle de adoquín.',
        camara: [-14, 1.7, 0],
        mira: [-46, 3.5, 0],
        marcador: [-14, 0],
    },
    {
        titulo: 'Avenida norte',
        texto: 'Al final de la avenida, tres pinos grandes con luces cierran la calle.',
        camara: [0, 1.7, -14],
        mira: [0, 3.5, -56],
        marcador: [0, -14],
    },
    {
        titulo: 'Bosque de pinos',
        texto: 'Entre las avenidas hay pinos decorados con esferas y lucecitas, como un pequeño bosque navideño.',
        camara: [14.5, 1.7, -14.5],
        mira: [30, 3, -30],
        marcador: [14.5, -14.5],
    },
    {
        titulo: 'Mirador aéreo',
        texto: 'Vista general de la villa: la glorieta al centro y las cuatro avenidas con todas sus casas.',
        camara: [0, 38, 64],
        mira: [0, 0, 0],
        marcador: [0, 57],
    },
];
