import { describe, expect, it } from 'vitest';
import { cleanZero, formatNumber } from '../format';

describe('math/format', () => {
  it('cleans near-zero and negative zero values', () => {
    expect(Object.is(cleanZero(-0), 0)).toBe(true);
    expect(Object.is(cleanZero(-1e-12), 0)).toBe(true);
    expect(Object.is(cleanZero(5e-10), 0)).toBe(true);
    expect(cleanZero(1e-4)).toBe(1e-4);
  });

  it('formats integers without trailing decimals', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(-0)).toBe('0');
    expect(formatNumber(-0.0000000001)).toBe('0');
    expect(formatNumber(3)).toBe('3');
    expect(formatNumber(-4.0)).toBe('-4');
  });

  it('formats decimals cleanly up to maxDecimals', () => {
    expect(formatNumber(1.5)).toBe('1.5');
    expect(formatNumber(1.256, 2)).toBe('1.26');
    expect(formatNumber(-0.001, 2)).toBe('0');
    expect(formatNumber(2.1, 3)).toBe('2.1');
  });
});
