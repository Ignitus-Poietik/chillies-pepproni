import React, { useEffect, useRef, useState } from 'react';

const TOTAL_FRAMES = 198;

function getFrameUrl(index) {
  const padded = String(index).padStart(3, '0');
  return `/immersive/ezgif-frame-${padded}.jpg`;
}

export default function ImmersiveHero({ settings, onExploreMenu }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [currentFrameNum, setCurrentFrameNum] = useState(1);
  const [imagesLoadedCount, setImagesLoadedCount] = useState(0);
  const [isPlayingAuto, setIsPlayingAuto] = useState(false);

  // Cache preloaded Image objects
  const imagesCache = useRef([]);
  const animFrameId = useRef(null);
  const autoPlayTimer = useRef(null);

  // Progressive preloading
  useEffect(() => {
    imagesCache.current = new Array(TOTAL_FRAMES + 1);

    // 1. Immediately load the first 5 frames for instant render
    let loadedSoFar = 0;
    const loadFrame = (idx) => {
      const img = new Image();
      img.src = getFrameUrl(idx);
      img.onload = () => {
        imagesCache.current[idx] = img;
        loadedSoFar++;
        setImagesLoadedCount((prev) => Math.min(TOTAL_FRAMES, prev + 1));
        if (idx === 1 && canvasRef.current) {
          drawFrame(1);
        }
      };
      img.onerror = () => {
        // Fallback or retry
      };
    };

    for (let i = 1; i <= Math.min(10, TOTAL_FRAMES); i++) {
      loadFrame(i);
    }

    // 2. Preload remaining frames in batches so network isn't choked
    const idleCallback = window.requestIdleCallback || ((cb) => setTimeout(cb, 100));
    const token = idleCallback(() => {
      for (let i = 11; i <= TOTAL_FRAMES; i++) {
        loadFrame(i);
      }
    });

    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(token);
    };
  }, []);

  const drawFrame = (frameIndex) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let img = imagesCache.current[frameIndex];
    if (!img || !img.complete) {
      // Find closest loaded frame if this one isn't ready yet
      for (let offset = 1; offset < 20; offset++) {
        if (frameIndex - offset >= 1 && imagesCache.current[frameIndex - offset]?.complete) {
          img = imagesCache.current[frameIndex - offset];
          break;
        }
        if (frameIndex + offset <= TOTAL_FRAMES && imagesCache.current[frameIndex + offset]?.complete) {
          img = imagesCache.current[frameIndex + offset];
          break;
        }
      }
    }

    if (!img || !img.complete) return;

    const dpr = window.devicePixelRatio || 1;
    const displayWidth = canvas.clientWidth;
    const displayHeight = canvas.clientHeight;

    if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
      canvas.width = displayWidth * dpr;
      canvas.height = displayHeight * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Cover calculation
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const canvasRatio = displayWidth / displayHeight;

    let renderW, renderH, renderX, renderY;

    if (canvasRatio > imgRatio) {
      renderW = displayWidth;
      renderH = displayWidth / imgRatio;
      renderX = 0;
      renderY = (displayHeight - renderH) / 2;
    } else {
      renderH = displayHeight;
      renderW = displayHeight * imgRatio;
      renderX = (displayWidth - renderW) / 2;
      renderY = 0;
    }

    ctx.clearRect(0, 0, displayWidth, displayHeight);
    ctx.drawImage(img, renderX, renderY, renderW, renderH);

    // Vignette and contrast gradient overlay
    const gradient = ctx.createRadialGradient(
      displayWidth / 2, displayHeight / 2, displayWidth * 0.2,
      displayWidth / 2, displayHeight / 2, displayWidth * 0.8
    );
    gradient.addColorStop(0, 'rgba(10, 10, 12, 0.25)');
    gradient.addColorStop(1, 'rgba(5, 5, 8, 0.85)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, displayWidth, displayHeight);

    ctx.restore();
  };

  // Scroll handler
  useEffect(() => {
    const handleScroll = () => {
      if (isPlayingAuto) return;
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const containerHeight = containerRef.current.offsetHeight;
      const windowHeight = window.innerHeight;

      // Progress through the pinned section
      const totalScrollable = containerHeight - windowHeight;
      if (totalScrollable <= 0) return;

      const currentScroll = -rect.top;
      const rawProgress = currentScroll / totalScrollable;
      const clampedProgress = Math.max(0, Math.min(1, rawProgress));

      setScrollProgress(clampedProgress);

      const frameIdx = Math.min(
        TOTAL_FRAMES,
        Math.max(1, Math.round(clampedProgress * (TOTAL_FRAMES - 1)) + 1)
      );

      setCurrentFrameNum(frameIdx);

      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
      animFrameId.current = requestAnimationFrame(() => {
        drawFrame(frameIdx);
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', () => drawFrame(currentFrameNum));
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', () => drawFrame(currentFrameNum));
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [isPlayingAuto, currentFrameNum]);

  // Optional Auto-play simulation
  useEffect(() => {
    if (!isPlayingAuto) {
      if (autoPlayTimer.current) clearInterval(autoPlayTimer.current);
      return;
    }

    autoPlayTimer.current = setInterval(() => {
      setCurrentFrameNum((prev) => {
        const next = prev >= TOTAL_FRAMES ? 1 : prev + 1;
        setScrollProgress((next - 1) / (TOTAL_FRAMES - 1));
        drawFrame(next);
        return next;
      });
    }, 45);

    return () => {
      if (autoPlayTimer.current) clearInterval(autoPlayTimer.current);
    };
  }, [isPlayingAuto]);

  return (
    <section className="immersive-hero-wrapper" ref={containerRef}>
      <div className="immersive-sticky-stage">
        <canvas ref={canvasRef} className="immersive-canvas" />

        {/* Ambient Top Glow */}
        <div className="hero-glow-layer" />

        {/* Dynamic Overlays that react to scroll progress */}
        <div className="hero-content-container">
          {/* Phase 1: 0% to 35% */}
          <div
            className={`hero-story-phase phase-intro ${
              scrollProgress < 0.35 ? 'phase-active' : 'phase-inactive'
            }`}
          >
            <div className="hero-badge">
              <span className="badge-flame">🔥</span>
              <span>Authentic Flame Wok & Smoke Kitchen</span>
              <span className="badge-pill">Accra</span>
            </div>

            <h1 className="hero-headline">
              CHILIES &amp; <span className="text-gradient-fire">PEPPERONI</span>
            </h1>

            <p className="hero-tagline">
              Fiery Noodles &amp; Smoky Jollof Crafted for Big Appetites
            </p>

            <div className="hero-cta-group">
              <button
                type="button"
                className="btn-primary btn-glow"
                onClick={onExploreMenu}
              >
                <span>🔥 Order Now</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  const el = document.getElementById('about');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <span>Our Story</span>
              </button>
            </div>

            <div className="scroll-indicator">
              <span className="scroll-arrow">↓</span>
              <span className="scroll-text">Scroll to experience the flame</span>
            </div>
          </div>

          {/* Phase 2: 35% to 70% */}
          <div
            className={`hero-story-phase phase-craft ${
              scrollProgress >= 0.35 && scrollProgress < 0.7
                ? 'phase-active'
                : 'phase-inactive'
            }`}
          >
            <div className="hero-mini-pill">FLAME-SEALS &amp; CRISPY BITES</div>
            <h2 className="phase-title">
              Smoked Beef Pepperoni &amp; Wok-Tossed Chili Heat
            </h2>
            <p className="phase-desc">
              Every box is cooked to order over roaring flames with fresh habanero,
              savory beef pepperoni coins, and artisanal spice crisps.
            </p>

            <div className="hero-feature-pills">
              <span className="feature-pill">🌶️ Signature Chili Crunch</span>
              <span className="feature-pill">🥩 Premium Beef Pepperoni</span>
              <span className="feature-pill">🍲 Firewood Party Jollof</span>
            </div>
          </div>

          {/* Phase 3: 70% to 100% */}
          <div
            className={`hero-story-phase phase-cta ${
              scrollProgress >= 0.7 ? 'phase-active' : 'phase-inactive'
            }`}
          >
            <div className="hero-mini-pill highlight-green">KITCHEN FIRING UP</div>
            <h2 className="phase-title">
              Ready to Savor the Sensation?
            </h2>
            <p className="phase-desc">
              Freshly prepared noodles, spicy jollof bowls, and chilled hibiscus zobo
              delivered straight to your doorstep across Accra.
            </p>
            <div className="hero-cta-group">
              <button
                type="button"
                className="btn-primary btn-glow"
                onClick={onExploreMenu}
              >
                <span>🚀 Explore Full Menu</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Immersive Scrubber / Control Bar */}
        <div className="immersive-bottom-bar">
          <div className="frame-counter">
            <span className="frame-dot"></span>
            <span className="frame-label">
              FRAME {String(currentFrameNum).padStart(3, '0')} / {TOTAL_FRAMES}
            </span>
          </div>

          <div className="frame-progress-track">
            <div
              className="frame-progress-fill"
              style={{ width: `${scrollProgress * 100}%` }}
            />
          </div>

          <button
            type="button"
            className="btn-autoplay-toggle"
            onClick={() => setIsPlayingAuto(!isPlayingAuto)}
            title={isPlayingAuto ? 'Pause animation' : 'Auto-play sequence'}
          >
            {isPlayingAuto ? '⏸️ Pause' : '▶️ Play'}
          </button>
        </div>
      </div>
    </section>
  );
}
