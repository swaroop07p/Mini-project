import React from 'react';
import { motion } from 'motion/react';

/**
 * Traveling light beam tracing the rounded border of a card container.
 * Uses cross-browser content-box/border-box mask exclusion compatible with Tailwind v3.
 */
export function BorderBeam({
  className = '',
  size = 90,
  delay = 0,
  duration = 6,
  colorFrom = '#38bdf8',
  colorTo = '#818cf8',
  transition,
  style,
  reverse = false,
  initialOffset = 0,
  borderWidth = 1.5,
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none !m-0 absolute inset-0 rounded-[inherit] overflow-hidden"
      style={{
        padding: `${borderWidth}px`,
        WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMaskComposite: 'xor',
        mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        maskComposite: 'exclude',
      }}
    >
      <motion.div
        className={`absolute aspect-square motion-reduce:hidden ${className}`}
        style={{
          width: size,
          background: `linear-gradient(to left, ${colorFrom}, ${colorTo}, transparent)`,
          offsetPath: `rect(0 auto auto 0 round ${size}px)`,
          ...style,
        }}
        initial={{ offsetDistance: `${initialOffset}%` }}
        animate={{
          offsetDistance: reverse
            ? [`${100 - initialOffset}%`, `${-initialOffset}%`]
            : [`${initialOffset}%`, `${100 + initialOffset}%`],
        }}
        transition={{
          repeat: Infinity,
          ease: 'linear',
          duration,
          delay: -delay,
          ...transition,
        }}
      />
    </div>
  );
}

export default BorderBeam;
