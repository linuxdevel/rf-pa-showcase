// Copyright (c) 2026 LA8OGA. All rights reserved.
import * as T from './vendor/three.bundle.js';

const stage = document.getElementById('stage');
const note = document.getElementById('stage-note');
const bar = document.getElementById('views');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Camera directions. The front of the box looks towards +z.
const VIEWS = {
  corner: [-0.55, 0.42, 1], front: [0, 0.06, 1], back: [0, 0.06, -1],
  left: [-1, 0.06, 0], right: [1, 0.06, 0], top: [0, 1, 0.001], rearcorner: [0.5, 0.42, -1],
};

function start() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.8;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Rotatable 3D model of the outside of the amplifier. Use the buttons below to choose a side.');

  const scene = new T.Scene();
  scene.environment = new T.PMREMGenerator(renderer).fromScene(new T.RoomEnvironment(), 0.04).texture;
  const key = new T.DirectionalLight(0xffffff, 2.6);

  const camera = new T.PerspectiveCamera(28, 1, 0.1, 60);
  key.position.set(-2.5, 5, 1);       // the lamp follows the viewer, so every side is lit
  camera.add(key, key.target);
  key.target.position.set(0, 0, -10);
  scene.add(camera);
  const controls = new T.OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableZoom = false;      // the page keeps the scroll wheel; + and - zoom
  controls.enableDamping = !calm;
  canvas.style.touchAction = 'pan-y'; // up and down still scrolls the page on a phone

  let zoom = 1, queued = false, moving = 0;
  const fit = () => {                 // distance at which the whole box is in view from any side
    const half = Math.tan((camera.fov * Math.PI) / 360);
    return Math.max(3.5 / (half * camera.aspect), 2.75 / half) / zoom;
  };
  const draw = () => {
    queued = false;
    const more = controls.update();
    renderer.render(scene, camera);
    if (more) ask();
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  const setDistance = () => { camera.position.setLength(fit()); ask(); };

  function look(name) {
    const from = new T.Spherical().setFromVector3(camera.position);
    const to = new T.Spherical().setFromVector3(new T.Vector3(...VIEWS[name]));
    let turn = to.theta - from.theta;
    turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
    const id = ++moving, t0 = performance.now(), span = calm ? 0 : 650;
    const step = (now) => {
      if (id !== moving) return;
      const k = span ? Math.min(1, Math.max(0, (now - t0) / span)) : 1, e = 1 - (1 - k) ** 3;
      camera.position.setFromSphericalCoords(fit(), from.phi + (to.phi - from.phi) * e, from.theta + turn * e);
      camera.lookAt(0, 0, 0);
      ask();
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;             // not laid out yet
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    setDistance();
  }

  const mark = (name) => bar.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === name)));
  controls.addEventListener('change', ask);
  controls.addEventListener('start', () => { moving++; mark(null); });
  bar.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.view) { mark(b.dataset.view); look(b.dataset.view); }
    if (b.dataset.zoom) { zoom = Math.min(2.4, Math.max(0.8, zoom * Number(b.dataset.zoom))); setDistance(); }
  });

  new T.GLTFLoader().load('model/amplifier.glb', (g) => {
    scene.add(g.scene);
    g.scene.traverse((o) => {
      if (o.name !== 'screen' || !o.material) return;
      o.material.emissiveMap = o.material.map;
      o.material.emissive.set(0xffffff);
      o.material.emissiveIntensity = 0.75;
      o.material.color.set(0x000000);
    });
    const wanted = new URLSearchParams(location.search).get('view');
    const first = VIEWS[wanted] ? wanted : 'corner';
    camera.position.set(...VIEWS[first]);
    mark(first);
    stage.append(canvas);
    resize();
    new ResizeObserver(resize).observe(stage);
    stage.classList.add('live');
    bar.hidden = false;
    note.textContent = 'Drag to turn it.';
  }, undefined, () => { note.textContent = 'The 3D model could not be loaded. The pictures below show every side.'; });
}

try { start(); } catch { note.textContent = 'This browser cannot show 3D. The pictures below show every side.'; }
