// js/Hotspots.js
// Navegación por hotspots (puntos de navegación).
//
// Cada hotspot es un punto dorado con un rayo de luz y un número flotando.
// Al hacer clic en uno (o usar la barra de abajo / las flechas del teclado)
// la cámara vuela suavemente hasta ahí y aparece una tarjeta con información.
// Ya parado en un punto, se puede arrastrar para mirar alrededor.
//
// Uso:
//   const hotspots = new Hotspots(camera, controls, renderer.domElement);
//   scene.add(hotspots.getObject());
//   hotspots.activar(true);            // mostrar y habilitar
//   hotspots.irA(0, true);             // ir al primero sin animación
//   // en el ciclo de animación:  hotspots.actualizar(dt);
import * as THREE from 'three';
import { HOTSPOTS } from './HotspotsDatos.js';

// Dibuja el círculo dorado con el número (para el Sprite)
function crearTexturaNumero(numero) {
    const lienzo = document.createElement('canvas');
    lienzo.width = 128;
    lienzo.height = 128;
    const g = lienzo.getContext('2d');

    g.beginPath();
    g.arc(64, 64, 56, 0, Math.PI * 2);
    g.fillStyle = 'rgba(12, 18, 38, 0.9)';
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = '#ffc83d';
    g.stroke();

    g.fillStyle = '#ffe7b3';
    g.font = 'bold 64px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(numero), 64, 70);

    return new THREE.CanvasTexture(lienzo);
}

// Suaviza el movimiento: empieza lento, acelera y frena al final
function suavizar(t) {
    if (t < 0.5) {
        return 4 * t * t * t;
    }
    return 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export class Hotspots {
    constructor(camera, controls, canvas) {
        this.camera = camera;
        this.controls = controls;
        this.canvas = canvas;

        this.grupo = new THREE.Group();
        this.grupo.visible = false;

        this.marcadores = [];          // un grupo 3D por hotspot
        this.botones = [];             // botones numerados de la barra
        this.indiceActual = -1;        // hotspot donde estamos (-1 = ninguno)
        this.activo = false;
        this.volando = false;
        this.vuelo = null;             // datos del vuelo en curso
        this.tiempo = 0;
        this.indiceHover = -1;

        this.raycaster = new THREE.Raycaster();
        this.puntero = new THREE.Vector2();
        this.inicioX = 0;
        this.inicioY = 0;

        this.crearMarcadores();
        this.crearBarra();
        this.escucharPuntero();
    }

    // ------------------------------------------------------------
    // 1. Marcadores 3D (disco + rayo de luz + número)
    // ------------------------------------------------------------
    crearMarcadores() {
        HOTSPOTS.forEach((datos, i) => {
            const marcador = new THREE.Group();
            marcador.position.set(datos.marcador[0], 0.1, datos.marcador[1]);

            // Anillo dorado en el piso (late suavemente)
            const anillo = new THREE.Mesh(
                new THREE.RingGeometry(0.55, 0.8, 40),
                new THREE.MeshBasicMaterial({ color: 0xffc83d, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
            );
            anillo.rotation.x = -Math.PI / 2;
            marcador.add(anillo);

            // Disco suave dentro del anillo
            const disco = new THREE.Mesh(
                new THREE.CircleGeometry(0.55, 32),
                new THREE.MeshBasicMaterial({ color: 0xffa94d, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
            );
            disco.rotation.x = -Math.PI / 2;
            marcador.add(disco);

            // Rayo de luz (cilindro abierto con brillo aditivo)
            const rayo = new THREE.Mesh(
                new THREE.CylinderGeometry(0.4, 0.4, 6, 20, 1, true),
                new THREE.MeshBasicMaterial({
                    color: 0xffc060, transparent: true, opacity: 0.22,
                    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
                })
            );
            rayo.position.y = 3;
            marcador.add(rayo);

            // Número flotando arriba
            const numero = new THREE.Sprite(new THREE.SpriteMaterial({
                map: crearTexturaNumero(i + 1), depthWrite: false
            }));
            numero.position.y = 6.5;
            marcador.add(numero);

            // Zona invisible (más grande) para que sea fácil hacer clic
            const zona = new THREE.Mesh(
                new THREE.CylinderGeometry(1.3, 1.3, 7, 12),
                new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
            );
            zona.position.y = 3.5;
            zona.userData.indice = i;
            marcador.add(zona);

            marcador.userData = { anillo, rayo, numero, zona };
            this.marcadores.push(marcador);
            this.grupo.add(marcador);
        });
    }
// ------------------------------------------------------------
    // 2. Barra de botones de abajo: ◀ 1 2 3 ... 10 ▶
    // ------------------------------------------------------------
    crearBarra() {
        this.barra = document.getElementById('hotspots-barra');
        this.info = document.getElementById('info');
        this.infoContador = document.getElementById('info-contador');
        this.infoTitulo = document.getElementById('info-titulo');
        this.infoTexto = document.getElementById('info-texto');

        if (!this.barra) {
            console.warn('El elemento HTML #hotspots-barra no fue encontrado en el DOM.');
            return;
        }

        const anterior = document.createElement('button');
        anterior.textContent = '◀';
        anterior.title = 'Hotspot anterior';
        anterior.addEventListener('click', () => this.anterior());
        this.barra.appendChild(anterior);

        HOTSPOTS.forEach((datos, i) => {
            const boton = document.createElement('button');
            boton.textContent = String(i + 1);
            boton.title = datos.titulo;
            boton.addEventListener('click', () => this.irA(i));
            this.barra.appendChild(boton);
            this.botones.push(boton);
        });

        const siguiente = document.createElement('button');
        siguiente.textContent = '▶';
        siguiente.title = 'Hotspot siguiente';
        siguiente.addEventListener('click', () => this.siguiente());
        this.barra.appendChild(siguiente);
    }

    // ------------------------------------------------------------
    // 3. Clic y hover sobre los marcadores
    // ------------------------------------------------------------
    escucharPuntero() {
        this.canvas.addEventListener('pointerdown', e => {
            this.inicioX = e.clientX;
            this.inicioY = e.clientY;
        });

        this.canvas.addEventListener('pointerup', e => {
            if (!this.activo || this.volando) return;
            // si el puntero se movió mucho fue un arrastre (para mirar), no un clic
            const movido = Math.hypot(e.clientX - this.inicioX, e.clientY - this.inicioY);
            if (movido > 6) return;

            const indice = this.buscarMarcador(e.clientX, e.clientY);
            if (indice >= 0) {
                this.irA(indice);
            }
        });

        this.canvas.addEventListener('pointermove', e => {
            if (!this.activo || this.volando) return;
            this.indiceHover = this.buscarMarcador(e.clientX, e.clientY);
            if (this.indiceHover >= 0) {
                this.canvas.style.cursor = 'pointer';
            } else {
                this.canvas.style.cursor = 'grab';
            }
        });
    }

    // Devuelve el número de hotspot bajo el puntero, o -1 si no hay ninguno
    buscarMarcador(clienteX, clienteY) {
        this.puntero.x = (clienteX / window.innerWidth) * 2 - 1;
        this.puntero.y = -(clienteY / window.innerHeight) * 2 + 1;
        this.raycaster.setFromCamera(this.puntero, this.camera);

        const zonas = [];
        this.marcadores.forEach(m => {
            if (m.visible) zonas.push(m.userData.zona);
        });

        const golpes = this.raycaster.intersectObjects(zonas, false);
        if (golpes.length > 0) {
            return golpes[0].object.userData.indice;
        }
        return -1;
    }

    // ------------------------------------------------------------
    // 4. Ir a un hotspot (con vuelo suave, o directo si saltar = true)
    // ------------------------------------------------------------
    irA(indice, saltar = false) {
        if (indice < 0 || indice >= HOTSPOTS.length) return;
        if (indice === this.indiceActual && !this.volando) return;

        const datos = HOTSPOTS[indice];
        const destino = new THREE.Vector3(datos.camara[0], datos.camara[1], datos.camara[2]);
        const mira = new THREE.Vector3(datos.mira[0], datos.mira[1], datos.mira[2]);

        this.indiceActual = indice;
        this.mostrarInfo(indice);

        if (saltar) {
            this.camera.position.copy(destino);
            this.camera.lookAt(mira);
            this.volando = false;
            this.vuelo = null;
            this.permitirMirarAlrededor();
            return;
        }

        // Desde dónde miramos ahora: un punto lejano en la dirección actual de la cámara
        const direccion = new THREE.Vector3();
        this.camera.getWorldDirection(direccion);
        const miraDesde = this.camera.position.clone().addScaledVector(direccion, 40);

        const distancia = this.camera.position.distanceTo(destino);
        this.vuelo = {
            progreso: 0,
            duracion: Math.min(3.5, 1.2 + distancia * 0.03),
            desde: this.camera.position.clone(),
            hasta: destino,
            miraDesde: miraDesde,
            miraHasta: mira,
            elevacion: Math.min(distancia * 0.2, 12),   // la cámara sube un poco para no atravesar casas
        };
        this.volando = true;
        this.controls.enabled = false;
    }

    siguiente() {
        let n = this.indiceActual + 1;
        if (n >= HOTSPOTS.length) n = 0;
        this.irA(n);
    }

    anterior() {
        let n = this.indiceActual - 1;
        if (n < 0) n = HOTSPOTS.length - 1;
        this.irA(n);
    }

    // Al llegar: los OrbitControls giran la cámara "sobre su propio eje" (mirar alrededor)
    permitirMirarAlrededor() {
        const direccion = new THREE.Vector3();
        this.camera.getWorldDirection(direccion);
        this.controls.target.copy(this.camera.position).addScaledVector(direccion, 0.01);
        this.controls.enabled = true;
        this.controls.update();
    }

   // ------------------------------------------------------------
    // 5. Tarjeta de información y botones
    // ------------------------------------------------------------
    mostrarInfo(indice) {
        const datos = HOTSPOTS[indice];
        if (this.infoContador) this.infoContador.textContent = 'Hotspot ' + (indice + 1) + ' de ' + HOTSPOTS.length;
        if (this.infoTitulo) this.infoTitulo.textContent = datos.titulo;
        if (this.infoTexto) this.infoTexto.textContent = datos.texto;

        this.botones.forEach((boton, i) => {
            boton.classList.toggle('activo', i === indice);
        });
    }

   // ------------------------------------------------------------
    // 6. Mostrar / ocultar todo el sistema (solo existe en el modo Recorrido)
    // ------------------------------------------------------------
    activar(encendido) {
        this.activo = encendido;
        this.grupo.visible = encendido;
        if (this.barra) this.barra.style.display = encendido ? 'flex' : 'none';
        if (this.info) this.info.style.display = encendido ? 'block' : 'none';
        this.canvas.style.cursor = encendido ? 'grab' : 'default';
        if (!encendido) {
            this.volando = false;
            this.vuelo = null;
        }
    }
    // ------------------------------------------------------------
    // 7. Se llama en cada cuadro de la animación
    // ------------------------------------------------------------
    actualizar(dt) {
        if (!this.activo) return;
        this.tiempo += dt;

        // --- Vuelo de la cámara ---
        if (this.volando) {
            const v = this.vuelo;
            v.progreso += dt / v.duracion;
            if (v.progreso > 1) v.progreso = 1;
            const k = suavizar(v.progreso);

            this.camera.position.lerpVectors(v.desde, v.hasta, k);
            this.camera.position.y += Math.sin(Math.PI * k) * v.elevacion;   // arco hacia arriba

            const mira = new THREE.Vector3().lerpVectors(v.miraDesde, v.miraHasta, k);
            this.camera.lookAt(mira);

            if (v.progreso >= 1) {
                this.volando = false;
                this.vuelo = null;
                this.permitirMirarAlrededor();
            }
        }

        // --- Animación de los marcadores ---
        this.marcadores.forEach((marcador, i) => {
            // el hotspot donde estamos se oculta (ya estamos ahí)
            marcador.visible = (i !== this.indiceActual);

            const partes = marcador.userData;
            const pulso = 1 + 0.12 * Math.sin(this.tiempo * 3 + i);
            let escala = pulso;
            if (i === this.indiceHover) escala = pulso * 1.3;     // resalta al pasar el mouse
            partes.anillo.scale.set(escala, escala, 1);

            // Que el número y el rayo se vean bien aunque el marcador esté lejos
            const distancia = this.camera.position.distanceTo(marcador.position);
            const tamano = THREE.MathUtils.clamp(distancia * 0.04, 1.2, 5);
            partes.numero.scale.set(tamano, tamano, 1);
            partes.numero.position.y = 6 + tamano * 0.5;
            const grosor = THREE.MathUtils.clamp(distancia * 0.03, 1, 3);
            partes.rayo.scale.set(grosor, 1, grosor);
        });
    }

    getObject() {
        return this.grupo;
    }
}
