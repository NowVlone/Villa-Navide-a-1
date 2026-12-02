// js/Utilidades.js
// Funciones de ayuda que usan varios módulos.
import * as THREE from 'three';

// ------------------------------------------------------------
// fusionarPorMaterial(grupo)
// Junta todas las mallas que tienen el MISMO material en una sola malla.
// Así el objeto se dibuja con muy pocas "llamadas" y la villa corre más fluida.
// Las luces, sprites y InstancedMesh no se tocan: se quedan donde estaban.
// IMPORTANTE: llamarla cuando el grupo todavía está en el origen (sin mover).
// ------------------------------------------------------------
export function fusionarPorMaterial(grupo) {
    grupo.updateMatrixWorld(true);

    // 1. Buscar las mallas normales y agruparlas por material
    const porMaterial = new Map();
    const mallas = [];
    grupo.traverse(objeto => {
        const esMallaNormal = objeto.isMesh && !objeto.isInstancedMesh && !Array.isArray(objeto.material);
        if (esMallaNormal) {
            if (!porMaterial.has(objeto.material)) {
                porMaterial.set(objeto.material, []);
            }
            porMaterial.get(objeto.material).push(objeto);
            mallas.push(objeto);
        }
    });

    // 2. Quitar las mallas originales
    mallas.forEach(malla => malla.parent.remove(malla));

    // 3. Por cada material, crear UNA malla con todas las geometrías juntas
    porMaterial.forEach((lista, material) => {
        const geometrias = lista.map(malla => {
            let geo;
            if (malla.geometry.index) {
                geo = malla.geometry.toNonIndexed();
            } else {
                geo = malla.geometry.clone();
            }
            geo.applyMatrix4(malla.matrixWorld);   // aplica posición, giro y escala
            return geo;
        });

        let total = 0;
        geometrias.forEach(g => { total += g.attributes.position.count; });

        const posiciones = new Float32Array(total * 3);
        const normales = new Float32Array(total * 3);
        const uvs = new Float32Array(total * 2);

        let inicio3 = 0;
        let inicio2 = 0;
        geometrias.forEach(g => {
            const cuantos = g.attributes.position.count;
            posiciones.set(g.attributes.position.array, inicio3);
            normales.set(g.attributes.normal.array, inicio3);
            if (g.attributes.uv) {
                uvs.set(g.attributes.uv.array, inicio2);
            }
            inicio3 += cuantos * 3;
            inicio2 += cuantos * 2;
            g.dispose();
        });

        const geometria = new THREE.BufferGeometry();
        geometria.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
        geometria.setAttribute('normal', new THREE.BufferAttribute(normales, 3));
        geometria.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

        const malla = new THREE.Mesh(geometria, material);
        malla.castShadow = true;
        malla.receiveShadow = true;
        grupo.add(malla);
    });

    return grupo;
}

// ------------------------------------------------------------
// materialDeColor(hex, rugosidad)
// Devuelve siempre el mismo material para el mismo color (así se pueden fusionar).
// ------------------------------------------------------------
const materialesGuardados = {};
export function materialDeColor(hex, rugosidad = 0.6) {
    const clave = hex + '-' + rugosidad;
    if (!materialesGuardados[clave]) {
        materialesGuardados[clave] = new THREE.MeshStandardMaterial({ color: hex, roughness: rugosidad });
    }
    return materialesGuardados[clave];
}

// ------------------------------------------------------------
// texturaAdoquin()
// Dibuja un piso de adoquín con canvas (no necesita imágenes).
// ------------------------------------------------------------
export function texturaAdoquin() {
    const lienzo = document.createElement('canvas');
    lienzo.width = 256;
    lienzo.height = 256;
    const g = lienzo.getContext('2d');

    g.fillStyle = '#2a2420';                 // color de las juntas
    g.fillRect(0, 0, 256, 256);

    const filas = 8;
    const altoPiedra = 256 / filas;
    const anchoPiedra = 32;

    for (let fila = 0; fila < filas; fila++) {
        const desfase = (fila % 2) * anchoPiedra / 2;   // filas alternadas
        for (let x = -anchoPiedra; x < 256 + anchoPiedra; x += anchoPiedra) {
            const tono = 70 + ((x * 5 + fila * 11) % 23);
            g.fillStyle = 'rgb(' + (tono + 18) + ',' + (tono + 4) + ',' + (tono - 8) + ')';
            g.fillRect(x + desfase + 2, fila * altoPiedra + 2, anchoPiedra - 4, altoPiedra - 4);
        }
    }

    const textura = new THREE.CanvasTexture(lienzo);
    textura.wrapS = THREE.RepeatWrapping;
    textura.wrapT = THREE.RepeatWrapping;
    textura.anisotropy = 8;
    return textura;
}
