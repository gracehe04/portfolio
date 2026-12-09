import * as THREE from 'three';
import { toon, painted, canvasTexture, box, soft, rod, builder, halo } from './train.js';
import { reef } from './reef.js';
import { skyBoat } from './craft.js';
import { flowerKit } from './blooms.js';
import { lanternTown } from './town.js';
import { walkingHome, skyGarden, islandBase, cottage, outline, blob, windmill, watchTower, ruinArch, littleTree } from './castles.js';
import { smokeTexture } from './sky.js';

const M = {
  grass: painted(0x8fbd4c),
  grassLight: toon(0xbdd860),
  rock: painted(0xa08a86),
  stone: painted(0xd9cdb8),
  plaster: painted(0xf2dfc0),
  timber: toon(0x6b4339),
  roofRed: painted(0xbd5a48),
  roofBlue: painted(0x56739a),
  roofPlum: painted(0x7d5a82),
  brass: toon(0xd9a44f, { emissive: 0x3a2408 }),
  iron: toon(0x4a4260),
  sail: toon(0xf7ecd6, { side: THREE.DoubleSide }),
  trunk: toon(0x7a5648),
  leaf: toon(0x5d9a68),
  white: painted(0xfaf1e4),
  mint: painted(0xa9d4bd),
  butter: painted(0xf0cf7e),
  shell: painted(0x8a7a52),
  moss: painted(0x6f9a58),
  skin: painted(0x9aa77c),
  leafLight: toon(0x86b95c),
  wall: painted(0xb7ad8e, { side: THREE.DoubleSide }),
  window: new THREE.MeshBasicMaterial({ color: 0xffdc94 }),
};
const flowers = [0xf29bb2, 0xb99be8, 0xffe08a, 0xfff2ee].map((c) => toon(c, { emissive: 0x221018 }));

let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (a, b) => a + rand() * (b - a);

const ball = (r, detail = 1) => (detail ? new THREE.SphereGeometry(r, 24, 16) : new THREE.SphereGeometry(r, 8, 6));
const cone = (r, h, sides = 16) => new THREE.ConeGeometry(r, h, sides);
const taper = (top, bottom, h, sides = 16) => new THREE.CylinderGeometry(top, bottom, h, sides);

function house(b, x, y, z, w, h, wall, roof, turn = 0) {
  cottage(b, x, y, z, w * 0.52, h * 1.1, wall, roof, turn);
}

function islet(b, x, z, rx, rz, height) {
  const mound = new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  mound.scale(rx, height, rz);
  b.add(mound, M.grass, x, 0, z);
}

// A craggy mountain: ridges and gullies, forest below, snow streaks above, hazy base.
function mountain(x, z, radius, height, snowLine) {
  const g = new THREE.ConeGeometry(radius, height, 160, 80, true);
  const p = g.attributes.position;
  const colors = [];
  const haze = new THREE.Color(0x9fc4c6);
  const forest = new THREE.Color(0x4d7c66);
  const stone = new THREE.Color(0x7889a6);
  const shade = new THREE.Color(0x5d6a8c);
  const snow = new THREE.Color(0xf4f7fc);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const h = py / height + 0.5;
    const a = Math.atan2(pz, px);
    const ridge = 1 - Math.abs(Math.sin(a * 5 + Math.sin(h * 7) * 0.9));
    const gully = 1 - Math.abs(Math.sin(a * 13 + h * 11));
    const bump = 0.78 + 0.34 * ridge + 0.12 * gully + 0.06 * Math.sin(a * 31 + h * 29);
    p.setXYZ(i, px * bump, py + Math.sin(a * 9) * Math.sin(h * Math.PI) * height * 0.03, pz * bump);
    c.copy(forest).lerp(stone, THREE.MathUtils.smoothstep(h, 0.25, 0.6));
    c.lerp(shade, (1 - ridge) * 0.55);
    c.lerp(snow, THREE.MathUtils.smoothstep(h + gully * 0.16 - ridge * 0.05, snowLine, snowLine + 0.06));
    c.lerp(haze, 1 - THREE.MathUtils.smoothstep(h, 0, 0.4));
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, toon(0xffffff, { vertexColors: true }));
  m.position.set(x, height / 2 - 1, z);
  return m;
}

function petals() {
  const s = new THREE.Shape();
  s.moveTo(1, 0);
  for (let i = 1; i <= 5; i++) {
    const mid = ((i - 0.5) / 5) * Math.PI * 2, end = (i / 5) * Math.PI * 2;
    s.quadraticCurveTo(Math.cos(mid) * 1.7, Math.sin(mid) * 1.7, Math.cos(end) * 0.5, Math.sin(end) * 0.5);
  }
  return new THREE.ShapeGeometry(s, 5);
}

/* ---------- 1. A mountain meadow with a walking tortoise village and windmill ---------- */
function meadow() {
  const group = new THREE.Group();
  const b = builder();

  const hills = [[-26, -48, 22, 12, 5], [16, -52, 27, 14, 8], [30, -34, 14, 9, 3.5], [-6, -30, 15, 7, 2.2]];
  for (const [x, z, rx, rz, h] of hills) {
    islet(b, x, z, rx, rz, h);
    for (let i = 0; i < 90; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 0.92;
      const size = between(0.35, 0.65);
      const fx = x + Math.cos(a) * r * rx, fy = h * Math.sqrt(1 - r * r) + 0.45, fz = z + Math.sin(a) * r * rz;
      b.add(petals().scale(size, size, 1), flowers[i % 4], fx, fy, fz, -0.45, 0, between(0, 1.2));
      b.add(new THREE.CircleGeometry(size * 0.28, 8), M.butter, fx, fy + 0.03, fz + 0.06, -0.45);
    }
  }

  for (const [x, z, w] of [[-22, -42, 4], [-16, -46, 3.2], [-30, -45, 3.4]]) {
    house(b, x, 3.8, z, w, w * 0.9, M.plaster, w > 3.3 ? M.roofRed : M.roofBlue, 0.3);
  }

  const land = b.build();
  group.add(land);

  const { tower, sails } = windmill(); // see castles.js
  tower.position.set(-9, 0, -40);
  group.add(tower);

  // ---- tap the windmill to spin it, or the grass to make flowers bloom ----
  let angle = 0, gust = 0, last = performance.now();
  const newFlower = flowerKit(); // see blooms.js
  const blooms = [];
  const bloom = (at) => {
    const patch = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const flower = newFlower(blooms.length + i, blooms.length + (i % 2));
      const a = i * 2.4, r = Math.sqrt(i) * 0.85;
      flower.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.35 + 0.5, 0.4 + i * 0.02);
      flower.rotation.set(-0.25, 0, i);
      flower.userData = { size: 1.05 - i * 0.05, delay: i * 0.06 };
      flower.scale.setScalar(0.001);
      patch.add(flower);
    }
    patch.position.copy(at);
    patch.userData.born = performance.now() / 1000;
    group.add(patch);
    blooms.push(patch);
    if (blooms.length > 30) group.remove(blooms.shift());
  };
  const reach = new THREE.Sphere();
  const turf = new Set([M.grass, M.butter, ...flowers]);
  // What is under the pointer? Returns the action to run, or nothing.
  const find = (raycaster) => {
    sails.getWorldPosition(reach.center);
    reach.radius = 7 * tower.scale.x;
    if (raycaster.ray.intersectsSphere(reach)) return () => { gust = Math.min(gust + 5, 11); };
    const [hit] = raycaster.intersectObject(land, true);
    if (hit && turf.has(hit.object.material)) return () => bloom(group.worldToLocal(hit.point.clone()));
    return null;
  };
  // Keeps the windmill out from behind the About card on narrower windows.
  const layout = (toX, edge) => {
    const x = THREE.MathUtils.clamp(toX(edge + 100, -40), -9, 8);
    const moved = x > -6;
    const d = ((x - 16) / 27) ** 2 + (12 / 14) ** 2;
    tower.position.set(x, moved && d < 1 ? 8 * Math.sqrt(1 - d) + 1 : 0, -40);
    tower.scale.setScalar(moved ? 0.74 : 1);
  };

  group.add(mountain(-16, -170, 66, 70, 0.66), mountain(34, -150, 44, 36, 0.9), mountain(-70, -140, 40, 30, 0.95));

  // our walking home: a giant clockwork tortoise carrying a village (see castles.js)
  const { home: tortoise, legs } = walkingHome();
  tortoise.position.set(17, 15, -48);
  group.add(tortoise);

  const smoke = smokeTexture();
  const puffs = Array.from({ length: 22 }, () => {
    const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: smoke, depthWrite: false }));
    group.add(p);
    return p;
  });

  return {
    group,
    find,
    layout,
    update(t, near = 1) {
      const now = performance.now() / 1000;
      const dt = Math.min(0.1, now - last / 1000);
      last = now * 1000;
      gust *= Math.exp(-dt * 0.6);
      angle += dt * ((matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.45) + gust);
      sails.rotation.z = angle;
      for (const patch of blooms) {
        const age = now - patch.userData.born;
        patch.children.forEach((flower) => {
          const k = THREE.MathUtils.clamp((age - flower.userData.delay) * 2.6, 0, 1);
          const pop = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; // slight overshoot
          flower.scale.setScalar(Math.max(0.001, flower.userData.size * pop));
        });
      }
      tortoise.position.y = 12.7 + Math.sin(t * 0.9) * 0.2;
      tortoise.rotation.z = Math.sin(t * 0.45) * 0.006;
      legs.forEach((leg, i) => { leg.rotation.z = Math.sin(t * 0.6 + (i % 3 ? Math.PI : 0)) * 0.05; });
      puffs.forEach((p, i) => {
        const life = (t * 0.12 + i / puffs.length) % 1;
        p.position.set((i % 2 ? 19.6 : 14.6) + life * 7, (i % 2 ? 27.5 : 25) + life * 9, -49.6);
        p.scale.setScalar(1.2 + life * 4.2);
        p.material.opacity = Math.sin(life * Math.PI) * 0.85 * near;
        p.material.rotation = i + life * 1.5;
      });
    },
  };
}

/* ---------- 2. Floating islands with old ruins, waterfalls and an airship ---------- */
function skyIslands() {
  const group = new THREE.Group();

  // Soft streaks that wrap top to bottom without a seam, tiled down the length of each fall.
  const TILE = 9;
  const fall = canvasTexture(64, 256, (g) => {
    for (let i = 0; i < 150; i++) {
      const x = 32 + (rand() + rand() - 1) * 26, y = between(0, 256), h = between(40, 110), w = between(1.2, 3.2);
      const peak = between(0.2, 0.6);
      for (const shift of [-256, 0, 256]) { // drawn again a tile away, so the wrap is invisible
        const streak = g.createLinearGradient(0, y + shift, 0, y + shift + h);
        streak.addColorStop(0, 'rgba(240,250,255,0)');
        streak.addColorStop(0.5, `rgba(240,250,255,${peak})`);
        streak.addColorStop(1, 'rgba(240,250,255,0)');
        g.fillStyle = streak;
        g.globalAlpha = 0.3;
        g.fillRect(x - w * 1.3, y + shift, w * 3.6, h); // soft halo
        g.globalAlpha = 1;
        g.fillRect(x, y + shift, w, h);
      }
    }
  });
  fall.wrapT = THREE.RepeatWrapping;
  const fallBack = fall.clone(); // a slower second layer gives the fall some depth
  fallBack.needsUpdate = true;
  const waterFront = new THREE.MeshBasicMaterial({ map: fall, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexColors: true });
  const waterBack = new THREE.MeshBasicMaterial({ map: fallBack, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide, vertexColors: true });

  // A fall that fades in at the lip, thins out into spray at the bottom and has soft sides.
  function makeFall(width, drop) {
    const flow = new THREE.Group();
    [[waterFront, 1, 0], [waterBack, 1.6, -0.05]].forEach(([material, stretch, z]) => {
      const g = new THREE.PlaneGeometry(width * stretch, drop, 8, 28);
      const p = g.attributes.position, uv = g.attributes.uv;
      const colors = new Float32Array(p.count * 4);
      for (let i = 0; i < p.count; i++) {
        const along = 1 - (p.getY(i) / drop + 0.5); // 0 at the lip, 1 at the bottom
        const across = Math.abs(p.getX(i)) / (width * stretch / 2);
        const alpha = THREE.MathUtils.smoothstep(along, 0, 0.1) * (1 - THREE.MathUtils.smoothstep(along, 0.72, 1)) * (1 - THREE.MathUtils.smoothstep(across, 0.45, 1));
        p.setX(i, p.getX(i) * (1 + along * 0.35)); // spreads a little as it falls
        colors.set([1, 1, 1, alpha], i * 4);
        uv.setY(i, uv.getY(i) * (drop / TILE));
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 4));
      const mesh = new THREE.Mesh(g, material);
      mesh.position.z = z;
      flow.add(mesh);
    });
    return flow;
  }

  function island(x, y, z, r, extra) {
    const b = builder();
    islandBase(b, r);
    extra?.(b, r);
    const g = outline(b.build());
    const stream = makeFall(r * 0.22, r * 1.8);
    stream.position.set(r * 0.35, -r * 0.9, r * 0.98);
    g.add(stream);
    g.position.set(x, y, z);
    g.userData.y = y;
    group.add(g);
    return g;
  }

  const islands = [
    island(13, 18, -55, 13, skyGarden),
    island(-20, 14, -45, 6, watchTower),
    island(-17, 33, -80, 5, ruinArch),
    island(31, 12, -42, 3.4, (b) => littleTree(b, 0, 0.4, 0, 1.4)),
  ];

  // two thinner falls spilling from the great island
  for (const [x, width, drop] of [[-7.4, 1.5, 17], [10.4, 0.9, 11]]) {
    const stream = makeFall(width, drop);
    stream.position.set(x, -drop / 2, Math.sqrt(13 * 13 - x * x) * 1.08);
    islands[0].add(stream);
  }

  // a sea of clouds under the islands
  const mist = canvasTexture(256, 128, (g) => {
    for (let i = 0; i < 60; i++) {
      const x = between(50, 206), y = between(55, 95), r = between(14, 34);
      const puff = g.createRadialGradient(x, y - r * 0.3, 0, x, y, r);
      puff.addColorStop(0, 'rgba(255,255,255,0.9)');
      puff.addColorStop(1, 'rgba(205,228,250,0)');
      g.fillStyle = puff;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const mists = [];
  for (let i = 0; i < 22; i++) {
    const cloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: mist, depthWrite: false, fog: false }));
    const w = between(22, 46);
    cloud.scale.set(w, w * 0.5, 1);
    cloud.position.set(-55 + i * 5.2, between(0, 7), between(-95, -62));
    group.add(cloud);
    mists.push(cloud.material);
  }

  const { boat: glider, update: fly } = skyBoat(); // see craft.js
  const plane = new THREE.Group(); // the glider turned to face the card, so loops and banking mirror
  glider.rotation.y = Math.PI;
  plane.add(glider);
  group.add(plane);

  // ---- tap the plane and it loops the loop, leaving a trail of sparks ----
  let homeX = -9, sway = 8, loop = -1, last = performance.now();
  const body = new THREE.Sphere();
  const sparks = Array.from({ length: 30 }, () => {
    const spark = new THREE.Sprite(halo.clone());
    spark.material.color.set(0xffe6a8);
    spark.material.fog = false;
    spark.material.blending = THREE.AdditiveBlending;
    spark.visible = false;
    spark.userData = { age: 9 };
    group.add(spark);
    return spark;
  });
  let nextSpark = 0, sparkClock = 0;
  const find = (raycaster) => {
    plane.getWorldPosition(body.center);
    body.radius = 6.5;
    return raycaster.ray.intersectsSphere(body) ? () => { if (loop < 0) loop = 0; } : null;
  };
  // keeps the plane in the open sky beside the card
  const layout = (toX, edge) => {
    const left = toX(edge + 24, -10), right = toX(innerWidth - 24, -10);
    homeX = (left + right) / 2;
    sway = THREE.MathUtils.clamp((right - left) / 2 - 6, 0, 8);
  };

  return {
    group,
    find,
    layout,
    update(t, near = 1) {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      mists.forEach((m) => { m.opacity = near; });
      islands.forEach((g, i) => { g.position.y = g.userData.y + Math.sin(t * 0.4 + i * 1.7) * 0.4; });
      fall.offset.y = (t * 0.4) % 1;
      fallBack.offset.y = (t * 0.26 + 0.37) % 1;
      let turn = 0, lift = 0, ahead = 0;
      if (loop >= 0) {
        loop += dt / 1.7;
        const k = Math.min(loop, 1);
        const a = (k * k * (3 - 2 * k)) * Math.PI * 2; // eases in and out of the turn
        turn = a;
        ahead = -Math.sin(a) * 5;
        lift = (1 - Math.cos(a)) * 5;
        if (loop >= 1) loop = -1;
      }
      plane.position.set(homeX + Math.sin(t * 0.12) * sway + ahead, 16 + Math.sin(t * 0.6) * 1.2 + lift, -10);
      plane.scale.setScalar(1.5);
      plane.rotation.set(0.4 + Math.sin(t * 0.5) * 0.1, 0.25, -(0.1 + Math.sin(t * 0.6) * 0.05) - turn);
      fly(t + (loop >= 0 ? t * 0.8 : 0));
      sparkClock += dt;
      if (loop >= 0 && sparkClock > 0.03) {
        sparkClock = 0;
        const spark = sparks[nextSpark++ % sparks.length];
        spark.position.copy(plane.position);
        spark.userData.age = 0;
        spark.visible = true;
      }
      for (const spark of sparks) {
        if (!spark.visible) continue;
        spark.userData.age += dt;
        const life = spark.userData.age / 1.1;
        spark.visible = life < 1;
        spark.scale.setScalar(2.6 * (1 - life * 0.6));
        spark.material.opacity = 0.9 * (1 - life) * near;
      }
    },
  };
}

// Sky, water and cloud colors: the sunset ride, then each world in stop order.
export const SUNSET = { low: 0xf3a57c, mid: 0xa2759c, high: 0x33529a, water: 0x4a4672, cloud: 0xfff0e8 };

export const WORLDS = [
  { build: meadow,     low: 0xdcefe2, mid: 0x80c3cd, high: 0x2c7f9f, water: 0x2f7f8c, cloud: 0xdfeef0 },
  { build: lanternTown, low: 0x8a6aa0, mid: 0x3b3d78, high: 0x141a44, water: 0x222a58, cloud: 0x8f86c4 },
  { build: skyIslands, low: 0xe8f5f4, mid: 0x8cc8ee, high: 0x2f74c4, water: 0x4884b8, cloud: 0xf4faff },
  { build: reef,       low: 0x2fa3a6, mid: 0x1b7f99, high: 0x0c466b, water: 0x15707c, cloud: 0x7fd0d0, underwater: true },
];
