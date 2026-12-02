// js/main.js
// Archivo principal. Tres modos de vista (botones o teclas 1, 2 y 3):
//   1 · Villa        → vista aérea con OrbitControls
//   2 · Exhibición   → los 4 objetos de cerca
//   3 · Caminar      → recorrido a pie (WASD / flechas + arrastrar para mirar)
import * as THREE from 'three';
import { OrbitControls } from './OrbitControls.js';

import { CasaNavidena } from './CasaNavidena.js';
import { ArbolNavideno } from './ArbolNavideno.js';
import { FarolBaston } from './FarolBaston.js';
import { Corona } from './Corona.js';
import { Villa } from './Villa.js';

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
controls.maxPolarAngle = Math.PI * 0.49;    // no deja pasar por debajo del suelo
controls.minDistance = 2;
controls.maxDistance = 150;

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
// 6. MODO CAMINAR (primera persona)
// ==========================================
let modoActual = 1;
let yaw = 0;                // giro a izquierda/derecha
let pitch = 0;              // mirar arriba/abajo
const teclas = {};          // teclas que están presionadas
const ALTURA_OJOS = 1.7;
const VELOCIDAD = 7;        // unidades por segundo
const LIMITE = 60;          // hasta dónde se puede caminar

window.addEventListener('keydown', e => {
    teclas[e.key.toLowerCase()] = true;
    if (e.key === '1') cambiarModo(1);
    if (e.key === '2') cambiarModo(2);
    if (e.key === '3') cambiarModo(3);
});
window.addEventListener('keyup', e => {
    teclas[e.key.toLowerCase()] = false;
});

// Arrastrar el mouse (o el dedo) para mirar alrededor
let arrastrando = false;
let ultimoX = 0;
let ultimoY = 0;
renderer.domElement.addEventListener('pointerdown', e => {
    arrastrando = true;
    ultimoX = e.clientX;
    ultimoY = e.clientY;
});
window.addEventListener('pointerup', () => { arrastrando = false; });
window.addEventListener('pointermove', e => {
    if (modoActual !== 3 || !arrastrando) return;
    yaw -= (e.clientX - ultimoX) * 0.004;
    pitch -= (e.clientY - ultimoY) * 0.004;
    pitch = Math.max(-1.2, Math.min(1.2, pitch));    // no dar maromas
    ultimoX = e.clientX;
    ultimoY = e.clientY;
});

// Botones en pantalla (para celular)
document.querySelectorAll('#flechas button').forEach(boton => {
    const tecla = boton.dataset.tecla;
    boton.addEventListener('pointerdown', () => { teclas[tecla] = true; });
    boton.addEventListener('pointerup', () => { teclas[tecla] = false; });
    boton.addEventListener('pointerleave', () => { teclas[tecla] = false; });
});

function caminar(dt) {
    let velocidad = VELOCIDAD;
    if (teclas['shift']) velocidad = VELOCIDAD * 2;

    // hacia dónde mira la cámara en el piso (sin subir ni bajar)
    const adelanteX = -Math.sin(yaw);
    const adelanteZ = -Math.cos(yaw);
    const derechaX = Math.cos(yaw);
    const derechaZ = -Math.sin(yaw);

    let moverX = 0;
    let moverZ = 0;
    if (teclas['w'] || teclas['arrowup']) { moverX += adelanteX; moverZ += adelanteZ; }
    if (teclas['s'] || teclas['arrowdown']) { moverX -= adelanteX; moverZ -= adelanteZ; }
    if (teclas['d'] || teclas['arrowright']) { moverX += derechaX; moverZ += derechaZ; }
    if (teclas['a'] || teclas['arrowleft']) { moverX -= derechaX; moverZ -= derechaZ; }

    camera.position.x += moverX * velocidad * dt;
    camera.position.z += moverZ * velocidad * dt;

    // no salirse del mapa
    camera.position.x = Math.max(-LIMITE, Math.min(LIMITE, camera.position.x));
    camera.position.z = Math.max(-LIMITE, Math.min(LIMITE, camera.position.z));
    camera.position.y = ALTURA_OJOS;

    camera.rotation.set(pitch, yaw, 0, 'YXZ');
}

// ==========================================
// 7. CAMBIO DE MODO
// ==========================================
function cambiarModo(numero) {
    modoActual = numero;
    villa.visible = (numero !== 2);
    exhibicion.visible = (numero === 2);
    controls.enabled = (numero !== 3);
    document.getElementById('flechas').style.display = (numero === 3) ? 'grid' : 'none';

    if (numero === 1) {
        camera.position.set(0, 30, 62);
        controls.target.set(0, 0, 0);
        scene.fog.near = 60;
        scene.fog.far = 170;
    }
    if (numero === 2) {
        camera.position.set(499, 6, 23);
        controls.target.set(499, 2.6, 0);
        scene.fog.near = 90;
        scene.fog.far = 200;
    }
    if (numero === 3) {
        yaw = 0;
        pitch = 0;
        camera.position.set(0, ALTURA_OJOS, 34);     // empieza en la avenida sur, mirando a la glorieta
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
        scene.fog.near = 40;
        scene.fog.far = 140;
    }
    controls.update();

    document.querySelectorAll('#modos button').forEach(boton => {
        boton.classList.toggle('activo', Number(boton.dataset.modo) === numero);
    });
}

document.querySelectorAll('#modos button').forEach(boton => {
    boton.addEventListener('click', () => cambiarModo(Number(boton.dataset.modo)));
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

cambiarModo(1);

// ==========================================
// 8. ANIMACIÓN
// ==========================================
const reloj = new THREE.Clock();

function animar() {
    requestAnimationFrame(animar);
    const dt = Math.min(reloj.getDelta(), 0.1);

    if (modoActual === 3) {
        caminar(dt);
    }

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

    controls.update();
    renderer.render(scene, camera);
}
animar();
