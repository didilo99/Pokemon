import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

const CONTAINER_ID = "modalSprite3dContainer";

let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let currentModel = null;
let mixer = null;
let animFrameId = null;
let currentLoadToken = 0;
const clock = new THREE.Clock();

const gltfLoader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/");
gltfLoader.setDRACOLoader(dracoLoader);

function initScene() {
  const container = document.getElementById(CONTAINER_ID);
  if (!container || renderer) return Boolean(renderer);

  const width = container.clientWidth || 300;
  const height = container.clientHeight || 300;

  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
  camera.position.set(0, 0.6, 3.2);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  // Lighting
  const ambient = new THREE.AmbientLight(0xffffff, 1.4);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
  keyLight.position.set(3, 5, 4);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.8);
  fillLight.position.set(-4, 2, -3);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffffff, 0.7);
  rimLight.position.set(0, -3, -4);
  scene.add(rimLight);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 1.4;
  controls.maxDistance = 6.5;
  controls.target.set(0, 0, 0);

  const animate = () => {
    animFrameId = requestAnimationFrame(animate);
    const delta = clock.getDelta();
    if (mixer) mixer.update(delta);
    controls.update();
    renderer.render(scene, camera);
  };
  animate();

  return true;
}

function disposeCurrentModel() {
  if (mixer) {
    mixer.stopAllAction();
    mixer = null;
  }
  if (!currentModel || !scene) return;
  scene.remove(currentModel);
  currentModel.traverse((child) => {
    if (child.isMesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (!m) return;
        m.map?.dispose();
        m.dispose();
      });
    }
  });
  currentModel = null;
}

function fitModelToView(model) {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = 1.85 / maxDim;
  model.scale.setScalar(scale);

  // Re-center after scaling
  box.setFromObject(model);
  box.getCenter(center);
  model.position.sub(center);

  // Reset camera to front view
  camera.position.set(0, 0.35, 3.2);
  controls.target.set(0, 0, 0);
  controls.update();
}

window.Pokemon3DViewer = {
  load(url, onLoaded, onError) {
    if (!initScene()) {
      onError?.(new Error("3D container not found"));
      return;
    }
    const token = ++currentLoadToken;
    disposeCurrentModel();

    gltfLoader.load(
      url,
      (gltf) => {
        if (token !== currentLoadToken) return;
        currentModel = gltf.scene;
        fitModelToView(currentModel);
        scene.add(currentModel);
        onLoaded?.();
      },
      undefined,
      (err) => {
        if (token !== currentLoadToken) return;
        onError?.(err);
      }
    );
  },

  clear() {
    currentLoadToken++;
    disposeCurrentModel();
  },

  resize() {
    const container = document.getElementById(CONTAINER_ID);
    if (!container || !renderer || !camera) return;
    const width = container.clientWidth || 300;
    const height = container.clientHeight || 300;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  },
};
