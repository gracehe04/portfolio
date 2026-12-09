// Meadow trees. Six detailed designs, each drawn once and repeated across the hills.
import * as THREE from 'three';
import { toon, painted, builder } from './train.js';
import { textures } from './textures.js';
import { blob, leafy, limb, outline } from './castles.js';

let seed = 913;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (a, b) => a + rand() * (b - a);

const trunk = painted(0x7f5b4a);
trunk.map = textures.bark();

// Loose leaves in four shades, dark underneath to sunlit on top.
const shades = (colors) => colors.map((color) => {
  const m = toon(color, { side: THREE.DoubleSide, emissive: new THREE.Color(color).multiplyScalar(0.12) });
  m.userData.noLine = true;
  return m;
});
const canopy = (colors) => {
  const m = painted(colors);
  m.map = textures.foliage();
  return m;
};

const ROUND = [
  { body: [0x427a60, 0x5d9a68, 0x7fb25c], leaf: [0x4f8f62, 0x6fae62, 0x9cc65a, 0xc4d870], dot: 0xfff2ee },
  { body: [0x5d9258, 0x86b455, 0xa9c85a], leaf: [0x6a9c56, 0x93bd55, 0xbcd562, 0xe0e48a], dot: 0xf29bb2 },
  { body: [0xb86a48, 0xd98a52, 0xe8a85a], leaf: [0xb75f45, 0xdd8450, 0xf0a859, 0xffcf7a], dot: 0xc94f42 },
];

function roundTree({ body, leaf, dot }) {
  const b = builder();
  b.add(limb([[0, -0.1, 0], [-0.12, 0.8, 0], [0.08, 1.7, 0]], 0.28, 0.14, 12, 9), trunk, 0, 0, 0);
  for (const [x, y] of [[-0.9, 2], [0.9, 2.1], [0.1, 2.7]]) { // branches reaching into the crown
    b.add(limb([[0, 1, 0], [x * 0.45, y - 0.55, 0.15], [x, y, 0.2]], 0.12, 0.04, 10, 6), trunk, 0, 0, 0);
  }
  for (const a of [-1.3, 0, 1.3]) { // roots
    b.add(limb([[0, 0.4, 0], [Math.sin(a) * 0.35, 0.08, Math.cos(a) * 0.3], [Math.sin(a) * 0.7, 0, Math.cos(a) * 0.55]], 0.14, 0.03, 8, 6), trunk, 0, 0, 0);
  }
  const bodies = body.map(canopy);
  const leaves = shades(leaf);
  for (const [x, y, z, r, tone] of [[-0.85, 1.95, 0, 0.7, 0], [0.88, 2.05, 0, 0.74, 0], [0, 2.3, -0.35, 0.95, 0], [-0.4, 2.6, 0.3, 0.7, 1], [0.5, 2.7, 0.25, 0.66, 1], [0.05, 3.1, 0, 0.66, 2]]) {
    b.add(blob(r, 0.22, 20, 14), bodies[tone], x, y, z);
    leafy(b, x, y, z, r, r, r, 38, 0.2, leaves);
  }
  const fruit = toon(dot, { emissive: new THREE.Color(dot).multiplyScalar(0.15) });
  for (let i = 0; i < 14; i++) {
    const a = between(-1.4, 1.4);
    b.add(new THREE.SphereGeometry(0.085, 8, 6), fruit, Math.sin(a) * between(0.5, 1.35), between(1.8, 3.2), 0.55 + Math.cos(a) * 0.4);
  }
  return outline(b.build());
}

// One tier of fir boughs: a skirt with a drooping, scalloped hem.
function skirt(radius, height, tips) {
  const g = new THREE.ConeGeometry(radius, height, tips * 6, 5, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const low = Math.max(0, 0.5 - y / height); // 0 at the tip of the tier, 1 at the hem
    const point = Math.abs(Math.sin((Math.atan2(z, x) * tips) / 2));
    const reach = 1 + low * (point * 0.3 - 0.1);
    p.setXYZ(i, x * reach, y - low * low * point * height * 0.22, z * reach);
  }
  g.computeVertexNormals();
  return g;
}

const PINE = [
  { body: 0x356b57, leaf: [0x2f5f4e, 0x41785a, 0x58905a, 0x7aa862] },
  { body: 0x4c855a, leaf: [0x3f7354, 0x5a925a, 0x77aa5c, 0x9dc268] },
  { body: 0x3d7468, leaf: [0x346056, 0x47806a, 0x62997a, 0x8ab48c] },
];

function pineTree({ body, leaf }) {
  const b = builder();
  b.add(limb([[0, -0.1, 0], [0.03, 0.8, 0], [0, 1.6, 0]], 0.22, 0.14, 8, 9), trunk, 0, 0, 0);
  const needles = canopy(body);
  needles.side = THREE.DoubleSide;
  const tufts = shades(leaf);
  for (let k = 0; k < 5; k++) {
    const r = 1.35 - k * 0.22, y = 1.5 + k * 0.62;
    b.add(skirt(r, 1.25, 9), needles, 0, y, 0, 0, k * 0.5);
    for (let i = 0; i < 22; i++) { // needle tufts along each hem
      const a = between(-2, 2);
      leafy(b, Math.sin(a) * r * 0.92, y - 0.5, Math.cos(a) * r * 0.92, 0.1, 0.08, 0.1, 1, 0.17, tufts);
    }
  }
  b.add(new THREE.ConeGeometry(0.14, 0.7, 8), needles, 0, 4.55, 0);
  return outline(b.build());
}

// Places every tree, sharing one copy of each design's geometry.
export function forest(spots) {
  const designs = [...ROUND.map(roundTree), ...PINE.map(pineTree)];
  const group = new THREE.Group();
  const place = new THREE.Object3D();
  designs.forEach((design, which) => {
    const mine = spots.filter((_, i) => i % designs.length === which);
    const copies = (source) => {
      const many = new THREE.InstancedMesh(source.geometry, source.material, mine.length);
      mine.forEach(({ x, y, z, size, turn }, i) => {
        place.position.set(x, y, z);
        place.rotation.set(0, turn, 0);
        place.scale.setScalar(size);
        place.updateMatrix();
        many.setMatrixAt(i, place.matrix);
      });
      many.castShadow = source.castShadow;
      group.add(many);
    };
    design.children.forEach((mesh) => {
      copies(mesh);
      mesh.children.forEach(copies); // its ink line
    });
  });
  return group;
}
