// Finishing pass that makes the 3D render read more like a painting.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const Brush = {
  uniforms: { tDiffuse: { value: null }, texel: { value: new THREE.Vector2() } },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 texel;
    varying vec2 vUv;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                 mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float luma(vec2 uv) { return dot(texture2D(tDiffuse, uv).rgb, vec3(0.299, 0.587, 0.114)); }

    void main() {
      vec2 px = vUv / texel;                       // position in CSS pixels
      vec2 wobble = vec2(noise(px / 7.0), noise(px / 7.0 + 19.0)) - 0.5;
      vec2 uv = vUv + wobble * texel * 0.25;        // slightly uneven, hand-drawn edges
      vec3 color = texture2D(tDiffuse, uv).rgb;

      // soft ink line where brightness changes sharply
      float edge = abs(luma(uv + vec2(texel.x, 0)) - luma(uv - vec2(texel.x, 0)))
                 + abs(luma(uv + vec2(0, texel.y)) - luma(uv - vec2(0, texel.y)));
      color = mix(color, color * vec3(0.45, 0.36, 0.5), smoothstep(0.12, 0.45, edge) * 0.12);

      // richer color, cool shadows and warm highlights
      float l = dot(color, vec3(0.299, 0.587, 0.114));
      color = mix(vec3(l), color, 1.14);
      color += mix(vec3(0.015, 0.0, 0.045), vec3(0.03, 0.015, -0.015), smoothstep(0.2, 0.8, l));

      // watercolor pooling and paper grain
      color *= 0.955 + 0.09 * noise(px / 46.0);
      color *= 0.97 + 0.06 * noise(px / 1.6);
      color *= 1.0 - 0.22 * pow(distance(vUv, vec2(0.5)) * 1.25, 3.0);

      gl_FragColor = vec4(color, 1.0);
    }`,
};

export function makePainter(renderer, scene, camera) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.55, 0.82)); // lamp glow
  composer.addPass(new OutputPass());
  const brush = new ShaderPass(Brush);
  composer.addPass(brush);

  return {
    render: () => composer.render(),
    resize(width, height) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(width, height);
      brush.uniforms.texel.value.set(1 / width, 1 / height);
    },
  };
}
