// js/main.js
// Archivo principal. Tres modos de vista (botones o teclas 1, 2 y 3):
//   1 · Villa        → vista aérea libre con OrbitControls
//   2 · Exhibición   → los 4 objetos de cerca
//   3 · Recorrido    → navegación por 10 hotspots (modo principal)
import * as THREE from 'three';
import { OrbitControls } from './OrbitControls.js';

import { CasaNavidena } from './CasaNavidena.js';
import { ArbolNavideno } from './ArbolNavideno.js';
import { FarolBaston } from './FarolBaston.js';
import { Corona } from './Corona.js';
import { Villa } from './Villa.js';
import { Hotspots } from './Hotspots.js';

// ==========================================
// 1. ESCENA, CÁMARA Y RENDERER
// ==========================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c1226);
scene.fog = new THREE.Fog(0x0c1226, 60, 170);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 500);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;

// ==========================================
// 2. LUCES DE NOCHE
// ==========================================
scene.add(new THREE.AmbientLight(0x6f7bb0, 0.5));
scene.add(new THREE.HemisphereLight(0x8fa3d8, 0x2b2a3a, 0.3));

// "Luna": luz direccional que también hace las sombras
const luna = new THREE.DirectionalLight(0xb7c8ff, 0.6);
luna.position.set(-30, 55, 35);
luna.castShadow = true;
luna.shadow.mapSize.set(2048, 2048);
luna.shadow.camera.left = -65;
luna.shadow.camera.right = 65;
luna.shadow.camera.top = 65;
luna.shadow.camera.bottom = -65;
luna.shadow.camera.near = 1;
luna.shadow.camera.far = 170;
luna.shadow.bias = -0.0006;
scene.add(luna);

// ==========================================
// 3. LA VILLA
// ==========================================
const villa = new Villa().getObject();
scene.add(villa);

// ==========================================
// 4. EXHIBICIÓN (cada objeto de cerca)
// ==========================================
// Está lejos de la villa (en X = 500) para que no se mezclen
const exhibicion = new THREE.Group();
exhibicion.position.set(500, 0, 0);
exhibicion.visible = false;
scene.add(exhibicion);

const plataforma = new THREE.Mesh(
    new THREE.BoxGeometry(44, 0.3, 16),
    new THREE.MeshStandardMaterial({ color: 0x2a3043, roughness: 0.9 })
);
plataforma.position.set(-1, -0.15, 0);
plataforma.receiveShadow = true;
exhibicion.add(plataforma);

const casaEx = new CasaNavidena().getObject();
casaEx.position.set(-11, 0, -1);
exhibicion.add(casaEx);

const arbolEx = new ArbolNavideno({ altura: 4.2, semilla: 5 }).getObject();
arbolEx.position.set(1.5, 0, 0);
exhibicion.add(arbolEx);

const farolEx = new FarolBaston({ altura: 4.2, intensidad: 1.6, alcance: 12, halo: true }).getObject();
farolEx.position.set(5.2, 0, 0);
exhibicion.add(farolEx);

const coronaEx = new Corona({ radio: 0.5 }).getObject();
coronaEx.scale.setScalar(2.4);
coronaEx.position.set(9.5, 2.3, 0);
exhibicion.add(coronaEx);

// ==========================================
// 5. NIEVE CAYENDO (sigue a la cámara)
// ==========================================
const CANTIDAD_COPOS = 1600;
const posicionesCopos = new Float32Array(CANTIDAD_COPOS * 3);
for (let i = 0; i < CANTIDAD_COPOS; i++) {
    posicionesCopos[i * 3] = (Math.random() - 0.5) * 70;
    posicionesCopos[i * 3 + 1] = Math.random() * 30;
    posicionesCopos[i * 3 + 2] = (Math.random() - 0.5) * 70;
}
const geometriaCopos = new THREE.BufferGeometry();
geometriaCopos.setAttribute('position', new THREE.BufferAttribute(posicionesCopos, 3));
const nieve = new THREE.Points(geometriaCopos, new THREE.PointsMaterial({
    color: 0xffffff, size: 0.12, transparent: true, opacity: 0.85, depthWrite: false
}));
nieve.frustumCulled = false;     // la nieve siempre se dibuja
scene.add(nieve);

// ==========================================
// 6. HOTSPOTS DE NAVEGACIÓN
// ==========================================
// Los 10 puntos se editan en js/HotspotsDatos.js
const hotspots = new Hotspots(camera, controls, renderer.domElement);
scene.add(hotspots.getObject());

// ==========================================
// 7. CAMBIO DE MODO
// ==========================================
let modoActual = 1;

// Ajustes de OrbitControls según el modo
function configurarControles(numero) {
    if (numero === 3) {
        // Recorrido: se mira alrededor desde el punto donde estás (sin zoom ni desplazamiento)
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.rotateSpeed = -0.35;                // negativo = arrastrar como "mirar alrededor"
        controls.minDistance = 0;
        controls.maxDistance = Infinity;
        controls.minPolarAngle = 0.25;
        controls.maxPolarAngle = Math.PI - 0.25;
    } else {
        // Vista libre: orbitar alrededor de un punto
        controls.enableZoom = true;
        controls.enablePan = true;
        controls.rotateSpeed = 1;
        controls.minDistance = 2;
        controls.maxDistance = 150;
        controls.minPolarAngle = 0;
        controls.maxPolarAngle = Math.PI * 0.49;     // no deja pasar por debajo del suelo
    }
}

function cambiarModo(numero) {
    modoActual = numero;
    villa.visible = (numero !== 2);
    exhibicion.visible = (numero === 2);
    configurarControles(numero);
    hotspots.activar(numero === 3);

    const ayuda = document.getElementById('ayuda');

    if (numero === 1) {
        controls.enabled = true;
        camera.position.set(0, 30, 62);
        controls.target.set(0, 0, 0);
        scene.fog.near = 60;
        scene.fog.far = 170;
        ayuda.textContent = 'Arrastra para rotar · rueda para acercar · clic derecho para mover';
    }
    if (numero === 2) {
        controls.enabled = true;
        camera.position.set(499, 6, 23);
        controls.target.set(499, 2.6, 0);
        scene.fog.near = 90;
        scene.fog.far = 200;
        ayuda.textContent = 'Arrastra para rotar · rueda para acercar · clic derecho para mover';
    }
    if (numero === 3) {
        scene.fog.near = 70;
        scene.fog.far = 190;
        // si ya habíamos estado en un hotspot volvemos a él; si no, empezamos en el 1
        let inicio = hotspots.indiceActual;
        if (inicio < 0) inicio = 0;
        hotspots.indiceActual = -1;
        hotspots.irA(inicio, true);
        ayuda.textContent = 'Haz clic en los puntos dorados o usa ◀ ▶ para moverte · arrastra para mirar alrededor';
    }
    controls.update();

    document.querySelectorAll('#modos button').forEach(boton => {
        boton.classList.toggle('activo', Number(boton.dataset.modo) === numero);
    });
}

document.querySelectorAll('#modos button').forEach(boton => {
    boton.addEventListener('click', () => cambiarModo(Number(boton.dataset.modo)));
});

window.addEventListener('keydown', e => {
    if (e.key === '1') cambiarModo(1);
    if (e.key === '2') cambiarModo(2);
    if (e.key === '3') cambiarModo(3);
    if (modoActual === 3 && e.key === 'ArrowRight') hotspots.siguiente();
    if (modoActual === 3 && e.key === 'ArrowLeft') hotspots.anterior();
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

cambiarModo(3);       // la villa abre en el modo Recorrido (hotspots)

// ==========================================
// 8. ANIMACIÓN
// ==========================================
const reloj = new THREE.Clock();

function animar() {
    requestAnimationFrame(animar);
    const dt = Math.min(reloj.getDelta(), 0.1);

    // Hotspots: vuelo de cámara y animación de los marcadores
    hotspots.actualizar(dt);

    // Nieve: cae y se queda alrededor de la cámara
    nieve.position.x = camera.position.x;
    nieve.position.z = camera.position.z;
    const posiciones = geometriaCopos.attributes.position;
    for (let i = 0; i < CANTIDAD_COPOS; i++) {
        let y = posiciones.getY(i) - dt * (1.2 + (i % 5) * 0.25);
        if (y < 0) y = 30;
        posiciones.setY(i, y);
    }
    posiciones.needsUpdate = true;

    coronaEx.rotation.y += dt * 0.5;        // la corona gira en la exhibición

    // Mientras la cámara vuela, los controles no deben moverla
    if (controls.enabled) {
        controls.update();
    }
    renderer.render(scene, camera);
}
animar();
