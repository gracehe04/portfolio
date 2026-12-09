// The flowers you plant in the meadow: layered petals, a seeded heart and two leaves.
// Each flower is a single mesh, coloured per vertex, and shared between all its copies.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon } from './train.js';

const COLOURS = [ // [deep at the throat, light at the tip]
  [0xd34c78, 0xffc9da],
  [0x7550bd, 0xdccbff],
  [0xe58a24, 0xfff09c],
  [0xee8fa6, 0xfffaf4],
];

const paint = (geometry, colourAt) => {
  const p = geometry.attributes.position;
  const colours = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) colourAt(i).toArray(colours, i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.deleteAttribute('uv');
  return geometry.index ? geometry.toNonIndexed() : geometry;
};

// One curved petal pointing along +x: cupped upward, with a vein down the middle.
function petal(length, width, { notch = 0, cup = 0.3, deep, light }) {
  const g = new THREE.PlaneGeometry(1, 1, 8, 6);
  const p = g.attributes.position;
  const shades = [];
  const a = new THREE.Color(deep), b = new THREE.Color(light);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = p.getY(i) * 2;
    const w = (width / 2) * Math.sin(Math.PI * (0.06 + u * 0.88)) ** 0.7;
    const x = length * u * (1 - notch * u ** 6 * (1 - Math.abs(v)));
    p.setXYZ(i, x, v * w, cup * u * u + 0.1 * v * v * u);
    const shade = a.clone().lerp(b, Math.min(1, u * 1.25) ** 1.4);
    if (Math.abs(v) < 0.1 && u < 0.7) shade.lerp(a, 0.4); // vein
    if (Math.abs(v) > 0.9) shade.lerp(a, 0.28); // inked edge
    shades.push(shade);
  }
  g.computeVertexNormals();
  return paint(g, (i) => shades[i]);
}

const ring = (count, turn, lift, make) => Array.from({ length: count }, (_, i) =>
  make().rotateZ((i / count) * Math.PI * 2 + turn).translate(0, 0, lift));

// A domed centre ringed with pollen.
function heart(radius, colour, seed) {
  const plain = (c) => () => new THREE.Color(c);
  const parts = [paint(new THREE.SphereGeometry(radius, 14, 8).scale(1, 1, 0.55).translate(0, 0, 0.14), plain(colour))];
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4, r = radius * Math.sqrt((i + 0.5) / 18) * 1.1;
    const z = 0.15 + 0.55 * Math.sqrt(Math.max(0, radius * radius - r * r));
    parts.push(paint(new THREE.SphereGeometry(radius * 0.17, 6, 4).translate(Math.cos(a) * r, Math.sin(a) * r, z), plain(i % 3 ? seed : 0xfff4cf)));
  }
  return parts;
}

const leaves = () => [2.5, 4.4].map((turn) => petal(1.6, 0.75, { cup: 0.05, deep: 0x3f7038, light: 0x93c45a })
  .rotateZ(turn).translate(0, 0, -0.12));

const KINDS = [
  // blossom: five heart-tipped petals with a paler second layer
  ([deep, light]) => [
    ...ring(5, 0, 0, () => petal(1.3, 1.05, { notch: 0.22, cup: 0.32, deep, light })),
    ...ring(5, 0.63, 0.07, () => petal(0.75, 0.55, { notch: 0.18, cup: 0.28, deep, light: 0xfff6f0 })),
    ...heart(0.3, 0xf6c04a, 0xa65f1e),
  ],
  // daisy: many slim petals around a wide centre
  ([deep, light]) => [
    ...ring(13, 0, 0, () => petal(1.35, 0.36, { notch: 0.06, cup: 0.18, deep, light })),
    ...ring(13, 0.24, 0.05, () => petal(1.0, 0.3, { cup: 0.26, deep, light })),
    ...heart(0.42, 0xe9a22c, 0x7a4318),
  ],
  // rosette: three cupped layers closing inwards
  ([deep, light]) => [
    ...ring(7, 0, 0, () => petal(1.2, 0.85, { cup: 0.3, deep, light })),
    ...ring(6, 0.45, 0.08, () => petal(0.88, 0.7, { cup: 0.42, deep, light })),
    ...ring(5, 0.2, 0.16, () => petal(0.56, 0.52, { cup: 0.4, deep, light })),
    ...heart(0.18, 0xffd766, 0xc27a22),
  ],
];

export function flowerKit() {
  const material = toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide, emissive: 0x1c0c14 });
  const shapes = KINDS.map((kind) => COLOURS.map((colour) => mergeGeometries([...leaves(), ...kind(colour)])));
  return (kind, colour) => new THREE.Mesh(shapes[kind % KINDS.length][colour % COLOURS.length], material);
}
