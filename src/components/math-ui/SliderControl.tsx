import { KatexFormula } from './KatexFormula';
import { formatNumber } from '@/math/format';

interface SliderControlProps {
  labelLatex: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  color: string;
  onChange: (value: number) => void;
}

export function SliderControl({
  labelLatex,
  value,
  min = -4,
  max = 4,
  step = 0.1,
  color,
  onChange,
}: SliderControlProps) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">
          <KatexFormula latex={labelLatex} />
        </span>
        <input
          type="number"
          value={Number(formatNumber(value, 2))}
          step={step}
          min={min * 2}
          max={max * 2}
          onChange={(e) => {
            const parsed = Number.parseFloat(e.target.value);
            if (Number.isFinite(parsed)) onChange(parsed);
          }}
          className="w-20 rounded-md border border-slate-700/80 bg-slate-900/80 px-2 py-0.5 text-right font-mono text-xs text-slate-100 focus:border-sky-400 focus:outline-none dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-100 [.light_&]:border-slate-300 [.light_&]:bg-white [.light_&]:text-slate-900"
        />
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.max(min, Math.min(max, value))}
        onChange={(e) => onChange(Number.parseFloat(e.target.value))}
        className="math-slider w-full cursor-pointer"
        style={{
          color,
          background: `linear-gradient(to right, ${color} ${pct}%, rgba(148,163,184,0.22) ${pct}%)`,
        }}
      />
    </div>
  );
}
