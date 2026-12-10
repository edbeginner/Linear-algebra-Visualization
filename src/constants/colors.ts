/**
 * Unified semantic color palette for all Linear Algebra visualizations.
 * Shared across 2D Canvas, future 3D Three.js scenes, and KaTeX \textcolor{}{} formulas.
 */
export const MATH_COLORS = {
  /** First basis vector i-hat / first column / v1 */
  v1: '#38bdf8',
  v1Muted: 'rgba(56, 189, 248, 0.35)',
  /** Second basis vector j-hat / second column / v2 */
  v2: '#fb7185',
  v2Muted: 'rgba(251, 113, 133, 0.35)',
  /** Third basis vector k-hat / third column / v3 (reserved for 3D) */
  v3: '#a78bfa',
  /** Linear combination / transformed result vector w */
  result: '#fbbf24',
  resultMuted: 'rgba(251, 191, 36, 0.35)',
  /** Eigenvectors (reserved for Unit 6) */
  eigen: '#34d399',
  /** Span visual overlays */
  spanPlaneDark: 'rgba(56, 189, 248, 0.08)',
  spanPlaneLight: 'rgba(14, 165, 233, 0.10)',
  spanLine: '#22d3ee',
  spanOrigin: '#f59e0b',
} as const;

/** Ordered color palette for multi-vector visualizations (v1, v2, v3, ...) */
export const VECTOR_PALETTE = [
  '#38bdf8', // v1: Sky Blue
  '#fb7185', // v2: Coral Red
  '#a78bfa', // v3: Violet
  '#34d399', // v4: Emerald
  '#f472b6', // v5: Pink
  '#2dd4bf', // v6: Teal
] as const;

export interface CanvasThemePalette {
  background: string;
  gridMinor: string;
  gridMajor: string;
  axis: string;
  axisLabel: string;
  spanPlane: string;
  guideLine: string;
  handleStroke: string;
  labelBg: string;
}

export const CANVAS_THEMES: Record<'dark' | 'light', CanvasThemePalette> = {
  dark: {
    background: '#090d16',
    gridMinor: 'rgba(148, 163, 184, 0.08)',
    gridMajor: 'rgba(148, 163, 184, 0.20)',
    axis: 'rgba(226, 232, 240, 0.65)',
    axisLabel: 'rgba(148, 163, 184, 0.85)',
    spanPlane: MATH_COLORS.spanPlaneDark,
    guideLine: 'rgba(226, 232, 240, 0.32)',
    handleStroke: '#090d16',
    labelBg: 'rgba(9, 13, 22, 0.82)',
  },
  light: {
    background: '#f8fafc',
    gridMinor: 'rgba(100, 116, 139, 0.10)',
    gridMajor: 'rgba(100, 116, 139, 0.24)',
    axis: 'rgba(30, 41, 59, 0.75)',
    axisLabel: 'rgba(71, 85, 105, 0.90)',
    spanPlane: MATH_COLORS.spanPlaneLight,
    guideLine: 'rgba(51, 65, 85, 0.35)',
    handleStroke: '#f8fafc',
    labelBg: 'rgba(248, 250, 252, 0.88)',
  },
};
