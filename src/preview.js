import './styles/base.css';
import { Box3 } from 'three';
import { createStage, studioBackground } from './scene/stage.js';
import { createWindow } from './scene/window.js';
import { REFERENCE_VIEW, referencePose, explodedPose } from './scene/poses.js';
import { images } from './config.js';
import { it } from './content/it.js';

const P = it.preview;
document.getElementById('t').textContent = P.title;
document.getElementById('n').textContent = P.note;
document.getElementById('c1').textContent = P.reference;
document.getElementById('c2').textContent = P.mounted;
document.getElementById('c3').textContent = P.overlay;
document.getElementById('c4').textContent = P.exploded;
for (const id of ['ref', 'ref2']) {
  const img = document.getElementById(id);
  img.src = images.reference;
  img.alt = P.reference;
}

// Montato e sovrapposizione: stessa camera, prospettiva e posa calcolate sulla foto
function referenceView(id, { background, shadow }) {
  const stage = createStage(document.getElementById(id), {
    fov: REFERENCE_VIEW.fov, shadow, background: background ? studioBackground() : null,
  });
  const w = createWindow();
  w.root.quaternion.copy(referencePose());
  stage.scene.add(w.root);
  stage.camera.position.set(...REFERENCE_VIEW.camera);
  return stage;
}

function explodedView(id) {
  const stage = createStage(document.getElementById(id), { fov: 26, background: studioBackground() });
  const w = createWindow();
  w.root.quaternion.copy(explodedPose());
  w.setExplode(1);
  w.setBlind(0.75);
  stage.scene.add(w.root);
  stage.camera.position.set(0, 0.05, 4.1);
  stage.camera.lookAt(0, 0, 0);
  stage.ground.position.y = -0.78;
  return stage;
}

const stages = [
  referenceView('mounted', { background: true, shadow: true }),
  referenceView('overlay', { background: false, shadow: false }),
  explodedView('exploded'),
];
// Verifica: spazi tra strati nell'esploso (devono essere uguali e positivi)
{
  const probe = createWindow();
  probe.setExplode(1);
  probe.setBlind(0.75);
  probe.root.updateMatrixWorld(true);
  const z = ['cladding', 'glass', 'wood', 'blind'].map((n) => {
    const b = new Box3().setFromObject(probe.layers[n]);
    return [n, b.min.z, b.max.z];
  });
  const gaps = z.slice(1).map((l, i) => `${z[i][0]}→${l[0]}: ${((z[i][1] - l[2]) * 100).toFixed(1)} cm`);
  console.log('Spazi esploso:', gaps.join(' | '));
}

const renderAll =() => stages.forEach((s) => { s.resize(); s.render(); });
addEventListener('resize', renderAll);
renderAll();
window.__ready = true;
