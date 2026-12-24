/**
 * Curved liquid edge geometry extracted and adapted from Orbis edge.ts.
 * Builds a single 100x100 SVG path using 28 Catmull-Rom control rows so the
 * cyan welcome panel sweeps across the card in a smooth uneven wave.
 */

export const K = 150;

const CW = 900;
const CH = 560;
const CX = 96;
const CY = 140;
const RAD = 349;

function arcX(y) {
  const dy = (y / 100) * CH - CY;
  const x =
    Math.abs(dy) <= RAD
      ? CX + Math.sqrt(RAD * RAD - dy * dy)
      : CX - (Math.abs(dy) - RAD) * 3;
  return (x / CW) * 100;
}

export const ROWS = Array.from({ length: 28 }, (_, i) => -8 + (i * 116) / 27);
const BASE = ROWS.map(arcX);
const FULL = BASE.map((x) => (x + 44 + Math.sqrt((x - 44) ** 2 + 36)) / 2);

const f = (n) => n.toFixed(2);

function spline(pts) {
  let d = '';
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

export function panelPath(T, fill) {
  const base = (i) => BASE[i] + (fill ? fill[i] * (FULL[i] - BASE[i]) : 0);
  const right = ROWS.map((y, i) => [base(i) + T[i], y]);
  const left = ROWS.map((y, i) => [100 - base(i) - K + T[i], y]).reverse();
  return `M${f(right[0][0])} ${f(right[0][1])}${spline(right)} L${f(left[0][0])} ${f(left[0][1])}${spline(left)} Z`;
}

export const restPath = (travel) => panelPath(ROWS.map(() => travel));

export function rowOffsets() {
  const a = Math.random() * Math.PI * 2;
  const raw = ROWS.map((_, i) => Math.sin(a + i * 0.13));
  const lo = Math.min(...raw);
  const hi = Math.max(...raw);
  return raw.map((v) => (hi === lo ? 0.5 : (v - lo) / (hi - lo)));
}
