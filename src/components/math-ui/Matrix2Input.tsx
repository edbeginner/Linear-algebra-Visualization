import { useEffect, useState } from 'react';
import { MATH_COLORS } from '@/constants/colors';
import { formatNumber } from '@/math/format';
import { mat2FromRows, type Mat2 } from '@/math/matrix';
import { KatexFormula } from './KatexFormula';

interface Matrix2InputProps {
  labelLatex?: string;
  matrix: Mat2;
  onChange: (next: Mat2) => void;
  showColumnHeaders?: boolean;
  compact?: boolean;
  col1Color?: string;
  col2Color?: string;
}

type CellKey = 'a' | 'b' | 'c' | 'd';

function matrixToStrings(m: Mat2): Record<CellKey, string> {
  return {
    a: formatNumber(m.col1[0], 2),
    b: formatNumber(m.col2[0], 2),
    c: formatNumber(m.col1[1], 2),
    d: formatNumber(m.col2[1], 2),
  };
}

export function Matrix2Input({
  labelLatex,
  matrix,
  onChange,
  showColumnHeaders = false,
  compact = false,
  col1Color = MATH_COLORS.v1,
  col2Color = MATH_COLORS.v2,
}: Matrix2InputProps) {
  const [drafts, setDrafts] = useState<Record<CellKey, string>>(() =>
    matrixToStrings(matrix),
  );
  const [focusedKey, setFocusedKey] = useState<CellKey | null>(null);

  // Sync external matrix updates (e.g. from canvas dragging or presets) into non-focused inputs
  useEffect(() => {
    const formatted = matrixToStrings(matrix);
    setDrafts((prev) => ({
      a: focusedKey === 'a' ? prev.a : formatted.a,
      b: focusedKey === 'b' ? prev.b : formatted.b,
      c: focusedKey === 'c' ? prev.c : formatted.c,
      d: focusedKey === 'd' ? prev.d : formatted.d,
    }));
  }, [matrix, focusedKey]);

  const handleCellChange = (key: CellKey, raw: string) => {
    setDrafts((prev) => ({ ...prev, [key]: raw }));
    const parsed = Number.parseFloat(raw);
    if (!Number.isFinite(parsed)) return;

    const clamped = Math.max(-10, Math.min(10, parsed));
    const a = key === 'a' ? clamped : matrix.col1[0];
    const b = key === 'b' ? clamped : matrix.col2[0];
    const c = key === 'c' ? clamped : matrix.col1[1];
    const d = key === 'd' ? clamped : matrix.col2[1];
    onChange(mat2FromRows(a, b, c, d));
  };

  const handleCellBlur = (key: CellKey) => {
    setFocusedKey(null);
    const formatted = matrixToStrings(matrix);
    setDrafts((prev) => ({ ...prev, [key]: formatted[key] }));
  };

  const cellWidth = compact ? 'w-14 py-1 text-xs' : 'w-16 py-1.5 text-sm';

  const renderCell = (key: CellKey, color: string, ariaLabel: string) => (
    <input
      type="number"
      step={0.5}
      min={-10}
      max={10}
      aria-label={ariaLabel}
      value={drafts[key]}
      onFocus={() => setFocusedKey(key)}
      onBlur={() => handleCellBlur(key)}
      onChange={(e) => handleCellChange(key, e.target.value)}
      style={{ borderColor: `${color}55`, color }}
      className={`${cellWidth} rounded-md border bg-slate-950/90 px-1.5 text-center font-mono font-semibold transition focus:ring-2 focus:ring-sky-400/50 focus:outline-none [.light_&]:bg-white`}
    />
  );

  return (
    <div className="flex items-center justify-center gap-2.5">
      {labelLatex && (
        <div className="text-sm font-semibold">
          <KatexFormula latex={labelLatex} />
        </div>
      )}

      <div className="inline-flex flex-col items-center">
        {showColumnHeaders && (
          <div className="mb-1 grid grid-cols-2 gap-2 px-2 text-[11px] font-medium">
            <div className="text-center" style={{ color: col1Color }}>
              <KatexFormula latex="T(\hat{\imath})" />
            </div>
            <div className="text-center" style={{ color: col2Color }}>
              <KatexFormula latex="T(\hat{\jmath})" />
            </div>
          </div>
        )}

        {/* Matrix with square brackets */}
        <div className="relative flex items-center px-2 py-1.5">
          {/* Left bracket */}
          <div className="pointer-events-none absolute top-0 bottom-0 left-0 w-2 rounded-l-sm border-y-2 border-l-2 border-slate-400/80 [.light_&]:border-slate-500" />
          {/* Right bracket */}
          <div className="pointer-events-none absolute top-0 right-0 bottom-0 w-2 rounded-r-sm border-y-2 border-r-2 border-slate-400/80 [.light_&]:border-slate-500" />

          <div className="grid grid-cols-2 gap-1.5">
            {renderCell('a', col1Color, 'a11')}
            {renderCell('b', col2Color, 'a12')}
            {renderCell('c', col1Color, 'a21')}
            {renderCell('d', col2Color, 'a22')}
          </div>
        </div>
      </div>
    </div>
  );
}
