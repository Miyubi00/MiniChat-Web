import React, { createContext, useContext, useState, useEffect } from 'react';

export type ThemeMode = 'light' | 'dark';
export type ThemePreset = 'blossom' | 'sage' | 'sky' | 'noir';

export interface ThemePresetOption {
  id: ThemePreset;
  name: string;
  color: string;
  lightBg: string;
  darkBg: string;
}

export const THEME_PRESETS: ThemePresetOption[] = [
  {
    id: 'blossom',
    name: 'Blossom Pink',
    color: '#E56A8F',
    lightBg: '#FDF7F9',
    darkBg: '#151218',
  },
  {
    id: 'sage',
    name: 'Sage Green',
    color: '#22C55E',
    lightBg: '#F4FBF6',
    darkBg: '#101712',
  },
  {
    id: 'sky',
    name: 'Sky Blue',
    color: '#3B82F6',
    lightBg: '#F5F9FF',
    darkBg: '#10141D',
  },
  {
    id: 'noir',
    name: 'Noir Monochrome',
    color: '#18181B',
    lightBg: '#F9F9FB',
    darkBg: '#121212',
  },
];

interface ThemeContextType {
  mode: ThemeMode;
  preset: ThemePreset;
  setMode: (mode: ThemeMode) => void;
  setPreset: (preset: ThemePreset) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('minichat_web_theme_mode');
    return (saved === 'dark' || saved === 'light') ? saved : 'light';
  });

  const [preset, setPresetState] = useState<ThemePreset>(() => {
    const saved = localStorage.getItem('minichat_web_theme_preset');
    return (saved === 'blossom' || saved === 'sage' || saved === 'sky' || saved === 'noir')
      ? saved
      : 'blossom';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', mode);
    root.setAttribute('data-preset', preset);
    localStorage.setItem('minichat_web_theme_mode', mode);
    localStorage.setItem('minichat_web_theme_preset', preset);
  }, [mode, preset]);

  const setMode = (newMode: ThemeMode) => {
    setModeState(newMode);
  };

  const setPreset = (newPreset: ThemePreset) => {
    setPresetState(newPreset);
  };

  const toggleMode = () => {
    setModeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ mode, preset, setMode, setPreset, toggleMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
