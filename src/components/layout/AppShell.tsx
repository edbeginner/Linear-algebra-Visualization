import { useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Lock,
  Moon,
  Sun,
} from 'lucide-react';

export interface UnitDefinition {
  id: string;
  number: string;
  titleZh: string;
  titleEn: string;
  available: boolean;
}

export const CURRICULUM_UNITS: UnitDefinition[] = [
  {
    id: '01-vectors-span',
    number: '01',
    titleZh: '向量、線性組合與張成空間',
    titleEn: 'Vectors, Linear Combinations & Span',
    available: true,
  },
  {
    id: '02-linear-transforms',
    number: '02',
    titleZh: '矩陣與線性變換',
    titleEn: 'Matrices as Linear Transformations',
    available: false,
  },
  {
    id: '03-determinant',
    number: '03',
    titleZh: '行列式',
    titleEn: 'Determinant',
    available: false,
  },
  {
    id: '04-subspaces',
    number: '04',
    titleZh: '線性方程組與四大基本子空間',
    titleEn: 'Linear Systems & Four Fundamental Subspaces',
    available: false,
  },
  {
    id: '05-orthogonality',
    number: '05',
    titleZh: '內積、正交、投影與最小平方法',
    titleEn: 'Inner Product, Orthogonality & Least Squares',
    available: false,
  },
  {
    id: '06-eigen',
    number: '06',
    titleZh: '特徵值、特徵向量與對角化',
    titleEn: 'Eigenvalues, Eigenvectors & Diagonalization',
    available: false,
  },
  {
    id: '07-svd',
    number: '07',
    titleZh: '奇異值分解與應用',
    titleEn: 'SVD & Applications',
    available: false,
  },
];

interface AppShellProps {
  activeUnitId: string;
  onSelectUnit: (id: string) => void;
  themeMode: 'dark' | 'light';
  onToggleTheme: () => void;
  children: React.ReactNode;
}

export function AppShell({
  activeUnitId,
  onSelectUnit,
  themeMode,
  onToggleTheme,
  children,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const activeUnit =
    CURRICULUM_UNITS.find((u) => u.id === activeUnitId) ?? CURRICULUM_UNITS[0];

  return (
    <div
      className={`flex h-screen w-screen flex-col overflow-hidden ${
        themeMode === 'dark'
          ? 'bg-slate-950 text-slate-100'
          : 'light bg-slate-100 text-slate-900'
      }`}
    >
      {/* Top header */}
      <header className="flex h-13 shrink-0 items-center justify-between border-b border-slate-800/80 bg-slate-900/90 px-4 backdrop-blur-md [.light_&]:border-slate-200 [.light_&]:bg-white/95">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? '收合單元選單' : '展開單元選單'}
            className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 [.light_&]:text-slate-600 [.light_&]:hover:bg-slate-100 [.light_&]:hover:text-slate-900"
          >
            {sidebarOpen ? (
              <ChevronLeft className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-sky-400" />
            <span className="text-sm font-semibold tracking-wide">
              線性代數視覺化
            </span>
            <span className="hidden text-xs text-slate-500 sm:inline">
              / 單元 {activeUnit.number}：{activeUnit.titleZh} (
              {activeUnit.titleEn})
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          title={themeMode === 'dark' ? '切換淺色模式' : '切換深色模式'}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white [.light_&]:border-slate-300 [.light_&]:text-slate-700 [.light_&]:hover:bg-slate-100"
        >
          {themeMode === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-400" />
              <span>淺色模式</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-indigo-500" />
              <span>深色模式</span>
            </>
          )}
        </button>
      </header>

      {/* Main body */}
      <div className="flex min-h-0 flex-1">
        {/* Sidebar */}
        {sidebarOpen && (
          <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800/80 bg-slate-900/60 [.light_&]:border-slate-200 [.light_&]:bg-white/90">
            <div className="flex items-center gap-2 border-b border-slate-800/60 px-4 py-3 text-xs font-semibold tracking-wider text-slate-400 uppercase [.light_&]:border-slate-200 [.light_&]:text-slate-500">
              <BookOpen className="h-3.5 w-3.5" />
              <span>課程單元 (Curriculum)</span>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-2.5">
              {CURRICULUM_UNITS.map((unit) => {
                const isActive = unit.id === activeUnitId;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    disabled={!unit.available}
                    onClick={() => unit.available && onSelectUnit(unit.id)}
                    className={`group flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition ${
                      isActive
                        ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/40 [.light_&]:bg-sky-50 [.light_&]:text-sky-700 [.light_&]:ring-sky-300'
                        : unit.available
                          ? 'text-slate-300 hover:bg-slate-800/70 [.light_&]:text-slate-700 [.light_&]:hover:bg-slate-100'
                          : 'cursor-not-allowed text-slate-500/70 [.light_&]:text-slate-400'
                    }`}
                  >
                    <span
                      className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                        isActive
                          ? 'bg-sky-500/25 text-sky-300 [.light_&]:bg-sky-100 [.light_&]:text-sky-700'
                          : 'bg-slate-800/80 text-slate-400 [.light_&]:bg-slate-100 [.light_&]:text-slate-500'
                      }`}
                    >
                      {unit.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-semibold">
                          {unit.titleZh}
                        </span>
                        {!unit.available && (
                          <Lock className="h-3 w-3 shrink-0 opacity-60" />
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] opacity-70">
                        {unit.titleEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-800/60 px-4 py-2.5 text-[11px] text-slate-500 [.light_&]:border-slate-200">
              拖曳畫布上向量端點，或調整右側滑桿即時觀察幾何變化。
            </div>
          </aside>
        )}

        {/* Module content */}
        <main className="min-h-0 min-w-0 flex-1 overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
