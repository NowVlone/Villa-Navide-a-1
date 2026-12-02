// js/Glorieta.js
// Glorieta navideña: calle circular de adoquín con una isla en el centro.
// En la isla hay un árbol grande con estrella luminosa, cuatro arbolitos,
// cuatro faroles de bastón de caramelo con luz real y un aro de lucecitas.
// El origen (0, 0, 0) es el centro de la glorieta, a nivel del piso.
//
// Uso:
//   import { Glorieta } from './Glorieta.js';
//   scene.add(new Glorieta().getObject());
import * as THREE from 'three';
import { ArbolNavideno } from './ArbolNavideno.js';
import { FarolBaston } from './FarolBaston.js';
import { texturaAdoquin } from './Utilidades.js';

// Medidas de la glorieta (en unidades de la escena)
const RADIO_ISLA = 4.3;       // radio de la isla central
const RADIO_CALLE = 9;        // radio exterior de la calle circular
const ALTO_ISLA = 0.35;       // qué tan alta está la isla sobre el piso

export class Glorieta {
    constructor() {
        this.grupo = new THREE.Group();

        this.crearCalle();
        this.crearIsla();
        this.crearArboles();
        this.crearFaroles();
        this.crearAroDeLuces();
    }

    // ---------- Calle circular de adoquín ----------
    crearCalle() {
        const textura = texturaAdoquin();
        textura.repeat.set(9, 9);

        const calle = new THREE.Mesh(
            new THREE.RingGeometry(RADIO_ISLA - 0.2, RADIO_CALLE, 64),
            new THREE.MeshStandardMaterial({ map: textura, roughness: 0.95 })
        );
        calle.rotation.x = -Math.PI / 2;     // acostar el anillo
        calle.position.y = 0.02;
        calle.receiveShadow = true;
        this.grupo.add(calle);
    }

    // ---------- Isla central con su borde de piedra ----------
    crearIsla() {
        const isla = new THREE.Mesh(
            new THREE.CylinderGeometry(RADIO_ISLA, RADIO_ISLA + 0.1, ALTO_ISLA, 48),
            new THREE.MeshStandardMaterial({ color: 0xe6ecf7, roughness: 1 })    // nieve
        );
        isla.position.y = ALTO_ISLA / 2;
        isla.receiveShadow = true;
        isla.castShadow = true;
        this.grupo.add(isla);

        const borde = new THREE.Mesh(
            new THREE.TorusGeometry(RADIO_ISLA + 0.05, 0.16, 8, 64),
            new THREE.MeshStandardMaterial({ color: 0x938878, roughness: 0.95 })  // piedra
        );
        borde.rotation.x = Math.PI / 2;
        borde.position.y = ALTO_ISLA;
        borde.castShadow = true;
        this.grupo.add(borde);
    }

    // ---------- Árbol grande al centro y cuatro arbolitos ----------
    crearArboles() {
        const grande = new ArbolNavideno({
            altura: 8, pisos: 7, semilla: 11, luzEstrella: true
        }).getObject();
        grande.position.y = ALTO_ISLA;
        this.grupo.add(grande);

        // Cuatro arbolitos en las diagonales
        for (let i = 0; i < 4; i++) {
            const angulo = Math.PI / 4 + i * (Math.PI / 2);
            const chico = new ArbolNavideno({
                altura: 2.4, pisos: 4, regalos: false, semilla: 20 + i
            }).getObject();
            chico.position.set(Math.cos(angulo) * 3.2, ALTO_ISLA, Math.sin(angulo) * 3.2);
            this.grupo.add(chico);
        }
    }

    // ---------- Cuatro faroles con luz real, con el gancho hacia el centro ----------
    crearFaroles() {
        const base = new FarolBaston({
            altura: 3.4, intensidad: 1.2, alcance: 11, halo: true
        }).getObject();

        for (let i = 0; i < 4; i++) {
            const angulo = i * (Math.PI / 2);
            const farol = base.clone();
            farol.position.set(Math.cos(angulo) * 3.95, ALTO_ISLA, Math.sin(angulo) * 3.95);
            // El gancho del farol apunta a +X; este giro lo apunta al centro de la glorieta
            farol.rotation.y = Math.PI - angulo;
            this.grupo.add(farol);
        }
    }

    // ---------- Aro de lucecitas alrededor de la isla ----------
    crearAroDeLuces() {
        const cantidad = 96;
        const luces = new THREE.InstancedMesh(
            new THREE.SphereGeometry(0.07, 8, 6),
            new THREE.MeshBasicMaterial({ color: 0xffffff }),
            cantidad
        );

        const colores = [0xfff0c2, 0xffc060, 0xff8a3c, 0xffe08a];
        const matriz = new THREE.Matrix4();

        for (let i = 0; i < cantidad; i++) {
            const angulo = (i / cantidad) * Math.PI * 2;
            const x = Math.cos(angulo) * (RADIO_ISLA + 0.05);
            const z = Math.sin(angulo) * (RADIO_ISLA + 0.05);
            matriz.makeTranslation(x, ALTO_ISLA + 0.28, z);
            luces.setMatrixAt(i, matriz);
            luces.setColorAt(i, new THREE.Color(colores[i % colores.length]));
        }
        this.grupo.add(luces);
    }

    getObject() {
        return this.grupo;
    }
}
