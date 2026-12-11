import { describe, expect, it } from 'vitest';
import {
  IDENTITY_2,
  analyzeTransform2D,
  areMat2Equal,
  detMat2,
  doMat2Commute,
  horizontalShearMat2,
  interpolateComposition2,
  isSingularMat2,
  lerpMat2,
  mat2FromColumns,
  mat2FromRows,
  mulMat2,
  mulMat2Vec2,
  rotationMat2,
  scalingMat2,
  traceMat2,
  verticalShearMat2,
} from '../matrix';

describe('math/matrix', () => {
  it('constructs matrices from rows and columns consistently', () => {
    const m = mat2FromRows(1, 2, 3, 4);
    expect(m.col1).toEqual([1, 3]);
    expect(m.col2).toEqual([2, 4]);
    expect(areMat2Equal(m, mat2FromColumns([1, 3], [2, 4]))).toBe(true);
  });

  it('multiplies matrix by vector as linear combination of columns', () => {
    const m = mat2FromRows(2, -1, 1, 3);
    expect(mulMat2Vec2(m, [1, 0])).toEqual([2, 1]);
    expect(mulMat2Vec2(m, [0, 1])).toEqual([-1, 3]);
    expect(mulMat2Vec2(m, [2, -1])).toEqual([5, -1]);
    expect(mulMat2Vec2(IDENTITY_2, [3.5, -2])).toEqual([3.5, -2]);
  });

  it('multiplies two 2x2 matrices and detects non-commutativity', () => {
    const rot90 = rotationMat2(90);
    const shear = horizontalShearMat2(1);

    // Apply shear first, then rotate 90°: rot90 * shear
    const ab = mulMat2(rot90, shear);
    // Apply rotate 90° first, then shear: shear * rot90
    const ba = mulMat2(shear, rot90);

    expect(ab.col1).toEqual([0, 1]);
    expect(ab.col2).toEqual([-1, 1]);

    expect(ba.col1).toEqual([1, 1]);
    expect(ba.col2).toEqual([-1, 0]);

    expect(doMat2Commute(rot90, shear)).toBe(false);

    // Two rotations commute
    expect(doMat2Commute(rotationMat2(30), rotationMat2(60))).toBe(true);
    // Two diagonal scaling matrices commute
    expect(doMat2Commute(scalingMat2(2, 3), scalingMat2(-1, 0.5))).toBe(true);
  });

  it('computes determinant, trace, and singularity accurately', () => {
    const m = mat2FromRows(2, 1, 1, 3);
    expect(detMat2(m)).toBe(5);
    expect(traceMat2(m)).toBe(5);
    expect(isSingularMat2(m)).toBe(false);

    const singular = mat2FromRows(2, 4, 1, 2);
    expect(detMat2(singular)).toBe(0);
    expect(isSingularMat2(singular)).toBe(true);

    // Near-zero determinant within EPSILON is treated as singular
    const nearSingular = mat2FromRows(1, 1, 1, 1 + 1e-12);
    expect(isSingularMat2(nearSingular)).toBe(true);
  });

  it('interpolates matrices linearly and across two-stage composition', () => {
    const target = scalingMat2(3, -1);
    expect(areMat2Equal(lerpMat2(IDENTITY_2, target, 0), IDENTITY_2)).toBe(true);
    expect(areMat2Equal(lerpMat2(IDENTITY_2, target, 1), target)).toBe(true);
    expect(lerpMat2(IDENTITY_2, target, 0.5)).toEqual(scalingMat2(2, 0));

    const first = horizontalShearMat2(1);
    const second = rotationMat2(90);
    expect(
      areMat2Equal(interpolateComposition2(first, second, 0), IDENTITY_2),
    ).toBe(true);
    expect(
      areMat2Equal(interpolateComposition2(first, second, 1), first),
    ).toBe(true);
    expect(
      areMat2Equal(
        interpolateComposition2(first, second, 2),
        mulMat2(second, first),
      ),
    ).toBe(true);

    // Clamping out-of-range t
    expect(
      areMat2Equal(interpolateComposition2(first, second, -0.5), IDENTITY_2),
    ).toBe(true);
    expect(
      areMat2Equal(
        interpolateComposition2(first, second, 3),
        mulMat2(second, first),
      ),
    ).toBe(true);
  });

  it('builds standard transformation matrices cleanly without -0 artifacts', () => {
    const rot90 = rotationMat2(90);
    expect(rot90.col1).toEqual([0, 1]);
    expect(rot90.col2).toEqual([-1, 0]);
    expect(Object.is(rot90.col1[0], -0)).toBe(false);

    const vShear = verticalShearMat2(1.5);
    expect(vShear.col1).toEqual([1, 1.5]);
    expect(vShear.col2).toEqual([0, 1]);
  });

  it('analyzes preserved, flipped, rank-1 collapsed, and rank-0 collapsed transforms', () => {
    const preserved = analyzeTransform2D(scalingMat2(2, 3));
    expect(preserved.orientation).toBe('preserved');
    expect(preserved.rank).toBe(2);
    expect(preserved.determinant).toBe(6);

    const flipped = analyzeTransform2D(mat2FromRows(0, 1, 1, 0));
    expect(flipped.orientation).toBe('flipped');
    expect(flipped.rank).toBe(2);
    expect(flipped.determinant).toBe(-1);
    expect(flipped.absDeterminant).toBe(1);

    const rank1 = analyzeTransform2D(mat2FromRows(1, 0, 0, 0));
    expect(rank1.orientation).toBe('collapsed');
    expect(rank1.rank).toBe(1);
    expect(rank1.determinant).toBe(0);

    const rank0 = analyzeTransform2D(mat2FromRows(0, 0, 0, 0));
    expect(rank0.orientation).toBe('collapsed');
    expect(rank0.rank).toBe(0);
    expect(rank0.determinant).toBe(0);
  });
});
