import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ANCHO, FONDO, ALTURA, ESPACIOS, PARADAS, MUROS, MUEBLES_BLOQUEO, espacioEn } from "./depa.js?v=20261221a";

const OJO = 1.6;
const MARGEN = 0.32;

const $ = (id) => document.getElementById(id);
let lienzo = $("escena");
// Modo de revisión sin tarjeta gráfica: ?svg dibuja la escena en SVG, sin texturas ni sombras.
const modoSVG = new URLSearchParams(location.search).has("svg");
const cargador = $("cargador");
const barraCarga = $("carga-barra");

// ---------- Renderizador ----------
let renderer;
if (modoSVG) {
  const { SVGRenderer } = await import("three/addons/renderers/SVGRenderer.js");
  renderer = new SVGRenderer();
  renderer.domElement.id = "escena";
  lienzo.replaceWith(renderer.domElement);
  lienzo = renderer.domElement;
} else {
  renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}

const escena = new THREE.Scene();
escena.background = new THREE.Color(0xdde3e6);
if (!modoSVG) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.5;
} else {
  escena.add(new THREE.AmbientLight(0xffffff, 0.9));
}

const camara = new THREE.PerspectiveCamera(72, 1, 0.05, 200);
camara.rotation.order = "YXZ";

const manejador = new THREE.LoadingManager();
manejador.onProgress = (_u, hechos, total) => {
  barraCarga.style.width = Math.round((hechos / total) * 100) + "%";
};
const cargaTex = new THREE.TextureLoader(manejador);

// ---------- Texturas hechas en código ----------
function lienzoTex(ancho, alto, dibujar, repetir) {
  const c = document.createElement("canvas");
  c.width = ancho;
  c.height = alto;
  dibujar(c.getContext("2d"), ancho, alto);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  if (repetir) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
  return t;
}

function azar(semilla) {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Duela de encino: 1 textura = 1.6 m x 1.6 m.
const texPiso = lienzoTex(1024, 1024, (g, w, h) => {
  const r = azar(7);
  const filas = 8;
  const altoFila = h / filas;
  for (let f = 0; f < filas; f++) {
    let x = -r() * w;
    while (x < w) {
      const largo = w * (0.45 + r() * 0.5);
      const tono = 168 + r() * 26;
      g.fillStyle = `rgb(${tono}, ${tono * 0.74}, ${tono * 0.5})`;
      g.fillRect(x, f * altoFila, largo, altoFila);
      for (let v = 0; v < 26; v++) {
        const y = f * altoFila + r() * altoFila;
        g.strokeStyle = `rgba(${90 + r() * 40}, ${60 + r() * 20}, 30, ${0.06 + r() * 0.1})`;
        g.lineWidth = 0.6 + r() * 1.6;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k <= 8; k++) {
          g.lineTo(x + (largo * k) / 8, y + Math.sin(k * 0.9 + v) * (1 + r() * 2.2));
        }
        g.stroke();
      }
      g.fillStyle = "rgba(60, 38, 18, 0.45)";
      g.fillRect(x, f * altoFila, 2, altoFila);
      x += largo;
    }
    g.fillStyle = "rgba(60, 38, 18, 0.4)";
    g.fillRect(0, f * altoFila, w, 2);
  }
}, true);

const texMarmol = lienzoTex(1024, 1024, (g, w, h) => {
  const r = azar(21);
  g.fillStyle = "#f2f0ec";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 22; i++) {
    g.strokeStyle = `rgba(120, 118, 115, ${0.12 + r() * 0.3})`;
    g.lineWidth = 0.6 + r() * 2.4;
    g.shadowColor = "rgba(110, 110, 110, 0.5)";
    g.shadowBlur = 6;
    g.beginPath();
    let x = r() * w;
    let y = 0;
    g.moveTo(x, y);
    while (y < h) {
      x += (r() - 0.5) * 70;
      y += 30 + r() * 50;
      g.lineTo(x, y);
    }
    g.stroke();
  }
}, true);

const texCuadro = lienzoTex(512, 680, (g, w, h) => {
  g.fillStyle = "#efe9df";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#2b2622";
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(w * 0.22, h * 0.7);
  g.bezierCurveTo(w * 0.3, h * 0.2, w * 0.62, h * 0.85, w * 0.78, h * 0.3);
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(w * 0.35, h * 0.25);
  g.lineTo(w * 0.35, h * 0.62);
  g.lineTo(w * 0.62, h * 0.62);
  g.stroke();
  g.fillStyle = "#c08a55";
  g.beginPath();
  g.arc(w * 0.66, h * 0.36, w * 0.08, 0, Math.PI * 2);
  g.fill();
});

const texCuadro2 = lienzoTex(680, 512, (g, w, h) => {
  g.fillStyle = "#e9e1d4";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#cdbfa9";
  g.fillRect(w * 0.12, h * 0.22, w * 0.44, h * 0.56);
  g.fillStyle = "#9c7b58";
  g.fillRect(w * 0.48, h * 0.4, w * 0.36, h * 0.3);
});

// ---------- Materiales ----------
const mat = {
  piso: new THREE.MeshStandardMaterial({ map: texPiso, roughness: 0.55, metalness: 0 }),
  muro: new THREE.MeshStandardMaterial({ color: 0xf4f1ec, roughness: 0.92 }),
  techo: new THREE.MeshStandardMaterial({ color: 0xfbfaf7, roughness: 1 }),
  marco: new THREE.MeshStandardMaterial({ color: 0x1e1e1e, roughness: 0.45, metalness: 0.4 }),
  vidrio: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 1.2 }),
  telaClara: new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 1 }),
  telaArena: new THREE.MeshStandardMaterial({ color: 0xcdbba0, roughness: 1 }),
  lino: new THREE.MeshStandardMaterial({ color: 0xe6dccd, roughness: 1 }),
  madera: new THREE.MeshStandardMaterial({ color: 0xa87a4d, roughness: 0.55 }),
  maderaClara: new THREE.MeshStandardMaterial({ color: 0xc69c6d, roughness: 0.6 }),
  gabinete: new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: 0.35 }),
  marmol: new THREE.MeshStandardMaterial({ map: texMarmol, roughness: 0.18 }),
  acero: new THREE.MeshStandardMaterial({ color: 0xc9cbcc, roughness: 0.25, metalness: 0.9 }),
  negro: new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4 }),
  laton: new THREE.MeshStandardMaterial({ color: 0xc9a15b, roughness: 0.3, metalness: 0.9 }),
  ceramica: new THREE.MeshStandardMaterial({ color: 0xe8e2d8, roughness: 0.7 }),
  barro: new THREE.MeshStandardMaterial({ color: 0xb98a62, roughness: 0.85 }),
  cesta: new THREE.MeshStandardMaterial({ color: 0xc29a62, roughness: 0.95 }),
  hoja: new THREE.MeshStandardMaterial({ color: 0x3f5f37, roughness: 0.8 }),
  hojaClara: new THREE.MeshStandardMaterial({ color: 0x5f7d48, roughness: 0.8 }),
  pampa: new THREE.MeshStandardMaterial({ color: 0xe5d3b1, roughness: 1 }),
  alfombra: new THREE.MeshStandardMaterial({ color: 0xe4dccf, roughness: 1 }),
  blanco: new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.3 }),
  espejo: new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.02, metalness: 1 }),
  cuadro: new THREE.MeshStandardMaterial({ map: texCuadro, roughness: 0.9 }),
  cuadro2: new THREE.MeshStandardMaterial({ map: texCuadro2, roughness: 0.9 }),
  foco: new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 2.2 }),
  pantalla: new THREE.MeshStandardMaterial({ color: 0xf1e2c4, emissive: 0xffcf8f, emissiveIntensity: 0.55, roughness: 1, side: THREE.DoubleSide })
};

// ---------- Utilidades de construcción ----------
const casa = new THREE.Group();
escena.add(casa);
const pisos = [];
let techo;

function caja(w, h, d, material, x, y, z, grupo = casa, sombra = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = sombra;
  m.receiveShadow = true;
  grupo.add(m);
  return m;
}

function cajaSuave(w, h, d, radio, material, x, y, z, grupo = casa) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(radio, w / 2, h / 2, d / 2)), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  grupo.add(m);
  return m;
}

function cilindro(rArriba, rAbajo, h, material, x, y, z, seg = 28, grupo = casa) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rArriba, rAbajo, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  grupo.add(m);
  return m;
}

function esfera(r, material, x, y, z, sx = 1, sy = 1, sz = 1, grupo = casa) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  grupo.add(m);
  return m;
}

// ---------- Pisos y techo ----------
for (const e of ESPACIOS) {
  const w = e.x1 - e.x0;
  const d = e.z1 - e.z0;
  const g = new THREE.PlaneGeometry(w, d);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (e.x0 + uv.getX(i) * w) / 1.6, (e.z0 + (1 - uv.getY(i)) * d) / 1.6);
  }
  const p = new THREE.Mesh(g, e.id === "bano" ? new THREE.MeshStandardMaterial({ color: 0xd9d2c7, roughness: 0.4 }) : mat.piso);
  p.rotation.x = -Math.PI / 2;
  p.position.set(e.x0 + w / 2, 0, e.z0 + d / 2);
  p.receiveShadow = true;
  p.userData.espacio = e.id;
  casa.add(p);
  pisos.push(p);
}

techo = new THREE.Mesh(new THREE.BoxGeometry(ANCHO + 0.4, 0.15, FONDO + 0.4), mat.techo);
techo.position.set(ANCHO / 2, ALTURA + 0.075, FONDO / 2);
techo.castShadow = true;
techo.receiveShadow = true;
casa.add(techo);

// Losa exterior bajo los ventanales (borde del edificio)
caja(ANCHO + 0.6, 0.3, 0.9, mat.muro, ANCHO / 2, -0.15, -0.55, casa, false);

// ---------- Muros, ventanas y puertas ----------
function construirMuro(m) {
  const [ax, az] = m.a;
  const [bx, bz] = m.b;
  const largo = Math.hypot(bx - ax, bz - az);
  const enX = Math.abs(bz - az) < 1e-6;
  const grupo = new THREE.Group();
  grupo.position.set(ax, 0, az);
  if (!enX) grupo.rotation.y = -Math.PI / 2;
  casa.add(grupo);

  const piezas = [];
  let cursor = 0;
  const aberturas = [...m.aberturas].sort((p, q) => p.de - q.de);
  for (const ab of aberturas) {
    if (ab.de > cursor) piezas.push({ de: cursor, a: ab.de, y0: 0, y1: ALTURA });
    if (ab.tipo === "ventana" && ab.antepecho > 0) piezas.push({ de: ab.de, a: ab.a, y0: 0, y1: ab.antepecho });
    piezas.push({ de: ab.de, a: ab.a, y0: ab.cabezal, y1: ALTURA });
    cursor = ab.a;
  }
  if (cursor < largo) piezas.push({ de: cursor, a: largo, y0: 0, y1: ALTURA });

  for (const p of piezas) {
    const w = p.a - p.de;
    const h = p.y1 - p.y0;
    if (w <= 0.001 || h <= 0.001) continue;
    caja(w, h, m.grosor, mat.muro, p.de + w / 2, p.y0 + h / 2, 0, grupo);
  }

  for (const ab of aberturas) {
    const w = ab.a - ab.de;
    const cx = ab.de + w / 2;
    if (ab.tipo === "ventana") {
      const y0 = ab.antepecho;
      const h = ab.cabezal - y0;
      const vidrio = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat.vidrio);
      vidrio.position.set(cx, y0 + h / 2, 0);
      vidrio.renderOrder = 2;
      grupo.add(vidrio);
      const t = 0.045;
      caja(w, t, 0.08, mat.marco, cx, y0 + t / 2, 0, grupo, false);
      caja(w, t, 0.08, mat.marco, cx, ab.cabezal - t / 2, 0, grupo, false);
      const tramos = Math.max(1, Math.round(w / 1.6));
      for (let i = 0; i <= tramos; i++) {
        caja(t, h, 0.08, mat.marco, ab.de + (w * i) / tramos, y0 + h / 2, 0, grupo, false);
      }
    } else if (ab.tipo === "puerta") {
      caja(w - 0.04, ab.cabezal - 0.02, 0.05, mat.madera, cx, ab.cabezal / 2, 0, grupo);
      caja(0.03, 0.22, 0.05, mat.laton, ab.de + w - 0.12, 1.05, -0.05, grupo, false);
    }
  }
}
MUROS.forEach(construirMuro);

// ---------- Vista de la ciudad ----------
const texCiudad = cargaTex.load("assets/vista-ciudad.jpg");
texCiudad.colorSpace = THREE.SRGBColorSpace;
{
  const alto = 56;
  const arriba = 4.5 + alto * 0.45;
  const fondo = new THREE.Mesh(
    new THREE.CylinderGeometry(60, 60, alto, 72, 1, true),
    new THREE.MeshBasicMaterial({ map: texCiudad, side: THREE.BackSide, toneMapped: false, fog: false })
  );
  fondo.position.set(ANCHO / 2, arriba - alto / 2, FONDO / 2);
  escena.add(fondo);
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshBasicMaterial({ color: 0x8c7d6b, toneMapped: false }));
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.set(ANCHO / 2, arriba - alto, FONDO / 2);
  escena.add(suelo);
}

// ---------- Luz ----------
escena.add(new THREE.HemisphereLight(0xfff3e4, 0xbfa88a, 0.75));
const sol = new THREE.DirectionalLight(0xffd6a8, 3.1);
sol.position.set(-6.5, 7.5, -8);
sol.target.position.set(ANCHO / 2, 0, FONDO / 2);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
sol.shadow.camera.left = -10;
sol.shadow.camera.right = 10;
sol.shadow.camera.top = 10;
sol.shadow.camera.bottom = -10;
sol.shadow.camera.near = 1;
sol.shadow.camera.far = 40;
sol.shadow.bias = -0.0004;
sol.shadow.normalBias = 0.03;
escena.add(sol, sol.target);

function lampara(x, y, z, intensidad = 1.6, alcance = 4.5) {
  const l = new THREE.PointLight(0xffc98a, intensidad, alcance, 2);
  l.position.set(x, y, z);
  escena.add(l);
}

// Plafones empotrados
for (const [x, z] of [[1.6, 1.4], [3.8, 1.4], [1.6, 3.4], [3.8, 3.4], [4.4, 5.8], [7.4, 1.2], [9.6, 1.2], [9.1, 5.4], [6.4, 4.7], [6.4, 6.6]]) {
  const d = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), mat.foco);
  d.rotation.x = Math.PI / 2;
  d.position.set(x, ALTURA - 0.002, z);
  casa.add(d);
}

// ---------- Muebles: sala-comedor ----------
const alfombra = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.012, 2.3), mat.alfombra);
alfombra.position.set(1.95, 0.006, 2.6);
alfombra.receiveShadow = true;
casa.add(alfombra);

// Sofá contra el muro poniente, mirando al oriente
cajaSuave(0.95, 0.42, 2.4, 0.08, mat.telaClara, 0.62, 0.21, 2.85);
cajaSuave(0.25, 0.48, 2.4, 0.08, mat.telaClara, 0.27, 0.62, 2.85);
cajaSuave(0.95, 0.3, 0.22, 0.07, mat.telaClara, 0.62, 0.55, 1.75);
cajaSuave(0.95, 0.3, 0.22, 0.07, mat.telaClara, 0.62, 0.55, 3.95);
for (const z of [2.25, 2.85, 3.45]) cajaSuave(0.62, 0.14, 0.56, 0.06, mat.telaClara, 0.72, 0.49, z);
for (const [z, m] of [[2.0, mat.telaArena], [2.6, mat.telaClara], [3.5, mat.telaArena]]) {
  const c = cajaSuave(0.14, 0.42, 0.42, 0.06, m, 0.46, 0.78, z);
  c.rotation.z = -0.18;
}
const manta = cajaSuave(0.5, 0.05, 0.6, 0.02, mat.lino, 0.78, 0.6, 3.6);
manta.rotation.x = 0.1;

// Mesa de centro de madera maciza
cajaSuave(1.2, 0.08, 0.7, 0.02, mat.maderaClara, 1.95, 0.4, 2.4);
caja(0.1, 0.36, 0.6, mat.maderaClara, 1.45, 0.18, 2.4);
caja(0.1, 0.36, 0.6, mat.maderaClara, 2.45, 0.18, 2.4);
cilindro(0.13, 0.09, 0.07, mat.ceramica, 1.75, 0.475, 2.35);
cajaSuave(0.32, 0.04, 0.24, 0.01, mat.lino, 2.2, 0.46, 2.5);

// Sillón
cajaSuave(0.8, 0.4, 0.8, 0.1, mat.telaArena, 3.25, 0.25, 1.35).rotation.y = -0.6;
cajaSuave(0.8, 0.45, 0.18, 0.08, mat.telaArena, 3.55, 0.58, 1.05).rotation.y = -0.6;

// Lámpara colgante de ratán sobre la mesa de centro
{
  const g = new THREE.LatheGeometry(
    [new THREE.Vector2(0.02, 0.36), new THREE.Vector2(0.2, 0.3), new THREE.Vector2(0.3, 0.14), new THREE.Vector2(0.32, 0)],
    32
  );
  const pantalla = new THREE.Mesh(g, mat.cesta);
  pantalla.position.set(1.95, 1.95, 2.4);
  pantalla.castShadow = true;
  casa.add(pantalla);
  caja(0.01, ALTURA - 2.31, 0.01, mat.negro, 1.95, (ALTURA + 2.31) / 2, 2.4, casa, false);
  esfera(0.06, mat.foco, 1.95, 1.98, 2.4);
  lampara(1.95, 1.85, 2.4, 1.4, 4);
}

// Comedor redondo
cilindro(0.62, 0.62, 0.04, mat.maderaClara, 4.25, 0.75, 3.25, 40);
cilindro(0.06, 0.09, 0.72, mat.maderaClara, 4.25, 0.37, 3.25);
cilindro(0.3, 0.32, 0.03, mat.maderaClara, 4.25, 0.015, 3.25);
for (let i = 0; i < 4; i++) {
  const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
  const x = 4.25 + Math.cos(a) * 0.78;
  const z = 3.25 + Math.sin(a) * 0.78;
  const silla = new THREE.Group();
  silla.position.set(x, 0, z);
  silla.rotation.y = -a + Math.PI / 2;
  casa.add(silla);
  cajaSuave(0.44, 0.05, 0.42, 0.02, mat.cesta, 0, 0.45, 0, silla);
  cajaSuave(0.44, 0.38, 0.04, 0.02, mat.maderaClara, 0, 0.68, 0.2, silla);
  for (const [dx, dz] of [[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.17], [0.19, 0.17]]) caja(0.03, 0.44, 0.03, mat.maderaClara, dx, 0.22, dz, silla);
}
{
  const g = new THREE.SphereGeometry(0.24, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf2ece2, roughness: 0.15, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  p.position.set(4.25, 1.75, 3.25);
  casa.add(p);
  caja(0.01, ALTURA - 1.99, 0.01, mat.negro, 4.25, (ALTURA + 1.99) / 2, 3.25, casa, false);
  esfera(0.05, mat.foco, 4.25, 1.8, 3.25);
  lampara(4.25, 1.7, 3.25, 1.2, 3.5);
}

// Plantas
function maceta(x, z, alto, tipo) {
  if (tipo === "cesta") cilindro(0.2, 0.17, 0.36, mat.cesta, x, 0.18, z);
  else cilindro(0.18, 0.14, 0.32, mat.barro, x, 0.16, z);
  if (tipo === "pampa") {
    cilindro(0.13, 0.16, 0.5, mat.ceramica, x, 0.25, z);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const tallo = esfera(0.06, mat.pampa, x + Math.cos(a) * 0.14, 0.95 + (i % 3) * 0.1, z + Math.sin(a) * 0.14, 1, 5.5, 1);
      tallo.rotation.z = Math.cos(a) * 0.3;
      tallo.rotation.x = Math.sin(a) * 0.3;
    }
    return;
  }
  cilindro(0.025, 0.03, alto * 0.7, mat.madera, x, 0.3 + alto * 0.35, z, 8);
  const r = azar(Math.round(x * 100 + z * 10));
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2;
    const y = 0.45 + r() * (alto - 0.3);
    const radio = 0.12 + r() * 0.2;
    const hoja = esfera(0.13 + r() * 0.06, i % 2 ? mat.hoja : mat.hojaClara, x + Math.cos(a) * radio, y, z + Math.sin(a) * radio, 1.4, 0.45, 1);
    hoja.rotation.set(r() * 0.8, a, r() * 0.8);
  }
}
maceta(2.7, 0.55, 1.75, "cesta");
maceta(4.85, 0.5, 0, "pampa");
maceta(0.5, 0.55, 1.1, "barro");
maceta(5.0, 7.0, 1.2, "barro");
maceta(10.3, 0.6, 1.3, "cesta");

// Cuadro sobre el sofá
caja(0.03, 0.92, 0.7, mat.negro, 0.115, 1.62, 2.85, casa, false);
{
  const c = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.84), mat.cuadro);
  c.rotation.y = Math.PI / 2;
  c.position.set(0.135, 1.62, 2.85);
  casa.add(c);
}
// Cuadro en el vestíbulo
{
  const c = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.62), mat.cuadro2);
  c.rotation.y = -Math.PI / 2;
  c.position.set(5.335, 1.5, 6.5);
  casa.add(c);
}

// ---------- Cocina ----------
// Cocineta en el muro sur
caja(2.5, 0.86, 0.6, mat.gabinete, 1.35, 0.43, 7.0);
caja(2.54, 0.04, 0.64, mat.marmol, 1.35, 0.88, 6.99);
for (let i = 0; i < 4; i++) caja(0.005, 0.7, 0.002, mat.negro, 0.5 + i * 0.6, 0.45, 6.695, casa, false);
// Parrilla y campana
caja(0.76, 0.02, 0.5, mat.negro, 1.4, 0.91, 7.0, casa, false);
caja(0.76, 0.5, 0.48, mat.acero, 1.4, 1.95, 7.05);
caja(0.28, ALTURA - 2.2, 0.26, mat.acero, 1.4, (ALTURA + 2.2) / 2, 7.15);
// Gabinetes altos
caja(0.78, 0.8, 0.34, mat.gabinete, 0.58, 1.95, 7.13);
caja(0.82, 0.8, 0.34, mat.gabinete, 2.2, 1.95, 7.13);
// Repisa abierta con loza
caja(0.6, 0.03, 0.22, mat.maderaClara, 0.58, 1.42, 7.19, casa, false);
for (let i = 0; i < 4; i++) cilindro(0.06, 0.05, 0.12, mat.ceramica, 0.38 + i * 0.13, 1.5, 7.2, 16);
// Refrigerador
caja(0.78, 1.9, 0.68, mat.acero, 3.0, 0.95, 6.95);
caja(0.006, 1.8, 0.002, mat.negro, 3.0, 0.95, 6.605, casa, false);
caja(0.02, 0.6, 0.03, mat.negro, 2.95, 1.2, 6.59, casa, false);
caja(0.02, 0.6, 0.03, mat.negro, 3.05, 1.2, 6.59, casa, false);
// Barra lateral bajo la ventana poniente
caja(0.6, 0.86, 2.1, mat.gabinete, 0.4, 0.43, 5.6);
caja(0.64, 0.04, 2.14, mat.marmol, 0.41, 0.88, 5.6);
// Isla de mármol
caja(2.1, 0.88, 0.92, mat.gabinete, 1.95, 0.44, 5.5);
caja(2.2, 0.06, 1.02, mat.marmol, 1.95, 0.91, 5.48);
caja(2.2, 0.88, 0.06, mat.marmol, 1.95, 0.44, 5.0);
cajaSuave(0.5, 0.03, 0.3, 0.01, mat.maderaClara, 1.6, 0.955, 5.55);
esfera(0.22, mat.ceramica, 2.45, 0.99, 5.5, 1, 0.35, 1);
for (let i = 0; i < 3; i++) {
  esfera(0.04, mat.hojaClara, 2.38 + i * 0.07, 1.04, 5.47 + (i % 2) * 0.05);
}
// Bancos
for (const x of [1.3, 1.95, 2.6]) {
  cajaSuave(0.4, 0.05, 0.36, 0.02, mat.cesta, x, 0.66, 4.72);
  for (const [dx, dz] of [[-0.16, -0.14], [0.16, -0.14], [-0.16, 0.14], [0.16, 0.14]]) caja(0.035, 0.66, 0.035, mat.maderaClara, x + dx, 0.33, 4.72 + dz);
  caja(0.36, 0.025, 0.025, mat.maderaClara, x, 0.24, 4.58, casa, false);
}
// Colgantes de vidrio sobre la isla
for (const x of [1.35, 1.95, 2.55]) {
  const g = new THREE.SphereGeometry(0.17, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.05, transparent: true, opacity: 0.4, side: THREE.DoubleSide }));
  p.position.set(x, 1.82, 5.5);
  casa.add(p);
  caja(0.008, ALTURA - 1.99, 0.008, mat.laton, x, (ALTURA + 1.99) / 2, 5.5, casa, false);
  cilindro(0.03, 0.03, 0.05, mat.laton, x, 1.99, 5.5, 12);
  esfera(0.045, mat.foco, x, 1.86, 5.5);
}
lampara(1.95, 1.75, 5.5, 2.0, 4);

// ---------- Recámara principal ----------
{
  const cx = 8.25;
  // Base y colchón
  caja(1.9, 0.3, 2.15, mat.maderaClara, cx, 0.15, 1.42);
  cajaSuave(1.8, 0.26, 2.05, 0.08, mat.blanco, cx, 0.43, 1.45);
  const edredon = cajaSuave(1.92, 0.12, 1.55, 0.06, mat.lino, cx, 0.58, 1.73);
  edredon.rotation.x = 0.02;
  cajaSuave(1.94, 0.09, 0.55, 0.04, mat.telaArena, cx, 0.64, 2.2);
  for (const dx of [-0.45, 0.45]) {
    cajaSuave(0.72, 0.18, 0.42, 0.08, mat.lino, cx + dx, 0.68, 0.62).rotation.x = -0.35;
    cajaSuave(0.62, 0.15, 0.36, 0.07, mat.blanco, cx + dx, 0.66, 0.8).rotation.x = -0.25;
  }
  // Cabecera de listones
  caja(2.1, 1.1, 0.06, mat.maderaClara, cx, 0.55, 0.3);
  for (let i = 0; i < 6; i++) caja(2.1, 0.07, 0.05, mat.madera, cx, 0.62 + i * 0.12, 0.25);
  for (const dx of [-1.06, 1.06]) caja(0.08, 1.15, 0.1, mat.maderaClara, cx + dx, 0.58, 0.28);
  // Burós y lámparas
  for (const dx of [-1.38, 1.38]) {
    caja(0.55, 0.5, 0.42, mat.maderaClara, cx + dx, 0.25, 0.45);
    cilindro(0.07, 0.11, 0.32, mat.laton, cx + dx, 0.66, 0.45);
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.24, 28, 1, true), mat.pantalla);
    pan.position.set(cx + dx, 0.95, 0.45);
    casa.add(pan);
    lampara(cx + dx, 0.95, 0.5, 0.7, 2.6);
  }
  // Alfombra
  const a = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.012, 2.2), mat.alfombra);
  a.position.set(cx, 0.006, 1.9);
  a.receiveShadow = true;
  casa.add(a);
  // Cesta con manta y planta
  cilindro(0.2, 0.18, 0.38, mat.cesta, 9.95, 0.19, 1.9);
  cajaSuave(0.3, 0.1, 0.3, 0.04, mat.lino, 9.95, 0.42, 1.9);
  // Cuadro en el muro poniente
  const c = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.84), mat.cuadro);
  c.rotation.y = Math.PI / 2;
  c.position.set(5.485, 1.55, 1.9);
  casa.add(c);
  caja(0.02, 0.9, 0.68, mat.maderaClara, 5.47, 1.55, 1.9, casa, false);
  // Clóset en el muro sur
  caja(2.6, 2.4, 0.6, mat.gabinete, 9.45, 1.2, 3.44);
  for (let i = 0; i < 4; i++) caja(0.005, 2.3, 0.002, mat.negro, 8.15 + i * 0.65, 1.2, 3.135, casa, false);
}

// ---------- Recámara 2 ----------
{
  const cx = 9.0;
  caja(1.5, 0.3, 2.05, mat.maderaClara, cx, 0.15, 6.3);
  cajaSuave(1.42, 0.24, 1.98, 0.08, mat.blanco, cx, 0.42, 6.3);
  cajaSuave(1.52, 0.1, 1.5, 0.05, mat.telaArena, cx, 0.56, 6.0);
  cajaSuave(0.6, 0.15, 0.36, 0.07, mat.blanco, cx - 0.33, 0.62, 7.05).rotation.x = 0.3;
  cajaSuave(0.6, 0.15, 0.36, 0.07, mat.blanco, cx + 0.33, 0.62, 7.05).rotation.x = 0.3;
  caja(1.6, 0.95, 0.06, mat.madera, cx, 0.75, 7.27);
  caja(0.45, 0.45, 0.4, mat.maderaClara, cx - 1.05, 0.225, 7.05);
  cilindro(0.1, 0.12, 0.3, mat.ceramica, cx - 1.05, 0.6, 7.05);
  // Escritorio y silla
  caja(1.3, 0.04, 0.6, mat.maderaClara, 10.05, 0.75, 4.2);
  for (const dx of [-0.6, 0.6]) caja(0.04, 0.73, 0.55, mat.maderaClara, 10.05 + dx, 0.37, 4.2);
  cajaSuave(0.45, 0.06, 0.45, 0.02, mat.telaArena, 10.05, 0.46, 4.75);
  cajaSuave(0.45, 0.4, 0.05, 0.02, mat.telaArena, 10.05, 0.7, 4.98);
  cilindro(0.04, 0.04, 0.44, mat.negro, 10.05, 0.22, 4.75, 10);
  const c = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.62), mat.cuadro2);
  c.position.set(9.0, 1.65, 7.235);
  c.rotation.y = Math.PI;
  casa.add(c);
}

// ---------- Baño ----------
{
  caja(0.5, 0.82, 0.9, mat.maderaClara, 5.72, 0.41, 6.45);
  caja(0.52, 0.04, 0.92, mat.marmol, 5.72, 0.84, 6.45);
  esfera(0.16, mat.blanco, 5.72, 0.88, 6.45, 1, 0.4, 1.4);
  const espejo = new THREE.Mesh(new THREE.CircleGeometry(0.34, 40), mat.espejo);
  espejo.rotation.y = Math.PI / 2;
  espejo.position.set(5.47, 1.5, 6.45);
  casa.add(espejo);
  cajaSuave(0.38, 0.4, 0.55, 0.12, mat.blanco, 6.3, 0.2, 7.02);
  cajaSuave(0.36, 0.35, 0.16, 0.05, mat.blanco, 6.3, 0.5, 7.24);
  // Regadera
  caja(0.78, 0.06, 0.9, mat.blanco, 6.95, 0.03, 6.82);
  const cancel = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.0), mat.vidrio);
  cancel.position.set(6.55, 1.0, 6.82);
  cancel.rotation.y = Math.PI / 2;
  casa.add(cancel);
  cilindro(0.1, 0.1, 0.02, mat.acero, 6.95, 2.1, 6.95, 20);
}

// ---------- Interacción ----------
const ESPACIO_POR_ID = Object.fromEntries(ESPACIOS.map((e) => [e.id, e]));
const pos = new THREE.Vector3(3.9, OJO, 4.15);
let giro = 0;
let inclinacion = -0.06;
let modo = "caminar"; // o "maqueta"
let animacion = null;

const orbita = new OrbitControls(camara, renderer.domElement);
orbita.enabled = false;
orbita.enableDamping = true;
orbita.target.set(ANCHO / 2, 0, FONDO / 2);
orbita.minDistance = 7;
orbita.maxDistance = 22;
orbita.maxPolarAngle = 1.2;
orbita.enablePan = false;

function caminable(x, z) {
  if (x < MARGEN || z < MARGEN || x > ANCHO - MARGEN || z > FONDO - MARGEN) return false;
  const e = espacioEn(x, z);
  if (!e) return false;
  // lejos de los muros interiores salvo en los pasos
  for (const b of MUEBLES_BLOQUEO) {
    if (x > b.x0 - 0.15 && x < b.x1 + 0.15 && z > b.z0 - 0.15 && z < b.z1 + 0.15) return false;
  }
  return !cruzaMuro(pos.x, pos.z, x, z);
}

// ¿El segmento cruza un muro fuera de un vano o puerta abierta?
function cruzaMuro(x0, z0, x1, z1) {
  for (const m of MUROS) {
    const [ax, az] = m.a;
    const [bx, bz] = m.b;
    const enX = Math.abs(bz - az) < 1e-6;
    if (enX) {
      if ((z0 - az) * (z1 - az) >= 0) continue;
      const t = (az - z0) / (z1 - z0);
      const x = x0 + t * (x1 - x0);
      if (x < Math.min(ax, bx) || x > Math.max(ax, bx)) continue;
      const d = x - Math.min(ax, bx);
      const paso = m.aberturas.some((ab) => ab.tipo === "vano" && d > ab.de + 0.12 && d < ab.a - 0.12);
      if (!paso) return true;
    } else {
      if ((x0 - ax) * (x1 - ax) >= 0) continue;
      const t = (ax - x0) / (x1 - x0);
      const z = z0 + t * (z1 - z0);
      if (z < Math.min(az, bz) || z > Math.max(az, bz)) continue;
      const d = z - Math.min(az, bz);
      const paso = m.aberturas.some((ab) => ab.tipo === "vano" && d > ab.de + 0.12 && d < ab.a - 0.12);
      if (!paso) return true;
    }
  }
  return false;
}

function suavizar(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function ir(destX, destZ, destGiro = null, duracion = 900) {
  const desde = { x: pos.x, z: pos.z, giro, inc: inclinacion };
  let hasta = destGiro;
  if (hasta !== null) {
    while (hasta - giro > Math.PI) hasta -= Math.PI * 2;
    while (hasta - giro < -Math.PI) hasta += Math.PI * 2;
  }
  animacion = { inicio: performance.now(), duracion, desde, destX, destZ, destGiro: hasta };
}

function irAEspacio(id) {
  const e = ESPACIO_POR_ID[id];
  if (!e) return;
  if (modo === "maqueta") ponerModo("caminar", e);
  else ir(e.vista.x, e.vista.z, e.vista.giro, 1300);
  marcarActivo(id);
}

// ---------- Arrastrar para mirar y tocar para caminar ----------
const raycaster = new THREE.Raycaster();
const puntero = new THREE.Vector2();
const aro = new THREE.Mesh(
  new THREE.RingGeometry(0.17, 0.22, 40),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false })
);
aro.rotation.x = -Math.PI / 2;
aro.visible = false;
escena.add(aro);

let toque = null;
function rayoAlPiso(ev) {
  const r = lienzo.getBoundingClientRect();
  puntero.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
  puntero.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(puntero, camara);
  const choques = raycaster.intersectObject(casa, true).filter((c) => !(c.object.material && c.object.material.transparent));
  if (!choques.length) return null;
  const primero = choques[0];
  return pisos.includes(primero.object) ? primero.point : null;
}

lienzo.addEventListener("pointerdown", (ev) => {
  if (modo !== "caminar") return;
  toque = { x: ev.clientX, y: ev.clientY, t: performance.now(), giro, inc: inclinacion, movio: false };
  lienzo.setPointerCapture(ev.pointerId);
  lienzo.classList.add("arrastrando");
});

lienzo.addEventListener("pointermove", (ev) => {
  if (modo === "caminar" && toque) {
    const dx = ev.clientX - toque.x;
    const dy = ev.clientY - toque.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) toque.movio = true;
    if (toque.movio) {
      const k = 2.6 / window.innerWidth;
      giro = toque.giro + dx * k;
      inclinacion = Math.max(-1.1, Math.min(0.9, toque.inc + dy * k));
      animacion = animacion && animacion.destGiro !== null ? { ...animacion, destGiro: null } : animacion;
      ocultarPista();
    }
    return;
  }
  if (modo === "caminar" && ev.pointerType === "mouse") {
    const p = rayoAlPiso(ev);
    if (p && caminable(p.x, p.z)) {
      aro.position.set(p.x, 0.012, p.z);
      aro.visible = true;
    } else {
      aro.visible = false;
    }
  }
});

function soltar(ev) {
  if (!toque) return;
  const fue = toque;
  toque = null;
  lienzo.classList.remove("arrastrando");
  if (fue.movio || performance.now() - fue.t > 450) return;
  const p = rayoAlPiso(ev);
  if (p && caminable(p.x, p.z)) {
    aro.position.set(p.x, 0.012, p.z);
    aro.visible = true;
    ir(p.x, p.z, null, Math.min(1600, 450 + Math.hypot(p.x - pos.x, p.z - pos.z) * 260));
    ocultarPista();
  }
}
lienzo.addEventListener("pointerup", soltar);
lienzo.addEventListener("pointercancel", () => {
  toque = null;
  lienzo.classList.remove("arrastrando");
});

// Teclado en computadora
const teclas = new Set();
window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) {
    teclas.add(e.code);
    if (e.code.startsWith("Arrow")) e.preventDefault();
  }
});
window.addEventListener("keyup", (e) => teclas.delete(e.code));

// ---------- Interfaz ----------
const etiqueta = $("espacio-actual");
const botonesEspacio = {};
const lista = $("paradas");
for (const id of PARADAS) {
  const e = ESPACIO_POR_ID[id];
  const li = document.createElement("li");
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = e.nombre;
  b.addEventListener("click", () => irAEspacio(id));
  li.appendChild(b);
  lista.appendChild(li);
  botonesEspacio[id] = b;
}

let activo = null;
function marcarActivo(id) {
  if (id === activo) return;
  activo = id;
  const e = ESPACIO_POR_ID[id];
  etiqueta.textContent = e ? e.nombre : "";
  for (const [k, b] of Object.entries(botonesEspacio)) b.setAttribute("aria-current", k === id ? "true" : "false");
  if (botonesEspacio[id]) botonesEspacio[id].scrollIntoView({ block: "nearest", inline: "nearest" });
  const conFoto = e && e.render;
  $("ver-foto").hidden = !conFoto;
  if (history.replaceState && e) history.replaceState(null, "", "#" + id);
  document.querySelectorAll("#minimapa [data-espacio]").forEach((r) => r.classList.toggle("activo", r.dataset.espacio === id));
}

// Minimapa con los mismos datos del plano
{
  const svg = $("minimapa");
  const ns = "http://www.w3.org/2000/svg";
  svg.setAttribute("viewBox", `-0.2 -0.2 ${ANCHO + 0.4} ${FONDO + 0.4}`);
  for (const e of ESPACIOS) {
    const r = document.createElementNS(ns, "rect");
    r.setAttribute("x", e.x0);
    r.setAttribute("y", e.z0);
    r.setAttribute("width", e.x1 - e.x0);
    r.setAttribute("height", e.z1 - e.z0);
    r.dataset.espacio = e.id;
    r.addEventListener("click", () => irAEspacio(e.vista ? e.id : "sala"));
    svg.appendChild(r);
  }
  const punto = document.createElementNS(ns, "g");
  punto.setAttribute("id", "yo");
  punto.innerHTML = '<path d="M0 0 L-0.55 -1.3 A1.4 1.4 0 0 1 0.55 -1.3 Z" class="cono"/><circle r="0.28"/>';
  svg.appendChild(punto);
}

function actualizarMinimapa() {
  const yo = $("yo");
  if (yo) yo.setAttribute("transform", `translate(${pos.x} ${pos.z}) rotate(${(-giro * 180) / Math.PI})`);
}

// Foto del render del espacio
$("ver-foto").addEventListener("click", () => {
  const e = ESPACIO_POR_ID[activo];
  if (!e || !e.render) return;
  $("foto-grande").src = e.render;
  $("foto-grande").alt = e.nombre + ", render de muestra";
  $("foto-titulo").textContent = e.nombre + " · render del proyecto";
  $("visor-foto").showModal();
});
$("cerrar-foto").addEventListener("click", () => $("visor-foto").close());

// Cambiar entre caminar y maqueta
const botonModo = $("modo");
function ponerModo(nuevo, destino) {
  modo = nuevo;
  animacion = null;
  aro.visible = false;
  if (modo === "maqueta") {
    techo.visible = false;
    orbita.enabled = true;
    camara.position.set(ANCHO / 2 - 7, 12, FONDO / 2 + 10);
    orbita.target.set(ANCHO / 2, 0, FONDO / 2);
    orbita.update();
    botonModo.textContent = "Caminar por dentro";
    document.body.classList.add("en-maqueta");
  } else {
    techo.visible = true;
    orbita.enabled = false;
    const e = destino || ESPACIO_POR_ID[activo] || ESPACIO_POR_ID.sala;
    pos.set(e.vista.x, OJO, e.vista.z);
    giro = e.vista.giro;
    inclinacion = -0.06;
    botonModo.textContent = "Ver maqueta";
    document.body.classList.remove("en-maqueta");
    marcarActivo(e.id);
  }
}
botonModo.addEventListener("click", () => ponerModo(modo === "caminar" ? "maqueta" : "caminar"));

// Toque en la maqueta: entrar al espacio tocado
renderer.domElement.addEventListener("click", (ev) => {
  if (modo !== "maqueta") return;
  const r = lienzo.getBoundingClientRect();
  puntero.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
  puntero.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(puntero, camara);
  const h = raycaster.intersectObjects(pisos, false)[0];
  if (h) {
    const e = ESPACIO_POR_ID[h.object.userData.espacio];
    if (e) ponerModo("caminar", e);
  }
});

const pista = $("pista");
let pistaOculta = false;
function ocultarPista() {
  if (pistaOculta) return;
  pistaOculta = true;
  pista.classList.add("oculta");
}

// ---------- Tamaño y ciclo ----------
function ajustar() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (modoSVG) renderer.setSize(w, h);
  else renderer.setSize(w, h, false);
  camara.aspect = w / h;
  camara.fov = w < h ? 78 : 68;
  camara.updateProjectionMatrix();
}
window.addEventListener("resize", ajustar);
ajustar();

const reloj = new THREE.Clock();
let ultimoSVG = 0;
function cuadro() {
  const dt = Math.min(0.05, reloj.getDelta());
  if (modo === "caminar") {
    if (animacion) {
      const t = Math.min(1, (performance.now() - animacion.inicio) / animacion.duracion);
      const s = suavizar(t);
      pos.x = animacion.desde.x + (animacion.destX - animacion.desde.x) * s;
      pos.z = animacion.desde.z + (animacion.destZ - animacion.desde.z) * s;
      if (animacion.destGiro !== null) {
        giro = animacion.desde.giro + (animacion.destGiro - animacion.desde.giro) * s;
        inclinacion = animacion.desde.inc + (-0.06 - animacion.desde.inc) * s;
      }
      if (t >= 1) {
        animacion = null;
        setTimeout(() => { if (!animacion) aro.visible = false; }, 400);
      }
    }
    if (teclas.size) {
      const v = 1.6 * dt;
      let fx = 0;
      let fz = 0;
      if (teclas.has("KeyW") || teclas.has("ArrowUp")) fz -= 1;
      if (teclas.has("KeyS") || teclas.has("ArrowDown")) fz += 1;
      if (teclas.has("KeyA")) fx -= 1;
      if (teclas.has("KeyD")) fx += 1;
      if (teclas.has("ArrowLeft")) giro += 1.6 * dt;
      if (teclas.has("ArrowRight")) giro -= 1.6 * dt;
      if (fx || fz) {
        const sin = Math.sin(giro);
        const cos = Math.cos(giro);
        const nx = pos.x + (fx * cos + fz * sin) * v;
        const nz = pos.z + (-fx * sin + fz * cos) * v;
        if (caminable(nx, nz)) {
          pos.x = nx;
          pos.z = nz;
        }
        ocultarPista();
      }
    }
    camara.position.copy(pos);
    camara.rotation.set(inclinacion, giro, 0);
    const e = espacioEn(pos.x, pos.z);
    if (e) marcarActivo(e.id);
    actualizarMinimapa();
  } else {
    orbita.update();
  }
  aro.material.opacity = 0.55 + Math.sin(performance.now() / 220) * 0.25;
  if (!modoSVG || performance.now() - ultimoSVG > 700) {
    renderer.render(escena, camara);
    ultimoSVG = performance.now();
  }
  requestAnimationFrame(cuadro);
}

// ---------- Arranque ----------
const inicio = ESPACIO_POR_ID[location.hash.slice(1)] || ESPACIO_POR_ID.sala;
pos.set(inicio.vista.x, OJO, inicio.vista.z);
giro = inicio.vista.giro;
marcarActivo(inicio.id);

manejador.onLoad = () => {
  barraCarga.style.width = "100%";
  setTimeout(() => cargador.classList.add("listo"), 250);
};
// Si la vista de la ciudad tarda, la escena se muestra igual.
setTimeout(() => cargador.classList.add("listo"), 6000);
requestAnimationFrame(cuadro);
