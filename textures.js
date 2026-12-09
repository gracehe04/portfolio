// Hand-painted style surface textures, drawn in code. Mostly near-white so each
// material keeps its own color and the texture only adds detail.
import * as THREE from 'three';

let seed = 131;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (a, b) => a + rand() * (b - a);
const SIZE = 256;

function make(repeatX, repeatY, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d');
  g.fillStyle = '#f4f0ea';
  g.fillRect(0, 0, SIZE, SIZE);
  draw(g);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 4;
  return t;
}

// Soft blotches that wrap around the edges, so tiles join without seams.
function mottle(g, count, colors, min, max, squash = 1) {
  for (let i = 0; i < count; i++) {
    const x = rand() * SIZE, y = rand() * SIZE, r = between(min, max);
    g.fillStyle = colors[i % colors.length];
    for (const dx of [-SIZE, 0, SIZE]) {
      for (const dy of [-SIZE, 0, SIZE]) {
        g.beginPath();
        g.ellipse(x + dx, y + dy, r, r * squash, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
}

// Rounded cells, used for shell plates and skin scales.
function cells(g, across, seam, rings) {
  const step = SIZE / across;
  const points = [];
  for (let row = 0; row < across; row++) {
    for (let col = 0; col < across; col++) {
      points.push([(col + (row % 2) * 0.5 + between(-0.18, 0.18)) * step, (row + between(-0.18, 0.18)) * step]);
    }
  }
  const image = g.getImageData(0, 0, SIZE, SIZE);
  const wrap = (d) => d - Math.round(d / SIZE) * SIZE;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let first = 1e9, second = 1e9;
      for (const [px, py] of points) {
        const d = Math.hypot(wrap(x - px), wrap(y - py));
        if (d < first) { second = first; first = d; } else if (d < second) second = d;
      }
      const edge = Math.min(1, (second - first) / (step * 0.22));
      let shade = 1 - seam * (1 - edge) ** 1.5;
      shade *= 1 + 0.1 * (1 - first / step);                         // domed center
      if (rings) shade *= 1 - 0.07 * (Math.sin((second - first) * 0.55) > 0.6 ? 1 : 0); // growth rings
      const i = (y * SIZE + x) * 4;
      for (let c = 0; c < 3; c++) image.data[i + c] = Math.min(255, image.data[i + c] * shade);
    }
  }
  g.putImageData(image, 0, 0);
}

export const textures = {
  scutes: () => make(7, 2, (g) => { mottle(g, 90, ['#e6dcc866', '#ffffff55'], 8, 26); cells(g, 3, 0.42, true); }),
  scales: () => make(5, 3, (g) => { mottle(g, 160, ['#cfd8b877', '#ffffff66', '#b9c49a44'], 3, 16); cells(g, 9, 0.17, false); }),
  tiles: () => make(5, 3, (g) => {
    const w = SIZE / 8, h = SIZE / 8;
    for (let row = -1; row < 8; row++) {
      for (let col = -1; col <= 8; col++) {
        const x = col * w + (row % 2 ? w / 2 : 0), y = row * h;
        g.fillStyle = ['#ffffff', '#eae2dc', '#f7efe6', '#ddd2d2'][(row * 5 + col * 3 + 40) % 4];
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + w, y);
        g.lineTo(x + w, y + h * 0.65);
        g.quadraticCurveTo(x + w / 2, y + h * 1.4, x, y + h * 0.65);
        g.fill();
        g.strokeStyle = '#7a606866';
        g.lineWidth = 2.5;
        g.stroke();
      }
    }
  }),
  bricks: () => make(4, 2, (g) => {
    const h = SIZE / 8;
    for (let row = 0; row < 8; row++) {
      let x = -between(0, 30);
      while (x < SIZE) {
        const w = between(30, 58);
        g.fillStyle = ['#ffffff', '#ece4d6', '#f6eee0', '#dfd8cc'][Math.floor(rand() * 4)];
        g.strokeStyle = '#8f7f6c77';
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(x + 1, row * h + 1, w - 2, h - 2, 6);
        g.fill();
        g.stroke();
        x += w;
      }
    }
    mottle(g, 40, ['#8da86a33', '#7d9a5a22'], 4, 18, 0.7); // moss stains
  }),
  strata: () => make(3, 1, (g) => {
    for (let y = 0; y < SIZE; y += between(7, 18)) {
      g.strokeStyle = ['#8d6f6a55', '#ffffff66', '#b4938444'][Math.floor(rand() * 3)];
      g.lineWidth = between(2, 9);
      g.beginPath();
      for (let x = 0; x <= SIZE; x += 16) g.lineTo(x, y + Math.sin((x / SIZE) * Math.PI * 4 + y) * 5);
      g.stroke();
    }
    g.strokeStyle = '#6d535a66';
    g.lineWidth = 1.5;
    for (let i = 0; i < 70; i++) { // cracks
      let x = rand() * SIZE, y = rand() * SIZE;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 3; k++) g.lineTo((x += between(-6, 6)), (y += between(5, 16)));
      g.stroke();
    }
  }),
  bark: () => make(3, 2, (g) => {
    for (let i = 0; i < 150; i++) {
      const x = rand() * SIZE, y = rand() * SIZE;
      g.strokeStyle = i % 3 ? '#8a6a5c66' : '#ffffff55';
      g.lineWidth = between(1.5, 5);
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x + between(-9, 9), y + 20, x + between(-9, 9), y + 40, x + between(-6, 6), y + between(40, 90));
      g.stroke();
    }
  }),
  foliage: () => make(3, 2, (g) => mottle(g, 650, ['#ffffff99', '#c3d6a899', '#8fae8466', '#fff6c955'], 3, 9, 0.6)),
  plaster: () => make(2, 1, (g) => mottle(g, 220, ['#e6d8c255', '#ffffff66', '#d9c3a833'], 4, 20, 0.7)),
};
