import React, { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import BrandLogo from './BrandLogo';

const SVG_WIDTH = 1440;
const RISE_DURATION = 4700;
const HOLD_DURATION = 750;
const TOTAL_CYCLE = RISE_DURATION + HOLD_DURATION;

function buildWavePath(svgHeight, baseY, amplitude, wavelength, phase, secondaryAmp) {
  const step = 18;
  let d = `M 0 ${svgHeight + 50} `;

  for (let x = 0; x <= SVG_WIDTH; x += step) {
    const primary = Math.sin((x / wavelength) * Math.PI * 2 + phase) * amplitude;
    const secondary =
      Math.sin((x / (wavelength * 0.55)) * Math.PI * 2 - phase * 0.65) * secondaryAmp;
    const y = baseY + primary + secondary;
    d += `L ${x} ${y.toFixed(2)} `;
  }

  d += `L ${SVG_WIDTH} ${svgHeight + 50} Z`;
  return d;
}

/**
 * Light- & dark-theme animated footer modeled after footer.html:
 * displays concise platform info + public homepage navbar links above a
 * full-width liquid-filled condensed wordmark ("QUESTION INTELLIGENCE SYSTEM").
 */
export default function LiquidWordmarkFooter({ modelVersion = '2.0.0', isAuthenticated = false }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const rawId = useId().replace(/:/g, '');
  const gradFrontId = `qis-liquid-front-${rawId}`;
  const gradBackId = `qis-liquid-back-${rawId}`;
  const textDefId = `qis-wordmark-def-${rawId}`;
  const maskId = `qis-liquid-mask-${rawId}`;

  const svgRef = useRef(null);
  const maskRef = useRef(null);
  const heroWordmarkRef = useRef(null);
  const ghostWordmarkRef = useRef(null);
  const waveBackRef = useRef(null);
  const waveFrontRef = useRef(null);

  useEffect(() => {
    const svgEl = svgRef.current;
    const maskEl = maskRef.current;
    const heroWordmark = heroWordmarkRef.current;
    const ghostWordmark = ghostWordmarkRef.current;
    const waveBack = waveBackRef.current;
    const waveFront = waveFrontRef.current;

    if (!svgEl || !maskEl || !heroWordmark || !ghostWordmark || !waveBack || !waveFront) {
      return undefined;
    }

    let svgHeight = 280;
    let rafId = null;
    let startTime = null;
    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = Boolean(motionQuery?.matches);

    const drawStaticFull = () => {
      const staticY = svgHeight * 0.25;
      waveBack.setAttribute('d', buildWavePath(svgHeight, staticY - 4, 10, 1080, 1.9, 2.5));
      waveFront.setAttribute('d', buildWavePath(svgHeight, staticY + 2, 12, 940, 0.5, 3));
    };

    const fitWordmarkToViewBox = () => {
      heroWordmark.removeAttribute('transform');
      let bbox;
      try {
        bbox = ghostWordmark.getBBox();
      } catch {
        return;
      }
      if (!bbox.width || !bbox.height) return;

      const targetWidth = SVG_WIDTH - 24;
      const uniformScale = targetWidth / bbox.width;

      const padY = 18;
      const renderedHeight = bbox.height * uniformScale;
      svgHeight = Math.max(120, Math.ceil(renderedHeight + padY * 2));

      svgEl.setAttribute('viewBox', `0 0 ${SVG_WIDTH} ${svgHeight}`);
      maskEl.setAttribute('height', String(svgHeight));

      const cx = bbox.x + bbox.width / 2;
      const cy = bbox.y + bbox.height / 2;

      heroWordmark.setAttribute(
        'transform',
        `translate(${(SVG_WIDTH / 2).toFixed(2)}, ${(svgHeight / 2).toFixed(2)}) scale(${uniformScale.toFixed(4)}) translate(${(-cx).toFixed(2)}, ${(-cy).toFixed(2)})`
      );

      if (prefersReducedMotion) {
        drawStaticFull();
      }
    };

    const animateLiquid = (timestamp) => {
      if (prefersReducedMotion) {
        drawStaticFull();
        rafId = null;
        return;
      }

      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const cyclePos = elapsed % TOTAL_CYCLE;

      const progress = Math.min(cyclePos / RISE_DURATION, 1);
      const eased =
        progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      const startY = svgHeight + 24;
      const endY = -30;
      const currentY = startY - eased * (startY - endY);

      const settleFactor = progress > 0.9 ? 1 - (progress - 0.9) * 5 : 1;
      const ampScale = Math.max(0.35, settleFactor);

      const phaseFront = elapsed * 0.0023;
      const phaseBack = -elapsed * 0.0017 + 1.9;

      waveBack.setAttribute(
        'd',
        buildWavePath(svgHeight, currentY - 5, 16 * ampScale, 1080, phaseBack, 3.5 * ampScale)
      );
      waveFront.setAttribute(
        'd',
        buildWavePath(svgHeight, currentY + 2, 18 * ampScale, 940, phaseFront, 4 * ampScale)
      );

      if (!document.hidden) {
        rafId = requestAnimationFrame(animateLiquid);
      } else {
        rafId = null;
      }
    };

    const onVisibilityChange = () => {
      if (!document.hidden && !prefersReducedMotion && rafId === null) {
        rafId = requestAnimationFrame(animateLiquid);
      } else if (document.hidden && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const onMotionChange = (e) => {
      prefersReducedMotion = e.matches;
      if (prefersReducedMotion) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        drawStaticFull();
      } else if (rafId === null && !document.hidden) {
        rafId = requestAnimationFrame(animateLiquid);
      }
    };

    fitWordmarkToViewBox();
    let cancelled = false;
    const onFontLoad = () => {
      if (!cancelled) fitWordmarkToViewBox();
    };
    if (document.fonts?.ready) {
      document.fonts.ready.then(onFontLoad);
    }
    document.fonts?.addEventListener?.('loadingdone', onFontLoad);

    window.addEventListener('resize', fitWordmarkToViewBox);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener?.('change', onMotionChange);

    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(animateLiquid);
    } else {
      drawStaticFull();
    }

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      document.fonts?.removeEventListener?.('loadingdone', onFontLoad);
      window.removeEventListener('resize', fitWordmarkToViewBox);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener?.('change', onMotionChange);
    };
  }, []);

  return (
    <footer
      aria-label="Question Intelligence System"
      className="relative w-full overflow-hidden border-t border-slate-200/80 dark:border-slate-700/80 bg-white/85 dark:bg-[#181c25]/95 backdrop-blur-md transition-colors duration-300"
      style={{
        backgroundImage: isDark
          ? 'radial-gradient(circle at 50% 100%, rgba(34, 211, 238, 0.1) 0%, rgba(24, 28, 37, 0) 68%)'
          : 'radial-gradient(circle at 50% 100%, rgba(14, 165, 233, 0.11) 0%, rgba(248, 250, 252, 0) 68%)',
      }}
    >
      {/* Subtle film-grain overlay matching footer.html */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.045] dark:opacity-[0.055]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Top Row: Compact Title / Subtitle + Public Home Navbar Links */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-5 border-b border-slate-200/70 dark:border-slate-700/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex w-6 h-6 rounded-lg bg-gradient-to-br from-brand-600 via-indigo-600 to-teal-500 items-center justify-center text-white shadow-sm">
              <BrandLogo className="w-3.5 h-3.5" />
            </span>
            <p className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
              Question Intelligence System
            </p>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#2a3140] border border-slate-200/80 dark:border-slate-600/80 text-slate-600 dark:text-indigo-300">
              v{modelVersion}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Explainable Bloom&apos;s Taxonomy &amp; Engineering Assessment Intelligence · CogBench (CC BY 4.0)
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <a href="#analyzer" className="hover:text-brand-600 hover:underline  dark:hover:text-cyan-300 transition-colors">
            Analyzer
          </a>
          <a href="#how-it-works" className="hover:text-brand-600 hover:underline  dark:hover:text-cyan-300 transition-colors">
            How It Works
          </a>
          <a href="#bloom-framework" className="hover:text-brand-600 hover:underline  dark:hover:text-cyan-300 transition-colors">
            Bloom&apos;s Taxonomy
          </a>
          <a href="#workspace" className="hover:text-brand-600 hover:underline  dark:hover:text-cyan-300 transition-colors">
            Educator Workspace
          </a>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-600" aria-hidden="true">
            |
          </span>
          {isAuthenticated ? (
            <Link to="/dashboard" className="font-semibold text-brand-600 dark:text-cyan-300 hover:underline">
              Workspace
            </Link>
          ) : (
            <>
              <Link to="/login" className="font-semibold hover:text-brand-600 dark:hover:text-cyan-300 transition-colors">
                Login
              </Link>
              <Link to="/signup" className="font-semibold text-brand-600 dark:text-cyan-300 hover:underline">
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </div>

      {/* Liquid Animated Condensed Wordmark Stage */}
      <div className="relative z-10 w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-5 pb-4 sm:pb-6 select-none">
        <svg
          ref={svgRef}
          className="w-full h-auto block overflow-visible transition-all duration-300"
          style={{
            filter: isDark
              ? 'drop-shadow(0 0 26px rgba(103, 232, 249, 0.14))'
              : 'drop-shadow(0 6px 18px rgba(2, 132, 199, 0.14))',
          }}
          viewBox="0 0 1440 280"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Question Intelligence System"
        >
          <defs>
            {/* Front Liquid Gradient (adapted crisp sky/indigo in Light, luminous cyan in Dark) */}
            <linearGradient id={gradFrontId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={isDark ? '#e0faff' : '#38bdf8'} />
              <stop offset="35%" stopColor={isDark ? '#80f2ff' : '#0ea5e9'} />
              <stop offset="75%" stopColor={isDark ? '#4de2f7' : '#0284c7'} />
              <stop offset="100%" stopColor={isDark ? '#22d3ee' : '#4338ca'} />
            </linearGradient>

            {/* Back Liquid Gradient (depth wave layer) */}
            <linearGradient id={gradBackId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop
                offset="0%"
                stopColor={isDark ? '#67e8f9' : '#7dd3fc'}
                stopOpacity={isDark ? 0.42 : 0.55}
              />
              <stop
                offset="100%"
                stopColor={isDark ? '#0891b2' : '#0369a1'}
                stopOpacity={isDark ? 0.34 : 0.4}
              />
            </linearGradient>

            {/* Shared Tall Architectural Condensed Wordmark Definition */}
            <text
              ref={heroWordmarkRef}
              id={textDefId}
              x="0"
              y="0"
              textAnchor="middle"
              style={{
                fontFamily: "'Big Shoulders Display', Impact, 'Arial Narrow', sans-serif",
                fontWeight: 800,
                fontSize: '160px',
                letterSpacing: '0.03em',
              }}
            >
              QUESTION INTELLIGENCE SYSTEM
            </text>

            {/* Vector Mask clipping animated liquid waves cleanly inside letterforms */}
            <mask
              ref={maskRef}
              id={maskId}
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width={SVG_WIDTH}
              height="280"
            >
              <use href={`#${textDefId}`} fill="#ffffff" />
            </mask>
          </defs>

          {/* 1. Ghosted Architectural Wordmark Outline */}
          <use
            ref={ghostWordmarkRef}
            href={`#${textDefId}`}
            style={{
              fill: isDark ? 'rgba(207, 250, 254, 0.03)' : 'rgba(2, 132, 199, 0.045)',
              stroke: isDark ? 'rgba(207, 250, 254, 0.16)' : 'rgba(15, 23, 42, 0.16)',
              strokeWidth: '1.25px',
              vectorEffect: 'non-scaling-stroke',
            }}
          />

          {/* 2. Clipped Dual-Layer Animated Liquid Wave */}
          <g mask={`url(#${maskId})`}>
            <path ref={waveBackRef} fill={`url(#${gradBackId})`} />
            <path ref={waveFrontRef} fill={`url(#${gradFrontId})`} />
          </g>
        </svg>
      </div>
    </footer>
  );
}
