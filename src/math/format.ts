import { EPSILON } from './constants';

/**
 * Snaps near-zero values (|x| < EPSILON) to +0, preventing -0 display artifacts.
 */
export function cleanZero(value: number, eps = EPSILON): number {
  if (!Number.isFinite(value)) return value;
  return Math.abs(value) < eps ? 0 : value;
}

/**
 * Formats a number for UI / KaTeX display:
 * - Values with |x| < EPSILON become "0"
 * - Never outputs "-0" or "-0.00"
 * - Integers omit unnecessary decimal places; decimals are trimmed up to maxDecimals
 */
export function formatNumber(value: number, maxDecimals = 2): string {
  const cleaned = cleanZero(value);
  if (!Number.isFinite(cleaned)) return String(cleaned);

  const fixed = cleaned.toFixed(maxDecimals);
  // Strip trailing zeros after decimal point, then strip trailing dot
  const trimmed = fixed.replace(/\.?0+$/, '');
  return trimmed === '-0' || trimmed === '' ? '0' : trimmed;
}

/**
 * Formats a scalar coefficient for LaTeX expressions like "2\mathbf{v}_1 - 1.5\mathbf{v}_2".
 */
export function formatScalarCoeff(value: number, maxDecimals = 2): string {
  const cleaned = cleanZero(value);
  return formatNumber(cleaned, maxDecimals);
}
