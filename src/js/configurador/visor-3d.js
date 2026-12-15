/**
 * Visor 3D del Configurador MOTUM.
 *
 * - Carga un modelo GLB (compresión Meshopt) descrito por public/modelos/modelo.json.
 * - Estudio automotriz: entorno PBR, tone mapping, sombras y sombra de contacto.
 * - OrbitControls (rotación, zoom, desplazamiento), vistas preestablecidas, autorrotación.
 * - Dispositivos MOTUM en anclas ilustrativas, puntos interactivos, modos y comparación.
 * - Respeta prefers-reduced-motion y libera recursos al salir.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { crearKitDispositivos, ESCALA_VISUAL } from './dispositivos.js';
import { PRODUCTOS, DISPOSITIVOS } from './catalogo.js';

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

/** Mejora de materiales PBR por nombre (solo si el manifiesto lo solicita). */
const MEJORAS = {
  Paint_White: () => new THREE.MeshPhysicalMaterial({ color: 0xe6e9ed, roughness: 0.24, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.0 }),
  Trailer_Panel: () => new THREE.MeshPhysicalMaterial({ color: 0xe9ecef, roughness: 0.36, metalness: 0.15, clearcoat: 0.35, clearcoatRoughness: 0.25 }),
  Glass_Tint: () => new THREE.MeshPhysicalMaterial({ color: 0x0c1218, roughness: 0.02, metalness: 0.0, transparent: true, opacity: 0.58, clearcoat: 1, clearcoatRoughness: 0.0, envMapIntensity: 1.6, depthWrite: false }),
  Chrome: () => new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.05, metalness: 1.0, envMapIntensity: 1.3 }),
  Aluminum_Polished: () => new THREE.MeshPhysicalMaterial({ color: 0xe9ebee, roughness: 0.12, metalness: 1.0, clearcoat: 0.6, envMapIntensity: 1.25 }),
  Aluminum_Brushed: () => new THREE.MeshStandardMaterial({ color: 0xc7cbd0, roughness: 0.34, metalness: 1.0 }),
  Rubber: () => new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.9, metalness: 0.0 }),
  Plastic_Black: () => new THREE.MeshPhysicalMaterial({ color: 0x0f1114, roughness: 0.45, metalness: 0.0, clearcoat: 0.3 }),
  Grille_Mesh: () => new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.55, metalness: 0.5 }),
  Headlight: () => new THREE.MeshPhysicalMaterial({ color: 0xdfe5ec, roughness: 0.05, metalness: 0.85, clearcoat: 1, clearcoatRoughness: 0.0 }),
  Lamp_Amber: () => new THREE.MeshStandardMaterial({ color: 0xff9f1c, emissive: 0xff8a00, emissiveIntensity: 0.7, roughness: 0.2 }),
  Lamp_Red: () => new THREE.MeshStandardMaterial({ color: 0xc8161d, emissive: 0xb00008, emissiveIntensity: 0.6, roughness: 0.2 }),
  Interior: () => new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.85 }),
};

export class Visor3D {
  /**
   * @param {HTMLElement} contenedor
   * @param {object} op { urlManifiesto, onProgreso(f), onListo(info), onError(tipo, err), onVista(nombre) }
   */
  constructor(contenedor, op = {}) {
    this.el = contenedor;
    this.op = op;
    this.activos = new Set();
    this.modo = 'exterior';
    this.comparar = false;
    this.division = 0.5;
    this.hotspots = new Map();
    this.grupos = new Map();
    this.anclas = {};
    this.animaciones = [];
    this.visible = true;
    this.frame = 0;
    this.listo = false;
    this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducido = this.mq.matches;
    this._onMq = () => { this.reducido = this.mq.matches; this._programarAutorrotacion(); };
    this.mq.addEventListener?.('change', this._onMq);
  }

  /* ------------------------------------------------------------ */
  async iniciar() {
    this._crearRenderer();
    this._crearEscena();
    this._observadores();
    this._loop = this._loop.bind(this);
    this.raf = requestAnimationFrame(this._loop);
    await this._cargarModelo();
  }

  _crearRenderer() {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-label', 'Vista 3D interactiva del tractocamión');
    canvas.setAttribute('role', 'img');
    canvas.className = 'cfg-canvas';
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (err) {
      const e = new Error('WebGL no disponible');
      e.tipo = 'webgl';
      throw e;
    }
    const movil = window.matchMedia('(max-width: 760px)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, movil ? 1.6 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    this.el.prepend(canvas);
    this.renderer = renderer;
    this.canvas = canvas;
  }

  _crearEscena() {
    const { clientWidth: w, clientHeight: h } = this.el;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, Math.max(w, 1) / Math.max(h, 1), 0.1, 250);
    this.camera.position.set(18, 7, 18);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.envTex = this.pmrem.fromScene(room, 0.035).texture;
    room.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 0.95;

    const hemi = new THREE.HemisphereLight(0xffffff, 0xc9d3df, 0.35);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(9, 16, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -13, right: 13, top: 9, bottom: -9, near: 1, far: 50 });
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.025;
    this.scene.add(key, key.target);
    this.luzClave = key;
    const fill = new THREE.DirectionalLight(0xe8f0ff, 0.55);
    fill.position.set(-12, 6, -8);
    const rim = new THREE.DirectionalLight(0xffffff, 0.7);
    rim.position.set(-6, 9, 14);
    this.scene.add(fill, rim);

    // Piso de estudio: sombra proyectada + sombra de contacto + disco luminoso
    const sombra = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.26 }));
    sombra.rotation.x = -Math.PI / 2;
    sombra.receiveShadow = true;
    this.scene.add(sombra);
    this.piso = sombra;

    const disco = new THREE.Mesh(new THREE.CircleGeometry(16, 96), new THREE.MeshBasicMaterial({ map: this._texturaRadial([[0, 'rgba(255,255,255,0.55)'], [0.6, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,0)']]), transparent: true, depthWrite: false, toneMapped: false }));
    disco.rotation.x = -Math.PI / 2;
    disco.position.y = -0.002;
    disco.renderOrder = -2;
    this.scene.add(disco);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, {
      enableDamping: true,
      dampingFactor: 0.08,
      minDistance: 3,
      maxDistance: 48,
      maxPolarAngle: THREE.MathUtils.degToRad(86),
      screenSpacePanning: true,
      autoRotateSpeed: 0.45,
      zoomToCursor: true,
    });
    this.controls.target.set(2, 1.8, 0);
    this.controls.addEventListener('start', () => {
      this._cancelarTween();
      this.controls.autoRotate = false;
      this.el.classList.add('is-interactuando');
    });
    this.controls.addEventListener('end', () => {
      this.el.classList.remove('is-interactuando');
      this._programarAutorrotacion();
    });
    this.controls.addEventListener('change', () => this._limitarObjetivo());

    this.kit = crearKitDispositivos();
    this.raycaster = new THREE.Raycaster();
  }

  _texturaRadial(stops) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  _observadores() {
    this.ro = new ResizeObserver(() => this._redimensionar());
    this.ro.observe(this.el);
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }, { threshold: 0.01 });
    this.io.observe(this.el);
    this._onVis = () => { if (!document.hidden) this.reloj?.getDelta(); };
    document.addEventListener('visibilitychange', this._onVis);
    this._redimensionar();
  }

  _redimensionar() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.desplazamiento) this._aplicarDesplazamiento(this.desplazamiento);
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
  }

  /* ------------------------------------------------------------ */
  async _cargarModelo() {
    const urlManifiesto = this.op.urlManifiesto;
    let manifiesto;
    try {
      const r = await fetch(urlManifiesto, { cache: 'no-cache' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      manifiesto = await r.json();
    } catch (err) {
      err.tipo = 'manifiesto';
      throw err;
    }
    this.manifiesto = manifiesto;
    const urlModelo = new URL(manifiesto.archivo, new URL(urlManifiesto, document.baseURI)).href;

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await new Promise((resolve, reject) => {
      loader.load(urlModelo, resolve, (e) => {
        if (e.lengthComputable && e.total) this.op.onProgreso?.(e.loaded / e.total);
        else if (manifiesto.bytes) this.op.onProgreso?.(Math.min(0.99, e.loaded / manifiesto.bytes));
      }, (err) => { err.tipo = 'modelo'; reject(err); });
    });
    if (this.destruido) return;

    const raiz = gltf.scene;
    this._orientar(raiz, manifiesto);
    this.modelo = raiz;
    this.mallasCamion = [];
    this.ocluyentes = [];
    raiz.traverse((o) => {
      if (!o.isMesh) return;
      const nombreMat = o.material?.name || '';
      if (manifiesto.mejorarMateriales && MEJORAS[nombreMat]) {
        o.material.dispose();
        o.material = MEJORAS[nombreMat]();
        o.material.name = nombreMat;
      }
      const vidrio = /glass/i.test(nombreMat) || o.material.transparent;
      o.castShadow = !vidrio;
      o.receiveShadow = true;
      o.userData.matOriginal = o.material;
      o.userData.interior = /interior/i.test(o.name) || /^Interior$/.test(nombreMat);
      o.userData.rodaje = /wheel|tire|rim|hub|chassis|underframe|landing|axle|mudflap/i.test(o.name);
      this.mallasCamion.push(o);
      if (/paint|Trailer_box|black/i.test(o.name) || /Paint|Trailer_Panel/.test(nombreMat)) this.ocluyentes.push(o);
    });
    this.scene.add(raiz);

    // Medidas de referencia
    this.caja = new THREE.Box3().setFromObject(raiz);
    this.caja.getSize((this.tamano = new THREE.Vector3()));
    this.caja.getCenter((this.centro = new THREE.Vector3()));
    this.frenteX = this.caja.max.x;
    this.traseraX = this.caja.min.x;

    const r = Math.max(this.tamano.x, this.tamano.z) * 0.5;
    const contacto = new THREE.Mesh(
      new THREE.PlaneGeometry(this.tamano.x + 2.5, this.tamano.z + 2.6),
      new THREE.MeshBasicMaterial({ map: this._texturaRadial([[0, 'rgba(10,22,40,0.5)'], [0.5, 'rgba(10,22,40,0.26)'], [1, 'rgba(10,22,40,0)']]), transparent: true, depthWrite: false, toneMapped: false })
    );
    contacto.rotation.x = -Math.PI / 2;
    contacto.position.set(this.centro.x, 0.003, this.centro.z);
    contacto.renderOrder = -1;
    this.scene.add(contacto);
    this.luzClave.target.position.set(this.centro.x, 0, this.centro.z);
    this.luzClave.position.set(this.centro.x + 9, 16, this.centro.z + 10);
    this.controls.maxDistance = Math.max(30, r * 3.2);

    this._materialesFantasma();
    this._resolverAnclas();
    this._construirEquipo();
    this.listo = true;
    this.setVista('inicio', { instantaneo: true });
    this._aplicarVisibilidad();
    this._programarAutorrotacion();
    this.op.onListo?.({ provisional: !!manifiesto.provisional, manifiesto });
  }

  _orientar(raiz, m) {
    const giro = { '+x': 0, '-x': Math.PI, '+z': -Math.PI / 2, '-z': Math.PI / 2 }[m.orientacion?.frente || '+x'] || 0;
    raiz.rotation.y = giro;
    if (m.escala) raiz.scale.setScalar(m.escala);
    raiz.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(raiz);
    const c = b.getCenter(new THREE.Vector3());
    raiz.position.x -= c.x;
    raiz.position.z -= c.z;
    raiz.position.y -= b.min.y;
    raiz.updateMatrixWorld(true);
  }

  _materialesFantasma() {
    const crear = (color, opacidad) => this.kit.materialHalo(color, opacidad, 1.8);
    this.fantasma = crear('#8db9ff', 0.3);
    this.fantasmaRodaje = crear('#a3b1c4', 0.2);
    this.fantasma.uniforms.uFade.value = 0;
    this.fantasmaRodaje.uniforms.uFade.value = 0;
  }

  /** Posiciones de las anclas en coordenadas del mundo. */
  _resolverAnclas() {
    const def = this.manifiesto.anclas || {};
    const ray = this.raycaster;
    Object.entries(def).forEach(([id, a]) => {
      const x = a.ref === 'trasera' ? this.traseraX + a.x : this.frenteX - a.x;
      const p = new THREE.Vector3(x, a.y, a.z || 0);
      if (a.ajustar) {
        const dir = { '-y': [0, -1, 0], '-x': [-1, 0, 0], '+x': [1, 0, 0], '+z': [0, 0, 1], '-z': [0, 0, -1] }[a.ajustar.direccion];
        if (dir) {
          const d = new THREE.Vector3(...dir);
          const origen = p.clone().addScaledVector(d, -6);
          ray.set(origen, d);
          ray.far = 12;
          const hit = ray.intersectObjects(this.mallasCamion.filter((m) => !m.userData.interior), false)[0];
          if (hit) p.copy(hit.point).addScaledVector(d, a.ajustar.desplazamiento || 0);
        }
      }
      this.anclas[id] = p;
    });
  }

  _construirEquipo() {
    const def = this.manifiesto.anclas || {};
    const cabina = this.mallasCamion.filter((m) => /^Cab_paint/.test(m.name));
    const cajaCabina = cabina.length ? new THREE.Box3().setFromObject(cabina[0]) : this.caja;
    const remolque = this.mallasCamion.find((m) => /Trailer_box/.test(m.name));
    const ctx = {
      anclas: this.anclas,
      largo: this.tamano.x,
      centro: this.centro.clone().setY(0),
      alturaCabina: cajaCabina.max.y,
      remolque: remolque ? new THREE.Box3().setFromObject(remolque) : null,
      cables: {},
    };
    PRODUCTOS.forEach((p) => {
      const dispositivos = new THREE.Group();
      dispositivos.name = `equipo_${p.id}`;
      p.dispositivos.forEach((id) => {
        if (!this.anclas[id]) return;
        const d = this.kit.crearDispositivo(id);
        d.position.copy(this.anclas[id]);
        const rot = def[id]?.rotacion;
        if (rot) d.rotation.set(...rot.map((g) => THREE.MathUtils.degToRad(g)));
        const brillo = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), this.kit.materialHalo(p.color, 0.95, 1.3));
        brillo.name = 'brillo';
        brillo.visible = false;
        brillo.position.copy(this.anclas[id]);
        dispositivos.add(d, brillo);
      });
      const cableado = this.kit.crearCableado(p.id, ctx);
      ctx.cables[p.id] = cableado;
      const capa = this.kit.crearCapaProteccion(p, ctx);
      dispositivos.visible = cableado.visible = capa.visible = false;
      this.scene.add(dispositivos, cableado, capa);
      this.grupos.set(p.id, { dispositivos, cableado, capa, escala: 1 });
    });
  }

  /* ------------------------------------------------------------ */
  /** Registra los botones HTML de los puntos interactivos (id de dispositivo → elemento). */
  setElementosHotspot(mapa) {
    this.hotspots = mapa;
    this._aplicarVisibilidad();
  }

  setActivos(ids, { cambiado } = {}) {
    const anteriores = new Set(this.activos);
    this.activos = new Set(ids);
    if (!this.listo) return;
    PRODUCTOS.forEach((p) => {
      const g = this.grupos.get(p.id);
      if (!g) return;
      const ahora = this.activos.has(p.id), antes = anteriores.has(p.id);
      if (ahora && !antes) this._animarEntrada(p, g, cambiado === p.id);
      if (!ahora && antes) this._animarSalida(g);
    });
    this._aplicarVisibilidad();
  }

  _animarEntrada(p, g, conPulso) {
    if (this.reducido) return;
    g.dispositivos.visible = true;
    this._animar(650, (t) => {
      const s = Math.max(0.001, easeOutBack(t));
      g.dispositivos.children.forEach((c) => { if (c.name !== 'brillo') c.scale.setScalar(s * ESCALA_VISUAL); });
    });
    if (conPulso) {
      p.dispositivos.forEach((id) => {
        const a = this.anclas[id];
        if (!a || !DISPOSITIVOS[id]?.principal) return;
        const anillo = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), this.kit.materialHalo(p.color, 1.0, 1.2));
        anillo.position.copy(a);
        this.scene.add(anillo);
        this._animar(1100, (t) => {
          anillo.scale.setScalar(0.1 + t * 1.6);
          anillo.material.uniforms.uFade.value = 1 - t;
        }, () => { this.scene.remove(anillo); anillo.geometry.dispose(); anillo.material.dispose(); });
      });
    }
  }

  _animarSalida(g) {
    if (this.reducido) return;
    g.saliendo = true;
    g.dispositivos.visible = true;
    this._animar(260, (t) => {
      g.dispositivos.children.forEach((c) => { if (c.name !== 'brillo') c.scale.setScalar(Math.max(0.001, (1 - t) * ESCALA_VISUAL)); });
    }, () => { g.saliendo = false; g.dispositivos.children.forEach((c) => { if (c.name !== 'brillo') c.scale.setScalar(ESCALA_VISUAL); }); this._aplicarVisibilidad(); });
  }

  setModo(modo) {
    if (this.modo === modo) return;
    const anterior = this.modo;
    this.modo = modo;
    if (modo !== 'exterior' && this.comparar) this.setComparar(false);
    if (!this.listo) return;
    if (modo === 'tecnico' || anterior === 'tecnico') this._transicionFantasma(modo === 'tecnico');
    if (modo === 'tecnico' && !this.tween) {
      // encuadre de la cabina, donde se concentra la mayoría de los equipos
      const F = this.frenteX;
      const objetivo = new THREE.Vector3(F - 3.2, 1.9, 0);
      const dir = new THREE.Vector3(0.75, 0.55, -1).normalize();
      if (this.camera.position.distanceTo(objetivo) > 3) this._volarA(objetivo.clone().addScaledVector(dir, this._distanciaAjuste(3.6)), objetivo, false);
    }
    this._aplicarVisibilidad();
    if (modo === 'proteccion' && !this.reducido) {
      this.grupos.forEach((g) => {
        if (!g.capa.visible) return;
        g.capa.userData.materiales?.forEach((m) => m.uniforms?.uFade && (m.uniforms.uFade.value = 0));
        this._animar(700, (t) => g.capa.userData.materiales?.forEach((m) => m.uniforms?.uFade && (m.uniforms.uFade.value = easeInOut(t))));
      });
    }
  }

  _transicionFantasma(entrar) {
    const aplicar = (fantasma) => {
      this.mallasCamion.forEach((m) => {
        if (fantasma) {
          m.material = m.userData.rodaje ? this.fantasmaRodaje : this.fantasma;
          m.visible = !m.userData.interior;
          m.castShadow = false;
        } else {
          m.material = m.userData.matOriginal;
          m.visible = true;
          m.castShadow = !(m.material.transparent);
        }
      });
    };
    const fades = [this.fantasma.uniforms.uFade, this.fantasmaRodaje.uniforms.uFade];
    if (entrar) {
      aplicar(true);
      if (this.reducido) fades.forEach((u) => (u.value = 1));
      else this._animar(550, (t) => fades.forEach((u) => (u.value = easeInOut(t))));
    } else {
      aplicar(false);
      fades.forEach((u) => (u.value = 0));
    }
  }

  _aplicarVisibilidad() {
    if (!this.listo) return;
    const modo = this.modo;
    this.grupos.forEach((g, id) => {
      const activo = this.activos.has(id);
      if (!g.saliendo) g.dispositivos.visible = activo;
      g.dispositivos.children.forEach((c) => { if (c.name === 'brillo') c.visible = activo && modo === 'tecnico'; });
      g.cableado.visible = activo && modo !== 'exterior';
      const fov = g.capa.userData.fov;
      if (modo === 'proteccion') {
        g.capa.visible = activo;
        g.capa.children.forEach((c) => (c.visible = true));
        fov?.forEach((c) => (c.material.uniforms.uFade.value = 1));
      } else if (fov && modo === 'tecnico' && activo) {
        // en modo técnico la cámara muestra su campo de visión de forma tenue
        g.capa.visible = true;
        g.capa.children.forEach((c) => (c.visible = fov.includes(c)));
        fov.forEach((c) => (c.material.uniforms.uFade.value = 0.2));
      } else {
        g.capa.visible = false;
      }
    });
    this.hotspots.forEach((el, idDisp) => {
      const info = DISPOSITIVOS[idDisp];
      const activo = info && this.activos.has(info.producto) && this.anclas[idDisp];
      const mostrar = activo && !this.comparar && (modo === 'tecnico' || info.principal);
      el.hidden = !mostrar;
      el.classList.toggle('is-etiquetado', modo === 'tecnico');
    });
  }

  /* ------------------------------------------------------------ */
  /** Vistas preestablecidas: inicio, tres-cuartos, frontal, lateral, trasera. */
  setVista(nombre, { instantaneo = false } = {}) {
    if (!this.listo) return;
    const F = this.frenteX, R = this.traseraX, L = this.tamano.x;
    const vistas = {
      'tres-cuartos': { objetivo: [F - 4.6, 1.7, 0], dir: [1.0, 0.3, 0.8], ajuste: 6.4 },
      frontal: { objetivo: [F - 2.5, 2.0, 0], dir: [1, 0.1, 0], ajuste: 2.9 },
      lateral: { objetivo: [this.centro.x, 2.0, 0], dir: [0, 0.07, 1], ajuste: L / 2 + 0.8 },
      trasera: { objetivo: [R + 3.0, 2.1, 0], dir: [-1, 0.16, 0.3], ajuste: 3.4 },
    };
    vistas.inicio = vistas['tres-cuartos'];
    const v = vistas[nombre];
    if (!v) return;
    const objetivo = new THREE.Vector3(...v.objetivo);
    const dir = new THREE.Vector3(...v.dir).normalize();
    const posicion = objetivo.clone().addScaledVector(dir, this._distanciaAjuste(v.ajuste));
    this._volarA(posicion, objetivo, instantaneo);
    this.op.onVista?.(nombre);
  }

  _distanciaAjuste(semiTamano) {
    const vfov = THREE.MathUtils.degToRad(this.camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
    return (semiTamano / Math.tan(Math.min(vfov, hfov) / 2)) * 1.08;
  }

  /** Acerca la cámara a un dispositivo. */
  enfocar(idDisp) {
    const a = this.anclas[idDisp];
    if (!a) return;
    if (this.modo === 'exterior' && DISPOSITIVOS[idDisp]?.interior) this.op.onSugerirModo?.('tecnico');
    const lado = a.z < -0.2 ? -1 : 1;
    const dir = new THREE.Vector3(a.x > this.frenteX - 3 ? 0.9 : 0.25, 0.55, lado).normalize();
    if (idDisp === 'backup_puertas') dir.set(-1, 0.25, 0.25).normalize();
    if (idDisp === 'hibrido_antena') dir.set(0.7, 0.9, 0.6).normalize();
    this._volarA(a.clone().addScaledVector(dir, 4.2), a.clone(), false);
  }

  _volarA(posicion, objetivo, instantaneo) {
    this._cancelarTween();
    this.controls.autoRotate = false;
    if (instantaneo || this.reducido) {
      this.camera.position.copy(posicion);
      this.controls.target.copy(objetivo);
      this.controls.update();
      this._programarAutorrotacion();
      return;
    }
    const p0 = this.camera.position.clone(), t0 = this.controls.target.clone();
    this.tween = this._animar(1100, (t) => {
      const k = easeInOut(t);
      this.camera.position.lerpVectors(p0, posicion, k);
      this.controls.target.lerpVectors(t0, objetivo, k);
    }, () => { this.tween = null; this._programarAutorrotacion(); });
  }

  _cancelarTween() {
    if (this.tween) { this.tween.cancelado = true; this.tween = null; }
  }

  _limitarObjetivo() {
    if (!this.caja) return;
    const t = this.controls.target;
    t.x = THREE.MathUtils.clamp(t.x, this.caja.min.x - 1, this.caja.max.x + 1);
    t.y = THREE.MathUtils.clamp(t.y, 0.2, this.caja.max.y + 1);
    t.z = THREE.MathUtils.clamp(t.z, this.caja.min.z - 1.5, this.caja.max.z + 1.5);
  }

  _programarAutorrotacion() {
    clearTimeout(this.tAuto);
    if (this.reducido || !this.controls) { if (this.controls) this.controls.autoRotate = false; return; }
    this.tAuto = setTimeout(() => {
      if (!this.tween && !this.comparar && !this.destruido) this.controls.autoRotate = true;
    }, 7000);
  }

  setComparar(activo) {
    this.comparar = !!activo;
    if (this.comparar && this.modo !== 'exterior') {
      this.setModo('exterior');
      this.op.onModoForzado?.('exterior');
    }
    if (this.comparar) this.controls.autoRotate = false;
    this.el.classList.toggle('is-comparando', this.comparar);
    this._aplicarVisibilidad();
    this._programarAutorrotacion();
  }

  setDivision(f) { this.division = THREE.MathUtils.clamp(f, 0.05, 0.95); }

  /** Desplaza el encuadre hacia la izquierda (px) para dejar espacio a la ficha. */
  setDesplazamiento(px) {
    const desde = this.desplazamiento || 0;
    if (Math.abs(desde - px) < 1) return;
    if (this.reducido) { this._aplicarDesplazamiento(px); return; }
    this._animar(380, (t) => this._aplicarDesplazamiento(desde + (px - desde) * easeInOut(t)));
  }

  _aplicarDesplazamiento(px) {
    this.desplazamiento = px;
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    if (Math.abs(px) < 0.5) this.camera.clearViewOffset();
    else this.camera.setViewOffset(w, h, px, 0, w, h);
  }

  /* ------------------------------------------------------------ */
  _animar(duracion, paso, fin) {
    const a = { inicio: performance.now(), duracion, paso, fin, cancelado: false };
    this.animaciones.push(a);
    return a;
  }

  _avanzarAnimaciones(ahora) {
    this.animaciones = this.animaciones.filter((a) => {
      if (a.cancelado) return false;
      const t = Math.min(1, (ahora - a.inicio) / a.duracion);
      a.paso(t);
      if (t >= 1) { a.fin?.(); return false; }
      return true;
    });
  }

  _setEquipoVisible(v) {
    this.grupos.forEach((g, id) => {
      const activo = this.activos.has(id);
      g.dispositivos.visible = v && activo;
      g.capa.visible = v && activo && this.modo === 'proteccion';
    });
  }

  _loop(ahora) {
    this.raf = requestAnimationFrame(this._loop);
    if (!this.visible || document.hidden) return;
    this.reloj = this.reloj || new THREE.Clock();
    const t = this.reloj.getElapsedTime();
    this._avanzarAnimaciones(ahora);
    this.controls.update();
    if (!this.reducido || this.frame < 2) {
      this.grupos.forEach((g) => { if (g.capa.visible) g.capa.userData.update?.(t); });
    } else {
      this.grupos.forEach((g) => { if (g.capa.visible && !g.capa.userData.estatica) { g.capa.userData.update?.(1.2); g.capa.userData.estatica = true; } });
    }
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (this.comparar && this.listo) {
      const corte = Math.round(w * this.division);
      this.renderer.setScissorTest(true);
      this._setEquipoVisible(false);
      this.renderer.setScissor(0, 0, corte, h);
      this.renderer.render(this.scene, this.camera);
      this._setEquipoVisible(true);
      this.renderer.setScissor(corte, 0, w - corte, h);
      this.renderer.render(this.scene, this.camera);
      this.renderer.setScissorTest(false);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this._actualizarHotspots(w, h);
    this.frame++;
  }

  /** Evita que las etiquetas visibles se encimen (prioridad: seleccionado y principal). */
  _resolverEtiquetas() {
    const items = [];
    this.hotspots.forEach((el, id) => {
      if (el.hidden || el.classList.contains('is-fuera') || !el.classList.contains('is-etiquetado')) { el.classList.remove('sin-etiqueta'); return; }
      const m = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(el.style.transform);
      if (!m) return;
      const label = el.querySelector('.cfg-hotspot-label');
      const prioridad = (el.classList.contains('is-seleccionado') ? 2 : 0) + (DISPOSITIVOS[id]?.principal ? 1 : 0);
      items.push({ el, x: +m[1] + 15, y: +m[2] - 14, w: (label?.offsetWidth || 120) + 12, h: 28, prioridad });
    });
    items.sort((a, b) => b.prioridad - a.prioridad);
    const ocupados = [];
    items.forEach((it) => {
      const choca = ocupados.some((o) => it.x < o.x + o.w && it.x + it.w > o.x && it.y < o.y + o.h && it.y + it.h > o.y);
      it.el.classList.toggle('sin-etiqueta', choca);
      if (!choca) ocupados.push(it);
    });
  }

  _actualizarHotspots(w, h) {
    if (!this.listo || !this.hotspots.size) return;
    if (this.frame % 10 === 5) this._resolverEtiquetas();
    const v = new THREE.Vector3();
    const revisarOclusion = this.frame % 8 === 0 && this.modo !== 'tecnico';
    this.hotspots.forEach((el, id) => {
      if (el.hidden) return;
      const p = this.anclas[id];
      v.copy(p).project(this.camera);
      const fuera = v.z > 1 || v.x < -1.1 || v.x > 1.1 || v.y < -1.1 || v.y > 1.1;
      el.classList.toggle('is-fuera', fuera);
      if (fuera) return;
      el.style.transform = `translate3d(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px, 0)`;
      if (revisarOclusion) {
        const dist = this.camera.position.distanceTo(p);
        this.raycaster.set(this.camera.position, p.clone().sub(this.camera.position).normalize());
        this.raycaster.far = dist - 0.08;
        const oculto = this.raycaster.intersectObjects(this.ocluyentes, false).length > 0;
        el.classList.toggle('is-oculto', oculto);
      } else if (this.modo === 'tecnico') {
        el.classList.remove('is-oculto');
      }
    });
  }

  /* ------------------------------------------------------------ */
  destruir() {
    this.destruido = true;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.tAuto);
    this.ro?.disconnect();
    this.io?.disconnect();
    document.removeEventListener('visibilitychange', this._onVis);
    this.mq.removeEventListener?.('change', this._onMq);
    this.controls?.dispose();
    const mats = new Set();
    this.scene?.traverse((o) => {
      o.geometry?.dispose?.();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
      if (o.userData?.matOriginal) mats.add(o.userData.matOriginal);
    });
    [this.fantasma, this.fantasmaRodaje, ...Object.values(this.kit?.materiales || {})].forEach((m) => m && mats.add(m));
    mats.forEach((m) => {
      Object.values(m).forEach((v) => v?.isTexture && v.dispose());
      m.dispose?.();
    });
    this.luzClave?.dispose?.();
    this.envTex?.dispose();
    this.pmrem?.dispose();
    this.renderer?.dispose();
    this.renderer?.forceContextLoss?.();
    this.canvas?.remove();
  }
}
