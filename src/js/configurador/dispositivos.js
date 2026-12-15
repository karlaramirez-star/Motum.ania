/**
 * Representaciones 3D de los dispositivos MOTUM y de las capas de protección.
 *
 * Los dispositivos se dibujan con formas de referencia (carcasas, lentes, conectores,
 * cableado) a una escala ligeramente aumentada para que sean legibles junto a una
 * unidad de ~18 m. No representan dimensiones reales ni especificaciones de producto.
 * Todas las ubicaciones son ilustrativas.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const ESCALA_VISUAL = 1.8;

const AZUL = 0x0056b8;

function crearMateriales() {
  return {
    carcasa: new THREE.MeshPhysicalMaterial({ color: 0x23272e, roughness: 0.42, metalness: 0.1, clearcoat: 0.5, clearcoatRoughness: 0.35 }),
    carcasaClara: new THREE.MeshPhysicalMaterial({ color: 0xf2f4f7, roughness: 0.32, metalness: 0.0, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    acento: new THREE.MeshPhysicalMaterial({ color: AZUL, roughness: 0.35, metalness: 0.2, clearcoat: 0.6 }),
    aluminio: new THREE.MeshStandardMaterial({ color: 0xb9bec5, roughness: 0.35, metalness: 1.0 }),
    lente: new THREE.MeshPhysicalMaterial({ color: 0x05070a, roughness: 0.03, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02 }),
    goma: new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.8 }),
    cable: new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.6 }),
    ledVerde: new THREE.MeshStandardMaterial({ color: 0x1fd17a, emissive: 0x1fd17a, emissiveIntensity: 1.6 }),
    ledAzul: new THREE.MeshStandardMaterial({ color: 0x3a8dff, emissive: 0x3a8dff, emissiveIntensity: 1.6 }),
    ledRojo: new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff3b30, emissiveIntensity: 1.2 }),
    botonRojo: new THREE.MeshPhysicalMaterial({ color: 0xd61f26, roughness: 0.25, clearcoat: 1, emissive: 0x5a0508, emissiveIntensity: 0.6 }),
    conectorVerde: new THREE.MeshStandardMaterial({ color: 0x2f6f3a, roughness: 0.5 }),
  };
}

const rbox = (w, h, d, r = 0.006) => new RoundedBoxGeometry(w, h, d, 3, r);

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

/* ------------------------------------------------------------------ */
/* Dispositivos                                                        */
/* ------------------------------------------------------------------ */

function rastreador(M) {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.12, 0.036, 0.085, 0.008), M.carcasa));
  g.add(mesh(rbox(0.07, 0.004, 0.05, 0.0015), M.acento, -0.01, 0.019, 0));
  g.add(mesh(new THREE.SphereGeometry(0.0035, 10, 8), M.ledVerde, 0.045, 0.019, 0.025));
  g.add(mesh(new THREE.SphereGeometry(0.0035, 10, 8), M.ledAzul, 0.045, 0.019, 0.012));
  g.add(mesh(rbox(0.02, 0.022, 0.04, 0.003), M.goma, -0.07, 0, 0));
  const arnes = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0, 0), new THREE.Vector3(-0.13, -0.01, 0.01), new THREE.Vector3(-0.17, -0.06, 0.03), new THREE.Vector3(-0.19, -0.14, 0.02),
  ]);
  g.add(mesh(new THREE.TubeGeometry(arnes, 24, 0.006, 8, false), M.cable));
  return g;
}

function botonPanico(M) {
  const g = new THREE.Group();
  const bisel = mesh(new THREE.CylinderGeometry(0.03, 0.033, 0.014, 32), M.carcasa);
  g.add(bisel);
  const boton = mesh(new THREE.SphereGeometry(0.021, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.botonRojo, 0, 0.006, 0);
  boton.scale.y = 0.55;
  g.add(boton);
  g.rotation.x = Math.PI / 2; // cara hacia el operador (lado izquierdo)
  return g;
}

function conectorDiagnostico(M) {
  const g = new THREE.Group();
  const cuerpo = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 28), M.conectorVerde);
  cuerpo.rotation.z = Math.PI / 2;
  g.add(cuerpo);
  const collar = mesh(new THREE.TorusGeometry(0.027, 0.005, 10, 28), M.goma, 0.02, 0, 0);
  collar.rotation.y = Math.PI / 2;
  g.add(collar);
  const tapa = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 28), M.carcasa, -0.028, 0, 0);
  tapa.rotation.z = Math.PI / 2;
  g.add(tapa);
  return g;
}

function moduloEcm(M) {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.22, 0.05, 0.17, 0.008), M.aluminio));
  for (let i = 0; i < 7; i++) {
    g.add(mesh(rbox(0.2, 0.018, 0.006, 0.002), M.aluminio, 0, 0.033, -0.07 + i * 0.023));
  }
  g.add(mesh(rbox(0.04, 0.035, 0.05, 0.004), M.carcasa, 0.12, 0, -0.04));
  g.add(mesh(rbox(0.04, 0.035, 0.05, 0.004), M.carcasa, 0.12, 0, 0.035));
  return g;
}

function antenaHibrida(M) {
  const g = new THREE.Group();
  const perfil = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const r = 0.09 * Math.cos(t * Math.PI * 0.5) ** 0.6;
    perfil.push(new THREE.Vector2(Math.max(r, 0.0001), 0.004 + 0.042 * Math.sin(t * Math.PI * 0.5)));
  }
  perfil.unshift(new THREE.Vector2(0.0001, 0.004), new THREE.Vector2(0.092, 0.004));
  const domo = mesh(new THREE.LatheGeometry(perfil, 48), M.carcasaClara);
  domo.scale.set(1.25, 1, 1); // perfil aerodinámico
  g.add(domo);
  const base = mesh(new THREE.CylinderGeometry(0.095, 0.098, 0.006, 48), M.carcasa, 0, 0.002, 0);
  base.scale.set(1.25, 1, 1);
  g.add(base);
  return g;
}

function camaraDual(M) {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.07, 0.06, 0.12, 0.012), M.carcasa));
  // lente hacia carretera (+X)
  const lenteF = mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.014, 28), M.lente, 0.04, 0.0, 0.0);
  lenteF.rotation.z = Math.PI / 2;
  g.add(lenteF);
  const aro = mesh(new THREE.TorusGeometry(0.021, 0.003, 8, 28), M.acento, 0.046, 0, 0);
  aro.rotation.y = Math.PI / 2;
  g.add(aro);
  // lente hacia cabina (-X) con LEDs
  const lenteC = mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.012, 24), M.lente, -0.04, -0.008, 0);
  lenteC.rotation.z = Math.PI / 2;
  g.add(lenteC);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(mesh(new THREE.SphereGeometry(0.0028, 8, 6), M.ledRojo, -0.037, -0.008 + Math.sin(a) * 0.024, Math.cos(a) * 0.024));
  }
  // soporte al parabrisas
  g.add(mesh(rbox(0.05, 0.012, 0.06, 0.003), M.carcasa, 0.012, 0.045, 0));
  g.add(mesh(rbox(0.014, 0.03, 0.02, 0.003), M.carcasa, 0.0, 0.03, 0));
  return g;
}

function respaldoOculto(M) {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.09, 0.024, 0.06, 0.005), M.carcasa));
  g.add(mesh(new THREE.SphereGeometry(0.003, 8, 6), M.ledAzul, 0.035, 0.013, 0.018));
  return g;
}

function rastreadorRemolque(M) {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.05, 0.1, 0.15, 0.01), M.carcasa));
  for (let i = 0; i < 3; i++) g.add(mesh(rbox(0.008, 0.08, 0.004, 0.0015), M.goma, 0.027, 0, -0.03 + i * 0.03));
  g.add(mesh(rbox(0.012, 0.13, 0.03, 0.003), M.aluminio, -0.02, 0, -0.085));
  g.add(mesh(rbox(0.012, 0.13, 0.03, 0.003), M.aluminio, -0.02, 0, 0.085));
  g.add(mesh(rbox(0.006, 0.02, 0.06, 0.002), M.acento, 0.028, 0.035, 0));
  return g;
}

function sensorPuertas(M) {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.02, 0.025, 0.06, 0.004), M.carcasaClara, 0, 0, -0.04));
  g.add(mesh(rbox(0.02, 0.025, 0.06, 0.004), M.carcasaClara, 0, 0, 0.04));
  return g;
}

function sensorQuinta(M) {
  const g = new THREE.Group();
  const barril = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.08, 20), M.aluminio);
  g.add(barril);
  g.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 6), M.aluminio, 0, 0.02, 0));
  g.add(mesh(rbox(0.05, 0.008, 0.05, 0.002), M.carcasa, 0, 0.045, 0));
  return g;
}

const FABRICAS = {
  track_unidad: rastreador,
  track_panico: botonPanico,
  telematics_conector: conectorDiagnostico,
  telematics_ecm: moduloEcm,
  hibrido_antena: antenaHibrida,
  maxcam_camara: camaraDual,
  backup_unidad: respaldoOculto,
  backup_spot: rastreadorRemolque,
  backup_puertas: sensorPuertas,
  backup_quinta: sensorQuinta,
};

/* ------------------------------------------------------------------ */
/* Materiales de capas (halo, haz, frustum)                            */
/* ------------------------------------------------------------------ */

function materialHalo(color, opacidad = 0.35, potencia = 2.2) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacidad }, uPow: { value: potencia }, uFade: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; uniform float uPow; uniform float uFade;
      varying vec3 vN; varying vec3 vV;
      void main(){
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow);
        gl_FragColor = vec4(uColor, (0.04 + f) * uOpacity * uFade);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function materialDegradado(color, opacidad = 0.3) {
  // alfa según atributo "fade" (0 en el origen, 1 en el extremo)
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacidad }, uTime: { value: 0 }, uFade: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float fade; varying float vF;
      void main(){ vF = fade; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uFade; varying float vF;
      void main(){
        float base = pow(1.0 - vF, 1.4);
        float barrido = smoothstep(0.08, 0.0, abs(fract(uTime * 0.35) - vF)) * 0.6;
        gl_FragColor = vec4(uColor, (base * 0.8 + barrido) * uOpacity * uFade);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function materialAnillo(color, opacidad = 0.6) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacidad }, uTime: { value: 0 }, uFade: { value: 1 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uFade; varying vec2 vUv;
      void main(){
        vec2 p = vUv * 2.0 - 1.0;
        float a = atan(p.y, p.x);
        float dash = step(0.5, fract(a * 18.0 / 6.2831 + uTime * 0.05));
        gl_FragColor = vec4(uColor, mix(0.35, 1.0, dash) * uOpacity * uFade);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/** Pirámide de campo de visión desde el origen, mirando hacia +X. */
function geometriaFrustum(largo, angH, angV) {
  const w = Math.tan(angH) * largo;
  const h = Math.tan(angV) * largo;
  const pos = [0, 0, 0, largo, -h, -w, largo, -h, w, largo, h, w, largo, h, -w];
  const fade = [0, 1, 1, 1, 1];
  const idx = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('fade', new THREE.Float32BufferAttribute(fade, 1));
  g.setIndex(idx);
  return g;
}

function cableEntre(puntos, radio, material) {
  const curva = new THREE.CatmullRomCurve3(puntos, false, 'centripetal');
  const m = new THREE.Mesh(new THREE.TubeGeometry(curva, 64, radio, 8, false), material);
  m.userData.curva = curva;
  return m;
}

/* ------------------------------------------------------------------ */
/* Kit público                                                          */
/* ------------------------------------------------------------------ */

export function crearKitDispositivos() {
  const M = crearMateriales();

  function crearDispositivo(id) {
    const fabrica = FABRICAS[id];
    const g = fabrica ? fabrica(M) : new THREE.Group();
    g.scale.multiplyScalar(ESCALA_VISUAL);
    g.name = `dispositivo_${id}`;
    return g;
  }

  /**
   * Cableado de integración (visible en modo técnico y protección).
   * ctx.anclas: Map id → Vector3
   */
  function crearCableado(productoId, ctx) {
    const g = new THREE.Group();
    const A = ctx.anclas;
    if (productoId === 'telematics' && A.telematics_ecm && A.telematics_conector) {
      const a = A.telematics_ecm, b = A.telematics_conector;
      const mid = a.clone().lerp(b, 0.5); mid.y -= 0.25;
      const c = cableEntre([a, new THREE.Vector3(a.x - 0.2, a.y - 0.15, a.z), mid, b], 0.012, M.cable);
      c.name = 'cable_ecm';
      g.add(c);
      g.userData.curvas = [c.userData.curva];
    }
    return g;
  }

  /**
   * Capa de protección por producto. Cada grupo expone userData.update(t).
   */
  function crearCapaProteccion(producto, ctx) {
    const g = new THREE.Group();
    g.name = `capa_${producto.id}`;
    const color = producto.color;
    const A = ctx.anclas;
    const mats = [];
    const track = (m) => { mats.push(m); return m; };

    if (producto.id === 'track') {
      const R = ctx.largo * 0.62;
      const anillo = new THREE.Mesh(new THREE.RingGeometry(R - 0.09, R, 160, 1), track(materialAnillo(color, 0.75)));
      anillo.rotation.x = -Math.PI / 2;
      anillo.position.set(ctx.centro.x, 0.012, ctx.centro.z);
      g.add(anillo);
      const disco = new THREE.Mesh(new THREE.CircleGeometry(R, 96), track(materialHalo(color, 0.0)));
      disco.visible = false;
      const pulso = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.0, 128, 1), track(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false })));
      pulso.rotation.x = -Math.PI / 2;
      pulso.position.copy(anillo.position).setY(0.015);
      g.add(pulso, disco);
      // haz de ubicación sobre la cabina
      const base = A.track_unidad ? A.track_unidad.clone() : ctx.centro.clone();
      const techo = ctx.alturaCabina + 0.15;
      const haz = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 16, 1, true), track(materialDegradado(color, 0.9)));
      const fadeAttr = new Float32Array(haz.geometry.attributes.position.count);
      const pa = haz.geometry.attributes.position;
      for (let i = 0; i < pa.count; i++) fadeAttr[i] = (pa.getY(i) + 1.6) / 3.2;
      haz.geometry.setAttribute('fade', new THREE.BufferAttribute(fadeAttr, 1));
      haz.position.set(base.x, techo + 1.6, base.z);
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6, roughness: 0.3 }));
      pin.position.set(base.x, techo + 3.25, base.z);
      g.add(haz, pin);
      g.userData.update = (t) => {
        const k = (t * 0.25) % 1;
        pulso.scale.setScalar(Math.max(0.01, k * R));
        pulso.material.opacity = 0.45 * (1 - k);
        mats.forEach((m) => m.uniforms && m.uniforms.uTime && (m.uniforms.uTime.value = t));
        pin.position.y = techo + 3.25 + Math.sin(t * 2) * 0.06;
      };
    }

    if (producto.id === 'telematics' && ctx.cables.telematics?.userData.curvas) {
      const curva = ctx.cables.telematics.userData.curvas[0];
      const puntos = [];
      const matPulso = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthTest: false });
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), matPulso);
        p.renderOrder = 10;
        g.add(p); puntos.push(p);
      }
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 20), track(materialHalo(color, 0.7)));
      halo.position.copy(A.telematics_ecm);
      g.add(halo);
      g.userData.update = (t) => {
        puntos.forEach((p, i) => p.position.copy(curva.getPointAt(((t * 0.35) + i / puntos.length) % 1)));
        halo.scale.setScalar(1 + Math.sin(t * 2.4) * 0.05);
      };
    }

    if (producto.id === 'hibrido' && A.hibrido_antena) {
      const o = A.hibrido_antena;
      const domo = new THREE.Mesh(new THREE.SphereGeometry(3.4, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), track(materialHalo(color, 0.32, 2.6)));
      domo.position.copy(o);
      const haz = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 9, 12, 1, true), track(materialDegradado(color, 0.9)));
      const pa = haz.geometry.attributes.position;
      const fa = new Float32Array(pa.count);
      for (let i = 0; i < pa.count; i++) fa[i] = (pa.getY(i) + 4.5) / 9;
      haz.geometry.setAttribute('fade', new THREE.BufferAttribute(fa, 1));
      haz.position.set(o.x, o.y + 4.5, o.z);
      const ondas = [];
      for (let i = 0; i < 3; i++) {
        const r = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.0, 96), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
        r.rotation.x = -Math.PI / 2;
        r.position.copy(o).setY(o.y + 0.05);
        ondas.push(r); g.add(r);
      }
      g.add(domo, haz);
      g.userData.update = (t) => {
        mats.forEach((m) => m.uniforms.uTime && (m.uniforms.uTime.value = t));
        ondas.forEach((r, i) => {
          const k = ((t * 0.4) + i / 3) % 1;
          r.scale.setScalar(0.2 + k * 3.2);
          r.material.opacity = 0.45 * (1 - k);
        });
      };
    }

    if (producto.id === 'maxcam' && A.maxcam_camara) {
      const o = A.maxcam_camara;
      const carretera = new THREE.Mesh(geometriaFrustum(7, THREE.MathUtils.degToRad(48), THREE.MathUtils.degToRad(22)), track(materialDegradado(color, 0.55)));
      carretera.position.copy(o);
      carretera.rotation.z = THREE.MathUtils.degToRad(-6);
      const cabina = new THREE.Mesh(geometriaFrustum(1.7, THREE.MathUtils.degToRad(55), THREE.MathUtils.degToRad(35)), track(materialDegradado('#7dd3fc', 0.7)));
      cabina.position.copy(o);
      cabina.rotation.y = Math.PI;
      cabina.rotation.z = THREE.MathUtils.degToRad(12);
      g.add(carretera, cabina);
      g.userData.update = (t) => mats.forEach((m) => m.uniforms.uTime && (m.uniforms.uTime.value = t));
      g.userData.fov = [carretera, cabina];
    }

    if (producto.id === 'backup' && ctx.remolque) {
      const b = ctx.remolque;
      const size = new THREE.Vector3(); b.getSize(size);
      const centro = new THREE.Vector3(); b.getCenter(centro);
      const caja = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x + 0.12, size.y + 0.12, size.z + 0.12)),
        track(new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 }))
      );
      caja.position.copy(centro);
      const envolvente = new THREE.Mesh(new THREE.BoxGeometry(size.x + 0.1, size.y + 0.1, size.z + 0.1), track(materialHalo(color, 0.12, 1.6)));
      envolvente.position.copy(centro);
      g.add(caja, envolvente);
      const marcadores = [];
      ['backup_puertas', 'backup_quinta', 'backup_unidad', 'backup_spot'].forEach((id) => {
        if (!A[id]) return;
        const r = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), materialHalo(color, 0.8, 1.4));
        r.position.copy(A[id]);
        marcadores.push(r); g.add(r); mats.push(r.material);
      });
      g.userData.update = (t) => {
        caja.material.opacity = 0.6 + Math.sin(t * 2.2) * 0.3;
        marcadores.forEach((m, i) => m.scale.setScalar(0.85 + 0.25 * Math.abs(Math.sin(t * 1.8 + i))));
      };
    }

    g.userData.materiales = mats;
    return g;
  }

  return { materiales: M, crearDispositivo, crearCableado, crearCapaProteccion, materialHalo };
}
