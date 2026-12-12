// Luci della finestra 3D legate al cielo degli strati, e riflesso di sole sul vetro.
// Il cielo va da 0 a 4: 0 = fondo chiaro (tetto e avvicinamento), 1 = coperto con pioggia,
// 2 = si apre il sole, 3 = tardo pomeriggio, 4 = notte. I valori intermedi sfumano tra due fasi.
import * as THREE from 'three';

// Per ogni fase: luce principale (colore, intensità, posizione), schiarita, emisferica, riflessi
// dell'ambiente e controluce.
const PRESETS = [
  { key: ['#fff6ea', 1.5, [1.3, 6, -0.4]], fill: 0.45, hemi: ['#ffffff', '#cfc8bc', 0.55], env: 0.9, rim: 0 }, // studio
  { key: ['#e2e8ee', 0.7, [0.3, 6, 1.5]], fill: 0.5, hemi: ['#d4dbe1', '#7f8487', 0.95], env: 0.75, rim: 0 }, // coperto: luce piatta e fredda
  { key: ['#fff3d6', 2.3, [2.2, 4.5, 2.5]], fill: 0.35, hemi: ['#cfe3f5', '#b9ad98', 0.6], env: 1.0, rim: 0.2 }, // sole
  { key: ['#ffad66', 2.2, [4.5, 1.1, 2.2]], fill: 0.22, hemi: ['#f6c996', '#7b6a5a', 0.45], env: 0.65, rim: 0.35 }, // tardo pomeriggio: bassa e calda
  // notte: luna fredda che illumina il fronte (l'alluminio resta grigio-azzurro, non nero) + controluce
  { key: ['#a9bcff', 1.35, [-1.2, 3.5, 3.5]], fill: 0.3, hemi: ['#5c78b8', '#141b2e', 0.85], env: 0.7, rim: 2.6 },
];
const tmpA = new THREE.Color(), tmpB = new THREE.Color();
const mixColor = (out, a, b, t) => out.copy(tmpA.set(a)).lerp(tmpB.set(b), t);

export function createSkyLights(stage) {
  const pos = new THREE.Vector3(), pa = new THREE.Vector3(), pb = new THREE.Vector3();
  return {
    apply(sky) {
      const v = THREE.MathUtils.clamp(sky, 0, 4);
      const i = Math.min(3, Math.floor(v)), t = THREE.MathUtils.smoothstep(v - i, 0, 1);
      const A = PRESETS[i], B = PRESETS[i + 1];
      mixColor(stage.key.color, A.key[0], B.key[0], t);
      stage.key.intensity = THREE.MathUtils.lerp(A.key[1], B.key[1], t);
      pos.copy(pa.set(...A.key[2])).lerp(pb.set(...B.key[2]), t);
      stage.key.position.copy(pos);
      stage.fill.intensity = THREE.MathUtils.lerp(A.fill, B.fill, t);
      mixColor(stage.hemi.color, A.hemi[0], B.hemi[0], t);
      mixColor(stage.hemi.groundColor, A.hemi[1], B.hemi[1], t);
      stage.hemi.intensity = THREE.MathUtils.lerp(A.hemi[2], B.hemi[2], t);
      stage.scene.environmentIntensity = THREE.MathUtils.lerp(A.env, B.env, t);
      stage.rim.intensity = THREE.MathUtils.lerp(A.rim, B.rim, t);
    },
  };
}

// Riflesso di sole: una banda luminosa che attraversa la lastra esterna del vetro.
// È un velo additivo appoggiato sul vetro (si sposta con lo strato del vetro nell'esploso).
export function createGlint(win) {
  const uniforms = { uPos: { value: -0.5 }, uAmount: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform float uPos, uAmount; varying vec2 vUv;
      void main() {
        float d = (vUv.x * 0.8 + vUv.y) / 1.8 - uPos;          // diagonale
        float band = exp(-d * d / 0.008) + 0.35 * exp(-(d + 0.09) * (d + 0.09) / 0.0015); // banda + riflesso secondario
        float edge = smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x) * smoothstep(0.0, 0.03, vUv.y) * smoothstep(1.0, 0.97, vUv.y);
        gl_FragColor = vec4(vec3(1.0, 0.96, 0.85) * band * edge * uAmount, 1.0);
      }`,
  });
  // Un velo per ciascuna faccia della vetrocamera: secondo la posa la camera vede il vetro da fuori
  // o da dentro, e si vede quello rivolto verso di lei (l'altro è una faccia posteriore, scartata).
  const geo = new THREE.PlaneGeometry(0.62, 0.84);
  const outer = new THREE.Mesh(geo, mat);
  outer.position.z = 0.0795; // appena fuori dalla lastra esterna (da 0.073 a 0.078)
  const inner = new THREE.Mesh(geo, mat);
  inner.position.z = 0.0485; // appena dentro la lastra interna (da 0.050 a 0.055), rivolto all'interno
  inner.rotation.y = Math.PI;
  inner.scale.x = -1; // la banda scorre nello stesso verso su entrambe le facce
  for (const m of [outer, inner]) { m.renderOrder = 5; win.layers.glass.userData.sash.add(m); }
  return {
    set(pos, amount) {
      uniforms.uPos.value = pos; uniforms.uAmount.value = amount;
      outer.visible = inner.visible = amount > 0.001;
    },
  };
}
