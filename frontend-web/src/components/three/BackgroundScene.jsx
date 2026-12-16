import { lazy, Suspense, useEffect, useState } from 'react';
import { prefersReducedMotion } from '../../motion/gsap';

// The corner particle badge. three.js is only downloaded after the page has loaded and gone idle, so it never delays
// the first paint. Skipped entirely for reduced motion or when WebGL is unavailable.
const ParticleField = lazy(() => import('./ParticleField'));

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function BackgroundScene() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion() || !webglAvailable()) return undefined;
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 300));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => setReady(true), { timeout: 1500 });
    return () => cancel(id);
  }, []);

  if (!ready) return null;
  return (
    <Suspense fallback={null}>
      <ParticleField />
    </Suspense>
  );
}
