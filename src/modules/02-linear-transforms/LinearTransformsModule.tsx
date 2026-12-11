import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import { MATH_COLORS } from '@/constants/colors';
import { formatNumber } from '@/math/format';
import {
  IDENTITY_2,
  analyzeTransform2D,
  horizontalShearMat2,
  lerpMat2,
  mat2FromRows,
  mulMat2Vec2,
  rotationMat2,
  scalingMat2,
  type Mat2,
} from '@/math/matrix';
import { isZero2 } from '@/math/vector';
import { Matrix2Input } from '@/components/math-ui/Matrix2Input';
import {
  Canvas2D,
  type CanvasDrawContext,
} from '@/components/viz/Canvas2D';

interface LinearTransformsModuleProps {
  themeMode: 'dark' | 'light';
}

interface SinglePreset {
  id: string;
  label: string;
  matrix: Mat2;
}

const SINGLE_PRESETS: readonly SinglePreset[] = [
  { id: 'identity', label: '單位矩陣 I', matrix: IDENTITY_2 },
  { id: 'rot90', label: '逆時針 90°', matrix: rotationMat2(90) },
  { id: 'rot45', label: '旋轉 45°', matrix: rotationMat2(45) },
  { id: 'shear', label: '水平剪切', matrix: horizontalShearMat2(1) },
  { id: 'scale', label: '非均勻縮放', matrix: scalingMat2(2, 0.5) },
  { id: 'reflect', label: '鏡射 (y=x)', matrix: mat2FromRows(0, 1, 1, 0) },
  { id: 'singular', label: '壓扁降維 (奇異)', matrix: mat2FromRows(1, 2, 0.5, 1) },
  { id: 'projX', label: '投影至 x 軸', matrix: mat2FromRows(1, 0, 0, 0) },
];

const INITIAL_MATRIX_A = mat2FromRows(1, 1, 0, 1); // Horizontal shear

export function LinearTransformsModule({
  themeMode,
}: LinearTransformsModuleProps) {
  const [matrixA, setMatrixA] = useState<Mat2>(INITIAL_MATRIX_A);

  // Animation state: t in [0, 1]
  const [t, setT] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  // Smooth 60fps playback loop
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTimeRef.current = null;
      return;
    }

    const durationSec = 1.6;
    const speed = 1 / durationSec;

    const tick = (now: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      let reachedEnd = false;
      setT((prev) => {
        const next = prev + dt * speed;
        if (next >= 1) {
          reachedEnd = true;
          return 1;
        }
        return next;
      });

      if (reachedEnd) {
        setIsPlaying(false);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTimeRef.current = null;
    };
  }, [isPlaying]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (t >= 1 - 1e-4) {
      setT(0);
    }
    setIsPlaying(true);
  };

  const handleResetAll = () => {
    setIsPlaying(false);
    setMatrixA(INITIAL_MATRIX_A);
    setT(1);
  };

  // Active interpolated matrix M(t)
  const currentMatrix = useMemo<Mat2>(
    () => lerpMat2(IDENTITY_2, matrixA, Math.max(0, Math.min(1, t))),
    [matrixA, t],
  );

  const targetAnalysis = useMemo(
    () => analyzeTransform2D(matrixA),
    [matrixA],
  );
  const currentAnalysis = useMemo(
    () => analyzeTransform2D(currentMatrix),
    [currentMatrix],
  );

  // Main 2D Canvas render callback
  const drawScene = useCallback(
    (dc: CanvasDrawContext) => {
      const { ctx, toScreen, drawArrow, drawPoint } = dc;
      const isDark = themeMode === 'dark';

      // 1. Transformed grid lines (always enabled)
      const GRID_EXTENT = 12;
      ctx.save();
      for (let k = -GRID_EXTENT; k <= GRID_EXTENT; k += 1) {
        const isAxis = k === 0;
        // Vertical grid line x = k, y in [-GRID_EXTENT, GRID_EXTENT]
        const vStart = mulMat2Vec2(currentMatrix, [k, -GRID_EXTENT]);
        const vEnd = mulMat2Vec2(currentMatrix, [k, GRID_EXTENT]);
        const [vx1, vy1] = toScreen(vStart);
        const [vx2, vy2] = toScreen(vEnd);

        ctx.strokeStyle = isAxis
          ? isDark
            ? 'rgba(251, 113, 133, 0.55)'
            : 'rgba(225, 29, 72, 0.45)'
          : isDark
            ? 'rgba(56, 189, 248, 0.22)'
            : 'rgba(2, 132, 199, 0.22)';
        ctx.lineWidth = isAxis ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(vx1, vy1);
        ctx.lineTo(vx2, vy2);
        ctx.stroke();

        // Horizontal grid line y = k, x in [-GRID_EXTENT, GRID_EXTENT]
        const hStart = mulMat2Vec2(currentMatrix, [-GRID_EXTENT, k]);
        const hEnd = mulMat2Vec2(currentMatrix, [GRID_EXTENT, k]);
        const [hx1, hy1] = toScreen(hStart);
        const [hx2, hy2] = toScreen(hEnd);

        ctx.strokeStyle = isAxis
          ? isDark
            ? 'rgba(56, 189, 248, 0.55)'
            : 'rgba(2, 132, 199, 0.48)'
          : isDark
            ? 'rgba(56, 189, 248, 0.22)'
            : 'rgba(2, 132, 199, 0.22)';
        ctx.lineWidth = isAxis ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(hx1, hy1);
        ctx.lineTo(hx2, hy2);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Transformed unit square (parallelogram spanned by M(t)î and M(t)ĵ)
      const p0 = toScreen([0, 0]);
      const p1 = toScreen(currentMatrix.col1);
      const p12 = toScreen([
        currentMatrix.col1[0] + currentMatrix.col2[0],
        currentMatrix.col1[1] + currentMatrix.col2[1],
      ]);
      const p2 = toScreen(currentMatrix.col2);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p12[0], p12[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.closePath();

      if (currentAnalysis.orientation === 'flipped') {
        ctx.fillStyle = isDark
          ? 'rgba(251, 113, 133, 0.20)'
          : 'rgba(244, 63, 94, 0.16)';
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.65)';
      } else if (currentAnalysis.orientation === 'collapsed') {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      } else {
        ctx.fillStyle = isDark
          ? 'rgba(56, 189, 248, 0.16)'
          : 'rgba(14, 165, 233, 0.14)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      }
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // 3. Faint reference standard basis vectors î and ĵ when transformed
      if (t > 0.02) {
        drawArrow([0, 0], [1, 0], {
          color: MATH_COLORS.v1,
          lineWidth: 1.6,
          headLength: 8,
          dashed: true,
          alpha: 0.35,
        });
        drawArrow([0, 0], [0, 1], {
          color: MATH_COLORS.v2,
          lineWidth: 1.6,
          headLength: 8,
          dashed: true,
          alpha: 0.35,
        });
      }

      // 4. Transformed basis vectors M(t)î and M(t)ĵ
      if (!isZero2(currentMatrix.col1)) {
        drawArrow([0, 0], currentMatrix.col1, {
          color: MATH_COLORS.v1,
          lineWidth: 3.2,
          headLength: 12,
          label: `T(î) (${formatNumber(currentMatrix.col1[0])}, ${formatNumber(currentMatrix.col1[1])})`,
          labelOffset: [12, -12],
        });
      } else {
        drawPoint([0, 0], {
          color: MATH_COLORS.v1,
          radius: 5,
          label: 'T(î) (0, 0)',
        });
      }

      if (!isZero2(currentMatrix.col2)) {
        drawArrow([0, 0], currentMatrix.col2, {
          color: MATH_COLORS.v2,
          lineWidth: 3.2,
          headLength: 12,
          label: `T(ĵ) (${formatNumber(currentMatrix.col2[0])}, ${formatNumber(currentMatrix.col2[1])})`,
          labelOffset: [12, -12],
        });
      } else {
        drawPoint([0, 0], {
          color: MATH_COLORS.v2,
          radius: 5,
          label: 'T(ĵ) (0, 0)',
        });
      }
    },
    [themeMode, currentMatrix, currentAnalysis, t],
  );

  // Canvas top-left overlay HUD
  const canvasOverlay = (
    <div
      className={`rounded-lg border px-3 py-1 text-[11px] font-semibold shadow-md backdrop-blur-md ${
        targetAnalysis.orientation === 'collapsed'
          ? 'border-amber-500/50 bg-amber-500/15 text-amber-300 [.light_&]:bg-amber-50 [.light_&]:text-amber-700'
          : targetAnalysis.orientation === 'flipped'
            ? 'border-rose-500/50 bg-rose-500/15 text-rose-300 [.light_&]:bg-rose-50 [.light_&]:text-rose-700'
            : 'border-sky-500/40 bg-slate-900/80 text-sky-300 [.light_&]:bg-white/90 [.light_&]:text-sky-700'
      }`}
    >
      det = {formatNumber(targetAnalysis.determinant, 2)} ·{' '}
      {targetAnalysis.orientation === 'collapsed'
        ? `空間降維 (rank = ${targetAnalysis.rank})`
        : targetAnalysis.orientation === 'flipped'
          ? '空間翻轉 (定向反轉)'
          : `面積縮放 ${formatNumber(targetAnalysis.absDeterminant, 2)}×`}
    </div>
  );

  return (
    <div className="flex h-full w-full flex-col lg:flex-row">
      {/* Left: Interactive 2D Canvas */}
      <div className="relative min-h-[380px] flex-1 border-b border-slate-800/80 lg:border-r lg:border-b-0 [.light_&]:border-slate-200">
        <Canvas2D
          themeMode={themeMode}
          draw={drawScene}
          initialScale={68}
          overlayTopLeft={canvasOverlay}
        />
      </div>

      {/* Right: Controls, Animation & Matrix Input */}
      <aside className="flex w-full shrink-0 flex-col overflow-y-auto bg-slate-900/50 p-4 lg:w-[420px] xl:w-[450px] [.light_&]:bg-white">
        <div className="space-y-3.5">
          {/* Header & Reset */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-base font-bold">矩陣與線性變換</h1>
              <p className="text-xs text-slate-400 [.light_&]:text-slate-500">
                Matrices as Linear Transformations (2D)
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetAll}
              className="flex items-center gap-1 rounded-lg border border-slate-700/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white [.light_&]:border-slate-300 [.light_&]:text-slate-700 [.light_&]:hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重設</span>
            </button>
          </div>

          {/* Animation Timeline Controls */}
          <section className="space-y-2.5 rounded-xl border border-slate-800/90 bg-slate-900/60 p-3.5 [.light_&]:border-slate-200 [.light_&]:bg-slate-50/70">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300 [.light_&]:text-slate-700">
              <span>連續變換動畫 (Animation)</span>
              <span className="font-mono text-[11px] text-sky-400 [.light_&]:text-sky-600">
                t = {formatNumber(t, 2)} / 1
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>暫停</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>播放</span>
                  </>
                )}
              </button>
              <button
                type="button"
                title="回到初始狀態 (t = 0)"
                onClick={() => {
                  setIsPlaying(false);
                  setT(0);
                }}
                className="rounded-lg border border-slate-700/80 p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white [.light_&]:border-slate-300 [.light_&]:text-slate-700 [.light_&]:hover:bg-slate-100"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="跳至最終結果"
                onClick={() => {
                  setIsPlaying(false);
                  setT(1);
                }}
                className="rounded-lg border border-slate-700/80 p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white [.light_&]:border-slate-300 [.light_&]:text-slate-700 [.light_&]:hover:bg-slate-100"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>

              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={t}
                onChange={(e) => {
                  setIsPlaying(false);
                  setT(Number.parseFloat(e.target.value));
                }}
                className="math-slider flex-1 cursor-pointer"
                style={{
                  color: MATH_COLORS.v1,
                  background: `linear-gradient(to right, ${MATH_COLORS.v1} ${t * 100}%, rgba(148,163,184,0.22) ${t * 100}%)`,
                }}
              />
            </div>
          </section>

          {/* Matrix Input Section */}
          <section className="space-y-3 rounded-xl border border-slate-800/90 bg-slate-900/60 p-3.5 [.light_&]:border-slate-200 [.light_&]:bg-slate-50/70">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 [.light_&]:text-slate-700">
                變換矩陣 (Transformation Matrix)
              </span>
              <span className="text-[11px] text-slate-400 [.light_&]:text-slate-500">
                可自訂矩陣數值或選擇下方預設
              </span>
            </div>

            <div className="py-1">
              <Matrix2Input
                labelLatex="A ="
                matrix={matrixA}
                onChange={(next) => {
                  setIsPlaying(false);
                  setMatrixA(next);
                }}
                showColumnHeaders
              />
            </div>

            {/* Presets */}
            <div className="space-y-1.5 border-t border-slate-800/80 pt-2.5 [.light_&]:border-slate-200">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 [.light_&]:text-slate-500">
                <Sparkles className="h-3 w-3 text-sky-400" />
                <span>經典預設範例 (Presets)</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SINGLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setMatrixA(preset.matrix);
                      setT(0);
                      setIsPlaying(true);
                    }}
                    className="rounded-md border border-slate-700/70 bg-slate-950/60 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-sky-500/60 hover:bg-sky-500/15 hover:text-sky-300 [.light_&]:border-slate-200 [.light_&]:bg-white [.light_&]:text-slate-700 [.light_&]:hover:border-sky-400 [.light_&]:hover:bg-sky-50 [.light_&]:hover:text-sky-700"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
