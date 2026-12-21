// Planta ilustrativa de la tipología de 2 recámaras de Torre Mirador (muestra).
// Medidas en metros. x crece hacia el oriente, z hacia el sur; la fachada con vista está en z = 0.
// La usan el recorrido 3D y el plano de la página, para que los dos coincidan.

export const ANCHO = 10.8;
export const FONDO = 7.4;
export const ALTURA = 2.7;

export const ESPACIOS = [
  { id: "sala", nombre: "Sala-comedor", x0: 0, z0: 0, x1: 5.4, z1: 4.4,
    vista: { x: 4.6, z: 4.15, giro: 0.7 }, render: "assets/render-sala.jpg" },
  { id: "cocina", nombre: "Cocina", x0: 0, z0: 4.4, x1: 3.4, z1: 7.4,
    vista: { x: 4.3, z: 4.3, giro: 2.2 }, render: "assets/render-cocina.jpg" },
  { id: "vestibulo", nombre: "Vestíbulo", x0: 3.4, z0: 4.4, x1: 5.4, z1: 7.4,
    vista: { x: 4.5, z: 6.6, giro: 0.15 } },
  { id: "recamara", nombre: "Recámara principal", x0: 5.4, z0: 0, x1: 10.8, z1: 3.8,
    vista: { x: 6.1, z: 3.3, giro: -0.62 }, render: "assets/render-recamara.jpg" },
  { id: "recamara2", nombre: "Recámara 2", x0: 7.4, z0: 3.8, x1: 10.8, z1: 7.4,
    vista: { x: 7.85, z: 4.3, giro: -2.0 } },
  { id: "pasillo", nombre: "Pasillo", x0: 5.4, z0: 3.8, x1: 7.4, z1: 5.6,
    vista: { x: 6.4, z: 4.9, giro: 0 } },
  { id: "bano", nombre: "Baño", x0: 5.4, z0: 5.6, x1: 7.4, z1: 7.4,
    vista: { x: 6.2, z: 5.0, giro: Math.PI }, desdeAfuera: true }
];

// Espacios que se ofrecen como botones del recorrido, en orden.
export const PARADAS = ["sala", "cocina", "recamara", "recamara2", "bano"];

// Muros: de a hacia b. Cada abertura va medida desde a.
// tipo: "ventana" (con antepecho y cabezal), "vano" (paso libre con cabezal), "puerta" (puerta cerrada).
export const MUROS = [
  { a: [0, 0], b: [ANCHO, 0], grosor: 0.2, aberturas: [
    { de: 0.3, a: 5.1, tipo: "ventana", antepecho: 0, cabezal: 2.55 },
    { de: 5.7, a: 10.7, tipo: "ventana", antepecho: 0, cabezal: 2.55 }
  ] },
  { a: [ANCHO, 0], b: [ANCHO, FONDO], grosor: 0.2, aberturas: [
    { de: 0.1, a: 3.5, tipo: "ventana", antepecho: 0, cabezal: 2.55 },
    { de: 4.6, a: 6.6, tipo: "ventana", antepecho: 0.9, cabezal: 2.3 }
  ] },
  { a: [0, FONDO], b: [ANCHO, FONDO], grosor: 0.2, aberturas: [
    { de: 4.0, a: 4.95, tipo: "puerta", cabezal: 2.2 }
  ] },
  { a: [0, 0], b: [0, FONDO], grosor: 0.2, aberturas: [
    { de: 0.3, a: 1.4, tipo: "ventana", antepecho: 0, cabezal: 2.55 },
    { de: 4.9, a: 6.9, tipo: "ventana", antepecho: 1.08, cabezal: 2.25 }
  ] },
  { a: [5.4, 0], b: [5.4, 4.4], grosor: 0.12, aberturas: [] },
  { a: [5.4, 5.6], b: [5.4, FONDO], grosor: 0.12, aberturas: [] },
  { a: [5.4, 3.8], b: [ANCHO, 3.8], grosor: 0.12, aberturas: [
    { de: 0.6, a: 1.5, tipo: "vano", cabezal: 2.2 }
  ] },
  { a: [7.4, 3.8], b: [7.4, FONDO], grosor: 0.12, aberturas: [
    { de: 0.4, a: 1.3, tipo: "vano", cabezal: 2.2 }
  ] },
  { a: [5.4, 5.6], b: [7.4, 5.6], grosor: 0.12, aberturas: [
    { de: 0.35, a: 1.15, tipo: "vano", cabezal: 2.2 }
  ] }
];

// Zonas ocupadas por muebles grandes, para no "caminar" encima de ellos.
export const MUEBLES_BLOQUEO = [
  { x0: 0.15, z0: 1.6, x1: 1.15, z1: 4.1 },   // sofá
  { x0: 1.35, z0: 2.0, x1: 2.55, z1: 2.8 },   // mesa de centro
  { x0: 3.35, z0: 0.6, x1: 5.25, z1: 2.5 },    // comedor
  { x0: 2.6, z0: 2.5, x1: 3.6, z1: 3.5 },     // sillón
  { x0: 0.85, z0: 4.95, x1: 3.05, z1: 6.0 },  // isla
  { x0: 0.1, z0: 6.6, x1: 3.4, z1: 7.4 },     // cocineta
  { x0: 0.1, z0: 4.5, x1: 0.8, z1: 7.4 },     // barra lateral
  { x0: 6.9, z0: 0.1, x1: 9.6, z1: 2.55 },    // cama principal
  { x0: 8.2, z0: 5.2, x1: 9.8, z1: 7.4 },     // cama recámara 2
  { x0: 9.3, z0: 3.85, x1: 10.8, z1: 4.6 },   // escritorio
  { x0: 5.4, z0: 5.6, x1: 7.4, z1: 7.4 }      // baño (se ve desde la puerta)
];

export function areaDe(e) {
  return (e.x1 - e.x0) * (e.z1 - e.z0);
}

export function espacioEn(x, z) {
  for (const e of ESPACIOS) {
    if (x >= e.x0 && x <= e.x1 && z >= e.z0 && z <= e.z1) return e;
  }
  return null;
}
