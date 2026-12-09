import './fonts.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- Materials ---------- */

// Four hard-ish light bands give a hand-painted, cel-shaded look.
const bands = new THREE.DataTexture(new Uint8Array([90, 150, 215, 255]), 4, 1, THREE.RedFormat);
bands.needsUpdate = true;

// A smooth ramp for surfaces that should curve gently instead of banding.
export const silk = new THREE.DataTexture(new Uint8Array([84, 100, 122, 148, 176, 202, 224, 240, 250, 255]), 10, 1, THREE.RedFormat);
silk.magFilter = silk.minFilter = THREE.LinearFilter;
silk.needsUpdate = true;

// Reptile skin: rounded scales of uneven size with darker creases between them. It is worked out
// from each point's position, so it never stretches or seams. Fainter around the face (x < -13).
function pebbled(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', `
      vec3 jitter3(vec3 p) {
        return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
      }
      void main() {`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 q = vPaint * 2.1;
        vec3 cell = floor(q);
        float near = 9.0, next = 9.0, tone = 0.0, lift = 0.0;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
          vec3 c = cell + vec3(i, j, k);
          vec3 away = c + jitter3(c) - q;
          float d = length(away);
          if (d < near) { next = near; near = d; tone = jitter3(c + 7.0).x; lift = -away.y; }
          else if (d < next) { next = d; }
        }
        float strength = mix(0.4, 1.0, smoothstep(-14.0, -11.5, vPaint.x));
        float crease = 1.0 - smoothstep(0.02, 0.17, next - near);
        vec3 scale = diffuseColor.rgb * (0.84 + 0.32 * tone) * (1.0 + 0.3 * clamp(lift, -0.5, 0.5));
        scale = mix(scale, diffuseColor.rgb * vec3(0.52, 0.5, 0.5), crease);
        diffuseColor.rgb = mix(diffuseColor.rgb, scale, strength);
      }`);
}

// Soft gradient from a shaded foot (height `low`) to a lit top (height `high`), with a sheen of sky.
export function glaze(material, low, high, sheen = 1, scaly = false) {
  material.gradientMap = silk;
  material.onBeforeCompile = (shader) => {
    brushed(shader);
    if (scaly) pebbled(shader);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float up = clamp((vPaint.y - (${low.toFixed(2)})) / ${(high - low).toFixed(2)}, 0.0, 1.0);
      outgoingLight *= mix(vec3(0.6, 0.54, 0.74), vec3(1.14, 1.09, 1.0), smoothstep(0.0, 1.0, up));
      outgoingLight += vec3(0.13, 0.1, 0.13) * ${sheen.toFixed(2)} * exp(-pow((up - 0.74) * 6.0, 2.0));
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `glaze ${low} ${high} ${sheen} ${scaly}`;
}

// Adds uneven brush strokes and a warm rim of sunset light to a material.
function brushed(shader) {
  shader.vertexShader = 'varying vec3 vPaint;\n' + shader.vertexShader
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPaint = position;');
  shader.fragmentShader = `
    varying vec3 vPaint;
    float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float noise3(vec3 p) {
      vec3 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
  ` + shader.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      float stroke = noise3(vPaint * vec3(1.1, 2.6, 1.1));
      float dab = noise3(vPaint * 6.0);
      diffuseColor.rgb *= 0.8 + 0.3 * stroke + 0.1 * dab;
      diffuseColor.rgb *= mix(vec3(0.96, 0.97, 1.07), vec3(1.06, 1.01, 0.92), noise3(vPaint * 0.45));`)
    .replace('#include <opaque_fragment>', `
      float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
      outgoingLight += vec3(1.0, 0.62, 0.48) * rim * 0.22;
      #include <opaque_fragment>`);
}

export const toon = (color, extra) => {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: bands, ...extra });
  m.onBeforeCompile = brushed;
  return m;
};

// "painted" materials fade darker toward the bottom, like a brushed gradient.
export const painted = (color) => {
  const m = toon(color, { vertexColors: true });
  m.userData.painted = true;
  return m;
};

const M = {
  body: painted(0x3a9189),
  cream: painted(0xf6e6c4),
  roof: painted(0xb0503f),
  wood: toon(0x7a4a3c),
  brass: toon(0xe0ac52, { emissive: 0x3a2408 }),
  iron: toon(0x3d3450),
  dark: toon(0x241d33),
  steel: toon(0x9a93ad),
  lamp: new THREE.MeshBasicMaterial({ color: 0xfff0c0 }),
  tail: new THREE.MeshBasicMaterial({ color: 0xff5a45 }),
};

glaze(M.body, 1.35, 2.85);
glaze(M.cream, 2.7, 4.35, 0.6);
glaze(M.roof, 4.35, 5.25, 1.6);
glaze(M.wood, 1.2, 4.5, 0.5);

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Lit windows: warm interior, hanging strap, seat back and sometimes a passenger.
function windowMaterial(passenger) {
  return new THREE.MeshBasicMaterial({
    map: canvasTexture(128, 160, (g) => {
      const light = g.createLinearGradient(0, 0, 0, 160);
      light.addColorStop(0, '#fff2c4');
      light.addColorStop(0.6, '#f6bd70');
      light.addColorStop(1, '#b9704e');
      g.fillStyle = light;
      g.fillRect(0, 0, 128, 160);
      g.strokeStyle = '#8c5a45'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(96, 0); g.lineTo(96, 34); g.stroke();
      g.beginPath(); g.arc(96, 44, 10, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#8f4f45';
      g.fillRect(0, 128, 128, 32);
      if (passenger) {
        g.fillStyle = '#4d3350';
        const x = passenger === 1 ? 46 : 78;
        g.beginPath(); g.arc(x, 88, 19, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(x, 150, 34, 44, 0, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.22)'; // reflection on the glass
      g.beginPath(); g.moveTo(10, 0); g.lineTo(44, 0); g.lineTo(0, 84); g.lineTo(0, 22); g.fill();
    }),
  });
}
const glass = [windowMaterial(0), windowMaterial(1), windowMaterial(0), windowMaterial(2)];

const destination = new THREE.MeshBasicMaterial({
  map: canvasTexture(256, 64, (g) => {
    g.fillStyle = '#241d33'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#ffe2a3'; g.font = '700 30px Nunito, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('EVENING LINE', 128, 34, 236);
  }),
});

export const halo = new THREE.SpriteMaterial({
  map: canvasTexture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,226,160,0.8)');
    r.addColorStop(1, 'rgba(255,190,110,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  }),
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});

/* ---------- Geometry helpers ---------- */

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const soft = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
export const rod = (radius, length, sides = 10) => new THREE.CylinderGeometry(radius, radius, length, sides);

// Collects parts and merges them per material, so detail stays cheap to draw.
export function builder() {
  const buckets = new Map();
  return {
    add(geometry, material, x, y, z, rx = 0, ry = 0, rz = 0) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      if (material.userData.painted) {
        g.computeBoundingBox();
        const { min, max } = g.boundingBox;
        const p = g.attributes.position;
        const colors = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) {
          const h = (p.getY(i) - min.y) / (max.y - min.y || 1);
          const d = material.userData.depth ?? 1;
          colors.set([1 - 0.3 * d * (1 - h), 1 - 0.34 * d * (1 - h), 1 - 0.24 * d * (1 - h)], i * 3);
        }
        g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      }
      g.applyMatrix4(new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new THREE.Vector3(1, 1, 1),
      ));
      if (!buckets.has(material)) buckets.set(material, []);
      buckets.get(material).push(g);
    },
    build() {
      const group = new THREE.Group();
      for (const [material, parts] of buckets) {
        const mesh = new THREE.Mesh(mergeGeometries(parts), material);
        mesh.castShadow = mesh.receiveShadow = !material.isMeshBasicMaterial;
        group.add(mesh);
      }
      return group;
    },
  };
}

function roofGeometry(halfWidth, height, length) {
  const shape = new THREE.Shape();
  shape.moveTo(-halfWidth, 0);
  shape.bezierCurveTo(-halfWidth, height * 1.3, halfWidth, height * 1.3, halfWidth, 0);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: length, curveSegments: 24,
    bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.18, bevelSegments: 3,
  });
  g.translate(0, 0, -length / 2);
  return g;
}

/* ---------- Wheels ---------- */

export const WHEEL_RADIUS = 0.55;

function wheelset() {
  const b = builder();
  const flat = [0, 0, Math.PI / 2];
  b.add(rod(0.09, 2), M.iron, 0, 0, 0, ...flat);
  for (const s of [-1, 1]) {
    b.add(rod(WHEEL_RADIUS, 0.16, 24), M.dark, s * 0.9, 0, 0, ...flat);
    b.add(new THREE.TorusGeometry(WHEEL_RADIUS - 0.07, 0.04, 6, 24), M.steel, s * 0.99, 0, 0, 0, Math.PI / 2, 0);
    for (let i = 0; i < 3; i++) b.add(box(0.05, 0.9, 0.08), M.steel, s * 0.99, 0, 0, (i * Math.PI) / 3);
    b.add(rod(0.14, 0.12), M.brass, s * 1.03, 0, 0, ...flat);
  }
  return b.build();
}

// A shallow brass arch over a window or wheel, standing in the YZ plane.
const arch = (radius, tube, squash = 1) => new THREE.TorusGeometry(radius, tube, 6, 22, Math.PI).scale(1, squash, 1).rotateY(Math.PI / 2);

/* ---------- One car, front facing +Z ---------- */

export const EXTRA = 1.26; // one more window bay per car
const END = EXTRA / 2;

// Trim pieces get softly rounded edges, so they catch the light instead of reading as hard blocks.
const bevel = (w, h, d) => soft(w, h, d, Math.min(w, h, d) * 0.4);

function makeCar(isFront) {
  const b = builder();

  // Underframe and body shell
  b.add(bevel(2.7, 0.3, 10.6 + EXTRA), M.iron, 0, 1.27, 0);
  b.add(bevel(1.8, 0.45, 2.4), M.dark, 0, 0.95, 0);
  b.add(new RoundedBoxGeometry(3.2, 1.45, 11 + EXTRA, 8, 0.56), M.body, 0, 2.1, 0);
  b.add(new RoundedBoxGeometry(3.08, 1.65, 10.86 + EXTRA, 8, 0.46), M.cream, 0, 3.5, 0);
  b.add(bevel(3.27, 0.13, 11.04 + EXTRA), M.brass, 0, 2.82, 0);
  b.add(bevel(3.24, 0.07, 11.02 + EXTRA), M.brass, 0, 1.55, 0);

  // Roof, eaves and vents
  b.add(soft(3.4, 0.2, 11.2 + EXTRA, 0.08), M.wood, 0, 4.36, 0);
  b.add(roofGeometry(1.52, 0.78, 10.6 + EXTRA), M.roof, 0, 4.42, 0);
  b.add(bevel(0.7, 0.1, 9 + EXTRA), M.wood, 0, 5.2, 0);
  for (let i = 0; i < 14; i++) b.add(new THREE.SphereGeometry(0.06, 6, 4), M.brass, 0, 5.3, -4.4 - END / 2 + i * ((8.8 + EXTRA) / 13));
  for (const z of [-1, 1]) {
    b.add(new THREE.SphereGeometry(0.17, 10, 8), M.brass, 0, 5.32, z * (4.85 + END)); // finial
    b.add(new THREE.ConeGeometry(0.07, 0.3, 8), M.brass, 0, 5.55, z * (4.85 + END));
  }
  b.add(rod(0.17, 0.7, 12), M.iron, 0.55, 5.5, -2, 0, 0, 0.12); // a little stove chimney
  b.add(new THREE.ConeGeometry(0.28, 0.2, 12), M.dark, 0.55, 5.95, -2);
  b.add(new THREE.TorusGeometry(0.17, 0.03, 6, 14), M.brass, 0.55, 5.16, -2, Math.PI / 2);
  for (const z of [-3.6, 0, 3.6]) {
    b.add(soft(0.9, 0.28, 0.9, 0.1), M.iron, 0, 5.36, z);
    b.add(soft(1.05, 0.09, 1.05, 0.04), M.steel, 0, 5.53, z);
  }

  for (const s of [-1, 1]) {
    const face = (s * Math.PI) / 2;

    // Windows with frames, bars and sills
    for (let i = 0; i < 7; i++) {
      const z = -3.78 + i * 1.26;
      b.add(soft(0.12, 1.28, 1.08, 0.05), M.wood, s * 1.54, 3.52, z);
      b.add(new THREE.PlaneGeometry(0.9, 1.1), glass[(i + (s > 0 ? 1 : 0)) % 4], s * 1.61, 3.52, z, 0, face);
      b.add(bevel(0.05, 0.06, 0.92), M.wood, s * 1.63, 3.78, z);
      b.add(bevel(0.05, 0.26, 0.05), M.wood, s * 1.63, 3.94, z);
      b.add(bevel(0.2, 0.09, 1.2), M.brass, s * 1.57, 2.92, z);
      b.add(bevel(0.04, 0.9, 0.07), M.brass, s * 1.615, 2.15, z + 0.63); // panel seam
      b.add(arch(0.5, 0.04, 0.34), M.brass, s * 1.65, 4.05, z); // crown over each window
      b.add(new THREE.SphereGeometry(0.05, 8, 6), M.brass, s * 1.67, 4.24, z); // keystone
      b.add(bevel(0.06, 0.05, 0.62), M.dark, s * 1.64, 2.36, z); // louvre slats under the sill
      b.add(bevel(0.06, 0.05, 0.62), M.dark, s * 1.64, 2.26, z);
      b.add(bevel(0.06, 0.05, 0.62), M.dark, s * 1.64, 2.16, z);
    }

    // Rivets along the brass bands, a gutter under the eaves and a number plate
    for (let i = 0; i < 30; i++) {
      const z = -5.2 - END / 2 + i * ((10.4 + EXTRA) / 29);
      b.add(new THREE.SphereGeometry(0.035, 6, 4), M.brass, s * 1.65, 2.82, z);
      b.add(new THREE.SphereGeometry(0.03, 6, 4), M.brass, s * 1.64, 1.55, z);
    }
    b.add(rod(0.05, 11 + EXTRA), M.brass, s * 1.62, 4.3, 0, Math.PI / 2);
    b.add(new THREE.TorusGeometry(0.3, 0.045, 8, 24).scale(1.25, 1, 1), M.brass, s * 1.65, 2.1, 0, 0, face);
    b.add(new THREE.CircleGeometry(0.27, 24).scale(1.25, 1, 1), M.cream, s * 1.64, 2.1, 0, 0, face);
    b.add(new THREE.TorusGeometry(0.1, 0.025, 6, 16), M.roof, s * 1.66, 2.1, 0, 0, face);

    // Doors at both ends, with handrails and steps
    for (const z of [-4.55 - END, 4.55 + END]) {
      b.add(soft(0.12, 2.75, 1.12, 0.05), M.wood, s * 1.56, 2.8, z);
      b.add(bevel(0.08, 2.55, 0.92), M.body, s * 1.61, 2.74, z);
      b.add(new THREE.PlaneGeometry(0.66, 0.95), glass[0], s * 1.66, 3.45, z, 0, face);
      b.add(bevel(0.08, 0.1, 0.24), M.brass, s * 1.68, 2.5, z - 0.25);
      b.add(arch(0.4, 0.04, 0.4), M.brass, s * 1.69, 3.92, z); // crown over the door window
      for (const dz of [-0.68, 0.68]) b.add(rod(0.04, 1.7), M.brass, s * 1.7, 2.65, z + dz);
      b.add(bevel(0.5, 0.09, 1.1), M.iron, s * 1.62, 1.12, z);
    }

    // Round lamps beside the doors
    for (const z of [-5.2 - END, 5.2 + END]) {
      b.add(new THREE.SphereGeometry(0.1, 10, 8), M.lamp, s * 1.6, 4.1, z);
    }
  }

  // Both ends: windows and bumpers
  for (const end of [-1, 1]) {
    const turn = end > 0 ? 0 : Math.PI;
    for (const x of [-0.92, 0, 0.92]) {
      b.add(soft(0.82, 1.18, 0.1, 0.04), M.wood, x, 3.54, end * (5.43 + END));
      b.add(new THREE.PlaneGeometry(0.66, 1), glass[0], x, 3.54, end * (5.49 + END), 0, turn);
    }
    b.add(bevel(2.9, 0.28, 0.25), M.iron, 0, 1.3, end * (5.45 + END));
  }

  const nose = isFront ? 1 : -1; // the outward-facing end of this car
  b.add(new THREE.PlaneGeometry(1.7, 0.42), destination, 0, 4.58, nose * (5.52 + END), 0, nose > 0 ? 0 : Math.PI);
  b.add(soft(1.85, 0.55, 0.18, 0.06), M.wood, 0, 4.58, nose * (5.41 + END));
  for (const x of [-1.05, 1.05]) {
    b.add(rod(0.13, 0.35), M.steel, x, 1.3, nose * (5.7 + END), Math.PI / 2);
    b.add(rod(0.26, 0.08, 16), M.iron, x, 1.3, nose * (5.9 + END), Math.PI / 2);
    b.add(new THREE.SphereGeometry(0.15, 12, 8), isFront ? M.lamp : M.tail, x, 2.05, nose * (5.5 + END));
    b.add(new THREE.TorusGeometry(0.17, 0.045, 8, 16), M.brass, x, 2.05, nose * (5.53 + END));
  }

  // Accordion walkway between the two cars
  for (let i = 0; i < 4; i++) {
    const size = i % 2 ? 1.5 : 1.75;
    b.add(bevel(size, size + 0.9, 0.09), M.dark, 0, 2.75, -nose * (5.52 + END + i * 0.08));
  }

  // Arched fenders over every wheel, and the gear slung under the floor
  for (const z of [-4.45 - END, -2.75 - END, 2.75 + END, 4.45 + END]) {
    for (const s of [-1, 1]) {
      b.add(arch(0.78, 0.06, 0.78), M.brass, s * 1.62, 0.76, z);
      b.add(arch(0.7, 0.03, 0.8), M.body, s * 1.64, 0.78, z);
    }
  }
  b.add(rod(0.3, 2.6, 14), M.steel, 0.6, 1.0, 0, Math.PI / 2); // air tank
  b.add(rod(0.31, 0.1, 14), M.brass, 0.6, 1.0, 1.35, Math.PI / 2);
  b.add(rod(0.31, 0.1, 14), M.brass, 0.6, 1.0, -1.35, Math.PI / 2);
  b.add(bevel(0.9, 0.35, 1.2), M.dark, -0.7, 0.98, 0.3); // battery box
  b.add(bevel(0.9, 0.06, 1.25), M.brass, -0.7, 1.17, 0.3);
  for (const x of [-0.25, 0.1]) b.add(rod(0.045, 7.6 + EXTRA, 8), M.iron, x, 0.88, 0, Math.PI / 2); // brake pipes
  b.add(rod(0.03, 2.4, 6), M.steel, -0.2, 0.7, 2.4, 0.2); // brake rods
  b.add(rod(0.03, 2.4, 6), M.steel, -0.2, 0.7, -2.4, -0.2);

  // Wheel trucks
  for (const z of [-3.6 - END, 3.6 + END]) {
    for (const s of [-1, 1]) {
      b.add(soft(0.16, 0.3, 2.7, 0.07), M.iron, s * 1.18, 0.82, z);
      for (const dz of [-0.28, 0, 0.28]) {
        b.add(new THREE.TorusGeometry(0.11, 0.035, 6, 12), M.steel, s * 1.28, 0.98, z + dz * 0.45, Math.PI / 2);
      }
      for (const dz of [-0.85, 0.85]) b.add(bevel(0.12, 0.3, 0.34), M.brass, s * 1.24, 0.76, z + dz);
    }
    b.add(bevel(2.2, 0.25, 0.7), M.dark, 0, 1.05, z);
  }

  const car = b.build();

  car.userData.axles = [-4.45 - END, -2.75 - END, 2.75 + END, 4.45 + END].map((z) => {
    const axle = wheelset();
    axle.position.set(0, 0.21 + WHEEL_RADIUS, z);
    car.add(axle);
    return axle;
  });

  if (isFront) {
    for (const x of [-1.05, 1.05]) {
      const glow = new THREE.Sprite(halo);
      glow.position.set(x, 2.05, 5.75 + END);
      glow.scale.setScalar(1.9);
      car.add(glow);
    }
  }
  return car;
}

export const makeTrain = () => [makeCar(true), makeCar(false)];
