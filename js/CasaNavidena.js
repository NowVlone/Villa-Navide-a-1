// js/CasaNavidena.js
// Casa navideña de entramado (estilo "Lindenhof" de la referencia) pero más larga:
// cuerpo central de dos pisos con frontón y porche, más dos alas laterales de un piso.
// Ventanas encendidas con persianas y jardineras, chimeneas, corona en la puerta,
// y lucecitas en los aleros.
//
// El origen está en el suelo, en el centro de la casa. El frente mira hacia +Z.
// Medidas aproximadas: ~13.9 de ancho (X), ~7 de fondo contando el porche (Z), 7.1 de alto.
//
// Uso:
//   import { CasaNavidena } from './CasaNavidena.js';
//   const casa = new CasaNavidena().getObject();
//   scene.add(casa);
//   const otra = casa.clone();      // clonar comparte la geometría (más ligero)
import * as THREE from 'three';
import { Corona } from './Corona.js';
import { fusionarPorMaterial } from './Utilidades.js';

// =====================================================
// Materiales compartidos entre todas las casas
// =====================================================
const MAT = {
    yeso:     new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.95 }),
    madera:   new THREE.MeshStandardMaterial({ color: 0x3a2416, roughness: 0.85 }),
    piedra:   new THREE.MeshStandardMaterial({ color: 0x8c857a, roughness: 0.95, flatShading: true }),
    marco:    new THREE.MeshStandardMaterial({ color: 0xf4eddc, roughness: 0.7 }),
    persiana: new THREE.MeshStandardMaterial({ color: 0x2d6a3e, roughness: 0.65 }),
    cristal:  new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffa53a, emissiveIntensity: 1.15, roughness: 0.4 }),
    cruceta:  new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 0.7 }),
    follaje:  new THREE.MeshStandardMaterial({ color: 0x1f6b30, roughness: 0.8, flatShading: true }),
    baya:     new THREE.MeshStandardMaterial({ color: 0xd0121b, roughness: 0.3 }),
    laton:    new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.3, metalness: 0.8 }),
    nieve:    new THREE.MeshStandardMaterial({ color: 0xf2f6ff, roughness: 1 }),
    ladrillo: new THREE.MeshStandardMaterial({ color: 0x8a4a3a, roughness: 0.95, flatShading: true }),
};

// Textura de tejas generada con canvas (solo en el navegador)
let _techoMat = null;
function materialTecho() {
    if (_techoMat) return _techoMat;
    if (typeof document === 'undefined') {
        _techoMat = new THREE.MeshStandardMaterial({ color: 0x3d3a45, roughness: 0.9 });
        return _techoMat;
    }
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#2f2d36';
    g.fillRect(0, 0, 256, 256);
    const filas = 8, alto = 256 / filas, ancho = 32;
    for (let f = 0; f < filas; f++) {
        const off = (f % 2) * ancho / 2;
        for (let x = -ancho; x < 256 + ancho; x += ancho) {
            const tono = 62 + (((x * 7 + f * 13) % 17) | 0);
            g.fillStyle = `rgb(${tono},${tono - 2},${tono + 10})`;
            g.fillRect(x + off + 1, f * alto + 1, ancho - 2, alto - 2);
            g.fillStyle = 'rgba(0,0,0,0.38)';
            g.fillRect(x + off + 1, f * alto + alto - 4, ancho - 2, 3);
        }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    _techoMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
    return _techoMat;
}

// =====================================================
// Utilidades
// =====================================================
function caja(g, w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
}

function escalarUV(geo, su, sv) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
}

// =====================================================
// Techo a dos aguas. La cumbrera va a lo largo de Z, el alero está en y = 0 local.
// Incluye cumbrera, tablas de remate, frontones triangulares con entramado y ventana redonda.
// =====================================================
function techoDosAguas(W, D, Hroof, { vuelo = 0.35, vueloZ = 0.3, espesor = 0.14, nieve = false, frontones = true } = {}) {
    const g = new THREE.Group();
    const tanA = Hroof / (W / 2);
    const a = Math.atan(tanA);
    const largo = (W / 2 + vuelo) / Math.cos(a);
    const prof = D + vueloZ * 2;
    const matTecho = materialTecho();

    [-1, 1].forEach(lado => {
        const mx = lado * (W / 2 + vuelo) / 2;
        const my = (Hroof - vuelo * tanA) / 2;
        const nx = lado * Math.sin(a), ny = Math.cos(a);

        const geo = new THREE.BoxGeometry(largo, espesor, prof);
        escalarUV(geo, largo / 1.1, prof / 1.1);
        const losa = new THREE.Mesh(geo, matTecho);
        losa.position.set(mx + nx * espesor / 2, my + ny * espesor / 2, 0);
        losa.rotation.z = -lado * a;
        g.add(losa);

        // tablas de remate en los dos extremos (dan el borde oscuro de madera)
        [-1, 1].forEach(ext => {
            const tabla = new THREE.Mesh(new THREE.BoxGeometry(largo, espesor + 0.1, 0.06), MAT.madera);
            tabla.position.set(mx + nx * (espesor / 2 + 0.02), my + ny * (espesor / 2 + 0.02), ext * (prof / 2));
            tabla.rotation.z = -lado * a;
            g.add(tabla);
        });

        if (nieve) {
            const capa = new THREE.Mesh(new THREE.BoxGeometry(largo * 0.97, 0.09, prof * 0.97), MAT.nieve);
            capa.position.set(mx + nx * (espesor + 0.05), my + ny * (espesor + 0.05), 0);
            capa.rotation.z = -lado * a;
            g.add(capa);
        }
    });

    // cumbrera
    const cumbrera = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, prof + 0.04), MAT.madera);
    cumbrera.rotation.z = Math.PI / 4;
    cumbrera.position.set(0, Hroof + espesor / Math.cos(a) - 0.02, 0);
    g.add(cumbrera);

    if (frontones) {
        [1, -1].forEach(lado => {
            const f = frontonTriangulo(W, Hroof);
            f.position.z = lado * D / 2;
            if (lado < 0) f.rotation.y = Math.PI;
            g.add(f);
        });
    }
    return g;
}

// Triángulo de pared bajo el techo, con vigas y ventana redonda (mira a +Z)
function frontonTriangulo(W, H) {
    const g = new THREE.Group();
    const forma = new THREE.Shape();
    forma.moveTo(-W / 2, 0); forma.lineTo(W / 2, 0); forma.lineTo(0, H); forma.closePath();
    g.add(new THREE.Mesh(new THREE.ShapeGeometry(forma), MAT.yeso));

    const P = 0.1, T = 0.12;
    const viga = (w, h, x, y, rot = 0) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, P), MAT.madera);
        m.position.set(x, y, P * 0.3); m.rotation.z = rot; g.add(m);
    };
    const y1 = H * 0.38;                                    // viga horizontal
    const xw = (W / 2) * (1 - 0.38);
    viga(xw * 2, T, 0, y1);
    viga(T, y1, -W * 0.27, y1 / 2);                          // postes de abajo
    viga(T, y1, W * 0.27, y1 / 2);
    // tornapuntas que suben hacia la ventana
    const dx = W * 0.27 - W * 0.09, dy = (H - y1) * 0.42;
    const largo = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    viga(largo, T * 0.9, -(W * 0.27 + W * 0.09) / 2, y1 + dy / 2, -ang);
    viga(largo, T * 0.9, (W * 0.27 + W * 0.09) / 2, y1 + dy / 2, ang);

    // ventana redonda del ático
    const rv = Math.min(0.36, W * 0.065 + H * 0.04);
    const cy = y1 + (H - y1) * 0.42;
    const cristal = new THREE.Mesh(new THREE.CircleGeometry(rv, 24), MAT.cristal);
    cristal.position.set(0, cy, 0.012);
    g.add(cristal);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(rv, 0.035, 8, 24), MAT.marco);
    aro.position.set(0, cy, 0.03);
    g.add(aro);
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(rv * 2, 0.025, 0.03), MAT.cruceta);
    c1.position.set(0, cy, 0.03);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.025, rv * 2, 0.03), MAT.cruceta);
    c2.position.set(0, cy, 0.03);
    g.add(c1, c2);
    return g;
}

// =====================================================
// Entramado (vigas de madera) sobre una pared plana. Mira a +Z; el plano de la pared es z = 0.
// =====================================================
function entramado({ ancho, yBase, yTope, bandaY = null, paneles }) {
    const g = new THREE.Group();
    const T = 0.13, P = 0.1, alto = yTope - yBase;
    const viga = (w, h, x, y, rot = 0) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, P), MAT.madera);
        m.position.set(x, y, P * 0.3); m.rotation.z = rot; g.add(m);
    };
    viga(ancho + T, T * 1.4, 0, yBase + T * 0.7);            // zócalo
    viga(ancho + T, T * 1.4, 0, yTope - T * 0.7);            // viga superior
    if (bandaY !== null) viga(ancho + T, T * 1.2, 0, bandaY);  // viga entre pisos
    for (let i = 0; i <= paneles; i++) viga(T, alto, -ancho / 2 + (i * ancho) / paneles, yBase + alto / 2);

    // tornapuntas en las esquinas superiores de cada panel
    const pisos = bandaY !== null ? [[yBase, bandaY], [bandaY, yTope]] : [[yBase, yTope]];
    const ancP = ancho / paneles;
    const bx = 0.36, by = 0.46, largo = Math.hypot(bx, by), ang = Math.atan2(by, bx);
    pisos.forEach(([y0, y1]) => {
        if (y1 - y0 < 1.0 || ancP < 1.5) return;
        for (let i = 0; i < paneles; i++) {
            const xl = -ancho / 2 + i * ancP, xr = xl + ancP;
            viga(largo, T * 0.85, xl + bx / 2, y1 - by / 2, ang);
            viga(largo, T * 0.85, xr - bx / 2, y1 - by / 2, -ang);
        }
    });
    return g;
}

// =====================================================
// Ventana encendida (mira a +Z, centrada en el origen)
// =====================================================
function ventana(w, h, { persianas = true, jardinera = false } = {}) {
    const g = new THREE.Group();
    caja(g, w, h, 0.02, MAT.cristal, 0, 0, 0);
    // marco
    caja(g, w + 0.16, 0.08, 0.12, MAT.marco, 0, h / 2 + 0.04, 0.03);
    caja(g, w + 0.16, 0.08, 0.12, MAT.marco, 0, -h / 2 - 0.04, 0.03);
    caja(g, 0.08, h, 0.12, MAT.marco, -w / 2 - 0.04, 0, 0.03);
    caja(g, 0.08, h, 0.12, MAT.marco, w / 2 + 0.04, 0, 0.03);
    // crucetas
    caja(g, w, 0.04, 0.03, MAT.cruceta, 0, 0, 0.03);
    caja(g, 0.04, h, 0.03, MAT.cruceta, 0, 0, 0.03);
    // alféizar
    caja(g, w + 0.34, 0.07, 0.2, MAT.piedra, 0, -h / 2 - 0.11, 0.09);
    if (persianas) {
        [-1, 1].forEach(l => {
            caja(g, 0.21, h + 0.16, 0.05, MAT.persiana, l * (w / 2 + 0.19), 0, 0.04);
            for (let i = 0; i < 4; i++) {                    // listones
                caja(g, 0.17, 0.02, 0.07, MAT.cruceta, l * (w / 2 + 0.19), -h / 2 + (i + 0.7) * (h / 4.2), 0.04);
            }
        });
    }
    if (jardinera) {
        const yb = -h / 2 - 0.27;
        caja(g, w + 0.1, 0.17, 0.2, MAT.madera, 0, yb, 0.12);
        for (let i = 0; i < 6; i++) {
            const x = -w / 2 + 0.08 + (i / 5) * (w - 0.16);
            const hoja = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), MAT.follaje);
            hoja.position.set(x, yb + 0.13, 0.12);
            g.add(hoja);
            if (i % 2 === 0) {
                const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), MAT.baya);
                b.position.set(x + 0.02, yb + 0.2, 0.19);
                g.add(b);
            }
        }
    }
    return g;
}

// =====================================================
// Puerta principal (mira a +Z; el origen está al pie de la puerta)
// =====================================================
function puerta(matPuerta) {
    const g = new THREE.Group();
    const ancho = 1.1, alto = 2.1;
    caja(g, ancho + 0.3, 0.14, 0.14, MAT.marco, 0, alto + 0.08, 0.04);      // dintel
    caja(g, 0.1, alto, 0.14, MAT.marco, -ancho / 2 - 0.1, alto / 2, 0.04);
    caja(g, 0.1, alto, 0.14, MAT.marco, ancho / 2 + 0.1, alto / 2, 0.04);
    caja(g, ancho, alto, 0.07, matPuerta, 0, alto / 2, 0.03);                // hoja
    // paneles hundidos abajo y ventanita iluminada arriba
    [-1, 1].forEach(l => caja(g, 0.4, 0.7, 0.03, MAT.cruceta, l * 0.25, 0.55, 0.075));
    caja(g, 0.8, 0.6, 0.03, MAT.cristal, 0, 1.55, 0.075);
    caja(g, 0.86, 0.05, 0.05, MAT.marco, 0, 1.87, 0.085);
    caja(g, 0.86, 0.05, 0.05, MAT.marco, 0, 1.23, 0.085);
    caja(g, 0.05, 0.64, 0.05, MAT.marco, -0.43, 1.55, 0.085);
    caja(g, 0.05, 0.64, 0.05, MAT.marco, 0.43, 1.55, 0.085);
    caja(g, 0.025, 0.64, 0.04, MAT.cruceta, 0, 1.55, 0.09);
    // manija
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), MAT.laton);
    m.position.set(0.4, 1.0, 0.11);
    g.add(m);
    return g;
}

// Pone una guirnalda de lucecitas a lo largo de una polilínea
function lucesEn(puntos, paso, escala = 1) {
    const pts = [];
    for (let i = 0; i < puntos.length - 1; i++) {
        const a = puntos[i], b = puntos[i + 1];
        const n = Math.max(1, Math.round(a.distanceTo(b) / paso));
        for (let k = 0; k < n; k++) pts.push(a.clone().lerp(b, k / n));
    }
    pts.push(puntos[puntos.length - 1].clone());
    return pts;
}

export class CasaNavidena {
    /**
     * @param {Object}  op
     * @param {boolean} op.coronas      corona en la puerta y en dos ventanas del piso alto
     * @param {boolean} op.luces        lucecitas navideñas en aleros y frontones
     * @param {boolean} op.nieve        capa de nieve sobre los techos
     * @param {number}  op.colorPuerta  color de la puerta (hex)
     * @param {number}  op.colorMono    color de los moños de las coronas
     */
    constructor({ coronas = true, luces = true, nieve = false, colorPuerta = 0x2d6a3e, colorMono = 0xc8102e } = {}) {
        const raiz = new THREE.Group();

        const Y0 = 0.4;                                       // nivel del piso (sobre el zócalo)
        const C = { W: 6, D: 5, tope: 4.6, techo: 2.5, banda: 2.85 };        // cuerpo central
        const A = { L: 3.6, D: 3.6, tope: 3.0, techo: 1.2, cx: 4.8, cz: -0.2 }; // alas

        // ---------- Cimientos y muros ----------
        caja(raiz, C.W + 0.3, Y0, C.D + 0.3, MAT.piedra, 0, Y0 / 2, 0);
        caja(raiz, C.W, C.tope - Y0, C.D, MAT.yeso, 0, (C.tope + Y0) / 2, 0);
        [-1, 1].forEach(l => {
            caja(raiz, A.L + 0.2, Y0, A.D + 0.3, MAT.piedra, l * A.cx, Y0 / 2, A.cz);
            caja(raiz, A.L, A.tope - Y0, A.D, MAT.yeso, l * A.cx, (A.tope + Y0) / 2, A.cz);
        });

        // ---------- Techos ----------
        const techoC = techoDosAguas(C.W, C.D, C.techo, { vuelo: 0.35, vueloZ: 0.3, nieve });
        techoC.position.y = C.tope;
        raiz.add(techoC);

        [-1, 1].forEach(l => {
            const t = techoDosAguas(A.D, A.L, A.techo, { vuelo: 0.3, vueloZ: 0.3, nieve });
            t.rotation.y = Math.PI / 2;                       // cumbrera a lo largo de X
            t.position.set(l * A.cx, A.tope, A.cz);
            raiz.add(t);
        });

        // ---------- Fachadas ----------
        const ponerFachada = (grupo, x, z, rotY) => {
            grupo.position.set(x, 0, z);
            grupo.rotation.y = rotY;
            raiz.add(grupo);
        };
        const ventanasCentro = (esFrente) => {
            const g = new THREE.Group();
            const bajas = esFrente ? [-2, 2] : [-2, 0, 2];
            bajas.forEach(x => { const v = ventana(1.0, 1.15, { jardinera: true }); v.position.set(x, 1.75, 0); g.add(v); });
            [-2, 0, 2].forEach(x => { const v = ventana(1.0, 1.0); v.position.set(x, 3.9, 0); g.add(v); });
            return g;
        };

        // Central: frente, atrás y costados
        const fc = new THREE.Group();
        fc.add(entramado({ ancho: C.W, yBase: Y0, yTope: C.tope, bandaY: C.banda, paneles: 3 }));
        fc.add(ventanasCentro(true));
        const pta = puerta(new THREE.MeshStandardMaterial({ color: colorPuerta, roughness: 0.6 }));
        pta.position.y = Y0;
        fc.add(pta);
        ponerFachada(fc, 0, C.D / 2, 0);

        const bc = new THREE.Group();
        bc.add(entramado({ ancho: C.W, yBase: Y0, yTope: C.tope, bandaY: C.banda, paneles: 3 }));
        bc.add(ventanasCentro(false));
        ponerFachada(bc, 0, -C.D / 2, Math.PI);

        [-1, 1].forEach(l => {
            const lat = entramado({ ancho: C.D, yBase: Y0, yTope: C.tope, bandaY: C.banda, paneles: 4 });
            ponerFachada(lat, l * C.W / 2, 0, l * Math.PI / 2);
        });

        // Alas: frente, atrás y extremo exterior
        [-1, 1].forEach(l => {
            const ventanasAla = () => {
                const g = new THREE.Group();
                [-0.9, 0.9].forEach(x => { const v = ventana(1.0, 1.1, { jardinera: true }); v.position.set(x, 1.8, 0); g.add(v); });
                return g;
            };
            const marcoAla = () => entramado({ ancho: A.L, yBase: Y0, yTope: A.tope, paneles: 2 });

            const f = new THREE.Group(); f.add(marcoAla(), ventanasAla());
            ponerFachada(f, l * A.cx, A.cz + A.D / 2, 0);
            const b = new THREE.Group(); b.add(marcoAla(), ventanasAla());
            ponerFachada(b, l * A.cx, A.cz - A.D / 2, Math.PI);
            const e = new THREE.Group(); e.add(marcoAla(), ventanasAla());
            ponerFachada(e, l * (A.cx + A.L / 2), A.cz, l * Math.PI / 2);
        });

        // ---------- Porche ----------
        const PZ = C.D / 2;                                    // pared frontal
        caja(raiz, 2.7, Y0, 1.3, MAT.piedra, 0, Y0 / 2, PZ + 0.65);
        caja(raiz, 2.1, 0.27, 0.35, MAT.piedra, 0, 0.135, PZ + 1.475);
        caja(raiz, 1.7, 0.14, 0.35, MAT.piedra, 0, 0.07, PZ + 1.82);
        [-1, 1].forEach(l => {
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 2.35, 12), MAT.marco);
            col.position.set(l * 1.1, Y0 + 1.175, PZ + 1.15);
            raiz.add(col);
            const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.24), MAT.marco);
            cap.position.set(l * 1.1, Y0 + 2.4, PZ + 1.15);
            raiz.add(cap);
            const pie = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.26), MAT.piedra);
            pie.position.set(l * 1.1, Y0 + 0.05, PZ + 1.15);
            raiz.add(pie);
        });
        caja(raiz, 2.6, 0.14, 0.14, MAT.madera, 0, 2.8 - 0.07, PZ + 1.15);     // viga sobre columnas
        const techoP = techoDosAguas(2.5, 1.5, 0.45, { vuelo: 0.2, vueloZ: 0.12, nieve });
        techoP.position.set(0, 2.78, PZ + 0.75);
        raiz.add(techoP);

        // ---------- Chimeneas ----------
        const chimenea = (x, z, yBase, yTope) => {
            const h = yTope - yBase;
            caja(raiz, 0.8, h, 0.8, MAT.ladrillo, x, yBase + h / 2, z);
            caja(raiz, 1.0, 0.14, 1.0, MAT.piedra, x, yTope + 0.05, z);
            caja(raiz, 0.9, 0.06, 0.9, MAT.piedra, x, yTope - 0.12, z);
        };
        chimenea(1.9, -1.3, 4.7, 7.7);
        chimenea(-(A.cx + 0.6), A.cz - 0.1, 3.2, 5.7);

        // ---------- Fusionar todo lo estático ----------
        this.grupo = fusionarPorMaterial(raiz);

        // ---------- Lucecitas navideñas (InstancedMesh, después de fusionar) ----------
        if (luces) {
            const lineas = [];
            const V = (x, y, z) => new THREE.Vector3(x, y, z);
            const tanC = C.techo / (C.W / 2), tanA = A.techo / (A.D / 2);
            // fronton central, frente y atrás
            [1, -1].forEach(s => {
                const z = s * (C.D / 2 + 0.34);
                const yE = C.tope - 0.35 * tanC - 0.22;
                lineas.push([V(-(C.W / 2 + 0.35), yE, z), V(0, C.tope + C.techo - 0.22, z), V(C.W / 2 + 0.35, yE, z)]);
            });
            // aleros frontales de las alas y bordes de sus frontones exteriores
            [-1, 1].forEach(l => {
                const yE = A.tope - 0.3 * tanA - 0.2;
                const zF = A.cz + A.D / 2 + 0.3 + 0.03, zB = A.cz - A.D / 2 - 0.3 - 0.03;
                const xIn = l * (C.W / 2 + 0.1), xOut = l * (A.cx + A.L / 2 + 0.33);
                lineas.push([V(xIn, yE, zF), V(xOut, yE, zF)]);
                lineas.push([V(xOut, yE, zF), V(xOut, A.tope + A.techo - 0.2, A.cz), V(xOut, yE, zB)]);
            });
            // alero del porche
            lineas.push([V(-1.45, 2.78 - 0.2 * (0.45 / 1.25) - 0.18, PZ + 1.5 + 0.15),
                         V(0, 2.78 + 0.45 - 0.2, PZ + 1.5 + 0.15),
                         V(1.45, 2.78 - 0.2 * (0.45 / 1.25) - 0.18, PZ + 1.5 + 0.15)]);

            const puntos = [];
            const cable = [];
            lineas.forEach(l => {
                lucesEn(l, 0.3).forEach(p => puntos.push(p));
                for (let i = 0; i < l.length - 1; i++) cable.push(l[i], l[i + 1]);
            });

            const luzMesh = new THREE.InstancedMesh(
                new THREE.SphereGeometry(0.045, 8, 6),
                new THREE.MeshBasicMaterial({ color: 0xffffff }), puntos.length
            );
            const tonos = [0xfff0c2, 0xffc060, 0xff8a3c, 0xffe08a].map(c => new THREE.Color(c));
            const mt = new THREE.Matrix4();
            puntos.forEach((p, i) => {
                mt.makeTranslation(p.x, p.y, p.z);
                luzMesh.setMatrixAt(i, mt);
                luzMesh.setColorAt(i, tonos[i % tonos.length]);
            });
            this.grupo.add(luzMesh);

            const cableGeo = new THREE.BufferGeometry().setFromPoints(cable);
            this.grupo.add(new THREE.LineSegments(cableGeo, new THREE.LineBasicMaterial({ color: 0x16331c })));
        }

        // ---------- Coronas ----------
        if (coronas) {
            const base = new Corona({ radio: 0.3, colorMono }).getObject();
            const puesta = (x, y, z) => {
                const c = base.clone();
                c.position.set(x, y, z);
                this.grupo.add(c);
            };
            puesta(0, Y0 + 1.55, PZ + 0.12);                  // puerta
            puesta(-2, 3.9, PZ + 0.1);                        // ventanas del piso alto
            puesta(2, 3.9, PZ + 0.1);
        }

        this.grupo.userData.tipo = 'casa-navidena';
        this.huella = { ancho: 13.9, fondo: 7.0, alto: 7.8 };
    }

    getObject() {
        return this.grupo;
    }
}
