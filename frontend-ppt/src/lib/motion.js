import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Draggable } from 'gsap/Draggable';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, useGSAP);
if (import.meta.env.DEV) Object.assign(window, { __gsap: gsap, __ST: ScrollTrigger });

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis = null;

// One Lenis instance driven by GSAP's ticker so pins and scrubs stay in sync.
export function startSmoothScroll() {
  if (reducedMotion()) return () => {};
  lenis = new Lenis({ autoRaf: false, lerp: 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (t) => lenis.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
    lenis = null;
  };
}

export function scrollToY(y, opts = {}) {
  if (lenis) lenis.scrollTo(y, { duration: 1.4, ...opts });
  else window.scrollTo({ top: y, behavior: reducedMotion() ? 'auto' : 'smooth' });
}

// Some targets live inside pinned scenes (a project inside the cinema, a stop on the
// history timeline). Those scenes register a resolver that returns the scroll Y.
const resolvers = new Set();
export function addScrollResolver(fn) {
  resolvers.add(fn);
  return () => resolvers.delete(fn);
}

export function scrollToTarget(selectorOrEl, opts) {
  const el = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
  const id = typeof selectorOrEl === 'string' ? selectorOrEl.replace(/^#/, '') : el?.id;
  for (const fn of resolvers) {
    const y = fn(id);
    if (y != null) return scrollToY(y, opts);
  }
  if (!el) return;
  scrollToY(el.getBoundingClientRect().top + window.scrollY, opts);
}

export { gsap, ScrollTrigger, SplitText, Draggable, useGSAP };
