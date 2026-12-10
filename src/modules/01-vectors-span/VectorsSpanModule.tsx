import { useCallback, useMemo, useState } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { MATH_COLORS, VECTOR_PALETTE } from '@/constants/colors';
import { formatNumber } from '@/math/format';
import {
  add2,
  analyzeSpan2DMany,
  isZero2,
  sumVectors2,
  type Vec2,
} from '@/math/vector';
import { KatexFormula } from '@/components/math-ui/KatexFormula';
import {
  Canvas2D,
  type CanvasDrawContext,
  type DraggableHandle,
} from '@/components/viz/Canvas2D';

interface VectorsSpanModuleProps {
  themeMode: 'dark' | 'light';
}

const VECTOR_COUNT_OPTIONS = [1, 2, 3] as const;

const INITIAL_POOL: readonly Vec2[] = [
  [2, 1],
  [-1, 2],
  [1.5, -1.5],
];

const SUBSCRIPTS = ['₁', '₂', '₃'] as const;

function getVectorColor(index: number): string {
  return VECTOR_PALETTE[index % VECTOR_PALETTE.length];
}

export function VectorsSpanModule({ themeMode }: VectorsSpanModuleProps) {
  const [vectors, setVectors] = useState<Vec2[]>([
    INITIAL_POOL[0],
    INITIAL_POOL[1],
  ]);
  const [showSpan, setShowSpan] = useState<boolean>(true);

  const spanAnalysis = useMemo(() => analyzeSpan2DMany(vectors), [vectors]);
  const resultW = useMemo(() => sumVectors2(vectors), [vectors]);

  const setVectorCount = (nextCount: 1 | 2 | 3) => {
    setVectors((prev) => {
      if (nextCount === prev.length) return prev;
      if (nextCount < prev.length) return prev.slice(0, nextCount);
      const next = [...prev];
      for (let i = prev.length; i < nextCount; i++) {
        next.push(INITIAL_POOL[i]);
      }
      return next;
    });
  };

  const resetAll = () => {
    setVectors([INITIAL_POOL[0], INITIAL_POOL[1]]);
    setShowSpan(true);
  };

  const handleDrag = useCallback((id: string, pos: Vec2) => {
    const idx = Number.parseInt(id.replace('v', ''), 10);
    if (!Number.isInteger(idx)) return;
    setVectors((prev) => {
      if (idx < 0 || idx >= prev.length) return prev;
      const next = [...prev];
      next[idx] = pos;
      return next;
    });
  }, []);

  const handles: DraggableHandle[] = useMemo(
    () =>
      vectors.map((v, i) => ({
        id: `v${i}`,
        position: v,
        color: getVectorColor(i),
        label: `v${SUBSCRIPTS[i] ?? i + 1}`,
      })),
    [vectors],
  );

  // Main 2D Canvas render callback
  const drawScene = useCallback(
    (dc: CanvasDrawContext) => {
      const { ctx, width, height, theme, toScreen, drawArrow, drawSegment, drawPoint } = dc;

      // 1. Optional Span visualization layer
      if (showSpan) {
        if (spanAnalysis.kind === 'plane') {
          ctx.save();
          ctx.fillStyle = theme.spanPlane;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
        } else if (spanAnalysis.kind === 'line' && spanAnalysis.direction) {
          const dir = spanAnalysis.direction;
          const far = 500;
          const [x1, y1] = toScreen([-dir[0] * far, -dir[1] * far]);
          const [x2, y2] = toScreen([dir[0] * far, dir[1] * far]);
          ctx.save();
          ctx.strokeStyle = MATH_COLORS.spanLine;
          ctx.lineWidth = 6;
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.85;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.restore();
        } else if (spanAnalysis.kind === 'origin') {
          const [ox, oy] = toScreen([0, 0]);
          ctx.save();
          ctx.fillStyle = MATH_COLORS.spanOrigin;
          ctx.globalAlpha = 0.25;
          ctx.beginPath();
          ctx.arc(ox, oy, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(ox, oy, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 2. Complete dashed parallelogram construction lines
      if (vectors.length === 2) {
        const [v1, v2] = vectors;
        if (!isZero2(v2)) {
          drawSegment(v1, resultW, {
            color: getVectorColor(1),
            lineWidth: 1.8,
            dashed: true,
            alpha: 0.72,
          });
        }
        if (!isZero2(v1)) {
          drawSegment(v2, resultW, {
            color: getVectorColor(0),
            lineWidth: 1.8,
            dashed: true,
            alpha: 0.72,
          });
        }
      } else if (vectors.length === 3) {
        const [v1, v2, v3] = vectors;
        const p12 = add2(v1, v2);
        const p13 = add2(v1, v3);
        const p23 = add2(v2, v3);

        const c1 = getVectorColor(0);
        const c2 = getVectorColor(1);
        const c3 = getVectorColor(2);

        // Edges parallel to v1
        if (!isZero2(v1)) {
          drawSegment(v2, p12, { color: c1, lineWidth: 1.5, dashed: true, alpha: 0.55 });
          drawSegment(v3, p13, { color: c1, lineWidth: 1.5, dashed: true, alpha: 0.55 });
          drawSegment(p23, resultW, { color: c1, lineWidth: 1.6, dashed: true, alpha: 0.7 });
        }
        // Edges parallel to v2
        if (!isZero2(v2)) {
          drawSegment(v1, p12, { color: c2, lineWidth: 1.5, dashed: true, alpha: 0.55 });
          drawSegment(v3, p23, { color: c2, lineWidth: 1.5, dashed: true, alpha: 0.55 });
          drawSegment(p13, resultW, { color: c2, lineWidth: 1.6, dashed: true, alpha: 0.7 });
        }
        // Edges parallel to v3
        if (!isZero2(v3)) {
          drawSegment(v1, p13, { color: c3, lineWidth: 1.5, dashed: true, alpha: 0.55 });
          drawSegment(v2, p23, { color: c3, lineWidth: 1.5, dashed: true, alpha: 0.55 });
          drawSegment(p12, resultW, { color: c3, lineWidth: 1.6, dashed: true, alpha: 0.7 });
        }
      }

      // 3. Individual vectors from origin (directly draggable on canvas)
      vectors.forEach((v, i) => {
        const color = getVectorColor(i);
        const sub = SUBSCRIPTS[i] ?? `${i + 1}`;
        const label = `v${sub} (${formatNumber(v[0])}, ${formatNumber(v[1])})`;
        if (!isZero2(v)) {
          drawArrow([0, 0], v, {
            color,
            lineWidth: 3,
            label,
            labelOffset: [12, -12],
          });
        } else {
          drawPoint([0, 0], { color, radius: 5, label });
        }
      });

      // 4. Resultant sum vector w (shown when 2+ vectors are summed)
      if (vectors.length >= 2) {
        if (!isZero2(resultW)) {
          drawArrow([0, 0], resultW, {
            color: MATH_COLORS.result,
            lineWidth: 3.6,
            headLength: 13,
            label: `w (${formatNumber(resultW[0])}, ${formatNumber(resultW[1])})`,
            labelOffset: [12, -14],
          });
        } else {
          drawPoint([0, 0], {
            color: MATH_COLORS.result,
            radius: 6,
            strokeColor: theme.handleStroke,
            label: 'w (0, 0)',
          });
        }
      }
    },
    [vectors, resultW, showSpan, spanAnalysis],
  );

  // Build live color-coded KaTeX formula
  const symbolicLatex = useMemo(() => {
    const lhs = vectors
      .map(
        (_, i) =>
          `\\textcolor{${getVectorColor(i)}}{\\mathbf{v}_${i + 1}}`,
      )
      .join(' + ');
    return `${lhs} = \\textcolor{${MATH_COLORS.result}}{\\mathbf{w}}`;
  }, [vectors]);

  const numericLatex = useMemo(() => {
    const lhs = vectors
      .map(
        (v, i) =>
          `\\textcolor{${getVectorColor(i)}}{\\begin{bmatrix} ${formatNumber(v[0])} \\\\ ${formatNumber(v[1])} \\end{bmatrix}}`,
      )
      .join(' + ');
    return `${lhs} = \\textcolor{${MATH_COLORS.result}}{\\begin{bmatrix} ${formatNumber(resultW[0])} \\\\ ${formatNumber(resultW[1])} \\end{bmatrix}}`;
  }, [vectors, resultW]);

  return (
    <div className="flex h-full w-full flex-col lg:flex-row">
      {/* Left: Interactive 2D Canvas */}
      <div className="relative min-h-[380px] flex-1 border-b border-slate-800/80 lg:border-r lg:border-b-0 [.light_&]:border-slate-200">
        <Canvas2D
          themeMode={themeMode}
          handles={handles}
          snapToGrid
          snapStep={0.5}
          onDragHandle={handleDrag}
          draw={drawScene}
        />
      </div>

      {/* Right: Clean Formula + Vector Count + Span Toggle */}
      <aside className="flex w-full shrink-0 flex-col overflow-y-auto bg-slate-900/50 p-4 lg:w-[410px] xl:w-[440px] [.light_&]:bg-white">
        <div className="space-y-4">
          {/* Header & Reset */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-base font-bold">
                向量、線性組合與張成空間
              </h1>
              <p className="text-xs text-slate-400 [.light_&]:text-slate-500">
                Vectors, Vector Addition &amp; Span (2D)
              </p>
            </div>
            <button
              type="button"
              onClick={resetAll}
              className="flex items-center gap-1 rounded-lg border border-slate-700/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white [.light_&]:border-slate-300 [.light_&]:text-slate-700 [.light_&]:hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重設</span>
            </button>
          </div>

          {/* Vector Count Selector (1, 2, 3 only) */}
          <section className="space-y-2.5 rounded-xl border border-slate-800/90 bg-slate-900/60 p-3.5 [.light_&]:border-slate-200 [.light_&]:bg-slate-50/70">
            <div className="text-xs font-semibold text-slate-300 [.light_&]:text-slate-700">
              相加向量數量 (Vector Count)
            </div>
            <div className="grid grid-cols-3 gap-2">
              {VECTOR_COUNT_OPTIONS.map((n) => {
                const isSelected = vectors.length === n;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setVectorCount(n)}
                    className={`rounded-lg border py-2 font-mono text-xs font-semibold transition ${
                      isSelected
                        ? 'border-sky-500/60 bg-sky-500/15 text-sky-300 [.light_&]:border-sky-500 [.light_&]:bg-sky-50 [.light_&]:text-sky-700'
                        : 'border-slate-700/70 bg-slate-950/50 text-slate-400 hover:border-slate-600 hover:text-slate-200 [.light_&]:border-slate-200 [.light_&]:bg-white [.light_&]:text-slate-600 [.light_&]:hover:bg-slate-100'
                    }`}
                  >
                    {n} 個向量
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-400 [.light_&]:text-slate-500">
              直接在左側畫布上拖曳各向量端點，即可即時調整座標與總和。
            </p>
          </section>

          {/* Live Color-Coded Formula Card */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 [.light_&]:border-slate-200 [.light_&]:bg-slate-50">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-slate-400 [.light_&]:text-slate-500">
              <span>即時公式連動 (Vector Sum)</span>
              <KatexFormula latex={symbolicLatex} />
            </div>
            <div className="py-1 text-center text-sm">
              <KatexFormula latex={numericLatex} displayMode />
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-slate-800/80 pt-2 text-xs text-slate-400 [.light_&]:border-slate-200 [.light_&]:text-slate-600">
              <span>
                向量數量{' '}
                <strong className="font-mono text-slate-200 [.light_&]:text-slate-900">
                  {vectors.length}
                </strong>
              </span>
              <span>
                張成維度{' '}
                <strong className="font-mono text-slate-200 [.light_&]:text-slate-900">
                  dim(Span) = {spanAnalysis.dimension}
                </strong>
              </span>
            </div>
          </section>

          {/* Single Span Visibility Option */}
          <section className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-3.5 [.light_&]:border-slate-200 [.light_&]:bg-slate-50/70">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 [.light_&]:text-slate-800">
                <Eye className="h-4 w-4 text-sky-400" />
                <span>顯示張成空間 (Span)</span>
              </div>
              <input
                type="checkbox"
                checked={showSpan}
                onChange={(e) => setShowSpan(e.target.checked)}
                className="h-4 w-4 cursor-pointer accent-sky-400"
              />
            </label>
          </section>
        </div>
      </aside>
    </div>
  );
}
