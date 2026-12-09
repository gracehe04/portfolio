// Cloud paintings generated in code: lit, billowing tops and flat shaded bases.
import * as THREE from 'three';

let seed = 91;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx *= fx * (3 - 2 * fx);
  fy *= fy * (3 - 2 * fy);
  const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * fx;
  const bottom = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * fx;
  return top + (bottom - top) * fy;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3) * 0.17;

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const SHADOW = [176, 146, 188];
const BODY = [244, 186, 180];
const LIT = [255, 215, 184];
const BRIGHT = [255, 248, 232];

export function cloudTexture() {
  const W = 512, H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  const image = g.createImageData(W, H);

  // overlapping round billows, taller toward the middle
  const lobes = Array.from({ length: 40 }, () => {
    const x = 95 + rand() * 322;
    const bulge = Math.sin(((x - 95) / 322) * Math.PI);
    return { x, y: 180 - rand() * 105 * bulge, r: 20 + rand() * 40 * bulge };
  });
  for (const big of [...lobes]) { // cauliflower puffs around each billow
    for (let k = 0; k < 6; k++) {
      const a = Math.PI * (0.95 + rand() * 1.15); // mostly over the top and sides
      lobes.push({ x: big.x + Math.cos(a) * big.r * 0.85, y: big.y + Math.sin(a) * big.r * 0.85, r: big.r * (0.3 + rand() * 0.32) });
    }
  }
  const offset = rand() * 100;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = x + (fbm(x / 34 + offset, y / 34) - 0.5) * 20;
      const py = y + (fbm(x / 34, y / 34 + offset) - 0.5) * 20;
      let edge = -99, nx = 0, ny = 0, nz = 0, total = 0;
      for (const lobe of lobes) {
        const dx = px - lobe.x, dy = py - lobe.y;
        if (Math.abs(dx) > lobe.r + 12 || Math.abs(dy) > lobe.r + 12) continue;
        const d = Math.hypot(dx, dy);
        edge = Math.max(edge, lobe.r - d);
        if (d < lobe.r) {
          const z = Math.sqrt(lobe.r * lobe.r - d * d);
          const weight = (z + lobe.y * 0.12) ** 7; // front billows win, softly
          nx += (dx / lobe.r) * weight;
          ny += (dy / lobe.r) * weight;
          nz += (z / lobe.r) * weight;
          total += weight;
        }
      }
      const base = 1 - smooth(172, 198, py);
      const fuzz = (fbm(x / 7, y / 7 + offset) - 0.5) * 7;
      const alpha = smooth(-7, 14, edge + fuzz) * base;
      if (alpha <= 0) continue;

      const light = total ? (-0.5 * nx - 0.72 * ny + 0.45 * nz) / total : 0;
      const brush = (fbm(x / 11 + offset, y / 6) - 0.5) * 0.32;
      const tone = light + brush * 0.5 + 0.2 - smooth(130, 195, py) * 0.4;
      let color = blend(SHADOW, BODY, smooth(-0.2, 0.22, tone));
      color = blend(color, LIT, smooth(0.3, 0.55, tone));
      color = blend(color, BRIGHT, smooth(0.68, 0.9, tone));
      image.data.set([...color, alpha * 245], (y * W + x) * 4);
    }
  }
  g.putImageData(image, 0, 0);

  g.fillStyle = 'rgba(150,112,152,0.16)'; // thin wisps under the base
  for (let k = 0; k < 24; k++) {
    g.beginPath();
    g.ellipse(80 + rand() * 352, 178 + rand() * 34, 18 + rand() * 60, 1.2 + rand() * 3.5, 0, 0, Math.PI * 2);
    g.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// A single soft puff, used for chimney smoke.
export function smokeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  const image = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const d = Math.hypot(x - 64, y - 64) + (fbm(x / 16, y / 16) - 0.5) * 40;
      const shade = smooth(30, 100, y + (fbm(x / 22 + 7, y / 22) - 0.5) * 40);
      image.data.set([...blend([253, 242, 236], [186, 170, 196], shade), (1 - smooth(34, 58, d)) * 235], (y * 128 + x) * 4);
    }
  }
  g.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
