// Extra reef creatures and plants. Each is one vertex-colored mesh, so detail stays cheap.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon } from './train.js';

let seed = 307;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (a, b) => a + rand() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const skin = toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide, emissive: 0x1a2a30 });

// A sculpting kit: add colored shapes, then fuse them into one mesh.
function kit() {
  const parts = [];
  const add = (geometry, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const c = new THREE.Color(color);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) colors.set([c.r, c.g, c.b], i);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
    parts.push(g);
  };
  const ball = (r, color, x, y, z, sx = 1, sy = 1, sz = 1, rz = 0) =>
    add(new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz), color, x, y, z, 0, 0, rz);
  // a tube that thins from one end to the other
  const limb = (points, from, to, color, segments = 20, radial = 8) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)));
    const g = new THREE.TubeGeometry(curve, segments, 1, radial);
    const p = g.attributes.position;
    for (let i = 0; i <= segments; i++) {
      const centre = curve.getPointAt(i / segments);
      const r = THREE.MathUtils.lerp(from, to, i / segments);
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j;
        const v = V().fromBufferAttribute(p, k).sub(centre).multiplyScalar(r).add(centre);
        p.setXYZ(k, v.x, v.y, v.z);
      }
    }
    add(g, color);
    return curve;
  };
  return { add, ball, limb, build: () => new THREE.Mesh(mergeGeometries(parts), skin) };
}

// A pointed leaf, cupped along its middle, growing up from the origin.
function leafGeometry(length, width, ruffle = 0) {
  const g = new THREE.PlaneGeometry(1, 1, 8, 12);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const across = p.getX(i), h = p.getY(i) + 0.5;
    const w = Math.sin(Math.PI * Math.min(0.97, h * 0.9 + 0.06)) * width;
    p.setXYZ(i, across * w, h * length, Math.abs(across) * width * 0.35 + Math.sin(h * 22) * Math.abs(across) * ruffle);
  }
  g.computeVertexNormals();
  return g;
}

/* ---------- Plants ---------- */

// Kelp: a wavy stem with long leaves and little air bladders.
export function kelp(stem, leaf, vein) {
  const k = kit();
  const curve = k.limb([[0, 0, 0], [0.5, 2, 0], [-0.3, 4, 0], [0.4, 6, 0], [0, 7.6, 0]], 0.14, 0.04, stem, 40);
  for (let i = 1; i < 15; i++) {
    const at = curve.getPointAt(i / 15);
    const side = i % 2 ? 1 : -1;
    const tilt = -side * between(0.7, 1.15);
    const length = between(1.1, 1.8);
    k.add(leafGeometry(length, 0.62, 0.14), leaf, at.x, at.y, at.z + 0.02, 0, 0, tilt);
    k.add(leafGeometry(length * 0.85, 0.07), vein, at.x, at.y, at.z + 0.1, 0, 0, tilt);
    k.ball(0.17, vein, at.x + side * 0.12, at.y + 0.05, at.z + 0.12, 1, 1.25, 1);
  }
  return k.build();
}

// Sea lettuce: a rosette of broad ruffled leaves.
export function lettuce(outer, inner) {
  const k = kit();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    k.add(leafGeometry(2, 1.5, 0.4), i % 2 ? outer : inner, 0, 0, 0, Math.cos(a) * 0.7, a, -Math.sin(a) * 0.25);
  }
  for (let i = 0; i < 6; i++) k.add(leafGeometry(1.2, 0.8, 0.28), inner, 0, 0.1, 0, between(-0.25, 0.25), i, between(-0.35, 0.35));
  return k.build();
}

// Feather weed: fine stems lined with tiny leaflets.
export function featherWeed(color, tip) {
  const k = kit();
  for (const lean of [-0.9, -0.35, 0.25, 0.85]) {
    const high = between(2.4, 3.8);
    const curve = k.limb([[0, 0, 0], [lean * 0.4, high * 0.5, 0], [lean * 1.3, high, between(-0.3, 0.3)]], 0.07, 0.02, color);
    for (let i = 2; i <= 18; i++) {
      const at = curve.getPointAt(i / 18);
      for (const side of [-1, 1]) {
        k.add(leafGeometry(0.62 - i * 0.018, 0.13), i % 3 ? color : tip, at.x, at.y, at.z, 0, 0, -side * 0.95 - lean * 0.2);
      }
    }
    k.ball(0.09, tip, ...curve.getPointAt(1).toArray());
  }
  return k.build();
}

/* ---------- Creatures ---------- */

export function seahorse(body, ridge, belly) {
  const k = kit();
  const spine = k.limb([[0.1, 1.1, 0], [0, 0.3, 0], [0.18, -0.6, 0], [-0.05, -1.4, 0]], 0.36, 0.2, body, 30);
  k.limb([[-0.05, -1.4, 0], [-0.1, -1.95, 0], [0.35, -2.25, 0], [0.68, -1.95, 0], [0.45, -1.68, 0], [0.28, -1.86, 0]], 0.2, 0.04, body, 30);
  for (let i = 0; i < 12; i++) { // banded belly and a knobbly back
    const at = spine.getPointAt(i / 12 + 0.02);
    const r = 0.36 - i * 0.012;
    k.ball(r * 0.72, i % 2 ? belly : ridge, at.x + r * 0.45, at.y, at.z, 0.85, 0.34, 0.95);
    k.ball(0.07, ridge, at.x - r - 0.02, at.y, at.z);
  }
  k.ball(0.45, body, 0.2, 1.38, 0, 1.05, 0.95, 0.85);
  k.limb([[0.45, 1.32, 0], [0.85, 1.12, 0], [1.2, 1.0, 0]], 0.17, 0.11, body, 12);
  k.add(new THREE.TorusGeometry(0.11, 0.035, 6, 14), ridge, 1.2, 1.0, 0, 0, Math.PI / 2, 0);
  for (let i = 0; i < 5; i++) { // crown
    const a = 0.2 + i * 0.36;
    k.add(new THREE.ConeGeometry(0.07, 0.36 - i * 0.03, 6), ridge, 0.2 - Math.sin(a - 0.5) * 0.4, 1.38 + Math.cos(a - 0.5) * 0.46, 0, 0, 0, a - 0.5);
  }
  for (const side of [-1, 1]) {
    k.ball(0.15, 0xffffff, 0.38, 1.46, side * 0.34, 1, 1, 0.6);
    k.ball(0.085, 0x14213d, 0.42, 1.46, side * 0.42);
    k.ball(0.03, 0xffffff, 0.45, 1.5, side * 0.49);
  }
  for (let i = 0; i < 7; i++) { // back fin
    k.add(leafGeometry(0.62, 0.17), i % 2 ? belly : ridge, -0.26, 0.15 - i * 0.02, 0, 0, 0, 0.75 + i * 0.27);
  }
  return k.build();
}

export function crab(shell, claw, spot) {
  const k = kit();
  const dark = new THREE.Color(shell).multiplyScalar(0.62).getHex();
  const pale = new THREE.Color(shell).lerp(new THREE.Color(0xfff1d6), 0.55).getHex();
  k.ball(1, shell, 0, 0.75, 0, 1.35, 0.7, 1);
  k.add(new THREE.TorusGeometry(1, 0.075, 6, 44).scale(1.34, 1, 1), dark, 0, 0.8, 0, Math.PI / 2); // raised rim
  // grooves across the carapace, and a scatter of spots and barnacles
  k.limb([[-0.6, 1.4, 0.12], [0, 1.47, 0.02], [0.6, 1.4, 0.12]], 0.035, 0.035, dark, 10);
  for (const side of [-1, 1]) k.limb([[side * 0.36, 1.39, -0.4], [side * 0.36, 1.44, 0.1], [side * 0.3, 1.35, 0.5]], 0.03, 0.03, dark, 10);
  for (let i = 0; i < 11; i++) {
    const x = between(-0.9, 0.9), z = between(-0.2, 0.8);
    const y = 0.75 + 0.7 * Math.sqrt(Math.max(0, 1 - (x / 1.35) ** 2 - z * z));
    k.ball(between(0.07, 0.13), spot, x, y, z, 1, 0.5, 1);
  }
  for (const [x, y, z] of [[0.9, 1.2, 0.3], [-0.75, 1.28, -0.1], [0.2, 1.36, -0.5], [-0.3, 1.3, -0.62]]) {
    k.add(new THREE.ConeGeometry(0.1, 0.17, 8), 0xefe6d2, x, y, z, 0.2, 0, -x * 0.3);
    k.ball(0.035, 0x8a7a66, x, y + 0.1, z);
  }
  for (const side of [-1, 1]) {
    k.limb([[side * 0.35, 1.2, 0.55], [side * 0.45, 1.8, 0.65]], 0.08, 0.07, shell, 6);
    k.ball(0.21, 0xffffff, side * 0.45, 1.95, 0.65);
    k.ball(0.11, 0x14213d, side * 0.46, 1.96, 0.84);
    k.ball(0.035, 0xffffff, side * 0.5, 2.01, 0.93);
    k.ball(0.2, shell, side * 0.45, 2.06, 0.62, 1.05, 0.55, 1); // a heavy lid over each eye
    k.limb([[side * 1.05, 0.8, 0.4], [side * 1.7, 0.85, 0.7], [side * 1.9, 1.4, 0.8]], 0.2, 0.16, shell, 12);
    k.ball(0.2, dark, side * 1.7, 0.85, 0.7); // elbow
    k.ball(0.45, claw, side * 1.95, 1.75, 0.8, 0.9, 1.15, 0.7, -side * 0.3);
    k.add(new THREE.ConeGeometry(0.17, 0.7, 8), claw, side * 1.72, 2.3, 0.8, 0, 0, side * 0.1);
    k.add(new THREE.ConeGeometry(0.13, 0.55, 8), claw, side * 2.2, 2.2, 0.8, 0, 0, -side * 0.5);
    for (let j = 0; j < 3; j++) { // little teeth along the pincer's inner edge
      k.add(new THREE.ConeGeometry(0.045, 0.17, 6), 0xfff1d6, side * 1.9, 2.05 + j * 0.2, 0.8, 0, 0, -side * Math.PI / 2);
      k.ball(0.07, spot, side * (1.85 + j * 0.13), 1.62 + (j % 2) * 0.25, 1.12, 1, 1, 0.5);
    }
    for (let i = 0; i < 4; i++) {
      const z = 0.5 - i * 0.36;
      k.limb([[side * 0.9, 0.65, z], [side * (1.6 + i * 0.08), 0.9, z + 0.1], [side * (1.95 + i * 0.1), 0, z + 0.15]], 0.13, 0.03, claw, 12);
      k.ball(0.12, pale, side * (1.6 + i * 0.08), 0.9, z + 0.1); // knee
      k.add(new THREE.ConeGeometry(0.05, 0.2, 6), dark, side * (1.95 + i * 0.1), -0.05, z + 0.15, 0, 0, Math.PI);
    }
    k.ball(0.17, 0xff9aa8, side * 0.75, 0.82, 0.85, 1, 0.6, 0.35);
    k.ball(0.07, pale, side * 0.14, 0.7, 1.0); // mouthparts
  }
  k.add(new THREE.TorusGeometry(0.22, 0.045, 6, 16, Math.PI), 0x14213d, 0, 0.86, 0.98, 0, 0, Math.PI);
  return k.build();
}

export function octopus(body, under, spot) {
  const k = kit();
  k.ball(1.35, body, 0, 1.75, 0, 1, 1.15, 0.95);
  for (let i = 0; i < 16; i++) {
    const a = between(-1.2, 1.2), up = between(0.35, 1.15);
    k.ball(between(0.08, 0.17), spot, Math.sin(a) * Math.cos(up) * 1.34, 1.75 + Math.sin(up) * 1.53, Math.cos(a) * Math.cos(up) * 1.28, 1, 0.7, 0.5);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    const x = Math.sin(a), z = Math.cos(a);
    const curl = i % 2 ? 1 : -1;
    const curve = k.limb([[x * 0.7, 1, z * 0.7], [x * 1.6, 0.25, z * 1.4], [x * 2.5, 0.2, z * 2], [x * 2.9 + z * curl * 0.5, 0.7, z * 2.3 - x * curl * 0.5], [x * 2.55 + z * curl * 0.6, 0.95, z * 2 - x * curl * 0.6]], 0.36, 0.05, body, 30);
    for (let j = 3; j < 10; j++) {
      const at = curve.getPointAt(j / 11);
      k.ball(0.11 - j * 0.006, under, at.x, at.y + 0.3 - j * 0.022, at.z + 0.04, 1, 0.5, 1);
    }
  }
  for (const side of [-1, 1]) {
    k.ball(0.33, 0xffffff, side * 0.5, 1.65, 1.15, 1, 1.15, 0.5);
    k.ball(0.18, 0x14213d, side * 0.5, 1.62, 1.32, 1, 1.1, 0.5);
    k.ball(0.065, 0xffffff, side * 0.56, 1.72, 1.43);
    k.ball(0.22, 0xff9aa8, side * 0.92, 1.25, 1.0, 1, 0.6, 0.35, 0);
  }
  k.add(new THREE.TorusGeometry(0.2, 0.05, 6, 16, Math.PI), 0x14213d, 0, 1.28, 1.27, 0, 0, Math.PI);
  return k.build();
}

// A sea turtle that rows with its front flippers. Faces +X.
export function seaTurtle() {
  const group = new THREE.Group();
  const k = kit();
  const ball = (r, color, x, y, z, sx = 1, sy = 1, sz = 1) => k.add(new THREE.SphereGeometry(r, 28, 18).scale(sx, sy, sz), color, x, y, z); // smooth, not faceted
  const dome = (x, z) => 0.1 + 1.1 * Math.sqrt(Math.max(0, 1 - (x / 2.4) ** 2 - (z / 1.9) ** 2));
  ball(2, 0x5a9468, 0, 0.1, 0, 1.2, 0.55, 0.95);
  ball(1.9, 0xf1dfae, 0, -0.2, 0, 1.15, 0.34, 0.9);
  const plate = (x, z, r) => {
    const y = dome(x, z);
    ball(r, 0x8fb668, x, y - 0.02, z, 1, 0.22, 1);
    ball(r * 0.62, 0xd2c77a, x, y + 0.05, z, 1, 0.2, 1);
    ball(r * 0.22, 0xe6dc9a, x, y + 0.1, z, 1, 0.3, 1);
    k.add(new THREE.TorusGeometry(r * 1.02, 0.04, 8, 32), 0x2e5240, x, y - 0.01, z, Math.PI / 2); // scute outline
    k.add(new THREE.TorusGeometry(r * 0.8, 0.02, 6, 28), 0xb7c77a, x, y + 0.04, z, Math.PI / 2); // growth rings
    k.add(new THREE.TorusGeometry(r * 0.55, 0.016, 6, 24), 0xa6bb6c, x, y + 0.07, z, Math.PI / 2);
  };
  for (const x of [-1.2, 0, 1.2]) plate(x, 0, 0.56);
  for (const x of [-0.65, 0.65, 1.65]) for (const z of [-0.95, 0.95]) plate(x, z, 0.42);
  for (const x of [-1.65, 1.2]) for (const z of [-1.55, 1.55]) plate(x * 0.9, z * 0.62, 0.3); // smaller scutes toward the edge
  k.add(new THREE.TorusGeometry(1.95, 0.13, 10, 64), 0x355c48, 0, 0, 0, Math.PI / 2, 0, 0);
  // a fringe of rim scutes, light and dark, all the way round
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2, x = Math.cos(a) * 2.28, z = Math.sin(a) * 1.78;
    if (x > 1.9 && Math.abs(z) < 0.7) continue; // the neck passes here
    ball(0.16, i % 2 ? 0x355c48 : 0xe3d29a, x, 0.02, z, 1, 0.45, 1);
  }
  // barnacles and a little moss on the shell
  for (const [x, z] of [[-0.55, 0.45], [0.35, -0.5], [-1.7, -0.4], [0.9, 0.55], [-0.2, 1.1], [-1.1, -0.9]]) {
    const y = dome(x, z);
    k.add(new THREE.ConeGeometry(0.09, 0.14, 12), 0xf0e6d0, x, y + 0.05, z);
    ball(0.045, 0xfff6e2, x + 0.1, y + 0.02, z + 0.04);
  }
  for (const [x, z] of [[-1.9, 0.3], [-1.6, -0.9], [0.1, 1.2], [-0.8, -1.2]]) {
    const y = dome(x, z);
    for (let i = 0; i < 5; i++) ball(0.08, 0x4f8a4a, x + between(-0.2, 0.2), y + 0.03, z + between(-0.2, 0.2), 1, 0.7, 1);
  }
  // wrinkles round the neck, a short tail
  for (const [x, y] of [[2.25, 0.12], [2.5, 0.19], [2.75, 0.27]]) k.add(new THREE.TorusGeometry(0.47, 0.035, 8, 28), 0x7fa070, x, y, 0, 0, Math.PI / 2);
  k.limb([[-1.9, -0.05, 0], [-2.5, -0.08, 0], [-2.95, -0.02, 0]], 0.3, 0.04, 0x8aab70, 14, 14); // tapered tail
  k.limb([[1.9, 0, 0], [2.6, 0.2, 0], [3.1, 0.35, 0]], 0.5, 0.45, 0xa9c98a, 14, 16);
  // head: skull, snout and a gentle brow
  ball(0.72, 0xa9c98a, 3.35, 0.45, 0, 1.22, 0.9, 0.9);
  ball(0.5, 0xb7d396, 3.62, 0.3, 0, 1.15, 0.6, 1); // soft chin
  ball(0.5, 0x9fc07f, 3.15, 0.72, 0, 1.2, 0.5, 0.8); // crown
  for (const side of [-1, 1]) {
    ball(0.17, 0x14213d, 3.65, 0.62, side * 0.5, 1, 1.15, 0.6); // eye
    ball(0.06, 0xffffff, 3.7, 0.69, side * 0.59);
    ball(0.025, 0xffffff, 3.66, 0.57, side * 0.6);
    ball(0.16, 0xff9aa8, 3.36, 0.34, side * 0.62, 1.2, 0.6, 0.3); // blush
    k.add(new THREE.TorusGeometry(0.2, 0.025, 6, 16, Math.PI * 0.8), 0x5e8a58, 3.64, 0.64, side * 0.46, 0, side * 0.5, 0.4); // eyelid
    ball(0.04, 0x3f6a50, 4.17, 0.5, side * 0.11, 1, 0.8, 1); // nostril
    for (let i = 0; i < 6; i++) ball(0.07, 0x6f9a68, 3.0 + i * 0.17, 0.86 + (i % 2) * 0.04, side * (0.2 + (i % 3) * 0.09), 1, 0.5, 1); // head scales
    for (let i = 0; i < 4; i++) ball(0.09, 0x6f9a68, 3 + i * 0.22, 1 - i * 0.05, side * 0.2, 1, 0.5, 1);
    // the mouth: one soft line on the surface of the face, wrapping round the snout and curling up into a smile
    const lip = [0, 16, 34, 52, 66].map((deg) => {
      const th = (deg * Math.PI) / 180, up = (deg / 66) ** 2 * 0.09;
      const y = 0.25 + up, f = Math.sqrt(Math.max(0, 1 - ((y - 0.45) / 0.648) ** 2)) * 1.04;
      return [3.35 + 0.88 * f * Math.cos(th), y, side * 0.648 * f * Math.sin(th)];
    });
    k.limb(lip, 0.024, 0.024, 0x2e4a3a, 20, 6);
    k.limb([[-1.7, -0.1, side * 1], [-2.4, -0.2, side * 1.5], [-2.9, -0.25, side * 1.7]], 0.4, 0.1, 0xa9c98a, 14, 14);
  }
  group.add(k.build());
  const flippers = [-1, 1].map((side) => {
    const f = kit();
    const fb = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => f.add(new THREE.SphereGeometry(r, 16, 12).scale(sx, sy, sz), c, x, y, z);
    const curve = f.limb([[0, 0, 0], [0.2, 0, side * 1.1], [-0.5, 0, side * 2.2], [-1.4, 0, side * 2.7]], 0.55, 0.08, 0xa9c98a, 28, 14);
    for (let i = 2; i < 9; i++) { // overlapping scales down the flipper
      const at = curve.getPointAt(i / 10);
      fb(0.17 - i * 0.01, 0x6f9a68, at.x, 0.42 - i * 0.035, at.z, 1.2, 0.3, 1);
    }
    for (let i = 1; i < 8; i++) { // dark freckles along the flipper
      const at = curve.getPointAt(i / 9);
      fb(0.055, 0x4f7d5c, at.x + 0.1, 0.12 + 0.18 * (1 - i / 9), at.z + side * 0.04, 1, 0.4, 1);
      fb(0.04, 0xe6d7a0, at.x - 0.12, 0.1 + 0.15 * (1 - i / 9), at.z - side * 0.05, 1, 0.4, 1);
    }
    const tip = curve.getPointAt(0.98);
    f.add(new THREE.ConeGeometry(0.07, 0.3, 10), 0xe6d7a0, tip.x - 0.1, tip.y, tip.z + side * 0.12, side * Math.PI / 2);
    const mesh = f.build();
    mesh.position.set(1.2, -0.1, side * 1.4);
    group.add(mesh);
    return mesh;
  });
  return { group, flap: (t) => flippers.forEach((f, i) => { f.rotation.x = Math.sin(t * 1.4) * 0.35 * (i ? -1 : 1); }) };
}
