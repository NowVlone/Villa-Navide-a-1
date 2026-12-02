// js/Villa.js
// La villa navideña completa:
//   - Una glorieta en el centro (0, 0, 0)
//   - Cuatro avenidas que salen de la glorieta (norte, este, sur y oeste)
//   - Casas, árboles y faroles a los lados de cada avenida
//   - Árboles de relleno en las cuatro esquinas
//
// Truco para no repetir código: se construye UNA avenida apuntando al norte (-Z)
// y luego se clona girándola 90° cada vez.
//
// Uso:
//   import { Villa } from './Villa.js';
//   scene.add(new Villa().getObject());
import * as THREE from 'three';
import { CasaNavidena } from './CasaNavidena.js';
import { ArbolNavideno } from './ArbolNavideno.js';
import { FarolBaston } from './FarolBaston.js';
import { Glorieta } from './Glorieta.js';
import { texturaAdoquin } from './Utilidades.js';

// ---------- Medidas de las avenidas ----------
const INICIO = 8;          // distancia del centro donde empieza la avenida
const LARGO = 46;          // largo de cada avenida
const ANCHO_CALLE = 8;
const ANCHO_BANQUETA = 4;

export class Villa {
    constructor() {
        this.grupo = new THREE.Group();

        this.crearPiezas();      // casas, árboles y faroles que se van a clonar
        this.crearSuelo();
        this.crearGlorieta();
        this.crearAvenidas();
        this.crearEsquinas();
    }

    // ------------------------------------------------------------
    // Piezas base: se crean una vez y después se clonan (clonar comparte geometría)
    // ------------------------------------------------------------
    crearPiezas() {
        // Cuatro casas con distinto color de puerta
        this.casas = [
            new CasaNavidena({ colorPuerta: 0x2d6a3e }).getObject(),
            new CasaNavidena({ colorPuerta: 0x8f1d1d, colorMono: 0xff7a1a }).getObject(),
            new CasaNavidena({ colorPuerta: 0x23406b, nieve: true }).getObject(),
            new CasaNavidena({ colorPuerta: 0x5a2a6b, colorMono: 0xffc83d }).getObject(),
        ];

        // Tres árboles de distinta altura
        this.arboles = [
            new ArbolNavideno({ altura: 3.0, semilla: 1 }).getObject(),
            new ArbolNavideno({ altura: 3.4, semilla: 2 }).getObject(),
            new ArbolNavideno({ altura: 3.8, semilla: 3 }).getObject(),
        ];

        // Farol ligero (sin luz real, con resplandor) para las avenidas
        this.farol = new FarolBaston({
            altura: 4, luz: false, halo: true, detalle: 0.5
        }).getObject();
    }

    // ------------------------------------------------------------
    // Suelo nevado muy grande
    // ------------------------------------------------------------
    crearSuelo() {
        const suelo = new THREE.Mesh(
            new THREE.PlaneGeometry(400, 400),
            new THREE.MeshStandardMaterial({ color: 0x66729a, roughness: 1 })
        );
        suelo.rotation.x = -Math.PI / 2;
        suelo.receiveShadow = true;
        this.grupo.add(suelo);
    }

    // ------------------------------------------------------------
    // Glorieta en el centro
    // ------------------------------------------------------------
    crearGlorieta() {
        this.grupo.add(new Glorieta().getObject());
    }

    // ------------------------------------------------------------
    // Las cuatro avenidas: dos diseños (A y B) que se alternan
    // ------------------------------------------------------------
    crearAvenidas() {
        const avenidaA = this.crearAvenida(0);
        const avenidaB = this.crearAvenida(1);

        for (let i = 0; i < 4; i++) {
            let avenida;
            if (i % 2 === 0) {
                avenida = avenidaA.clone();
            } else {
                avenida = avenidaB.clone();
            }
            avenida.rotation.y = i * (Math.PI / 2);   // 0°, 90°, 180°, 270°
            this.grupo.add(avenida);
        }
    }

    // Construye una avenida que apunta hacia el norte (-Z)
    crearAvenida(variante) {
        const avenida = new THREE.Group();
        const centroZ = -(INICIO + LARGO / 2);

        // --- Calle de adoquín ---
        const textura = texturaAdoquin();
        textura.repeat.set(4, LARGO / 2);
        const calle = new THREE.Mesh(
            new THREE.PlaneGeometry(ANCHO_CALLE, LARGO),
            new THREE.MeshStandardMaterial({
                map: textura, roughness: 0.95,
                polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2   // evita parpadeo con la glorieta
            })
        );
        calle.rotation.x = -Math.PI / 2;
        calle.position.set(0, 0.02, centroZ);
        calle.receiveShadow = true;
        avenida.add(calle);

        // --- Banquetas y guarniciones (una a cada lado) ---
        const matBanqueta = new THREE.MeshStandardMaterial({ color: 0xc9bca6, roughness: 0.95 });
        const matGuarnicion = new THREE.MeshStandardMaterial({ color: 0x938878, roughness: 0.95 });
        const lados = [-1, 1];                        // -1 = izquierda (oeste), 1 = derecha (este)

        lados.forEach(lado => {
            const banqueta = new THREE.Mesh(new THREE.BoxGeometry(ANCHO_BANQUETA, 0.16, LARGO), matBanqueta);
            banqueta.position.set(lado * 6, 0.08, centroZ);
            banqueta.receiveShadow = true;
            avenida.add(banqueta);

            const guarnicion = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, LARGO), matGuarnicion);
            guarnicion.position.set(lado * 4.15, 0.11, centroZ);
            guarnicion.receiveShadow = true;
            avenida.add(guarnicion);
        });

        // --- Casas: 2 por lado. La variante cambia el orden de colores ---
        let ordenCasas;
        if (variante === 0) {
            ordenCasas = [0, 1, 2, 3];
        } else {
            ordenCasas = [3, 2, 1, 0];
        }
        const zCasas = [-(INICIO + 15), -(INICIO + 30)];     // -23 y -38
        let indice = 0;
        lados.forEach(lado => {
            zCasas.forEach(z => {
                const casa = this.casas[ordenCasas[indice]].clone();
                casa.position.set(lado * 12.5, 0, z);
                // el frente de la casa mira a la calle
                if (lado < 0) {
                    casa.rotation.y = Math.PI / 2;
                } else {
                    casa.rotation.y = -Math.PI / 2;
                }
                avenida.add(casa);
                indice++;
            });
        });

        // --- Árboles en las banquetas (entre las casas) ---
        const zArboles = [-(INICIO + 5), -(INICIO + 22.5)];  // -13 y -30.5
        let n = 0;
        lados.forEach(lado => {
            zArboles.forEach(z => {
                const arbol = this.arboles[(n + variante) % 3].clone();
                arbol.position.set(lado * 7.2, 0.16, z);
                arbol.rotation.y = n * 1.3;
                avenida.add(arbol);
                n++;
            });
        });

        // --- Faroles de bastón de caramelo a la orilla de la calle ---
        const zFaroles = [-(INICIO + 6), -(INICIO + 19), -(INICIO + 32)];
        lados.forEach(lado => {
            zFaroles.forEach(z => {
                const farol = this.farol.clone();
                farol.position.set(lado * 4.7, 0.16, z);
                if (lado > 0) {
                    farol.rotation.y = Math.PI;       // el gancho apunta hacia la calle
                }
                avenida.add(farol);
            });
        });

        // --- Tres árboles grandes que cierran el final de la avenida ---
        const zFinal = -(INICIO + LARGO + 2);
        [-8, 0, 8].forEach((x, i) => {
            const grande = new ArbolNavideno({ altura: 5, pisos: 6, semilla: 30 + i + variante * 3 }).getObject();
            grande.position.set(x, 0, zFinal);
            avenida.add(grande);
        });

        return avenida;
    }

    // ------------------------------------------------------------
    // Árboles de relleno en las cuatro esquinas (entre avenidas)
    // ------------------------------------------------------------
    crearEsquinas() {
        // Posiciones para UNA esquina; se repiten con los signos +/- para las cuatro
        const posiciones = [
            [20, 20], [27, 24], [34, 20], [22, 32], [31, 34], [40, 28], [24, 44],
        ];
        const signos = [[1, 1], [-1, 1], [1, -1], [-1, -1]];

        let n = 0;
        signos.forEach(([sx, sz]) => {
            posiciones.forEach(([x, z]) => {
                const arbol = this.arboles[n % 3].clone();
                arbol.position.set(sx * x, 0, sz * z);
                arbol.rotation.y = n * 0.9;
                this.grupo.add(arbol);
                n++;
            });
        });
    }

    getObject() {
        return this.grupo;
    }
}
