import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';

const THEME_KEY = 'ultrablue_theme_mode';

export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  accent: string;
  accentLight: string;
  background: string;
  surface: string;
  card: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderDark: string;
  success: string;
  successLight: string;
  warning: string;
  warningLight: string;
  danger: string;
  dangerLight: string;
  info: string;
  infoLight: string;
}

export const LIGHT_COLORS: ThemeColors = {
  primary: '#0A2540',
  primaryLight: '#1E3A8A',
  primaryDark: '#031427',
  accent: '#0066FF',
  accentLight: '#E6F0FF',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderDark: '#CBD5E1',
  success: '#10B981',
  successLight: '#ECFDF5',
  warning: '#F59E0B',
  warningLight: '#FFFBEB',
  danger: '#EF4444',
  dangerLight: '#FEF2F2',
  info: '#3B82F6',
  infoLight: '#EFF6FF',
};

export const DARK_COLORS: ThemeColors = {
  primary: '#60A5FA',
  primaryLight: '#3B82F6',
  primaryDark: '#031427',
  accent: '#008FE0',
  accentLight: 'rgba(0, 143, 224, 0.16)',
  background: '#020817',
  surface: '#0A1A2F',
  card: '#0F2744',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  border: 'rgba(56, 189, 248, 0.18)',
  borderDark: 'rgba(56, 189, 248, 0.3)',
  success: '#34D399',
  successLight: 'rgba(16, 185, 129, 0.16)',
  warning: '#FBBF24',
  warningLight: 'rgba(245, 158, 11, 0.16)',
  danger: '#F87171',
  dangerLight: 'rgba(239, 68, 68, 0.16)',
  info: '#60A5FA',
  infoLight: 'rgba(59, 130, 246, 0.16)',
};

interface ThemeContextType {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  mode: 'light',
  isDark: false,
  colors: LIGHT_COLORS,
  toggleTheme: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<ThemeMode>('light');

  useEffect(() => {
    SecureStore.getItemAsync(THEME_KEY)
      .then((saved) => {
        if (saved === 'dark' || saved === 'light') {
          setMode(saved);
        }
      })
      .catch(() => {});
  }, []);

  const toggleTheme = () => {
    setMode((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      SecureStore.setItemAsync(THEME_KEY, next).catch(() => {});
      return next;
    });
  };

  const isDark = mode === 'dark';
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  return (
    <ThemeContext.Provider value={{ mode, isDark, colors, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
