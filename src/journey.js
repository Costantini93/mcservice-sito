// Viaggio guidato dallo scroll, passi 1-4: tetto, avvicinamento, strati, attraversamento,
// poi l'ingresso in un ambiente luminoso che sfuma nella sezione successiva.
// Una sola timeline GSAP legata allo scroll (scrub): tutto è reversibile.
// La timeline anima "fasi" astratte (S); apply() le traduce in camera, posa e sfondi
// usando un'impaginazione (L) ricalcolata a ogni ridimensionamento dello schermo.
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LAYER_ORDER, FRAME_LIGHT, ROOF_PLANE_Z } from './scene/window.js';
import { ROOF_VIEW, roofPose, layersPose, crossPose } from './scene/poses.js';
import { ATTIC_PORTRAIT_SHIFT } from './scene/placeholders.js';
import { STUDIO } from './scene/backdrop.js';

gsap.registerPlugin(ScrollTrigger);

const STEP = 1.2; // durata di ogni strato nella timeline (unità relative)
const OPEN_DEG = 30; // apertura a bilico mostrata sul tetto, nella prima schermata
const LAYERS_FOV = 30;
const CROSS_FOV = 50;
const CROSS_SPREAD = 3.5;
// quanto esce la finestra dalla falda prima di muoversi: il telaio in legno (fondo a -0.056, sotto il
// piano dei coppi) deve finire tutto sopra i colmi dei coppi (circa +0.005), con un margine
const LIFT_OUT = 0.14; // nell'attraversamento gli spazi si allargano: tunnel da attraversare
// Zone dello schermo (coordinate -1..1) dove stanno la finestra e la pila esplosa
// (la distanza tra gli strati non è fissa: la calcola minSpread() perché non si coprano)
const REGION = {
  // orizzontale: dal bordo della colonna di testo (circa -0.2) al margine destro
  // roofX/roofY: centro della finestra sul tetto (coordinate -1..1); a destra del titolo su schermo largo
  // (x0 si misura sulla pagina: bordo destro delle didascalie, vedi measuredRegion)
  landscape: { roofX: 0.3, roofY: -0.02, layers: { x0: -0.14, x1: 0.95, y0: -0.84, y1: 0.8 } },
  // verticale: tra la barra in alto e il titolo dello strato
  portrait: { roofX: 0, roofY: 0.42, roofZoomOut: 1.7, layers: { x0: -0.95, x1: 0.95, y0: -0.3, y1: 0.82 } },
};

const lerp = THREE.MathUtils.lerp;

// ---------- geometria 2D: involucro convesso e test di sovrapposizione (assi separatori) ----------
function hull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), q) <= 0) lower.pop(); lower.push(q); }
  for (const q of p.reverse()) { while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), q) <= 0) upper.pop(); upper.push(q); }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}
function intersects(A, B, gap = 0) {
  for (const poly of [A, B]) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const nx = b[1] - a[1], ny = a[0] - b[0], len = Math.hypot(nx, ny) || 1;
      let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
      for (const q of A) { const d = (q[0] * nx + q[1] * ny) / len; minA = Math.min(minA, d); maxA = Math.max(maxA, d); }
      for (const q of B) { const d = (q[0] * nx + q[1] * ny) / len; minB = Math.min(minB, d); maxB = Math.max(maxB, d); }
      if (maxA + gap < minB || maxB + gap < minA) return false; // asse separatore trovato
    }
  }
  return true;
}

export function createJourney({ stage, win, backdrop, roof = null, skyLights = null, glint = null, el, onProgress }) {
  const S = {
    lift: 0, // la finestra esce dritta dalla falda, perpendicolare, prima di muoversi
    p1: 0, // tetto → tre quarti (avvicinamento)
    p2: 0, // tre quarti → di fronte (inizio attraversamento)
    cz: 0, // carrello della camera dentro gli strati
    cs: 0, // allargamento degli spazi per il tunnel
    roof: 1, blur: 0, shadow: 0, blind: 0,
    room: 0, // ambiente luminoso dopo l'attraversamento
    veil: 0, // la foto della mansarda copre anche la finestra (dissolvenza finale)
    bw: 0, // la tenda rientra nel telaio in legno prima dell'attraversamento
    hello: 0, // l'anta che si apre da sola sul tetto, dopo il caricamento (vedi greet)
    shut: 0, // ...e si richiude al primo scroll, mentre la finestra comincia a uscire
    sky: 0, // cielo degli strati: 0 fondo chiaro, 1 pioggia, 2 sole, 3 tardo pomeriggio, 4 notte
    glint: -0.4, // posizione del riflesso di sole sul vetro (attraversa da -0.4 a 1.4)
  };
  for (const n of LAYER_ORDER) { S['e_' + n] = 0; S['d_' + n] = 0; }

  const cam = stage.camera;
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  let L = null;
  let Q = null;
  let dirty = true;
  let skyDark = false;
  let rainActive = false; // la pioggia è visibile: va ridisegnata a ogni fotogramma
  let post = 0; // scorrimento dopo l'intro (0..1): zoom lento della mansarda

  const halfH = (dist, fov) => Math.tan(THREE.MathUtils.degToRad(fov / 2)) * Math.abs(dist);

  // ---------- impaginazione ----------
  // Punti degli spigoli di ogni strato, in coordinate mondo, con la pila esplosa di "spread"
  function layerPoints(spread, pose = Q.layers) {
    for (const n of LAYER_ORDER) win.setLayerExplode(n, spread);
    win.setBlind(1);
    win.setOpen(0); // le misure degli strati si fanno a finestra chiusa, a qualunque scroll
    win.root.position.set(0, 0, 0);
    win.root.quaternion.copy(pose);
    win.root.updateMatrixWorld(true);
    const out = {};
    for (const n of LAYER_ORDER) {
      out[n] = [];
      win.layers[n].traverse((o) => {
        if (!o.isMesh) return;
        // spigoli dell'ingombro in coordinate locali: calcolati una volta sola
        if (!o.userData.corners) {
          o.geometry.computeBoundingBox();
          const b = o.geometry.boundingBox;
          o.userData.corners = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
        }
        for (const p of o.userData.corners) out[n].push(p.clone().applyMatrix4(o.matrixWorld));
      });
    }
    return out;
  }

  // Distanza minima tra gli strati perché, visti da questa posa, i loro contorni proiettati
  // (involucri convessi) non si tocchino: nessuno strato ne copre un altro.
  function overlapping(spread, camPos) {
    const c = cam.clone();
    c.fov = LAYERS_FOV; c.position.copy(camPos); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    const P = layerPoints(spread);
    const hulls = LAYER_ORDER.map((n) => hull(P[n].map((p) => { v.copy(p).project(c); return [v.x * c.aspect, v.y]; })));
    for (let i = 0; i < hulls.length; i++) for (let j = i + 1; j < hulls.length; j++) if (intersects(hulls[i], hulls[j], 0.01)) return true;
    return false;
  }
  // ricerca binaria della distanza minima senza sovrapposizioni (vista da lontano)
  function minSpread() {
    const far = new THREE.Vector3(0, 0, 9);
    let lo = 1.2, hi = 5;
    for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; if (overlapping(mid, far)) lo = mid; else hi = mid; }
    return hi + 0.03; // un filo di margine
  }

  // Trova distanza della camera e spostamento della finestra perché la pila esplosa
  // stia tutta nella sua zona dello schermo.
  // blindIn: la tenda è ancora nel telaio in legno (strati 1-3): la pila è più corta.
  function fitLayers(region, spread, { blindIn = false, pose } = {}) {
    const byLayer = layerPoints(spread, pose);
    if (blindIn) byLayer.blind = [];
    const pts = LAYER_ORDER.flatMap((n) => byLayer[n]);
    const c = cam.clone();
    c.fov = LAYERS_FOV;
    const rw = region.x1 - region.x0, rh = region.y1 - region.y0;
    const rcx = (region.x0 + region.x1) / 2, rcy = (region.y0 + region.y1) / 2;
    const measure = (z, ox, oy) => {
      c.position.set(-ox, -oy, z); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of pts) { v.copy(p).project(c); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      return { x0, x1, y0, y1 };
    };
    let lo = 1.5, hi = 20, best = { z: hi, ox: 0, oy: 0 };
    for (let it = 0; it < 20; it++) {
      const z = (lo + hi) / 2;
      let ox = 0, oy = 0;
      for (let k = 0; k < 3; k++) { // centra la pila nella zona
        const m = measure(z, ox, oy);
        ox += (rcx - (m.x0 + m.x1) / 2) * halfH(z, LAYERS_FOV) * c.aspect;
        oy += (rcy - (m.y0 + m.y1) / 2) * halfH(z, LAYERS_FOV);
      }
      const m = measure(z, ox, oy);
      if (m.x1 - m.x0 <= rw && m.y1 - m.y0 <= rh) { best = { z, ox, oy }; hi = z; } else lo = z;
    }
    return best;
  }

  // Zona libera misurata sulla pagina: sotto la barra in alto e (su telefono) sopra la didascalia
  // più alta, così la pila non finisce mai sotto i testi, qualunque sia l'altezza dello schermo.
  // Su schermo largo la pila va dal bordo destro delle didascalie al margine destro, il più grande
  // possibile.
  // La misura non dipende dallo scroll: si ricalcola anche a pagina già scrollata (foto della
  // mansarda che arriva tardi, rotazione), e deve dare sempre lo stesso risultato.
  function measuredRegion(R, portrait) {
    // altezza del disegno, non della finestra del browser: su telefono la barra degli indirizzi
    // che si ritrae cambia innerHeight, non la scena
    const H = stage.renderer.domElement.clientHeight || innerHeight;
    const toNdc = (px) => 1 - (2 * px) / H;
    const reg = { ...R.layers };
    // barra in alto: è fissa, la sua posizione non cambia scrollando
    const bar = el.topbar?.getBoundingClientRect();
    if (bar) reg.y1 = Math.min(reg.y1, toNdc(bar.bottom + 12));
    if (portrait) {
      // didascalie: posizione rispetto al riquadro fisso dell'intro (che durante l'intro sta in cima
      // allo schermo, alto quanto la scena), non rispetto allo schermo. Prima era rispetto allo
      // schermo: oltre l'intro il riquadro sale con la pagina, le didascalie sembravano più in alto
      // e la finestra veniva rimpicciolita.
      const tops = Object.values(el.captions).map((c) => {
        const box = c.closest('.intro-sticky') || c.offsetParent;
        const origin = box ? box.getBoundingClientRect().top : 0;
        return c.getBoundingClientRect().top - origin - (Number(gsap.getProperty(c, 'y')) || 0);
      });
      if (tops.length) reg.y0 = Math.max(reg.y0, toNdc(Math.min(...tops) - 16));
    } else {
      // offsetLeft/offsetWidth: non cambiano con lo scroll né con l'animazione del testo (solo verticale)
      const W = stage.renderer.domElement.clientWidth || innerWidth;
      const right = Math.max(0, ...Object.values(el.captions).map((c) => c.offsetLeft + c.offsetWidth));
      if (right) reg.x0 = (2 * (right + 32)) / W - 1;
    }
    return reg;
  }

  // Prima schermata. Su telefono la finestra va nello spazio tra la barra e il titolo, misurato sulla
  // pagina: se lo spazio è poco si allontana la camera, così non passa mai dietro le scritte.
  function roofView(R, portrait) {
    let z = ROOF_VIEW.cameraZ * (R.roofZoomOut ?? 1);
    const fov = ROOF_VIEW.fov;
    let x = R.roofX * halfH(z, fov) * cam.aspect, y = R.roofY * halfH(z, fov);
    const H = stage.renderer.domElement.clientHeight || innerHeight;
    const hero = portrait && el.hero;
    // offsetTop non cambia con lo scroll né con l'animazione del titolo
    const textTop = hero ? hero.offsetTop : 0;
    document.documentElement.style.setProperty('--velo', hero ? `${Math.round(H - textTop)}px` : '50%');
    if (!hero) return { z, fov, x, y };
    const top = (el.topbar?.getBoundingClientRect().bottom ?? 70) + 4;
    const room = Math.max(120, textTop - 10 - top); // altezza disponibile in pixel
    // ingombro di finestra e raccordo sulla falda inclinata (coordinate della falda)
    const corners = [[-0.5, -0.66, 0], [0.5, -0.66, 0], [-0.5, 0.66, 0], [0.5, 0.66, 0]].map((c) => new THREE.Vector3(...c).applyQuaternion(Q.roof));
    const c = cam.clone();
    c.fov = fov;
    const span = (dist, cy) => {
      c.position.set(0, 0, dist); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
      let y0 = 1e9, y1 = -1e9;
      for (const p of corners) { v.copy(p); v.y += cy; v.project(c); const px = (1 - v.y) * H / 2; y0 = Math.min(y0, px); y1 = Math.max(y1, px); }
      return { y0, y1 };
    };
    const center = top + room / 2;
    for (let i = 0; i < 6; i++) {
      const m = span(z, y);
      const scale = (m.y1 - m.y0) / room;
      if (scale > 1) z *= scale;
      y += ((m.y0 + m.y1) / 2 - center) * (2 * halfH(z, fov)) / H;
    }
    return { z, fov, x, y };
  }

  function layout() {
    const portrait = cam.aspect < 1;
    const R = portrait ? REGION.portrait : REGION.landscape;
    const region = measuredRegion(R, portrait);
    Q = { roof: roofPose(), layers: layersPose(portrait), cross: crossPose() };
    // distanza minima senza sovrapposizioni, poi verifica alla distanza reale della camera
    const camAt = (f) => new THREE.Vector3(-f.ox, -f.oy, f.z);
    let spread = minSpread();
    let fit = fitLayers(region, spread);
    if (overlapping(spread, camAt(fit))) { // da vicino la prospettiva conta: ricerca binaria
      let lo = spread, hi = spread + 1.5, fitHi = fitLayers(region, hi);
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) / 2, f = fitLayers(region, mid);
        if (overlapping(mid, camAt(f))) lo = mid; else { hi = mid; fitHi = f; }
      }
      spread = hi; fit = fitHi;
    }
    // finché la tenda non esce, la camera sta più vicina e gli strati si vedono più grandi
    const front = fitLayers(region, spread, { blindIn: true });
    L = {
      portrait,
      spread,
      front: { z: front.z, x: front.ox, y: front.oy },
      roof: roofView(R, portrait),
      layers: { z: fit.z, x: fit.ox, y: fit.oy },
      // la camera finisce oltre il telaio in legno (con la tenda dentro): gli strati restano alle spalle
      crossEnd: win.explodeOffset.wood * CROSS_SPREAD - 0.5,
    };
    // la falda resta ferma dove la finestra è montata: all'avvicinamento la finestra ne esce
    if (roof) {
      roof.group.position.set(L.roof.x, L.roof.y, 0);
      roof.group.quaternion.copy(Q.roof);
      roof.group.updateMatrixWorld(true);
    }
  }

  const roomShift = new THREE.Vector2();
  // ombre sul fondale da studio: sotto ogni strato. Su schermo largo poggiano su un piano comune.
  const box = new THREE.Box3();
  const feet = LAYER_ORDER.map(() => ({ x: 0, y: 0, w: 0 }));
  function shade(amount) {
    const uniform = backdrop.uniforms.uShade.value;
    if (amount <= 0.001) { uniform.forEach((u) => u.set(0, 0, 0, 0)); return; }
    let floor = Infinity;
    LAYER_ORDER.forEach((n, i) => {
      box.setFromObject(win.layers[n]);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9;
      for (let k = 0; k < 8; k++) {
        v.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(cam);
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y);
      }
      feet[i] = { x: (x0 + x1) / 4 + 0.5, y: y0 / 2 + 0.5, w: (x1 - x0) / 4 };
      floor = Math.min(floor, feet[i].y);
    });
    feet.forEach((f, i) => uniform[i].set(f.x, (L.portrait ? f.y : floor) - 0.035, f.w, amount));
  }
  const roofPoint = new THREE.Vector3();
  const hole = [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()];
  // luce del telaio in legno, sulla sua faccia interna
  const holeLocal = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector3(x * FRAME_LIGHT.w / 2, y * FRAME_LIGHT.h / 2, FRAME_LIGHT.zBack));

  // oggetti riusati: apply() gira a ogni fotogramma e non ne deve creare
  const view = { x: 0, y: 0, z: 0 };
  let scrimShown = null;

  function apply() {
    // inquadratura di arrivo: pila con la tenda ancora nel legno → pila completa
    view.x = lerp(L.front.x, L.layers.x, S.e_blind);
    view.y = lerp(L.front.y, L.layers.y, S.e_blind);
    view.z = lerp(L.front.z, L.layers.z, S.e_blind);
    // camera
    const zLayers = lerp(L.roof.z, view.z, S.p1);
    cam.fov = lerp(lerp(L.roof.fov, LAYERS_FOV, S.p1), CROSS_FOV, S.cz);
    cam.position.set(0, 0, lerp(zLayers, L.crossEnd, S.cz));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);

    // posa e posizione della finestra
    q.slerpQuaternions(Q.roof, Q.layers, S.p1);
    if (S.p2 > 0) q.slerp(Q.cross, S.p2);
    win.root.quaternion.copy(q);
    win.root.position.set(
      lerp(lerp(L.roof.x, view.x, S.p1), 0, S.p2),
      lerp(lerp(L.roof.y, view.y, S.p1), 0, S.p2),
      0,
    );
    // uscita dalla falda: spostamento lungo la perpendicolare al tetto (si riassorbe durante l'avvicinamento)
    if (S.lift > 0) win.root.position.addScaledVector(v.set(0, 0, 1).applyQuaternion(Q.roof), LIFT_OUT * S.lift * (1 - S.p1));
    const spread = lerp(L.spread, CROSS_SPREAD, S.cs);
    for (const n of LAYER_ORDER) {
      win.setLayerExplode(n, S['e_' + n] * spread);
      win.setLayerDim(n, S['d_' + n]);
    }
    { // la tenda è montata nella luce del telaio in legno: si sposta con lui (strato 3) e ne esce
      // da dietro solo nel suo passo (strato 4), scorrendo dentro la luce senza toccarlo;
      // prima dell'attraversamento rientra nel legno (bw)
      const off = win.explodeOffset;
      const woodZ = off.wood * S.e_wood * spread;
      const blindZ = lerp(lerp(woodZ, off.blind * spread, S.e_blind), woodZ, S.bw);
      win.setLayerExplode('blind', blindZ / off.blind);
    }
    win.setBlind(S.blind);
    win.setOpen(OPEN_DEG * S.hello * (1 - S.shut));
    win.root.updateMatrixWorld(true);
    // finché la finestra è nella falda, la parte sotto il piano del tetto non si vede: uscendo
    // emerge dal tetto. Spento appena comincia l'avvicinamento (la finestra è già fuori).
    if (roof && win.clipPlane && S.roof > 0.001 && S.p1 < 0.02) {
      win.clipPlane.setFromNormalAndCoplanarPoint(
        v.set(0, 0, 1).applyQuaternion(Q.roof),
        roofPoint.set(0, 0, ROOF_PLANE_Z).applyMatrix4(roof.group.matrixWorld),
      );
    } else win.clipOff?.();
    win.syncClip(); // l'anta aperta non si taglia: la sua parte che entra si vede dal vano

    // ombra sotto la finestra
    stage.ground.position.set(win.root.position.x, win.root.position.y - 0.85, 0);
    stage.ground.material.opacity = 0.15 * S.shadow;
    stage.ground.visible = S.shadow > 0.001;
    // la foto della mansarda copre tutto: sotto non si disegna più niente
    const covered = S.veil >= 0.999;
    win.root.visible = !covered;
    backdrop.mesh.material.visible = !covered;

    // tetto: la falda 3D sfuma nel fondo chiaro, senza sfocature (con una foto vera del tetto
    // si usa invece lo sfondo fotografico, con la stessa dissolvenza)
    const roofPhoto = backdrop.roofIsPhoto || !roof;
    roof?.setFade(roofPhoto ? 1 : 1 - S.roof);
    backdrop.set({
      roofMix: roofPhoto ? S.roof : 0, roofBlur: 0, roofZoom: 1 + 0.25 * S.p1,
      // la mansarda entra già leggermente ingrandita e continua ad avvicinarsi piano
      // mentre si scorre "Chi siamo" (post: 0..1, dopo l'intro)
      roomMix: S.room, roomZoom: 1 + 0.03 * S.room + 0.08 * post,
      roomShift: roomShift.set(L.portrait && !backdrop.roomIsPhoto ? ATTIC_PORTRAIT_SHIFT : 0, 0),
      roomContain: 0, roomBlur: 0,
    });
    // dissolvenza dalla finestra 3D alla foto: il velo copre anche la finestra
    backdrop.setVeil?.(S.veil);
    if (roofPhoto && S.roof > 0.001) {
      for (let i = 0; i < 4; i++) {
        v.copy(holeLocal[i]).applyMatrix4(win.body.matrixWorld).project(cam);
        hole[i].set((v.x + 1) / 2, (v.y + 1) / 2);
      }
      // verso antiorario, come si aspetta lo shader
      const area = hole.reduce((a, p, i) => { const n = hole[(i + 1) % 4]; return a + p.x * n.y - n.x * p.y; }, 0);
      backdrop.setHole(area < 0 ? [...hole].reverse() : hole, 1);
    } else backdrop.setHole(hole, 0);
    if (S.roof !== scrimShown) el.scrim.style.opacity = scrimShown = S.roof;

    // cielo degli strati e luci della finestra adatte a ogni fase.
    // Dietro la falda c'è già il cielo grigio (la falda copre tutto lo schermo): appena comincia
    // a sfumare, si dissolve in quel cielo, mai nel fondo chiaro. Con la falda piena il cielo
    // non si calcola (non si vede).
    const skyShown = S.roof < 0.999 ? Math.max(S.sky, 1) : S.sky;
    backdrop.set({ sky: skyShown });
    // le ombre compaiono quando il tetto è sfumato e spariscono entrando nella finestra
    shade(STUDIO ? (1 - S.roof) * (1 - S.cz) * (1 - S.room) : 0);
    v.set(0, 0, 0).applyMatrix4(win.root.matrixWorld).project(cam);
    backdrop.setFocus((v.x + 1) / 2, (v.y + 1) / 2);
    // entrando nella mansarda le luci tornano diurne insieme alla stanza
    skyLights?.apply(S.sky * (1 - S.room));
    // il riflesso passa sul vetro solo nella fase del sole
    glint?.set(S.glint, Math.max(0, 1 - Math.abs(S.sky - 2) * 1.6));
    // su cielo scuro testi e pulsanti passano ai colori chiari (finché la mansarda non copre il cielo)
    const dark = S.sky > 3.45 && S.room < 0.5;
    if (dark !== skyDark) { skyDark = dark; document.documentElement.classList.toggle('sky-dark', dark); }
    rainActive = !STUDIO && Math.abs(skyShown - 1) < 0.7 && S.roof < 0.999 && S.room < 0.99;
    // l'ombra si ricalcola solo quando la scena cambia (qui), non a ogni disegno
    stage.renderer.shadowMap.needsUpdate = true;
    dirty = true;
  }

  // ---------- timeline ----------
  const tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: () => L && apply() });
  const dimAll = (active) => Object.fromEntries(LAYER_ORDER.map((m) => ['d_' + m, active && m !== active ? 1 : 0]));

  // Durate in unità relative: l'altezza di .intro (site.css) le distribuisce sullo scroll.
  // 1-2. TETTO e AVVICINAMENTO: un solo movimento continuo che risponde dal primo pixel di scroll
  // (niente pausa iniziale). Le fasi si sovrappongono, così non ci sono soste tra l'una e l'altra.
  // Il titolo sfuma piano, in modo lineare
  tl.to(el.hero, { autoAlpha: 0, y: -30, duration: 0.35, ease: 'none' }, 0.3);
  // la finestra esce dritta dalla falda già dal primo pixel (parte con velocità, non da ferma)...
  tl.to(S, { lift: 1, duration: 0.45, ease: 'sine.out' }, 0);
  // l'anta aperta si richiude mentre la finestra comincia a uscire
  tl.to(S, { shut: 1, duration: 0.3, ease: 'sine.out' }, 0);
  // ...e mentre esce comincia a spostarsi e ruotare verso gli strati
  tl.to(S, { p1: 1, duration: 1.1, ease: 'sine.inOut' }, 0.15);
  // il tetto (coppi, scossaline e vano insieme) si dissolve direttamente nel cielo grigio
  tl.to(S, { roof: 0, duration: 0.9, ease: 'sine.inOut' }, 0);
  // (ombra a terra disattivata nel viaggio: con la pila esplosa vista a tre quarti
  //  diventava una striscia radente; resta nell'anteprima del modello)

  // 3. STRATI: uno alla volta. Gli altri restano solidi ma desaturati.
  //    Il testo precedente sparisce del tutto prima che compaia il successivo.
  const t3 = 0.6;
  LAYER_ORDER.forEach((n, i) => {
    const t0 = t3 + i * STEP;
    const cap = el.captions[n];
    tl.to(S, { ...dimAll(n), duration: 0.25 }, t0);
    // la tenda si muove per ultima: esce da dietro il legno (fermo dal passo precedente)
    // e scende solo quando è fuori dal telaio, poi resta giù per il resto del suo passo
    if (n === 'blind') {
      tl.to(S, { e_blind: 1, duration: 0.45, ease: 'power2.inOut' }, t0 + 0.15);
      tl.to(S, { blind: 1, duration: 0.35, ease: 'power1.inOut' }, t0 + 0.45);
    } else tl.to(S, { ['e_' + n]: 1, duration: 0.6, ease: 'power2.inOut' }, t0 + 0.1);
    tl.fromTo(cap, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.2, immediateRender: false }, t0 + 0.05);
    tl.to(cap, { autoAlpha: 0, y: -20, duration: 0.2 }, t0 + STEP - 0.3);
    // cielo: cambia tra un testo e il successivo. Il primo (grigio, pioggia) è già dietro la falda
    // quando questa comincia a sfumare (vedi apply); qui passano gradualmente solo le luci della finestra
    if (i === 0) tl.fromTo(S, { sky: 0 }, { sky: 1, duration: 0.8, ease: 'sine.inOut', immediateRender: false }, 0.1);
    else tl.fromTo(S, { sky: i }, { sky: i + 1, duration: 0.45, ease: 'power1.inOut', immediateRender: false }, t0 - 0.22);
    // strato 2 (vetro): il sole esce e il suo riflesso attraversa la lastra
    if (n === 'glass') tl.fromTo(S, { glint: -0.4 }, { glint: 1.4, duration: 0.75, ease: 'power1.inOut', immediateRender: false }, t0 + 0.2);
  });

  // 4. ATTRAVERSAMENTO: la tenda risale, la finestra si mette di fronte, gli spazi si allargano
  //    e la camera passa dentro tutti gli strati, che scorrono ai bordi e restano alle spalle.
  const t4 = t3 + LAYER_ORDER.length * STEP;
  tl.to(S, { ...dimAll(null), blind: 0, duration: 0.35 }, t4);
  tl.to(S, { bw: 1, duration: 0.5, ease: 'power2.inOut' }, t4 + 0.25);
  tl.to(S, { p2: 1, duration: 0.7, ease: 'power2.inOut' }, t4 + 0.1);
  tl.to(S, { cs: 1, duration: 0.9, ease: 'power1.inOut' }, t4 + 0.4);
  tl.to(S, { cz: 1, duration: 1.6, ease: 'power1.inOut' }, t4 + 0.5);
  // dentro: la mansarda luminosa resta come sfondo e la sezione successiva entra subito
  tl.to(S, { room: 1, duration: 0.9, ease: 'power1.inOut' }, t4 + 1.0);
  // ...e la foto sfuma anche sopra la finestra mentre la camera la attraversa
  // (finisce prima che i montanti del telaio in legno arrivino ai bordi dello schermo:
  //  niente strisce di legno semitrasparenti ai lati)
  tl.to(S, { veil: 1, duration: 0.45, ease: 'power1.inOut' }, t4 + 1.12);
  // con la foto arriva il testo della mansarda
  if (el.roomText) tl.fromTo(el.roomText, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power1.out', immediateRender: false }, t4 + 1.5);
  tl.to(S, { duration: 0.05 }, t4 + 2.1);

  const st = ScrollTrigger.create({
    trigger: el.intro, start: 'top top', end: 'bottom bottom', scrub: true, animation: tl,
    onUpdate: (self) => onProgress?.(self.progress),
  });
  // dopo l'intro: leggero zoom della mansarda finché "Chi siamo" non esce dallo schermo
  const panel = el.after?.querySelector('.panel');
  const stPost = el.after ? ScrollTrigger.create({
    trigger: el.intro, start: 'bottom bottom', endTrigger: el.after, end: 'bottom top',
    onUpdate: (self) => {
      post = self.progress;
      // testo della mansarda. Su telefono sale con l'intro e sfuma subito (non passa sotto il logo).
      // Su schermo largo è fermo sulla foto: sfuma mentre "Chi siamo" entra dal basso
      // ed è sparito prima che il riquadro arrivi alla sua altezza.
      let out = Math.min(1, post / 0.08);
      if (!L?.portrait && panel && el.roomText) {
        const top = panel.getBoundingClientRect().top;
        const textBottom = el.roomText.getBoundingClientRect().bottom;
        const fadeStart = innerHeight - 0.04 * innerHeight; // il riquadro si è appena affacciato
        const fadeEnd = Math.max(textBottom + 40, fadeStart - 0.3 * innerHeight); // sparito con margine
        out = THREE.MathUtils.clamp((fadeStart - top) / Math.max(1, fadeStart - fadeEnd), 0, 1);
      }
      el.roomText?.style.setProperty('--out', out.toFixed(3));
      el.roomText?.classList.toggle('gone', out >= 1); // invisibile: anche il pulsante non si tocca più
      if (L) apply();
    },
    onRefresh: (self) => { post = self.progress; },
  }) : null;

  function relayout() { layout(); apply(); }
  relayout();

  // Preparazione al caricamento: disegna in sequenza i momenti principali del viaggio (tetto che
  // sfuma, cielo con pioggia, strati, riflesso, mansarda, velo) e torna allo stato attuale, tutto
  // nello stesso istante: si vede solo l'ultimo disegno. Così shader, texture e cielo sono pronti
  // prima del primo scroll e non vengono preparati durante il movimento.
  // Solo i momenti che portano qualcosa di nuovo: falda che sfuma nel cielo (0.4),
  // riflesso sul vetro (1.95), tenda e notte (4.35), mansarda e velo (6.85).
  // Un momento per volta, lasciando respirare la pagina tra l'uno e l'altro (nextFrame). Nel
  // frattempo il canvas è nascosto dietro l'immagine di attesa (main.js).
  async function prewarm(nextFrame) {
    const t0 = performance.now();
    for (const t of [0.4, 1.8, 4.2, 6.7]) {
      const at = tl.progress();
      try { tl.progress(t / tl.duration()); stage.render(); } finally { tl.progress(at); apply(); }
      await nextFrame();
    }
    stage.render();
    api.prewarmMs = Math.round(performance.now() - t0);
  }
  // l'anta si apre da sola, una volta, quando la scena è pronta. Con "riduci movimento" è già
  // aperta, senza animazione.
  function greet() {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.to(S, { hello: 1, duration: still ? 0 : 1.8, delay: still ? 0 : 1.2, ease: 'sine.inOut', onUpdate: () => L && apply() });
  }
  const api = {
    greet,
    timeline: tl,
    trigger: st,
    postTrigger: stPost,
    // a che punto dell'intro (0..1) compare il testo della mansarda
    roomTextAt: (t4 + 1.5) / tl.duration(),
    state: S,
    get layout() { return L; },
    consumeDirty() { const d = dirty; dirty = false; return d; },
    markDirty() { dirty = true; },
    // intro e "Chi sono" sono passati: sopra la scena c'è il corpo del sito, non si disegna
    get offscreen() { return !!stPost && stPost.progress >= 1; },
    get rainActive() { return rainActive; },
    invalidate: relayout, // misure cambiate (larghezza, rotazione, carattere): ricalcola la zona
    redraw: apply, // cambiano solo le immagini (foto arrivata): stesse misure, si ridisegna
    prewarm,
    prewarmMs: null, // durata della preparazione (per le verifiche)
  };
  return api;
}
