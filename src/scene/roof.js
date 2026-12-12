// Falda di coppi in 3D attorno alla finestra montata (prima schermata).
// Coordinate locali della falda: x lungo la gronda, y verso il colmo, z fuori dal tetto.
// La finestra chiusa sta nell'origine con il vetro nel piano xy (come il modello in window.js).
// Contiene: coppi a canale e di copertura (con rilievo, bordo, variazioni di colore),
// scossaline in alluminio (laterali e superiore; sotto, il telaio appoggia sui coppi), ombra di contatto
// e il vano scuro sotto il vetro. Tutti i materiali possono sfumare verso il colore di fondo.
import * as THREE from 'three';
import { SKY_GLSL } from './backdrop.js';

// ---- misure (unità del modello: la finestra è larga 0.705 e alta 0.97) ----
const COL = 0.1; // passo tra canale e coppo di copertura
const ROW = 0.3; // parte in vista di ogni fila
const LEN = 0.38; // lunghezza del coppo (si sovrappone alla fila sopra)
const R_CANALE = 0.085, R_COPPO = 0.075;
const DECK = -0.2; // piano del tavolato
const LIFT = 0.016; // il bordo basso di ogni coppo poggia sulla fila sotto
const ROW0 = 0.58; // una fila comincia appena sopra la scossalina superiore
// ingombro della finestra con le scossaline: qui non si posano coppi
const HOLE = { x: 0.40, yTop: 0.56, yBottom: -0.47 };

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// coppo: mezzo cilindro rastremato, con bordo spesso in basso e ombreggiatura nei vertici
function coppoGeometry(convex) {
  const segU = 14, segV = 6, T = 0.013;
  const pos = [], uv = [], col = [], idx = [];
  const rWide = convex ? R_COPPO * 1.08 : R_CANALE * 0.94, rNarrow = convex ? R_COPPO * 0.9 : R_CANALE * 1.06;
  const sign = convex ? 1 : -1;
  for (let j = 0; j <= segV; j++) {
    const v = j / segV, y = v * LEN, r = THREE.MathUtils.lerp(rWide, rNarrow, v);
    for (let i = 0; i <= segU; i++) {
      const u = i / segU, th = u * Math.PI;
      pos.push(r * Math.cos(th), y, sign * r * Math.sin(th) + LIFT * (1 - v));
      uv.push(u, v);
      // occlusione: bordi a contatto (coppo) o sotto i coppi vicini (canale), testa coperta dalla fila sopra
      const edge = Math.pow(Math.abs(Math.cos(th)), convex ? 6 : 3);
      const head = THREE.MathUtils.smoothstep(v, 0.55, 1);
      const c = (1 - (convex ? 0.35 : 0.55) * edge) * (1 - 0.5 * head);
      col.push(c, c, c);
    }
  }
  const row = segU + 1;
  for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  // bordo in basso: lo spessore del coppo, quello che dà il rilievo alla fila
  const base = pos.length / 3;
  for (let i = 0; i <= segU; i++) {
    const th = (i / segU) * Math.PI;
    for (const r of [rWide, rWide - T]) {
      pos.push(r * Math.cos(th), 0, sign * r * Math.sin(th) + LIFT);
      uv.push(i / segU, 0); col.push(1.05, 1.05, 1.05);
    }
  }
  for (let i = 0; i < segU; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// macchie e striature del cotto (grigio neutro: il colore arriva da ogni coppo)
function terracottaTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(11);
  g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const l = 150 + r() * 105 | 0;
    g.fillStyle = `rgba(${l},${l},${l},${0.08 + r() * 0.12})`;
    g.beginPath(); g.ellipse(r() * 256, r() * 256, 2 + r() * 10, 2 + r() * 6, r() * 3, 0, 7); g.fill();
  }
  // colature lungo la pendenza
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(90,90,90,${0.05 + r() * 0.08})`; g.fillRect(r() * 256, 0, 1 + r() * 2, 256); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// profilo (x, z) estruso lungo y: per le scossaline laterali e superiore
function profileStrip(points, y0, y1) {
  const pos = [], idx = [];
  for (const y of [y0, y1]) for (const [x, z] of points) pos.push(x, y, z);
  const n = points.length;
  for (let i = 0; i < n - 1; i++) idx.push(i, i + 1, n + i, i + 1, n + i + 1, n + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// sky: le uniform del cielo dello sfondo (backdrop.uniforms). La falda sfuma in quel cielo,
// pixel per pixel: si dissolve direttamente nel cielo che c'è dietro (senza, nel colore di fondo).
export function createRoof({ background = '#ecebe8', aluminium = '#4f5457', sky = null } = {}) {
  const group = new THREE.Group();
  group.name = 'falda';
  const fade = { value: 0 };
  const bg = { value: new THREE.Color(background) }; // sRGB: si mescola dopo la conversione d'uscita
  // Ombra di contatto calcolata sul materiale (coppi, tavolato, scossaline), in coordinate della falda:
  // scurisce attorno al profilo della finestra, più lunga verso valle. Non tocca mai la finestra
  // e non dipende dal punto di vista (niente piano d'ombra sospeso, niente bordi netti).
  const invGroup = { value: new THREE.Matrix4() };
  const WIN = { c: new THREE.Vector2(0, 0.0175), h: new THREE.Vector2(0.36, 0.5025) }; // profilo del telaio sulla falda
  const res = { value: new THREE.Vector2(1, 1) }; // dimensioni del disegno in pixel (coordinate del cielo)
  const skyU = sky ?? { uSky: { value: 0 }, uTime: { value: 0 }, uFocus: { value: new THREE.Vector2() }, uViewAspect: { value: 1 }, uBase: { value: new THREE.Color(background) } };
  const fadeable = (m, contact = 0) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uFade = fade; s.uniforms.uBg = bg; s.uniforms.uRes = res;
      for (const k of ['uSky', 'uTime', 'uFocus', 'uViewAspect', 'uBase']) s.uniforms[k] = skyU[k];
      s.uniforms.uInvGroup = invGroup; s.uniforms.uContact = { value: contact };
      s.uniforms.uWinC = { value: WIN.c }; s.uniforms.uWinH = { value: WIN.h };
      s.vertexShader = s.vertexShader
        .replace('void main() {', 'uniform mat4 uInvGroup;\nvarying vec2 vRoofXY;\nvoid main() {')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 roofP = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            roofP = instanceMatrix * roofP;
          #endif
          vRoofXY = (uInvGroup * modelMatrix * roofP).xy;`);
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', `uniform float uFade, uContact, uViewAspect;\nuniform vec3 uBg, uBase;\nuniform vec2 uWinC, uWinH, uRes;\nvarying vec2 vRoofXY;\n${SKY_GLSL}\nvoid main() {`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          vec2 wq = abs(vRoofXY - uWinC) - uWinH;
          float wd = length(max(wq, 0.0)) + min(max(wq.x, wq.y), 0.0);
          float wr = 0.085 + 0.06 * (1.0 - smoothstep(-0.62, -0.35, vRoofXY.y)); // più lunga verso valle
          float wk = 1.0 - uContact * exp(-max(wd, 0.0) / wr);
          gl_FragColor.rgb *= wk;
          // dissolvenza nel cielo dello sfondo, nello stesso punto dello schermo (colori in sRGB)
          if (uFade > 0.001) gl_FragColor.rgb = mix(gl_FragColor.rgb, skySRGB(gl_FragCoord.xy / uRes), uFade);`);
    };
    m.customProgramCacheKey = () => 'roof-fade-' + contact;
    return m;
  };

  // ---- coppi ----
  const tex = terracottaTexture();
  const tileMat = fadeable(new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.4, side: THREE.DoubleSide }), 0.55);
  const palette = ['#a0573c', '#955039', '#a9624a', '#8a4b36', '#a2614d', '#ac6a55', '#8f5d50', '#7c675c'].map((h) => new THREE.Color(h));
  const r = rng(7);
  const place = (convex) => {
    const mats = [];
    for (let k = -11; k <= 10; k++) {
      const y0 = ROW0 + k * ROW;
      for (let cIdx = -32; cIdx <= 32; cIdx++) {
        const isCover = Math.abs(cIdx) % 2 === 0;
        if (isCover !== convex) continue;
        const x = cIdx * COL, half = convex ? R_COPPO : R_CANALE;
        const overlapX = Math.abs(x) - half < HOLE.x;
        // la fila che arriva sotto la finestra si accorcia e infila la testa sotto il telaio:
        // la finestra appoggia sui coppi, senza vuoti tra telaio e tetto
        let sy = 1;
        if (overlapX && y0 < HOLE.yBottom && y0 + LEN > HOLE.yBottom) sy = (HOLE.yBottom + 0.015 - y0) / LEN;
        else if (overlapX && y0 + LEN > HOLE.yBottom && y0 < HOLE.yTop) continue;
        const m = new THREE.Matrix4();
        const zBase = convex ? DECK + R_CANALE + 0.004 : DECK + R_CANALE;
        const jit = new THREE.Euler((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.04);
        const s = 0.97 + r() * 0.06;
        m.compose(new THREE.Vector3(x + (r() - 0.5) * 0.008, y0 + (r() - 0.5) * 0.012, zBase), new THREE.Quaternion().setFromEuler(jit), new THREE.Vector3(s, sy, s));
        mats.push(m);
      }
    }
    const mesh = new THREE.InstancedMesh(coppoGeometry(convex), tileMat, mats.length);
    mats.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      const c = palette[(r() * palette.length) | 0].clone().offsetHSL(0, (r() - 0.5) * 0.05, (r() - 0.5) * 0.05);
      mesh.setColorAt(i, c);
    });
    mesh.receiveShadow = true;
    return mesh;
  };
  group.add(place(false), place(true));

  // tavolato scuro tra i canali
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), fadeable(new THREE.MeshStandardMaterial({ color: '#2b211b', roughness: 1 }), 0.4));
  deck.position.set(0, 0.5, DECK - 0.002);
  group.add(deck);

  // ---- scossaline in alluminio antracite ----
  const alu = fadeable(new THREE.MeshStandardMaterial({ color: aluminium, metalness: 0.55, roughness: 0.42, envMapIntensity: 0.9, side: THREE.DoubleSide }), 0.35);
  // (sotto la finestra niente grembiule: il telaio appoggia direttamente sui coppi)
  for (const s of [-1, 1]) { // laterali: canale di scolo tra telaio e coppi
    const prof = [[0.352, -0.035], [0.362, -0.1], [0.405, -0.11], [0.435, -0.07]].map(([x, z]) => [s * x, z]);
    const side = new THREE.Mesh(profileStrip(prof, HOLE.yBottom - 0.02, HOLE.yTop + 0.06), alu);
    side.receiveShadow = true;
    group.add(side);
  }
  { // superiore: parte dal cappello della finestra e scende sotto i coppi della fila sopra
    const g = new THREE.PlaneGeometry(2 * HOLE.x + 0.06, 0.2, 2, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = 0.49 + (p.getY(i) + 0.1); // da 0.49 a 0.69
      const t = THREE.MathUtils.clamp((y - 0.49) / (ROW0 - 0.49), 0, 1);
      p.setXYZ(i, p.getX(i), y, THREE.MathUtils.lerp(-0.035, DECK + 0.012, THREE.MathUtils.smoothstep(t, 0, 1)));
    }
    g.computeVertexNormals();
    const top = new THREE.Mesh(g, alu);
    top.receiveShadow = true;
    group.add(top);
  }

  // ---- vano sotto il vetro: interno in penombra ----
  {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.9, 0.6), fadeable(new THREE.MeshStandardMaterial({ color: '#4a423b', roughness: 1, side: THREE.BackSide })));
    shaft.position.set(0, 0, -0.1 - 0.3);
    // luce più chiara in basso, come una stanza illuminata
    const g = shaft.geometry, p = g.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { const k = 0.55 + 0.45 * (0.5 - p.getY(i) / 0.9) * (p.getZ(i) < 0 ? 1 : 0.6); c.push(k, k, k); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    shaft.material.vertexColors = true;
    group.add(shaft);
  }

  // l'ombra di contatto (vedi fadeable) lavora in coordinate della falda: inversa della sua posa,
  // aggiornata a ogni disegno (la falda si sposta a ogni nuova impaginazione)
  group.children[0].onBeforeRender = () => invGroup.value.copy(group.matrixWorld).invert();
  // dimensioni del disegno per le coordinate del cielo: aggiornate prima di ogni pezzo della falda
  group.traverse((o) => { if (o.isMesh && o !== group.children[0]) o.onBeforeRender = (r) => r.getDrawingBufferSize(res.value); });
  const before0 = group.children[0].onBeforeRender;
  group.children[0].onBeforeRender = (r) => { r.getDrawingBufferSize(res.value); before0(); };

  // La falda si disegna prima della finestra e poi si azzera la profondità: la finestra (che sta
  // sopra il tetto) non viene mai coperta né tagliata da un coppo, nemmeno mentre esce dalla falda,
  // ruota o mentre il tetto sfuma (un coppo quasi trasparente la taglierebbe ancora).
  group.traverse((o) => { if (o.isMesh) o.renderOrder = -10; });
  const depthReset = new THREE.Mesh(new THREE.PlaneGeometry(1e-4, 1e-4), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  depthReset.name = 'azzera-profondita';
  depthReset.frustumCulled = false;
  depthReset.renderOrder = -5;
  depthReset.onBeforeRender = (renderer) => {
    renderer.state.buffers.depth.setMask(true); // la pulizia vale solo con la scrittura attiva
    renderer.clearDepth();
  };
  group.add(depthReset);

  return {
    group,
    // 0 = falda visibile, 1 = sparita nel colore di fondo
    setFade(f) {
      fade.value = f;
      group.visible = f < 0.999;
    },
  };
}
