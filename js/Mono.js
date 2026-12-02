// js/Mono.js
// Moño de listón reutilizable (lo usan Corona, FarolBaston y CasaNavidena).
// El moño queda en el plano XY, mirando hacia +Z, centrado en el nudo.
import * as THREE from 'three';

// Geometrías compartidas por todos los moños (se crean una sola vez)
let _geoLazo = null, _geoLazoChico = null, _geoCola = null;

function crearAnillo(rx, ry, hx, hy, grosor) {
    // Lazo = óvalo exterior con un hueco interior, extruido para darle grosor
    const forma = new THREE.Shape();
    forma.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
    const hueco = new THREE.Path();
    hueco.absellipse(0, 0, hx, hy, 0, Math.PI * 2, true, 0);
    forma.holes.push(hueco);
    return new THREE.ExtrudeGeometry(forma, {
        depth: grosor, bevelEnabled: true, bevelThickness: 0.008,
        bevelSize: 0.008, bevelSegments: 2, curveSegments: 24
    });
}

function crearCola(ancho, largo, muesca) {
    // Cola con corte en V ("cola de golondrina")
    const f = new THREE.Shape();
    f.moveTo(-ancho / 2, 0);
    f.lineTo(ancho / 2, 0);
    f.lineTo(ancho / 2, -largo);
    f.lineTo(0, -largo + muesca);
    f.lineTo(-ancho / 2, -largo);
    f.closePath();
    return new THREE.ExtrudeGeometry(f, { depth: 0.012, bevelEnabled: false });
}

/**
 * @param {Object} op
 * @param {number} op.color   color del listón (hex)
 * @param {number} op.escala  escala general (1 = ~0.9 de ancho)
 * @param {boolean} op.colas  si lleva colas colgando
 */
export function crearMono({ color = 0xc8102e, escala = 1, colas = true } = {}) {
    if (!_geoLazo) {
        _geoLazo = crearAnillo(0.27, 0.16, 0.185, 0.085, 0.05);
        _geoLazoChico = crearAnillo(0.19, 0.11, 0.12, 0.05, 0.045);
        _geoCola = crearCola(0.14, 0.52, 0.11);
    }

    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
        color, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide
    });
    const matOscuro = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color).multiplyScalar(0.7), roughness: 0.5
    });

    // Colas (van detrás de los lazos)
    if (colas) {
        [-1, 1].forEach(lado => {
            const cola = new THREE.Mesh(_geoCola, mat);
            cola.position.set(lado * 0.07, -0.05, -0.01);
            cola.rotation.z = lado * 0.28;
            cola.castShadow = true;
            g.add(cola);
        });
    }

    // Lazos grandes
    [-1, 1].forEach(lado => {
        const lazo = new THREE.Mesh(_geoLazo, mat);
        lazo.position.set(lado * 0.27, 0.02, -0.02);
        lazo.rotation.set(0, lado * -0.45, lado * 0.16);
        lazo.castShadow = true;
        g.add(lazo);
    });

    // Lazos chicos (le dan volumen)
    [-1, 1].forEach(lado => {
        const lazo = new THREE.Mesh(_geoLazoChico, mat);
        lazo.position.set(lado * 0.17, 0.09, 0.03);
        lazo.rotation.set(0, lado * -0.3, lado * 0.85);
        g.add(lazo);
    });

    // Nudo central
    const nudo = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), matOscuro);
    nudo.scale.set(1.05, 1.1, 0.8);
    nudo.position.set(0, 0.0, 0.03);
    g.add(nudo);

    g.scale.setScalar(escala);
    return g;
}
