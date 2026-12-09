// Our own little sky boat: a wooden hull with cloth wings and a rear propeller.
import * as THREE from 'three';
import { toon, painted, builder, rod, box, soft, halo } from './train.js';
import { textures } from './textures.js';
import { outline } from './castles.js';

const M = {
  hull: painted(0x9a5b45),
  trim: toon(0xe0ac52, { emissive: 0x3a2408 }),
  dark: toon(0x5c3a3c),
  cloth: toon(0xf8ecd2, { side: THREE.DoubleSide }),
  stripe: toon(0xd4644f, { side: THREE.DoubleSide }),
  teal: painted(0x3f8f8a),
  glass: toon(0xbfeaf5, { transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
  lamp: new THREE.MeshBasicMaterial({ color: 0xffd98a }),
  skin: toon(0xf0c8a4),
  hair: toon(0x35283f),
  red: new THREE.MeshBasicMaterial({ color: 0xff7a62 }),
  green: new THREE.MeshBasicMaterial({ color: 0x86e6a8 }),
};
M.hull.map = M.dark.map = textures.bark();
M.cloth.map = textures.plaster();

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// A thin beam between two points.
function strut(b, material, from, to, radius = 0.05) {
  const a = V(...from), c = V(...to);
  const along = c.clone().sub(a);
  const turn = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), along.clone().normalize()));
  const mid = a.add(c).multiplyScalar(0.5);
  b.add(rod(radius, along.length(), 8), material, mid.x, mid.y, mid.z, turn.x, turn.y, turn.z);
}

// Rounded wing outline, extending toward +Z (mirrored for the other side).
function wing(b, side, y, span, chord) {
  const shape = new THREE.Shape();
  shape.moveTo(chord * 0.55, 0);
  shape.quadraticCurveTo(chord * 0.6, span * 0.75, chord * 0.1, span);
  shape.quadraticCurveTo(-chord * 0.45, span * 1.02, -chord * 0.5, span * 0.7);
  shape.lineTo(-chord * 0.55, 0);
  const slab = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, curveSegments: 20 });
  slab.rotateX(Math.PI / 2).scale(1, 1, side);
  if (side < 0) { // mirroring flips the faces, so restore their winding
    const g = slab.index ? slab.toNonIndexed() : slab;
    for (const name of ['position', 'normal', 'uv']) {
      const { array, itemSize } = g.attributes[name];
      for (let i = 0; i < array.length; i += itemSize * 3) {
        for (let k = 0; k < itemSize; k++) {
          const t = array[i + itemSize + k];
          array[i + itemSize + k] = array[i + itemSize * 2 + k];
          array[i + itemSize * 2 + k] = t;
        }
      }
    }
    b.add(g, M.cloth, 0, y, 0);
  } else {
    b.add(slab, M.cloth, 0, y, 0);
  }
  for (let i = 1; i <= 6; i++) { // ribs under the cloth
    const z = side * (span * i) / 7;
    strut(b, M.trim, [chord * 0.5, y + 0.02, z], [-chord * 0.5, y + 0.02, z], 0.018);
  }
  strut(b, M.dark, [chord * 0.5, y + 0.02, 0], [chord * 0.28, y + 0.02, side * span * 0.9], 0.08);
  for (const at of [0.74, 0.86]) {
    b.add(box(chord * (1.02 - at * 0.35), 0.04, 0.28), M.stripe, 0, y + 0.07, side * span * at);
  }
  b.add(new THREE.SphereGeometry(0.14, 12, 8), M.lamp, 0.1, y, side * span);
}

export function skyBoat() {
  const b = builder();

  // rounded hull, turned on its side so the nose points along +X
  const profile = [[0.05, -2.8], [0.4, -2.4], [0.72, -1.2], [0.86, 0.3], [0.7, 1.7], [0.35, 2.6], [0.04, 3]]
    .map(([r, h]) => new THREE.Vector2(r, h));
  const points = new THREE.SplineCurve(profile).getPoints(40).map((p) => new THREE.Vector2(Math.max(p.x, 0.02), p.y));
  b.add(new THREE.LatheGeometry(points, 36), M.hull, 0, 0, 0, 0, 0, -Math.PI / 2);
  for (const [x, r] of [[-1.7, 0.62], [-0.5, 0.82], [0.9, 0.81], [2, 0.6]]) {
    b.add(new THREE.TorusGeometry(r, 0.06, 8, 40), M.trim, x, 0, 0, 0, Math.PI / 2);
  }
  for (const x of [-0.9, 0.1, 1.1]) { // portholes
    b.add(new THREE.TorusGeometry(0.19, 0.05, 8, 20), M.trim, x, -0.05, 0.84);
    b.add(new THREE.CircleGeometry(0.17, 20), M.lamp, x, -0.05, 0.85);
  }
  b.add(new THREE.SphereGeometry(0.22, 16, 12), M.trim, 3.05, 0, 0);

  // cockpit rim, windscreen, luggage and a lantern
  b.add(new THREE.TorusGeometry(0.55, 0.1, 10, 32).scale(1.4, 1, 1), M.dark, -0.1, 0.8, 0, Math.PI / 2);
  b.add(new THREE.CylinderGeometry(0.55, 0.62, 0.55, 24, 1, true, 0.35, 2.45), M.glass, 0.35, 1.05, 0);
  b.add(soft(0.5, 0.42, 0.55, 0.15), M.teal, -0.55, 1.05, 0, 0, 0.3); // satchel
  b.add(soft(0.38, 0.3, 0.42, 0.12), M.stripe, -0.62, 1.34, 0.02, 0, -0.2); // bedroll on top
  b.add(new THREE.TorusGeometry(0.2, 0.03, 6, 20), M.trim, -0.55, 1.05, 0.28, 0, 0, 0.3); // buckle strap
  strut(b, M.dark, [1.7, 0.6, 0], [1.9, 1.4, 0]);
  b.add(new THREE.SphereGeometry(0.2, 14, 10), M.lamp, 1.9, 1.55, 0);

  for (const side of [-1, 1]) {
    wing(b, side, 0.55, 5.4, 2);
    wing(b, side, -0.55, 3.4, 1.3);
    strut(b, M.dark, [0.45, -0.55, side * 2.7], [0.5, 0.55, side * 2.9], 0.07);
    strut(b, M.dark, [-0.45, -0.55, side * 2.7], [-0.5, 0.55, side * 2.9], 0.07);
    strut(b, M.trim, [0.45, -0.55, side * 2.7], [-0.5, 0.55, side * 2.9], 0.025);
    strut(b, M.trim, [0.2, 1.1, 0], [0.2, 0.58, side * 4.6], 0.022); // rigging
    // landing skids
    strut(b, M.dark, [0.8, -0.7, side * 0.45], [1.1, -1.35, side * 0.8], 0.06);
    strut(b, M.dark, [-0.7, -0.7, side * 0.45], [-1, -1.35, side * 0.8], 0.06);
    const skid = new THREE.CatmullRomCurve3([V(-1.5, -1.25, side * 0.8), V(-0.9, -1.4, side * 0.8), V(1.2, -1.4, side * 0.8), V(1.9, -1, side * 0.8)]);
    b.add(new THREE.TubeGeometry(skid, 40, 0.09, 10), M.trim, 0, 0, 0);
  }

  // curved tail fin and tail planes
  const fin = new THREE.Shape();
  fin.moveTo(0, 0);
  fin.quadraticCurveTo(-0.2, 1.5, -1, 1.75);
  fin.quadraticCurveTo(-1.55, 1.7, -1.35, 0.9);
  fin.quadraticCurveTo(-1.25, 0.3, -1.1, 0);
  b.add(new THREE.ExtrudeGeometry(fin, { depth: 0.08, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.03, curveSegments: 20 }), M.stripe, -1.6, 0.35, -0.04);
  b.add(new THREE.CircleGeometry(1.05, 32).scale(0.6, 1.5, 1), M.cloth, -2.4, 0.15, 0, -Math.PI / 2);
  strut(b, M.dark, [-3, 0.15, 0], [-1.8, 0.15, 0], 0.07);

  // portholes on the far side too, since the plane can face either way
  for (const x of [-0.9, 0.1, 1.1]) {
    b.add(new THREE.TorusGeometry(0.19, 0.05, 8, 20), M.trim, x, -0.05, -0.84);
    b.add(new THREE.CircleGeometry(0.17, 20), M.lamp, x, -0.05, -0.85, 0, Math.PI);
  }
  // rivets along the hull's gold bands
  for (const x of [-1.7, -0.5, 0.9, 2]) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, r = { '-1.7': 0.62, '-0.5': 0.82, '0.9': 0.81, '2': 0.6 }[x] + 0.04;
      b.add(new THREE.SphereGeometry(0.035, 6, 4), M.trim, x + 0.09, Math.cos(a) * r, Math.sin(a) * r);
    }
  }

  // the pilot: rounded jacket and head, a leather cap with a brim, goggles and a long scarf
  const round = (r, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h);
  b.add(new THREE.CapsuleGeometry(0.27, 0.34, 8, 24).scale(1, 1, 0.92), M.teal, -0.05, 0.98, 0); // jacket
  for (const side of [-1, 1]) {
    b.add(round(0.12, 16, 12), M.teal, -0.02, 1.15, side * 0.27); // shoulder
    b.add(new THREE.CapsuleGeometry(0.085, 0.34, 6, 14), M.teal, 0.14, 1.0, side * 0.29, 0, 0, -1.15); // arm reaching forward
    b.add(round(0.085, 14, 10), M.skin, 0.33, 0.9, side * 0.29); // hand
  }
  b.add(new THREE.TorusGeometry(0.25, 0.085, 14, 32), M.stripe, -0.05, 1.28, 0, Math.PI / 2); // scarf
  b.add(round(0.1, 14, 10), M.stripe, 0.12, 1.24, 0.12); // knot
  b.add(new THREE.CapsuleGeometry(0.055, 0.55, 4, 10), M.stripe, -0.4, 1.24, 0.12, 0, 0, Math.PI / 2 - 0.25); // scarf tail
  b.add(new THREE.CapsuleGeometry(0.05, 0.38, 4, 10), M.stripe, -0.3, 1.14, 0.2, 0, 0, Math.PI / 2 - 0.5);
  b.add(round(0.28).scale(1, 1.06, 1), M.skin, -0.05, 1.57, 0); // head
  b.add(round(0.05, 10, 8), M.skin, 0.24, 1.52, 0); // nose
  for (const side of [-1, 1]) {
    b.add(round(0.06, 10, 8).scale(0.6, 1, 1), M.skin, -0.05, 1.56, side * 0.28); // ears
    b.add(round(0.06, 10, 8).scale(0.5, 0.7, 0.7), M.red, 0.2, 1.46, side * 0.15); // rosy cheeks
    b.add(round(0.032, 8, 6), M.dark, 0.235, 1.56, side * 0.1); // eyes
    b.add(round(0.011, 6, 4), M.lamp, 0.256, 1.575, side * 0.098);
    b.add(new THREE.TorusGeometry(0.075, 0.028, 10, 20), M.trim, 0.19, 1.74, side * 0.11, 0, Math.PI / 2); // goggles on the cap
    b.add(new THREE.CircleGeometry(0.065, 16), M.glass, 0.205, 1.74, side * 0.11, 0, Math.PI / 2);
  }
  b.add(new THREE.TorusGeometry(0.05, 0.015, 6, 12, Math.PI), M.dark, 0.255, 1.46, 0, 0, Math.PI / 2, Math.PI); // smile
  b.add(new THREE.SphereGeometry(0.3, 30, 16, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 0.95, 1), M.hair, -0.05, 1.62, 0); // leather cap
  b.add(round(0.31, 24, 8).scale(1, 0.13, 1), M.hair, -0.05, 1.62, 0); // its band
  b.add(round(0.2, 18, 8).scale(1.1, 0.12, 1.15), M.hair, 0.19, 1.63, 0); // brim
  b.add(new THREE.TorusGeometry(0.305, 0.022, 8, 32), M.trim, -0.05, 1.62, 0, Math.PI / 2); // goggle strap
  for (const side of [-1, 1]) b.add(round(0.07, 10, 8).scale(1, 1.2, 0.8), M.hair, -0.25, 1.46, side * 0.1); // hair at the nape

  // a barrel and a sack behind the cockpit
  b.add(new THREE.CylinderGeometry(0.28, 0.28, 0.55, 14), M.dark, -1.25, 0.95, 0.25);
  for (const y of [0.78, 1.12]) b.add(new THREE.TorusGeometry(0.285, 0.025, 6, 20), M.trim, -1.25, y, 0.25, Math.PI / 2);
  b.add(new THREE.SphereGeometry(0.3, 12, 10).scale(1, 1.15, 0.9), M.cloth, -1.3, 0.95, -0.3);
  b.add(new THREE.TorusGeometry(0.12, 0.03, 6, 12), M.stripe, -1.3, 1.22, -0.3, Math.PI / 2);

  // roundels painted on the upper wings, and wingtip lights
  for (const side of [-1, 1]) {
    for (const [r, m] of [[0.7, M.stripe], [0.5, M.cloth], [0.3, M.teal]]) {
      b.add(new THREE.CircleGeometry(r, 28), m, -0.2, 0.62 + (0.7 - r) * 0.05, side * 3.1, -Math.PI / 2);
    }
    b.add(new THREE.SphereGeometry(0.16, 10, 8), side > 0 ? M.red : M.green, 0.1, 0.55, side * 5.4);
  }

  // a lamp hanging under the belly
  strut(b, M.dark, [0.3, -0.8, 0], [0.3, -1.3, 0], 0.03);
  b.add(new THREE.SphereGeometry(0.2, 12, 10), M.lamp, 0.3, -1.5, 0);
  b.add(new THREE.CylinderGeometry(0.08, 0.2, 0.12, 12), M.trim, 0.3, -1.33, 0);
  // a mast behind the cockpit, flying the pennant
  strut(b, M.trim, [-1.0, 1.0, 0], [-1.0, 2.7, 0], 0.035);
  b.add(new THREE.SphereGeometry(0.09, 10, 8), M.trim, -1.0, 2.75, 0);

  const boat = outline(b.build());

  const p = builder();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    p.add(new THREE.SphereGeometry(0.7, 16, 10).scale(0.08, 1, 0.24), M.dark, 0, Math.cos(a) * 0.72, Math.sin(a) * 0.72, a);
  }
  p.add(new THREE.ConeGeometry(0.22, 0.55, 16), M.trim, -0.2, 0, 0, 0, 0, Math.PI / 2);
  const prop = outline(p.build());
  prop.position.x = -3.1;

  // long ribbon that flutters behind
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.4, 32, 1), M.stripe);
  ribbon.position.set(-4.4, 1.9, 0);
  const rest = ribbon.geometry.attributes.position.array.slice();

  const light = new THREE.Sprite(halo);
  light.position.set(1.9, 1.55, 0.1);
  light.scale.setScalar(2);
  const pennant = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5, 12, 1), M.stripe);
  pennant.position.set(-1.8, 2.5, 0);
  const flagRest = pennant.geometry.attributes.position.array.slice();
  boat.add(prop, ribbon, light, pennant);

  return {
    boat,
    update(t) {
      prop.rotation.x = t * 14;
      const position = ribbon.geometry.attributes.position;
      for (let i = 0; i < position.count; i++) {
        const along = (2 - rest[i * 3]) / 4;
        position.setY(i, rest[i * 3 + 1] * (1 - along * 0.8) + Math.sin(along * 9 - t * 6) * along * 0.35);
      }
      position.needsUpdate = true;
      const flag = pennant.geometry.attributes.position;
      for (let i = 0; i < flag.count; i++) {
        const along = (0.75 - flagRest[i * 3]) / 1.5; // 0 at the mast, 1 at the tip
        flag.setY(i, flagRest[i * 3 + 1] * (1 - along * 0.85) + Math.sin(along * 7 - t * 8) * along * 0.14);
        flag.setZ(i, Math.sin(along * 6 - t * 8 + 1) * along * 0.12);
      }
      flag.needsUpdate = true;
    },
  };
}
