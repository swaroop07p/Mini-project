import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink } from 'react-router-dom';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';

/**
 * Portal-rendered hover label floating at top layer (z-[9999]) so collapsed
 * sidebar labels never clip inside overflow containers or render behind page sections.
 */
export function FloatingDockTooltip({ anchorRect, visible, label }) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {visible && anchorRect && (
        <motion.div
          initial={{ opacity: 0, x: -6, scale: 0.94 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -4, scale: 0.95 }}
          transition={{ duration: 0.14, ease: 'easeOut' }}
          style={{
            position: 'fixed',
            top: anchorRect.top + anchorRect.height / 2,
            left: Math.max(anchorRect.right + 10, 76),
            transform: 'translateY(-50%)',
            zIndex: 9999,
            pointerEvents: 'none',
          }}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap bg-white/95 dark:bg-[#0d1428]/95 text-slate-900 dark:text-white border border-slate-200/90 dark:border-indigo-400/30 shadow-xl backdrop-blur-md flex items-center gap-2"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-brand-500 to-teal-400 shrink-0" />
          <span>{label}</span>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/**
 * Vertical physics-spring Dock Sidebar Navigation inspired by FloatingDock:
 * - Smooth spring magnification on hover proximity in BOTH expanded and collapsed icon modes.
 * - Uses e.clientY + getBoundingClientRect() so magnification stays accurate regardless of scroll.
 */
export function DockSidebarNav({ items, collapsed = false, onNavigate }) {
  const mouseY = useMotionValue(Infinity);

  return (
    <MotionConfig reducedMotion="user">
      <motion.nav
        aria-label="Workspace navigation"
        onMouseMove={(e) => mouseY.set(e.clientY)}
        onMouseLeave={() => mouseY.set(Infinity)}
        className={`flex-1 overflow-y-auto overflow-x-hidden py-3 flex flex-col ${
          collapsed ? 'items-center px-1.5 gap-1.5' : 'px-3 gap-1'
        }`}
      >
        {items.map((item) => (
          <DockSidebarItem
            key={item.to}
            item={item}
            mouseY={mouseY}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
        ))}
      </motion.nav>
    </MotionConfig>
  );
}

function DockSidebarItem({ item, mouseY, collapsed, onNavigate }) {
  const ref = useRef(null);
  const [hovered, setHovered] = useState(false);
  const [anchorRect, setAnchorRect] = useState(null);

  useEffect(() => {
    setHovered(false);
  }, [collapsed]);

  const Icon = item.icon;

  // Vertical proximity distance from cursor Y to item center Y
  const distance = useTransform(mouseY, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { top: 0, height: 0 };
    return val - bounds.top - bounds.height / 2;
  });

  // Collapsed mode: button circle & icon swell smoothly like FloatingDock
  const collapsedBoxTransform = useTransform(distance, [-125, 0, 125], [38, 54, 38]);
  const collapsedIconTransform = useTransform(distance, [-125, 0, 125], [17, 26, 17]);

  // Expanded mode: row height & icon container scale smoothly on proximity
  const expandedRowTransform = useTransform(distance, [-125, 0, 125], [40, 50, 40]);
  const expandedIconBoxTransform = useTransform(distance, [-125, 0, 125], [30, 40, 30]);
  const expandedIconTransform = useTransform(distance, [-125, 0, 125], [16, 21, 16]);

  const springCfg = { mass: 0.1, stiffness: 165, damping: 13 };
  const collapsedBox = useSpring(collapsedBoxTransform, springCfg);
  const collapsedIcon = useSpring(collapsedIconTransform, springCfg);
  const expandedRowH = useSpring(expandedRowTransform, springCfg);
  const expandedIconBox = useSpring(expandedIconBoxTransform, springCfg);
  const expandedIcon = useSpring(expandedIconTransform, springCfg);

  const handleMouseEnter = () => {
    if (ref.current) {
      setAnchorRect(ref.current.getBoundingClientRect());
    }
    setHovered(true);
  };

  const handleMouseMove = () => {
    if (hovered && ref.current) {
      setAnchorRect(ref.current.getBoundingClientRect());
    }
  };

  if (collapsed) {
    return (
      <>
        <NavLink
          to={item.to}
          onClick={onNavigate}
          aria-label={item.label}
          className="block"
        >
          {({ isActive }) => (
            <motion.div
              ref={ref}
              style={{ width: collapsedBox, height: collapsedBox }}
              onMouseEnter={handleMouseEnter}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHovered(false)}
              className={`relative flex items-center justify-center rounded-2xl transition-colors ${
                isActive
                  ? 'bg-gradient-to-br from-brand-600 via-indigo-600 to-teal-500 text-white shadow-glow'
                  : 'bg-slate-100/90 dark:bg-[#131d33] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/75 hover:border-brand-400/70 dark:hover:border-indigo-400/60 hover:text-brand-600 dark:hover:text-white'
              }`}
            >
              <motion.div
                style={{ width: collapsedIcon, height: collapsedIcon }}
                className="flex items-center justify-center"
              >
                <Icon className="w-full h-full" aria-hidden="true" />
              </motion.div>
            </motion.div>
          )}
        </NavLink>

        <FloatingDockTooltip anchorRect={anchorRect} visible={hovered} label={item.label} />
      </>
    );
  }

  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      aria-label={item.label}
      className="block w-full"
    >
      {({ isActive }) => (
        <motion.div
          ref={ref}
          style={{ height: expandedRowH }}
          whileHover={{ x: 4 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className={`relative flex items-center gap-2.5 px-2.5 rounded-xl text-sm font-medium transition-colors ${
            isActive
              ? 'bg-gradient-to-r from-brand-500/15 to-indigo-500/5 text-brand-700 dark:from-indigo-500/20 dark:to-cyan-500/10 dark:text-indigo-200 font-semibold border border-brand-300/60 dark:border-indigo-400/35 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/90 dark:hover:bg-[#121c33]/85 hover:text-slate-900 dark:hover:text-white border border-transparent hover:border-slate-200/70 dark:hover:border-slate-700/60'
          }`}
        >
          {isActive && (
            <span className="w-1 h-5 rounded-full bg-gradient-to-b from-brand-500 to-teal-400 shrink-0" />
          )}

          <motion.div
            style={{ width: expandedIconBox, height: expandedIconBox }}
            className={`rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              isActive
                ? 'bg-gradient-to-br from-brand-600 to-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-[#131d33] text-slate-600 dark:text-slate-300'
            }`}
          >
            <motion.div
              style={{ width: expandedIcon, height: expandedIcon }}
              className="flex items-center justify-center"
            >
              <Icon className="w-full h-full" aria-hidden="true" />
            </motion.div>
          </motion.div>

          <span className="truncate flex-1">{item.label}</span>
        </motion.div>
      )}
    </NavLink>
  );
}
