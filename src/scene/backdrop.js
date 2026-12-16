// Sfondo dentro la scena 3D (non in CSS): così il vetro, che usa la trasmissione fisica,
// rifrange davvero l'immagine che ha dietro. Quad a tutto schermo con due immagini:
//   tetto  (tetto.jpg o falda di coppi disegnata)  → uRoofMix
//   stanza (camera.jpg o mansarda luminosa disegnata) → uRoomMix
// ognuna in modalità "cover", con zoom e sfocatura (mipmap + 9 campioni), sopra il fondo chiaro.
// Col tetto disegnato, sotto il vetro c'è un'apertura scura (l'interno visto da fuori).
import * as THREE from 'three';

import { drawRoofTiles, drawAttic } from './placeholders.js';

// ---------- stile dello sfondo ----------
// Normale: fondale da studio, come in un catalogo. Con ?cielo nell'indirizzo si vede lo stile
// precedente (pioggia, sole, stelle), per confrontarli.
export const STUDIO = typeof location === 'undefined' || !new URLSearchParams(location.search).has('cielo');

// ---------- cielo degli strati ----------
// Condiviso con la falda (roof.js), che sfuma direttamente in questo stesso cielo: niente fondo chiaro
// in mezzo. Richiede anche uViewAspect (float) e uBase (vec3, colore di fondo lineare).
// skySRGB: colori in sRGB; skyColor: lineare.
export const SKY_GLSL = /* glsl */`
  ${STUDIO ? '#define STUDIO' : ''}
  uniform float uSky, uTime;
  uniform vec2 uFocus;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  // fondale da studio: tinta unita che sfuma, luce morbida dietro la finestra e piano appena
  // più scuro in basso. Tra gli strati cambia solo il tono; per la tenda diventa grafite.
  vec3 studioPhase(int k, vec2 uv, vec2 p) {
    vec3 top = vec3(0.805, 0.822, 0.838), bottom = vec3(0.725, 0.742, 0.760); // alluminio: freddo
    if (k == 2) { top = vec3(0.885, 0.877, 0.860); bottom = vec3(0.800, 0.788, 0.768); } // vetro: neutro
    if (k == 3) { top = vec3(0.872, 0.835, 0.788); bottom = vec3(0.778, 0.735, 0.684); } // legno: caldo
    if (k == 4) { top = vec3(0.140, 0.146, 0.160); bottom = vec3(0.205, 0.210, 0.224); } // tenda: buio
    vec3 c = mix(bottom, top, smoothstep(0.05, 0.75, uv.y));
    float g = length((p - uFocus * vec2(uViewAspect, 1.0)) * vec2(0.8, 1.0));
    c += (k == 4 ? 0.16 : 0.085) * exp(-g * g * 2.4);
    c *= 1.0 - 0.07 * smoothstep(0.35, 1.25, length((uv - 0.5) * vec2(1.25, 1.0)) * 1.4); // bordi
    return c + (hash(p * 913.0) - 0.5) / 255.0; // grana: niente fasce nella sfumatura
  }
  vec3 skyPhase(int k, vec2 uv, vec2 p, float drift) {
    if (k == 0) return pow(uBase, vec3(1.0 / 2.2));
    // con lo sfondo da studio il cielo vecchio non si compila nemmeno (shader più corti)
    #ifdef STUDIO
    return studioPhase(k, uv, p);
    #else
    if (k == 1) { // coperto: grigio chiaro, nubi basse appena accennate
      vec3 c = mix(vec3(0.80, 0.82, 0.83), vec3(0.64, 0.67, 0.70), uv.y);
      float n = fbm(p * 1.8 + vec2(drift, 0.0));
      return mix(c, c * 0.86, smoothstep(0.42, 0.8, n));
    }
    if (k == 2) { // il cielo si apre: azzurro, nuvole bianche che si diradano, sole in alto a destra
      vec3 c = mix(vec3(0.83, 0.90, 0.95), vec3(0.47, 0.68, 0.87), uv.y);
      float n = fbm(p * 1.5 + vec2(drift * 1.5, 0.3));
      c = mix(c, vec3(0.98), smoothstep(0.52, 0.78, n) * 0.8);
      float d = length(p - vec2(0.88 * uViewAspect, 0.9));
      return c + vec3(1.0, 0.94, 0.78) * (0.45 * exp(-d * d * 60.0) + 0.18 * exp(-d * 3.0));
    }
    if (k == 3) { // tardo pomeriggio: caldo vicino all'orizzonte, sole basso a destra, nubi stirate
      vec3 c = mix(vec3(0.99, 0.84, 0.66), vec3(0.70, 0.72, 0.82), smoothstep(0.05, 1.0, uv.y));
      float d = length(p - vec2(0.95 * uViewAspect, 0.28));
      c += vec3(1.0, 0.6, 0.28) * 0.35 * exp(-d * 2.4);
      float n = fbm(p * vec2(0.9, 4.0) + vec2(drift, 1.7));
      return mix(c, vec3(1.0, 0.8, 0.66), smoothstep(0.55, 0.8, n) * 0.45);
    }
    // notte: blu profondo, alone più chiaro dietro la finestra (il profilo scuro si stacca), stelle
    vec3 c = mix(vec3(0.11, 0.18, 0.34), vec3(0.04, 0.07, 0.17), uv.y);
    float g = length(p - uFocus * vec2(uViewAspect, 1.0));
    c += vec3(0.2, 0.27, 0.42) * exp(-g * g * 2.2);
    vec2 sp = p * 70.0, id = floor(sp);
    float h = hash(id);
    if (h > 0.986) {
      vec2 o = vec2(hash(id + 3.1), hash(id + 7.7)) * 0.6 + 0.2;
      float s = length(fract(sp) - o);
      c += vec3(0.92, 0.94, 1.0) * smoothstep(0.1, 0.0, s) * (0.4 + (h - 0.986) * 40.0) * smoothstep(0.2, 0.55, uv.y);
    }
    return c;
    #endif
  }
  // pioggia leggera: tratti sottili e radi, appena inclinati, su due profondità
  float rain(vec2 p) {
    float r = 0.0;
    for (int l = 0; l < 2; l++) {
      float sc = l == 0 ? 55.0 : 95.0, sp = l == 0 ? 1.4 : 2.0;
      vec2 q = vec2((p.x + p.y * 0.12) * sc, p.y * sc * 0.07 + uTime * sp);
      vec2 id = floor(q);
      float h = hash(id + float(l) * 17.0);
      float x = fract(q.x) - 0.5 - (h - 0.5) * 0.6, y = fract(q.y);
      r += step(0.86, h) * smoothstep(0.07, 0.0, abs(x)) * smoothstep(0.0, 0.25, y) * smoothstep(1.0, 0.55, y) * (l == 0 ? 0.3 : 0.18);
    }
    return r;
  }
  vec3 skySRGB(vec2 uv) {
    if (uSky <= 0.001) return pow(uBase, vec3(1.0 / 2.2));
    vec2 p = uv * vec2(uViewAspect, 1.0);
    float v = clamp(uSky, 0.0, 4.0);
    int i = int(min(floor(v), 3.0));
    float t = smoothstep(0.0, 1.0, v - float(i));
    float drift = v * 0.35; // le nuvole scorrono con lo scroll
    vec3 c = mix(skyPhase(i, uv, p, drift), skyPhase(i + 1, uv, p, drift), t);
    float wet = 1.0 - smoothstep(0.0, 0.7, abs(v - 1.0)); // pioggia solo attorno alla fase 1
    #ifndef STUDIO
    if (wet > 0.001) c = mix(c, vec3(0.93, 0.95, 0.97), rain(p) * wet);
    #endif
    return c;
  }
  vec3 skyColor(vec2 uv) { return pow(skySRGB(uv), vec3(2.2)); }
`;

// ---------- quad di sfondo ----------

export function createBackdrop({ base = '#ecebe8', tiles = true } = {}) {
  const uniforms = {
    uRoof: { value: null }, uRoofAspect: { value: 1 },
    uRoom: { value: null }, uRoomAspect: { value: 1 },
    uViewAspect: { value: 1 },
    uRoofMix: { value: 1 }, uRoomMix: { value: 0 },
    uRoofBlur: { value: 0 }, uRoomBlur: { value: 0 }, // mansarda nitida
    uRoomShift: { value: new THREE.Vector2() }, // spostamento del ritaglio (x: schermo verticale; y: foto verticale su schermo largo)
    uRoofZoom: { value: 1 }, uRoomZoom: { value: 1 },
    uBase: { value: new THREE.Color(base) },
    uHole: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] },
    uHoleMix: { value: 0 },
    // foto verticale a bassa risoluzione su schermo largo: intera e nitida in una colonna (centro x),
    // con ai lati la stessa foto molto sfocata e scurita. 0 = riempimento normale.
    uRoomContain: { value: 0 }, uRoomContainX: { value: 0.66 },
    // ombre morbide sul fondale, una per strato: centro (x,y), mezza larghezza, intensità (0..1)
    uShade: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
    // cielo degli strati: 0 fondo chiaro, 1 coperto con pioggia, 2 sole, 3 tardo pomeriggio, 4 notte
    uSky: { value: 0 },
    uTime: { value: 0 }, // fa cadere la pioggia (fermo con "riduci movimento")
    uFocus: { value: new THREE.Vector2(0.6, 0.5) }, // centro della finestra sullo schermo (0..1)
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uRoof, uRoom;
      uniform float uRoofAspect, uRoomAspect, uViewAspect, uRoofMix, uRoomMix, uRoofBlur, uRoomBlur, uRoofZoom, uRoomZoom, uHoleMix;
      uniform vec2 uRoomShift;
      uniform float uRoomContain, uRoomContainX;
      uniform vec3 uBase;
      uniform vec2 uHole[4];
      uniform vec4 uShade[4];
      varying vec2 vUv;
      vec2 cover(vec2 uv, float texAspect, float zoom) {
        uv -= 0.5;
        if (uViewAspect > texAspect) uv.y *= texAspect / uViewAspect; else uv.x *= uViewAspect / texAspect;
        return uv / zoom + 0.5;
      }
      vec3 blurred(sampler2D t, vec2 uv, float lod) {
        vec3 col = vec3(0.0);
        float r = 0.004 * lod;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
          col += textureLod(t, uv + vec2(float(i), float(j)) * r, lod).rgb;
        return col / 9.0;
      }
      float edge(vec2 p, vec2 a, vec2 b) { // distanza con segno dal lato a-b (positiva dentro)
        vec2 e = b - a; vec2 q = p - a;
        return (e.x * q.y - e.y * q.x) / length(e);
      }

      ${SKY_GLSL}

      void main() {
        vec3 col = uSky > 0.001 ? skyColor(vUv) : uBase;
        float shade = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 d = (vUv - uShade[i].xy) * vec2(uViewAspect, 1.0);
          float w = max(uShade[i].z * uViewAspect, 0.001);
          vec2 q = d / vec2(w, 0.022 + w * 0.06);
          shade = max(shade, uShade[i].w * exp(-dot(q, q) * 1.6));
        }
        col *= 1.0 - 0.17 * shade;
        if (uRoofMix > 0.001) {
          vec3 roof = blurred(uRoof, cover(vUv, uRoofAspect, uRoofZoom), uRoofBlur);
          if (uHoleMix > 0.001) {
            vec2 p = vUv * vec2(uViewAspect, 1.0);
            float d = 1e9;
            for (int i = 0; i < 4; i++) d = min(d, edge(p, uHole[i] * vec2(uViewAspect, 1.0), uHole[(i + 1) % 4] * vec2(uViewAspect, 1.0)));
            float inside = smoothstep(0.0, 0.004, d);
            vec3 interior = mix(vec3(0.035, 0.03, 0.028), vec3(0.11, 0.095, 0.08), vUv.y);
            roof = mix(roof, interior, inside * uHoleMix);
          }
          col = mix(col, roof, uRoofMix);
        }
        if (uRoomMix > 0.001) {
          vec3 room;
          if (uRoomContain > 0.5) {
            vec3 back = blurred(uRoom, cover(vUv, uRoomAspect, uRoomZoom), 4.0) * 0.72;
            float w = uRoomAspect / uViewAspect; // larghezza della colonna (altezza piena)
            vec2 q = vec2((vUv.x - (uRoomContainX - w * 0.5)) / w, 0.5 + (vUv.y - 0.5) / uRoomZoom);
            float inCol = smoothstep(0.0, 0.03, q.x) * smoothstep(1.0, 0.97, q.x);
            room = mix(back, blurred(uRoom, clamp(q, 0.0, 1.0), uRoomBlur), inCol);
          } else {
            room = blurred(uRoom, clamp(cover(vUv, uRoomAspect, uRoomZoom) + uRoomShift, 0.0, 1.0), uRoomBlur);
          }
          col = mix(col, room, uRoomMix);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  mesh.name = 'sfondo';

  function prepare(tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }
  function setImage(which, tex) {
    prepare(tex);
    uniforms[which === 'roof' ? 'uRoof' : 'uRoom'].value = tex;
    uniforms[which === 'roof' ? 'uRoofAspect' : 'uRoomAspect'].value = tex.image.width / tex.image.height;
  }
  // i coppi disegnati servono solo se non c'è la falda 3D (tiles): altrimenti non si vedono mai
  setImage('roof', tiles ? new THREE.CanvasTexture(drawRoofTiles()) : new THREE.DataTexture(new Uint8Array([236, 235, 232, 255]), 1, 1));
  // la mansarda serve solo a fine intro: la si disegna quando la pagina è ferma,
  // così non rallenta il primo caricamento. Fino ad allora un pixel del colore di fondo.
  setImage('room', new THREE.DataTexture(new Uint8Array([236, 235, 232, 255]), 1, 1));
  // mansarda disegnata: solo se non è stata chiesta una foto, o se la foto non si carica
  let atticDrawn = false;
  function drawAtticFallback() {
    if (atticDrawn) return;
    atticDrawn = true;
    setImage('room', new THREE.CanvasTexture(drawAttic()));
    api.roomIsPhoto = false;
    api.onChange?.();
  }
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 600));
  idle(() => { if (!api.roomWanted) drawAtticFallback(); }, { timeout: 2500 });

  // Velo davanti alla finestra 3D: la stessa foto della stanza, disegnata sopra a tutto,
  // per una dissolvenza pulita dalla finestra alla mansarda (uVeil 0..1).
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uRoom: uniforms.uRoom, uRoomAspect: uniforms.uRoomAspect, uViewAspect: uniforms.uViewAspect, uRoomZoom: uniforms.uRoomZoom, uRoomShift: uniforms.uRoomShift, uVeil: { value: 0 } },
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uRoom;
      uniform float uRoomAspect, uViewAspect, uRoomZoom, uVeil;
      uniform vec2 uRoomShift;
      varying vec2 vUv;
      void main() {
        vec2 uv = vUv - 0.5;
        if (uViewAspect > uRoomAspect) uv.y *= uRoomAspect / uViewAspect; else uv.x *= uViewAspect / uRoomAspect;
        uv = clamp(uv / uRoomZoom + 0.5 + uRoomShift, 0.0, 1.0);
        gl_FragColor = vec4(texture2D(uRoom, uv).rgb, uVeil);
        #include <colorspace_fragment>
      }`,
  }));
  veil.frustumCulled = false;
  veil.renderOrder = 10000;
  veil.visible = false;
  veil.name = 'velo-mansarda';
  mesh.add(veil); // segue lo sfondo nella scena

  let roomRequest = 0;
  const api = {
    mesh,
    veil,
    uniforms,
    roofIsPhoto: false,
    roomIsPhoto: false,
    roomWanted: null,
    // carica una foto vera al posto del segnaposto (null = resta il segnaposto)
    load(which, url) {
      if (!url) return;
      if (which === 'room') { if (url === api.roomWanted) return; api.roomWanted = url; }
      const req = which === 'room' ? ++roomRequest : 0;
      new THREE.TextureLoader().load(url, (tex) => {
        if (which === 'room' && req !== roomRequest) { tex.dispose(); return; } // superata da un'altra (rotazione)
        const old = uniforms[which === 'roof' ? 'uRoof' : 'uRoom'].value;
        setImage(which, tex);
        if (old && old !== tex && !old.isDataTexture) old.dispose();
        if (which === 'roof') api.roofIsPhoto = true;
        if (which === 'room') { api.roomIsPhoto = true; atticDrawn = false; }
        api.onChange?.();
      }, undefined, () => {
        console.warn('Immagine non trovata, resta il segnaposto:', url);
        if (which === 'room' && req === roomRequest) { api.roomWanted = null; drawAtticFallback(); }
      });
    },
    setVeil(v) { veil.material.uniforms.uVeil.value = v; veil.visible = v > 0.001; },
    setAspect(a) { uniforms.uViewAspect.value = a; },
    setTime(t) { uniforms.uTime.value = t; },
    setFocus(x, y) { uniforms.uFocus.value.set(x, y); },
    // angoli dell'apertura sotto il vetro, in coordinate schermo 0..1
    setHole(points, mix) {
      points.forEach((p, i) => uniforms.uHole.value[i].copy(p));
      uniforms.uHoleMix.value = api.roofIsPhoto ? 0 : mix;
    },
    set(v) {
      for (const [k, val] of Object.entries(v)) if (val !== undefined) uniforms['u' + k[0].toUpperCase() + k.slice(1)].value = val;
    },
  };
  return api;
}
