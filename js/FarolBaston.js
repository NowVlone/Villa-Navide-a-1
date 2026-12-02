// js/FarolBaston.js
// Farol con forma de bastón de caramelo: poste delgado con franjas rojas en espiral,
// gancho curvo arriba (de donde cuelga la lámpara), moño y hojas de acebo.
// La curva del gancho apunta hacia +X. El origen está en el suelo, en la base del poste.
//
// Uso:
//   import { FarolBaston } from './FarolBaston.js';
//   const farol = new FarolBaston({ altura: 4 }).getObject();
//   farol.position.set(-4, 0, 3);
//   farol.rotation.y = Math.PI;          // para que el gancho apunte a la calle
//   scene.add(farol);
import * as THREE from 'three';
import { crearMono } from './Mono.js';
import { fusionarPorMaterial } from './Utilidades.js';

// Ruta del bastón: tramo recto de altura H y luego media circunferencia (el gancho).
// El parámetro t es proporcional a la longitud de arco.
class RutaBaston extends THREE.Curve {
    constructor(H, Rc) {
        super();
        this.H = H; this.Rc = Rc;
        this.largo = H + Math.PI * Rc;
    }
    getPoint(t, target = new THREE.Vector3()) {
        const s = t * this.largo;
        if (s <= this.H) return target.set(0, s, 0);
        const fi = (s - this.H) / this.Rc;                 // 0 → π
        return target.set(this.Rc * (1 - Math.cos(fi)), this.H + this.Rc * Math.sin(fi), 0);
    }
}

// Resplandor cálido que se ve alrededor de la lámpara (un Sprite con degradado)
let materialHalo = null;
function crearMaterialHalo() {
    if (materialHalo) return materialHalo;
    const lienzo = document.createElement('canvas');
    lienzo.width = 64;
    lienzo.height = 64;
    const g = lienzo.getContext('2d');
    const degradado = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    degradado.addColorStop(0, 'rgba(255,214,140,1)');
    degradado.addColorStop(0.35, 'rgba(255,170,70,0.45)');
    degradado.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = degradado;
    g.fillRect(0, 0, 64, 64);
    materialHalo = new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(lienzo),
        blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8
    });
    return materialHalo;
}

export class FarolBaston {
    /**
     * @param {Object}  op
     * @param {number}  op.altura      altura del tramo recto
     * @param {number}  op.radio       radio del poste (delgado)
     * @param {number}  op.colorMono   color del moño
     * @param {boolean} op.luz         agrega una PointLight real en la lámpara
     * @param {number}  op.intensidad  intensidad de esa luz
     * @param {number}  op.alcance     distancia máxima de esa luz
     * @param {boolean} op.halo        resplandor cálido alrededor de la lámpara (barato, sin luz real)
     * @param {number}  op.detalle     1 = máximo detalle; 0.5 = más ligero (para muchos faroles)
     */
    constructor({ altura = 4, radio = 0.055, colorMono = 0xc8102e, luz = true, intensidad = 1.5, alcance = 9, halo = false, detalle = 1 } = {}) {
        this.grupo = new THREE.Group();
        const H = altura, r = radio;
        const Rc = Math.max(0.3, H * 0.085);                  // radio del gancho
        const ruta = new RutaBaston(H, Rc);

        // ---------- Poste blanco ----------
        const NSEG = Math.round(200 * detalle);
        const caras = detalle < 0.7 ? 8 : 12;
        const matBlanco = new THREE.MeshStandardMaterial({ color: 0xfaf6f0, roughness: 0.28, metalness: 0.05 });
        const cuerpo = new THREE.Mesh(new THREE.TubeGeometry(ruta, NSEG, r, caras, false), matBlanco);
        cuerpo.castShadow = true;
        this.grupo.add(cuerpo);

        // ---------- Franjas rojas helicoidales ----------
        const marcos = ruta.computeFrenetFrames(NSEG, false);
        const matRojo = new THREE.MeshStandardMaterial({ color: 0xcc1020, roughness: 0.28, metalness: 0.05 });
        const NFRANJAS = 3;
        const paso = 0.78;                                     // avance por vuelta completa
        const rs = r * 0.86, rt = r * 0.60;                    // radio de la hélice y del tubo
        const MUESTRAS = Math.round(520 * detalle);
        for (let f = 0; f < NFRANJAS; f++) {
            const pts = [];
            for (let i = 0; i <= MUESTRAS; i++) {
                const u = i / MUESTRAS;
                const P = ruta.getPoint(u);
                const idx = u * NSEG;                          // interpolamos el marco
                const i0 = Math.min(NSEG, Math.floor(idx)), i1 = Math.min(NSEG, i0 + 1), w = idx - i0;
                const n = marcos.normals[i0].clone().lerp(marcos.normals[i1], w).normalize();
                const b = marcos.binormals[i0].clone().lerp(marcos.binormals[i1], w).normalize();
                const ang = (u * ruta.largo / paso) * Math.PI * 2 + (f / NFRANJAS) * Math.PI * 2;
                pts.push(P.addScaledVector(n, Math.cos(ang) * rs).addScaledVector(b, Math.sin(ang) * rs));
            }
            const franja = new THREE.Mesh(
                new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), MUESTRAS, rt, caras < 10 ? 4 : 5, false), matRojo
            );
            this.grupo.add(franja);
        }

        // ---------- Base ----------
        const matOro = new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.3, metalness: 0.8 });
        const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 3.2, r * 3.8, 0.1, 20), matOro);
        base.position.y = 0.05;
        const collar = new THREE.Mesh(new THREE.ConeGeometry(r * 2.1, 0.22, 20), matOro);
        collar.position.y = 0.2;
        [base, collar].forEach(o => { o.castShadow = true; this.grupo.add(o); });

        // ---------- Lámpara colgando del gancho ----------
        const lampara = new THREE.Group();
        lampara.position.set(2 * Rc, H - 0.02, 0);             // punta del gancho
        this.grupo.add(lampara);

        // cadenita: 3 eslabones
        for (let i = 0; i < 4; i++) {
            const eslabon = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), matOro);
            eslabon.position.y = -0.05 - i * 0.045;
            eslabon.rotation.y = (i % 2) * Math.PI / 2;
            lampara.add(eslabon);
        }
        const cuerpoLamp = new THREE.Group();
        cuerpoLamp.position.y = -0.5;
        lampara.add(cuerpoLamp);

        // techo rojo
        const techo = new THREE.Mesh(
            new THREE.ConeGeometry(0.17, 0.15, 6),
            new THREE.MeshStandardMaterial({ color: 0xb3122b, roughness: 0.35, metalness: 0.2 })
        );
        techo.position.y = 0.2;
        const remate = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), matOro);
        remate.position.y = 0.29;
        const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.025, 6), matOro);
        tapa.position.y = 0.125;
        // base de la lámpara
        const fondo = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.085, 0.045, 6), matOro);
        fondo.position.y = -0.14;
        // vidrio luminoso (prisma hexagonal)
        const vidrio = new THREE.Mesh(
            new THREE.CylinderGeometry(0.115, 0.1, 0.25, 6),
            new THREE.MeshStandardMaterial({
                color: 0xffd48a, emissive: 0xff9a2e, emissiveIntensity: 1.2,
                roughness: 0.4, transparent: true, opacity: 0.95
            })
        );
        vidrio.position.y = 0;
        // foco interior
        const foco = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe3a8 }));
        // 6 postecitos dorados en las esquinas
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.27, 6), matOro);
            poste.position.set(Math.cos(a) * 0.113, 0, Math.sin(a) * 0.113);
            poste.rotation.z = Math.cos(a) * -0.07; poste.rotation.x = Math.sin(a) * 0.07;
            cuerpoLamp.add(poste);
        }
        cuerpoLamp.add(techo, remate, tapa, fondo, vidrio, foco);
        cuerpoLamp.traverse(o => { if (o.isMesh) o.castShadow = false; });

        if (luz) {
            const pl = new THREE.PointLight(0xffb85c, intensidad, alcance, 2);
            pl.position.set(0, -0.02, 0);
            cuerpoLamp.add(pl);
            this.luz = pl;
        }

        if (halo) {
            const brillo = new THREE.Sprite(crearMaterialHalo());
            brillo.scale.set(1.5, 1.5, 1);
            cuerpoLamp.add(brillo);
        }

        // ---------- Moño + hojas de acebo a media altura ----------
        const yAdorno = H * 0.58;
        const mono = crearMono({ color: colorMono, escala: 0.95 });
        mono.position.set(0, yAdorno, r + 0.025);
        this.grupo.add(mono);

        const matHoja = new THREE.MeshStandardMaterial({ color: 0x1f6b30, roughness: 0.5, side: THREE.DoubleSide });
        const geoHoja = new THREE.SphereGeometry(0.5, 10, 6);
        [[-0.19, -0.02, 0.9], [0.19, -0.02, -0.9], [-0.1, -0.1, 2.3], [0.1, -0.1, -2.3]].forEach(([dx, dy, rot]) => {
            const hoja = new THREE.Mesh(geoHoja, matHoja);
            hoja.scale.set(0.2, 0.06, 0.05);
            hoja.position.set(dx, yAdorno + dy, r + 0.04);
            hoja.rotation.z = rot;
            this.grupo.add(hoja);
        });
        const matBaya = new THREE.MeshStandardMaterial({ color: 0xd0121b, roughness: 0.25 });
        [[-0.03, -0.05], [0.03, -0.05], [0, -0.09]].forEach(([dx, dy]) => {
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), matBaya);
            b.position.set(dx, yAdorno + dy, r + 0.07);
            this.grupo.add(b);
        });

        // Fusionar las mallas con el mismo material (menos llamadas de dibujo)
        fusionarPorMaterial(this.grupo);
    }

    getObject() {
        return this.grupo;
    }
}
