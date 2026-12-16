import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Density = 'comfortable' | 'compact';

interface UiState {
  tableDensity: Density;
  /** Hidden column ids per table, e.g. { students: ['lastLoginAt'] } */
  hiddenColumns: Record<string, string[]>;
  setTableDensity: (density: Density) => void;
  setHiddenColumns: (table: string, columns: string[]) => void;
}

/** UI preferences only (no server data, no secrets) — safe to persist. */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      tableDensity: 'comfortable',
      hiddenColumns: {},
      setTableDensity: (tableDensity) => set({ tableDensity }),
      setHiddenColumns: (table, columns) => set((s) => ({ hiddenColumns: { ...s.hiddenColumns, [table]: columns } })),
    }),
    { name: 'at-admin-ui', version: 1 },
  ),
);
