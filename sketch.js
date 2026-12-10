// ============================================================================ //
// sketch.js - p5.js 主控程式與 Three.js 透視攝影機、柔和陰影、滑鼠互動控制      //
// ============================================================================ //

/* global THREE, noCanvas, windowWidth, windowHeight, millis, map, mouseButton, LEFT, mouseX, mouseY, constrain, buildScene, updateScene, isQuizModalOpen, isSetupModalOpen */
/* eslint-disable no-undef */

let scene;
let camera;
let renderer;

let viewSize = 36;
let camYaw = Math.PI / 4;
let camPitch = Math.PI / 4;
let isDragging = false;
let prevMouseX = 0;
let prevMouseY = 0;

function setup() {
  noCanvas();

  const w = typeof windowWidth === 'number' && windowWidth > 0 ? windowWidth : window.innerWidth;
  const h = typeof windowHeight === 'number' && windowHeight > 0 ? windowHeight : window.innerHeight;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xffb482, 0.0065);

  camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 500);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  document.body.appendChild(renderer.domElement);

  const ambientLight = new THREE.HemisphereLight(0xffd6a5, 0x7ec8e3, 0.72);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xffb703, 1.35);
  sunLight.position.set(-35, 38, -28);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 120;
  const shadowBound = 32;
  sunLight.shadow.camera.left = -shadowBound;
  sunLight.shadow.camera.right = shadowBound;
  sunLight.shadow.camera.top = shadowBound;
  sunLight.shadow.camera.bottom = -shadowBound;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.radius = 3.5;
  scene.add(sunLight);

  if (typeof buildScene === 'function') {
    buildScene(scene);
  }

  updateCameraPosition();
}

function updateCameraPosition() {
  if (!camera) return;
  const camX = viewSize * Math.cos(camPitch) * Math.sin(camYaw);
  const camY = viewSize * Math.sin(camPitch);
  const camZ = viewSize * Math.cos(camPitch) * Math.cos(camYaw);
  camera.position.set(camX, camY, camZ);
  camera.lookAt(0, 0.5, 0);
}

function draw() {
  if (!scene || !camera || !renderer) return;
  const elapsedTime = typeof millis === 'function' ? millis() * 0.001 : performance.now() * 0.001;
  if (typeof updateScene === 'function') {
    updateScene(elapsedTime, camera);
  }
  renderer.render(scene, camera);
}

function mouseMoved() {
  if (!camera) return;
  if ((typeof isQuizModalOpen !== 'undefined' && isQuizModalOpen) ||
      (typeof isSetupModalOpen !== 'undefined' && isSetupModalOpen)) return;
  const h = typeof windowHeight === 'number' && windowHeight > 0 ? windowHeight : window.innerHeight;
  const targetFov = map(mouseY, 0, h, 50, 20, true);
  camera.fov = targetFov;
  camera.updateProjectionMatrix();
}

function mousePressed(event) {
  if (event && event.target && /** @type {HTMLElement} */ (event.target).tagName !== 'CANVAS') return;
  if (mouseButton === LEFT) {
    isDragging = true;
    prevMouseX = mouseX;
    prevMouseY = mouseY;
  }
}

function mouseDragged() {
  if (isDragging && mouseButton === LEFT) {
    const deltaX = mouseX - prevMouseX;
    const deltaY = mouseY - prevMouseY;
    camYaw -= deltaX * 0.008;
    camPitch = constrain(camPitch + deltaY * 0.006, 0.18, Math.PI / 2.2);
    prevMouseX = mouseX;
    prevMouseY = mouseY;
    updateCameraPosition();
  }
}

function mouseReleased() {
  isDragging = false;
}

function mouseWheel(event) {
  if ((typeof isQuizModalOpen !== 'undefined' && isQuizModalOpen) ||
      (typeof isSetupModalOpen !== 'undefined' && isSetupModalOpen)) return;
  viewSize += event.delta * 0.025;
  viewSize = constrain(viewSize, 14, 75);
  updateCameraPosition();
  return false;
}

function windowResized() {
  if (!camera || !renderer) return;
  const w = typeof windowWidth === 'number' && windowWidth > 0 ? windowWidth : window.innerWidth;
  const h = typeof windowHeight === 'number' && windowHeight > 0 ? windowHeight : window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}