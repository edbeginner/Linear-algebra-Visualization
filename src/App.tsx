import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { VectorsSpanModule } from '@/modules/01-vectors-span/VectorsSpanModule';
import { LinearTransformsModule } from '@/modules/02-linear-transforms/LinearTransformsModule';

export function App() {
  const [activeUnitId, setActiveUnitId] = useState<string>('02-linear-transforms');
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
  }, [themeMode]);

  return (
    <AppShell
      activeUnitId={activeUnitId}
      onSelectUnit={setActiveUnitId}
      themeMode={themeMode}
      onToggleTheme={() =>
        setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'))
      }
    >
      {activeUnitId === '01-vectors-span' && (
        <VectorsSpanModule themeMode={themeMode} />
      )}
      {activeUnitId === '02-linear-transforms' && (
        <LinearTransformsModule themeMode={themeMode} />
      )}
    </AppShell>
  );
}

export default App;
