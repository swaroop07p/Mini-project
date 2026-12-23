import React, { useEffect, useRef } from 'react';
import { useTheme } from '../contexts/ThemeContext';

const CONFIG = {
  hexRadius: 36, // Size of each flat-top hexagon (center to vertex)
  hoverRadius: 195, // Radius around cursor that glows (~3 hex rings)
  hoverFalloff: 1.75, // Smoothness of radial falloff
  hoverEaseIn: 0.18, // Speed at which hovered cells light up
  hoverEaseOut: 0.055, // Trail fade-out speed after cursor moves away
  ambientDensity: 0.075, // Fraction of cells glowing ambiently at any time
  ambientMinDur: 2400, // Shortest ambient pulse duration (ms)
  ambientMaxDur: 5600, // Longest ambient pulse duration (ms)
};

// Dark & Light palettes from animation.html (smoothly interpolated during theme switches)
const THEMES = {
  dark: {
    bgInner: [34, 39, 49],
    bgOuter: [22, 26, 34],
    gridStroke: [125, 145, 175, 0.14],
    glowStroke: [125, 211, 252],
    glowFill: [96, 185, 235],
    bloomColor: [110, 200, 248],
    fillEdgeAlpha: 0.15,
    fillMidAlpha: 0.045,
    fillCenterAlpha: 0.008,
    strokeBaseAlpha: 0.5,
    outerHaloAlpha: 0.085,
  },
  light: {
    bgInner: [250, 252, 255],
    bgOuter: [232, 241, 250],
    gridStroke: [30, 82, 138, 0.095],
    glowStroke: [56, 174, 232],
    glowFill: [72, 188, 244],
    bloomColor: [72, 188, 244],
    fillEdgeAlpha: 0.12,
    fillMidAlpha: 0.035,
    fillCenterAlpha: 0.005,
    strokeBaseAlpha: 0.48,
    outerHaloAlpha: 0.07,
  },
};

const HEX_ANGLES = Array.from({ length: 6 }, (_, i) => (Math.PI / 3) * i);
const HEX_COS = HEX_ANGLES.map(Math.cos);
const HEX_SIN = HEX_ANGLES.map(Math.sin);

const lerp = (a, b, t) => a + (b - a) * t;
const lerpRGB = (c1, c2, t) => [
  Math.round(lerp(c1[0], c2[0], t)),
  Math.round(lerp(c1[1], c2[1], t)),
  Math.round(lerp(c1[2], c2[2], t)),
];

function getBlendedTheme(t) {
  const d = THEMES.dark;
  const l = THEMES.light;
  return {
    bgInner: lerpRGB(d.bgInner, l.bgInner, t),
    bgOuter: lerpRGB(d.bgOuter, l.bgOuter, t),
    gridStrokeRGB: lerpRGB(d.gridStroke, l.gridStroke, t),
    gridStrokeA: lerp(d.gridStroke[3], l.gridStroke[3], t),
    glowStroke: lerpRGB(d.glowStroke, l.glowStroke, t),
    glowFill: lerpRGB(d.glowFill, l.glowFill, t),
    bloomColor: lerpRGB(d.bloomColor, l.bloomColor, t),
    fillEdgeAlpha: lerp(d.fillEdgeAlpha, l.fillEdgeAlpha, t),
    fillMidAlpha: lerp(d.fillMidAlpha, l.fillMidAlpha, t),
    fillCenterAlpha: lerp(d.fillCenterAlpha, l.fillCenterAlpha, t),
    strokeBaseAlpha: lerp(d.strokeBaseAlpha, l.strokeBaseAlpha, t),
    outerHaloAlpha: lerp(d.outerHaloAlpha, l.outerHaloAlpha, t),
  };
}

/**
 * Full-viewport interactive honeycomb canvas background rendered once at the app root.
 * Automatically interpolates palette colors cleanly between light and dark modes.
 */
export default function HoneycombBackground() {
  const { theme } = useTheme();
  const canvasRef = useRef(null);
  const targetThemeMixRef = useRef(theme === 'light' ? 1 : 0);
  const redrawStaticRef = useRef(null);

  useEffect(() => {
    targetThemeMixRef.current = theme === 'light' ? 1 : 0;
    if (redrawStaticRef.current) {
      redrawStaticRef.current();
    }
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let cells = [];
    let baseGridPath = new Path2D();
    let currentThemeMix = targetThemeMixRef.current;
    let rafId = null;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = Boolean(motionQuery?.matches);

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
    };

    function triggerPulse(cell, startTime) {
      cell.isPulsing = true;
      cell.pulseStart = startTime;
      cell.pulseDuration =
        CONFIG.ambientMinDur + Math.random() * (CONFIG.ambientMaxDur - CONFIG.ambientMinDur);
      cell.pulsePeak = 0.2 + Math.random() * 0.35;
    }

    function buildHexGrid() {
      const R = CONFIG.hexRadius;
      const hexHeight = Math.sqrt(3) * R;
      const horizStep = 1.5 * R;
      const vertStep = hexHeight;

      const cols = Math.ceil(width / horizStep) + 3;
      const rows = Math.ceil(height / vertStep) + 3;

      cells = [];
      baseGridPath = new Path2D();

      for (let col = -1; col < cols; col += 1) {
        const x = col * horizStep;
        const yOffset = col & 1 ? vertStep * 0.5 : 0;

        for (let row = -1; row < rows; row += 1) {
          const y = row * vertStep + yOffset;
          const path = new Path2D();

          for (let i = 0; i < 6; i += 1) {
            const vx = x + R * HEX_COS[i];
            const vy = y + R * HEX_SIN[i];
            if (i === 0) {
              path.moveTo(vx, vy);
              baseGridPath.moveTo(vx, vy);
            } else {
              path.lineTo(vx, vy);
              baseGridPath.lineTo(vx, vy);
            }
          }
          path.closePath();
          baseGridPath.closePath();

          cells.push({
            x,
            y,
            path,
            hoverGlow: 0,
            ambientGlow: 0,
            pulseStart: 0,
            pulseDuration: 0,
            pulsePeak: 0,
            isPulsing: false,
          });
        }
      }

      if (!prefersReducedMotion) {
        const now = performance.now();
        const initialCount = Math.floor(cells.length * CONFIG.ambientDensity);
        for (let i = 0; i < initialCount; i += 1) {
          const cell = cells[Math.floor(Math.random() * cells.length)];
          if (cell && !cell.isPulsing) {
            triggerPulse(cell, now - Math.random() * 2500);
          }
        }
      }
    }

    function drawBackground(palette) {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(cx, cy) || 1;
      const bgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
      bgGrad.addColorStop(0, `rgb(${palette.bgInner.join(',')})`);
      bgGrad.addColorStop(1, `rgb(${palette.bgOuter.join(',')})`);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);
    }

    function drawGlowingCell(cell, intensity, palette) {
      const R = CONFIG.hexRadius;
      const [fr, fg, fb] = palette.glowFill;
      const [sr, sg, sb] = palette.glowStroke;
      const [br, bg, bb] = palette.bloomColor;

      // 1. Hollow inner-edge glow (bright near borders, transparent at center)
      const innerGrad = ctx.createRadialGradient(cell.x, cell.y, R * 0.08, cell.x, cell.y, R);
      innerGrad.addColorStop(0, `rgba(${fr}, ${fg}, ${fb}, ${palette.fillCenterAlpha * intensity})`);
      innerGrad.addColorStop(0.55, `rgba(${fr}, ${fg}, ${fb}, ${palette.fillMidAlpha * intensity})`);
      innerGrad.addColorStop(1, `rgba(${fr}, ${fg}, ${fb}, ${palette.fillEdgeAlpha * intensity})`);

      ctx.fillStyle = innerGrad;
      ctx.fill(cell.path);

      // 2. Soft outer aura stroke
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = `rgba(${br}, ${bg}, ${bb}, ${palette.outerHaloAlpha * intensity})`;
      ctx.stroke(cell.path);

      // 3. Crisp bright perimeter border
      ctx.save();
      if (intensity > 0.25) {
        ctx.shadowColor = `rgba(${br}, ${bg}, ${bb}, ${0.32 * intensity})`;
        ctx.shadowBlur = 6 * intensity;
      }
      ctx.lineWidth = 1.15 + 0.35 * intensity;
      ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, ${palette.strokeBaseAlpha * intensity})`;
      ctx.stroke(cell.path);
      ctx.restore();
    }

    function renderStaticFrame() {
      currentThemeMix = targetThemeMixRef.current;
      const palette = getBlendedTheme(currentThemeMix);
      drawBackground(palette);
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${palette.gridStrokeRGB.join(',')}, ${palette.gridStrokeA})`;
      ctx.stroke(baseGridPath);
    }

    redrawStaticRef.current = () => {
      if (prefersReducedMotion) {
        renderStaticFrame();
      }
    };

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildHexGrid();
      if (prefersReducedMotion) {
        renderStaticFrame();
      }
    }

    function animate(now) {
      if (prefersReducedMotion) {
        renderStaticFrame();
        rafId = null;
        return;
      }

      const targetMix = targetThemeMixRef.current;
      if (Math.abs(targetMix - currentThemeMix) > 0.001) {
        currentThemeMix += (targetMix - currentThemeMix) * 0.08;
      } else {
        currentThemeMix = targetMix;
      }

      const palette = getBlendedTheme(currentThemeMix);

      // 1. Draw subtle radial background
      drawBackground(palette);

      // 2. Draw resting base honeycomb mesh in a single batched stroke
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${palette.gridStrokeRGB.join(',')}, ${palette.gridStrokeA})`;
      ctx.stroke(baseGridPath);

      // 3. Update ambient pulses & cursor hover states
      let activePulseCount = 0;
      const hoverR = CONFIG.hoverRadius;
      const hoverRSq = hoverR * hoverR;
      const cellsToRender = [];

      for (let i = 0; i < cells.length; i += 1) {
        const cell = cells[i];

        if (cell.isPulsing) {
          const elapsed = now - cell.pulseStart;
          if (elapsed >= cell.pulseDuration) {
            cell.isPulsing = false;
            cell.ambientGlow = 0;
          } else {
            activePulseCount += 1;
            const progress = elapsed / cell.pulseDuration;
            cell.ambientGlow = Math.sin(progress * Math.PI) * cell.pulsePeak;
          }
        }

        let targetHover = 0;
        if (pointer.active) {
          const dx = cell.x - pointer.x;
          const dy = cell.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < hoverRSq) {
            const norm = 1 - Math.sqrt(distSq) / hoverR;
            targetHover = Math.pow(norm, CONFIG.hoverFalloff) * 0.7;
          }
        }

        const ease = targetHover > cell.hoverGlow ? CONFIG.hoverEaseIn : CONFIG.hoverEaseOut;
        cell.hoverGlow += (targetHover - cell.hoverGlow) * ease;
        if (cell.hoverGlow < 0.004) cell.hoverGlow = 0;

        const combined = Math.min(
          1,
          Math.max(cell.hoverGlow, cell.ambientGlow) +
            Math.min(cell.hoverGlow, cell.ambientGlow) * 0.25
        );

        if (combined > 0.015) {
          cellsToRender.push({ cell, intensity: combined });
        }
      }

      const desiredPulses = Math.max(8, Math.floor(cells.length * CONFIG.ambientDensity));
      if (activePulseCount < desiredPulses && Math.random() < 0.22) {
        const candidate = cells[Math.floor(Math.random() * cells.length)];
        if (candidate && !candidate.isPulsing) {
          triggerPulse(candidate, now);
        }
      }

      cellsToRender.sort((a, b) => a.intensity - b.intensity);
      for (let i = 0; i < cellsToRender.length; i += 1) {
        drawGlowingCell(cellsToRender[i].cell, cellsToRender[i].intensity, palette);
      }

      if (!document.hidden) {
        rafId = requestAnimationFrame(animate);
      } else {
        rafId = null;
      }
    }

    const onMouseMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onPointerDeactivate = () => {
      pointer.active = false;
    };

    const onTouchMove = (e) => {
      if (e.touches.length > 0) {
        pointer.x = e.touches[0].clientX;
        pointer.y = e.touches[0].clientY;
        pointer.active = true;
      }
    };

    const onVisibilityChange = () => {
      if (!document.hidden && !prefersReducedMotion && rafId === null) {
        rafId = requestAnimationFrame(animate);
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
        renderStaticFrame();
      } else if (rafId === null && !document.hidden) {
        rafId = requestAnimationFrame(animate);
      }
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onPointerDeactivate);
    window.addEventListener('blur', onPointerDeactivate);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onPointerDeactivate);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener?.('change', onMotionChange);

    resize();
    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      redrawStaticRef.current = null;
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onPointerDeactivate);
      window.removeEventListener('blur', onPointerDeactivate);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onPointerDeactivate);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener?.('change', onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0 print:hidden"
    />
  );
}
