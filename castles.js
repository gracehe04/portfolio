// The two big set pieces: the walking tortoise village and the floating garden.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, painted, builder, rod, box, soft, silk, glaze } from './train.js';
import { textures } from './textures.js';

const M = {
  plaster: painted(0xf2dfc0),
  butter: painted(0xefcd80),
  rose: painted(0xe3a592),
  sage: painted(0xb9cfa8),
  roofRed: painted(0xbd5a48),
  roofBlue: painted(0x56739a),
  roofPlum: painted(0x7d5a82),
  timber: toon(0x6b4339),
  brass: toon(0xd9a44f, { emissive: 0x3a2408 }),
  iron: toon(0x4a4260),
  shell: painted(0x93805a),
  ridge: toon(0x6f5d45),
  skin: painted(0xa3b184),
  skinDark: toon(0x7e8d68),
  cream: toon(0xfaf1e4),
  ink: toon(0x2c2440),
  moss: painted(0x72a15a),
  leaf: painted(0x5d9a68),
  leafLight: painted(0x8cbd5e),
  leafDeep: painted(0x427a60),
  grass: painted(0x8fbd4c),
  stone: painted(0xd6c9ae),
  stoneDark: toon(0xa89a86),
  rock: painted(0xa08a86),
  trunk: painted(0x7f5b4a),
  flag: toon(0xe86f5c, { side: THREE.DoubleSide }),
  cloth: toon(0xf7ecd6, { side: THREE.DoubleSide }),
  window: new THREE.MeshBasicMaterial({ color: 0xffdc94 }),
  blush: toon(0xd98f86, { emissive: 0x2a100e }),
};
M.blush.userData.noLine = true;

for (const [names, texture] of [
  [['shell'], textures.scutes()],
  [['skin', 'skinDark'], textures.plaster()],
  [['roofRed', 'roofBlue', 'roofPlum'], textures.tiles()],
  [['stone'], textures.bricks()],
  [['rock'], textures.strata()],
  [['trunk', 'timber'], textures.bark()],
  [['leaf', 'leafLight', 'leafDeep', 'moss', 'grass'], textures.foliage()],
  [['plaster', 'butter', 'rose', 'sage'], textures.plaster()],
]) names.forEach((name) => { M[name].map = texture; });

// walls and roofs curve softly into shadow; the tortoise gets one gradient over its whole body
for (const name of ['plaster', 'butter', 'rose', 'sage', 'roofRed', 'roofBlue', 'roofPlum']) {
  M[name].gradientMap = silk;
  M[name].userData.depth = 1.35;
}
glaze(M.skin, -5, 7, 0.5, true);
glaze(M.shell, -0.5, 6.6, 1.1);

const leaves = [0x4f8f62, 0x6fae62, 0x9cc65a, 0xc4d870].map((color) => {
  const m = toon(color, { side: THREE.DoubleSide, emissive: new THREE.Color(color).multiplyScalar(0.12) });
  m.userData.noLine = true;
  return m;
});

let seed = 57;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (a, b) => a + rand() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sphere = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 28, 20).scale(sx, sy, sz);

/* ---------- Smooth shape helpers ---------- */

const bead = (r) => new THREE.SphereGeometry(r, 9, 7); // small, light ball

// A surface of revolution through a smoothed profile of [radius, height] points.
function lathe(profile, segments = 40, start = 0, length = Math.PI * 2) {
  const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)));
  const points = curve.getPoints(profile.length * 6).map((p) => new THREE.Vector2(Math.max(p.x, 0), p.y));
  return new THREE.LatheGeometry(points, segments, start, length);
}

// A curved tube whose thickness changes from one end to the other.
export function limb(points, from, to, segments = 32, radial = 14) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)));
  const g = new THREE.TubeGeometry(curve, segments, 1, radial);
  const p = g.attributes.position;
  for (let i = 0; i <= segments; i++) {
    const center = curve.getPointAt(i / segments);
    const radius = THREE.MathUtils.lerp(from, to, i / segments);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      const v = V().fromBufferAttribute(p, k).sub(center).multiplyScalar(radius).add(center);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  return g;
}

// A soft, lumpy ball for leaves and moss.
export function blob(r, lumps = 0.12, around = 36, up = 24) {
  const g = new THREE.SphereGeometry(r, around, up);
  const p = g.attributes.position;
  const offset = rand() * 10;
  for (let i = 0; i < p.count; i++) {
    const v = V().fromBufferAttribute(p, i);
    const n = v.clone().normalize().multiplyScalar(5);
    v.multiplyScalar(1 + lumps * Math.sin(n.x + offset) * Math.sin(n.y * 1.3 + offset) * Math.sin(n.z * 1.1) + lumps * 0.5 * Math.sin(n.x * 2.3 + n.y * 2.1 + n.z * 1.9));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

const leafShape = new THREE.Shape();
leafShape.moveTo(-1, 0);
leafShape.quadraticCurveTo(0, 0.75, 1, 0);
leafShape.quadraticCurveTo(0, -0.75, -1, 0);

// Scatters little leaves over a ball, mostly on the side facing the viewer.
export function leafy(b, x, y, z, rx, ry, rz, count, size, palette = leaves) {
  for (let i = 0; i < count; i++) {
    const a = between(0, Math.PI * 2);
    const u = between(-0.9, 1);
    const ring = Math.sqrt(1 - u * u);
    let dz = Math.sin(a) * ring;
    if (dz < -0.2) dz = -dz;
    const shade = Math.max(0, Math.min(3, Math.floor((u + 1) * 1.7 + between(-0.8, 0.8))));
    b.add(new THREE.ShapeGeometry(leafShape, 4).scale(size, size, 1), palette[shade],
      x + Math.cos(a) * ring * rx * 1.04, y + u * ry * 1.04, z + dz * rz * 1.04,
      between(-0.6, 0.2), between(-0.5, 0.5), between(0, Math.PI * 2));
  }
}

function arch(width, height) {
  const s = new THREE.Shape();
  const r = width / 2;
  s.moveTo(-r, 0);
  s.lineTo(-r, height - r);
  s.absarc(0, height - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.closePath();
  return new THREE.ShapeGeometry(s, 16);
}

// Arched window with a frame and sill, on a round wall of the given radius.
function windowOn(b, cx, y, cz, radius, angle, w = 0.7, h = 1.1) {
  const at = (out) => [cx + Math.sin(angle) * (radius + out), cz + Math.cos(angle) * (radius + out)];
  const [fx, fz] = at(0.04);
  const [gx, gz] = at(0.09);
  b.add(arch(w * 1.32, h * 1.18), M.timber, fx, y - h * 0.08, fz, 0, angle);
  b.add(arch(w, h), M.window, gx, y, gz, 0, angle);
  b.add(rod(0.035, h, 6), M.timber, ...[at(0.12)[0], y + h / 2, at(0.12)[1]]);
  b.add(rod(0.09, w * 1.45, 8), M.brass, gx, y - 0.04, gz, 0, angle, Math.PI / 2);
}

// A roof in overlapping tiers of shingles, flaring gently at each edge.
function tiledRoof(b, x, y, z, r, material) {
  const profile = new THREE.SplineCurve([[r * 1.45, -0.15], [r * 1.12, r * 0.2], [r * 0.72, r * 0.72], [r * 0.34, r * 1.38], [0.05, r * 2]]
    .map(([a, c]) => new THREE.Vector2(a, c)));
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const foot = profile.getPoint(i / tiers);
    const head = profile.getPoint((i + 1) / tiers);
    const middle = profile.getPoint((i + 0.5) / tiers);
    b.add(lathe([[foot.x * 1.07, foot.y - 0.04], [middle.x * 1.02, middle.y], [head.x * 0.97, head.y + 0.05]], 40), material, x, y, z);
    for (let k = 0; k < Math.max(8, Math.round(foot.x * 9)); k++) { // rounded shingle tips
      const a = (k / Math.max(8, Math.round(foot.x * 9))) * Math.PI * 2 + i * 0.4;
      b.add(bead(Math.min(0.2, foot.x * 0.14)).scale(1, 0.7, 1), material, x + Math.sin(a) * foot.x * 1.05, y + foot.y - 0.04, z + Math.cos(a) * foot.x * 1.05);
    }
  }
}

// A ring of rounded stones around the foot of a tower or cottage.
function footing(b, x, y, z, r) {
  const count = Math.max(12, Math.round(r * 11));
  for (let row = 0; row < 2; row++) {
    for (let k = 0; k < count; k++) {
      const a = ((k + row * 0.5) / count) * Math.PI * 2;
      b.add(bead(between(0.2, 0.28) * Math.min(1, r * 0.7)).scale(1.25, 0.8, 0.8), M.stone,
        x + Math.sin(a) * r, y + 0.12 + row * 0.28 * Math.min(1, r * 0.7), z + Math.cos(a) * r, 0, a);
    }
  }
}

// Round cottage with a swooping, shingled roof.
export function cottage(b, x, y, z, r, h, wall, roof, turn = 0) {
  b.add(lathe([[r * 1.05, 0], [r * 1.02, h * 0.35], [r * 0.94, h * 0.7], [r, h]]), wall, x, y, z);
  footing(b, x, y, z, r * 1.05);
  b.add(new THREE.TorusGeometry(r * 1.02, 0.12, 10, 40), M.timber, x, y + h, z, Math.PI / 2);
  for (const a of [-1.05, 0, 1.05]) { // timber braces
    b.add(rod(0.07, h * 0.4, 8), M.timber, x + Math.sin(turn + a) * r * 0.97, y + h * 0.8, z + Math.cos(turn + a) * r * 0.97);
  }
  tiledRoof(b, x, y + h, z, r, roof);
  b.add(sphere(0.2), M.brass, x, y + h + r * 2 + 0.1, z);
  b.add(rod(r * 0.13, r * 0.8, 12), M.stoneDark, x + r * 0.55, y + h + r * 0.95, z);
  b.add(rod(r * 0.18, r * 0.12, 12), M.timber, x + r * 0.55, y + h + r * 1.38, z);
  for (const side of [-0.45, 0.45]) {
    const a = turn + side;
    windowOn(b, x, y + h * 0.46, z, r, a, r * 0.38, r * 0.62);
    const fx = x + Math.sin(a) * (r + 0.2), fz = z + Math.cos(a) * (r + 0.2);
    b.add(soft(r * 0.52, r * 0.14, r * 0.18, r * 0.05), M.timber, fx, y + h * 0.46 - r * 0.12, fz, 0, a);
    for (let k = -2; k <= 2; k++) {
      b.add(sphere(r * 0.07), k % 2 ? M.leafLight : M.rose, fx + Math.cos(a) * k * r * 0.1, y + h * 0.46 - r * 0.03, fz - Math.sin(a) * k * r * 0.1);
    }
  }
  b.add(arch(r * 0.4, r * 0.68), M.timber, x + Math.sin(turn) * (r * 1.08), y, z + Math.cos(turn) * (r * 1.08), 0, turn);
  b.add(sphere(r * 0.04), M.brass, x + Math.sin(turn) * (r * 1.11) + r * 0.1, y + r * 0.32, z + Math.cos(turn) * (r * 1.11));
}

/* ---------- Ink outlines ---------- */

const inks = new Map();

// Each surface gets a line in a deeper shade of its own color.
function inkFor(material) {
  const key = material.color.getHex();
  if (!inks.has(key)) {
    const line = material.color.clone().multiply(new THREE.Color(0.42, 0.34, 0.44));
    const ink = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { color: { value: line }, thickness: { value: 0.045 } },
      vertexShader: `
        uniform float thickness;
        void main() {
          vec4 point = vec4(position + normal * thickness, 1.0);
          #ifdef USE_INSTANCING
            point = instanceMatrix * point;
          #endif
          gl_Position = projectionMatrix * modelViewMatrix * point;
        }`,
      fragmentShader: `
        uniform vec3 color;
        void main() {
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    ink.userData.noLine = true;
    inks.set(key, ink);
  }
  return inks.get(key);
}

// Draws a continuous line around every solid shape in a group.
export function outline(group) {
  const solid = [];
  group.traverse((m) => {
    if (m.isMesh && !m.isInstancedMesh && !m.material.transparent && !m.material.isMeshBasicMaterial && !m.material.userData.noLine) solid.push(m);
  });
  for (const mesh of solid) {
    const bare = new THREE.BufferGeometry();
    bare.setAttribute('position', mesh.geometry.attributes.position);
    if (mesh.geometry.index) bare.setIndex(mesh.geometry.index);
    const welded = mergeVertices(bare, 1e-3); // shared normals, so lines never split at corners
    welded.computeVertexNormals();
    mesh.add(new THREE.Mesh(welded, inkFor(mesh.material)));
  }
  return group;
}

/* ---------- The walking tortoise village ---------- */

export function walkingHome() {
  const b = builder();
  const RX = 10, RY = 6.6, RZ = 7.2;
  const onShell = (a, up) => V(Math.cos(a) * Math.cos(up) * RX, Math.sin(up) * RY, Math.sin(a) * Math.cos(up) * RZ);

  // domed shell with raised seams and a scalloped rim
  b.add(new THREE.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(RX, RY, RZ), M.shell, 0, 0, 0);
  const rim = (a, y, out = 1) => V(Math.cos(a) * RX * out, y, Math.sin(a) * RZ * out);
  const hoop = (y, out, radius, material) => {
    const ring = new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => rim((i / 48) * Math.PI * 2, y, out)), true);
    b.add(new THREE.TubeGeometry(ring, 200, radius, 8, true), material, 0, 0, 0);
  };
  b.add(new THREE.CylinderGeometry(1, 0.96, 1.1, 96, 1, true).scale(RX * 1.03, 1, RZ * 1.03), M.timber, 0, -0.35, 0);
  hoop(0.22, 1.035, 0.13, M.brass);
  hoop(-0.92, 1.0, 0.13, M.brass);
  hoop(1.15, 1.09, 0.06, M.timber);                 // hand rail
  b.add(new THREE.RingGeometry(0.97, 1.1, 96).scale(RX, RZ, 1), M.timber, 0, 0.2, 0, -Math.PI / 2);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const post = rim(a, 0.68, 1.09);
    b.add(rod(0.045, 0.95, 6), M.timber, post.x, post.y, post.z);
    const rivet = rim(a, 0.02, 1.05);
    b.add(sphere(0.09), M.brass, rivet.x, rivet.y, rivet.z);
  }
  for (let i = 1; i < 20; i++) { // little lit portholes in the gallery
    const a = (i / 20) * Math.PI;
    const p = rim(a, -0.38, 1.04);
    const turn = Math.atan2(p.x / (RX * RX), p.z / (RZ * RZ));
    b.add(new THREE.TorusGeometry(0.34, 0.08, 8, 20), M.brass, p.x, p.y, p.z, 0, turn);
    b.add(new THREE.CircleGeometry(0.3, 20), M.window, p.x, p.y, p.z, 0, turn);
  }
  // ladder up the shell
  for (let k = 0; k < 11; k++) {
    const p = onShell(Math.PI * 0.62, 0.04 + k * 0.08).multiplyScalar(1.04);
    b.add(rod(0.06, 0.9, 6), M.timber, p.x, p.y, p.z, 0, 0, Math.PI / 2);
  }

  // neck and head are one smooth form, so there are no joins
  const path = new THREE.CatmullRomCurve3([V(-7.6, 0.4, 0), V(-10, 0.9, 0), V(-11.5, 2.4, 0), V(-12.5, 3.9, 0), V(-13.9, 4.5, 0), V(-15.3, 4.25, 0), V(-16.2, 3.95, 0)], false, 'centripetal');
  const girth = new THREE.SplineCurve([[0, 2.6], [0.2, 2.05], [0.42, 1.55], [0.6, 1.9], [0.74, 2.3], [0.87, 1.85], [0.95, 1.2], [1, 0.05]]
    .map(([t, r]) => new THREE.Vector2(t, r)));
  const radiusAt = (t) => { // girth at a fraction of the way along
    let best = girth.getPoint(0);
    for (let i = 1; i <= 200; i++) {
      const p = girth.getPoint(i / 200);
      if (Math.abs(p.x - t) < Math.abs(best.x - t)) best = p;
    }
    return best.y;
  };
  const neck = new THREE.TubeGeometry(path, 90, 1, 36);
  const at = neck.attributes.position;
  for (let i = 0; i <= 90; i++) {
    const centre = path.getPointAt(i / 90);
    const r = radiusAt(i / 90);
    for (let j = 0; j <= 36; j++) {
      const k = i * 37 + j;
      const v = V().fromBufferAttribute(at, k).sub(centre).multiplyScalar(r).add(centre);
      at.setXYZ(k, v.x, v.y, v.z);
    }
  }
  neck.computeVertexNormals();
  b.add(neck, M.skin, 0, 0, 0);

  // how far the cheek sticks out at a given point, so the face sits on the surface
  const surface = (x, y) => {
    let t = 1, centre = path.getPointAt(1);
    for (let i = 100; i >= 55; i--) {
      const p = path.getPointAt(i / 100);
      if (Math.abs(p.x - x) < Math.abs(centre.x - x)) { centre = p; t = i / 100; }
    }
    return Math.sqrt(Math.max(radiusAt(t) ** 2 - (y - centre.y) ** 2, 0.04));
  };
  const onFace = (x, y, lift = 0) => [x, y, surface(x, y) + lift];
  for (const side of [-1, 1]) {
    const [ex, ey, ez] = onFace(-14.5, 4.85, -0.04);
    b.add(sphere(0.34, 0.9, 1.15, 0.5), M.ink, ex, ey, side * ez);
    b.add(sphere(0.11), M.cream, ex - 0.08, ey + 0.16, side * (ez + 0.17));
    b.add(sphere(0.05), M.cream, ex + 0.08, ey - 0.12, side * (ez + 0.18));
    // heavy, sleepy eyelid and brow
    b.add(limb([onFace(-15.05, 5.0, 0.08), onFace(-14.55, 5.38, 0.2), onFace(-13.95, 5.1, 0.08)].map(([x, y, z]) => [x, y, side * z]), 0.13, 0.13, 24, 10), M.skin, 0, 0, 0);
    b.add(limb([onFace(-15, 5.5), onFace(-14.4, 5.85), onFace(-13.7, 5.6)].map(([x, y, z]) => [x, y, side * z]), 0.1, 0.05, 20, 8), M.skinDark, 0, 0, 0);
    // gentle smile
    b.add(limb([onFace(-15.95, 3.9, 0.02), onFace(-15.2, 3.45, 0.04), onFace(-14.2, 3.5, 0.03), onFace(-13.7, 3.85, 0.02)].map(([x, y, z]) => [x, y, side * z]), 0.055, 0.04, 30, 8), M.ink, 0, 0, 0);
    const [cx, cy, cz] = onFace(-13.75, 4.25, -0.05);
    b.add(sphere(0.46, 1.2, 0.7, 0.18), M.blush, cx, cy, side * cz);
    const [nx, ny, nz] = onFace(-15.9, 4.35);
    b.add(sphere(0.09), M.skinDark, nx, ny, side * nz);
  }
  b.add(limb([[9, 0.3, 0], [11, -0.2, 0], [12.6, 0.4, 0], [13.2, 1.6, 0]], 1.3, 0.12), M.skin, 0, 0, 0);

  // village on top
  cottage(b, -4.6, 5, 0.6, 1.9, 3.4, M.plaster, M.roofRed, 0.2);
  cottage(b, 0.4, 6.1, -0.6, 2.3, 4.8, M.butter, M.roofPlum, -0.1);
  cottage(b, 5, 4.6, 0.9, 1.7, 3, M.sage, M.roofBlue, -0.35);
  cottage(b, -1.8, 5.2, 3, 1.15, 1.9, M.rose, M.roofBlue, 0);
  cottage(b, 3, 5, 3.2, 1, 1.7, M.plaster, M.roofRed, 0.1);
  for (const [x, y] of [[-2.4, 12.5], [2.6, 15]]) { // chimneys; smoke rises from these tops
    b.add(limb([[x * 0.6, y - 6, -1.6], [x * 1.05, y - 2.6, -1.6], [x, y - 0.2, -1.6]], 0.55, 0.42, 20, 14), M.iron, 0, 0, 0);
    for (const dy of [-0.2, -1.4]) b.add(new THREE.TorusGeometry(0.5, 0.14, 10, 24), M.brass, x, y + dy, -1.6, Math.PI / 2);
  }
  // rope bridge, pipes and bunting
  b.add(limb([[-3.4, 8.8, 1.4], [-1.9, 8, 2], [-0.6, 8.7, 1.7]], 0.14, 0.14, 24, 8), M.timber, 0, 0, 0);
  b.add(limb([[-6.4, 5, 2.2], [-6.9, 7.2, 1.4], [-5.8, 8.2, 0.6]], 0.2, 0.2, 24, 10), M.brass, 0, 0, 0);
  b.add(limb([[6.4, 4.2, 2], [7.2, 6, 1.2], [6, 7, 0.8]], 0.2, 0.2, 24, 10), M.brass, 0, 0, 0);
  const line = new THREE.CatmullRomCurve3([V(-4.6, 11.9, 0.6), V(-2, 10.6, 2), V(0.4, 15.4, -0.4)]);
  const line2 = new THREE.CatmullRomCurve3([V(0.4, 15.4, -0.4), V(3, 10.8, 2), V(5, 10.9, 0.9)]);
  for (const curve of [line, line2]) {
    b.add(new THREE.TubeGeometry(curve, 40, 0.035, 5), M.timber, 0, 0, 0);
    for (let i = 1; i < 9; i++) {
      const p = curve.getPointAt(i / 9);
      b.add(new THREE.ConeGeometry(0.28, 0.65, 3), i % 2 ? M.flag : M.cream, p.x, p.y - 0.33, p.z, Math.PI);
    }
  }
  // gears and hanging lanterns on the flank
  for (const [x, up, size] of [[-4.5, 0.42, 1], [0.5, 0.24, 1.35], [5, 0.42, 0.85]]) {
    const a = Math.acos(x / (RX * Math.cos(up)));
    const p = onShell(a, up);
    b.add(new THREE.TorusGeometry(size, size * 0.2, 12, 32), M.brass, p.x, p.y, p.z + 0.25);
    for (let k = 0; k < 8; k++) {
      const t = (k / 8) * Math.PI * 2;
      b.add(sphere(size * 0.2), M.brass, p.x + Math.cos(t) * size * 1.2, p.y + Math.sin(t) * size * 1.2, p.z + 0.25);
      if (k < 4) b.add(rod(0.08, size * 2, 8), M.iron, p.x, p.y, p.z + 0.2, 0, 0, t);
    }
  }
  for (const x of [-7, -2.6, 3.4, 7.4]) {
    const z = Math.sqrt(1 - (x / RX) ** 2) * RZ + 0.7;
    b.add(rod(0.04, 1.2, 6), M.iron, x, -1, z);
    b.add(sphere(0.42, 1, 1.15, 1), M.window, x, -1.9, z);
  }
  for (const [x, y, z, r] of [[-7, 3.4, 2.6, 1.3], [-3, 5.2, 3.4, 0.9], [1.4, 5.4, 3.8, 1], [6.8, 3.4, 2.8, 1.2], [3, 6, -2.6, 1.8], [-5, 4.6, -2.4, 1.6]]) {
    b.add(blob(r, 0.2).scale(1.2, 0.75, 1), M.moss, x, y, z);
    leafy(b, x, y, z, r * 1.2, r * 0.75, r, Math.round(r * 40), 0.26);
    for (let i = 0; i < 5; i++) b.add(sphere(0.16), i % 2 ? M.cream : M.rose, x + between(-r, r) * 0.8, y + r * 0.6, z + between(0, r * 0.7));
  }

  const home = b.build();
  const legs = [[-6.8, 4.6], [6.8, 4.6], [-6.8, -4.6], [6.8, -4.6]].map(([x, z]) => {
    const l = builder();
    const out = Math.sign(z) * 0.8;
    const shape = lathe([[0.05, -5.2], [1.5, -5.2], [2.1, -4.75], [1.8, -4.1], [1.4, -3.2], [1.45, -2], [1.75, -0.8], [1.9, 0.2], [1.2, 1.1], [0.05, 1.3]], 40);
    const bend = shape.attributes.position;
    for (let i = 0; i < bend.count; i++) { // a slight bow at the knee
      const y = bend.getY(i);
      const t = THREE.MathUtils.clamp((0.3 - y) / 5, 0, 1);
      bend.setXYZ(i, bend.getX(i) - Math.sin(t * Math.PI) * 0.45 - t * 0.2, y, bend.getZ(i) + Math.sin(t * Math.PI * 0.7) * out);
    }
    shape.computeVertexNormals();
    l.add(shape, M.skin, 0, 0, 0);
    const toe = Math.sin(Math.PI * 0.7) * out;
    for (const a of [-0.6, 0, 0.6]) {
      l.add(sphere(0.34, 1, 0.8, 0.6), M.cream, -0.2 + Math.sin(a) * 1.9, -4.85, toe + Math.sign(z) * Math.cos(a) * 1.85, 0, Math.sign(z) * a);
    }
    l.add(new THREE.TorusGeometry(1.5, 0.17, 12, 40), M.brass, -0.6, -3.25, Math.sin(Math.PI * 0.69) * out, Math.PI / 2);
    const leg = l.build();
    leg.position.set(x, 0, z);
    home.add(leg);
    return leg;
  });
  outline(home);
  return { home, legs };
}

/* ---------- The floating garden ---------- */

// A smooth rocky underside with soft ridges and a rounded grass lip.
export function islandBase(b, r) {
  const rock = lathe([[0.02, -r * 1.35], [r * 0.2, -r * 1.15], [r * 0.34, -r * 0.8], [r * 0.62, -r * 0.55], [r * 0.82, -r * 0.28], [r * 1.02, -r * 0.04]], 64);
  const p = rock.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const n = 1 + 0.1 * Math.sin(a * 7 + y * 0.5) + 0.07 * Math.sin(a * 13 - y * 0.9) + 0.05 * Math.sin(y * 2.2);
    p.setXYZ(i, x * n, y, z * n);
  }
  rock.computeVertexNormals();
  b.add(rock, M.rock, 0, 0, 0);
  b.add(lathe([[r * 1.0, -r * 0.1], [r * 1.12, 0], [r * 1.06, r * 0.1], [r * 0.7, r * 0.12], [0.02, r * 0.14]], 64), M.grass, 0, 0, 0);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    b.add(blob(r * between(0.07, 0.15), 0.16).scale(1, 0.7, 1), i % 3 ? M.moss : M.leafLight, Math.cos(a) * r * 1.03, r * 0.02, Math.sin(a) * r * 1.03);
  }
  for (let i = 0; i < 70; i++) {
    const a = between(-2.2, 2.2);
    leafy(b, Math.sin(a) * r * 1.05, r * between(-0.02, 0.1), Math.cos(a) * r * 1.05, r * 0.07, r * 0.05, r * 0.07, 6, r * 0.028);
  }
  for (let i = 0; i < 26; i++) { // boulders jutting from the rock face
    const a = between(-2, 2), depth = between(0.08, 0.7);
    const reach = r * (1 - depth * 0.62);
    b.add(blob(r * between(0.05, 0.11), 0.3), M.rock, Math.sin(a) * reach, -r * depth, Math.cos(a) * reach);
  }
  for (let i = 0; i < 9; i++) { // trailing roots
    const a = between(-2, 2);
    const from = r * between(0.75, 1);
    const drop = r * between(0.35, 0.9);
    const at = (k, y) => [Math.sin(a + k * 0.08) * from * (1 - k * 0.12), y, Math.cos(a + k * 0.08) * from * (1 - k * 0.12)];
    b.add(limb([at(0, 0), at(1, -drop * 0.4), at(0.3, -drop * 0.75), at(1.2, -drop)], r * 0.022, r * 0.004, 24, 6), M.trunk, 0, 0, 0);
  }
}

export function skyGarden(b) {
  // curved ramparts with rounded coping, arches and crenels, on two terraces
  const wall = (radius, y, height, start, length) => {
    b.add(lathe([[radius + 0.3, 0], [radius + 0.15, height - 0.1], [radius + 0.45, height + 0.15], [radius, height + 0.55],
      [radius - 0.7, height + 0.2], [radius - 0.45, height], [radius - 0.55, 0]], 48, start, length), M.stone, 0, y, 0);
    for (const level of [0.12, height - 0.05]) { // carved string courses
      b.add(new THREE.TorusGeometry(radius + 0.32, 0.1, 8, 60, length).rotateZ(Math.PI / 2 - start - length), M.stoneDark, 0, y + level, 0, -Math.PI / 2, 0, 0);
    }
    for (let a = start + 0.1; a < start + length - 0.05; a += 3 / radius) {
      const rise = Math.min(1.9, height * 0.7);
      b.add(arch(1.2, rise + 0.22), M.stone, Math.sin(a) * (radius + 0.42), y + 0.2, Math.cos(a) * (radius + 0.42), 0, a);
      b.add(arch(0.86, rise), M.stoneDark, Math.sin(a) * (radius + 0.48), y + 0.25, Math.cos(a) * (radius + 0.48), 0, a);
      b.add(arch(0.55, rise * 0.7), M.window, Math.sin(a) * (radius + 0.52), y + 0.3, Math.cos(a) * (radius + 0.52), 0, a);
      b.add(sphere(0.42, 1, 1.2, 1), M.stone, Math.sin(a + 1.4 / radius) * radius, y + height + 0.7, Math.cos(a + 1.4 / radius) * radius);
      const mid = a + 1.5 / radius;
      if (mid < start + length) { // sloped buttress with a mossy cap
        b.add(soft(0.55, height * 0.8, 0.7, 0.12), M.stoneDark, Math.sin(mid) * (radius + 0.45), y + height * 0.4, Math.cos(mid) * (radius + 0.45), 0, mid);
        b.add(bead(0.34).scale(1.1, 0.6, 1), M.moss, Math.sin(mid) * (radius + 0.5), y + height * 0.82, Math.cos(mid) * (radius + 0.5));
      }
    }
    for (let a = start + 0.05; a < start + length; a += 0.95 / radius) { // merlons
      b.add(soft(0.5, 0.55, 0.42, 0.12), M.stone, Math.sin(a) * (radius + 0.12), y + height + 0.72, Math.cos(a) * (radius + 0.12), 0, a);
    }
  };
  wall(12.8, 1.2, 3, -1.7, 1.35);
  wall(12.8, 1.2, 2.2, -0.1, 1.05);
  wall(12.8, 1.2, 1.4, 1.2, 0.6);
  b.add(lathe([[9.2, 0], [9, 2.2], [8.4, 2.9], [6, 3.1], [0.02, 3.2]], 64), M.grass, 0, 1.4, 0);
  wall(9, 3.4, 2.8, -1.25, 0.9);
  wall(9, 3.4, 2, 0.2, 1.25);

  // round towers with domes
  for (const [x, z, h, r] of [[-9.6, 6, 7.5, 1.35], [10, 5, 6, 1.2], [-3.2, 9.4, 4.6, 1], [6.4, -3, 8.5, 1.1]]) {
    b.add(lathe([[r * 1.3, 0], [r, h * 0.2], [r * 0.88, h * 0.8], [r * 1.1, h * 0.92], [r * 1.15, h]], 32), M.stone, x, 1.4, z);
    b.add(lathe([[r * 1.2, 0], [r * 1.05, r * 0.5], [r * 0.6, r * 1.05], [0.05, r * 1.3]], 32), M.moss, x, 1.4 + h, z);
    b.add(rod(0.07, 1.2, 6), M.brass, x, 1.4 + h + r * 1.7, z);
    b.add(sphere(0.22), M.brass, x, 1.4 + h + r * 1.3 + 0.2, z);
    windowOn(b, x, 1.4 + h * 0.55, z, r * 0.93, 0, r * 0.55, r * 1.05);
    for (const k of [0.25, 0.5, 0.86]) b.add(new THREE.TorusGeometry(r * (k > 0.8 ? 1.1 : 0.98), 0.09, 8, 36), M.stoneDark, x, 1.4 + h * k, z, Math.PI / 2);
    windowOn(b, x, 1.4 + h * 0.22, z, r * 1.02, 0.7, r * 0.35, r * 0.6);
    leafy(b, x - r * 0.5, 1.4 + h * 0.2, z + r * 0.4, r * 0.8, h * 0.22, r * 0.8, 50, 0.24);
    const deck = 1.4 + h * 0.76; // balcony with a railing
    b.add(new THREE.CylinderGeometry(r * 1.4, r * 1.05, 0.28, 28), M.stoneDark, x, deck, z);
    b.add(new THREE.TorusGeometry(r * 1.34, 0.06, 6, 36), M.brass, x, deck + 0.66, z, Math.PI / 2);
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2;
      b.add(rod(0.045, 0.6, 5), M.stone, x + Math.sin(a) * r * 1.34, deck + 0.38, z + Math.cos(a) * r * 1.34);
    }
    for (let k = 0; k < 10; k++) { // brass ribs over the dome
      const a = (k / 10) * Math.PI * 2;
      const at = (out, up) => [x + Math.sin(a) * r * out, 1.4 + h + r * up, z + Math.cos(a) * r * out];
      b.add(limb([at(1.22, 0.02), at(1.07, 0.5), at(0.63, 1.06), at(0.06, 1.32)], 0.06, 0.035, 14, 5), M.brass, 0, 0, 0);
    }
    for (const a of [-0.75, 0.75]) windowOn(b, x, 1.4 + h * 0.55, z, r * 0.92, a, r * 0.3, r * 0.65);
    b.add(new THREE.ConeGeometry(0.26, 1.2, 3), M.flag, x + 0.6, 1.4 + h + r * 1.7 + 0.35, z, 0, 0, -Math.PI / 2);
  }
  // slim turrets with tall slate spires on the upper terrace
  for (const [x, z, h, r] of [[-6.4, 3.4, 5.4, 0.75], [7, 2.6, 4.6, 0.7], [-8, -1.5, 6.4, 0.65]]) {
    b.add(lathe([[r * 1.2, 0], [r, h * 0.3], [r * 0.9, h * 0.9], [r * 1.12, h]], 28), M.plaster, x, 3.8, z);
    tiledRoof(b, x, 3.8 + h, z, r * 0.95, M.roofBlue);
    b.add(sphere(0.18), M.brass, x, 3.8 + h + r * 1.95, z);
    windowOn(b, x, 3.8 + h * 0.65, z, r * 0.93, 0, r * 0.55, r * 1.1);
    windowOn(b, x, 3.8 + h * 0.3, z, r * 0.98, 0.6, r * 0.4, r * 0.75);
  }
  // a columned pavilion at the foot of the great tree
  b.add(new THREE.CylinderGeometry(3, 3.3, 0.6, 40), M.stone, 1, 4.5, 4.6);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + 0.31;
    const x = 1 + Math.sin(a) * 2.5, z = 4.6 + Math.cos(a) * 2.5;
    b.add(rod(0.2, 2.8, 12), M.plaster, x, 6.2, z);
    for (const y of [4.9, 7.55]) b.add(soft(0.55, 0.22, 0.55, 0.08), M.stoneDark, x, y, z, 0, a);
  }
  b.add(new THREE.CylinderGeometry(2.95, 2.8, 0.5, 40), M.stone, 1, 7.9, 4.6);
  b.add(new THREE.TorusGeometry(2.95, 0.12, 8, 48), M.brass, 1, 8.15, 4.6, Math.PI / 2);
  b.add(lathe([[2.7, 0], [2.4, 1], [1.5, 1.9], [0.05, 2.3]], 40), M.moss, 1, 8.15, 4.6);
  b.add(rod(0.08, 1.3, 6), M.brass, 1, 11, 4.6);
  b.add(sphere(0.3), M.brass, 1, 10.6, 4.6);
  b.add(bead(0.75), M.window, 1, 6.1, 4.6); // the lamp kept inside
  // gatehouse with a round window and a long flight of steps
  b.add(soft(2.9, 3.8, 1.5, 0.2), M.stone, -2.8, 3.1, 12.3, 0, -0.22);
  b.add(new THREE.ConeGeometry(2.25, 1.7, 4), M.roofPlum, -2.8, 5.85, 12.3, 0, Math.PI / 4 - 0.22);
  b.add(sphere(0.2), M.brass, -2.8, 6.8, 12.3);
  b.add(arch(1.5, 2.2), M.timber, -2.98, 1.3, 13.11, 0, -0.22);
  b.add(arch(1.05, 1.9), M.window, -2.99, 1.3, 13.15, 0, -0.22);
  b.add(new THREE.CircleGeometry(0.45, 24), M.window, -2.98, 4.3, 13.12, 0, -0.22);
  b.add(new THREE.TorusGeometry(0.5, 0.1, 8, 28), M.brass, -2.98, 4.3, 13.14, 0, -0.22);
  for (const dx of [-1.55, 1.55]) {
    b.add(rod(0.42, 4.6, 14), M.stone, -2.8 + dx, 3.5, 12.9 + dx * 0.22);
    b.add(new THREE.ConeGeometry(0.62, 1.3, 14), M.roofBlue, -2.8 + dx, 6.45, 12.9 + dx * 0.22);
  }
  for (let k = 0; k < 9; k++) b.add(soft(1.5, 0.28, 0.7, 0.08), M.stone, -1.7 + k * 0.17, 1.7 + k * 0.34, 12 - k * 0.55, 0, -0.22);
  // long banners down the ramparts
  for (const [a, material] of [[-1.45, M.flag], [-0.72, M.cloth], [0.3, M.flag], [0.78, M.cloth]]) {
    const x = Math.sin(a) * 13.45, z = Math.cos(a) * 13.45;
    b.add(rod(0.07, 1.25, 6), M.brass, x, 3.7, z, 0, a, Math.PI / 2);
    b.add(box(0.95, 2.1, 0.06), material, x, 2.65, z, 0, a);
    b.add(new THREE.ConeGeometry(0.48, 0.6, 3).scale(1, 1, 0.08), material, x, 1.3, z, 0, a, Math.PI);
  }
  // flowering bushes along the terraces
  for (let i = 0; i < 22; i++) {
    const a = between(-1.7, 1.7), d = between(10, 12);
    const x = Math.sin(a) * d, z = Math.cos(a) * d;
    b.add(blob(between(0.45, 0.8), 0.22, 18, 12), i % 2 ? M.leaf : M.leafLight, x, 1.9, z);
    leafy(b, x, 1.9, z, 0.7, 0.65, 0.7, 22, 0.2);
    for (let k = 0; k < 4; k++) b.add(bead(0.12), k % 2 ? M.cream : M.rose, x + between(-0.5, 0.5), 2.3 + between(-0.2, 0.3), z + 0.65);
  }
  // an old aqueduct arch between the terraces
  for (const x of [-1.6, 2.2, 6]) {
    b.add(new THREE.TorusGeometry(1.9, 0.34, 12, 32, Math.PI), M.stone, x, 3.4, 10.6);
    b.add(rod(0.42, 2.4, 16), M.stone, x - 1.9, 2.3, 10.6);
  }
  b.add(rod(0.42, 2.4, 16), M.stone, 7.9, 2.3, 10.6);

  // the great tree: twisting trunk, spreading branches and roots, layered canopy
  b.add(limb([[0, 4, -2], [-0.8, 7.5, -2], [0.6, 10.5, -2.2], [0.2, 13.5, -2]], 2.7, 1.3, 40, 20), M.trunk, 0, 0, 0);
  for (const [x, y, z] of [[-8, 14.5, -1], [8.2, 14, -1.5], [-4, 18, -3], [4.5, 18.5, -2], [0.5, 19, 1]]) {
    b.add(limb([[0, 10, -2], [x * 0.4, y - 2.8, z], [x * 0.85, y, z]], 0.9, 0.25, 28, 12), M.trunk, 0, 0, 0);
  }
  for (let i = 0; i < 7; i++) {
    const a = -1.8 + i * 0.6;
    b.add(limb([[0, 6.5, -2], [Math.sin(a) * 3.5, 5, -2 + Math.cos(a) * 3.5], [Math.sin(a) * 7.5, 4.4, -2 + Math.cos(a) * 7]], 0.85, 0.1, 28, 10), M.trunk, 0, 0, 0);
  }
  const greens = [M.leafDeep, M.leaf, M.leaf, M.leafLight];
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4;
    const r = Math.sqrt((i + 0.5) / 40) * 10.5;
    const dome = Math.sqrt(1 - (r / 11.5) ** 2);
    const size = between(2.1, 3.1);
    const x = Math.cos(a) * r, y = 13 + dome * 7 + between(-0.8, 0.8), z = -2 + Math.sin(a) * r * 0.65;
    b.add(blob(size).scale(1.15, 0.85, 1), greens[Math.min(3, Math.floor(dome * 4.2 + rand() - 0.5))] ?? M.leaf, x, y, z);
    leafy(b, x, y, z, size * 1.15, size * 0.85, size, 70, 0.42);
  }
  for (let i = 0; i < 26; i++) { // hanging vines that sway into curves
    const a = between(-1.8, 1.8);
    const h = between(2, 7);
    const p = (k, y) => [Math.sin(a + k) * 13.9, y, Math.cos(a + k) * 13.9];
    b.add(limb([p(0, 1.2), p(0.02, 1.2 - h * 0.5), p(-0.01, 1.2 - h)], 0.07, 0.02, 14, 6), M.leaf, 0, 0, 0);
    for (let k = 0; k < h * 3.2; k++) {
      const [vx, vy, vz] = p(between(-0.025, 0.025), 1.2 - k / 3.2);
      b.add(new THREE.ShapeGeometry(leafShape, 4).scale(0.3, 0.3, 1), leaves[k % 4], vx, vy, vz + 0.1, 0, a, between(0, 6));
    }
  }
}

/* ---------- Windmill ---------- */

export function windmill() {
  const b = builder();
  b.add(lathe([[3.3, 0], [2.7, 1.5], [2.1, 5], [1.7, 9], [1.65, 11.6]], 40), M.plaster, 0, 0, 0);
  for (const [r, y] of [[2.85, 1.1], [1.72, 9.2], [1.75, 11.6]]) b.add(new THREE.TorusGeometry(r, 0.17, 10, 40), M.timber, 0, y, 0, Math.PI / 2);
  tiledRoof(b, 0, 11.75, 0, 1.75, M.roofBlue);
  b.add(sphere(0.26), M.brass, 0, 15.35, 0);
  windowOn(b, 0, 6, 0, 2, 0, 0.8, 1.3);
  windowOn(b, 0, 0.1, 0, 3.25, 0, 1.2, 2.2);
  windowOn(b, 0, 3.2, 0, 2.42, -0.75, 0.6, 0.95);
  windowOn(b, 0, 7.6, 0, 1.85, 0.75, 0.55, 0.85);
  footing(b, 0, 0, 0, 3.3);
  // wooden gallery around the tower
  b.add(new THREE.CylinderGeometry(2.8, 2.5, 0.3, 40), M.timber, 0, 4.6, 0);
  b.add(new THREE.TorusGeometry(2.75, 0.07, 8, 48), M.timber, 0, 5.55, 0, Math.PI / 2);
  for (let k = 0; k < 28; k++) {
    const a = (k / 28) * Math.PI * 2;
    b.add(rod(0.05, 0.85, 6), M.timber, Math.sin(a) * 2.75, 5.15, Math.cos(a) * 2.75);
  }
  for (let k = 0; k < 9; k++) { // ivy climbing one side
    const y = 0.9 + k * 0.62, a = -0.95 + Math.sin(k * 1.7) * 0.3;
    const r = 2.95 - y * 0.17;
    leafy(b, Math.sin(a) * r, y, Math.cos(a) * r, 0.5, 0.45, 0.35, 22, 0.17);
  }

  const s = builder();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.2;
    const place = (along, across, z = 0) => [-Math.sin(a) * along + Math.cos(a) * across, Math.cos(a) * along + Math.sin(a) * across, z];
    s.add(rod(0.14, 8.4, 10), M.timber, ...place(4.2, 0), 0, 0, a);
    for (const across of [0.85, 1.65]) s.add(rod(0.06, 6, 8), M.timber, ...place(5.1, across), 0, 0, a);
    for (let k = 0; k < 8; k++) s.add(rod(0.055, 1.75, 6), M.timber, ...place(2.2 + k * 0.84, 0.85), 0, 0, a + Math.PI / 2);
    const sail = new THREE.PlaneGeometry(1.55, 5.4, 8, 16);
    const cloth = sail.attributes.position;
    for (let v = 0; v < cloth.count; v++) { // wind fills the canvas
      cloth.setZ(v, -Math.cos((cloth.getX(v) / 1.55) * Math.PI) * 0.28 * (0.6 + 0.4 * Math.cos((cloth.getY(v) / 5.4) * Math.PI)));
    }
    sail.computeVertexNormals();
    s.add(sail, M.cloth, ...place(5.3, 0.85, -0.05), 0, 0, a);
  }
  s.add(sphere(0.55), M.brass, 0, 0, 0.15);

  const tower = outline(b.build());
  const sails = outline(s.build());
  sails.position.set(0, 10.6, 2.5);
  tower.add(sails);
  return { tower, sails };
}

/* ---------- Landmarks for the smaller islands ---------- */

// Trailing ivy: a curved stem hung with little leaves.
function ivy(b, x, y, z, drop) {
  b.add(limb([[x, y, z], [x + 0.18, y - drop * 0.5, z + 0.12], [x - 0.08, y - drop, z + 0.06]], 0.05, 0.02, 12, 5), M.leaf, 0, 0, 0);
  for (let k = 0; k < drop * 6; k++) {
    b.add(new THREE.ShapeGeometry(leafShape, 3).scale(0.2, 0.2, 1), leaves[k % 4],
      x + between(-0.18, 0.22), y - k / 6, z + 0.14, 0, between(-0.4, 0.4), between(0, 6));
  }
}

// A round tree with a bent trunk.
export function littleTree(b, x, y, z, size) {
  b.add(limb([[x, y, z], [x - size * 0.2, y + size * 0.8, z], [x + size * 0.1, y + size * 1.5, z]], size * 0.18, size * 0.08, 14, 8), M.trunk, 0, 0, 0);
  for (const side of [-1, 1]) { // forked branches and spreading roots
    b.add(limb([[x - size * 0.1, y + size * 0.85, z], [x + side * size * 0.35, y + size * 1.3, z], [x + side * size * 0.6, y + size * 1.65, z]], size * 0.08, size * 0.03, 10, 6), M.trunk, 0, 0, 0);
    b.add(limb([[x, y + size * 0.3, z], [x + side * size * 0.25, y + size * 0.05, z + size * 0.1], [x + side * size * 0.5, y, z + size * 0.2]], size * 0.1, size * 0.02, 8, 6), M.trunk, 0, 0, 0);
  }
  for (const [dx, dy, dz, r, material] of [[-0.6, 1.7, 0, 0.55, M.leafDeep], [0.6, 1.75, 0, 0.6, M.leaf], [0.05, 2.35, -0.1, 0.62, M.leafLight], [-0.35, 2.1, 0.3, 0.46, M.leaf], [0.4, 2.15, 0.3, 0.42, M.leafLight]]) {
    b.add(blob(size * r, 0.2, 22, 16), material, x + dx * size, y + dy * size, z + dz * size);
    leafy(b, x + dx * size, y + dy * size, z + dz * size, size * r, size * r, size * r, 40, size * 0.15);
  }
  for (let i = 0; i < 9; i++) { // blossoms
    b.add(bead(size * 0.07), i % 2 ? M.cream : M.rose, x + between(-0.9, 0.9) * size, y + between(1.5, 2.6) * size, z + between(0.5, 0.75) * size);
  }
}

function meadowTuft(b, r, y) {
  for (let i = 0; i < 40; i++) {
    const a = between(-2.4, 2.4), d = between(0.3, 0.95) * r;
    b.add(bead(0.14), [M.cream, M.rose, M.butter, M.leafLight][i % 4], Math.sin(a) * d, y + between(0, 0.2), Math.cos(a) * d);
  }
}

export function watchTower(b, r) {
  const base = r * 0.1;
  b.add(lathe([[2.35, 0], [2, 1.2], [1.8, 5.6], [2.05, 6.3], [2.1, 6.6]], 40), M.stone, 0, base, 0);
  footing(b, 0, base, 0, 2.35);
  for (const [radius, y] of [[2.02, 1.3], [1.9, 3.4], [2.1, 6.5]]) b.add(new THREE.TorusGeometry(radius, 0.13, 8, 44), M.stoneDark, 0, base + y, 0, Math.PI / 2);
  tiledRoof(b, 0, base + 6.7, 0, 1.75, M.roofPlum);
  b.add(rod(0.07, 1.5, 6), M.brass, 0, base + 10.8, 0);
  b.add(new THREE.ConeGeometry(0.28, 1.3, 3), M.flag, 0.65, base + 11.3, 0, 0, 0, -Math.PI / 2);
  windowOn(b, 0, base + 4.3, 0, 1.84, -0.4, 0.65, 1.15);
  windowOn(b, 0, base + 2, 0, 1.97, 0.55, 0.55, 0.9);
  b.add(arch(1.15, 1.7), M.timber, -0.9, base, 2.2, 0, -0.4);
  b.add(bead(0.1), M.brass, -0.65, base + 0.75, 2.34);
  ivy(b, 1.4, base + 5.8, 1.3, 3.6);
  ivy(b, -1.75, base + 3.6, 0.8, 2.4);
  littleTree(b, -3.8, base, 1, 1.5);
  littleTree(b, 3.9, base, -0.5, 1.1);
  meadowTuft(b, r, base + 0.05);
}

export function ruinArch(b, r) {
  const base = r * 0.1;
  for (const side of [-1, 1]) { // pillars of stacked, uneven blocks
    for (let k = 0; k < 7; k++) {
      b.add(soft(between(0.95, 1.12), 0.6, 1, 0.14), k % 3 ? M.stone : M.stoneDark, side * 2, base + 0.32 + k * 0.62, 0, 0, between(-0.08, 0.08));
    }
    b.add(soft(1.4, 0.3, 1.3, 0.1), M.stoneDark, side * 2, base + 4.5, 0);
  }
  for (let k = 0; k <= 10; k++) { // wedge stones around the curve
    const a = (k / 10) * Math.PI;
    b.add(soft(0.75, 0.62, 0.95, 0.12), k === 5 ? M.brass : k % 2 ? M.stone : M.stoneDark, Math.cos(a) * 2, base + 4.7 + Math.sin(a) * 2, 0, 0, 0, a - Math.PI / 2);
  }
  b.add(rod(0.03, 1.1, 5), M.timber, 0, base + 5.9, 0);
  b.add(bead(0.34), M.window, 0, base + 5.2, 0);
  ivy(b, -2.2, base + 4.9, 0.55, 3.2);
  ivy(b, 1.3, base + 6.3, 0.5, 2);
  for (const [x, z, h] of [[-3.6, -0.8, 1.6], [3.5, 0.9, 0.9]]) { // broken columns
    b.add(rod(0.45, h, 16), M.stone, x, base + h / 2, z);
    b.add(new THREE.TorusGeometry(0.46, 0.09, 8, 20), M.stoneDark, x, base + h, z, Math.PI / 2);
  }
  littleTree(b, 3, base, -1.8, 1.2);
  meadowTuft(b, r, base + 0.05);
}

// Small drifting islets. Kept light, because many of them are on screen at once.
export function islet(kind) {
  const b = builder();
  const r = 4;
  const rock = lathe([[0.02, -r * 1.5], [r * 0.2, -r * 1.2], [r * 0.42, -r * 0.75], [r * 0.75, -r * 0.42], [r, -r * 0.02]], 28);
  const p = rock.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const n = 1 + 0.14 * Math.sin(a * 5 + y + kind) + 0.08 * Math.sin(a * 11 - y * 1.7);
    p.setXYZ(i, x * n, y, z * n);
  }
  rock.computeVertexNormals();
  b.add(rock, M.rock, 0, 0, 0);
  b.add(lathe([[r * 0.98, -r * 0.12], [r * 1.12, 0], [r, r * 0.12], [0.02, r * 0.2]], 28), M.grass, 0, 0, 0);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    b.add(new THREE.IcosahedronGeometry(r * between(0.1, 0.18), 1).scale(1, 0.7, 1), i % 3 ? M.moss : M.leafLight, Math.cos(a) * r * 1.02, 0, Math.sin(a) * r * 1.02);
  }
  for (let i = 0; i < 9; i++) {
    const a = between(-1.9, 1.9), depth = between(0.15, 0.8), reach = r * (1 - depth * 0.6);
    b.add(new THREE.IcosahedronGeometry(r * between(0.1, 0.18), 1), M.rock, Math.sin(a) * reach, -r * depth, Math.cos(a) * reach);
  }
  for (const a of [-1.1, -0.2, 0.8]) ivy(b, Math.sin(a) * r * 1.05, 0, Math.cos(a) * r * 1.05, between(2.5, 4.5));
  const top = r * 0.16;
  if (kind === 0) littleTree(b, 0, top, 0, 2);
  if (kind === 1) {
    b.add(lathe([[1.3, 0], [1.2, 1], [1.25, 1.9]], 24), M.plaster, -0.5, top, 0);
    b.add(new THREE.ConeGeometry(1.8, 1.9, 24), M.roofRed, -0.5, top + 2.8, 0);
    windowOn(b, -0.5, top + 0.55, 0, 1.22, 0.35, 0.5, 0.8);
    littleTree(b, 2.1, top, -0.5, 0.9);
  }
  if (kind === 2) {
    for (const [x, h] of [[-1.4, 2.8], [0.1, 1.7], [1.6, 2.2]]) {
      b.add(rod(0.35, h, 12), M.stone, x, top + h / 2, 0);
      b.add(soft(0.95, 0.25, 0.95, 0.08), M.stoneDark, x, top + h, 0);
    }
    littleTree(b, -0.4, top, -1.5, 1.1);
  }
  meadowTuft(b, r, top);
  return outline(b.build());
}
