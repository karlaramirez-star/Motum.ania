/**
 * Estudio 3D compartido (Three.js) · Motum V4
 * Renderizador con mapeo de tonos ACES, reflejos de entorno (RoomEnvironment → PMREM), luz principal
 * con sombras suaves y un piso de asfalto con marcas de carretera que puede desplazarse (movimiento).
 * Calidad adaptable: menos resolución y sombras más pequeñas en móviles o equipos modestos.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function calidadSugerida() {
  const movil = matchMedia('(max-width: 760px)').matches || /Mobi|Android/i.test(navigator.userAgent);
  const nucleos = navigator.hardwareConcurrency || 4;
  const memoria = navigator.deviceMemory || 4;
  if (movil || nucleos <= 4 || memoria <= 4) return 'media';
  return 'alta';
}

function texturaAsfalto() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#1A1E24';
  g.fillRect(0, 0, 1024, 1024);
  // Grano del asfalto
  const img = g.getImageData(0, 0, 1024, 1024);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 18;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  // Marcas de carril (discontinuas) y orillas
  g.fillStyle = 'rgba(235, 240, 245, 0.55)';
  for (let x = 0; x < 1024; x += 128) g.fillRect(x, 506, 64, 12);
  g.fillStyle = 'rgba(235, 240, 245, 0.35)';
  g.fillRect(0, 150, 1024, 8);
  g.fillRect(0, 866, 1024, 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function crearEstudio(contenedor, { calidad = calidadSugerida(), fondo = null } = {}) {
  const alta = calidad === 'alta';
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, alta ? 2 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  const lienzo = renderer.domElement;
  lienzo.setAttribute('aria-hidden', 'true');
  contenedor.appendChild(lienzo);

  const escena = new THREE.Scene();
  if (fondo) escena.background = new THREE.Color(fondo);
  escena.fog = new THREE.Fog(fondo || '#071630', 30, 95);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environment = entorno;
  escena.environmentIntensity = 0.9;

  const camara = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

  // Luces: clave cálida-neutra con sombras, relleno frío (azul Motum) y contraluz celeste
  const clave = new THREE.DirectionalLight('#FFFFFF', 2.6);
  clave.position.set(12, 18, 10);
  clave.castShadow = true;
  clave.shadow.mapSize.set(alta ? 2048 : 1024, alta ? 2048 : 1024);
  Object.assign(clave.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 1, far: 60 });
  clave.shadow.bias = -0.0004;
  clave.shadow.normalBias = 0.02;
  clave.shadow.radius = 4;
  const relleno = new THREE.DirectionalLight('#5C8DD6', 0.9);
  relleno.position.set(-14, 6, -8);
  const contra = new THREE.DirectionalLight('#A6DBFF', 1.4);
  contra.position.set(-6, 9, 14);
  const hemi = new THREE.HemisphereLight('#B9D6F2', '#0A1526', 0.45);
  escena.add(clave, clave.target, relleno, contra, hemi);

  // Piso: asfalto con marcas que se desplazan para sugerir movimiento
  const tex = texturaAsfalto();
  tex.repeat.set(10, 3);
  const suelo = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 72),
    new THREE.MeshStandardMaterial({ map: tex, color: '#9AA6B6', roughness: 0.86, metalness: 0.05 }),
  );
  suelo.rotation.x = -Math.PI / 2;
  suelo.receiveShadow = true;
  escena.add(suelo);

  function redimensionar() {
    const r = contenedor.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
  }
  redimensionar();

  return {
    renderer, escena, camara, suelo, clave, relleno, contra, hemi, lienzo, calidad,
    avanzarCamino(dx) { tex.offset.x = (tex.offset.x + dx) % 1; },
    redimensionar,
    render() { renderer.render(escena, camara); },
    destruir() {
      suelo.geometry.dispose(); suelo.material.dispose(); tex.dispose();
      entorno.dispose(); pmrem.dispose();
      renderer.dispose(); renderer.forceContextLoss();
      lienzo.remove();
    },
  };
}
