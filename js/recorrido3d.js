import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ANCHO, FONDO, ESPACIOS, PARADAS, MUROS, MUEBLES_BLOQUEO, espacioEn } from "./depa.js?v=20261221b";
import { construirEscena } from "./escena3d.js?v=20261221b";

const OJO = 1.6;
const MARGEN = 0.32;

const $ = (id) => document.getElementById(id);
let lienzo = $("escena");
// Modo de revisión sin tarjeta gráfica: ?svg dibuja la escena en SVG, sin texturas ni sombras.
const modoSVG = new URLSearchParams(location.search).has("svg");
const cargador = $("cargador");
const esCelular = Math.min(window.innerWidth, window.innerHeight) < 820;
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, esCelular ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // La escena no se mueve: las sombras se calculan una vez, no en cada cuadro.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
}

const camara = new THREE.PerspectiveCamera(72, 1, 0.05, 200);
camara.rotation.order = "YXZ";

const manejador = new THREE.LoadingManager();
manejador.onProgress = (_u, hechos, total) => {
  barraCarga.style.width = Math.round((hechos / total) * 100) + "%";
};
const cargaTex = new THREE.TextureLoader(manejador);

const { escena, casa, pisos, techo, sol, fondoCiudad, sueloCiudad } = construirEscena({
  crearLienzo: (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }),
  anisotropia: renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1,
  cargarTextura: (url) => cargaTex.load(url)
});

if (esCelular) sol.shadow.mapSize.set(1024, 1024);
const fondoNormal = escena.background.clone();
const fondoMaqueta = new THREE.Color(0xe9e2d7);
let sucio = true;
const pedirCuadro = () => { sucio = true; };

if (!modoSVG) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.5;
} else {
  escena.add(new THREE.AmbientLight(0xffffff, 0.9));
}

// ---------- Interacción ----------
const ESPACIO_POR_ID = Object.fromEntries(ESPACIOS.map((e) => [e.id, e]));
const pos = new THREE.Vector3(3.9, OJO, 4.15);
let giro = 0;
let inclinacion = -0.06;
let modo = "caminar"; // o "maqueta"
let animacion = null;
// Mientras la persona no camine por su cuenta, se muestra el espacio que eligió en los botones.
let paradaFija = true;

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
  paradaFija = true;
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
    paradaFija = false;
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
  if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
  sucio = true;
  animacion = null;
  aro.visible = false;
  if (modo === "maqueta") {
    techo.visible = false;
    fondoCiudad.visible = false;
    sueloCiudad.visible = false;
    escena.background = fondoMaqueta;
    orbita.enabled = true;
    camara.position.set(ANCHO / 2 - 7, 12, FONDO / 2 + 10);
    orbita.target.set(ANCHO / 2, 0, FONDO / 2);
    orbita.update();
    botonModo.textContent = "Caminar por dentro";
    document.body.classList.add("en-maqueta");
  } else {
    techo.visible = true;
    fondoCiudad.visible = true;
    sueloCiudad.visible = true;
    escena.background = fondoNormal;
    orbita.enabled = false;
    const e = destino || ESPACIO_POR_ID[activo] || ESPACIO_POR_ID.sala;
    paradaFija = true;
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
  sucio = true;
}
window.addEventListener("resize", ajustar);
ajustar();

const reloj = new THREE.Clock();
let ultimoSVG = 0;
const ultimaMatriz = new Float32Array(16);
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
        paradaFija = false;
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
    if (e && !paradaFija) marcarActivo(e.id);
    actualizarMinimapa();
  } else {
    orbita.update();
  }
  aro.material.opacity = 0.55 + Math.sin(performance.now() / 220) * 0.25;
  camara.updateMatrixWorld();
  const m = camara.matrixWorld.elements;
  let cambio = sucio || aro.visible;
  for (let i = 0; i < 16 && !cambio; i++) if (Math.abs(m[i] - ultimaMatriz[i]) > 1e-6) cambio = true;
  if (cambio && (!modoSVG || performance.now() - ultimoSVG > 700)) {
    renderer.render(escena, camara);
    ultimoSVG = performance.now();
    ultimaMatriz.set(m);
    sucio = false;
  }
  requestAnimationFrame(cuadro);
}

// ---------- Arranque ----------
const inicio = ESPACIO_POR_ID[location.hash.slice(1)] || ESPACIO_POR_ID.sala;
pos.set(inicio.vista.x, OJO, inicio.vista.z);
giro = inicio.vista.giro;
marcarActivo(inicio.id);

manejador.onLoad = () => {
  sucio = true;
  barraCarga.style.width = "100%";
  setTimeout(() => cargador.classList.add("listo"), 250);
};
// Si la vista de la ciudad tarda, la escena se muestra igual.
setTimeout(() => cargador.classList.add("listo"), 6000);
requestAnimationFrame(cuadro);
