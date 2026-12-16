import { useEffect, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from './gsap';

// Every element marked [data-box3d] becomes a 3D panel driven by scroll:
//  - entering from below, it stands tilted back (rotateX), pushed away (z) and turned
//    toward the page centre (rotateY), then swings up flat as it rises into view;
//    boxes in the same row cascade left to right;
//  - leaving at the top, it tips back a little and recedes;
//  - on desktop pointers it also tilts toward the cursor while hovered.
// One ticker writes the transform, so scroll and hover never fight over it.
// Reduced motion: nothing runs and the boxes stay flat.

const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// Components that swap boxes in or out after mount (the projects grid/gallery switch)
// dispatch this event so the boxes are collected again.
export const BOXES3D_RESCAN = 'boxes3d:rescan';

export function useBoxes3D() {
  const [generation, setGeneration] = useState(0);
  useEffect(() => {
    const bump = () => setGeneration((g) => g + 1);
    window.addEventListener(BOXES3D_RESCAN, bump);
    return () => window.removeEventListener(BOXES3D_RESCAN, bump);
  }, []);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const fine = window.matchMedia('(pointer: fine)').matches;
      const narrow = window.innerWidth < 768;
      const items = gsap.utils.toArray('[data-box3d]').map((el) => ({
        el, p: 0, sp: 0, visible: false, canExit: true, side: 0, hx: 0, hy: 0, tx: 0, ty: 0,
      }));
      const cleanups = [];

      // Horizontal position (-1 left … 1 right) decides the turn direction and the cascade order.
      const measureSides = () => items.forEach((it) => {
        const r = it.el.getBoundingClientRect();
        it.side = gsap.utils.clamp(-1, 1, ((r.left + r.width / 2) / window.innerWidth - 0.5) * 2);
      });

      items.forEach((it) => {
        it.el.style.transformOrigin = '50% 100%';
        it.el.style.willChange = 'transform, opacity';
        ScrollTrigger.create({
          trigger: it.el,
          start: 'top bottom',
          end: 'bottom top',
          onUpdate: (self) => { it.p = self.progress; },
          onToggle: (self) => { it.visible = self.isActive; },
          // Boxes at the very end of the page never scroll out: they must not start tipping away.
          onRefresh: (self) => {
            it.p = self.progress;
            it.sp = self.progress;
            it.canExit = self.end <= ScrollTrigger.maxScroll(window);
          },
        });

        if (fine) {
          const move = (e) => {
            const r = it.el.getBoundingClientRect();
            it.tx = ((e.clientY - r.top) / r.height - 0.5) * -8;
            it.ty = ((e.clientX - r.left) / r.width - 0.5) * 10;
          };
          const leave = () => { it.tx = 0; it.ty = 0; };
          it.el.addEventListener('pointermove', move);
          it.el.addEventListener('pointerleave', leave);
          cleanups.push(() => {
            it.el.removeEventListener('pointermove', move);
            it.el.removeEventListener('pointerleave', leave);
          });
        }
      });

      // ScrollTrigger measures with getBoundingClientRect, which includes our transforms:
      // clear them while it measures; the next tick puts them back.
      const onRefreshInit = () => items.forEach((it) => {
        it.el.style.transform = '';
        it.el.style.opacity = '';
      });
      ScrollTrigger.addEventListener('refreshInit', onRefreshInit);
      ScrollTrigger.addEventListener('refresh', measureSides);
      measureSides();

      const tilt = narrow ? 0.6 : 1;
      const tick = () => {
        for (const it of items) {
          if (!it.visible) continue;
          it.sp += (it.p - it.sp) * 0.14;
          it.hx += (it.tx - it.hx) * 0.12;
          it.hy += (it.ty - it.hy) * 0.12;

          const delay = (it.side + 1) * 0.035; // left boxes first, right boxes slightly later
          const enter = easeOut(clamp01((it.sp - delay) / 0.3));
          const exit = it.canExit ? clamp01((it.sp - 0.78) / 0.22) : 0;
          const out = 1 - enter;

          const rotX = (out * 38 - exit * 16) * tilt + it.hx;
          const rotY = out * -it.side * 22 * tilt + it.hy;
          const y = out * 110;
          const z = -out * 220 - exit * 120;
          const scale = 1 - exit * 0.06;
          it.el.style.transform =
            `perspective(1200px) translate3d(0, ${y.toFixed(1)}px, ${z.toFixed(1)}px) ` +
            `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
          it.el.style.opacity = ((0.1 + enter * 0.9) * (1 - exit * 0.4)).toFixed(3);
        }
      };
      gsap.ticker.add(tick);

      return () => {
        gsap.ticker.remove(tick);
        ScrollTrigger.removeEventListener('refreshInit', onRefreshInit);
        ScrollTrigger.removeEventListener('refresh', measureSides);
        cleanups.forEach((fn) => fn());
        items.forEach((it) => {
          it.el.style.transform = '';
          it.el.style.opacity = '';
          it.el.style.willChange = '';
        });
      };
    });
  }, { dependencies: [generation], revertOnUpdate: true });
}
