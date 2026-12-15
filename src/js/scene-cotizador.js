import * as THREE from 'three';

let cfgScene, cfgCamera, cfgRenderer, cfgTruckGroup;
let cfgLayers = {};

function createConfiguratorTruck() {
  const group = new THREE.Group();
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x005BBB, roughness: 0.35, metalness: 0.1 });
  const darkBlueMat = new THREE.MeshStandardMaterial({ color: 0x002F5F, roughness: 0.4 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.1 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.8 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.2, 2.6), darkBlueMat);
  chassis.position.y = 0.32;
  group.add(chassis);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.05, 0.9), blueMat);
  cab.position.set(0, 0.92, 0.85);
  group.add(cab);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.65, 0.55), blueMat);
  hood.position.set(0, 0.72, 1.48);
  group.add(hood);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.42, 0.08), glassMat);
  windshield.position.set(0, 1.12, 1.31);
  group.add(windshield);

  const trailer = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.32, 2.35), whiteMat);
  trailer.position.set(0, 1.08, -0.78);
  group.add(trailer);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 2.36), blueMat);
  stripe.position.set(0, 1.45, -0.78);
  group.add(stripe);

  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  [1.45, 0.55, -0.45, -1.35, -1.75].forEach(z => {
    const wL = new THREE.Mesh(wheelGeo, wheelMat);
    wL.position.set(-0.5, 0.24, z);
    const wR = new THREE.Mesh(wheelGeo, wheelMat);
    wR.position.set(0.5, 0.24, z);
    group.add(wL, wR);
  });

  return group;
}

function initConfigurator3D() {
  const container = document.getElementById('configurator-3d-viewport');
  if (!container || cfgRenderer) return;

  cfgScene = new THREE.Scene();
  cfgScene.background = new THREE.Color(0xF1F6FC);

  cfgCamera = new THREE.PerspectiveCamera(38, container.clientWidth / container.clientHeight, 0.1, 50);
  cfgCamera.position.set(3.4, 2.3, 3.6);
  cfgCamera.lookAt(0, 0.8, 0);

  cfgRenderer = new THREE.WebGLRenderer({ antialias: true });
  cfgRenderer.setSize(container.clientWidth, container.clientHeight);
  cfgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.insertBefore(cfgRenderer.domElement, container.firstChild);

  cfgScene.add(new THREE.HemisphereLight(0xFFFFFF, 0xCBD5E1, 1.0));
  const dLight = new THREE.DirectionalLight(0xFFFFFF, 0.8);
  dLight.position.set(5, 8, 5);
  cfgScene.add(dLight);

  const baseDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.3, 0.08, 48),
    new THREE.MeshStandardMaterial({ color: 0xDCE7F5 })
  );
  baseDisc.position.y = -0.04;
  cfgScene.add(baseDisc);

  cfgTruckGroup = createConfiguratorTruck();
  cfgTruckGroup.rotation.y = Math.PI / 5;
  cfgScene.add(cfgTruckGroup);

  const trackBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x005BBB })
  );
  trackBeacon.position.set(0, 1.55, 0.85);
  cfgTruckGroup.add(trackBeacon);
  cfgLayers.track = trackBeacon;

  const ecmBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.4, 0.6),
    new THREE.MeshBasicMaterial({ color: 0x9EB28F, wireframe: true })
  );
  ecmBox.position.set(0, 0.72, 1.48);
  ecmBox.visible = false;
  cfgTruckGroup.add(ecmBox);
  cfgLayers.telematics = ecmBox;

  const satGroup = new THREE.Group();
  const satDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.25, 0.14, 20),
    new THREE.MeshStandardMaterial({ color: 0x002F5F })
  );
  satDome.position.set(0, 1.85, -0.2);
  const satWave = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.36, 32),
    new THREE.MeshBasicMaterial({ color: 0x2252E8, side: THREE.DoubleSide })
  );
  satWave.rotation.x = -Math.PI / 2;
  satWave.position.set(0, 1.92, -0.2);
  satGroup.add(satDome, satWave);
  satGroup.visible = false;
  cfgTruckGroup.add(satGroup);
  cfgLayers.hibrido = satGroup;

  const camCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 1.6, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x2252E8, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  );
  camCone.rotation.x = Math.PI / 2;
  camCone.position.set(0, 1.1, 2.15);
  camCone.visible = false;
  cfgTruckGroup.add(camCone);
  cfgLayers.maxcam = camCone;

  const backupGroup = new THREE.Group();
  const rearSensor = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.1, 0.15),
    new THREE.MeshBasicMaterial({ color: 0xF5A524, wireframe: true })
  );
  rearSensor.position.set(0, 1.08, -1.96);
  backupGroup.add(rearSensor);
  backupGroup.visible = false;
  cfgTruckGroup.add(backupGroup);
  cfgLayers.backup = backupGroup;

  window.addEventListener('resize', () => {
    if (!container || !cfgRenderer || container.clientWidth === 0) return;
    cfgCamera.aspect = container.clientWidth / container.clientHeight;
    cfgCamera.updateProjectionMatrix();
    cfgRenderer.setSize(container.clientWidth, container.clientHeight);
  });

  animateCfg();
}

const cfgClock = new THREE.Clock();
function animateCfg() {
  requestAnimationFrame(animateCfg);
  if (!cfgRenderer || !cfgScene || !cfgTruckGroup) return;
  const t = cfgClock.getElapsedTime();
  cfgTruckGroup.rotation.y += 0.008;
  if (cfgLayers.hibrido) {
    cfgLayers.hibrido.children[1].scale.setScalar(1 + Math.sin(t * 4) * 0.15);
  }
  cfgRenderer.render(cfgScene, cfgCamera);
}

window.switchSolutionTab = function (tabName, btn) {
  document.querySelectorAll('.sub-tab').forEach(t => t.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const cotEl = document.getElementById('sol-tab-cotizador');
  const comEl = document.getElementById('sol-tab-comercial');
  if (cotEl) cotEl.style.display = tabName === 'cotizador' ? 'grid' : 'none';
  if (comEl) comEl.style.display = tabName === 'comercial' ? 'block' : 'none';
};

window.toggleProduct = function (card) {
  card.classList.toggle('selected');
  card.querySelector('input[type="checkbox"]').checked = card.classList.contains('selected');
  recalculateSecurityMeters();
};

function recalculateSecurityMeters() {
  let sec = 0, road = 0, save = 0;
  const names = [];
  const activeKeys = new Set();

  document.querySelectorAll('.product-toggle-card.selected').forEach(card => {
    sec += parseInt(card.dataset.sec || 0);
    road += parseInt(card.dataset.road || 0);
    save += parseInt(card.dataset.save || 0);
    names.push(card.querySelector('strong').textContent);
    activeKeys.add(card.dataset.prod);
  });

  Object.keys(cfgLayers).forEach(key => {
    if (cfgLayers[key]) cfgLayers[key].visible = activeKeys.has(key);
  });

  sec = Math.min(100, sec); road = Math.min(100, road); save = Math.min(100, save);
  document.getElementById('val-sec').textContent = sec + '%';
  document.getElementById('bar-sec').style.width = sec + '%';
  document.getElementById('val-road').textContent = road + '%';
  document.getElementById('bar-road').style.width = road + '%';
  document.getElementById('val-save').textContent = save + '%';
  document.getElementById('bar-save').style.width = save + '%';

  const summary = names.length ? names.join(' + ') : 'Ninguna capa seleccionada';
  document.getElementById('truck-3d-layers').innerHTML = `<strong>Equipamiento activo:</strong> ${summary}`;
  document.getElementById('sales-summary-box').innerHTML = `<strong>Configuración preseleccionada (${sec}% Blindaje):</strong> ${summary}`;
}

window.sendConfigToSales = function () {
  const tabs = document.querySelectorAll('.sub-tab');
  window.switchSolutionTab('comercial', tabs[1] || tabs[0]);
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.addEventListener('DOMContentLoaded', () => {
  initConfigurator3D();

  const params = new URLSearchParams(window.location.search);
  const highlightProduct = params.get('producto');
  if (highlightProduct) {
    const card = document.querySelector(`.product-toggle-card[data-prod="${highlightProduct}"]`);
    if (card && !card.classList.contains('selected')) {
      window.toggleProduct(card);
    }
    if (card) {
      card.style.outline = '2px solid #F5A524';
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
});
