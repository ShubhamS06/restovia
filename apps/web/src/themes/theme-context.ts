import { createContext } from 'react';
import type { Palette, ThemeConfiguration } from './theme';

export type ThemeContextValue = {
  theme: ThemeConfiguration;
  updateTheme: <K extends keyof ThemeConfiguration>(key: K, value: ThemeConfiguration[K]) => void;
  updatePalette: <K extends keyof Palette>(key: K, value: Palette[K]) => void;
  resetTheme: () => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);
