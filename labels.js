// A small name tag that floats in the 3D scene.
import * as THREE from 'three';
import { canvasTexture } from './train.js';

export function nameTag(text, width = 9) {
  const map = canvasTexture(512, 112, (g) => {
    g.font = '800 52px Nunito, system-ui, sans-serif';
    const w = Math.min(500, g.measureText(text).width + 56);
    g.fillStyle = 'rgba(255,248,234,0.96)';
    g.beginPath();
    g.roundRect(256 - w / 2, 10, w, 92, 46);
    g.fill();
    g.fillStyle = '#2c2440';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 256, 59, 450);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
  sprite.scale.set(width, width * 112 / 512, 1);
  sprite.renderOrder = 10;
  return sprite;
}

// Seconds since the last call, for animations that run outside the world clock.
export function stopwatch() {
  let last = performance.now();
  return () => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    return dt;
  };
}
