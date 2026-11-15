import { useEffect, useRef, useCallback } from 'react';
import { FiArrowRight, FiArrowDown, FiMapPin, FiClock } from 'react-icons/fi';
import { formatScheduleSummary } from '../utils/schedule';
import './ImmersiveHero.css';

const TOTAL_FRAMES = 198;

function getFramePath(index) {
  return `/immersive/ezgif-frame-${String(index).padStart(3, '0')}.jpg`;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default function ImmersiveHero({ settings, onExploreMenu }) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const framesRef = useRef(new Array(TOTAL_FRAMES + 1));
  const currentFrameRef = useRef(1);
  const metricsRef = useRef({
    vh: 800,
    heroTop: 0,
    heroHeight: 2400,
    canvasW: 1280,
    canvasH: 800,
    dpr: 1,
  });

  const syncCanvasDimensions = useCallback(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const vh = window.innerHeight || 800;
    const rect = section.getBoundingClientRect();
    const heroTop = rect.top + (window.scrollY || window.pageYOffset || 0);
    const heroHeight = section.offsetHeight || vh * 3;

    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || vh;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxW = Math.round(width * dpr);
    const pxH = Math.round(height * dpr);

    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }

    const ctx = canvas.getContext('2d', { alpha: false });
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctxRef.current = ctx;
    }

    metricsRef.current = {
      vh,
      heroTop,
      heroHeight,
      canvasW: width,
      canvasH: height,
      dpr,
    };
  }, []);

  const drawFrame = useCallback((frameNumber) => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    let img = framesRef.current[frameNumber];
    if (!img) {
      for (let d = 1; d < 30 && !img; d++) {
        img = framesRef.current[frameNumber - d] || framesRef.current[frameNumber + d];
      }
    }
    if (!img) return;

    const { canvasW: width, canvasH: height } = metricsRef.current;
    const imgAspect = img.naturalWidth / img.naturalHeight;
    let drawW = width;
    let drawH = width / imgAspect;
    if (drawH < height) {
      drawH = height;
      drawW = height * imgAspect;
    }
    const x = Math.round((width - drawW) / 2);
    const y = Math.round((height - drawH) / 2);
    ctx.drawImage(img, x, y, Math.round(drawW), Math.round(drawH));
  }, []);

  useEffect(() => {
    let cancelled = false;
    syncCanvasDimensions();

    const load = (idx) => {
      const image = new Image();
      image.src = getFramePath(idx);
      image
        .decode()
        .then(() => {
          if (cancelled) return;
          framesRef.current[idx] = image;
          if (idx === currentFrameRef.current) drawFrame(idx);
        })
        .catch(() => {});
    };

    for (let i = 1; i <= 16; i++) load(i);
    const timer = setTimeout(() => {
      for (let i = 17; i <= TOTAL_FRAMES; i++) load(i);
    }, 50);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [drawFrame, syncCanvasDimensions]);

  useEffect(() => {
    let ticking = false;
    let rafId = null;

    const update = () => {
      ticking = false;
      const section = sectionRef.current;
      if (!section) return;

      const { vh, heroTop, heroHeight } = metricsRef.current;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const scrolled = scrollY - heroTop;

      // Sticky stage stays at top: 0 from scrolled = 0 up to heroEnd (200vh)
      const heroEnd = Math.max(1, heroHeight - vh);
      // Frames 1 -> 198 complete right as #menu reaches top: 0 behind the opaque canvas (165vh)
      const morphStart = Math.max(1, heroEnd - vh * 0.35);

      const progress = clamp(scrolled / morphStart, 0, 1);
      const rawMorph = clamp((scrolled - morphStart) / Math.max(1, heroEnd - morphStart), 0, 1);
      const easedMorph = rawMorph * rawMorph * (3 - 2 * rawMorph);

      section.style.setProperty('--hero-progress', progress.toFixed(4));
      section.style.setProperty('--hero-morph', easedMorph.toFixed(4));
      section.classList.toggle('is-intro-hidden', progress > 0.24);
      section.classList.toggle('is-canvas-done', rawMorph >= 0.999);

      const frame = clamp(
        Math.round(progress * (TOTAL_FRAMES - 1)) + 1,
        1,
        TOTAL_FRAMES
      );
      if (frame !== currentFrameRef.current) {
        currentFrameRef.current = frame;
        drawFrame(frame);
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        rafId = requestAnimationFrame(update);
      }
    };

    const onResize = () => {
      syncCanvasDimensions();
      drawFrame(currentFrameRef.current);
      update();
    };

    syncCanvasDimensions();
    update();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [drawFrame, syncCanvasDimensions]);

  return (
    <section className="hero" ref={sectionRef} aria-label="Chilies and Pepperoni">
      <div className="hero-stage">
        <canvas ref={canvasRef} className="hero-canvas" />
        <div className="hero-shade" />

        <div className="hero-content-wrap">
          <div className="hero-intro">
            <div className="hero-pill-badge">
              <span className="hero-pill-dot" />
              <span>Freshly Cooked &amp; Dispatched Across Accra</span>
            </div>

            <h1 className="hero-intro-title">
              Wok-Fired Noodles, Smoky Jollof &amp; Loaded Fried Rice.
            </h1>

            <p className="hero-intro-text">
              {settings?.tagline ||
                'Prepared fresh to order in Ring Road Central with house chili oil, beef pepperoni, and rich Ghanaian spices.'}
            </p>

            <div className="hero-intro-actions">
              <button
                type="button"
                className="hero-btn-primary"
                onClick={onExploreMenu}
              >
                <span>Order Online Now</span>
                <FiArrowRight aria-hidden="true" />
              </button>
              <a href="#about" className="hero-btn-secondary">
                Hours &amp; Delivery Zones
              </a>
            </div>

            <div className="hero-meta-strip">
              <div className="hero-meta-item">
                <FiMapPin aria-hidden="true" />
                <span>
                  {settings?.location_address || 'Plot 22, Ring Road Central, Accra'}
                </span>
              </div>
              <div className="hero-meta-item">
                <FiClock aria-hidden="true" />
                <span>{formatScheduleSummary(settings)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="hero-scroll-cue" aria-hidden="true">
          <FiArrowDown />
        </div>
      </div>
    </section>
  );
}
