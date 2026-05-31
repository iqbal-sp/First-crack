'use client';

import { useRef, useEffect, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomEase } from 'gsap/CustomEase';
import AromaScene, { Label3DIndicator } from './AromaScene';
import BeansScene from './BeansScene';
import WipeTransition from './WipeTransition';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  CustomEase.create('maskEase', '0.22, 1, 0.36, 1');
}

export default function DiscoverySection() {
  const storyWrapperRef = useRef<HTMLDivElement>(null);
  const discoveryRef = useRef<HTMLElement>(null);
  const beansSectionRef = useRef<HTMLElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const beansHeadingRef = useRef<HTMLHeadingElement>(null);
  const beansBodyRef = useRef<HTMLDivElement>(null);

  // Track scroll progress and velocity to feed into the 3D WebGL scenes on the GPU
  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);

  // Drives the liquid wipe sweep, tied directly to the Library's reveal window
  // (Library rising from the bottom of the viewport up to the top) so the solid
  // curtain lifts exactly as the sticky Library is uncovered — independent of the
  // narrative pin geometry.
  const revealProgressRef = useRef(0);
  // Gates the solid wipe curtain: 0 during the narrative (transparent, story plays
  // uncovered), 1 only inside the Library reveal window.
  const wipeActiveRef = useRef(0);
  // Tracks whether the rising Library has fully covered the viewport yet. Once covered,
  // the story layer is hidden so the settled Library is immediately interactive (instead
  // of the faded-but-still-stacked story blocking clicks until the reveal window ends).
  const storyCoveredRef = useRef(false);



  const bodyParagraphs = [
    "A friend mentions something. A coffeeshop pulls a shot worth remembering. An Instagram post stops the scroll at midnight. That's usually how it starts.",
    "I'm not chasing every release or tracking every roaster. I just notice when something looks worth trying , and I write it down before I forget. What you're looking at is that list. From local roasters across the archipelago. Some of these came from people I know. Some I found on my own. All of them belong here."
  ];

  useEffect(() => {
    const vh = () => window.innerHeight;
    const isDesktop = () => window.innerWidth >= 1200;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // ─── DESKTOP ONLY: Pinned Cinematic Storytelling (width >= 1200px) ───
      mm.add('(min-width: 1200px)', () => {
        // Shared single ScrollTrigger pinned timeline
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: storyWrapperRef.current,
            start: 'top top',
            end: () => `+=${vh() * 4.5}`, // Shortened from 6.0 to 4.5 viewports to speed up page flow
            scrub: 0.3, // Snappy 0.3s scrub response to lock elements rigidly and instantly on scroll stop
            pin: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              scrollProgressRef.current = self.progress;
              scrollVelocityRef.current = self.getVelocity(); // dynamic velocity tracking
            }
          },
        });

        // 1. Stage 1: Discovery Intro (0.0s - 0.45s)
        const labelElement = discoveryRef.current?.querySelector('.discovery-label');
        const discoveryBg = discoveryRef.current?.querySelector('.discovery-bg');
        if (labelElement) {
          tl.fromTo(labelElement, { opacity: 0, y: 15 }, { opacity: 1, y: 0, ease: 'maskEase', duration: 0.225 }, 0);
        }

        const headingLines = headingRef.current?.querySelectorAll('.discovery-line-content');
        if (headingLines && headingLines.length > 0) {
          tl.fromTo(headingLines, { opacity: 0, y: 20, filter: 'blur(4px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', ease: 'maskEase', stagger: 0.075, duration: 0.3 }, 0.038);
        }

        const bodyElements = bodyRef.current?.querySelectorAll('.discovery-body-content');
        if (bodyElements && bodyElements.length > 0) {
          tl.fromTo(bodyElements, { opacity: 0, y: 15, filter: 'blur(3px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', ease: 'maskEase', stagger: 0.075, duration: 0.3 }, 0.075);
        }

        if (canvasWrapRef.current) {
          tl.fromTo(canvasWrapRef.current, { opacity: 0 }, { opacity: 1, ease: 'maskEase', duration: 0.3 }, 0.075);
        }

        // Discovery Active Reading Pause (0.45s - 1.35s) -> Screen remains locked for reading

        // 2. Stage 2 Transition: Outro Discovery & Beans Center Movement (1.35s - 2.85s)
        if (discoveryBg) {
          tl.fromTo(discoveryBg,
            { opacity: 1, filter: 'blur(0px)' },
            { opacity: 0, filter: 'blur(8px)', ease: 'maskEase', duration: 1.05 },
            1.35
          );
        }
        if (labelElement) {
          tl.to(labelElement, { opacity: 0, y: 15, duration: 0.225 }, 1.35);
        }
        if (headingLines && headingLines.length > 0) {
          tl.to(headingLines, { opacity: 0, y: 20, filter: 'blur(4px)', stagger: 0.038, duration: 0.3 }, 1.35);
        }
        if (bodyElements && bodyElements.length > 0) {
          tl.to(bodyElements, { opacity: 0, y: 15, filter: 'blur(3px)', stagger: 0.038, duration: 0.3 }, 1.39);
        }

        // Scroll sections vertically over 0.9 viewports, delayed until timeline 1.95s
        tl.to([discoveryRef.current, beansSectionRef.current], {
          yPercent: -100,
          ease: 'maskEase',
          duration: 0.9
        }, 1.95);

        // 3. Stage 3: Beans Section Intro (2.85s - 3.6s)
        const beansLabel = beansSectionRef.current?.querySelector('.beans-label');
        const beansBg = beansSectionRef.current?.querySelector('.beans-bg');
        if (beansBg) {
          tl.fromTo(beansBg, { opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)', ease: 'maskEase', duration: 0.45 }, 2.78);
        }
        if (beansLabel) {
          tl.fromTo(beansLabel, { opacity: 0, y: 15 }, { opacity: 1, y: 0, ease: 'maskEase', duration: 0.225 }, 2.78);
        }

        const beansHeadingLines = beansHeadingRef.current?.querySelectorAll('.beans-heading-line');
        if (beansHeadingLines && beansHeadingLines.length > 0) {
          tl.fromTo(beansHeadingLines, { opacity: 0, y: 20, filter: 'blur(4px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', ease: 'maskEase', stagger: 0.075, duration: 0.38 }, 2.85);
        }

        const beansBodyElements = beansBodyRef.current?.querySelectorAll('p');
        if (beansBodyElements && beansBodyElements.length > 0) {
          tl.fromTo(beansBodyElements, { opacity: 0, y: 15, filter: 'blur(3px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', ease: 'maskEase', stagger: 0.075, duration: 0.38 }, 2.93);
        }

        // Stage 4: Beans Hold & Reading Pause (3.6s - 4.05s) -> Screen remains locked for reading

        // 4. Stage 5: Beans Outro (4.05s - 4.5s)
        // Beans dissolves into the dark #060200 base just before the solid wipe
        // curtain takes over as the cover — both are dark, so the handoff is seamless.
        if (beansBg) {
          tl.to(beansBg, { opacity: 0, filter: 'blur(8px)', ease: 'maskEase', duration: 0.38 }, 4.05);
        }
        if (beansLabel) {
          tl.to(beansLabel, { opacity: 0, y: 15, duration: 0.225 }, 4.05);
        }
        if (beansHeadingLines && beansHeadingLines.length > 0) {
          tl.to(beansHeadingLines, { opacity: 0, y: 20, filter: 'blur(4px)', stagger: 0.038, duration: 0.3 }, 4.05);
        }
        if (beansBodyElements && beansBodyElements.length > 0) {
          tl.to(beansBodyElements, { opacity: 0, y: 15, filter: 'blur(3px)', stagger: 0.038, duration: 0.3 }, 4.09);
        }
        if (canvasWrapRef.current) {
          tl.to(canvasWrapRef.current, { opacity: 0, ease: 'maskEase', duration: 0.3 }, 4.05);
        }

        // 5. Stage 6: Seamless hero-style reveal of #library.
        // The Library section underlaps the pinned story via `margin-top: -100vh`
        // and is `position: sticky` (see library.module.css, desktop only) —
        // mirroring how the story underlaps the hero. As the pinned phase ends,
        // the story scrolls up while the sticky Library holds behind the
        // now-transparent liquid wipe and is uncovered, instead of a black curtain.
        //
        // Drive the wipe sweep from the Library's own reveal window (top entering
        // the viewport bottom → reaching the viewport top), so the amber liquid
        // edge sweeps in lockstep with the uncovering — independent of pin math.
        const libraryEl = document.getElementById('library');
        if (libraryEl) {
          // Helper: show/hide the whole story layer. When hidden, its WebGL canvases
          // stop intercepting clicks so the revealed Library cards are interactive
          // (visibility:hidden removes the entire subtree from hit-testing — a canvas
          // with pointer-events:auto would otherwise re-enable itself). We hide the
          // GSAP `.pin-spacer` (the wrapper GSAP builds around the pinned story, z-6)
          // because the spacer itself also sits above the Library (z-5) and would
          // intercept clicks even with the inner story-wrapper hidden. Mirrors how
          // the hero hides #hero after its transition. visibility doesn't affect
          // layout, so the scroll height the spacer reserves is preserved.
          const setStoryHidden = (hidden: boolean) => {
            const sw = storyWrapperRef.current;
            if (!sw) return;
            sw.style.visibility = hidden ? 'hidden' : '';
            const pinSpacer = sw.parentElement; // GSAP pin-spacer on desktop
            if (pinSpacer) pinSpacer.style.visibility = hidden ? 'hidden' : '';
          };
          const resetLibTransform = () => { libraryEl.style.transform = ''; };

          ScrollTrigger.create({
            trigger: libraryEl,
            start: 'top bottom',   // Library top enters the viewport bottom → reveal begins
            end: 'top top',        // Library top reaches the viewport top → fully revealed
            // Numeric scrub (catch-up smoothing) instead of `true`: GSAP eases the
            // progress on its own ticker every frame rather than snapping on each
            // discrete Lenis scroll event, so the Library lift and the liquid curtain
            // edge track the scroll smoothly instead of stepping/jittering.
            scrub: 0.8,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = self.progress;
              // Library covers the viewport faster: its top reaches the top by
              // COVER (80% of the window), then is held there. raw drives the curtain
              // and is NOT clamped, so past COVER it pushes the curtain edge past 1.0
              // (overshoot) — the feathered edge exits the top of the screen and the
              // dark strip at the top is fully cleared once the Library has covered.
              const COVER = 0.5;
              const raw = p / COVER;             // 1.0 at p=COVER, >1 after (overshoot)
              const libP = Math.min(1, raw);     // Library cover progress (clamped, no overshoot → no pop)
              revealProgressRef.current = raw;   // curtain edge driver (unclamped)
              // Lift the Library from its natural top vh*(1-p) to vh*(1-libP).
              // translateY = vh*(p - libP) (negative → up); back to 0 at p=1.
              libraryEl.style.transform =
                `translateY(${Math.round(window.innerHeight * (p - libP))}px)`;
              // The lift makes the Library fully cover the viewport at p === COVER
              // (libP === 1), well before the reveal window's natural end (p === 1).
              // Hide the story the moment it's covered so the settled Library is
              // immediately interactive and the ~0.5vh tail stops reading as dead,
              // story-covered empty scroll. Toggle only on state change (no per-frame
              // DOM writes).
              const covered = p >= COVER;
              if (covered !== storyCoveredRef.current) {
                storyCoveredRef.current = covered;
                setStoryHidden(covered);
              }
            },
            // The solid curtain is only active inside the reveal window. Outside it
            // the shader is fully transparent (u_active = 0) so the narrative plays
            // uncovered and the revealed Library is left clickable. Story show/hide is
            // driven by coverage in onUpdate; the boundary callbacks only set the
            // endpoints (and must NOT force-show the story while it's already covered).
            onEnter: () => { wipeActiveRef.current = 1; storyCoveredRef.current = false; setStoryHidden(false); },     // enter from narrative (scrolling down, p≈0)
            onEnterBack: () => { wipeActiveRef.current = 1; },                                                          // re-enter from below (p≈1, stays covered → onUpdate keeps it hidden)
            onLeave: () => { wipeActiveRef.current = 0; storyCoveredRef.current = true; setStoryHidden(true); resetLibTransform(); },     // past the end → Library fully revealed & clickable
            onLeaveBack: () => { wipeActiveRef.current = 0; storyCoveredRef.current = false; setStoryHidden(false); resetLibTransform(); }, // back into the narrative
          });
        }
      });

      // ─── MOBILE & TABLET ONLY: Natural vertical flow triggers (width < 1200px) ───
      mm.add('(max-width: 1199px)', () => {
        // Reset translation properties
        gsap.set([discoveryRef.current, beansSectionRef.current], { yPercent: 0 });

        // Standalone scroll progress trigger for mobile 3D interactions
        ScrollTrigger.create({
          trigger: discoveryRef.current,
          start: 'top bottom',
          endTrigger: beansSectionRef.current,
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            scrollProgressRef.current = self.progress;
            scrollVelocityRef.current = self.getVelocity();
          }
        });

        // Simple scroll reveals for text content
        const discoveryLabel = discoveryRef.current?.querySelector('.discovery-label');
        const headingLines = headingRef.current?.querySelectorAll('.discovery-line-content');
        const allDiscoveryContent = [...(discoveryLabel ? [discoveryLabel] : []), ...(headingLines || [])];
        if (allDiscoveryContent.length > 0) {
          gsap.fromTo(allDiscoveryContent, { opacity: 0, y: 20, filter: 'blur(4px)' }, {
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            ease: 'maskEase',
            stagger: 0.1,
            duration: 0.6,
            scrollTrigger: {
              trigger: discoveryRef.current,
              start: 'top 80%',
              toggleActions: 'play none none reverse'
            }
          });
        }

        const beansLabel = beansSectionRef.current?.querySelector('.beans-label');
        const beansHeadingLines = beansHeadingRef.current?.querySelectorAll('.beans-heading-line');
        const beansBodyElements = beansBodyRef.current?.querySelectorAll('p');
        const allBeansContent = [...(beansLabel ? [beansLabel] : []), ...(beansHeadingLines || []), ...(beansBodyElements || [])];

        const beansBg = beansSectionRef.current?.querySelector('.beans-bg');
        if (beansBg) {
          gsap.fromTo(beansBg, { opacity: 0, filter: 'blur(8px)' }, {
            opacity: 1,
            filter: 'blur(0px)',
            ease: 'maskEase',
            duration: 0.8,
            scrollTrigger: {
              trigger: beansSectionRef.current,
              start: 'top 80%',
              toggleActions: 'play none none reverse'
            }
          });
        }

        if (allBeansContent.length > 0) {
          gsap.fromTo(allBeansContent, { opacity: 0, y: 20, filter: 'blur(4px)' }, {
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            ease: 'maskEase',
            stagger: 0.08,
            duration: 0.6,
            scrollTrigger: {
              trigger: beansSectionRef.current,
              start: 'top 80%',
              toggleActions: 'play none none reverse'
            }
          });
        }
      });

    }, storyWrapperRef);

    let rafId: number;
    const onResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => ScrollTrigger.refresh());
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(rafId);
      ctx.revert();
    };
  }, []);

  return (
    <>
    <div
      ref={storyWrapperRef}
      className="story-wrapper"
    >
      {/* 3D Aroma Particles Backdrop (Procedural backdrop) */}
      <div className="aroma-backdrop-wrap">
        <Canvas
          camera={{ position: [0, 0, 5], fov: 60 }}
          gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
          style={{ background: 'transparent', width: '100%', height: '100%' }}
          dpr={[1, 2]}
        >
          <Suspense fallback={null}>
            <AromaScene scrollRef={scrollProgressRef} />
          </Suspense>
        </Canvas>
      </div>

      {/* Section 1: Discovery Section */}
      <section
        ref={discoveryRef}
        id="discovery"
        className="discovery-section"
      >
        <div className="discovery-bg" />
        <div className="discovery-container">
          {/* Label: left-aligned, 01 / Discovery, with integrated 3D scroll-triggered ring */}
          <div className="discovery-label" style={{ opacity: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Canvas
                  camera={{ position: [0, 0, 1.8], fov: 45 }}
                  gl={{ alpha: true, antialias: true }}
                  style={{ background: 'transparent', width: '100%', height: '100%' }}
                  dpr={[1, 2]}
                >
                  <Suspense fallback={null}>
                    <Label3DIndicator scrollRef={scrollProgressRef} />
                  </Suspense>
                </Canvas>
              </div>
              <span>01 / Discovery</span>
            </div>
          </div>

          {/* Heading: left-aligned, wraps fluidly and organically */}
          <h2 ref={headingRef} className="discovery-heading">
            <span
              className="discovery-line-mask"
              style={{ display: 'block', overflow: 'hidden', position: 'relative' }}
            >
              <span
                className="discovery-line-content"
                style={{ display: 'block', willChange: 'transform, opacity, filter', opacity: 0 }}
              >
                Every Bean Has a Reason It Ended Up on This List.
              </span>
            </span>
          </h2>

          {/* Content Row: contains left-aligned body text */}
          <div className="discovery-content-row">
            <div ref={bodyRef} className="discovery-body">
              {bodyParagraphs.map((para, idx) => (
                <span
                  key={idx}
                  className="discovery-body-mask"
                  style={{ display: 'block', overflow: 'hidden', position: 'relative', width: '100%' }}
                >
                  <p
                    className="discovery-body-content"
                    style={{ willChange: 'transform, opacity, filter', opacity: 0 }}
                  >
                    {para}
                  </p>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* GPU-Accelerated 3D Beans GLTF Canvas (Absolute Overlay on Desktop, inline flow block on mobile) */}
      <div ref={canvasWrapRef} className="discovery-beans-canvas-wrap">
        <Canvas
          camera={{ position: [0, 0, 5.5], fov: 45 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          style={{ background: 'transparent', width: '100%', height: '100%' }}
          dpr={[1, 2]}
        >
          <Suspense fallback={null}>
            <BeansScene scrollRef={scrollProgressRef} velocityRef={scrollVelocityRef} />
          </Suspense>
        </Canvas>
      </div>

      {/* Section 2: Beans Section */}
      <section
        ref={beansSectionRef}
        id="beans"
        className="beans-section"
      >
        <div className="beans-bg" />
        <div className="beans-container">
          {/* Left Column: Wrapper for Label & Heading */}
          <div className="beans-left-col">
            {/* Label: left-aligned, / THE BEAN, with identical 3D scroll-triggered ring */}
            <div className="beans-label" style={{ opacity: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Canvas
                    camera={{ position: [0, 0, 1.8], fov: 45 }}
                    gl={{ alpha: true, antialias: true }}
                    style={{ background: 'transparent', width: '100%', height: '100%' }}
                    dpr={[1, 2]}
                  >
                    <Suspense fallback={null}>
                      <Label3DIndicator scrollRef={scrollProgressRef} />
                    </Suspense>
                  </Canvas>
                </div>
                <span>/ THE BEAN</span>
              </div>
            </div>

            <h2 ref={beansHeadingRef} className="beans-heading">
              <span style={{ display: 'block', overflow: 'hidden' }}>
                <span className="beans-heading-line" style={{ display: 'block', willChange: 'transform, opacity, filter', opacity: 0 }}>
                  Every Beans Has A Place
                </span>
              </span>
            </h2>
          </div>

          {/* Right Column: Body paragraphs */}
          <div ref={beansBodyRef} className="beans-body">
            <p style={{ willChange: 'transform, opacity, filter', opacity: 0 }}>
              Behind every bag is a farm, a harvest, and a roaster who decided this one was worth sharing.
            </p>
            <p style={{ willChange: 'transform, opacity, filter', opacity: 0 }}>
              Not every story gets told. But every bean here has one.
            </p>
          </div>
        </div>
      </section>
    </div>

    {/* Page Liquid Edge Wipe Transition — solid lifting curtain.
        Rendered OUTSIDE the GSAP-transformed story-wrapper (as a sibling in the
        un-transformed story-reveal-stack) so its position:fixed maps to the real
        viewport; otherwise the curtain edge drifts and leaves a black gap. Driven
        by the Library reveal window and gated by wipeActiveRef. */}
    <WipeTransition scrollRef={revealProgressRef} activeRef={wipeActiveRef} active={true} />
    </>
  );
}
