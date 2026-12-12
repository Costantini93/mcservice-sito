// La finestra da tetto: UN SOLO modello, costruito via codice in quattro strati.
// Sistema di riferimento: la finestra giace nel piano XY, il vetro guarda verso +Z (esterno).
// I quattro strati si spostano solo lungo Z. A esplosione 0 combaciano esattamente.
//
// Quote in metri, prima della correzione di proporzione PROPORTION_X:
//   telaio legno   z [-0.090, 0.000]   anello 0.70 x 0.92, luce 0.56 x 0.78
//   battente legno z [ 0.000, 0.050]   anello 0.66 x 0.88, luce 0.54 x 0.76
//   vetrocamera    z [ 0.050, 0.078]   0.62 x 0.84
//   alluminio      z [-0.030, 0.098]   flangia esterna, copertura, battente, scossalina
//   tenda          z [-0.050,-0.015]   dentro la luce del telaio

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { colors } from '../config.js';

export const LAYER_ORDER = ['cladding', 'glass', 'wood', 'blind']; // da fuori a dentro
// Larghezza relativa misurata su finestra-montata.jpg (adattamento dei punti chiave)
export const PROPORTION_X = 0.94;
// Spazio libero, uguale, tra uno strato e il successivo nella vista esplosa (metri)
export const EXPLODE_GAP = 0.16;

const WOOD_DEPTH = 0.09;

// ---------- helper geometrici ----------

// Anello rettangolare smussato: [ow x oh] fuori, [iw x ih] luce, z [z0, z0+depth]
function ringGeometry(ow, oh, iw, ih, depth, bevel = 0.003) {
  const b = Math.min(bevel, depth / 3, (ow - iw) / 8, (oh - ih) / 8);
  const s = new THREE.Shape();
  const ox = ow / 2 - b, oy = oh / 2 - b;
  s.moveTo(-ox, -oy); s.lineTo(ox, -oy); s.lineTo(ox, oy); s.lineTo(-ox, oy); s.lineTo(-ox, -oy);
  const h = new THREE.Path();
  const ix = iw / 2 + b, iy = ih / 2 + b;
  h.moveTo(-ix, -iy); h.lineTo(-ix, iy); h.lineTo(ix, iy); h.lineTo(ix, -iy); h.lineTo(-ix, -iy);
  s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: depth - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 1,
  });
  g.translate(0, 0, b);
  return g;
}

function ring(ow, oh, iw, ih, z0, depth, mat, bevel) {
  const m = new THREE.Mesh(ringGeometry(ow, oh, iw, ih, depth, bevel), mat);
  m.position.z = z0;
  return shadowed(m);
}

// Parallelepipedo smussato: centro (x,y), z [z0, z0+d]
function box(w, h, d, x, y, z0, mat, radius = 0.003) {
  const r = Math.min(radius, w / 2.2, h / 2.2, d / 2.2);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat);
  m.position.set(x, y, z0 + d / 2);
  return shadowed(m);
}

// Membratura in legno: UV in metri, con la venatura sempre lungo l'asse lungo del pezzo
let woodSeed = 1;
function woodBox(w, h, d, x, y, z0, mat, radius = 0.003) {
  const m = box(w, h, d, x, y, z0, mat, radius);
  const g = m.geometry;
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  const long = w >= h ? 0 : 1; // 0 = x, 1 = y
  const offU = (woodSeed * 0.37) % 1, offV = (woodSeed * 0.61) % 1;
  woodSeed++;
  const p = [0, 0, 0], n = [0, 0, 0];
  for (let i = 0; i < pos.count; i++) {
    p[0] = pos.getX(i); p[1] = pos.getY(i); p[2] = pos.getZ(i);
    n[0] = Math.abs(nor.getX(i)); n[1] = Math.abs(nor.getY(i)); n[2] = Math.abs(nor.getZ(i));
    const a = n[0] > n[1] && n[0] > n[2] ? 0 : n[1] > n[2] ? 1 : 2; // asse della normale
    const others = [0, 1, 2].filter((k) => k !== a);
    const along = others.includes(long) ? long : others[0];
    const across = others.find((k) => k !== along);
    uv.setXY(i, p[along] / 0.8 + offU, p[across] / 0.2 + offV);
  }
  uv.needsUpdate = true;
  return m;
}

function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }

// ---------- materiali ----------

// Rumore a valori, deterministico
function makeNoise(seed) {
  const N = 256, t = new Float32Array(N * N);
  let s = seed;
  for (let i = 0; i < t.length; i++) { s = (s * 16807) % 2147483647; t[i] = s / 2147483647; }
  const at = (x, y) => t[((y & 255) << 8) | (x & 255)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

// Pino chiaro: anelli di crescita allungati, morbidi, poco contrastati. Venatura lungo U.
function pineTexture() {
  const W = 1024, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const n1 = makeNoise(11), n2 = makeNoise(29), n3 = makeNoise(53);
  const base = [228, 194, 146], late = [170, 118, 64]; // pino caldo, anelli ambrati
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const warp = 26 * n1(x * 0.004, y * 0.012) + 9 * n2(x * 0.012, y * 0.03);
      const t = (y + warp) / (20 + 10 * n3(x * 0.002, y * 0.004));
      const ring = t - Math.floor(t);
      const lw = Math.pow(Math.max(0, Math.sin(ring * Math.PI)), 5) * 0.75; // banda di legno tardivo
      const streak = (n2(x * 0.02, y * 0.9) - 0.5) * 0.18; // fibre sottili
      const k = Math.min(1, Math.max(0, lw + streak + 0.04 * (n1(x * 0.05, y * 0.05) - 0.5)));
      const o = (y * W + x) * 4;
      img.data[o] = base[0] + (late[0] - base[0]) * k;
      img.data[o + 1] = base[1] + (late[1] - base[1]) * k;
      img.data[o + 2] = base[2] + (late[2] - base[2]) * k;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function makeMaterials() {
  const metal = (color, rough) => new THREE.MeshStandardMaterial({
    color, metalness: 0.55, roughness: rough, envMapIntensity: 1.2,
  });
  return {
    cladding: metal(colors.aluminium, 0.38),
    claddingDark: new THREE.MeshStandardMaterial({ color: '#25292b', metalness: 0.5, roughness: 0.6 }),
    // Vetro: trasmissione fisica (rifrazione del fondo) + riflessi dell'environment map
    glass: new THREE.MeshPhysicalMaterial({
      color: '#ffffff', metalness: 0, roughness: 0.02, transmission: 1, thickness: 0.004, ior: 1.52,
      specularIntensity: 1, envMapIntensity: 2, attenuationColor: '#e4efe9', attenuationDistance: 0.6,
    }),
    spacer: metal('#6a6f73', 0.35),
    wood: new THREE.MeshStandardMaterial({
      color: colors.wood, map: pineTexture(), roughness: 0.6, metalness: 0, envMapIntensity: 0.6,
    }),
    blindAlu: metal(colors.blind, 0.45),
    fabric: new THREE.MeshStandardMaterial({ color: colors.blind, metalness: 0, roughness: 0.92, side: THREE.DoubleSide }),
  };
}

// ---------- costruzione ----------

export function createWindow() {
  const M = makeMaterials();
  const root = new THREE.Group(); // posa e posizione
  root.name = 'finestra';
  const body = new THREE.Group(); // proporzioni
  body.scale.x = PROPORTION_X;
  root.add(body);

  const layers = {};
  for (const name of LAYER_ORDER) {
    const g = new THREE.Group();
    g.name = name;
    // parte fissa (telaio) e parte del battente, che ruoterà attorno al perno centrale
    const fixed = new THREE.Group();
    const sash = new THREE.Group();
    g.add(fixed, sash);
    g.userData = { fixed, sash };
    layers[name] = g;
    body.add(g);
  }

  // 3. TELAIO IN LEGNO DI PINO
  {
    const f = layers.wood.userData.fixed;
    const W = 0.70, H = 0.92, bw = 0.07, d = WOOD_DEPTH, z0 = -WOOD_DEPTH;
    f.add(woodBox(bw, H, d, -(W - bw) / 2, 0, z0, M.wood));
    f.add(woodBox(bw, H, d, (W - bw) / 2, 0, z0, M.wood));
    f.add(woodBox(W - 2 * bw + 0.002, bw, d, 0, (H - bw) / 2, z0, M.wood, 0.002));
    f.add(woodBox(W - 2 * bw + 0.002, bw, d, 0, -(H - bw) / 2, z0, M.wood, 0.002));
    // battente in legno (si vede attraverso il vetro)
    const s = layers.wood.userData.sash;
    const sw = 0.66, sh = 0.88, sb = 0.06, sd = 0.05;
    s.add(woodBox(sb, sh, sd, -(sw - sb) / 2, 0, 0, M.wood));
    s.add(woodBox(sb, sh, sd, (sw - sb) / 2, 0, 0, M.wood));
    s.add(woodBox(sw - 2 * sb + 0.002, sb, sd, 0, (sh - sb) / 2, 0, M.wood, 0.002));
    s.add(woodBox(sw - 2 * sb + 0.002, sb, sd, 0, -(sh - sb) / 2, 0, M.wood, 0.002));
  }

  // 2. VETROCAMERA: due lastre + distanziale
  {
    const s = layers.glass.userData.sash;
    const W = 0.62, H = 0.84, t = 0.005;
    const outer = box(W, H, t, 0, 0, 0.073, M.glass, 0.0015);
    const inner = box(W, H, t, 0, 0, 0.050, M.glass, 0.0015);
    outer.castShadow = inner.castShadow = false;
    s.add(outer, inner);
    s.add(ring(W - 0.002, H - 0.002, W - 0.03, H - 0.03, 0.055, 0.018, M.spacer, 0.001));
  }

  // 1. PROFILO ESTERNO IN ALLUMINIO ANTRACITE
  {
    const f = layers.cladding.userData.fixed;
    f.add(ring(0.75, 0.97, 0.70, 0.92, -0.03, 0.09, M.cladding, 0.004)); // flangia perimetrale
    f.add(ring(0.70, 0.92, 0.665, 0.885, 0.035, 0.012, M.cladding, 0.002)); // copertura piana
    f.add(box(0.79, 0.045, 0.10, 0, 0.495, -0.035, M.cladding, 0.005)); // cappello superiore
    // scossalina inferiore: piatto largo a filo del telaio, leggermente inclinato
    const apron = box(0.79, 0.04, 0.008, 0, 0, 0, M.cladding, 0.002);
    apron.position.set(0, -0.5, -0.026);
    apron.rotation.x = -0.15;
    f.add(apron);
    // battente: cornice che avvolge il bordo del vetro e lo copre dall'alto
    const s = layers.cladding.userData.sash;
    s.add(ring(0.68, 0.90, 0.622, 0.842, 0.05, 0.028, M.cladding, 0.002));
    s.add(ring(0.68, 0.90, 0.56, 0.78, 0.078, 0.02, M.cladding, 0.004));
  }

  // 4. TENDA OSCURANTE, nella luce del telaio, sul lato interno del vetro
  const blind = { level: 0 };
  {
    const f = layers.blind.userData.fixed;
    const z0 = -0.05, top = 0.39, bottom = -0.39, half = 0.28;
    f.add(box(0.556, 0.04, 0.035, 0, top - 0.02, z0, M.blindAlu, 0.004)); // cassonetto
    for (const sx of [-1, 1]) {
      f.add(box(0.012, top - 0.04 - bottom, 0.022, sx * (half - 0.007), (top - 0.04 + bottom) / 2, z0 + 0.006, M.blindAlu, 0.002));
    }
    const clothTop = top - 0.04, clothMax = clothTop - bottom - 0.012;
    const cloth = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(0.53, 1), M.fabric));
    cloth.geometry.translate(0, -0.5, 0);
    cloth.position.set(0, clothTop, z0 + 0.017);
    const bar = box(0.53, 0.012, 0.012, 0, 0, z0 + 0.011, M.blindAlu, 0.003);
    f.add(cloth, bar);
    blind.apply = (lv) => {
      blind.level = lv;
      const h = Math.max(0.001, lv * clothMax);
      cloth.scale.y = h;
      cloth.visible = lv > 0.002;
      bar.position.y = clothTop - h - 0.006;
    };
    blind.apply(1); // per misurare l'ingombro completo
  }

  // ---------- esploso: spazi uguali, nessuna sovrapposizione ----------
  // Misura l'ingombro in Z di ogni strato (chiuso) e calcola gli spostamenti in modo che
  // tra la faccia interna di uno strato e la faccia esterna del successivo ci sia sempre EXPLODE_GAP.
  const explodeOffset = {};
  {
    root.updateMatrixWorld(true);
    const ext = {};
    for (const n of LAYER_ORDER) {
      const b = new THREE.Box3().setFromObject(layers[n]);
      ext[n] = { min: b.min.z, max: b.max.z };
    }
    explodeOffset.wood = 0;
    explodeOffset.glass = ext.wood.max + EXPLODE_GAP - ext.glass.min;
    explodeOffset.cladding = ext.glass.max + explodeOffset.glass + EXPLODE_GAP - ext.cladding.min;
    explodeOffset.blind = ext.wood.min - EXPLODE_GAP - ext.blind.max;
    // ricentra il pacchetto esploso sul centro della finestra chiusa
    const lo = ext.blind.min + explodeOffset.blind, hi = ext.cladding.max + explodeOffset.cladding;
    const shift = (lo + hi) / 2 - (ext.wood.min + ext.cladding.max) / 2;
    for (const n of LAYER_ORDER) explodeOffset[n] -= shift;
    blind.apply(0);
  }

  // ---------- strati non attivi: solidi e leggermente desaturati ----------
  // Niente trasparenza e niente schiarimento: il colore perde solo parte della saturazione,
  // così il legno resta legno. Ogni materiale appartiene a un solo strato.
  const layerDim = {};
  for (const n of LAYER_ORDER) {
    const u = { value: 0 };
    layerDim[n] = u;
    const set = new Set();
    layers[n].traverse((o) => { if (o.material) set.add(o.material); });
    for (const m of set) {
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uDesat = u;
        shader.fragmentShader = shader.fragmentShader
          .replace('void main() {', 'uniform float uDesat;\nvoid main() {')
          .replace('#include <map_fragment>', `#include <map_fragment>
            float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum), 0.4 * uDesat);`);
      };
      m.customProgramCacheKey = () => 'desat';
      m.needsUpdate = true;
    }
  }
  function setLayerDim(name, d) { layerDim[name].value = d; }

  // ---------- API ----------
  const state = { explode: { cladding: 0, glass: 0, wood: 0, blind: 0 } };
  function setLayerExplode(name, t) {
    state.explode[name] = t;
    layers[name].position.z = explodeOffset[name] * t;
  }

  return {
    root,
    body,
    layers,
    materials: M,
    explodeOffset,
    setLayerExplode,
    setLayerDim,
    setExplode(t) { for (const n of LAYER_ORDER) setLayerExplode(n, t); },
    setBlind: (lv) => blind.apply(lv),
    get blindLevel() { return blind.level; },
  };
}
