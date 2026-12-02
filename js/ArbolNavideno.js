// js/ArbolNavideno.js
// Árbol navideño sencillo (como los de las orillas de la calle de la referencia):
// pisos de follaje, estrella dorada, esferas naranjas/doradas/rojas,
// espiral de lucecitas y regalitos al pie. El origen está en el suelo, centrado.
//
// Uso:
//   import { ArbolNavideno } from './ArbolNavideno.js';
//   const arbol = new ArbolNavideno({ altura: 3.2 }).getObject();
//   arbol.position.set(5, 0, 2);
//   scene.add(arbol);
import * as THREE from 'three';
import { fusionarPorMaterial, materialDeColor } from './Utilidades.js';

export class ArbolNavideno {
    /**
     * @param {Object}  op
     * @param {number}  op.altura     altura total (incluye estrella)
     * @param {number}  op.pisos      número de pisos de follaje
     * @param {number[]} op.adornos   colores de las esferas (hex)
     * @param {boolean} op.regalos    cajas de regalo al pie
     * @param {boolean} op.luces      espiral de lucecitas
     * @param {boolean} op.luzEstrella agrega una PointLight en la estrella
     * @param {number}  op.semilla    variación de adornos y regalos
     */
    constructor({
        altura = 3, pisos = 5,
        adornos = [0xff7a1a, 0xffc83d, 0xd62828, 0xf4a261],
        regalos = true, luces = true, luzEstrella = false, semilla = 3
    } = {}) {
        this.grupo = new THREE.Group();

        let s = semilla * 7919 + 13;
        const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

        const H = altura;
        const alturaTronco = H * 0.14;
        const alturaFollaje = H * 0.80;           // el resto es la estrella
        const radioBase = H * 0.30;

        // ---------- Tronco ----------
        const tronco = new THREE.Mesh(
            new THREE.CylinderGeometry(H * 0.035, H * 0.05, alturaTronco * 1.6, 10),
            new THREE.MeshStandardMaterial({ color: 0x4a2c17, roughness: 1 })
        );
        tronco.position.y = alturaTronco * 0.8;
        tronco.castShadow = true;
        this.grupo.add(tronco);

        // ---------- Pisos de follaje ----------
        // Cada piso es un cono cuya orilla inferior tiene "puntas" (radio alterno)
        const pisosInfo = [];                      // guardamos para ubicar adornos
        // Un solo material para todos los pisos (así se pueden fusionar en una malla)
        const matFollaje = new THREE.MeshStandardMaterial({
            color: 0x1d6b33, roughness: 0.9, flatShading: true, side: THREE.DoubleSide
        });
        const paso = alturaFollaje / (pisos + 0.6);
        for (let i = 0; i < pisos; i++) {
            const f = i / (pisos - 1 || 1);
            const rBase = radioBase * (1 - f * 0.78);
            const alto = paso * 1.75;
            const yBase = alturaTronco + i * paso * 0.82;

            const geo = new THREE.ConeGeometry(rBase, alto, 20, 1, true);
            const pos = geo.attributes.position;
            const seg = 20;
            for (let ix = 0; ix <= seg; ix++) {    // fila inferior del cono (índices seg+1 ... 2seg+1)
                const idx = (seg + 1) + ix;
                const k = ix % 2 ? 0.80 : 1.0;
                pos.setX(idx, pos.getX(idx) * k);
                pos.setZ(idx, pos.getZ(idx) * k);
            }
            geo.computeVertexNormals();

            const piso = new THREE.Mesh(geo, matFollaje);
            piso.position.y = yBase + alto / 2;
            piso.rotation.y = rnd() * Math.PI;
            piso.castShadow = true;
            this.grupo.add(piso);

            pisosInfo.push({ rBase, alto, yBase });
        }

        // Radio del follaje a una altura y (el mayor entre los pisos que la cubren)
        const radioEn = (y) => {
            let r = 0;
            pisosInfo.forEach(p => {
                if (y >= p.yBase && y <= p.yBase + p.alto) {
                    r = Math.max(r, p.rBase * (1 - (y - p.yBase) / p.alto));
                }
            });
            return r;
        };
        const yTope = alturaTronco + (pisos - 1) * paso * 0.82 + paso * 1.75;

        // ---------- Estrella ----------
        const rEst = H * 0.075;
        const forma = new THREE.Shape();
        for (let i = 0; i < 10; i++) {
            const a = Math.PI / 2 + (i * Math.PI) / 5;
            const rr = i % 2 === 0 ? rEst : rEst * 0.45;
            const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
            if (i === 0) forma.moveTo(x, y); else forma.lineTo(x, y);
        }
        forma.closePath();
        const geoEst = new THREE.ExtrudeGeometry(forma, {
            depth: rEst * 0.25, bevelEnabled: true, bevelThickness: rEst * 0.06,
            bevelSize: rEst * 0.05, bevelSegments: 1
        });
        geoEst.translate(0, 0, -rEst * 0.125);
        const estrella = new THREE.Mesh(geoEst, new THREE.MeshStandardMaterial({
            color: 0xffd34d, emissive: 0xffa800, emissiveIntensity: 1.1, roughness: 0.3, metalness: 0.4
        }));
        estrella.position.y = yTope + rEst * 0.55;
        this.grupo.add(estrella);

        if (luzEstrella) {
            const luz = new THREE.PointLight(0xffb85c, 1.2, H * 3, 2);
            luz.position.y = yTope;
            this.grupo.add(luz);
        }

        // ---------- Esferas (InstancedMesh con color por instancia) ----------
        const NESF = Math.round(pisos * 9);
        const esferas = new THREE.InstancedMesh(
            new THREE.SphereGeometry(H * 0.026, 12, 10),
            new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.1, emissive: 0x2a1200 }),
            NESF
        );
        const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
        let n = 0;
        for (let i = 0; i < NESF; i++) {
            const info = pisosInfo[Math.min(pisos - 1, Math.floor(i / 9))];
            const t = 0.35 + rnd() * 0.6;                         // posición en la pendiente
            const y = info.yBase + info.alto * (1 - t) + H * 0.012;
            const rr = radioEn(y) * 0.96;
            const a = rnd() * Math.PI * 2;
            p.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
            const e = 0.8 + rnd() * 0.5;
            m.compose(p, q, new THREE.Vector3(e, e, e));
            esferas.setMatrixAt(n, m);
            esferas.setColorAt(n, new THREE.Color(adornos[(rnd() * adornos.length) | 0]));
            n++;
        }
        esferas.castShadow = true;
        this.grupo.add(esferas);

        // ---------- Espiral de lucecitas ----------
        if (luces) {
            const NLUCES = Math.round(H * 28);
            const luzMesh = new THREE.InstancedMesh(
                new THREE.SphereGeometry(H * 0.012, 6, 5),
                new THREE.MeshBasicMaterial({ color: 0xffffff }), NLUCES
            );
            const tonos = [0xfff0c2, 0xffcf70, 0xffa94d].map(c => new THREE.Color(c));
            for (let i = 0; i < NLUCES; i++) {
                const u = i / NLUCES;
                const y = alturaTronco + 0.05 + u * (yTope - alturaTronco - 0.1);
                const rr = radioEn(y) * 1.04 + H * 0.004;
                const a = u * Math.PI * 2 * 6;
                m.compose(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr), q, one);
                luzMesh.setMatrixAt(i, m);
                luzMesh.setColorAt(i, tonos[i % 3]);
            }
            this.grupo.add(luzMesh);
        }

        // ---------- Regalos ----------
        if (regalos) {
            const colores = [
                [0xd62828, 0xffd34d], [0xff7a1a, 0xfff0c2],
                [0x1f6b30, 0xd62828], [0xf4a261, 0x7a1f1f]
            ];
            const NREG = 4;
            for (let i = 0; i < NREG; i++) {
                const [cCaja, cCinta] = colores[i % colores.length];
                const lado = H * (0.07 + rnd() * 0.05);
                const caja = new THREE.Mesh(
                    new THREE.BoxGeometry(lado, lado * (0.8 + rnd() * 0.4), lado),
                    materialDeColor(cCaja, 0.5)
                );
                const cintaMat = materialDeColor(cCinta, 0.4);
                const alt = caja.geometry.parameters.height;
                const cinta1 = new THREE.Mesh(new THREE.BoxGeometry(lado * 1.03, alt * 1.02, lado * 0.16), cintaMat);
                const cinta2 = new THREE.Mesh(new THREE.BoxGeometry(lado * 0.16, alt * 1.02, lado * 1.03), cintaMat);
                const lazo = new THREE.Mesh(new THREE.SphereGeometry(lado * 0.15, 8, 6), cintaMat);
                lazo.scale.set(1.4, 0.8, 1);
                lazo.position.y = alt / 2 + lado * 0.05;

                const regalo = new THREE.Group();
                regalo.add(caja, cinta1, cinta2, lazo);
                const a = (i / NREG) * Math.PI * 2 + 0.6 + rnd() * 0.4;
                const dist = radioBase * (0.78 + rnd() * 0.22);
                regalo.position.set(Math.cos(a) * dist, alt / 2, Math.sin(a) * dist);
                regalo.rotation.y = rnd() * Math.PI;
                regalo.traverse(o => { if (o.isMesh) o.castShadow = true; });
                this.grupo.add(regalo);
            }
        }

        // Fusionar las mallas con el mismo material (menos llamadas de dibujo)
        fusionarPorMaterial(this.grupo);
    }

    getObject() {
        return this.grupo;
    }
}
