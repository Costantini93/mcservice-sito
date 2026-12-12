// Segnaposto disegnati via codice, usati finché mancano tetto.jpg e camera.jpg.

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// ---------- Falda di tegole vista dall'alto ----------
// File orizzontali, sfalsate di mezza tegola; la coda di ogni fila copre la testa di quella sotto
// e ci proietta un'ombra. Si disegna dal basso verso l'alto, così le file superiori stanno sopra.
export function drawRoofTiles() {
  const W = 2048, H = 1280;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = rng(7);
  g.fillStyle = '#3f2219'; g.fillRect(0, 0, W, H);
  const tileW = 124, rowH = 92, tail = 10;
  const hsl = (h, s, l) => `hsl(${h}, ${s}%, ${Math.max(4, Math.min(92, l))}%)`;
  const rows = Math.ceil(H / rowH) + 2;
  for (let j = rows; j >= -1; j--) {
    const y = j * rowH - 40;
    const xo = (j % 2) * (tileW / 2) - tileW;
    for (let x = xo; x < W + tileW; x += tileW) {
      const h = 13 + r() * 8, s = 34 + r() * 12, l = 40 + r() * 10;
      // ombra della coda sulla fila sotto
      const sh = g.createLinearGradient(0, y + rowH, 0, y + rowH + 22);
      sh.addColorStop(0, 'rgba(25, 10, 5, 0.55)'); sh.addColorStop(1, 'rgba(25, 10, 5, 0)');
      g.fillStyle = sh; g.fillRect(x + 1, y + rowH, tileW - 2, 22);
      // corpo della tegola: più scuro in alto (sotto la fila superiore), chiaro verso la coda
      const body = g.createLinearGradient(0, y, 0, y + rowH + tail);
      body.addColorStop(0, hsl(h, s, l * 0.7));
      body.addColorStop(0.55, hsl(h, s, l * 1.02));
      body.addColorStop(0.92, hsl(h, s, l * 1.1));
      body.addColorStop(1, hsl(h, s, l * 0.85));
      g.fillStyle = body;
      g.beginPath();
      g.roundRect(x + 2, y, tileW - 4, rowH + tail, [2, 2, 9, 9]);
      g.fill();
      // leggera curvatura: un lato più in luce dell'altro
      const curve = g.createLinearGradient(x, 0, x + tileW, 0);
      curve.addColorStop(0, 'rgba(255, 235, 215, 0.10)'); curve.addColorStop(0.45, 'rgba(255, 235, 215, 0)');
      curve.addColorStop(1, 'rgba(30, 12, 6, 0.16)');
      g.fillStyle = curve;
      g.beginPath(); g.roundRect(x + 2, y, tileW - 4, rowH + tail, [2, 2, 9, 9]); g.fill();
      // filo luminoso sulla coda
      g.fillStyle = 'rgba(255, 228, 200, 0.16)';
      g.fillRect(x + 8, y + rowH + tail - 4, tileW - 16, 2);
    }
  }
  // grana leggera
  for (let i = 0; i < 12000; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,240,225,0.05)' : 'rgba(40,20,10,0.07)';
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  return c;
}

// ---------- Mansarda luminosa ----------
// Una stanza vera, costruita in 3D (metri) e proiettata con una camera prospettica:
// si guarda verso la falda del soffitto, con la finestra da tetto di fronte, centrata e dritta,
// in proporzioni verticali. Travi a vista, letto, tappeto e pianta; luce e ombre morbide.
export const ATTIC_PORTRAIT_SHIFT = 0; // la finestra è al centro: nessuno spostamento

export function drawAttic() {
  const SCALE = 1.5, W = 1600, H = 1000;
  const c = document.createElement('canvas');
  c.width = W * SCALE; c.height = H * SCALE;
  const g = c.getContext('2d');
  g.scale(SCALE, SCALE);
  const r = rng(11);

  // camera nell'origine, guarda verso -z, occhi a 1,5 m dal pavimento
  const F = 720, CX = 800, CY = 470;
  const P = ([x, y, z]) => [CX + (F * x) / -z, CY - (F * y) / -z];
  const FLOOR = -1.5, KNEE_Y = -0.55, KNEE_Z = -4, XW = 3.2, NEAR = -0.7, T_MAX = 3.3;
  const S2 = Math.SQRT1_2;
  const slope = (x, t) => [x, KNEE_Y + t, KNEE_Z + t]; // falda a 45°, sale verso chi guarda
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const INTO_ROOF = [0, S2, -S2], INTO_ROOM = [0, -S2, S2];

  const path = (q, pts) => { q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); };
  const fill = (q, pts3, style) => { path(q, pts3.map(P)); q.fillStyle = style; q.fill(); };
  const grad = (q, a, b, stops) => { const s = q.createLinearGradient(a[0], a[1], b[0], b[1]); stops.forEach(([o, col]) => s.addColorStop(o, col)); return s; };
  // livello morbido: si disegna piccolo e si ingrandisce, così i bordi sfumano
  const soft = (draw, mode, k = 10) => {
    const s = document.createElement('canvas');
    s.width = Math.ceil(W / k); s.height = Math.ceil(H / k);
    const q = s.getContext('2d');
    q.scale(1 / k, 1 / k);
    draw(q, 1 / k);
    const m = document.createElement('canvas'); // passaggio intermedio: sfumatura più regolare
    m.width = Math.ceil(W / 3); m.height = Math.ceil(H / 3);
    const mq = m.getContext('2d');
    mq.imageSmoothingQuality = 'high';
    mq.drawImage(s, 0, 0, m.width, m.height);
    g.save();
    g.globalCompositeOperation = mode;
    g.imageSmoothingQuality = 'high';
    g.drawImage(m, 0, 0, W, H);
    g.restore();
  };

  // finestra sulla falda: 1,0 m x 1,46 m lungo la falda, centrata
  const WX = 0.5, T0 = 0.6, T1 = 1.63, REVEAL = 0.28;
  const RAFTERS = [-2.45, -1.65, -0.85, 0.85, 1.65, 2.45];
  const open = [slope(-WX, T0), slope(WX, T0), slope(WX, T1), slope(-WX, T1)];
  const glass = open.map((p) => add(p, INTO_ROOF, REVEAL));
  const winCenter = P(add(slope(0, (T0 + T1) / 2), INTO_ROOF, REVEAL));

  // ---- superfici della stanza: intonaco con luce che cala lontano dalla finestra ----
  const ceilPts = [slope(-XW, 0), slope(XW, 0), slope(XW, T_MAX), slope(-XW, T_MAX)];
  fill(g, ceilPts, grad(g, P(slope(0, T_MAX)), P(slope(0, 0)), [[0, '#cfc6b8'], [0.45, '#e6dfd3'], [0.8, '#ede6da'], [1, '#e2d9cb']])); // falda
  fill(g, [[-XW, FLOOR, KNEE_Z], [-XW, KNEE_Y, KNEE_Z], slope(-XW, T_MAX), [-XW, FLOOR, NEAR]],
    grad(g, P([-XW, -0.5, NEAR]), P([-XW, -0.5, KNEE_Z]), [[0, '#b7ab99'], [1, '#d6ccbc']])); // parete sinistra, in ombra
  fill(g, [[XW, FLOOR, KNEE_Z], [XW, KNEE_Y, KNEE_Z], slope(XW, T_MAX), [XW, FLOOR, NEAR]],
    grad(g, P([XW, -0.5, NEAR]), P([XW, -0.5, KNEE_Z]), [[0, '#c9bead'], [1, '#e4dccf']])); // parete destra
  fill(g, [[-XW, FLOOR, KNEE_Z], [XW, FLOOR, KNEE_Z], [XW, KNEE_Y, KNEE_Z], [-XW, KNEE_Y, KNEE_Z]],
    grad(g, P([0, KNEE_Y, KNEE_Z]), P([0, FLOOR, KNEE_Z]), [[0, '#e2d9ca'], [1, '#d3c8b7']])); // parete bassa
  // pavimento in rovere: doghe di toni diversi, venatura, giunti
  const floorPts = [[-XW, FLOOR, KNEE_Z], [XW, FLOOR, KNEE_Z], [XW, FLOOR, NEAR], [-XW, FLOOR, NEAR]];
  fill(g, floorPts, '#a87a4c');
  g.save(); path(g, floorPts.map(P)); g.clip();
  const oak = ['#b6875a', '#a97b4f', '#bd9162', '#a0724a', '#b08356', '#c09768'];
  const PW = 0.15;
  for (let x = -XW; x < XW; x += PW) {
    for (let z = KNEE_Z - r() * 1.2, len; z < NEAR; z += len) {
      len = 0.8 + r() * 1.0;
      const z1 = Math.min(z + len, NEAR);
      fill(g, [[x, FLOOR, z], [x + PW, FLOOR, z], [x + PW, FLOOR, z1], [x, FLOOR, z1]], oak[(r() * oak.length) | 0]);
      g.lineWidth = 0.7; // venatura lungo la doga
      for (let k = 0; k < 4; k++) {
        const gx = x + 0.02 + r() * (PW - 0.04), w = (r() - 0.5) * 0.02;
        g.strokeStyle = `rgba(90, 55, 25, ${0.08 + r() * 0.1})`;
        g.beginPath(); g.moveTo(...P([gx, FLOOR, z])); g.quadraticCurveTo(...P([gx + w, FLOOR, (z + z1) / 2]), ...P([gx, FLOOR, z1])); g.stroke();
      }
      g.strokeStyle = 'rgba(70, 42, 18, 0.35)'; g.lineWidth = 1.2; // giunto di testa
      g.beginPath(); g.moveTo(...P([x, FLOOR, z1])); g.lineTo(...P([x + PW, FLOOR, z1])); g.stroke();
    }
    g.strokeStyle = 'rgba(70, 42, 18, 0.3)'; g.lineWidth = 1.1; // fuga tra le doghe
    g.beginPath(); g.moveTo(...P([x, FLOOR, KNEE_Z])); g.lineTo(...P([x, FLOOR, NEAR])); g.stroke();
  }
  g.restore();

  // ---- tappeto ----
  const rug = [[-1.3, FLOOR, -3.3], [1.0, FLOOR, -3.3], [1.0, FLOOR, -2.0], [-1.3, FLOOR, -2.0]];
  fill(g, rug, '#cdbda4');
  fill(g, [[-1.18, FLOOR, -3.2], [0.88, FLOOR, -3.2], [0.88, FLOOR, -2.1], [-1.18, FLOOR, -2.1]], '#b89c7a');
  fill(g, [[-1.08, FLOOR, -3.12], [0.78, FLOOR, -3.12], [0.78, FLOOR, -2.18], [-1.08, FLOOR, -2.18]], '#d9cbb4');

  // ---- ombre morbide d'ambiente: spigoli e contatti ----
  soft((q) => {
    q.lineCap = 'round';
    const edge = (a, b, w, col) => { q.strokeStyle = col; q.lineWidth = w; q.beginPath(); q.moveTo(...P(a)); q.lineTo(...P(b)); q.stroke(); };
    edge([-XW, FLOOR, KNEE_Z], [XW, FLOOR, KNEE_Z], 26, 'rgba(70, 50, 30, 0.35)'); // pavimento / parete bassa
    edge([-XW, KNEE_Y, KNEE_Z], [XW, KNEE_Y, KNEE_Z], 22, 'rgba(70, 50, 30, 0.22)'); // parete bassa / falda
    edge([-XW, FLOOR, KNEE_Z], [-XW, FLOOR, NEAR], 40, 'rgba(70, 50, 30, 0.3)');
    edge([XW, FLOOR, KNEE_Z], [XW, FLOOR, NEAR], 40, 'rgba(70, 50, 30, 0.25)');
    edge([-XW, KNEE_Y, KNEE_Z], slope(-XW, T_MAX), 50, 'rgba(70, 50, 30, 0.22)');
    edge([XW, KNEE_Y, KNEE_Z], slope(XW, T_MAX), 50, 'rgba(70, 50, 30, 0.18)');
    // sotto il letto e la pianta
    path(q, [[1.05, FLOOR, -4.0], [3.05, FLOOR, -4.0], [3.05, FLOOR, -1.8], [1.05, FLOOR, -1.8]].map(P));
    q.fillStyle = 'rgba(60, 40, 20, 0.45)'; q.fill();
    const pc = P([-2.3, FLOOR, -3.4]);
    q.fillStyle = 'rgba(60, 40, 20, 0.45)'; q.beginPath(); q.ellipse(pc[0], pc[1], 70, 18, 0, 0, Math.PI * 2); q.fill();
    // ombre morbide delle travi sulla falda (stesso livello: una sola composizione)
    for (const x of RAFTERS) {
      const inner = x > 0 ? x - 0.06 : x + 0.06, far = inner + (x > 0 ? -0.22 : 0.22);
      path(q, [slope(inner, 0), slope(inner, T_MAX), slope(far, T_MAX), slope(far, 0)].map(P));
      q.fillStyle = 'rgba(70, 45, 20, 0.22)'; q.fill();
    }
  }, 'multiply', 10);

  // ---- travi a vista: puntoni lungo la falda ----
  for (const x of RAFTERS) {
    const w = 0.06, d = 0.18;
    const inner = x > 0 ? x - w : x + w; // lato rivolto al centro, visibile
    // luce lungo la trave: più chiara all'altezza della finestra, più scura vicino a chi guarda
    const along = (pt0, pt1, stops) => grad(g, P(pt0), P(pt1), stops);
    const side = [slope(inner, 0), slope(inner, T_MAX), add(slope(inner, T_MAX), INTO_ROOM, d), add(slope(inner, 0), INTO_ROOM, d)];
    fill(g, side, along(slope(inner, 0), slope(inner, T_MAX), [[0, '#7d5532'], [0.4, '#946840'], [1, '#5f3f24']])); // fianco
    const under = [add(slope(x - w, 0), INTO_ROOM, d), add(slope(x + w, 0), INTO_ROOM, d), add(slope(x + w, T_MAX), INTO_ROOM, d), add(slope(x - w, T_MAX), INTO_ROOM, d)];
    fill(g, under, along(slope(x, 0), slope(x, T_MAX), [[0, '#a3754a'], [0.4, '#b4875a'], [1, '#7f5735']])); // faccia sotto
    g.save(); path(g, under.map(P)); g.clip(); // venatura della trave
    for (let k = 0; k < 7; k++) {
      const gx = x - w + 0.01 + r() * (2 * w - 0.02);
      g.strokeStyle = `rgba(70, 40, 18, ${0.1 + r() * 0.12})`; g.lineWidth = 0.6 + r() * 0.8;
      g.beginPath(); g.moveTo(...P(add(slope(gx, 0), INTO_ROOM, d))); g.lineTo(...P(add(slope(gx + (r() - 0.5) * 0.02, T_MAX), INTO_ROOM, d))); g.stroke();
    }
    g.restore();
    // spigolo smussato in luce
    g.strokeStyle = 'rgba(255, 230, 195, 0.25)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(...P(add(slope(inner, 0), INTO_ROOM, d))); g.lineTo(...P(add(slope(inner, T_MAX), INTO_ROOM, d))); g.stroke();
  }

  // ---- finestra da tetto: imbotte, telaio in pino, vetro con cielo ----
  const sides = [
    [open[0], open[1], glass[1], glass[0], '#f3ece0'], // imbotte in basso: in luce
    [open[1], open[2], glass[2], glass[1], '#e2d8c8'],
    [open[3], open[0], glass[0], glass[3], '#ddd2c1'],
    [open[2], open[3], glass[3], glass[2], '#cfc3b0'], // imbotte in alto: in ombra
  ];
  for (const [a, b, cc, d, col] of sides) fill(g, [a, b, cc, d], col);
  const frameIn = 0.075;
  const inset = (p, sx, st) => add(add(p, [sx * frameIn, 0, 0]), [0, S2, S2], st * frameIn);
  const sky = [inset(glass[0], 1, 1), inset(glass[1], -1, 1), inset(glass[2], -1, -1), inset(glass[3], 1, -1)];
  fill(g, glass, '#d3a86f'); // telaio in pino
  fill(g, [inset(glass[0], 0.4, 0.4), inset(glass[1], -0.4, 0.4), inset(glass[2], -0.4, -0.4), inset(glass[3], 0.4, -0.4)], '#c2955c');
  const skyP = sky.map(P);
  fill(g, sky, grad(g, skyP[3], skyP[0], [[0, '#6fa9db'], [0.65, '#a9cfee'], [1, '#d9ebf7']]));
  g.save(); path(g, skyP); g.clip(); // nuvole e riflesso
  for (const [u, v, rr] of [[0.35, 0.35, 70], [0.6, 0.3, 50], [0.5, 0.62, 60]]) {
    const cx = skyP[0][0] + (skyP[1][0] - skyP[0][0]) * u, cy = skyP[3][1] + (skyP[0][1] - skyP[3][1]) * v;
    const cg = g.createRadialGradient(cx, cy, 4, cx, cy, rr);
    cg.addColorStop(0, 'rgba(255,255,255,0.8)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = cg; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  }
  g.fillStyle = grad(g, skyP[0], skyP[2], [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,0.18)'], [0.56, 'rgba(255,255,255,0)']]);
  g.fillRect(0, 0, W, H);
  g.restore();

  // ---- arredi ----
  // pianta a sinistra
  const pot = (y) => [[-2.48, y, -3.4], [-2.12, y, -3.4]];
  // vaso in cotto: sfumatura da cilindro (luce dalla finestra, a destra)
  const potL = P([-2.48, -1.3, -3.4]), potR = P([-2.12, -1.3, -3.4]);
  const cyl = (c0, c1, mid, c2) => grad(g, potL, potR, [[0, c0], [0.55, mid], [0.8, c1], [1, c2]]);
  fill(g, [...pot(-1.5), ...pot(-1.12).reverse()].map(([x, y, z], i) => [x + (i < 2 ? (i ? -0.03 : 0.03) : 0), y, z]), cyl('#7f4429', '#c07a52', '#a35e3c', '#9a5536'));
  fill(g, [[-2.5, -1.12, -3.4], [-2.1, -1.12, -3.4], [-2.1, -1.06, -3.4], [-2.5, -1.06, -3.4]], cyl('#77402a', '#b06c48', '#94513a', '#8c4d33'));
  const base = P([-2.3, -1.08, -3.4]);
  for (let i = 0; i < 16; i++) { // foglie: due toni per foglia (nervatura), le esterne più chiare
    const a = -Math.PI / 2 + (r() - 0.5) * 2.2, len = 70 + r() * 70;
    const tip = [base[0] + Math.cos(a) * len, base[1] + Math.sin(a) * len];
    const lit = Math.cos(a) > 0; // verso la finestra
    const col = lit ? ['#6f8f5c', '#7f9f69'] : ['#3f5a37', '#4d6a43'];
    for (const [k, side] of [[0, -0.35], [1, 0.35]]) {
      g.fillStyle = col[k];
      g.beginPath(); g.moveTo(base[0], base[1]);
      g.quadraticCurveTo(base[0] + Math.cos(a + side) * len * 0.6, base[1] + Math.sin(a + side) * len * 0.6, tip[0], tip[1]);
      g.lineTo(base[0], base[1]);
      g.fill();
    }
  }
  // letto a destra, contro la parete bassa
  const BX0 = 1.15, BX1 = 2.95, BZ0 = -3.95, BZ1 = -1.95, BY = -1.0;
  const vgrad = (y0, y1, z, x, stops) => grad(g, P([x, y0, z]), P([x, y1, z]), stops);
  fill(g, [[BX0, FLOOR, BZ1], [BX0, FLOOR, BZ0], [BX0, -1.36, BZ0], [BX0, -1.36, BZ1]], '#866041'); // base in legno, fianco (in luce)
  fill(g, [[BX0, FLOOR, BZ1], [BX1, FLOOR, BZ1], [BX1, -1.36, BZ1], [BX0, -1.36, BZ1]], vgrad(-1.36, FLOOR, BZ1, 2, [[0, '#6d4b2f'], [1, '#4f3520']])); // base, fronte
  // materasso e piumone: il tessuto prende luce dall'alto e si scurisce verso il basso
  fill(g, [[BX0, -1.36, BZ1], [BX0, -1.36, BZ0], [BX0, BY, BZ0], [BX0, BY, BZ1]], vgrad(BY, -1.36, -3, BX0, [[0, '#ebe6dc'], [1, '#cfc7b8']])); // fianco
  fill(g, [[BX0, -1.36, BZ1], [BX1, -1.36, BZ1], [BX1, BY, BZ1], [BX0, BY, BZ1]], vgrad(BY, -1.36, BZ1, 2, [[0, '#ddd6c9'], [1, '#b9b0a1']])); // fronte
  fill(g, [[BX0, BY, BZ1], [BX0, BY, BZ0], [BX1, BY, BZ0], [BX1, BY, BZ1]],
    grad(g, P([BX0, BY, -3]), P([BX1, BY, -3]), [[0, '#f8f5ef'], [1, '#e3ddd2']])); // sopra
  // pieghe morbide del piumone
  for (const [zf, xf] of [[-3.3, 1.6], [-2.7, 2.3], [-2.25, 1.8]]) {
    const a = P([xf - 0.35, BY, zf]), b = P([xf + 0.45, BY, zf + 0.25]);
    g.strokeStyle = 'rgba(150, 135, 115, 0.22)'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(...a); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 8, ...b); g.stroke();
  }
  // plaid in lana: righe sottili del tessuto
  const plaid = [[BX0, BY + 0.005, -2.9], [BX1, BY + 0.005, -2.9], [BX1, BY + 0.005, BZ1], [BX0, BY + 0.005, BZ1]];
  fill(g, plaid, grad(g, P([BX0, BY, -2.5]), P([BX1, BY, -2.5]), [[0, '#b9bec0'], [1, '#9fa5a8']]));
  g.save(); path(g, plaid.map(P)); g.clip();
  for (let x = BX0; x < BX1; x += 0.05) {
    g.strokeStyle = 'rgba(80, 85, 90, 0.12)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(...P([x, BY, -2.9])); g.lineTo(...P([x, BY, BZ1])); g.stroke();
  }
  g.restore();
  fill(g, [[BX0, BY + 0.005, BZ1], [BX1, BY + 0.005, BZ1], [BX1, BY - 0.12, BZ1], [BX0, BY - 0.12, BZ1]], '#8d9396'); // plaid che ricade
  for (const [x0, x1] of [[1.3, 2.0], [2.08, 2.8]]) { // cuscini, gonfi al centro
    fill(g, [[x0, BY, -3.85], [x1, BY, -3.85], [x1, BY + 0.16, -3.85], [x0, BY + 0.16, -3.85]], vgrad(BY + 0.16, BY, -3.85, x0, [[0, '#fbf9f5'], [1, '#d9d3c8']]));
    fill(g, [[x0, BY + 0.16, -3.85], [x1, BY + 0.16, -3.85], [x1, BY + 0.12, -3.5], [x0, BY + 0.12, -3.5]], '#f1ede6');
  }

  // ---- luce dalla finestra: fascio e macchia di sole sfumati, alone sul soffitto ----
  const SUN = [0.25, -1, 0.35]; // verso: in giù, un po' a destra e verso chi guarda
  const toFloor = (p) => { const k = (p[1] - FLOOR) / -SUN[1]; return [p[0] + SUN[0] * k, FLOOR, p[2] + SUN[2] * k]; };
  const patch = sky.map(toFloor);
  soft((q, s) => {
    // fascio: già molto sfumato, si disegna con un filtro blur extra
    const pts = [...sky, ...patch].map(P);
    q.save(); q.filter = `blur(${Math.round(70 * s)}px)`;
    path(q, hull2(pts));
    const top = P(add(slope(0, T1), INTO_ROOF, REVEAL)), bot = P(patch[0]);
    q.fillStyle = grad(q, top, bot, [[0, 'rgba(255, 240, 210, 0.75)'], [1, 'rgba(255, 240, 210, 0.4)']]);
    q.fill();
    q.filter = `blur(${Math.round(18 * s)}px)`;
    path(q, patch.map(P)); q.fillStyle = 'rgba(255, 238, 205, 0.75)'; q.fill();
    q.restore();
    const rg = q.createRadialGradient(winCenter[0], winCenter[1], 20, winCenter[0], winCenter[1], 520);
    rg.addColorStop(0, 'rgba(255, 250, 238, 0.5)'); rg.addColorStop(1, 'rgba(255, 250, 238, 0)');
    q.fillStyle = rg; q.fillRect(0, 0, W, H);
    // riflesso della finestra sul pavimento a olio: immagine speculare, molto sfumata
    q.save(); path(q, floorPts.map(P)); q.clip();
    q.filter = `blur(${Math.round(30 * s)}px)`;
    path(q, sky.map(([x, y, z]) => [x, 2 * FLOOR - y, z]).map(P));
    q.fillStyle = 'rgba(225, 235, 245, 0.35)'; q.fill();
    q.restore();
  }, 'screen', 6);
  // luce che cala allontanandosi dalla finestra (le zone vicine a chi guarda sono in penombra)
  const fall = g.createRadialGradient(winCenter[0], winCenter[1] + 120, 150, winCenter[0], winCenter[1] + 120, 1150);
  fall.addColorStop(0, 'rgba(255,255,255,0)'); fall.addColorStop(0.6, 'rgba(205, 190, 170, 0.25)'); fall.addColorStop(1, 'rgba(120, 95, 70, 0.5)');
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = fall; g.fillRect(0, 0, W, H); g.restore();
  // colori un po' meno saturi, come in fotografia
  g.save(); g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.18; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.restore();
  // grana fine (intonaco, tessuti, foto)
  const grain = document.createElement('canvas'); grain.width = grain.height = 160;
  {
    const gq = grain.getContext('2d'), id = gq.createImageData(160, 160);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (r() - 0.5) * 70; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    gq.putImageData(id, 0, 0);
  }
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.16; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, H); g.restore();
  return c;
}

// involucro convesso di punti 2D
function hull2(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cross(up.at(-2), up.at(-1), q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

