// js/Corona.js
// Corona navideña: aro de ramas con bayas, piñas, esferas doradas,
// lucecitas cálidas y moño. Mira hacia +Z (para colgarse en puertas y ventanas).
//
// Uso:
//   import { Corona } from './Corona.js';
//   const corona = new Corona({ radio: 0.5 }).getObject();
//   corona.position.set(0, 1.5, 0);
//   scene.add(corona);
import * as THREE from 'three';
import { crearMono } from './Mono.js';
import { fusionarPorMaterial } from './Utilidades.js';

export class Corona {
    /**
     * @param {Object}  op
     * @param {number}  op.radio      radio del aro (centro del tubo)
     * @param {number}  op.colorMono  color del moño
     * @param {boolean} op.luces      lucecitas cálidas entre las ramas
     * @param {boolean} op.adornos    esferas doradas y piñas
     * @param {number}  op.semilla    cambia la distribución de las ramas
     */
    constructor({ radio = 0.5, colorMono = 0xc8102e, luces = true, adornos = true, semilla = 7 } = {}) {
        this.grupo = new THREE.Group();

        // Generador pseudo-aleatorio determinista: la misma semilla da la misma corona
        let s = semilla * 9301 + 49297;
        const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

        const R = radio;          // radio del aro
        const r = R * 0.30;       // radio del tubo de follaje

        // ---------- 1. Base oscura (evita huecos entre las ramas) ----------
        const base = new THREE.Mesh(
            new THREE.TorusGeometry(R, r * 0.9, 14, 56),
            new THREE.MeshStandardMaterial({ color: 0x15401f, roughness: 1 })
        );
        base.castShadow = true;
        this.grupo.add(base);

        // ---------- 2. Ramas (agujas) con InstancedMesh ----------
        const NRAMAS = 900;
        const geoRama = new THREE.ConeGeometry(R * 0.075, R * 0.26, 5, 1, true);   // sin tapa: menos polígonos
        geoRama.translate(0, R * 0.13, 0);               // la base queda en el origen
        const ramas = new THREE.InstancedMesh(
            geoRama,
            new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true }),
            NRAMAS
        );
        const verdes = [0x1f6b30, 0x2c8a3d, 0x17542a, 0x3a9a4a].map(c => new THREE.Color(c));
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(),
              sc = new THREE.Vector3(), eje = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
        for (let i = 0; i < NRAMAS; i++) {
            const th = (i / NRAMAS) * Math.PI * 2 + rnd() * 0.05;
            const ph = rnd() * Math.PI * 2;
            const rho = r * (0.45 + rnd() * 0.55);
            const rad = R + rho * Math.cos(ph);
            p.set(rad * Math.cos(th), rad * Math.sin(th), rho * Math.sin(ph));

            const tang = new THREE.Vector3(-Math.sin(th), Math.cos(th), 0).multiplyScalar(rnd() > 0.5 ? 1 : -1);
            const fuera = new THREE.Vector3(Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), Math.sin(ph));
            d.copy(tang).multiplyScalar(0.95).addScaledVector(fuera, 0.55)
             .add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.35)).normalize();
            q.setFromUnitVectors(eje, d);
            const e = 0.8 + rnd() * 0.5;
            sc.set(e, e * (0.9 + rnd() * 0.5), e);
            m.compose(p, q, sc);
            ramas.setMatrixAt(i, m);
            ramas.setColorAt(i, verdes[(rnd() * verdes.length) | 0]);
        }
        ramas.castShadow = true;
        this.grupo.add(ramas);

        // Puntos de la superficie exterior del aro, para colocar adornos
        const punto = (th, ph, rho) => {
            const rad = R + rho * Math.cos(ph);
            return new THREE.Vector3(rad * Math.cos(th), rad * Math.sin(th), rho * Math.sin(ph));
        };

        // ---------- 3. Bayas rojas (en racimos de 3) ----------
        const matBaya = new THREE.MeshStandardMaterial({ color: 0xd0121b, roughness: 0.25 });
        const geoBaya = new THREE.SphereGeometry(R * 0.048, 10, 8);
        const NRACIMOS = 9;
        const bayas = new THREE.InstancedMesh(geoBaya, matBaya, NRACIMOS * 3);
        let k = 0;
        for (let i = 0; i < NRACIMOS; i++) {
            const th = (i / NRACIMOS) * Math.PI * 2 + 0.2;
            const ph = (rnd() - 0.3) * 1.4;
            const c = punto(th, ph, r * 1.22);
            for (let j = 0; j < 3; j++) {
                const pos = c.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.2).multiplyScalar(R * 0.09));
                m.compose(pos, new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
                bayas.setMatrixAt(k++, m);
            }
        }
        this.grupo.add(bayas);

        // ---------- 4. Adornos: esferas doradas y piñas ----------
        if (adornos) {
            const matOro = new THREE.MeshStandardMaterial({ color: 0xf0b830, emissive: 0x5a3a00, roughness: 0.3, metalness: 0.3 });
            const geoEsfera = new THREE.SphereGeometry(R * 0.085, 14, 12);
            for (let i = 0; i < 7; i++) {
                const th = (i / 7) * Math.PI * 2 + 0.55;
                const e = new THREE.Mesh(geoEsfera, matOro);
                e.position.copy(punto(th, 0.35 + rnd() * 0.4, r * 1.12));
                e.castShadow = true;
                this.grupo.add(e);
            }
            const matPina = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9, flatShading: true });
            const geoPina = new THREE.ConeGeometry(R * 0.055, R * 0.15, 7, 1);
            for (let i = 0; i < 6; i++) {
                const th = (i / 6) * Math.PI * 2 + 0.95;
                const pn = new THREE.Mesh(geoPina, matPina);
                pn.position.copy(punto(th, -0.2 - rnd() * 0.4, r * 1.12));
                pn.lookAt(pn.position.clone().multiplyScalar(2));
                pn.rotateX(Math.PI / 2);
                this.grupo.add(pn);
            }
        }

        // ---------- 5. Lucecitas cálidas ----------
        if (luces) {
            const NLUCES = 34;
            const matLuz = new THREE.MeshBasicMaterial({ color: 0xffffff });
            const luzCalida = new THREE.InstancedMesh(new THREE.SphereGeometry(R * 0.028, 8, 6), matLuz, NLUCES);
            const tonos = [0xffd27a, 0xffb347, 0xfff0c2].map(c => new THREE.Color(c));
            for (let i = 0; i < NLUCES; i++) {
                const th = (i / NLUCES) * Math.PI * 2;
                const ph = Math.sin(i * 1.7) * 1.1;
                m.compose(punto(th, ph, r * 1.28), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
                luzCalida.setMatrixAt(i, m);
                luzCalida.setColorAt(i, tonos[i % 3]);
            }
            this.grupo.add(luzCalida);
        }

        // ---------- 6. Moño (abajo, sobre el frente del aro) ----------
        const mono = crearMono({ color: colorMono, escala: R * 1.7 });
        mono.position.set(0, -R, r * 0.95);
        this.grupo.add(mono);

        // Fusionar las mallas con el mismo material (menos llamadas de dibujo)
        fusionarPorMaterial(this.grupo);
    }

    getObject() {
        return this.grupo;
    }
}
