import 'lenis/dist/lenis.css';
import './styles/base.css';
import './styles/site.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { company, images, colors, requests } from './config.js';
import { it } from './content/it.js';
import { createStage, compileScene, webglAvailable } from './scene/stage.js';
import { createBackdrop } from './scene/backdrop.js';
import { createWindow, loadWindowAsset } from './scene/window.js';
import { createJourney } from './journey.js';
import { createRoof } from './scene/roof.js';
import { createSkyLights, createGlint } from './scene/sky.js';
import { setupRequest } from './request.js';

gsap.registerPlugin(ScrollTrigger);

// ---------- testi da src/content/it.js ----------
const get = (path) => path.split('.').reduce((o, k) => o?.[k], it);
document.title = it.meta.title;
document.querySelector('meta[name="description"]').content = it.meta.description;
for (const node of document.querySelectorAll('[data-t]')) {
  const key = node.dataset.t;
  node.textContent = key === 'company' ? company.name : get(key) ?? `[testo mancante: ${key}]`;
}
// ---------- vantaggi e passi: schede che compaiono scorrendo ----------
for (const list of document.querySelectorAll('[data-list]')) {
  for (const { title, text } of get(list.dataset.list) ?? []) {
    const li = document.createElement('li');
    li.className = 'card-info reveal';
    li.append(
      Object.assign(document.createElement('h3'), { textContent: title }),
      Object.assign(document.createElement('p'), { textContent: text }),
    );
    list.append(li);
  }
}
// senza IntersectionObserver o con "riduci movimento" sono subito visibili
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); reveal.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const node of document.querySelectorAll('.reveal')) { node.classList.add('is-waiting'); reveal.observe(node); }
}

// ---------- dati aziendali da src/config.js ----------
for (const node of document.querySelectorAll('[data-c]')) node.textContent = company[node.dataset.c] ?? '';
// a capo dopo la prima virgola (indirizzo: via e numero, poi CAP e città)
for (const node of document.querySelectorAll('[data-break]')) {
  const [first, ...rest] = node.textContent.split(', ');
  if (rest.length) node.replaceChildren(`${first},`, document.createElement('br'), rest.join(', '));
}
for (const node of document.querySelectorAll('[data-placeholder]')) node.placeholder = get(node.dataset.placeholder) ?? '';
for (const node of document.querySelectorAll('[data-t-label]')) node.setAttribute('aria-label', get(node.dataset.tLabel) ?? '');
const hrefs = { phone: company.phoneHref, whatsapp: company.whatsappHref, email: `mailto:${company.email}`, maps: company.mapsHref, instagram: company.instagram };
for (const node of document.querySelectorAll('[data-href]')) node.href = hrefs[node.dataset.href];
for (const node of document.querySelectorAll('[data-img]')) {
  node.src = images[node.dataset.img]; node.alt = node.dataset.alt ? get(node.dataset.alt) ?? '' : '';
}
const logo = document.querySelector('.brand-logo');
if (company.logo) {
  // il logo contiene già il nome: il testo resta solo per i lettori di schermo (logo con alt vuoto,
  // così il nome non si legge due volte). Se il file manca, torna visibile il nome scritto.
  const name = logo.nextElementSibling;
  logo.src = company.logo; logo.hidden = false; name.classList.add('sr-only');
  logo.onerror = () => { logo.hidden = true; name.classList.remove('sr-only'); };
}

// ---------- galleria "I nostri lavori" con foto ingrandibile ----------
const galleryList = document.querySelector('.gallery');
const lightbox = document.querySelector('.lightbox');
const lightboxImg = lightbox.querySelector('img');
const lightboxText = lightbox.querySelector('.lightbox-caption');
for (const [key, src] of Object.entries(images.gallery)) {
  const alt = it.gallery.items[key] ?? '';
  const li = document.createElement('li');
  const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'thumb' });
  btn.setAttribute('aria-label', `${it.gallery.open}: ${alt}`);
  btn.append(Object.assign(document.createElement('img'), { src, alt: '', loading: 'lazy', decoding: 'async' }));
  // didascalia (intervento, zona, prima/dopo): compare solo se compilata in content/it.js
  const { intervento = '', zona = '', fase = '' } = it.gallery.captions[key] ?? {};
  const caption = [fase, intervento, zona].map((s) => s.trim()).filter(Boolean).join(' · ');
  btn.addEventListener('click', () => { lightboxImg.src = src; lightboxImg.alt = alt; lightboxText.textContent = caption; lightboxText.hidden = !caption; lightbox.showModal(); });
  li.append(btn);
  if (caption) li.append(Object.assign(document.createElement('p'), { className: 'thumb-caption', textContent: caption }));
  galleryList.append(li);
}
lightbox.querySelector('button').addEventListener('click', () => lightbox.close());

// ---------- richiesta di sopralluogo ----------
setupRequest(document.querySelector('.request'), { texts: it.request, whatsappHref: requests.whatsappHref });
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });

const captions = {};
for (const node of document.querySelectorAll('.caption')) {
  const c = it.layers[node.dataset.layer];
  node.innerHTML = '';
  const kicker = Object.assign(document.createElement('p'), { className: 'kicker', textContent: c.kicker });
  const h2 = Object.assign(document.createElement('h2'), { textContent: c.title });
  const p = Object.assign(document.createElement('p'), { className: 'text' });
  // a capo voluto su schermo largo; lo spazio serve quando il CSS lo nasconde (telefono)
  c.text.forEach((line, i) => { if (i) p.append(document.createElement('br'), ' '); p.append(line); });
  node.append(kicker, h2, p);
  captions[node.dataset.layer] = node;
}
// ---------- scroll fluido ----------
const lenis = new Lenis({ anchors: true });
lenis.on('scroll', ScrollTrigger.update);
lenis.on('scroll', () => updateTopbar());
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
// pulsanti "Richiedi un sopralluogo": il titolo del modulo arriva appena sotto la barra in alto
const requestSection = document.getElementById('sopralluogo');
for (const link of document.querySelectorAll('a[href="#sopralluogo"]')) {
  link.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    const gap = document.querySelector('.topbar').getBoundingClientRect().bottom + 16;
    const top = requestSection.querySelector('h2').getBoundingClientRect().top;
    lenis.scrollTo(top + scrollY - gap, { force: true, onComplete: () => requestSection.focus({ preventScroll: true }) });
  });
}

// ---------- indicatore circolare e Salta intro ----------
// Facoltativi: se mancano nella pagina il sito e il 3D partono comunque (un elemento assente
// aveva bloccato tutto lo script, e con lui la scena).
const progressEl = document.querySelector('.progress');
const bar = progressEl?.querySelector('.bar');
const ui = document.querySelector('.journey-ui');
progressEl?.setAttribute('aria-label', it.journey.progressLabel);
const CIRC = 2 * Math.PI * 20;
let percent = -1;
function onProgress(p) {
  if (bar) bar.style.strokeDashoffset = (CIRC * (1 - p)).toFixed(2);
  const now = Math.round(p * 100);
  if (now !== percent) progressEl?.setAttribute('aria-valuenow', percent = now); // si scrive solo se cambia
  // spariscono anche quando compare il testo della mansarda, per non coprirlo
  ui?.classList.toggle('done', p > Math.min(0.995, journey3D?.roomTextAt ?? 1));
}
// barra in alto con fondo pieno quando il corpo del sito arriva sotto di lei
const topbar = document.querySelector('.topbar');
const bodyStart = document.querySelector('.after .panel'); // il primo riquadro che sale sotto la barra
// La posizione si misura solo quando cambia l'impaginazione: leggerla a ogni scroll obbligava il
// browser a ricalcolare gli stili in mezzo all'animazione.
let solidFrom = Infinity;
const updateTopbar = () => topbar?.classList.toggle('solid', scrollY > solidFrom);
const measureTopbar = () => {
  if (topbar && bodyStart) solidFrom = bodyStart.getBoundingClientRect().top + scrollY - topbar.getBoundingClientRect().bottom;
  updateTopbar();
};
ScrollTrigger.addEventListener('refresh', measureTopbar);
addEventListener('load', measureTopbar);
measureTopbar();
const after = document.getElementById('dopo-intro');
document.querySelector('.skip')?.addEventListener('click', () => {
  // fine esatta del viaggio (la sezione successiva comincia a salire un po' prima)
  const intro = document.getElementById('intro');
  lenis.scrollTo(intro.offsetTop + intro.offsetHeight - innerHeight, { immediate: true, force: true });
  after?.focus({ preventScroll: true });
});

// ---------- se il 3D non parte: immagine fissa della finestra al posto del vuoto ----------
function showStaticWindow(reason) {
  if (reason) console.warn('3D non disponibile, mostro l’immagine fissa:', reason);
  document.documentElement.classList.add('no-webgl');
  const sticky = document.querySelector('.intro-sticky');
  if (sticky && !sticky.querySelector('.static-window')) {
    const img = Object.assign(document.createElement('img'), {
      className: 'static-window', src: images.reference, alt: it.fallback.windowAlt, decoding: 'async',
    });
    sticky.append(img);
  }
  ScrollTrigger.refresh();
}

// ---------- scena 3D ----------
async function start3D() {
  const canvas = document.getElementById('scene');
  canvas.style.visibility = 'hidden'; // finché non è pronta si vede l'immagine di attesa
  const stage = createStage(canvas, { fov: 30, shadow: true, lightShadows: matchMedia('(pointer: coarse)').matches });
  stage.renderer.localClippingEnabled = true; // taglio della finestra sul piano del tetto (journey.js)
  stage.renderer.shadowMap.autoUpdate = false; // vedi journey.apply
  // modello della finestra (public/models/finestra_bilico.glb, ~0,6 MB): la scena parte quando è arrivato
  const win = createWindow(await loadWindowAsset());
  stage.scene.add(win.root);
  stage.ground.position.y = -0.75;
  // sfondi: foto se ci sono (config.js), altrimenti falda di coppi e mansarda disegnate
  const backdrop = createBackdrop({ base: colors.background, tiles: false }); // il tetto è la falda 3D
  backdrop.load('roof', images.roof);
  // mansarda: la foto adatta all'orientamento dello schermo (si cambia anche ruotando il telefono)
  const loadRoom = () => backdrop.load('room', (innerWidth < innerHeight && images.roomPortrait) || images.room);
  loadRoom();
  backdrop.setAspect(stage.camera.aspect);
  stage.scene.add(backdrop.mesh);
  // falda di coppi 3D in cui è montata la finestra (prima schermata)
  // la falda sfuma direttamente nel cielo dello sfondo (stesse uniform)
  const roof = createRoof({ background: colors.background, sky: backdrop.uniforms, flashing: win.flashing });
  stage.scene.add(roof.group);

  // cielo degli strati: luci che cambiano con il cielo e riflesso di sole sul vetro
  const skyLights = createSkyLights(stage);
  const glint = createGlint(win);

  const journey = createJourney({
    stage, win, backdrop, roof, skyLights, glint, onProgress,
    el: { intro: document.getElementById('intro'), after: document.getElementById('dopo-intro'), roomText: document.querySelector('.room-text'), hero: document.querySelector('.hero'), scrim: document.querySelector('.scrim'), topbar, captions },
  });

  // foto arrivata: la si carica subito nella scheda grafica (non al primo momento in cui serve)
  backdrop.onChange = () => {
    for (const k of ['uRoof', 'uRoom']) { const t = backdrop.uniforms[k].value; if (t) stage.renderer.initTexture(t); }
    // solo un nuovo disegno: la foto non sposta niente. (Prima qui si rimisurava tutto: se la foto
    // arrivava a pagina già scrollata oltre l'intro, la finestra veniva rimpicciolita.)
    journey.redraw();
  };
  // Ridimensionamento. Su telefono la barra degli indirizzi che entra o esce cambia solo l'altezza
  // della finestra (la scena e l'intro usano altezze fisse in vh): in quel caso non si ricalcola
  // nulla, così l'animazione non salta. Si ricalcola quando cambia la larghezza (rotazione) o su
  // computer.
  const touch = matchMedia('(pointer: coarse)');
  let lastW = innerWidth, lastH = innerHeight;
  addEventListener('resize', () => {
    const w = innerWidth, h = innerHeight;
    if (touch.matches && w === lastW && Math.abs(h - lastH) < 200) return;
    lastW = w; lastH = h;
    stage.resize(); backdrop.setAspect(stage.camera.aspect); loadRoom(); journey.invalidate(); ScrollTrigger.refresh();
  });
  // con il carattere definitivo le didascalie cambiano altezza: la zona della finestra
  // si misura di nuovo una volta, appena il carattere è pronto (di solito prima del primo scroll)
  document.fonts?.ready.then(() => journey.invalidate());
  // Tutto pronto prima di mostrare la scena: shader compilati senza bloccare la pagina, poi texture,
  // ombre e i momenti principali del viaggio (journey.prewarm). Solo alla fine si scopre il canvas.
  const nextFrame = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
  await compileScene(stage);
  await nextFrame();
  await journey.prewarm(nextFrame);
  canvas.style.visibility = '';
  // l'immagine di attesa si toglie dopo che il disegno è arrivato sullo schermo
  nextFrame().then(nextFrame).then(() => { document.querySelector('.poster')?.remove(); journey.greet(); });
  // Pioggia: si anima solo mentre è visibile, a 30 fotogrammi al secondo (leggera sul telefono),
  // e mai con "riduci movimento" (resta ferma).
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let lastRain = 0;
  // Se gli fotogrammi consecutivi sono lenti (sotto circa 45 al secondo) si abbassa la risoluzione
  // del disegno, un gradino per volta fino a 1. Non risale: cambiare avanti e indietro si noterebbe.
  let ratio = stage.renderer.getPixelRatio();
  let last = 0, sum = 0, count = 0;
  const tick = (time) => {
    if (journey.rainActive && !reduceMotion.matches && !document.hidden && time - lastRain >= 1 / 30) {
      lastRain = time;
      backdrop.setTime(time);
      journey.markDirty();
    }
    if (journey.offscreen || !journey.consumeDirty()) { last = 0; return; }
    if (last && time - last < 0.5) { sum += time - last; count++; }
    last = time;
    if (count >= 30) {
      if (sum / count > 0.022 && ratio > 1) {
        ratio = Math.max(1, ratio - 0.25);
        stage.renderer.setPixelRatio(ratio);
        last = 0;
      }
      sum = count = 0;
    }
    try { stage.render(); } catch (e) { gsap.ticker.remove(tick); stop3D(e); }
  };
  gsap.ticker.add(tick);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gsap.ticker.remove(tick); stop3D('contesto WebGL perso'); });
  window.__site = { lenis, journey, stage, win, roof, backdrop };
  return journey;
}
let journey3D = null;
function stop3D(reason) {
  journey3D?.timeline?.kill();
  ScrollTrigger.getAll().forEach((t) => t.kill()); // anche quelli creati prima di un errore a metà avvio
  // i testi tornano nello stato di partenza, senza animazione
  gsap.set(['.hero', '.scrim'], { clearProps: 'all' });
  gsap.set(['.caption', '.room-text'], { clearProps: 'all' });
  showStaticWindow(reason);
}
if (!webglAvailable()) showStaticWindow('WebGL non supportato');
else {
  // il modello arriva in modo asincrono: un errore (anche di caricamento) porta all'immagine fissa
  start3D().then((j) => { journey3D = j; }, stop3D);
}

window.__ready = true;
