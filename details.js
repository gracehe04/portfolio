// Extra small scenery layered into each world.
import * as THREE from 'three';
import { toon, builder } from './train.js';
import { islet } from './castles.js';
import { stopwatch } from './labels.js';
import { halo } from './train.js';
import { forest } from './trees.js';

let seed = 41;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (a, b) => a + rand() * (b - a);

const blade = toon(0xa9cc55);
const stone = toon(0x9a93a3);

// A flock whose wings flap as it circles.
function birds(count, color, startX, y, z, radius) {
  let x = startX;
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const wing = new THREE.BufferGeometry();
  const outline = new THREE.Shape();
  outline.moveTo(0.3, 0);
  outline.quadraticCurveTo(0.42, 0.75, -0.35, 1.55);
  outline.quadraticCurveTo(-0.12, 0.8, -0.3, 0);
  wing.copy(new THREE.ShapeGeometry(outline, 8).rotateX(Math.PI / 2));
  const torso = new THREE.SphereGeometry(0.22, 12, 8).scale(2.2, 0.8, 0.8);
  const head = new THREE.SphereGeometry(0.15, 10, 8).translate(0.55, 0.08, 0);
  const flock = Array.from({ length: count }, () => {
    const bird = new THREE.Group();
    const left = new THREE.Mesh(wing, material);
    const right = new THREE.Mesh(wing, material);
    right.scale.z = -1;
    bird.add(left, right, new THREE.Mesh(torso, material), new THREE.Mesh(head, material));
    bird.userData = { left, right, a: between(0, 1.6), r: between(0.7, 1.2), h: between(-2, 2), phase: between(0, 6) };
    group.add(bird);
    return bird;
  });
  const away = new THREE.Vector3();
  let startled = -10;
  return {
    group,
    // is the pointer on one of the birds?
    under(ray) {
      return flock.some((bird) => ray.distanceSqToPoint(bird.getWorldPosition(away)) < 7);
    },
    scatter() {
      startled = performance.now() / 1000;
      flock.forEach((bird) => {
        bird.userData.fly = new THREE.Vector3(between(-14, 14), between(-3, 11), between(-6, 6));
      });
    },
    moveTo(nx) { x = nx; },
    fade(near) {
      material.transparent = true;
      material.opacity = near;
    },
    update(t) {
      flock.forEach((bird) => {
        const { left, right, a, r, h, phase } = bird.userData;
        const angle = a + t * 0.18;
        bird.position.set(x + Math.cos(angle) * radius * r, y + h, z + Math.sin(angle) * radius * 0.35);
        const since = performance.now() / 1000 - startled;
        if (since < 4) bird.position.addScaledVector(bird.userData.fly, Math.sin((since / 4) ** 0.6 * Math.PI));
        bird.rotation.y = -angle - Math.PI / 2;
        const flap = Math.sin((performance.now() / 1000 - startled < 4 ? t * 15 : t * 7) + phase) * 0.55;
        left.rotation.x = -flap;
        right.rotation.x = flap;
      });
    },
  };
}

// Height of the meadow hill under a point, so things sit on the ground.
const HILLS = [[-26, -48, 22, 12, 5], [16, -52, 27, 14, 8], [30, -34, 14, 9, 3.5], [-6, -30, 15, 7, 2.2]];
const ground = (x, z) => Math.max(0, ...HILLS.map(([hx, hz, rx, rz, h]) => {
  const d = ((x - hx) / rx) ** 2 + ((z - hz) / rz) ** 2;
  return d < 1 ? h * Math.sqrt(1 - d) : 0;
}));

function onHills(count, place) {
  for (let i = 0; i < count; i++) {
    const [hx, hz, rx, rz] = HILLS[i % HILLS.length];
    const a = between(0, Math.PI * 2);
    const r = Math.sqrt(rand()) * 0.9;
    const x = hx + Math.cos(a) * r * rx;
    const z = hz + Math.sin(a) * r * rz;
    place(x, ground(x, z), z, i);
  }
}

function meadowDetails() {
  const b = builder();
  const spots = [];
  onHills(70, (x, y, z) => {
    if (x > 2 && x < 32 && z < -38 && z > -60) return; // leave room for the tortoise
    spots.push({ x, y, z, size: between(0.65, 1.25), turn: between(-0.5, 0.5) });
  });
  onHills(900, (x, y, z) => {
    b.add(new THREE.ConeGeometry(0.11, between(0.5, 1.1), 3), blade, x, y + 0.25, z, between(-0.2, 0.2), 0, between(-0.35, 0.35));
  });
  for (let i = 0; i < 26; i++) {
    b.add(new THREE.IcosahedronGeometry(between(0.3, 1.1), 0), stone, between(-38, 38), 0, between(-24, -15), between(0, 3), between(0, 3));
  }
  const flock = birds(9, 0x3c4a63, -8, 29, -55, 17);
  const group = new THREE.Group();
  group.add(b.build(), forest(spots), flock.group); // trees.js
  return { group, update: (t, near = 1) => { flock.fade(near); flock.update(t); } };
}

function skyDetails() {
  const group = new THREE.Group();
  const kinds = [0, 1, 2].map(islet); // three designs, copied around the sky
  const pebbles = Array.from({ length: 16 }, (_, i) => {
    const g = kinds[i % 3].clone();
    const r = between(0.7, 1.9);
    g.scale.setScalar(r / 4);
    g.position.set(between(-36, 36), between(8, 36), between(-85, -35));
    g.rotation.y = between(-0.4, 0.4);
    g.userData = { y: g.position.y, phase: between(0, 6) };
    group.add(g);
    return g;
  });
  const flock = birds(14, 0xf7fbff, -6, 26, -40, 15);
  group.add(flock.group);

  // ---- tap the open sky and a tiny island floats into being ----
  const grown = [];
  const tick = stopwatch();
  const sky = new THREE.Plane(new THREE.Vector3(0, 0, 1), 30);
  const spot = new THREE.Vector3();
  let made = 0;
  function sprout(at) {
    const isle = new THREE.Group();
    const land = kinds[made % 3].clone();
    const aura = new THREE.Sprite(halo.clone());
    aura.material.color.set(0xffe39a);
    aura.material.fog = false;
    aura.material.blending = THREE.AdditiveBlending;
    aura.position.z = -1;
    isle.add(aura, land);
    isle.position.copy(at);
    isle.userData = { y: at.y, age: 0, size: 0.38 + (made % 4) * 0.06, aura, land };
    land.scale.setScalar(0.001);
    group.add(isle);
    grown.push(isle);
    made++;
    if (grown.length > 12) group.remove(grown.shift()); // the oldest drifts off
  }

  return {
    group,
    // keeps the flock in the sky the card leaves open
    layout(toX, edge) { flock.moveTo((toX(edge, -40) + toX(innerWidth, -40)) / 2); },
    // birds scatter; anywhere else above the train grows an island
    find(raycaster) {
      if (flock.under(raycaster.ray)) return flock.scatter;
      const local = raycaster.ray.clone();
      local.origin.sub(group.getWorldPosition(spot));
      const at = local.intersectPlane(sky, new THREE.Vector3());
      return at && at.y > 7 ? () => sprout(at) : null;
    },
    update(t, near = 1) {
      flock.fade(near);
      const dt = tick();
      grown.forEach((isle, i) => {
        const data = isle.userData;
        data.age += dt;
        const k = Math.min(1, data.age / 0.7);
        const pop = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // a little overshoot
        data.land.scale.setScalar(Math.max(0.001, data.size * pop));
        data.aura.scale.setScalar(6 + data.age * 8);
        data.aura.material.opacity = Math.max(0, 1 - data.age / 1.4);
        isle.position.y = data.y + Math.sin(data.age * 0.9 + i) * 0.45;
      });
      pebbles.forEach((p) => { p.position.y = p.userData.y + Math.sin(t * 0.7 + p.userData.phase) * 0.6; });
      flock.update(t);
    },
  };
}

// In stop order, matching WORLDS.
const none = () => ({ group: new THREE.Group(), update: () => {} });
export const DETAILS = [meadowDetails, none, skyDetails, none];
