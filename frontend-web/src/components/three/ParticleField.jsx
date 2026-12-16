import { useEffect, useRef } from 'react';
import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute,
  ShaderMaterial, Points, AdditiveBlending,
} from 'three';
import { gsap, ScrollTrigger } from '../../motion/gsap';
import { buildShapes } from './shapes';

// One fixed WebGL canvas behind the whole page: a cloud of orange points (an "embedding
// space") that morphs into a new shape as each section reaches the reader:
//   home: sphere → ai-focus: 3 clusters → skills: double helix → projects: galaxy → contact: portal ring.
// The morph follows the scroll position; idle drift and pointer tilt keep it alive.

// Section ids, in page order, paired with the shape index they show.
const ANCHORS = ['home', 'ai-focus', 'skills', 'projects', 'contact'];

const vertexShader = /* glsl */ `
  uniform float uMorph;
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  attribute vec3 aS0;
  attribute vec3 aS1;
  attribute vec3 aS2;
  attribute vec3 aS3;
  attribute vec3 aS4;
  attribute float aRand;
  varying float vAlpha;
  varying float vRand;

  vec3 shapeAt(float i) {
    if (i < 0.5) return aS0;
    if (i < 1.5) return aS1;
    if (i < 2.5) return aS2;
    if (i < 3.5) return aS3;
    return aS4;
  }

  void main() {
    float i0 = min(floor(uMorph), 3.0);
    float f = clamp(uMorph - i0, 0.0, 1.0);
    // Each point leaves at its own moment, so the cloud flows instead of snapping.
    float d = aRand * 0.45;
    float t = smoothstep(d, d + 0.55, f);
    vec3 p = mix(shapeAt(i0), shapeAt(i0 + 1.0), t);

    // Swirl outwards while in transit (peaks halfway through a morph).
    float transit = sin(t * 3.14159);
    p += transit * vec3(
      sin(aRand * 40.0 + uTime * 0.6),
      cos(aRand * 23.0 + uTime * 0.5),
      sin(aRand * 11.0 + uTime * 0.4)
    ) * 0.9;

    // Gentle breathing at rest.
    p += 0.05 * vec3(
      sin(uTime * 0.9 + aRand * 30.0),
      cos(uTime * 0.7 + aRand * 17.0),
      sin(uTime * 0.8 + aRand * 9.0)
    );

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio * (0.55 + aRand * 0.9) / -mv.z;
    vAlpha = smoothstep(17.0, 5.0, -mv.z);
    vRand = aRand;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying float vAlpha;
  varying float vRand;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    // Mostly brand orange, a few warm-white highlights.
    vec3 col = mix(vec3(1.0, 0.42, 0.0), vec3(1.0, 0.85, 0.65), step(0.88, vRand));
    gl_FragColor = vec4(col, a * a * vAlpha * uOpacity);
  }
`;

// Ease the morph so each shape holds while its section is read, and moves between sections.
function holdEase(m) {
  const i = Math.floor(m);
  const f = m - i;
  const s = Math.min(Math.max((f - 0.2) / 0.6, 0), 1);
  return i + s * s * (3 - 2 * s);
}

export default function ParticleField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const small = window.innerWidth < 768 || !window.matchMedia('(pointer: fine)').matches;
    const count = small ? 2600 : 6500;

    let renderer;
    try {
      renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return undefined; // No WebGL: the page simply stays as it was.
    }
    const pixelRatio = Math.min(window.devicePixelRatio, 1.5);
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);

    const scene = new Scene();
    const camera = new PerspectiveCamera(45, 1, 0.1, 50);
    camera.position.set(0, 0, 10);

    const shapes = buildShapes(count);
    const rand = new Float32Array(count);
    for (let i = 0; i < count; i++) rand[i] = Math.random();

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(shapes[0], 3));
    shapes.forEach((s, i) => geometry.setAttribute(`aS${i}`, new BufferAttribute(s, 3)));
    geometry.setAttribute('aRand', new BufferAttribute(rand, 1));

    const uniforms = {
      uMorph: { value: 0 },
      uTime: { value: 0 },
      uSize: { value: small ? 55 : 60 },
      uPixelRatio: { value: pixelRatio },
      uOpacity: { value: 1 },
    };
    const material = new ShaderMaterial({
      vertexShader, fragmentShader, uniforms,
      transparent: true, depthWrite: false, blending: AdditiveBlending,
    });
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);

    // Scroll position (px) at which each anchor's shape is fully formed.
    let stops = [0, 1, 2, 3, 4];
    const measure = () => {
      const vh = window.innerHeight;
      stops = ANCHORS.map((id, i) => {
        if (i === 0) return 0;
        const el = document.getElementById(id);
        if (!el) return Infinity;
        return el.getBoundingClientRect().top + window.scrollY - vh * 0.45;
      });
      const max = document.documentElement.scrollHeight - vh;
      stops[stops.length - 1] = Math.min(stops[stops.length - 1], max);
    };
    const morphAt = (y) => {
      for (let i = 1; i < stops.length; i++) {
        if (y < stops[i]) {
          const span = stops[i] - stops[i - 1] || 1;
          return i - 1 + Math.max(0, (y - stops[i - 1]) / span);
        }
      }
      return stops.length - 1;
    };

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      // Narrow screens: shrink the cloud so the clusters and galaxy still fit.
      points.scale.setScalar(Math.min(1, Math.max(0.5, camera.aspect / 1.5)));
      measure();
    };
    resize();
    window.addEventListener('resize', resize);
    ScrollTrigger.addEventListener('refresh', measure);

    const pointer = { x: 0, y: 0 };
    const onPointer = (e) => {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    let morph = morphAt(window.scrollY);
    let tiltX = 0;
    let tiltY = 0;
    let shown = false;

    const tick = (time, delta) => {
      const target = holdEase(morphAt(window.scrollY));
      const k = 1 - Math.pow(0.001, delta / 1000); // frame-rate independent smoothing
      morph += (target - morph) * Math.min(k * 1.6, 1);
      tiltX += (pointer.y * 0.35 - tiltX) * k;
      tiltY += (pointer.x * 0.5 - tiltY) * k;

      uniforms.uMorph.value = morph;
      uniforms.uTime.value = time;
      // Brighter in the hero and at the contact portal, softer behind reading-heavy sections.
      uniforms.uOpacity.value = morph < 1 ? 1 - 0.5 * morph : morph > 3 ? 0.5 + 0.4 * (morph - 3) : 0.5;

      points.rotation.y = time * 0.06 + window.scrollY * 0.00025 + tiltY;
      points.rotation.x = tiltX;
      renderer.render(scene, camera);

      if (!shown) {
        shown = true;
        canvas.style.opacity = '1';
      }
    };
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      ScrollTrigger.removeEventListener('refresh', measure);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-screen h-screen -z-10 pointer-events-none"
      style={{ opacity: 0, transition: 'opacity 1.2s ease' }}
    />
  );
}
