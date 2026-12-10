import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { VectorsSpanModule } from '@/modules/01-vectors-span/VectorsSpanModule';

export function App() {
  const [activeUnitId, setActiveUnitId] = useState<string>('01-vectors-span');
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
    </AppShell>
  );
}

export default App;
