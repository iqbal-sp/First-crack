'use client';

import { useRef, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import CremaScene from './CremaScene';
import { heroScrollProgress } from '@/lib/heroScrollProgress';
import { TRANSITION_CONFIG } from '@/lib/config';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export default function Hero() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollRef = useRef(0);
  const [isHeroActive, setIsHeroActive] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Sync scroll locking with Lenis when hamburger menu is active
  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).lenis) {
      if (isMenuOpen) {
        (window as any).lenis.stop();
      } else {
        (window as any).lenis.start();
      }
    }
  }, [isMenuOpen]);

  // Ensure scroll is unlocked when component unmounts
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && (window as any).lenis) {
        (window as any).lenis.start();
      }
    };
  }, []);

  // GSAP Hover Animation Handlers for Hamburger Button Bars
  const handleMouseEnter = () => {
    if (isMenuOpen) return;
    gsap.to('.menu-toggle .bar:first-child', {
      x: -4,
      width: '24px',
      duration: 0.35,
      ease: 'power2.out',
    });
    gsap.to('.menu-toggle .bar:last-child', {
      x: 4,
      width: '24px',
      duration: 0.35,
      ease: 'power2.out',
    });
  };

  const handleMouseLeave = () => {
    if (isMenuOpen) return;
    gsap.to('.menu-toggle .bar:first-child', {
      x: 0,
      width: '24px',
      duration: 0.35,
      ease: 'power2.out',
    });
    gsap.to('.menu-toggle .bar:last-child', {
      x: 0,
      width: '16px',
      duration: 0.35,
      ease: 'power2.out',
    });
  };

  // Animate hamburger to 'X' morph cleanly with GSAP to avoid conflicts with hover animations
  useEffect(() => {
    if (isMenuOpen) {
      gsap.to('.menu-toggle .bar:first-child', {
        y: 5,
        rotation: 45,
        x: 0,
        width: '24px',
        duration: 0.4,
        ease: 'power2.out',
      });
      gsap.to('.menu-toggle .bar:last-child', {
        y: -5,
        rotation: -45,
        x: 0,
        width: '24px',
        duration: 0.4,
        ease: 'power2.out',
      });
    } else {
      gsap.to('.menu-toggle .bar:first-child', {
        y: 0,
        rotation: 0,
        x: 0,
        width: '24px',
        duration: 0.4,
        ease: 'power2.out',
      });
      gsap.to('.menu-toggle .bar:last-child', {
        y: 0,
        rotation: 0,
        x: 0,
        width: '16px',
        duration: 0.4,
        ease: 'power2.out',
      });
    }
  }, [isMenuOpen]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Track scroll progress → fed to crema shader as u_scroll
      ScrollTrigger.create({
        trigger: wrapperRef.current,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          scrollRef.current = self.progress;
          heroScrollProgress.current = self.progress; // shared with WipeTransition

          // Hide sticky container once transition is fully complete to prevent clipping of elements behind it
          const completionPoint = Math.min(0.99, TRANSITION_CONFIG.scrollSpeed / 2.0);
          const active = self.progress < completionPoint;
          if (!active) {
            gsap.set('#hero', { visibility: 'hidden' });
          } else {
            gsap.set('#hero', { visibility: 'visible' });
          }
          setIsHeroActive(active);
        },
      });

      // Overlay text: fades out as fluid rises over it
      gsap.to(overlayRef.current, {
        opacity: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: wrapperRef.current,
          start: 'top top',
          end: '40% top',
          scrub: true,
        },
      });

      // SplitText-style animation using CSS masking and GSAP character animation with premium Shared Axis Z (Scale + Blur) exit
      if (headingRef.current) {
        const chars = headingRef.current.querySelectorAll('.char');
        gsap.to(chars, {
          scrollTrigger: {
            trigger: wrapperRef.current,
            start: "top top",    // Mulai saat user mulai scroll
            end: "25% top",      // Selesai saat scroll mencapai 25% tinggi layar
            scrub: 1,            // Menambahkan efek peredam (smoothing) 1 detik sehingga sangat smooth mengikuti kecepatan scroll
          },
          ease: "power1.inOut",  // Transisi kurva yang lebih halus (slow start, slow end)
          scale: 1.08,           // Animasi Shared Axis Z: Teks beranjak mendekat (zoom in) memberikan efek kedalaman ruang (depth)
          opacity: 0,
          filter: "blur(6px)",   // Efek blur lembut premium saat teks memudar keluar
          stagger: 0.01,         // Stagger halus agar huruf bergerak mengalir
          willChange: "transform, opacity, filter"
        });
      }

      // Animating the footer labels with the exact same trigger, timing, and animation style
      const footerLabels = wrapperRef.current?.querySelectorAll('.field-note, .scroll-cue');
      if (footerLabels && footerLabels.length > 0) {
        gsap.to(footerLabels, {
          scrollTrigger: {
            trigger: wrapperRef.current,
            start: "top top",
            end: "5% top",
            scrub: 1,
          },
          ease: "power1.inOut",
          y: -60,
          opacity: 0,
          stagger: 0.05,
          willChange: "transform, opacity"
        });
      }
    });

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="hero-wrapper"
      style={{ height: '200vh', position: 'relative' }}
    >
      <section id="hero" className="hero">
        <div className="hero-canvas">

          <Canvas
            dpr={[1, 2]}
            camera={{ position: [0, 0, 1], near: 0.1, far: 10 }}
            gl={{
              antialias: false,
              alpha: true,
              powerPreference: 'high-performance',
            }}
          >
            <CremaScene scrollRef={scrollRef} />
          </Canvas>

        </div>

        <div ref={overlayRef} className="hero-overlay">
          <nav className="nav-bar">
            <a href="/" className="nav-logo">First Crack</a>
            
            {/* Desktop Navigation Links */}
            <div className="nav-links">
              <a href="/">Home</a>
              <a href="#library">Library</a>
              <a href="/about">About</a>
            </div>

            {/* Mobile Hamburger Toggle Button */}
            <button 
              className={`menu-toggle ${isMenuOpen ? 'is-active' : ''}`}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              aria-label="Toggle menu"
            >
              <span className="bar"></span>
              <span className="bar"></span>
            </button>
          </nav>

          <h1 ref={headingRef} className="hero-headline quote">
            <span className="split-line" style={{ display: 'inline-block' }}>
              {"Beans, slowly collected.".split("").map((char, idx) => (
                <span key={idx} className="char" style={{ display: 'inline-block' }}>
                  {char === " " ? "\u00A0" : char}
                </span>
              ))}
            </span>
            <br />
            <span className="split-line" style={{ display: 'inline-block' }}>
              {"From the archipelago.".split("").map((char, idx) => (
                <span key={idx} className="char" style={{ display: 'inline-block' }}>
                  {char === " " ? "\u00A0" : char}
                </span>
              ))}
            </span>
          </h1>

          <div className="hero-footer">
            <div className="field-note">06°S 106°E / 07 ENTRIES / 2026</div>
            <div className="scroll-cue">
              <span>Scroll Down</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="scroll-arrow"
              >
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <polyline points="19 12 12 19 5 12"></polyline>
              </svg>
            </div>
          </div>
        </div>

        {/* Mobile Full-Screen Glassmorphic Menu Overlay */}
        <div className={`mobile-menu-overlay ${isMenuOpen ? 'is-open' : ''}`}>
          <div className="mobile-menu-content">
            <div className="mobile-menu-header">
              <span className="mobile-menu-close" onClick={() => setIsMenuOpen(false)}>
                Close
              </span>
            </div>
            <div className="mobile-menu-links">
              <a href="/" onClick={() => setIsMenuOpen(false)}>Home</a>
              <a href="#library" onClick={() => setIsMenuOpen(false)}>Library</a>
              <a href="/about" onClick={() => setIsMenuOpen(false)}>About</a>
            </div>
            <div className="mobile-menu-footer">
              <div className="mobile-menu-note">06°S 106°E / 2026</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
