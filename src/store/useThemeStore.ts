import { create } from 'zustand';
import { ThemeMode } from '../types/common';

interface ThemeStoreState {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
}

export const useThemeStore = create<ThemeStoreState>((set) => ({
  theme: (localStorage.getItem('bpms_theme') as ThemeMode) || 'light',
  setTheme: (mode) => {
    localStorage.setItem('bpms_theme', mode);
    if (mode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    set({ theme: mode });
  },
}));
