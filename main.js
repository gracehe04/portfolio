import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { makeTrain, WHEEL_RADIUS, EXTRA } from './train.js';
import { makeStation } from './station.js';
import { makePainter } from './paint.js';
import { DETAILS } from './details.js';
import { cloudTexture } from './sky.js';
import { WORLDS, SUNSET } from './worlds.js';
import { setUpPlay } from './play.js';

// Every visit starts fresh: back at the hello, with empty stamps, even after a reload.
history.scrollRestoration = 'manual';
const toTop = () => scrollTo(0, 0);
toTop();
addEventListener('load', toTop); // the browser can restore its old spot after the first reset
addEventListener('pageshow', toTop);

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('scene'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc79a9c, 90, 420);
const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 3000);

scene.add(new THREE.HemisphereLight(0xaab8ff, 0x6a4458, 1.6));
const sun = new THREE.DirectionalLight(0xffc08a, 2.2);
sun.position.set(-60, 40, 80);
scene.add(sun);

/* ---------- Sky ---------- */
const HORIZON = new THREE.Color(0xd9a193);
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(1500, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      low: { value: HORIZON },
      mid: { value: new THREE.Color(0x7d7fae) },
      high: { value: new THREE.Color(0x2f57a0) },
    },
    vertexShader: `
      varying vec3 dir;
      void main() {
        dir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 low, mid, high;
      varying vec3 dir;
      void main() {
        float h = max(normalize(dir).y, 0.0);
        vec3 c = mix(low, mid, smoothstep(0.0, 0.09, h));
        gl_FragColor = vec4(mix(c, high, smoothstep(0.07, 0.3, h)), 1.0);
        #include <colorspace_fragment>
      }`,
  })
);
scene.add(sky);

/* ---------- Clouds: painted in sky.js, so no image files needed ---------- */
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const cloudTextures = [cloudTexture(), cloudTexture(), cloudTexture(), cloudTexture()];
const clouds = [];
for (let i = 0; i < 34; i++) {
  const cloud = new THREE.Sprite(new THREE.SpriteMaterial({
    map: cloudTextures[i % 4], fog: false, depthWrite: false, opacity: 0.95,
  }));
  const w = 150 + rand() * 230;
  cloud.scale.set(w, w * 0.5, 1);
  cloud.position.set(-800 + rand() * 1600, 35 + rand() * rand() * 190, -520 - rand() * 220);
  clouds.push(cloud);
  scene.add(cloud);
}

/* ---------- Water: a mirror with gentle ripples ---------- */
const water = new Reflector(new THREE.PlaneGeometry(3200, 3200), {
  textureWidth: 1024,
  textureHeight: 1024,
  color: 0x4a4672,
  shader: {
    name: 'RippleMirror',
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      time: { value: 0 },
      opacity: { value: 1 },
      horizon: { value: HORIZON },
    },
    vertexShader: `
      uniform mat4 textureMatrix;
      varying vec4 vUv;
      varying vec3 world;
      void main() {
        vUv = textureMatrix * vec4(position, 1.0);
        world = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 color, horizon;
      uniform sampler2D tDiffuse;
      uniform float time, opacity;
      varying vec4 vUv;
      varying vec3 world;
      void main() {
        vec4 uv = vUv;
        float ripple = sin(world.z * 1.7 + time + sin(world.x * 0.21)) +
                       sin(world.z * 0.63 - time * 0.7 + world.x * 0.09);
        uv.x += ripple * 0.0007 * uv.w;
        uv.y += ripple * 0.0004 * uv.w;
        vec3 c = mix(texture2DProj(tDiffuse, uv).rgb, color, 0.26);
        float far = smoothstep(250.0, 1100.0, distance(world, cameraPosition));
        gl_FragColor = vec4(mix(c, horizon, far * 0.7), opacity);
        #include <colorspace_fragment>
      }`,
  },
});
water.rotation.x = -Math.PI / 2;
water.material.transparent = true;
scene.add(water);

/* ---------- The line ---------- */
const track = new THREE.CatmullRomCurve3([
  V(-240, 0, 0), V(-160, 0, -8), V(-80, 0, 6), V(0, 0, -4),
  V(80, 0, 10), V(160, 0, -6), V(240, 0, 0),
]);
const LENGTH = track.getLength();

const mat = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
for (const side of [-0.9, 0.9]) {
  const points = track.getSpacedPoints(300).map((p, i) => {
    const across = track.getTangentAt(i / 300).cross(UP).normalize();
    return p.addScaledVector(across, side).setY(0.12);
  });
  const rail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 600, 0.09, 5);
  scene.add(new THREE.Mesh(rail, mat(0x3b2c3f)));
}

/* ---------- Stations ---------- */
const cards = [...document.querySelectorAll('.card')];
const stops = cards.map((card, i) => 0.12 + (0.76 * i) / Math.max(cards.length - 1, 1));

stops.forEach((u, i) => {
  const station = makeStation(cards[i].dataset.stop, i); // see station.js
  station.position.copy(track.getPointAt(u));
  const dir = track.getTangentAt(u);
  station.rotation.y = Math.atan2(-dir.z, dir.x); // local +X runs along the line
  scene.add(station);
});

/* ---------- Themed worlds (see worlds.js) ---------- */
const worlds = stops.map((u, i) => {
  const theme = WORLDS[i % WORLDS.length];
  const world = theme.build();
  const extra = DETAILS[i % DETAILS.length](); // see details.js
  world.group.add(extra.group);
  const update = (t, near) => { world.update(t, near); extra.update(t, near); };
  world.group.position.copy(track.getPointAt(u)).setZ(0);
  scene.add(world.group);
  const play = { ...extra, ...world }; // whatever each has to play with
  // a world and its extra scenery can both have something to tap, or somewhere to move out of the card's way
  const find = (ray) => world.find?.(ray) ?? extra.find?.(ray) ?? null;
  const layout = (toX, edge) => { world.layout?.(toX, edge); extra.layout?.(toX, edge); };
  return { group: world.group, update, theme, u, find, layout, light: play.light, follow: play.follow, gathered: play.gathered };
});

// The ride between stops is a sunset; each world's colors take over on arrival.
const mixed = new THREE.Color();
function paintSky(progress) {
  const world = worlds.reduce((a, b) => (Math.abs(progress - b.u) < Math.abs(progress - a.u) ? b : a));
  const k = 1 - THREE.MathUtils.smoothstep(Math.abs(progress - world.u), 0.035, 0.12);
  const blend = (key) => mixed.set(SUNSET[key]).lerp(new THREE.Color(world.theme[key]), k);

  const skyColors = sky.material.uniforms;
  skyColors.low.value.copy(blend('low'));
  water.material.uniforms.horizon.value.copy(mixed);
  scene.fog.color.copy(mixed);
  skyColors.mid.value.copy(blend('mid'));
  skyColors.high.value.copy(blend('high'));
  water.material.uniforms.color.value.copy(blend('water'));
  blend('cloud');
  clouds.forEach((c) => c.material.color.copy(mixed));

  // Diving: the mirror surface and clouds fade away around an underwater world.
  const depth = world.theme.underwater ? k : 0;
  water.material.uniforms.opacity.value = 1 - depth;
  water.visible = depth < 0.99;
  clouds.forEach((c) => { c.material.opacity = 0.95 * (1 - depth); });
  return depth;
}

/* ---------- The train (see train.js) ---------- */
const cars = makeTrain();
scene.add(...cars);

// Real shadows: eaves, frames and handrails shade the body.
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 140 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
scene.add(sun.target);
const SUN_OFFSET = V(-22, 30, 34);

function placeTrain(u) {
  // Keep both cars on the track at either end of the line.
  const half = 5.8 + EXTRA / 2; // from the middle of the train to the middle of each car
  const middle = THREE.MathUtils.clamp(u, half / LENGTH, 1 - half / LENGTH);
  cars.forEach((car, i) => {
    const at = middle + (i === 0 ? half : -half) / LENGTH;
    car.position.copy(track.getPointAt(at));
    car.lookAt(car.position.clone().add(track.getTangentAt(at)));
    car.userData.axles.forEach((axle) => { axle.rotation.x = (at * LENGTH) / WHEEL_RADIUS; });
  });
}

/* ---------- Riding: scroll position drives the train ---------- */
const nav = document.querySelector('nav');
const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
const scrollProgress = () => THREE.MathUtils.clamp(scrollY / maxScroll(), 0, 1);

const buttons = cards.map((card, i) => {
  const b = document.createElement('button');
  const label = document.createElement('span');
  label.textContent = card.dataset.stop;
  b.append(label);
  b.onclick = () => scrollTo({ top: stops[i] * maxScroll(), behavior: reducedMotion ? 'auto' : 'smooth' });
  nav.append(b);
  return b;
});

const painter = makePainter(renderer, scene, camera);

// Each card ends with a perforated stub that rides on to the next stop.
cards.forEach((card, i) => {
  const next = (i + 1) % cards.length;
  const stub = document.createElement('div');
  stub.className = 'stub';
  const dots = cards.map((_, k) => `<i${k <= i ? ' class="done"' : ''}></i>`).join('');
  stub.innerHTML = `<span class="route" aria-hidden="true">${dots}</span>`;
  const go = document.createElement('button');
  go.type = 'button';
  go.textContent = next ? `Next stop: ${cards[next].dataset.stop} →` : 'Ride again ↺';
  go.onclick = () => buttons[next].onclick();
  if (next) stub.append(go);
  if (!next) { // the last ticket pulls into the farewell instead
    stub.classList.add('last');
    const end = document.createElement('button');
    end.type = 'button';
    end.className = 'finish';
    end.textContent = 'End your journey →';
    end.onclick = () => scrollTo({ top: maxScroll(), behavior: reducedMotion ? 'auto' : 'smooth' });
    stub.append(end);
  }
  card.append(stub);
});

// On short screens, shrink the Experience list just enough that it never needs scrolling.
function fitExperience() {
  const list = document.querySelector('.timeline');
  const card = list.closest('.card');
  list.style.zoom = 1;
  for (let zoom = 0.96; zoom >= 0.7 && card.scrollHeight > card.clientHeight + 1; zoom -= 0.04) list.style.zoom = zoom;
}
addEventListener('resize', () => requestAnimationFrame(fitExperience));
document.fonts.ready.then(() => requestAnimationFrame(fitExperience));

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  painter.resize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
const play = setUpPlay({ camera, cards, worlds, stops, track }); // taps and ticket stamps: play.js

// Split the big greetings into letters so each can hop in on its own.
const hello = document.getElementById('hello');
const thanks = document.getElementById('thanks');
for (const message of [hello, thanks]) {
  const big = message.querySelector('.big');
  const text = big.textContent;
  big.setAttribute('role', 'img');
  big.setAttribute('aria-label', text);
  big.replaceChildren(...[...text].map((character, i) => {
    const letter = document.createElement('span');
    letter.className = 'letter';
    letter.setAttribute('aria-hidden', 'true');
    letter.textContent = character;
    letter.style.setProperty('--i', i);
    return letter;
  }));
}

// At the very end: back to the hello for another ride (play.js adds the stamps above it).
const again = document.createElement('button');
again.type = 'button';
again.className = 'again';
again.textContent = 'Ride again ↺';
again.onclick = () => scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
thanks.append(again);

function showMessage(message, amount) {
  message.style.opacity = amount;
  message.style.visibility = amount > 0.01 ? 'visible' : 'hidden';
  message.style.transform = `translateY(${(amount - 1) * 40}px)`;
  message.classList.toggle('here', amount > 0.01);
}

document.documentElement.classList.add('riding');
resize();
play.layout();
// Two painted frames first, so the loading screen lifts onto a finished scene, not a half-drawn one.
requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => document.documentElement.classList.add('ready'), 350)));

let progress = scrollProgress();
let time = 0;
const clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  const target = scrollProgress();
  progress = reducedMotion ? target : THREE.MathUtils.damp(progress, target, 3, dt);

  placeTrain(progress);
  const depth = paintSky(progress);
  if (!reducedMotion) time += dt;
  worlds.forEach((world) => {
    const away = Math.abs(progress - world.u);
    world.group.visible = away < 0.23;
    if (world.theme.underwater) { // the reef rises into view as you dive
      world.group.visible = depth > 0.02;
      world.group.position.y = (depth - 1) * 16;
    }
    // things in the sky fade in with this as you approach, instead of popping into view
    if (world.group.visible) world.update(time, 1 - THREE.MathUtils.smoothstep(away, 0.05, 0.17));
  });

  // Side-on camera; backs away on narrow screens so the train still fits.
  const focus = track.getPointAt(progress);
  const distance = Math.max(42, 44 / camera.aspect);
  camera.position.set(focus.x, 9, focus.z + distance);
  camera.lookAt(focus.x, 9, focus.z);

  sun.position.copy(focus).add(SUN_OFFSET);
  sun.target.position.copy(focus);

  if (!reducedMotion) water.material.uniforms.time.value += dt * 0.5;
  clouds.forEach((c) => {
    if (!reducedMotion) c.position.x += dt * 1.2;
    if (c.position.x > 850) c.position.x = -850;
  });

  cards.forEach((card, i) => {
    const here = Math.abs(progress - stops[i]) < 0.07;
    card.classList.toggle('here', here);
    buttons[i].setAttribute('aria-current', here);
  });
  document.getElementById('hint').hidden = target > 0.02;
  showMessage(hello, 1 - THREE.MathUtils.smoothstep(progress, 0.012, 0.06));
  showMessage(thanks, THREE.MathUtils.smoothstep(progress, 0.93, 0.98));
  play.update(progress);

  painter.render();
});
