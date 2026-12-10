import { EPSILON } from './constants';
import { cleanZero } from './format';

export type Vec2 = readonly [number, number];

export type SpanKind2D = 'origin' | 'line' | 'plane';

export interface SpanAnalysis2D {
  kind: SpanKind2D;
  dimension: 0 | 1 | 2;
  isLinearlyIndependent: boolean;
  /** Signed area det([v1 v2]) = x1*y2 - y1*x2 */
  determinant: number;
  /** Unit direction vector when kind === 'line' */
  direction?: Vec2;
  /** Scalar k such that v2 = k * v1 when v1 != 0 and kind === 'line' */
  dependenceRatio?: number;
}

export function add2(a: Vec2, b: Vec2): Vec2 {
  return [cleanZero(a[0] + b[0]), cleanZero(a[1] + b[1])];
}

export function sub2(a: Vec2, b: Vec2): Vec2 {
  return [cleanZero(a[0] - b[0]), cleanZero(a[1] - b[1])];
}

export function scale2(v: Vec2, scalar: number): Vec2 {
  return [cleanZero(v[0] * scalar), cleanZero(v[1] * scalar)];
}

export function dot2(a: Vec2, b: Vec2): number {
  return cleanZero(a[0] * b[0] + a[1] * b[1]);
}

/**
 * 2D determinant det([a b]) = a_x * b_y - a_y * b_x (signed parallelogram area).
 */
export function det2(a: Vec2, b: Vec2): number {
  return cleanZero(a[0] * b[1] - a[1] * b[0]);
}

export function norm2(v: Vec2): number {
  return cleanZero(Math.hypot(v[0], v[1]));
}

export function isZero2(v: Vec2, eps = EPSILON): boolean {
  return Math.hypot(v[0], v[1]) < eps;
}

export function normalize2(v: Vec2, eps = EPSILON): Vec2 | null {
  const len = Math.hypot(v[0], v[1]);
  if (len < eps) return null;
  return [cleanZero(v[0] / len), cleanZero(v[1] / len)];
}

export function lerp2(a: Vec2, b: Vec2, t: number): Vec2 {
  return [
    cleanZero(a[0] + (b[0] - a[0]) * t),
    cleanZero(a[1] + (b[1] - a[1]) * t),
  ];
}

export function linearCombination2(
  c1: number,
  v1: Vec2,
  c2: number,
  v2: Vec2,
): Vec2 {
  return add2(scale2(v1, c1), scale2(v2, c2));
}

/**
 * Analyzes the span and linear independence of two 2D vectors {v1, v2}.
 */
export function analyzeSpan2D(v1: Vec2, v2: Vec2, eps = EPSILON): SpanAnalysis2D {
  const v1Zero = isZero2(v1, eps);
  const v2Zero = isZero2(v2, eps);
  const determinant = det2(v1, v2);

  if (v1Zero && v2Zero) {
    return {
      kind: 'origin',
      dimension: 0,
      isLinearlyIndependent: false,
      determinant: 0,
    };
  }

  if (Math.abs(determinant) >= eps) {
    return {
      kind: 'plane',
      dimension: 2,
      isLinearlyIndependent: true,
      determinant,
    };
  }

  // Degenerate 1D span: at least one vector is non-zero, and det([v1 v2]) == 0
  const ref = !v1Zero ? v1 : v2;
  const direction = normalize2(ref, eps) ?? [1, 0];

  let dependenceRatio: number | undefined;
  if (!v1Zero) {
    dependenceRatio =
      Math.abs(v1[0]) >= Math.abs(v1[1])
        ? cleanZero(v2[0] / v1[0])
        : cleanZero(v2[1] / v1[1]);
  }

  return {
    kind: 'line',
    dimension: 1,
    isLinearlyIndependent: false,
    determinant: 0,
    direction,
    dependenceRatio,
  };
}

/**
 * Sums an arbitrary list of 2D vectors.
 */
export function sumVectors2(vectors: readonly Vec2[]): Vec2 {
  let sx = 0;
  let sy = 0;
  for (const [x, y] of vectors) {
    sx += x;
    sy += y;
  }
  return [cleanZero(sx), cleanZero(sy)];
}

/**
 * Analyzes the span and linear independence of an arbitrary list of 2D vectors {v1, ..., vn}.
 */
export function analyzeSpan2DMany(
  vectors: readonly Vec2[],
  eps = EPSILON,
): SpanAnalysis2D {
  const firstNonZero = vectors.find((v) => !isZero2(v, eps));
  if (!firstNonZero) {
    return {
      kind: 'origin',
      dimension: 0,
      isLinearlyIndependent: false,
      determinant: 0,
    };
  }

  // Check if any vector is not collinear with firstNonZero
  let nonZeroDet = 0;
  for (const v of vectors) {
    const d = det2(firstNonZero, v);
    if (Math.abs(d) >= eps) {
      nonZeroDet = d;
      break;
    }
  }

  if (Math.abs(nonZeroDet) >= eps) {
    // Spans R^2 (dimension 2). Linearly independent iff there are exactly 2 vectors.
    return {
      kind: 'plane',
      dimension: 2,
      isLinearlyIndependent: vectors.length === 2,
      determinant: vectors.length === 2 ? det2(vectors[0], vectors[1]) : nonZeroDet,
    };
  }

  // All vectors lie on the 1D line spanned by firstNonZero.
  // Linearly independent iff there is exactly 1 non-zero vector.
  const direction = normalize2(firstNonZero, eps) ?? [1, 0];
  return {
    kind: 'line',
    dimension: 1,
    isLinearlyIndependent: vectors.length === 1,
    determinant: 0,
    direction,
  };
}

/**
 * Solves c1 * v1 + c2 * v2 = target when {v1, v2} are linearly independent.
 * Returns null if the vectors are linearly dependent.
 */
export function solveLinearCombination2D(
  v1: Vec2,
  v2: Vec2,
  target: Vec2,
  eps = EPSILON,
): readonly [number, number] | null {
  const d = det2(v1, v2);
  if (Math.abs(d) < eps) return null;
  const c1 = cleanZero(det2(target, v2) / d);
  const c2 = cleanZero(det2(v1, target) / d);
  return [c1, c2];
}
