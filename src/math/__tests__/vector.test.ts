import { describe, expect, it } from 'vitest';
import {
  add2,
  analyzeSpan2D,
  analyzeSpan2DMany,
  det2,
  dot2,
  isZero2,
  lerp2,
  linearCombination2,
  norm2,
  normalize2,
  scale2,
  solveLinearCombination2D,
  sub2,
  sumVectors2,
} from '../vector';

describe('math/vector', () => {
  it('performs basic 2D vector arithmetic', () => {
    expect(add2([1, 2], [3, -5])).toEqual([4, -3]);
    expect(sub2([1, 2], [3, 2])).toEqual([-2, 0]);
    expect(scale2([2, -3], -0.5)).toEqual([-1, 1.5]);
    expect(scale2([2, -3], 0)).toEqual([0, 0]);
    expect(dot2([2, 3], [-3, 2])).toBe(0);
    expect(norm2([3, 4])).toBe(5);
    expect(lerp2([0, 0], [4, 2], 0.5)).toEqual([2, 1]);
  });

  it('computes linear combinations accurately', () => {
    expect(linearCombination2(2, [1, 0], -3, [0, 1])).toEqual([2, -3]);
    expect(linearCombination2(1.5, [2, 1], 1, [-1, 2])).toEqual([2, 3.5]);
  });

  it('handles zero vectors and normalization safely', () => {
    expect(isZero2([0, 0])).toBe(true);
    expect(isZero2([1e-12, -1e-12])).toBe(true);
    expect(isZero2([1e-6, 0])).toBe(false);
    expect(normalize2([0, 0])).toBeNull();
    expect(normalize2([3, 4])).toEqual([0.6, 0.8]);
  });

  it('identifies linearly independent vectors spanning R^2', () => {
    const res = analyzeSpan2D([1, 0], [0, 1]);
    expect(res.kind).toBe('plane');
    expect(res.dimension).toBe(2);
    expect(res.isLinearlyIndependent).toBe(true);
    expect(res.determinant).toBe(1);

    const res2 = analyzeSpan2D([2, 1], [-1, 2]);
    expect(res2.kind).toBe('plane');
    expect(res2.determinant).toBe(5);
  });

  it('identifies collinear linearly dependent vectors collapsing to a 1D line', () => {
    const res = analyzeSpan2D([2, 1], [-4, -2]);
    expect(res.kind).toBe('line');
    expect(res.dimension).toBe(1);
    expect(res.isLinearlyIndependent).toBe(false);
    expect(res.determinant).toBe(0);
    expect(res.dependenceRatio).toBe(-2);
    expect(res.direction).toBeDefined();
    expect(norm2(res.direction!)).toBeCloseTo(1, 9);
  });

  it('handles one zero vector + one non-zero vector as a 1D line', () => {
    const res = analyzeSpan2D([0, 0], [0, 3]);
    expect(res.kind).toBe('line');
    expect(res.dimension).toBe(1);
    expect(res.isLinearlyIndependent).toBe(false);
    expect(res.direction).toEqual([0, 1]);
  });

  it('handles two zero vectors collapsing to the origin (dimension 0)', () => {
    const res = analyzeSpan2D([0, 0], [1e-13, -1e-13]);
    expect(res.kind).toBe('origin');
    expect(res.dimension).toBe(0);
    expect(res.isLinearlyIndependent).toBe(false);
    expect(res.determinant).toBe(0);
  });

  it('solves linear combination coordinates when independent and returns null when dependent', () => {
    const sol = solveLinearCombination2D([2, 1], [-1, 2], [2, 3.5]);
    expect(sol).not.toBeNull();
    expect(sol![0]).toBeCloseTo(1.5, 9);
    expect(sol![1]).toBeCloseTo(1, 9);

    expect(solveLinearCombination2D([2, 1], [4, 2], [6, 3])).toBeNull();
    expect(det2([2, 1], [4, 2])).toBe(0);
  });

  it('sums an arbitrary number of 2D vectors', () => {
    expect(sumVectors2([])).toEqual([0, 0]);
    expect(sumVectors2([[2, 1]])).toEqual([2, 1]);
    expect(sumVectors2([[2, 1], [-1, 2], [0.5, -1.5]])).toEqual([1.5, 1.5]);
  });

  it('analyzes span and independence for arbitrary vector counts in R^2', () => {
    // 1 non-zero vector -> 1D line, linearly independent
    const one = analyzeSpan2DMany([[2, 1]]);
    expect(one.kind).toBe('line');
    expect(one.dimension).toBe(1);
    expect(one.isLinearlyIndependent).toBe(true);

    // 3 vectors spanning R^2 -> 2D plane, but ALWAYS linearly dependent in R^2
    const threePlane = analyzeSpan2DMany([
      [1, 0],
      [0, 1],
      [1, 1],
    ]);
    expect(threePlane.kind).toBe('plane');
    expect(threePlane.dimension).toBe(2);
    expect(threePlane.isLinearlyIndependent).toBe(false);

    // 3 collinear vectors -> 1D line, linearly dependent
    const threeLine = analyzeSpan2DMany([
      [1, 2],
      [-2, -4],
      [0.5, 1],
    ]);
    expect(threeLine.kind).toBe('line');
    expect(threeLine.dimension).toBe(1);
    expect(threeLine.isLinearlyIndependent).toBe(false);

    // All zero vectors -> origin (dimension 0)
    const allZero = analyzeSpan2DMany([
      [0, 0],
      [0, 0],
      [0, 0],
    ]);
    expect(allZero.kind).toBe('origin');
    expect(allZero.dimension).toBe(0);
    expect(allZero.isLinearlyIndependent).toBe(false);
  });
});
