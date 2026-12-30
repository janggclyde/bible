'use client';

import { useEffect, useRef } from 'react';
import type { MediaAsset, ThemeId } from '@/types/verbum';

interface AmbientMotionLayerProps {
  asset: MediaAsset;
  theme: ThemeId;
  active: boolean;
  nearActive?: boolean;
  paused: boolean;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

const DRIFT_CLASS: Record<MediaAsset['driftPreset'], string> = {
  'zoom-in-up': 'animate-kb-zoom-in-up',
  'zoom-in-left': 'animate-kb-zoom-in-left',
  'pan-right': 'animate-kb-pan-right',
  'float-slow': 'animate-kb-float-slow',
};

export function AmbientMotionLayer({
  asset,
  theme,
  active,
  nearActive = false,
  paused,
}: AmbientMotionLayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync silent ambient looping video playback with active slide, pause toggle, and reduced motion
  useEffect(() => {
    const video = videoRef.current;
    if (!video || asset.kind !== 'video') return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (active && !paused && !prefersReduced) {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay may be deferred on low-power mode; poster remains seamlessly visible
        });
      }
    } else {
      video.pause();
    }
  }, [active, paused, asset.kind]);

  // Delicate GPU-light atmospheric particle & volumetric light overlay on active card
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = theme === 'parchment' ? 16 : 26;
    const particles: Particle[] = Array.from({ length: count }, (_, idx) => {
      const seed = (idx + 1) * 137.5;
      return {
        x: ((seed * 13) % 100) / 100 * width,
        y: ((seed * 29) % 100) / 100 * height,
        r:
          asset.atmosphere === 'candle-glow'
            ? 1.4 + (idx % 4) * 0.9
            : 1 + (idx % 3) * 0.85,
        vx: (Math.sin(seed) * 0.14),
        vy:
          asset.atmosphere === 'still-water'
            ? -0.06 - (idx % 3) * 0.04
            : -0.14 - (idx % 4) * 0.06,
        alpha: 0.14 + (idx % 5) * 0.06,
        phase: seed,
      };
    });

    const isParchment = theme === 'parchment';
    const baseRgb =
      isParchment
        ? '168, 125, 58'
        : asset.atmosphere === 'still-water'
          ? '214, 232, 238'
          : asset.atmosphere === 'stained-light'
            ? '242, 206, 138'
            : '246, 220, 160';

    let t = 0;

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Soft breathing volumetric glow
      if (!isParchment) {
        const glowY = height * (0.24 + Math.sin(t * 0.008) * 0.03);
        const glowX = width * (0.5 + Math.cos(t * 0.006) * 0.06);
        const grad = ctx.createRadialGradient(
          glowX,
          glowY,
          8,
          glowX,
          glowY,
          Math.max(width, height) * 0.52,
        );
        const pulse = 0.09 + Math.sin(t * 0.02) * 0.025;
        grad.addColorStop(0, `rgba(${baseRgb}, ${pulse.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      for (const p of particles) {
        if (!paused) {
          p.x += p.vx + Math.sin(t * 0.012 + p.phase) * 0.12;
          p.y += p.vy;
          if (p.y < -12) {
            p.y = height + 12;
            p.x = ((p.x + width * 0.37) % width);
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }
        const shimmer = 0.55 + 0.45 * Math.sin(t * 0.025 + p.phase);
        const a = p.alpha * shimmer * (isParchment ? 0.55 : 0.9);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${baseRgb}, ${a.toFixed(3)})`;
        ctx.fill();
      }

      if (!paused) {
        t += 1;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [active, paused, theme, asset.atmosphere]);

  const mediaOpacity =
    theme === 'classical'
      ? 'opacity-95'
      : theme === 'dark'
        ? 'opacity-20 saturate-50'
        : 'opacity-15 sepia saturate-50 contrast-90';

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      data-motion-paused={paused ? 'true' : 'false'}
      aria-hidden="true"
    >
      {/* Base theme backdrop */}
      <div
        className={`absolute inset-0 transition-colors duration-500 ${
          theme === 'parchment'
            ? 'bg-gradient-to-b from-[#F7F0E0] via-[#F2E7D1] to-[#E9DBC0] parchment-grain'
            : theme === 'dark'
              ? 'bg-gradient-to-b from-[#13110E] via-[#0E0C0A] to-[#0A0807] dark-grain'
              : ''
        }`}
        style={
          theme === 'classical'
            ? {
                background: `linear-gradient(170deg, ${asset.accentFrom} 0%, ${asset.accentTo} 100%)`,
              }
            : undefined
        }
      />

      {/* Real looping silent ambient MP4 or animated CC0 museum sacred artwork */}
      {asset.kind === 'video' ? (
        <video
          ref={videoRef}
          src={asset.src}
          poster={asset.poster}
          muted
          loop
          playsInline
          preload={active ? 'auto' : nearActive ? 'metadata' : 'none'}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${mediaOpacity}`}
        />
      ) : (
        <img
          src={asset.src}
          alt=""
          loading={active ? 'eager' : 'lazy'}
          fetchPriority={active ? 'high' : 'low'}
          decoding="async"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${DRIFT_CLASS[asset.driftPreset]} ${mediaOpacity}`}
        />
      )}

      {/* Subtle volumetric light beam wash */}
      {theme !== 'parchment' && (
        <div
          className="animate-light-breathe absolute -top-24 -left-16 h-[58%] w-[125%] rounded-full blur-3xl"
          style={{
            background:
              theme === 'classical'
                ? 'radial-gradient(ellipse at 35% 30%, rgba(240, 206, 134, 0.22), transparent 68%)'
                : 'radial-gradient(ellipse at 50% 25%, rgba(216, 181, 107, 0.14), transparent 65%)',
          }}
        />
      )}

      {/* Live canvas atmospheric dust motes & candle shimmer */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
      />

      {/* Editorial readability scrims tuned per theme */}
      {theme === 'classical' && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(12,9,7,0.72) 0%, rgba(12,9,7,0.34) 26%, rgba(12,9,7,0.52) 56%, rgba(10,8,6,0.88) 100%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 48%, rgba(14,10,7,0.38) 0%, rgba(10,8,6,0.62) 100%)',
            }}
          />
        </>
      )}

      {theme === 'dark' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 35%, rgba(216,181,107,0.06) 0%, rgba(10,9,8,0.68) 72%)',
          }}
        />
      )}

      {theme === 'parchment' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 45%, rgba(251,245,233,0.72) 0%, rgba(235,222,196,0.86) 100%)',
          }}
        />
      )}
    </div>
  );
}
