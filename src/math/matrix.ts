import { EPSILON } from './constants';
import { cleanZero } from './format';
import type { Vec2 } from './vector';

/**
 * 2x2 matrix stored in column-major order:
 * columns [c1, c2] where c1 = T(i-hat) = [a, c]^T and c2 = T(j-hat) = [b, d]^T.
 *
 * Matrix layout:
 * [ c1[0]  c2[0] ]   [ a  b ]
 * [ c1[1]  c2[1] ] = [ c  d ]
 */
export interface Mat2 {
  readonly col1: Vec2;
  readonly col2: Vec2;
}

export const IDENTITY_2: Mat2 = {
  col1: [1, 0],
  col2: [0, 1],
};

export function mat2FromRows(
  a: number,
  b: number,
  c: number,
  d: number,
): Mat2 {
  return {
    col1: [cleanZero(a), cleanZero(c)],
    col2: [cleanZero(b), cleanZero(d)],
  };
}

export function mat2FromColumns(col1: Vec2, col2: Vec2): Mat2 {
  return {
    col1: [cleanZero(col1[0]), cleanZero(col1[1])],
    col2: [cleanZero(col2[0]), cleanZero(col2[1])],
  };
}

/**
 * Applies 2x2 matrix M to 2D vector v:
 * M * v = v[0] * col1 + v[1] * col2
 */
export function mulMat2Vec2(m: Mat2, v: Vec2): Vec2 {
  return [
    cleanZero(m.col1[0] * v[0] + m.col2[0] * v[1]),
    cleanZero(m.col1[1] * v[0] + m.col2[1] * v[1]),
  ];
}

/**
 * Computes matrix product A * B (representing applying B first, then A).
 * Columns of (A * B) are [A * B.col1, A * B.col2].
 */
export function mulMat2(a: Mat2, b: Mat2): Mat2 {
  return {
    col1: mulMat2Vec2(a, b.col1),
    col2: mulMat2Vec2(a, b.col2),
  };
}

/**
 * Determinant of a 2x2 matrix: det([c1 c2]) = c1_x * c2_y - c1_y * c2_x
 */
export function detMat2(m: Mat2): number {
  return cleanZero(m.col1[0] * m.col2[1] - m.col1[1] * m.col2[0]);
}

/**
 * Trace of a 2x2 matrix: a + d = col1[0] + col2[1]
 */
export function traceMat2(m: Mat2): number {
  return cleanZero(m.col1[0] + m.col2[1]);
}

/**
 * Checks whether a 2x2 matrix is singular (|det(M)| < EPSILON).
 */
export function isSingularMat2(m: Mat2, eps = EPSILON): boolean {
  return Math.abs(detMat2(m)) < eps;
}

/**
 * Checks whether two 2x2 matrices are equal entry-wise within EPSILON.
 */
export function areMat2Equal(a: Mat2, b: Mat2, eps = EPSILON): boolean {
  return (
    Math.abs(a.col1[0] - b.col1[0]) < eps &&
    Math.abs(a.col1[1] - b.col1[1]) < eps &&
    Math.abs(a.col2[0] - b.col2[0]) < eps &&
    Math.abs(a.col2[1] - b.col2[1]) < eps
  );
}

/**
 * Checks whether A and B commute (AB == BA within EPSILON).
 */
export function doMat2Commute(a: Mat2, b: Mat2, eps = EPSILON): boolean {
  return areMat2Equal(mulMat2(a, b), mulMat2(b, a), eps);
}

/**
 * Linear interpolation between two 2x2 matrices: (1 - t) * from + t * to
 */
export function lerpMat2(from: Mat2, to: Mat2, t: number): Mat2 {
  const s = 1 - t;
  return {
    col1: [
      cleanZero(from.col1[0] * s + to.col1[0] * t),
      cleanZero(from.col1[1] * s + to.col1[1] * t),
    ],
    col2: [
      cleanZero(from.col2[0] * s + to.col2[0] * t),
      cleanZero(from.col2[1] * s + to.col2[1] * t),
    ],
  };
}

/**
 * Two-stage animation interpolation for composition (second * first):
 * - t in [0, 1]: interpolates from I to first
 * - t in [1, 2]: interpolates from first to (second * first)
 */
export function interpolateComposition2(
  first: Mat2,
  second: Mat2,
  t: number,
): Mat2 {
  const clamped = Math.max(0, Math.min(2, t));
  if (clamped <= 1) {
    return lerpMat2(IDENTITY_2, first, clamped);
  }
  const combined = mulMat2(second, first);
  return lerpMat2(first, combined, clamped - 1);
}

/**
 * Builds a 2D counter-clockwise rotation matrix for angle in degrees.
 */
export function rotationMat2(degrees: number): Mat2 {
  const rad = (degrees * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return mat2FromRows(c, -s, s, c);
}

/**
 * Builds a 2D scaling matrix diag(sx, sy).
 */
export function scalingMat2(sx: number, sy: number): Mat2 {
  return mat2FromRows(sx, 0, 0, sy);
}

/**
 * Builds a 2D horizontal shear matrix [[1, k], [0, 1]].
 */
export function horizontalShearMat2(k: number): Mat2 {
  return mat2FromRows(1, k, 0, 1);
}

/**
 * Builds a 2D vertical shear matrix [[1, 0], [k, 1]].
 */
export function verticalShearMat2(k: number): Mat2 {
  return mat2FromRows(1, 0, k, 1);
}

export type OrientationKind = 'preserved' | 'flipped' | 'collapsed';

export interface TransformAnalysis2D {
  determinant: number;
  absDeterminant: number;
  orientation: OrientationKind;
  rank: 0 | 1 | 2;
}

/**
 * Analyzes geometric properties of a 2x2 linear transformation.
 */
export function analyzeTransform2D(m: Mat2, eps = EPSILON): TransformAnalysis2D {
  const determinant = detMat2(m);
  const absDeterminant = Math.abs(determinant);

  if (absDeterminant >= eps) {
    return {
      determinant,
      absDeterminant,
      orientation: determinant > 0 ? 'preserved' : 'flipped',
      rank: 2,
    };
  }

  const col1Zero = Math.hypot(m.col1[0], m.col1[1]) < eps;
  const col2Zero = Math.hypot(m.col2[0], m.col2[1]) < eps;

  return {
    determinant: 0,
    absDeterminant: 0,
    orientation: 'collapsed',
    rank: col1Zero && col2Zero ? 0 : 1,
  };
}
