// Rendering da "foto di prodotto": occlusione ambientale (il buio morbido dove gli oggetti si toccano),
// antialiasing e una leggera correzione colore con vignettatura.
// Sui dispositivi touch l'occlusione è spenta per tenere alta la fluidità.

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    vignette: { value: 0.1 },
    grain: { value: 0.0 },
    tint: { value: new THREE.Vector3(0.995, 1.0, 1.01) }, // bianco neutro da ufficio, come nella foto
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float vignette;
    uniform float grain;
    uniform vec3 tint;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      c.rgb *= tint;
      vec2 d = vUv - 0.5;
      c.rgb *= 1.0 - vignette * smoothstep(0.25, 0.85, dot(d, d) * 2.2);
      c.rgb += (hash(vUv * 1000.0) - 0.5) * grain * c.rgb;
      gl_FragColor = c;
    }`,
};

export function createPost(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, opts: { ao?: boolean } = {}) {
  const hq = !matchMedia('(pointer: coarse)').matches && opts.ao !== false;
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));

  let ao: GTAOPass | null = null;
  if (hq) {
    ao = new GTAOPass(scene, camera, 1, 1);
    ao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.6, thickness: 1.2, scale: 1.25, samples: 12, distanceFallOff: 1 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 7, rings: 2, samples: 16 });
    ao.blendIntensity = 0.9;
    // l'occlusione è un effetto morbido: calcolarla a metà risoluzione non si vede, ma costa un quarto
    const full = ao.setSize.bind(ao);
    ao.setSize = (w: number, h: number) => full(Math.ceil(w / 2), Math.ceil(h / 2));
    composer.addPass(ao);
  }
  composer.addPass(new ShaderPass(GradeShader));
  composer.addPass(new OutputPass()); // tone mapping + sRGB

  return {
    hq,
    render: () => composer.render(),
    setSize(w: number, h: number) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
    },
  };
}
