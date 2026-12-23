import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';

// Rich spectrum of aurora hue rotations (Violet, Teal-Cyan, Magenta-Rose, Indigo, Emerald, Gold-Orchid)
const AURORA_HUES = [0, -66, 62, -30, 128, -125, 185];

let _auroraInstanceCounter = 0;

function pickInitialHueIndex(pathname, seedKey = '', hueOffset = 0) {
  let hash = 0;
  const combo = `${pathname}:${seedKey}`;
  for (let i = 0; i < combo.length; i += 1) {
    hash = (hash * 31 + combo.charCodeAt(i)) >>> 0;
  }
  const slot = _auroraInstanceCounter++;
  const rand = Math.floor(Math.random() * AURORA_HUES.length);
  return Math.abs(hash + slot * 2 + rand + hueOffset) % AURORA_HUES.length;
}

function AuroraSky({ hue, isSecondary }) {
  const reduceMotion = useReducedMotion();

  if (isSecondary) {
    return (
      <motion.span
        className="absolute inset-0 overflow-hidden rounded-full bg-white/95 dark:bg-[#2f3747]/95 transition-colors"
        initial={false}
        animate={{ filter: `hue-rotate(${hue}deg)` }}
        transition={{ duration: reduceMotion ? 0 : 0.48 }}
      >
        <motion.span
          className="absolute -inset-x-[30%] -top-[30%] -bottom-[10%] blur-[4px] opacity-35 dark:opacity-20"
          style={{
            background:
              'radial-gradient(ellipse 35% 26% at 28% 82%, #7dd3fc, #6366f188 45%, transparent 85%), radial-gradient(ellipse 40% 44% at 72% 110%, #f0abfc, #8b5cf670 62%, transparent 90%), radial-gradient(ellipse 24% 55% at 85% 30%, #38bdf866, transparent 85%)',
          }}
          animate={
            reduceMotion ? undefined : { x: ['-12%', '11%'], rotate: [7, -6] }
          }
          transition={{
            duration: 4.8,
            repeat: Infinity,
            repeatType: 'reverse',
            ease: 'easeInOut',
          }}
        />
      </motion.span>
    );
  }

  return (
    <motion.span
      className="absolute inset-0 overflow-hidden rounded-full bg-[radial-gradient(ellipse_at_50%_115%,#8034cd,#301966_42%,#140d33_76%)] shadow-[inset_0_1px_5px_#c69fff85]"
      initial={false}
      animate={{ filter: `hue-rotate(${hue}deg)` }}
      transition={{ duration: reduceMotion ? 0 : 0.48 }}
    >
      <motion.span
        className="absolute -inset-x-[30%] -top-[30%] -bottom-[10%] blur-[2px]"
        style={{
          background:
            'radial-gradient(ellipse 35% 22% at 33% 85%,#8cfafa,#4789ffb3 42%,transparent 84%), radial-gradient(ellipse 37% 41% at 69% 115%,#fff 24%,#fb8dff 41%,#ab41ff80 66%,transparent 91%), radial-gradient(ellipse 20% 60% at 83% 33%,#fd8bff73,transparent 85%)',
        }}
        animate={
          reduceMotion ? undefined : { x: ['-12%', '11%'], rotate: [7, -6] }
        }
        transition={{
          duration: 4.8,
          repeat: Infinity,
          repeatType: 'reverse',
          ease: 'easeInOut',
        }}
      />
    </motion.span>
  );
}

const SIZE_CLASSES = {
  '2xs': 'min-h-[26px] px-2 py-0.5 text-[11px] gap-1',
  xs: 'min-h-[28px] px-2.5 py-1 text-[11px] gap-1.5',
  sm: 'min-h-[36px] px-3.5 py-1.5 text-xs gap-1.5',
  md: 'min-h-[44px] px-5 py-2 text-xs sm:text-sm gap-2',
  lg: 'min-h-[48px] px-6 py-2.5 text-sm gap-2',
};

/**
 * Unified Aurora Shimmer button supporting both react-router `<Link>` navigation (`to`)
 * and interactive `<button>` controls, adapted for both light & dark themes.
 */
export function AuroraButton({
  to,
  variant = 'primary',
  size = 'md',
  tone = 'default',
  active = false,
  hueOffset = 0,
  shimmerDuration = '2.4s',
  disabled = false,
  className = '',
  children,
  onClick,
  ...rest
}) {
  const reduceMotion = useReducedMotion();
  const location = useLocation();
  const isSecondary = variant === 'secondary' && !active;

  const [{ index, origin }, setSky] = useState(() => ({
    index: pickInitialHueIndex(location.pathname, to || '', hueOffset),
    origin: { x: '50%', y: '50%' },
  }));

  const currentHue = AURORA_HUES[index % AURORA_HUES.length];

  function handleTrigger(event) {
    if (disabled) {
      event.preventDefault();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const point =
      event.detail === 0 || !rect.width
        ? { x: '50%', y: '50%' }
        : {
            x: `${(100 * (event.clientX - rect.left)) / rect.width}%`,
            y: `${(100 * (event.clientY - rect.top)) / rect.height}%`,
          };
    setSky((prev) => ({ index: prev.index + 1, origin: point }));
    if (onClick) onClick(event);
  }

  let outerShadow =
    'shadow-[0_2px_4px_rgba(10,9,48,0.24),0_9px_24px_-8px_rgba(135,85,255,0.72),0_-4px_18px_-9px_rgba(115,207,255,0.65)]';
  let outerBg = 'bg-gradient-to-r from-[#90deff] via-[#7255ed] to-[#ffbfe5]';
  let shimmerConic =
    'conic-gradient(from 0deg, transparent 0deg, #dcffff 36deg, #a78bfa 72deg, transparent 110deg, transparent 360deg)';
  let textToneClass = 'text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]';

  if (isSecondary) {
    if (tone === 'rose') {
      outerShadow = 'shadow-sm dark:shadow-[0_2px_8px_-2px_rgba(15,23,42,0.45)]';
      outerBg =
        'bg-rose-200/90 hover:bg-rose-300/90 dark:bg-rose-500/45 dark:hover:bg-rose-500/65';
      textToneClass =
        'text-rose-700 dark:text-rose-200 dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.65)]';
    } else if (tone === 'emerald') {
      outerShadow = 'shadow-sm dark:shadow-[0_2px_8px_-2px_rgba(15,23,42,0.45)]';
      outerBg =
        'bg-emerald-200/90 hover:bg-emerald-300/90 dark:bg-emerald-500/45 dark:hover:bg-emerald-500/65';
      textToneClass =
        'text-emerald-700 dark:text-emerald-200 dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.65)]';
    } else {
      outerShadow = 'shadow-sm dark:shadow-[0_2px_8px_-2px_rgba(15,23,42,0.45)]';
      outerBg =
        'bg-slate-200/90 hover:bg-indigo-300/80 dark:bg-slate-500/65 dark:hover:bg-indigo-400/55';
      textToneClass =
        'text-slate-800 dark:text-slate-100 dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.65)]';
    }
  }

  const displayClass =
    className.includes('w-full') || className.includes('flex-1') ? 'flex' : 'inline-flex';
  const stateClasses = disabled
    ? 'opacity-50 pointer-events-none cursor-not-allowed'
    : 'motion-safe:hover:-translate-y-px motion-safe:active:scale-[.96] cursor-pointer';

  const padClass = isSecondary ? 'p-[1.2px]' : 'p-[1.8px]';
  const sharedOuterClass = `group relative isolate ${displayClass} items-center justify-center rounded-full ${padClass} overflow-hidden select-none transition-[transform,box-shadow,background-color,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500 motion-reduce:transition-none ${stateClasses} ${outerBg} ${outerShadow} ${className}`;

  const innerContent = (
    <>
      {/* Rotating Shimmer Conic Sweep only on primary & active buttons */}
      {!isSecondary && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
          style={{ '--shimmer-duration': shimmerDuration }}
        >
          <span
            className="aurora-shimmer-rotor absolute left-1/2 top-1/2 aspect-square w-[220%] -translate-x-1/2 -translate-y-1/2"
            style={{
              background: shimmerConic,
              animationPlayState: disabled ? 'paused' : 'running',
            }}
          />
        </span>
      )}

      {/* Inner Aurora Sky Surface */}
      <span
        className={`relative isolate z-10 flex w-full h-full items-center justify-center overflow-hidden rounded-full font-semibold tracking-tight whitespace-nowrap ${textToneClass} ${
          SIZE_CLASSES[size] || SIZE_CLASSES.md
        }`}
      >
        <span aria-hidden="true" className="absolute inset-0 -z-10">
          <AuroraSky hue={currentHue} isSecondary={isSecondary} />
          {index > 0 && !reduceMotion && !disabled && (
            <motion.span
              key={index}
              className="absolute size-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,transparent_70%,#93eaff55_92%,#ffffff99_99%,transparent)]"
              style={{ left: origin.x, top: origin.y }}
              initial={{ scale: 0.02, opacity: 0.9 }}
              animate={{ scale: 1, opacity: 0 }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
            />
          )}
        </span>

        {/* Subtle twinkling star specks inside primary & active pills */}
        {!isSecondary && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 size-[1.5px] rounded-full shadow-[-68px_18px_1px_#fff,-54px_9px_#b7edff,-26px_40px_1px_#fff,-13px_6px_#fffb,5px_35px_#e7bcff,20px_11px_#fff9,43px_39px_1px_#fff,54px_16px_1px_#fff,64px_30px_#b1ffff,30px_5px_1px_white] motion-safe:animate-pulse"
          />
        )}

        <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
          {children}
        </span>
      </span>
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        onClick={handleTrigger}
        aria-disabled={disabled || undefined}
        className={sharedOuterClass}
        {...rest}
      >
        {innerContent}
      </Link>
    );
  }

  return (
    <button
      type={rest.type || 'button'}
      disabled={disabled}
      onClick={handleTrigger}
      className={sharedOuterClass}
      {...rest}
    >
      {innerContent}
    </button>
  );
}

export default AuroraButton;
