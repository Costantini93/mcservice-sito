// Pose della finestra e inquadrature.
import * as THREE from 'three';

// Inquadratura di finestra-montata.jpg (1376 x 768), calcolata facendo coincidere
// 12 punti chiave del modello con la foto (errore medio circa 14 px).
// La finestra sta nell'origine; la camera guarda lungo -Z senza ruotare.
export const REFERENCE_VIEW = {
  aspect: 1376 / 768,
  fov: 20.64,
  euler: [-0.8855, -0.4186, -0.5304], // XYZ
  camera: [-0.312, -0.0593, 3.3414],
};

export const referencePose = () =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(...REFERENCE_VIEW.euler, 'XYZ'));

// Pose definite dagli assi in spazio camera (x destra, y alto, z verso chi guarda)
export function fromAxes(widthDir, heightDir) {
  const y = new THREE.Vector3(...heightDir).normalize();
  const xr = new THREE.Vector3(...widthDir);
  const x = xr.sub(y.clone().multiplyScalar(xr.dot(y))).normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}
// più di fianco del riferimento, così la separazione lungo l'asse del vetro si legge bene
export const explodedPose = () => fromAxes([0.62, -0.12, 0.78], [0.28, 0.86, -0.42]);

// ---------- viaggio di scroll ----------
// TETTO: la finestra montata nella falda di coppi (scene/roof.js), inclinata con la falda:
// il colmo si allontana (rotazione attorno a x) e la falda è vista un po' di sbieco.
// Quando arriverà tetto.jpg questi valori vanno ricalcolati sulla foto (come REFERENCE_VIEW).
export const ROOF_VIEW = { fov: 30, cameraZ: 3.7, cameraY: 0 };
export const roofPose = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.62, -0.22, -0.04, 'XYZ'));
// STRATI: tre quarti, scelti perché gli strati separati non si coprano l'un l'altro.
// Schermo orizzontale: la pila si allunga verso sinistra-avanti (i testi stanno a sinistra).
// Schermo verticale: la pila si allunga verso l'alto e un po' di lato (i testi stanno sotto).
export const layersPose = (portrait = false) => portrait
  ? fromAxes([0.75, 0, 0.66], [0.05, 0.4, -0.92]) // scelta misurando: +31% rispetto alla precedente
  : fromAxes([0.5, 0, 0.87], [0.05, 0.97, -0.25]);
// ATTRAVERSAMENTO: quasi di fronte, per passare dentro le aperture degli strati
export const crossPose = () => fromAxes([1, 0, 0.12], [0, 1, -0.08]);
