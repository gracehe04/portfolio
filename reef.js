// Contact stop: an underwater reef with our own sea sprites.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, canvasTexture, rod, builder, halo } from './train.js';
import { stopwatch } from './labels.js';
import { kelp, lettuce, featherWeed, seahorse, crab, octopus, seaTurtle } from './sealife.js';

let seed = 23;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (a, b) => a + rand() * (b - a);
const pick = (list) => list[Math.floor(rand() * list.length)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const glowing = (color, extra) => toon(color, { emissive: new THREE.Color(color).multiplyScalar(0.24), ...extra });
const corals = [0xff7f86, 0xff9f7a, 0xf46fa0, 0xffc08a].map((c) => glowing(c));
const rock = glowing(0x3f7f8c);
const ball = (r, detail = 2) => new THREE.IcosahedronGeometry(r, detail);

// Colors each vertex with paint(x, y, z), returning a geometry ready for vertex colors.
function tint(geometry, paint) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    paint(c, p.getX(i), p.getY(i), p.getZ(i));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}
const shaded = (extra) => toon(0xffffff, { vertexColors: true, ...extra });

// Top half wraps the body (scales, gill, mouth); bottom half holds the fin rays; one corner stays white.
const fishSkin = canvasTexture(512, 256, (g) => {
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 512, 256);
  g.lineWidth = 2;
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 34; col++) {
      const x = col * 16 + (row % 2) * 8, y = 6 + row * 12;
      if (x > 168 && x < 344) continue; // the face stays smooth
      const facing = x < 256 ? 1 : -1;
      g.strokeStyle = 'rgba(90,45,40,0.34)';
      g.beginPath();
      g.arc(x, y, 8, facing > 0 ? Math.PI * 0.6 : -Math.PI * 0.4, facing > 0 ? Math.PI * 1.4 : Math.PI * 0.4);
      g.stroke();
    }
  }
  g.strokeStyle = 'rgba(80,35,40,0.55)';
  g.lineWidth = 4;
  for (const [x, bend] of [[162, 22], [350, -22]]) { // gill covers
    g.beginPath();
    g.moveTo(x, 28);
    g.quadraticCurveTo(x + bend, 66, x, 106);
    g.stroke();
  }
  g.beginPath(); // mouth
  g.moveTo(238, 76);
  g.quadraticCurveTo(256, 84, 274, 76);
  g.stroke();
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(100,40,40,0.4)';
  for (let x = 4; x < 470; x += 13) { // fin rays
    g.beginPath();
    g.moveTo(230, 192);
    g.lineTo(x, 130);
    g.moveTo(230, 192);
    g.lineTo(x, 254);
    g.stroke();
  }
  g.fillStyle = '#ffffff';
  g.fillRect(480, 226, 32, 30);
});
const mapUv = (g, fn) => {
  const uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...fn(uv.getX(i), uv.getY(i), p.getX(i), p.getY(i)));
  return g;
};
const finUv = (g) => mapUv(g, (u, v, x, y) => [(x + 1.7) / 3.2 * 0.9, THREE.MathUtils.clamp((y + 1) / 4, 0.01, 0.49)]);
const plainUv = (g) => mapUv(g, () => [0.97, 0.05]);

/* ---------- Fish: rounded body, fins, stripes, darker back, pale belly, eyes ---------- */
function fishGeometry() {
  const body = new THREE.SphereGeometry(1, 40, 24);
  mapUv(body, (u, v) => [u, 0.5 + v * 0.5]);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) { // taper toward the tail
    const x = p.getX(i);
    const taper = x < 0 ? 1 + x * 0.72 : 1;
    p.setXYZ(i, x, p.getY(i) * 0.52 * taper, p.getZ(i) * 0.3 * taper);
  }
  body.computeVertexNormals();

  const fin = (points) => {
    const s = new THREE.Shape();
    s.moveTo(...points[0]);
    for (let i = 1; i < points.length; i += 2) s.quadraticCurveTo(...points[i], ...points[i + 1]);
    return finUv(new THREE.ShapeGeometry(s, 8));
  };
  const shade = (c, x, y) => {
    c.setScalar(THREE.MathUtils.clamp(1 - y * 0.7, 0.55, 1.25));
    if (Math.sin(x * 9 + y * 2) > 0.72 && x < 0.35 && x > -0.7) c.multiplyScalar(0.7);
    if (Math.sin(x * 15 + 1) > 0.55 && x < 0.2 && x > -0.75 && y > -0.2) c.multiplyScalar(0.8); // soft upright bars
    if (y < -0.28) c.multiplyScalar(1.2); // pale belly
    if (Math.abs(y - 0.04) < 0.035 && x > -0.8 && x < 0.45) c.multiplyScalar(0.62); // lateral line
  };
  const finShade = (c, x, y) => c.setScalar(Math.sin((x + y) * 26) > 0.4 ? 0.62 : 0.85);

  const parts = [
    tint(body, shade),
    tint(fin([[-0.8, 0], [-1.15, 0.28], [-1.55, 0.58], [-1.3, 0], [-1.55, -0.58], [-1.15, -0.28], [-0.8, 0]]), finShade),
    tint(fin([[0.35, 0.45], [0, 0.95], [-0.5, 0.72], [-0.35, 0.5], [-0.4, 0.34]]), finShade),
    tint(fin([[0, -0.45], [-0.2, -0.8], [-0.55, -0.66], [-0.4, -0.45], [-0.38, -0.33]]), finShade),
  ];
  for (const side of [-1, 1]) {
    parts.push(tint(plainUv(new THREE.SphereGeometry(0.15, 14, 10).translate(0.6, 0.1, side * 0.22)), (c) => c.setScalar(1.7)));
    parts.push(tint(plainUv(new THREE.SphereGeometry(0.085, 12, 8).translate(0.64, 0.1, side * 0.34)), (c) => c.setScalar(0.03)));
    parts.push(tint(plainUv(new THREE.SphereGeometry(0.03, 8, 6).translate(0.68, 0.14, side * 0.42)), (c) => c.setScalar(2.5)));
    parts.push(tint(fin([[0.2, -0.1], [-0.1, -0.15], [-0.35, -0.42], [0, -0.4], [0.2, -0.1]]).translate(0, 0, side * 0.31), finShade));
    parts.push(tint(fin([[0.15, -0.3], [0.05, -0.62], [-0.2, -0.58], [-0.1, -0.4], [-0.05, -0.3]]).translate(0, 0, side * 0.2), finShade)); // pelvic fin
    parts.push(tint(plainUv(new THREE.TorusGeometry(0.14, 0.022, 6, 18).translate(0.62, 0.1, side * 0.34)), (c) => c.setScalar(0.45))); // lid ring
    parts.push(tint(plainUv(new THREE.SphereGeometry(0.075, 10, 8).scale(1.1, 0.7, 0.8).translate(0.93, -0.03, side * 0.06)), (c) => c.setScalar(1.35))); // lips
  }
  return mergeGeometries(parts);
}

/* ---------- Seaweed: ruffled blades, dark at the root and bright at the tip ---------- */
function bladeGeometry(base, tip) {
  const g = new THREE.PlaneGeometry(1, 1, 6, 24);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const across = p.getX(i);                 // -0.5 .. 0.5
    const h = p.getY(i) + 0.5;                // 0 .. 1
    const width = 0.9 * (1 - h * 0.82);
    const ruffle = Math.sin(h * 34) * Math.abs(across) * 0.22;
    p.setXYZ(i, across * width * (1 + ruffle) + Math.sin(h * 7) * 0.24, h, ruffle + Math.abs(across) * 0.25);
  }
  g.computeVertexNormals();
  const low = new THREE.Color(base), high = new THREE.Color(tip);
  const count = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i);
    const centre = Math.abs(p.getX(i) - Math.sin(h * 7) * 0.24) < 0.04 * (1 - h);
    c.copy(low).lerp(high, h).multiplyScalar(centre ? 1.45 : 1 - 0.12 * (Math.sin(h * 34) > 0.5));
    count.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(count, 3));
  return g;
}

/* ---------- Jellyfish: veined bell with a frilled rim, ribbon arms and fine threads ---------- */
function jellyBell(color) {
  const texture = canvasTexture(256, 128, (g) => {
    const down = g.createLinearGradient(0, 0, 0, 128);
    down.addColorStop(0, '#ffffff');
    down.addColorStop(0.55, color);
    down.addColorStop(1, '#ffffff');
    g.fillStyle = down;
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 16; i++) { // veins
      const x = i * 16 + 8;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(x, 6);
      g.quadraticCurveTo(x + 7, 64, x, 128);
      g.stroke();
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x + 3, 60);
      g.quadraticCurveTo(x + 9, 90, x + 8, 120);
      g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 90; i++) {
      g.beginPath();
      g.arc(rand() * 256, 15 + rand() * 75, 0.8 + rand() * 2.2, 0, Math.PI * 2);
      g.fill();
    }
  });
  const geometry = new THREE.SphereGeometry(1, 64, 20, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i));
    const low = THREE.MathUtils.smoothstep(-v.y, -0.45, 0.2);
    const wave = Math.cos(Math.atan2(v.z, v.x) * 16);
    p.setXYZ(i, v.x * (1 + wave * 0.06 * low), v.y - Math.abs(wave) * 0.12 * low, v.z * (1 + wave * 0.06 * low));
  }
  geometry.computeVertexNormals();
  const material = toon(0xffffff, {
    map: texture, emissive: new THREE.Color(color).multiplyScalar(0.4), emissiveMap: texture,
    transparent: true, opacity: 0.68, depthWrite: false, side: THREE.DoubleSide,
  });
  return { geometry, material };
}

function ribbonGeometry(phase) {
  const g = new THREE.PlaneGeometry(0.28, 2.6, 4, 24);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const down = 0.5 - p.getY(i) / 2.6;
    const edge = p.getX(i) / 0.14;
    p.setXYZ(i,
      p.getX(i) * (1 - down * 0.7) + Math.sin(down * 8 + phase) * 0.16,
      -down * 2.6,
      Math.sin(down * 26 + phase) * edge * 0.1);
  }
  g.computeVertexNormals();
  return g;
}

// A branching coral: each branch splits into two or three shorter ones.
function branch(b, material, from, direction, length, depth) {
  const to = from.clone().addScaledVector(direction, length);
  const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), direction));
  const mid = from.clone().lerp(to, 0.5);
  b.add(new THREE.CylinderGeometry(0.075 * (depth + 0.6), 0.1 * (depth + 1), length, 10), material, mid.x, mid.y, mid.z, turn.x, turn.y, turn.z);
  b.add(new THREE.SphereGeometry(0.1 * (depth + 0.9), 10, 8), depth ? material : corals[3], to.x, to.y, to.z);
  for (let i = 1; i < 4; i++) { // polyps
    const at = from.clone().lerp(to, i / 4);
    b.add(ball(0.06, 0), corals[3], at.x + between(-0.1, 0.1), at.y, at.z + 0.1 * (depth + 0.6));
  }
  if (!depth) return;
  for (let i = 0; i < 2 + (rand() > 0.5); i++) {
    const next = direction.clone().add(V(between(-0.8, 0.8), between(-0.1, 0.5), between(-0.4, 0.4))).normalize();
    branch(b, material, to, next, length * 0.72, depth - 1);
  }
}

// Our own little friend: a round sea sprite with leaf antennae, riding in a bubble.
function sprite(color, bubble) {
  const g = new THREE.Group();
  const skin = glowing(color);
  const leaf = glowing(0x58d3a4);
  const ink = new THREE.MeshBasicMaterial({ color: 0x1d2b4a });
  const part = (geometry, material, x, y, z) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  part(ball(1, 4), skin, 0, 0, 0).scale.set(1.1, 0.95, 1);
  part(ball(0.6, 3), glowing(0xfff4dc), 0, -0.32, 0.55).scale.set(1.1, 0.8, 0.8);
  for (const side of [-1, 1]) {
    part(ball(0.15), ink, side * 0.38, 0.18, 0.95);
    part(ball(0.05, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), side * 0.38 + 0.05, 0.24, 1.08);
    part(ball(0.16), glowing(0xff9aa8), side * 0.65, -0.1, 0.82).scale.set(1, 0.6, 0.4);
    part(rod(0.05, 0.7, 6), skin, side * 0.35, 1.15, 0).rotation.z = -side * 0.4;
    part(ball(0.28), leaf, side * 0.55, 1.5, 0).scale.set(1.4, 0.55, 0.5);
    part(ball(0.3), skin, side * 1.05, -0.35, 0.1).scale.set(1, 0.55, 0.7);
  }
  const dark = glowing(new THREE.Color(color).multiplyScalar(0.7).getHex());
  const smile = part(new THREE.TorusGeometry(0.15, 0.035, 8, 16, Math.PI), ink, 0, -0.02, 1.03);
  smile.rotation.z = Math.PI;
  for (const [x, y, z, r] of [[-0.55, 0.62, 0.58, 0.12], [-0.28, 0.78, 0.52, 0.07], [0.62, 0.55, 0.6, 0.09], [0.12, 0.88, 0.4, 0.08]]) {
    part(ball(r), dark, x, y, z).scale.z = 0.6;
  }
  for (let k = 0; k < 3; k++) part(new THREE.TorusGeometry(0.34 - k * 0.07, 0.022, 6, 24, Math.PI * 0.7), dark, 0, -0.18 - k * 0.17, 1.05 - k * 0.06).rotation.z = Math.PI * 1.15;
  for (const side of [-1, 1]) {
    part(ball(0.045), new THREE.MeshBasicMaterial({ color: 0xffffff }), side * 0.38 - 0.06, 0.13, 1.09);
    for (let k = 0; k < 3; k++) { // frilly gills
      const frill = part(ball(0.2), glowing(0xff9aa8), side * (1.12 + k * 0.03), 0.38 - k * 0.24, -0.1);
      frill.scale.set(1.7, 0.4, 0.4);
      frill.rotation.z = side * (0.5 - k * 0.4);
    }
    part(ball(0.34), skin, side * 0.42, -0.95, 0.35).scale.set(1.1, 0.5, 1);
    part(ball(0.05, 1), leaf, side * 0.55, 1.5, 0.15).scale.set(7, 0.7, 1);
  }
  const film = new THREE.Sprite(bubble);
  film.position.set(0, 0.2, 1.4);
  film.scale.setScalar(4.5);
  g.add(film);
  return g;
}

// Rolling sand: flat near the rails, dunes farther away.
const sandHeight = (x, z) => {
  const away = THREE.MathUtils.smoothstep(Math.abs(z), 7, 30);
  return -0.95 + (Math.sin(x * 0.17 + z * 0.09) + Math.sin(x * 0.06 - z * 0.21)) * (0.18 + away * 0.9)
    + Math.sin(x * 0.55 + z * 0.3) * 0.07;
};

export function reef() {
  const group = new THREE.Group();
  const still = builder();

  // ---- seabed with ripples, patches and moving light ----
  const floor = new THREE.PlaneGeometry(220, 150, 220, 150).rotateX(-Math.PI / 2).translate(0, 0, -30);
  const p = floor.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, sandHeight(p.getX(i), p.getZ(i)));
  floor.computeVertexNormals();
  const sand = new THREE.Color(0x7cc2ae), deep = new THREE.Color(0x2b7f90), pink = new THREE.Color(0xc79aa6);
  const painted = tint(floor, (c, x, y, z) => {
    const patch = Math.sin(x * 0.23) * Math.sin(z * 0.31 + x * 0.05);
    c.copy(deep).lerp(sand, THREE.MathUtils.clamp(0.55 + patch * 0.6 + (y + 0.95) * 0.4, 0, 1));
    if (Math.sin(x * 0.09 + 2) * Math.sin(z * 0.13) > 0.55) c.lerp(pink, 0.45);
    c.multiplyScalar(1 + 0.12 * Math.sin(z * 3.1 + Math.sin(x * 0.7) * 2)); // ripples
  });
  group.add(new THREE.Mesh(painted, shaded({ emissive: 0x0b2f36 })));

  const web = canvasTexture(256, 256, (g) => {
    g.strokeStyle = 'rgba(190,255,240,0.55)';
    g.lineWidth = 3;
    for (let i = 0; i < 70; i++) {
      const x = rand() * 256, y = rand() * 256, r = 14 + rand() * 24;
      for (const dx of [-256, 0, 256]) {
        for (const dy of [-256, 0, 256]) {
          g.beginPath();
          g.ellipse(x + dx, y + dy, r, r * 0.7, rand(), 0, Math.PI * 2);
          g.stroke();
        }
      }
    }
  });
  web.wrapS = web.wrapT = THREE.RepeatWrapping;
  web.repeat.set(9, 6);
  const caustics = new THREE.Mesh(floor.clone().translate(0, 0.06, 0), new THREE.MeshBasicMaterial({
    map: web, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  group.add(caustics);

  // ---- coral gardens: tall behind the station, low in front so the train stays visible ----
  for (let i = 0; i < 38; i++) {
    const x = -42 + i * 2.25 + between(-1, 1);
    const back = i % 3 !== 0;
    const z = back ? between(-34, -13) : between(5, 16);
    const size = back ? between(1.8, 3.6) : between(0.6, 0.95);
    branch(still, pick(corals), V(x, sandHeight(x, z), z), V(0, 1, 0), size, 2);
  }
  // rounded boulders, brain corals and fan corals
  const brain = glowing(0xd99ad6);
  const fanColors = [0xff8fa3, 0xb58cf0, 0xffa36b].map((c) => glowing(c, { side: THREE.DoubleSide }));
  for (let i = 0; i < 40; i++) {
    const back = i % 2 === 0;
    const x = between(-42, 42), z = back ? between(-38, -11) : between(4, 20);
    const r = back ? between(1, 3) : between(0.4, 1);
    still.add(new THREE.SphereGeometry(r, 24, 16).scale(1.2, 0.7, 1), rock, x, sandHeight(x, z), z);
    if (i % 5 === 0) {
      const cx = x + r, cr = r * 0.7;
      still.add(new THREE.SphereGeometry(cr, 24, 16), brain, cx, sandHeight(cx, z) + cr * 0.4, z);
      for (let k = 0; k < 6; k++) {
        still.add(new THREE.TorusGeometry(cr * 1.01, cr * 0.04, 6, 40), corals[2], cx, sandHeight(cx, z) + cr * 0.4, z, between(0, 3), between(0, 3));
      }
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = between(-40, 40), z = between(-28, -10), size = between(1.4, 3.2);
    const material = pick(fanColors);
    const base = V(x, sandHeight(x, z), z);
    for (let k = -5; k <= 5; k++) { // spreading ribs joined by arcs
      const a = k * 0.22;
      const tip = V(Math.sin(a) * size, Math.cos(a) * size, 0);
      still.add(rod(0.06, size, 6), material, base.x + tip.x / 2, base.y + tip.y / 2, base.z, 0, 0, -a);
    }
    for (const ring of [0.4, 0.62, 0.82, 1]) {
      still.add(new THREE.TorusGeometry(size * ring, 0.045, 6, 32, 2.2).rotateZ(Math.PI / 2 - 1.1), material, base.x, base.y, base.z);
    }
  }
  // anemones, starfish, shells and sponges
  const tentacle = [glowing(0xffb3c7), glowing(0x9ff0d8), glowing(0xffd28a)];
  for (let i = 0; i < 22; i++) {
    const x = between(-38, 38), z = i % 2 ? between(-18, -9) : between(5, 15);
    const s = i % 2 ? 1.4 : 0.7, y = sandHeight(x, z), material = tentacle[i % 3];
    still.add(new THREE.CylinderGeometry(0.5 * s, 0.65 * s, 0.7 * s, 18), corals[i % 4], x, y + 0.35 * s, z);
    for (let k = 0; k < 26; k++) {
      const a = between(0, Math.PI * 2), lean = between(0, 0.8);
      const dir = V(Math.cos(a) * lean, 1, Math.sin(a) * lean).normalize();
      const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir));
      const base = V(x + Math.cos(a) * 0.35 * s * lean, y + 0.7 * s, z + Math.sin(a) * 0.35 * s * lean);
      const mid = base.clone().addScaledVector(dir, 0.45 * s), tip = base.clone().addScaledVector(dir, 0.9 * s);
      still.add(rod(0.055 * s, 0.9 * s, 6), material, mid.x, mid.y, mid.z, turn.x, turn.y, turn.z);
      still.add(ball(0.09 * s, 0), corals[3], tip.x, tip.y, tip.z);
    }
  }
  const star = new THREE.Shape();
  for (let i = 0; i <= 10; i++) {
    const r = i % 2 ? 0.42 : 1, a = (i / 10) * Math.PI * 2;
    star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const stars = [glowing(0xff9a6c), glowing(0xffd06b), glowing(0xf57fb0)];
  const shell = glowing(0xffe3d0);
  for (let i = 0; i < 16; i++) {
    const x = between(-36, 36), z = between(4, 18), y = sandHeight(x, z) + 0.12, turn = between(0, 6);
    still.add(new THREE.ExtrudeGeometry(star, { depth: 0.14, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14 }), stars[i % 3], x, y, z, -Math.PI / 2, 0, turn);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + turn;
      for (const d of [0.25, 0.5, 0.75]) still.add(ball(0.07, 0), shell, x + Math.cos(a) * d, y + 0.3, z - Math.sin(a) * d);
    }
  }
  for (let i = 0; i < 24; i++) { // scallop shells with ridges
    const x = between(-36, 36), z = between(3, 18), size = between(0.3, 0.65), y = sandHeight(x, z) + 0.1;
    for (let k = -3; k <= 3; k++) {
      still.add(new THREE.SphereGeometry(size, 10, 8).scale(0.2, 0.28, 1), shell, x + Math.sin(k * 0.34) * size * 0.8, y, z - Math.cos(k * 0.34) * size * 0.4, 0, -k * 0.34);
    }
  }
  const tube = [glowing(0x9d8be6), glowing(0x4fd0c8)];
  for (let i = 0; i < 18; i++) {
    const x = between(-36, 36), z = i % 2 ? between(-22, -9) : between(5, 13);
    const s = i % 2 ? 1.8 : 0.7, y = sandHeight(x, z);
    for (let k = 0; k < 4; k++) {
      const h = between(0.8, 2.2) * s, dx = (k - 1.5) * 0.45 * s;
      still.add(new THREE.CylinderGeometry(0.24 * s, 0.17 * s, h, 14), tube[i % 2], x + dx, y + h / 2, z, 0, 0, -dx * 0.12);
      still.add(new THREE.TorusGeometry(0.23 * s, 0.06 * s, 8, 18), shell, x + dx * (1 + h * 0.06), y + h, z, Math.PI / 2);
    }
  }
  for (let i = 0; i < 320; i++) {
    const x = between(-45, 45), z = between(-14, 22);
    still.add(ball(between(0.08, 0.24), 0), i % 7 ? rock : stars[i % 3], x, sandHeight(x, z), z);
  }
  group.add(still.build());

  // ---- swaying seaweed in clumps ----
  const blades = [[0x0f5f5a, 0x4fd6a0], [0x1c6b45, 0xb6e86a], [0x14566e, 0x58c9c4], [0x6b3d6e, 0xe48aa8]].map(([a, b]) => bladeGeometry(a, b));
  const weed = shaded({ side: THREE.DoubleSide, emissive: 0x08231f });
  const fronds = [];
  for (let i = 0; i < 46; i++) {
    const back = i % 3 !== 0;
    const x = between(-42, 42), z = back ? between(-30, -9) : between(5, 14);
    const kind = pick(blades);
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(kind, weed);
      const px = x + between(-0.8, 0.8), pz = z + between(-0.5, 0.5);
      m.position.set(px, sandHeight(px, pz) - 0.1, pz);
      m.scale.set(back ? between(1, 1.8) : 0.8, back ? between(4, 12) : between(1.2, 2.8), 1);
      m.rotation.y = between(-0.6, 0.6);
      m.userData.phase = between(0, 6);
      group.add(m);
      fronds.push(m);
    }
  }

  // ---- kelp, sea lettuce and feather weed ----
  const grow = (design, x, z, scale) => {
    const m = design.clone();
    m.position.set(x, sandHeight(x, z) - 0.15, z);
    m.scale.setScalar(scale);
    m.rotation.y = between(-0.5, 0.5);
    m.userData.phase = between(0, 6);
    group.add(m);
    fronds.push(m);
  };
  const kelps = [kelp(0x2c6a3f, 0x4f9f52, 0xc9d86a), kelp(0x6a5a2a, 0xa8923c, 0xf0cf6a)];
  [-37, -27, -19, -9, 2, 9, 20, 28, 37].forEach((x, i) => grow(kelps[i % 2], x + between(-1, 1), between(-24, -11), between(0.9, 1.5)));
  const heads = [lettuce(0x3fae7c, 0x9be08a), lettuce(0x8a5fb0, 0xd79ad8), lettuce(0xe0786a, 0xffb58a)];
  for (let i = 0; i < 20; i++) grow(heads[i % 3], -38 + i * 4 + between(-1, 1), i % 2 ? between(5, 11) : between(-13, -8), i % 2 ? between(0.5, 0.8) : between(0.8, 1.3));
  const plumes = [featherWeed(0xd2557f, 0xffb3c7), featherWeed(0x2f9c98, 0xa6f0d8), featherWeed(0xe08a3c, 0xffdc8a)];
  for (let i = 0; i < 18; i++) grow(plumes[i % 3], -36 + i * 4.3 + between(-1.2, 1.2), i % 3 ? between(-17, -8) : between(5, 12), i % 3 ? between(0.9, 1.4) : between(0.55, 0.8));

  // ---- reef residents ----
  const place = (m, x, y, z, scale, turn = 0) => {
    m.position.set(x, y, z);
    m.scale.setScalar(scale);
    m.rotation.y = turn;
    group.add(m);
    return m;
  };
  const crabs = [[-15, 1.5, 0xe8604c], [4, 2.5, 0xf08a4a], [17, 1, 0xd9577a], [-5, 2, 0xe8604c]].map(([x, z, color], i) => {
    const m = place(crab(color, i % 2 ? 0xf2764f : 0xf08060, 0xffc39a), x, sandHeight(x, z), z, 0.9);
    m.userData = { x, phase: i * 1.9 };
    return m;
  });
  const horses = [[-11, 7.5, -9, 0xffb347, 1.3], [10.5, 5, -8, 0xf27fa8, 1.1], [22, 12, -14, 0x8f9cf0, 1.2], [-24, 9, -12, 0xffb347, 1]].map(([x, y, z, color, size], i) => {
    const m = place(seahorse(color, i === 2 ? 0x5f6cc4 : 0xd9674a, 0xffe6b8), x, y, z, size, i % 2 ? Math.PI : 0);
    m.userData = { y, phase: i * 1.6 };
    return m;
  });
  for (const [x, z, size, body] of [[-7, -11, 1.35, 0xb878d8], [27, -13, 1.1, 0xf0806a]]) {
    group.add(new THREE.Mesh(new THREE.SphereGeometry(3 * size, 24, 12).scale(1.2, 0.55, 1), rock).translateX(x).translateY(sandHeight(x, z)).translateZ(z));
    place(octopus(body, 0xffd0e0, 0xffc4e8), x, sandHeight(x, z) + 1.4 * size, z, size);
  }
  const turtle = seaTurtle();
  turtle.group.scale.setScalar(1.1);
  group.add(turtle.group);

  // ---- jellyfish ----
  const kinds = ['#8fe6e0', '#c4b4ff', '#ffb0d2'].map((c) => ({ ...jellyBell(c), color: c }));
  const arms = [0, 2, 4].map((phase) => ribbonGeometry(phase));
  const spots = [
    [16, 17, -16, 3.6], [-17, 11, -14, 2.8], [8, 27, -26, 2.2], [-6, 22, -32, 3], [25, 9, -22, 2],
    [-26, 24, -30, 2.4], [20, 31, -40, 2.6], [-12, 33, -45, 2], [2, 14, -38, 1.6], [31, 21, -34, 1.8],
  ];
  const beads = mergeGeometries(Array.from({ length: 32 }, (_, k) => {
    const a = (k / 32) * Math.PI * 2;
    return new THREE.SphereGeometry(k % 2 ? 0.035 : 0.055, 8, 6).translate(Math.cos(a) * 0.99, -0.27, Math.sin(a) * 0.99);
  }));
  const canals = mergeGeometries(Array.from({ length: 8 }, (_, k) => {
    const a = (k / 8) * Math.PI * 2;
    const points = [0.05, 0.45, 0.85, 1.25, 1.68].map((down) => V(Math.cos(a) * Math.sin(down) * 0.93, Math.cos(down) * 0.93, Math.sin(a) * Math.sin(down) * 0.93));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 16, 0.018, 5);
  }));
  const pearls = mergeGeometries(Array.from({ length: 40 }, (_, k) => {
    const a = ((k % 8) / 8) * Math.PI * 2 + 0.2, j = 1 + Math.floor(k / 8);
    return new THREE.SphereGeometry(0.04, 6, 5).translate(Math.cos(a) * 0.9 + Math.sin(j * 1.5 + (k % 8) * 2) * 0.14, -0.25 - j * 0.46, Math.sin(a) * 0.9);
  }));
  const spark = new THREE.MeshBasicMaterial({ color: 0xfffbe8, transparent: true, opacity: 0.8, depthWrite: false });
  const jellies = spots.map(([x, y, z, size], i) => {
    const g = new THREE.Group();
    const { geometry, material, color } = kinds[i % 3];
    const soft = glowing(color, { transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    g.add(new THREE.Mesh(geometry, material));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.035, 8, 64), soft);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.24;
    g.add(rim);
    for (let k = 0; k < 4; k++) { // four petal-shaped organs inside
      const a = (k / 4) * Math.PI * 2 + 0.4;
      const organ = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.075, 8, 20), soft);
      organ.position.set(Math.cos(a) * 0.27, 0.42, Math.sin(a) * 0.27);
      organ.rotation.x = Math.PI / 2;
      g.add(organ);
    }
    const core = new THREE.Mesh(geometry, material);
    core.scale.set(0.62, 0.7, 0.62);
    core.position.y = 0.08;
    g.add(core, new THREE.Mesh(canals, soft), new THREE.Mesh(beads, spark), new THREE.Mesh(pearls, spark));
    const strands = [];
    for (let k = 0; k < 5; k++) {
      const arm = new THREE.Mesh(arms[k % 3], soft);
      const a = (k / 5) * Math.PI * 2;
      arm.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
      arm.rotation.y = a;
      g.add(arm);
      strands.push(arm);
    }
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: 6 }, (_, j) => V(Math.sin(j * 1.5 + k) * 0.14, -j * 0.5, 0)));
      const thread = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.016, 4), soft);
      thread.position.set(Math.cos(a) * 0.9, -0.25, Math.sin(a) * 0.9);
      g.add(thread);
      strands.push(thread);
    }
    const aura = new THREE.Sprite(halo.clone());
    aura.material.color.set(color);
    aura.material.opacity = 0.45;
    aura.scale.setScalar(3.6);
    g.add(aura);
    g.position.set(x, y, z);
    g.scale.setScalar(size);
    g.userData = { y, size, phase: i * 1.3, strands };
    group.add(g);
    return g;
  });

  // ---- fish: giant shapes far above, plus swirling schools ----
  const fish = fishGeometry();
  const shadow = shaded({ side: THREE.DoubleSide, color: 0x1b4f78, fog: false, map: fishSkin });
  const giants = [[34, 14, 5.5], [41, 22, 4], [29, 30, 3.2], [47, 8, 2.8]].map(([y, radius, size], i) => {
    const m = new THREE.Mesh(fish, shadow);
    m.scale.setScalar(size);
    m.userData = { y, radius: radius + 6, phase: i * 1.7 };
    group.add(m);
    return m;
  });
  const dummy = new THREE.Object3D();
  const schools = [
    { color: 0x9fe6ee, count: 80, x: -9, y: 27, z: -36, radius: 12, size: 0.75, speed: 0.35 },
    { color: 0xffcc55, count: 30, x: 14, y: 7, z: -12, radius: 8, size: 0.9, speed: -0.45 },
    { color: 0xc7a9f2, count: 36, x: -20, y: 6, z: -18, radius: 7, size: 0.8, speed: 0.5 },
    { color: 0xff8a7a, count: 9, x: 6, y: 13, z: -10, radius: 15, size: 1.35, speed: 0.22 },
  ].map((s) => {
    const material = shaded({ side: THREE.DoubleSide, color: s.color, map: fishSkin, emissive: new THREE.Color(s.color).multiplyScalar(0.16) });
    const mesh = new THREE.InstancedMesh(fish, material, s.count);
    mesh.frustumCulled = false;
    const members = Array.from({ length: s.count }, () => ({
      a: between(0, Math.PI * 2), r: between(0.6, 1.3), h: between(-2.5, 2.5), size: between(0.6, 1.3),
    }));
    group.add(mesh);
    return { ...s, mesh, members };
  });

  // ---- soap bubbles: a thin rainbow rim, window glints and a soft reflection ----
  const film = canvasTexture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 20, 64, 64, 61);
    r.addColorStop(0, 'rgba(220,252,255,0.03)');
    r.addColorStop(0.72, 'rgba(200,245,255,0.14)');
    r.addColorStop(0.95, 'rgba(235,255,255,0.6)');
    r.addColorStop(1, 'rgba(235,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    g.lineCap = 'round';
    const arc = (radius, from, to, color, width) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.arc(64, 64, radius, from, to);
      g.stroke();
    };
    arc(55, 0.1, 1.5, 'rgba(255,170,220,0.6)', 4);
    arc(52, 0.5, 2.1, 'rgba(255,235,150,0.45)', 3);
    arc(55, 2.2, 3.4, 'rgba(150,255,230,0.55)', 4);
    arc(46, 3.7, 4.5, 'rgba(255,255,255,0.95)', 7);
    arc(48, 0.55, 1.15, 'rgba(255,255,255,0.55)', 3);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    g.arc(43, 54, 3.5, 0, Math.PI * 2);
    g.fill();
  });
  const drift = new THREE.SpriteMaterial({ map: film, depthWrite: false });
  const rising = Array.from({ length: 120 }, () => {
    const m = new THREE.Sprite(drift);
    m.userData = { x: between(-40, 40), z: between(-30, 12), y: between(0, 36), speed: between(0.8, 2.6) };
    m.scale.setScalar(between(0.3, 1.5));
    group.add(m);
    return m;
  });
  // thin streams of tiny bubbles breathing up out of the reef
  for (const [x, z] of [[-30, -12], [-14, -17], [-4, -10], [11, -13], [23, -9], [33, -18]]) {
    for (let k = 0; k < 18; k++) {
      const m = new THREE.Sprite(drift);
      m.userData = { x: x + between(-0.5, 0.5), z, y: k * 1.2 + between(0, 0.6), speed: 2.2, tall: 21.6 };
      m.scale.setScalar(between(0.18, 0.55));
      group.add(m);
      rising.push(m);
    }
  }

  // ---- light rays from the surface ----
  const rayTexture = canvasTexture(64, 256, (g) => {
    const down = g.createLinearGradient(0, 0, 0, 256);
    down.addColorStop(0, 'rgba(190,255,250,0.5)');
    down.addColorStop(1, 'rgba(190,255,250,0)');
    g.fillStyle = down;
    for (let w = 28; w > 0; w -= 4) {
      g.globalAlpha = 0.2;
      g.fillRect(32 - w, 0, w * 2, 256);
    }
  });
  const rayMaterial = new THREE.MeshBasicMaterial({
    map: rayTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const rays = [-24, -9, 4, 19].map((x, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6 + i, 60), rayMaterial);
    m.position.set(x, 26, -46);
    m.rotation.z = 0.28;
    group.add(m);
    return m;
  });
  const surface = new THREE.Sprite(halo.clone());
  surface.material.color.set(0x8ffff0);
  surface.position.set(0, 46, -80);
  surface.scale.set(70, 40, 1);
  group.add(surface);

  // three sea sprites of our own
  const friends = [[0x7fd8c4, 13, 12, -9], [0xb7a6f0, -13, 17, -12], [0xffc27a, 3, 20, -20]].map(([color, x, y, z], i) => {
    const g = sprite(color, drift);
    g.position.set(x, y, z);
    g.userData = { x, y, phase: i * 2.1 };
    group.add(g);
    return g;
  });

  // ---- a curious little school that follows the pointer ----
  const pals = [0xffd166, 0xff7a6b, 0x7ee0d0, 0xc9a6ff].map((color) => shaded({ side: THREE.DoubleSide, color, map: fishSkin, emissive: new THREE.Color(color).multiplyScalar(0.28) }));
  let rest = 8;
  const followers = Array.from({ length: 12 }, (_, i) => {
    const m = new THREE.Mesh(fish, pals[i % 4]);
    m.scale.setScalar(between(0.65, 1));
    m.position.set(8 + between(-6, 6), 12 + between(-4, 4), 0);
    m.userData = { speed: new THREE.Vector3(), a: i * 2.4, r: 1 + (i % 3) * 0.95 };
    group.add(m);
    return m;
  });
  const tick = stopwatch();
  const goal = new THREE.Vector3();
  const lure = new THREE.Vector3();
  let called = false, near = 0;
  const follow = (point) => {
    called = Boolean(point);
    if (point) lure.copy(group.worldToLocal(point.clone()));
  };

  function school(t) {
    const dt = tick();
    near = 0;
    followers.forEach((m, i) => {
      const { speed, a, r } = m.userData;
      const swirl = a + t * (i % 2 ? 0.9 : -0.7);
      if (called) goal.set(lure.x + Math.cos(swirl) * r, lure.y + Math.sin(swirl) * r * 0.7, lure.z + Math.sin(swirl * 0.5));
      else goal.set(rest + Math.cos(a + t * 0.25) * (3 + r * 2), 13 + Math.sin(a * 1.7 + t * 0.4) * 4, -2);
      speed.addScaledVector(goal.sub(m.position), dt * (called ? 7 - i * 0.3 : 1.2));
      speed.multiplyScalar(Math.exp(-dt * 3));
      m.position.addScaledVector(speed, dt);
      if (Math.abs(speed.x) > 0.4) m.rotation.y = speed.x > 0 ? 0 : Math.PI;
      m.rotation.z = THREE.MathUtils.clamp(Math.atan2(speed.y, Math.abs(speed.x) + 1), -0.7, 0.7);
      if (called && Math.hypot(m.position.x - lure.x, m.position.y - lure.y) < 4.2) near++;
    });
  }

  function update(t) {
    school(t);
    web.offset.set(t * 0.02, Math.sin(t * 0.3) * 0.05);
    fronds.forEach((m) => { m.rotation.z = Math.sin(t * 0.9 + m.userData.phase) * 0.1; });
    crabs.forEach((m) => { // sideways scuttle
      const { x, phase } = m.userData;
      m.position.x = x + Math.sin(t * 0.4 + phase) * 1.8;
      m.rotation.z = Math.sin(t * 7 + phase) * 0.05;
    });
    horses.forEach((m) => {
      const { y, phase } = m.userData;
      m.position.y = y + Math.sin(t * 0.9 + phase) * 0.6;
      m.rotation.z = Math.sin(t * 0.7 + phase) * 0.1;
    });
    const way = Math.cos(t * 0.1); // the turtle crosses back and forth
    turtle.group.position.set(Math.sin(t * 0.1) * 20 + 4, 17 + Math.sin(t * 0.5) * 1.2, -11);
    turtle.group.rotation.y = Math.atan2(0.25, way * 2);
    turtle.group.rotation.z = Math.sin(t * 0.5) * 0.05;
    turtle.flap(t);
    jellies.forEach((g) => {
      const { y, size, phase, strands } = g.userData;
      const pulse = Math.sin(t * 1.8 + phase);
      g.position.y = y + Math.sin(t * 0.45 + phase) * 1.6;
      g.scale.set(size * (1 - pulse * 0.06), size * (1 + pulse * 0.09), size * (1 - pulse * 0.06));
      strands.forEach((s, k) => { s.rotation.z = Math.sin(t * 1.3 + k + phase) * 0.14; });
    });
    giants.forEach((m) => {
      const a = t * 0.09 + m.userData.phase;
      m.position.set(Math.cos(a) * m.userData.radius, m.userData.y, -62 + Math.sin(a) * 8);
      m.rotation.y = Math.sin(a) > 0 ? 0 : Math.PI; // face the way it swims
    });
    for (const s of schools) {
      s.members.forEach((member, i) => {
        const a = member.a + t * s.speed;
        dummy.position.set(
          s.x + Math.cos(a) * s.radius * member.r,
          s.y + member.h + Math.sin(a * 2) * 0.6,
          s.z + Math.sin(a) * s.radius * 0.4 * member.r);
        dummy.rotation.set(0, Math.atan2(-Math.cos(a) * 0.4 * s.speed, -Math.sin(a) * s.speed) + Math.sin(t * 8 + i) * 0.12, 0);
        dummy.scale.setScalar(s.size * member.size);
        dummy.updateMatrix();
        s.mesh.setMatrixAt(i, dummy.matrix);
      });
      s.mesh.instanceMatrix.needsUpdate = true;
    }
    rising.forEach((m, i) => {
      const { x, y, z, speed, tall = 36 } = m.userData;
      m.position.set(x + Math.sin(t + i) * 0.3, (y + t * speed) % tall, z);
    });
    rays.forEach((m, i) => { m.scale.x = 1 + Math.sin(t * 0.5 + i * 2) * 0.3; });
    friends.forEach((g) => {
      const { x, y, phase } = g.userData;
      g.position.set(x + Math.sin(t * 0.35 + phase) * 1.5, y + Math.sin(t * 0.8 + phase), g.position.z);
      g.rotation.z = Math.sin(t * 0.6 + phase) * 0.15;
    });
  }

  return {
    group,
    update,
    follow,
    gathered: () => near >= 7,
    layout(toX, edge) { rest = (toX(edge, 0) + toX(innerWidth, 0)) / 2; },
  };
}
