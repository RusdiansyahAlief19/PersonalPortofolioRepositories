import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import './motion.css';
import { gsap, ScrollTrigger, prefersReducedMotion } from './gsap';

let instance = null;

// One Lenis instance for the whole page, driven by GSAP's ticker so
// ScrollTrigger and Lenis stay in sync. Skipped for reduced motion,
// which keeps the existing native (CSS smooth) scrolling.
export function useSmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const lenis = new Lenis({ anchors: true, autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    instance = lenis;

    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      if (instance === lenis) instance = null;
    };
  }, []);
}

// The live Lenis instance, or null (reduced motion, or not mounted yet).
export const getLenis = () => instance;

// Optional hook for content whose page position is not its layout position, such as a card
// inside the pinned horizontal projects gallery. Returns a scroll Y for `el`, or null.
let targetResolver = null;
export const setScrollTargetResolver = (fn) => {
  targetResolver = fn;
};

// Scroll to an element while respecting its CSS scroll-margin-top (Lenis ignores it),
// so targets are not hidden under the fixed navbar. Falls back to native scrolling.
// `onComplete` (optional) runs once the element has been reached.
export function scrollToElement(el, onComplete) {
  const y = targetResolver?.(el);
  if (y != null) {
    if (instance) instance.scrollTo(y, { onComplete });
    else {
      window.scrollTo(0, y);
      onComplete?.();
    }
    return;
  }
  if (instance) {
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    instance.scrollTo(el, { offset: -margin, onComplete });
  } else {
    el.scrollIntoView();
    onComplete?.();
  }
}
