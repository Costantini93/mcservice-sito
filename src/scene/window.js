// La finestra da tetto: modello fotorealistico caricato da public/models/finestra_bilico.glb
// (sorgente Blender in modello-3d/), smistato nei quattro strati del viaggio di scroll.
// Sistema di riferimento: la finestra giace nel piano XY, il vetro guarda verso +Z (esterno).
// Gli strati si spostano solo lungo Z. A esplosione 0 combaciano esattamente.
//
// Quote reali del modello (metri), finestra 0.78 x 0.98:
//   telaio legno   z [-0.056, 0.056]   luce 0.68 x 0.88
//   anta legno     z [-0.024, 0.054]
//   vetrocamera    z [ 0.050, 0.077]   0.654 x 0.854
//   alluminio      z [ 0.012, 0.087]   rivestimento telaio, anta, cappuccio, gocciolatoio
//   raccordo       piano delle scossaline a z 0.009 (va sulla falda, vedi roof.js)
//   tenda          z [-0.088,-0.058]   sul lato interno del telaio (disegnata qui sotto)
//
// Oggetti del GLB (nomi fissati nel file Blender):
//   rivestimento_alluminio, rivestimento_alluminio_anta, raccordo, vetrocamera, guarnizioni,
//   guarnizioni_anta, telaio_legno, anta_legno, ferramenta, ferramenta_telaio, e l'empty "cerniera"
//   (asse di bilico, z 0.016) che porta le parti mobili. Clip: "apertura" e "esplosa" (qui non usate:
//   il viaggio muove gli strati da codice).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { colors } from '../config.js';

export const LAYER_ORDER = ['cladding', 'glass', 'wood', 'blind']; // da fuori a dentro
// Il modello ha già le proporzioni reali (78 x 98): nessuna correzione
export const PROPORTION_X = 1;
// Spazio libero, uguale, tra uno strato e il successivo nella vista esplosa (metri)
export const EXPLODE_GAP = 0.16;
export const MODEL_URL = 'models/finestra_bilico.glb';
// Vetrocamera: faccia esterna della lastra esterna e faccia interna della lastra interna
export const GLASS = { w: 0.654, h: 0.854, zOuter: 0.077, zInner: 0.0502 };
// Luce del telaio in legno (vano verso la stanza) e sua faccia interna
export const FRAME_LIGHT = { w: 0.68, h: 0.88, zBack: -0.056 };
// Asse di bilico (posizione dell'empty "cerniera" nel GLB)
const PIVOT_Z = 0.016;
// Piano delle scossaline (= superficie del tetto): la parte della finestra sotto questo piano è
// dentro la falda e non si vede (vedi clipPlane)
export const ROOF_PLANE_Z = 0.009;

// Strato di ogni oggetto del GLB: "sash" = parti che ruotano con l'anta, "fixed" = telaio
const PARTS = {
  cladding: { fixed: ['rivestimento_alluminio'], sash: ['rivestimento_alluminio_anta'] },
  glass: { fixed: [], sash: ['vetrocamera', 'guarnizioni_anta'] },
  wood: { fixed: ['telaio_legno', 'guarnizioni', 'ferramenta_telaio'], sash: ['anta_legno', 'ferramenta'] },
  blind: { fixed: [], sash: [] },
};
const FLASHING = 'raccordo';

// ---------- caricamento (una volta sola, condiviso da tutte le copie) ----------
let assetPromise = null;
export function loadWindowAsset(url = MODEL_URL) {
  if (!assetPromise) {
    // percorsi relativi alla pagina: il sito funziona anche in una sottocartella (vite base './')
    const draco = new DRACOLoader().setDecoderPath(new URL('draco/', document.baseURI).href);
    const loader = new GLTFLoader().setDRACOLoader(draco);
    assetPromise = loader.loadAsync(new URL(url, document.baseURI).href)
      .finally(() => draco.dispose())
      .catch((e) => { assetPromise = null; throw e; });
  }
  return assetPromise;
}

// ---------- materiali ----------
const GLASS_VEIL = 0.06; // quanto ogni lastra attenua quello che ha dietro
// Ritocchi per la scena del sito (luci e environment map diversi dal render di Blender)
function tuneMaterial(m) {
  const n = m.name || '';
  if (m.transmission > 0) { // vetro: si vede quello che c'è dietro, più i riflessi
    // Niente trasmissione fisica: three.js ridisegnava tutta la scena una seconda volta e riconfigurava
    // i materiali a ogni fotogramma. Su una lastra di 4 mm la rifrazione non si vede: basta velare
    // appena il fondo e sommare i riflessi a piena forza (miscela "premoltiplicata").
    Object.assign(m, {
      transmission: 0, transmissionMap: null, thickness: 0, side: THREE.FrontSide,
      roughness: 0.02, ior: 1.52, specularIntensity: 0.12, envMapIntensity: 2, // riflessi dosati sul vetro di prima
      transparent: true, depthWrite: false, opacity: GLASS_VEIL,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    m.color.set('#000000'); // nessun colore proprio...
    m.emissive.set('#090c0b'); // ...solo la leggera tinta verde-grigia del vetro
    m.map = null;
  } else if (n.startsWith('alu_antracite')) {
    // antracite, non nero: la texture è molto scura e sul cielo il profilo diventava una sagoma
    // piatta. Si schiarisce la tinta; meno metallico, così luci e riflessi disegnano gli spessori
    m.color.setScalar(2.1);
    m.metalness = 0.4; m.roughness *= 0.85; m.envMapIntensity = 1.5;
  } else if (n.startsWith('legno')) {
    m.envMapIntensity = 0.6;
  } else if (n.startsWith('zincato') || n.startsWith('bianco')) {
    m.envMapIntensity = 1.1;
  }
  return m;
}

function blindMaterials() {
  const metal = (color, rough) => new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: rough, envMapIntensity: 1.2 });
  return {
    blindAlu: metal(colors.blind, 0.45),
    fabric: new THREE.MeshStandardMaterial({ color: colors.blind, metalness: 0, roughness: 0.92, side: THREE.DoubleSide }),
  };
}

function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }

// Parallelepipedo smussato: centro (x,y), z [z0, z0+d]
function box(w, h, d, x, y, z0, mat, radius = 0.003) {
  const r = Math.min(radius, w / 2.2, h / 2.2, d / 2.2);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat);
  m.position.set(x, y, z0 + d / 2);
  return shadowed(m);
}

// ---------- costruzione ----------
// gltf: risultato di loadWindowAsset(). Ogni chiamata crea una copia indipendente
// (geometrie e texture condivise, materiali propri: la desaturazione è per strato).
export function createWindow(gltf) {
  if (!gltf) throw new Error('createWindow: modello non caricato (usa loadWindowAsset)');
  const src = gltf.scene.clone(true);
  src.updateMatrixWorld(true);

  const root = new THREE.Group(); // posa e posizione
  root.name = 'finestra';
  const body = new THREE.Group(); // proporzioni
  body.scale.x = PROPORTION_X;
  root.add(body);

  const layers = {};
  for (const name of LAYER_ORDER) {
    const g = new THREE.Group();
    g.name = name;
    const fixed = new THREE.Group();
    const sash = new THREE.Group(); // ruota attorno all'asse di bilico (setOpen)
    sash.position.z = PIVOT_Z;
    g.add(fixed, sash);
    g.userData = { fixed, sash };
    layers[name] = g;
    body.add(g);
  }
  body.updateMatrixWorld(true);

  // smista gli oggetti del GLB negli strati, conservando la loro posizione
  for (const [layer, groups] of Object.entries(PARTS)) {
    for (const kind of ['fixed', 'sash']) {
      // un materiale per strato e per parte: la desaturazione non si propaga, e telaio e anta
      // si tagliano sul piano del tetto in modo indipendente
      const matCache = new Map();
      for (const name of groups[kind]) {
        const o = src.getObjectByName(name);
        if (!o) { console.warn(`finestra: oggetto "${name}" mancante nel GLB`); continue; }
        layers[layer].userData[kind].attach(o);
        o.traverse((m) => {
          if (!m.isMesh) return;
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          const cloned = mats.map((mt) => {
            if (!matCache.has(mt)) matCache.set(mt, tuneMaterial(mt.clone()));
            return matCache.get(mt);
          });
          m.material = Array.isArray(m.material) ? cloned : cloned[0];
          shadowed(m);
          if (layer === 'glass') m.castShadow = false;
        });
      }
    }
  }

  // raccordo (scossaline e grembiule): appartiene alla falda, la usa roof.js
  let flashing = src.getObjectByName(FLASHING);
  if (flashing) {
    flashing.removeFromParent();
    flashing.traverse((m) => {
      if (!m.isMesh) return;
      m.material = tuneMaterial(m.material.clone());
      m.receiveShadow = true;
    });
  } else flashing = null;

  // 4. TENDA OSCURANTE, sul lato interno del telaio, a copertura della luce
  const blind = { level: 0 };
  {
    const M = blindMaterials();
    const f = layers.blind.userData.fixed;
    const z0 = -0.088, top = 0.47, bottom = -0.44, half = 0.35;
    f.add(box(0.70, 0.05, 0.032, 0, top - 0.025, z0, M.blindAlu, 0.004)); // cassonetto
    for (const sx of [-1, 1]) {
      f.add(box(0.014, top - 0.05 - bottom, 0.024, sx * (half - 0.008), (top - 0.05 + bottom) / 2, z0 + 0.006, M.blindAlu, 0.002));
    }
    const clothTop = top - 0.05, clothMax = clothTop - bottom - 0.012;
    const cloth = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(0.67, 1), M.fabric));
    cloth.geometry.translate(0, -0.5, 0);
    cloth.position.set(0, clothTop, z0 + 0.017);
    const bar = box(0.67, 0.012, 0.012, 0, 0, z0 + 0.011, M.blindAlu, 0.003);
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
    layers[n].traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => set.add(m)); });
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

  // ---------- taglio sul piano del tetto ----------
  // La falda si disegna prima della finestra e poi azzera la profondità (roof.js): senza taglio,
  // la parte del telaio che sta dentro il tetto comparirebbe sopra scossaline e coppi.
  // Il piano è sempre assegnato (niente ricompilazioni durante lo scroll): per spegnerlo si
  // allontana (clipOff). Serve renderer.localClippingEnabled = true.
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1e6);
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.clippingPlanes = [clipPlane];
  });
  // l'anta ha un piano suo: uguale a quello del telaio da chiusa, spento quando è aperta
  const sashPlane = clipPlane.clone();
  for (const n of LAYER_ORDER) {
    layers[n].userData.sash.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.clippingPlanes = [sashPlane];
    });
  }

  // ---------- API ----------
  const state = { explode: { cladding: 0, glass: 0, wood: 0, blind: 0 }, open: 0 };
  function setLayerExplode(name, t) {
    state.explode[name] = t;
    layers[name].position.z = explodeOffset[name] * t;
  }

  return {
    root,
    body,
    layers,
    flashing, // raccordo per la falda (null se il GLB non lo contiene)
    clipPlane, // in coordinate mondo: si vede solo il lato verso cui punta la normale
    clipOff() { clipPlane.normal.set(0, 0, 1); clipPlane.constant = 1e6; },
    // da chiamare dopo aver posizionato il taglio e l'apertura
    syncClip() {
      sashPlane.copy(clipPlane);
      if (state.open > 0.01) sashPlane.constant = 1e6;
    },
    explodeOffset,
    setLayerExplode,
    setLayerDim,
    setExplode(t) { for (const n of LAYER_ORDER) setLayerExplode(n, t); },
    setBlind: (lv) => blind.apply(lv),
    get blindLevel() { return blind.level; },
    // apertura a bilico in gradi (0..35): l'alto dell'anta entra verso la stanza
    setOpen(deg) {
      state.open = deg;
      const a = THREE.MathUtils.degToRad(-deg);
      for (const n of LAYER_ORDER) layers[n].userData.sash.rotation.x = a;
    },
  };
}
