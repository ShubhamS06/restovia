import { useEffect, useState, type ReactNode } from 'react';
import { ThemeContext, type ThemeContextValue } from './theme-context';
import { defaultTheme, type ThemeConfiguration } from './theme';
import { apiGet, apiPut, getAccessToken } from '@/services/api';
import { useAuth } from '@/features/auth/auth-context';


function applyTheme(theme: ThemeConfiguration) {
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
  const resolvedMode = theme.mode === 'system' ? (prefersDark.matches ? 'dark' : 'light') : theme.mode;
  const palette = resolvedMode === 'dark' ? theme.dark : theme.light;
  const cssTokens: Record<string, string> = {
    '--primary': theme.primary, '--secondary': theme.secondary, '--accent': theme.accent,
    '--destructive': theme.destructive, '--primary-foreground': '#ffffff', '--secondary-foreground': '#ffffff', '--accent-foreground': '#242522',
    '--canvas': palette.background, '--surface': palette.surface, '--ink': palette.foreground, '--muted': palette.muted,
    '--line': palette.border, '--sidebar': palette.sidebarBackground, '--sidebar-ink': palette.sidebarForeground,
    '--muted-surface': resolvedMode === 'dark' ? '#292c27' : '#f1f1ee', '--radius-card': `${theme.radius}px`,
  };
  Object.entries(cssTokens).forEach(([key, value]) => root.style.setProperty(key, value));
  root.style.setProperty('--font-body', theme.typography === 'classic' ? 'Georgia, serif' : theme.typography === 'rounded' ? 'Trebuchet MS, sans-serif' : "'DM Sans', sans-serif");
  root.style.setProperty('--font-heading', theme.typography === 'classic' ? 'Georgia, serif' : theme.typography === 'rounded' ? 'Trebuchet MS, sans-serif' : "'Manrope', sans-serif");
  root.dataset.theme = resolvedMode;
  root.dataset.density = theme.density;
  root.dataset.buttonStyle = theme.buttonStyle;
  root.dataset.sidebarStyle = theme.sidebarStyle;
  root.style.colorScheme = resolvedMode;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [theme, setTheme] = useState<ThemeConfiguration>(() => {
    try { const saved = localStorage.getItem('restovia-theme-v1'); return saved ? { ...defaultTheme, ...JSON.parse(saved) as Partial<ThemeConfiguration> } : defaultTheme; } catch { return defaultTheme; }
  });

  useEffect(() => {
    applyTheme(theme);
    if (theme.mode !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      applyTheme(theme);
      setTheme((current) => ({ ...current }));
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('restovia-theme-v1', JSON.stringify(theme));
    if (!getAccessToken()) return;
    const timer = window.setTimeout(() => { void apiPut('/settings/theme', theme).catch(() => undefined); }, 500);
    return () => window.clearTimeout(timer);
  }, [theme]);

  useEffect(() => {
    if (!user || !getAccessToken()) return;
    void apiGet<ThemeConfiguration | null>('/settings/theme').then((saved) => { if (saved) setTheme({ ...defaultTheme, ...saved }); }).catch(() => undefined);
  }, [user?.currentTenant.id]);

  const updateTheme: ThemeContextValue['updateTheme'] = (key, value) => setTheme((current) => ({ ...current, [key]: value }));
  const updatePalette: ThemeContextValue['updatePalette'] = (key, value) => setTheme((current) => {
    const paletteKey = current.mode === 'dark' || (current.mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    return { ...current, [paletteKey]: { ...current[paletteKey], [key]: value } };
  });
  return <ThemeContext.Provider value={{ theme, updateTheme, updatePalette, resetTheme: () => setTheme(defaultTheme) }}>{children}</ThemeContext.Provider>;
}

