// The car in the hero: a real sports car turning on a polished showroom floor, with Jack's jobs pinned to the parts
// he works on. A still render (images/car-hero-poster.*) shows first and stays for anyone with reduced
// motion, data saver on, or no WebGL.
// Model: "Ferrari 458 Italia" by vicent091036, CC BY 4.0 (as shipped with the three.js examples),
// badges removed; at load it's dressed like a blue 488 Spider: bright blue paint, dark wheels, yellow calipers. Its baked floor shadow is models/car-shadow.png.
import * as THREE from './vendor/three/three.module.min.js';
import { GLTFLoader } from './vendor/three/GLTFLoader.min.js';
import { MeshoptDecoder } from './vendor/three/meshopt_decoder.module.js';

const stage = document.querySelector('[data-car]');
const still = window.matchMedia('(prefers-reduced-motion: reduce)');
const saveData = navigator.connection && navigator.connection.saveData;
const posterMode = window.__carPoster === true; // used once to render the still poster

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}

// Phones and small or low-power devices get a lighter scene: no floor reflection and a lower resolution.
const lite = !posterMode && (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4);

// Start only once the page itself has loaded and the browser is idle, so the 3D set-up never stalls the
// first paint or the first scroll. The poster shows meanwhile.
function whenQuiet(fn) {
  const idle = () => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });
}
if (stage && (posterMode || (!still.matches && !saveData && webglOK()))) { if (posterMode) start(); else whenQuiet(start); }

function start() {
  const toggle = document.querySelector('[data-car-toggle]');
  const hint = document.querySelector('[data-car-hint]');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: posterMode });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // fewer taps per pixel than the soft variant
  renderer.shadowMap.autoUpdate = false; // nothing in the scene moves (the camera does), so shadows are drawn once
  const canvas = renderer.domElement;
  canvas.className = 'car__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio(), 0.02).texture;
  scene.environmentIntensity = 1.0;

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  // Lights: one overhead key that casts real shadows (the car shades its own arches, sills and cabin)
  // and a faint rim from behind. The dark studio environment does the reflections.
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(1.5, 8, 2.5);
  key.castShadow = true;
  const sm = lite ? 1024 : 2048; key.shadow.mapSize.set(sm, sm); // lighter on phones
  Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 16 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  const back = new THREE.DirectionalLight(0xdfe9f2, 0.5); back.position.set(-4, 3, -6); scene.add(back);


  scene.add(key);
  const pivot = new THREE.Group(); scene.add(pivot);

  // ---- Framing: fit the turning car tightly into whatever shape the stage is ----
  const look = new THREE.Vector3(0, 0.3, 0);
  const ELEV = THREE.MathUtils.degToRad(8);
  let carTop = 1.2, carRadius = 2.1;
  const fitPts = [];
  function buildFitPoints() {
    fitPts.length = 0;
    // the car from every angle it turns through, plus a little of its reflection on the floor
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2, c = Math.cos(a) * carRadius * 0.86, z = Math.sin(a) * carRadius * 0.86;
      fitPts.push(new THREE.Vector3(c, -0.32, z), new THREE.Vector3(c, carTop, z));
    }
  }
  buildFitPoints();
  const tmp = new THREE.Vector3();
  // The car, its lights and its shadows stand still; the camera walks round it. On screen that reads as the
  // car turning, but the shadows can be drawn once instead of every frame.
  let camD = 9;
  function placeCamera(d, a = 0) {
    const r = Math.cos(ELEV) * d;
    camera.position.set(-Math.sin(a) * r, look.y + Math.sin(ELEV) * d, Math.cos(a) * r);
    camera.lookAt(look);
    camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  }
  function fit() {
    let d = 9;
    look.set(0, carTop * 0.32, 0);
    for (let k = 0; k < 6; k++) {
      placeCamera(d);
      let xMax = 0, yMin = 1e9, yMax = -1e9;
      fitPts.forEach((p) => { tmp.copy(p).project(camera); xMax = Math.max(xMax, Math.abs(tmp.x)); yMin = Math.min(yMin, tmp.y); yMax = Math.max(yMax, tmp.y); });
      const need = Math.max(xMax, (yMax - yMin) / 2) / 0.95;
      // shift the aim so the picture sits centred top to bottom
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * d;
      look.y += ((yMax + yMin) / 2) * halfH * 0.9;
      d *= need;
    }
    camD = d;
    placeCamera(d, angle);
  }

  let maxDpr = lite ? 1.5 : 1.75; // starting sharpness; steps down on its own if frames run slow
  let dropReflection = null;
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    fit();
    renderer.shadowMap.needsUpdate = true;
    render();
  }
  new ResizeObserver(size).observe(stage);

  // ---- Spin: auto-rotates; drag flicks it round, then it eases back to its own pace ----
  const BASE = 0.3; // radians per second
  let angle = posterMode ? (window.__carAngle ?? -2.55) : -1.3, speed = posterMode ? 0 : 3.0, paused = false;
  let dragging = false, lastX = 0, lastT = 0, dragVel = 0;

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastT = performance.now(); dragVel = 0;
    canvas.setPointerCapture(e.pointerId); stage.classList.add('is-grabbing');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now(), dx = e.clientX - lastX;
    angle += dx * 0.009;
    dragVel = (dx * 0.009) / Math.max(1, now - lastT) * 1000;
    lastX = e.clientX; lastT = now; wake();
  });
  const endDrag = () => { if (!dragging) return; dragging = false; speed = Math.max(-6, Math.min(6, dragVel)); stage.classList.remove('is-grabbing'); };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);

  if (toggle) {
    toggle.addEventListener('click', () => {
      paused = !paused;
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.querySelector('[data-car-label]').textContent = paused ? 'Play spin' : 'Pause spin';
      wake();
    });
  }

  // Only draw while the hero is on screen and the tab is visible.
  let onScreen = true, raf = 0, prev = 0;
  new IntersectionObserver((en) => { onScreen = en[0].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(stage);
  document.addEventListener('visibilitychange', wake);
  still.addEventListener('change', (e) => { if (e.matches) { paused = true; speed = 0; if (toggle) toggle.setAttribute('aria-pressed', 'true'); } });

  function wake() { if (!raf && onScreen && !document.hidden && !posterMode) { prev = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    const target = paused || overHot ? 0 : BASE;
    if (!dragging) {
      speed += (target - speed) * Math.min(1, dt * 1.6);
      angle += speed * dt;
    }
    render();
    if (!dragging) watchSpeed(dt);
    const moving = dragging || Math.abs(speed - target) > 0.002 || target !== 0;
    if (moving && onScreen && !document.hidden) raf = requestAnimationFrame(tick);
  }
  // If frames keep running slow on any device, lighten the load step by step until the spin is smooth:
  // first the floor reflection goes, then the picture renders a little smaller (never below 1x).
  let slow = 0, frames = 0, warm = 30;
  function watchSpeed(dt) {
    if (warm > 0) { warm--; return; } // ignore the first frames while everything settles
    if (maxDpr <= 1 && !dropReflection) return;
    frames++; if (dt > 0.022) slow++;
    if (frames >= 40) {
      if (slow > 12) {
        if (dropReflection) dropReflection();
        else { maxDpr = Math.max(1, maxDpr - 0.25); size(); }
      }
      frames = 0; slow = 0;
    }
  }
  function render() {
    placeCamera(camD, angle);
    renderer.render(scene, camera);
    placeHotspots();
  }

  // ---- Hotspots: what Jack does, pinned to the part of the car it's for. They fade as the part turns away. ----
  // Each one is a link to that job on the services page; pointing at one stops the car so it's easy to click.
  // Kept out of the tab order and hidden from screen readers: the same links are in the list of jobs below.
  const HOTS = [
    // p: where it sits on the body, measured once from the model (so phones don't have to ray-cast it)
    { text: 'Machine polish', p: [0, 0.6628, -1.44], n: [0, 0.55, -0.84], href: 'services.html#polish' },
    { text: 'Hand wash, wheels too', p: [-0.7768, 0.3159, -1.0193], n: [-1, 0, 0], href: 'services.html#exterior' },
    { text: 'Interior vacuum & shampoo', p: [0.3386, 0.7854, 0.24], n: [0.55, 0.83, 0], href: 'services.html#interior' },
    { text: 'Clay bar & hand wax', p: [0, 0.8458, 1.6], n: [0, 0.6, 0.8], href: 'services.html#clay-bar' },
  ];
  let overHot = 0; // how many hotspots the pointer is on
  const layer = document.createElement('div');
  layer.className = 'hots'; layer.setAttribute('aria-hidden', 'true');
  HOTS.forEach((h) => {
    h.el = document.createElement('a'); h.el.className = 'hot';
    h.el.href = h.href; h.el.tabIndex = -1;
    h.el.addEventListener('pointerenter', () => { overHot++; speed = 0; stage.classList.add('is-holding'); wake(); });
    h.el.addEventListener('pointerleave', () => { overHot = Math.max(0, overHot - 1); if (!overHot) stage.classList.remove('is-holding'); wake(); });
    h.el.innerHTML = '<span class="hot__dot"></span><span class="hot__label"></span>';
    h.el.lastChild.textContent = h.text;
    h.normal = new THREE.Vector3().fromArray(h.n).normalize();
    h.point = new THREE.Vector3().fromArray(h.p);
    layer.appendChild(h.el);
  });
  const wn = new THREE.Vector3(), wp = new THREE.Vector3(), toCam = new THREE.Vector3();
  let hotsReady = false;
  function placeHotspots() {
    if (!hotsReady) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    HOTS.forEach((hs) => {
      if (!hs.point) { hs.el.classList.remove('is-on'); return; }
      wp.copy(hs.point);
      wn.copy(hs.normal);
      toCam.copy(camera.position).sub(wp).normalize();
      const f = wn.dot(toCam);
      wp.project(camera);
      const x = (wp.x + 1) / 2 * w, y = (1 - wp.y) / 2 * h;
      // shown only while its part faces you: a clean fade in or out, never left half-there when the spin pauses
      hs.el.classList.toggle('is-on', f > 0.3 && x > 40 && x < w - 40);
      hs.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      hs.el.classList.toggle('is-flip', x > w * 0.62); // labels near the right edge open to the left
      hs.el.classList.toggle('is-below', y < 72);      // and near the top, they hang below the dot
    });
  }

  // ---- Load the car ----
  const loader = new GLTFLoader();
  if (MeshoptDecoder.useWorkers) MeshoptDecoder.useWorkers(2); // unpack the model off the main thread
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load('models/car.glb', async (gltf) => {
    const car = gltf.scene;
    paint(car);

    // Normalise: 4 units nose to tail, centred, wheels on the floor.
    const box = new THREE.Box3().setFromObject(car, true);
    const s = box.getSize(new THREE.Vector3());
    const scale = 4.0 / Math.max(s.x, s.z);
    const holder = new THREE.Group();
    holder.add(car);
    holder.scale.setScalar(scale);
    const c = box.getCenter(new THREE.Vector3());
    car.position.set(-c.x, -box.min.y, -c.z);
    addCalipers(car, holder, scale);

    // the baked floor shadow from the model's own files (white where it's darkest, used as an alpha map)
    const ao = new THREE.TextureLoader().load('models/car-shadow.png', () => render());
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.655 * 4, 1.3 * 4),
      new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: ao, transparent: true, opacity: 1, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = box.min.y + 0.002; shadow.renderOrder = 3;

    // A glossy showroom floor: the car mirrored underneath, then wiped back toward the page with
    // distance, so it reads as a reflection on polished concrete rather than a stand.
    holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = !o.material.transparent; } });
    const mirror = lite ? null : holder.clone(); // phones skip the reflection: it doubles the drawing
    if (mirror) {
      // the reflection is faded and upside down: plain standard materials (no clear coat, no flake) look the same there at half the cost
      const cheap = new Map();
      mirror.traverse((o) => {
        o.castShadow = false; o.receiveShadow = false; o.renderOrder = 0;
        if (!o.isMesh) return;
        const m = o.material;
        if (!cheap.has(m)) cheap.set(m, new THREE.MeshStandardMaterial({ color: m.color, metalness: m.metalness ?? 0, roughness: Math.max(m.roughness ?? 0.5, 0.2), emissive: m.emissive || 0x000000, emissiveIntensity: m.emissiveIntensity ?? 1, transparent: m.transparent, opacity: m.opacity }));
        o.material = cheap.get(m);
      });
      mirror.scale.y *= -1;
    }
    const fadeTex = radialTexture([[0, 'rgb(150,150,150)'], [0.16, 'rgb(190,190,190)'], [0.4, 'rgb(248,248,248)'], [0.55, 'rgb(255,255,255)']]);
    fadeTex.colorSpace = THREE.NoColorSpace; // an alpha map: grey level = how much of the reflection is wiped
    const fade = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({
      alphaMap: fadeTex, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    }));
    fade.rotation.x = -Math.PI / 2; fade.renderOrder = 1;
    if (mirror) { pivot.add(mirror); scene.add(fade); dropReflection = () => { mirror.visible = false; fade.visible = false; dropReflection = null; }; }
    holder.traverse((o) => { o.renderOrder = 2; });
    car.add(shadow);
    // and a wide, soft pool of shade around it, so the car sits on the floor rather than over it
    const poolTex = radialTexture([[0, 'rgb(150,150,150)'], [0.45, 'rgb(90,90,90)'], [1, 'rgb(0,0,0)']]);
    poolTex.colorSpace = THREE.NoColorSpace;
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: poolTex, transparent: true, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.001; pool.renderOrder = 1.5;
    pool.scale.set(s.x * scale * 1.9, s.z * scale * 1.35, 1);
    pivot.add(pool);
    // the key light's own shadow on the floor, under the car
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.55, depthWrite: false }));
    catcher.rotation.x = -Math.PI / 2; catcher.position.y = 0.003; catcher.receiveShadow = true; catcher.renderOrder = 1.6;
    scene.add(catcher);

    pivot.add(holder);
    carTop = s.y * scale; carRadius = Math.hypot(s.x, s.z) * scale / 2;
    buildFitPoints();

    // prepare every shader before the first frame, so the car fades in without a stall
    try { if (renderer.compileAsync) await renderer.compileAsync(scene, camera); } catch (e) { /* compiles on first frame instead */ }
    if (!posterMode) { stage.appendChild(layer); hotsReady = true; }

    size();
    stage.classList.add('is-live');
    if (toggle) toggle.hidden = false;
    if (hint) hint.hidden = false;
    if (posterMode) { render(); window.__carReady = true; } else wake();
  }, undefined, () => { canvas.remove(); });
}

// The model's own materials are flat placeholders; set real paint, chrome, glass and rubber by name.
function paint(car) {
  const bodyPaint = new THREE.MeshPhysicalMaterial({ name: 'Body_Color', color: 0x1641ac, metalness: 0.7, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.02 });
  // Metallic flake: tiny facets in the base coat tilt the light a little each, so the paint glitters under
  // its clear coat (which stays mirror smooth). The model has no texture map, so the flakes come from position.
  bodyPaint.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFlakeP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlakeP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vFlakeP;
vec3 flakeHash(vec3 c) {
  c = vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)));
  return fract(sin(c) * 43758.5453) * 2.0 - 1.0;
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal = normalize(normal + flakeHash(floor(vFlakeP * 340.0)) * 0.025);`);
  };
  bodyPaint.customProgramCacheKey = () => 'flake-paint';
  const bright = new THREE.MeshStandardMaterial({ color: 0xc3c9d0, metalness: 1, roughness: 0.3 });
  const darkWheel = new THREE.MeshStandardMaterial({ color: 0x30353c, metalness: 0.9, roughness: 0.26 }); // dark gunmetal wheels, glossy enough for the spokes to catch the light
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x050b14, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.72, envMapIntensity: 1.5 });
  const set = (m, props) => { Object.assign(m, props); m.needsUpdate = true; };
  car.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const name = o.material.name;
    if (name === 'Body_Color') { o.material = bodyPaint; return; }
    if (o.name === 'trim') { o.material = bright; return; }
    if (/^rim_/.test(o.name) || (/^wheel(_\d+)?$/.test(o.name) && name === 'metal_gray')) { o.material = darkWheel; return; }
    if (name === 'Glass_Gray') { o.material = glass; return; }
    const m = o.material;
    switch (name) {
      case 'metal_chrome': set(m, { metalness: 1, roughness: 0.04 }); m.color.set(0xe6eaef); break;
      case 'metal_gray': set(m, { metalness: 1, roughness: 0.32 }); m.color.set(0xa8b0ba); break;
      case 'Tires': set(m, { metalness: 0, roughness: 0.78 }); m.color.set(0x151617); break;
      case 'Projector_Glass': set(m, { metalness: 0.2, roughness: 0.05, emissiveIntensity: 0.35 }); m.color.set(0xdfe8f0); m.emissive.set(0xdfe9ff); break; // daytime running lights
      case 'Taillight_Glass': set(m, { metalness: 0.1, roughness: 0.1, emissiveIntensity: 0.55 }); m.emissive.set(0xff1a0a); break; // tail lights on
      case 'Turn_Signal_LED': set(m, { metalness: 0, roughness: 0.3, emissiveIntensity: 0.25 }); m.emissive.set(0xff9a2a); break;
      case 'Carpet': set(m, { metalness: 0, roughness: 1 }); m.color.set(0x1c1e22); break;
      case '_0098_DodgerBlue': set(m, { metalness: 0, roughness: 0.6 }); m.color.set(0x1c1f24); break;
      case 'Interior_light': set(m, { metalness: 0, roughness: 0.7 }); m.color.set(0x2a2e34); break;
      case 'Interior_dark': set(m, { metalness: 0, roughness: 0.7 }); m.color.set(0x141619); break;
      case 'Leather': set(m, { metalness: 0, roughness: 0.55 }); m.color.set(0x1c1f23); break;
      case 'plastic_gray': set(m, { metalness: 0, roughness: 0.6 }); m.color.set(0x24272b); break;
      default: set(m, { metalness: 0, roughness: 0.65 });
    }
  });
}

// The model's brakes are bare discs. Add a yellow caliper to each: a thick arc clamped over the back
// edge of the disc, where it shows through the spokes.
function addCalipers(car, holder, scale) {
  holder.updateMatrixWorld(true);
  const mat = new THREE.MeshStandardMaterial({ color: 0xf5c400, metalness: 0.1, roughness: 0.4 });
  const group = new THREE.Group(); group.scale.setScalar(1 / scale); holder.add(group); // children in world units
  ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'].forEach((name) => {
    const wheel = car.getObjectByName(name);
    let disc = null, tire = null;
    if (wheel) wheel.traverse((o) => { if (/^brake/.test(o.name)) disc = o; if (/^tire/.test(o.name)) tire = o; });
    if (!disc || !tire) return;
    const db = new THREE.Box3().setFromObject(disc, true), tb = new THREE.Box3().setFromObject(tire, true);
    const tc = tb.getCenter(new THREE.Vector3()), dc = db.getCenter(new THREE.Vector3());
    const r = Math.min(db.max.y - db.min.y, db.max.z - db.min.z) / 2;
    const out = Math.sign(tc.x) || 1; // which side of the car this wheel is on
    const thick = 0.09;
    const shape = new THREE.Shape();
    const a0 = THREE.MathUtils.degToRad(100), a1 = THREE.MathUtils.degToRad(160);
    shape.absarc(0, 0, r * 1.02, a0, a1, false);
    shape.absarc(0, 0, r * 0.6, a1, a0, true);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2, curveSegments: 16 });
    geo.translate(0, 0, -thick / 2);
    geo.rotateY(Math.PI / 2); // the arc now lies in the wheel's plane, extruded along the axle
    const m = new THREE.Mesh(geo, mat);
    m.position.set(dc.x + out * 0.02, tc.y, tc.z);
    group.add(m);
  });
}

// A dark photo studio for the reflections: black walls and floor, a long softbox overhead and two
// thin strip lights at the sides. Paint then shows crisp highlight bands and deep shade, not a white wash.
function studio() {
  const env = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(30, 14, 30), new THREE.MeshBasicMaterial({ color: 0x07090c, side: THREE.BackSide }));
  room.position.y = 5; env.add(room);
  const lamp = (w, h, k, x, y, z, rx, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    m.material.color.setRGB(k, k, k);
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); env.add(m);
  };
  lamp(5, 14, 3.2, 0, 11.5, 0, Math.PI / 2, 0);              // overhead softbox, nose to tail
  lamp(1.4, 6, 6.0, -12, 4, 0, 0, Math.PI / 2);             // strip, left
  lamp(1.4, 6, 6.0, 12, 4, 0, 0, -Math.PI / 2);             // strip, right
  lamp(8, 2.2, 1.6, 0, 4, -14.5, 0, 0);                     // low panel behind
  lamp(10, 2, 1.6, 0, 3, 14.5, 0, Math.PI);              // dim fill in front
  lamp(0.6, 12, 4.5, -3.2, 11.4, 0, Math.PI / 2, 0);        // two thin overhead lines either side of the softbox:
  lamp(0.6, 12, 4.5, 3.2, 11.4, 0, Math.PI / 2, 0);         // they run along the bonnet and roof as crisp highlights
  // a low horizon line all the way round: a sharp reflection along the doors that shows every curve of the body
  lamp(30, 0.35, 2.2, 0, 1.6, -14.9, 0, 0);
  lamp(30, 0.35, 2.2, 0, 1.6, 14.9, 0, Math.PI);
  lamp(30, 0.35, 2.2, -14.9, 1.6, 0, 0, Math.PI / 2);
  lamp(30, 0.35, 2.2, 14.9, 1.6, 0, 0, -Math.PI / 2);
  // tall corner strips, for highlights down the front and rear corners
  [[-10, -10], [10, -10], [-10, 10], [10, 10]].forEach(([x, z]) => lamp(0.9, 7, 3.0, x, 4.5, z, 0, Math.atan2(-x, -z)));
  // low side strips: they trace the shoulder line and sills (in the reflections, so they cost nothing per frame)
  lamp(14, 0.8, 3.4, -13, 1.2, 2, 0, Math.PI / 2);
  lamp(14, 0.8, 2.2, 13, 1.0, -2, 0, -Math.PI / 2);
  // a faint grey floor, so the lower body and sills pick up a little light instead of going black
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: 0x15181d }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.9; env.add(floor);
  return env;
}

function radialTexture(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
