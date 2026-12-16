import { useEffect, useRef, useSyncExternalStore } from 'react';
import AOS from 'aos';
import { gsap, ScrollTrigger, useGSAP } from '../motion/gsap';
import { setScrollTargetResolver } from '../motion/useSmoothScroll';
import { BOXES3D_RESCAN } from '../motion/useBoxes3D';
import { projects } from '../data';

// Large screens with motion allowed get a pinned, horizontal 3D gallery: the section stops,
// and scrolling moves the project cards sideways along a curve (cards turn toward the centre,
// recede at the edges, and lean with scroll speed). Everything else keeps the original grid.
const GALLERY_QUERY = '(min-width: 1024px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)';

function useMediaQuery(query) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

const pad = (n) => String(n).padStart(2, '0');

function ProjectCard({ item, index, slide }) {
  const outer = slide
    ? 'bg-jcrea-gray/70 backdrop-blur-md rounded-3xl overflow-hidden border border-white/10 hover:border-jcrea-orange/50 transition-colors duration-500 group shadow-2xl flex flex-row w-full min-h-[440px]'
    : 'scroll-mt-28 bg-jcrea-gray/40 backdrop-blur-sm rounded-3xl overflow-hidden border border-white/5 hover:border-jcrea-orange/50 transition-all duration-500 group shadow-xl flex flex-col';
  const box3d = slide ? {} : { 'data-box3d': '' };

  return (
    <div id={item.id} className={outer} {...box3d}>
        <div className={slide ? 'w-[42%] shrink-0 bg-black overflow-hidden relative' : 'h-56 bg-black overflow-hidden relative'}>
            {item.image_path ? (
                <img
                    src={item.image_path}
                    onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'https://via.placeholder.com/600x400/1e1e1e/ff6b00?text=' + encodeURIComponent(item.title);
                    }}
                    data-parallax={slide ? '' : undefined}
                    className={`${slide
                        ? 'absolute inset-0 w-full h-full opacity-90 will-change-transform'
                        : 'w-full h-full group-hover:scale-105 transition-transform duration-700 opacity-90'} ${item.image_fit === 'contain' ? 'object-contain bg-white p-4' : 'object-cover'}`}
                    alt={item.title}
                />
            ) : (
                // No real screenshot yet: show the project's key facts instead of a stock picture.
                <div className={`${slide ? 'absolute inset-0' : 'w-full h-full'} flex flex-col justify-end p-6 bg-[radial-gradient(circle_at_30%_20%,rgba(255,107,0,0.25),transparent_60%)] bg-jcrea-gray`}>
                    <span className="font-mono text-xs text-jcrea-orange mb-2">{item.ai_label || item.category}</span>
                    <span className="font-mono text-lg md:text-xl font-bold text-white leading-snug">{item.highlight || item.short}</span>
                </div>
            )}
            {item.image_path && (
                <div className={slide
                    ? 'absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-jcrea-dark/70'
                    : 'absolute inset-0 bg-gradient-to-t from-jcrea-dark via-transparent to-transparent opacity-70'}></div>
            )}
            {slide && (
                <span className="absolute top-5 left-5 font-mono text-xs text-white/80 bg-black/40 backdrop-blur-sm rounded-full px-3 py-1">
                    {pad(index + 1)} / {pad(projects.length)}
                </span>
            )}
        </div>

        <div className={slide ? 'p-8 flex-1 flex flex-col' : 'p-7 flex-1 flex flex-col'}>
            {item.ai_label && (
                <span className="font-mono text-xs text-gray-400 mb-1">{item.ai_label}</span>
            )}
            <span className="text-xs font-semibold text-jcrea-orange uppercase tracking-wider mb-1">
                {item.category}
            </span>
            <h3 className="text-xl font-extrabold mb-3 text-white group-hover:text-jcrea-orange transition-colors">
                {item.title}
            </h3>
            <p className="text-gray-300 text-sm leading-relaxed mb-5 flex-1">
                {item.description}
            </p>

            {item.tech_stack && (
                <div className="flex flex-wrap gap-2 mb-6">
                    {item.tech_stack.split(',').map((tech, techIndex) => (
                        <span key={techIndex} className="skill-tag">{tech.trim()}</span>
                    ))}
                </div>
            )}

            {(item.link || item.github_link) && (
            <div className="flex items-center gap-3 mt-auto pt-4 border-t border-white/10">
                {item.link && item.link !== '#' && (
                    <a href={item.link} target="_blank" rel="noreferrer" className="flex-1 bg-jcrea-orange/20 hover:bg-jcrea-orange text-jcrea-orange hover:text-white border border-jcrea-orange/50 text-center py-2 rounded-xl text-sm font-bold transition-all duration-300">
                        {item.link_label || 'Live Demo'}
                    </a>
                )}
                {item.github_link && (
                <a
                    href={item.github_link}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 bg-jcrea-gray hover:bg-white hover:text-black border border-white/20 text-center py-2 rounded-xl text-sm font-bold transition-all duration-300"
                >
                    GitHub Repo
                </a>
                )}
            </div>
            )}
        </div>
    </div>
  );
}

function GridLayout() {
  return (
    <section id="projects" className="py-24 px-4 max-w-6xl mx-auto">
        <div className="text-center mb-16" data-aos="fade-up">
            <h3 className="text-3xl md:text-5xl font-bold mb-4">Featured <span className="text-jcrea-orange">Projects</span></h3>
            <p className="text-gray-400">RAG systems, research reproduction, computer vision, and web platforms.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {projects.length > 0 ? projects.map((item, index) => (
                <ProjectCard key={item.id ?? index} item={item} index={index} />
            )) : (
                <div className="col-span-full text-center text-gray-500">No projects added yet.</div>
            )}
        </div>
    </section>
  );
}

function GalleryLayout() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const counterRef = useRef(null);
  const barRef = useRef(null);

  useGSAP(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const slots = [...track.querySelectorAll('[data-slot]')];
    const cards = slots.map((s) => s.firstElementChild);
    const imgs = slots.map((s) => s.querySelector('[data-parallax]'));

    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    // Progress values (0..1) at which each card sits in the centre of the screen.
    const centreX = (slot) => slot.offsetLeft + slot.offsetWidth / 2 - window.innerWidth / 2;
    const snapPoints = () => {
      const dist = distance() || 1;
      return [0, ...slots.map((s) => gsap.utils.clamp(0, 1, centreX(s) / dist)), 1];
    };
    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
        anticipatePin: 1,
        // Settle with a card centred once scrolling stops (or on the intro / the end).
        snap: {
          snapTo: (value) => gsap.utils.snap(snapPoints(), value),
          duration: { min: 0.25, max: 0.7 },
          delay: 0.12,
          ease: 'power2.inOut',
        },
      },
    });
    const st = tween.scrollTrigger;

    // Cards bend toward the centre of the screen and lean with scroll speed.
    let lean = 0;
    let current = -1;
    const tick = () => {
      const box = section.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;

      const vw = window.innerWidth;
      const target = gsap.utils.clamp(-6, 6, st.getVelocity() / -400);
      lean += (target - lean) * 0.12;

      let nearest = 0;
      let best = Infinity;
      slots.forEach((slot, i) => {
        const r = slot.getBoundingClientRect();
        const d = (r.left + r.width / 2 - vw / 2) / (vw * 0.55);
        const ad = Math.min(Math.abs(d), 1.8);
        const rot = gsap.utils.clamp(-38, 38, d * -26);
        // A settled, centred card drops its transform so its text renders crisp.
        cards[i].style.transform = ad < 0.01 && Math.abs(lean) < 0.05
          ? 'none'
          : `translateZ(${-ad * 260}px) rotateY(${rot}deg) skewX(${lean}deg)`;
        cards[i].style.opacity = String(1 - Math.max(0, ad - 0.7) * 0.45);
        if (imgs[i]) imgs[i].style.transform = `translateX(${d * -45}px) scale(1.18)`;
        if (Math.abs(d) < best) {
          best = Math.abs(d);
          nearest = i;
        }
      });

      if (nearest !== current) {
        current = nearest;
        counterRef.current.textContent = `${pad(nearest + 1)} / ${pad(slots.length)}`;
      }
      barRef.current.style.transform = `scaleX(${st.progress})`;
    };
    gsap.ticker.add(tick);

    // Jumps to a project card (skill chips, AI Focus links) land where the card is centred.
    setScrollTargetResolver((el) => {
      const slot = track.contains(el) ? el.closest('[data-slot]') : null;
      if (!slot) return null;
      return st.start + gsap.utils.clamp(0, distance(), centreX(slot));
    });

    // Triggers further down the page were created before this pin: re-order and re-measure.
    ScrollTrigger.sort();
    ScrollTrigger.refresh();

    return () => {
      gsap.ticker.remove(tick);
      setScrollTargetResolver(null);
    };
  }, { scope: sectionRef });

  return (
    <section id="projects" ref={sectionRef} className="relative h-screen overflow-hidden">
        <div className="absolute inset-0 flex items-center pt-20 pb-14">
            <div ref={trackRef} className="relative flex items-center gap-14 pl-[8vw] pr-[18vw] will-change-transform">
                <div className="shrink-0 w-[min(420px,30vw)]">
                    <p className="font-mono text-xs text-gray-400 mb-5">{pad(projects.length)} selected works</p>
                    <h3 className="text-5xl xl:text-6xl font-bold leading-[1.05] mb-6">Featured <span className="text-jcrea-orange">Projects</span></h3>
                    <p className="text-gray-400 mb-10">RAG systems, research reproduction, computer vision, and web platforms.</p>
                    <div className="flex items-center gap-3 text-sm text-gray-300">
                        <span>Scroll to explore</span>
                        <svg className="w-4 h-4 text-jcrea-orange" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
                    </div>
                </div>

                {projects.map((item, index) => (
                    <div key={item.id ?? index} data-slot className="shrink-0 w-[min(860px,62vw)]" style={{ perspective: '1600px' }}>
                        <div className="will-change-transform" style={{ transformStyle: 'preserve-3d' }}>
                            <ProjectCard item={item} index={index} slide />
                        </div>
                    </div>
                ))}
            </div>
        </div>

        <div className="absolute bottom-8 left-[8vw] right-[8vw] flex items-center gap-6 text-xs text-gray-400 pointer-events-none">
            <span ref={counterRef} className="font-mono text-white">{pad(1)} / {pad(projects.length)}</span>
            <div className="flex-1 h-px bg-white/10 relative overflow-hidden">
                <span ref={barRef} className="absolute inset-0 origin-left bg-jcrea-orange" style={{ transform: 'scaleX(0)' }}></span>
            </div>
            <span>Projects</span>
        </div>
    </section>
  );
}

export default function ProjectsSection() {
  const gallery = useMediaQuery(GALLERY_QUERY) && projects.length > 0;
  const firstRender = useRef(true);

  // Switching layouts swaps the cards: let AOS (heading) and the 3D boxes pick them up again.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    AOS.refreshHard();
    window.dispatchEvent(new Event(BOXES3D_RESCAN));
    ScrollTrigger.refresh();
  }, [gallery]);

  return gallery ? <GalleryLayout /> : <GridLayout />;
}
