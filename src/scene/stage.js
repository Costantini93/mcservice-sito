// Renderer, luci da studio, environment map, fondo e ombra morbida.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

// Fondo da studio con la stessa sfumatura della foto di riferimento
// (misurata: angoli alti #b2aea3, centro #cec9c3, basso #e4e1da)
export function studioBackground() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const lin = ctx.createLinearGradient(0, 0, 0, 256);
  lin.addColorStop(0, '#c4c0b7');
  lin.addColorStop(0.5, '#d0ccc6');
  lin.addColorStop(1, '#e5e2dc');
  ctx.fillStyle = lin;
  ctx.fillRect(0, 0, 256, 256);
  const rad = ctx.createRadialGradient(128, 150, 40, 128, 150, 230);
  rad.addColorStop(0, 'rgba(255,255,255,0.10)');
  rad.addColorStop(1, 'rgba(90,85,75,0.16)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// lightShadows: ombra più leggera (telefono): mappa a metà lato, con la stessa morbidezza
export function createStage(canvas, { fov = 30, shadow = true, background = null, pixelRatioMax = 1.5, lightShadows = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioMax));
  // il controllo degli errori obbliga ad aspettare la compilazione di ogni shader: serve solo mentre si sviluppa
  renderer.debug.checkShaderErrors = !!import.meta.env?.DEV;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = shadow;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  // Lo sfondo va dentro la scena: così il vetro (transmission) lo rifrange davvero
  if (background) scene.background = background;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 50);
  camera.position.set(0, 0, 3.2);

  // Luce principale morbida, dall'alto e leggermente da dietro, come nella foto
  const hemi = new THREE.HemisphereLight(0xffffff, 0xcfc8bc, 0.55);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff6ea, 1.5);
  key.position.set(1.3, 6, -0.4);
  key.castShadow = shadow;
  key.shadow.mapSize.setScalar(lightShadows ? 256 : 512);
  key.shadow.camera.left = key.shadow.camera.bottom = -0.9;
  key.shadow.camera.right = key.shadow.camera.top = 0.9;
  key.shadow.camera.near = 3; key.shadow.camera.far = 9;
  key.shadow.radius = lightShadows ? 11 : 22; key.shadow.blurSamples = lightShadows ? 8 : 25; key.shadow.bias = -0.0004;
  scene.add(key);
  // luce di schiarita frontale, senza ombra
  const fill = new THREE.DirectionalLight(0xffffff, 0.45);
  fill.position.set(-2, 1, 3);
  scene.add(fill);
  // controluce (spenta di giorno): di notte disegna il bordo del profilo scuro sul cielo blu
  const rim = new THREE.DirectionalLight(0xcfe0ff, 0);
  rim.position.set(-1.5, 2.5, -4);
  scene.add(rim);

  // piano invisibile che riceve solo l'ombra
  const ground = new THREE.Mesh(new THREE.CircleGeometry(0.85, 48), new THREE.ShadowMaterial({ opacity: 0.17 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.56;
  ground.receiveShadow = true;
  ground.visible = shadow;
  scene.add(ground);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();

  return { renderer, scene, camera, key, fill, hemi, rim, ground, resize, render: () => renderer.render(scene, camera) };
}

// Compila gli shader prima del primo disegno, senza fermare la pagina (compileAsync).
// Due attenzioni, altrimenti three.js li ricompila al primo disegno:
// - il numero di piani di taglio si legge dall'ultimo disegno fatto: se ne fa uno finto, minuscolo,
//   prima di ciascun gruppo (con e senza taglio);
// - la trasmissione del vetro ridisegna gli oggetti opachi in un buffer a parte, con shader diversi.
export async function compileScene({ renderer, scene, camera }) {
  const meshes = [];
  scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const planesOf = (o) => (Array.isArray(o.material) ? o.material[0] : o.material).clippingPlanes?.length ?? 0;
  const opaque = (o) => !o.material.transparent && !(o.material.transmission > 0);
  const geometry = new THREE.PlaneGeometry(1e-3, 1e-3);
  const buffer = new THREE.WebGLRenderTarget(1, 1);
  try {
    for (const planes of [0, 1]) {
      const material = new THREE.MeshBasicMaterial({ clippingPlanes: planes ? [new THREE.Plane(new THREE.Vector3(0, 0, 1), 1e6)] : null });
      const dummy = new THREE.Mesh(geometry, material);
      dummy.frustumCulled = false;
      const list = meshes.filter((o) => planesOf(o) === planes);
      const group = (items) => ({ traverse: (f) => items.forEach(f), traverseVisible: () => {} });
      for (const [target, items] of [[buffer, list.filter(opaque)], [null, list]]) {
        renderer.setRenderTarget(null);
        renderer.render(dummy, camera);
        renderer.setRenderTarget(target);
        await renderer.compileAsync(group(items), camera, scene);
      }
      material.dispose();
    }
  } finally {
    renderer.setRenderTarget(null);
    buffer.dispose();
    geometry.dispose();
  }
}
