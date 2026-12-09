// Experience stop: our own lantern-festival village on the water at night.
import * as THREE from 'three';
import { toon, painted, builder, box, soft, rod, halo, canvasTexture } from './train.js';
import { textures } from './textures.js';
import { outline, blob, limb, leafy } from './castles.js';
import { nameTag, stopwatch } from './labels.js';

let seed = 77;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (a, b) => a + rand() * (b - a);

const M = {
  wall: painted(0xe9c7a2),
  red: painted(0xb8483f),
  timber: toon(0x5c3a3c),
  roofTeal: painted(0x3f7384),
  roofPlum: painted(0x6a4a78),
  roofRed: painted(0xa84a48),
  stone: painted(0x8f86a0),
  pine: painted(0x3f6f66),
  gold: toon(0xe0ac52, { emissive: 0x4a3008 }),
  window: new THREE.MeshBasicMaterial({ color: 0xffd283 }),
  lantern: new THREE.MeshBasicMaterial({ color: 0xff9a5a }),
};
M.wall.map = textures.plaster();
M.roofTeal.map = M.roofPlum.map = M.roofRed.map = textures.tiles();
M.stone.map = textures.bricks();
M.timber.map = textures.bark();
M.pine.map = textures.foliage();

// Paper lanterns glow from the middle and show their bamboo ribs.
M.lantern.map = canvasTexture(64, 64, (g) => {
  const glow = g.createLinearGradient(0, 0, 0, 64);
  glow.addColorStop(0, '#d9806a');
  glow.addColorStop(0.5, '#fff6d8');
  glow.addColorStop(1, '#e8926a');
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(120,40,30,0.3)';
  for (let y = 7; y < 64; y += 9) g.fillRect(0, y, 64, 2);
});
M.lantern.color.set(0xffa468);
// Windows: warm paper screens, now and then with someone standing behind one.
M.window.map = canvasTexture(64, 96, (g) => {
  const glow = g.createRadialGradient(32, 58, 4, 32, 52, 62);
  glow.addColorStop(0, '#fffdf0');
  glow.addColorStop(1, '#f0b878');
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 96);
  g.fillStyle = 'rgba(130,70,40,0.45)';
  for (const y of [22, 48, 74]) g.fillRect(0, y, 64, 3);
});
const sheer = M.window.clone();
sheer.map = canvasTexture(64, 96, (g) => {
  g.drawImage(M.window.map.image, 0, 0);
  g.fillStyle = 'rgba(95,50,60,0.55)';
  g.beginPath();
  g.arc(34, 46, 11, 0, 7);
  g.ellipse(34, 92, 20, 34, 0, Math.PI, 0);
  g.fill();
});
const blossom = [0xf7a8bc, 0xffc4d2, 0xffdde4, 0xfff0f2].map((color) => {
  const m = toon(color, { side: THREE.DoubleSide, emissive: new THREE.Color(color).multiplyScalar(0.3) });
  m.userData.noLine = true;
  return m;
});
const cloth = toon(0x3f5f94, { side: THREE.DoubleSide });
const linen = toon(0xf3e6cc, { side: THREE.DoubleSide });

// A ribbed paper lantern with dark caps and a tassel.
function lantern(b, x, y, z, r, material = M.lantern) {
  b.add(new THREE.SphereGeometry(r, 14, 10).scale(1, 1.2, 1), material, x, y, z);
  for (const end of [-1, 1]) b.add(new THREE.CylinderGeometry(r * 0.48, r * 0.48, r * 0.22, 10), M.timber, x, y + end * r * 1.2, z);
  b.add(rod(r * 0.07, r * 0.8, 4), M.gold, x, y - r * 1.65, z);
}

// The big lantern that carries a company's name: painted paper, lacquer caps, gold trim and a tassel.
function grandLantern() {
  const paper = canvasTexture(1024, 512, (g) => {
    const warm = g.createLinearGradient(0, 0, 0, 512);
    for (const [at, color] of [[0, '#c2392f'], [0.22, '#f0693a'], [0.5, '#ffd27a'], [0.78, '#f0693a'], [1, '#c2392f']]) warm.addColorStop(at, color);
    g.fillStyle = warm;
    g.fillRect(0, 0, 1024, 512);
    g.lineWidth = 3;
    for (let y = 40; y < 512; y += 36) { // bamboo ribs under the paper
      g.strokeStyle = 'rgba(120,36,24,0.34)';
      g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke();
      g.strokeStyle = 'rgba(255,240,200,0.35)';
      g.beginPath(); g.moveTo(0, y + 4); g.lineTo(1024, y + 4); g.stroke();
    }
    // a blossom branch brushed across the front
    g.strokeStyle = '#6b2a2c';
    g.lineCap = 'round';
    for (const [w, from, bend, to] of [[11, [340, 390], [470, 330], [650, 150]], [6, [450, 327], [520, 340], [630, 300]], [5, [530, 262], [470, 210], [450, 160]]]) {
      g.lineWidth = w;
      g.beginPath(); g.moveTo(...from); g.quadraticCurveTo(...bend, ...to); g.stroke();
    }
    for (const [x, y, r] of [[650, 150, 24], [596, 205, 17], [450, 160, 20], [488, 215, 13], [630, 300, 21], [566, 322, 12], [533, 268, 18], [400, 362, 15]]) {
      g.fillStyle = '#fff1ec';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + x;
        g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.58, r * 0.44, a, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#e8a33c';
      g.beginPath(); g.arc(x, y, r * 0.28, 0, Math.PI * 2); g.fill();
    }
    for (const y of [18, 478]) { // gold fretwork bands
      g.fillStyle = '#7a2630';
      g.fillRect(0, y, 1024, 18);
      g.fillStyle = '#ffd98a';
      for (let x = 0; x < 1024; x += 32) { g.fillRect(x + 4, y + 5, 16, 8); g.fillRect(x + 24, y + 3, 4, 12); }
    }
  });
  const flat = (color, map) => new THREE.MeshBasicMaterial({ color, map, fog: false });
  const lacquer = flat(0x4a2230), gilt = flat(0xf2bd5c), silk = flat(0xd8443a);
  const lamp = new THREE.Group();
  const add = (geometry, material, y, x = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    lamp.add(mesh);
    return mesh;
  };
  // gently scalloped body, so the ribs show in the outline too
  const profile = Array.from({ length: 61 }, (_, i) => {
    const t = i / 60;
    const swell = 0.62 + 0.88 * Math.sin(Math.PI * t) ** 0.7;
    return new THREE.Vector2(swell * (1 + 0.022 * Math.abs(Math.sin(t * Math.PI * 12))), (t - 0.5) * 3);
  });
  add(new THREE.LatheGeometry(profile, 48, Math.PI), flat(0xffffff, paper), 0);
  for (const end of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.66, 0.66, 0.3, 24), lacquer, end * 1.62);
    for (const dy of [-0.15, 0.15]) add(new THREE.TorusGeometry(0.67, 0.055, 8, 32).rotateX(Math.PI / 2), gilt, end * 1.62 + dy);
  }
  add(new THREE.CylinderGeometry(0.28, 0.46, 0.22, 16), lacquer, 1.88);
  add(new THREE.TorusGeometry(0.24, 0.05, 8, 24), gilt, 2.2);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), gilt, -1.98);
  add(new THREE.SphereGeometry(0.2, 14, 10), gilt, -2.3);
  add(new THREE.CylinderGeometry(0.12, 0.2, 0.28, 12), silk, -2.55);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const strand = add(new THREE.CylinderGeometry(0.022, 0.014, 1.2, 4), i % 4 ? silk : gilt, -3.25, Math.cos(a) * 0.19, Math.sin(a) * 0.19);
    strand.rotation.set(-Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09);
  }
  return lamp;
}

// Eight-sided roof with upturned eaves.
function roof(b, material, x, y, z, r, h) {
  const profile = [[r * 1.5, 0.35], [r * 1.25, 0], [r * 0.85, h * 0.3], [r * 0.45, h * 0.7], [0.05, h]]
    .map(([px, py]) => new THREE.Vector2(px, py));
  b.add(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(24), 8), material, x, y, z, 0, Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = x + Math.sin(a) * r * 1.5, pz = z + Math.cos(a) * r * 1.5;
    b.add(new THREE.SphereGeometry(0.16, 10, 8), M.gold, px, y + 0.4, pz);
    if (i % 2 === 0) lantern(b, px, y - 0.2, pz, 0.32);
    const ridge = new THREE.CatmullRomCurve3(profile.slice(0, -1).concat(profile[profile.length - 1])
      .map((p) => new THREE.Vector3(x + Math.sin(a) * p.x * 1.01, y + p.y + 0.04, z + Math.cos(a) * p.x * 1.01)));
    b.add(new THREE.TubeGeometry(ridge, 20, 0.09, 6), M.timber, 0, 0, 0);
    const next = a + Math.PI / 4;
    const count = Math.max(5, Math.round(r * 2.4));
    for (let k = 1; k < count; k++) { // rounded tile ends along the eave
      const s = k / count, sag = Math.sin(s * Math.PI);
      const ex = x + r * 1.5 * (Math.sin(a) * (1 - s) + Math.sin(next) * s);
      const ez = z + r * 1.5 * (Math.cos(a) * (1 - s) + Math.cos(next) * s);
      b.add(new THREE.SphereGeometry(0.13, 8, 6), material, ex, y + 0.33 - sag * 0.12, ez);
    }
    b.add(box(0.16, 0.22, r * 0.45), M.timber, x + Math.sin(a) * r * 1.02, y - 0.02, z + Math.cos(a) * r * 1.02, 0, a);
  }
}

// A stack of floors, each with lit windows, a balcony rail and its own roof.
function tower(b, x, z, floors, radius, tile) {
  b.add(new THREE.CylinderGeometry(radius * 1.35, radius * 1.55, 2.6, 8), M.stone, x, 1.3, z, 0, Math.PI / 8);
  let y = 2.6;
  for (let f = 0; f < floors; f++) {
    const r = radius * (1 - f * 0.13);
    const h = 3;
    b.add(new THREE.CylinderGeometry(r, r, h, 8), f % 2 ? M.red : M.wall, x, y + h / 2, z, 0, Math.PI / 8);
    const face = r * Math.cos(Math.PI / 8) + 0.04;
    for (const turn of [-Math.PI / 2, -Math.PI / 4, 0, Math.PI / 4, Math.PI / 2]) {
      const wx = x + Math.sin(turn) * face, wz = z + Math.cos(turn) * face;
      b.add(box(r * 0.5, h * 0.55, 0.08), (f + Math.round(turn * 3)) % 3 === 0 ? sheer : M.window, wx, y + h * 0.5, wz, 0, turn);
      b.add(box(r * 0.62, 0.16, 0.22), M.timber, wx, y + h * 0.8, wz, 0, turn);
      b.add(box(r * 0.52, 0.07, 0.07), M.timber, wx + Math.sin(turn) * 0.07, y + h * 0.5, wz + Math.cos(turn) * 0.07, 0, turn);
      for (const dx of [-0.13, 0, 0.13]) {
        b.add(box(0.06, h * 0.55, 0.06), M.timber, wx + Math.cos(turn) * dx * r, y + h * 0.5, wz - Math.sin(turn) * dx * r + 0.07, 0, turn);
      }
      b.add(box(r * 0.62, 0.12, 0.2), M.timber, wx, y + h * 0.2, wz, 0, turn);
    }
    b.add(new THREE.TorusGeometry(r * 1.12, 0.07, 6, 8), M.red, x, y + 0.75, z, Math.PI / 2, 0, Math.PI / 8);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      b.add(rod(0.045, 0.75, 6), M.red, x + Math.sin(a) * r * 1.08, y + 0.38, z + Math.cos(a) * r * 1.08);
    }
    for (const side of [-1, 1]) { // timber posts and hanging banners between the windows
      const turn = (side * Math.PI) / 8;
      b.add(rod(0.11, h, 8), M.timber, x + Math.sin(turn) * r, y + h / 2, z + Math.cos(turn) * r);
      if (f === 0) b.add(box(r * 0.16, h * 0.62, 0.05), side < 0 ? cloth : linen, x + Math.sin(turn) * r * 1.13, y + h * 0.55, z + Math.cos(turn) * r * 1.13, 0, turn);
    }
    if (f === 0) { // doorway with a split curtain
      for (const dx of [-0.19, 0.19]) b.add(box(r * 0.36, h * 0.28, 0.05), cloth, x + dx * r, y + h * 0.66, z + r * 1.16);
      b.add(rod(0.06, r * 0.85, 6), M.timber, x, y + h * 0.81, z + r * 1.16, 0, 0, Math.PI / 2);
    }
    roof(b, tile, x, y + h, z, r, f === floors - 1 ? r * 1.4 : r * 0.55);
    y += h + (f === floors - 1 ? 0 : r * 0.35);
  }
  b.add(rod(0.08, 1.8, 6), M.gold, x, y + radius * 1.1, z);
  for (let k = 0; k < 3; k++) b.add(new THREE.TorusGeometry(0.3 - k * 0.07, 0.07, 6, 14), M.gold, x, y + radius * 1.1 + k * 0.35, z, Math.PI / 2);
  for (let k = 0; k < 5; k++) { // stone steps down to the water
    b.add(box(radius * (0.9 + k * 0.1), 0.34, 0.6), M.stone, x, 2.35 - k * 0.48, z + radius * 1.5 + k * 0.5);
  }
}

const needles = [0x2f5a58, 0x3f7366, 0x558c72, 0x76a682].map((color) => {
  const m = toon(color, { side: THREE.DoubleSide, emissive: new THREE.Color(color).multiplyScalar(0.18) });
  m.userData.noLine = true;
  return m;
});

// A windswept pine: crooked trunk with flat pads of needles.
function pine(b, x, y, z, s) {
  b.add(limb([[x, y, z], [x - 0.4 * s, y + 1.4 * s, z], [x + 0.3 * s, y + 2.6 * s, z], [x, y + 3.8 * s, z]], 0.3 * s, 0.1 * s, 16, 8), M.timber, 0, 0, 0);
  for (const [dx, dy, r] of [[-1.3, 2.1, 1], [-0.4, 2.7, 1.1], [1.2, 3, 1.1], [-0.8, 3.7, 0.8], [0.2, 4.3, 0.9]]) {
    b.add(limb([[x, y + (dy - 0.5) * s, z], [x + dx * 0.6 * s, y + (dy - 0.2) * s, z], [x + dx * s, y + dy * s, z]], 0.11 * s, 0.04 * s, 8, 6), M.timber, 0, 0, 0);
    b.add(blob(r * s, 0.24, 22, 14).scale(1.25, 0.42, 1), M.pine, x + dx * s, y + dy * s, z);
    leafy(b, x + dx * s, y + dy * s, z, r * s * 1.25, r * s * 0.45, r * s, 36, 0.2 * s, needles);
  }
}

function blossomTree(b, x, y, z, s) {
  b.add(limb([[x, y, z], [x + 0.3 * s, y + 1.3 * s, z], [x - 0.1 * s, y + 2.3 * s, z]], 0.32 * s, 0.14 * s, 14, 8), M.timber, 0, 0, 0);
  for (const [dx, dy, r] of [[-1.5, 2.6, 0.8], [1.4, 2.7, 0.85], [-0.6, 3.4, 0.95], [0.7, 3.5, 0.9], [0, 2.8, 0.8]]) {
    b.add(limb([[x, y + 1.7 * s, z], [x + dx * 0.5 * s, y + (dy - 0.4) * s, z], [x + dx * s, y + dy * s, z]], 0.12 * s, 0.04 * s, 8, 6), M.timber, 0, 0, 0);
    leafy(b, x + dx * s, y + dy * s, z, r * s, r * s * 0.75, r * s * 0.8, 90, 0.24 * s, blossom);
  }
}

// A night-market stall with a striped awning and lanterns.
function stall(b, x, y, z, stripe) {
  b.add(box(3.4, 1, 1.4), M.timber, x, y + 0.5, z);
  b.add(box(3.6, 0.14, 1.6), M.gold, x, y + 1.05, z);
  for (let i = 0; i < 9; i++) b.add(new THREE.SphereGeometry(0.19, 8, 6), [M.red, M.gold, M.wall][i % 3], x - 1.4 + i * 0.35, y + 1.3, z + 0.3);
  for (const dx of [-1.7, 1.7]) b.add(rod(0.09, 3.1, 8), M.timber, x + dx, y + 1.55, z + 0.5);
  for (let i = 0; i < 10; i++) {
    const sx = x - 1.8 + i * 0.4;
    b.add(box(0.41, 0.1, 1.9), i % 2 ? stripe : linen, sx, y + 3.1, z + 0.2, 0.38);
    b.add(new THREE.CircleGeometry(0.2, 10, Math.PI, Math.PI), i % 2 ? stripe : linen, sx, y + 2.73, z + 1.1);
  }
  for (const dx of [-1.2, 0, 1.2]) lantern(b, x + dx, y + 2.25, z + 1.05, 0.27);
}

export function lanternTown() {
  const group = new THREE.Group();
  const b = builder();

  for (const [x, z, rx, rz] of [[14, -50, 18, 11], [-20, -54, 16, 10], [31, -38, 8, 6], [-2, -66, 14, 8]]) {
    const mound = new THREE.SphereGeometry(1, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(rx, 2.6, rz);
    b.add(mound, M.stone, x, 0, z);
  }
  tower(b, 15, -50, 4, 5, M.roofTeal);
  tower(b, 25, -46, 2, 3.2, M.roofPlum);
  tower(b, 5, -48, 2, 3, M.roofRed);
  tower(b, -17, -54, 3, 3.8, M.roofPlum);
  tower(b, -27, -50, 1, 3, M.roofTeal);
  tower(b, -2, -66, 2, 3.4, M.roofTeal);
  for (const [x, z, s] of [[-32, -46, 1.5], [-9, -52, 1.1], [31, -38, 1.4], [34, -40, 1], [-23, -62, 1.6]]) pine(b, x, 1.4, z, s);
  for (const [x, y, z, s] of [[-24, 1.8, -47, 1.5], [-11, 1.4, -48, 1.2], [22, 1.8, -41, 1.1], [28, 1.3, -36, 1.3], [-35, 0.6, -50, 1.2], [10, 1.7, -43, 0.9]]) blossomTree(b, x, y, z, s);
  stall(b, 17, 1.5, -40, M.red);
  stall(b, -16, 1.6, -45, cloth);
  stall(b, -24, 0.8, -44, M.red);

  // arched red bridge between the two sides of town
  const arc = new THREE.CatmullRomCurve3([new THREE.Vector3(-13, 2, -46), new THREE.Vector3(-4.5, 6.2, -46), new THREE.Vector3(4, 2, -46)]);
  for (const dz of [-1, 1]) {
    for (const [lift, radius] of [[0, 0.32], [1.4, 0.12]]) {
      b.add(new THREE.TubeGeometry(arc, 60, radius, 8), M.red, 0, lift, dz);
    }
  }
  for (let i = 0; i <= 28; i++) {
    const p = arc.getPointAt(i / 28);
    b.add(box(0.55, 0.18, 2.3), M.timber, p.x, p.y + 0.15, -46);
    b.add(rod(0.08, 1.4, 8), M.red, p.x, p.y + 0.7, -45);
    if (i % 4 === 0) {
      lantern(b, p.x, p.y + 2, -45, 0.32);
      b.add(new THREE.SphereGeometry(0.17, 8, 6), M.gold, p.x, p.y + 1.45, -45);
    }
  }
  // strings of lanterns across the rooftops
  for (const [from, to] of [[[-17, 17, -52], [5, 11, -46]], [[5, 11, -46], [15, 22, -48]], [[15, 22, -48], [31, 11, -42]]]) {
    const line = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(...from),
      new THREE.Vector3((from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 2, (from[2] + to[2]) / 2 + 3),
      new THREE.Vector3(...to));
    b.add(new THREE.TubeGeometry(line, 40, 0.04, 5), M.timber, 0, 0, 0);
    for (let i = 1; i < 9; i++) {
      const p = line.getPointAt(i / 9);
      lantern(b, p.x, p.y - 0.55, p.z, 0.38, i % 2 ? M.lantern : M.window);
    }
  }
  group.add(outline(b.build()));

  // glows around the towers, a moon and stars
  const airy = []; // moon and glows: faded by how close the train is
  const glow = (x, y, z, size, color) => {
    const sprite = new THREE.Sprite(halo.clone());
    sprite.material.color.set(color);
    sprite.material.fog = false;
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    group.add(sprite);
    airy.push([sprite.material, sprite.material.opacity]);
  };
  glow(15, 10, -42, 22, 0xffa860);
  glow(-17, 9, -46, 18, 0xff9a70);
  glow(-22, 36, -90, 34, 0xcfd8ff);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48), new THREE.MeshBasicMaterial({ color: 0xfff3d6, fog: false }));
  moon.position.set(-22, 36, -91);
  moon.material.transparent = true;
  airy.push([moon.material, 1]);
  group.add(moon);
  const spots = [];
  for (let i = 0; i < 260; i++) spots.push(between(-75, 75), between(16, 85), between(-130, -105));
  const stars = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)),
    new THREE.PointsMaterial({ color: 0xfff6e0, size: 7, map: halo.map, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  group.add(stars);

  // lanterns drifting up into the sky and floating on the water
  const paper = new THREE.CylinderGeometry(0.55, 0.4, 0.95, 12);
  const rising = Array.from({ length: 34 }, () => {
    const m = new THREE.Mesh(paper, M.lantern);
    const light = new THREE.Sprite(halo);
    light.scale.setScalar(2.8);
    m.add(light);
    m.userData = { x: between(-36, 36), z: between(-60, -18), y: between(0, 34), speed: between(0.5, 1.4) };
    group.add(m);
    return m;
  });
  const floating = Array.from({ length: 26 }, () => {
    const m = new THREE.Mesh(soft(0.8, 0.7, 0.8, 0.15), M.window);
    const tray = new THREE.Mesh(box(1.3, 0.15, 1.3), M.timber);
    tray.position.y = -0.4;
    m.add(tray);
    m.userData = { x: between(-36, 36), z: between(-34, -12), phase: between(0, 6) };
    group.add(m);
    return m;
  });

  // lantern boats rowing slowly past
  const boats = [[-25, -27, 1], [24, -30, -1], [8, -21, 1], [-8, -33, -1]].map(([x, z, way]) => {
    const h = builder();
    const hull = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(2.7, 0.8, 0.95);
    const p = hull.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (p.getX(i) / 2.7) ** 4 * 0.8); // upturned ends
    hull.computeVertexNormals();
    h.add(hull, M.timber, 0, 0.55, 0);
    h.add(box(3.6, 0.12, 1.3), M.red, 0, 0.5, 0);
    for (const dx of [-0.9, 0.7]) h.add(rod(0.07, 1.7, 6), M.timber, dx, 1.3, 0);
    h.add(new THREE.CylinderGeometry(0.9, 0.9, 2.1, 16, 1, false, -Math.PI / 2, Math.PI), M.roofPlum, -0.1, 1.9, 0, -Math.PI / 2, 0, Math.PI / 2);
    for (const dx of [-2.3, 2.3]) {
      h.add(rod(0.05, 1.1, 5), M.timber, dx, 1.7, 0);
      lantern(h, dx + Math.sign(dx) * 0.3, 1.75, 0, 0.28);
    }
    const boat = outline(h.build());
    boat.userData = { x, z, way };
    group.add(boat);
    return boat;
  });

  const bursts = [[-30, 40, 0xffb36b, 0], [12, 47, 0xff8fb0, 0.37], [36, 36, 0x9fd8ff, 0.7]].map(([x, y, color, offset]) => {
    const ways = [];
    for (let i = 0; i < 150; i++) {
      const a = (i * 2.39996), u = 1 - (2 * (i + 0.5)) / 150, ring = Math.sqrt(1 - u * u);
      const reach = i % 3 ? 1 : 0.6;
      ways.push(new THREE.Vector3(Math.cos(a) * ring, u, Math.sin(a) * ring).multiplyScalar(9 * reach));
    }
    const dots = new THREE.Points(
      new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ways.length * 3, 3)),
      new THREE.PointsMaterial({ color, size: 8, map: halo.map, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    dots.position.set(x, y, -100);
    dots.frustumCulled = false;
    group.add(dots);
    return { dots, ways, offset };
  });

  // ---- point at a company on the card and its own lantern lifts off ----
  // One per company, in card order: where it starts and where it settles.
  // x runs 0 (beside the card) to 1 (right edge of the window).
  const flights = [
    { from: [0.62, 25, -48], to: [0.62, 22] },  // off the tall pagoda's roof
    { from: [0.1, 7, -34], to: [0.18, 17] },    // up from the water
    { from: [1.35, 15, -40], to: [0.85, 15] },  // drifting in from the side
    { from: [0.9, 6, -32], to: [0.4, 11] },     // from the boats by the shore
    { from: [0.15, 33, -55], to: [0.78, 23] },  // down out of the sky
  ];
  const beacon = new THREE.Sprite(halo.clone());
  beacon.material.color.set(0xffd27a);
  beacon.material.opacity = 0;
  beacon.material.fog = false;
  beacon.scale.setScalar(21);
  const flag = new THREE.Group();
  const paperLamp = grandLantern();
  const shine = new THREE.Sprite(halo.clone());
  shine.scale.setScalar(8.5);
  shine.position.z = -1.6; // glows from behind so the painting stays crisp
  flag.add(shine, paperLamp);
  flag.visible = false;
  group.add(beacon, flag);
  const tags = new Map();
  const tick = stopwatch();
  let lo = -4, hi = 22;
  let chosen = null, glowing = 0, tag = null;

  const layout = (toX, edge) => {
    lo = toX(edge + 55, -40);
    hi = Math.max(lo + 4, toX(innerWidth - 55, -40));
  };
  const across = (u) => lo + (hi - lo) * u;
  const light = (i, name) => {
    if (i < 0) { chosen = null; return; }
    const { from, to } = flights[i % flights.length];
    if (tag) flag.remove(tag);
    if (!tags.has(name)) tags.set(name, nameTag(name, 10));
    tag = tags.get(name);
    tag.position.y = 3.8;
    flag.add(tag);
    chosen = new THREE.Vector3(across(to[0]), to[1], -40);
    flag.position.set(across(from[0]), from[1], from[2]);
    beacon.position.copy(flag.position); // a warm glow where it set off
    flag.visible = true;
  };

  // ---- tap the night sky and a new lantern lifts off and drifts up ----
  const launched = [];
  const sky = new THREE.Plane(new THREE.Vector3(0, 0, 1), 40);
  const origin = new THREE.Vector3();
  const body = new THREE.CylinderGeometry(0.62, 0.46, 1.05, 14);
  const cap = new THREE.CylinderGeometry(0.5, 0.5, 0.12, 14);
  const cord = new THREE.ConeGeometry(0.16, 0.7, 8).translate(0, -0.35, 0);
  function release(at) {
    const lamp = new THREE.Group();
    const paperBody = new THREE.Mesh(body, M.lantern);
    const top = new THREE.Mesh(cap, M.gold), foot = new THREE.Mesh(cap, M.gold);
    top.position.y = 0.58; foot.position.y = -0.58;
    const tassel = new THREE.Mesh(cord, M.gold);
    tassel.position.y = -0.62;
    const glow = new THREE.Sprite(halo.clone());
    glow.material.color.set(0xffb066);
    glow.material.fog = false;
    glow.material.blending = THREE.AdditiveBlending;
    glow.scale.setScalar(5.5);
    const ring = new THREE.Sprite(halo.clone());
    ring.material.color.set(0xffe2a8);
    ring.material.fog = false;
    ring.material.blending = THREE.AdditiveBlending;
    lamp.add(glow, ring, paperBody, top, foot, tassel);
    lamp.position.copy(at);
    lamp.userData = { x: at.x, y: at.y, age: 0, size: between(0.85, 1.2), glow, ring, phase: between(0, 6), drift: between(-0.5, 0.5) };
    lamp.scale.setScalar(0.001);
    group.add(lamp);
    launched.push(lamp);
    if (launched.length > 24) group.remove(launched.shift());
  }
  const find = (raycaster) => {
    const local = raycaster.ray.clone();
    local.origin.sub(group.getWorldPosition(origin));
    const at = local.intersectPlane(sky, new THREE.Vector3());
    return at && at.y > 10 ? () => release(at) : null;
  };

  return {
    group,
    light,
    layout,
    find,
    update(t, near = 1) {
      const dt = tick();
      for (let i = launched.length - 1; i >= 0; i--) {
        const lamp = launched[i], d = lamp.userData;
        d.age += dt;
        const k = Math.min(1, d.age / 0.7);
        const pop = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // a little overshoot
        const leaving = THREE.MathUtils.clamp((d.age - 34) / 4, 0, 1);
        lamp.scale.setScalar(Math.max(0.001, d.size * pop * (1 - leaving)));
        lamp.position.set(d.x + Math.sin(d.age * 0.6 + d.phase) * 0.9 + d.drift * d.age * 0.25, d.y + d.age * 0.8, lamp.position.z);
        lamp.rotation.z = Math.sin(d.age * 1.3 + d.phase) * 0.07;
        d.ring.scale.setScalar(4 + d.age * 9);
        d.ring.material.opacity = Math.max(0, 0.9 - d.age / 1.1);
        d.glow.material.opacity = 0.85 * near;
        if (leaving >= 1) { group.remove(lamp); launched.splice(i, 1); }
      }
      glowing = THREE.MathUtils.damp(glowing, chosen ? 1 : 0, 7, dt);
      beacon.material.opacity = glowing * 0.85 * near;
      if (chosen) flag.position.lerp(chosen, 1 - Math.exp(-dt * 2.4));
      if (tag) tag.material.opacity = glowing;
      flag.scale.setScalar(Math.max(0.001, glowing));
      paperLamp.rotation.z = Math.sin(t * 1.4) * 0.06; // sways on its cord
      flag.visible = glowing > 0.02;
      airy.forEach(([material, full]) => { material.opacity = full * near; });
      boats.forEach((boat) => {
        const { x, z, way } = boat.userData;
        boat.position.set(x + Math.sin(t * 0.07 * way + x) * 4, Math.sin(t * 0.9 + x) * 0.12, z);
        boat.rotation.z = Math.sin(t * 0.7 + z) * 0.02;
      });
      bursts.forEach(({ dots, ways, offset }) => {
        const life = (t / 6 + offset + 0.2) % 1;
        const open = 1 - (1 - life) ** 3;
        const p = dots.geometry.attributes.position;
        ways.forEach((v, i) => p.setXYZ(i, v.x * open, v.y * open - life * life * 4, v.z * open));
        p.needsUpdate = true;
        dots.material.opacity = Math.min(1, (1 - life) * 1.6) * near;
      });
      rising.forEach((m, i) => {
        const { x, z, y, speed } = m.userData;
        m.position.set(x + Math.sin(t * 0.3 + i) * 1.2, 3 + ((y + t * speed) % 34), z);
      });
      floating.forEach((m) => {
        const { x, z, phase } = m.userData;
        m.position.set(x + Math.sin(t * 0.15 + phase) * 2, 0.5 + Math.sin(t + phase) * 0.1, z);
      });
      stars.material.opacity = (0.75 + Math.sin(t * 1.6) * 0.2) * near;
    },
  };
}
