import './fonts.js';
import * as THREE from 'three';
import { toon, painted, canvasTexture, box, soft, rod, builder, halo } from './train.js';

const M = {
  plank: toon(0xa9745a),
  plankDark: toon(0x8f5f4e),
  timber: toon(0x6b4339),
  wet: toon(0x3f3346),
  cream: toon(0xf3e0c0),
  wall: painted(0xe9c9a0),
  tile: painted(0x4f6d8f),
  tileDark: toon(0x3c5273),
  iron: toon(0x3d3450),
  brass: toon(0xe0ac52, { emissive: 0x3a2408 }),
  red: painted(0xc4503f),
  leaf: toon(0x5f8f62),
  pot: toon(0xb86a4b),
  lantern: new THREE.MeshBasicMaterial({ color: 0xffc977 }),
};

const label = (w, h, draw) => new THREE.MeshBasicMaterial({ map: canvasTexture(w, h, draw), color: 0xf4e6d8 });

const signFace = (text, number) => label(512, 160, (g) => {
  g.fillStyle = '#fff4e2'; g.fillRect(0, 0, 512, 160);
  g.fillStyle = '#b4533c'; g.fillRect(0, 126, 512, 34);
  g.fillStyle = '#2c2440'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 66px Nunito, sans-serif'; g.fillText(text, 256, 66, 470);
  g.fillStyle = '#fff4e2'; g.font = '700 22px Nunito, sans-serif'; g.fillText(`STOP ${number}`, 256, 144);
});

const clockFace = label(128, 128, (g) => {
  g.fillStyle = '#fff4e2'; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#2c2440'; g.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    g.beginPath();
    g.moveTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48);
    g.lineTo(64 + Math.cos(a) * 57, 64 + Math.sin(a) * 57);
    g.stroke();
  }
  g.lineWidth = 6; // early evening
  g.beginPath(); g.moveTo(64, 64); g.lineTo(46, 94); g.moveTo(64, 64); g.lineTo(64, 20); g.stroke();
});

const timetable = label(128, 160, (g) => {
  g.fillStyle = '#f3e6cc'; g.fillRect(0, 0, 128, 160);
  g.fillStyle = '#2c2440'; g.fillRect(12, 12, 104, 18);
  for (let y = 46; y < 148; y += 16) {
    g.fillRect(14, y, 26, 5);
    g.fillRect(50, y, 62, 5);
  }
});

function lampPost(b, group, x) {
  b.add(rod(0.3, 0.3, 12), M.iron, x, 1.3, -4);
  b.add(rod(0.11, 5.2), M.iron, x, 3.9, -4);
  b.add(box(0.9, 0.08, 0.08), M.iron, x, 5.9, -4);
  b.add(box(0.62, 0.8, 0.62), M.lantern, x, 6.85, -4);
  for (const dx of [-0.33, 0.33]) {
    for (const dz of [-0.33, 0.33]) b.add(box(0.07, 0.9, 0.07), M.iron, x + dx, 6.85, -4 + dz);
  }
  b.add(box(0.85, 0.12, 0.85), M.iron, x, 6.4, -4);
  b.add(new THREE.ConeGeometry(0.7, 0.45, 4), M.iron, x, 7.52, -4, 0, Math.PI / 4);
  b.add(new THREE.SphereGeometry(0.1, 8, 6), M.brass, x, 7.8, -4);
  const glow = new THREE.Sprite(halo);
  glow.position.set(x, 6.85, -3.6);
  glow.scale.setScalar(3.4);
  group.add(glow);
}

function shelter(b, x) {
  const at = (dx) => x + dx;
  // back wall, posts and beam
  b.add(soft(8, 4.4, 0.25, 0.08), M.wall, x, 3.35, -6);
  for (let dx = -3.6; dx <= 3.6; dx += 0.9) b.add(box(0.07, 4.3, 0.06), M.timber, at(dx), 3.35, -5.85);
  for (const dx of [-4.2, 4.2]) {
    for (const z of [-6.1, -3.2]) b.add(box(0.28, 5.6, 0.28), M.timber, at(dx), 3.95, z);
    b.add(box(0.14, 0.14, 1.6), M.timber, at(dx), 6.1, -3.8, 0.75); // brace
  }
  b.add(box(9, 0.3, 0.3), M.timber, x, 6.7, -3.2);
  b.add(box(9, 0.3, 0.3), M.timber, x, 6.7, -6.1);

  // sloped tile roof with ridges
  const tilt = 0.42;
  for (const side of [1, -1]) {
    const z = -4.65 + side * 1.2;
    b.add(box(10, 0.18, 2.7), M.tile, x, 7.4, z, side * tilt);
    for (let dx = -4.8; dx <= 4.8; dx += 0.48) {
      b.add(rod(0.085, 2.72, 8), M.tileDark, at(dx), 7.5, z, Math.PI / 2 + side * tilt);
    }
  }
  b.add(rod(0.2, 10.3, 12), M.tileDark, x, 8.02, -4.65, 0, 0, Math.PI / 2);
  for (const dx of [-5.15, 5.15]) b.add(new THREE.SphereGeometry(0.28, 10, 8), M.brass, at(dx), 8.02, -4.65);

  // bench, timetable and hanging clock
  b.add(soft(4.4, 0.18, 1, 0.06), M.plankDark, x, 1.95, -5.2);
  b.add(soft(4.4, 0.7, 0.14, 0.05), M.plankDark, x, 2.75, -5.7);
  for (const dx of [-2, 2]) b.add(box(0.14, 0.9, 0.8), M.iron, at(dx), 1.45, -5.2);
  b.add(soft(1.5, 1.85, 0.12, 0.04), M.timber, at(3), 3.9, -5.85);
  b.add(new THREE.PlaneGeometry(1.3, 1.65), timetable, at(3), 3.9, -5.77);
  b.add(box(0.06, 0.4, 0.06), M.iron, x, 6.4, -3.2);
  b.add(rod(0.62, 0.22, 24), M.timber, x, 5.65, -3.2, Math.PI / 2);
  b.add(new THREE.CircleGeometry(0.52, 24), clockFace, x, 5.65, -3.07);

  // paper lanterns under the eaves
  for (const dx of [-3, -1.5, 1.5, 3]) {
    b.add(box(0.04, 0.35, 0.04), M.iron, at(dx), 6.4, -3.1);
    b.add(new THREE.SphereGeometry(0.28, 14, 10), M.lantern, at(dx), 5.95, -3.1);
    for (const y of [5.67, 6.23]) b.add(rod(0.13, 0.08), M.red, at(dx), y, -3.1);
  }
}

// A few props so each stop feels like its own place.
const props = [
  (b) => { // potted plants
    for (const [x, s] of [[9.5, 1], [10.6, 0.7], [11.5, 0.85]]) {
      b.add(new THREE.CylinderGeometry(0.45 * s, 0.32 * s, 0.8 * s, 12), M.pot, x, 1.2 + 0.4 * s, -4.8);
      for (const [dx, dy] of [[0, 1.25], [-0.25, 0.98], [0.28, 1.02]]) {
        b.add(new THREE.IcosahedronGeometry(0.42 * s, 1), M.leaf, x + dx * s, 1.2 + dy * s, -4.8);
      }
    }
  },
  (b) => { // stacked crates and a barrel
    for (const [x, y, size, turn] of [[9.4, 1.8, 1.2, 0.2], [10.8, 1.7, 1, -0.15], [9.8, 2.85, 0.9, -0.3]]) {
      b.add(soft(size, size, size, 0.05), M.plank, x, y, -4.8, 0, turn);
      b.add(box(size * 1.04, size * 0.14, size * 1.04), M.timber, x, y, -4.8, 0, turn);
    }
    b.add(rod(0.55, 1.4, 16), M.plankDark, 12.2, 1.9, -4.6);
    for (const y of [1.5, 2.3]) b.add(rod(0.58, 0.1, 16), M.iron, 12.2, y, -4.6);
  },
  (b) => { // post box
    b.add(rod(0.5, 0.2, 16), M.iron, 10, 1.3, -4.4);
    b.add(rod(0.42, 2, 20), M.red, 10, 2.3, -4.4);
    b.add(new THREE.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.red, 10, 3.3, -4.4);
    b.add(box(0.46, 0.09, 0.1), M.iron, 10, 2.95, -3.98);
    b.add(box(0.4, 0.5, 0.06), M.cream, 10, 2.35, -3.98);
  },
];

export function makeStation(name, index) {
  const b = builder();
  const group = new THREE.Group();

  // plank deck on timber piles
  for (let i = 0; i < 48; i++) {
    const x = -17.6 + i * 0.75;
    b.add(box(0.7, 0.22, 4.6), i % 3 ? M.plank : M.plankDark, x, 1.06, -4.4);
  }
  for (const z of [-2.2, -6.6]) b.add(box(36.2, 0.35, 0.22), M.timber, 0, 0.82, z);
  for (let x = -17.5; x <= 17.5; x += 3.5) {
    for (const z of [-2.35, -6.45]) {
      b.add(rod(0.24, 1.6), M.timber, x, 0.2, z);
      b.add(rod(0.27, 0.28), M.wet, x, 0.1, z);
    }
    if (x < 17) b.add(box(3.7, 0.1, 0.1), M.wet, x + 1.75, 0.45, -2.35, 0, 0, 0.17);
  }

  // railing along the back, and short returns at both ends
  for (let x = -17.8; x <= 17.8; x += 0.6) b.add(box(0.1, 1.15, 0.1), M.cream, x, 1.75, -6.55);
  for (let x = -17.8; x <= 17.8; x += 3.56) {
    b.add(box(0.22, 1.55, 0.22), M.cream, x, 1.95, -6.55);
    b.add(new THREE.SphereGeometry(0.17, 10, 8), M.brass, x, 2.85, -6.55);
  }
  for (const y of [1.55, 2.3]) b.add(box(35.8, 0.12, 0.14), M.cream, 0, y, -6.55);

  shelter(b, -7);

  // framed name sign with its own little roof
  for (const x of [1.8, 9]) b.add(box(0.28, 6.8, 0.28), M.timber, x, 4.5, -4.9);
  b.add(soft(7.8, 2.55, 0.28, 0.08), M.timber, 5.4, 7.2, -4.7);
  b.add(new THREE.PlaneGeometry(7.4, 2.31), signFace(name, index + 1), 5.4, 7.2, -4.54);
  for (const side of [1, -1]) b.add(box(8.6, 0.14, 0.75), M.tile, 5.4, 8.75, -4.7 + side * 0.3, side * 0.45);

  lampPost(b, group, -15.5);
  lampPost(b, group, 14.5);
  props[index % props.length](b);

  group.add(b.build());
  return group;
}
